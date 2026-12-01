'use client';

import { useEffect, useState } from 'react';
import { IconMoon, IconSun } from './Icons';

export default function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.dataset.theme === 'dark'), []);
  return (
    <button
      type="button"
      className="ghost icon"
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      onClick={() => {
        const next = dark ? 'light' : 'dark';
        document.documentElement.dataset.theme = next;
        try { localStorage.setItem('bb-theme', next); } catch { /* private mode */ }
        setDark(!dark);
      }}
    >
      {dark ? <IconSun /> : <IconMoon />}
    </button>
  );
}
