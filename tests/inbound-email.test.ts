import { describe, expect, it } from 'vitest';
import { makeWorkbook } from './helpers';
import { extractAddress, stripQuoted } from '../lib/inbound';

describe('reading an email reply', () => {
  it('keeps only the guest\'s own words', () => {
    const gmail = 'हो, आम्ही दोघे येतो\n\nOn Sat, 19 Dec 2026 at 22:00, Basil & Brass <basilandbrass63@gmail.com>\nwrote:\n> Will you join us?';
    expect(stripQuoted(gmail)).toBe('हो, आम्ही दोघे येतो');
    expect(stripQuoted('Yes, two of us\nOn Sat, 19 Dec 2026, Basil & Brass <a@b.c> wrote:\n> hi')).toBe('Yes, two of us');
    expect(stripQuoted('Sorry, can\'t make it\n-----Original Message-----\nFrom: x')).toBe("Sorry, can't make it");
    expect(stripQuoted('Coming!\n--\nRavi Sharma\nSent from my phone')).toBe('Coming!');
    expect(stripQuoted('> quoted only')).toBe('');
  });

  it('reads the sender address', () => {
    expect(extractAddress('Asha Rao <asha@outlook.com>')).toBe('asha@outlook.com');
    expect(extractAddress('asha@outlook.com')).toBe('asha@outlook.com');
  });

  it('applies a reply to the right guest, and refuses strangers and untagged mail', async () => {
    const { validateRoster } = await import('../lib/roster');
    const { createEvent, getEvent } = await import('../lib/engine');
    const { applyEmailReply } = await import('../lib/inbound');
    const r = validateRoster(makeWorkbook([['G1', 'Asha', 'asha@outlook.com', 'No'], ['G2', 'Ravi', 'ravi@company.in', 'No']], { id: 'EV-MAIL' }));
    if (!r.ok) throw new Error(r.errors.join('; '));
    await createEvent(r.roster, 'manual');

    const ok = await applyEmailReply('Asha <ASHA@outlook.com>', 'Re: [EV-MAIL] Annual Client Dinner: will you join us?', 'Yes, with my husband\n\nOn Sat, 19 Dec 2026 at 22:00, Basil & Brass <x@gmail.com>\nwrote:\n> ...');
    expect(ok).toEqual({ ok: true, eventId: 'EV-MAIL', guestId: 'G1' });
    const ev = await getEvent('EV-MAIL');
    expect(ev!.guests.find((g) => g.id === 'G1')!.status).toBe('ATTENDING');

    expect(await applyEmailReply('stranger@spam.com', 'Re: [EV-MAIL] hi', 'yes')).toMatchObject({ ok: false, reason: 'not-a-guest' });
    expect(await applyEmailReply('ravi@company.in', 'Hello', 'yes')).toMatchObject({ ok: false, reason: 'no-tag' });
    expect(await applyEmailReply('ravi@company.in', 'Re: [EV-NOPE] hi', 'yes')).toMatchObject({ ok: false, reason: 'no-event' });
  });
});
