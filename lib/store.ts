import { dbEnabled, q, tx } from './db';
import type { EventRecord } from './engine';

/**
 * Where events and sent messages live.
 *
 * With DATABASE_URL set, events are rows in Postgres and every change runs in a transaction that
 * locks the event row, so two requests can't overwrite each other. Without it (tests, quick local
 * runs), they live in memory on globalThis.
 */
export type Channel = 'email' | 'whatsapp';

export interface OutboxEntry {
  id?: number;
  eventId: string;
  channel?: Channel;
  guestId?: string;
  to: string;
  subject: string;
  body: string;
  at: number;
  delivered: 'simulated' | 'pending' | 'sent' | 'failed';
  error?: string;
}

interface MemoryStore {
  events: Map<string, EventRecord>;
  outbox: OutboxEntry[];
  locks: Map<string, Promise<unknown>>;
  /** When each email was delivered (memory store only), for the daily limit. */
  sentTimes?: number[];
}

const g = globalThis as unknown as { __basilBrassStore?: MemoryStore };
g.__basilBrassStore ??= { events: new Map(), outbox: [], locks: new Map() };
g.__basilBrassStore.locks ??= new Map();
const mem = g.__basilBrassStore;

/** In-memory data. Tests read and reset these directly. */
export const events = mem.events;
export const outbox = mem.outbox;

/** Drops fields that exist only while an operation runs. */
function forStorage(ev: EventRecord): string {
  return JSON.stringify(ev, (key, value) => (key === '_queue' ? undefined : value));
}

export async function listEventIds(): Promise<string[]> {
  if (!dbEnabled()) return [...mem.events.keys()];
  const rows = await q<{ id: string }>('SELECT id FROM events ORDER BY updated_at DESC');
  return rows.map((r) => r.id);
}

export async function eventExists(id: string): Promise<boolean> {
  if (!dbEnabled()) return mem.events.has(id);
  return (await q('SELECT 1 FROM events WHERE id = $1', [id])).length > 0;
}

/** Saves a new event. An event with the same ID is replaced, along with its message history. */
export async function putEvent(ev: EventRecord): Promise<void> {
  if (!dbEnabled()) {
    mem.events.set(ev.id, ev);
    return;
  }
  await tx(async (client) => {
    await client.query('DELETE FROM outbox WHERE event_id = $1', [ev.id]);
    await client.query(
      `INSERT INTO events (id, data, updated_at) VALUES ($1, $2, now())
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
      [ev.id, forStorage(ev)],
    );
  });
}

export async function deleteEvent(id: string): Promise<void> {
  if (!dbEnabled()) {
    mem.events.delete(id);
    return;
  }
  await q('DELETE FROM outbox WHERE event_id = $1', [id]);
  await q('DELETE FROM events WHERE id = $1', [id]);
}

/**
 * Loads an event with an exclusive lock, lets fn change it, and saves it.
 * Returns undefined when the event does not exist.
 */
export async function withEvent<T>(
  id: string,
  fn: (ev: EventRecord) => Promise<T>,
): Promise<{ ev: EventRecord; result: T } | undefined> {
  if (!dbEnabled()) {
    const prev = mem.locks.get(id) ?? Promise.resolve();
    let release!: () => void;
    const mine = new Promise<void>((r) => (release = r));
    const chained = prev.then(() => mine);
    mem.locks.set(id, chained);
    await prev;
    try {
      const ev = mem.events.get(id);
      if (!ev) return undefined;
      const result = await fn(ev);
      return { ev, result };
    } finally {
      release();
      if (mem.locks.get(id) === chained) mem.locks.delete(id);
    }
  }
  return tx(async (client) => {
    const res = await client.query('SELECT data FROM events WHERE id = $1 FOR UPDATE', [id]);
    if (res.rowCount === 0) return undefined;
    const ev = res.rows[0].data as EventRecord;
    const result = await fn(ev);
    await client.query('UPDATE events SET data = $2, updated_at = now() WHERE id = $1', [id, forStorage(ev)]);
    return { ev, result };
  });
}

/** Records messages in the outbox and gives each its ID. */
export async function addOutbox(entries: OutboxEntry[]): Promise<OutboxEntry[]> {
  if (!entries.length) return [];
  if (!dbEnabled()) {
    for (const e of entries) {
      e.id = mem.outbox.length + 1;
      mem.outbox.push(e);
    }
    return entries;
  }
  // Multi-row inserts, 500 messages a statement (9 parameters each, well under Postgres's 65,535).
  await tx(async (client) => {
    for (let i = 0; i < entries.length; i += 500) {
      const chunk = entries.slice(i, i + 500);
      const values: unknown[] = [];
      const rows = chunk.map((e, j) => {
        values.push(e.eventId, e.channel ?? 'email', e.guestId ?? null, e.to, e.subject, e.body, e.at, e.delivered, e.error ?? null);
        return '(' + Array.from({ length: 9 }, (_, k) => '$' + (j * 9 + k + 1)).join(', ') + ')';
      });
      const res = await client.query(
        `INSERT INTO outbox (event_id, channel, guest_id, to_addr, subject, body, at, delivered, error)
         VALUES ${rows.join(', ')} RETURNING id`,
        values,
      );
      // RETURNING keeps the VALUES order for a single multi-row insert.
      res.rows.forEach((r: { id: string | number }, j: number) => { chunk[j].id = Number(r.id); });
    }
  });
  return entries;
}

/** Marks many messages at once (one statement per outcome), for large sends. */
export async function setDeliveryMany(entries: OutboxEntry[], delivered: OutboxEntry['delivered'], error?: string): Promise<void> {
  if (!entries.length) return;
  noteSent(entries, delivered);
  for (const e of entries) { e.delivered = delivered; e.error = error; }
  if (!dbEnabled()) return;
  const ids = entries.map((e) => e.id).filter((id): id is number => typeof id === 'number');
  for (let i = 0; i < ids.length; i += 5000) {
    await q('UPDATE outbox SET delivered = $2, error = $3 WHERE id = ANY($1::bigint[])', [ids.slice(i, i + 5000), delivered, error ?? null]);
  }
}

function noteSent(entries: OutboxEntry[], delivered: OutboxEntry['delivered']): void {
  if (delivered !== 'sent') return;
  const now = Date.now();
  mem.sentTimes ??= [];
  for (const e of entries) if (e.channel !== 'whatsapp') mem.sentTimes.push(now);
}

/** Emails actually delivered in the last 24 hours (real time, not the event clock). */
export async function emailsSentLastDay(): Promise<number> {
  if (!dbEnabled()) {
    const since = Date.now() - 86_400_000;
    mem.sentTimes = (mem.sentTimes ?? []).filter((t) => t > since);
    return mem.sentTimes.length;
  }
  const rows = await q<{ n: string }>(
    "SELECT count(*)::text AS n FROM outbox WHERE channel = 'email' AND delivered = 'sent' AND created_at > now() - interval '24 hours'",
  );
  return Number(rows[0]?.n ?? 0);
}

export async function setDelivery(entry: OutboxEntry, delivered: OutboxEntry['delivered'], error?: string): Promise<void> {
  noteSent([entry], delivered);
  entry.delivered = delivered;
  entry.error = error;
  if (dbEnabled() && entry.id) {
    await q('UPDATE outbox SET delivered = $2, error = $3 WHERE id = $1', [entry.id, delivered, error ?? null]);
  }
}

export async function listOutbox(eventId: string, limit = 500): Promise<OutboxEntry[]> {
  if (!dbEnabled()) return mem.outbox.filter((m) => m.eventId === eventId).slice(-limit);
  const rows = await q<Record<string, unknown>>(
    `SELECT id, event_id, channel, guest_id, to_addr, subject, body, at, delivered, error
     FROM outbox WHERE event_id = $1 ORDER BY id DESC LIMIT $2`,
    [eventId, limit],
  );
  return rows.reverse().map((r) => ({
    id: Number(r.id),
    eventId: String(r.event_id),
    channel: r.channel as Channel,
    guestId: (r.guest_id as string | null) ?? undefined,
    to: String(r.to_addr),
    subject: String(r.subject),
    body: String(r.body),
    at: Number(r.at),
    delivered: r.delivered as OutboxEntry['delivered'],
    error: (r.error as string | null) ?? undefined,
  }));
}
