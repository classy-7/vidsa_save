import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { LANGUAGES, NAV } from '../lib/nav';

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      className={`ml-1 inline h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`}
      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
      aria-hidden="true"
    >
      <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="VidSave home">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
          <path d="M4 4l14 8-14 8V4z" />
        </svg>
      </span>
      <span className="text-xl font-extrabold tracking-tight text-white">
        Vid<span className="text-brand-500">Save</span>
      </span>
    </Link>
  );
}

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [langOpen, setLangOpen] = useState(false);
  const [lang, setLang] = useState('English');
  const [openAcc, setOpenAcc] = useState<string | null>(null);
  const loc = useLocation();
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMobileOpen(false), [loc.pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  return (
    <header className="sticky top-0 z-50 bg-ink-900 shadow-lg">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <div className="flex items-center gap-6">
          <Logo />
          <nav ref={navRef} className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {NAV.map((item) =>
              item.children ? (
                <div key={item.label} className="relative">
                  <button
                    className="flex items-center rounded-md px-3 py-2 text-sm font-medium text-gray-200 transition-colors hover:bg-white/10 hover:text-white"
                    onClick={() => setOpenMenu(openMenu === item.label ? null : item.label)}
                    aria-expanded={openMenu === item.label}
                    aria-haspopup="true"
                  >
                    {item.label}
                    <Chevron open={openMenu === item.label} />
                  </button>
                  {openMenu === item.label && (
                    <div className="drop-in absolute left-0 top-full z-50 mt-1 w-64 rounded-xl border border-line bg-white py-2 shadow-xl">
                      {item.children.map((c) => (
                        <Link
                          key={c.to}
                          to={c.to}
                          className="block px-4 py-2 text-sm text-ink transition-colors hover:bg-brand-50 hover:text-brand-600"
                          onClick={() => setOpenMenu(null)}
                        >
                          {c.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <NavLink
                  key={item.label}
                  to={item.to!}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                      isActive ? 'text-brand-500' : 'text-gray-200 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              )
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {/* Language selector */}
          <div className="relative">
            <button
              className="hidden items-center gap-1 rounded-md border border-white/20 px-3 py-1.5 text-sm text-gray-200 transition-colors hover:bg-white/10 hover:text-white sm:flex"
              onClick={() => setLangOpen((v) => !v)}
              aria-haspopup="listbox"
              aria-expanded={langOpen}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <path d="M2 12h20M12 2a15 15 0 010 20M12 2a15 15 0 000 20" />
              </svg>
              {lang}
              <Chevron open={langOpen} />
            </button>
            {langOpen && (
              <div
                role="listbox"
                className="drop-in absolute right-0 top-full z-50 mt-1 max-h-80 w-48 overflow-y-auto rounded-xl border border-line bg-white py-2 shadow-xl nice-scroll"
              >
                {LANGUAGES.map((l) => (
                  <button
                    key={l}
                    role="option"
                    aria-selected={l === lang}
                    className={`block w-full px-4 py-1.5 text-left text-sm transition-colors hover:bg-brand-50 ${
                      l === lang ? 'font-semibold text-brand-600' : 'text-ink'
                    }`}
                    onClick={() => {
                      setLang(l);
                      setLangOpen(false);
                    }}
                  >
                    {l}
                    {l !== 'English' && <span className="ml-1 text-xs text-gray-400">(soon)</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Hamburger */}
          <button
            className="rounded-md p-2 text-gray-200 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="drop-in border-t border-white/10 bg-ink-900 lg:hidden">
          <nav className="mx-auto max-w-7xl px-4 py-3" aria-label="Mobile navigation">
            {NAV.map((item) =>
              item.children ? (
                <div key={item.label} className="border-b border-white/5">
                  <button
                    className="flex w-full items-center justify-between py-3 text-left text-sm font-medium text-gray-200"
                    onClick={() => setOpenAcc(openAcc === item.label ? null : item.label)}
                    aria-expanded={openAcc === item.label}
                  >
                    {item.label}
                    <Chevron open={openAcc === item.label} />
                  </button>
                  {openAcc === item.label && (
                    <div className="pb-3 pl-3">
                      {item.children.map((c) => (
                        <Link
                          key={c.to}
                          to={c.to}
                          className="block rounded-md px-3 py-2 text-sm text-gray-300 transition-colors hover:bg-white/10 hover:text-white"
                        >
                          {c.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <NavLink
                  key={item.label}
                  to={item.to!}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `block border-b border-white/5 py-3 text-sm font-medium ${
                      isActive ? 'text-brand-500' : 'text-gray-200'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              )
            )}
            <div className="py-3">
              <div className="text-xs font-semibold uppercase tracking-wide text-gray-500">Language</div>
              <select
                className="mt-2 w-full rounded-md border border-white/20 bg-ink-900 px-3 py-2 text-sm text-gray-200"
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                aria-label="Select language"
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
              {lang !== 'English' && (
                <p className="mt-1 text-xs text-gray-500">Additional languages are coming soon.</p>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
