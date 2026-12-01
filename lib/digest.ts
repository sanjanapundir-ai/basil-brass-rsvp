import { mutate, nowFor, type EventRecord } from './engine';
import { eventInsights, formatDigest } from './insights';
import { queueMail } from './messaging';

const DIGEST_EVERY_MS = 20 * 60 * 60 * 1000; // once a day, with slack for cron timing

/** Emails the host a status digest for an open event and records when it went out. */
export async function sendDigest(evOrId: EventRecord | string): Promise<EventRecord> {
  const { ev } = await mutate(evOrId, (ev) => {
    const at = nowFor(ev);
    const i = eventInsights(ev);
    const tag = i.health === 'at-risk' ? 'Needs attention' : i.health === 'watch' ? 'Worth a look' : 'On track';
    queueMail(ev, {
      eventId: ev.id,
      to: ev.hostEmail,
      subject: `[${ev.id}] Daily RSVP digest: ${tag}`,
      body: formatDigest(i),
      at,
    });
    ev.lastDigestAt = at;
    ev.activity.push(`${new Date(at).toISOString().replace('T', ' ').slice(0, 16)} UTC  Digest sent to host (${tag.toLowerCase()})`);
  });
  return ev;
}

/** True when a real-time event is open and has not had a digest in the last day. */
export function digestDue(ev: EventRecord): boolean {
  if (ev.closed || ev.timeMode !== 'real') return false;
  return ev.lastDigestAt === undefined || nowFor(ev) - ev.lastDigestAt >= DIGEST_EVERY_MS;
}
