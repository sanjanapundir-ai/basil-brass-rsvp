import { audit } from './audit';
import { applyReply, findGuestId, getEvent, RsvpError } from './engine';

/**
 * Reading a guest's email reply, wherever it arrived from (the Gmail inbox, a Resend webhook or any
 * relay). The event comes from the [EV-01] tag in the subject; the guest is matched by sender address.
 */
export type InboundResult =
  | { ok: true; eventId: string; guestId: string }
  | { ok: false; reason: 'no-tag' | 'no-event' | 'not-a-guest' | 'closed' | 'empty'; message: string };

export async function applyEmailReply(fromHeader: string, subject: string, text: string): Promise<InboundResult> {
  const from = extractAddress(fromHeader);
  const tag = subject.match(/\[([^\]]+)\]/);
  if (!tag) return { ok: false, reason: 'no-tag', message: 'The subject must include the event ID, for example [EV-01].' };
  const ev = await getEvent(tag[1]);
  if (!ev) return { ok: false, reason: 'no-event', message: `No event ${tag[1]}.` };
  const guestId = findGuestId(ev, from);
  if (!guestId) return { ok: false, reason: 'not-a-guest', message: 'The sender is not on the guest list.' };
  const words = stripQuoted(text);
  if (!words) return { ok: false, reason: 'empty', message: 'The reply has no text of its own.' };
  try {
    await applyReply(ev.id, guestId, words, 'email');
  } catch (err) {
    if (err instanceof RsvpError && err.code === 'CLOSED') return { ok: false, reason: 'closed', message: err.message };
    throw err;
  }
  await audit(`guest:${guestId}`, 'reply.email', ev.id, words.slice(0, 200));
  return { ok: true, eventId: ev.id, guestId };
}

/** Drops the quoted original ("On ... wrote:", "> " lines, signatures) so only the guest's own words are read. */
export function stripQuoted(text: string): string {
  const lines = text.split(/\r?\n/);
  let cut = lines.findIndex((l) => {
    const t = l.trim();
    return /wrote:\s*$/.test(t) || /^-{2,}\s*Original Message/i.test(t) || /^From:\s.+@/.test(t) || t === '--';
  });
  // Gmail wraps the quote header: "On Sat, 19 Dec 2026 at 10:00, Basil & Brass <...>" / "wrote:".
  if (cut > 0 && /^wrote:\s*$/.test(lines[cut].trim()) && /^On\s/.test(lines[cut - 1].trim())) cut -= 1;
  return (cut === -1 ? lines : lines.slice(0, cut)).filter((l) => !l.startsWith('>')).join('\n').trim();
}

export function extractAddress(from: string): string {
  const angle = from.match(/<([^>]+)>/);
  return (angle ? angle[1] : from).trim();
}
