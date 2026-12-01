import { createServer, type Server } from 'node:net';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { makeWorkbook } from './helpers';

/**
 * Real delivery over SMTP (the Gmail route), against a tiny local SMTP server that accepts every
 * message and records who it was for. Proves the app hands each email to the mail server, for any address.
 */
const received: { from: string; to: string[]; data: string }[] = [];
let server: Server;
let port = 0;
const sockets = new Set<import('node:net').Socket>();

beforeAll(async () => {
  server = createServer((socket) => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
    let mailFrom = '';
    let rcpts: string[] = [];
    let inData = false;
    let data = '';
    let buffer = '';
    socket.write('220 test-smtp ready\r\n');
    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      let i: number;
      while ((i = buffer.indexOf('\r\n')) >= 0) {
        const line = buffer.slice(0, i);
        buffer = buffer.slice(i + 2);
        if (inData) {
          if (line === '.') {
            inData = false;
            received.push({ from: mailFrom, to: rcpts, data });
            rcpts = [];
            data = '';
            socket.write('250 OK queued\r\n');
          } else data += `${line}\n`;
          continue;
        }
        const cmd = line.slice(0, 4).toUpperCase();
        if (cmd === 'EHLO') socket.write('250-test-smtp\r\n250-AUTH PLAIN LOGIN\r\n250 8BITMIME\r\n');
        else if (cmd === 'HELO') socket.write('250 test-smtp\r\n');
        else if (cmd === 'AUTH') socket.write('235 Authenticated\r\n');
        else if (cmd === 'MAIL') { mailFrom = line; socket.write('250 OK\r\n'); }
        else if (cmd === 'RCPT') { rcpts.push(line.replace(/^RCPT TO:\s*<?([^>]*)>?.*$/i, '$1')); socket.write('250 OK\r\n'); }
        else if (cmd === 'DATA') { inData = true; socket.write('354 go ahead\r\n'); }
        else if (cmd === 'QUIT') { socket.write('221 bye\r\n'); socket.end(); }
        else if (cmd === 'RSET' || cmd === 'NOOP') socket.write('250 OK\r\n');
        else socket.write('250 OK\r\n');
      }
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  port = (server.address() as AddressInfo).port;

  process.env.EMAIL_MODE = 'smtp';
  process.env.SMTP_HOST = '127.0.0.1';
  process.env.SMTP_PORT = String(port);
  process.env.SMTP_USER = 'studio@gmail.com';
  process.env.SMTP_PASS = 'abcd efgh ijkl mnop';
  delete process.env.EMAIL_FROM;
  vi.resetModules();
});

afterAll(async () => {
  for (const k of ['EMAIL_MODE', 'SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS']) delete process.env[k];
  vi.resetModules();
  for (const s of sockets) s.destroy();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

describe('real email over SMTP (Gmail app password route)', () => {
  it('delivers invitations to any address, marks them sent, and sends from the Gmail account', async () => {
    const { validateRoster } = await import('../lib/roster');
    const { createEvent } = await import('../lib/engine');
    const { outbox } = await import('../lib/store');
    const { config } = await import('../lib/config');
    expect(config.smtp.pass).toBe('abcdefghijklmnop');
    expect(config.emailFrom).toBe('Basil & Brass <studio@gmail.com>');

    const addresses = ['someone@outlook.com', 'tester@yahoo.co.in', 'मित्र@example.com'.replace('मित्र', 'mitra'), 'team.member+rsvp@company.in'];
    const r = validateRoster(makeWorkbook(addresses.map((a, i) => [`G${i + 1}`, `Guest ${i + 1}`, a, 'No']), { id: 'EV-SMTP' }));
    if (!r.ok) throw new Error(r.errors.join('; '));
    await createEvent(r.roster, 'manual');

    expect(received.map((m) => m.to[0]).sort()).toEqual([...addresses].sort());
    expect(received.every((m) => /studio@gmail\.com/.test(m.from))).toBe(true);
    expect(received[0].data).toMatch(/Subject: \[EV-SMTP\]/);
    const invites = outbox.filter((m) => m.eventId === 'EV-SMTP');
    expect(invites).toHaveLength(4);
    expect(invites.every((m) => m.delivered === 'sent')).toBe(true);
  });
});
