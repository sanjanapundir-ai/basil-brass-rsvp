/**
 * The studio is open: there is no sign-in. The only secrets left guard machine-to-machine
 * endpoints (the inbound email webhook and the daily cron), and guests' RSVP links are signed
 * (see rsvp-link.ts).
 */

/** Compares two secrets without stopping at the first differing character. */
export function secretsMatch(provided: string | null | undefined, expected: string | undefined): boolean {
  if (!expected || !provided) return false;
  if (provided.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= provided.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}
