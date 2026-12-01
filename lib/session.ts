import { secretsMatch } from './auth';

/**
 * There is no sign-in: everyone using the studio acts as the one studio host.
 * The audit log records these actions as "host" (or "api-key" for scripts that send API_KEY).
 */
export interface Host { id: string; name: string; email: string; role: 'owner' }

const HOST: Host = { id: 'host', name: 'Studio host', email: 'host', role: 'owner' };

export async function currentUser(): Promise<Host> {
  return HOST;
}

export async function requireUser(_next = '/'): Promise<Host> {
  return HOST;
}

/** Who is acting, for the audit log. */
export async function actorFor(request: Request): Promise<{ label: string; user: Host }> {
  const auth = request.headers.get('authorization');
  const key = auth && /^Bearer\s+/i.test(auth) ? auth.replace(/^Bearer\s+/i, '') : request.headers.get('x-api-key');
  return { label: secretsMatch(key, process.env.API_KEY) ? 'api-key' : 'host', user: HOST };
}
