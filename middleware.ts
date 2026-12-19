import { NextResponse, type NextRequest } from 'next/server';
import { secretsMatch } from '@/lib/auth';
import { TEAM_COOKIE, hasTeamCode, needsTeamCode } from '@/lib/team';

/**
 * The studio can be read without signing in.
 *
 * When STUDIO_PASSCODE is set, every API call that changes data or sends messages (creating events,
 * replies, updates, announcements, deleting) needs the team code, entered once in Settings.
 *
 * Machine endpoints check their own secret:
 *  - /api/inbound   : x-inbound-secret: <INBOUND_SECRET>, or a Resend (Svix) signed webhook that the
 *                     route verifies with RESEND_WEBHOOK_SECRET
 *  - /api/cron/*    : checked in the route, Authorization: Bearer <CRON_SECRET>
 *
 * Guests' one-click RSVP links carry a per-guest signature, checked by the RSVP routes.
 */
export const config = { matcher: ['/api/:path*'] };

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;

  if (path === '/api/inbound' || path.startsWith('/api/inbound/')) {
    // A signed Resend webhook: the route checks the signature.
    if (req.headers.get('svix-signature') && process.env.RESEND_WEBHOOK_SECRET) return NextResponse.next();
    if (!process.env.INBOUND_SECRET) {
      return NextResponse.json({ ok: false, error: 'Inbound email is not configured (INBOUND_SECRET is not set).' }, { status: 503 });
    }
    if (!secretsMatch(req.headers.get('x-inbound-secret'), process.env.INBOUND_SECRET)) {
      return NextResponse.json({ ok: false, error: 'Missing or wrong x-inbound-secret header.' }, { status: 401 });
    }
    return NextResponse.next();
  }

  if (needsTeamCode(req.method, path) && !(await hasTeamCode(req.headers, req.cookies.get(TEAM_COOKIE)?.value))) {
    return NextResponse.json(
      { ok: false, code: 'team_code', error: 'Enter the team code first: open Settings → Team code. Viewing works without it.' },
      { status: 401 },
    );
  }
  return NextResponse.next();
}
