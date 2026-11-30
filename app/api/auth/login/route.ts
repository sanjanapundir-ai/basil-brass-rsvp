import { NextResponse } from 'next/server';
import {
  createSessionToken,
  passwordMatches,
  safeNextPath,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  signInConfigured,
} from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Handles the sign-in form. Redirects back to /login with an error code, or on to `next` with a session cookie. */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const next = safeNextPath(String(form?.get('next') ?? '/'));
  const back = (error: string) => {
    const url = new URL('/login', request.url);
    url.searchParams.set('error', error);
    url.searchParams.set('next', next);
    return NextResponse.redirect(url, 303);
  };

  if (!signInConfigured()) return back('not-configured');

  if (!passwordMatches(String(form?.get('password') ?? ''))) {
    // Slow down guessing. Use a long HOST_PASSWORD; this is not a substitute for one.
    await new Promise((resolve) => setTimeout(resolve, 750));
    return back('wrong-password');
  }

  const res = NextResponse.redirect(new URL(next, request.url), 303);
  res.cookies.set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
  return res;
}
