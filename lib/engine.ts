import { readReplyWithAI } from './ai';
import { classifyReply, type Intent } from './classify';
import { config, type TimeMode } from './config';
import { sendMail } from './email';
import { events } from './store';
import type { Roster } from './roster';

/**
 * The RSVP engine. It holds the workflow rules from the brief:
 *
 *  - every guest is invited once at the start
 *  - guests with no reply get a reminder every `reminderGap` minutes, at most twice
 *  - declined and opted-out guests are never emailed again
 *  - an unclear reply gets one clarifying email; an unclear answer to that
 *    counts as not attending
 *  - seats = guests + plus-ones, capped at venue capacity; VIPs first, then
 *    reply order; anyone who doesn't fit is waitlisted and told
 *  - at window close: a VIP with no reply is escalated to the host, and the
 *    host gets the final headcount
 *  - nothing reaches guests until the roster is valid (validation lives in roster.ts)
 *
 * Time is either the wall clock ("real") or a clock the host advances
 * ("manual"). Scheduled work is processed lazily by `advance`, which runs
 * before every read or write, so real timers need no background process.
 */

export type Status = 'NO_REPLY' | 'ATTENDING' | 'DECLINED' | 'WAITLISTED';

export interface GuestState {
  id: string;
  name: string;
  email: string;
  vip: boolean;
  status: Status;
  plusOnes: number;
  diet: string[];
  /** Last thing the guest told us, or null if they haven't replied. */
  lastReply: 'ATTEND' | 'DECLINE' | 'OPT_OUT' | 'UNCLEAR' | null;
  repliedAt: number | null;
  replySeq: number | null;
  clarifications: number;
  reminders: number;
  nextReminderAt: number | null;
  optedOut: boolean;
  /** Unclear twice: counted as not attending and never emailed again. */
  finalNotAttending: boolean;
  /** The guest's most recent reply, as they wrote it. */
  lastReplyText?: string;
  /** True when Claude, not the rules, decided what the latest reply meant. */
  readByAi?: boolean;
}

export interface HeadcountLine {
  guestId: string;
  status: Status;
  seats: number;
}

export interface Headcount {
  lines: HeadcountLine[];
  total: number;
  diet: Record<string, number>;
  escalations: string[];
}

export interface EventRecord {
  id: string;
  name: string;
  capacity: number;
  hostEmail: string;
  reminderGapMinutes: number;
  rsvpWindowMinutes: number;
  timeMode: TimeMode;
  startedAt: number;
  closeAt: number;
  /** Clock for manual mode. Unused in real mode. */
  logicalNow: number;
  closed: boolean;
  guests: GuestState[];
  replySeq: number;
  headcount: Headcount | null;
  warnings: string[];
  activity: string[];
  /** When the host last received the daily digest for this event. */
  lastDigestAt?: number;
}

export class RsvpError extends Error {
  constructor(message: string, public readonly code: 'NOT_FOUND' | 'CLOSED' | 'MODE' | 'BAD_INPUT') {
    super(message);
  }
}

const MIN = 60_000;

export function nowFor(ev: EventRecord): number {
  return ev.timeMode === 'real' ? Date.now() : ev.logicalNow;
}

function fmt(ms: number): string {
  return new Date(ms).toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
}

function log(ev: EventRecord, at: number, text: string) {
  ev.activity.push(`${fmt(at)}  ${text}`);
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

// ---------------------------------------------------------------------------
// Creating an event: invite every guest once.
// ---------------------------------------------------------------------------

export async function createEvent(
  roster: Roster,
  timeMode: TimeMode,
  warnings: string[] = [],
): Promise<EventRecord> {
  const { event, guests } = roster;
  // Re-uploading an event_id replaces the earlier run, so a test sheet can be run again.
  if (events.has(event.id)) {
    events.delete(event.id);
    warnings = [...warnings, `Replaced the earlier ${event.id} run.`];
  }
  const now = timeMode === 'real' ? Date.now() : 0;

  const ev: EventRecord = {
    id: event.id,
    name: event.name,
    capacity: event.capacity,
    hostEmail: event.hostEmail,
    reminderGapMinutes: event.reminderGapMinutes,
    rsvpWindowMinutes: event.rsvpWindowMinutes,
    timeMode,
    startedAt: now,
    closeAt: now + event.rsvpWindowMinutes * MIN,
    logicalNow: now,
    closed: false,
    guests: guests.map((g) => ({
      id: g.id,
      name: g.name,
      email: g.email,
      vip: g.vip,
      status: 'NO_REPLY',
      plusOnes: 0,
      diet: [],
      lastReply: null,
      repliedAt: null,
      replySeq: null,
      clarifications: 0,
      reminders: 0,
      nextReminderAt: now + event.reminderGapMinutes * MIN,
      optedOut: false,
      finalNotAttending: false,
    })),
    replySeq: 0,
    headcount: null,
    warnings,
    activity: [],
  };
  events.set(ev.id, ev);
  log(ev, now, `Event created with ${guests.length} guests (${timeMode} time)`);

  for (const g of ev.guests) {
    await sendMail({
      eventId: ev.id,
      to: g.email,
      subject: `[${ev.id}] ${ev.name}: will you join us?`,
      body:
        `Hi ${firstName(g.name)},\n\n` +
        `You're invited to ${ev.name}. Please reply to this email and let us know:\n\n` +
        `1. Are you coming? (yes or no)\n` +
        `2. Are you bringing anyone? If so, how many?\n` +
        `3. Do you have any dietary requirements?\n\n` +
        `Please reply by ${fmt(ev.closeAt)}. Keep [${ev.id}] in the subject so we can match your reply.\n\n` +
        `Thank you,\nBasil & Brass`,
      at: now,
    });
  }
  log(ev, now, `Invitations sent to ${ev.guests.length} guests`);
  return ev;
}

// ---------------------------------------------------------------------------
// Scheduled work: reminders and window close, processed in time order.
// ---------------------------------------------------------------------------

export async function advance(ev: EventRecord): Promise<void> {
  if (ev.closed) return;
  const now = nowFor(ev);

  for (;;) {
    const due = ev.guests
      .filter((g) => g.nextReminderAt !== null && g.nextReminderAt <= now && g.nextReminderAt < ev.closeAt)
      .sort((a, b) => (a.nextReminderAt! - b.nextReminderAt!));

    if (due.length === 0) break;

    const g = due[0];
    const at = g.nextReminderAt!;
    const stillWaiting = g.lastReply === null && !g.optedOut && !g.finalNotAttending && g.status === 'NO_REPLY';

    if (!stillWaiting || g.reminders >= config.maxReminders) {
      g.nextReminderAt = null;
      continue;
    }

    g.reminders += 1;
    await sendMail({
      eventId: ev.id,
      to: g.email,
      subject: `[${ev.id}] Reminder: ${ev.name}, have you let us know?`,
      body:
        `Hi ${firstName(g.name)},\n\n` +
        `We haven't heard back about ${ev.name} yet. Please reply with:\n` +
        `- yes or no\n- how many people you're bringing\n- any dietary requirements\n\n` +
        `Replies close at ${fmt(ev.closeAt)}.\n\nThank you,\nBasil & Brass`,
      at,
    });
    log(ev, at, `Reminder ${g.reminders} sent to ${g.id}`);

    const next = at + ev.reminderGapMinutes * MIN;
    g.nextReminderAt = g.reminders < config.maxReminders && next < ev.closeAt ? next : null;
  }

  if (now >= ev.closeAt) {
    await closeEvent(ev);
  }
}

// ---------------------------------------------------------------------------
// Replies.
// ---------------------------------------------------------------------------

export async function applyReply(ev: EventRecord, guestId: string, text: string): Promise<void> {
  await advance(ev);
  if (ev.closed) {
    throw new RsvpError(`The RSVP window for ${ev.id} has closed.`, 'CLOSED');
  }
  const g = ev.guests.find((x) => x.id === guestId);
  if (!g) throw new RsvpError(`No guest ${guestId} in ${ev.id}.`, 'NOT_FOUND');

  const at = nowFor(ev);
  let intent: Intent = classifyReply(text);
  let aiNote = '';
  g.readByAi = false;
  // The rules are conservative. When they can't decide, ask Claude (if configured) before
  // sending a clarifying email. Claude's answer is used only when it is confident.
  if (intent.kind === 'UNCLEAR' && !g.optedOut && !g.finalNotAttending) {
    const ai = await readReplyWithAI(text, ev.name);
    if (ai) {
      intent = ai.intent;
      g.readByAi = true;
      aiNote = ` (read by AI, ${Math.round(ai.confidence * 100)}% sure: ${ai.reason})`;
    }
  }
  g.lastReplyText = text.slice(0, 2000);
  const record = (lastReply: GuestState['lastReply']) => {
    g.lastReply = lastReply;
    g.repliedAt = at;
    g.replySeq = ++ev.replySeq;
    g.nextReminderAt = null;
  };

  switch (intent.kind) {
    case 'ATTEND':
      record('ATTEND');
      g.status = 'ATTENDING';
      g.plusOnes = intent.plusOnes;
      g.diet = intent.diet;
      g.clarifications = 0;
      g.finalNotAttending = false;
      log(ev, at, `${g.id} is attending (+${intent.plusOnes})${aiNote}`);
      return;

    case 'DECLINE':
      record('DECLINE');
      g.status = 'DECLINED';
      g.plusOnes = 0;
      g.diet = [];
      g.clarifications = 0;
      g.finalNotAttending = false;
      log(ev, at, `${g.id} declined${aiNote}`);
      return;

    case 'OPT_OUT':
      record('OPT_OUT');
      g.status = 'DECLINED';
      g.optedOut = true;
      g.plusOnes = 0;
      g.diet = [];
      log(ev, at, `${g.id} asked not to be contacted; counted as declined${aiNote}`);
      return;

    case 'UNCLEAR':
      if (g.optedOut || g.finalNotAttending) return;
      if (g.clarifications === 0) {
        g.clarifications = 1;
        record('UNCLEAR');
        await sendMail({
          eventId: ev.id,
          to: g.email,
          subject: `[${ev.id}] Quick question about ${ev.name}`,
          body:
            `Hi ${firstName(g.name)},\n\n` +
            `Thanks for your reply. We couldn't tell whether you're coming.\n` +
            `Please answer with a plain "yes" or "no", and tell us how many people you're bringing.\n\n` +
            `Thank you,\nBasil & Brass`,
          at,
        });
        log(ev, at, `${g.id} reply unclear; clarifying email sent`);
      } else {
        record('UNCLEAR');
        g.finalNotAttending = true;
        g.status = 'DECLINED';
        g.plusOnes = 0;
        g.diet = [];
        log(ev, at, `${g.id} still unclear; counted as not attending`);
      }
      return;
  }
}

// ---------------------------------------------------------------------------
// Closing the window: seating, escalations, and the host's headcount.
// ---------------------------------------------------------------------------

async function closeEvent(ev: EventRecord): Promise<void> {
  const at = ev.closeAt;
  ev.closed = true;
  for (const g of ev.guests) {
    g.nextReminderAt = null;
    if (g.finalNotAttending) g.status = 'DECLINED';
    else if (g.status === 'WAITLISTED') g.status = 'NO_REPLY';
  }

  // Seat allocation: VIPs first, then reply order. Parties that don't fit are waitlisted.
  const candidates = ev.guests
    .filter((g) => g.status === 'ATTENDING' && !g.optedOut)
    .sort((a, b) => {
      if (a.vip !== b.vip) return a.vip ? -1 : 1;
      return (a.replySeq ?? Infinity) - (b.replySeq ?? Infinity);
    });
  let seatsUsed = 0;
  for (const g of candidates) {
    const party = 1 + g.plusOnes;
    if (seatsUsed + party <= ev.capacity) {
      seatsUsed += party;
    } else {
      g.status = 'WAITLISTED';
    }
  }

  // Confirmation and waitlist emails.
  for (const g of ev.guests) {
    if (g.status === 'ATTENDING') {
      const party = 1 + g.plusOnes;
      await sendMail({
        eventId: ev.id,
        to: g.email,
        subject: `[${ev.id}] You're confirmed for ${ev.name}`,
        body:
          `Hi ${firstName(g.name)},\n\nYou're confirmed for ${ev.name}, for ${party} ${party === 1 ? 'person' : 'people'} including you.\n\nThank you,\nBasil & Brass`,
        at,
      });
    } else if (g.status === 'WAITLISTED') {
      await sendMail({
        eventId: ev.id,
        to: g.email,
        subject: `[${ev.id}] You're on the waitlist for ${ev.name}`,
        body:
          `Hi ${firstName(g.name)},\n\nThank you for replying. ${ev.name} is full, so you are on the waitlist. ` +
          `We'll let you know if a place opens up.\n\nThank you,\nBasil & Brass`,
        at,
      });
    }
  }

  // Escalations: a VIP who never replied is the host's call.
  const escalations: string[] = [];
  for (const g of ev.guests) {
    if (g.vip && g.status === 'NO_REPLY') {
      escalations.push(g.id);
      await sendMail({
        eventId: ev.id,
        to: ev.hostEmail,
        subject: `[${ev.id}] ESCALATION [${g.id}]`,
        body:
          `${g.name} (${g.id}, VIP) has not replied to ${ev.name}.\n` +
          `They are NOT counted in the headcount. Please decide whether to chase them.`,
        at,
      });
      log(ev, at, `ESCALATION [${g.id}] sent to host`);
    }
  }

  // Headcount.
  const lines: HeadcountLine[] = ev.guests.map((g) => ({
    guestId: g.id,
    status: g.status,
    seats: g.status === 'ATTENDING' ? 1 + g.plusOnes : 0,
  }));
  const total = lines.reduce((sum, l) => sum + l.seats, 0);
  const diet: Record<string, number> = {};
  for (const g of ev.guests) {
    if (g.status !== 'ATTENDING') continue;
    for (const d of g.diet) diet[d] = (diet[d] ?? 0) + 1;
  }
  ev.headcount = { lines, total, diet, escalations };

  await sendMail({
    eventId: ev.id,
    to: ev.hostEmail,
    subject: `[${ev.id}] Final headcount`,
    body: formatHeadcountBody(ev.headcount),
    at,
  });
  log(ev, at, `Window closed. Headcount ${total}, ${escalations.length} escalation(s)`);
}

/** The plain-text body the host receives. The guest lines come first, in the agreed format. */
export function formatHeadcountBody(h: Headcount): string {
  const guestLines = h.lines.map((l) => `${l.guestId} | ${l.status} | ${l.seats}`);
  const dietEntries = Object.entries(h.diet).sort(([a], [b]) => a.localeCompare(b));
  const dietLines = dietEntries.length
    ? dietEntries.map(([label, n]) => `${label}: ${n}`)
    : ['none'];
  return [
    ...guestLines,
    '',
    `Total headcount: ${h.total}`,
    'Dietary requirements:',
    ...dietLines,
    '',
  ].join('\n');
}

// ---------------------------------------------------------------------------
// Entry points used by the API routes.
// ---------------------------------------------------------------------------

/** Brings an event up to date with the current time. Call before reading it. */
export async function getEvent(id: string): Promise<EventRecord | undefined> {
  const ev = events.get(id);
  if (ev) await advance(ev);
  return ev;
}

/** Manual-time events only: moves the host's clock forward and processes what is due. */
export async function advanceManual(id: string, minutes: number): Promise<EventRecord> {
  const ev = events.get(id);
  if (!ev) throw new RsvpError(`No event ${id}.`, 'NOT_FOUND');
  if (ev.timeMode !== 'manual') {
    throw new RsvpError(`${id} runs on real time; it cannot be advanced by hand.`, 'MODE');
  }
  if (!Number.isFinite(minutes) || minutes <= 0) {
    throw new RsvpError('minutes must be a positive number.', 'BAD_INPUT');
  }
  ev.logicalNow += minutes * MIN;
  await advance(ev);
  return ev;
}

/** Finds a guest by ID or email, for replies submitted through the UI or inbound email. */
export function findGuestId(ev: EventRecord, idOrEmail: string): string | undefined {
  const key = idOrEmail.trim().toLowerCase();
  return ev.guests.find((g) => g.id.toLowerCase() === key || g.email.toLowerCase() === key)?.id;
}
