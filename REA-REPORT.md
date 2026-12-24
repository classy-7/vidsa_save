# REA Reverse-Engineering Report — vidssave.com/yt-downloader-4cy

Date: 2026-12-24 · Target: https://vidssave.com/yt-downloader-4cy · Method: live browser DOM/accessibility inspection, resource-timing network observation, hook-based click tracing (REA MCP not registered in this environment; browser evidence used instead).

## 1. Architecture observed

- Frontend: **Next.js** app (App Router, `[locale]` segment → i18n routing). Assets served from `res.vidssave.com/.../_next/static/...`.
- Backend API: separate host `api.vidssave.com`. The only app API call observed:
  - `POST https://api.vidssave.com/api/downloader-api/parse/link` — called after clicking **Download** (analysis) and again when a per-format **Download** button is clicked (fetches the concrete file URL).
- Other traffic: Cloudflare Turnstile (bot check), Microsoft Clarity, Google Analytics, a pushlog SDK, addtoany share widget.
- No WebSocket/SSE observed for progress; downloads resolve to a direct file URL (likely `Content-Disposition: attachment` — browser downloads without navigation; no new tab, no `window.open`/fetch/XHR fired in hooks).

## 2. Page structure (information architecture)

1. **Header** (dark `#12141d`): logo "VidsSave.com" → home, breadcrumb `Home > YouTube Downloader`, "English" language selector (~21 locales), hamburger/close for mobile.
2. **Nav dropdowns** (desktop) + mobile drawer:
   - Home
   - YouTube ▾ → Video Downloader, Downloader, Shorts Downloader, to MP3, to WAV, Audio Downloader, Song Downloader, to MP4, Music Downloader, Movies Downloader
   - Instagram ▾ → Downloader, Video, Reels, Photo, Story, Carousel, Profile
   - Facebook · Reddit · Threads · Dailymotion (single links)
   - TikTok ▾ → Downloader, To MP3, Story Downloader, How to Download TikTok Sounds
   - Pinterest ▾ → Video Downloader, Why Is Pinterest Not Letting Me Download, GIF Downloader
   - Mobile drawer extra: Topic ▾ → Hot Topic; Chrome Extension.
3. **Hero/downloader**: H1 "Free YouTube Downloader", H2 "Download YouTube Online Free", world-icon URL input ("Paste YouTube link") + Download button.
4. **"Relate To YouTube"**: 9 tool cards with icon + title, each linking to its own route.
5. **"Supported Platforms"**: 9 cards (YouTube, Facebook, TikTok, Instagram, Pinterest, Reddit, Threads, Dailymotion, X) with icon, description, link.
6. **"How to Download YouTube"**: two 3-step columns (Mobile App / Desktop) with numbered screenshots.
7. **FAQ**: accessible accordion, 5 questions.
8. **Footer**: columns — Video Downloaders, YouTube Guides, Supported Platforms, Instagram Guides, Pinterest Guides, TikTok Guides, Topic, Policy, Contact, Browser Extension; share/feedback; copyright line.

## 3. Download workflow (observed)

1. Paste URL → Download → `POST /api/downloader-api/parse/link`.
2. Result panel: white card, `border 4px`, `box-shadow rgba(33,33,33,.2) 0 3px 3px`, max-width ~1120px:
   - Left: embedded `youtube.com/embed/{id}` iframe (thumbnail/player), title (line-clamp), duration badge w/ clock icon.
   - Right: grouped lists — "Video" group rows `[MP4 badge (amber #FFAF32)] [144P…2160P] [size e.g. "115.16 MB"] [Fast Download button]`; "Audio" group with MP3 rows.
   - Download button: rounded rect, brand-primary border, "Fast" ribbon tag, download icon + "Download"; hover bg `#D4FBFF`.
3. Row Download → second `parse/link` call → direct file download.

## 4. Design tokens observed

- Page bg `#F5F6FA`; header bg `#12141d`; text `#2d3436`/`#434343`; VidsSave brand `#00c246`; progress `#74e296`; border `#3cc27b`; MP4 badge `#FFAF32`.
- Font: Arial / PingFang SC / Microsoft YaHei. Mobile uses scaled rem units; desktop px. Rounded inputs/buttons, subtle shadows, hover states.

## 5. Honesty notes for rebuild

- YouTube downloading violates YouTube ToS and cannot be legitimately reproduced; the reference relies on a private scraping API. **Our build does not fabricate it.**
- YouTube URL input → metadata via official **YouTube oEmbed** only (title/author/thumbnail — no duration/streams).
- Real processing via **authorized upload / direct media URL** pipeline (FFmpeg/FFprobe): metadata, quality, format conversion, progress, download — fully functional.
- Other platforms → dedicated routes with coming-soon state + upload alternative (no fake buttons).
