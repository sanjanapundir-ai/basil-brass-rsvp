import { afterEach, describe, expect, it, vi } from 'vitest';

/** EMAIL_MODE=smtp without its Gmail login must keep simulating, never fail every email. */
const KEYS = ['EMAIL_MODE', 'SMTP_USER', 'SMTP_PASS'];
afterEach(() => {
  for (const k of KEYS) delete process.env[k];
  vi.resetModules();
});

describe('email mode', () => {
  it('falls back to simulated when SMTP_USER or SMTP_PASS is missing', async () => {
    process.env.EMAIL_MODE = 'smtp';
    vi.resetModules();
    const { config } = await import('../lib/config');
    expect(config.emailMode).toBe('simulated');
    expect(config.emailSetupPending).toBe(true);
  });

  it('uses Gmail once both are set', async () => {
    Object.assign(process.env, { EMAIL_MODE: 'smtp', SMTP_USER: 'studio@gmail.com', SMTP_PASS: 'abcd efgh ijkl mnop' });
    vi.resetModules();
    const { config } = await import('../lib/config');
    expect(config.emailMode).toBe('smtp');
    expect(config.emailSetupPending).toBe(false);
  });
});

describe('daily email limit', () => {
  it('holds back emails beyond the limit and marks them failed with the reason', async () => {
    Object.assign(process.env, { EMAIL_MODE: 'resend', RESEND_API_KEY: 're_test', EMAIL_DAILY_LIMIT: '3' });
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"data":[]}', { status: 200 })));
    vi.resetModules();
    const { validateRoster } = await import('../lib/roster');
    const { createEvent } = await import('../lib/engine');
    const { outbox } = await import('../lib/store');
    const { makeWorkbook } = await import('./helpers');
    const rows = [1, 2, 3, 4, 5].map((i) => [`G${i}`, `Guest ${i}`, `g${i}@example.com`, 'No']);
    const r = validateRoster(makeWorkbook(rows, { id: 'EV-CAP' }));
    if (!r.ok) throw new Error(r.errors.join('; '));
    await createEvent(r.roster, 'manual');
    const mine = outbox.filter((m) => m.eventId === 'EV-CAP');
    expect(mine.filter((m) => m.delivered === 'sent')).toHaveLength(3);
    const held = mine.filter((m) => m.delivered === 'failed');
    expect(held).toHaveLength(2);
    expect(held[0].error).toMatch(/Daily email limit reached \(3/);
    vi.unstubAllGlobals();
    for (const k of ['RESEND_API_KEY', 'EMAIL_DAILY_LIMIT']) delete process.env[k];
  });
});
