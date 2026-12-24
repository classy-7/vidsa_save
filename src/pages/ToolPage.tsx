import { Navigate } from 'react-router-dom';
import Downloader from '../components/Downloader';
import FAQ from '../components/FAQ';
import HowTo from '../components/HowTo';
import RelatedTools from '../components/RelatedTools';

interface ToolDef {
  title: string;
  subtitle: string;
  defaultKind?: 'video' | 'audio';
}

const TOOLS: Record<string, ToolDef> = {
  'youtube-downloader': {
    title: 'YouTube Downloader',
    subtitle: 'Paste a YouTube link to preview info via the official oEmbed API, or upload your own file to convert.',
  },
  'youtube-video-downloader': {
    title: 'YouTube Video Downloader',
    subtitle: 'Convert your own video files to MP4, WebM or MKV at the resolution you choose.',
    defaultKind: 'video',
  },
  'youtube-shorts-downloader': {
    title: 'YouTube Shorts Downloader',
    subtitle: 'Upload a Shorts video file you own and export it as MP4 or extract audio.',
    defaultKind: 'video',
  },
  'youtube-to-mp3': {
    title: 'YouTube to MP3',
    subtitle: 'Extract audio from your own video files as MP3 at 128, 192 or 320 kbps.',
    defaultKind: 'audio',
  },
  'youtube-to-wav': {
    title: 'YouTube to WAV',
    subtitle: 'Convert your own videos to uncompressed WAV audio (PCM 16-bit).',
    defaultKind: 'audio',
  },
  'youtube-audio-downloader': {
    title: 'YouTube Audio Downloader',
    subtitle: 'Pull the audio track out of videos you are authorized to process.',
    defaultKind: 'audio',
  },
  'youtube-song-downloader': {
    title: 'YouTube Song Downloader',
    subtitle: 'Audio extraction tuned for music videos you own the rights to.',
    defaultKind: 'audio',
  },
  'youtube-to-mp4': {
    title: 'YouTube to MP4',
    subtitle: 'Convert your own videos to widely-compatible MP4 (H.264 + AAC).',
    defaultKind: 'video',
  },
  'youtube-music-downloader': {
    title: 'YouTube Music Downloader',
    subtitle: 'Audio-focused conversion for music content you own.',
    defaultKind: 'audio',
  },
  'youtube-movies-downloader': {
    title: 'YouTube Movies Downloader',
    subtitle: 'Process long-form video files you own into MP4, MKV or WebM.',
    defaultKind: 'video',
  },
};

export default function ToolPage({ slug }: { slug: string }) {
  const tool = TOOLS[slug];
  if (!tool) return <Navigate to="/" replace />;

  return (
    <main>
      <section className="bg-gradient-to-b from-brand-50/60 to-page px-4 pb-10 pt-10 md:pt-14">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-ink md:text-4xl">{tool.title}</h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-ink-soft md:text-base">{tool.subtitle}</p>
        </div>
        <div className="mx-auto mt-8 max-w-4xl">
          <Downloader defaultKind={tool.defaultKind} />
        </div>
      </section>
      <div className="space-y-16 py-14">
        <RelatedTools />
        <HowTo />
        <FAQ />
      </div>
    </main>
  );
}
