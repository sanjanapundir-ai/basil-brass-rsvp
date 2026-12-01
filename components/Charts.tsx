import type { EventRecord, TimelinePoint } from '@/lib/engine';
import type { Forecast } from '@/lib/forecast';

/**
 * Charts as plain SVG: no chart library, crisp at any size, themed by CSS variables,
 * and each one has a text alternative for screen readers.
 */

function niceMax(n: number): number {
  if (n <= 10) return 10;
  const pow = 10 ** Math.floor(Math.log10(n));
  const step = [1, 2, 2.5, 5, 10].map((s) => s * pow).find((s) => n / s <= 5) ?? pow * 10;
  return Math.ceil(n / step) * step;
}

function timeLabel(ms: number, ev: EventRecord): string {
  if (ev.timeMode === 'manual') return `${Math.round((ms - ev.startedAt) / 60000)}m`;
  const span = ev.closeAt - ev.startedAt;
  const opts: Intl.DateTimeFormatOptions = span > 2 * 86400000 ? { day: 'numeric', month: 'short' } : { hour: 'numeric', minute: '2-digit' };
  return new Date(ms).toLocaleString('en-IN', { ...opts, timeZone: 'Asia/Kolkata' });
}

/** Confirmed seats over the RSVP window, with the forecast band from now to close and the capacity line. */
export function SeatsChart({ ev, forecast, now }: { ev: EventRecord; forecast: Forecast; now: number }) {
  const W = 720, H = 260, L = 40, R = 16, T = 16, B = 30;
  const start = ev.startedAt;
  const end = Math.max(ev.closeAt, start + 1);
  const points: TimelinePoint[] = (ev.timeline ?? []).filter((p) => p.at <= end);
  const yMax = niceMax(Math.max(ev.capacity, forecast.high, ...points.map((p) => p.seats), 1) * 1.08);
  const x = (t: number) => L + ((Math.min(Math.max(t, start), end) - start) / (end - start)) * (W - L - R);
  const y = (v: number) => T + (1 - v / yMax) * (H - T - B);
  const nowX = x(Math.min(now, end));

  const series = points.length ? points : [{ at: start, seats: 0, attending: 0, declined: 0, waiting: 0 }];
  const last = series[series.length - 1];
  const steps: string[] = [];
  series.forEach((p, i) => {
    if (i === 0) steps.push(`M${x(p.at)},${y(p.seats)}`);
    else steps.push(`H${x(p.at)}`, `V${y(p.seats)}`);
  });
  if (!ev.closed) steps.push(`H${nowX}`);
  const line = steps.join(' ');
  const area = `${line} V${y(0)} H${x(series[0].at)} Z`;

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(yMax * f));
  const xTicks = [0, 0.5, 1].map((f) => start + (end - start) * f);
  const summary = forecast.final
    ? `Final headcount ${forecast.expected} of ${ev.capacity} seats.`
    : `${forecast.confirmed} seats confirmed now. Forecast at close: ${forecast.expected}, likely between ${forecast.low} and ${forecast.high}. Capacity ${ev.capacity}.`;

  return (
    <figure style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={`Seats over time. ${summary}`}>
        <defs>
          <linearGradient id="seatsFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--basil)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--basil)" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <g className="grid">{ticks.map((t) => <line key={t} x1={L} x2={W - R} y1={y(t)} y2={y(t)} />)}</g>
        <g className="axis">
          {ticks.map((t) => <text key={t} x={L - 8} y={y(t) + 4} textAnchor="end">{t}</text>)}
          {xTicks.map((t, i) => <text key={i} x={x(t)} y={H - 8} textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'}>{i === 2 ? 'Close' : timeLabel(t, ev)}</text>)}
        </g>
        <line className="cap-line" x1={L} x2={W - R} y1={y(ev.capacity)} y2={y(ev.capacity)} />
        <text className="cap-label" x={W - R} y={y(ev.capacity) - 6} textAnchor="end">Capacity {ev.capacity}</text>
        <path className="area-seats" d={area} />
        <path className="line-seats" d={line} />
        {!forecast.final && now < end && (
          <>
            <path className="band" d={`M${nowX},${y(last.seats)} L${x(end)},${y(forecast.high)} L${x(end)},${y(forecast.low)} Z`} />
            <path className="line-forecast" d={`M${nowX},${y(last.seats)} L${x(end)},${y(forecast.expected)}`} />
            <circle className="dot" cx={x(end)} cy={y(forecast.expected)} r="5" style={{ stroke: 'var(--brass)' }} />
            <line className="now-line" x1={nowX} x2={nowX} y1={T} y2={H - B} />
            <text className="now-label" x={nowX + 6} y={T + 10}>Now</text>
          </>
        )}
        <circle className="dot" cx={ev.closed ? x(last.at) : nowX} cy={y(last.seats)} r="5" />
      </svg>
      <figcaption className="chart-legend">
        <span><i style={{ background: 'var(--basil)' }} />Confirmed seats</span>
        {!forecast.final && <span><i style={{ background: 'var(--brass)' }} />Forecast to close (90% range shaded)</span>}
        <span><i style={{ background: 'var(--danger)' }} />Venue capacity</span>
      </figcaption>
    </figure>
  );
}

/** A ring showing how much of the RSVP window is left. */
export function CountdownRing({ ev, now, size = 112 }: { ev: EventRecord; now: number; size?: number }) {
  const span = Math.max(1, ev.closeAt - ev.startedAt);
  const left = ev.closed ? 0 : Math.max(0, ev.closeAt - now);
  const frac = left / span;
  const r = size / 2 - 9;
  const c = 2 * Math.PI * r;
  const mins = Math.round(left / 60000);
  const [value, unit] = ev.closed
    ? ['✓', 'closed']
    : mins < 60 ? [String(mins), mins === 1 ? 'min left' : 'mins left']
    : mins < 48 * 60 ? [String(Math.round(mins / 60)), Math.round(mins / 60) === 1 ? 'hour left' : 'hours left']
    : [String(Math.round(mins / 1440)), 'days left'];
  const tone = ev.closed ? '' : frac < 0.15 ? 'danger' : frac < 0.35 ? 'warn' : '';
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className={`ring ${tone}`} role="img" aria-label={ev.closed ? 'RSVP window closed' : `${value} ${unit} until replies close`}>
      <circle className="track" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="8" />
      <circle
        className="prog" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="8"
        strokeDasharray={c} strokeDashoffset={c * (1 - (ev.closed ? 1 : frac))}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text x="50%" y="48%" textAnchor="middle" fontSize={size * 0.27} dominantBaseline="middle">{value}</text>
      <text x="50%" y="70%" textAnchor="middle" fontSize={size * 0.1} style={{ fontFamily: 'var(--font-ui)', fill: 'var(--ink-3)' }}>{unit}</text>
    </svg>
  );
}

/** Confirmed seats, the forecast on top, and capacity, as one bar. */
export function CapacityMeter({ confirmed, expected, capacity, label = 'Seats' }: { confirmed: number; expected: number; capacity: number; label?: string }) {
  const scale = Math.max(capacity, confirmed, expected, 1);
  const pct = (n: number) => `${(n / scale) * 100}%`;
  const over = Math.max(0, confirmed - capacity);
  return (
    <div className="meter">
      <div className="meter-top">
        <span>{label}</span>
        <span><strong>{confirmed}</strong> of {capacity}{expected > confirmed ? <> · forecast <strong>{expected}</strong></> : null}</span>
      </div>
      <div className="bar" role="img" aria-label={`${confirmed} of ${capacity} seats confirmed${expected > confirmed ? `, forecast ${expected}` : ''}${over ? `, ${over} over capacity` : ''}`}>
        {expected > confirmed && <span className="seg-projected" style={{ width: pct(Math.min(expected, scale)) }} />}
        <span className="seg-confirmed" style={{ width: pct(Math.min(confirmed, capacity)) }} />
        {over > 0 && <span className="seg-over" style={{ left: pct(capacity), width: pct(over) }} />}
      </div>
    </div>
  );
}

export function ReplyMeter({ rate }: { rate: number }) {
  return (
    <div className="meter">
      <div className="meter-top"><span>Replies in</span><strong>{Math.round(rate * 100)}%</strong></div>
      <div className="bar" role="img" aria-label={`${Math.round(rate * 100)}% of guests have replied`}>
        <span className="seg-replies" style={{ width: `${Math.min(100, rate * 100)}%` }} />
      </div>
    </div>
  );
}

/** A tiny trend line for KPI tiles. */
export function Sparkline({ values, color = 'var(--basil)' }: { values: number[]; color?: string }) {
  if (values.length < 2) return null;
  const W = 96, H = 34;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * W},${H - 2 - ((v - min) / (max - min || 1)) * (H - 4)}`);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="spark" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={`0,${H} ${pts.join(' ')} ${W},${H}`} fill={color} opacity="0.12" stroke="none" />
      <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
