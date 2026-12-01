import type { Metadata } from 'next';
import Link from 'next/link';
import { CapacityMeter, ReplyMeter } from '@/components/Charts';
import { IconEvents, IconPlus } from '@/components/Icons';
import { listEvents } from '@/lib/engine';
import { closesIn, HEALTH_LABEL } from '@/lib/format';
import { portfolioInsights } from '@/lib/insights';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Events' };

export default async function EventsPage() {
  const p = portfolioInsights(await listEvents());
  const open = p.events.filter((e) => !e.closed);
  const closed = p.events.filter((e) => e.closed);

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">{p.totals.events} event{p.totals.events === 1 ? '' : 's'}</span>
          <h1>Events</h1>
        </div>
        <div className="head-actions"><Link href="/events/new" className="btn"><IconPlus /> New event</Link></div>
      </div>

      {p.events.length === 0 && (
        <section className="card empty-state">
          <IconEvents />
          <h3>No events yet</h3>
          <p>Create one in three steps, or run a sample event.</p>
          <div className="head-actions" style={{ justifyContent: 'center' }}>
            <Link href="/events/new" className="btn"><IconPlus /> Create an event</Link>
            <Link href="/events/new?tab=samples" className="btn secondary">Try a sample</Link>
          </div>
        </section>
      )}

      {[['Collecting replies', open], ['Closed', closed]].map(([title, list]) =>
        (list as typeof open).length ? (
          <section key={title as string} style={{ marginBottom: 28 }}>
            <div className="section-title" style={{ marginTop: 0 }}><h2>{title as string}</h2><span className="subtle">{(list as typeof open).length}</span></div>
            <div className="event-grid">
              {(list as typeof open).map((e) => (
                <Link key={e.eventId} href={`/events/${encodeURIComponent(e.eventId)}`} className="event-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span className="ev-id">{e.eventId}</span>
                    <span className={`health ${e.health}`}>{HEALTH_LABEL[e.health]}</span>
                  </div>
                  <h3>{e.name}</h3>
                  <div className="ev-meta"><span>{e.closed ? 'Closed' : closesIn(e.minutesToClose)}</span><span>{e.guests} guests</span><span>{e.timeMode === 'real' ? 'real time' : 'manual clock'}</span></div>
                  <ReplyMeter rate={e.responseRate} />
                  <CapacityMeter confirmed={e.seatsConfirmed} expected={e.closed ? 0 : e.forecast.expected} capacity={e.capacity} />
                  <div className="ev-foot">
                    <span>{e.closed ? `Final ${e.forecast.expected}` : `Forecast ${e.forecast.expected} (${e.forecast.low}–${e.forecast.high})`}</span>
                    <span>{e.actions.length ? `${e.actions.length} to review` : 'All good'}</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null,
      )}
    </>
  );
}
