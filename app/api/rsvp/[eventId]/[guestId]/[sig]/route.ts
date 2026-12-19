import { NextResponse } from 'next/server';
import { audit } from '@/lib/audit';
import { applyStructuredReply, RsvpError } from '@/lib/engine';
import { errorResponse } from '@/lib/http';
import { verifyRsvp } from '@/lib/rsvp-link';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Params = { params: Promise<{ eventId: string; guestId: string; sig: string }> };

/** A guest answers from their personal link. Body: { attending, plusOnes?, diet?, dietNote? }. */
export async function POST(request: Request, props: Params) {
  const params = await props.params;
  const eventId = decodeURIComponent(params.eventId);
  const guestId = decodeURIComponent(params.guestId);
  if (!verifyRsvp(eventId, guestId, params.sig)) {
    return NextResponse.json({ ok: false, error: 'This RSVP link isn’t valid.' }, { status: 403 });
  }
  try {
    const b = await request.json().catch(() => null);
    if (typeof b?.attending !== 'boolean') return NextResponse.json({ ok: false, error: 'Please choose yes or no.' }, { status: 400 });
    const ev = await applyStructuredReply(eventId, guestId, {
      attending: b.attending,
      plusOnes: Number(b.plusOnes ?? 0),
      diet: Array.isArray(b.diet) ? b.diet.map(String).slice(0, 10) : [],
      dietNote: typeof b.dietNote === 'string' ? b.dietNote : undefined,
    }, 'link');
    const g = ev.guests.find((x) => x.id === guestId)!;
    await audit(`guest:${guestId}`, 'reply.link', eventId, b.attending ? `attending +${g.plusOnes}` : 'not attending');
    return NextResponse.json({ ok: true, status: g.status, plusOnes: g.plusOnes });
  } catch (err) {
    if (err instanceof RsvpError && err.code === 'CLOSED') {
      return NextResponse.json({ ok: false, error: 'Replies for this event have closed. Please contact your host.' }, { status: 409 });
    }
    return errorResponse(err);
  }
}
