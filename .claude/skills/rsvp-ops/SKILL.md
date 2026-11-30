---
name: rsvp-ops
description: Run Basil & Brass RSVP operations against the live app - check event health, find guests who need chasing, read replies, record replies, send the host a digest, report the headcount. Use when the user asks about an event, guests, RSVPs, seats, dietary needs, VIPs, or the headcount for Basil & Brass.
---

# Basil & Brass RSVP operations

Everything goes through `node scripts/bb.mjs`, run from the repository root. It talks to the app's API.

## Setup

- `BB_URL`: the app, e.g. `https://basil-brass-rsvp.vercel.app`. Defaults to `http://localhost:3000`.
- `BB_API_KEY`: the app's `API_KEY`. If unset, the script reads `API_KEY` from `.env.local`.
- Check the connection first: `node scripts/bb.mjs health`, then `node scripts/bb.mjs events`.

## Reading (safe, do freely)

| Need | Command |
| --- | --- |
| Overview and what needs attention | `node scripts/bb.mjs events` |
| One event's numbers, risks, actions | `node scripts/bb.mjs insights EV-01` |
| Guests, filtered | `node scripts/bb.mjs guests EV-01 --status NO_REPLY --vip` |
| What a guest wrote | `node scripts/bb.mjs guests EV-01 --search G004` |
| Final headcount (after close) | `node scripts/bb.mjs headcount EV-01` |
| Recent emails | `node scripts/bb.mjs outbox EV-01 5` |

## Writing (changes data or emails people: confirm with the user first)

| Action | Command |
| --- | --- |
| Start an event from a roster (emails every guest) | `node scripts/bb.mjs upload roster.xlsx real` |
| Record a reply a guest sent another way | `node scripts/bb.mjs reply EV-01 G004 "yes, with my wife, she is vegetarian"` |
| Email the host the digest now | `node scripts/bb.mjs digest EV-01` |
| Move a manual-clock event forward | `node scripts/bb.mjs advance EV-01 30` |

Before any write, tell the user exactly what will happen (who gets emailed, what changes) and wait for a yes.
Recording a reply can trigger an email to the guest (a clarification) and can't be undone through the API.

## How the rules work (so answers are right)

- Guests are invited once, reminded at most twice, never after they reply. Declines and opt-outs end contact.
- An unclear reply gets one clarifying email; still unclear means not attending. If the app has an
  Anthropic key, Claude reads unclear replies first and the guest list marks those "Read by AI".
- At close, seats are given VIPs first, then by reply order, up to capacity; the rest are waitlisted.
  A VIP with no reply is left out and escalated to the host.
- Headcount per guest is party size (guest plus plus-ones). Diet counts are one per confirmed guest.

## Reporting back

Lead with the answer. Cite guest IDs. For chasing, list the guests and offer a short personal message the
host can send themselves; the app never contacts the caterer.

Data lives in the app server's memory. If `events` comes back empty on Vercel, a cold start may have reset it.
