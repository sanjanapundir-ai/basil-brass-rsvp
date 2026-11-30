import { NextResponse } from 'next/server';
import { secretsMatch } from '@/lib/auth';
import { getEvent } from '@/lib/engine';
import { errorResponse } from '@/lib/http';
import { events } from '@/lib/store';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Brings every real-time event up to date: sends due reminders and closes windows that have passed.
 * Requires CRON_SECRET (Vercel Cron sends it as a Bearer token). Refused while CRON_SECRET is unset.
 * Pages and API calls also do this on each request, so this is a backstop for quiet events.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ ok: false, error: 'Cron is not configured (CRON_SECRET is not set).' }, { status: 503 });
  }
  if (!secretsMatch(request.headers.get('authorization'), `Bearer ${secret}`)) {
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
