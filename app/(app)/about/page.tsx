import type { Metadata } from 'next';
import Link from 'next/link';
import MenuCard from '@/components/MenuCard';
import { LOCALES } from '@/lib/i18n';
import { LANGUAGE_COUNT } from '@/lib/lexicon';
import { listEvents } from '@/lib/engine';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'About Basil & Brass' };

export default async function AboutPage() {
  const events = await listEvents();
  const guests = events.reduce((n, e) => n + e.guests.length, 0);
  const sent = events.filter((e) => e.closed).length;

  return (
    <>
      <section className="card about-hero" style={{ padding: 'var(--s7, 40px)' }}>
        <div>
          <span className="eyebrow">About</span>
          <h1 style={{ margin: '8px 0 12px' }}>Basil &amp; Brass</h1>
          <p className="lead" style={{ marginTop: 0 }}>
            A Pune hospitality and events team. This studio is where we plan every guest list, from an intimate dinner to a
            gala for thousands, and know exactly who is coming, with whom, and what they eat, days before the kitchen needs it.
          </p>
          <div className="head-actions" style={{ marginTop: 18 }}>
            <Link href="/events/new" className="btn">Plan an event</Link>
            <Link href="/demo" className="btn secondary">Watch the 90-second demo</Link>
          </div>
        </div>
        <div aria-hidden style={{ display: 'grid', placeItems: 'center' }}><MenuCard /></div>
      </section>

      <div className="grid-3" style={{ marginTop: 'var(--s5)' }}>
        <section className="card">
          <div className="card-head"><h3>What the studio does</h3></div>
          <ol className="about-list">
            <li>Sends every guest a personal invitation by email (and WhatsApp when there is a number), with a one-click RSVP link.</li>
            <li>Reminds guests who haven’t replied, and reads free-text replies in any language.</li>
            <li>Emails guests automatically when the date, venue or deadline changes, and lets you send any update to any group.</li>
            <li>Closes replies on time, seats VIPs first, keeps a fair waitlist and promotes it when someone cancels.</li>
            <li>Hands the chef a print-ready headcount with the diet split.</li>
          </ol>
        </section>
        <section className="card">
          <div className="card-head"><h3>Made for Pune, ready for anyone</h3></div>
          <p className="muted" style={{ marginTop: 0 }}>Guests answer in their own words. English, हिंदी and मराठी are read most closely, including Hinglish, Roman Marathi (“nakki yeto”), “आम्ही दोघे” and Devanagari numbers.</p>
          <p className="muted">Replies in {LANGUAGE_COUNT} more languages, emoji and “1 / 2” answers are understood too, and the guest page speaks {LOCALES.length} languages.</p>
          <div className="lang-pills">
            {LOCALES.slice(0, 3).map((l) => <span key={l.code} className="pill ok" lang={l.code}>{l.name}</span>)}
            <span className="pill plain">+ {LOCALES.length - 3} more</span>
          </div>
        </section>
        <section className="card">
          <div className="card-head"><h3>Any size</h3></div>
          <p className="muted" style={{ marginTop: 0 }}>There is no cap on guests or messages. A 10,000-guest event with replies in eight languages is part of the automated tests, and large sends go out 100 emails per request.</p>
          <dl className="kv">
            <dt>Events in the studio</dt><dd>{events.length.toLocaleString('en-IN')}</dd>
            <dt>Guests invited</dt><dd>{guests.toLocaleString('en-IN')}</dd>
            <dt>Headcounts delivered</dt><dd>{sent.toLocaleString('en-IN')}</dd>
          </dl>
        </section>
      </div>

      <div className="grid-2" style={{ marginTop: 'var(--s5)' }}>
        <section className="card">
          <div className="card-head"><h3>How we treat guest data</h3></div>
          <ul className="about-list">
            <li>Each RSVP link is signed, so a guest can only ever answer for themselves.</li>
            <li>Anyone who asks not to be contacted is never emailed again, by reminder, update or assistant.</li>
            <li>Every change is recorded in the <Link href="/audit">audit log</Link>.</li>
            <li>The assistant only drafts messages; nothing reaches a guest until you approve it.</li>
          </ul>
        </section>
        <section className="card">
          <div className="card-head"><h3>Under the hood</h3></div>
          <ul className="about-list">
            <li>Next.js on Vercel, Postgres on Neon, email through Resend, WhatsApp through Twilio.</li>
            <li>Claude (optional) reads the hardest replies and powers the assistant.</li>
            <li>Over 600 automated checks, including a 448-case multilingual reply evaluation.</li>
            <li><Link href="/settings">Settings</Link> shows what is switched on · <Link href="/design">Design system</Link> · <a href="https://github.com/sanjanapundir-ai/basil-brass-rsvp" target="_blank" rel="noreferrer">Source on GitHub ↗</a></li>
          </ul>
        </section>
      </div>
    </>
  );
}
