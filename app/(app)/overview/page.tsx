import type { Metadata } from 'next';
import Link from 'next/link';
import AskButton from '@/components/AskButton';
import { CapacityMeter, CountdownRing, ReplyMeter, SeatsChart, Sparkline } from '@/components/Charts';
import CountUp from '@/components/CountUp';
import { IconAlert, IconChevron, IconClock, IconEvents, IconPlus } from '@/components/Icons';
import { listEvents, nowFor, type EventRecord } from '@/lib/engine';
import { closesIn, HEALTH_LABEL } from '@/lib/format';
import { portfolioInsights, type Severity } from '@/lib/insights';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Overview' };

function greeting(): string {
  const h = Number(new Date().toLocaleString('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }));
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

/** Sums each event's last known value at evenly spaced moments, for the tile sparklines. */
function trend(events: EventRecord[], pick: (p: NonNullable<EventRecord['timeline']>[number], ev: EventRecord) => number): number[] {
  const open = events.filter((e) => e.timeMode === 'real' && (e.timeline?.length ?? 0) > 0);
  if (!open.length) return [];
  const start = Math.min(...open.map((e) => e.startedAt));
  const end = Date.now();
  return Array.from({ length: 14 }, (_, i) => {
    const t = start + ((end - start) * i) / 13;
    return open.reduce((sum, ev) => {
      const pts = (ev.timeline ?? []).filter((p) => p.at <= t);
      return sum + (pts.length ? pick(pts[pts.length - 1], ev) : 0);
    }, 0);
  });
}

const SEV_LABEL: Record<Severity, string> = { high: 'High priority', medium: 'Medium priority', low: 'Low priority' };

export default async function Overview() {
  const events = await listEvents();
  const p = portfolioInsights(events);
  const t = p.totals;
  const open = p.events.filter((e) => !e.closed);
  const replyRate = t.guests ? t.responded / t.guests : 0;
  const forecast = open.reduce((n, e) => n + e.forecast.expected, 0);
  const forecastLow = open.reduce((n, e) => n + e.forecast.low, 0);
  const forecastHigh = open.reduce((n, e) => n + e.forecast.high, 0);
  const high = p.actions.filter((a) => a.severity === 'high').length;
  const byId = new Map(events.map((e) => [e.id, e]));
  const spotlight = open.slice().sort((a, b) => a.minutesToClose - b.minutesToClose)[0];
  const spotEv = spotlight ? byId.get(spotlight.eventId)! : undefined;

  const headline =
    t.events === 0
      ? <>Let’s plan your <em>first event.</em></>
      : high > 0
        ? <>{open.length} event{open.length === 1 ? '' : 's'} running. <em>{high} thing{high === 1 ? ' needs' : 's need'} you today.</em></>
        : open.length
          ? <>{open.length} event{open.length === 1 ? '' : 's'} running, <em>all on track.</em></>
          : <>All events are closed. <em>Headcounts are in.</em></>;

  return (
    <>
      <section className="briefing">
        <span className="eyebrow">{greeting()}</span>
        <h1 style={{ marginTop: 10 }}>{headline}</h1>
        <p>
          {t.events === 0
            ? 'Upload a guest list or build one here. Every guest gets a one-click RSVP link, gentle reminders, and you get a headcount you can trust.'
            : `${t.responded} of ${t.guests} guests have answered across ${t.events} event${t.events === 1 ? '' : 's'}. ` +
              (open.length ? `If replies keep their pace, expect about ${forecast} seats at close.` : '')}
        </p>
        <div className="head-actions" style={{ marginTop: 20 }}>
          <Link href="/events/new" className="btn"><IconPlus /> New event</Link>
          {t.events > 0 && <AskButton prompt="What needs my attention today, and what should I do first?" label="Brief me" className="secondary" />}
        </div>
      </section>

      {t.events > 0 && (
        <section className="tiles" aria-label="Key numbers">
          <Link href="/events" className="tile tile-link" aria-label="Reply rate: open events">
            <span className="tile-label">Reply rate</span>
            <span className="tile-value"><CountUp value={Math.round(replyRate * 100)} /><small>%</small></span>
            <span className="tile-note">{t.responded} of {t.guests} guests</span>
            <Sparkline values={trend(events, (pt) => pt.attending + pt.declined)} color="var(--brass)" />
          </Link>
          <Link href="/events" className="tile tile-link" aria-label="Seats confirmed: open events">
            <span className="tile-label">Seats confirmed</span>
            <span className="tile-value"><CountUp value={t.seatsConfirmed} /><small> / {t.capacity}</small></span>
            <span className="tile-note">across open events</span>
            <Sparkline values={trend(events, (pt) => pt.seats)} />
          </Link>
          <Link href={open[0] ? `/events/${encodeURIComponent(open[0].eventId)}` : '/events'} className="tile feature tile-link" aria-label="Forecast at close: open the event">
            <span className="tile-label">Forecast at close</span>
            <span className="tile-value"><CountUp value={forecast} /></span>
            <span className="tile-note">{open.length ? `likely ${forecastLow} to ${forecastHigh} seats` : 'no open events'}</span>
          </Link>
          <a href="#attention" className={`tile tile-link ${high ? 'alert' : ''}`} aria-label="Needs attention: jump to the list">
            <span className="tile-label">Needs attention</span>
            <span className="tile-value"><CountUp value={high} /></span>
            <span className="tile-note">{t.atRisk} at risk · {p.actions.length} suggestions</span>
          </a>
        </section>
      )}

      {t.events === 0 ? (
        <section className="card empty-state">
          <IconEvents />
          <h3>No events yet</h3>
          <p>Create an event in a few steps, or run one of the ready-made sample events to see the studio in action.</p>
          <div className="head-actions" style={{ justifyContent: 'center' }}>
            <Link href="/events/new" className="btn"><IconPlus /> Create an event</Link>
            <Link href="/events/new?tab=samples" className="btn secondary">Try a sample event</Link>
          </div>
        </section>
      ) : (
        <div className="split">
          <section className="card" id="attention">
            <div className="card-head">
              <h2>Needs attention</h2>
              <span className="subtle">{p.actions.length} item{p.actions.length === 1 ? '' : 's'}</span>
            </div>
            {p.actions.length === 0 ? (
              <p className="muted">Nothing needs you right now. Replies are flowing and every event fits its venue.</p>
            ) : (
              <ul className="queue">
                {p.actions.slice(0, 7).map((a, i) => (
                  <li key={i}>
                    <span className={`sev ${a.severity}`} title={SEV_LABEL[a.severity]}>
                      {a.severity === 'low' ? <IconClock /> : <IconAlert />}
                      <span className="sr-only">{SEV_LABEL[a.severity]}</span>
                    </span>
                    <div>
                      <div className="q-event">{a.eventId} · {byId.get(a.eventId)?.name}</div>
                      <div className="q-title"><Link href={`/events/${encodeURIComponent(a.eventId)}`}>{a.title}</Link></div>
                      <div className="q-detail">{a.detail}</div>
                    </div>
                    {a.guestIds.length > 0 ? (
                      <AskButton
                        label="Draft nudges"
                        prompt={`For ${a.eventId}, draft short, warm personal messages to ${a.guestIds.join(', ')} about: ${a.title}. Propose them for my approval.`}
                      />
                    ) : (
                      <Link className="btn ghost small" href={`/events/${encodeURIComponent(a.eventId)}`} aria-label={`Open ${a.eventId}`}><IconChevron /></Link>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {spotlight && spotEv ? (
            <section className="card">
              <div className="card-head">
                <div>
                  <span className="eyebrow">Closing soonest</span>
                  <h2 style={{ marginTop: 4 }}><Link href={`/events/${encodeURIComponent(spotlight.eventId)}`} style={{ color: 'inherit', textDecoration: 'none' }}>{spotlight.name}</Link></h2>
                </div>
                <CountdownRing ev={spotEv} now={nowFor(spotEv)} size={96} />
              </div>
              <div className="forecast-figure" style={{ marginBottom: 12 }}>
                <span className="big">{spotlight.forecast.expected}</span>
                <span className="range">{spotlight.forecast.low === spotlight.forecast.high ? 'seats forecast · the venue will be full' : `seats forecast · likely ${spotlight.forecast.low} to ${spotlight.forecast.high}`}</span>
              </div>
              <SeatsChart ev={spotEv} forecast={spotlight.forecast} now={nowFor(spotEv)} />
            </section>
          ) : (
            <section className="card"><p className="muted">All events are closed.</p></section>
          )}
        </div>
      )}

      {t.events > 0 && (
        <>
          <div className="section-title">
            <h2>Events</h2>
            <Link href="/events" className="subtle">View all</Link>
          </div>
          <div className="event-grid">
            {p.events.slice(0, 6).map((e) => (
              <Link key={e.eventId} href={`/events/${encodeURIComponent(e.eventId)}`} className="event-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span className="ev-id">{e.eventId}</span>
                  <span className={`health ${e.health}`}>{HEALTH_LABEL[e.health]}</span>
                </div>
                <h3>{e.name}</h3>
                <div className="ev-meta">
                  <span>{e.closed ? 'Closed' : closesIn(e.minutesToClose)}</span>
                  <span>{e.guests} guests</span>
                </div>
                <ReplyMeter rate={e.responseRate} />
                <CapacityMeter confirmed={e.seatsConfirmed} expected={e.forecast.expected} capacity={e.capacity} />
                <div className="ev-foot">
                  <span>{e.counts.attending} attending · {e.counts.noReply} waiting</span>
                  {e.silentVips.length > 0 ? <span className="pill vip">{e.silentVips.length} VIP silent</span> : <IconChevron width={16} height={16} />}
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </>
  );
}
