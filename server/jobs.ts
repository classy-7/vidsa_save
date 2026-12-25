import { randomUUID } from 'node:crypto';
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { Job, VideoMetadata } from '../src/lib/types';
import { runFfmpeg } from './media';
import { runYtDlp, YTDLP_CLIENTS } from './ytdlp';

export interface JobRecord extends Job {
  inputPath?: string; // uploaded file
  inputUrl?: string; // remote URL
  engine?: 'ffmpeg' | 'ytdlp';
  ytClient?: string; // yt-dlp player client that worked at analysis time
  outputPath?: string;
  dir: string;
  meta?: VideoMetadata;
  proc?: ChildProcess;
  abort?: AbortController;
  listeners: Set<(j: JobRecord) => void>;
  fileName?: string;
}

const JOBS = new Map<string, JobRecord>();
const TMP_ROOT = path.resolve(process.cwd(), 'tmp-jobs');
fs.mkdirSync(TMP_ROOT, { recursive: true });

export function createJob(init: { inputPath?: string; inputUrl?: string; meta: VideoMetadata; engine?: 'ffmpeg' | 'ytdlp'; ytClient?: string }): JobRecord {
  const id = randomUUID();
  const dir = path.join(TMP_ROOT, id);
  fs.mkdirSync(dir, { recursive: true });
  const job: JobRecord = {
    id,
    status: 'queued',
    progress: 0,
    meta: init.meta,
    createdAt: Date.now(),
    dir,
    inputPath: init.inputPath,
    inputUrl: init.inputUrl,
    engine: init.engine ?? 'ffmpeg',
    ytClient: init.ytClient,
    listeners: new Set(),
  };
  JOBS.set(id, job);
  return job;
}

export function getJob(id: string): JobRecord | undefined {
  return JOBS.get(id);
}

function emit(job: JobRecord) {
  const snapshot: JobRecord = { ...job, listeners: new Set() };
  for (const fn of job.listeners) fn(snapshot);
}

export function subscribe(job: JobRecord, fn: (j: JobRecord) => void) {
  job.listeners.add(fn);
  fn(job);
  return () => job.listeners.delete(fn);
}

export function setStatus(job: JobRecord, status: Job['status'], extra?: Partial<Job>) {
  job.status = status;
  if (extra) Object.assign(job, extra);
  emit(job);
}

export async function startJob(
  job: JobRecord,
  opts: {
    kind: 'video' | 'audio';
    container: string;
    height?: number;
    audioBitrate?: number;
    ytdlp?: { container: 'mp4' | 'webm' | 'mkv' | 'mp3' | 'wav'; height?: number; audioOnly?: boolean };
  }
): Promise<void> {
  const input = job.inputPath ?? job.inputUrl;
  if (!input) {
    setStatus(job, 'error', { error: 'No input available for this job' });
    return;
  }

  if (job.engine === 'ytdlp') {
    await startYtDlpJob(job, opts);
    return;
  }

  const ext = opts.kind === 'audio' ? opts.container : opts.container;
  const outName = `output-${Date.now()}.${ext}`;
  const outputPath = path.join(job.dir, outName);
  job.outputPath = outputPath;
  job.fileName = outName;
  job.abort = new AbortController();

  setStatus(job, 'processing', { progress: 0, stage: 'Starting encoder…' });

  const { code, stderrTail } = await runFfmpeg({
    input,
    output: outputPath,
    kind: opts.kind,
    container: opts.container as any,
    height: opts.height,
    audioBitrate: opts.audioBitrate,
    durationSec: job.meta?.duration,
    signal: job.abort.signal,
    onProgress: (pct) => {
      job.progress = pct;
      job.stage = `Encoding ${pct}%`;
      emit(job);
    },
  });

  if (job.status === 'cancelled') return;

  if (code === 0 && fs.existsSync(outputPath) && fs.statSync(outputPath).size > 0) {
    job.outputSize = fs.statSync(outputPath).size;
    setStatus(job, 'done', { progress: 100, stage: 'Complete' });
  } else {
    const cancelled = job.abort.signal.aborted;
    setStatus(job, cancelled ? 'cancelled' : 'error', {
      error: cancelled ? 'Cancelled by user' : `FFmpeg failed (code ${code}): ${stderrTail.slice(-300)}`,
    });
    try {
      fs.rmSync(outputPath, { force: true });
    } catch {}
  }
}

async function startYtDlpJob(
  job: JobRecord,
  opts: { container: string; ytdlp?: { container: 'mp4' | 'webm' | 'mkv' | 'mp3' | 'wav'; height?: number; audioOnly?: boolean } }
): Promise<void> {
  const url = job.inputUrl;
  if (!url) {
    setStatus(job, 'error', { error: 'No source URL for this job' });
    return;
  }
  job.abort = new AbortController();
  const spec: { container: 'mp4' | 'webm' | 'mkv' | 'mp3' | 'wav'; height?: number; audioOnly?: boolean } =
    opts.ytdlp ?? { container: opts.container as 'mp4' };
  setStatus(job, 'processing', { progress: 0, stage: 'Fetching video info…' });

  // Try the client that worked at analysis time first, then fall back to others
  const clients = [...new Set([job.ytClient, ...YTDLP_CLIENTS].filter(Boolean) as string[])];
  let code: number | null = 1;
  let stderrTail = '';
  let outputPath: string | undefined;
  for (const client of clients) {
    if (job.abort.signal.aborted) break;
    setStatus(job, 'processing', { progress: 0, stage: `Fetching video info (${client})…` });
    const r = await runYtDlp({
      url,
      outDir: job.dir,
      container: spec.container,
      height: spec.height,
      audioOnly: spec.audioOnly,
      client,
      signal: job.abort.signal,
      onProgress: (pct, stage) => {
        if (pct >= 0) job.progress = pct;
        job.stage = stage;
        emit(job);
      },
    });
    code = r.code;
    stderrTail = r.stderrTail;
    outputPath = r.outputPath;
    if (code === 0 && outputPath) break;
    // clean partial output before next client attempt
    try {
      for (const f of fs.readdirSync(job.dir)) {
        if (f.startsWith('output.')) fs.rmSync(path.join(job.dir, f), { force: true });
      }
    } catch {}
  }

  if (job.status === 'cancelled') return;

  if (code === 0 && outputPath && fs.existsSync(outputPath) && fs.statSync(outputPath).size > 0) {
    job.outputPath = outputPath;
    job.fileName = path.basename(outputPath);
    job.outputSize = fs.statSync(outputPath).size;
    setStatus(job, 'done', { progress: 100, stage: 'Complete' });
  } else {
    const cancelled = job.abort?.signal.aborted;
    setStatus(job, cancelled ? 'cancelled' : 'error', {
      error: cancelled
        ? 'Cancelled by user'
        : `yt-dlp failed (code ${code}): ${stderrTail.slice(-300)}`,
    });
  }
}

export function cancelJob(job: JobRecord) {
  if (job.status === 'processing' || job.status === 'queued' || job.status === 'probing') {
    job.abort?.abort();
    setStatus(job, 'cancelled');
  }
}

export function deleteJob(job: JobRecord) {
  cancelJob(job);
  try {
    fs.rmSync(job.dir, { recursive: true, force: true });
  } catch {}
  JOBS.delete(job.id);
}

// Cleanup old job dirs on boot and hourly
export function cleanupOldJobs(maxAgeMs = 60 * 60 * 1000) {
  const now = Date.now();
  for (const job of JOBS.values()) {
    if (now - job.createdAt > maxAgeMs) deleteJob(job);
  }
  try {
    for (const d of fs.readdirSync(TMP_ROOT)) {
      const p = path.join(TMP_ROOT, d);
      try {
        if (fs.statSync(p).mtimeMs < now - maxAgeMs) fs.rmSync(p, { recursive: true, force: true });
      } catch {}
    }
  } catch {}
}

cleanupOldJobs();
setInterval(cleanupOldJobs, 60 * 60 * 1000).unref();
