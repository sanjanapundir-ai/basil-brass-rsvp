'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from './Shell';

interface Props {
  id: string;
  name: string;
  capacity: number;
  hostEmail: string;
  venue?: string;
  eventDate?: string;
  closed: boolean;
  isOwner: boolean;
  /** How many guests each update audience reaches. */
  audience?: Record<'invited' | 'attending' | 'waiting' | 'waitlisted' | 'everyone', number>;
}

export default function EventSettings(p: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState('');
  const [notify, setNotify] = useState(true);
  const [who, setWho] = useState<'invited' | 'attending' | 'waiting' | 'waitlisted' | 'everyone'>('invited');

  async function patch(body: Record<string, unknown>, ok: string) {
    setBusy(true);
    try {
      const res = await fetch(`/api/events/${encodeURIComponent(p.id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error ?? 'Could not save.');
      toast(ok);
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not save.', 'err');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <section className="card">
        <div className="card-head"><h3>Event details</h3></div>
        <form onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void patch({
            name: f.get('name'), capacity: Number(f.get('capacity')), hostEmail: f.get('hostEmail'),
            venue: f.get('venue'), eventDate: f.get('eventDate') ? new Date(String(f.get('eventDate'))).toISOString() : '',
            notifyGuests: notify,
          }, notify ? 'Event updated. Guests are emailed about date, venue or name changes' : 'Event updated');
        }}>
          <div className="grid-2">
            <div className="field"><label htmlFor="s-name">Event name</label><input id="s-name" name="name" type="text" defaultValue={p.name} required /></div>
            <div className="field"><label htmlFor="s-cap">Venue capacity</label><input id="s-cap" name="capacity" type="number" min={1} defaultValue={p.capacity} required /><p className="field-hint">{p.closed ? 'Raising it after close promotes waitlisted guests who now fit.' : 'Seats are allocated when replies close.'}</p></div>
            <div className="field"><label htmlFor="s-venue">Venue</label><input id="s-venue" name="venue" type="text" defaultValue={p.venue ?? ''} placeholder="The Leela, Bengaluru" /></div>
            <div className="field"><label htmlFor="s-date">Event date and time</label><input id="s-date" name="eventDate" type="datetime-local" defaultValue={p.eventDate ? new Date(new Date(p.eventDate).getTime() + 5.5 * 3600000).toISOString().slice(0, 16) : ''} /><p className="field-hint">India time. Shown on invitations and the guest RSVP page.</p></div>
            <div className="field"><label htmlFor="s-host">Host email</label><input id="s-host" name="hostEmail" type="email" defaultValue={p.hostEmail} required /><p className="field-hint">Gets escalations, digests and the final headcount.</p></div>
          </div>
          <label className="check" style={{ display: 'flex', gap: 8, alignItems: 'center', margin: '4px 0 14px' }}>
            <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
            <span>Email guests automatically when the date, venue, name or reply deadline changes{p.audience ? ` (${p.audience.invited} guests)` : ''}</span>
          </label>
          <button type="submit" disabled={busy}>Save details</button>
        </form>
      </section>

      {!p.closed && (
        <section className="card">
          <div className="card-head"><h3>Need more time?</h3></div>
          <p className="muted">Extend the RSVP window. Reminders already scheduled keep their times.</p>
          <div className="chips">
            {[60, 24 * 60, 3 * 24 * 60].map((m) => (
              <button key={m} type="button" className="chip" disabled={busy} onClick={() => patch({ extendMinutes: m, notifyGuests: notify }, notify ? 'Window extended. Guests are told they have more time' : 'Window extended')}>
                + {m < 1440 ? '1 hour' : m === 1440 ? '1 day' : '3 days'}
              </button>
            ))}
          </div>
        </section>
      )}


      <section className="card" id="send-update">
        <div className="card-head"><h3>Email guests an update</h3></div>
        <p className="muted">Parking, dress code, a change of plan: write it once and it goes to every guest in the group you pick, each with their own RSVP link. Guests who opted out are never emailed.</p>
        <form onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const f = new FormData(form);
          const n = p.audience?.[who] ?? 0;
          if (!window.confirm(`Email this update to ${n} guest${n === 1 ? '' : 's'}?`)) return;
          setBusy(true);
          try {
            const res = await fetch(`/api/events/${encodeURIComponent(p.id)}/announce`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ audience: who, subject: f.get('subject'), body: f.get('body') }) });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data.ok) throw new Error(data.error ?? 'Could not send.');
            toast(`Update emailed to ${data.sent} guest${data.sent === 1 ? '' : 's'}`);
            form.reset();
            router.refresh();
          } catch (err) {
            toast(err instanceof Error ? err.message : 'Could not send.', 'err');
          } finally {
            setBusy(false);
          }
        }}>
          <div className="field">
            <span className="label" id="aud-label">Send to</span>
            <div className="chips" role="radiogroup" aria-labelledby="aud-label">
              {([['invited', 'Everyone still invited'], ['attending', 'Attending'], ['waiting', 'Not replied yet'], ['waitlisted', 'Waitlist'], ['everyone', 'Everyone, including declined']] as const).map(([k, label]) => (
                <button key={k} type="button" role="radio" className="chip" aria-checked={who === k} aria-pressed={who === k} onClick={() => setWho(k)}>
                  {label} <span className="n">{p.audience?.[k] ?? 0}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="field"><label htmlFor="u-subject">Subject</label><input id="u-subject" name="subject" type="text" maxLength={200} required placeholder="Parking and arrival details" /></div>
          <div className="field"><label htmlFor="u-body">Message</label><textarea id="u-body" name="body" rows={5} maxLength={5000} required placeholder="Valet parking opens at 7 pm at the main gate. Please carry your invitation." /><p className="field-hint">Any language works. Each email adds the guest’s name, their one-click RSVP link and a sign-off.</p></div>
          <button type="submit" disabled={busy || !(p.audience?.[who])}>Send update</button>
        </form>
      </section>

      {p.isOwner && (
        <section className="card" style={{ borderColor: 'color-mix(in srgb, var(--danger) 35%, var(--line))' }}>
          <div className="card-head"><h3 style={{ color: 'var(--danger)' }}>Delete this event</h3></div>
          <p className="muted">Removes the event, its guests and message history. Guests are not told. This can’t be undone.</p>
          <form onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const res = await fetch(`/api/events/${encodeURIComponent(p.id)}`, { method: 'DELETE' });
            setBusy(false);
            if (res.ok) { toast(`${p.id} deleted`); router.push('/events'); router.refresh(); }
            else toast('Could not delete the event.', 'err');
          }}>
            <div className="field" style={{ maxWidth: 360 }}>
              <label htmlFor="confirm-del">Type <code>{p.id}</code> to confirm</label>
              <input id="confirm-del" type="text" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
            </div>
            <button type="submit" className="danger" disabled={busy || confirm !== p.id}>Delete event</button>
          </form>
        </section>
      )}
    </div>
  );
}
