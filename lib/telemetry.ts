/**
 * A small in-memory record of what this server instance has done: cron runs, digests,
 * AI calls and errors. Shown on the ops dashboard. Like the event store, it lives per
 * instance and resets on a cold start.
 */
export interface CronRun { at: number; processed: number; digests: number; durationMs: number }
export interface ErrorEntry { at: number; where: string; message: string }
export interface AiStats { calls: number; failures: number; replyReads: number; replyReadsUsed: number; agentRuns: number; lastLatencyMs: number | null }

interface Telemetry {
  bootedAt: number;
  cron: CronRun[];
  errors: ErrorEntry[];
  ai: AiStats;
  requests: number;
}

const g = globalThis as unknown as { __basilBrassTelemetry?: Telemetry };
if (!g.__basilBrassTelemetry) {
  g.__basilBrassTelemetry = {
    bootedAt: Date.now(),
    cron: [],
    errors: [],
    ai: { calls: 0, failures: 0, replyReads: 0, replyReadsUsed: 0, agentRuns: 0, lastLatencyMs: null },
    requests: 0,
  };
}
export const telemetry = g.__basilBrassTelemetry;

const KEEP = 50;
function push<T>(list: T[], item: T) {
  list.unshift(item);
  if (list.length > KEEP) list.length = KEEP;
}

export function recordCron(run: CronRun) { push(telemetry.cron, run); }

export function recordError(where: string, err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  push(telemetry.errors, { at: Date.now(), where, message: message.slice(0, 300) });
}
