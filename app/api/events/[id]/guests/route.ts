import { NextResponse } from 'next/server';
import { audit } from '@/lib/audit';
import { addGuest, getEvent } from '@/lib/engine';
import { errorResponse } from '@/lib/http';
import { normalisePhone } from '@/lib/roster';
import { actorFor } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;
export const runtime = 'nodejs';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Adds a guest to an open event and invites them. Body: { name, email, vip?, phone?, id? }. */
export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const actor = await actorFor(request);
    const eventId = decodeURIComponent(params.id);
    const b = (await request.json().catch(() => null)) ?? {};
    const name = String(b.name ?? '').trim();
    const email = String(b.email ?? '').trim();
    const phone = normalisePhone(String(b.phone ?? ''));
    const errors: string[] = [];
    if (!name) errors.push('Name is required.');
    if (!EMAIL_RE.test(email)) errors.push('A valid email is required.');
    if (phone === null) errors.push('That phone number can’t be read. Use 10 digits or +country code.');
    if (errors.length) return NextResponse.json({ ok: false, error: errors.join(' ') }, { status: 400 });

    const ev = await getEvent(eventId);
    if (!ev) return NextResponse.json({ ok: false, error: `No event ${eventId}.` }, { status: 404 });
    let id = String(b.id ?? '').trim();
    if (!id) {
      const nums = ev.guests.map((g) => Number(g.id.replace(/\D/g, ''))).filter(Number.isFinite);
      id = `G${String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, '0')}`;
    }
    await addGuest(eventId, { id, name, email, vip: Boolean(b.vip), ...(phone ? { phone } : {}) });
    await audit(actor.label, 'guest.added', eventId, `${id} ${name}`);
    return NextResponse.json({ ok: true, guestId: id }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
