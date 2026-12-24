import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import ToolPage from './pages/ToolPage';
import PlatformPage from './pages/PlatformPage';
import { PrivacyPage, TermsPage } from './pages/LegalPage';

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col">
        <Header />
        <div className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/youtube-downloader" element={<ToolPage slug="youtube-downloader" />} />
            <Route path="/youtube-video-downloader" element={<ToolPage slug="youtube-video-downloader" />} />
            <Route path="/youtube-shorts-downloader" element={<ToolPage slug="youtube-shorts-downloader" />} />
            <Route path="/youtube-to-mp3" element={<ToolPage slug="youtube-to-mp3" />} />
            <Route path="/youtube-to-wav" element={<ToolPage slug="youtube-to-wav" />} />
            <Route path="/youtube-audio-downloader" element={<ToolPage slug="youtube-audio-downloader" />} />
            <Route path="/youtube-song-downloader" element={<ToolPage slug="youtube-song-downloader" />} />
            <Route path="/youtube-to-mp4" element={<ToolPage slug="youtube-to-mp4" />} />
            <Route path="/youtube-music-downloader" element={<ToolPage slug="youtube-music-downloader" />} />
            <Route path="/youtube-movies-downloader" element={<ToolPage slug="youtube-movies-downloader" />} />
            <Route path="/:p1/:p2" element={<PlatformPage />} />
            <Route path="/:p1" element={<PlatformPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </div>
        <Footer />
      </div>
    </BrowserRouter>
  );
}
