import { notFound } from 'next/navigation';
import { AdvanceForm, AutoRefresh, ReplyForm } from '@/components/EventControls';
import ReplyUpload from '@/components/ReplyUpload';
import DigestButton from '@/components/DigestButton';
import { formatHeadcountBody, getEvent } from '@/lib/engine';
import { eventInsights } from '@/lib/insights';
import { outbox } from '@/lib/store';

export const dynamic = 'force-dynamic';

const STATUS_LABEL: Record<string, string> = {
  ATTENDING: 'Attending',
  WAITLISTED: 'Waitlisted',
  DECLINED: 'Declined',
  NO_REPLY: 'No reply',
};

const IST = { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' } as const;

function when(ms: number) {
  return new Date(ms).toLocaleString('en-IN', IST) + ' IST';
}

/** Manual-clock events count from zero, so show their times as minutes after the start. */
function timeLabel(ev: { timeMode: string; startedAt: number }, ms: number) {
  if (ev.timeMode === 'manual') return `${Math.round((ms - ev.startedAt) / 60000)} min after start`;
  return when(ms);
}

export default async function EventPage({ params }: { params: { id: string } }) {
  const id = decodeURIComponent(params.id);
  const ev = await getEvent(id);
  if (!ev) notFound();

  const elapsed = Math.max(0, Math.round((ev.logicalNow - ev.startedAt) / 60000));
  const attending = ev.guests.filter((g) => g.status === 'ATTENDING');
  const seatsSoFar = attending.reduce((sum, g) => sum + 1 + g.plusOnes, 0);
  const insights = eventInsights(ev);
  const mail = outbox.filter((m) => m.eventId === ev.id).slice().reverse();

  return (
    <>
      {ev.timeMode === 'real' && <AutoRefresh seconds={20} />}
      <h1>{ev.id}: {ev.name}</h1>
      <div className="meta" style={{ marginBottom: 20 }}>
        <span>Status: <strong>{ev.closed ? 'Window closed' : 'RSVP open'}</strong></span>
        <span>Timing: <strong>{ev.timeMode === 'real' ? 'Real time' : `Manual clock (${elapsed} min elapsed)`}</strong></span>
        <span>Window closes: <strong>{timeLabel(ev, ev.closeAt)}</strong></span>
        <span>Capacity: <strong>{ev.capacity}</strong></span>
        <span>Seats so far: <strong>{seatsSoFar}</strong></span>
        <span>Host: <strong>{ev.hostEmail}</strong></span>
      </div>

      {insights.actions.length > 0 && (
        <section className="card">
          <h2 className="card-title">Needs attention</h2>
          <ul className="actions">
            {insights.actions.map((a, i) => (
              <li key={i}>
                <span className={`sev ${a.severity}`}>{a.severity}</span>
                <div><div className="action-title">{a.title}</div><div className="subtle">{a.detail}</div></div>
              </li>
            ))}
          </ul>
          {!ev.closed && ev.timeMode === 'real' && <div style={{ marginTop: 10 }}><DigestButton eventId={ev.id} /></div>}
        </section>
      )}

      {ev.warnings.length > 0 && <div className="notice ok">{ev.warnings.join(' ')}</div>}

      {ev.headcount ? (
        <section className="card">
          <h2 style={{ marginTop: 0 }}>Final headcount</h2>
          <p className="subtle">This is the email the host received at {timeLabel(ev, ev.closeAt)}.</p>
          <pre className="headcount">{formatHeadcountBody(ev.headcount)}</pre>
          {ev.headcount.escalations.length > 0 && (
            <p className="escalation">
              VIP without a reply (not counted): {ev.headcount.escalations.join(', ')}
            </p>
          )}
        </section>
      ) : (
        <section className="card">
          <h2 style={{ marginTop: 0 }}>Guests</h2>
          <p className="subtle">Headcount is calculated when the window closes. Current, provisional seats are shown below.</p>
        </section>
      )}

      <section className="card">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Guest</th>
              <th>Status</th>
              <th className="num">Seats</th>
              <th>Dietary</th>
              <th className="num">Reminders</th>
            </tr>
          </thead>
          <tbody>
            {ev.guests.map((g) => (
              <tr key={g.id}>
                <td>{g.id}</td>
                <td>
                  {g.name}
                  {g.vip && <span className="pill vip">VIP</span>}
                  {g.readByAi && <span className="pill ai" title={g.lastReplyText ?? ''}>Read by AI</span>}
                  <div className="subtle">{g.email}</div>
                </td>
                <td>
                  <span className={`pill ${g.status}`}>{STATUS_LABEL[g.status]}</span>
                  {g.optedOut && <div className="subtle">Asked not to be contacted</div>}
                  {!g.optedOut && g.finalNotAttending && <div className="subtle">Unclear twice, counted as not attending</div>}
                </td>
                <td className="num">{g.status === 'ATTENDING' ? 1 + g.plusOnes : 0}</td>
                <td>{g.diet.length ? g.diet.join(', ') : '-'}</td>
                <td className="num">{g.reminders}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {!ev.closed && (
        <section className="card">
          <h2 style={{ marginTop: 0 }}>Record a reply</h2>
          <p className="subtle">Enter a reply exactly as the guest wrote it. Replies are read the same way as ones that arrive by email.</p>
          <ReplyForm eventId={ev.id} guests={ev.guests.map((g) => ({ id: g.id, name: g.name }))} />
          <h3 style={{ margin: '22px 0 8px', fontSize: '1rem' }}>Or upload a replies sheet</h3>
          <ReplyUpload events={[{ id: ev.id, name: ev.name }]} fixedEventId={ev.id} />
        </section>
      )}

      {ev.timeMode === 'manual' && !ev.closed && (
        <section className="card">
          <h2 style={{ marginTop: 0 }}>Advance the clock</h2>
          <p className="subtle">Moves time forward for this event, sending reminders due and closing the window when it passes.</p>
          <AdvanceForm eventId={ev.id} />
        </section>
      )}

      <section className="card">
        <h2 style={{ marginTop: 0 }}>Activity</h2>
        <ul className="plain">
          {ev.activity.slice().reverse().slice(0, 30).map((line, i) => <li key={i}>{line}</li>)}
        </ul>
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>Outbox ({mail.length})</h2>
        <p className="subtle">Every message the system has produced for this event.</p>
        <ul className="plain">
          {mail.slice(0, 60).map((m, i) => (
            <li key={i}>
              <strong>{m.subject}</strong>
              <div className="subtle">
                To {m.to} · {timeLabel(ev, m.at)} · {m.delivered}
                {m.error ? ` · ${m.error}` : ''}
              </div>
            </li>
          ))}
        </ul>
      </section>
      
    </>
  );
}
