# Basil & Brass: RSVP studio

Invite guests, read their replies in English, Hinglish or Hindi, and give the caterer a headcount you can trust, days before the event.

**Live:** https://basil-brass-rsvp-one.vercel.app · **Demo video:** https://basil-brass-rsvp-one.vercel.app/demo · **Design system:** https://basil-brass-rsvp-one.vercel.app/design

![Walkthrough](docs/demo.gif)

Built with Next.js 14 (App Router) and TypeScript, Postgres on Neon, deployed on Vercel. Claude powers the assistant and reads replies the rules can't decide.

## What it does

**For the host**
- **Overview.** A one-line briefing ("3 events running. 2 things need you today."), plus key numbers with trends and a headcount forecast with a 90% range. It also shows a ranked list of what needs attention and a spotlight on the event closing soonest.
- **Create an event** in three steps, with a live preview of the invitation. Or upload the Excel roster, or run a sample event.
- **Event page.** Forecast chart, countdown ring, capacity and reply meters, and diet totals. The guest list has search, filters and sorting. Each guest opens in a drawer showing their whole conversation, their personal RSVP link, and controls to record an answer or edit details. There are also tabs for messages, activity and settings.
- **Caterer pack.** A print-ready A4 brief (or CSV) with seats and the diet split. The host forwards it; the app never contacts the caterer.
- **Assistant (Claude).** Answers questions about any event and drafts personal messages that go out only when the host approves them.
- **Team and audit log.** Personal accounts for each host. Every change is logged with who made it.

**For guests**
- **One-click RSVP.** Each email carries a personal, signed link to a mobile-first invitation card: accept or decline, a guest stepper, diet chips, a note for the chef, and "Add to calendar". No sign-in needed.
- **Or just reply.** Email replies in English, Hinglish ("haan, main aur meri biwi aayenge, dono shakahari") or Hindi are read by rules. If the rules aren't sure, Claude reads the reply before a clarifying email goes out.
- **WhatsApp.** Optional invitations and reminders for guests with a phone number.

**Rules it enforces**
- Each guest is invited once and reminded at most twice. Nobody who replied, declined or opted out is chased.
- An unclear reply gets one clarifying email. If the answer is still unclear, the guest counts as not attending.
- At close, seats go to VIPs first, then in reply order, up to capacity. The rest are waitlisted. A VIP with no reply is escalated to the host.
- If a confirmed guest cancels after close, their seats go to the waitlist automatically, and the host gets the updated headcount.

## Run it

```bash
npm install
cp .env.example .env.local   # set SESSION_SECRET and HOST_PASSWORD at least
npm run dev                  # http://localhost:3000, then sign in with any email + HOST_PASSWORD
npm test                     # 186 unit tests
npm run build && npm run test:e2e   # browser tests (Playwright)
```

Without `DATABASE_URL`, data lives in memory, which is handy for trying it out.

## Configuration

| Variable | Needed for |
| --- | --- |
| `DATABASE_URL` | Postgres (Neon). Tables are created on first use. |
| `SESSION_SECRET` | Signs sessions and RSVP links. 32+ random characters. |
| `HOST_PASSWORD` | One-time setup: the first sign-in with it creates the owner account. |
| `CRON_SECRET` | The daily job: reminders, closing windows, host digests. |
| `API_KEY` | Scripts and the Claude Code agent (`X-API-Key` header). |
| `EMAIL_MODE`, `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO` | Real email through Resend (`EMAIL_MODE=resend`). Otherwise email is simulated and kept in each event's outbox. |
| `RESEND_WEBHOOK_SECRET` or `INBOUND_SECRET` | Guest replies by email at `/api/inbound` (signed Resend webhook, or any relay with the secret header). |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM` | WhatsApp invitations and reminders. |
| `ANTHROPIC_API_KEY` | The assistant and AI reply reading (`claude-opus-5-5`). |
| `ALERT_WEBHOOK_URL` | Error alerts to Slack, Discord or Google Chat. |
| `APP_URL` | Public URL for RSVP links (defaults to the Vercel production domain). |

The Settings page shows which of these are set.

## Security

- Every page and API needs a signed-in host, or `API_KEY` for scripts. Each check fails closed when its secret is missing. Request headers like `Sec-Fetch-Site` never grant access.
- Passwords are hashed with scrypt. Failed sign-ins are limited per account and per address.
- RSVP links are HMAC-signed for each guest, so changing an ID in the URL doesn't work.
- Inbound webhooks are signature-checked. Cron needs its secret.
- The assistant can't send anything. It drafts proposals, and a signed-in host approves each one.
- The audit log records sign-ins, event and guest changes, recorded answers, approvals and team changes.

## Quality

- 186 unit tests (Vitest) and 4 browser tests (Playwright). CI runs both on every push (`.github/workflows/ci.yml`).
- An uptime check runs every 30 minutes (`uptime.yml`). `deploy.yml` deploys to Vercel after the tests pass, once `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` are set as repo secrets.
- Accessibility: all text meets WCAG 2.2 AA contrast (measured). It also has keyboard navigation, a skip link, labelled controls, chart text alternatives and reduced motion.

## Design and research

- [Design rationale](docs/research/design-rationale.md), [personas](docs/research/personas.md), [journey map](docs/research/journey-map.md), [usability test plan](docs/research/usability-test-plan.md)
- [Marking rubric and evidence map](docs/rubric.md)
- Live style guide at `/design`

## Claude Code ops agent

This repo includes an `rsvp-ops` subagent and skill (`.claude/`), backed by `scripts/bb.mjs`:

```bash
BB_URL=https://basil-brass-rsvp-one.vercel.app BB_API_KEY=<API_KEY> node scripts/bb.mjs events
```

Read commands are safe. The agent asks before anything that emails people or changes data.

## Decisions where the brief was open

I made these choices so the rules could be applied. Each is a single change if the owner wants it otherwise.

- **Headcount number.** The number on each guest line is that party's size, meaning the guest plus their plus-ones. The total is the sum of those numbers. This matches "headcount including plus-ones" and keeps the column adding up to the total.
- **Subject lines.** The brief gives `Final headcount` and `ESCALATION [G004]`. The subjects are `[EV-01] Final headcount` and `[EV-01] ESCALATION [G004]`, so the event-ID rule holds too.
- **Seating.** Priority order is applied greedily. A party that doesn't fit is waitlisted, and a later, smaller party can still take the remaining seats. The alternative is a strict cut-off, which would leave a few seats empty.
- **Dietary counts.** Each count is one per confirmed guest who named a requirement. Plus-ones were not asked about, so they are not counted.
- **Unclear, then silent.** A guest who was clarified and never answered stays `NO_REPLY`. Only an answer that is still unclear counts as not attending.
- **Opt-outs.** A guest who asks to be left alone is counted as declined and gets no acknowledgement email, because the brief says they should never be emailed again.
- **Reply reading.** Rules read replies first, in English, Hinglish and Hindi, because they are predictable and easy to test. Only when the rules can't decide does Claude read the reply, and its answer is used only at 80% confidence or more. Otherwise the guest gets one clarifying email.
- **Forecast.** It assumes replies arrive front-loaded (the share received by time w is 1-(1-w)²), blended with a typical 80% final reply rate early on. The yes-rate is smoothed toward 65%. It is capped at capacity, and the 90% range is always shown, so it never looks more certain than it is.

## Project layout

```
app/(app)/        host pages: overview, events, event detail, caterer pack, assistant, team, audit, settings
app/(public)/     sign-in, guest RSVP, demo, design system
app/api/          REST endpoints (see each route's header comment)
components/       shell, charts, guest board, wizard, RSVP form, chat
lib/engine.ts     the RSVP rules
lib/store.ts      Postgres or in-memory storage with per-event locking
lib/messaging.ts  email (Resend) and WhatsApp (Twilio), delivered after each change is saved
lib/forecast.ts   headcount forecast
lib/insights.ts   event health and recommended actions
lib/classify.ts   reply reading (English, Hinglish, Hindi)
lib/ai.ts         Claude reply reading
docs/             research, design rationale, rubric, demo video
e2e/, tests/      browser and unit tests
```
