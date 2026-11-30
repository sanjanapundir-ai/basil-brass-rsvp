import * as XLSX from 'xlsx';

export const GUEST_HEADERS = ['guest_id', 'name', 'email', 'vip'];
export const EVENT_HEADERS = [
  'event_id',
  'event_name',
  'venue_capacity',
  'host_email',
  'reminder_gap_minutes',
  'rsvp_window_minutes',
];

export interface EventOpts {
  id?: string;
  name?: string;
  capacity?: number | string;
  host?: string;
  gap?: number | string;
  window?: number | string;
}

/** Builds an .xlsx buffer shaped like the Basil & Brass template. */
export function makeWorkbook(
  guests: (string | number)[][] | null,
  event: EventOpts | null,
  opts: { guestSheet?: string; eventSheet?: string; eventRows?: (string | number)[][] } = {},
): Buffer {
  const wb = XLSX.utils.book_new();
  if (guests !== null) {
    const rows = [GUEST_HEADERS, ...guests];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), opts.guestSheet ?? 'Guests');
  }
  if (event !== null) {
    const e = {
      id: 'EV-01',
      name: 'Annual Client Dinner',
      capacity: 60,
      host: 'host@example.com',
      gap: 15,
      window: 45,
      ...event,
    };
    const rows = opts.eventRows ?? [[e.id, e.name, e.capacity, e.host, e.gap, e.window]];
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.aoa_to_sheet([EVENT_HEADERS, ...rows]),
      opts.eventSheet ?? 'Event',
    );
  }
  return Buffer.from(XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
}

export function guestRows(n: number, vipIds: string[] = []): (string | number)[][] {
  return Array.from({ length: n }, (_, i) => {
    const id = `G${String(i + 1).padStart(3, '0')}`;
    return [id, `Guest ${i + 1}`, `guest${i + 1}@example.com`, vipIds.includes(id) ? 'Yes' : 'No'];
  });
}

/** Returns the subjects and recipients of mail sent to a given address. */
export function mailTo(outbox: { to: string; subject: string }[], to: string): string[] {
  return outbox.filter((m) => m.to === to).map((m) => m.subject);
}
