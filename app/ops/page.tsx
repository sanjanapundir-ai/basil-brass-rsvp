import AgentChat from '@/components/AgentChat';
import DigestButton from '@/components/DigestButton';
import { AutoRefresh } from '@/components/EventControls';
import { aiEnabled, AI_MODEL } from '@/lib/ai';
import { config } from '@/lib/config';
import { getEvent, type EventRecord } from '@/lib/engine';
import { portfolioInsights, type EventInsights, type Severity } from '@/lib/insights';
import { events } from '@/lib/store';
import { telemetry } from '@/lib/telemetry';

export const dynamic = 'force-dynamic';

const IST = { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' } as const;
const when = (ms: number) => new Date(ms).toLocaleString('en-IN', IST);
const pct = (x: number) => `${Math.round(x * 100)}%`;

function ago(ms: number): string {
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} d ago`;
}

function closesIn(min: number): string {
  if (min <= 0) return 'closing now';
  if (min < 60) return `closes in ${min} min`;
  if (min < 48 * 60) return `closes in ${Math.round(min / 60)} h`;
  return `closes in ${Math.round(min / 1440)} days`;
}

const HEALTH_LABEL: Record<EventInsights['health'], string> = {
  'at-risk': 'At risk',
  watch: 'Watch',
  'on-track': 'On track',
  closed: 'Closed',
};

function Bar({ value, label, tone }: { value: number; label: string; tone?: 'warn' }) {
  return (
    <div className="bar-row">
      <div className="bar-label"><span>{label}</span><strong>{pct(value)}</strong></div>
      <div className="bar" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <div className={`bar-fill ${tone ?? ''} ${value > 1 ? 'over' : ''}`} style={{ width: `${Math.min(100, value * 100)}%` }} />
      </div>
    </div>
  );
}

function Check({ ok, label, hint }: { ok: boolean; label: string; hint: string }) {
  return (
    <li className={ok ? 'ok' : 'missing'}>
      <span className="dot" aria-hidden>{ok ? '✓' : '!'}</span>
      <div><strong>{label}</strong><span className="subtle"> {hint}</span></div>
    </li>
  );
}

const SEV_LABEL: Record<Severity, string> = { high: 'High', medium: 'Medium', low: 'Low' };

export default async function OpsPage() {
  const list: EventRecord[] = [];
  for (const id of events.keys()) {
    const ev = await getEvent(id);
    if (ev) list.push(ev);
  }
  const p = portfolioInsights(list);
  const t = p.totals;
  const replyRate = t.guests ? t.responded / t.guests : 0;
  const high = p.actions.filter((a) => a.severity === 'high').length;

  const env = process.env.VERCEL_ENV ?? 'local';
  const sha = process.env.VERCEL_GIT_COMMIT_SHA;
  const repo = process.env.VERCEL_GIT_REPO_OWNER && process.env.VERCEL_GIT_REPO_SLUG
    ? `${process.env.VERCEL_GIT_REPO_OWNER}/${process.env.VERCEL_GIT_REPO_SLUG}`
    : 'sanjanapundir-ai/basil-brass-rsvp';
  const ai = telemetry.ai;
  const lastCron = telemetry.cron[0];

  return (
    <>
      <AutoRefresh seconds={30} />
      <div className="page-head">
        <div>
          <h1>Operations</h1>
          <p className="lead" style={{ marginBottom: 0 }}>Every event at a glance, what needs you, and how the service is running.</p>
        </div>
        <span className="subtle">Live · refreshes every 30 s</span>
      </div>

      <section className="tiles" aria-label="Key numbers">
        <div className="tile">
          <span className="tile-label">Open events</span>
          <span className="tile-value">{t.open}<small> / {t.events}</small></span>
          <span className="tile-note">{t.events - t.open} closed</span>
        </div>
        <div className="tile">
          <span className="tile-label">Reply rate</span>
          <span className="tile-value">{pct(replyRate)}</span>
          <span className="tile-note">{t.responded} of {t.guests} guests answered</span>
        </div>
        <div className="tile">
          <span className="tile-label">Seats confirmed</span>
          <span className="tile-value">{t.seatsConfirmed}<small> / {t.capacity}</small></span>
          <span className="tile-note">across open events</span>
        </div>
        <div className={`tile ${high ? 'alert' : ''}`}>
          <span className="tile-label">Needs attention</span>
          <span className="tile-value">{high}</span>
          <span className="tile-note">{t.atRisk} event{t.atRisk === 1 ? '' : 's'} at risk · {p.actions.length} actions total</span>
        </div>
      </section>

      <div className="split">
        <section className="card">
          <h2 className="card-title">Needs attention</h2>
          {p.actions.length === 0 ? (
            <p className="empty">{t.events ? 'Nothing needs you right now. 🎉' : 'No events yet. Upload a guest list on the home page.'}</p>
          ) : (
            <ul className="actions">
              {p.actions.slice(0, 12).map((a, i) => (
                <li key={i}>
                  <span className={`sev ${a.severity}`}>{SEV_LABEL[a.severity]}</span>
                  <div>
                    <div className="action-title">
                      <a href={`/events/${encodeURIComponent(a.eventId)}`}>{a.eventId}</a> · {a.title}
                    </div>
                    <div className="subtle">{a.detail}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h2 className="card-title">Ask the assistant <span className="badge">Claude</span></h2>
          <AgentChat enabled={aiEnabled()} />
        </section>
      </div>

      <h2>Events</h2>
      {p.events.length === 0 ? (
        <p className="subtle">No events on this server yet.</p>
      ) : (
        <div className="event-grid">
          {p.events.map((e) => (
            <article key={e.eventId} className={`event-card ${e.health}`}>
              <header>
                <a href={`/events/${encodeURIComponent(e.eventId)}`} className="event-name">{e.eventId}: {e.name}</a>
                <span className={`health ${e.health}`}>{HEALTH_LABEL[e.health]}</span>
              </header>
              <div className="subtle">
                {e.closed ? 'Window closed' : closesIn(e.minutesToClose)} · {e.timeMode === 'real' ? 'real time' : 'manual clock'}
              </div>
              <Bar label="Replies in" value={e.responseRate} />
              <Bar label={`Seats ${e.seatsConfirmed}/${e.capacity}`} value={e.fill} tone={e.overCapacityBy ? 'warn' : undefined} />
              <div className="counts">
                <span><b>{e.counts.attending}</b> attending</span>
                <span><b>{e.counts.declined}</b> declined</span>
                <span><b>{e.counts.noReply}</b> waiting</span>
                {e.counts.waitlisted > 0 && <span><b>{e.counts.waitlisted}</b> waitlisted</span>}
              </div>
              {e.silentVips.length > 0 && (
                <div className="vip-line">VIPs silent: {e.silentVips.map((g) => g.id).join(', ')}</div>
              )}
              {!e.closed && e.timeMode === 'real' && <DigestButton eventId={e.eventId} />}
            </article>
          ))}
        </div>
      )}

      <h2>Service health</h2>
      <div className="health-grid">
        <section className="card">
          <h3 className="card-title">Deployment</h3>
          <dl className="kv">
            <dt>Environment</dt><dd><span className={`env ${env}`}>{env}</span></dd>
            <dt>Commit</dt>
            <dd>
              {sha ? (
                <a href={`https://github.com/${repo}/commit/${sha}`}>{sha.slice(0, 7)}</a>
              ) : 'local build'}
              {process.env.VERCEL_GIT_COMMIT_MESSAGE && <span className="subtle"> {process.env.VERCEL_GIT_COMMIT_MESSAGE.split('\n')[0]}</span>}
            </dd>
            <dt>Branch</dt><dd>{process.env.VERCEL_GIT_COMMIT_REF ?? '-'}</dd>
            <dt>Region</dt><dd>{process.env.VERCEL_REGION ?? '-'}</dd>
            <dt>Instance up</dt><dd>since {ago(telemetry.bootedAt)}</dd>
          </dl>
          <div className="links">
            <a href={`https://github.com/${repo}`}>GitHub repo ↗</a>
            <a href="https://vercel.com/22-0b11/basil-brass-rsvp">Vercel project ↗</a>
            <a href="/api/health">Health check ↗</a>
          </div>
        </section>

        <section className="card">
          <h3 className="card-title">Configuration</h3>
          <ul className="checks">
            <Check ok={Boolean(process.env.HOST_PASSWORD && process.env.SESSION_SECRET)} label="Host sign-in" hint="HOST_PASSWORD, SESSION_SECRET" />
            <Check ok={Boolean(process.env.CRON_SECRET)} label="Daily cron" hint="CRON_SECRET" />
            <Check ok={Boolean(process.env.API_KEY)} label="API access for scripts" hint="API_KEY" />
            <Check ok={Boolean(process.env.INBOUND_SECRET)} label="Inbound email replies" hint="INBOUND_SECRET" />
            <Check ok={config.emailMode === 'resend'} label="Real email delivery" hint={config.emailMode === 'resend' ? 'Resend' : 'simulated: kept in the outbox'} />
            <Check ok={aiEnabled()} label="Claude assistant and AI reply reading" hint={aiEnabled() ? AI_MODEL : 'ANTHROPIC_API_KEY'} />
          </ul>
        </section>

        <section className="card">
          <h3 className="card-title">Automation</h3>
          <dl className="kv">
            <dt>Last cron run</dt>
            <dd>{lastCron ? `${ago(lastCron.at)} · ${lastCron.processed} events, ${lastCron.digests} digests, ${lastCron.durationMs} ms` : 'not on this instance yet'}</dd>
            <dt>Schedule</dt><dd>daily, 06:00 UTC</dd>
            <dt>Claude calls</dt><dd>{ai.calls} ({ai.failures} failed){ai.lastLatencyMs !== null && <span className="subtle"> · last {ai.lastLatencyMs} ms</span>}</dd>
            <dt>Replies read by AI</dt><dd>{ai.replyReadsUsed} used of {ai.replyReads} checked</dd>
            <dt>Assistant questions</dt><dd>{ai.agentRuns}</dd>
          </dl>
        </section>

        <section className="card">
          <h3 className="card-title">Recent errors</h3>
          {telemetry.errors.length === 0 ? (
            <p className="empty">None on this instance.</p>
          ) : (
            <ul className="plain">
              {telemetry.errors.slice(0, 6).map((e, i) => (
                <li key={i}><span className="subtle">{when(e.at)} · {e.where}</span><br />{e.message}</li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <p className="subtle" style={{ marginTop: 18 }}>
        Events and these counters live in this server instance’s memory, so a cold start on Vercel resets them.
        Build logs, request logs and older deployments are in the Vercel project.
      </p>
    </>
  );
}
