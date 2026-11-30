import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateRoster } from '../lib/roster';
import { guestRows, makeWorkbook } from './helpers';

describe('validateRoster', () => {
  it('accepts the Basil & Brass template as supplied', () => {
    const buf = readFileSync(path.join(__dirname, 'fixtures', 'BasilBrass_Input_Template.xlsx'));
    const result = validateRoster(buf);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.roster.event).toMatchObject({
        id: 'EV-01',
        capacity: 60,
        hostEmail: 'host@example.com',
        reminderGapMinutes: 15,
        rsvpWindowMinutes: 45,
      });
      expect(result.roster.guests).toEqual([
        { id: 'G001', name: 'Neha Joshi', email: 'neha.joshi@example.com', vip: true },
      ]);
    }
  });

  it('accepts a valid roster with VIP and plain guests', () => {
    const r = validateRoster(makeWorkbook(guestRows(3, ['G002']), {}));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.roster.guests.map((g) => g.vip)).toEqual([false, true, false]);
  });

  it('reports a missing Guests sheet and sends nothing else', () => {
    const r = validateRoster(makeWorkbook(null, {}));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors[0]).toMatch(/no "Guests" sheet/);
  });

  it('reports a missing Event sheet', () => {
    const r = validateRoster(makeWorkbook(guestRows(2), null));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors[0]).toMatch(/no "Event" sheet/);
  });

  it('reports an empty guest list', () => {
    const r = validateRoster(makeWorkbook([], {}));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toEqual(expect.arrayContaining([expect.stringMatching(/Guests sheet is empty/)]));
  });

  it('reports a guest with no email, and still returns the host email for the report', () => {
    const r = validateRoster(
      makeWorkbook([['G001', 'Asha', '', 'No']], { host: 'host@example.com' }),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.join(' ')).toMatch(/G001.*no email/);
      expect(r.hostEmail).toBe('host@example.com');
    }
  });

  it('reports an event with no host email, with no host to report to', () => {
    const r = validateRoster(makeWorkbook(guestRows(1), { host: '' }));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.join(' ')).toMatch(/host_email/);
      expect(r.hostEmail).toBeUndefined();
    }
  });

  it('rejects a non-numeric capacity and a gap that is not less than the window', () => {
    const r = validateRoster(makeWorkbook(guestRows(1), { capacity: 'lots', gap: 45, window: 45 }));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.join(' ')).toMatch(/venue_capacity/);
      expect(r.errors.join(' ')).toMatch(/reminder_gap_minutes must be less/);
    }
  });

  it('rejects two event rows', () => {
    const r = validateRoster(
      makeWorkbook(guestRows(1), {}, {
        eventRows: [
          ['EV-01', 'A', 10, 'h@x.com', 5, 20],
          ['EV-02', 'B', 10, 'h@x.com', 5, 20],
        ],
      }),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.join(' ')).toMatch(/exactly one/);
  });

  it('rejects duplicate guest IDs and a bad VIP value', () => {
    const r = validateRoster(
      makeWorkbook(
        [
          ['G001', 'A', 'a@x.com', 'No'],
          ['G002', 'B', 'b@x.com', 'Maybe'],
          ['G001', 'C', 'c@x.com', 'No'],
        ],
        {},
      ),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.join(' ')).toMatch(/G001 appears more than once/);
      expect(r.errors.join(' ')).toMatch(/vip "Maybe"/);
    }
  });

  it('rejects a file that is not a workbook', () => {
    const r = validateRoster(Buffer.from('not an excel file at all'));
    expect(r.ok).toBe(false);
  });
});
