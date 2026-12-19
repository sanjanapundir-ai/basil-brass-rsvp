import type React from 'react';
import type { Metadata } from 'next';
import { aiEnabled, aiLabel } from '@/lib/ai';
import { config } from '@/lib/config';
import { dbEnabled } from '@/lib/db';
import { ago, when } from '@/lib/format';
import { whatsappEnabled } from '@/lib/messaging';
import TeamCode from '@/components/TeamCode';
import { browserUnlocked, teamCodeEnabled } from '@/lib/team-server';
import { recentOps, telemetry, type CronRun, type ErrorEntry } from '@/lib/telemetry';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Settings' };

function Check({ ok, label, hint, children }: { ok: boolean; label: string; hint: string; children?: React.ReactNode }) {
  return (
    <li className={ok ? 'ok' : 'missing'}>
      <details className="check-details">
        <summary>
          <span className="dot" aria-hidden>{ok ? '✓' : '!'}</span>
          <div><strong>{label}</strong><div className="subtle">{hint}</div></div>
          <span className="sr-only">{ok ? 'configured' : 'not configured'}. Show details.</span>
          <span className="chev" aria-hidden>›</span>
        </summary>
        <div className="check-body">{children}</div>
      </details>
    </li>
  );
}

const Env = ({ children }: { children: React.ReactNode }) => <code>{children}</code>;

export default async function SettingsPage() {
  const [cron, errors] = await Promise.all([recentOps<CronRun>('cron', 6), recentOps<ErrorEntry>('error', 8)]);
  const env = process.env.VERCEL_ENV ?? 'local';
  const sha = process.env.VERCEL_GIT_COMMIT_SHA;
  const repo = 'sanjanapundir-ai/basil-brass-rsvp';
  const ai = telemetry.ai;
  const unlocked = await browserUnlocked();

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Studio</span>
          <h1>Settings</h1>
          <p className="lead">How the service is set up and running.</p>
        </div>
      </div>

      <div>
        <section className="card" id="team">
          <div className="card-head"><h3>Team code</h3><span className={`pill ${teamCodeEnabled() ? 'ok' : 'plain'}`}>{teamCodeEnabled() ? 'on' : 'off'}</span></div>
          {teamCodeEnabled() ? (
            <>
              <p className="muted">Anyone can look around. Creating events, sending emails, recording replies and deleting need the team code, once per browser (it is remembered for 30 days).</p>
              <TeamCode unlocked={unlocked} />
            </>
          ) : (
            <p className="muted">Off: anyone with the link can create events and send emails. Set <Env>STUDIO_PASSCODE</Env> in Vercel to require a team code.</p>
          )}
        </section>

        <section className="card">
          <div className="card-head"><h3>Configuration</h3></div>
          <ul className="checks">
            <Check ok={dbEnabled()} label="Database" hint={dbEnabled() ? 'Postgres (Neon): events survive restarts' : 'In memory: set DATABASE_URL to keep data'}>
              <p>Every event, guest, message and audit entry is stored in Postgres. Events of any size are kept as one record each and updated under a lock, so two replies arriving together never overwrite each other.</p>
              <p>To change it, set <Env>DATABASE_URL</Env> in Vercel to a Postgres connection string. Without it the studio runs in memory and forgets everything on restart.</p>
            </Check>
            <Check ok={Boolean(process.env.SESSION_SECRET || process.env.RSVP_SECRET)} label="Signed RSVP links" hint="SESSION_SECRET or RSVP_SECRET: guests can only answer for themselves">
              <p>Each guest’s one-click link carries a signature made with this secret. A guest cannot change the link to answer for someone else, and a forged link shows “This link isn’t working”.</p>
              <p>Set <Env>RSVP_SECRET</Env> to a long random value (for example the output of <Env>openssl rand -hex 32</Env>). Changing it later invalidates every link already sent.</p>
            </Check>
            <Check ok={Boolean(process.env.CRON_SECRET)} label="Automatic reminders and updates" hint="CRON_SECRET: reminders, closing the window, confirmations and digests">
              <p>On a schedule the studio sends reminders to guests who haven’t replied, closes the RSVP window, seats guests (VIPs first), emails confirmations and the waitlist, and sends the host the final headcount and daily digest.</p>
              <p>Vercel’s free plan runs this once a day. For reminders every 30 minutes, activate the workflow in <Env>ci/workflows/uptime.yml</Env> and add the same <Env>CRON_SECRET</Env> as a GitHub repository secret. Opening any event page also brings it up to date.</p>
            </Check>
            <Check ok={config.emailMode === 'resend' || (config.emailMode === 'smtp' && Boolean(config.smtp.user && config.smtp.pass))} label="Real email delivery" hint={config.emailMode === 'resend' ? `Resend, from ${config.resendFrom}` : config.emailMode === 'smtp' ? (config.smtp.user && config.smtp.pass ? `${config.smtp.host === 'smtp.gmail.com' ? 'Gmail' : config.smtp.host}, from ${config.emailFrom}${config.resendBackup ? ', with Resend as backup' : ''}` : 'SMTP chosen, but SMTP_USER or SMTP_PASS is missing') : config.emailSetupPending ? 'Gmail chosen, waiting for SMTP_USER and SMTP_PASS. Until then messages are kept in each event’s outbox' : 'Simulated: messages are kept in each event’s outbox'}>
              <p>Invitations, reminders, clarifying questions, update emails, confirmations and the host’s headcount all go through one outbox. Large sends go out 100 emails per request, so lists of any size are fine.</p>
              <p><strong>No domain? Use Gmail.</strong> Turn on 2-Step Verification on a Google account, create an app password, then set <Env>EMAIL_MODE=smtp</Env>, <Env>SMTP_USER</Env> (the Gmail address) and <Env>SMTP_PASS</Env> (the app password) in Vercel and redeploy. It reaches any address, about 500 recipients a day.</p>
              <p><strong>With your own domain, use Resend</strong> for any volume: verify the domain in Resend, then set <Env>EMAIL_MODE=resend</Env>, <Env>RESEND_API_KEY</Env> and <Env>EMAIL_FROM</Env> (for example <Env>Basil &amp; Brass &lt;events@yourdomain.in&gt;</Env>).</p>
              <p>Until one is set up every message is still written, just not delivered, and you can read it in the event’s Messages tab.</p>
            </Check>
            <Check ok={Boolean(process.env.RESEND_WEBHOOK_SECRET || process.env.INBOUND_SECRET)} label="Inbound email replies" hint={process.env.RESEND_WEBHOOK_SECRET ? 'Resend webhook, signature checked' : 'INBOUND_SECRET relay, or RESEND_WEBHOOK_SECRET'}>
              <p>When a guest simply replies to an email, in English, हिंदी, मराठी or any other language, the reply is read and their answer recorded. Unclear replies get one friendly question back.</p>
              <p>Point Resend’s inbound webhook at <Env>/api/inbound</Env> and set <Env>RESEND_WEBHOOK_SECRET</Env>, or relay mail with the <Env>x-inbound-secret</Env> header and <Env>INBOUND_SECRET</Env>.</p>
            </Check>
            <Check ok={whatsappEnabled()} label="WhatsApp" hint={whatsappEnabled() ? 'Twilio' : 'Simulated: set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM'}>
              <p>Guests with a phone number also get their invitation and reminders on WhatsApp, with the same one-click link.</p>
              <p>Set <Env>TWILIO_ACCOUNT_SID</Env>, <Env>TWILIO_AUTH_TOKEN</Env> and <Env>TWILIO_WHATSAPP_FROM</Env> from a Twilio WhatsApp sender.</p>
            </Check>
            <Check ok={aiEnabled()} label="AI assistant and AI reply reading" hint={aiEnabled() ? aiLabel() : 'Set GEMINI_API_KEY or ANTHROPIC_API_KEY'}>
              <p>The assistant answers questions about your events and drafts messages you approve before anything is sent. Replies the rules can’t decide are read by the AI in any language before a clarifying email goes out.</p>
              <p>Set <Env>GEMINI_API_KEY</Env> (Google) or <Env>ANTHROPIC_API_KEY</Env> (Claude) in Vercel and redeploy. Without it, replies are still read in 50+ languages by the built-in rules.</p>
            </Check>
            <Check ok={Boolean(process.env.ALERT_WEBHOOK_URL)} label="Error alerts" hint={process.env.ALERT_WEBHOOK_URL ? 'Posted to your chat webhook' : 'Set ALERT_WEBHOOK_URL (Slack, Discord or Google Chat)'}>
              <p>If a delivery fails or a scheduled run errors, a short alert is posted to your team chat.</p>
              <p>Set <Env>ALERT_WEBHOOK_URL</Env> to an incoming-webhook URL from Slack, Discord or Google Chat.</p>
            </Check>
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
            <dt>AI calls</dt><dd>{ai.calls} ({ai.failures} failed)</dd>
            <dt>Replies read by AI</dt><dd>{ai.replyReadsUsed} of {ai.replyReads}</dd>
            <dt>Assistant questions</dt><dd>{ai.agentRuns}</dd>
          </dl>
          <p className="field-hint">AI counts are for this server instance.</p>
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
