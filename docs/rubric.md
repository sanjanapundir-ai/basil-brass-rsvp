# Marking rubric (40 marks) and where the project meets it

No official rubric was supplied, so this one follows how UX and product-design projects are usually marked. Each line points to evidence an examiner can open. Use it as a checklist before you submit and to structure your presentation.

| # | Criterion | Marks | What "excellent" looks like | Evidence in this project |
| --- | --- | --- | --- | --- |
| 1 | Problem understanding and research | 6 | Clear problem, real users, needs backed by research | [Personas](research/personas.md) (host, guest, caterer), [journey map](research/journey-map.md) with pain points, India-specific context (Hinglish replies, WhatsApp, Jain diets) |
| 2 | Information architecture and user flows | 5 | Logical structure, flows that match the user's tasks | Sidebar IA (Overview, Events, Assistant, Team, Audit, Settings), command palette, three-step create wizard, one-click guest RSVP, guest drawer. See [design rationale](research/design-rationale.md) |
| 3 | Visual design and brand | 7 | Distinctive, consistent, polished, with a reason behind it | "Luxury restaurant menu" direction, Fraunces + Inter, basil and brass palette, monogram, menu-card illustration, light and dark themes. Live style guide at `/design` |
| 4 | Interaction design and usability | 7 | Clear feedback, errors prevented, efficient for experts | Live email preview, inline validation, toasts, confirm-to-delete, progress steps, `⌘K`, keyboard shortcuts, AI drafts that need approval, undo-friendly "change my answer" |
| 5 | Accessibility and responsiveness | 4 | WCAG AA, keyboard, screen reader, mobile | Measured contrast (all text 4.5:1 or better), skip link, focus rings, labelled controls, chart text alternatives, reduced motion, mobile-first guest page, sidebar drawer on phones |
| 6 | Functionality and technical quality | 5 | It works end to end, robust, tested | Live on Vercel with Postgres, 186 automated tests, CI on every push, sign-in limits, audit log, signed RSVP links, waitlist promotion, forecast |
| 7 | Innovation | 3 | Something beyond the obvious | Headcount forecast with a 90% range, Claude assistant that drafts messages for approval, AI reading of unclear replies in English and Hinglish |
| 8 | Evaluation and presentation | 3 | Tested with users, results drive changes, clear story | [Usability test plan](research/usability-test-plan.md) with SUS, before/after comparison, demo video at `/demo` |

## Before you submit

- **Run the usability test.** Five people, the six tasks in the plan, and the SUS questionnaire. Record task success and quotes, and fix one or two things they found. Criterion 8 depends on real results.
- **Before and after.** Put a screenshot of the original single-page app next to the new Overview and Event pages. The commit before the redesign is `a7345e4`.
- **Lighthouse.** Run Chrome DevTools > Lighthouse on `/login`, `/design` and an RSVP page. Screenshot the Accessibility and Best Practices scores.
- **Story for the demo.** "Priya is hosting a gala for 60 at the Taj. Here's how she gets an exact headcount and a diet split to the chef, days early." Walk through: create event, a guest's phone RSVP, a Hinglish reply, the forecast, a silent VIP and an AI-drafted nudge she approves, then the caterer pack.
