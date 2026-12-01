import type { Metadata } from 'next';
import Link from 'next/link';
import { listAudit } from '@/lib/audit';
import { when } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Audit log' };

const LABEL: Record<string, string> = {
  'session.signed-in': 'Signed in',
  'account.owner-created': 'Created the owner account',
  'account.password-changed': 'Changed their password',
  'event.created': 'Created an event',
  'event.updated': 'Changed event settings',
  'event.deleted': 'Deleted an event',
  'guest.added': 'Added a guest',
  'guest.updated': 'Edited a guest',
  'answer.attending': 'Recorded an answer: attending',
  'answer.not-attending': 'Recorded an answer: not attending',
  'assistant.proposed': 'Assistant drafted messages',
  'assistant.approved': 'Approved and sent messages',
  'assistant.discarded': 'Discarded drafted messages',
  'team.added': 'Added a team member',
  'team.deactivated': 'Deactivated a team member',
  'team.reactivated': 'Reactivated a team member',
  'team.password-reset': 'Reset a password',
  'reply.link': 'Guest answered with their RSVP link',
  'reply.email': 'Guest replied by email',
};

export default async function AuditPage() {
  const entries = await listAudit({ limit: 300 });
  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Last {entries.length} actions</span>
          <h1>Audit log</h1>
          <p className="lead">Every change a person, guest or the assistant made, and when. Nothing here can be edited.</p>
        </div>
      </div>
      <section className="card flush">
        {entries.length === 0 ? <p className="muted" style={{ padding: 24 }}>Nothing yet.</p> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>When</th><th>Who</th><th>What</th><th>Event</th><th>Details</th></tr></thead>
              <tbody>
                {entries.map((e, i) => (
                  <tr key={i}>
                    <td className="cell-sub" style={{ whiteSpace: 'nowrap' }}>{when(e.at)}</td>
                    <td>{e.actor.startsWith('guest:') ? <span className="pill info plain">{e.actor.slice(6)}</span> : e.actor}</td>
                    <td className="cell-main">{LABEL[e.action] ?? e.action}</td>
                    <td>{e.eventId ? <Link href={`/events/${encodeURIComponent(e.eventId)}`}>{e.eventId}</Link> : '–'}</td>
                    <td className="cell-sub" style={{ maxWidth: 360 }}>{e.detail || '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
