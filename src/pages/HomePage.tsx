import Downloader from '../components/Downloader';
import RelatedTools from '../components/RelatedTools';
import PlatformGrid from '../components/PlatformGrid';
import HowTo from '../components/HowTo';
import FAQ from '../components/FAQ';

export default function HomePage() {
  return (
    <main>
      {/* Hero + downloader */}
      <section className="bg-gradient-to-b from-brand-50/60 to-page px-4 pb-10 pt-10 md:pt-14">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-ink md:text-4xl">
            Free Video Downloader &amp; Converter
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-ink-soft md:text-base">
            Analyze links and convert your own videos to MP4, WebM, MKV, MP3 or WAV — fast and private.
          </p>
        </div>
        <div className="mx-auto mt-8 max-w-4xl">
          <Downloader />
        </div>
      </section>

      <div className="space-y-16 py-14">
        <RelatedTools />
        <PlatformGrid />
        <HowTo />
        <FAQ />
      </div>
    </main>
  );
}
