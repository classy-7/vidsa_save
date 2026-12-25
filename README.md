# VidSave — Video Downloader & Converter

A responsive video/audio downloader website inspired by VidsSave, with a real FFmpeg processing backend.

> **YouTube mode:** YouTube links are analyzed and downloaded via **yt-dlp** (`bin/yt-dlp.exe`, override with `YTDLP_PATH`; disable with `YTDLP_DISABLE=1`). Resolutions are capped at **1440p**. This may violate YouTube's ToS — use only for content you have rights to. If yt-dlp fails, the site falls back to oEmbed preview + the upload/direct-URL pipeline (FFmpeg).

## Stack

- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS 4 + React Router 7
- **Backend:** Node.js + Express + Multer (uploads) + FFmpeg/FFprobe (processing)
- **Progress:** Server-Sent Events (`/api/jobs/:id/events`)

## Quick start

```bash
npm install
npm run dev        # vite on :5173 (or next free port) + API on :4000
```

Requires `ffmpeg` and `ffprobe` on PATH.

## Production

```bash
npm run build      # tsc + vite build → dist/
npm start          # serves API + built frontend on :4000
```

## Deploy to Render

The repo includes `Dockerfile` (multi-stage: builds frontend, installs FFmpeg + Linux yt-dlp) and `render.yaml`:

1. Push this folder to a Git repo.
2. On Render → **New → Blueprint** → select the repo (or **New Web Service → Docker** with `Dockerfile`).
3. Render injects `PORT`; the app reads it automatically. Health check: `/api/health`.

Notes:
- YouTube downloads use the Linux `yt-dlp` binary installed in the image (PATH fallback; `bin/yt-dlp.exe` is Windows-only and excluded via `.dockerignore`). Override with `YTDLP_PATH`, disable with `YTDLP_DISABLE=1`.
- Temp jobs live in `tmp-jobs/` (ephemeral, cleaned hourly). Max upload 2 GB — Render instance disk permitting.
- YouTube may rate-limit/block datacenter IPs; the app falls back to oEmbed preview automatically.

## API

| Endpoint | Purpose |
|---|---|
| `POST /api/analyze/url` | Analyze a YouTube link (oEmbed) or direct media URL (ffprobe) |
| `POST /api/analyze/upload` | Upload a media file (multipart `file`, ≤2 GB) → probe + formats |
| `POST /api/jobs/:id/start` | Start conversion `{kind, container, height?, audioBitrate?}` |
| `GET /api/jobs/:id/events` | SSE stream of job status/progress |
| `POST /api/jobs/:id/cancel` | Cancel a running job |
| `GET /api/jobs/:id/download` | Download the finished file |
| `DELETE /api/jobs/:id` | Delete job + temp files |

## Features

- URL validation, paste/clear, drag & drop upload, loading/error states
- Video metadata panel (thumbnail, title, duration, resolution, codecs, size)
- Formats: MP4 (H.264+AAC), WebM (VP9+Opus), MKV · resolutions 144p–source (never upscales)
- Audio: MP3 128/192/320 kbps, WAV PCM 16-bit
- Real progress %, cancel, retry, ETA-free honest status, automatic temp cleanup (~1 h)
- Rate limiting, 2 GB upload cap, no secrets/paths exposed to the client
- Working nav dropdowns, mobile drawer, language selector, FAQ accordion, 10 tool routes, 9 platform routes
# vidsa_save
