import { nowFor, type EventRecord } from './engine';

/**
 * Predicts the final headcount while the RSVP window is open, with a 90% range, so the host can
 * brief the caterer early. Deliberately simple and explainable:
 *
 *  1. How many silent guests will still answer? Replies usually arrive front-loaded, so we assume
 *     the share of eventual replies received by time w (0..1 of the window) is 1 - (1 - w)^2. Early on,
 *     this is blended with a typical 80% final reply rate.
 *  2. Of those, how many say yes? The yes-rate so far, smoothed toward 65% so a handful of
 *     early replies can't swing it.
 *  3. How big is each yes? The average party size so far (1.3 until we know better).
 *
 * Seats are capped at venue capacity, as they will be at close. Silent guests at close count as
 * not attending, which the model already reflects by only counting expected replies.
 */
export interface Forecast {
  final: boolean;
  expected: number;
  low: number;
  high: number;
  /** Seats that would be asked for without the capacity cap. */
  demand: number;
  capacity: number;
  confirmed: number;
  expectedNewReplies: number;
  attendRate: number;
  avgParty: number;
}

const PRIOR_YES = 0.65;
const PRIOR_WEIGHT = 5;
const PRIOR_FINAL_REPLY = 0.8;

export function forecastEvent(ev: EventRecord): Forecast {
  const attending = ev.guests.filter((g) => g.status === 'ATTENDING' || g.status === 'WAITLISTED');
  const confirmed = attending.reduce((n, g) => n + 1 + g.plusOnes, 0);

  if (ev.closed && ev.headcount) {
    const total = ev.headcount.total;
    return { final: true, expected: total, low: total, high: total, demand: confirmed, capacity: ev.capacity, confirmed: total, expectedNewReplies: 0, attendRate: 0, avgParty: 0 };
  }

  const answered = ev.guests.filter((g) => g.status !== 'NO_REPLY');
  const yes = attending.length;
  const attendRate = (yes + PRIOR_YES * PRIOR_WEIGHT) / (answered.length + PRIOR_WEIGHT);
  const avgParty = yes ? confirmed / yes : 1.3;

  const silent = ev.guests.filter((g) => g.status === 'NO_REPLY' && !g.optedOut && !g.finalNotAttending);
  const span = Math.max(1, ev.closeAt - ev.startedAt);
  const w = Math.min(0.98, Math.max(0.02, (nowFor(ev) - ev.startedAt) / span));
  const receivedShare = 1 - (1 - w) ** 2;
  const answeredShare = ev.guests.length ? answered.length / ev.guests.length : 0;
  // Final reply rate implied by replies so far. Early in the window that is mostly guesswork, so it is
  // blended with a typical 80% final reply rate until a good share of the window has passed.
  const implied = answeredShare / receivedShare;
  const trust = Math.min(1, w * 2);
  const finalShare = Math.min(0.97, Math.max(answeredShare, implied * trust + PRIOR_FINAL_REPLY * (1 - trust)));
  const expectedNewReplies = Math.min(silent.length, Math.max(0, (finalShare - answeredShare) * ev.guests.length));

  const newSeats = expectedNewReplies * attendRate * avgParty;
  const demand = confirmed + newSeats;
  // Spread: binomial noise on who says yes, plus uncertainty in how many reply at all.
  const sd = Math.sqrt(expectedNewReplies * attendRate * (1 - attendRate)) * avgParty + 0.25 * newSeats;
  const cap = (x: number) => Math.max(0, Math.min(ev.capacity, Math.round(x)));
  return {
    final: false,
    expected: cap(demand),
    low: cap(Math.max(confirmed, demand - 1.645 * sd)),
    high: cap(demand + 1.645 * sd),
    demand: Math.round(demand),
    capacity: ev.capacity,
    confirmed,
    expectedNewReplies: Math.round(expectedNewReplies),
    attendRate,
    avgParty,
  };
}
