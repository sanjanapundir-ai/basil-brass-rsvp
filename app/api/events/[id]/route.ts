import { NextResponse } from 'next/server';
import { getEvent } from '@/lib/engine';
import { errorResponse } from '@/lib/http';
import { outbox } from '@/lib/store';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Current state of an event, with its outbox. Due reminders are sent before this returns. */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    const ev = await getEvent(params.id);
    if (!ev) return NextResponse.json({ ok: false, error: `No event ${params.id}.` }, { status: 404 });
    return NextResponse.json({
      ok: true,
      event: ev,
      outbox: outbox.filter((m) => m.eventId === ev.id),
    });
  } catch (err) {
    return errorResponse(err);
  }
}
