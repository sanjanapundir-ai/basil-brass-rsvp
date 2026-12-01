import { NextResponse, type NextRequest } from 'next/server';
import { secretsMatch } from '@/lib/auth';

/**
 * The studio is open: pages and the API need no sign-in.
 *
 * Two machine endpoints still check a secret:
 *  - /api/inbound   : x-inbound-secret: <INBOUND_SECRET>, or a Resend (Svix) signed webhook that the
 *                     route verifies with RESEND_WEBHOOK_SECRET
 *  - /api/cron/*    : checked in the route, Authorization: Bearer <CRON_SECRET>
 *
 * Guests' one-click RSVP links carry a per-guest signature, checked by the RSVP routes.
 */
export const config = { matcher: ['/api/inbound/:path*'] };

export function middleware(req: NextRequest) {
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
