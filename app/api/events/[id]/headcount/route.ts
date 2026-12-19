import { NextResponse } from 'next/server';
import { formatHeadcountBody, getEvent } from '@/lib/engine';
import { errorResponse } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * The final headcount once the window has closed.
 * Default: the plain-text body the host receives ("G001 | ATTENDING | 2" lines, total, dietary counts).
 * ?format=json returns the structured result.
 */
export async function GET(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const ev = await getEvent(params.id);
    if (!ev) return NextResponse.json({ ok: false, error: `No event ${params.id}.` }, { status: 404 });
    if (!ev.headcount) {
      return NextResponse.json({ ok: false, error: 'The RSVP window is still open.' }, { status: 409 });
    }
    const format = new URL(request.url).searchParams.get('format');
    if (format === 'json') return NextResponse.json({ ok: true, eventId: ev.id, headcount: ev.headcount });
    return new NextResponse(formatHeadcountBody(ev.headcount), {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
