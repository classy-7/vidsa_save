import { Link } from 'react-router-dom';
import { RELATED_TOOLS } from '../lib/nav';

export default function RelatedTools() {
  return (
    <section className="mx-auto max-w-6xl px-4" aria-labelledby="related-heading">
      <h2 id="related-heading" className="text-center text-2xl font-extrabold text-ink md:text-3xl">
        Related YouTube Tools
      </h2>
      <p className="mx-auto mt-3 max-w-2xl text-center text-sm text-ink-soft">
        Every tool opens its own page with presets tuned for that task.
      </p>
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {RELATED_TOOLS.map((t) => (
          <Link
            key={t.to}
            to={t.to}
            className="group rounded-2xl border border-line bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lg"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-600 group-hover:text-white">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
                  <path d="M4 4l14 8-14 8V4z" />
                </svg>
              </span>
              <h3 className="font-bold text-ink transition-colors group-hover:text-brand-600">{t.title}</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">{t.desc}</p>
            <span className="mt-3 inline-block text-sm font-semibold text-brand-600 opacity-0 transition-opacity group-hover:opacity-100">
              Open tool →
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
