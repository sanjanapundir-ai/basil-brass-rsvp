// Generates the test sheets for the Basil & Brass dashboard.
//
//   node scripts/generate-samples.mjs
//
// Writes public/samples/*.xlsx and public/samples/manifest.json. The output is
// deterministic (seeded), so the same files come out every time.
//
// Three kinds of sheet:
//   roster   - a guest list in the Basil & Brass template layout (Guests + Event sheets)
//   replies  - guests' replies to a roster (event_id, guest_id, reply), uploaded to a running event
//   invalid  - rosters that must be rejected, each with one specific problem
//
// All emails use @example.com, the domain reserved for documentation, so no real person is contacted.

import * as XLSX from 'xlsx';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public', 'samples');
mkdirSync(outDir, { recursive: true });

// ---------------------------------------------------------------------------
// Seeded random numbers, so the sheets are reproducible.
// ---------------------------------------------------------------------------
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = ['Asha', 'Rahul', 'Neha', 'Vikram', 'Priya', 'Arjun', 'Meera', 'Sanjay', 'Ananya', 'Karan',
  'Ishita', 'Rohan', 'Kavya', 'Aditya', 'Sneha', 'Nikhil', 'Divya', 'Farhan', 'Zoya', 'Tara',
  'Gaurav', 'Ritika', 'Manish', 'Pooja', 'Siddharth', 'Lakshmi', 'Varun', 'Ayesha', 'Harsh', 'Nisha'];
const LAST = ['Joshi', 'Patil', 'Kulkarni', 'Deshmukh', 'Sharma', 'Iyer', 'Nair', 'Mehta', 'Shah', 'Gokhale',
  'Pawar', 'Kale', 'Bhosale', 'Rao', 'Menon', 'Khan', 'Fernandes', 'Desai', 'Chopra', 'Bhat'];

function pick(rand, list) {
  return list[Math.floor(rand() * list.length)];
}

/** Builds guest rows: [guest_id, name, email, vip]. The first `vips` guests are VIPs. */
function makeGuests(count, vips, rand, emailTag) {
  return Array.from({ length: count }, (_, i) => {
    const id = `G${String(i + 1).padStart(3, '0')}`;
    const first = pick(rand, FIRST);
    const last = pick(rand, LAST);
    const email = `${first}.${last}${emailTag}${i + 1}@example.com`.toLowerCase();
    return { id, name: `${first} ${last}`, email, vip: i < vips ? 'Yes' : 'No' };
  });
}

const GUEST_HEADER = ['guest_id', 'name', 'email', 'vip'];
const EVENT_HEADER = ['event_id', 'event_name', 'venue_capacity', 'host_email', 'reminder_gap_minutes', 'rsvp_window_minutes'];

function workbook(sheets) {
  const wb = XLSX.utils.book_new();
  for (const [name, rows] of sheets) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), name);
  }
  return wb;
}

function rosterSheets({ id, name, capacity, host, gap, window }, guests) {
  return [
    ['Guests', [GUEST_HEADER, ...guests.map((g) => [g.id, g.name, g.email, g.vip])]],
    ['Event', [EVENT_HEADER, [id, name, capacity, host, gap, window]]],
  ];
}

function writeWorkbook(file, sheets) {
  XLSX.writeFile(workbook(sheets), path.join(outDir, file), { bookType: 'xlsx' });
}

const manifest = [];
const rosterCache = {};

// ---------------------------------------------------------------------------
// Roster sheets that should be accepted.
// ---------------------------------------------------------------------------
const rosters = [
  {
    file: 'roster-ev-02-leadership-offsite.xlsx',
    event: { id: 'EV-02', name: 'Leadership Offsite 2026', capacity: 80, host: 'offsite.host@example.com', gap: 15, window: 60 },
    guestCount: 120,
    vips: 6,
    seed: 2,
    title: 'Leadership offsite (over capacity)',
    description: '120 guests for 80 seats, 6 VIPs. Exercises waitlisting and VIP priority.',
    expect: 'Accepted. Invitations to 120 guests. At close, seats are capped at 80 and the rest are waitlisted.',
  },
  {
    file: 'roster-ev-03-mehta-dinner.xlsx',
    event: { id: 'EV-03', name: 'Client Dinner: Mehta Family Office', capacity: 40, host: 'dinner.host@example.com', gap: 10, window: 30 },
    guestCount: 35,
    vips: 2,
    seed: 3,
    title: 'Client dinner (under capacity)',
    description: '35 guests for 40 seats, 2 VIPs. Short window, so reminders fire quickly.',
    expect: 'Accepted. Invitations to 35 guests. Everyone who replies is seated; no waitlist unless plus-ones overflow.',
  },
  {
    file: 'roster-ev-04-annual-gala.xlsx',
    event: { id: 'EV-04', name: 'Annual Gala Dinner', capacity: 60, host: 'gala.host@example.com', gap: 20, window: 60 },
    guestCount: 60,
    vips: 3,
    seed: 4,
    title: 'Annual gala (exact fit)',
    description: '60 guests for exactly 60 seats, 3 VIPs. Plus-ones will push some parties over.',
    expect: 'Accepted. Invitations to 60 guests. Parties that would exceed 60 seats are waitlisted.',
  },
  {
    file: 'roster-ev-05-edge-cases.xlsx',
    event: { id: 'EV-05', name: 'Edge Cases: Mixed Formats', capacity: 25, host: 'edge.host@example.com', gap: 5, window: 20 },
    guestCount: 14,
    vips: 0,
    seed: 5,
    title: 'Messy but valid roster',
    description: 'Blank rows, VIP written as Y/yes/n/blank, accented names, upper-case emails. Must still be read correctly.',
    expect: 'Accepted with the VIP values normalised. Blank rows ignored. No validation errors.',
    messy: true,
  },
];

for (const r of rosters) {
  const rand = makeRng(r.seed * 7919);
  let guests = makeGuests(r.guestCount, r.vips, rand, '.');
  let sheets = rosterSheets(r.event, guests);

  if (r.messy) {
    const vipValues = ['Y', 'yes', 'n', '', 'No', 'TRUE', 'no', 'Yes', 'N', '', 'y', 'No', 'Yes', 'no'];
    const names = ["Zoë D'Souza", 'Ananya Iyer-Rao', 'Jürgen Müller', 'Priya  Nair ', 'Sai Kiran'];
    guests = guests.map((g, i) => ({
      ...g,
      name: names[i % names.length] + (i >= names.length ? ` ${i}` : ''),
      email: i % 3 === 0 ? g.email.toUpperCase() : g.email,
      vip: vipValues[i],
    }));
    const row = (g) => [g.id, g.name, g.email, g.vip];
    const blank = ['', '', '', ''];
    sheets = [
      ['Guests', [GUEST_HEADER, row(guests[0]), blank, ...guests.slice(1, 7).map(row), blank, ...guests.slice(7).map(row)]],
      ['Event', [EVENT_HEADER, [r.event.id, r.event.name, r.event.capacity, r.event.host, r.event.gap, r.event.window]]],
    ];
  }

  writeWorkbook(r.file, sheets);
  manifest.push({
    file: r.file,
    kind: 'roster',
    eventId: r.event.id,
    title: r.title,
    description: r.description,
    expect: r.expect,
    outcome: 'accepted',
    guests: guests.length,
  });
  rosterCache[r.event.id] = guests;
}

// ---------------------------------------------------------------------------
// Replies: what guests wrote back. Shuffled, so reply order matters for seating.
// ---------------------------------------------------------------------------
const ATTEND_BASE = ['Yes, I will be there', 'Count me in!', "I'll come", 'Yes please', 'Yes, see you there'];
const ATTEND_PLUS = ['', ', bringing my wife', ', bringing 2 guests', ', plus one', ', with my husband and son', ', bringing 3 others'];
const ATTEND_DIET = ['', ', vegan please', ', gluten free for me', ', vegetarian', ', nut allergy', ', both of us vegetarian', ''];
const DECLINE = ['No, sorry, I cannot make it', 'Not coming this time, thanks', "Can't attend, I'm travelling", 'no thanks'];
const UNCLEAR = ['maybe, let me check', 'not sure yet', 'Will confirm later'];
const OPT_OUT = ['Please stop emailing me', 'unsubscribe, leave me alone'];

function replyFor(rand) {
  const r = rand();
  if (r < 0.18) return null; // never replies
  if (r < 0.78) return pick(rand, ATTEND_BASE) + pick(rand, ATTEND_PLUS) + pick(rand, ATTEND_DIET);
  if (r < 0.9) return pick(rand, DECLINE);
  if (r < 0.95) return pick(rand, UNCLEAR);
  if (r < 0.97) return pick(rand, OPT_OUT);
  return `Yes, bringing my wife${pick(rand, ATTEND_DIET)}`;
}

const replySets = [
  { eventId: 'EV-02', file: 'replies-ev-02-leadership-offsite.xlsx', seed: 22, title: 'Replies: leadership offsite', description: 'About 80% of 120 guests reply, with plus-ones and diets. Includes two bad rows (unknown guest, and an event ID for another event).', expect: 'Most rows recorded. Two rows reported as failed. Clarifying emails for "maybe" replies.' },
  { eventId: 'EV-03', file: 'replies-ev-03-mehta-dinner.xlsx', seed: 33, title: 'Replies: client dinner', description: 'Replies from the 35 guests of EV-03.', expect: 'All rows recorded except any guest left silent.' },
  { eventId: 'EV-04', file: 'replies-ev-04-annual-gala.xlsx', seed: 44, title: 'Replies: annual gala', description: 'Replies from the 60 guests of EV-04. Plus-ones push the total past capacity.', expect: 'All rows recorded. Waitlist applies at close.' },
  { eventId: 'EV-05', file: 'replies-ev-05-edge-cases.xlsx', seed: 55, title: 'Replies: edge cases', description: 'Unusual wording: "Y", "ok", "nope", blank replies, and a reply in all caps.', expect: 'Blank and unclear replies get a clarifying email. Others are recorded.' },
];

for (const set of replySets) {
  const guests = rosterCache[set.eventId];
  const rand = makeRng(set.seed);
  const rows = [];
  for (const g of guests) {
    let reply = replyFor(rand);
    if (set.eventId === 'EV-05' && reply !== null) {
      const odd = ['Y', 'ok, count me in', 'nope', 'YES I AM COMING', '', 'maybe'];
      reply = pick(rand, odd);
    }
    if (reply === null) continue;
    rows.push([set.eventId, g.id, reply]);
  }
  // Shuffle so the order replies arrive in is not the guest order.
  for (let i = rows.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [rows[i], rows[j]] = [rows[j], rows[i]];
  }
  if (set.eventId === 'EV-02') {
    rows.push(['EV-02', 'G999', 'yes, I will come']);       // unknown guest
    rows.push(['EV-99', 'G001', 'yes']);                    // belongs to another event
  }
  writeWorkbook(set.file, [['Replies', [['event_id', 'guest_id', 'reply'], ...rows]]]);
  manifest.push({
    file: set.file,
    kind: 'replies',
    eventId: set.eventId,
    title: set.title,
    description: set.description,
    expect: set.expect,
    outcome: 'replies',
    rows: rows.length,
  });
}

// ---------------------------------------------------------------------------
// Invalid rosters: each must be rejected, with the specific problem reported.
// ---------------------------------------------------------------------------
const baseGuests = makeGuests(5, 1, makeRng(99), '.');
const invalid = [
  {
    file: 'invalid-01-missing-guests-sheet.xlsx',
    title: 'Missing Guests sheet',
    description: 'Only the Event sheet is present.',
    expect: 'Rejected with "no Guests sheet". Host told. No guest contacted.',
    build: () => [['Event', [EVENT_HEADER, ['EV-10', 'No guests sheet', 40, 'host.invalid@example.com', 15, 45]]]],
    eventId: 'EV-10',
    hostEmail: 'host.invalid@example.com',
  },
  {
    file: 'invalid-02-guest-missing-email.xlsx',
    title: 'Guest with no email',
    description: 'G003 has an empty email cell.',
    expect: 'Rejected, naming G003. Host told. No guest contacted.',
    build: () => {
      const g = baseGuests.map((x) => [x.id, x.name, x.email, x.vip]);
      g[2][2] = '';
      return [
        ['Guests', [GUEST_HEADER, ...g]],
        ['Event', [EVENT_HEADER, ['EV-11', 'Guest without email', 40, 'host.invalid@example.com', 15, 45]]],
      ];
    },
    eventId: 'EV-11',
    hostEmail: 'host.invalid@example.com',
  },
  {
    file: 'invalid-03-no-host-email.xlsx',
    title: 'Event with no host email',
    description: 'host_email is empty, so there is nobody to report to.',
    expect: 'Rejected. Nothing can be emailed to the host, so the errors come back in the API response only.',
    build: () => [
      ['Guests', [GUEST_HEADER, ...baseGuests.map((x) => [x.id, x.name, x.email, x.vip])]],
      ['Event', [EVENT_HEADER, ['EV-12', 'No host email', 40, '', 15, 45]]],
    ],
    eventId: 'EV-12',
    hostEmail: null,
  },
  {
    file: 'invalid-04-empty-guest-list.xlsx',
    title: 'Empty guest list',
    description: 'The Guests sheet has headers but no guest rows.',
    expect: 'Rejected with "Guests sheet is empty". Host told.',
    build: () => [
      ['Guests', [GUEST_HEADER]],
      ['Event', [EVENT_HEADER, ['EV-13', 'Empty list', 40, 'host.invalid@example.com', 15, 45]]],
    ],
    eventId: 'EV-13',
    hostEmail: 'host.invalid@example.com',
  },
  {
    file: 'invalid-05-bad-event-values.xlsx',
    title: 'Bad event values',
    description: 'Capacity is text ("lots"), and the reminder gap is not less than the window.',
    expect: 'Rejected, naming venue_capacity and the reminder gap. Host told.',
    build: () => [
      ['Guests', [GUEST_HEADER, ...baseGuests.map((x) => [x.id, x.name, x.email, x.vip])]],
      ['Event', [EVENT_HEADER, ['EV-14', 'Bad values', 'lots', 'host.invalid@example.com', 45, 45]]],
    ],
    eventId: 'EV-14',
    hostEmail: 'host.invalid@example.com',
  },
  {
    file: 'invalid-06-duplicate-ids-and-bad-vip.xlsx',
    title: 'Duplicate IDs and a bad VIP value',
    description: 'G001 appears twice, and one VIP cell says "Maybe".',
    expect: 'Rejected, naming the duplicate G001 and the VIP value. Host told.',
    build: () => [
      ['Guests', [GUEST_HEADER,
        ['G001', 'Asha Joshi', 'asha@example.com', 'No'],
        ['G002', 'Rahul Patil', 'rahul@example.com', 'Maybe'],
        ['G001', 'Asha Duplicate', 'asha2@example.com', 'No'],
      ]],
      ['Event', [EVENT_HEADER, ['EV-15', 'Duplicates', 40, 'host.invalid@example.com', 15, 45]]],
    ],
    eventId: 'EV-15',
    hostEmail: 'host.invalid@example.com',
  },
];

for (const item of invalid) {
  writeWorkbook(item.file, item.build());
  manifest.push({
    file: item.file,
    kind: 'invalid',
    eventId: item.eventId,
    title: item.title,
    description: item.description,
    expect: item.expect,
    outcome: 'rejected',
  });
}

// A file that isn't a spreadsheet at all, saved with an .xlsx name.
writeFileSync(path.join(outDir, 'invalid-07-not-a-spreadsheet.xlsx'), 'Guest,Email\nAsha,asha@example.com\n');
manifest.push({
  file: 'invalid-07-not-a-spreadsheet.xlsx',
  kind: 'invalid',
  eventId: null,
  title: 'Not a spreadsheet',
  description: 'A plain text file saved with an .xlsx extension.',
  expect: 'Rejected with "could not be read". No event created, no email sent.',
  outcome: 'rejected',
});

writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify({ generated: 'deterministic', files: manifest }, null, 2) + '\n');
console.log(`Wrote ${manifest.length} sample sheets to public/samples`);
