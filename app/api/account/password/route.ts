import { NextResponse } from 'next/server';
import { authenticate, setPassword } from '@/lib/accounts';
import { audit } from '@/lib/audit';
import { errorResponse } from '@/lib/http';
import { actorFor } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** A signed-in host changes their own password. Body: { current, next }. */
export async function POST(request: Request) {
  try {
    const actor = await actorFor(request);
    if (!actor.user) return NextResponse.json({ ok: false, error: 'Sign in first.' }, { status: 403 });
    const b = (await request.json().catch(() => null)) ?? {};
    const next = String(b.next ?? '');
    if (next.length < 10) return NextResponse.json({ ok: false, error: 'Use at least 10 characters.' }, { status: 400 });
    if (!(await authenticate(actor.user.email, String(b.current ?? '')))) {
      return NextResponse.json({ ok: false, error: 'Your current password is not right.' }, { status: 400 });
    }
    await setPassword(actor.user.id, next);
    await audit(actor.label, 'account.password-changed');
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
