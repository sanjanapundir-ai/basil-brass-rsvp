import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/** Public liveness check for uptime monitors. Reveals no event data or configuration. */
export function GET() {
  return NextResponse.json({
    ok: true,
    commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'local',
    time: new Date().toISOString(),
  });
}
