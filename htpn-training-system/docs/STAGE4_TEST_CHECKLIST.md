# Stage 4 test checklist — feedback, outputs, 90-day follow-up

Run this after deploying Stage 4. Allow about 50 minutes with five dummy users.
Tick each box. Section F sends real e-mail: do not start it until everything
above it passes.

**What you need**

- Five test accounts on `@moh.gov.my`, already registered as participants.
- One Admin account and one Facilitator account (a second Facilitator for G3).
- The Sheet open in a second window so you can watch `Feedback`, `Outputs`,
  `FollowUp` and `AuditLog` fill up.
- A phone, for section H.
- Patience with dates: the follow-up is 90 days away, so section E asks you to
  move a class date backwards and then put it back. **Write down what you
  change.**

---

## A. Upgrading from Stage 3

- [ ] **A1** Note the row counts in `Participants`, `Attendance`, `TestScores`
      and `AuditLog`: ______ , ______ , ______ , ______
- [ ] **A2** In the Apps Script editor, replace the contents of `Code`, `Core`,
      `Setup`, `Styles` and `ClientJs`, and add three new script files:
      `Feedback`, `Outputs`, `Followup`.
- [ ] **A3** In the Sheet: **HIO Admin → 1. Create or repair sheets**.
- [ ] **A4** The counts from A1 are unchanged. *Setup never deletes.*
- [ ] **A5** Open `FollowUp`. Four new columns appear at the right-hand end:
      `due_date`, `invited_at`, `reminded_at`, `invite_status`.
- [ ] **A6** Open `Config`. These rows now exist: `followup_close_days` (150),
      `followup_emails_per_run` (80), `followup_send_enabled` (**FALSE**),
      `outputs_require_baseline` (**TRUE**).
- [ ] **A7** `followup_send_enabled` reads `FALSE`. **If it does not, stop and
      fix it before going on**: the rest of this checklist assumes no e-mail is
      being sent.
- [ ] **A8** Open `Lists`. An `invite_status` list exists with six values.
- [ ] **A9** Run setup a second time. It reports no changes.
- [ ] **A10** *(cosmetic, upgrades only)* In `Labels`, shorten `nav_checkin` to
      `Hadir`, `nav_feedback` to `Maklum`, `nav_outputs` to `Hasil`. Otherwise
      the fifth tab needs a sideways swipe on a phone. New installations
      already have the short wording.

## B. Class feedback

Have all five dummy users checked in to one completed class first.

- [ ] **B1** Sign in as **user 1**. A **Maklum / Feedback** tab now appears.
      It lists the classes they attended, with the ones not yet commented on
      at the top.
- [ ] **B2** Open the form for one class. Three 1–5 scales, a pace question,
      a 0–10 scale and two optional comment boxes. Every point of every scale
      is a full tap target.
- [ ] **B3** Press **Hantar / Submit** with nothing filled in. Five separate
      complaints appear, one per required question. Nothing is written to
      `Feedback`.
- [ ] **B4** Fill in the five required answers, leave both comment boxes blank,
      submit. It is accepted. *Free text is optional on purpose.*
- [ ] **B5** The class now shows as done, with a timestamp. Opening it again is
      refused — one response per person per class.
- [ ] **B6** In the Sheet, the new `Feedback` row carries a participant code
      and **no name and no e-mail address**.
- [ ] **B7** Users 2, 3 and 4 each submit, with different ratings and with
      comments. Spread the NPS answers: one 10, one 9, one 3.
- [ ] **B8** **User 5, who did *not* attend that class**, cannot submit
      feedback for it: the class is not in their list, and the server refuses
      it even if they get there.

## C. Who can see what in the feedback

- [ ] **C1** Sign in as the **Facilitator who owns that class**. Open the class
      from **Kelas / Classes** and scroll to the feedback card.
- [ ] **C2** The means, the NPS and the pace breakdown are shown, with the
      number of responses against the number who attended.
- [ ] **C3** **No comment carries a participant code, and none carries a
      submission time.** Reload the page two or three times: *the comments come
      back in a different order each time.* Both are deliberate — order is as
      identifying as a name when you have the attendance list in front of you.
- [ ] **C4** Sign in as the **second Facilitator**, who does not own the class.
      They cannot open it at all.
- [ ] **C5** Sign in as **Admin**. Open the same class. Now each comment shows
      the participant code.
- [ ] **C6** In `AuditLog`, a `VIEW_FEEDBACK_ATTRIBUTED` row was written for
      that look, with the Admin's e-mail. *Looking is allowed; looking
      unobserved is not.*
- [ ] **C7** Find the `FEEDBACK_SUBMIT` rows in `AuditLog`. They say who and
      which class. **None of them contains any of the comment text.**
- [ ] **C8** Sign in as a plain **participant** and try to reach the summary.
      Refused.

## D. The output register and the baseline rule

This is the most important section in the checklist. Work through it in order.

- [ ] **D1** Sign in as **user 1**. Open **Hasil / Outputs → Daftar hasil kerja**.
- [ ] **D2** Fill in only the name, the problem and the department. Save. It is
      accepted. *An output can be registered before it has any measurement —
      most will be.*
- [ ] **D3** Edit it. Enter a **current value** of `12` and a measurement
      period, nothing else. Save. **Refused**, with a sentence explaining that a
      baseline must come first.
- [ ] **D4** Now enter a **baseline value of 30** and nothing else. Refused:
      the metric and the baseline period are named as missing. *A baseline is
      all three parts or none.*
- [ ] **D5** Enter all three — metric, value `30`, period — with no current
      value. Accepted.
- [ ] **D6** Edit again and add current value `12` and its measurement period.
      Accepted.
- [ ] **D7** Edit once more. **Try to change the baseline from 30 to 90.** The
      metric, baseline and baseline-period boxes are **greyed out and cannot be
      typed into**. Force it if you can (for example by submitting the form
      from the browser console): the server refuses and names the field.
- [ ] **D8** Check the Sheet: `baseline_value` is still **30**.
- [ ] **D9** Change the status to *In routine use* and the current value to
      `10`. Accepted — *freezing the baseline does not freeze the entry.*
- [ ] **D10** In `AuditLog`, the `OUTPUT_UPDATE` row for D9 shows the change as
      `current_value: 12 -> 10`, not merely "updated".
- [ ] **D11** Enter an IC number in the team members box — try both
      `850101-10-5566` and `850101105566`. Both refused.
- [ ] **D12** Enter a link beginning `http://`. Refused: it must be `https://`.
- [ ] **D13** Set the status to *Pilot* with no deployment date. Refused.
- [ ] **D14** Sign in as **user 2**. They see only their own outputs — user 1's
      is not listed. Signing in as the Facilitator, all of them are.
- [ ] **D15** As user 2, try to edit user 1's entry by its ID. Refused, and
      user 1's entry is unchanged.

## E. The 90-day follow-up, with e-mail still switched off

- [ ] **E1** Sign in as any participant. The **Maklum / Feedback** tab shows no
      90-day survey card yet: the workshop has not finished 90 days ago.
- [ ] **E2** In the Sheet, find the class flagged `is_final_session = Yes` for
      W1 and **change its date to 100 days ago**. Write the original date here:
      ______________
- [ ] **E3** **HIO Admin → 90-day follow-up → Run the sweep now.** It reports
      rows created and invitations sent, and says **sending is off**.
- [ ] **E4** `FollowUp` now has one row per attendee, each with a `due_date`,
      an `invited_at` and `invite_status = Invited`.
- [ ] **E5** `AuditLog` has one `FOLLOWUP_EMAIL_SIMULATED` row per person.
      **Check your inbox: nothing arrived.**
- [ ] **E6** Run the sweep again. It reports 0 created, 0 invited, 0 reminded.
      *Safe to re-run.*
- [ ] **E7** Sign in as a participant. The 90-day survey card now appears.
      Open it.
- [ ] **E8** Answer **Ya** to "still using it" but leave the "what for" box
      empty. Refused.
- [ ] **E9** Enter `80` hours saved. Refused. Enter `-1`. Refused. Enter `dua`.
      Refused. Leave it blank. Accepted.
- [ ] **E10** Submit a complete answer. The `FollowUp` row for that person is
      **filled in**, `invite_status` becomes `Answered`, and **no second row is
      added**.
- [ ] **E11** Try to answer again. Refused.
- [ ] **E12** Have two more users answer. Leave at least one not answering.
- [ ] **E13** Move the final class date to **98 days ago** and run the sweep.
      Exactly one reminder goes to the person who has not answered;
      `invite_status` becomes `Reminded`. Run it again: no second reminder.
- [ ] **E14** Check the people who already answered: they have **no**
      `reminded_at` value.
- [ ] **E15** Set that person's `status` to `Withdrawn` in `Participants`, set
      their `invite_status` back to `Pending`, and run the sweep. Their row is
      marked `Failed`, not e-mailed. Set the status back to `Active`.
- [ ] **E16** Move the final class date to **160 days ago** and run the sweep.
      Unanswered rows become `Closed`, and a participant opening the survey is
      told it has closed.
- [ ] **E17** **Put the class date back to the value you wrote at E2.**

## F. Switching e-mail on — do this last

Only start this section when A–E all pass. It writes to real inboxes.

- [ ] **F1** Set the five dummy accounts' `email` values to addresses you can
      actually open.
- [ ] **F2** Set `followup_send_enabled` to `TRUE` in `Config`. Wait a minute
      (the Config cache).
- [ ] **F3** Set one row's `invite_status` back to `Pending` and run the sweep
      by hand.
- [ ] **F4** **Exactly one e-mail arrives**, at the right address. It is
      bilingual, it carries the link to the web app, it carries that reader's
      own participant code — **and nobody else's**.
- [ ] **F5** `AuditLog` shows `FOLLOWUP_EMAIL_SENT`, not `SIMULATED`.
- [ ] **F6** **HIO Admin → 90-day follow-up → Install the daily trigger.**
- [ ] **F7** Install it again. The message says it removed the old one first.
      In **Apps Script → Triggers**, there is **exactly one** trigger for
      `runFollowUpSweep`.
- [ ] **F8** Remove the trigger from the menu. The trigger list is empty.
      Re-install it when you are ready for the real cohort.

## G. The Admin panel

- [ ] **G1** Sign in as **Admin → Susulan 90 Hari**. The response rate, the
      proportion still using AI weekly, and the median hours saved all appear.
- [ ] **G2** The median is labelled **median** and **self-report**, and shows
      its `n`. *If anyone asks you for "the average hours saved", this is the
      number to give them, with that sentence attached.*
- [ ] **G3** Prove the median does its job: in `FollowUp`, set three answered
      rows' hours to `2`, `3` and `40`. The panel reads **3**, not 15.
- [ ] **G4** Below it, the output register summary shows the total, how many
      have a baseline, and how many have a result. **The gap between the last
      two is the honest state of your impact evidence.**
- [ ] **G5** The summary reports *value went up* and *value went down*, never
      "improvement". *The system does not know whether up is better.*
- [ ] **G6** The trigger status and the e-mail on/off state are both shown as
      coloured pills, so nobody has to guess.

## H. On a phone

- [ ] **H1** Open the app on a real phone. The tab bar shows five tabs —
      Utama, Hadir, Ujian, Maklum, Hasil — and **all five are visible without
      swiping sideways**.
- [ ] **H2** The feedback form's scales are tappable with a thumb, and the
      0–10 scale wraps onto three rows rather than scrolling sideways.
- [ ] **H3** On the output form for an entry with a result, the frozen boxes
      are visibly grey with a dashed border. Tapping one does not open the
      keyboard.
- [ ] **H4** Switch to English and back. Every Stage 4 screen is translated,
      including the error messages.

## I. Data protection, once more

- [ ] **I1** Search `Feedback`, `Outputs` and `FollowUp` for any name, e-mail
      address or IC number. There are none, except `updated_by` in `Outputs`,
      which records which staff member last edited the entry and is there on
      purpose.
- [ ] **I2** Confirm nobody has typed patient details into a free-text box.
      Do this again before any export.

---

**Result:** ______ of 78 checks passed.
**Run by:** ______________________  **Date:** ______________
**Anything that failed, and what was done about it:**
