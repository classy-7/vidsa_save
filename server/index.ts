import express from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import { ffprobe } from './media';
import { buildFormats, probeToMeta } from './formats';
import { createJob, getJob, startJob, cancelJob, deleteJob, subscribe } from './jobs';
import { analyzeYouTube, ytInfoToResult, ytdlpAvailable } from './ytdlp';
import type { VideoMetadata } from '../src/lib/types';

const app = express();
const PORT = Number(process.env.PORT || 4000);
const MAX_UPLOAD = 2 * 1024 * 1024 * 1024; // 2 GB

app.use(express.json({ limit: '1mb' }));

// ---------- rate limiting (simple in-memory, per IP) ----------
const hits = new Map<string, number[]>();
function rateLimit(maxPerMin: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ip = req.ip || 'unknown';
    const now = Date.now();
    const arr = (hits.get(ip) || []).filter((t) => now - t < 60_000);
    if (arr.length >= maxPerMin) {
      res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' });
      return;
    }
    arr.push(now);
    hits.set(ip, arr);
    next();
  };
}
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of hits) {
    const arr = v.filter((t) => now - t < 60_000);
    if (arr.length) hits.set(k, arr);
    else hits.delete(k);
  }
}, 60_000).unref();

// ---------- helpers ----------
const MEDIA_EXT = /\.(mp4|webm|mkv|mov|avi|m4v|mp3|wav|m4a|flac|ogg|ogv|3gp)(\?.*)?$/i;

function isYouTubeUrl(u: URL): boolean {
  const h = u.hostname.replace(/^www\.|^m\./, '');
  return (
    h === 'youtube.com' ||
    h === 'youtu.be' ||
    h === 'youtube-nocookie.com' ||
    h === 'music.youtube.com'
  );
}

function safeUrl(raw: string): URL | null {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u;
  } catch {
    return null;
  }
}

async function youtubeOEmbed(url: string): Promise<Partial<VideoMetadata> | null> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 10_000);
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`,
      { signal: ctrl.signal }
    );
    clearTimeout(t);
    if (!res.ok) return null;
    const j = (await res.json()) as any;
    return {
      title: j.title,
      author: j.author_name,
      thumbnail: j.thumbnail_url,
    };
  } catch {
    return null;
  }
}

// ---------- multer ----------
const uploadDir = path.resolve(process.cwd(), 'tmp-jobs', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dir = path.join(uploadDir, randomUUID());
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const safe = path.basename(file.originalname || 'upload.bin').replace(/[^\w.\-]+/g, '_');
    cb(null, safe);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ok =
      (file.mimetype || '').startsWith('video/') ||
      (file.mimetype || '').startsWith('audio/') ||
      MEDIA_EXT.test(file.originalname || '');
    if (ok) cb(null, true);
    else cb(new Error('Only video or audio files are allowed'));
  },
});

// ---------- routes ----------
app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.post('/api/analyze/url', rateLimit(20), async (req, res) => {
  const { url } = req.body || {};
  if (typeof url !== 'string' || !url.trim()) {
    res.status(400).json({ error: 'Please provide a URL.' });
    return;
  }
  const u = safeUrl(url);
  if (!u) {
    res.status(400).json({ error: 'Invalid URL. Please enter a valid http(s) link.' });
    return;
  }

  if (isYouTubeUrl(u)) {
    // Try real download support via yt-dlp first (user opted in; ToS risk is theirs)
    let ytError: string | undefined;
    if (ytdlpAvailable() && process.env.YTDLP_DISABLE !== '1') {
      const { info, error, client } = await analyzeYouTube(u.toString());
      ytError = error;
      if (info) {
        const { meta, formats } = ytInfoToResult(info);
        const job = createJob({ inputUrl: u.toString(), meta, engine: 'ytdlp', ytClient: client });
        res.json({
          meta,
          formats,
          jobId: job.id,
          notice:
            'Downloaded via yt-dlp. YouTube downloads may violate YouTube\'s Terms of Service — use only for content you have the rights to.',
        });
        return;
      }
      console.warn('[yt-dlp] analysis failed for', u.toString(), '—', error);
    }
    const meta = await youtubeOEmbed(u.toString());
    if (!meta?.title) {
      res.status(404).json({ error: 'Could not fetch video info from YouTube. Check the link and try again.' });
      return;
    }
    res.json({
      meta: {
        title: meta.title,
        author: meta.author,
        thumbnail: meta.thumbnail,
        hasVideo: true,
        hasAudio: true,
        source: 'youtube',
      } satisfies VideoMetadata,
      formats: [],
      notice:
        (ytError
          ? `YouTube analysis failed on this server: ${ytError}. `
          : 'YouTube downloads are not supported on this deployment — ') +
        'To process a video you own the rights to, upload the file below or paste a direct link to your own media file.',
    });
    return;
  }

  // Treat as a direct media URL the user owns/has rights to
  if (!MEDIA_EXT.test(u.pathname)) {
    res.status(400).json({
      error: 'This link does not look like a direct media file. Upload a file or paste a direct link to a video/audio file you are authorized to process.',
    });
    return;
  }

  const probe = await ffprobe(u.toString(), 20000);
  if (!probe || (!probe.hasVideo && !probe.hasAudio)) {
    res.status(422).json({ error: 'Could not read media info from that URL. Make sure it is a direct, publicly accessible media file.' });
    return;
  }

  const name = decodeURIComponent(path.basename(u.pathname)) || u.hostname;
  const meta = probeToMeta(probe, 'url', { title: name });
  const job = createJob({ inputUrl: u.toString(), meta });
  res.json({ meta, formats: buildFormats(meta, probe.bit_rate), jobId: job.id });
});

app.post('/api/analyze/upload', rateLimit(20), upload.single('file'), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'No file uploaded.' });
    return;
  }
  const filePath = path.join(req.file.destination, req.file.filename);
  const probe = await ffprobe(filePath, 60000);
  if (!probe || (!probe.hasVideo && !probe.hasAudio)) {
    fs.rmSync(req.file.destination, { recursive: true, force: true });
    res.status(422).json({ error: 'Could not read media info from that file. Is it a valid video or audio file?' });
    return;
  }
  const meta = probeToMeta(probe, 'upload', { title: path.parse(req.file.originalname).name });
  const job = createJob({ inputPath: filePath, meta });
  res.json({ meta, formats: buildFormats(meta, probe.bit_rate), jobId: job.id });
});

// multer error handler for this route
app.use((err: any, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ error: 'File is too large. Maximum size is 2 GB.' });
      return;
    }
    res.status(400).json({ error: err.message });
    return;
  }
  if (err) {
    res.status(400).json({ error: err.message || 'Upload failed.' });
    return;
  }
  next();
});

app.post('/api/jobs/:id/start', rateLimit(30), async (req, res) => {
  const job = getJob(String(req.params.id));
  if (!job) {
    res.status(404).json({ error: 'Job not found or expired.' });
    return;
  }
  if (job.status === 'processing') {
    res.status(409).json({ error: 'Job is already processing.' });
    return;
  }
  const { kind, container, height, audioBitrate, ytdlp } = req.body || {};
  if (!['video', 'audio'].includes(kind) || typeof container !== 'string') {
    res.status(400).json({ error: 'Invalid format selection.' });
    return;
  }
  const allowed: Record<string, string[]> = {
    video: ['mp4', 'webm', 'mkv'],
    audio: ['mp3', 'wav'],
  };
  if (!allowed[kind].includes(container)) {
    res.status(400).json({ error: 'Unsupported container for that kind.' });
    return;
  }
  const ytdlpSpec =
    ytdlp && typeof ytdlp === 'object' && ['mp4', 'webm', 'mkv', 'mp3', 'wav'].includes(ytdlp.container)
      ? {
          container: ytdlp.container,
          height: typeof ytdlp.height === 'number' ? ytdlp.height : undefined,
          audioOnly: ytdlp.audioOnly === true,
        }
      : undefined;

  res.json({ ok: true });
  // run async; progress via SSE / polling
  startJob(job, {
    kind,
    container,
    height: typeof height === 'number' ? height : undefined,
    audioBitrate: typeof audioBitrate === 'number' ? audioBitrate : undefined,
    ytdlp: ytdlpSpec,
  }).catch((e) => {
    job.status = 'error';
    job.error = String(e);
  });
});

app.get('/api/jobs/:id', (req, res) => {
  const job = getJob(String(req.params.id));
  if (!job) {
    res.status(404).json({ error: 'Job not found or expired.' });
    return;
  }
  const { listeners, abort, proc, dir, inputPath, ...pub } = job as any;
  res.json(pub);
});

app.get('/api/jobs/:id/events', (req, res) => {
  const job = getJob(String(req.params.id));
  if (!job) {
    res.status(404).end();
    return;
  }
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();
  const send = () => {
    const { listeners, abort, proc, dir, inputPath, ...pub } = job as any;
    res.write(`data: ${JSON.stringify(pub)}\n\n`);
  };
  const unsub = subscribe(job, send);
  const ka = setInterval(() => res.write(': ka\n\n'), 15000);
  req.on('close', () => {
    clearInterval(ka);
    unsub();
  });
});

app.post('/api/jobs/:id/cancel', (req, res) => {
  const job = getJob(String(req.params.id));
  if (!job) {
    res.status(404).json({ error: 'Job not found.' });
    return;
  }
  cancelJob(job);
  res.json({ ok: true });
});

app.get('/api/jobs/:id/download', (req, res) => {
  const job = getJob(String(req.params.id));
  if (!job || job.status !== 'done' || !job.outputPath || !fs.existsSync(job.outputPath)) {
    res.status(404).json({ error: 'Output file not available.' });
    return;
  }
  const name = job.fileName || path.basename(job.outputPath);
  res.download(job.outputPath, name);
});

app.delete('/api/jobs/:id', (req, res) => {
  const job = getJob(String(req.params.id));
  if (!job) {
    res.status(404).json({ error: 'Job not found.' });
    return;
  }
  deleteJob(job);
  res.json({ ok: true });
});

// ---------- static frontend in production ----------
const dist = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.listen(PORT, () => {
  console.log(`[api] listening on http://localhost:${PORT}`);
});
