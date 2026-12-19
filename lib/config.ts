/**
 * Runtime configuration, read from environment variables.
 *
 * EMAIL_MODE:
 *   - "simulated" (default): emails are recorded in the app's outbox and
 *     shown in the UI. Nothing leaves the server.
 *   - "resend": emails are sent for real through the Resend API (needs a verified domain to reach
 *     any address).
 *   - "smtp": emails are sent for real through any SMTP server, for example a Gmail account with an
 *     app password (SMTP_USER, SMTP_PASS; SMTP_HOST defaults to smtp.gmail.com). No domain needed,
 *     reaches any address, about 500 recipients a day on a free Gmail account.
 *
 * TIME_MODE (default for new events; can be overridden per upload):
 *   - "real": reminders and the window close follow the wall clock. The
 *     schedule is checked on every request and by /api/cron/tick.
 *   - "manual": the event clock only moves when the host advances it.
 */
export type EmailMode = 'simulated' | 'resend' | 'smtp';
export type TimeMode = 'real' | 'manual';

const requestedEmailMode = (['resend', 'smtp'].includes(process.env.EMAIL_MODE ?? '') ? process.env.EMAIL_MODE : 'simulated') as EmailMode;
// Gmail (smtp) chosen but its login not added yet: keep simulating rather than failing every email,
// so a deploy never breaks delivery. Real sending starts on the first deploy after both are set.
const smtpReady = Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

const resendReady = Boolean(process.env.RESEND_API_KEY);

export const config = {
  // Gmail not set up but a Resend key is: send through Resend. Neither: simulate.
  emailMode: (requestedEmailMode === 'smtp' && !smtpReady ? (resendReady ? 'resend' : 'simulated') : requestedEmailMode) as EmailMode,
  /** True when EMAIL_MODE=smtp but SMTP_USER or SMTP_PASS is missing (email is simulated meanwhile). */
  emailSetupPending: requestedEmailMode === 'smtp' && !smtpReady && !resendReady,
  /** In Gmail mode, a message Gmail refuses is retried through Resend when RESEND_API_KEY is set. */
  resendBackup: requestedEmailMode === 'smtp' && smtpReady && resendReady,
  /** Resend only sends from a verified domain; without one it must use its shared test sender. */
  resendFrom:
    process.env.RESEND_FROM ||
    (requestedEmailMode === 'resend' && process.env.EMAIL_FROM ? process.env.EMAIL_FROM : 'Basil & Brass <onboarding@resend.dev>'),
  /** Most emails sent in 24 hours; extra ones are marked failed. Gmail allows about 500 a day, Resend's free plan 100. */
  emailDailyLimit: Number(process.env.EMAIL_DAILY_LIMIT) > 0 ? Number(process.env.EMAIL_DAILY_LIMIT) : requestedEmailMode === 'resend' ? 100 : 450,
  defaultTimeMode: (process.env.TIME_MODE === 'manual' ? 'manual' : 'real') as TimeMode,
  resendApiKey: process.env.RESEND_API_KEY ?? '',
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 465),
    user: process.env.SMTP_USER ?? '',
    // Google shows app passwords in groups of four ("abcd efgh ijkl mnop"); the spaces are not part of it.
    pass: (process.env.SMTP_PASS ?? '').replace(/\s+/g, ''),
  },
  emailFrom:
    process.env.EMAIL_FROM ??
    (process.env.EMAIL_MODE === 'smtp' && process.env.SMTP_USER ? `Basil & Brass <${process.env.SMTP_USER}>` : 'Basil & Brass <events@example.com>'),
  maxReminders: 2,
};
