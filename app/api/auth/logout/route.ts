import { NextResponse } from 'next/server';
import { SESSION_COOKIE } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/** Signs the host out by clearing the session cookie. */
export async function POST(request: Request) {
  const res = NextResponse.redirect(new URL('/login', request.url), 303);
  res.cookies.set(SESSION_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
  return res;
}
