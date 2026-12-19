import { dbEnabled, q } from './db';

/**
 * What the service has done: cron runs, errors and Claude usage. Cron runs and errors are kept in
 * Postgres when it is configured, so the dashboard survives restarts. Errors can also be pushed to a
 * chat webhook (Slack, Discord, Google Chat) via ALERT_WEBHOOK_URL.
 */
export interface CronRun { at: number; processed: number; digests: number; durationMs: number }
export interface ErrorEntry { at: number; where: string; message: string }
export interface AiStats { calls: number; failures: number; replyReads: number; replyReadsUsed: number; agentRuns: number; lastLatencyMs: number | null }

interface Telemetry { bootedAt: number; cron: CronRun[]; errors: ErrorEntry[]; ai: AiStats; alerted: Map<string, number> }

const g = globalThis as unknown as { __basilBrassTelemetry?: Telemetry };
g.__basilBrassTelemetry ??= {
  bootedAt: Date.now(),
  cron: [],
  errors: [],
  ai: { calls: 0, failures: 0, replyReads: 0, replyReadsUsed: 0, agentRuns: 0, lastLatencyMs: null },
  alerted: new Map(),
};
g.__basilBrassTelemetry.alerted ??= new Map();
export const telemetry = g.__basilBrassTelemetry;

const KEEP = 50;
function push<T>(list: T[], item: T) {
  list.unshift(item);
  if (list.length > KEEP) list.length = KEEP;
}

function persist(kind: string, data: unknown) {
  if (!dbEnabled()) return Promise.resolve();
  return q('INSERT INTO ops_events (kind, data) VALUES ($1, $2)', [kind, JSON.stringify(data)])
    .then(() => undefined)
    .catch((err) => console.error('telemetry persist failed', err));
}

export async function recordCron(run: CronRun): Promise<void> {
  push(telemetry.cron, run);
  await persist('cron', run);
}

/**
 * Error messages are shown on the Settings page and stored, so anything that looks like a key or
 * token is blanked first (API keys, bearer tokens, long random strings, quoted header values).
 */
export function redactSecrets(text: string): string {
  return text
    .replace(/Headers\.(append|set):\s*"[\s\S]*?"\s*is an invalid header value\.?/g, 'A request header had an invalid value (the API key has line breaks or spaces).')
    .replace(/\b(AIza[0-9A-Za-z_-]{20,}|AQ\.[0-9A-Za-z._-]{20,}|sk-[0-9A-Za-z_-]{16,}|re_[0-9A-Za-z_]{16,}|whsec_[0-9A-Za-z+/=]{16,}|gh[pousr]_[0-9A-Za-z]{20,})/g, '[redacted]')
    .replace(/(Bearer|key=|token=|api[_-]?key[=:]\s*)\s*[^\s&"']{8,}/gi, '$1 [redacted]')
    .replace(/\b[0-9A-Za-z_-]{32,}\b/g, (m) => (/^[0-9a-f]{32,}$/i.test(m) || /[A-Z]/.test(m) && /[a-z]/.test(m) && /\d/.test(m) ? '[redacted]' : m));
}

export function recordError(where: string, err: unknown): void {
  const message = redactSecrets(err instanceof Error ? err.message : String(err)).slice(0, 300);
  const entry = { at: Date.now(), where, message };
  push(telemetry.errors, entry);
  void persist('error', entry);
  void alert(where, message);
}

/** Posts to ALERT_WEBHOOK_URL, at most once per 10 minutes for each place an error comes from. */
async function alert(where: string, message: string): Promise<void> {
  const url = process.env.ALERT_WEBHOOK_URL;
  if (!url) return;
  const last = telemetry.alerted.get(where) ?? 0;
  if (Date.now() - last < 10 * 60 * 1000) return;
  telemetry.alerted.set(where, Date.now());
  const text = `Basil & Brass error in ${where}: ${message}`;
  await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, content: text }),
  }).catch(() => undefined);
}

export async function recentOps<T>(kind: 'cron' | 'error', limit = 10): Promise<T[]> {
  if (!dbEnabled()) return (kind === 'cron' ? telemetry.cron : telemetry.errors).slice(0, limit) as T[];
  const rows = await q<{ data: T }>('SELECT data FROM ops_events WHERE kind = $1 ORDER BY at DESC LIMIT $2', [kind, limit]);
  // Older stored errors may predate redaction, so blank secrets again on the way out.
  return rows.map((r) =>
    kind === 'error' && r.data && typeof (r.data as { message?: unknown }).message === 'string'
      ? ({ ...r.data, message: redactSecrets((r.data as unknown as { message: string }).message) } as T)
      : r.data,
  );
}
