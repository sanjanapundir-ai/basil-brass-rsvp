# Design rationale

## Direction

**"A luxury restaurant menu that runs your RSVPs."**

Basil & Brass is an events company. Its clients host galas and private dinners. The software should feel like the printed menu at a good restaurant: calm paper, confident type, a few precise numbers, nothing shouting. Under that surface it is an operations tool that has to be fast and exact.

Two ideas hold the design together:

1. **Quiet luxury on the surface.** Cream paper, deep green, brass details, a serif for headings and numbers. This is what Priya's clients and Rahul see, and it should reflect well on the host.
2. **Kitchen-pass clarity underneath.** At a restaurant pass, the chef needs the next ticket, the count and the special orders, right now. The host screens work the same way: the next action first, the number second, the detail on demand.

Persona references below use the names from [personas.md](personas.md).

---

## Brand palette

### Light mode

| Token | Hex | Use | Contrast on cream |
| --- | --- | --- | --- |
| `--basil` | `#1F4D3E` | Primary actions, headings, active nav, the capacity meter fill | 9.0:1 |
| `--brass` | `#B08D57` | Decorative rules, icons, the countdown ring, focus ring outline, badges with a text label | 2.7:1 (not used for body text) |
| `--brass-ink` | `#7A5C2E` | Brass-coloured text, such as small labels and links in brass contexts | 5.5:1 |
| `--paper` | `#F6F1E6` | Page background | |
| `--ink` | `#1A1F1C` | Body text | 14.8:1 |
| `--ink-muted` | `#5C6660` | Secondary text, timestamps | 5.6:1 |

Status colours follow the same muted tone and always come with a text label or icon, never colour alone: attending (basil), declined (warm grey), no reply (brass outline), needs attention (a deep terracotta).

### Dark mode

| Token | Hex | Use | Contrast |
| --- | --- | --- | --- |
| `--surface` | `#141816` | Page background (charcoal with a hint of green) | |
| `--surface-raised` | `#1E2320` | Cards, drawers, menus | |
| `--text` | `#ECE6D8` | Body text (warm cream) | 14.4:1 on surface |
| `--text-muted` | `#9AA39D` | Secondary text | 6.2:1 on raised |
| `--brass` | `#C9A66B` | Accents, active nav, focus ring, key numbers | 8.0:1 on background |

Dark mode follows the system setting and can be overridden in Settings. Brass becomes the main accent in dark mode because green on charcoal loses contrast.

**Why:** Priya works late in event week, often on her phone at night. A true dark mode cuts glare without losing the brand. The cream and basil pairing passes AA comfortably for long reading sessions on desktop.

**Brass on cream is 2.7:1.** It fails AA for text, so we use it only for decoration and non-text indicators that also carry a label. Text in brass uses `--brass-ink` instead.

---

## Typography

| Role | Typeface | Weight | Size (desktop / mobile) |
| --- | --- | --- | --- |
| Display (page titles, event names) | Fraunces | 600, optical size on | 40 / 32 px |
| Headings | Fraunces | 600 | 24 / 20 px |
| Key numbers (seats, replies, countdown) | Fraunces, tabular figures | 500 | 48 / 36 px |
| UI and body | Inter | 400 / 500 / 600 | 15 / 16 px |
| Small labels, table headers | Inter, slightly tracked | 500 | 13 px |

- Line height 1.5 for body, 1.2 for display.
- Numbers use tabular figures so columns line up and counters do not jitter as they update.
- Mobile body text is 16 px so iOS does not zoom form fields.

**Why:** Fraunces carries the "menu" feel and makes big numbers look considered, not like a spreadsheet. Priya's most important question is a number ("how many yeses?"), so numbers get the most beautiful type. Inter stays out of the way for dense UI like the guest table, where Priya scans 300 rows.

---

## Spacing, radius and elevation

### Spacing (4 px base)

| Token | Value |
| --- | --- |
| `--space-1` | 4 px |
| `--space-2` | 8 px |
| `--space-3` | 12 px |
| `--space-4` | 16 px |
| `--space-5` | 24 px |
| `--space-6` | 32 px |
| `--space-7` | 48 px |
| `--space-8` | 64 px |

Page gutter is 16 px on mobile and 32 px on desktop. Cards use 24 px padding. Table rows are 44 px tall, which doubles as the minimum touch target.

### Radius

| Token | Value | Use |
| --- | --- | --- |
| `--radius-sm` | 6 px | Inputs, badges |
| `--radius-md` | 10 px | Buttons, cards |
| `--radius-lg` | 16 px | Drawers, dialogs, the RSVP card on mobile |
| `--radius-full` | 999 px | Pills, avatars, the countdown ring |

### Elevation

Elevation is soft and warm, like paper on a table, not floating glass.

| Level | Use | Light mode | Dark mode |
| --- | --- | --- | --- |
| 0 | Page | None | None |
| 1 | Cards | 1 px border in a darker cream, very soft shadow | 1 px border `#2A302C`, no shadow |
| 2 | Menus, popovers | Shadow `0 4px 12px rgba(26,31,28,0.08)` | Raised surface plus border |
| 3 | Drawers, dialogs, command palette | Shadow `0 12px 32px rgba(26,31,28,0.14)` and a dimmed backdrop | Same, darker backdrop |

**Why:** Shadows in dark mode look muddy, so dark mode uses borders and surface steps. Few elevation levels keep the "printed page" calm that suits a premium brand.

---

## Motion

Principles:

1. **Purposeful.** Motion explains a change: a number counting up, a drawer coming from the side it belongs to, a meter filling. No decorative motion.
2. **Fast.** Every transition is under 250 ms. Most are 150 to 200 ms with an ease-out curve.
3. **Respects reduced motion.** With `prefers-reduced-motion: reduce`, counters jump to the value, the ring and meter appear filled, and drawers fade instead of slide.
4. **Never blocks.** The user can act during any animation.

| Element | Motion | Duration |
| --- | --- | --- |
| Guest drawer | Slides in from the right, backdrop fades | 200 ms |
| Capacity meter | Fill animates to the new value after an RSVP is recorded | 200 ms |
| Key numbers | Count up on first load only | 250 ms |
| Toast | Fades and rises 8 px | 150 ms |
| Approval card | Expands to show the draft | 180 ms |

**Why:** Priya checks the app in 2-minute bursts. Slow animation wastes her time. A brief meter fill after recording a phone RSVP gives her feedback that the seats were counted.

---

## Accessibility commitments

- **Contrast:** WCAG 2.2 AA. Body text 4.5:1 or more, large text and UI components 3:1 or more. Ratios are listed in the palette tables above.
- **Keyboard:** Every action works by keyboard. Logical tab order. `Esc` closes drawers and dialogs. Focus returns to the element that opened them. The command palette opens with `Cmd+K` or `Ctrl+K`.
- **Focus:** A visible 2 px brass focus ring with a 2 px offset on every interactive element, which meets the WCAG 2.2 focus appearance guidance. Never removed.
- **Target size:** At least 24 by 24 px everywhere (WCAG 2.2), and 44 by 44 px on the guest RSVP page.
- **Screen readers:** Real labels on every input. Icon-only buttons have `aria-label`. The countdown ring, capacity meter and replies chart have text equivalents ("38 of 60 seats confirmed"). Status changes are announced through a polite live region.
- **Colour is never the only signal:** Every status has a text label and an icon.
- **Forms:** Errors appear next to the field in plain words, with a summary at the top linked to each field. Upload errors list the row number and the fix.
- **Language:** Plain English, short sentences. Dates show the weekday and time in IST, for example "Sat 20 Dec, 8:00 pm IST".
- **Zoom:** Layout works at 200% zoom and at 320 px wide without horizontal scroll.

**Why:** Rahul uses his phone in a moving car, which is a real situational impairment. Chef Anand reads in a bright kitchen. Senior guests may use larger text sizes. Accessibility here is about everyday conditions, not a checklist.

---

## Information architecture

### Sidebar (host app)

| Item | What it holds | Main persona need |
| --- | --- | --- |
| **Overview** | The daily briefing across all events | Priya: "Who needs action today?" |
| **Events** | List of events, create-event wizard, each event's detail page | Priya: run each event |
| **Guests** | All guests across events, search, VIP flags, history | Priya: "Has Rahul come to our last three dinners?" |
| **Assistant** | Ask questions, get drafts, approve actions | Priya: quick answers without building a report |
| **Team** | Colleagues who can view or edit events | Priya shares the work with her assistant |
| **Audit** | Every send, reply, change and AI decision with IST time | Priya: proof for her boss if a client says "I was never invited" |
| **Settings** | Branding, email sender, reminder rules, theme | One-time setup |

On mobile the sidebar collapses into a bottom bar with Overview, Events, Guests and Assistant, plus a "More" menu.

### Command palette

`Cmd+K` or `Ctrl+K` opens a search box that finds events, guests and actions: "Record RSVP for Rahul", "Open caterer pack for Q4 dinner", "Ask the assistant". It is the fast path for power users like P3 in the usability test.

**Why:** Priya thinks in events and people, not in database tables. The sidebar matches those two nouns plus the tasks she does around them. The palette serves the moment she knows exactly what she wants and does not want to click through menus.

---

## Key screens

### 1. Overview briefing

A morning briefing, not a dashboard of charts.

- A one-line greeting with the date in IST and a sentence summary: "3 events open. 12 guests need action, 4 of them VIPs."
- **Needs attention**, ranked: silent VIPs after half the window, parties over capacity, unclear replies waiting on clarification, guests out of reminders, low reply rate near close. Each item has one primary action button.
- A compact card per open event with replies, seats against capacity and days left.

**Persona need:** Priya opens the app for 2 minutes and needs to know what to do. Ranking answers "what first?" without making her think.

### 2. Event detail

- **Countdown ring** (brass) showing time until the RSVP window closes, with the exact close time in IST as text.
- **Capacity meter** (basil fill) showing confirmed seats against venue capacity, with an amber zone from 90% and a hard stop at 100%.
- **Replies chart:** a simple stacked bar or small line of replies over time, split into attending, declined and no reply. It shows whether reminders are working.
- **Guest table:** name, status, seats, diet, VIP badge, reminders sent. Sort and filter. 44 px rows.
- **Guest drawer:** opens from a row. Shows the guest's replies in full, the reading the system made of them ("Read by AI" where relevant), and a form to record a phone RSVP. Changes show the capacity impact before saving.

**Persona need:** Priya's lowest emotional point is handling changes (see [journey-map.md](journey-map.md)). The drawer keeps her in context and shows the effect of a change before she commits it. The capacity hard stop protects her from the fire-safety problem.

### 3. Guest RSVP page (mobile first)

- Event name in Fraunces, then date, time (IST) and venue in plain text.
- Four inputs: Attending (yes or no as two large buttons), seats (a stepper limited to the seats allowed), diet per seat (Veg, Non-veg, Jain, Vegan, Other with a note), a short note field.
- One submit button, full width, 52 px tall.
- A confirmation screen that repeats exactly what was recorded, and a line saying a copy has been emailed.
- The same link reopens the form with the answer filled in, until the window closes.
- No sign-in. No captcha. Loads fast on a 4G connection.

**Persona need:** Rahul wants one tap and proof it worked. Jain is a named option because it is a distinct menu for the kitchen, not a sub-type of vegetarian. That serves Chef Anand.

### 4. Create-event wizard with live email preview

Three steps: Details (name, date, venue, capacity, deadline), Guests (upload the Excel template, see validation), Review (reminder schedule and send).

- The right side shows a live preview of the invitation as the guest will see it, on a phone frame, updating as Priya types.
- Validation errors list the row and the fix, for example "Row 14: email is missing an @".
- Nothing is sent until the file is clean and Priya confirms.

**Persona need:** Priya worries about how the invite will look to senior clients. The preview removes that doubt. Blocking sends on a bad file prevents embarrassing mistakes that cannot be undone.

### 5. Caterer pack

- Header: event name, date, venue, "As of Sat 20 Dec, 10:00 am IST".
- Big numbers: total covers, then the buffer suggestion.
- Diet split table: Veg, Non-veg, Jain, Vegan, Other, with counts.
- Callouts for Jain and allergies, listing the guests and their notes.
- Actions: Email to me (to forward), Copy as text (for WhatsApp), Print or save as PDF.
- Print stylesheet: black on white, no navigation, fits on one A4 page for up to 60 guests.

**Persona need:** Chef Anand wants totals first, the split second, special needs called out, and a timestamp. Because Basil & Brass never contacts the caterer directly, the pack is built for Priya to forward in one step, including by WhatsApp, which is how Anand actually works.

### 6. Assistant with approval cards

- A chat panel that answers questions like "Which VIPs haven't replied?" or "Summarise diets for the caterer".
- Answers cite the events and guests they come from, with links.
- When the assistant proposes an action (for example a reminder draft to four VIPs), it shows an **approval card**: who it would go to, the full message text, and two buttons, Approve and Edit. Nothing is sent until Priya approves.
- The Audit log records each question, each draft and each approval.

**Persona need:** Priya wants quick answers without building reports, but she must stay in control of anything sent to a senior client. Approval cards make the boundary visible: the assistant drafts, the host decides.

---

## Heuristic check

Nielsen's 10 usability heuristics, mapped to concrete features.

| # | Heuristic | How Basil & Brass meets it |
| --- | --- | --- |
| 1 | Visibility of system status | Countdown ring, capacity meter and replies chart on every event. Outbox and activity log show every send with an IST time. Guests get an instant confirmation screen and email. |
| 2 | Match between system and the real world | Words hosts use: "headcount", "covers", "plus-one", "Jain", "VIP". Dates in IST with weekdays. Reply reading understands Hinglish such as "haan, 2 log". The caterer pack reads like a kitchen brief. |
| 3 | User control and freedom | Guests can change their reply from the same link until close. The host can edit any recorded RSVP. Assistant actions need approval and can be edited first. `Esc` closes any drawer or dialog. |
| 4 | Consistency and standards | One set of status labels and colours across Overview, event detail, guest drawer and emails. Shared tokens for spacing, radius and type. Standard keyboard shortcuts (`Cmd+K`, `Esc`). |
| 5 | Error prevention | Upload validation blocks sending until the guest list is clean. Capacity hard stop refuses seats over the limit. Seat stepper on the RSVP page cannot exceed the guest's allowance. AI readings are used only at 80% confidence or more. |
| 6 | Recognition rather than recall | "Needs attention" lists what to do instead of making Priya remember. Guest drawer shows the full reply history. Live email preview shows exactly what guests will see. Command palette suggests actions as you type. |
| 7 | Flexibility and efficiency of use | Command palette and keyboard shortcuts for power users. Plain email replies work as well as the RSVP page. Copy-as-text on the caterer pack for WhatsApp. Daily digest email for hosts who prefer the inbox. |
| 8 | Aesthetic and minimalist design | The menu-inspired layout: one accent colour, generous space, numbers first. Overview shows a ranked list, not a wall of charts. The RSVP page has four inputs. |
| 9 | Help users recognise, diagnose and recover from errors | Upload errors give the row number and the fix in plain words. Capacity refusals say how many seats are left. Unclear replies trigger a clarifying email instead of a guess, and the host sees why. |
| 10 | Help and documentation | The Excel template ships with a sample sheet. Empty states explain the next step ("Upload a guest list to start"). The assistant answers "how do I" questions. Tooltips explain VIP escalation and reminder timing. |

## Open questions for testing

- Do hosts understand the countdown ring without the text label? (Task 2 and 3)
- Is "Read by AI" reassuring or worrying? (Task 3 debrief)
- Does Chef Anand want the buffer suggestion, or does he prefer to set his own? (Task 4 with P5)
- Do guests notice they can edit their reply later? (Task 5 debrief)
