import { useParams, Link } from 'react-router-dom';
import { PLATFORMS } from '../lib/nav';
import Downloader from '../components/Downloader';
import FAQ from '../components/FAQ';

const EXTRA_PAGES: Record<string, { title: string; desc: string }> = {
  'instagram/video': { title: 'Instagram Video Downloader', desc: 'Instagram video downloads are not yet available through an authorized integration.' },
  'instagram/reels': { title: 'Instagram Reels Downloader', desc: 'Instagram Reels downloads are not yet available through an authorized integration.' },
  'instagram/photo': { title: 'Instagram Photo Downloader', desc: 'Instagram photo downloads are not yet available through an authorized integration.' },
  'instagram/story': { title: 'Instagram Story Downloader', desc: 'Instagram Story downloads are not yet available through an authorized integration.' },
  'instagram/carousel': { title: 'Instagram Carousel Downloader', desc: 'Instagram carousel downloads are not yet available through an authorized integration.' },
  'instagram/profile': { title: 'Instagram Profile Downloader', desc: 'Instagram profile downloads are not yet available through an authorized integration.' },
  'tiktok/to-mp3': { title: 'TikTok To MP3', desc: 'TikTok audio downloads are not yet available through an authorized integration.' },
  'tiktok/story': { title: 'TikTok Story Downloader', desc: 'TikTok Story downloads are not yet available through an authorized integration.' },
  'tiktok/sounds': { title: 'How to Download TikTok Sounds', desc: 'A guide to saving TikTok sounds you have the rights to.' },
  'pinterest/video': { title: 'Pinterest Video Downloader', desc: 'Pinterest video downloads are not yet available through an authorized integration.' },
  'pinterest/why-not': { title: 'Why Is Pinterest Not Letting Me Download', desc: 'Common reasons Pinterest blocks downloads and what you can do.' },
  'pinterest/gif': { title: 'Pinterest GIF Downloader', desc: 'Pinterest GIF downloads are not yet available through an authorized integration.' },
};

export default function PlatformPage() {
  const params = useParams();
  const seg = [params.p1, params.p2].filter(Boolean).join('/');
  const extra = EXTRA_PAGES[seg];
  const platform = PLATFORMS.find((p) => p.to.slice(1) === params.p1);

  const title = extra?.title ?? platform?.name ?? 'Platform';
  const desc =
    extra?.desc ??
    (platform
      ? `${platform.name} support is coming soon. In the meantime you can process your own files below.`
      : 'This page is coming soon.');

  return (
    <main>
      <section className="bg-gradient-to-b from-brand-50/60 to-page px-4 pb-10 pt-10 md:pt-14">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-ink md:text-4xl">{title}</h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-ink-soft md:text-base">{desc}</p>
        </div>
        <div className="mx-auto mt-8 max-w-4xl">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-800">
            <strong>Coming soon:</strong> we only integrate platforms through authorized APIs. Until then, use the
            uploader below to process video files you own.
          </div>
          <div className="mt-4">
            <Downloader />
          </div>
        </div>
      </section>
      <div className="py-14">
        <section className="mx-auto max-w-4xl px-4">
          <h2 className="text-xl font-extrabold text-ink">Other platforms</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {PLATFORMS.map((p) => (
              <Link
                key={p.name}
                to={p.to}
                className="rounded-full border border-line bg-white px-4 py-1.5 text-sm font-medium text-ink-soft transition-colors hover:border-brand-300 hover:text-brand-600"
              >
                {p.name}
              </Link>
            ))}
          </div>
        </section>
        <div className="mt-14">
          <FAQ />
        </div>
      </div>
    </main>
  );
}
