import type { AnalyzeResult, Job } from './types';

const BASE = '/api';

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  analyzeUrl: (url: string) =>
    req<AnalyzeResult>('/analyze/url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    }),

  upload: async (file: File): Promise<AnalyzeResult> => {
    const fd = new FormData();
    fd.append('file', file);
    return req<AnalyzeResult>('/analyze/upload', { method: 'POST', body: fd });
  },

  startJob: (jobId: string, format: FormatOptionLike) =>
    req<{ ok: boolean }>(`/jobs/${jobId}/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(format),
    }),

  getJob: (jobId: string) => req<Job>(`/jobs/${jobId}`),

  cancelJob: (jobId: string) =>
    req<{ ok: boolean }>(`/jobs/${jobId}/cancel`, { method: 'POST' }),

  downloadUrl: (jobId: string) => `${BASE}/jobs/${jobId}/download`,
};

export interface FormatOptionLike {
  kind: 'video' | 'audio';
  container: string;
  height?: number;
  audioBitrate?: number;
  ytdlp?: { container: 'mp4' | 'webm' | 'mkv' | 'mp3' | 'wav'; height?: number; audioOnly?: boolean };
}
