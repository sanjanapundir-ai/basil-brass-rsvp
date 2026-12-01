import { randomUUID } from 'node:crypto';
import { dbEnabled, q } from './db';

/**
 * Actions the assistant proposes but may not take: the host approves or discards each one.
 * Today the only kind is personal messages to guests.
 */
export interface MessageItem { guestId: string; name: string; to: string; subject: string; body: string }
export interface Proposal {
  id: string;
  createdAt: number;
  createdBy: string;
  eventId: string;
  kind: 'messages';
  items: MessageItem[];
  status: 'pending' | 'approved' | 'discarded';
  decidedBy?: string;
}

const g = globalThis as unknown as { __bbProposals?: Map<string, Proposal> };
const mem = (g.__bbProposals ??= new Map<string, Proposal>());

export async function createProposal(p: Omit<Proposal, 'id' | 'createdAt' | 'status'>): Promise<Proposal> {
  const proposal: Proposal = { ...p, id: `p_${randomUUID().slice(0, 8)}`, createdAt: Date.now(), status: 'pending' };
  if (!dbEnabled()) mem.set(proposal.id, proposal);
  else {
    await q('INSERT INTO proposals (id, created_by, event_id, kind, data) VALUES ($1, $2, $3, $4, $5)', [
      proposal.id, p.createdBy, p.eventId, p.kind, JSON.stringify({ items: p.items }),
    ]);
  }
  return proposal;
}

export async function getProposal(id: string): Promise<Proposal | undefined> {
  if (!dbEnabled()) return mem.get(id);
  const rows = await q('SELECT * FROM proposals WHERE id = $1', [id]);
  const r = rows[0];
  if (!r) return undefined;
  return {
    id: String(r.id),
    createdAt: new Date(r.created_at as string).getTime(),
    createdBy: String(r.created_by),
    eventId: String(r.event_id),
    kind: 'messages',
    items: (r.data as { items: MessageItem[] }).items,
    status: r.status as Proposal['status'],
    decidedBy: (r.decided_by as string | null) ?? undefined,
  };
}

/** Marks a pending proposal decided. Returns false if someone already decided it. */
export async function decideProposal(id: string, status: 'approved' | 'discarded', by: string): Promise<boolean> {
  if (!dbEnabled()) {
    const p = mem.get(id);
    if (!p || p.status !== 'pending') return false;
    p.status = status;
    p.decidedBy = by;
    return true;
  }
  const rows = await q(
    `UPDATE proposals SET status = $2, decided_by = $3, decided_at = now() WHERE id = $1 AND status = 'pending' RETURNING id`,
    [id, status, by],
  );
  return rows.length === 1;
}
