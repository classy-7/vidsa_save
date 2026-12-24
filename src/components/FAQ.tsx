import { useState } from 'react';

const FAQS = [
  {
    q: 'How do I use the downloader?',
    a: 'Paste a video link into the input and click Download to analyze it, or drag & drop a video/audio file you own. For supported sources, pick a format and resolution, then click Download on the format row. Processing runs on our servers and you get a download link when it finishes.',
  },
  {
    q: 'Can I download YouTube videos?',
    a: 'Yes — YouTube links are analyzed with yt-dlp, and you can download MP4/WebM/MKV up to 1440p or extract MP3/WAV audio. Note that downloading YouTube videos may violate YouTube\'s Terms of Service; only download content you own or are authorized to use. If yt-dlp fails (YouTube changes things often), fall back to uploading your own file.',
  },
  {
    q: 'What video and audio formats are supported?',
    a: 'Video: MP4 (H.264 + AAC), WebM (VP9 + Opus) and MKV. Audio: MP3 at 128/192/320 kbps and uncompressed WAV (PCM 16-bit). Uploads accept MP4, WebM, MKV, MOV, AVI, MP3, WAV, M4A, FLAC, OGG and more — anything FFmpeg can read.',
  },
  {
    q: 'What resolutions are available?',
    a: '144p, 240p, 360p, 480p, 720p HD, 1080p Full HD, 1440p QHD and higher — but only up to the source resolution. We never upscale: options are generated from what is genuinely in your file, and higher-bitrate output does not restore detail that was never there.',
  },
  {
    q: 'How do I extract just the audio?',
    a: 'Open the Audio tab in the results panel and choose MP3 (128/192/320 kbps) or WAV. The server strips the video stream and encodes only the audio track.',
  },
  {
    q: 'Why did my download fail?',
    a: 'Common causes: the file is still uploading/processing, the format was cancelled, the source file is corrupt or uses a codec FFmpeg cannot decode, or the job expired (files are kept for about 1 hour). Use the Retry button, or re-upload the file.',
  },
  {
    q: 'Will quality be lost when converting?',
    a: 'Re-encoding always involves some generation loss. We use efficient presets (H.264 CRF 23, VP9 realtime, LAME VBR for MP3) to keep quality high. When the container already matches we still transcode for compatibility; quality options reflect real scaling of your source, not artificial enhancement.',
  },
  {
    q: 'Does it work on mobile?',
    a: 'Yes — the site is fully responsive. On phones you can paste a link or use the file picker to choose a video from your device. Large files may take longer depending on your connection.',
  },
  {
    q: 'Is my data private and secure?',
    a: 'Uploaded files are stored temporarily on our server only while the job runs and are deleted automatically (jobs expire after ~1 hour). We do not sell or share your files. Direct URLs you submit are fetched only to process the media you asked for. Never upload content you do not have the rights to.',
  },
];

export default function FAQ() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="mx-auto max-w-4xl px-4" aria-labelledby="faq-heading">
      <h2 id="faq-heading" className="text-center text-2xl font-extrabold text-ink md:text-3xl">
        Frequently Asked Questions
      </h2>
      <div className="mt-8 space-y-3">
        {FAQS.map((f, i) => {
          const isOpen = open === i;
          return (
            <div key={i} className="overflow-hidden rounded-xl border border-line bg-white shadow-sm">
              <button
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                onClick={() => setOpen(isOpen ? null : i)}
                aria-expanded={isOpen}
                aria-controls={`faq-panel-${i}`}
              >
                <span className="text-sm font-bold text-ink md:text-base">{f.q}</span>
                <svg
                  viewBox="0 0 24 24"
                  className={`h-5 w-5 shrink-0 text-brand-600 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"
                >
                  <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <div id={`faq-panel-${i}`} className={`faq-panel ${isOpen ? 'open' : ''}`}>
                <div>
                  <p className="px-5 pb-4 text-sm leading-relaxed text-ink-soft">{f.a}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
