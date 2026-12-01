import { config } from './config';
import { nowFor, type EventRecord, type GuestState } from './engine';
import { forecastEvent, type Forecast } from './forecast';

/**
 * Turns an event's raw state into what a host needs to know: how replies are going,
 * whether seats will fit, and what to do next. Used by the ops dashboard, the daily
 * digest email, the in-app assistant, and the /api/insights endpoint.
 *
 * Pure and synchronous: it reads the event and never changes it.
 */

export type Health = 'closed' | 'on-track' | 'watch' | 'at-risk';
export type Severity = 'high' | 'medium' | 'low';

export interface Action {
  severity: Severity;
  eventId: string;
  title: string;
  detail: string;
  guestIds: string[];
}

export interface GuestRef {
  id: string;
  name: string;
  vip: boolean;
}

export interface EventInsights {
  eventId: string;
  name: string;
  closed: boolean;
  timeMode: EventRecord['timeMode'];
  health: Health;
  guests: number;
  counts: { attending: number; declined: number; waitlisted: number; noReply: number };
  /** Share of guests who have given a usable answer (attending or declined), 0 to 1. */
  responseRate: number;
  seatsConfirmed: number;
  capacity: number;
  /** seatsConfirmed / capacity, 0 to 1 or above. */
  fill: number;
  /** Seats asked for beyond capacity. 0 when everyone fits. */
  overCapacityBy: number;
  minutesToClose: number;
  /** Share of the RSVP window already used, 0 to 1. */
  windowUsed: number;
  silentVips: GuestRef[];
  awaitingClarification: GuestRef[];
  remindersExhausted: GuestRef[];
  diet: Record<string, number>;
  actions: Action[];
  forecast: Forecast;
}

const MIN = 60_000;

function ref(g: GuestState): GuestRef {
  return { id: g.id, name: g.name, vip: g.vip };
}

function list(refs: GuestRef[], max = 4): string {
  const names = refs.slice(0, max).map((r) => `${r.name} (${r.id})`);
  return refs.length > max ? `${names.join(', ')} and ${refs.length - max} more` : names.join(', ');
}

export function eventInsights(ev: EventRecord): EventInsights {
  const now = nowFor(ev);
  const by = (s: GuestState['status']) => ev.guests.filter((g) => g.status === s);
  const attending = by('ATTENDING');
  const declined = by('DECLINED');
  const waitlisted = by('WAITLISTED');
  const noReply = by('NO_REPLY');

  const seatsConfirmed = attending.reduce((n, g) => n + 1 + g.plusOnes, 0);
  const seatsAsked = seatsConfirmed + waitlisted.reduce((n, g) => n + 1 + g.plusOnes, 0);
  const responded = attending.length + declined.length + waitlisted.length;
  const responseRate = ev.guests.length ? responded / ev.guests.length : 0;
  const windowMs = Math.max(1, ev.closeAt - ev.startedAt);
  const windowUsed = Math.min(1, Math.max(0, (now - ev.startedAt) / windowMs));
  const minutesToClose = ev.closed ? 0 : Math.max(0, Math.round((ev.closeAt - now) / MIN));

  const silent = noReply.filter((g) => g.lastReply === null);
  const silentVips = silent.filter((g) => g.vip).map(ref);
  const awaitingClarification = ev.guests
    .filter((g) => g.lastReply === 'UNCLEAR' && !g.finalNotAttending && g.status === 'NO_REPLY')
    .map(ref);
  const remindersExhausted = silent
    .filter((g) => g.reminders >= config.maxReminders && g.nextReminderAt === null)
    .map(ref);

  const diet: Record<string, number> = {};
  for (const g of attending) for (const d of g.diet) diet[d] = (diet[d] ?? 0) + 1;

  const actions: Action[] = [];
  const add = (severity: Severity, title: string, detail: string, guests: GuestRef[] = []) =>
    actions.push({ severity, eventId: ev.id, title, detail, guestIds: guests.map((g) => g.id) });

  if (!ev.closed) {
    if (silentVips.length) {
      add(
        windowUsed > 0.5 ? 'high' : 'medium',
        `${silentVips.length} VIP${silentVips.length > 1 ? 's have' : ' has'} not replied`,
        `${list(silentVips)}. A VIP with no reply at close is left out of the headcount and escalated. Consider a personal call.`,
        silentVips,
      );
    }
    if (seatsAsked > ev.capacity) {
      add(
        'high',
        `Over capacity by ${seatsAsked - ev.capacity} seat${seatsAsked - ev.capacity > 1 ? 's' : ''}`,
        `Confirmed parties ask for ${seatsAsked} seats against ${ev.capacity}. Late repliers will be waitlisted; VIPs are seated first.`,
      );
    } else if (seatsConfirmed >= ev.capacity * 0.9) {
      add('medium', 'Nearly full', `${seatsConfirmed} of ${ev.capacity} seats are taken.`);
    }
    if (awaitingClarification.length) {
      add(
        'medium',
        `${awaitingClarification.length} unclear repl${awaitingClarification.length > 1 ? 'ies' : 'y'}`,
        `${list(awaitingClarification)} got a clarifying email. Another unclear answer counts them as not attending.`,
        awaitingClarification,
      );
    }
    if (remindersExhausted.length) {
      add(
        'low',
        `${remindersExhausted.length} guest${remindersExhausted.length > 1 ? 's' : ''} out of reminders`,
        `${list(remindersExhausted)} got both reminders and stayed silent. No more emails will go out automatically.`,
        remindersExhausted,
      );
    }
    if (windowUsed > 0.75 && responseRate < 0.5) {
      add(
        'high',
        'Low response rate near close',
        `Only ${Math.round(responseRate * 100)}% have answered with ${minutesToClose} min left.`,
      );
    }
  } else if (ev.headcount?.escalations.length) {
    add(
      'high',
      `${ev.headcount.escalations.length} VIP escalation${ev.headcount.escalations.length > 1 ? 's' : ''}`,
      `${ev.headcount.escalations.join(', ')} never replied and are not in the final headcount of ${ev.headcount.total}.`,
    );
  }

  const severityRank: Record<Severity, number> = { high: 0, medium: 1, low: 2 };
  actions.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);

  let health: Health = 'on-track';
  if (ev.closed) health = 'closed';
  else if (actions.some((a) => a.severity === 'high')) health = 'at-risk';
  else if (actions.some((a) => a.severity === 'medium')) health = 'watch';

  return {
    eventId: ev.id,
    name: ev.name,
    closed: ev.closed,
    timeMode: ev.timeMode,
    health,
    guests: ev.guests.length,
    counts: {
      attending: attending.length,
      declined: declined.length,
      waitlisted: waitlisted.length,
      noReply: noReply.length,
    },
    responseRate,
    seatsConfirmed,
    capacity: ev.capacity,
    fill: ev.capacity ? seatsConfirmed / ev.capacity : 0,
    overCapacityBy: Math.max(0, seatsAsked - ev.capacity),
    minutesToClose,
    windowUsed,
    silentVips,
    awaitingClarification,
    remindersExhausted,
    diet,
    actions,
    forecast: forecastEvent(ev),
  };
}


export interface PortfolioInsights {
  events: EventInsights[];
  totals: {
    events: number;
    open: number;
    atRisk: number;
    guests: number;
    responded: number;
    seatsConfirmed: number;
    capacity: number;
  };
  actions: Action[];
}

export function portfolioInsights(list: EventRecord[]): PortfolioInsights {
  const events = list.map(eventInsights);
  const open = events.filter((e) => !e.closed);
  const severityRank: Record<Severity, number> = { high: 0, medium: 1, low: 2 };
  return {
    events,
    totals: {
      events: events.length,
      open: open.length,
      atRisk: events.filter((e) => e.health === 'at-risk').length,
      guests: events.reduce((n, e) => n + e.guests, 0),
      responded: events.reduce((n, e) => n + e.counts.attending + e.counts.declined + e.counts.waitlisted, 0),
      seatsConfirmed: open.reduce((n, e) => n + e.seatsConfirmed, 0),
      capacity: open.reduce((n, e) => n + e.capacity, 0),
    },
    actions: events.flatMap((e) => e.actions).sort((a, b) => severityRank[a.severity] - severityRank[b.severity]),
  };
}

/** The plain-text daily digest the host receives for an open event. */
export function formatDigest(i: EventInsights): string {
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const lines = [
    `${i.name} (${i.eventId}): ${i.health === 'at-risk' ? 'needs attention' : i.health === 'watch' ? 'worth a look' : 'on track'}`,
    '',
    `Replies: ${pct(i.responseRate)} answered (${i.counts.attending} attending, ${i.counts.declined} declined, ${i.counts.noReply} waiting)`,
    `Seats: ${i.seatsConfirmed} of ${i.capacity} confirmed (${pct(i.fill)})`,
    `Window: closes in ${i.minutesToClose} min`,
    i.forecast.final ? '' : `Forecast: about ${i.forecast.expected} seats at close (90% range ${i.forecast.low} to ${i.forecast.high})`,
    '',
  ];
  if (i.actions.length) {
    lines.push('What needs you:');
    for (const a of i.actions) lines.push(`- [${a.severity.toUpperCase()}] ${a.title}. ${a.detail}`);
  } else {
    lines.push('Nothing needs you today.');
  }
  const diet = Object.entries(i.diet);
  if (diet.length) {
    lines.push('', 'Dietary needs so far: ' + diet.map(([k, n]) => `${k} ${n}`).join(', '));
  }
  lines.push('', 'This digest is sent once a day while the RSVP window is open.', '');
  return lines.join('\n');
}
