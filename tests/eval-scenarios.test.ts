import * as XLSX from 'xlsx';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  advanceManual,
  announce,
  applyReplies,
  applyReply,
  audienceCounts,
  createEvent,
  findGuestId,
  getEvent,
  RsvpError,
  updateEvent,
} from '../lib/engine';
import { validateRoster } from '../lib/roster';
import { verifyRsvp, rsvpSignature } from '../lib/rsvp-link';
import { events, outbox } from '../lib/store';
import { makeWorkbook } from './helpers';

/**
 * End-to-end evaluation scenarios: scale, any-language spreadsheets, automatic update emails, and the
 * edge cases a host meets in real events. Each scenario runs against the real engine (memory store).
 */

beforeEach(() => {
  events.clear();
  outbox.length = 0;
});

async function event(guests: (string | number)[][], opts: { id?: string; capacity?: number; gap?: number; window?: number } = {}) {
  const r = validateRoster(makeWorkbook(guests, { id: opts.id ?? 'EV-01', capacity: opts.capacity ?? 100000, gap: opts.gap ?? 15, window: opts.window ?? 60 }));
  if (!r.ok) throw new Error(r.errors.join('; '));
  return createEvent(r.roster, 'manual');
}

const rows = (n: number) => Array.from({ length: n }, (_, i) => [`G${i + 1}`, `Guest ${i + 1}`, `g${i + 1}@example.com`, i % 50 === 0 ? 'Yes' : 'No']);
const to = (addr: string) => outbox.filter((m) => m.to === addr).map((m) => m.subject);

describe('scale: any number of guests and emails', () => {
  it('invites 10,000 guests, reads 10,000 replies in many languages in one save, and closes correctly', async () => {
    const started = Date.now();
    const ev = await event(rows(10_000), { capacity: 6000 });
    expect(outbox.filter((m) => m.subject.includes('will you join us'))).toHaveLength(10_000);

    const replies = ['Yes, +1', 'हो, नक्की येतो', 'नहीं आ पाऊँगा', 'Sí, allí estaré', 'maybe', '👍', 'Non, désolé', 'हाँ, हम दोनों आएंगे'];
    const results = await applyReplies(ev, ev.guests.map((g, i) => ({ guestId: g.id, text: replies[i % replies.length] })));
    expect(results.every((r) => r.ok)).toBe(true);

    const fresh = (await getEvent(ev.id))!;
    const attending = fresh.guests.filter((g) => g.status === 'ATTENDING');
    // 5 of every 8 replies attend: "Yes, +1", "हो...", "Sí...", "👍", "हाँ, हम दोनों" (2 of them with +1).
    expect(attending).toHaveLength(6250);
    expect(fresh.guests.filter((g) => g.status === 'DECLINED')).toHaveLength(2500);

    await advanceManual(ev.id, 61);
    const closed = (await getEvent(ev.id))!;
    expect(closed.closed).toBe(true);
    const seated = closed.guests.filter((g) => g.status === 'ATTENDING').reduce((n, g) => n + 1 + g.plusOnes, 0);
    expect(seated).toBeLessThanOrEqual(6000);
    expect(closed.guests.some((g) => g.status === 'WAITLISTED')).toBe(true);
    expect(Date.now() - started).toBeLessThan(60_000);
  }, 120_000);

  it('validates a 25,000-row guest spreadsheet', () => {
    const r = validateRoster(makeWorkbook(rows(25_000), { capacity: 30000 }));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.roster.guests).toHaveLength(25_000);
  });

  it('finds a guest by email or ID instantly in a large list', async () => {
    const ev = await event(rows(5000));
    expect(findGuestId(ev, 'G4321')).toBe('G4321');
    expect(findGuestId(ev, '  G4321@EXAMPLE.COM ')).toBe('G4321');
    expect(findGuestId(ev, 'nobody@example.com')).toBeUndefined();
  });
});

describe('spreadsheets in any language', () => {
  function workbook(guestRows: string[][], eventRows: string[][], names = ['पाहुणे', 'कार्यक्रम']) {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(guestRows), names[0]);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(eventRows), names[1]);
    return Buffer.from(XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
  }
  const eventSheet = [['event_id', 'event_name', 'venue_capacity', 'host_email', 'reminder_gap_minutes', 'rsvp_window_minutes'], ['EV-PUNE', 'दिवाळी स्नेहभोजन', '120', 'host@example.com', '30', '120']];

  it('reads Marathi headers and sheet names, numbers guests without IDs, and keeps Devanagari names', () => {
    const r = validateRoster(workbook([['नाव', 'ईमेल', 'व्हीआयपी', 'मोबाईल'], ['सुनीता देशपांडे', 'sunita@example.com', 'हो', '98220 12345'], ['Rahul Joshi', 'rahul@example.com', 'नाही', '']], eventSheet));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.roster.guests.map((g) => [g.id, g.name, g.vip, g.phone])).toEqual([
      ['G001', 'सुनीता देशपांडे', true, '+919822012345'],
      ['G002', 'Rahul Joshi', false, undefined],
    ]);
    expect(r.warnings.join(' ')).toMatch(/numbered in row order/);
  });

  it('reads Hindi headers and English synonyms', () => {
    const r = validateRoster(workbook([['नाम', 'ई-मेल पता', 'वीआईपी'], ['अमित शर्मा', 'amit@example.com', 'हाँ']], eventSheet, ['Guest List', 'Event Details']));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.roster.guests[0]).toMatchObject({ name: 'अमित शर्मा', email: 'amit@example.com', vip: true });
  });

  it('still lists every problem in one pass', () => {
    const r = validateRoster(workbook([['नाव', 'ईमेल'], ['', 'not-an-email']], eventSheet));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.join(' ')).toMatch(/name is empty.*email "not-an-email" is not valid/);
  });
});

describe('automatic update emails', () => {
  const guests = [['G1', 'Asha', 'asha@x.com', 'No'], ['G2', 'Bala', 'bala@x.com', 'No'], ['G3', 'Chitra', 'chitra@x.com', 'No'], ['G4', 'Dev', 'dev@x.com', 'No']];

  it('emails every guest still invited when the date or venue changes, but not decliners or opted-out guests', async () => {
    const ev = await event(guests);
    await applyReply(ev, 'G2', 'No, sorry');
    await applyReply(ev, 'G3', 'unsubscribe');
    outbox.length = 0;
    await updateEvent(ev.id, { venue: 'JW Marriott, Pune', eventDate: '2027-01-15T14:00:00.000Z' });
    expect(to('asha@x.com')).toEqual(['[EV-01] Update: Annual Client Dinner']);
    expect(to('dev@x.com')).toHaveLength(1);
    expect(to('bala@x.com')).toHaveLength(0);
    expect(to('chitra@x.com')).toHaveLength(0);
    const body = outbox.find((m) => m.to === 'asha@x.com')!.body;
    expect(body).toMatch(/New venue: JW Marriott, Pune/);
    expect(body).toMatch(/New date and time/);
    expect(body).toMatch(/हिंदी, मराठी/);
  });

  it('tells guests when they get more time to reply', async () => {
    const ev = await event(guests);
    outbox.length = 0;
    await updateEvent(ev.id, { extendMinutes: 60 });
    expect(outbox.filter((m) => m.subject.includes('Update'))).toHaveLength(4);
    expect(outbox[0].body).toMatch(/You now have until/);
  });

  it('sends nothing when the host switches automatic updates off, or only changes capacity', async () => {
    const ev = await event(guests);
    outbox.length = 0;
    await updateEvent(ev.id, { venue: 'Somewhere else', notifyGuests: false });
    await updateEvent(ev.id, { capacity: 3 });
    expect(outbox.filter((m) => m.subject.includes('Update'))).toHaveLength(0);
  });

  it('lets the host email any group, and counts each group', async () => {
    const ev = await event(guests);
    await applyReply(ev, 'G1', 'Yes');
    await applyReply(ev, 'G2', 'No');
    await applyReply(ev, 'G3', 'unsubscribe');
    expect(audienceCounts((await getEvent(ev.id))!)).toEqual({ invited: 2, attending: 1, waiting: 1, waitlisted: 0, everyone: 3 });
    outbox.length = 0;
    const out = await announce(ev.id, { audience: 'attending', subject: 'Parking', body: 'Valet opens at 7 pm.' }, 'host');
    expect(out.sent).toBe(1);
    expect(outbox[0]).toMatchObject({ to: 'asha@x.com', subject: '[EV-01] Parking' });
    await expect(announce(ev.id, { audience: 'everyone', subject: '', body: 'x' }, 'host')).rejects.toBeInstanceOf(RsvpError);
  });
});

describe('edge cases', () => {
  it('asks once when a reply is unclear, then counts a second unclear reply as not attending', async () => {
    const ev = await event([['G1', 'Asha', 'asha@x.com', 'No']]);
    await applyReply(ev, 'G1', 'kadachit');
    expect(to('asha@x.com').some((s) => s.includes('Quick question'))).toBe(true);
    expect(outbox.find((m) => m.subject.includes('Quick question'))!.body).toMatch(/1 \(or 👍\) for yes/);
    await applyReply(ev, 'G1', '🤷');
    expect((await getEvent(ev.id))!.guests[0].status).toBe('DECLINED');
  });

  it('seats VIPs first when the venue is full, and waitlists the rest', async () => {
    const ev = await event([['G1', 'A', 'a@x.com', 'No'], ['G2', 'B', 'b@x.com', 'Yes'], ['G3', 'C', 'c@x.com', 'No']], { capacity: 2 });
    await applyReply(ev, 'G1', 'Yes');
    await applyReply(ev, 'G3', 'Yes');
    await applyReply(ev, 'G2', 'होय');
    await advanceManual(ev.id, 61);
    const s = Object.fromEntries((await getEvent(ev.id))!.guests.map((g) => [g.id, g.status]));
    expect(s).toEqual({ G1: 'ATTENDING', G2: 'ATTENDING', G3: 'WAITLISTED' });
  });

  it('promotes the waitlist when a confirmed guest cancels after close', async () => {
    const ev = await event([['G1', 'A', 'a@x.com', 'No'], ['G2', 'B', 'b@x.com', 'No']], { capacity: 1 });
    await applyReply(ev, 'G1', 'Yes');
    await applyReply(ev, 'G2', 'Yes');
    await advanceManual(ev.id, 61);
    await applyReply(ev.id, 'G1', 'माफ करा, येऊ शकणार नाही');
    expect((await getEvent(ev.id))!.guests.find((g) => g.id === 'G2')!.status).toBe('ATTENDING');
  });

  it('refuses a new yes after the window closes, and an unknown guest at any time', async () => {
    const ev = await event([['G1', 'A', 'a@x.com', 'No']]);
    await expect(applyReply(ev, 'G9', 'Yes')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await advanceManual(ev.id, 61);
    await expect(applyReply(ev.id, 'G1', 'Yes')).rejects.toMatchObject({ code: 'CLOSED' });
  });

  it('keeps bulk rows independent: one bad row does not stop the others', async () => {
    const ev = await event([['G1', 'A', 'a@x.com', 'No'], ['G2', 'B', 'b@x.com', 'No']]);
    const out = await applyReplies(ev, [{ guestId: 'G1', text: 'yes' }, { guestId: 'NOPE', text: 'yes' }, { guestId: 'G2', text: 'नाही' }]);
    expect(out.map((r) => r.ok)).toEqual([true, false, true]);
  });

  it('rejects a forged or altered RSVP link', () => {
    const sig = rsvpSignature('EV-01', 'G1');
    expect(verifyRsvp('EV-01', 'G1', sig)).toBe(true);
    expect(verifyRsvp('EV-01', 'G2', sig)).toBe(false);
    expect(verifyRsvp('EV-01', 'G1', sig.replace(/.$/, (c) => (c === 'a' ? 'b' : 'a')))).toBe(false);
  });

  it('caps a party at 10 extra guests however many are written', async () => {
    const ev = await event([['G1', 'A', 'a@x.com', 'No']]);
    await applyReply(ev, 'G1', 'Yes, bringing 500 people');
    expect((await getEvent(ev.id))!.guests[0].plusOnes).toBe(10);
  });
});
