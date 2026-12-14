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
