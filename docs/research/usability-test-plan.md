# Usability test plan

## Purpose

Find out whether hosts can run an event end to end without help, and whether guests can RSVP on a phone in under a minute. The results feed the next design iteration and check the personas in [personas.md](personas.md).

## Goals

1. Can a first-time host create an event and upload a guest list without errors?
2. Can a host find who needs chasing, and which of them are VIPs, within 30 seconds of opening the app?
3. Can a host record a phone RSVP, including a plus-one and a Jain diet, in under a minute?
4. Can a host produce and send the caterer pack without counting anything by hand?
5. Can a guest RSVP on a phone without confusion?
6. Do hosts trust the assistant's answers, and understand that it drafts but never sends?

## Method

- Moderated, one person at a time, 45 minutes.
- Remote on Google Meet with screen share, or in person in Gurugram or Mumbai.
- Think-aloud protocol.
- Desktop (Chrome, 1440 px wide) for host tasks. The participant's own Android or iPhone for the guest task.
- Test build: the live app at https://basil-brass-rsvp-one.vercel.app with `EMAIL_MODE=simulated` and a seeded demo event. No real guest is emailed.
- Recording with consent. Notes by a second team member.

## Participants (5)

Five participants find most of the serious problems in a focused flow. We recruit to cover the three personas.

| ID | Profile | Matches | Device for guest task | Notes |
| --- | --- | --- | --- | --- |
| P1 | Client-relations manager, BFSI, Gurugram, runs 8+ client events a year | Priya | Android | Heavy Excel user |
| P2 | Executive assistant to a CEO, Mumbai, organises board dinners | Priya | iPhone | Handles many VIPs |
| P3 | Freelance wedding and corporate event planner, Delhi | Priya (power user) | Android | Uses WhatsApp for everything |
| P4 | Sales director who is often a guest at client events, Bengaluru | Rahul | Android | Replies mostly in Hinglish |
| P5 | Head chef or banquet manager at a hotel or catering firm, NCR | Anand | Android | Reviews the caterer pack only, plus the guest task |

Screening criteria:

- Has organised or attended at least three corporate events in the past year.
- Uses email and WhatsApp daily.
- Not a software designer or developer.
- Mix of ages (28 to 55) and at least two women.

Incentive: a ₹1,500 Amazon voucher.

## Tasks

Each task starts from a stated screen. The moderator reads the scenario, then stays quiet.

### Task 1: Create an event

**Scenario:** "You are hosting the 'Q4 Client Dinner' at The Leela Ambience, Gurugram, on Saturday 20 December at 8 pm. The room holds 60. Replies are due by 15 December. Set it up and upload the guest list we gave you."

**Start:** Overview.
**Success criteria:**
- Event created with the correct date, time (IST), capacity and deadline.
- Guest list uploaded with no validation errors left.
- Participant looked at the email preview before sending.
- Done in under 4 minutes.

### Task 2: Find who needs chasing

**Scenario:** "It is five days before the deadline. Who should you follow up with today? Which of them are VIPs?"

**Start:** Overview, seeded event with 18 silent guests, 4 of them VIPs.
**Success criteria:**
- Names at least 3 of the 4 silent VIPs.
- Uses the Overview briefing or "Needs attention", not a manual scan of the full guest table.
- Done in under 60 seconds.

### Task 3: Record a phone RSVP

**Scenario:** "Rahul Verma just called. He is coming with his wife. She is Jain. Record that."

**Start:** Event detail page.
**Success criteria:**
- Opens Rahul's guest drawer.
- Records attending, 2 seats, one Jain diet.
- Sees the capacity meter update.
- Done in under 60 seconds with no errors.

### Task 4: Send the caterer pack

**Scenario:** "The window has closed. Chef Anand needs the final number and the diet split. Get it to him."

**Start:** Event detail page, event closed.
**Success criteria:**
- Opens the caterer pack.
- Reads out the total covers and the Jain count correctly.
- Uses the send, copy or print action to get it out.
- Done in under 2 minutes.

### Task 5: RSVP as a guest on a phone

**Scenario:** "You got this invitation on your phone. You can come, and you are bringing one person. Your guest is vegetarian. Reply."

**Start:** The invitation email open on the participant's phone.
**Success criteria:**
- Reaches the RSVP page from the email.
- Submits attending, 2 seats, one veg.
- Sees the confirmation and can say what was recorded.
- Done in under 60 seconds.

### Task 6: Ask the assistant about VIPs

**Scenario:** "Ask the assistant which VIPs have not replied, and get a draft reminder for them."

**Start:** Assistant page.
**Success criteria:**
- Gets a correct list of silent VIPs.
- Gets a draft message.
- Can explain that the assistant did not send anything, and what they would need to do to send it.
- Done in under 2 minutes.

## Moderator script

### Welcome (3 minutes)

"Thank you for joining. I'm [name], and this is [note-taker], who will take notes.

We are testing a system that helps hosts manage RSVPs and headcounts for events. We are testing the product, not you. There are no wrong answers. If something is confusing, that is exactly what we need to know.

Please think aloud as you go. Tell me what you're looking at, what you expect, and what surprises you.

I may not answer questions during a task. That is so we can see how the product works on its own. I'll answer everything at the end.

With your permission we will record the screen and audio. The recording stays with the project team and is deleted after the project is graded. Is that okay?"

### Warm-up (5 minutes)

- "Tell me about the last event you organised or attended. How did RSVPs work?"
- "What was the most annoying part?"
- "How do people usually reply to you: email, WhatsApp, a call?"

### Tasks (25 minutes)

For each task:

1. Read the scenario aloud. Hand over a printed card with the same text.
2. "Please start when you're ready. Tell me when you think you're done."
3. Stay quiet. If they are stuck for 2 minutes, ask: "What would you try next?" If stuck for 3 minutes, mark the task as failed and move on.
4. After each task ask:
   - "On a scale of 1 to 7, how easy was that?" (1 very hard, 7 very easy)
   - "Was anything unexpected?"

Probes to use sparingly:

- "What do you think this does?"
- "What did you expect to happen?"
- "Where would you look for that?"

Do not say "click here", "good" or "right". Use neutral prompts like "Mm-hmm" or "Go on".

### SUS questionnaire (5 minutes)

"Please fill in this short questionnaire about the whole experience. Go with your first reaction."

### Debrief (7 minutes)

- "What did you like most?"
- "What would stop you from using this for a real event?"
- "If you could change one thing, what would it be?"
- "Would you trust the assistant's answers? Why or why not?"
- "Anything else you want to tell us?"

"Thank you. Your voucher will arrive by email within 2 working days."

## System Usability Scale (SUS)

Ask the participant to rate each statement from 1 (strongly disagree) to 5 (strongly agree).

| # | Statement | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | I think that I would like to use this system frequently. | | | | | |
| 2 | I found the system unnecessarily complex. | | | | | |
| 3 | I thought the system was easy to use. | | | | | |
| 4 | I think that I would need the support of a technical person to be able to use this system. | | | | | |
| 5 | I found the various functions in this system were well integrated. | | | | | |
| 6 | I thought there was too much inconsistency in this system. | | | | | |
| 7 | I would imagine that most people would learn to use this system very quickly. | | | | | |
| 8 | I found the system very cumbersome to use. | | | | | |
| 9 | I felt very confident using the system. | | | | | |
| 10 | I needed to learn a lot of things before I could get going with this system. | | | | | |

### Scoring

1. For odd items (1, 3, 5, 7, 9): score = response minus 1.
2. For even items (2, 4, 6, 8, 10): score = 5 minus response.
3. Add the ten scores. The total is between 0 and 40.
4. Multiply the total by 2.5. The SUS score is between 0 and 100.

Example: odd responses 4, 5, 4, 4, 5 give 3 + 4 + 3 + 3 + 4 = 17. Even responses 2, 1, 2, 2, 1 give 3 + 4 + 3 + 3 + 4 = 17. Total 34. SUS = 34 x 2.5 = 85.

How to read it:

- 68 is the commonly cited average.
- Above 80 is good. Above 85 is excellent.
- Below 68 means usability needs work.

Our target: average SUS of 80 or more across the five participants.

## Success metrics

| Metric | Target |
| --- | --- |
| Task success rate (all tasks, all participants) | 90% or more |
| Task 2 time (find who to chase) | Under 60 seconds median |
| Task 5 time (guest RSVP on phone) | Under 60 seconds median |
| Errors per task | Under 1 on average |
| Ease rating per task (1 to 7) | 6 or more median |
| SUS | 80 or more average |

## Results template

Fill this in after each session. Time is in seconds. Success is Y (no help), P (partial or with a hint) or N (failed). Errors are slips or wrong paths that the participant had to recover from.

### Task results

| Participant | Task | Success (Y/P/N) | Time (s) | Errors | Ease (1-7) | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| P1 | 1. Create event | | | | | |
| P1 | 2. Who to chase | | | | | |
| P1 | 3. Phone RSVP | | | | | |
| P1 | 4. Caterer pack | | | | | |
| P1 | 5. Guest RSVP | | | | | |
| P1 | 6. Assistant | | | | | |
| P2 | 1. Create event | | | | | |
| P2 | 2. Who to chase | | | | | |
| P2 | 3. Phone RSVP | | | | | |
| P2 | 4. Caterer pack | | | | | |
| P2 | 5. Guest RSVP | | | | | |
| P2 | 6. Assistant | | | | | |
| P3 | 1. Create event | | | | | |
| P3 | 2. Who to chase | | | | | |
| P3 | 3. Phone RSVP | | | | | |
| P3 | 4. Caterer pack | | | | | |
| P3 | 5. Guest RSVP | | | | | |
| P3 | 6. Assistant | | | | | |
| P4 | 1. Create event | | | | | |
| P4 | 2. Who to chase | | | | | |
| P4 | 3. Phone RSVP | | | | | |
| P4 | 4. Caterer pack | | | | | |
| P4 | 5. Guest RSVP | | | | | |
| P4 | 6. Assistant | | | | | |
| P5 | 4. Caterer pack | | | | | |
| P5 | 5. Guest RSVP | | | | | |

### SUS scores

| Participant | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Raw (0-40) | SUS (0-100) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | | | | | | | | | | | | |
| P2 | | | | | | | | | | | | |
| P3 | | | | | | | | | | | | |
| P4 | | | | | | | | | | | | |
| P5 | | | | | | | | | | | | |
| **Average** | | | | | | | | | | | | |

### Summary by task

| Task | Success rate | Median time (s) | Mean errors | Median ease |
| --- | --- | --- | --- | --- |
| 1. Create event | | | | |
| 2. Who to chase | | | | |
| 3. Phone RSVP | | | | |
| 4. Caterer pack | | | | |
| 5. Guest RSVP | | | | |
| 6. Assistant | | | | |

### Notable quotes

| Participant | Task | Quote | Theme |
| --- | --- | --- | --- |
| | | | |
| | | | |
| | | | |

### Issues found

Severity: 1 cosmetic, 2 minor, 3 major, 4 blocker.

| # | Issue | Task | Participants affected | Severity | Proposed fix |
| --- | --- | --- | --- | --- | --- |
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |
