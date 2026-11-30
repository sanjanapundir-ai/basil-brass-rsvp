import { beforeEach, describe, expect, it } from 'vitest';
import {
  advanceManual,
  applyReply,
  createEvent,
  formatHeadcountBody,
  getEvent,
  RsvpError,
} from '../lib/engine';
import { events } from '../lib/store';
import { outbox } from '../lib/store';
import { validateRoster } from '../lib/roster';
import { guestRows, makeWorkbook, mailTo } from './helpers';

const MIN = 60_000;

async function setup(opts: {
  guests: (string | number)[][];
  capacity?: number;
  gap?: number;
  window?: number;
  id?: string;
  host?: string;
}) {
  const id = opts.id ?? 'EV-01';
  const r = validateRoster(
    makeWorkbook(opts.guests, {
      id,
      capacity: opts.capacity ?? 60,
      gap: opts.gap ?? 15,
      window: opts.window ?? 45,
      host: opts.host ?? 'host@example.com',
    }),
  );
  if (!r.ok) throw new Error(r.errors.join('; '));
  return createEvent(r.roster, 'manual');
}

const sentTo = (to: string) => outbox.filter((m) => m.to === to);

beforeEach(() => {
  events.clear();
  outbox.length = 0;
});

describe('invitations', () => {
  it('emails every guest once at the start, with the event ID in the subject', async () => {
    await setup({ guests: guestRows(3) });
    const invites = outbox.filter((m) => m.subject.includes('will you join us'));
    expect(invites).toHaveLength(3);
    for (const m of outbox) expect(m.subject.startsWith('[EV-01]')).toBe(true);
  });
});

describe('reminders', () => {
  it('sends a reminder every gap to non-responders, at most two', async () => {
    const ev = await setup({ guests: [['G001', 'Asha', 'asha@x.com', 'No']], gap: 10, window: 60 });
    await advanceManual(ev.id, 15);
    expect(mailTo(outbox, 'asha@x.com').filter((s) => s.includes('Reminder'))).toHaveLength(1);
    await advanceManual(ev.id, 60);
    const reminders = mailTo(outbox, 'asha@x.com').filter((s) => s.includes('Reminder'));
    expect(reminders).toHaveLength(2);
    expect(ev.guests[0].reminders).toBe(2);
  });

  it('does not remind a guest who has replied', async () => {
    const ev = await setup({ guests: [['G001', 'Asha', 'asha@x.com', 'No']], gap: 10, window: 60 });
    await applyReply(ev, 'G001', 'yes');
    await advanceManual(ev.id, 60);
    expect(mailTo(outbox, 'asha@x.com').filter((s) => s.includes('Reminder'))).toHaveLength(0);
  });

  it('does not remind a declined guest', async () => {
    const ev = await setup({ guests: [['G001', 'Asha', 'asha@x.com', 'No']], gap: 10, window: 60 });
    await applyReply(ev, 'G001', 'No, sorry');
    await advanceManual(ev.id, 60);
    expect(mailTo(outbox, 'asha@x.com').filter((s) => s.includes('Reminder'))).toHaveLength(0);
  });
});

describe('clarifications', () => {
  it('sends one clarifying email, then counts a still-unclear guest as not attending', async () => {
    const ev = await setup({ guests: [['G001', 'Asha', 'asha@x.com', 'No']], window: 60 });
    await applyReply(ev, 'G001', 'maybe, let me check');
    expect(mailTo(outbox, 'asha@x.com').filter((s) => s.includes('Quick question'))).toHaveLength(1);

    await applyReply(ev, 'G001', 'hmm not sure');
    expect(mailTo(outbox, 'asha@x.com').filter((s) => s.includes('Quick question'))).toHaveLength(1);
    expect(ev.guests[0].status).toBe('DECLINED');
    expect(ev.guests[0].finalNotAttending).toBe(true);

    await advanceManual(ev.id, 60);
    expect(ev.headcount!.total).toBe(0);
    expect(ev.headcount!.lines[0]).toEqual({ guestId: 'G001', status: 'DECLINED', seats: 0 });
  });

  it('a clear answer to the clarifier counts', async () => {
    const ev = await setup({ guests: [['G001', 'Asha', 'asha@x.com', 'No']], window: 60 });
    await applyReply(ev, 'G001', 'maybe');
    await applyReply(ev, 'G001', 'yes, I will come with my husband');
    await advanceManual(ev.id, 60);
    expect(ev.headcount!.lines[0]).toEqual({ guestId: 'G001', status: 'ATTENDING', seats: 2 });
  });
});

describe('opt-outs and declines', () => {
  it('never emails a guest who has opted out', async () => {
    const ev = await setup({ guests: [['G001', 'Asha', 'asha@x.com', 'No']], gap: 10, window: 60 });
    await applyReply(ev, 'G001', 'please leave me alone');
    await advanceManual(ev.id, 60);
    const afterInvite = outbox.filter((m) => m.to === 'asha@x.com' && !m.subject.includes('will you join'));
    expect(afterInvite).toHaveLength(0);
    expect(ev.guests[0].status).toBe('DECLINED');
  });
});

describe('capacity and waitlist', () => {
  it('counts plus-ones in the seats and waitlists whoever does not fit, VIPs first', async () => {
    // Capacity 5. Reply order: A(1), B(+2 =3), C(VIP, +1 =2), D(+1 =2).
    // VIP C goes first (2 seats). Then A (1) -> 3 used, B (3) -> 6 would exceed, so B waitlisted.
    // D (2) -> 5 fits.
    const guests = [
      ['G001', 'A', 'a@x.com', 'No'],
      ['G002', 'B', 'b@x.com', 'No'],
      ['G003', 'C', 'c@x.com', 'Yes'],
      ['G004', 'D', 'd@x.com', 'No'],
    ];
    const ev = await setup({ guests, capacity: 5, window: 60, host: 'host@example.com' });
    await applyReply(ev, 'G001', 'yes');
    await applyReply(ev, 'G002', 'yes, bringing 2 guests');
    await applyReply(ev, 'G003', 'yes, bringing my wife');
    await applyReply(ev, 'G004', 'yes, with one friend');
    await advanceManual(ev.id, 60);

    const status = Object.fromEntries(ev.headcount!.lines.map((l) => [l.guestId, [l.status, l.seats]]));
    expect(status).toEqual({
      G001: ['ATTENDING', 1],
      G002: ['WAITLISTED', 0],
      G003: ['ATTENDING', 2],
      G004: ['ATTENDING', 2],
    });
    expect(ev.headcount!.total).toBe(5);
    expect(mailTo(outbox, 'b@x.com').some((s) => s.includes('waitlist'))).toBe(true);
    expect(ev.headcount!.total).toBeLessThanOrEqual(ev.capacity);
  });
});

describe('VIP escalation', () => {
  it('escalates a VIP with no reply to the host and leaves them out of the headcount', async () => {
    const ev = await setup({
      guests: [
        ['G003', 'Vi', 'vi@x.com', 'Yes'],
        ['G004', 'Ravi', 'ravi@x.com', 'Yes'],
      ],
      window: 30,
      gap: 10,
    });
    await applyReply(ev, 'G003', 'yes');
    await advanceManual(ev.id, 30);
    const escalations = mailTo(outbox, 'host@example.com').filter((s) => s.includes('ESCALATION [G004]'));
    expect(escalations).toEqual(['[EV-01] ESCALATION [G004]']);
    expect(ev.headcount!.escalations).toEqual(['G004']);
    expect(ev.headcount!.lines.find((l) => l.guestId === 'G004')!.seats).toBe(0);
  });
});

describe('final headcount email', () => {
  it('has guest lines in the agreed format, then total and dietary counts', async () => {
    const ev = await setup({ guests: guestRows(3), window: 30, gap: 10 });
    await applyReply(ev, 'G001', 'yes, I am bringing my husband. We are vegan');
    await applyReply(ev, 'G002', 'no, thanks');
    await advanceManual(ev.id, 30);
    const body = formatHeadcountBody(ev.headcount!);
    expect(body).toBe(
      [
        'G001 | ATTENDING | 2',
        'G002 | DECLINED | 0',
        'G003 | NO_REPLY | 0',
        '',
        'Total headcount: 2',
        'Dietary requirements:',
        'vegan: 1',
        '',
      ].join('\n'),
    );
    const final = outbox.find((m) => m.subject === '[EV-01] Final headcount');
    expect(final?.to).toBe('host@example.com');
    expect(final?.body).toBe(body);
  });
});

describe('window and errors', () => {
  it('rejects replies after the window closes', async () => {
    const ev = await setup({ guests: guestRows(1), window: 20, gap: 10 });
    await advanceManual(ev.id, 20);
    await expect(applyReply(ev, 'G001', 'yes')).rejects.toBeInstanceOf(RsvpError);
  });

  it('rejects an unknown guest', async () => {
    const ev = await setup({ guests: guestRows(1) });
    await expect(applyReply(ev, 'G999', 'yes')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('will not advance a real-time event by hand', async () => {
    const r = validateRoster(makeWorkbook(guestRows(1), {}));
    if (!r.ok) throw new Error('fixture invalid');
    await createEvent(r.roster, 'real');
    await expect(advanceManual('EV-01', 5)).rejects.toMatchObject({ code: 'MODE' });
  });

  it('getEvent processes due reminders on read', async () => {
    const ev = await setup({ guests: guestRows(1), gap: 5, window: 60 });
    const fetched = await getEvent(ev.id);
    expect(fetched).toBe(ev);
    expect(ev.guests[0].reminders).toBe(0);
  });
});
