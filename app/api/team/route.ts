import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { TEAM_COOKIE, teamCodeEnabled, teamToken } from '@/lib/team';

/** Unlock: checks the team code and keeps a 30-day cookie. DELETE locks this browser again. */
export async function POST(request: Request) {
  if (!teamCodeEnabled()) return NextResponse.json({ ok: true, open: true });
  const body = (await request.json().catch(() => ({}))) as { code?: unknown };
  const code = typeof body.code === 'string' ? body.code.trim() : '';
  const expected = process.env.STUDIO_PASSCODE ?? '';
  const ok = code.length === expected.length && (await teamToken(code)) === (await teamToken(expected));
  if (!ok) {
    // Slow down guessing.
    await new Promise((r) => setTimeout(r, 800));
    return NextResponse.json({ ok: false, error: 'That team code is not right.' }, { status: 401 });
  }
  (await cookies()).set(TEAM_COOKIE, await teamToken(expected), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  (await cookies()).delete(TEAM_COOKIE);
  return NextResponse.json({ ok: true });
}
