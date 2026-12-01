import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as cronTick } from '../app/api/cron/tick/route';
import { createSessionToken, safeNextPath, SESSION_COOKIE, verifySessionToken } from '../lib/auth';
import { middleware } from '../middleware';

const BASE = 'https://rsvp.example.com';

function req(path: string, init: { method?: string; headers?: Record<string, string>; cookie?: string } = {}) {
  const headers = new Headers(init.headers);
  if (init.cookie) headers.set('cookie', `${SESSION_COOKIE}=${init.cookie}`);
  return new NextRequest(new URL(path, BASE), { method: init.method ?? 'GET', headers });
}

/** NextResponse.next() carries this header; denials and redirects do not. */
const passedThrough = (res: Response) => res.headers.get('x-middleware-next') === '1';

beforeEach(() => {
  vi.stubEnv('HOST_PASSWORD', 'correct horse battery staple');
  vi.stubEnv('SESSION_SECRET', 's'.repeat(40));
  vi.stubEnv('API_KEY', 'test-api-key');
  vi.stubEnv('INBOUND_SECRET', 'test-inbound');
  vi.stubEnv('CRON_SECRET', 'test-cron');
});
afterEach(() => vi.unstubAllEnvs());

describe('API access', () => {
  it('refuses a request that only claims to be same-origin', async () => {
    const res = await middleware(req('/api/events', { headers: { 'sec-fetch-site': 'same-origin' } }));
    expect(res.status).toBe(401);
  });

  it('refuses a spoofed same-origin POST too', async () => {
    const res = await middleware(
      req('/api/events/EV-01/replies', { method: 'POST', headers: { 'sec-fetch-site': 'same-origin' } }),
    );
    expect(res.status).toBe(401);
  });

  it('accepts the API key as a Bearer token or X-API-Key', async () => {
    expect(passedThrough(await middleware(req('/api/events', { headers: { authorization: 'Bearer test-api-key' } })))).toBe(true);
    expect(passedThrough(await middleware(req('/api/events', { headers: { 'x-api-key': 'test-api-key' } })))).toBe(true);
  });

  it('refuses a wrong API key', async () => {
    expect((await middleware(req('/api/events', { headers: { 'x-api-key': 'nope' } }))).status).toBe(401);
  });

  it('refuses everyone when API_KEY is unset and there is no session', async () => {
    vi.stubEnv('API_KEY', '');
    expect((await middleware(req('/api/events', { headers: { 'x-api-key': '' } }))).status).toBe(401);
  });

  it('accepts a signed-in host', async () => {
    const cookie = await createSessionToken('u1');
    expect(passedThrough(await middleware(req('/api/events', { cookie })))).toBe(true);
    const post = req('/api/events', { method: 'POST', cookie, headers: { 'sec-fetch-site': 'same-origin' } });
    expect(passedThrough(await middleware(post))).toBe(true);
  });

  it('refuses a cross-site POST even with a session cookie', async () => {
    const cookie = await createSessionToken('u1');
    const res = await middleware(req('/api/events', { method: 'POST', cookie, headers: { 'sec-fetch-site': 'cross-site' } }));
    expect(res.status).toBe(403);
  });
});

describe('pages', () => {
  it('sends a visitor without a session to sign in', async () => {
    const res = await middleware(req('/events/EV-01?tab=outbox'));
    expect(res.status).toBe(307);
    const to = new URL(res.headers.get('location')!);
    expect(to.pathname).toBe('/login');
    expect(to.searchParams.get('next')).toBe('/events/EV-01?tab=outbox');
  });

  it('ignores a spoofed same-origin header on pages', async () => {
    const res = await middleware(req('/', { headers: { 'sec-fetch-site': 'same-origin' } }));
    expect(res.status).toBe(307);
  });

  it('leaves only the health check and demo public', async () => {
    expect(passedThrough(await middleware(req('/api/health')))).toBe(true);
    expect(passedThrough(await middleware(req('/demo')))).toBe(true);
    expect(passedThrough(await middleware(req('/demo.mp4')))).toBe(true);
    expect((await middleware(req('/demo/../ops'))).status).toBe(307);
    expect((await middleware(req('/api/insights'))).status).toBe(401);
    expect((await middleware(req('/api/agent', { method: 'POST' }))).status).toBe(401);
    expect((await middleware(req('/ops'))).status).toBe(307);
  });

  it('lets the sign-in page through', async () => {
    expect(passedThrough(await middleware(req('/login')))).toBe(true);
    expect(passedThrough(await middleware(req('/api/auth/login', { method: 'POST' })))).toBe(true);
  });
});

describe('session tokens', () => {
  it('rejects tampered, expired, and re-keyed tokens', async () => {
    const token = await createSessionToken('u1');
    expect(await verifySessionToken(token)).toBe(true);

    const [uid, exp, sig] = token.split('.');
    expect(await verifySessionToken(`${uid}.${Number(exp) + 3600}.${sig}`)).toBe(false);
    expect(await verifySessionToken(`u2.${exp}.${sig}`)).toBe(false);
    expect(await verifySessionToken(`${uid}.${exp}.${'0'.repeat(64)}`)).toBe(false);
    expect(await verifySessionToken(token, (Number(exp) + 1) * 1000)).toBe(false);

    vi.stubEnv('SESSION_SECRET', 't'.repeat(40));
    expect(await verifySessionToken(token)).toBe(false);
  });

  it('turns sign-in off when SESSION_SECRET is missing or short', async () => {
    const token = await createSessionToken('u1');
    vi.stubEnv('SESSION_SECRET', 'short');
    expect(await verifySessionToken(token)).toBe(false);
    await expect(createSessionToken('u1')).rejects.toThrow();
  });

  it('keeps the post-sign-in redirect on this site', () => {
    expect(safeNextPath('/events/EV-01')).toBe('/events/EV-01');
    expect(safeNextPath('//evil.example')).toBe('/');
    expect(safeNextPath('/\\evil.example')).toBe('/');
    expect(safeNextPath('https://evil.example')).toBe('/');
    expect(safeNextPath(undefined)).toBe('/');
  });
});

describe('inbound and cron', () => {
  it('still requires the inbound secret', async () => {
    expect((await middleware(req('/api/inbound', { method: 'POST' }))).status).toBe(401);
    const ok = req('/api/inbound', { method: 'POST', headers: { 'x-inbound-secret': 'test-inbound' } });
    expect(passedThrough(await middleware(ok))).toBe(true);
  });

  it('refuses cron when CRON_SECRET is unset', async () => {
    vi.stubEnv('CRON_SECRET', '');
    expect((await cronTick(new Request(`${BASE}/api/cron/tick`))).status).toBe(503);
  });

  it('requires the cron secret when set', async () => {
    expect((await cronTick(new Request(`${BASE}/api/cron/tick`))).status).toBe(401);
    const ok = new Request(`${BASE}/api/cron/tick`, { headers: { authorization: 'Bearer test-cron' } });
    expect((await cronTick(ok)).status).toBe(200);
  });
});
