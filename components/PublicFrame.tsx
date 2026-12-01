import Link from 'next/link';
import type { ReactNode } from 'react';
import { BrandMark } from './Icons';
import ThemeToggle from './ThemeToggle';

/** Header and frame for pages anyone can open: RSVP, demo, design system. */
export default function PublicFrame({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="public">
      <header className="public-top">
        <Link href="/" className="brand" style={{ padding: 0 }}>
          <BrandMark className="brand-mark" />
          <span className="brand-name">Basil &amp; Brass<small>Hospitality</small></span>
        </Link>
        <ThemeToggle />
      </header>
      <main id="main" className="public-main" style={wide ? undefined : { maxWidth: 720 }}>{children}</main>
    </div>
  );
}
