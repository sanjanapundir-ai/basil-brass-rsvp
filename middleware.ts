import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, secretsMatch, verifySessionToken } from '@/lib/auth';

/**
 * Access control for the whole site.
 *
 *  - /login and /api/auth/login : open, so the host can sign in.
 *  - /api/cron/*                : checked in the route, Authorization: Bearer <CRON_SECRET> (required).
 *  - /r/... and /api/rsvp/...    : guests' one-click RSVP pages. Open, but each link carries a per-guest
 *                                 signature the route checks (lib/rsvp-link.ts).
 *  - /api/inbound               : x-inbound-secret: <INBOUND_SECRET>, or a Resend (Svix) signed webhook that
 *                                 the route verifies with RESEND_WEBHOOK_SECRET.
 *  - every page                 : needs the host's signed session cookie, otherwise redirects to /login.
 *  - everything else under /api : the session cookie, or  Authorization: Bearer <API_KEY>  or  X-API-Key: <API_KEY>
 *
 * Every check fails closed: an unset secret refuses access rather than granting it.
 * Request headers such as Sec-Fetch-Site are never trusted to grant access; a script can set any header.
 */
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };

const PUBLIC_PATHS = new Set(['/login', '/api/auth/login', '/api/health', '/demo', '/demo.mp4', '/design']);
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function deny(message: string, status = 401) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

function apiKeyFrom(req: NextRequest): string | null {
  const auth = req.headers.get('authorization');
  const bearer = auth && /^Bearer\s+/i.test(auth) ? auth.replace(/^Bearer\s+/i, '') : null;
  return bearer ?? req.headers.get('x-api-key');
}

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const isApi = path === '/api' || path.startsWith('/api/');

  if (PUBLIC_PATHS.has(path)) return NextResponse.next();
  if (path.startsWith('/r/') || path.startsWith('/api/rsvp/')) return NextResponse.next();
  if (path.startsWith('/api/cron/')) return NextResponse.next();

  if (path.startsWith('/api/inbound')) {
    // A signed Resend webhook: the route checks the signature.
    if (req.headers.get('svix-signature') && process.env.RESEND_WEBHOOK_SECRET) return NextResponse.next();
    if (!process.env.INBOUND_SECRET) {
      return deny('Inbound email is not configured (INBOUND_SECRET is not set).', 503);
    }
    if (!secretsMatch(req.headers.get('x-inbound-secret'), process.env.INBOUND_SECRET)) {
      return deny('Missing or wrong x-inbound-secret header.');
    }
    return NextResponse.next();
  }

  if (await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    // The cookie is SameSite=Lax. As a second guard against cross-site form posts, refuse a
    // state-changing request that the browser itself reports as coming from another site.
    const site = req.headers.get('sec-fetch-site');
    if (isApi && !SAFE_METHODS.has(req.method) && site && site !== 'same-origin' && site !== 'none') {
      return deny('Cross-site requests are not allowed.', 403);
    }
    return NextResponse.next();
  }

  if (isApi) {
    if (secretsMatch(apiKeyFrom(req), process.env.API_KEY)) return NextResponse.next();
    return deny('Sign in, or send Authorization: Bearer <API_KEY> or X-API-Key: <API_KEY>.');
  }

  const login = new URL('/login', req.url);
  login.searchParams.set('next', path + req.nextUrl.search);
  return NextResponse.redirect(login);
}
