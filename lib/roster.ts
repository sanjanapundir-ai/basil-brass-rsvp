import * as XLSX from 'xlsx';

/**
 * Parses and validates the Basil & Brass roster workbook.
 *
 * Expected sheets (names matched case-insensitively):
 *   Guests: guest_id, name, email, vip, and optionally phone (for WhatsApp reminders)
 *   Event:  event_id, event_name, venue_capacity, host_email,
 *           reminder_gap_minutes, rsvp_window_minutes   (exactly one row)
 *
 * Validation never throws. It returns every problem found so the host can
 * fix the file in one pass. When `ok` is false, nothing may be sent to guests.
 */

export interface GuestInput {
  id: string;
  name: string;
  email: string;
  vip: boolean;
  /** E.164 phone number, for WhatsApp. Optional. */
  phone?: string;
}

export interface EventInput {
  id: string;
  name: string;
  capacity: number;
  hostEmail: string;
  reminderGapMinutes: number;
  rsvpWindowMinutes: number;
}

export interface Roster {
  event: EventInput;
  guests: GuestInput[];
}

export type RosterResult =
  | { ok: true; roster: Roster; warnings: string[] }
  | { ok: false; errors: string[]; eventId?: string; hostEmail?: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const GUEST_COLUMNS = ['guest_id', 'name', 'email', 'vip'];
const EVENT_COLUMNS = [
  'event_id',
  'event_name',
  'venue_capacity',
  'host_email',
  'reminder_gap_minutes',
  'rsvp_window_minutes',
];

/**
 * Column names people actually use, in English, Marathi, Hindi and other languages, mapped to the
 * template's names. Matching ignores case, spaces, dots, dashes and underscores.
 */
const HEADER_ALIASES: Record<string, string[]> = {
  guest_id: ['guest_id', 'id', 'guest id', 'guestid', 'sr', 'sr no', 'sr. no.', 'serial', 'serial no', 's no', 'no', 'number', '#', 'क्रमांक', 'अनुक्रमांक', 'अ.क्र.', 'क्र.', 'क्रम', 'आयडी', 'आईडी', 'क्रमांक संख्या'],
  name: ['name', 'guest name', 'full name', 'guest', 'invitee', 'नाव', 'पूर्ण नाव', 'पाहुण्याचे नाव', 'नाम', 'पूरा नाम', 'अतिथि का नाम', 'मेहमान का नाम', 'nombre', 'nom', 'nome', 'имя', 'الاسم', '姓名', '名前', '이름'],
  email: ['email', 'e-mail', 'e mail', 'email id', 'email address', 'mail', 'mail id', 'ईमेल', 'ई-मेल', 'इमेल', 'ईमेल आयडी', 'ईमेल पत्ता', 'ई-मेल पता', 'ईमेल पता', 'correo', 'courriel', 'почта', 'البريد الإلكتروني', '邮箱', '電子メール', '이메일'],
  vip: ['vip', 'v.i.p.', 'is vip', 'important', 'priority', 'व्हीआयपी', 'वीआईपी', 'विशेष', 'खास', 'महत्त्वाचे', 'महत्वपूर्ण'],
  phone: ['phone', 'mobile', 'mobile no', 'mobile number', 'phone number', 'whatsapp', 'whatsapp number', 'contact', 'contact no', 'cell', 'फोन', 'फ़ोन', 'मोबाईल', 'मोबाइल', 'मोबाईल नंबर', 'मोबाइल नंबर', 'संपर्क', 'व्हॉट्सअॅप', 'teléfono', 'téléphone', 'телефон', 'الهاتف', '电话', '電話'],
  event_id: ['event_id', 'event id', 'id', 'कार्यक्रम क्रमांक'],
  event_name: ['event_name', 'event name', 'event', 'name', 'title', 'कार्यक्रमाचे नाव', 'कार्यक्रम', 'कार्यक्रम का नाम'],
  venue_capacity: ['venue_capacity', 'capacity', 'seats', 'venue capacity', 'क्षमता', 'आसन क्षमता', 'जागा'],
  host_email: ['host_email', 'host email', 'host', 'organiser email', 'organizer email', 'यजमान ईमेल', 'मेज़बान ईमेल'],
  reminder_gap_minutes: ['reminder_gap_minutes', 'reminder gap', 'reminder gap minutes', 'reminder minutes', 'reminder'],
  rsvp_window_minutes: ['rsvp_window_minutes', 'rsvp window', 'rsvp window minutes', 'window minutes', 'window'],
};
const squash = (v: string) => v.normalize('NFC').trim().toLowerCase().replace(/[\s._\-–—:()]+/g, '');

function normaliseHeader(value: unknown, columns: string[] = []): string {
  const raw = String(value ?? '').trim();
  const key = squash(raw);
  if (!key) return '';
  // Prefer the columns this sheet expects, so "name" means event_name on the Event sheet.
  for (const col of [...columns, ...Object.keys(HEADER_ALIASES)]) {
    if ((HEADER_ALIASES[col] ?? [col]).some((a) => squash(a) === key)) return col;
  }
  return raw.toLowerCase().replace(/\s+/g, '_');
}

function cell(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

const SHEET_ALIASES: Record<string, string[]> = {
  guests: ['guests', 'guest', 'guest list', 'guestlist', 'invitees', 'पाहुणे', 'पाहुण्यांची यादी', 'मेहमान', 'अतिथि', 'अतिथी', 'यादी', 'invitados', 'invités', 'gäste'],
  event: ['event', 'events', 'event details', 'details', 'कार्यक्रम', 'कार्यक्रम माहिती', 'इव्हेंट', 'evento', 'événement', 'veranstaltung'],
};

function findSheet(wb: XLSX.WorkBook, wanted: string): string | undefined {
  const names = (SHEET_ALIASES[wanted] ?? [wanted]).map(squash);
  return wb.SheetNames.find((n) => names.includes(squash(n)));
}

/** Reads a sheet into header-keyed row objects, skipping fully blank rows. */
function readRows(
  ws: XLSX.WorkSheet,
  columns: string[],
): { missing: string[]; rows: { rowNumber: number; values: Record<string, string> }[] } {
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, blankrows: false, defval: '' });
  if (matrix.length === 0) return { missing: columns, rows: [] };

  const headers = (matrix[0] as unknown[]).map((h) => normaliseHeader(h, columns));
  const missing = columns.filter((c) => !headers.includes(c));
  const rows: { rowNumber: number; values: Record<string, string> }[] = [];

  matrix.slice(1).forEach((raw, index) => {
    const values: Record<string, string> = {};
    headers.forEach((h, i) => {
      if (h) values[h] = cell((raw as unknown[])[i]);
    });
    if (Object.values(values).every((v) => v === '')) return;
    rows.push({ rowNumber: index + 2, values });
  });
  return { missing, rows };
}

function parseYesNo(value: string): boolean | null {
  const v = value.normalize('NFC').trim().toLowerCase();
  if (v === '' || ['no', 'n', 'false', '0', '-', 'नाही', 'नहीं', 'ना', 'नको', 'non', 'nein', 'não', 'нет', 'لا', '否', 'いいえ', '아니요'].includes(v)) return false;
  if (['yes', 'y', 'true', '1', 'vip', '✓', '✔', 'x', 'हो', 'होय', 'हाँ', 'हां', 'हा', 'sí', 'si', 'oui', 'ja', 'sim', 'да', 'نعم', '是', 'はい', '네'].includes(v)) return true;
  return null;
}

/**
 * Normalises a phone number to E.164. Ten-digit numbers are taken as Indian (+91).
 * Returns undefined for an empty cell and null for a number that can't be read.
 */
export function normalisePhone(value: string): string | null | undefined {
  const raw = value.trim();
  if (!raw) return undefined;
  const digits = raw.replace(/[\s().-]/g, '');
  if (/^\+\d{8,15}$/.test(digits)) return digits;
  if (/^0?\d{10}$/.test(digits)) return `+91${digits.slice(-10)}`;
  if (/^91\d{10}$/.test(digits)) return `+${digits}`;
  return null;
}

function parsePositiveInt(value: string): number | null {
  if (!/^\d+$/.test(value.trim())) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

export function validateRoster(buffer: ArrayBuffer | Buffer | Uint8Array): RosterResult {
  let wb: XLSX.WorkBook;
  try {
    wb = XLSX.read(buffer, { type: 'buffer' });
  } catch {
    return { ok: false, errors: ['The file could not be read. Upload an .xlsx workbook.'] };
  }

  const errors: string[] = [];
  const warnings: string[] = [];

  const guestSheet = findSheet(wb, 'guests');
  const eventSheet = findSheet(wb, 'event');
  if (!guestSheet) errors.push('The workbook has no "Guests" sheet.');
  if (!eventSheet) errors.push('The workbook has no "Event" sheet.');
  if (errors.length) return { ok: false, errors };

  // ---- Event sheet ----
  const eventRead = readRows(wb.Sheets[eventSheet!], EVENT_COLUMNS);
  if (eventRead.missing.length) {
    errors.push(`The Event sheet is missing column(s): ${eventRead.missing.join(', ')}.`);
  }
  let event: EventInput | undefined;
  if (eventRead.missing.length === 0) {
    if (eventRead.rows.length === 0) {
      errors.push('The Event sheet has no event row.');
    } else if (eventRead.rows.length > 1) {
      errors.push(`The Event sheet has ${eventRead.rows.length} rows; it must have exactly one.`);
    } else {
      const v = eventRead.rows[0].values;
      const rowErrors: string[] = [];
      if (!v.event_id) rowErrors.push('event_id is empty');
      if (!v.event_name) rowErrors.push('event_name is empty');
      const capacity = parsePositiveInt(v.venue_capacity);
      if (capacity === null) rowErrors.push(`venue_capacity "${v.venue_capacity}" must be a whole number above 0`);
      if (!EMAIL_RE.test(v.host_email ?? '')) rowErrors.push(`host_email "${v.host_email}" is missing or not a valid email`);
      const gap = parsePositiveInt(v.reminder_gap_minutes);
      if (gap === null) rowErrors.push(`reminder_gap_minutes "${v.reminder_gap_minutes}" must be a whole number above 0`);
      const window = parsePositiveInt(v.rsvp_window_minutes);
      if (window === null) rowErrors.push(`rsvp_window_minutes "${v.rsvp_window_minutes}" must be a whole number above 0`);
      if (gap !== null && window !== null && gap >= window) {
        rowErrors.push('reminder_gap_minutes must be less than rsvp_window_minutes, or the reminder would never be sent');
      }
      if (rowErrors.length) {
        errors.push(`Event row ${eventRead.rows[0].rowNumber}: ${rowErrors.join('; ')}.`);
      } else {
        event = {
          id: v.event_id,
          name: v.event_name,
          capacity: capacity!,
          hostEmail: v.host_email,
          reminderGapMinutes: gap!,
          rsvpWindowMinutes: window!,
        };
      }
    }
  }

  // ---- Guests sheet ----
  const guestRead = readRows(wb.Sheets[guestSheet!], GUEST_COLUMNS);
  // A list without a guest_id column gets IDs G0001, G0002... in row order. VIP is optional too.
  if (guestRead.missing.includes('guest_id')) {
    const width = Math.max(3, String(guestRead.rows.length).length);
    guestRead.rows.forEach((r, i) => { r.values.guest_id = `G${String(i + 1).padStart(width, '0')}`; });
    guestRead.missing = guestRead.missing.filter((c) => c !== 'guest_id');
    if (guestRead.rows.length) warnings.push('The guest list had no guest_id column, so IDs were numbered in row order.');
  }
  if (guestRead.missing.includes('vip')) guestRead.missing = guestRead.missing.filter((c) => c !== 'vip');
  if (guestRead.missing.length) {
    errors.push(`The Guests sheet is missing column(s): ${guestRead.missing.join(', ')}.`);
  }
  const guests: GuestInput[] = [];
  if (guestRead.missing.length === 0) {
    if (guestRead.rows.length === 0) {
      errors.push('The Guests sheet is empty. Add at least one guest.');
    }
    const seenIds = new Set<string>();
    for (const { rowNumber, values: v } of guestRead.rows) {
      const where = `Guests row ${rowNumber}`;
      if (!v.guest_id) {
        errors.push(`${where}: guest_id is empty.`);
        continue;
      }
      if (seenIds.has(v.guest_id)) {
        errors.push(`${where}: guest_id ${v.guest_id} appears more than once.`);
        continue;
      }
      seenIds.add(v.guest_id);
      if (!v.name) errors.push(`${where} (${v.guest_id}): name is empty.`);
      if (!v.email) {
        errors.push(`${where} (${v.guest_id}): has no email. Every guest must have one.`);
      } else if (!EMAIL_RE.test(v.email)) {
        errors.push(`${where} (${v.guest_id}): email "${v.email}" is not valid.`);
      }
      const vip = parseYesNo(v.vip ?? '');
      if (vip === null) errors.push(`${where} (${v.guest_id}): vip "${v.vip}" must be Yes or No.`);
      const phone = normalisePhone(v.phone ?? '');
      if (phone === null) errors.push(`${where} (${v.guest_id}): phone "${v.phone}" is not a valid number.`);
      guests.push({ id: v.guest_id, name: v.name, email: v.email, vip: vip === true, ...(phone ? { phone } : {}) });
    }
  }

  if (errors.length || !event) {
    return {
      ok: false,
      errors,
      eventId: event?.id ?? (eventRead.rows[0]?.values.event_id || undefined),
      hostEmail: event?.hostEmail ?? (EMAIL_RE.test(eventRead.rows[0]?.values.host_email ?? '') ? eventRead.rows[0].values.host_email : undefined),
    };
  }

  const vipCount = guests.filter((g) => g.vip).length;
  if (vipCount === 0) warnings.push('No guests are marked as VIP.');
  if (guests.length > event.capacity) {
    warnings.push(`There are ${guests.length} guests and room for ${event.capacity}; some may be waitlisted.`);
  }

  return { ok: true, roster: { event, guests }, warnings };
}
