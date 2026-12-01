# Journey map

This map follows Priya (see [personas.md](personas.md)) through a client dinner for 60 guests at a private dining room in Gurugram. The RSVP window is 10 days. The event is on a Saturday at 8 pm IST.

Emotion is rated low, medium or high. Low means stressed or frustrated. High means confident and in control.

## Host journey: today, without Basil & Brass

A short baseline, so the gains are clear.

| Stage | What happens today | Emotion |
| --- | --- | --- |
| Plan | Venue gives capacity on a call. Nobody writes it down. | Medium |
| Guest list | Three Excel copies across two colleagues. | Low |
| Invite | Outlook mail merge, then WhatsApp forwards for VIPs. | Medium |
| Chase | Manual follow-ups. Awkward calls to senior clients. | Low |
| Changes | Plus-ones and diet notes arrive on WhatsApp and are lost. | Low |
| Close | Counting by hand at 11 pm. | Low |
| Brief caterer | Screenshot of a spreadsheet. Chef calls back with questions. | Low |

## Host journey: with Basil & Brass

| Stage | Actions | Thoughts | Emotion | Pain points | Feature that addresses it |
| --- | --- | --- | --- | --- | --- |
| 1. Plan the event | Sets name, date, venue, capacity (60) and RSVP deadline. Chooses reminder timing. | "Is the capacity right? What will the guest see?" | Medium | Unsure how the invite will look. Capacity often forgotten until too late. | Create-event wizard with a live email preview. Capacity is a required field and drives the meter from day one. |
| 2. Build the guest list | Fills the Excel template: name, email, phone, seats allowed, VIP flag, diet if known. Uploads it. | "Did I mess up an email address? Who is a VIP again?" | Medium | Typos and duplicates. Hidden rows. Seats left blank. | Upload validation lists every problem by row and blocks sending until the file is clean. The host gets the same list by email. No guest is contacted from a bad file. |
| 3. Invite | Confirms the upload. Invitations go out at once. | "Good, that's done. I hope they open it." | High | Not knowing if mail was sent. | Outbox on the event page shows every message. Activity log records each send with an IST time. |
| 4. Chase | Checks the Overview each morning. Sees who is silent and which of them are VIPs. | "Who do I actually need to call?" | Medium to low as the deadline nears | Nagging senior clients. Losing track of who was reminded. | Automatic reminders on a schedule with a cap. Silent VIPs raised to high priority at half the window. "Needs attention" ranks what to do next. Daily digest email. |
| 5. Handle changes | A guest calls to add his wife. Another writes "haan, 3 log, ek Jain". Another asks to bring 4 when allowed 2. | "Can I fit them? Did the system understand that?" | Low to medium | Hinglish and vague replies. Over-allocation. Phone RSVPs that never reach the sheet. | Reply reading by rules, then AI for unclear ones (used only at 80% confidence or more, marked "Read by AI"). Clarifying email when still unsure. Record a phone RSVP from the guest drawer. Capacity limit refuses seats that would overflow and explains why. |
| 6. Close | The window closes. Final numbers lock. | "Is this the real number? Can I send it to the chef?" | High | Last-minute replies. Doubt about the total. | Countdown ring shows time left. At close, the host receives the "Final headcount" email with a diet summary. |
| 7. Brief the caterer | Opens the caterer pack. Forwards it to Chef Anand. | "Will he have questions?" | High | Missing Jain or allergy detail. Unclear "as of" time. | Caterer pack: total covers, diet split, Jain and allergy callouts, timestamp in IST, printable. The system never emails the caterer itself, so the host stays in control. |

### Emotional curve

```
High   |              3                    6       7
Medium |   1     2           4
Low    |                            5
       +--------------------------------------------------
         Plan  List  Invite  Chase  Changes  Close  Brief
```

The lowest point is handling changes. That is where reply reading, the guest drawer and the capacity rule matter most. The design invests the most there.

## Guest journey: Rahul replies on his phone

| Stage | Actions | Thoughts | Emotion | Pain points | Feature that addresses it |
| --- | --- | --- | --- | --- | --- |
| 1. Receive | Sees the invite in Gmail at 8:40 am in a cab. | "When is it? Where?" | Medium | Long emails, attachments. | Date, time (IST) and venue in the first lines. No attachments. |
| 2. Decide | Checks his calendar. Wife is free. | "Can I bring her?" | Medium | Unclear plus-one rules. | The invite states the seats allowed for him. |
| 3. Reply | Taps the RSVP button. Picks "Attending", 2 seats, one veg, one Jain. | "Hope this is quick." | High | Logins, small buttons, long forms. | Mobile-first RSVP page: no sign-in, large tap targets, four fields. A plain email reply ("yes 2, wife Jain") also works. |
| 4. Confirmation | Sees a confirmation screen and gets a confirmation email. | "Done. It went through." | High | Not knowing if the reply landed. | Instant on-screen and email confirmation. Reminders stop. |
| 5. Change | Two days later his mother cannot come. Opens the same link and changes to 1 seat. | "Easy." | High | Having to call the host. | Same link edits the reply until the window closes. The host sees the change in the activity log. |

### If Rahul goes silent

| Day | What happens |
| --- | --- |
| Day 0 | Invitation sent. |
| Day 3 | First polite reminder. |
| Day 5 (half the window) | Rahul is a VIP, so he is raised to high priority on Priya's "Needs attention" list. Priya decides whether to call him. |
| Day 7 | Second reminder. |
| Day 10 | Window closes. Rahul is counted as no reply in the final headcount. |
