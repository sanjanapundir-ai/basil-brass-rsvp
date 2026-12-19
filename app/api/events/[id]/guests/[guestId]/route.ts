import { NextResponse } from 'next/server';
import { audit } from '@/lib/audit';
import { updateGuest } from '@/lib/engine';
import { errorResponse } from '@/lib/http';
import { normalisePhone } from '@/lib/roster';
import { actorFor } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Corrects a guest's details. Body: any of { name, email, vip, phone }. */
export async function PATCH(
  request: Request,
  props: { params: Promise<{ id: string; guestId: string }> }
) {
  const params = await props.params;
  try {
    const actor = await actorFor(request);
    const b = (await request.json().catch(() => null)) ?? {};
    if (b.email !== undefined && !EMAIL_RE.test(String(b.email))) {
      return NextResponse.json({ ok: false, error: 'That email is not valid.' }, { status: 400 });
    }
    let phone: string | undefined;
    if (b.phone !== undefined) {
      const p = normalisePhone(String(b.phone));
      if (p === null) return NextResponse.json({ ok: false, error: 'That phone number can’t be read.' }, { status: 400 });
      phone = p ?? '';
    }
    const eventId = decodeURIComponent(params.id);
    await updateGuest(eventId, params.guestId, {
      name: b.name === undefined ? undefined : String(b.name),
      email: b.email === undefined ? undefined : String(b.email).trim(),
      vip: b.vip === undefined ? undefined : Boolean(b.vip),
      phone,
    });
    await audit(actor.label, 'guest.updated', eventId, `${params.guestId}: ${Object.keys(b).join(', ')}`);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
