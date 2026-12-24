import { spawn } from 'node:child_process';

export interface ProbeResult {
  duration?: number;
  width?: number;
  height?: number;
  bit_rate?: number;
  size?: number;
  videoCodec?: string;
  audioCodec?: string;
  hasVideo: boolean;
  hasAudio: boolean;
}

function run(cmd: string, args: string[], timeoutMs = 20000): Promise<{ code: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const p = spawn(cmd, args, { windowsHide: true });
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => {
      p.kill('SIGKILL');
      resolve({ code: null, stdout, stderr: stderr + '\n[timeout]' });
    }, timeoutMs);
    p.stdout.on('data', (d) => (stdout += d.toString()));
    p.stderr.on('data', (d) => (stderr += d.toString()));
    p.on('error', (e) => {
      clearTimeout(timer);
      resolve({ code: null, stdout, stderr: String(e) });
    });
    p.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
  });
}

export async function ffprobe(input: string, timeoutMs = 30000): Promise<ProbeResult | null> {
  const { code, stdout } = await run(
    'ffprobe',
    ['-v', 'quiet', '-print_format', 'json', '-show_format', '-show_streams', input],
    timeoutMs
  );
  if (code !== 0 || !stdout.trim()) return null;
  try {
    const j = JSON.parse(stdout);
    const streams: any[] = j.streams || [];
    const v =
      streams.find((s) => s.codec_type === 'video' && !['mjpeg', 'png', 'webp'].includes(s.codec_name)) ||
      streams.find((s) => s.codec_type === 'video');
    const a = streams.find((s) => s.codec_type === 'audio');
    const fmt = j.format || {};
    return {
      duration: fmt.duration ? parseFloat(fmt.duration) : v?.duration ? parseFloat(v.duration) : undefined,
      width: v?.width,
      height: v?.height,
      bit_rate: fmt.bit_rate ? parseInt(fmt.bit_rate, 10) : undefined,
      size: fmt.size ? parseInt(fmt.size, 10) : undefined,
      videoCodec: v?.codec_name,
      audioCodec: a?.codec_name,
      hasVideo: !!v,
      hasAudio: !!a,
    };
  } catch {
    return null;
  }
}

export interface FfmpegOptions {
  input: string;
  output: string;
  kind: 'video' | 'audio';
  container: 'mp4' | 'webm' | 'mkv' | 'mp3' | 'wav';
  height?: number; // target video height; undefined = native
  audioBitrate?: number; // kbps for mp3
  durationSec?: number; // source duration, for progress %
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

export function runFfmpeg(opts: FfmpegOptions): Promise<{ code: number | null; stderrTail: string }> {
  const args: string[] = ['-hide_banner', '-nostdin', '-y', '-i', opts.input];

  if (opts.kind === 'audio') {
    args.push('-vn');
    if (opts.container === 'mp3') {
      args.push('-c:a', 'libmp3lame', '-b:a', `${opts.audioBitrate ?? 192}k`);
    } else {
      args.push('-c:a', 'pcm_s16le');
    }
  } else {
    if (opts.height) {
      args.push('-vf', `scale=-2:${opts.height}`);
    }
    if (opts.container === 'webm') {
      args.push('-c:v', 'libvpx-vp9', '-deadline', 'realtime', '-cpu-used', '8', '-crf', '33', '-row-mt', '1');
      args.push('-c:a', 'libopus', '-b:a', '128k');
    } else if (opts.container === 'mkv') {
      args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23');
      args.push('-c:a', 'aac', '-b:a', '160k');
    } else {
      args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p');
      args.push('-c:a', 'aac', '-b:a', '160k');
      args.push('-movflags', '+faststart');
    }
  }

  args.push('-progress', 'pipe:1', '-nostats', opts.output);

  return new Promise((resolve) => {
    const p = spawn('ffmpeg', args, { windowsHide: true });
    let stderrTail = '';
    let buf = '';
    let lastPct = -1;

    const onAbort = () => p.kill('SIGKILL');
    opts.signal?.addEventListener('abort', onAbort, { once: true });

    const handleLine = (line: string) => {
      const m = line.match(/^out_time_us=(\d+)/);
      if (m && opts.onProgress && opts.durationSec && opts.durationSec > 0) {
        const us = parseInt(m[1], 10);
        const pct = Math.min(99, Math.round((us / 1_000_000 / opts.durationSec) * 100));
        if (pct !== lastPct) {
          lastPct = pct;
          opts.onProgress(pct);
        }
      }
    };

    p.stdout.on('data', (d) => {
      buf += d.toString();
      const lines = buf.split('\n');
      buf = lines.pop() || '';
      for (const line of lines) handleLine(line.trim());
    });

    p.stderr.on('data', (d) => {
      const s = d.toString();
      stderrTail = (stderrTail + s).slice(-4000);
    });

    p.on('error', (e) => {
      opts.signal?.removeEventListener('abort', onAbort);
      resolve({ code: null, stderrTail: String(e) });
    });
    p.on('close', (code) => {
      opts.signal?.removeEventListener('abort', onAbort);
      resolve({ code, stderrTail });
    });
  });
}
