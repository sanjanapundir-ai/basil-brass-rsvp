# Basil & Brass: RSVP and headcount

An upload-and-go system for Basil & Brass events. The host uploads the guest list (the Excel template). The system emails each guest, reads replies, sends reminders, enforces venue capacity, escalates silent VIPs, and emails the host the final headcount with a dietary summary when the RSVP window closes. It never contacts the caterer.

Built with Next.js (App Router) and TypeScript, deployed on Vercel.

**Live:** https://basil-brass-rsvp-one.vercel.app (operations dashboard at [`/ops`](https://basil-brass-rsvp-one.vercel.app/ops); host sign-in required)

**Demo video:** https://basil-brass-rsvp-one.vercel.app/demo (50 s; also in [docs/demo.mp4](docs/demo.mp4))

![Walkthrough: sign-in, operations dashboard, event detail, upload](docs/demo.gif)

## Run it

```bash
npm install
npm test          # unit tests: roster validation, reply reading, the RSVP rules, access control
npm run dev       # http://localhost:3000
npm run build && npm start
```

## Configuration

| Variable | Values | Default | Meaning |
| --- | --- | --- | --- |
| `EMAIL_MODE` | `simulated`, `resend` | `simulated` | `simulated` keeps every message in the app's outbox (shown on each event page). `resend` also sends it through the Resend API. |
| `RESEND_API_KEY` | string | none | Required when `EMAIL_MODE=resend`. |
| `EMAIL_FROM` | e.g. `Basil & Brass <events@yourdomain.com>` | placeholder | Sender address. Must be on a domain verified with Resend. |
| `TIME_MODE` | `real`, `manual` | `real` | Default timing for new uploads. The upload form can override it per event. |
| `HOST_PASSWORD` | string | none | The host's sign-in password. Every page needs a signed-in host. Use a long one. |
| `SESSION_SECRET` | 32+ characters | none | Signs the session cookie. Generate with `openssl rand -hex 32`. Changing it signs everyone out. |
| `API_KEY` | string | none | Lets outside callers use `/api` with `Authorization: Bearer <key>` or `X-API-Key: <key>`. Unset means no outside callers. |
| `INBOUND_SECRET` | string | none | Required by `/api/inbound` in the `x-inbound-secret` header. Unset means inbound email is refused. |
| `ANTHROPIC_API_KEY` | string | none | Turns on Claude: the Operations assistant, and AI reading of replies the rules can't decide. Without it the app works exactly as before. |
| `CRON_SECRET` | string | none | Required by `/api/cron/tick` as `Authorization: Bearer <secret>`. Vercel Cron sends it automatically. Unset means cron is refused. |

Copy `.env.example` to `.env.local` and fill in at least `HOST_PASSWORD` and `SESSION_SECRET` before running the app.

The three email options in the brief are all supported. Simulated email is the default for demos and tests. Resend gives real outbound mail. Inbound replies arrive at `/api/inbound` (see below), or are entered on the event page.

The two timing options are both supported. In **real time**, reminders and the window close follow the wall clock. Every page and API call first processes anything that is due, and `/api/cron/tick` does the same for quiet events. In **manual clock**, the host advances the clock with the +15/+30/+60 buttons, which makes a demo or an automated test deterministic.

## Using it

1. Sign in with `HOST_PASSWORD`. Every page and API call needs a signed-in host or the API key. The session lasts 12 hours. **Sign out** is in the header.
2. Open the home page and upload the roster (`.xlsx`, the Basil & Brass template). Choose the timing mode.
3. If the file is valid, every guest is invited at once and you land on the event page. If it is not valid, the page lists every problem, the host gets the same list by email, and no guest is contacted.
4. The event page shows each guest's status, seats, dietary needs, and reminder count. It also shows the outbox and an activity log.
5. Replies arrive by email at `/api/inbound`, or can be entered on the event page. When the window closes, the host receives the `Final headcount` email, and the page shows it.

## Operations dashboard and agents

**Operations** (`/ops`, in the header) is the host's control room:

- Key numbers across events: open events, reply rate, seats confirmed against capacity, and items that need attention.
- **Needs attention**: a ranked list of what to act on. It covers silent VIPs (raised to high once half the window has passed), parties over capacity, unclear replies waiting on a clarification, guests who used up their reminders, and a low reply rate near close.
- **Event health cards**: replies and seats as progress bars, silent VIPs, and an "Email digest to host" button.
- **Service health**: deployment (environment, commit, branch, region), which secrets are configured, cron runs, Claude usage and recent errors.

**Claude in the app** (needs `ANTHROPIC_API_KEY`, model `claude-opus-5-5`):

- *Ask the assistant*: a chat on `/ops` that answers questions such as "which VIPs haven't replied?" or "summarise dietary needs for the caterer". It looks the answers up with read-only tools, so it can draft messages but never sends or changes anything. It runs inside the app (Messages API tool runner), because the event data lives in this server's memory.
- *AI reply reading*: when the rules can't tell what a reply means, Claude reads it before a clarifying email goes out. Its answer is used only at 80% confidence or more. Those guests show a "Read by AI" badge, and the activity log records Claude's reason. If Claude is off, unsure or unreachable, the guest gets the clarifying email as before.

**Daily digest**: the daily cron emails each open real-time event's host a status digest (`[EV-01] Daily RSVP digest: …`) listing what needs them. The host can also send one at any time from the dashboard.

**Claude Code ops agent**: this repo ships an `rsvp-ops` subagent (`.claude/agents/`) and skill (`.claude/skills/`). In Claude Code, ask things like "who hasn't replied to EV-03?". Both use the command-line tool:

```bash
BB_URL=https://<your-app>.vercel.app BB_API_KEY=<API_KEY> node scripts/bb.mjs events
node scripts/bb.mjs insights EV-03
node scripts/bb.mjs guests EV-03 --status NO_REPLY --vip
```

Run `node scripts/bb.mjs` for every command. Read commands are safe. The agent asks before any command that emails people or changes data.

## Endpoints

Every endpoint except sign-in needs a credential. Pages and `/api/*` accept the host's session cookie. `/api/*` also accepts `API_KEY`. `/api/inbound` takes `INBOUND_SECRET`, and `/api/cron/tick` takes `CRON_SECRET`. Each check fails closed when its secret is unset. A request header such as `Sec-Fetch-Site` never grants access by itself, because any script can set it. With a session cookie, a state-changing request that the browser marks as cross-site gets a `403`. The cookie is also `HttpOnly` and `SameSite=Lax`.

| Method and path | Purpose |
| --- | --- |
| `POST /api/auth/login` | Sign-in form target (`password`, `next`). Sets the session cookie. |
| `POST /api/auth/logout` | Clears the session cookie. |
| `POST /api/events` | Multipart upload, field `file` (and optional `timeMode`). Returns `201` with the event, or `422` with every validation error. |
| `GET /api/events` | Lists events on this instance. |
| `GET /api/events/{id}` | Event state and outbox. Processes due reminders first. |
| `POST /api/events/{id}/replies` | Body `{"guest": "G001" or email, "text": "..."}`. Records a reply. |
| `POST /api/events/{id}/advance` | Manual-clock events only. Body `{"minutes": 15}`. |
| `GET /api/events/{id}/headcount` | The final headcount as plain text, in the format the owner expects. `?format=json` returns structured data. `409` while the window is open. |
| `POST /api/inbound` | Inbound email webhook. Accepts `{from, subject, text}` or Resend's `{type, data: {...}}`. The event comes from the `[EV-01]` tag in the subject, and the guest from the sender's address. |
| `GET /api/cron/tick` | Brings all real-time events up to date and sends due daily digests. |
| `GET /api/insights` | Health, numbers and recommended actions for all events, or one with `?event=EV-01`. |
| `POST /api/events/{id}/digest` | Emails the host this event's digest now. |
| `POST /api/agent` | Body `{"messages": [{"role": "user", "content": "..."}]}`. The assistant's reply. `503` without `ANTHROPIC_API_KEY`. |
| `GET /api/health` | Public liveness check. Returns no event data. |

### The headcount format

The host email body starts with one line per guest, followed by the total and the dietary counts:

```
G001 | ATTENDING | 2
G002 | DECLINED | 0
G003 | WAITLISTED | 0
G004 | NO_REPLY | 0

Total headcount: 2
Dietary requirements:
vegetarian: 1
```

## How the rules are applied

Each guest is invited once. Guests with no reply are reminded every `reminder_gap_minutes`, at most twice, and never once they have replied. A decline, or a request to be left alone, ends all contact. An unclear reply (for example "maybe") gets one clarifying email. If the answer is still unclear, the guest is counted as not attending and is not emailed again.

Seats are guests plus plus-ones, capped at `venue_capacity`. At close, confirmed parties are seated in priority order: VIPs first, then by reply order. A party that does not fit is waitlisted and told so. A VIP with no reply at close is left out of the headcount, and the host receives an `ESCALATION [G004]` email at the same moment.

Every subject starts with the event ID, such as `[EV-01]`, so threads can be matched.

## Decisions where the brief was open

I made these choices so the rules could be applied. Each is a single change if the owner wants it otherwise.

- **Headcount number.** The number on each guest line is that party's size, meaning the guest plus their plus-ones. The total is the sum of those numbers. This matches "headcount including plus-ones" and keeps the column adding up to the total.
- **Subject lines.** The brief gives `Final headcount` and `ESCALATION [G004]`. The subjects are `[EV-01] Final headcount` and `[EV-01] ESCALATION [G004]`, so the event-ID rule holds too.
- **Seating.** Priority order is applied greedily. A party that doesn't fit is waitlisted, and a later, smaller party can still take the remaining seats. The alternative is a strict cut-off, which would leave a few seats empty.
- **Dietary counts.** Each count is one per confirmed guest who named a requirement. Plus-ones were not asked about, so they are not counted.
- **Unclear, then silent.** A guest who was clarified and never answered stays `NO_REPLY`. Only an answer that is still unclear counts as not attending.
- **Opt-outs.** A guest who asks to be left alone is counted as declined and gets no acknowledgement email, because the brief says they should never be emailed again.
- **Reply reading.** Replies are read by rules, not a language model. This is predictable and easy to test. When a reply is ambiguous, the system asks once rather than guessing.

## Limitations

The event store is in memory. On Vercel each serverless instance keeps its own copy, so a demo works, but events can disappear between requests on a cold instance. A production version would move the store to Postgres or Redis. The store is isolated in `lib/store.ts` and `lib/engine.ts`.

Vercel's Hobby plan runs cron jobs once a day, so real-time reminders rely on the lazy check that runs on each request. On a quiet event, a visit to the event page or the cron endpoint triggers any due reminder. Pro plans can run `/api/cron/tick` every minute.

Sign-in is a single shared host password, not per-user accounts, and failed attempts are only slowed down, not locked out. For real guest data, use a long password, or put the app behind your identity provider.

## Project layout

```
app/                 pages (upload, event dashboard) and API routes
lib/roster.ts        reads and validates the Excel roster
lib/classify.ts      reads a reply: attending, declined, opt-out, or unclear, plus plus-ones and diet
lib/engine.ts        the RSVP rules: invitations, reminders, clarifications, seating, escalation, headcount
lib/email.ts         the single path for outgoing mail (simulated or Resend)
lib/store.ts         in-memory events and outbox
lib/insights.ts      event health, risks and recommended actions (dashboard, digest, assistant)
lib/ai.ts            Claude: AI reply reading and the shared client
lib/digest.ts        the host's daily digest
scripts/bb.mjs       command line for the API (used by the Claude Code rsvp-ops agent)
tests/               unit tests, including the supplied template as a fixture
```
