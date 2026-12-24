import type { FormatOption, VideoMetadata } from '../src/lib/types';
import type { ProbeResult } from './media';

const HEIGHT_STEPS = [144, 240, 360, 480, 720, 1080, 1440, 2160];

function fmtMB(bytes?: number): string | undefined {
  if (!bytes || bytes <= 0) return undefined;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function probeToMeta(p: ProbeResult, source: VideoMetadata['source'], extra?: Partial<VideoMetadata>): VideoMetadata {
  return {
    title: extra?.title ?? 'Untitled video',
    author: extra?.author,
    thumbnail: extra?.thumbnail,
    duration: p.duration ? Math.round(p.duration) : undefined,
    width: p.width,
    height: p.height,
    bitrate: p.bit_rate,
    size: p.size,
    hasVideo: p.hasVideo,
    hasAudio: p.hasAudio,
    videoCodec: p.videoCodec,
    audioCodec: p.audioCodec,
    source,
  };
}

// Build the list of legitimately generatable formats from probed source media.
// Resolutions are capped at the source height (never upscale).
export function buildFormats(meta: VideoMetadata, sourceBitrateBps?: number): FormatOption[] {
  const formats: FormatOption[] = [];
  const srcH = meta.height ?? 0;
  const durationSec = meta.duration ?? 0;

  const heights = HEIGHT_STEPS.filter((h) => h <= srcH);
  if (srcH > 0 && !heights.includes(srcH)) heights.push(srcH);
  heights.sort((a, b) => b - a); // descending

  const resLabel = (h?: number) => (h ? `${h}P` : 'ORIGINAL');

  // Estimated output bitrate: scale source video bitrate by pixel ratio (height^2)
  const srcKbps = (sourceBitrateBps ?? meta.bitrate ?? 0) / 1000;
  const estVideoKbps = (h: number): number | undefined => {
    if (srcKbps <= 0 || srcH <= 0) return undefined;
    const videoShare = srcKbps * 0.85; // assume ~85% of container bitrate is video
    const kbps = videoShare * Math.pow(h / srcH, 2);
    return Math.max(100, Math.round(kbps / 50) * 50); // round to 50 kbps
  };
  const brLabel = (h: number): string | undefined => {
    const k = estVideoKbps(h);
    if (!k) return undefined;
    const total = k + 160; // + ~160k audio
    return total >= 1000 ? `~${(total / 1000).toFixed(1)} Mbps est.` : `~${total} kbps est.`;
  };

  if (meta.hasVideo) {
    for (const h of heights) {
      const isNative = h === srcH;
      // MP4 at every resolution
      formats.push({
        id: `mp4-${h}`,
        kind: 'video',
        container: 'mp4',
        label: 'MP4',
        resolution: resLabel(h),
        codec: 'H.264 + AAC',
        bitrate: brLabel(h),
        description: isNative ? 'Original resolution' : `Scaled to ${h}p`,
      });
      if (isNative) {
        formats.push({
          id: 'webm-native',
          kind: 'video',
          container: 'webm',
          label: 'WebM',
          resolution: resLabel(h),
          codec: 'VP9 + Opus',
          bitrate: brLabel(h),
          description: 'Original resolution',
        });
        formats.push({
          id: 'mkv-native',
          kind: 'video',
          container: 'mkv',
          label: 'MKV',
          resolution: resLabel(h),
          codec: 'H.264 + AAC',
          bitrate: brLabel(h),
          description: 'Original resolution',
        });
      }
    }
  }

  if (meta.hasAudio || meta.hasVideo) {
    const kbpsOptions = [320, 192, 128];
    for (const kbps of kbpsOptions) {
      // rough size estimate: kbps * duration
      const estBytes = durationSec > 0 ? (kbps * 1000 * durationSec) / 8 : undefined;
      formats.push({
        id: `mp3-${kbps}`,
        kind: 'audio',
        container: 'mp3',
        label: 'MP3',
        resolution: `${kbps}K`,
        codec: 'MP3',
        bitrate: `${kbps} kbps`,
        estimatedSizeMB: estBytes ? Math.round((estBytes / (1024 * 1024)) * 10) / 10 : undefined,
        description: 'Audio only (no video)',
      });
    }
    const wavBytes = durationSec > 0 ? 1411 * 1000 * durationSec : undefined; // ~44.1k stereo 16-bit
    formats.push({
      id: 'wav',
      kind: 'audio',
      container: 'wav',
      label: 'WAV',
      codec: 'PCM 16-bit',
      bitrate: '1411 kbps',
      estimatedSizeMB: wavBytes ? Math.round((wavBytes / (1024 * 1024)) * 10) / 10 : undefined,
      description: 'Uncompressed audio',
    });
  }

  void fmtMB;
  return formats;
}
