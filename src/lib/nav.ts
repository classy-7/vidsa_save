export interface NavChild {
  label: string;
  to: string;
}

export interface NavItem {
  label: string;
  to?: string;
  children?: NavChild[];
}

export const NAV: NavItem[] = [
  { label: 'Home', to: '/' },
  {
    label: 'YouTube',
    children: [
      { label: 'YouTube Downloader', to: '/youtube-downloader' },
      { label: 'YouTube Video Downloader', to: '/youtube-video-downloader' },
      { label: 'YouTube Shorts Downloader', to: '/youtube-shorts-downloader' },
      { label: 'YouTube to MP3', to: '/youtube-to-mp3' },
      { label: 'YouTube to WAV', to: '/youtube-to-wav' },
      { label: 'YouTube Audio Downloader', to: '/youtube-audio-downloader' },
      { label: 'YouTube Song Downloader', to: '/youtube-song-downloader' },
      { label: 'YouTube to MP4', to: '/youtube-to-mp4' },
      { label: 'YouTube Music Downloader', to: '/youtube-music-downloader' },
      { label: 'YouTube Movies Downloader', to: '/youtube-movies-downloader' },
    ],
  },
  {
    label: 'Instagram',
    children: [
      { label: 'Instagram Downloader', to: '/instagram' },
      { label: 'Instagram Video Downloader', to: '/instagram/video' },
      { label: 'Instagram Reels Downloader', to: '/instagram/reels' },
      { label: 'Instagram Photo Downloader', to: '/instagram/photo' },
      { label: 'Instagram Story Downloader', to: '/instagram/story' },
      { label: 'Instagram Carousel Downloader', to: '/instagram/carousel' },
      { label: 'Instagram Profile Downloader', to: '/instagram/profile' },
    ],
  },
  { label: 'Facebook', to: '/facebook' },
  {
    label: 'TikTok',
    children: [
      { label: 'TikTok Downloader', to: '/tiktok' },
      { label: 'TikTok To MP3', to: '/tiktok/to-mp3' },
      { label: 'TikTok Story Downloader', to: '/tiktok/story' },
      { label: 'How to Download TikTok Sounds', to: '/tiktok/sounds' },
    ],
  },
  {
    label: 'Pinterest',
    children: [
      { label: 'Pinterest Video Downloader', to: '/pinterest/video' },
      { label: 'Why Is Pinterest Not Letting Me Download', to: '/pinterest/why-not' },
      { label: 'Pinterest GIF Downloader', to: '/pinterest/gif' },
    ],
  },
  { label: 'Reddit', to: '/reddit' },
  { label: 'Threads', to: '/threads' },
  { label: 'Dailymotion', to: '/dailymotion' },
];

export const LANGUAGES = [
  'English', 'Español', 'العربية', 'Português', 'Indonesia', 'Français', '日本語',
  'Русский', 'Deutsch', '한국어', 'Tiếng Việt', 'Italiano', 'Türkçe', 'বাংলা',
  'தமிழ்', 'ਪੰਜਾਬੀ', 'اُردُو', 'తెలుగు', 'हिंदी', 'Bahasa Melayu', 'ภาษาไทย',
  'မြန်မာဘာသာ',
];

export const RELATED_TOOLS = [
  { title: 'YouTube Video Downloader', to: '/youtube-video-downloader', desc: 'Save YouTube videos in MP4 up to the source resolution.' },
  { title: 'YouTube Downloader', to: '/youtube-downloader', desc: 'The all-in-one YouTube download page.' },
  { title: 'YouTube Shorts Downloader', to: '/youtube-shorts-downloader', desc: 'Download YouTube Shorts as MP4 or extract audio.' },
  { title: 'YouTube to MP3', to: '/youtube-to-mp3', desc: 'Convert your own videos to MP3 audio.' },
  { title: 'YouTube Audio Downloader', to: '/youtube-audio-downloader', desc: 'Extract high-quality audio tracks.' },
  { title: 'YouTube Song Downloader', to: '/youtube-song-downloader', desc: 'Save audio from music videos you have rights to.' },
  { title: 'YouTube to MP4', to: '/youtube-to-mp4', desc: 'Convert video files to MP4 (H.264 + AAC).' },
  { title: 'YouTube Music Downloader', to: '/youtube-music-downloader', desc: 'Audio-focused conversion for music content.' },
  { title: 'YouTube Movies Downloader', to: '/youtube-movies-downloader', desc: 'Process long-form video files you own.' },
];

export interface Platform {
  name: string;
  to: string;
  desc: string;
  icon: string; // simple glyph/letter fallback; real brand colors via gradient
  grad: string;
}

export const PLATFORMS: Platform[] = [
  { name: 'YouTube', to: '/', desc: 'Analyze YouTube links and process your own video files.', icon: '▶', grad: 'from-red-500 to-red-600' },
  { name: 'Facebook', to: '/facebook', desc: 'Facebook video tools — coming soon.', icon: 'f', grad: 'from-blue-600 to-blue-700' },
  { name: 'TikTok', to: '/tiktok', desc: 'TikTok video tools — coming soon.', icon: '♪', grad: 'from-gray-900 to-gray-700' },
  { name: 'Instagram', to: '/instagram', desc: 'Instagram media tools — coming soon.', icon: '◉', grad: 'from-pink-500 via-purple-500 to-orange-400' },
  { name: 'Pinterest', to: '/pinterest', desc: 'Pinterest media tools — coming soon.', icon: 'P', grad: 'from-red-600 to-red-700' },
  { name: 'Reddit', to: '/reddit', desc: 'Reddit video tools — coming soon.', icon: '👁', grad: 'from-orange-500 to-orange-600' },
  { name: 'Threads', to: '/threads', desc: 'Threads video tools — coming soon.', icon: '@', grad: 'from-gray-800 to-gray-600' },
  { name: 'Dailymotion', to: '/dailymotion', desc: 'Dailymotion video tools — coming soon.', icon: '▶', grad: 'from-blue-500 to-cyan-500' },
  { name: 'X', to: '/x', desc: 'X (Twitter) video tools — coming soon.', icon: '𝕏', grad: 'from-gray-900 to-black' },
];
