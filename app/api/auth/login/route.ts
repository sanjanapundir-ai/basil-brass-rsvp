import { NextResponse } from 'next/server';
import { authenticate, clearFailures, countUsers, createUser, recentFailures, recordFailure } from '@/lib/accounts';
import { audit } from '@/lib/audit';
import { createSessionToken, passwordMatches, safeNextPath, SESSION_COOKIE, SESSION_TTL_SECONDS, signInConfigured } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_PER_ACCOUNT = 5; // failed tries per email and address, per 15 minutes
const MAX_PER_ADDRESS = 20; // failed tries from one address, per 15 minutes

/**
 * Handles the sign-in form. With no accounts yet, the first sign-in with HOST_PASSWORD creates the
 * owner account for that email. Failed attempts are limited per account and per address.
 */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const next = safeNextPath(String(form?.get('next') ?? '/'));
  const email = String(form?.get('email') ?? '').trim().toLowerCase();
  const password = String(form?.get('password') ?? '');
  const back = (error: string) => {
    const url = new URL('/login', request.url);
    url.searchParams.set('error', error);
    url.searchParams.set('next', next);
    if (email) url.searchParams.set('email', email);
    return NextResponse.redirect(url, 303);
  };

  if (!signInConfigured()) return back('not-configured');
  if (!EMAIL_RE.test(email) || !password) return back('missing');

  const ip = (request.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim();
  const accountKey = `acct:${email}:${ip}`;
  const addressKey = `addr:${ip}`;
  if ((await recentFailures(accountKey)) >= MAX_PER_ACCOUNT || (await recentFailures(addressKey)) >= MAX_PER_ADDRESS) {
    return back('locked');
  }

  let user = await authenticate(email, password);
  if (!user && (await countUsers()) === 0 && passwordMatches(password)) {
    const local = email.split('@')[0].split(/[._-]/)[0];
    user = await createUser({ email, name: local.charAt(0).toUpperCase() + local.slice(1), role: 'owner', password });
    await audit(email, 'account.owner-created');
  }

  if (!user) {
    await recordFailure([accountKey, addressKey]);
    await new Promise((resolve) => setTimeout(resolve, 600));
    return back('wrong-password');
  }

  await clearFailures(accountKey);
  await audit(user.email, 'session.signed-in');
  const res = NextResponse.redirect(new URL(next, request.url), 303);
  res.cookies.set(SESSION_COOKIE, await createSessionToken(user.id), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
  return res;
}
