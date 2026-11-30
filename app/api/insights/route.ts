import { NextResponse } from 'next/server';
import { getEvent, type EventRecord } from '@/lib/engine';
import { errorResponse } from '@/lib/http';
import { eventInsights, portfolioInsights } from '@/lib/insights';
import { events } from '@/lib/store';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Health, numbers and recommended actions for every event, or one with ?event=EV-01. */
export async function GET(request: Request) {
  try {
    const id = new URL(request.url).searchParams.get('event');
    if (id) {
      const ev = await getEvent(id);
      if (!ev) return NextResponse.json({ ok: false, error: `No event ${id}.` }, { status: 404 });
      return NextResponse.json({ ok: true, insights: eventInsights(ev) });
    }
    const list: EventRecord[] = [];
    for (const key of events.keys()) {
      const ev = await getEvent(key);
      if (ev) list.push(ev);
    }
    return NextResponse.json({ ok: true, ...portfolioInsights(list) });
  } catch (err) {
    return errorResponse(err);
  }
}
