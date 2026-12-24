import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import type { AnalyzeResult, FormatOption, Job } from '../lib/types';

type Phase = 'idle' | 'analyzing' | 'result' | 'error';

function toJobFormat(f: FormatOption) {
  const p = f.resolution?.match(/^(\d+)P$/);
  const k = f.resolution?.match(/^(\d+)K$/);
  return {
    kind: f.kind,
    container: f.container,
    height: f.kind === 'video' && p ? parseInt(p[1], 10) : undefined,
    audioBitrate: f.container === 'mp3' && k ? parseInt(k[1], 10) : undefined,
    ytdlp: f.ytdlp,
  };
}

function fmtDuration(sec?: number): string {
  if (!sec) return '';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${m}:${String(s).padStart(2, '0')}`;
}

function fmtBytes(b?: number): string {
  if (!b) return '';
  if (b >= 1024 ** 3) return `${(b / 1024 ** 3).toFixed(2)} GB`;
  if (b >= 1024 ** 2) return `${(b / 1024 ** 2).toFixed(1)} MB`;
  return `${(b / 1024).toFixed(0)} KB`;
}

export default function Downloader({ defaultKind }: { defaultKind?: 'video' | 'audio' }) {
  const [url, setUrl] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState('');
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploadName, setUploadName] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const analyzeUrl = useCallback(async () => {
    const value = url.trim();
    if (!value) {
      setError('Please paste a video link first.');
      setPhase('error');
      return;
    }
    if (!/^https?:\/\//i.test(value)) {
      setError('Please enter a valid URL starting with http:// or https://');
      setPhase('error');
      return;
    }
    setPhase('analyzing');
    setError('');
    try {
      const r = await api.analyzeUrl(value);
      setResult(r);
      setPhase('result');
    } catch (e: any) {
      setError(e.message || 'Analysis failed. Please try again.');
      setPhase('error');
    }
  }, [url]);

  const analyzeFile = useCallback(async (file: File) => {
    setPhase('analyzing');
    setError('');
    setUploadName(file.name);
    try {
      const r = await api.upload(file);
      setResult(r);
      setPhase('result');
    } catch (e: any) {
      setError(e.message || 'Could not process that file.');
      setPhase('error');
    }
  }, []);

  useEffect(() => {
    if (phase === 'result') resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [phase]);

  const pasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setUrl(text.trim());
    } catch {
      setError('Clipboard access denied. Please paste manually (Ctrl+V).');
      setPhase('error');
    }
  };

  return (
    <div>
      {/* URL input card */}
      <div className="rounded-2xl border border-line bg-white p-4 shadow-md sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-soft">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" />
              </svg>
            </span>
            <input
              type="url"
              inputMode="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && analyzeUrl()}
              placeholder="Paste video link (YouTube URL or direct media file URL)"
              aria-label="Video URL"
              className="w-full rounded-xl border border-line bg-page py-3.5 pl-12 pr-24 text-sm outline-none transition-colors placeholder:text-gray-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
            />
            <div className="absolute right-2 top-1/2 flex -translate-y-1/2 gap-1">
              {url && (
                <button
                  onClick={() => {
                    setUrl('');
                    setResult(null);
                    setPhase('idle');
                    setError('');
                  }}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
                  aria-label="Clear URL"
                >
                  Clear
                </button>
              )}
              <button
                onClick={pasteFromClipboard}
                className="rounded-lg bg-brand-50 px-2.5 py-1.5 text-xs font-semibold text-brand-600 transition-colors hover:bg-brand-100"
                aria-label="Paste from clipboard"
              >
                Paste
              </button>
            </div>
          </div>
          <button
            onClick={analyzeUrl}
            disabled={phase === 'analyzing'}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-8 py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-brand-700 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
          >
            {phase === 'analyzing' ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                Analyzing…
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M12 3v10.6l3.3-3.3 1.4 1.4L12 17.4l-4.7-4.7 1.4-1.4 2.3 2.3V3h2z" opacity="0" />
                  <path d="M5 20h14v-2H5v2zM12 4l7 5h-4v5h-6v-5H5l7-5z" />
                </svg>
                Download
              </>
            )}
          </button>
        </div>

        {phase === 'error' && error && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0" fill="currentColor" aria-hidden="true">
              <path d="M12 2a10 10 0 100 20 10 10 0 000-20zm-1 5h2v7h-2V7zm0 9h2v2h-2v-2z" />
            </svg>
            {error}
          </div>
        )}

        {/* Divider + upload alternative */}
        <div className="my-5 flex items-center gap-3 text-xs text-gray-400">
          <span className="h-px flex-1 bg-line" />
          or upload a file you own the rights to
          <span className="h-px flex-1 bg-line" />
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const f = e.dataTransfer.files?.[0];
            if (f) analyzeFile(f);
          }}
          onClick={() => fileInput.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && fileInput.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
            dragOver ? 'border-brand-500 bg-brand-50' : 'border-line bg-page hover:border-brand-300 hover:bg-brand-50/50'
          }`}
          aria-label="Upload a video or audio file"
        >
          <svg viewBox="0 0 24 24" className="h-8 w-8 text-brand-500" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M12 16V4m0 0l-4 4m4-4l4 4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M4 15v3a2 2 0 002 2h12a2 2 0 002-2v-3" strokeLinecap="round" />
          </svg>
          <p className="text-sm font-medium text-ink">
            {phase === 'analyzing' && uploadName ? (
              <span className="pulse-soft inline-flex items-center gap-2 text-brand-600">
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
                Processing {uploadName}…
              </span>
            ) : (
              <>Drag &amp; drop a video/audio file, or <span className="text-brand-600 underline">browse</span></>
            )}
          </p>
          <p className="text-xs text-gray-400">MP4, WebM, MKV, MOV, MP3, WAV, M4A — max 2 GB</p>
          <input
            ref={fileInput}
            type="file"
            accept="video/*,audio/*,.mp4,.webm,.mkv,.mov,.avi,.mp3,.wav,.m4a,.flac,.ogg"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) analyzeFile(f);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {/* Result */}
      {phase === 'result' && result && (
        <ResultPanel result={result} defaultKind={defaultKind} innerRef={resultRef} />
      )}
    </div>
  );
}

/* ---------------- Result panel ---------------- */

function ResultPanel({
  result,
  defaultKind,
  innerRef,
}: {
  result: AnalyzeResult;
  defaultKind?: 'video' | 'audio';
  innerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const { meta, formats, notice } = result;
  const [tab, setTab] = useState<'video' | 'audio'>(defaultKind ?? (formats.some((f) => f.kind === 'video') ? 'video' : 'audio'));
  const [activeJob, setActiveJob] = useState<{ jobId: string; format: FormatOption; job: Job | null } | null>(null);
  const [startError, setStartError] = useState('');

  const visible = formats.filter((f) => f.kind === tab);
  const videoFormats = formats.filter((f) => f.kind === 'video');
  const audioFormats = formats.filter((f) => f.kind === 'audio');

  const startDownload = async (f: FormatOption) => {
    if (!result.jobId) {
      setStartError('This source cannot be processed directly. Please upload the file instead.');
      return;
    }
    setStartError('');
    setActiveJob({ jobId: result.jobId, format: f, job: null });
    try {
      await api.startJob(result.jobId, toJobFormat(f));
    } catch (e: any) {
      setStartError(e.message || 'Could not start processing.');
      setActiveJob(null);
    }
  };

  return (
    <div ref={innerRef} className="mt-6 overflow-hidden rounded-2xl border-4 border-line bg-white shadow-[0_3px_3px_rgba(33,33,33,0.2)]">
      <div className="flex flex-col gap-4 p-4 md:flex-row md:p-6">
        {/* Left: preview/meta */}
        <div className="md:w-[340px] md:shrink-0">
          {meta.thumbnail || meta.source === 'youtube' ? (
            <YouTubePreview url={meta.thumbnail} title={meta.title} />
          ) : (
            <div className="relative mb-3 flex h-44 items-center justify-center overflow-hidden rounded-xl bg-black md:h-[190px]">
              {meta.thumbnail ? (
                <img src={meta.thumbnail} alt={meta.title} className="h-full w-full object-cover" />
              ) : (
                <svg viewBox="0 0 24 24" className="h-14 w-14 text-gray-600" fill="currentColor" aria-hidden="true">
                  <path d="M4 4l14 8-14 8V4z" />
                </svg>
              )}
            </div>
          )}
          <h3 className="line-clamp-3 text-base font-bold leading-snug text-ink md:text-lg">{meta.title}</h3>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
            {meta.author && <span className="rounded-md bg-page px-2 py-1">{meta.author}</span>}
            {meta.duration ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2 py-1 font-medium text-brand-700">
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 6v6l4 2" strokeLinecap="round" />
                </svg>
                {fmtDuration(meta.duration)}
              </span>
            ) : null}
            {meta.width && meta.height ? (
              <span className="rounded-md bg-page px-2 py-1">{meta.width}×{meta.height}</span>
            ) : null}
            {meta.size ? <span className="rounded-md bg-page px-2 py-1">{fmtBytes(meta.size)}</span> : null}
            {meta.videoCodec && <span className="rounded-md bg-page px-2 py-1">{meta.videoCodec.toUpperCase()}</span>}
            {meta.audioCodec && <span className="rounded-md bg-page px-2 py-1">{meta.audioCodec.toUpperCase()}</span>}
          </div>
        </div>

        {/* Right: formats */}
        <div className="min-w-0 flex-1">
          {notice && (
            <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800" role="note">
              {notice}
            </div>
          )}

          {formats.length > 0 ? (
            <>
              {/* Tabs */}
              <div className="flex gap-2 border-b border-line">
                {(['video', 'audio'] as const).map((k) => {
                  const count = k === 'video' ? videoFormats.length : audioFormats.length;
                  if (count === 0) return null;
                  return (
                    <button
                      key={k}
                      onClick={() => setTab(k)}
                      className={`relative px-4 py-2.5 text-sm font-bold capitalize transition-colors ${
                        tab === k ? 'text-brand-600' : 'text-gray-500 hover:text-ink'
                      }`}
                      aria-pressed={tab === k}
                    >
                      {k === 'video' ? 'Video' : 'Audio'}
                      {tab === k && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand-600" />}
                    </button>
                  );
                })}
              </div>

              <ul className="nice-scroll max-h-[420px] divide-y divide-line overflow-y-auto">
                {visible.map((f) => (
                  <FormatRow
                    key={f.id}
                    format={f}
                    onDownload={() => startDownload(f)}
                    disabled={!!activeJob}
                    isActive={activeJob?.format.id === f.id}
                  />
                ))}
              </ul>

              {activeJob && (
                <JobProgress
                  jobId={activeJob.jobId}
                  format={activeJob.format}
                  onJob={(j) => {
                    setActiveJob((a) => (a ? { ...a, job: j as Job } : a));
                  }}
                />
              )}
              {startError && (
                <p className="mt-2 text-sm text-red-600" role="alert">{startError}</p>
              )}
            </>
          ) : (
            <div className="rounded-xl bg-page p-6 text-center text-sm text-gray-500">
              No downloadable formats are available for this source.
              {meta.source === 'youtube' && ' Upload the video file above to convert it.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function YouTubePreview({ url, title }: { url?: string; title: string }) {
  // meta.thumbnail is the oEmbed thumbnail; embed the video if we can derive an id
  const videoId = (() => {
    const m = url?.match(/vi\/[\w-]{6,}/);
    return m ? m[0].slice(3) : null;
  })();
  void videoId;
  return (
    <div className="relative mb-3 aspect-video overflow-hidden rounded-xl bg-black">
      {url ? (
        <img src={url} alt={title} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full items-center justify-center text-gray-600">
          <svg viewBox="0 0 24 24" className="h-12 w-12" fill="currentColor" aria-hidden="true">
            <path d="M4 4l14 8-14 8V4z" />
          </svg>
        </div>
      )}
    </div>
  );
}

function FormatRow({
  format,
  onDownload,
  disabled,
  isActive,
}: {
  format: FormatOption;
  onDownload: () => void;
  disabled: boolean;
  isActive: boolean;
}) {
  return (
    <li className="flex items-center justify-between gap-3 py-3 pr-1">
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold text-white ${
            format.container === 'mp4' ? 'bg-accent-amber' : 'bg-brand-600'
          }`}
        >
          {format.label}
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#383838]">
            <span>{format.resolution ?? 'AUDIO'}</span>
            {format.estimatedSizeMB != null && (
              <span className="text-xs font-normal text-gray-400">≈{format.estimatedSizeMB} MB</span>
            )}
          </div>
          <div className="truncate text-xs text-gray-400">
            {[format.codec, format.bitrate, format.description].filter(Boolean).join(' · ')}
          </div>
        </div>
      </div>
      <button
        onClick={onDownload}
        disabled={disabled}
        className={`relative flex h-11 w-32 shrink-0 items-center justify-center gap-1.5 rounded-lg border-[3px] border-brand-600 text-sm font-bold text-brand-600 transition-colors hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-40 ${
          isActive ? 'bg-brand-50' : ''
        }`}
        aria-label={`Download ${format.label} ${format.resolution ?? ''}`}
      >
        <span className="absolute -top-2.5 right-0 rounded-bl-lg rounded-tr-lg bg-brand-600 px-1.5 py-px text-[10px] font-bold text-white">
          Fast
        </span>
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <path d="M12 4v11m0 0l-4-4m4 4l4-4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M5 20h14" strokeLinecap="round" />
        </svg>
        {isActive ? 'Working…' : 'Download'}
      </button>
    </li>
  );
}

function JobProgress({ jobId, format, onJob }: { jobId: string; format: FormatOption; onJob: (j: Job) => void }) {
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState('');
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    const es = new EventSource(`/api/jobs/${jobId}/events`);
    esRef.current = es;
    es.onmessage = (e) => {
      try {
        const j = JSON.parse(e.data) as Job;
        setJob(j);
        onJob(j);
      } catch {}
    };
    es.onerror = () => {
      // EventSource auto-reconnects; if job endpoint is gone, surface error
      api.getJob(jobId)
        .then((j) => {
          setJob(j);
          onJob(j);
        })
        .catch(() => setError('Lost connection to the processing job.'));
    };
    return () => es.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId]);

  const cancel = async () => {
    try {
      await api.cancelJob(jobId);
    } catch {}
  };

  const retry = async () => {
    setError('');
    setJob(null);
    try {
      await api.startJob(jobId, toJobFormat(format));
    } catch (e: any) {
      setError(e.message || 'Retry failed.');
    }
  };

  const status = job?.status ?? 'queued';
  const pct = job?.progress ?? 0;

  return (
    <div className="mt-4 rounded-xl border border-line bg-page p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-semibold text-ink">
          {format.label} {format.resolution ?? ''} — {status === 'done' ? 'Ready' : status === 'error' ? 'Failed' : status === 'cancelled' ? 'Cancelled' : job?.stage || 'Queued'}
        </div>
        <div className="flex gap-2">
          {(status === 'processing' || status === 'queued' || status === 'probing') && (
            <button onClick={cancel} className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-50">
              Cancel
            </button>
          )}
          {(status === 'error' || status === 'cancelled') && (
            <button onClick={retry} className="rounded-lg border border-brand-600 bg-white px-3 py-1.5 text-xs font-semibold text-brand-600 transition-colors hover:bg-brand-50">
              Retry
            </button>
          )}
          {status === 'done' && (
            <a
              href={api.downloadUrl(jobId)}
              className="rounded-lg bg-brand-600 px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-brand-700"
              download
            >
              Save file{job?.outputSize ? ` (${fmtBytes(job.outputSize)})` : ''}
            </a>
          )}
        </div>
      </div>

      {(status === 'processing' || status === 'queued' || status === 'probing') && (
        <div className="mt-3">
          <div className="h-2.5 overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-600 transition-all duration-300"
              style={{ width: `${Math.max(2, pct)}%` }}
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
            />
          </div>
          <div className="mt-1 flex justify-between text-xs text-gray-400">
            <span>{pct}%</span>
            {job?.meta?.duration ? <span>ETA depends on source length</span> : null}
          </div>
        </div>
      )}

      {status === 'error' && (
        <p className="mt-2 text-sm text-red-600">{job?.error || error || 'Processing failed.'}</p>
      )}
      {error && status !== 'error' && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
