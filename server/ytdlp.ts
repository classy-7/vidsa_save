import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import type { FormatOption, VideoMetadata } from '../src/lib/types';

const exeName = process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp';
const localBin = path.resolve(process.cwd(), 'bin', exeName);
const YTDLP = process.env.YTDLP_PATH || (fs.existsSync(localBin) ? localBin : 'yt-dlp');

export function ytdlpAvailable(): boolean {
  return fs.existsSync(YTDLP) || YTDLP === 'yt-dlp';
}

// Extra args for cookies/proxy, configured via env:
//   YTDLP_COOKIES      - Netscape-format cookies.txt *content* (for hosts without disks)
//   YTDLP_COOKIES_FILE - path to a cookies.txt file
//   YTDLP_PROXY        - http://user:pass@host:port proxy URL
let cookieFilePath: string | null | undefined;
function cookieArgs(): string[] {
  if (process.env.YTDLP_COOKIES_FILE && fs.existsSync(process.env.YTDLP_COOKIES_FILE)) {
    return ['--cookies', process.env.YTDLP_COOKIES_FILE];
  }
  const content = process.env.YTDLP_COOKIES;
  if (content && content.includes('youtube')) {
    if (cookieFilePath === undefined) {
      try {
        cookieFilePath = path.join(os.tmpdir(), 'vidsave-ytdlp-cookies.txt');
        fs.writeFileSync(cookieFilePath, content, { mode: 0o600 });
      } catch {
        cookieFilePath = null;
      }
    }
    return cookieFilePath ? ['--cookies', cookieFilePath] : [];
  }
  return [];
}

function proxyArgs(): string[] {
  return process.env.YTDLP_PROXY ? ['--proxy', process.env.YTDLP_PROXY] : [];
}

function sharedArgs(): string[] {
  return [...cookieArgs(), ...proxyArgs()];
}

// YouTube "player clients" — the web client triggers bot checks on datacenter
// IPs; android/ios/tv often bypass them without cookies.
const CLIENTS = ['default', 'android', 'ios', 'tv', 'web_safari'];
export const YTDLP_CLIENTS = CLIENTS;

function clientArgs(client?: string): string[] {
  return client && client !== 'default'
    ? ['--extractor-args', `youtube:player_client=${client}`]
    : [];
}

function attemptAnalyze(url: string, client: string, timeoutMs: number): Promise<{ info: YtInfo | null; error?: string }> {
  return new Promise((resolve) => {
    const p = spawn(
      YTDLP,
      ['-J', '--no-playlist', '--no-warnings', ...sharedArgs(), ...clientArgs(client), url],
      { windowsHide: true }
    );
    let out = '';
    let err = '';
    const timer = setTimeout(() => {
      p.kill('SIGKILL');
      resolve({ info: null, error: 'timed out' });
    }, timeoutMs);
    p.stdout.on('data', (d) => (out += d.toString()));
    p.stderr.on('data', (d) => (err += d.toString()));
    p.on('error', (e) => {
      clearTimeout(timer);
      resolve({ info: null, error: String(e) });
    });
    p.on('close', (code) => {
      clearTimeout(timer);
      if (code !== 0 || !out.trim()) {
        const reason = err.trim().split('\n').filter(Boolean).pop()?.slice(0, 300) || `exit code ${code}`;
        resolve({ info: null, error: reason });
        return;
      }
      try {
        resolve({ info: JSON.parse(out) });
      } catch {
        resolve({ info: null, error: 'Could not parse yt-dlp output' });
      }
    });
  });
}

export interface YtFormat {
  format_id: string;
  ext: string;
  height?: number;
  width?: number;
  vcodec?: string;
  acodec?: string;
  filesize?: number;
  filesize_approx?: number;
  format_note?: string;
  tbr?: number; // total bitrate in kbps (real, from YouTube)
}

export interface YtInfo {
  title?: string;
  uploader?: string;
  channel?: string;
  duration?: number;
  thumbnail?: string;
  width?: number;
  height?: number;
  formats?: YtFormat[];
}

export interface AnalyzeOutcome {
  info: YtInfo | null;
  error?: string;
  client?: string; // which player client worked (reused for downloads)
}

export async function analyzeYouTube(url: string): Promise<AnalyzeOutcome> {
  let lastError = '';
  for (const client of CLIENTS) {
    const { info, error } = await attemptAnalyze(url, client, client === 'default' ? 60000 : 45000);
    if (info) {
      if (client !== 'default') console.log(`[yt-dlp] client '${client}' worked for`, url);
      return { info, client };
    }
    lastError = error || lastError;
    // bot-check / auth errors → try next client; other errors also worth retrying once
    console.warn(`[yt-dlp] client '${client}' failed:`, error);
  }
  console.error('[yt-dlp analyze failed]', lastError);
  return { info: null, error: lastError || 'All player clients failed' };
}

const MAX_HEIGHT = 1440; // user-requested cap

function fmtSize(bytes?: number): string | undefined {
  if (!bytes || bytes <= 0) return undefined;
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Real combined bitrate (video tbr + audio tbr) for a given max height
function bitrateForHeight(formats: YtFormat[], h: number): string | undefined {
  const vids = formats.filter((f) => f.vcodec && f.vcodec !== 'none' && f.height && f.height <= h && f.tbr);
  const auds = formats.filter((f) => f.acodec && f.acodec !== 'none' && !f.vcodec && f.tbr);
  const bestV = vids.sort((a, b) => (b.height ?? 0) - (a.height ?? 0) || (b.tbr ?? 0) - (a.tbr ?? 0))[0];
  const bestA = auds.sort((a, b) => (b.tbr ?? 0) - (a.tbr ?? 0))[0];
  const kbps = (bestV?.tbr ?? 0) + (bestA?.tbr ?? 0);
  if (kbps <= 0) return undefined;
  return kbps >= 1000 ? `≈${(kbps / 1000).toFixed(1)} Mbps` : `≈${Math.round(kbps)} kbps`;
}

// Estimate combined size for a given max height: best video <= h + best audio
function estSizeForHeight(formats: YtFormat[], h: number): number | undefined {
  const vids = formats.filter((f) => f.vcodec && f.vcodec !== 'none' && f.height && f.height <= h);
  const auds = formats.filter((f) => f.acodec && f.acodec !== 'none' && !f.vcodec);
  const bestV = vids.sort((a, b) => (b.height ?? 0) - (a.height ?? 0))[0];
  const bestA = auds.sort((a, b) => (b.filesize ?? b.filesize_approx ?? 0) - (a.filesize ?? a.filesize_approx ?? 0))[0];
  const v = bestV?.filesize ?? bestV?.filesize_approx;
  const a = bestA?.filesize ?? bestA?.filesize_approx;
  if (!v && !a) return undefined;
  return (v ?? 0) + (a ?? 0);
}

export function ytInfoToResult(info: YtInfo): { meta: VideoMetadata; formats: FormatOption[] } {
  const formats = info.formats ?? [];
  const vids = formats.filter((f) => f.vcodec && f.vcodec !== 'none' && f.height);
  const maxH = Math.min(MAX_HEIGHT, Math.max(...vids.map((f) => f.height ?? 0), 0));

  // distinct heights available, descending, capped at 1440
  const heights = [...new Set(vids.map((f) => f.height as number).filter((h) => h <= MAX_HEIGHT))].sort((a, b) => b - a);

  const out: FormatOption[] = [];
  const topH = heights[0];

  for (const h of heights) {
    const size = estSizeForHeight(formats, h);
    const br = bitrateForHeight(formats, h);
    out.push({
      id: `yt-mp4-${h}`,
      kind: 'video',
      container: 'mp4',
      label: 'MP4',
      resolution: `${h}P`,
      codec: 'H.264 + AAC',
      bitrate: br,
      estimatedSizeMB: size ? Math.round((size / (1024 * 1024)) * 10) / 10 : undefined,
      description: h === maxH ? `Up to ${h}p (best available ≤1440p)` : `Scaled to ${h}p`,
      ytdlp: { container: 'mp4', height: h },
    });
    if (h === topH) {
      out.push({
        id: 'yt-webm-native',
        kind: 'video',
        container: 'webm',
        label: 'WebM',
        resolution: `${h}P`,
        codec: 'VP9/AV1 + Opus',
        bitrate: br,
        estimatedSizeMB: size ? Math.round((size / (1024 * 1024)) * 10) / 10 : undefined,
        description: 'Best quality webm',
        ytdlp: { container: 'webm', height: h },
      });
      out.push({
        id: 'yt-mkv-native',
        kind: 'video',
        container: 'mkv',
        label: 'MKV',
        resolution: `${h}P`,
        codec: 'Source codecs',
        bitrate: br,
        estimatedSizeMB: size ? Math.round((size / (1024 * 1024)) * 10) / 10 : undefined,
        description: 'Remux without re-encode when possible',
        ytdlp: { container: 'mkv', height: h },
      });
    }
  }

  // Audio-only rows (yt-dlp -x)
  out.push({
    id: 'yt-mp3',
    kind: 'audio',
    container: 'mp3',
    label: 'MP3',
    resolution: 'V0',
    codec: 'MP3 VBR',
    bitrate: '≈245 kbps VBR',
    description: 'Audio only — best quality VBR',
    ytdlp: { container: 'mp3', audioOnly: true },
  });
  out.push({
    id: 'yt-wav',
    kind: 'audio',
    container: 'wav',
    label: 'WAV',
    codec: 'PCM 16-bit',
    bitrate: '1411 kbps',
    description: 'Uncompressed audio',
    ytdlp: { container: 'wav', audioOnly: true },
  });

  const meta: VideoMetadata = {
    title: info.title ?? 'YouTube video',
    author: info.channel || info.uploader,
    thumbnail: info.thumbnail,
    duration: info.duration ? Math.round(info.duration) : undefined,
    width: info.width,
    height: info.height,
    hasVideo: heights.length > 0,
    hasAudio: formats.some((f) => f.acodec && f.acodec !== 'none'),
    source: 'youtube',
  };
  return { meta, formats: out };
}

export interface YtDlpJobOpts {
  url: string;
  outDir: string;
  container: 'mp4' | 'webm' | 'mkv' | 'mp3' | 'wav';
  height?: number;
  audioOnly?: boolean;
  client?: string; // player client that worked during analysis
  onProgress?: (pct: number, stage: string) => void;
  signal?: AbortSignal;
}

export function runYtDlp(opts: YtDlpJobOpts): Promise<{ code: number | null; stderrTail: string; outputPath?: string }> {
  const args: string[] = ['--no-playlist', '--no-warnings', ...sharedArgs(), ...clientArgs(opts.client), '-o', path.join(opts.outDir, 'output.%(ext)s')];

  if (opts.audioOnly) {
    args.push('-x', '--audio-format', opts.container === 'wav' ? 'wav' : 'mp3');
    if (opts.container === 'mp3') args.push('--audio-quality', '0');
  } else {
    const h = opts.height ? `height<=${opts.height}` : '';
    let sel: string;
    if (opts.container === 'mp4') {
      // prefer H.264 + AAC for honest "MP4" labeling, fall back to any combo
      sel = h
        ? `bv*[${h}][vcodec^=avc1]+ba[acodec^=mp4a]/bv*[${h}][vcodec^=avc1]+ba/b[${h}]/bv*[${h}]+ba/b`
        : 'bv*[vcodec^=avc1]+ba[acodec^=mp4a]/bv*+ba/b';
    } else if (opts.container === 'webm') {
      sel = h
        ? `bv*[${h}][vcodec^=vp9]+ba[acodec^=opus]/bv*[${h}][vcodec^=vp9]+ba/bv*[${h}]+ba/b[${h}]/bv*[${h}]+ba/b`
        : 'bv*[vcodec^=vp9]+ba[acodec^=opus]/bv*+ba/b';
    } else {
      sel = h ? `bv*[${h}]+ba/b[${h}]/bv*+ba/b` : 'bv*+ba/b';
    }
    args.push('-f', sel, '--merge-output-format', opts.container);
  }
  args.push(opts.url);

  return new Promise((resolve) => {
    const p = spawn(YTDLP, args, { windowsHide: true });
    let stderrTail = '';
    let buf = '';
    let lastPct = -1;

    const onAbort = () => p.kill('SIGKILL');
    opts.signal?.addEventListener('abort', onAbort, { once: true });

    const handle = (line: string) => {
      // [download]  45.3% of ~ 10.00MiB at ...
      const m = line.match(/\[download\]\s+([\d.]+)%/);
      if (m) {
        const pct = Math.min(99, parseFloat(m[1]));
        if (Math.floor(pct) !== lastPct) {
          lastPct = Math.floor(pct);
          opts.onProgress?.(pct, `Downloading ${Math.floor(pct)}%`);
        }
      }
      if (/\[ExtractAudio\]|\[Merger\]|\[VideoRemuxer\]/.test(line)) {
        opts.onProgress?.(-1, 'Post-processing…');
      }
      if (/has already been downloaded/.test(line)) {
        opts.onProgress?.(100, 'Already downloaded');
      }
    };

    const onData = (d: Buffer) => {
      buf += d.toString();
      const lines = buf.split(/\r?\n/);
      buf = lines.pop() || '';
      for (const l of lines) handle(l);
    };
    p.stdout.on('data', onData);
    p.stderr.on('data', (d) => {
      stderrTail = (stderrTail + d.toString()).slice(-4000);
      onData(d);
    });

    p.on('error', (e) => {
      opts.signal?.removeEventListener('abort', onAbort);
      resolve({ code: null, stderrTail: String(e) });
    });
    p.on('close', (code) => {
      opts.signal?.removeEventListener('abort', onAbort);
      // find produced file
      let outputPath: string | undefined;
      try {
        const files = fs.readdirSync(opts.outDir).filter((f) => f.startsWith('output.'));
        if (files.length) {
          // pick largest / most recent
          files.sort((a, b) => fs.statSync(path.join(opts.outDir, b)).mtimeMs - fs.statSync(path.join(opts.outDir, a)).mtimeMs);
          outputPath = path.join(opts.outDir, files[0]);
        }
      } catch {}
      resolve({ code, stderrTail, outputPath });
    });
  });
}
