import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import AskButton from '@/components/AskButton';
import { CapacityMeter, CountdownRing, ReplyMeter, SeatsChart } from '@/components/Charts';
import DigestButton from '@/components/DigestButton';
import { AdvanceForm, AutoRefresh, ReplyForm } from '@/components/EventControls';
import EventSettings from '@/components/EventSettings';
import GuestBoard, { type BoardGuest } from '@/components/GuestBoard';
import { IconAlert, IconClock, IconDownload, IconMail, IconPrinter } from '@/components/Icons';
import ReplyUpload from '@/components/ReplyUpload';
import { listAudit } from '@/lib/audit';
import { formatHeadcountBody, getEvent, nowFor, audienceCounts } from '@/lib/engine';
import { eventTime, HEALTH_LABEL, when } from '@/lib/format';
import { eventInsights } from '@/lib/insights';
import { rsvpUrl } from '@/lib/rsvp-link';
import { currentUser } from '@/lib/session';
import { listOutbox } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function generateMetadata(props: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const params = await props.params;
  return { title: decodeURIComponent(params.id) };
}

const TABS = [
  { key: 'guests', label: 'Guests' },
  { key: 'messages', label: 'Messages' },
  { key: 'activity', label: 'Activity' },
  { key: 'settings', label: 'Settings' },
] as const;

export default async function EventPage(
  props: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; filter?: string; q?: string }> }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const id = decodeURIComponent(params.id);
  const ev = await getEvent(id);
  if (!ev) notFound();
  const user = await currentUser();
  const tab = TABS.find((t) => t.key === searchParams.tab)?.key ?? 'guests';
  const now = nowFor(ev);
  const i = eventInsights(ev);
  const f = i.forecast;
  const outbox = await listOutbox(ev.id);
  const base = `/events/${encodeURIComponent(ev.id)}`;

  const guests: BoardGuest[] = ev.guests.map((g) => ({
    id: g.id, name: g.name, email: g.email, phone: g.phone, vip: g.vip, status: g.status, plusOnes: g.plusOnes,
    diet: g.diet, dietNote: g.dietNote, reminders: g.reminders, optedOut: g.optedOut, finalNotAttending: g.finalNotAttending,
    readByAi: g.readByAi, replyVia: g.replyVia, lastReply: g.lastReply, lastReplyText: g.lastReplyText,
    repliedAtLabel: g.repliedAt !== null ? eventTime(ev, g.repliedAt) : undefined,
    rsvpUrl: rsvpUrl(ev.id, g.id),
  }));
  const dietEntries = Object.entries(i.diet).sort((a, b) => b[1] - a[1]);

  return (
    <>
      {ev.timeMode === 'real' && !ev.closed && <AutoRefresh seconds={30} />}
      <div className="page-head">
        <div>
          <nav className="crumbs" aria-label="Breadcrumb"><Link href="/events">Events</Link><span aria-hidden>/</span><span>{ev.id}</span></nav>
          <h1>{ev.name}</h1>
          <div className="counts" style={{ marginTop: 8 }}>
            <span className={`health ${i.health}`}>{HEALTH_LABEL[i.health]}</span>
            {ev.venue && <span>{ev.venue}</span>}
            {ev.eventDate && <span>{new Date(ev.eventDate).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })}</span>}
            <span>{ev.guests.length} guests</span>
            <span>{ev.timeMode === 'real' ? 'Real time' : `Manual clock · ${Math.round((ev.logicalNow - ev.startedAt) / 60000)} min in`}</span>
          </div>
        </div>
        <div className="head-actions">
          <AskButton prompt={`Give me a short status briefing on ${ev.id}: replies, seats vs capacity, forecast, VIPs and what I should do next.`} label="Brief me" />
          {!ev.closed && ev.timeMode === 'real' && <DigestButton eventId={ev.id} />}
          <Link href={`${base}/caterer`} className="btn secondary small"><IconPrinter /> Caterer pack</Link>
        </div>
      </div>

      {ev.warnings.length > 0 && <div className="notice info">{ev.warnings.join(' ')}</div>}

      <div className="split-3" style={{ marginBottom: 20 }}>
        <section className="card" style={{ marginBottom: 0 }}>
          <div className="card-head">
            <div>
              <span className="eyebrow">{f.final ? 'Final headcount' : 'Headcount forecast'}</span>
              <div className="forecast-figure" style={{ marginTop: 6 }}>
                <span className="big">{f.expected}</span>
                <span className="range">
                  {f.final ? `seats of ${ev.capacity}` : f.low === f.high ? <>seats · venue will be full · {f.confirmed} asked for so far</> : <>seats likely at close · range <b>{f.low}–{f.high}</b> · {f.confirmed} confirmed now</>}
                </span>
              </div>
            </div>
          </div>
          <SeatsChart ev={ev} forecast={f} now={now} />
          {!f.final && (
            <p className="subtle" style={{ marginTop: 12, marginBottom: 0 }}>
              Based on {Math.round(f.attendRate * 100)}% of answers being yes, about {f.avgParty.toFixed(1)} seats per yes, and roughly {f.expectedNewReplies} more replies expected before close.
            </p>
          )}
        </section>

        <div className="stack">
          <section className="card">
            <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
              <CountdownRing ev={ev} now={now} />
              <div style={{ flex: '1 1 160px', minWidth: 0 }}>
                <span className="eyebrow">{ev.closed ? 'Replies closed' : 'Replies close'}</span>
                <div style={{ fontWeight: 650, marginTop: 4 }}>{eventTime(ev, ev.closeAt)}</div>
                <div className="subtle" style={{ overflowWrap: 'anywhere' }}>Host: {ev.hostEmail}</div>
              </div>
            </div>
            <hr className="rule" style={{ margin: '18px 0' }} />
            <div className="stack" style={{ gap: 14 }}>
              <ReplyMeter rate={i.responseRate} />
              <CapacityMeter confirmed={i.seatsConfirmed} expected={f.final ? 0 : f.expected} capacity={ev.capacity} />
              <div className="counts">
                <Link className="count-link" href={`${base}?filter=ATTENDING#guests`} scroll={false}><b>{i.counts.attending}</b> attending</Link>
                <Link className="count-link" href={`${base}?filter=NO_REPLY#guests`} scroll={false}><b>{i.counts.noReply}</b> waiting</Link>
                <Link className="count-link" href={`${base}?filter=DECLINED#guests`} scroll={false}><b>{i.counts.declined}</b> declined</Link>
                {i.counts.waitlisted > 0 && <Link className="count-link" href={`${base}?filter=WAITLISTED#guests`} scroll={false}><b>{i.counts.waitlisted}</b> waitlisted</Link>}
              </div>
            </div>
          </section>
          <section className="card">
            <div className="card-head" style={{ marginBottom: 10 }}><h3>Dietary needs</h3><span className="subtle">{dietEntries.reduce((n, [, c]) => n + c, 0)} noted</span></div>
            {dietEntries.length ? (
              <div className="chips">{dietEntries.map(([d, n]) => <Link key={d} href={`${base}?q=${encodeURIComponent(d)}#guests`} scroll={false} className="pill plain count-link" title={`Show guests with ${d}`}>{d} <b>{n}</b></Link>)}</div>
            ) : <p className="muted" style={{ margin: 0 }}>None noted yet.</p>}
          </section>
        </div>
      </div>

      {ev.headcount && (
        <section className="card">
          <div className="card-head">
            <h3>Final headcount, as emailed to the host</h3>
            <a className="btn secondary small" href={`/api/events/${encodeURIComponent(ev.id)}/caterer`}><IconDownload /> CSV</a>
          </div>
          <pre className="headcount">{formatHeadcountBody(ev.headcount)}</pre>
          {ev.headcount.escalations.length > 0 && <p className="escalation" style={{ marginTop: 12 }}>VIPs without a reply (not counted): {ev.headcount.escalations.join(', ')}</p>}
        </section>
      )}

      {i.actions.length > 0 && (
        <section className="card">
          <div className="card-head"><h3>Needs attention</h3></div>
          <ul className="queue">
            {i.actions.map((a, k) => (
              <li key={k}>
                <span className={`sev ${a.severity}`}>{a.severity === 'low' ? <IconClock /> : <IconAlert />}<span className="sr-only">{a.severity} priority</span></span>
                <div><div className="q-title">{a.title}</div><div className="q-detail">{a.detail}</div></div>
                {a.guestIds.length > 0 && <AskButton label="Draft nudges" prompt={`For ${ev.id}, draft short, warm personal messages to ${a.guestIds.join(', ')} about: ${a.title}. Propose them for my approval.`} />}
              </li>
            ))}
          </ul>
        </section>
      )}

      <nav className="tabs" id="guests" aria-label="Event sections">
        {TABS.map((t) => (
          <Link key={t.key} href={t.key === 'guests' ? base : `${base}?tab=${t.key}`} aria-current={tab === t.key ? 'page' : undefined} scroll={false}>
            {t.label}{t.key === 'messages' ? ` (${outbox.length})` : ''}
          </Link>
        ))}
      </nav>

      {tab === 'guests' && (
        <GuestBoard
          key={`${searchParams.filter ?? ''}|${searchParams.q ?? ''}`}
          initialFilter={searchParams.filter}
          initialQuery={searchParams.q}
          eventId={ev.id}
          closed={ev.closed}
          guests={guests}
          messages={outbox.map((m) => ({ guestId: m.guestId, to: m.to, subject: m.subject, body: m.body, at: eventTime(ev, m.at), channel: m.channel ?? 'email', delivered: m.delivered }))}
        />
      )}

      {tab === 'messages' && (
        <section className="card flush">
          {outbox.length === 0 ? <p className="muted" style={{ padding: 24 }}>Nothing sent yet.</p> : (
            <ul className="plain" style={{ padding: '4px 24px' }}>
              {outbox.slice().reverse().slice(0, 300).map((m, k) => (
                <li key={k}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                    <strong style={{ display: 'flex', gap: 8, alignItems: 'center' }}><IconMail width={16} height={16} />{m.subject}</strong>
                    <span className="subtle">{eventTime(ev, m.at)}</span>
                  </div>
                  <div className="subtle" style={{ marginTop: 2 }}>
                    To {m.to} · {m.channel === 'whatsapp' ? 'WhatsApp' : 'email'} ·{' '}
                    <span className={`pill plain ${m.delivered === 'failed' ? 'danger' : m.delivered === 'sent' ? 'ok' : ''}`}>{m.delivered}</span>
                    {m.error ? ` ${m.error}` : ''}
                  </div>
                  <details style={{ marginTop: 6 }}><summary className="subtle" style={{ cursor: 'pointer' }}>Show message</summary><pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 13, color: 'var(--ink-2)' }}>{m.body}</pre></details>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tab === 'activity' && <ActivityTab eventId={ev.id} activity={ev.activity} />}

      {tab === 'settings' && (
        <div className="stack">
          <EventSettings id={ev.id} name={ev.name} capacity={ev.capacity} hostEmail={ev.hostEmail} venue={ev.venue} eventDate={ev.eventDate} closed={ev.closed} isOwner={user?.role === 'owner'} audience={audienceCounts(ev)} />
          {!ev.closed && (
            <section className="card">
              <div className="card-head"><h3>Record replies that came in elsewhere</h3></div>
              <p className="muted">Paste a guest’s words exactly as they wrote them. The same rules read it as an emailed reply, in English or Hinglish.</p>
              <ReplyForm eventId={ev.id} guests={ev.guests.map((g) => ({ id: g.id, name: g.name }))} />
              <hr className="rule" />
              <p className="muted">Or upload a sheet of replies (columns <code>guest_id</code> and <code>reply</code>).</p>
              <ReplyUpload events={[{ id: ev.id, name: ev.name }]} fixedEventId={ev.id} />
            </section>
          )}
          {ev.timeMode === 'manual' && !ev.closed && (
            <section className="card">
              <div className="card-head"><h3>Manual clock</h3></div>
              <p className="muted">This event runs on a clock you move by hand, for demos and testing.</p>
              <AdvanceForm eventId={ev.id} />
            </section>
          )}
        </div>
      )}
    </>
  );
}

async function ActivityTab({ eventId, activity }: { eventId: string; activity: string[] }) {
  const entries = await listAudit({ eventId, limit: 50 });
  return (
    <div className="split">
      <section className="card">
        <div className="card-head"><h3>What happened</h3></div>
        <ul className="plain">
          {activity.slice().reverse().slice(0, 200).map((line, k) => {
            const m = line.match(/^(\S+ \S+ UTC)\s+(.*)$/);
            return <li key={k}><span className="subtle">{m ? when(Date.parse(m[1].replace(' UTC', 'Z').replace(' ', 'T'))) : ''}</span><br />{m ? m[2] : line}</li>;
          })}
        </ul>
      </section>
      <section className="card">
        <div className="card-head"><h3>Who did it</h3><Link href="/audit" className="subtle">Full audit log</Link></div>
        {entries.length === 0 ? <p className="muted">No host actions on this event yet.</p> : (
          <ul className="plain">
            {entries.map((e, k) => <li key={k}><span className="subtle">{when(e.at)} · {e.actor}</span><br /><b>{e.action}</b>{e.detail ? ` · ${e.detail}` : ''}</li>)}
          </ul>
        )}
      </section>
    </div>
  );
}
