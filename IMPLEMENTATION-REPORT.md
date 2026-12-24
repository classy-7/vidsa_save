# Implementation Report — VidSave Rebuild

Date: 2026-12-24 · Project moved to `D:\VIDSAVE-DEVIN` because the C: drive had 0 bytes free (see REA-REPORT.md for the reference-site investigation).

## What was built

**Frontend** (React 19 + TS + Vite + Tailwind 4 + React Router 7, `src/`):
- `components/Header.tsx` — dark sticky header, logo, working desktop dropdowns (YouTube×10, Instagram×7, TikTok×4, Pinterest×3), single links (Facebook/Reddit/Threads/Dailymotion), language selector, mobile hamburger drawer with accordions.
- `components/Downloader.tsx` — URL input (validation, Paste, Clear, Enter-to-submit), drag & drop / browse upload (≤2 GB), analyzing spinner, error alerts, result panel with metadata card + Video/Audio format tabs + per-format Download buttons, live job progress (SSE), Cancel/Retry, "Save file" link.
- `components/{RelatedTools,PlatformGrid,HowTo,FAQ,Footer}.tsx` + `pages/{HomePage,ToolPage,PlatformPage,LegalPage}.tsx`.
- Routes: `/` + 10 YouTube tool routes (each with own title/preset), platform routes (`/facebook`, `/tiktok`, `/instagram[/…]`, `/pinterest[/…]`, `/reddit`, `/threads`, `/dailymotion`, `/x`) with coming-soon state, `/privacy`, `/terms`.

**Backend** (`server/`, Express + TS via tsx):
- `index.ts` — routes, per-IP rate limiting (20/min analyze, 30/min jobs), multer disk upload, SSE endpoint, SPA static serving in prod.
- `media.ts` — ffprobe JSON parsing, ffmpeg runner with `-progress pipe:1` percent reporting and AbortSignal cancel.
- `formats.ts` — generates only legitimately derivable formats: MP4 at each height ≤ source (144p–2160p steps), WebM/MKV at native res, MP3 128/192/320k, WAV; size estimates for audio.
- `jobs.ts` — job registry, SSE pub/sub, temp dirs under `tmp-jobs/`, hourly + boot cleanup.

## Verified end-to-end (real runs, no mocks)

- `POST /api/analyze/upload` on a generated 640×360 H.264/AAC mp4 → correct meta + 9 formats.
- `POST /api/jobs/:id/start` mp4@240p → ffmpeg → `GET .../download` returned valid H.264 426×240 + AAC file.
- WebM output verified: VP9 video + Opus audio via ffprobe.
- MP3 192k extraction verified (121 KB output for 5 s source).
- Cancel mid-encode verified (job at 21% → `cancelled`).
- Remote media URL analysis via ffprobe-over-HTTP verified.
- YouTube URL → official oEmbed metadata + explicit unsupported-download notice.
- Browser UI: URL analyze, invalid-file error state, real file upload → format list → Download → progress → "Save file (93 KB)", Audio tab rows, FAQ accordion aria toggling, desktop dropdown, mobile drawer accordion, tool + platform routes.
- `tsc --noEmit` clean; `vite build` clean; prod server serves SPA fallback.

## Known limitations (honest)

- YouTube/other-platform downloading is not implemented (ToS/authorization); YouTube shows oEmbed preview + notice, platforms show coming-soon + working uploader.
- Bitrate is CRF-based (quality-targeted), not CBR; "estimated size" shown only for audio.
- No thumbnail image is generated for uploads (metadata panel shows icon); YouTube shows oEmbed thumbnail.
- Language selector is UI-complete; non-English locales show "(soon)".
