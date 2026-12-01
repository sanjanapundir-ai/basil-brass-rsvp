import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as cronTick } from '../app/api/cron/tick/route';
import { secretsMatch } from '../lib/auth';
import { actorFor } from '../lib/session';
import { config, middleware } from '../middleware';

const BASE = 'https://rsvp.example.com';
const req = (path: string, headers: Record<string, string> = {}) =>
  new NextRequest(new URL(path, BASE), { method: 'POST', headers: new Headers(headers) });
const passedThrough = (res: Response) => res.headers.get('x-middleware-next') === '1';

beforeEach(() => {
  vi.stubEnv('INBOUND_SECRET', 'test-inbound');
  vi.stubEnv('CRON_SECRET', 'test-cron');
  vi.stubEnv('API_KEY', 'test-api-key');
});
afterEach(() => vi.unstubAllEnvs());

describe('open studio', () => {
  it('runs middleware only on the inbound email webhook', () => {
    expect(config.matcher).toEqual(['/api/inbound/:path*']);
  });

  it('acts as the studio host, or as api-key for scripts', async () => {
    expect((await actorFor(new Request(BASE))).label).toBe('host');
    expect((await actorFor(new Request(BASE, { headers: { 'x-api-key': 'test-api-key' } }))).label).toBe('api-key');
    expect((await actorFor(new Request(BASE, { headers: { 'x-api-key': 'wrong' } }))).label).toBe('host');
  });
});

describe('inbound email webhook', () => {
  it('requires the inbound secret', () => {
    expect(middleware(req('/api/inbound')).status).toBe(401);
    expect(middleware(req('/api/inbound', { 'x-inbound-secret': 'nope' })).status).toBe(401);
    expect(passedThrough(middleware(req('/api/inbound', { 'x-inbound-secret': 'test-inbound' })))).toBe(true);
  });

  it('is closed when no secret is configured', () => {
    vi.stubEnv('INBOUND_SECRET', '');
    expect(middleware(req('/api/inbound', { 'x-inbound-secret': '' })).status).toBe(503);
  });

  it('passes signed Resend webhooks to the route, which checks the signature', () => {
    vi.stubEnv('RESEND_WEBHOOK_SECRET', 'whsec_dGVzdA==');
    expect(passedThrough(middleware(req('/api/inbound', { 'svix-signature': 'v1,abc' })))).toBe(true);
  });
});

describe('cron', () => {
  it('refuses when CRON_SECRET is unset', async () => {
    vi.stubEnv('CRON_SECRET', '');
    expect((await cronTick(new Request(`${BASE}/api/cron/tick`))).status).toBe(503);
  });

  it('requires the cron secret when set', async () => {
    expect((await cronTick(new Request(`${BASE}/api/cron/tick`))).status).toBe(401);
    const ok = new Request(`${BASE}/api/cron/tick`, { headers: { authorization: 'Bearer test-cron' } });
    expect((await cronTick(ok)).status).toBe(200);
  });
});

describe('secretsMatch', () => {
  it('matches only identical, non-empty secrets', () => {
    expect(secretsMatch('abc', 'abc')).toBe(true);
    expect(secretsMatch('abd', 'abc')).toBe(false);
    expect(secretsMatch('ab', 'abc')).toBe(false);
    expect(secretsMatch('', '')).toBe(false);
    expect(secretsMatch(null, 'abc')).toBe(false);
    expect(secretsMatch('abc', undefined)).toBe(false);
  });
});
