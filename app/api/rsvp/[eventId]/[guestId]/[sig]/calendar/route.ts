import { getEvent } from '@/lib/engine';
import { appUrl, verifyRsvp } from '@/lib/rsvp-link';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const esc = (s: string) => s.replace(/[\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');

/** An .ics calendar file for the event, from the guest's personal link. */
export async function GET(
  _req: Request,
  props: { params: Promise<{ eventId: string; guestId: string; sig: string }> }
) {
  const params = await props.params;
  const eventId = decodeURIComponent(params.eventId);
  const guestId = decodeURIComponent(params.guestId);
  if (!verifyRsvp(eventId, guestId, params.sig)) return new Response('Not found', { status: 404 });
  const ev = await getEvent(eventId);
  if (!ev?.eventDate) return new Response('This event has no date yet.', { status: 404 });
  const start = new Date(ev.eventDate);
  const end = new Date(start.getTime() + 3 * 3600_000);
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Basil & Brass//RSVP//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${ev.id}-${guestId}@basil-brass`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(ev.name)}`,
    ev.venue ? `LOCATION:${esc(ev.venue)}` : '',
    `DESCRIPTION:${esc(`Your RSVP: ${appUrl()}/r/${ev.id}/${guestId}/${params.sig}`)}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean).join('\r\n');
  return new Response(ics + '\r\n', {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': `attachment; filename="${ev.id}.ics"` },
  });
}
