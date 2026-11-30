/**
 * Host sign-in and secret checks. Runs in both the Edge runtime (middleware) and Node (route handlers),
 * so it uses only Web Crypto and plain string work.
 *
 * The host signs in with HOST_PASSWORD. A successful sign-in sets an HttpOnly cookie holding
 * "<expiry>.<signature>", where the signature is an HMAC-SHA256 of the expiry keyed by SESSION_SECRET.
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

/** The signing key. Sign-in is disabled (fails closed) when either variable is missing or the secret is short. */
function signingSecret(): string | null {
  const secret = process.env.SESSION_SECRET;
  if (!process.env.HOST_PASSWORD || !secret || secret.length < 32) return null;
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

/** Makes a session token that expires `ttlSeconds` from `now` (milliseconds). */
export async function createSessionToken(now = Date.now(), ttlSeconds = SESSION_TTL_SECONDS): Promise<string> {
  const secret = signingSecret();
  if (!secret) throw new Error('Sign-in is not configured: set HOST_PASSWORD and SESSION_SECRET (32+ characters).');
  const expires = Math.floor(now / 1000) + ttlSeconds;
  return `${expires}.${await hmacHex(secret, `host-session:${expires}`)}`;
}

/** True when the token was signed with the current SESSION_SECRET and has not expired. */
export async function verifySessionToken(token: string | null | undefined, now = Date.now()): Promise<boolean> {
  const secret = signingSecret();
  if (!secret || !token) return false;
  const match = /^(\d{1,12})\.([0-9a-f]{64})$/.exec(token);
  if (!match) return false;
  const expires = Number(match[1]);
  if (expires * 1000 <= now) return false;
  return secretsMatch(match[2], await hmacHex(secret, `host-session:${expires}`));
}

export function passwordMatches(provided: string | null | undefined): boolean {
  return secretsMatch(provided, process.env.HOST_PASSWORD);
}

/** Keeps a post-sign-in redirect on this site: a single leading slash, no scheme, no "//host". */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '/';
  return next;
}
