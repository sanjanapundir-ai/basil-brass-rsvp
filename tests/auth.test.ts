import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as cronTick } from '../app/api/cron/tick/route';
import { secretsMatch } from '../lib/auth';
import { actorFor } from '../lib/session';
import { config, proxy as middleware } from '../proxy';
import { TEAM_COOKIE, teamToken } from '../lib/team';

const BASE = 'https://rsvp.example.com';
const req = (path: string, headers: Record<string, string> = {}, method = 'POST') =>
  new NextRequest(new URL(path, BASE), { method, headers: new Headers(headers) });
const passedThrough = (res: Response) => res.headers.get('x-middleware-next') === '1';

beforeEach(() => {
  vi.stubEnv('INBOUND_SECRET', 'test-inbound');
  vi.stubEnv('CRON_SECRET', 'test-cron');
  vi.stubEnv('API_KEY', 'test-api-key');
});
afterEach(() => vi.unstubAllEnvs());

describe('open studio', () => {
  it('runs middleware on the API only', () => {
    expect(config.matcher).toEqual(['/api/:path*']);
  });

  it('lets everything through when no team code is set', async () => {
    expect(passedThrough(await middleware(req('/api/events')))).toBe(true);
    expect(passedThrough(await middleware(req('/api/events/EV-01', {}, 'DELETE')))).toBe(true);
  });

  it('acts as the studio host, or as api-key for scripts', async () => {
    expect((await actorFor(new Request(BASE))).label).toBe('host');
    expect((await actorFor(new Request(BASE, { headers: { 'x-api-key': 'test-api-key' } }))).label).toBe('api-key');
    expect((await actorFor(new Request(BASE, { headers: { 'x-api-key': 'wrong' } }))).label).toBe('host');
  });
});

describe('inbound email webhook', () => {
  it('requires the inbound secret', async () => {
    expect((await middleware(req('/api/inbound'))).status).toBe(401);
    expect((await middleware(req('/api/inbound', { 'x-inbound-secret': 'nope' }))).status).toBe(401);
    expect(passedThrough(await middleware(req('/api/inbound', { 'x-inbound-secret': 'test-inbound' })))).toBe(true);
  });

  it('is closed when no secret is configured', async () => {
    vi.stubEnv('INBOUND_SECRET', '');
    expect((await middleware(req('/api/inbound', { 'x-inbound-secret': '' }))).status).toBe(503);
  });

  it('passes signed Resend webhooks to the route, which checks the signature', async () => {
    vi.stubEnv('RESEND_WEBHOOK_SECRET', 'whsec_dGVzdA==');
    expect(passedThrough(await middleware(req('/api/inbound', { 'svix-signature': 'v1,abc' })))).toBe(true);
  });
});

describe('team code', () => {
  beforeEach(() => vi.stubEnv('STUDIO_PASSCODE', 'brass-2026'));

  it('blocks changes and sends without the code, but not viewing', async () => {
    const blocked = await middleware(req('/api/events'));
    expect(blocked.status).toBe(401);
    expect((await blocked.json()).code).toBe('team_code');
    expect((await middleware(req('/api/events/EV-01', {}, 'DELETE'))).status).toBe(401);
    expect((await middleware(req('/api/events/EV-01/announce'))).status).toBe(401);
    expect((await middleware(req('/api/agent'))).status).toBe(401);
    expect(passedThrough(await middleware(req('/api/events', {}, 'GET')))).toBe(true);
  });

  it('keeps guest links, unlocking, cron and health open', async () => {
    for (const p of ['/api/rsvp/EV-01/G001/sig', '/api/team', '/api/cron/tick', '/api/health']) {
      expect(passedThrough(await middleware(req(p)))).toBe(true);
    }
  });

  it('accepts the cookie, the x-team-code header or API_KEY', async () => {
    const cookie = `${TEAM_COOKIE}=${await teamToken('brass-2026')}`;
    expect(passedThrough(await middleware(req('/api/events', { cookie })))).toBe(true);
    expect(passedThrough(await middleware(req('/api/events', { 'x-team-code': 'brass-2026' })))).toBe(true);
    expect(passedThrough(await middleware(req('/api/events', { 'x-api-key': 'test-api-key' })))).toBe(true);
    expect((await middleware(req('/api/events', { 'x-team-code': 'brass-2027' }))).status).toBe(401);
    expect((await middleware(req('/api/events', { cookie: `${TEAM_COOKIE}=forged` }))).status).toBe(401);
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
