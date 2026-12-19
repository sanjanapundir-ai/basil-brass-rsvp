import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { secretsMatch } from '@/lib/auth';
import { applyEmailReply, extractAddress } from '@/lib/inbound';
import { errorResponse } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Inbound email webhook. Two ways in:
 *
 *  1. Resend Inbound: point a Resend webhook for `email.received` here and set RESEND_WEBHOOK_SECRET
 *     (the whsec_... signing secret). The signature is checked, then the email body is fetched from
 *     Resend's API with RESEND_API_KEY, because the webhook carries only metadata.
 *  2. Any other relay: POST { from, subject, text } (or { data: {...} }) with x-inbound-secret: INBOUND_SECRET.
 *
 * The event comes from the [EV-01] tag in the subject; the guest is matched by sender address.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const svixSig = request.headers.get('svix-signature');

  if (svixSig) {
    if (!verifySvix(request.headers, raw)) {
      return NextResponse.json({ ok: false, error: 'Bad webhook signature.' }, { status: 401 });
    }
  } else if (!secretsMatch(request.headers.get('x-inbound-secret'), process.env.INBOUND_SECRET)) {
    return NextResponse.json({ ok: false, error: 'Missing or wrong x-inbound-secret header.' }, { status: 401 });
  }

  try {
    const body = JSON.parse(raw || 'null');
    if (!body) return NextResponse.json({ ok: false, error: 'Expected a JSON body.' }, { status: 400 });
    if (body.type && body.type !== 'email.received') return NextResponse.json({ ok: true, ignored: body.type });
    const payload = body.data && typeof body.data === 'object' ? body.data : body;

    const from = extractAddress(Array.isArray(payload.from) ? String(payload.from[0] ?? '') : String(payload.from ?? ''));
    const subject = String(payload.subject ?? '');
    let text = typeof payload.text === 'string' ? payload.text : '';
    if (!text && payload.email_id) text = await fetchResendBody(String(payload.email_id));

    const result = await applyEmailReply(from, subject, text);
    if (!result.ok) {
      const status = { 'no-tag': 422, 'no-event': 404, 'not-a-guest': 404, closed: 409, empty: 422 }[result.reason];
      return NextResponse.json({ ok: false, error: result.message }, { status });
    }
    return NextResponse.json({ ok: true, eventId: result.eventId, guestId: result.guestId });
  } catch (err) {
    if (err instanceof SyntaxError) return NextResponse.json({ ok: false, error: 'Expected a JSON body.' }, { status: 400 });
    return errorResponse(err);
  }
}

/** Svix signature check, as used by Resend webhooks. Rejects anything older than 5 minutes. */
function verifySvix(headers: Headers, body: string): boolean {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  const id = headers.get('svix-id');
  const ts = headers.get('svix-timestamp');
  const sigs = headers.get('svix-signature');
  if (!secret || !id || !ts || !sigs) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  const expected = createHmac('sha256', key).update(`${id}.${ts}.${body}`).digest();
  return sigs.split(' ').some((part) => {
    const [version, sig] = part.split(',');
    if (version !== 'v1' || !sig) return false;
    const given = Buffer.from(sig, 'base64');
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}

async function fetchResendBody(emailId: string): Promise<string> {
  if (!process.env.RESEND_API_KEY) return '';
  const res = await fetch(`https://api.resend.com/emails/receiving/${encodeURIComponent(emailId)}`, {
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
  });
  if (!res.ok) throw new Error(`Resend responded ${res.status} fetching the received email`);
  const email = (await res.json()) as { text?: string | null; html?: string | null };
  if (email.text) return email.text;
  return (email.html ?? '')
    .replace(/<(br|\/p|\/div)\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .trim();
}
