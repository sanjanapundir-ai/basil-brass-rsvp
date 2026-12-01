# Personas

Three people decide whether Basil & Brass works. The host runs the event. The guest answers (or does not). The caterer cooks for the number we give him. These are proto-personas. They are built from the project brief, desk research on Indian corporate events and common patterns in how hosts, guests and caterers work. The usability test in [usability-test-plan.md](usability-test-plan.md) is how we check them against real people.

All times are IST. All three use WhatsApp more than email.

---

## 1. Priya Malhotra, the host

**Role:** Client-relations manager at a mid-size financial services firm in Gurugram.
**Age:** 34.
**Events she runs:** One annual corporate gala (250 to 400 guests at a five-star banquet hall) and six to ten client dinners a year (20 to 60 guests at a private dining room).
**Tools today:** Excel guest list, Outlook, WhatsApp groups, a personal phone full of "Ji, confirming for Saturday?" messages.

### Goals

- Get a confirmed headcount 72 hours before the event, so the venue and caterer can lock numbers.
- Never exceed the venue's fire-safety capacity. The banquet hall will not let her in with 410 people on a 400 licence.
- Make sure every VIP client (MDs, CXOs, key accounts) has replied. A silent VIP is a seating and protocol risk.
- Hand the caterer a clean dietary split: veg, non-veg, Jain, vegan, allergies.
- Look organised in front of her boss and the clients.

### Frustrations

- Replies arrive everywhere: email, WhatsApp, a call to her desk, a word to her colleague in the lift.
- Guests write "will try to come", "+1 maybe", "haan, aa jaunga, wife bhi". She has to decode each one by hand.
- Plus-ones balloon. A guest invited alone brings a spouse and a parent.
- Reminders feel awkward to send to senior clients. She does not want to nag an MD three times.
- The Excel sheet is out of date the moment she closes it. Two colleagues edit different copies.
- On event week she works until 11 pm reconciling numbers.

### Context of use

- Desktop at the office for setup, the guest upload and the daily review (10 am and 5 pm IST).
- Phone in the car and between meetings, to check "how many yeses now?" and record a reply someone gave her verbally.
- Under time pressure. She checks the system in 2-minute bursts.

### Quote

> "I don't need another dashboard. I need someone to tell me who hasn't replied, which of them matter, and what number to give the chef."

### What the product must do for her

- Show one briefing on open: replies, seats against capacity, and a short list of who needs action, ranked.
- Read messy replies, including Hinglish and plus-ones, and ask the guest only when it is truly unclear.
- Send polite reminders on a schedule, with a cap, so she never has to chase by hand.
- Flag silent VIPs early, at the halfway point of the RSVP window, so she can call them personally.
- Let her record a phone or in-person RSVP in under 30 seconds.
- Refuse seats that would push the event over capacity, and tell her why.
- Produce the caterer pack and the final headcount without any manual counting.

---

## 2. Rahul Verma, the guest

**Role:** Regional head at a client company, Mumbai.
**Age:** 41.
**Relationship to the event:** Invited to Priya's client dinner and the annual gala. A VIP on both lists.

### Goals

- Reply in one tap, from his phone, between meetings.
- Bring his wife without making it a big conversation.
- Make sure the kitchen knows his mother is Jain if she comes.
- Not be asked the same question twice.

### Frustrations

- Long emails with a PDF invite he has to download and zoom.
- Forms that need a login, a captcha or ten fields.
- Being reminded after he has already said yes on WhatsApp to someone on the host's team.
- Not knowing if his reply "went through".

### Context of use

- Android phone, often on mobile data in a car or at an airport.
- Reads email in the Gmail app, mostly in the morning (8 to 9 am IST) and late evening.
- Replies in short sentences, often in Hinglish: "Yes, coming. 2 people. Wife is veg."
- Sometimes replies vaguely and forgets: "Will confirm by Friday."

### Quote

> "Just tell me the date, the place, and give me a button. I'll say yes."

### What the product must do for him

- A clean invitation email that reads well on a 6-inch screen, with the date and venue in the first two lines.
- A mobile-first RSVP page: attending or not, number of seats, diet, a note. Large tap targets. No sign-in.
- Accept a plain email reply too ("yes 2 veg") and understand it.
- Confirm the reply instantly, on screen and by email, so he knows it landed.
- Stop reminders the moment he replies.
- Let him change his answer later from the same link.

---

## 3. Chef Anand Iyer, the caterer

**Role:** Executive chef and owner of a premium catering firm serving corporate events in NCR.
**Age:** 49.
**Relationship to the event:** Contracted by the venue or the host. Never contacted by Basil & Brass directly. He receives the pack from Priya.

### Goals

- A firm headcount 72 hours out, so he can order produce and plan staff.
- The diet split early: how many veg, non-veg, Jain (no onion, no garlic, no root vegetables), vegan, and named allergies.
- A small, known buffer. He plans for confirmed plus 5 to 8 percent.
- One document, not five WhatsApp forwards.

### Frustrations

- Numbers that change the night before. A 40-cover swing means wasted food or a short buffet.
- "Mostly veg" is not a number. Jain guests discovered at the counter are a service failure.
- Allergy notes buried in a long email thread.
- Hosts who send a screenshot of an Excel sheet with hidden rows.

### Context of use

- Reads on his phone in the kitchen office, and prints for the team briefing.
- Wants totals first, then the detail.
- Uses the pack to brief sous-chefs and the service captain.

### Quote

> "Give me the number and the split three days before. If it changes after that, I need to know the same hour."

### What the product must do for him

- A caterer pack (built for Priya to forward) with total covers, a diet split table, Jain and allergy counts called out, and the list of guests with special needs.
- Printable and readable on a phone, in plain language, no app login.
- A clear "as of" timestamp in IST so he knows how fresh the number is.
- Since the system never emails the caterer, the pack must be easy for the host to send in one step.

---

## How the personas shape priorities

| Need | Priya | Rahul | Anand | Product response |
| --- | --- | --- | --- | --- |
| Know who needs action | High | | | Overview briefing and "Needs attention" list |
| Reply fast on a phone | | High | | Mobile RSVP page, plain email replies understood |
| Understand vague replies | High | Medium | | Rules plus AI reading, clarifying email only when needed |
| Capacity safety | High | | Medium | Capacity meter and hard limit |
| VIP follow-up | High | | | Silent-VIP escalation at half the window |
| Diet split early | Medium | Medium | High | Diet capture at RSVP, caterer pack |
| One clear final number | High | | High | Final headcount email at window close |
