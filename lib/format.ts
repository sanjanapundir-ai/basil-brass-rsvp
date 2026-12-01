import type { EventInsights } from './insights';

export const HEALTH_LABEL: Record<EventInsights['health'], string> = {
  'at-risk': 'At risk',
  watch: 'Watch',
  'on-track': 'On track',
  closed: 'Closed',
};

export function closesIn(min: number): string {
  if (min <= 0) return 'closing now';
  if (min < 60) return `closes in ${min} min`;
  if (min < 48 * 60) return `closes in ${Math.round(min / 60)} h`;
  return `closes in ${Math.round(min / 1440)} days`;
}

const IST: Intl.DateTimeFormatOptions = { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' };

export function when(ms: number): string {
  return new Date(ms).toLocaleString('en-IN', IST);
}

export function ago(ms: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} d ago`;
}

/** Manual-clock events count from zero, so show their times as minutes after the start. */
export function eventTime(ev: { timeMode: string; startedAt: number }, ms: number): string {
  if (ev.timeMode === 'manual') return `${Math.round((ms - ev.startedAt) / 60000)} min after start`;
  return when(ms);
}
