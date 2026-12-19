# Basil & Brass: RSVP studio

Invite guests, read their replies in English, Hinglish or Hindi, and give the caterer a headcount you can trust, days before the event.

**Live:** https://basil-brass-rsvp-one.vercel.app · **Demo video:** https://basil-brass-rsvp-one.vercel.app/demo · **Design system:** https://basil-brass-rsvp-one.vercel.app/design

![Walkthrough](docs/demo.gif)

Built with Next.js 14 (App Router) and TypeScript, Postgres on Neon, deployed on Vercel. Claude or Google Gemini powers the assistant and reads replies the rules can't decide.

## What it does

**For the host**
- **Home.** The "Every seat, accounted for" front page with tabs into the studio. Guest lists stay out of sight until you open them.
- **Overview** (`/overview`). A one-line briefing ("3 events running. 2 things need you today."), plus key numbers with trends and a headcount forecast with a 90% range. It also shows a ranked list of what needs attention and a spotlight on the event closing soonest.
- **Create an event** in three steps, with a live preview of the invitation. Or upload the Excel roster, or run a sample event.
- **Event page.** Forecast chart, countdown ring, capacity and reply meters, and diet totals. The guest list has search, filters and sorting. Each guest opens in a drawer showing their whole conversation, their personal RSVP link, and controls to record an answer or edit details. There are also tabs for messages, activity and settings.
- **Caterer pack.** A print-ready A4 brief (or CSV) with seats and the diet split. The host forwards it; the app never contacts the caterer.
- **Assistant (Claude).** Answers questions about any event and drafts personal messages that go out only when the host approves them.
- **Updates by email.** Changing the date, venue, name or reply deadline emails every guest still invited (a checkbox turns it off). *Email guests an update* sends any message to any group: everyone invited, attending, not replied, waitlist.
- **Any size.** No limit on guests or messages: indexed lookups, one save per bulk upload, multi-row inserts, 100 emails per Resend request, and a guest table that pages. Tested with 10,000 guests.
- **Every number is clickable.** Overview tiles, reply counts and diet chips open the matching guests; each Settings row explains what it does and how to switch it on; the Studio host card opens *About Basil & Brass*.
- **Audit log.** Every change is logged: host actions, guest answers and assistant approvals.

**For guests**
- **One-click RSVP.** Each email carries a personal, signed link to a mobile-first invitation card: accept or decline, a guest stepper, diet chips, a note for the chef, and "Add to calendar". No sign-in needed.
- **In their language.** The guest page is in English, हिंदी and मराठी (and 27 more, under “+”), picked from the browser and switchable with one tap; Arabic, Urdu, Persian and Hebrew display right to left.
- **Or just reply, in any language.** English, Hindi and Marathi get the deepest rules: Devanagari and Roman script, Hinglish (“haan, main aur meri biwi aayenge, dono shakahari”), Roman Marathi (“nakki yeto”), “आम्ही दोघे”, Devanagari digits. Replies in 50+ other languages, emoji and “1 / 2” are read from a lexicon. If the rules aren't sure, Claude reads the reply (any language) before one clarifying email goes out.
- **Spreadsheets in any language.** Headers like `नाव`, `ईमेल`, `मोबाईल`, `व्हीआयपी` are understood, and a list without guest IDs is numbered automatically.
- **WhatsApp.** Optional invitations and reminders for guests with a phone number.

**Rules it enforces**
- Each guest is invited once and reminded at most twice. Nobody who replied, declined or opted out is chased.
- An unclear reply gets one clarifying email. If the answer is still unclear, the guest counts as not attending.
- At close, seats go to VIPs first, then in reply order, up to capacity. The rest are waitlisted. A VIP with no reply is escalated to the host.
- If a confirmed guest cancels after close, their seats go to the waitlist automatically, and the host gets the updated headcount.

## Run it

```bash
npm install
cp .env.example .env.local   # set SESSION_SECRET at least
npm run dev                  # http://localhost:3000 (no sign-in)
npm test                     # unit tests
npm run build && npm run test:e2e   # browser tests (Playwright)
```

Without `DATABASE_URL`, data lives in memory, which is handy for trying it out.

## Configuration

**Real email to any address, no domain needed:** use a Gmail account. Turn on 2-Step Verification, create an app password (Google Account → Security → App passwords), then set `EMAIL_MODE=smtp`, `SMTP_USER` (the Gmail address) and `SMTP_PASS` (the app password) and redeploy. About 500 recipients a day. With your own domain, `EMAIL_MODE=resend` with `RESEND_API_KEY` and `EMAIL_FROM` handles any volume.

| Variable | Needed for |
| --- | --- |
| `DATABASE_URL` | Postgres (Neon). Tables are created on first use. |
| `SESSION_SECRET` | Signs guests' RSVP links. 32+ random characters. |
| `CRON_SECRET` | The daily job: reminders, closing windows, host digests. |
| `API_KEY` | Scripts and the Claude Code agent (`X-API-Key` header). |
| `EMAIL_MODE`, `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO` | Real email through Resend (`EMAIL_MODE=resend`). Otherwise email is simulated and kept in each event's outbox. |
| `RESEND_WEBHOOK_SECRET` or `INBOUND_SECRET` | Guest replies by email at `/api/inbound` (signed Resend webhook, or any relay with the secret header). |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM` | WhatsApp invitations and reminders. |
| `ANTHROPIC_API_KEY` | The assistant and AI reply reading (`claude-opus-5-5`). |
| `ALERT_WEBHOOK_URL` | Error alerts to Slack, Discord or Google Chat. |
| `APP_URL` | Public URL for RSVP links (defaults to the Vercel production domain). |

The Settings page shows which of these are set.

## Access

The studio is open: there is no sign-in, so anyone with the link can use it. That suits a demo on sample data. Before real guest data or real email (Resend), put it behind access control, for example Vercel's Deployment Protection, so outsiders can't read guest details or send messages.

What stays protected:
- Guest RSVP links are HMAC-signed for each guest, so changing an ID in the URL doesn't work.
- The inbound email webhook needs its secret (or a valid Resend signature). The daily cron needs `CRON_SECRET`. Both fail closed.
- The assistant can't send anything on its own. It drafts proposals, and each one needs approval in the app.
- The audit log records event and guest changes, guest answers and approvals.

## Quality

- 643 automated checks: a 448-case multilingual reply evaluation, 17 scale and scenario evaluations, 177 unit tests (Vitest), plus 3 browser tests (Playwright) and a 14-case assistant evaluation. See [docs/evaluation.md](docs/evaluation.md); add a case to `evals/replies.json` and run `npm run eval`. The CI workflow runs both (it's stored in `ci/workflows/`; see `ci/README.md` to switch it on).
- `uptime.yml` checks the live site every 30 minutes. `deploy.yml` deploys to Vercel after the tests pass, once `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` are set as repo secrets.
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
app/(app)/        studio pages: overview, events, event detail, caterer pack, assistant, audit, settings
app/(public)/     home page, guest RSVP, demo, design system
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
