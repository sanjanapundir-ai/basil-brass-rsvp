import { NextResponse } from 'next/server';
import { createUser, generatePassword } from '@/lib/accounts';
import { audit } from '@/lib/audit';
import { errorResponse } from '@/lib/http';
import { actorFor } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Owner adds a host. Returns a temporary password, shown once, for the owner to pass on. */
export async function POST(request: Request) {
  try {
    const actor = await actorFor(request);
    if (actor.user?.role !== 'owner') return NextResponse.json({ ok: false, error: 'Only the studio owner can add people.' }, { status: 403 });
    const b = (await request.json().catch(() => null)) ?? {};
    const email = String(b.email ?? '').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return NextResponse.json({ ok: false, error: 'Enter a valid email.' }, { status: 400 });
    const password = generatePassword();
    const user = await createUser({ email, name: String(b.name ?? ''), role: b.role === 'owner' ? 'owner' : 'host', password });
    await audit(actor.label, 'team.added', undefined, `${user.email} as ${user.role}`);
    return NextResponse.json({ ok: true, user, temporaryPassword: password }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message.includes('already has an account')) return NextResponse.json({ ok: false, error: err.message }, { status: 409 });
    return errorResponse(err);
  }
}
