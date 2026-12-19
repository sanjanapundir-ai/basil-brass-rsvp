import nodemailer, { type Transporter } from 'nodemailer';
import { config } from './config';
import type { EventRecord } from './engine';
import { addOutbox, emailsSentLastDay, setDelivery, setDeliveryMany, type Channel, type OutboxEntry } from './store';
import { recordError } from './telemetry';

/**
 * Every message the system sends goes through here.
 *
 * The engine queues messages on the event while it changes it. They are recorded and delivered only
 * after the change is saved, so a failed save never sends a stray email, and a message is never lost
 * from the outbox.
 *
 * Email goes through Resend when EMAIL_MODE=resend, or any SMTP server (such as Gmail) when EMAIL_MODE=smtp. WhatsApp goes through Twilio when TWILIO_ACCOUNT_SID,
 * TWILIO_AUTH_TOKEN and TWILIO_WHATSAPP_FROM are set. Otherwise messages are simulated: kept in the
 * outbox and shown in the app.
 */
export interface Mail {
  eventId: string;
  to: string;
  subject: string;
  body: string;
  /** Logical time the message belongs to (ms since epoch). */
  at: number;
  guestId?: string;
  channel?: Channel;
}

type Queued = EventRecord & { _queue?: Mail[] };

export function queueMail(ev: EventRecord, mail: Mail): void {
  if (!mail.subject.startsWith(`[${mail.eventId}]`)) {
    throw new Error(`Subject must start with the event ID: ${mail.subject}`);
  }
  const q = ev as Queued;
  (q._queue ??= []).push(mail);
}

export function whatsappEnabled(): boolean {
  return Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_WHATSAPP_FROM);
}

/** Records and delivers everything queued on the event. Call after the event is saved. */
export async function flushQueue(ev: EventRecord): Promise<void> {
  const q = ev as Queued;
  const mails = q._queue ?? [];
  delete q._queue;
  if (!mails.length) return;

  const entries: OutboxEntry[] = mails.map((m) => {
    const channel = m.channel ?? 'email';
    const live = channel === 'email' ? config.emailMode !== 'simulated' : whatsappEnabled();
    return { ...m, channel, delivered: live ? 'pending' : 'simulated' };
  });
  await addOutbox(entries);

  const pending = entries.filter((e) => e.delivered === 'pending');
  const emails = pending.filter((e) => e.channel !== 'whatsapp');

  // Daily limit: stay under the mail provider's cap (Gmail allows about 500 a day) and stop a
  // runaway or misused upload from getting the sending account suspended.
  if (emails.length) {
    const room = Math.max(0, config.emailDailyLimit - (await emailsSentLastDay()));
    if (emails.length > room) {
      const over = emails.splice(room);
      await setDeliveryMany(
        over,
        'failed',
        `Daily email limit reached (${config.emailDailyLimit} in 24 hours). Not sent; send again tomorrow or raise EMAIL_DAILY_LIMIT.`,
      );
      recordError('deliver.email', new Error(`Daily email limit: ${over.length} message(s) held back`));
    }
  }
  const whatsapps = pending.filter((e) => e.channel === 'whatsapp');

  // Email over SMTP (Gmail and others): one message each, over a small pool of connections.
  if (config.emailMode === 'smtp') {
    await inParallel(emails, 3, async (e) => {
      try {
        await sendSmtp(e);
        await setDelivery(e, 'sent');
      } catch (err) {
        recordError('deliver.email', err);
        const gmailError = err instanceof Error ? err.message : 'delivery failed';
        if (config.resendBackup) {
          try {
            await sendEmail(e);
            await setDelivery(e, 'sent');
            return;
          } catch (backupErr) {
            recordError('deliver.email.resend', backupErr);
            const why = backupErr instanceof Error ? backupErr.message : 'failed';
            await setDelivery(e, 'failed', `Gmail: ${gmailError.slice(0, 90)} | Resend: ${why.slice(0, 100)}`);
            return;
          }
        }
        await setDelivery(e, 'failed', gmailError.slice(0, 200));
      }
    });
    emails.length = 0;
  }

  // Email through Resend: the batch endpoint takes 100 messages a call, so 10,000 invitations are 100 requests.
  for (let i = 0; i < emails.length; i += 100) {
    const chunk = emails.slice(i, i + 100);
    try {
      if (chunk.length === 1) await sendEmail(chunk[0]);
      else await sendEmailBatch(chunk);
      await setDeliveryMany(chunk, 'sent');
    } catch (err) {
      await setDeliveryMany(chunk, 'failed', err instanceof Error ? err.message.slice(0, 200) : 'delivery failed');
      recordError('deliver.email', err);
    }
  }

  // WhatsApp: one message per request, 8 at a time.
  await inParallel(whatsapps, 8, async (e) => {
    try {
      await sendWhatsApp(e);
      await setDelivery(e, 'sent');
    } catch (err) {
      await setDelivery(e, 'failed', err instanceof Error ? err.message.slice(0, 200) : 'delivery failed');
      recordError('deliver.whatsapp', err);
    }
  });
}

async function inParallel<T>(items: T[], limit: number, fn: (item: T) => Promise<void>): Promise<void> {
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) await fn(items[next++]);
  });
  await Promise.all(workers);
}

function emailPayload(e: OutboxEntry) {
  // Replies go to the studio's own address (EMAIL_REPLY_TO, else the Gmail account) even when Resend sends.
  const replyTo = process.env.EMAIL_REPLY_TO || (config.smtp.user || undefined);
  return {
    from: config.resendFrom,
    to: [e.to],
    subject: e.subject,
    text: e.body,
    ...(replyTo ? { reply_to: replyTo } : {}),
  };
}

let smtpTransport: Transporter | null = null;
function smtp(): Transporter {
  smtpTransport ??= nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.port === 465,
    pool: true,
    maxConnections: 3,
    auth: { user: config.smtp.user, pass: config.smtp.pass },
  });
  return smtpTransport;
}

async function sendSmtp(e: OutboxEntry): Promise<void> {
  if (!config.smtp.user || !config.smtp.pass) throw new Error('SMTP_USER and SMTP_PASS are not set.');
  await smtp().sendMail({
    from: config.emailFrom,
    to: e.to,
    subject: e.subject,
    text: e.body,
    ...(process.env.EMAIL_REPLY_TO ? { replyTo: process.env.EMAIL_REPLY_TO } : {}),
  });
}

async function sendEmailBatch(chunk: OutboxEntry[]): Promise<void> {
  const res = await fetch('https://api.resend.com/emails/batch', {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.resendApiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(chunk.map(emailPayload)),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 160)}`);
}

async function sendEmail(e: OutboxEntry): Promise<void> {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.resendApiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(emailPayload(e)),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 160)}`);
}

async function sendWhatsApp(e: OutboxEntry): Promise<void> {
  const sid = process.env.TWILIO_ACCOUNT_SID!;
  const auth = Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64');
  const form = new URLSearchParams({
    From: `whatsapp:${process.env.TWILIO_WHATSAPP_FROM}`,
    To: `whatsapp:${e.to}`,
    Body: e.body,
  });
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form,
  });
  if (!res.ok) throw new Error(`Twilio responded ${res.status}`);
}

/** Sends one message that belongs to no saved event (for example, an upload problem sent to the host). */
export async function sendStandalone(mail: Mail): Promise<void> {
  const holder = { _queue: [mail] } as unknown as EventRecord;
  await flushQueue(holder);
}
