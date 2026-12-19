import { NextResponse } from 'next/server';
import { advanceManual } from '@/lib/engine';
import { errorResponse } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;
export const runtime = 'nodejs';

/**
 * Manual-time events only. Body: { "minutes": 15 }.
 * Moves the event clock forward, sending any reminders due and closing the window if it has passed.
 */
export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const body = await request.json().catch(() => null);
    const minutes = Number(body?.minutes);
    const ev = await advanceManual(params.id, minutes);
    return NextResponse.json({ ok: true, closed: ev.closed, clock: ev.logicalNow });
  } catch (err) {
    return errorResponse(err);
  }
}
