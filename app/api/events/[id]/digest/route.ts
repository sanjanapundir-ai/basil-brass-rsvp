import { NextResponse } from 'next/server';
import { sendDigest } from '@/lib/digest';
import { getEvent } from '@/lib/engine';
import { errorResponse } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Sends the host this event's digest now, instead of waiting for the daily run. */
export async function POST(_req: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const ev = await getEvent(decodeURIComponent(params.id));
    if (!ev) return NextResponse.json({ ok: false, error: 'No such event.' }, { status: 404 });
    if (ev.closed) return NextResponse.json({ ok: false, error: 'The window has closed; the host already has the final headcount.' }, { status: 409 });
    await sendDigest(ev);
    return NextResponse.json({ ok: true, eventId: ev.id, sentTo: ev.hostEmail });
  } catch (err) {
    return errorResponse(err);
  }
}
