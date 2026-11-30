import UploadForm from '@/components/UploadForm';
import { config } from '@/lib/config';
import { getEvent } from '@/lib/engine';
import { events } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const list = [];
  for (const id of events.keys()) {
    const ev = await getEvent(id);
    if (ev) list.push(ev);
  }

  return (
    <>
      <h1>Get the headcount right</h1>
      <p className="lead">
        Upload one event&apos;s guest list. Every guest is emailed once, reminded if they stay quiet, and the host
        receives the final headcount and dietary summary when the RSVP window closes.
      </p>

      <section className="card">
        <UploadForm defaultTimeMode={config.defaultTimeMode} />
        <p className="subtle" style={{ marginTop: 14 }}>
          Email: <strong>{config.emailMode === 'resend' ? 'sent through Resend' : 'simulated (kept in the app outbox)'}</strong>.
          Replies can also arrive by email at <code>/api/inbound</code>.
        </p>
      </section>

      <h2>Events</h2>
      {list.length === 0 ? (
        <p className="subtle">No events yet. Upload a roster to start one.</p>
      ) : (
        <section className="card">
          <table>
            <thead>
              <tr>
                <th>Event</th>
                <th>Timing</th>
                <th>Status</th>
                <th className="num">Guests</th>
              </tr>
            </thead>
            <tbody>
              {list.map((ev) => (
                <tr key={ev.id}>
                  <td><a href={`/events/${encodeURIComponent(ev.id)}`}>{ev.id}: {ev.name}</a></td>
                  <td>{ev.timeMode === 'real' ? 'Real time' : 'Manual clock'}</td>
                  <td>{ev.closed ? 'Closed' : 'Open'}</td>
                  <td className="num">{ev.guests.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </>
  );
}
