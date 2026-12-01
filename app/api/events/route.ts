import { NextResponse } from 'next/server';
import { config, type TimeMode } from '@/lib/config';
import { audit } from '@/lib/audit';
import { createEvent, listEvents } from '@/lib/engine';
import { errorResponse } from '@/lib/http';
import { sendStandalone } from '@/lib/messaging';
import { actorFor } from '@/lib/session';
import { validateRoster } from '@/lib/roster';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;
export const runtime = 'nodejs';

/** Lists every event. */
export async function GET() {
  const list = [];
  for (const ev of await listEvents()) {
    list.push({
      id: ev.id,
      name: ev.name,
      timeMode: ev.timeMode,
      closed: ev.closed,
      guests: ev.guests.length,
    });
  }
  return NextResponse.json({ ok: true, events: list });
}

/**
 * Uploads a roster workbook (multipart field "file") and starts the RSVP.
 * Optional field "timeMode": "real" or "manual".
 *
 * 201 with the new event on success.
 * 422 with every validation error if the file is incomplete or doesn't make sense.
 *     The host is emailed the same errors when the host email is valid, and
 *     no guest is contacted.
 */
export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, errors: ['Attach the roster as a file field named "file".'] }, { status: 400 });
    }
    const requested = String(form.get('timeMode') ?? '');
    const timeMode: TimeMode =
      requested === 'manual' || requested === 'real' ? requested : config.defaultTimeMode;

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = validateRoster(buffer);

    if (!result.ok) {
      let notified = false;
      if (result.hostEmail) {
        await sendStandalone({
          eventId: result.eventId ?? 'NO-EVENT-ID',
          to: result.hostEmail,
          subject: `[${result.eventId ?? 'NO-EVENT-ID'}] Upload problem: the guest list was not sent`,
          body:
            `The roster you uploaded is incomplete or doesn't make sense, so no guests have been contacted.\n\n` +
            result.errors.map((e) => `- ${e}`).join('\n') +
            `\n\nPlease fix the file and upload it again.`,
          at: Date.now(),
        });
        notified = true;
      }
      return NextResponse.json({ ok: false, errors: result.errors, hostNotified: notified }, { status: 422 });
    }

    const actor = await actorFor(request);
    const venue = String(form.get('venue') ?? '').trim() || undefined;
    const eventDate = String(form.get('eventDate') ?? '').trim() || undefined;
    const ev = await createEvent(result.roster, timeMode, result.warnings, { venue, eventDate, createdBy: actor.label });
    await audit(actor.label, 'event.created', ev.id, `${ev.guests.length} guests invited (${timeMode} time)`);
    return NextResponse.json(
      {
        ok: true,
        event: { id: ev.id, name: ev.name, timeMode: ev.timeMode, closeAt: ev.closeAt, guests: ev.guests.length },
        warnings: ev.warnings,
      },
      { status: 201 },
    );
  } catch (err) {
    return errorResponse(err);
  }
}
