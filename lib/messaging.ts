import { config } from './config';
import type { EventRecord } from './engine';
import { addOutbox, setDelivery, type Channel, type OutboxEntry } from './store';
import { recordError } from './telemetry';

/**
 * Every message the system sends goes through here.
 *
 * The engine queues messages on the event while it changes it. They are recorded and delivered only
 * after the change is saved, so a failed save never sends a stray email, and a message is never lost
 * from the outbox.
 *
 * Email goes through Resend when EMAIL_MODE=resend. WhatsApp goes through Twilio when TWILIO_ACCOUNT_SID,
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
    const live = channel === 'email' ? config.emailMode === 'resend' : whatsappEnabled();
    return { ...m, channel, delivered: live ? 'pending' : 'simulated' };
  });
  await addOutbox(entries);

  for (const e of entries) {
    if (e.delivered !== 'pending') continue;
    try {
      if (e.channel === 'whatsapp') await sendWhatsApp(e);
      else await sendEmail(e);
      await setDelivery(e, 'sent');
    } catch (err) {
      await setDelivery(e, 'failed', err instanceof Error ? err.message.slice(0, 200) : 'delivery failed');
      recordError(`deliver.${e.channel}`, err);
    }
  }
}

async function sendEmail(e: OutboxEntry): Promise<void> {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.resendApiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: config.emailFrom,
      to: [e.to],
      subject: e.subject,
      text: e.body,
      ...(process.env.EMAIL_REPLY_TO ? { reply_to: process.env.EMAIL_REPLY_TO } : {}),
    }),
  });
  if (!res.ok) throw new Error(`Resend responded ${res.status}`);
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
