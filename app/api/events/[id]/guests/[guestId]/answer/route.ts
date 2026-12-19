import { NextResponse } from 'next/server';
import { audit } from '@/lib/audit';
import { applyStructuredReply } from '@/lib/engine';
import { errorResponse } from '@/lib/http';
import { actorFor } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * The host records a guest's answer they got another way (a call, WhatsApp, in person).
 * Body: { attending: boolean, plusOnes?: number, diet?: string[], dietNote?: string }.
 * After close, attending=false cancels the guest and promotes the waitlist.
 */
export async function POST(
  request: Request,
  props: { params: Promise<{ id: string; guestId: string }> }
) {
  const params = await props.params;
  try {
    const actor = await actorFor(request);
    const b = await request.json().catch(() => null);
    if (typeof b?.attending !== 'boolean') return NextResponse.json({ ok: false, error: 'Say whether they are attending.' }, { status: 400 });
    const eventId = decodeURIComponent(params.id);
    await applyStructuredReply(eventId, params.guestId, {
      attending: b.attending,
      plusOnes: Number(b.plusOnes ?? 0),
      diet: Array.isArray(b.diet) ? b.diet.map(String) : [],
      dietNote: typeof b.dietNote === 'string' ? b.dietNote : undefined,
    }, 'host');
    await audit(actor.label, b.attending ? 'answer.attending' : 'answer.not-attending', eventId, `${params.guestId}${b.attending ? ` +${Number(b.plusOnes ?? 0)}` : ''}`);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
