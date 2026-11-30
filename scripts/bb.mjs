#!/usr/bin/env node
// Basil & Brass command line: talks to a running app with its API key.
//
//   BB_URL=https://your-app.vercel.app BB_API_KEY=... node scripts/bb.mjs <command>
//
// BB_URL defaults to http://localhost:3000. BB_API_KEY falls back to API_KEY in .env.local.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const HELP = `Usage: node scripts/bb.mjs <command> [args]

Read
  health                          Is the app up (no key needed)
  events                          All events with health and recommended actions
  insights <event>                Numbers, risks and actions for one event
  guests <event> [--status S] [--vip] [--search text]
                                  Guests, optionally filtered (S: ATTENDING, DECLINED, WAITLISTED, NO_REPLY)
  headcount <event>               Final headcount text (only after the window closes)
  outbox <event> [n]              Last n emails for the event (default 10)

Write (these change data or send email)
  upload <roster.xlsx> [manual|real]   Create an event from a roster; invites every guest
  reply <event> <guest-id-or-email> <text>   Record a guest's reply
  digest <event>                  Email the host this event's digest now
  advance <event> <minutes>       Move a manual-clock event forward
`;

function apiKey() {
  if (process.env.BB_API_KEY) return process.env.BB_API_KEY;
  try {
    const line = readFileSync('.env.local', 'utf8').split('\n').find((l) => l.startsWith('API_KEY='));
    return line?.slice('API_KEY='.length).trim() || undefined;
  } catch { return undefined; }
}

const BASE = (process.env.BB_URL ?? 'http://localhost:3000').replace(/\/$/, '');

async function call(method, path, body) {
  const key = apiKey();
  const headers = key ? { 'X-API-Key': key } : {};
  let payload;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const res = await fetch(BASE + path, { method, headers, body: payload });
  const type = res.headers.get('content-type') ?? '';
  const data = type.includes('json') ? await res.json() : await res.text();
  if (!res.ok) {
    const msg = typeof data === 'string' ? data : data.error ?? JSON.stringify(data);
    console.error(`Error ${res.status}: ${msg}${res.status === 401 && !key ? '\nSet BB_API_KEY (or API_KEY in .env.local).' : ''}`);
    process.exit(1);
  }
  return data;
}

const enc = encodeURIComponent;
const out = (x) => console.log(typeof x === 'string' ? x : JSON.stringify(x, null, 2));
const flag = (args, name) => { const i = args.indexOf(name); return i === -1 ? undefined : args[i + 1] ?? true; };

const [cmd, ...args] = process.argv.slice(2);
const need = (n, usage) => { if (args.length < n) { console.error(`Usage: node scripts/bb.mjs ${usage}`); process.exit(1); } };

switch (cmd) {
  case 'health': out(await call('GET', '/api/health')); break;
  case 'events': {
    const p = await call('GET', '/api/insights');
    out({
      totals: p.totals,
      events: p.events.map((e) => ({ id: e.eventId, name: e.name, health: e.health, replies: `${Math.round(e.responseRate * 100)}%`, seats: `${e.seatsConfirmed}/${e.capacity}`, minutesToClose: e.minutesToClose })),
      actions: p.actions.map((a) => `[${a.severity}] ${a.eventId}: ${a.title}. ${a.detail}`),
    });
    break;
  }
  case 'insights': need(1, 'insights <event>'); out((await call('GET', `/api/insights?event=${enc(args[0])}`)).insights); break;
  case 'guests': {
    need(1, 'guests <event> [--status S] [--vip] [--search text]');
    const { event } = await call('GET', `/api/events/${enc(args[0])}`);
    const status = flag(args, '--status'); const vip = args.includes('--vip'); const q = flag(args, '--search')?.toLowerCase();
    const rows = event.guests
      .filter((g) => (!status || g.status === status) && (!vip || g.vip))
      .filter((g) => !q || [g.id, g.name, g.email, g.lastReplyText ?? ''].some((v) => v.toLowerCase().includes(q)))
      .map((g) => ({ id: g.id, name: g.name, vip: g.vip, status: g.status, party: g.status === 'ATTENDING' ? 1 + g.plusOnes : 0, diet: g.diet.join(', '), reminders: g.reminders, reply: g.lastReplyText ?? '' }));
    console.table(rows);
    break;
  }
  case 'headcount': need(1, 'headcount <event>'); out(await call('GET', `/api/events/${enc(args[0])}/headcount`)); break;
  case 'outbox': {
    need(1, 'outbox <event> [n]');
    const data = await call('GET', `/api/events/${enc(args[0])}`);
    for (const m of (data.outbox ?? []).slice(-(Number(args[1]) || 10))) console.log(`--- to ${m.to}\n${m.subject}\n\n${m.body}`);
    break;
  }
  case 'upload': {
    need(1, 'upload <roster.xlsx> [manual|real]');
    const form = new FormData();
    form.append('file', new Blob([readFileSync(args[0])]), basename(args[0]));
    if (args[1]) form.append('timeMode', args[1]);
    const r = await call('POST', '/api/events', form);
    out({ created: r.event?.id, guests: r.event?.guests, warnings: r.warnings });
    break;
  }
  case 'reply': need(3, 'reply <event> <guest> <text>'); out(await call('POST', `/api/events/${enc(args[0])}/replies`, { guest: args[1], text: args.slice(2).join(' ') })); break;
  case 'digest': need(1, 'digest <event>'); out(await call('POST', `/api/events/${enc(args[0])}/digest`)); break;
  case 'advance': need(2, 'advance <event> <minutes>'); out(await call('POST', `/api/events/${enc(args[0])}/advance`, { minutes: Number(args[1]) })); break;
  default: console.log(HELP); process.exit(cmd ? 1 : 0);
}
