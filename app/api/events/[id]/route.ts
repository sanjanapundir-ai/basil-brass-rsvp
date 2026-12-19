import { NextResponse } from 'next/server';
import { audit } from '@/lib/audit';
import { getEvent, updateEvent } from '@/lib/engine';
import { errorResponse } from '@/lib/http';
import { actorFor } from '@/lib/session';
import { deleteEvent, listOutbox } from '@/lib/store';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;
export const runtime = 'nodejs';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Current state of an event, with its outbox. Due reminders are sent before this returns. */
export async function GET(_req: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const ev = await getEvent(decodeURIComponent(params.id));
    if (!ev) return NextResponse.json({ ok: false, error: `No event ${params.id}.` }, { status: 404 });
    return NextResponse.json({ ok: true, event: ev, outbox: await listOutbox(ev.id) });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Changes event settings. Body: any of { name, capacity, hostEmail, venue, eventDate, extendMinutes }. */
export async function PATCH(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const actor = await actorFor(request);
    const b = (await request.json().catch(() => null)) ?? {};
    if (b.hostEmail !== undefined && !EMAIL_RE.test(String(b.hostEmail))) {
      return NextResponse.json({ ok: false, error: 'Host email is not valid.' }, { status: 400 });
    }
    const ev = await updateEvent(decodeURIComponent(params.id), {
      name: b.name === undefined ? undefined : String(b.name),
      capacity: b.capacity === undefined ? undefined : Number(b.capacity),
      hostEmail: b.hostEmail === undefined ? undefined : String(b.hostEmail),
      venue: b.venue === undefined ? undefined : String(b.venue),
      eventDate: b.eventDate === undefined ? undefined : String(b.eventDate),
      extendMinutes: b.extendMinutes === undefined || b.extendMinutes === '' ? undefined : Number(b.extendMinutes),
      notifyGuests: b.notifyGuests !== false,
    });
    await audit(actor.label, 'event.updated', ev.id, JSON.stringify(b).slice(0, 300));
    return NextResponse.json({ ok: true, event: { id: ev.id, closeAt: ev.closeAt, capacity: ev.capacity } });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Deletes an event and its message history. Owner only. */
export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const actor = await actorFor(request);
    if (actor.user?.role !== 'owner') return NextResponse.json({ ok: false, error: 'Only the studio owner can delete events.' }, { status: 403 });
    const id = decodeURIComponent(params.id);
    await deleteEvent(id);
    await audit(actor.label, 'event.deleted', id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
