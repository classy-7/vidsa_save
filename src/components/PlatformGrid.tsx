import { Link } from 'react-router-dom';
import { PLATFORMS } from '../lib/nav';

export default function PlatformGrid() {
  return (
    <section className="mx-auto max-w-6xl px-4" aria-labelledby="platforms-heading">
      <h2 id="platforms-heading" className="text-center text-2xl font-extrabold text-ink md:text-3xl">
        Supported Platforms
      </h2>
      <p className="mx-auto mt-3 max-w-2xl text-center text-sm text-ink-soft">
        Video tools for the platforms people use most. Only authorized integrations are live; the rest are on the way.
      </p>
      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {PLATFORMS.map((p) => (
          <Link
            key={p.name}
            to={p.to}
            className="group rounded-2xl border border-line bg-white p-5 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lg"
          >
            <span
              className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${p.grad} text-2xl font-black text-white shadow`}
              aria-hidden="true"
            >
              {p.icon}
            </span>
            <h3 className="mt-3 font-bold text-ink group-hover:text-brand-600">{p.name}</h3>
            <p className="mt-1 text-xs leading-relaxed text-ink-soft">{p.desc}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
