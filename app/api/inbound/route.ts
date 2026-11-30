import { NextResponse } from 'next/server';
import { applyReply, findGuestId, getEvent, RsvpError } from '@/lib/engine';
import { errorResponse } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Inbound email webhook (for example Resend's email.received, or any relay that POSTs JSON).
 *
 * Accepts either the flat shape { from, subject, text } or the wrapped shape { type, data: { from, subject, text } }.
 * The event is found from the [EV-01] tag in the subject. The guest is matched by sender email.
 */
export async function POST(request: Request) {
  try {
    const raw = await request.json().catch(() => null);
    if (!raw) return NextResponse.json({ ok: false, error: 'Expected a JSON body.' }, { status: 400 });
    const payload = raw.data && typeof raw.data === 'object' ? raw.data : raw;

    const from = extractAddress(String(payload.from ?? ''));
    const subject = String(payload.subject ?? '');
    const text = String(payload.text ?? '');

    const tag = subject.match(/\[([^\]]+)\]/);
    if (!tag) {
      return NextResponse.json({ ok: false, error: 'The subject must include the event ID, for example [EV-01].' }, { status: 422 });
    }
    const ev = await getEvent(tag[1]);
    if (!ev) return NextResponse.json({ ok: false, error: `No event ${tag[1]}.` }, { status: 404 });

    const guestId = findGuestId(ev, from);
    if (!guestId) return NextResponse.json({ ok: false, error: 'The sender is not on the guest list.' }, { status: 404 });

    await applyReply(ev, guestId, text);
    return NextResponse.json({ ok: true, eventId: ev.id, guestId });
  } catch (err) {
    if (err instanceof RsvpError && err.code === 'CLOSED') {
      return NextResponse.json({ ok: false, error: err.message }, { status: 409 });
    }
    return errorResponse(err);
  }
}

function extractAddress(from: string): string {
  const angle = from.match(/<([^>]+)>/);
  return (angle ? angle[1] : from).trim();
}
