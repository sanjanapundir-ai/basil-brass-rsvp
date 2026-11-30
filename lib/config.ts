/**
 * Runtime configuration, read from environment variables.
 *
 * EMAIL_MODE:
 *   - "simulated" (default): emails are recorded in the app's outbox and
 *     shown in the UI. Nothing leaves the server.
 *   - "resend": emails are sent for real through the Resend API.
 *
 * TIME_MODE (default for new events; can be overridden per upload):
 *   - "real": reminders and the window close follow the wall clock. The
 *     schedule is checked on every request and by /api/cron/tick.
 *   - "manual": the event clock only moves when the host advances it.
 */
export type EmailMode = 'simulated' | 'resend';
export type TimeMode = 'real' | 'manual';

export const config = {
  emailMode: (process.env.EMAIL_MODE === 'resend' ? 'resend' : 'simulated') as EmailMode,
  defaultTimeMode: (process.env.TIME_MODE === 'manual' ? 'manual' : 'real') as TimeMode,
  resendApiKey: process.env.RESEND_API_KEY ?? '',
  emailFrom: process.env.EMAIL_FROM ?? 'Basil & Brass <events@example.com>',
  maxReminders: 2,
};
