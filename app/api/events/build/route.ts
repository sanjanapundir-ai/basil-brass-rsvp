import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { audit } from '@/lib/audit';
import { createEvent } from '@/lib/engine';
import { errorResponse } from '@/lib/http';
import { validateRoster } from '@/lib/roster';
import { actorFor } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;
export const runtime = 'nodejs';

/**
 * Creates an event from the in-app wizard. The form is turned into the same workbook the Excel upload
 * uses, so both paths share one set of validation rules.
 *
 * Body: { event: { id, name, capacity, hostEmail, reminderGapMinutes, rsvpWindowMinutes, venue?, eventDate? },
 *         guests: [{ name, email, vip?, phone? }], timeMode: "real" | "manual", dryRun?: boolean }
 */
export async function POST(request: Request) {
  try {
    const actor = await actorFor(request);
    const b = await request.json().catch(() => null);
    if (!b?.event || !Array.isArray(b.guests)) {
      return NextResponse.json({ ok: false, errors: ['Send { event, guests }.'] }, { status: 400 });
    }
    const e = b.event;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.aoa_to_sheet([
        ['guest_id', 'name', 'email', 'vip', 'phone'],
        ...b.guests.map((g: Record<string, unknown>, i: number) => [
          `G${String(i + 1).padStart(3, '0')}`, String(g.name ?? '').trim(), String(g.email ?? '').trim(), g.vip ? 'Yes' : 'No', String(g.phone ?? '').trim(),
        ]),
      ]),
      'Guests',
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.aoa_to_sheet([
        ['event_id', 'event_name', 'venue_capacity', 'host_email', 'reminder_gap_minutes', 'rsvp_window_minutes'],
        [String(e.id ?? '').trim(), String(e.name ?? '').trim(), String(e.capacity ?? ''), String(e.hostEmail ?? '').trim(), String(e.reminderGapMinutes ?? ''), String(e.rsvpWindowMinutes ?? '')],
      ]),
      'Event',
    );
    const result = validateRoster(XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
    if (!result.ok) return NextResponse.json({ ok: false, errors: result.errors }, { status: 422 });
    if (b.dryRun) return NextResponse.json({ ok: true, valid: true, guests: result.roster.guests.length });

    const timeMode = b.timeMode === 'manual' ? 'manual' : 'real';
    const ev = await createEvent(result.roster, timeMode, result.warnings, {
      venue: typeof e.venue === 'string' && e.venue.trim() ? e.venue.trim() : undefined,
      eventDate: typeof e.eventDate === 'string' && e.eventDate ? e.eventDate : undefined,
      createdBy: actor.label,
    });
    await audit(actor.label, 'event.created', ev.id, `${ev.guests.length} guests invited from the wizard (${timeMode} time)`);
    return NextResponse.json({ ok: true, event: { id: ev.id } }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
