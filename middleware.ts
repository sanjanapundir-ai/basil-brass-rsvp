import { NextResponse, type NextRequest } from 'next/server';

/**
 * Access control for the API.
 *
 *  - /api/inbound  : must send the header  x-inbound-secret: <INBOUND_SECRET>
 *  - /api/cron/*   : checked in the route, Authorization: Bearer <CRON_SECRET>
 *  - everything else under /api:
 *      * requests from this site's own pages (the browser sends Sec-Fetch-Site: same-origin), or
 *      * requests carrying the key  Authorization: Bearer <API_KEY>  or  X-API-Key: <API_KEY>
 *
 * Fails closed: if API_KEY is not set, outside requests are refused rather than allowed.
 */
export const config = { matcher: '/api/:path*' };

function secretsMatch(provided: string | null, expected: string | undefined): boolean {
  if (!expected || !provided) return false;
  if (provided.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= provided.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

function unauthorised(message: string, status = 401) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

export function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;

  if (path.startsWith('/api/cron')) return NextResponse.next();

  if (path.startsWith('/api/inbound')) {
    if (!process.env.INBOUND_SECRET) {
      return unauthorised('Inbound email is not configured (INBOUND_SECRET is not set).', 503);
    }
    if (!secretsMatch(req.headers.get('x-inbound-secret'), process.env.INBOUND_SECRET)) {
      return unauthorised('Missing or wrong x-inbound-secret header.');
    }
    return NextResponse.next();
  }

  // The site's own pages may call the API without a key.
  if (req.headers.get('sec-fetch-site') === 'same-origin') return NextResponse.next();

  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    return unauthorised('The API is locked: set API_KEY on the server to allow outside access.', 503);
  }
  const bearer = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? null;
  const provided = bearer ?? req.headers.get('x-api-key');
  if (!secretsMatch(provided, apiKey)) {
    return unauthorised('Missing or wrong API key. Send Authorization: Bearer <key> or X-API-Key: <key>.');
  }
  return NextResponse.next();
}
