import type { Metadata } from 'next';
import PasswordForm from '@/components/PasswordForm';
import { aiEnabled, AI_MODEL } from '@/lib/ai';
import { config } from '@/lib/config';
import { dbEnabled } from '@/lib/db';
import { ago, when } from '@/lib/format';
import { whatsappEnabled } from '@/lib/messaging';
import { requireUser } from '@/lib/session';
import { recentOps, telemetry, type CronRun, type ErrorEntry } from '@/lib/telemetry';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Settings' };

function Check({ ok, label, hint }: { ok: boolean; label: string; hint: string }) {
  return (
    <li className={ok ? 'ok' : 'missing'}>
      <span className="dot" aria-hidden>{ok ? '✓' : '!'}</span>
      <div><strong>{label}</strong><div className="subtle">{hint}</div></div>
      <span className="sr-only">{ok ? 'configured' : 'not configured'}</span>
    </li>
  );
}

export default async function SettingsPage() {
  const user = await requireUser('/settings');
  const [cron, errors] = await Promise.all([recentOps<CronRun>('cron', 6), recentOps<ErrorEntry>('error', 8)]);
  const env = process.env.VERCEL_ENV ?? 'local';
  const sha = process.env.VERCEL_GIT_COMMIT_SHA;
  const repo = 'sanjanapundir-ai/basil-brass-rsvp';
  const ai = telemetry.ai;

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Studio</span>
          <h1>Settings</h1>
          <p className="lead">Your account, and how the service is running.</p>
        </div>
      </div>

      <div className="split">
        <section className="card">
          <div className="card-head"><h3>Your account</h3></div>
          <dl className="kv" style={{ marginBottom: 20 }}>
            <dt>Name</dt><dd>{user.name}</dd>
            <dt>Email</dt><dd>{user.email}</dd>
            <dt>Role</dt><dd style={{ textTransform: 'capitalize' }}>{user.role}</dd>
          </dl>
          <PasswordForm />
        </section>

        <section className="card">
          <div className="card-head"><h3>Configuration</h3></div>
          <ul className="checks">
            <Check ok={dbEnabled()} label="Database" hint={dbEnabled() ? 'Postgres (Neon): events survive restarts' : 'In memory: set DATABASE_URL to keep data'} />
            <Check ok={Boolean(process.env.SESSION_SECRET)} label="Host sign-in" hint="Personal accounts, rate-limited" />
            <Check ok={Boolean(process.env.CRON_SECRET)} label="Daily cron" hint="Reminders, closing and digests" />
            <Check ok={config.emailMode === 'resend'} label="Real email delivery" hint={config.emailMode === 'resend' ? 'Resend' : 'Simulated: messages are kept in each event’s outbox'} />
            <Check ok={Boolean(process.env.RESEND_WEBHOOK_SECRET || process.env.INBOUND_SECRET)} label="Inbound email replies" hint={process.env.RESEND_WEBHOOK_SECRET ? 'Resend webhook, signature checked' : 'INBOUND_SECRET relay, or RESEND_WEBHOOK_SECRET'} />
            <Check ok={whatsappEnabled()} label="WhatsApp" hint={whatsappEnabled() ? 'Twilio' : 'Simulated: set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM'} />
            <Check ok={aiEnabled()} label="Claude assistant and AI reply reading" hint={aiEnabled() ? AI_MODEL : 'Set ANTHROPIC_API_KEY'} />
            <Check ok={Boolean(process.env.ALERT_WEBHOOK_URL)} label="Error alerts" hint={process.env.ALERT_WEBHOOK_URL ? 'Posted to your chat webhook' : 'Set ALERT_WEBHOOK_URL (Slack, Discord or Google Chat)'} />
          </ul>
        </section>
      </div>

      <div className="section-title"><h2>Service health</h2></div>
      <div className="grid-3">
        <section className="card">
          <div className="card-head"><h3>Deployment</h3><span className={`pill ${env === 'production' ? 'ok' : 'plain'}`}>{env}</span></div>
          <dl className="kv">
            <dt>Commit</dt><dd>{sha ? <a href={`https://github.com/${repo}/commit/${sha}`}>{sha.slice(0, 7)}</a> : 'local build'}</dd>
            <dt>Message</dt><dd className="subtle">{process.env.VERCEL_GIT_COMMIT_MESSAGE?.split('\n')[0] ?? '–'}</dd>
            <dt>Region</dt><dd>{process.env.VERCEL_REGION ?? '–'}</dd>
            <dt>Instance</dt><dd>up {ago(telemetry.bootedAt).replace(' ago', '')}</dd>
          </dl>
          <div className="links">
            <a href={`https://github.com/${repo}`}>GitHub ↗</a>
            <a href="https://vercel.com/22-0b11/basil-brass-rsvp">Vercel ↗</a>
            <a href="/api/health">Health check ↗</a>
          </div>
        </section>
        <section className="card">
          <div className="card-head"><h3>Automation</h3></div>
          {cron.length === 0 ? <p className="muted">No cron runs recorded yet. It runs daily at 11:30 IST.</p> : (
            <ul className="plain">
              {cron.map((c, i) => <li key={i}><b>{ago(c.at)}</b><span className="subtle"> · {c.processed} events, {c.digests} digests, {c.durationMs} ms</span></li>)}
            </ul>
          )}
          <hr className="rule" />
          <dl className="kv">
            <dt>Claude calls</dt><dd>{ai.calls} ({ai.failures} failed)</dd>
            <dt>Replies read by AI</dt><dd>{ai.replyReadsUsed} of {ai.replyReads}</dd>
            <dt>Assistant questions</dt><dd>{ai.agentRuns}</dd>
          </dl>
          <p className="field-hint">Claude counts are for this server instance.</p>
        </section>
        <section className="card">
          <div className="card-head"><h3>Recent errors</h3></div>
          {errors.length === 0 ? <p className="muted">None. All quiet.</p> : (
            <ul className="plain">
              {errors.map((e, i) => <li key={i}><span className="subtle">{when(e.at)} · {e.where}</span><br />{e.message}</li>)}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
