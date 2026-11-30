import { config } from './config';
import { outbox } from './store';

/**
 * Every message the system sends goes through `sendMail`. It is always
 * recorded in the outbox (so the UI and tests can see it). In "resend" mode
 * it is also delivered through the Resend API.
 */
export interface Mail {
  eventId: string;
  to: string;
  subject: string;
  body: string;
  /** Logical time the message belongs to (ms since epoch). */
  at: number;
}

export async function sendMail(mail: Mail): Promise<void> {
  if (!mail.subject.startsWith(`[${mail.eventId}]`)) {
    throw new Error(`Subject must start with the event ID: ${mail.subject}`);
  }
  outbox.push({ ...mail, delivered: config.emailMode === 'resend' ? 'pending' : 'simulated' });

  if (config.emailMode !== 'resend') return;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: config.emailFrom,
      to: [mail.to],
      subject: mail.subject,
      text: mail.body,
    }),
  });
  const entry = outbox[outbox.length - 1];
  if (!res.ok) {
    entry.delivered = 'failed';
    entry.error = `Resend responded ${res.status}`;
    console.error('Email delivery failed', entry.error, mail.subject);
  } else {
    entry.delivered = 'sent';
  }
}
