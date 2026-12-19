/**
 * Team code: when STUDIO_PASSCODE is set, anything that changes data or sends messages needs it.
 * Reading the studio stays open, and guests' signed RSVP links always work.
 *
 * The browser keeps a cookie holding a hash of the code (never the code itself) once someone enters
 * it in Settings. Scripts can send the code in an x-team-code header, or API_KEY as before.
 * Runs in middleware (edge) and in routes, so it only uses Web Crypto.
 */
export const TEAM_COOKIE = 'bb_team';

export function teamCodeEnabled(): boolean {
  return Boolean(process.env.STUDIO_PASSCODE);
}

export async function teamToken(code: string): Promise<string> {
  const data = new TextEncoder().encode(`basil-brass-team:${code}`);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
}

function same(a: string | null | undefined, b: string | undefined): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Paths that keep their own protection or must stay open (guests, machines, unlocking itself). */
const OPEN_PREFIXES = ['/api/rsvp', '/api/inbound', '/api/cron', '/api/team', '/api/health'];

export function needsTeamCode(method: string, path: string): boolean {
  if (!teamCodeEnabled()) return false;
  if (['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase())) return false;
  if (!path.startsWith('/api/')) return false;
  return !OPEN_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
}

/** True when the request carries the team code (cookie, x-team-code header, or API_KEY). */
export async function hasTeamCode(headers: Headers, cookie: string | undefined): Promise<boolean> {
  const code = process.env.STUDIO_PASSCODE;
  if (!code) return true;
  if (same(headers.get('x-team-code'), code)) return true;
  const auth = headers.get('authorization');
  const key = auth && /^Bearer\s+/i.test(auth) ? auth.replace(/^Bearer\s+/i, '') : headers.get('x-api-key');
  if (process.env.API_KEY && same(key, process.env.API_KEY)) return true;
  return same(cookie, await teamToken(code));
}
