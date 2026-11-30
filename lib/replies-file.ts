import * as XLSX from 'xlsx';

/**
 * Reads a replies sheet (.xlsx or .csv) for bulk upload.
 *
 * Columns (names matched case-insensitively):
 *   guest_id or email  - which guest (required)
 *   reply or text      - what they wrote (required; may be blank, which is treated as unclear)
 *   event_id           - optional; if present it must match the event the sheet is uploaded to
 */

export interface ReplyRow {
  row: number;
  eventId: string | null;
  guest: string;
  text: string;
}

export type ParsedReplies =
  | { ok: true; rows: ReplyRow[] }
  | { ok: false; error: string };

const norm = (v: unknown) => String(v ?? '').trim().toLowerCase().replace(/\s+/g, '_');
const cell = (v: unknown) => (v === null || v === undefined ? '' : String(v).trim());

export function parseReplies(buffer: Buffer): ParsedReplies {
  let wb: XLSX.WorkBook;
  try {
    wb = XLSX.read(buffer, { type: 'buffer' });
  } catch {
    return { ok: false, error: 'The file could not be read. Upload an .xlsx or .csv file.' };
  }
  const sheetName = wb.SheetNames.find((n) => n.trim().toLowerCase() === 'replies') ?? wb.SheetNames[0];
  if (!sheetName) return { ok: false, error: 'The file has no sheets.' };

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sheetName], { header: 1, blankrows: false, defval: '' });
  if (matrix.length === 0) return { ok: false, error: 'The replies sheet is empty.' };

  const headers = (matrix[0] as unknown[]).map(norm);
  const guestCol = headers.findIndex((h) => h === 'guest_id' || h === 'email' || h === 'guest');
  const replyCol = headers.findIndex((h) => h === 'reply' || h === 'text' || h === 'reply_text');
  const eventCol = headers.indexOf('event_id');

  if (guestCol === -1) return { ok: false, error: 'The replies sheet needs a guest_id (or email) column.' };
  if (replyCol === -1) return { ok: false, error: 'The replies sheet needs a reply column.' };

  const rows: ReplyRow[] = [];
  matrix.slice(1).forEach((raw, index) => {
    const values = raw as unknown[];
    const guest = cell(values[guestCol]);
    const text = cell(values[replyCol]);
    const eventId = eventCol === -1 ? '' : cell(values[eventCol]);
    if (!guest && !text && !eventId) return;
    rows.push({ row: index + 2, eventId: eventId || null, guest, text });
  });

  if (rows.length === 0) return { ok: false, error: 'The replies sheet has no reply rows.' };
  return { ok: true, rows };
}
