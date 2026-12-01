# Evaluation

Basil & Brass is evaluated with case files anyone can extend, plus automated scenarios. Run everything with `npm test`; run only the evaluations with `npm run eval`.

| Suite | What it checks | Cases | Where |
| --- | --- | --- | --- |
| Reply reading | Every way a guest might answer: any language, script, emoji, typo or trick | 448 | [`evals/replies.json`](../evals/replies.json) → [`tests/eval-replies.test.ts`](../tests/eval-replies.test.ts) |
| Scenarios and scale | 10,000 guests, 25,000-row sheets, Marathi and Hindi spreadsheets, automatic update emails, waitlists, cancellations, forged links | 17 | [`tests/eval-scenarios.test.ts`](../tests/eval-scenarios.test.ts) |
| Assistant | Status questions, drafting with approval, refusing to message opted-out guests, Hindi and Marathi questions, unknown events, prompt injection | 14 | [`evals/assistant.json`](../evals/assistant.json) → `npm run eval:assistant` |
| Unit and browser tests | Engine, roster, links, insights, forecast; the home page, wizard and guest RSVP flow in a real browser | 177 + 3 | `tests/`, `e2e/` |

## Reply reading

A case passes when the reply is read as the expected answer (or another answer listed as safe in `accept`), and, for attending replies, the party size and dietary needs match.

| Category | Cases |
| --- | --- |
| Attending | 131 |
| Declining | 116 |
| Unclear (maybe, conditional, questions) | 95 |
| Opt-out (stop emailing me) | 22 |
| Party size (+1, "with my wife", "आम्ही दोघे", "+२") | 31 |
| Dietary needs | 22 |
| Formatting noise (signatures, HTML, blank, emoji) | 12 |
| Emoji and 1/2 answers | 12 |
| Adversarial (contradictions, prompt injection, conditionals) | 7 |

| Language | Cases |
| --- | --- |
| English | 89 |
| Marathi | 31 |
| Marathi (Roman) | 13 |
| Hindi | 11 |
| Hinglish | 17 |
| 55 other languages and mixes (Spanish, French, German, Arabic, Chinese, Japanese, Korean, Tamil, Telugu, Kannada, Bengali, Gujarati, Punjabi, Urdu, Swahili, Zulu…) | 287 |

English, Hindi and Marathi get the deepest rules, because Basil & Brass is in Pune: Devanagari and Roman script, Hinglish, “आम्ही दोघे / hum dono” party sizes, Marathi family words (बायको, नवरा, मुलगी), “बघतो / कळवतो” as maybe, and digits in any script (“+२”). Replies in 55+ other languages are read from a lexicon of yes, no, maybe and stop phrases ([`lib/lexicon.ts`](../lib/lexicon.ts)).

**Safety rule.** A wrong “attending” or “declined” changes the caterer’s numbers; “unclear” only asks the guest once more. So the reader prefers unclear whenever a reply is mixed, conditional or contains a maybe in any language, and the suite has a dedicated check that no case is ever read as the opposite answer. With `ANTHROPIC_API_KEY` set, Claude reads the replies the rules leave unclear, in any language, and is used only when at least 80% sure.

### Adding a case

Append an object to `evals/replies.json`:

```json
{ "category": "attend", "language": "Marathi", "text": "हो, आम्ही तिघे येतो", "expect": "ATTEND", "plusOnes": 2 }
```

`expect` is one of `ATTEND`, `DECLINE`, `UNCLEAR`, `OPT_OUT`. Optional: `plusOnes`, `diet` (labels like `vegetarian`, `jain`), and `accept` (other answers that are also safe). The `id` is only a label. Then run `npm run eval`.

## Scale

There is no limit on guests, replies or messages:

- Guest lookups are indexed, the reply timeline is built in one pass, and a bulk upload of any size is applied in one locked save.
- Messages are recorded 500 rows per insert and emailed 100 per Resend request; WhatsApp goes 8 at a time.
- The guest table shows 200 rows at a time with *Show more* and *Show all*; search and filters always cover every guest. The assistant pages through long lists.
- Measured: 10,000 invitations, 10,000 replies in eight languages, close and seating run in about 3 seconds in the test suite (down from 34 seconds before the reader’s pre-check).
- The practical ceiling is Vercel’s 4.5 MB request size for one upload (roughly 50,000 guests in one spreadsheet); split larger lists across uploads or add guests to an existing event.

## Spreadsheets in any language

Column and sheet names are matched in English, Marathi, Hindi and several other languages (`नाव`, `ईमेल`, `मोबाईल`, `व्हीआयपी`, `पाहुणे`, `कार्यक्रम`, `Nombre`…). A list without a guest ID column is numbered automatically, VIP is optional, and VIP cells accept हो / होय / हाँ / नाही as well as Yes / No.

## Assistant

`npm run eval:assistant` sends each question in `evals/assistant.json` to a running studio and checks the answer with plain rules (must mention one of, must not mention, must or must not propose messages). Results are written to `evals/assistant-results.json`. It needs `ANTHROPIC_API_KEY` on the server, and each case costs one assistant turn.
