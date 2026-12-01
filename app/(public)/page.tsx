import type { Metadata } from 'next';
import Link from 'next/link';
import { BrandMark, IconChevron, IconEvents, IconOverview, IconPlus, IconSpark } from '@/components/Icons';
import MenuCard from '@/components/MenuCard';
import ThemeToggle from '@/components/ThemeToggle';
import { listEventIds } from '@/lib/store';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: { absolute: 'Basil & Brass · RSVP studio' } };

/**
 * The front door. Nothing here lists guests or events: each tab opens the part of the studio it names,
 * so the lists stay out of sight until someone chooses to look.
 */
export default async function Home() {
  const count = (await listEventIds().catch(() => [])).length;

  const tabs = [
    { href: '/overview', icon: IconOverview, title: 'Today’s overview', text: 'Briefing, headcount forecast and what needs you' },
    { href: '/events', icon: IconEvents, title: 'Events and guest lists', text: count ? `${count} event${count === 1 ? '' : 's'} · open to see guests` : 'No events yet' },
    { href: '/events/new', icon: IconPlus, title: 'Create an event', text: 'Three steps, with a live invitation preview' },
    { href: '/assistant', icon: IconSpark, title: 'Ask the assistant', text: 'Questions, summaries and drafted nudges' },
  ];

  return (
    <div className="auth">
      <section className="auth-art">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <BrandMark className="brand-mark" />
          <span className="brand-name" style={{ color: '#f6f1e6' }}>Basil &amp; Brass<small style={{ color: '#e2c48f' }}>RSVP studio</small></span>
        </div>
        <div>
          <h1>Every seat, <em>accounted for.</em></h1>
          <p style={{ marginTop: 16 }}>
            Invite guests, read their replies in English or Hinglish, and hand the caterer a headcount you can trust,
            days before the event.
          </p>
        </div>
        <p style={{ fontSize: 13, color: '#9fbfae', margin: 0 }}>
          <Link href="/demo" style={{ color: '#e2c48f' }}>Watch the 90-second demo</Link>
          {' · '}
          <Link href="/design" style={{ color: '#e2c48f' }}>Design system</Link>
        </p>
        <MenuCard className="menu-card" />
      </section>

      <section className="auth-form">
        <div style={{ width: '100%', maxWidth: 420 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="eyebrow">Welcome</span>
            <ThemeToggle />
          </div>
          <h2 style={{ fontSize: '2rem', margin: '8px 0 6px' }}>Open your studio</h2>
          <p className="muted" style={{ marginBottom: 24 }}>Choose where to start. Guest lists stay tucked away until you open them.</p>
          <nav className="entry-tabs" aria-label="Studio sections">
            {tabs.map(({ href, icon: Icon, title, text }) => (
              <Link key={href} href={href} className="entry-tab">
                <span className="entry-icon"><Icon /></span>
                <span className="entry-text"><b>{title}</b><span>{text}</span></span>
                <IconChevron className="entry-chev" />
              </Link>
            ))}
          </nav>
        </div>
      </section>
    </div>
  );
}
