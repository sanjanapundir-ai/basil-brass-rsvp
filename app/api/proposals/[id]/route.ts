import { NextResponse } from 'next/server';
import { audit } from '@/lib/audit';
import { sendGuestMessages } from '@/lib/engine';
import { errorResponse } from '@/lib/http';
import { decideProposal, getProposal } from '@/lib/proposals';
import { actorFor } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** The host approves (sends) or discards messages the assistant drafted. Body: { decision: "approve" | "discard" }. */
export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const actor = await actorFor(request);
    if (!actor.user) return NextResponse.json({ ok: false, error: 'Only a signed-in host can approve messages.' }, { status: 403 });
    const body = await request.json().catch(() => null);
    const decision = body?.decision;
    if (decision !== 'approve' && decision !== 'discard') {
      return NextResponse.json({ ok: false, error: 'decision must be "approve" or "discard".' }, { status: 400 });
    }
    const p = await getProposal(params.id);
    if (!p) return NextResponse.json({ ok: false, error: 'No such proposal.' }, { status: 404 });
    if (!(await decideProposal(p.id, decision === 'approve' ? 'approved' : 'discarded', actor.label))) {
      return NextResponse.json({ ok: false, error: 'This proposal was already decided.' }, { status: 409 });
    }
    if (decision === 'discard') {
      await audit(actor.label, 'assistant.discarded', p.eventId, p.id);
      return NextResponse.json({ ok: true, sent: [], skipped: [] });
    }
    const result = await sendGuestMessages(p.eventId, p.items, actor.label);
    await audit(actor.label, 'assistant.approved', p.eventId, `${p.id}: sent to ${result.sent.join(', ') || 'nobody'}`);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return errorResponse(err);
  }
}
