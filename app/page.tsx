import ReplyUpload from '@/components/ReplyUpload';
import SampleSheets, { type SampleItem } from '@/components/SampleSheets';
import UploadForm from '@/components/UploadForm';
import { config } from '@/lib/config';
import { getEvent } from '@/lib/engine';
import { events } from '@/lib/store';
import manifest from '@/public/samples/manifest.json';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const list = [];
  for (const id of events.keys()) {
    const ev = await getEvent(id);
    if (ev) list.push(ev);
  }
  const eventOptions = list.map((ev) => ({ id: ev.id, name: ev.name }));
  const samples = manifest.files as SampleItem[];

  return (
    <>
      <h1>Get the headcount right</h1>
      <p className="lead">
        Upload a guest list for an event. Every guest is emailed once, reminded if they stay quiet, and the host
        receives the final headcount and dietary summary when the RSVP window closes.
      </p>

      <h2>Upload data</h2>
      <section className="card">
        <h3 style={{ margin: '0 0 8px', fontSize: '1rem' }}>Guest list (starts an event)</h3>
        <UploadForm defaultTimeMode={config.defaultTimeMode} />
        <p className="subtle" style={{ marginTop: 14 }}>
          Email: <strong>{config.emailMode === 'resend' ? 'sent through Resend' : 'simulated (kept in the app outbox)'}</strong>.
          Uploading an event ID that already exists replaces that event&apos;s earlier run.
        </p>
      </section>
      <section className="card">
        <h3 style={{ margin: '0 0 8px', fontSize: '1rem' }}>Replies (added to an existing event)</h3>
        <p className="subtle" style={{ margin: '0 0 12px' }}>
          Any sheet with a <code>guest_id</code> and <code>reply</code> column. Optional <code>event_id</code>.
        </p>
        <ReplyUpload events={eventOptions} />
      </section>

      <h2>Test sheets</h2>
      <section className="card">
        <p className="subtle" style={{ marginTop: 0 }}>
          Ready-made sheets for test runs. Download any of them, or run them here. {samples.length} sheets in total.
          The tests use the <code>@example.com</code> domain, so no real person is contacted.
        </p>
        <SampleSheets items={samples} events={eventOptions} />
      </section>

      <h2>Events</h2>
      {list.length === 0 ? (
        <p className="subtle">No events yet. Upload a guest list or run a test sheet to start one.</p>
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
