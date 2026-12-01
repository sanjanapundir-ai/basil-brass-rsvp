/**
 * Host sign-in and secret checks. Runs in both the Edge runtime (middleware) and Node (route handlers),
 * so it uses only Web Crypto and plain string work.
 *
 * Hosts sign in with their own email and password (see accounts.ts); the first sign-in uses HOST_PASSWORD
 * and creates the owner. A successful sign-in sets an HttpOnly cookie holding "<userId>.<expiry>.<signature>",
 * where the signature is an HMAC-SHA256 of both, keyed by SESSION_SECRET.
 * Nothing in a request header alone can stand in for that cookie or for API_KEY.
 */

export const SESSION_COOKIE = 'bb_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

/** Compares two secrets without stopping at the first differing character. */
export function secretsMatch(provided: string | null | undefined, expected: string | undefined): boolean {
  if (!expected || !provided) return false;
  if (provided.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= provided.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

/** The signing key. Sign-in is disabled (fails closed) when SESSION_SECRET is missing or short. */
function signingSecret(): string | null {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) return null;
  return secret;
}

export function signInConfigured(): boolean {
  return signingSecret() !== null;
}

async function hmacHex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
  ]);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Makes a session token for a user that expires `ttlSeconds` from `now` (milliseconds). */
export async function createSessionToken(userId: string, now = Date.now(), ttlSeconds = SESSION_TTL_SECONDS): Promise<string> {
  const secret = signingSecret();
  if (!secret) throw new Error('Sign-in is not configured: set SESSION_SECRET (32+ characters).');
  if (!/^[a-z0-9]{1,40}$/.test(userId)) throw new Error('Bad user id.');
  const expires = Math.floor(now / 1000) + ttlSeconds;
  return `${userId}.${expires}.${await hmacHex(secret, `host-session:${userId}:${expires}`)}`;
}

/** The user ID in a token signed with the current SESSION_SECRET that has not expired, or null. */
export async function sessionUserId(token: string | null | undefined, now = Date.now()): Promise<string | null> {
  const secret = signingSecret();
  if (!secret || !token) return null;
  const match = /^([a-z0-9]{1,40})\.(\d{1,12})\.([0-9a-f]{64})$/.exec(token);
  if (!match) return null;
  const expires = Number(match[2]);
  if (expires * 1000 <= now) return null;
  return secretsMatch(match[3], await hmacHex(secret, `host-session:${match[1]}:${expires}`)) ? match[1] : null;
}

export async function verifySessionToken(token: string | null | undefined, now = Date.now()): Promise<boolean> {
  return (await sessionUserId(token, now)) !== null;
}

export function passwordMatches(provided: string | null | undefined): boolean {
  return secretsMatch(provided, process.env.HOST_PASSWORD);
}

/** Keeps a post-sign-in redirect on this site: a single leading slash, no scheme, no "//host". */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '/';
  return next;
}
