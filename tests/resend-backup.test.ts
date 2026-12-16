import { createServer, type Server, type Socket, type AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { makeWorkbook } from './helpers';

/** Gmail refuses the login (535); each message must then go out through Resend instead. */
let server: Server;
const sockets = new Set<Socket>();
const resendCalls: { from: string; to: string[]; reply_to?: string }[] = [];

beforeAll(async () => {
  server = createServer((socket) => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
    socket.write('220 test-smtp ready\r\n');
    socket.on('data', (chunk) => {
      for (const line of chunk.toString().split('\r\n').filter(Boolean)) {
        const cmd = line.slice(0, 4).toUpperCase();
        if (cmd === 'EHLO') socket.write('250-test-smtp\r\n250 AUTH PLAIN LOGIN\r\n');
        else if (cmd === 'AUTH') socket.write('535 5.7.8 Username and Password not accepted\r\n');
        else if (cmd === 'QUIT') { socket.write('221 bye\r\n'); socket.end(); }
        else socket.write('250 OK\r\n');
      }
    });
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  Object.assign(process.env, {
    EMAIL_MODE: 'smtp',
    SMTP_HOST: '127.0.0.1',
    SMTP_PORT: String((server.address() as AddressInfo).port),
    SMTP_USER: 'studio@gmail.com',
    SMTP_PASS: 'wrong password',
    RESEND_API_KEY: 're_test',
  });
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: { body: string }) => {
    if (String(url).startsWith('https://api.resend.com')) {
      resendCalls.push(JSON.parse(init.body));
      return new Response('{"id":"x"}', { status: 200 });
    }
    throw new Error(`unexpected fetch ${url}`);
  }));
  vi.resetModules();
});

afterAll(async () => {
  for (const k of ['EMAIL_MODE', 'SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'RESEND_API_KEY']) delete process.env[k];
  vi.unstubAllGlobals();
  vi.resetModules();
  for (const s of sockets) s.destroy();
  await new Promise<void>((r) => server.close(() => r()));
});

describe('Resend as a backup for Gmail', () => {
  it('sends through Resend when Gmail refuses, with replies going to the Gmail address', async () => {
    const { validateRoster } = await import('../lib/roster');
    const { createEvent } = await import('../lib/engine');
    const { outbox } = await import('../lib/store');
    const { config } = await import('../lib/config');
    expect(config.resendBackup).toBe(true);

    const r = validateRoster(makeWorkbook([['G1', 'Asha', 'asha@outlook.com', 'No'], ['G2', 'Ravi', 'ravi@company.in', 'No']], { id: 'EV-BACKUP' }));
    if (!r.ok) throw new Error(r.errors.join('; '));
    await createEvent(r.roster, 'manual');

    const invites = outbox.filter((m) => m.eventId === 'EV-BACKUP');
    expect(invites.map((m) => m.delivered)).toEqual(['sent', 'sent']);
    expect(resendCalls.map((c) => c.to[0]).sort()).toEqual(['asha@outlook.com', 'ravi@company.in']);
    expect(resendCalls[0].from).toBe('Basil & Brass <onboarding@resend.dev>');
    expect(resendCalls[0].reply_to).toBe('studio@gmail.com');
  });
});
