import type { EventRecord } from './engine';

/**
 * In-memory store for events and the outbox.
 *
 * Kept on globalThis so it survives Next.js hot reloads in development.
 * On Vercel, each serverless instance has its own copy, so this is suitable
 * for a demo, not for production. See README for the limitation.
 */
export interface OutboxEntry {
  eventId: string;
  to: string;
  subject: string;
  body: string;
  at: number;
  delivered: 'simulated' | 'pending' | 'sent' | 'failed';
  error?: string;
}

interface Store {
  events: Map<string, EventRecord>;
  outbox: OutboxEntry[];
}

const g = globalThis as unknown as { __basilBrassStore?: Store };
if (!g.__basilBrassStore) {
  g.__basilBrassStore = { events: new Map(), outbox: [] };
}
const store = g.__basilBrassStore;

export const events = store.events;
export const outbox = store.outbox;
