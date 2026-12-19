import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import { config } from './config';
import { applyEmailReply } from './inbound';
import { recordError } from './telemetry';

/**
 * Reads guests' email replies straight from the studio's Gmail inbox (the same address and app
 * password used to send), so a guest who just hits "Reply" is counted too.
 *
 * Runs on every scheduler tick. It looks at unread mail from the last 14 days whose subject carries
 * an event tag like [EV-01], applies each one as that guest's reply, and marks it read so it is
 * never counted twice. Other mail is left untouched and unread.
 */
export interface InboxRun {
  enabled: boolean;
  checked: number;
  applied: number;
  skipped: { subject: string; reason: string }[];
  error?: string;
}

export function inboxEnabled(): boolean {
  return config.emailMode === 'smtp' && Boolean(config.smtp.user && config.smtp.pass) && process.env.READ_GMAIL_REPLIES !== 'off';
}

export async function readGmailReplies(limit = 200): Promise<InboxRun> {
  const run: InboxRun = { enabled: inboxEnabled(), checked: 0, applied: 0, skipped: [] };
  if (!run.enabled) return run;

  const client = new ImapFlow({
    host: process.env.IMAP_HOST || 'imap.gmail.com',
    port: Number(process.env.IMAP_PORT || 993),
    secure: true,
    auth: { user: config.smtp.user, pass: config.smtp.pass },
    logger: false,
  });

  try {
    await client.connect();
    const lock = await client.getMailboxLock('INBOX');
    try {
      const since = new Date(Date.now() - 14 * 86_400_000);
      const found = await client.search({ seen: false, since, subject: '[' }, { uid: true });
      const uids = (Array.isArray(found) ? found : []).slice(-limit);
      for (const uid of uids) {
        const msg = await client.fetchOne(String(uid), { source: true }, { uid: true });
        if (!msg || !msg.source) continue;
        const mail = await simpleParser(msg.source);
        const subject = mail.subject ?? '';
        if (!/\[[^\]]+\]/.test(subject)) continue; // not about an event: leave it unread
        run.checked += 1;
        const from = mail.from?.value?.[0]?.address ?? mail.from?.text ?? '';
        const text = mail.text || htmlToText(typeof mail.html === 'string' ? mail.html : '');
        const result = await applyEmailReply(from, subject, text);
        if (result.ok) run.applied += 1;
        else run.skipped.push({ subject: subject.slice(0, 80), reason: result.message });
        // Read either way, so a reply that cannot be matched is not retried forever.
        await client.messageFlagsAdd(String(uid), ['\\Seen'], { uid: true });
      }
    } finally {
      lock.release();
    }
  } catch (err) {
    run.error = err instanceof Error ? err.message.slice(0, 200) : 'Could not read the inbox.';
    recordError('inbox.gmail', err);
  } finally {
    await client.logout().catch(() => undefined);
  }
  return run;
}

function htmlToText(html: string): string {
  return html
    .replace(/<(br|\/p|\/div)\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .trim();
}
