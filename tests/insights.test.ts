import { beforeEach, describe, expect, it, vi } from 'vitest';

// Claude is never called in tests. Each test decides what the AI reader returns.
const aiRead = vi.fn();
vi.mock('../lib/ai', () => ({
  readReplyWithAI: (...args: unknown[]) => aiRead(...args),
  aiEnabled: () => false,
  AI_MODEL: 'test-model',
}));

const { advanceManual, applyReply, createEvent } = await import('../lib/engine');
const { digestDue, sendDigest } = await import('../lib/digest');
const { eventInsights, formatDigest, portfolioInsights } = await import('../lib/insights');
const { events, outbox } = await import('../lib/store');
const { validateRoster } = await import('../lib/roster');
const { makeWorkbook } = await import('./helpers');

async function setup(guests: (string | number)[][], capacity = 10, window = 60) {
  const r = validateRoster(makeWorkbook(guests, { id: 'EV-01', capacity, gap: 15, window, host: 'host@example.com' }));
  if (!r.ok) throw new Error(r.errors.join('; '));
  return createEvent(r.roster, 'manual');
}

const G = (id: string, vip = 'No') => [id, `Guest ${id}`, `${id.toLowerCase()}@example.com`, vip];

beforeEach(() => {
  events.clear();
  outbox.length = 0;
  aiRead.mockReset();
  aiRead.mockResolvedValue(null);
});

describe('event insights', () => {
  it('counts replies, seats and fill', async () => {
    const ev = await setup([G('G001'), G('G002'), G('G003'), G('G004')], 10);
    await applyReply(ev, 'G001', 'yes, bringing 2 guests, vegetarian');
    await applyReply(ev, 'G002', 'sorry, cannot make it');
    const i = eventInsights(ev);
    expect(i.counts).toEqual({ attending: 1, declined: 1, waitlisted: 0, noReply: 2 });
    expect(i.seatsConfirmed).toBe(3);
    expect(i.fill).toBeCloseTo(0.3);
    expect(i.responseRate).toBe(0.5);
    expect(i.diet).toEqual({ vegetarian: 1 });
  });

  it('flags a silent VIP, and raises it to high once half the window has passed', async () => {
    const ev = await setup([G('G001', 'Yes'), G('G002')], 10, 60);
    expect(eventInsights(ev).actions[0]).toMatchObject({ severity: 'medium', guestIds: ['G001'] });
    await advanceManual(ev.id, 35);
    const i = eventInsights(ev);
    expect(i.health).toBe('at-risk');
    expect(i.actions[0]).toMatchObject({ severity: 'high', guestIds: ['G001'] });
  });

  it('warns when confirmed parties exceed capacity', async () => {
    const ev = await setup([G('G001'), G('G002')], 3);
    await applyReply(ev, 'G001', 'yes, plus 2');
    await applyReply(ev, 'G002', 'yes');
    const i = eventInsights(ev);
    expect(i.overCapacityBy).toBe(1);
    expect(i.actions.some((a) => a.title.startsWith('Over capacity'))).toBe(true);
  });

  it('lists guests waiting on a clarification', async () => {
    const ev = await setup([G('G001'), G('G002')]);
    await applyReply(ev, 'G001', 'maybe');
    expect(eventInsights(ev).awaitingClarification.map((g) => g.id)).toEqual(['G001']);
  });

  it('reports escalations once closed', async () => {
    const ev = await setup([G('G001', 'Yes'), G('G002')], 10, 30);
    await applyReply(ev, 'G002', 'yes');
    await advanceManual(ev.id, 40);
    const i = eventInsights(ev);
    expect(i.health).toBe('closed');
    expect(i.actions[0].title).toContain('VIP escalation');
  });

  it('rolls events up into portfolio totals', async () => {
    const ev = await setup([G('G001'), G('G002')], 10);
    await applyReply(ev, 'G001', 'yes');
    const p = portfolioInsights([ev]);
    expect(p.totals).toMatchObject({ events: 1, open: 1, guests: 2, responded: 1, seatsConfirmed: 1, capacity: 10 });
  });
});

describe('digest', () => {
  it('emails the host a digest with the event ID in the subject', async () => {
    const ev = await setup([G('G001', 'Yes'), G('G002')]);
    await sendDigest(ev);
    const mail = outbox.at(-1)!;
    expect(mail.to).toBe('host@example.com');
    expect(mail.subject).toMatch(/^\[EV-01\] Daily RSVP digest/);
    expect(mail.body).toContain('VIP');
    expect(ev.lastDigestAt).toBeDefined();
  });

  it('is only due for open real-time events, once a day', async () => {
    const ev = await setup([G('G001')]);
    expect(digestDue(ev)).toBe(false); // manual clock
    ev.timeMode = 'real';
    expect(digestDue(ev)).toBe(true);
    ev.lastDigestAt = Date.now();
    expect(digestDue(ev)).toBe(false);
  });

  it('says so when nothing needs the host', async () => {
    const ev = await setup([G('G001')]);
    await applyReply(ev, 'G001', 'yes');
    expect(formatDigest(eventInsights(ev))).toContain('Nothing needs you today.');
  });
});

describe('AI reply reading', () => {
  it('is not consulted when the rules are sure', async () => {
    const ev = await setup([G('G001')]);
    await applyReply(ev, 'G001', 'yes, just me');
    expect(aiRead).not.toHaveBeenCalled();
  });

  it('uses a confident AI reading instead of sending a clarification', async () => {
    aiRead.mockResolvedValue({ intent: { kind: 'ATTEND', plusOnes: 1, diet: ['vegan'] }, confidence: 0.95, reason: 'Says they and their partner will come.' });
    const ev = await setup([G('G001')]);
    await applyReply(ev, 'G001', 'Wouldn’t miss it, the two of us, she’s vegan');
    const g = ev.guests[0];
    expect(g).toMatchObject({ status: 'ATTENDING', plusOnes: 1, diet: ['vegan'], readByAi: true });
    expect(outbox.some((m) => m.subject.includes('Quick question'))).toBe(false);
    expect(ev.activity.at(-1)).toContain('read by AI');
  });

  it('falls back to a clarifying email when the AI is unsure or off', async () => {
    const ev = await setup([G('G001')]);
    await applyReply(ev, 'G001', 'hmm, we will see');
    expect(aiRead).toHaveBeenCalledOnce();
    expect(ev.guests[0].readByAi).toBe(false);
    expect(outbox.some((m) => m.subject.includes('Quick question'))).toBe(true);
  });
});

const { forecastEvent } = await import('../lib/forecast');

describe('forecast', () => {

  it('stays within confirmed seats and capacity, with a range around the estimate', async () => {
    const guests = Array.from({ length: 20 }, (_, i) => G(`G${String(i + 1).padStart(3, '0')}`));
    const ev = await setup(guests, 30, 60);
    for (let i = 1; i <= 6; i++) await applyReply(ev, `G00${i}`, i % 3 === 0 ? 'sorry, cannot come' : 'yes');
    await advanceManual(ev.id, 20);
    const f = forecastEvent(ev);
    expect(f.final).toBe(false);
    expect(f.confirmed).toBe(4);
    expect(f.low).toBeGreaterThanOrEqual(4);
    expect(f.low).toBeLessThanOrEqual(f.expected);
    expect(f.expected).toBeLessThanOrEqual(f.high);
    expect(f.high).toBeLessThanOrEqual(30);
    expect(f.expected).toBeGreaterThan(4);
  });

  it('reports the final headcount once closed', async () => {
    const ev = await setup([G('G001'), G('G002')], 10, 30);
    await applyReply(ev, 'G001', 'yes, plus 1');
    await advanceManual(ev.id, 40);
    const f = forecastEvent(ev);
    expect(f).toMatchObject({ final: true, expected: 2, low: 2, high: 2 });
  });
});

describe('cancellations after close', () => {
  it('promote the waitlist and email the host the updated headcount', async () => {
    const ev = await setup([G('G001'), G('G002'), G('G003')], 3, 30);
    await applyReply(ev, 'G001', 'yes, plus 1');
    await applyReply(ev, 'G002', 'yes, plus 1');
    await applyReply(ev, 'G003', 'yes');
    await advanceManual(ev.id, 40);
    expect(ev.guests.map((g) => g.status)).toEqual(['ATTENDING', 'WAITLISTED', 'ATTENDING']);
    const { applyStructuredReply } = await import('../lib/engine');
    await applyStructuredReply(ev, 'G001', { attending: false });
    expect(ev.guests.map((g) => g.status)).toEqual(['DECLINED', 'ATTENDING', 'ATTENDING']);
    expect(ev.headcount?.total).toBe(3);
    expect(outbox.some((m) => m.to === 'g002@example.com' && m.subject.includes('a place opened up'))).toBe(true);
    expect(outbox.some((m) => m.subject === '[EV-01] Headcount updated')).toBe(true);
  });

  it('still refuses new acceptances after close', async () => {
    const ev = await setup([G('G001')], 10, 30);
    await advanceManual(ev.id, 40);
    await expect(applyReply(ev, 'G001', 'yes')).rejects.toThrow(/closed/);
  });
});

describe('RSVP links', () => {
  it('appear in invitations and verify only for the right guest', async () => {
    const { verifyRsvp, rsvpSignature } = await import('../lib/rsvp-link');
    await setup([G('G001')]);
    const invite = outbox.find((m) => m.subject.includes('will you join us'))!;
    expect(invite.body).toMatch(/\/r\/EV-01\/G001\/[0-9a-f]{32}/);
    const sig = rsvpSignature('EV-01', 'G001');
    expect(verifyRsvp('EV-01', 'G001', sig)).toBe(true);
    expect(verifyRsvp('EV-01', 'G002', sig)).toBe(false);
    expect(verifyRsvp('EV-01', 'G001', sig.replace(/.$/, '0') === sig ? sig.replace(/.$/, '1') : sig.replace(/.$/, '0'))).toBe(false);
  });

  it('record a structured answer without reading text', async () => {
    const { applyStructuredReply } = await import('../lib/engine');
    const ev = await setup([G('G001')]);
    await applyStructuredReply(ev, 'G001', { attending: true, plusOnes: 2, diet: ['Jain', 'vegetarian'], dietNote: 'no onion' });
    expect(ev.guests[0]).toMatchObject({ status: 'ATTENDING', plusOnes: 2, diet: ['jain', 'vegetarian'], replyVia: 'link', dietNote: 'no onion' });
  });
});
