import { Link } from 'react-router-dom';
import { PLATFORMS, RELATED_TOOLS } from '../lib/nav';

const COLUMNS: { title: string; links: { label: string; to: string }[] }[] = [
  {
    title: 'Video Downloaders',
    links: RELATED_TOOLS.slice(0, 4).map((t) => ({ label: t.title, to: t.to })),
  },
  {
    title: 'More Tools',
    links: RELATED_TOOLS.slice(4).map((t) => ({ label: t.title, to: t.to })),
  },
  {
    title: 'Supported Platforms',
    links: PLATFORMS.map((p) => ({ label: `${p.name} Downloader`, to: p.to })),
  },
  {
    title: 'Policy',
    links: [
      { label: 'Privacy Policy', to: '/privacy' },
      { label: 'Terms of Service', to: '/terms' },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-16 bg-ink-900 text-gray-300">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 py-12 md:grid-cols-4">
        <div className="col-span-2 md:col-span-1">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-white">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                <path d="M4 4l14 8-14 8V4z" />
              </svg>
            </span>
            <span className="text-lg font-extrabold text-white">
              Vid<span className="text-brand-500">Save</span>
            </span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-gray-400">
            Fast, free video &amp; audio tools. Process only content you own or are authorized to use.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h3 className="text-sm font-bold uppercase tracking-wide text-white">{col.title}</h3>
            <ul className="mt-3 space-y-2">
              {col.links.map((l) => (
                <li key={l.to + l.label}>
                  <Link to={l.to} className="text-sm text-gray-400 transition-colors hover:text-brand-500">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-sm text-gray-500 sm:flex-row">
          <span>All rights reserved © {new Date().getFullYear()} VidSave</span>
          <span>Videos are processed locally on our servers — we never store your files permanently.</span>
        </div>
      </div>
    </footer>
  );
}
