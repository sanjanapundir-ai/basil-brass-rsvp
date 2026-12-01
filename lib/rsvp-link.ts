import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * One-click RSVP links. Each guest gets a personal URL signed with RSVP_SECRET (or SESSION_SECRET),
 * so nobody can answer for someone else by guessing IDs.
 */

function secret(): string {
  return process.env.RSVP_SECRET || process.env.SESSION_SECRET || 'local-development-only';
}

export function appUrl(): string {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '');
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return 'http://localhost:3000';
}

export function rsvpSignature(eventId: string, guestId: string): string {
  return createHmac('sha256', secret()).update(`rsvp:${eventId}:${guestId}`).digest('hex').slice(0, 32);
}

export function rsvpUrl(eventId: string, guestId: string): string {
  return `${appUrl()}/r/${encodeURIComponent(eventId)}/${encodeURIComponent(guestId)}/${rsvpSignature(eventId, guestId)}`;
}

export function verifyRsvp(eventId: string, guestId: string, sig: string): boolean {
  const expected = Buffer.from(rsvpSignature(eventId, guestId));
  const given = Buffer.from(String(sig));
  return given.length === expected.length && timingSafeEqual(given, expected);
}
