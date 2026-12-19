import { NextResponse } from 'next/server';
import { applyReply, findGuestId, getEvent, RsvpError } from '@/lib/engine';
import { errorResponse } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Records a guest's reply. Body: { "guest": "G001" or the guest's email, "text": "yes, bringing my wife" }.
 * Used by the host's reply form and for replies pasted in from elsewhere.
 */
export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const ev = await getEvent(params.id);
    if (!ev) return NextResponse.json({ ok: false, error: `No event ${params.id}.` }, { status: 404 });

    const body = await request.json().catch(() => null);
    const guest = typeof body?.guest === 'string' ? body.guest : '';
    const text = typeof body?.text === 'string' ? body.text : '';
    if (!guest.trim()) return NextResponse.json({ ok: false, error: 'Say which guest this reply is from.' }, { status: 400 });

    const guestId = findGuestId(ev, guest);
    if (!guestId) return NextResponse.json({ ok: false, error: `No guest matches "${guest}".` }, { status: 404 });

    await applyReply(ev, guestId, text);
    return NextResponse.json({ ok: true, guestId });
  } catch (err) {
    return errorResponse(err);
  }
}
