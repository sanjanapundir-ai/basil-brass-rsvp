'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { IconCheck, IconSend } from './Icons';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const WINDOWS = [
  { label: '3 days', window: 3 * 1440, gap: 1440 },
  { label: '1 week', window: 7 * 1440, gap: 2 * 1440 },
  { label: '2 weeks', window: 14 * 1440, gap: 4 * 1440 },
  { label: 'Demo: 45 minutes', window: 45, gap: 15, manual: true },
];

interface Parsed { name: string; email: string; vip: boolean; phone: string; error?: string }

function parseGuests(text: string): Parsed[] {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split(/[,\t;]/).map((p) => p.trim());
      const email = parts.find((p) => EMAIL_RE.test(p)) ?? '';
      const rest = parts.filter((p) => p !== email);
      const vip = rest.some((p) => /^(vip|yes|y)$/i.test(p));
      const phone = rest.find((p) => /^\+?[\d\s()-]{8,}$/.test(p)) ?? '';
      const name = rest.find((p) => p && !/^(vip|yes|no|y|n)$/i.test(p) && p !== phone) ?? '';
      const error = !name ? 'Missing name' : !email ? 'Missing or invalid email' : undefined;
      return { name, email, vip, phone, error };
    });
}

export default function NewEventWizard({ suggestedId, hostEmail }: { suggestedId: string; hostEmail: string }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [d, setD] = useState({ id: suggestedId, name: '', venue: '', date: '', capacity: '60', hostEmail, windowIdx: 1 });
  const [guestText, setGuestText] = useState('');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const guests = useMemo(() => parseGuests(guestText), [guestText]);
  const bad = guests.filter((g) => g.error);
  const w = WINDOWS[d.windowIdx];

  const detailsOk = d.name.trim() && /^[A-Za-z0-9-]{2,20}$/.test(d.id) && Number(d.capacity) > 0 && EMAIL_RE.test(d.hostEmail);
  const guestsOk = guests.length > 0 && bad.length === 0;
  const first = guests[0]?.name.split(' ')[0] || 'Priya';
  const whenText = d.date ? ` on ${new Date(d.date).toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'short' })}` : '';
  const whereText = d.venue ? ` at ${d.venue}` : '';

  async function submit() {
    setBusy(true);
    setErrors([]);
    const res = await fetch('/api/events/build', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        timeMode: w.manual ? 'manual' : 'real',
        event: {
          id: d.id.trim().toUpperCase(), name: d.name, capacity: Number(d.capacity), hostEmail: d.hostEmail,
          reminderGapMinutes: w.gap, rsvpWindowMinutes: w.window, venue: d.venue,
          eventDate: d.date ? new Date(d.date).toISOString() : '',
        },
        guests: guests.map(({ name, email, vip, phone }) => ({ name, email, vip, phone })),
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok || !data.ok) { setErrors(data.errors ?? [data.error ?? 'Could not create the event.']); return; }
    router.push(`/events/${encodeURIComponent(data.event.id)}`);
    router.refresh();
  }

  const stepNames = ['Details', 'Guests', 'Review and send'];

  return (
    <div className="split" style={{ gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1fr)' }}>
      <section className="card" style={{ marginBottom: 0 }}>
        <ol className="steps" aria-label="Progress">
          {stepNames.map((s, i) => (
            <li key={s} className={i < step ? 'done' : i === step ? 'current' : ''} aria-current={i === step ? 'step' : undefined}>{s}</li>
          ))}
        </ol>

        {step === 0 && (
          <form onSubmit={(e) => { e.preventDefault(); if (detailsOk) setStep(1); }}>
            <div className="field"><label htmlFor="w-name">Event name</label><input id="w-name" type="text" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} placeholder="Annual Gala Dinner" required autoFocus /></div>
            <div className="grid-2">
              <div className="field"><label htmlFor="w-venue">Venue</label><input id="w-venue" type="text" value={d.venue} onChange={(e) => setD({ ...d, venue: e.target.value })} placeholder="The Oberoi, Mumbai" /></div>
              <div className="field"><label htmlFor="w-date">Date and time</label><input id="w-date" type="datetime-local" value={d.date} onChange={(e) => setD({ ...d, date: e.target.value })} /></div>
              <div className="field"><label htmlFor="w-cap">Venue capacity</label><input id="w-cap" type="number" min={1} value={d.capacity} onChange={(e) => setD({ ...d, capacity: e.target.value })} required /><p className="field-hint">Seats, including plus-ones.</p></div>
              <div className="field"><label htmlFor="w-id">Event ID</label><input id="w-id" type="text" value={d.id} onChange={(e) => setD({ ...d, id: e.target.value })} required pattern="[A-Za-z0-9-]{2,20}" /><p className="field-hint">Goes in every subject line, e.g. [{d.id || 'EV-01'}].</p></div>
            </div>
            <div className="field"><label htmlFor="w-host">Host email</label><input id="w-host" type="email" value={d.hostEmail} onChange={(e) => setD({ ...d, hostEmail: e.target.value })} placeholder="you@yourcompany.com" required /><p className="field-hint">Receives escalations, daily digests and the final headcount.</p></div>
            <fieldset className="field" style={{ border: 0, padding: 0 }}>
              <legend style={{ fontWeight: 600, fontSize: 13, color: 'var(--ink-2)', marginBottom: 8 }}>RSVP window</legend>
              <div className="chips">
                {WINDOWS.map((o, i) => (
                  <button key={o.label} type="button" className="chip" aria-pressed={d.windowIdx === i} onClick={() => setD({ ...d, windowIdx: i })}>{o.label}</button>
                ))}
              </div>
              <p className="field-hint">Up to two reminders, every {w.gap >= 1440 ? `${w.gap / 1440} day${w.gap > 1440 ? 's' : ''}` : `${w.gap} minutes`}, only to guests who haven’t answered.{w.manual ? ' Demo events run on a clock you move by hand.' : ''}</p>
            </fieldset>
            <button type="submit" disabled={!detailsOk}>Continue to guests</button>
          </form>
        )}

        {step === 1 && (
          <form onSubmit={(e) => { e.preventDefault(); if (guestsOk) setStep(2); }}>
            <div className="field">
              <label htmlFor="w-guests">Guests, one per line</label>
              <textarea id="w-guests" value={guestText} onChange={(e) => setGuestText(e.target.value)} rows={9} autoFocus
                placeholder={'Priya Menon, priya@example.com, VIP\nRahul Shah, rahul@example.com, , 98765 43210\nAnanya Patil, ananya@example.com'} />
              <p className="field-hint">Name, email, then optionally VIP and a phone number (for WhatsApp). Paste straight from a spreadsheet.</p>
            </div>
            {guests.length > 0 && (
              <div className="card quiet" style={{ padding: 0, maxHeight: 260, overflowY: 'auto' }}>
                <table>
                  <thead><tr><th>#</th><th>Guest</th><th>Check</th></tr></thead>
                  <tbody>
                    {guests.map((g, i) => (
                      <tr key={i}>
                        <td className="num">{i + 1}</td>
                        <td><span className="cell-main">{g.name || '–'}</span> {g.vip && <span className="pill vip">VIP</span>}<div className="cell-sub">{g.email || '–'}{g.phone ? ` · ${g.phone}` : ''}</div></td>
                        <td>{g.error ? <span className="pill danger">{g.error}</span> : <span className="pill ok">Ready</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div style={{ display: 'flex', gap: 8, marginTop: 16, alignItems: 'center', flexWrap: 'wrap' }}>
              <button type="button" className="secondary" onClick={() => setStep(0)}>Back</button>
              <button type="submit" disabled={!guestsOk}>Review {guests.length || ''} guest{guests.length === 1 ? '' : 's'}</button>
              {bad.length > 0 && <span className="subtle" role="status">{bad.length} line{bad.length > 1 ? 's need' : ' needs'} fixing</span>}
            </div>
          </form>
        )}

        {step === 2 && (
          <div>
            <dl className="kv" style={{ marginBottom: 20 }}>
              <dt>Event</dt><dd><b>{d.name}</b> · [{d.id.toUpperCase()}]</dd>
              {d.venue && <><dt>Venue</dt><dd>{d.venue}</dd></>}
              {d.date && <><dt>When</dt><dd>{new Date(d.date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</dd></>}
              <dt>Guests</dt><dd>{guests.length} ({guests.filter((g) => g.vip).length} VIP)</dd>
              <dt>Capacity</dt><dd>{d.capacity} seats</dd>
              <dt>Replies close</dt><dd>{w.label} after sending</dd>
              <dt>Host</dt><dd>{d.hostEmail}</dd>
            </dl>
            <div className="notice info">This emails every guest now, each with a personal one-click RSVP link{guests.some((g) => g.phone) ? ', plus WhatsApp for guests with a phone number' : ''}.</div>
            {errors.length > 0 && <div className="notice err" role="alert"><strong>Please fix:</strong><ul>{errors.map((er) => <li key={er}>{er}</li>)}</ul></div>}
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="secondary" onClick={() => setStep(1)}>Back</button>
              <button type="button" onClick={submit} disabled={busy}>{busy ? 'Sending…' : <><IconSend /> Send {guests.length} invitations</>}</button>
            </div>
          </div>
        )}
      </section>

      <aside className="email-preview" aria-label="Invitation preview">
        <span className="eyebrow" style={{ display: 'block', marginBottom: 10 }}>Live preview · what {first} receives</span>
        <div className="env">
          <div className="env-head">
            <span>From <b>Basil &amp; Brass</b></span>
            <span>Subject <b>[{(d.id || 'EV-01').toUpperCase()}] {d.name || 'Your event'}: will you join us?</b></span>
          </div>
          <div className="env-body">
            {`Hi ${first},\n\nYou're invited to ${d.name || 'our event'}${whenText}${whereText}.\n\n`}
            <span className="cta">Answer in one click</span>
            {`\n\nOr reply to this email with yes or no, how many you're bringing, and any dietary needs.\n\nThank you,\nBasil & Brass`}
          </div>
        </div>
        <p className="subtle" style={{ marginTop: 12, display: 'flex', gap: 6, alignItems: 'center' }}><IconCheck width={14} height={14} /> Replies in English, Hinglish or Hindi are understood.</p>
      </aside>
    </div>
  );
}
