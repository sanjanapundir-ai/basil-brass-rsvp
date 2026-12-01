import { NextResponse } from 'next/server';
import { secretsMatch } from '@/lib/auth';
import { digestDue, sendDigest } from '@/lib/digest';
import { getEvent } from '@/lib/engine';
import { errorResponse } from '@/lib/http';
import { events } from '@/lib/store';
import { recordCron } from '@/lib/telemetry';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;
export const runtime = 'nodejs';

/**
 * Brings every real-time event up to date: sends due reminders, closes windows that have passed,
 * and emails each open event's host a daily digest.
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
    const started = Date.now();
    const processed: string[] = [];
    const digests: string[] = [];
    for (const id of events.keys()) {
      const ev = await getEvent(id);
      if (!ev) continue;
      processed.push(id);
      if (digestDue(ev)) {
        await sendDigest(ev);
        digests.push(id);
      }
    }
    recordCron({ at: started, processed: processed.length, digests: digests.length, durationMs: Date.now() - started });
    return NextResponse.json({ ok: true, processed, digests });
  } catch (err) {
    return errorResponse(err);
  }
}
