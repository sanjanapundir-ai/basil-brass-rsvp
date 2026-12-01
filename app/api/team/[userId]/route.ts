import { NextResponse } from 'next/server';
import { generatePassword, getUser, setDisabled, setPassword } from '@/lib/accounts';
import { audit } from '@/lib/audit';
import { errorResponse } from '@/lib/http';
import { actorFor } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Owner deactivates, reactivates or resets the password of a host. Body: { disabled?: boolean, resetPassword?: true }. */
export async function PATCH(request: Request, { params }: { params: { userId: string } }) {
  try {
    const actor = await actorFor(request);
    if (actor.user?.role !== 'owner') return NextResponse.json({ ok: false, error: 'Only the studio owner can change accounts.' }, { status: 403 });
    const target = await getUser(params.userId);
    if (!target) return NextResponse.json({ ok: false, error: 'No such person.' }, { status: 404 });
    if (target.id === actor.user.id) return NextResponse.json({ ok: false, error: 'Change your own password on the Settings page.' }, { status: 400 });
    const b = (await request.json().catch(() => null)) ?? {};
    if (typeof b.disabled === 'boolean') {
      await setDisabled(target.id, b.disabled);
      await audit(actor.label, b.disabled ? 'team.deactivated' : 'team.reactivated', undefined, target.email);
    }
    if (b.resetPassword) {
      const password = generatePassword();
      await setPassword(target.id, password);
      await audit(actor.label, 'team.password-reset', undefined, target.email);
      return NextResponse.json({ ok: true, temporaryPassword: password });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
