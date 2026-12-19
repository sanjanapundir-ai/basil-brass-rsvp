import { NextResponse } from 'next/server';
import { audit } from '@/lib/audit';
import { announce, type Audience } from '@/lib/engine';
import { errorResponse } from '@/lib/http';
import { actorFor } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 300;

const AUDIENCES: Audience[] = ['invited', 'attending', 'waiting', 'waitlisted', 'everyone'];

/** Emails an update to a group of guests. Body: { audience, subject, body }. */
export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const actor = await actorFor(request);
    const b = (await request.json().catch(() => null)) ?? {};
    const audience = AUDIENCES.includes(b.audience) ? (b.audience as Audience) : 'invited';
    const out = await announce(decodeURIComponent(params.id), { audience, subject: String(b.subject ?? ''), body: String(b.body ?? '') }, actor.label);
    await audit(actor.label, 'event.announced', decodeURIComponent(params.id), `${out.sent} guests (${audience}): ${String(b.subject ?? '').slice(0, 120)}`);
    return NextResponse.json({ ok: true, ...out });
  } catch (err) {
    return errorResponse(err);
  }
}
