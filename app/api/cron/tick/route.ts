import { NextResponse } from 'next/server';
import { getEvent } from '@/lib/engine';
import { errorResponse } from '@/lib/http';
import { events } from '@/lib/store';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Brings every real-time event up to date: sends due reminders and closes windows that have passed.
 * Protected by CRON_SECRET when it is set (Vercel Cron sends it as a Bearer token).
 * Pages and API calls also do this on each request, so this is a backstop for quiet events.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: 'Unauthorised.' }, { status: 401 });
  }
  try {
    const processed: string[] = [];
    for (const id of events.keys()) {
      const ev = await getEvent(id);
      if (ev) processed.push(id);
    }
    return NextResponse.json({ ok: true, processed });
  } catch (err) {
    return errorResponse(err);
  }
}
