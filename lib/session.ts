import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getUser, type User } from './accounts';
import { SESSION_COOKIE, secretsMatch, sessionUserId } from './auth';

/** The signed-in host for this request, or null. A disabled or deleted account counts as signed out. */
export async function currentUser(): Promise<User | null> {
  const id = await sessionUserId(cookies().get(SESSION_COOKIE)?.value);
  if (!id) return null;
  const user = await getUser(id);
  return user && !user.disabled ? user : null;
}

/** For pages: the signed-in host, or a redirect to sign in. */
export async function requireUser(next = '/'): Promise<User> {
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

/** For API routes: who is acting, for the audit log. Middleware has already checked access. */
export async function actorFor(request: Request): Promise<{ label: string; user: User | null }> {
  const user = await currentUser();
  if (user) return { label: user.email, user };
  const auth = request.headers.get('authorization');
  const key = auth && /^Bearer\s+/i.test(auth) ? auth.replace(/^Bearer\s+/i, '') : request.headers.get('x-api-key');
  if (secretsMatch(key, process.env.API_KEY)) return { label: 'api-key', user: null };
  return { label: 'unknown', user: null };
}
