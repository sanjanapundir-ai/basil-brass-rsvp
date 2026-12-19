import { NextResponse } from 'next/server';
import { applyReplies, findGuestId, getEvent } from '@/lib/engine';
import { errorResponse } from '@/lib/http';
import { parseReplies } from '@/lib/replies-file';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 300;

/**
 * Bulk replies upload. Multipart field "file" (.xlsx or .csv).
 * Each row is applied exactly as if the guest had sent it. Bad rows are reported and skipped;
 * the rest are still recorded.
 *
 * 200 with { total, applied, failed, results: [{ row, guest, ok, error? }] }.
 */
export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const ev = await getEvent(params.id);
    if (!ev) return NextResponse.json({ ok: false, error: `No event ${params.id}.` }, { status: 404 });

    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, error: 'Attach the replies file as a field named "file".' }, { status: 400 });
    }

    const parsed = parseReplies(Buffer.from(await file.arrayBuffer()));
    if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: 422 });

    const results: { row: number; guest: string; ok: boolean; error?: string }[] = [];
    const batch: { row: number; guestId: string; text: string }[] = [];
    for (const r of parsed.rows) {
      if (r.eventId && r.eventId !== ev.id) {
        results.push({ row: r.row, guest: r.guest, ok: false, error: `This row is for ${r.eventId}, not ${ev.id}.` });
        continue;
      }
      const guestId = findGuestId(ev, r.guest);
      if (!guestId) {
        results.push({ row: r.row, guest: r.guest, ok: false, error: `No guest "${r.guest}" in ${ev.id}.` });
        continue;
      }
      batch.push({ row: r.row, guestId, text: r.text });
    }
    // Every row is applied in one locked change, so a sheet of any size is a single save.
    const applied = await applyReplies(ev, batch.map(({ guestId, text }) => ({ guestId, text })), 'email');
    applied.forEach((a, i) => results.push({ row: batch[i].row, guest: a.guestId, ok: a.ok, ...(a.error ? { error: a.error } : {}) }));
    results.sort((a, b) => a.row - b.row);

    const okCount = results.filter((r) => r.ok).length;
    return NextResponse.json({ ok: true, total: results.length, applied: okCount, failed: results.length - okCount, results });
  } catch (err) {
    return errorResponse(err);
  }
}
