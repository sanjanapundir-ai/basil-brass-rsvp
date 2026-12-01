import { dbEnabled, q } from './db';

/** Who did what, when. Shown on the Audit page and per event. */
export interface AuditEntry { at: number; actor: string; action: string; eventId?: string; detail: string }

const g = globalThis as unknown as { __bbAudit?: AuditEntry[] };
const mem = (g.__bbAudit ??= []);

export async function audit(actor: string, action: string, eventId?: string, detail = ''): Promise<void> {
  const entry: AuditEntry = { at: Date.now(), actor, action, eventId, detail: detail.slice(0, 1000) };
  if (!dbEnabled()) {
    mem.unshift(entry);
    if (mem.length > 1000) mem.length = 1000;
    return;
  }
  await q('INSERT INTO audit (actor, action, event_id, detail) VALUES ($1, $2, $3, $4)', [actor, action, eventId ?? null, entry.detail]);
}

export async function listAudit(opts: { limit?: number; eventId?: string } = {}): Promise<AuditEntry[]> {
  const limit = opts.limit ?? 200;
  if (!dbEnabled()) return mem.filter((e) => !opts.eventId || e.eventId === opts.eventId).slice(0, limit);
  const rows = opts.eventId
    ? await q('SELECT * FROM audit WHERE event_id = $1 ORDER BY at DESC LIMIT $2', [opts.eventId, limit])
    : await q('SELECT * FROM audit ORDER BY at DESC LIMIT $1', [limit]);
  return rows.map((r) => ({
    at: new Date(r.at as string).getTime(),
    actor: String(r.actor),
    action: String(r.action),
    eventId: (r.event_id as string | null) ?? undefined,
    detail: String(r.detail),
  }));
}
