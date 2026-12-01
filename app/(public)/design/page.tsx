import type { Metadata } from 'next';
import Link from 'next/link';
import { CapacityMeter, ReplyMeter } from '@/components/Charts';
import { BrandMark, IconAlert, IconCheck, IconEvents, IconPlus, IconSend, IconSpark } from '@/components/Icons';
import PublicFrame from '@/components/PublicFrame';

export const metadata: Metadata = { title: 'Design system' };

const COLORS = [
  { name: 'Basil', token: '--basil', hex: '#1F4D3E', use: 'Primary actions, confirmed seats', contrast: '8.5:1 on cream' },
  { name: 'Brass', token: '--brass', hex: '#B08D57', use: 'Decoration only: rules, rings, forecast', contrast: '2.7:1, never for text' },
  { name: 'Brass ink', token: '--brass-ink', hex: '#7A5C2E', use: 'Brass-coloured text and eyebrows', contrast: '5.5:1 on cream' },
  { name: 'Paper', token: '--bg', hex: '#F6F1E6', use: 'Page background', contrast: '' },
  { name: 'Surface', token: '--surface', hex: '#FFFDF8', use: 'Cards, inputs, drawers', contrast: '' },
  { name: 'Ink', token: '--ink', hex: '#1A1F1C', use: 'Body text', contrast: '14.8:1 on cream' },
  { name: 'Ink 3', token: '--ink-3', hex: '#5A635E', use: 'Secondary text', contrast: '5.5:1 on cream' },
  { name: 'Danger', token: '--danger', hex: '#A23B2A', use: 'At risk, over capacity, declines', contrast: '5.8:1 on cream' },
  { name: 'Warn', token: '--warn', hex: '#8A5A00', use: 'Watch, waitlist, unclear', contrast: '5.3:1 on cream' },
  { name: 'AI', token: '--ai', hex: '#4B3F8A', use: 'Anything Claude decided', contrast: '7.8:1 on cream' },
];

const PRINCIPLES = [
  ['Calm until it matters', 'Most of the screen is quiet cream and ink. Colour is reserved for state: green is settled, amber needs a look, red needs you. A host can scan a page in two seconds.'],
  ['Numbers you can trust', 'Headcounts are set in Fraunces with tabular figures, like prices on a menu. Every forecast shows its range, because a single number would over-promise.'],
  ['One click for guests', 'Guests never sign in. A personal link, two big buttons, a stepper and diet chips. Everything works with a thumb, a keyboard or a screen reader.'],
  ['Claude proposes, people decide', 'Anything the AI decided carries a violet “AI” mark. The assistant can draft messages but never send them; approvals are logged.'],
];

export default function DesignPage() {
  return (
    <PublicFrame wide>
      <span className="eyebrow">Basil &amp; Brass design system</span>
      <h1 style={{ margin: '8px 0 12px', fontSize: 'clamp(2rem, 5vw, 3.2rem)', fontWeight: 450 }}>A luxury restaurant menu <em style={{ color: 'var(--brass-ink)' }}>that runs your RSVPs.</em></h1>
      <p className="muted" style={{ fontSize: '1.1rem', maxWidth: '60ch' }}>
        Tokens, type and components behind the studio. Everything here is live code, in light and dark. Try the theme toggle above.
      </p>

      <div className="section-title"><h2>Principles</h2></div>
      <div className="grid-2">
        {PRINCIPLES.map(([t, d]) => (
          <section key={t} className="card" style={{ marginBottom: 0 }}><h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 500, marginBottom: 8 }}>{t}</h3><p className="muted" style={{ margin: 0 }}>{d}</p></section>
        ))}
      </div>

      <div className="section-title"><h2>Colour</h2><span className="subtle">WCAG 2.2 AA for all text</span></div>
      <div className="swatches">
        {COLORS.map((c) => (
          <div key={c.token} className="swatch">
            <div style={{ background: `var(${c.token})` }} />
            <p><b>{c.name}</b><code>{c.token}</code> {c.hex}<br />{c.use}{c.contrast && <><br /><span style={{ color: 'var(--ink-3)' }}>{c.contrast}</span></>}</p>
          </div>
        ))}
      </div>

      <div className="section-title"><h2>Type</h2><span className="subtle">Fraunces for display and numbers, Inter for interface</span></div>
      <section className="card">
        {[
          ['Display 48', <span key="a" style={{ fontFamily: 'var(--font-display)', fontSize: '3rem', lineHeight: 1 }}>142 seats</span>],
          ['Heading 36', <h1 key="b" style={{ margin: 0 }}>Annual Gala Dinner</h1>],
          ['Heading 22', <h2 key="c">Needs attention</h2>],
          ['Body 15', <span key="d">Ananya replied “haan, main aur meri biwi, dono shakahari”, which reads as attending with one guest, both vegetarian.</span>],
          ['Eyebrow 12', <span key="e" className="eyebrow">Closing soonest</span>],
        ].map(([label, sample]) => (
          <div key={label as string} className="type-row"><span className="subtle">{label}</span>{sample}</div>
        ))}
      </section>

      <div className="section-title"><h2>Components</h2></div>
      <div className="grid-2">
        <section className="card" style={{ marginBottom: 0 }}>
          <h3 style={{ marginBottom: 14 }}>Buttons</h3>
          <div className="head-actions">
            <button type="button"><IconPlus /> Primary</button>
            <button type="button" className="secondary">Secondary</button>
            <button type="button" className="ghost">Ghost</button>
            <button type="button" className="brass"><IconSpark /> Brass</button>
            <button type="button" className="danger">Danger</button>
            <button type="button" disabled>Disabled</button>
          </div>
          <h3 style={{ margin: '22px 0 14px' }}>Status</h3>
          <div className="chips">
            <span className="pill ATTENDING">Attending</span>
            <span className="pill NO_REPLY">No reply</span>
            <span className="pill WAITLISTED">Waitlisted</span>
            <span className="pill DECLINED">Declined</span>
            <span className="pill vip">VIP</span>
            <span className="pill ai">Read by AI</span>
          </div>
          <h3 style={{ margin: '22px 0 14px' }}>Event health</h3>
          <div className="chips">
            <span className="health on-track">On track</span>
            <span className="health watch">Watch</span>
            <span className="health at-risk">At risk</span>
            <span className="health closed">Closed</span>
          </div>
        </section>
        <section className="card" style={{ marginBottom: 0 }}>
          <h3 style={{ marginBottom: 14 }}>Meters</h3>
          <div className="stack" style={{ gap: 16 }}>
            <ReplyMeter rate={0.68} />
            <CapacityMeter confirmed={42} expected={55} capacity={60} />
            <CapacityMeter confirmed={66} expected={0} capacity={60} label="Over capacity" />
          </div>
          <h3 style={{ margin: '22px 0 14px' }}>Notices</h3>
          <div className="notice ok"><IconCheck width={14} height={14} /> 31 replies recorded.</div>
          <div className="notice warn"><IconAlert width={14} height={14} /> 6 VIPs have not replied.</div>
          <div className="notice err">The roster is missing an Event sheet.</div>
        </section>
        <section className="card" style={{ marginBottom: 0 }}>
          <h3 style={{ marginBottom: 14 }}>Form controls</h3>
          <div className="field"><label htmlFor="d1">Event name</label><input id="d1" type="text" placeholder="Annual Gala Dinner" /></div>
          <div className="field"><label htmlFor="d2">Venue capacity</label><input id="d2" type="number" defaultValue={60} /><p className="field-hint">Seats, including plus-ones.</p></div>
          <div className="choice">
            <label><input type="radio" name="d3" defaultChecked /><span className="opt">Joyfully accept</span></label>
            <label><input type="radio" name="d3" className="no" /><span className="opt">Regretfully decline</span></label>
          </div>
        </section>
        <section className="card" style={{ marginBottom: 0 }}>
          <h3 style={{ marginBottom: 14 }}>Brand</h3>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <BrandMark className="brand-mark" />
            <span className="brand-name" style={{ fontSize: '1.6rem' }}>Basil &amp; Brass<small>RSVP studio</small></span>
          </div>
          <hr className="rule" />
          <h3 style={{ marginBottom: 14 }}>Icons</h3>
          <div style={{ display: 'flex', gap: 16, color: 'var(--ink-2)' }}><IconEvents /><IconSpark /><IconSend /><IconAlert /><IconCheck /></div>
          <p className="subtle" style={{ marginTop: 12 }}>24 px grid, 1.75 stroke, inline SVG. Decorative icons are hidden from screen readers.</p>
        </section>
      </div>

      <div className="section-title"><h2>Accessibility</h2></div>
      <section className="card">
        <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>All text meets WCAG 2.2 AA contrast in light and dark themes; brass is never used for text.</li>
          <li>Everything works by keyboard: a skip link, visible brass focus rings, <kbd>⌘K</kbd> command palette, <kbd>Esc</kbd> closes drawers.</li>
          <li>Charts have text alternatives; status is never shown by colour alone (labels and icons too).</li>
          <li>Motion is short (under 320 ms) and switched off for people who ask their device to reduce motion.</li>
          <li>Guest pages are mobile-first with 44 px touch targets.</li>
        </ul>
      </section>
      <p className="subtle" style={{ marginTop: 24 }}><Link href="/demo">Watch the demo</Link> · <Link href="/login">Sign in to the studio</Link></p>
    </PublicFrame>
  );
}
