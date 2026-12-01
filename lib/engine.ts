import { readReplyWithAI } from './ai';
import { classifyReply, replyLanguages, type Intent } from './classify';
import { config, type TimeMode } from './config';
import { flushQueue, queueMail } from './messaging';
import type { GuestInput, Roster } from './roster';
import { rsvpUrl } from './rsvp-link';
import { eventExists, listEventIds, putEvent, withEvent } from './store';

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
 *  - after close, a confirmed guest who cancels frees their seats, and waitlisted
 *    parties are promoted in the same priority order; the host gets the updated headcount
 *  - nothing reaches guests until the roster is valid (validation lives in roster.ts)
 *
 * Time is either the wall clock ("real") or a clock the host advances ("manual").
 * Scheduled work is processed lazily by `advance`, which runs inside every read or
 * write, so real timers need no background process.
 *
 * Every public function loads the event with a lock, changes it, saves it, and only then
 * delivers the messages it queued (see store.withEvent and messaging.flushQueue).
 */

export type Status = 'NO_REPLY' | 'ATTENDING' | 'DECLINED' | 'WAITLISTED';

export interface GuestState {
  id: string;
  name: string;
  email: string;
  phone?: string;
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
  /** How the latest answer arrived. */
  replyVia?: 'email' | 'link' | 'host' | 'whatsapp';
  /** Free-text dietary note from the RSVP form. */
  dietNote?: string;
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

/** One point on the replies-over-time chart. */
export interface TimelinePoint {
  at: number;
  attending: number;
  declined: number;
  waiting: number;
  seats: number;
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
  /** Optional details shown on the guest RSVP page and calendar invite. */
  venue?: string;
  /** ISO date-time of the event itself (not the RSVP close). */
  eventDate?: string;
  timeline?: TimelinePoint[];
  createdBy?: string;
}

export class RsvpError extends Error {
  constructor(
    message: string,
    public readonly code: 'NOT_FOUND' | 'CLOSED' | 'MODE' | 'BAD_INPUT' | 'EXISTS',
  ) {
    super(message);
  }
}

const MIN = 60_000;
const MAX_PLUS_ONES = 10;

export function nowFor(ev: EventRecord): number {
  return ev.timeMode === 'real' ? Date.now() : ev.logicalNow;
}

function fmt(ms: number): string {
  return new Date(ms).toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
}

function log(ev: EventRecord, at: number, text: string) {
  ev.activity.push(`${fmt(at)}  ${text}`);
  if (ev.activity.length > 2000) ev.activity.splice(0, ev.activity.length - 2000);
}

/** Dates in messages to guests and hosts: India time, written the way people say it. */
function friendly(ms: number): string {
  return new Date(ms).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }) + ' IST';
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

function partySeats(g: GuestState): number {
  return 1 + g.plusOnes;
}

function snapshot(ev: EventRecord, at: number) {
  const tl = (ev.timeline ??= []);
  // One pass over the guests, so a bulk upload to a very large list stays fast.
  const point: TimelinePoint = { at, attending: 0, declined: 0, waiting: 0, seats: 0 };
  for (const g of ev.guests) {
    if (g.status === 'ATTENDING') { point.attending++; point.seats += partySeats(g); }
    else if (g.status === 'DECLINED') point.declined++;
    else if (g.status === 'NO_REPLY') point.waiting++;
  }
  const last = tl[tl.length - 1];
  if (last && last.at === at) tl[tl.length - 1] = point;
  else tl.push(point);
  if (tl.length > 400) tl.splice(1, tl.length - 400);
}

// ---------------------------------------------------------------------------
// Message text
// ---------------------------------------------------------------------------

function linkLine(ev: EventRecord, g: GuestState): string {
  return `Answer in one click (English, हिंदी, मराठी and more): ${rsvpUrl(ev.id, g.id)}\n`;
}

function inviteMail(ev: EventRecord, g: GuestState, at: number) {
  const when = ev.eventDate ? ` on ${new Date(ev.eventDate).toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Kolkata' })}` : '';
  const where = ev.venue ? ` at ${ev.venue}` : '';
  queueMail(ev, {
    eventId: ev.id,
    guestId: g.id,
    to: g.email,
    subject: `[${ev.id}] ${ev.name}: will you join us?`,
    body:
      `Hi ${firstName(g.name)},\n\n` +
      `You're invited to ${ev.name}${when}${where}.\n\n` +
      linkLine(ev, g) +
      `\nOr reply to this email and let us know:\n` +
      `1. Are you coming? (yes or no)\n` +
      `2. Are you bringing anyone? If so, how many?\n` +
      `3. Do you have any dietary requirements?\n\n` +
      `Please reply by ${friendly(ev.closeAt)}. Keep [${ev.id}] in the subject so we can match your reply.\n\n` +
      `Thank you,\nBasil & Brass`,
    at,
  });
  if (g.phone) {
    queueMail(ev, {
      eventId: ev.id,
      guestId: g.id,
      channel: 'whatsapp',
      to: g.phone,
      subject: `[${ev.id}] WhatsApp invitation`,
      body: `Hi ${firstName(g.name)}, you're invited to ${ev.name}${where}. Tap to RSVP: ${rsvpUrl(ev.id, g.id)}`,
      at,
    });
  }
}

// ---------------------------------------------------------------------------
// Running an operation: lock, catch up with the clock, change, save, deliver.
// ---------------------------------------------------------------------------

/** Runs fn on the event with a lock, after processing anything due. Messages go out after it is saved. */
export async function mutate<T>(
  evOrId: EventRecord | string,
  fn: (ev: EventRecord) => Promise<T> | T,
): Promise<{ ev: EventRecord; result: T }> {
  const id = typeof evOrId === 'string' ? evOrId : evOrId.id;
  const out = await withEvent(id, async (ev) => {
    await advance(ev);
    return fn(ev);
  });
  if (!out) throw new RsvpError(`No event ${id}.`, 'NOT_FOUND');
  await flushQueue(out.ev);
  // Keep a caller's in-memory copy current (tests and server components hold references).
  if (typeof evOrId !== 'string' && evOrId !== out.ev) Object.assign(evOrId, out.ev);
  return out;
}

// ---------------------------------------------------------------------------
// Creating an event: invite every guest once.
// ---------------------------------------------------------------------------

export async function createEvent(
  roster: Roster,
  timeMode: TimeMode,
  warnings: string[] = [],
  details: { venue?: string; eventDate?: string; createdBy?: string } = {},
): Promise<EventRecord> {
  const { event, guests } = roster;
  // Re-uploading an event_id replaces the earlier run, so a test sheet can be run again.
  if (await eventExists(event.id)) {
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
    guests: guests.map((g) => newGuest(g, now + event.reminderGapMinutes * MIN)),
    replySeq: 0,
    headcount: null,
    warnings,
    activity: [],
    timeline: [],
    ...(details.venue ? { venue: details.venue } : {}),
    ...(details.eventDate ? { eventDate: details.eventDate } : {}),
    ...(details.createdBy ? { createdBy: details.createdBy } : {}),
  };
  log(ev, now, `Event created with ${guests.length} guests (${timeMode} time)`);
  for (const g of ev.guests) inviteMail(ev, g, now);
  log(ev, now, `Invitations sent to ${ev.guests.length} guests`);
  snapshot(ev, now);

  await putEvent(ev);
  await flushQueue(ev);
  return ev;
}

function newGuest(g: GuestInput, nextReminderAt: number): GuestState {
  return {
    id: g.id,
    name: g.name,
    email: g.email,
    ...(g.phone ? { phone: g.phone } : {}),
    vip: g.vip,
    status: 'NO_REPLY',
    plusOnes: 0,
    diet: [],
    lastReply: null,
    repliedAt: null,
    replySeq: null,
    clarifications: 0,
    reminders: 0,
    nextReminderAt,
    optedOut: false,
    finalNotAttending: false,
  };
}

// ---------------------------------------------------------------------------
// The clock: reminders and the window close.
// ---------------------------------------------------------------------------

export async function advance(ev: EventRecord): Promise<void> {
  if (ev.closed) return;
  const now = nowFor(ev);

  for (;;) {
    const due = ev.guests
      .filter((g) => g.nextReminderAt !== null && g.nextReminderAt <= now && g.nextReminderAt < ev.closeAt)
      .sort((a, b) => a.nextReminderAt! - b.nextReminderAt!);

    if (due.length === 0) break;

    const g = due[0];
    const at = g.nextReminderAt!;
    const stillWaiting = g.lastReply === null && !g.optedOut && !g.finalNotAttending && g.status === 'NO_REPLY';

    if (!stillWaiting || g.reminders >= config.maxReminders) {
      g.nextReminderAt = null;
      continue;
    }

    g.reminders += 1;
    queueMail(ev, {
      eventId: ev.id,
      guestId: g.id,
      to: g.email,
      subject: `[${ev.id}] Reminder: ${ev.name}, have you let us know?`,
      body:
        `Hi ${firstName(g.name)},\n\n` +
        `We haven't heard back about ${ev.name} yet.\n\n` +
        linkLine(ev, g) +
        `\nOr reply with:\n- yes or no\n- how many people you're bringing\n- any dietary requirements\n\n` +
        `Replies close ${friendly(ev.closeAt)}.\n\nThank you,\nBasil & Brass`,
      at,
    });
    if (g.phone) {
      queueMail(ev, {
        eventId: ev.id,
        guestId: g.id,
        channel: 'whatsapp',
        to: g.phone,
        subject: `[${ev.id}] WhatsApp reminder`,
        body: `Hi ${firstName(g.name)}, a gentle reminder about ${ev.name}. One tap to RSVP: ${rsvpUrl(ev.id, g.id)}`,
        at,
      });
    }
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

/** A reply in the guest's own words, by email, WhatsApp, or typed in by the host. */
export async function applyReply(
  evOrId: EventRecord | string,
  guestId: string,
  text: string,
  via: GuestState['replyVia'] = 'email',
): Promise<void> {
  await mutate(evOrId, (ev) => readAndApply(ev, guestId, text, via));
}

/**
 * Many replies at once (a bulk upload), in one locked change and one save, however many rows there are.
 * Each row succeeds or fails on its own, exactly as if it had arrived separately.
 */
export async function applyReplies(
  evOrId: EventRecord | string,
  rows: { guestId: string; text: string }[],
  via: GuestState['replyVia'] = 'host',
): Promise<{ guestId: string; ok: boolean; error?: string }[]> {
  const { result } = await mutate(evOrId, async (ev) => {
    const out: { guestId: string; ok: boolean; error?: string }[] = [];
    for (const r of rows) {
      try {
        await readAndApply(ev, r.guestId, r.text, via);
        out.push({ guestId: r.guestId, ok: true });
      } catch (err) {
        out.push({ guestId: r.guestId, ok: false, error: err instanceof Error ? err.message : 'Failed.' });
      }
    }
    return out;
  });
  return result;
}

async function readAndApply(ev: EventRecord, guestId: string, text: string, via: GuestState['replyVia']): Promise<void> {
  {
    const g = findGuest(ev, guestId);
    const at = nowFor(ev);

    let intent: Intent = classifyReply(text);
    let aiNote = '';
    g.readByAi = false;
    // The rules are conservative. When they can't decide, ask Claude (if configured) before
    // sending a clarifying email. Claude's answer is used only when it is confident.
    if (intent.kind === 'UNCLEAR' && !g.optedOut && !g.finalNotAttending && !ev.closed) {
      const ai = await readReplyWithAI(text, ev.name);
      if (ai) {
        intent = ai.intent;
        g.readByAi = true;
        aiNote = ` (read by AI, ${Math.round(ai.confidence * 100)}% sure: ${ai.reason})`;
      }
    }
    g.lastReplyText = text.slice(0, 2000);
    g.replyVia = via;
    const langs = replyLanguages(text);
    const langNote = langs.length ? ` (read as ${langs.slice(0, 2).join(' / ')})` : '';
    await applyIntent(ev, g, intent, at, aiNote || langNote);
  }
}

/** A structured answer from the one-click RSVP form or the host's guest editor. No reading needed. */
export async function applyStructuredReply(
  evOrId: EventRecord | string,
  guestId: string,
  answer: { attending: boolean; plusOnes?: number; diet?: string[]; dietNote?: string },
  via: GuestState['replyVia'] = 'link',
): Promise<EventRecord> {
  const { ev } = await mutate(evOrId, async (ev) => {
    const g = findGuest(ev, guestId);
    const at = nowFor(ev);
    const plusOnes = Math.max(0, Math.min(MAX_PLUS_ONES, Math.floor(answer.plusOnes ?? 0)));
    const diet = [...new Set((answer.diet ?? []).map((d) => d.trim().toLowerCase()).filter(Boolean))].sort();
    g.readByAi = false;
    g.replyVia = via;
    g.dietNote = answer.dietNote?.trim().slice(0, 300) || undefined;
    g.lastReplyText = answer.attending
      ? `Attending${plusOnes ? ` with ${plusOnes} guest${plusOnes > 1 ? 's' : ''}` : ''}${diet.length ? `; ${diet.join(', ')}` : ''}${g.dietNote ? `; note: ${g.dietNote}` : ''}`
      : 'Not attending';
    const intent: Intent = answer.attending ? { kind: 'ATTEND', plusOnes, diet } : { kind: 'DECLINE' };
    await applyIntent(ev, g, intent, at, via === 'link' ? ' (via RSVP link)' : via === 'host' ? ' (entered by host)' : '');
  });
  return ev;
}

/** Guest lookup by ID, indexed once per guest list so lists of any size stay fast. */
const guestIndex = new WeakMap<GuestState[], { size: number; byId: Map<string, GuestState> }>();
function findGuest(ev: EventRecord, guestId: string): GuestState {
  let idx = guestIndex.get(ev.guests);
  if (!idx || idx.size !== ev.guests.length) {
    idx = { size: ev.guests.length, byId: new Map(ev.guests.map((x) => [x.id, x])) };
    guestIndex.set(ev.guests, idx);
  }
  const g = idx.byId.get(guestId);
  if (!g) throw new RsvpError(`No guest ${guestId} in ${ev.id}.`, 'NOT_FOUND');
  return g;
}

async function applyIntent(ev: EventRecord, g: GuestState, intent: Intent, at: number, note: string): Promise<void> {
  if (ev.closed) {
    // After close, the only change accepted is a confirmed guest cancelling.
    const cancelling = (intent.kind === 'DECLINE' || intent.kind === 'OPT_OUT') && g.status === 'ATTENDING';
    if (!cancelling) throw new RsvpError(`The RSVP window for ${ev.id} has closed.`, 'CLOSED');
    cancelAfterClose(ev, g, at, intent.kind === 'OPT_OUT', note);
    return;
  }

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
      log(ev, at, `${g.id} is attending (+${intent.plusOnes})${note}`);
      break;

    case 'DECLINE':
      record('DECLINE');
      g.status = 'DECLINED';
      g.plusOnes = 0;
      g.diet = [];
      g.clarifications = 0;
      g.finalNotAttending = false;
      log(ev, at, `${g.id} declined${note}`);
      break;

    case 'OPT_OUT':
      record('OPT_OUT');
      g.status = 'DECLINED';
      g.optedOut = true;
      g.plusOnes = 0;
      g.diet = [];
      log(ev, at, `${g.id} asked not to be contacted; counted as declined${note}`);
      break;

    case 'UNCLEAR':
      if (g.optedOut || g.finalNotAttending) return;
      if (g.clarifications === 0) {
        g.clarifications = 1;
        record('UNCLEAR');
        queueMail(ev, {
          eventId: ev.id,
          guestId: g.id,
          to: g.email,
          subject: `[${ev.id}] Quick question about ${ev.name}`,
          body:
            `Hi ${firstName(g.name)},\n\n` +
            `Thanks for your reply. We couldn't tell whether you're coming.\n\n` +
            linkLine(ev, g) +
            `\nOr answer with a plain "yes" or "no", and tell us how many people you're bringing.\n` +
            `Any language is fine. You can also just reply 1 (or 👍) for yes, 2 (or 👎) for no.\n\n` +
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
      break;
  }
  snapshot(ev, at);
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
  let seatsUsed = 0;
  for (const g of byPriority(ev.guests.filter((g) => g.status === 'ATTENDING' && !g.optedOut))) {
    if (seatsUsed + partySeats(g) <= ev.capacity) seatsUsed += partySeats(g);
    else g.status = 'WAITLISTED';
  }

  // Confirmation and waitlist emails.
  for (const g of ev.guests) {
    if (g.status === 'ATTENDING') {
      const party = partySeats(g);
      queueMail(ev, {
        eventId: ev.id,
        guestId: g.id,
        to: g.email,
        subject: `[${ev.id}] You're confirmed for ${ev.name}`,
        body:
          `Hi ${firstName(g.name)},\n\nYou're confirmed for ${ev.name}, for ${party} ${party === 1 ? 'person' : 'people'} including you.\n\n` +
          `If your plans change, let us know here: ${rsvpUrl(ev.id, g.id)}\n\nThank you,\nBasil & Brass`,
        at,
      });
    } else if (g.status === 'WAITLISTED') {
      queueMail(ev, {
        eventId: ev.id,
        guestId: g.id,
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
      queueMail(ev, {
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

  ev.headcount = buildHeadcount(ev, escalations);
  queueMail(ev, {
    eventId: ev.id,
    to: ev.hostEmail,
    subject: `[${ev.id}] Final headcount`,
    body: formatHeadcountBody(ev.headcount),
    at,
  });
  log(ev, at, `Window closed. Headcount ${ev.headcount.total}, ${escalations.length} escalation(s)`);
  snapshot(ev, at);
}

function byPriority(list: GuestState[]): GuestState[] {
  return [...list].sort((a, b) => {
    if (a.vip !== b.vip) return a.vip ? -1 : 1;
    return (a.replySeq ?? Infinity) - (b.replySeq ?? Infinity);
  });
}

function buildHeadcount(ev: EventRecord, escalations: string[]): Headcount {
  const lines: HeadcountLine[] = ev.guests.map((g) => ({
    guestId: g.id,
    status: g.status,
    seats: g.status === 'ATTENDING' ? partySeats(g) : 0,
  }));
  const total = lines.reduce((sum, l) => sum + l.seats, 0);
  const diet: Record<string, number> = {};
  for (const g of ev.guests) {
    if (g.status !== 'ATTENDING') continue;
    for (const d of g.diet) diet[d] = (diet[d] ?? 0) + 1;
  }
  return { lines, total, diet, escalations };
}

/** A confirmed guest cancels after close: free their seats and promote from the waitlist. */
function cancelAfterClose(ev: EventRecord, g: GuestState, at: number, optOut: boolean, note: string) {
  g.status = 'DECLINED';
  g.lastReply = optOut ? 'OPT_OUT' : 'DECLINE';
  g.repliedAt = at;
  g.plusOnes = 0;
  g.diet = [];
  if (optOut) g.optedOut = true;
  log(ev, at, `${g.id} cancelled after close${note}; seats freed`);

  const promoted = promoteFromWaitlist(ev, at);
  ev.headcount = buildHeadcount(ev, ev.headcount?.escalations ?? []);
  queueMail(ev, {
    eventId: ev.id,
    to: ev.hostEmail,
    subject: `[${ev.id}] Headcount updated`,
    body:
      `${g.name} (${g.id}) cancelled.` +
      (promoted.length ? ` Promoted from the waitlist: ${promoted.join(', ')}.` : ' Nobody on the waitlist fits the freed seats.') +
      `\n\n${formatHeadcountBody(ev.headcount)}`,
    at,
  });
  snapshot(ev, at);
}

function promoteFromWaitlist(ev: EventRecord, at: number): string[] {
  let used = ev.guests.filter((x) => x.status === 'ATTENDING').reduce((n, x) => n + partySeats(x), 0);
  const promoted: string[] = [];
  for (const w of byPriority(ev.guests.filter((x) => x.status === 'WAITLISTED'))) {
    if (used + partySeats(w) > ev.capacity) continue;
    used += partySeats(w);
    w.status = 'ATTENDING';
    promoted.push(w.id);
    queueMail(ev, {
      eventId: ev.id,
      guestId: w.id,
      to: w.email,
      subject: `[${ev.id}] Good news: a place opened up at ${ev.name}`,
      body:
        `Hi ${firstName(w.name)},\n\nA place has opened up, so you're now confirmed for ${ev.name}, ` +
        `for ${partySeats(w)} ${partySeats(w) === 1 ? 'person' : 'people'} including you.\n\n` +
        `If you can no longer make it, let us know here: ${rsvpUrl(ev.id, w.id)}\n\nThank you,\nBasil & Brass`,
      at,
    });
    log(ev, at, `${w.id} promoted from the waitlist`);
  }
  return promoted;
}

/** The plain-text body the host receives. The guest lines come first, in the agreed format. */
export function formatHeadcountBody(h: Headcount): string {
  const guestLines = h.lines.map((l) => `${l.guestId} | ${l.status} | ${l.seats}`);
  const dietEntries = Object.entries(h.diet).sort(([a], [b]) => a.localeCompare(b));
  const dietLines = dietEntries.length ? dietEntries.map(([label, n]) => `${label}: ${n}`) : ['none'];
  return [...guestLines, '', `Total headcount: ${h.total}`, 'Dietary requirements:', ...dietLines, ''].join('\n');
}

// ---------------------------------------------------------------------------
// Host edits.
// ---------------------------------------------------------------------------

/** Adds a guest to an open event and invites them straight away. */
export async function addGuest(id: string, input: GuestInput): Promise<EventRecord> {
  const { ev } = await mutate(id, (ev) => {
    if (ev.closed) throw new RsvpError(`The RSVP window for ${ev.id} has closed.`, 'CLOSED');
    if (ev.guests.some((g) => g.id === input.id)) throw new RsvpError(`Guest ID ${input.id} is already used.`, 'EXISTS');
    if (ev.guests.some((g) => g.email.toLowerCase() === input.email.toLowerCase())) {
      throw new RsvpError(`${input.email} is already on the guest list.`, 'EXISTS');
    }
    const at = nowFor(ev);
    const next = at + ev.reminderGapMinutes * MIN;
    const g = newGuest(input, next < ev.closeAt ? next : null!);
    if (g.nextReminderAt === undefined) g.nextReminderAt = null;
    ev.guests.push(g);
    inviteMail(ev, g, at);
    log(ev, at, `${g.id} added by host and invited`);
    snapshot(ev, at);
  });
  return ev;
}

/** Corrects a guest's details. Status and replies are unchanged. */
export async function updateGuest(
  id: string,
  guestId: string,
  patch: Partial<Pick<GuestState, 'name' | 'email' | 'vip' | 'phone'>>,
): Promise<EventRecord> {
  const { ev } = await mutate(id, (ev) => {
    const g = findGuest(ev, guestId);
    const changes: string[] = [];
    if (patch.name !== undefined && patch.name.trim() && patch.name !== g.name) { g.name = patch.name.trim(); changes.push('name'); }
    if (patch.email !== undefined && patch.email !== g.email) {
      if (ev.guests.some((x) => x !== g && x.email.toLowerCase() === patch.email!.toLowerCase())) {
        throw new RsvpError(`${patch.email} is already on the guest list.`, 'EXISTS');
      }
      g.email = patch.email;
      changes.push('email');
    }
    if (patch.vip !== undefined && patch.vip !== g.vip) { g.vip = patch.vip; changes.push(patch.vip ? 'now VIP' : 'no longer VIP'); }
    if (patch.phone !== undefined && patch.phone !== g.phone) { g.phone = patch.phone || undefined; changes.push('phone'); }
    if (changes.length) log(ev, nowFor(ev), `${g.id} updated by host: ${changes.join(', ')}`);
  });
  return ev;
}

/** Changes event settings. The window can only be extended while it is open. */
export async function updateEvent(
  id: string,
  patch: { name?: string; capacity?: number; hostEmail?: string; venue?: string; eventDate?: string; extendMinutes?: number; notifyGuests?: boolean },
): Promise<EventRecord> {
  const { ev } = await mutate(id, (ev) => {
    const at = nowFor(ev);
    const changes: string[] = [];
    if (patch.name?.trim() && patch.name !== ev.name) { ev.name = patch.name.trim(); changes.push('name'); }
    if (patch.capacity !== undefined && patch.capacity !== ev.capacity) {
      if (!Number.isInteger(patch.capacity) || patch.capacity < 1) throw new RsvpError('Capacity must be a whole number above 0.', 'BAD_INPUT');
      ev.capacity = patch.capacity;
      changes.push(`capacity ${patch.capacity}`);
      if (ev.closed && ev.headcount) {
        const promoted = promoteFromWaitlist(ev, at);
        ev.headcount = buildHeadcount(ev, ev.headcount.escalations);
        if (promoted.length) changes.push(`promoted ${promoted.join(', ')}`);
      }
    }
    if (patch.hostEmail && patch.hostEmail !== ev.hostEmail) { ev.hostEmail = patch.hostEmail; changes.push('host email'); }
    if (patch.venue !== undefined && patch.venue !== ev.venue) { ev.venue = patch.venue.trim() || undefined; changes.push('venue'); }
    if (patch.eventDate !== undefined && patch.eventDate !== ev.eventDate) { ev.eventDate = patch.eventDate || undefined; changes.push('date'); }
    if (patch.extendMinutes) {
      if (ev.closed) throw new RsvpError('The window has closed and cannot be extended.', 'CLOSED');
      if (!Number.isInteger(patch.extendMinutes) || patch.extendMinutes < 1) throw new RsvpError('Extend by a whole number of minutes.', 'BAD_INPUT');
      ev.closeAt += patch.extendMinutes * MIN;
      ev.rsvpWindowMinutes += patch.extendMinutes;
      changes.push(`window extended ${patch.extendMinutes} min`);
    }
    if (changes.length) log(ev, at, `Event updated by host: ${changes.join(', ')}`);

    // Guests hear about changes that affect them (name, date, venue, more time to reply), unless the host
    // switches it off. Guests who declined or opted out are not written to.
    const guestFacing: string[] = [];
    if (changes.includes('name')) guestFacing.push(`The event is now called ${ev.name}.`);
    if (changes.includes('date')) guestFacing.push(ev.eventDate ? `New date and time: ${friendly(new Date(ev.eventDate).getTime())}.` : 'The date is to be confirmed.');
    if (changes.includes('venue')) guestFacing.push(ev.venue ? `New venue: ${ev.venue}.` : 'The venue is to be confirmed.');
    if (patch.extendMinutes && !ev.closed) guestFacing.push(`You now have until ${friendly(ev.closeAt)} to reply.`);
    if (guestFacing.length && patch.notifyGuests !== false) {
      const n = announceTo(ev, 'invited', `Update: ${ev.name}`, `There is an update to ${ev.name}.\n\n${guestFacing.join('\n')}`, at);
      log(ev, at, `Update emailed to ${n} guest${n === 1 ? '' : 's'}`);
    }
  });
  return ev;
}

export type Audience = 'invited' | 'attending' | 'waiting' | 'waitlisted' | 'everyone';

/** Who an announcement goes to. Opted-out guests never get one; declined guests only with 'everyone'. */
function audienceOf(ev: EventRecord, audience: Audience): GuestState[] {
  return ev.guests.filter((g) => {
    if (g.optedOut) return false;
    switch (audience) {
      case 'attending': return g.status === 'ATTENDING';
      case 'waiting': return g.status === 'NO_REPLY';
      case 'waitlisted': return g.status === 'WAITLISTED';
      case 'everyone': return true;
      default: return g.status !== 'DECLINED';
    }
  });
}

function announceTo(ev: EventRecord, audience: Audience, subject: string, body: string, at: number): number {
  const list = audienceOf(ev, audience);
  for (const g of list) {
    queueMail(ev, {
      eventId: ev.id,
      guestId: g.id,
      to: g.email,
      subject: `[${ev.id}] ${subject}`,
      body: `Hi ${firstName(g.name)},\n\n${body.trim()}\n\n${linkLine(ev, g)}\nThank you,\nBasil & Brass`,
      at,
    });
  }
  return list.length;
}

/** The host emails a group of guests (any number) from the event page. */
export async function announce(
  id: string,
  input: { audience: Audience; subject: string; body: string },
  by: string,
): Promise<{ sent: number }> {
  const subject = input.subject.trim().slice(0, 200);
  const body = input.body.trim().slice(0, 5000);
  if (!subject || !body) throw new RsvpError('Write a subject and a message.', 'BAD_INPUT');
  const { result } = await mutate(id, (ev) => {
    const at = nowFor(ev);
    const sent = announceTo(ev, input.audience, subject.replace(/^\[[^\]]+\]\s*/, ''), body, at);
    log(ev, at, `Update "${subject}" emailed to ${sent} guest${sent === 1 ? '' : 's'} (${input.audience}, by ${by})`);
    return { sent };
  });
  return result;
}

/** How many guests each audience reaches, for the composer. */
export function audienceCounts(ev: EventRecord): Record<Audience, number> {
  return {
    invited: audienceOf(ev, 'invited').length,
    attending: audienceOf(ev, 'attending').length,
    waiting: audienceOf(ev, 'waiting').length,
    waitlisted: audienceOf(ev, 'waitlisted').length,
    everyone: audienceOf(ev, 'everyone').length,
  };
}

/** Sends host-approved messages to guests (from the assistant's proposals). */
export async function sendGuestMessages(
  id: string,
  items: { guestId: string; subject: string; body: string }[],
  approvedBy: string,
): Promise<{ sent: string[]; skipped: string[] }> {
  const { result } = await mutate(id, (ev) => {
    const at = nowFor(ev);
    const sent: string[] = [];
    const skipped: string[] = [];
    for (const item of items) {
      const g = ev.guests.find((x) => x.id === item.guestId);
      // Never message someone who opted out or already declined.
      if (!g || g.optedOut || g.status === 'DECLINED') { skipped.push(item.guestId); continue; }
      const subject = item.subject.startsWith(`[${ev.id}]`) ? item.subject : `[${ev.id}] ${item.subject}`;
      queueMail(ev, { eventId: ev.id, guestId: g.id, to: g.email, subject, body: `${item.body.trim()}\n\n${linkLine(ev, g)}`, at });
      sent.push(g.id);
    }
    if (sent.length) log(ev, at, `Personal messages sent to ${sent.join(', ')} (approved by ${approvedBy})`);
    return { sent, skipped };
  });
  return result;
}

// ---------------------------------------------------------------------------
// Entry points used by the API routes.
// ---------------------------------------------------------------------------

/** Brings an event up to date with the current time. Call before reading it. */
export async function getEvent(id: string): Promise<EventRecord | undefined> {
  try {
    return (await mutate(id, () => undefined)).ev;
  } catch (err) {
    if (err instanceof RsvpError && err.code === 'NOT_FOUND') return undefined;
    throw err;
  }
}

/** Every event, each brought up to date. */
export async function listEvents(): Promise<EventRecord[]> {
  const list: EventRecord[] = [];
  for (const id of await listEventIds()) {
    const ev = await getEvent(id);
    if (ev) list.push(ev);
  }
  return list;
}

/** Manual-time events only: moves the host's clock forward and processes what is due. */
export async function advanceManual(id: string, minutes: number): Promise<EventRecord> {
  if (!Number.isFinite(minutes) || minutes <= 0) {
    throw new RsvpError('minutes must be a positive number.', 'BAD_INPUT');
  }
  const { ev } = await mutate(id, async (ev) => {
    if (ev.timeMode !== 'manual') {
      throw new RsvpError(`${id} runs on real time; it cannot be advanced by hand.`, 'MODE');
    }
    ev.logicalNow += minutes * MIN;
    await advance(ev);
  });
  return ev;
}

/** Finds a guest by ID or email, for replies submitted through the UI or inbound email. */
const lookupIndex = new WeakMap<GuestState[], { size: number; map: Map<string, string> }>();
export function findGuestId(ev: EventRecord, idOrEmail: string): string | undefined {
  const key = idOrEmail.normalize('NFC').trim().toLowerCase();
  let idx = lookupIndex.get(ev.guests);
  if (!idx || idx.size !== ev.guests.length) {
    const map = new Map<string, string>();
    for (const g of ev.guests) {
      if (!map.has(g.email.toLowerCase())) map.set(g.email.toLowerCase(), g.id);
      map.set(g.id.toLowerCase(), g.id);
    }
    idx = { size: ev.guests.length, map };
    lookupIndex.set(ev.guests, idx);
  }
  return idx.map.get(key);
}
