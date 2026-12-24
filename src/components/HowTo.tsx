const MOBILE_STEPS = [
  {
    title: 'Copy the video link',
    body: 'Open the video in your browser or app, tap Share, then Copy link to copy the URL.',
  },
  {
    title: 'Paste it here',
    body: 'Paste the link into the downloader above and tap the Paste button if needed.',
  },
  {
    title: 'Pick a format & download',
    body: 'Choose a resolution or audio format from the list and tap Download. The file saves to your device when ready.',
  },
];

const DESKTOP_STEPS = [
  {
    title: 'Copy the video URL',
    body: 'Right-click the video or use the Share button, then choose Copy video URL / Copy link address.',
  },
  {
    title: 'Paste & analyze',
    body: 'Paste the URL into the input field and click Download to analyze the media.',
  },
  {
    title: 'Choose quality & save',
    body: 'Select MP4/WebM/MKV or MP3/WAV at your preferred quality and click Download on that row.',
  },
];

function Steps({ title, steps, accent }: { title: string; steps: { title: string; body: string }[]; accent: string }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-6 shadow-sm">
      <h3 className="text-lg font-extrabold text-ink">{title}</h3>
      <ol className="mt-5 space-y-5">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-4">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${accent} text-sm font-extrabold text-white`}>
              {i + 1}
            </div>
            <div>
              <div className="font-bold text-ink">{s.title}</div>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function HowTo() {
  return (
    <section className="mx-auto max-w-5xl px-4" aria-labelledby="howto-heading">
      <h2 id="howto-heading" className="text-center text-2xl font-extrabold text-ink md:text-3xl">
        How to Download &amp; Convert Videos
      </h2>
      <p className="mx-auto mt-3 max-w-2xl text-center text-sm text-ink-soft">
        Works the same on mobile and desktop. Only process files and links you are authorized to use.
      </p>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Steps title="On Mobile" steps={MOBILE_STEPS} accent="bg-brand-600" />
        <Steps title="On Desktop" steps={DESKTOP_STEPS} accent="bg-ink-900" />
      </div>
    </section>
  );
}
