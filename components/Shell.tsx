'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import AgentChat from './AgentChat';
import {
  BrandMark, IconAudit, IconEvents, IconMenu, IconMoon, IconOverview, IconPlus, IconSearch,
  IconSettings, IconSpark, IconSun, IconX,
} from './Icons';

export interface ShellProps {
  user: { name: string; email: string; role: string };
  events: { id: string; name: string }[];
  attention: number;
  aiEnabled: boolean;
  /** A team code is set and this browser has not entered it: viewing only. */
  locked?: boolean;
  children: ReactNode;
}

const NAV = [
  { href: '/overview', label: 'Overview', icon: IconOverview },
  { href: '/events', label: 'Events', icon: IconEvents },
  { href: '/assistant', label: 'Assistant', icon: IconSpark },
];
const NAV_ADMIN = [
  { href: '/audit', label: 'Audit log', icon: IconAudit },
  { href: '/settings', label: 'Settings', icon: IconSettings },
];

/** Shows a toast from anywhere: toast('Saved'). */
export function toast(message: string, kind: 'ok' | 'err' = 'ok') {
  window.dispatchEvent(new CustomEvent('bb-toast', { detail: { message, kind } }));
}

function useTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  }, []);
  const toggle = useCallback(() => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('bb-theme', next); } catch { /* private mode */ }
    setTheme(next);
  }, []);
  return { theme, toggle };
}

export default function Shell({ user, events, attention, aiEnabled, locked, children }: ShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggle } = useTheme();
  const [navOpen, setNavOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [askPrompt, setAskPrompt] = useState<string | undefined>();
  const [toasts, setToasts] = useState<{ id: number; message: string; kind: string }[]>([]);

  useEffect(() => setNavOpen(false), [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setPaletteOpen(false);
        setAskOpen(false);
        setNavOpen(false);
      }
    };
    const onToast = (e: Event) => {
      const { message, kind } = (e as CustomEvent).detail;
      const id = Date.now() + Math.random();
      setToasts((t) => [...t, { id, message, kind }]);
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
    };
    const onAsk = (e: Event) => {
      setAskPrompt((e as CustomEvent).detail?.prompt);
      setAskOpen(true);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('bb-toast', onToast);
    window.addEventListener('bb-ask', onAsk);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('bb-toast', onToast);
      window.removeEventListener('bb-ask', onAsk);
    };
  }, []);

  const isActive = (href: string) => pathname === href || (href !== '/events/new' && pathname.startsWith(`${href}/`));
  const initials = (user.name || user.email).split(/[\s.@]+/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join('');

  const navLink = ({ href, label, icon: Icon }: (typeof NAV)[number]) => (
    <Link key={href} href={href} aria-current={isActive(href) ? 'page' : undefined}>
      <Icon />
      {label}
      {href === '/overview' && attention > 0 && <span className="count" aria-label={`${attention} need attention`}>{attention}</span>}
    </Link>
  );

  return (
    <div className="shell">
      <a href="#main" className="skip-link">Skip to content</a>
      {navOpen && <div className="scrim" onClick={() => setNavOpen(false)} />}
      <aside className={`sidebar ${navOpen ? 'open' : ''}`} aria-label="Main navigation">
        <Link href="/" className="brand">
          <BrandMark className="brand-mark" />
          <span className="brand-name">Basil &amp; Brass<small>RSVP studio</small></span>
        </Link>
        <Link href="/events/new" className="btn" style={{ marginBottom: 8 }}>
          <IconPlus /> New event
        </Link>
        <nav className="nav">{NAV.map(navLink)}</nav>
        <nav className="nav" aria-label="Administration">
          <span className="nav-label">Studio</span>
          {NAV_ADMIN.map(navLink)}
        </nav>
        <div className="sidebar-foot">
          {locked && (
            <Link href="/settings#team" className="lock-note" onClick={() => setNavOpen(false)}>
              🔒 View only · <u>Enter team code</u>
            </Link>
          )}
          <Link href="/about" className={`me me-link ${pathname === '/about' ? 'active' : ''}`} aria-label="About Basil & Brass" onClick={() => setNavOpen(false)}>
            <span className="avatar" aria-hidden>{initials || '?'}</span>
            <div style={{ minWidth: 0 }}>
              <div className="me-name">{user.name}</div>
              <div className="me-role">Basil &amp; Brass · About</div>
            </div>
            <span className="me-chev" aria-hidden>›</span>
          </Link>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button type="button" className="ghost icon menu-btn" aria-label="Open menu" onClick={() => setNavOpen(true)}><IconMenu /></button>
          <button type="button" className="search-trigger" onClick={() => setPaletteOpen(true)} aria-label="Search and commands">
            <IconSearch width={16} height={16} /> <span className="st-label">Search events, pages, actions…</span> <kbd>⌘K</kbd>
          </button>
          <span className="topbar-spacer" />
          <button type="button" className="ghost icon" onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} title="Toggle theme">
            {theme === 'dark' ? <IconSun /> : <IconMoon />}
          </button>
          <button type="button" className="secondary small" onClick={() => { setAskPrompt(undefined); setAskOpen(true); }}>
            <IconSpark /> Ask
          </button>
        </header>
        <main id="main" className="content" tabIndex={-1}>{children}</main>
      </div>

      {paletteOpen && (
        <CommandPalette
          events={events}
          onClose={() => setPaletteOpen(false)}
          onRun={(cmd) => {
            setPaletteOpen(false);
            if (cmd.startsWith('/')) router.push(cmd);
            else if (cmd === 'theme') toggle();
            else if (cmd === 'ask') { setAskPrompt(undefined); setAskOpen(true); }
          }}
        />
      )}

      {askOpen && (
        <>
          <div className="scrim" onClick={() => setAskOpen(false)} />
          <aside className="drawer" role="dialog" aria-modal="true" aria-label="Assistant">
            <div className="drawer-head">
              <div>
                <span className="eyebrow">Assistant · read-only</span>
                <h2 style={{ marginTop: 4 }}>Ask the assistant</h2>
              </div>
              <button type="button" className="ghost icon" onClick={() => { setAskOpen(false); setAskPrompt(undefined); }} aria-label="Close assistant"><IconX /></button>
            </div>
            <div className="drawer-body"><AgentChat enabled={aiEnabled} initialPrompt={askPrompt} key={askPrompt ?? 'blank'} /></div>
          </aside>
        </>
      )}

      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className={`toast ${t.kind === 'err' ? 'err' : ''}`}>{t.message}</div>)}
      </div>
    </div>
  );
}

function CommandPalette({ events, onClose, onRun }: { events: ShellProps['events']; onClose: () => void; onRun: (cmd: string) => void }) {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => inputRef.current?.focus(), []);

  const items = useMemo(() => {
    const all = [
      { group: 'Go to', label: 'Home', cmd: '/' },
      { group: 'Go to', label: 'Overview', cmd: '/overview' },
      { group: 'Go to', label: 'Events', cmd: '/events' },
      { group: 'Go to', label: 'Assistant', cmd: '/assistant' },
      { group: 'Go to', label: 'Audit log', cmd: '/audit' },
      { group: 'Go to', label: 'Settings and service health', cmd: '/settings' },
      { group: 'Go to', label: 'Design system', cmd: '/design' },
      { group: 'Actions', label: 'Create a new event', cmd: '/events/new' },
      { group: 'Actions', label: 'Ask the assistant', cmd: 'ask' },
      { group: 'Actions', label: 'Toggle light and dark theme', cmd: 'theme' },
      ...events.flatMap((e) => [
        { group: 'Events', label: `${e.id} · ${e.name}`, cmd: `/events/${encodeURIComponent(e.id)}` },
        { group: 'Events', label: `${e.id} · Caterer pack`, cmd: `/events/${encodeURIComponent(e.id)}/caterer` },
      ]),
    ];
    const q = query.trim().toLowerCase();
    return q ? all.filter((i) => i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q)) : all;
  }, [query, events]);

  useEffect(() => setIndex(0), [query]);

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="palette" role="dialog" aria-modal="true" aria-label="Command palette">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type a page, event or action…"
          aria-label="Search"
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={items[index] ? `pi-${index}` : undefined}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setIndex((i) => Math.min(items.length - 1, i + 1)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setIndex((i) => Math.max(0, i - 1)); }
            if (e.key === 'Enter' && items[index]) onRun(items[index].cmd);
          }}
        />
        <ul id="palette-list" role="listbox">
          {items.length === 0 && <li className="group">No matches</li>}
          {items.map((item, i) => (
            <li key={`${item.cmd}-${i}`}>
              {(i === 0 || items[i - 1].group !== item.group) && <div className="group">{item.group}</div>}
              <button
                id={`pi-${i}`}
                type="button"
                role="option"
                aria-selected={i === index}
                onMouseEnter={() => setIndex(i)}
                onClick={() => onRun(item.cmd)}
              >
                {item.label}
                {item.cmd.startsWith('/') && <span className="hint">↵</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
