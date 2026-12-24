export interface VideoMetadata {
  title: string;
  author?: string;
  thumbnail?: string;
  duration?: number; // seconds
  width?: number;
  height?: number;
  bitrate?: number;
  size?: number; // bytes
  hasVideo: boolean;
  hasAudio: boolean;
  videoCodec?: string;
  audioCodec?: string;
  source: 'upload' | 'url' | 'youtube';
}

export interface FormatOption {
  id: string;
  kind: 'video' | 'audio';
  container: 'mp4' | 'webm' | 'mkv' | 'mp3' | 'wav';
  label: string; // e.g. "MP4", "MP3"
  resolution?: string; // e.g. "720P"
  codec?: string;
  bitrate?: string;
  estimatedSizeMB?: number;
  description?: string;
  ytdlp?: { container: 'mp4' | 'webm' | 'mkv' | 'mp3' | 'wav'; height?: number; audioOnly?: boolean };
}

export type JobStatus =
  | 'queued'
  | 'probing'
  | 'processing'
  | 'done'
  | 'error'
  | 'cancelled';

export interface Job {
  id: string;
  status: JobStatus;
  progress: number; // 0-100
  stage?: string;
  meta?: VideoMetadata;
  error?: string;
  outputName?: string;
  outputSize?: number;
  createdAt: number;
}

export interface AnalyzeResult {
  meta: VideoMetadata;
  formats: FormatOption[];
  jobId?: string; // present for upload/url sources that can be processed
  notice?: string;
}
