# HIO Training and Impact Evaluation System (HTPN)

Healthcare Intelligence Office (HIO), Hospital Tengku Permaisuri Norashikin, Kajang,
Ministry of Health Malaysia.

A Google Apps Script web app with a single Google Sheet as the database. It records the
HIO AI training programme so the same data serves monthly management reporting, the
85% clinical-staff training target, and a peer-reviewed research paper.

**Stage 1 of 6 — delivered.** Database setup, roles, bilingual interface, registration
with dual consent, pseudonymous participant codes, audit log, lock-protected writes.

---

## 1. Files in this folder

| File | Purpose | Lines |
|---|---|---|
| `appsscript.json` | Manifest: time zone, OAuth scopes, web app access | 17 |
| `Code.gs` | Web app entry point, the public API, the Sheet menu | ~490 |
| `Core.gs` | Plumbing: locks, audit, config, labels, lists, table read/write | ~480 |
| `Setup.gs` | The database definition, one-click setup, seed data, the starter question bank | ~1470 |
| `Auth.gs` | Role resolution and role maintenance | ~150 |
| `Participants.gs` | Registration, consent, profile, participant codes | ~280 |
| `Admin.gs` | Roles, participant list, audit viewer, system status, data quality | ~150 |
| `Sessions.gs` | Classes, the rotating check-in code, attendance, the class list export | ~760 |
| `Tests.gs` | The item bank, the pre/post test windows, delivery and scoring | ~930 |
| `Feedback.gs` | Per-class feedback, and the rules that keep it unattributed | ~260 |
| `Outputs.gs` | The output register and the baseline rule | ~380 |
| `Followup.gs` | The 90-day survey, the nightly sweep, the reminder e-mails | ~520 |
| `Dashboard.gs` | The 85% target, coverage, the funnel, pre/post gain, the HR headcount | ~430 |
| `DataQuality.gs` | Thirty-three checks, in six groups, with a severity and a remedy each | ~430 |
| `Index.html` | The single page the browser loads | 50 |
| `Styles.html` | The look. Mobile-first CSS | ~290 |
| `QrJs.html` | A QR code encoder written from scratch, so no token leaves the hospital | ~590 |
| `ClientJs.html` | All browser behaviour: screens, forms, validation | ~2540 |
| `docs/STAGE1_TEST_CHECKLIST.md` | Stage 1 test run with five dummy users | — |
| `docs/STAGE2_TEST_CHECKLIST.md` | Stage 2 test run with five dummy users | — |
| `docs/STAGE3_TEST_CHECKLIST.md` | Stage 3 test run with five dummy users | — |
| `docs/STAGE4_TEST_CHECKLIST.md` | Stage 4 test run with five dummy users | — |
| `docs/STAGE5_TEST_CHECKLIST.md` | Stage 5 test run with five dummy users | — |

Read the files in this order if you are new: `Code.gs`, `Core.gs`, `Setup.gs`, `Auth.gs`,
`Participants.gs`, `Admin.gs`, `Sessions.gs`, `Tests.gs`, `Feedback.gs`, `Outputs.gs`,
`Followup.gs`, `Dashboard.gs`, `DataQuality.gs`, then the HTML files. `QrJs.html` is the one
file you can safely ignore: it is a self-contained implementation of the QR standard and
contains nothing specific to this programme.

---

## 2. Deployment, step by step

Do these once. It takes about fifteen minutes.

### 2.1 Create the database spreadsheet

1. Sign in to Google with your **moh.gov.my** account.
2. Go to <https://sheets.new> and create a blank spreadsheet.
3. Rename it: **HIO Training System — Database (HTPN)**.
4. Move it into a Drive folder that is shared with **nobody** except HIO Admins.
   The `Participants` sheet holds names and emails. The web app reads the Sheet on
   your behalf, so staff never need access to it.

### 2.2 Create the Apps Script project

5. In that spreadsheet: **Extensions → Apps Script**. A bound project opens.
6. Rename the project: **HIO Training System (HTPN)**.
7. Click the gear icon (**Project Settings**) and tick
   **Show "appsscript.json" manifest file in editor**.
8. Create the files below. Use the **+** next to *Files*; choose *Script* for `.gs`
   and *HTML* for `.html`. Enter the name **without** the extension — Apps Script adds it.

   | Create as | Name to type | Paste from |
   |---|---|---|
   | (already exists) | `Code` | `Code.gs` — delete the sample `myFunction` first |
   | Script | `Core` | `Core.gs` |
   | Script | `Setup` | `Setup.gs` |
   | Script | `Auth` | `Auth.gs` |
   | Script | `Participants` | `Participants.gs` |
   | Script | `Admin` | `Admin.gs` |
   | Script | `Sessions` | `Sessions.gs` |
   | Script | `Tests` | `Tests.gs` |
   | HTML | `Index` | `Index.html` — replace all the sample content |
   | HTML | `Styles` | `Styles.html` |
   | HTML | `QrJs` | `QrJs.html` |
   | HTML | `ClientJs` | `ClientJs.html` |
   | (manifest) | `appsscript.json` | `appsscript.json` — replace all of it |

9. Press **Ctrl+S** / **Cmd+S** to save.

### 2.3 Build the database

10. In the editor's function dropdown choose **setupSystem**, then press **Run**.
11. Google asks for authorisation: **Review permissions → choose your account →
    Advanced → Go to HIO Training System (unsafe) → Allow**. This warning is
    normal for a script that is not published to the Marketplace; you are
    authorising your own code.
12. The run finishes in 30–60 seconds. Go back to the spreadsheet: fifteen tabs now
    exist, with headers, dropdowns and seed data.

### 2.4 Deploy the web app

13. In the editor: **Deploy → New deployment → Select type (gear) → Web app**.
14. Fill in:
    - **Description:** `Stage 3`
    - **Execute as:** `Me (your.name@moh.gov.my)`
    - **Who has access:** `Anyone within Ministry of Health Malaysia`
15. Click **Deploy**, then copy the **Web app URL**. That is the link staff use.
    It is also available later from the Sheet menu: **HIO Admin → Show the web app address**.

### 2.5 Configure for HTPN

16. In the Sheet, open the **Lists** tab and replace the seeded `department` rows with
    the real HTPN department list. Leave `value_code` as the stored English value and
    put the Malay wording in `label_bm`.
17. Open **Config** and set `support_email`. Check `target_pct` is `0.85`.
18. Open **Roles** and add your HIO colleagues: one row each, `role` = `Admin` or
    `Facilitator`, `active` = `Yes`. Registered staff become `Participant`
    automatically — they do not need a row.
19. Back in the Sheet: **HIO Admin → 2. Refresh lists and validation**. This re-applies
    the dropdowns after you edited `Lists`.

> **Re-deploying after a later stage:** *Deploy → Manage deployments → pencil icon →
> Version: New version → Deploy*. Keep the same deployment so the URL never changes.

### 2.6 Upgrading a system that is already running an earlier stage

If an earlier stage is already deployed and holds real data, do **not** start again. The
upgrade is non-destructive: it only ever adds columns to the right-hand end of a table,
and adds rows to `Labels`, `Lists` and `Config` that are not already there.

1. In the Apps Script editor, open each existing file and replace its contents with the
   new version, then add the files that stage introduces:
   - **to Stage 2:** `Sessions` (Script) and `QrJs` (HTML)
   - **to Stage 3:** `Tests` (Script)
2. Save.
3. In the Sheet: **HIO Admin → 1. Create or repair sheets**. It reports what it changed.
   Nothing already in the Sheet is moved, overwritten or deleted.
4. **Deploy → Manage deployments → pencil → Version: New version → Deploy.** Same
   deployment, same URL.
5. Work through that stage's checklist in `docs/`, starting at section A, which checks
   that the upgrade disturbed nothing.

> Facilitators need a row in `Roles` with `role` = `Facilitator` and `active` = `Yes`
> before the **Kelas / Classes** tab appears for them.

### 2.7 Before the first cohort sits a test (Stage 3)

1. In the Sheet: **HIO Admin → Test data → Add the starter question bank (drafts)**.
2. Open the web app as Admin, go to **Admin → Bank Soalan**, and **read every
   question**. They are drafts written to get the system working on day one, not an
   approved instrument.
3. Correct, replace or retire whatever is wrong, and have the research lead confirm the
   Likert items measure what the paper will claim they measure.
4. Do this **before** the first pre-test. Once a question has been answered its wording
   and scoring are frozen, for the reason set out in section 3B.

---

### 2.8 Switching on the 90-day follow-up (Stage 4)

The follow-up survey works without e-mail: participants can always reach it from the
**Maklum / Feedback** tab once it is due. The e-mail is only an invitation, and it ships
**switched off** so that a test run cannot write to real staff.

Switch it on in two deliberate steps, in this order:

1. **Dry run first.** In the Sheet, **HIO Admin → 90-day follow-up → Run the sweep now**.
   With `followup_send_enabled` still `FALSE`, this creates the FollowUp rows, marks them
   `Invited`, and writes one `FOLLOWUP_EMAIL_SIMULATED` row in the AuditLog per person
   **without sending anything**. Read the AuditLog and satisfy yourself that the list of
   people is the list you expect.
2. **Then turn sending on.** Set `followup_send_enabled` to `TRUE` in the Config sheet,
   and install the daily job with **HIO Admin → 90-day follow-up → Install the daily
   trigger**. It runs at about 09:00 and is safe to install twice: installing removes any
   existing copy first, so there is never a second trigger quietly doubling every e-mail.

To stop it: **HIO Admin → 90-day follow-up → Remove the daily trigger**, or set
`followup_send_enabled` back to `FALSE`, which leaves the sweep running and logging but
sending nothing.

A Google Workspace account may send roughly 1,500 e-mails a day. `followup_emails_per_run`
(default 80) caps one night's sending well below that; anything left over is picked up by
the next night's run, because the sweep decides what to send from each row's stored state,
not from how long ago it last ran.

**If you are upgrading an existing deployment**, three tab labels were shortened in Stage 4
so that five tabs fit a phone. `setupSystem()` never overwrites a label you already have,
so on an upgraded system edit these three rows of the `Labels` sheet by hand, or leave them
long and accept that the last tab needs a sideways swipe:

| key | old BM | new BM |
|---|---|---|
| `nav_checkin` | Daftar Hadir | Hadir |
| `nav_feedback` | Maklum Balas | Maklum |
| `nav_outputs` | Hasil Kerja | Hasil |

---

### 2.9 Before the first management report (Stage 5)

1. **Get the HR establishment file** and paste it into the `StaffDenominator`
   sheet: one row per department and cadre, with a headcount and an `as_of_date`.
   **Replace** the previous month's rows; do not append below them.
2. **HIO Admin → Stamp this month's HR headcount.** This fills in who pasted it and
   when. It never changes a figure, and re-running it cannot rewrite history.
3. **Decide what "trained" means** and set `target_definition` in Config to
   `registered`, `attended_any` (the default) or `completed_workshop`. Write the
   decision down somewhere outside this system too; it belongs in the protocol.
4. **Open Admin → Kualiti Data / Data Quality and clear everything marked
   Critical.** Those are figures that are wrong now, not housekeeping.
5. Only then read Admin → Papan Pemuka / Dashboard.

**If you are upgrading an existing deployment**, add two script files, `Dashboard`
and `DataQuality`, alongside the replaced ones, and run **HIO Admin → 1. Create or
repair sheets**. No sheet gains a column in Stage 5: the dashboard reads what the
earlier stages already wrote.

---

## 3. How the system is put together

### Security and privacy
- **No patient data, no IC numbers.** There is no column for either. The registration
  form actively rejects anything that looks like a MyKad number in the name field.
- **Pseudonymous linkage.** Every participant gets `HTPN-P-00001`. From Stage 2 onwards
  only that code is written to Attendance, TestResponses, Feedback, Outputs and FollowUp.
  Name and email exist in one place: the `Participants` sheet.
- **Identity cannot be spoofed.** The email is read from `Session.getActiveUser()` on the
  server. Whatever the browser sends is discarded, so nobody can register as someone else.
- **Two consents, two timestamps.** Training consent is required to register; research
  consent is not. Declining research consent does not block training, and a participant
  can withdraw it later under *My Profile*. Withdrawal is written to the audit log and
  excludes them from research exports in Stage 6.
- **Lock-out protection.** The account that deployed the web app is always an Admin and
  cannot be demoted from the Roles sheet.

### Concurrency
Every write goes through `withLock_()` (Core.gs), which takes the script lock, writes,
flushes, and releases. A participant code is allocated *inside* the lock, so thirty
simultaneous registrations cannot collide. If the lock cannot be taken within 30 seconds
the user is told to try again rather than a half-written row being saved.

### Auditability
`logAudit_()` writes `timestamp, user_email, action, sheet, record_id, details` for every
write, plus consent changes, role changes, setup runs, and Admin views of the participant
list. The AuditLog sheet is append-only by convention; never edit it.

### Bilingual interface
No sentence is hard-coded in any file. Every word comes from the `Labels` sheet via
`t('key')`. To change wording or fix a translation, edit the `bm` or `en` column — no code
change, no re-deployment. 127 label keys are seeded.

### Configuration without code
`Lists` drives both the web app dropdowns **and** the Sheet's data validation. Adding a
department is two steps: add a row to `Lists`, then **HIO Admin → Refresh lists and
validation**. `Config` holds the 85% target, test window rules, QR token seconds and
follow-up day counts, all read by the later stages.

### Re-runnable setup
`setupSystem()` is safe to run any number of times. It creates what is missing, appends
missing columns at the right-hand end, and seeds only absent `Lists` / `Labels` / `Config`
rows. It never deletes a tab or a column, and never overwrites a translation you edited.
This is what lets Stages 2–6 add columns to a live system.

---

## 3A. How check-in works (Stage 2)

### The problem

A static QR code printed on a poster, or shown once on a slide, can be photographed and
sent to a colleague who is not in the room. Attendance then measures who has WhatsApp,
not who attended. Since attendance is the denominator for the 85% target and a variable
in the research analysis, that is not a cosmetic problem.

### The scheme

Every class is given a long random secret when it is created. The secret is stored once,
in `Sessions!checkin_token`, and **never leaves the server**.

The current six-digit code is *derived* from that secret and from the clock:

```
code = HMAC-SHA256(secret, session_id + "|" + floor(now / 60 seconds))
       truncated to six digits
```

This is the same construction as the authenticator app used for two-factor sign-in. It
has three useful properties:

1. **Nothing is written when the code changes.** The code rotates every minute without a
   single write to the Sheet, so thirty people checking in at once are never queuing
   behind a token-refresh write.
2. **The server can recompute any minute's code**, so it can check a code without having
   stored it.
3. **Each class has a different code** at the same moment, because the session ID is part
   of the input.

A code is accepted for the minute it belongs to **and the minute before** — about two
minutes in all. That tolerance covers phones whose clocks are a little out and people who
start typing just as the code turns over. It is a deliberate trade-off, and it is the one
number to change (`checkin_token_seconds` in `Config`) if you want the window tighter.

### What this does and does not stop

It stops a code being **shared later** — the photograph taken at 09:05 is useless at
09:08. It does **not** stop a colleague in the room reading the code aloud to someone down
the corridor within the same minute. No QR scheme can stop that; only a person at the door
can. The system is honest about this rather than implying a guarantee it cannot give.

### The QR code

The QR code on the facilitator's screen is the web app's own URL with the class and the
current code attached:

```
.../exec?p=checkin&s=HTPN-S-00001&c=940202
```

A participant who scans it is checked in without typing. One who has never registered is
sent to the registration form first and checked in automatically the moment they finish.

The QR image is drawn in the browser by `QrJs.html`, a full implementation of the QR
standard (ISO/IEC 18004) written for this project. That is a lot of code for a square of
dots, and the reason is the first hard constraint: no external services. Every other way
of producing a QR code — Google's chart API, a CDN library, an online generator — would
send the live check-in token to a computer outside the hospital. This way nothing leaves
the browser.

### What the two token columns hold

The specification named two columns, `checkin_token` and `token_expires`. Because the code
is derived rather than stored, they are used slightly differently:

| Column | Holds | Edit it? |
|---|---|---|
| `checkin_token` | The class's long-lived secret seed | **Never.** Changing it invalidates every code for that class at once. |
| `token_expires` | The time check-in closes for that class | Only through the web app. |

### Manual check-in

A flat battery, a phone left in the ward, a member of staff who does not have a smartphone
— all are ordinary. The facilitator can check anyone in by participant code, at any time,
with no window and no code. Those rows are marked `method = manual` so analysis can
distinguish them, and the facilitator's name is recorded against them.

Removing a check-in writes the **whole removed row** into `AuditLog` first. A deletion in
this system is never silent.

---

## 3B. How the tests work (Stage 3)

Stage 3 is where the programme stops being an attendance register and becomes an
evaluation. Everything in `Tests.gs` exists to make one comparison trustworthy: the same
person, the same questions, before and after.

### The four rules that protect that comparison

**1. Linkage is by participant code, and nothing else.** A pre-test and a post-test are
the same person's when they carry the same `participant_code` and the same `workshop`.
No name, no email, no fuzzy matching.

**2. A question that has been answered can no longer be reworded.** If somebody edits
the wording, the construct or the scoring key of a question after the pre-test has been
sat, the pre-test and the post-test are no longer measuring the same thing and the
paired analysis is void. The system refuses the edit and the Admin screen greys the
fields out. A question that turns out to be wrong is **retired** and replaced, which
leaves a dated trail in `retired_at`. Only "used in the test" and the display order
stay editable.

This is the single most important rule in Stage 3, and the one most likely to annoy
somebody three weeks from now. It should still stay.

**3. One attempt per person per phase per workshop.** A second attempt is refused, not
silently overwritten. Change `test_attempts_allowed` in `Config` if HIO disagrees.

**4. The scoring key never reaches the browser.** `correct_option` is stripped from
every reply a participant can see. Scoring happens on the server. A participant cannot
read the answers out of the page source.

### When each test is open

A workshop (W1, W2, W3) is a short series of classes that one cohort attends. The two
windows are anchored to two of those classes:

| | Opens | Closes | Anchored to |
|---|---|---|---|
| **Pre-test** | 24 hours before the start | 15 minutes after the start | the workshop's **first** class (lowest session number) |
| **Post-test** | 30 minutes before the end | 48 hours after the end | the class flagged **`is_final_session`** |

Every one of those numbers is a row in `Config` (`pretest_open_hours_before`,
`pretest_close_minutes_after_start`, `posttest_open_minutes_before_end`,
`posttest_close_hours_after`). Change the row, not the code.

Cancelled classes are skipped. If nobody has flagged a final class, the post-test falls
back to the last class by session number **and says so** on the facilitator's progress
panel, rather than failing quietly.

The post-test additionally requires that the person has checked in to at least one class
of that workshop (`posttest_requires_attendance`). A post-test from somebody who never
attended is not evidence of anything.

### Scoring

| Item type | Score |
|---|---|
| MCQ | 1 if the chosen option number matches `correct_option`, else 0 |
| Likert5 | the number chosen, 1–5 |
| Likert5 marked `reverse_scored` | `(likert_points + 1) − chosen`, so 5 becomes 1 |

`knowledge_score_pct` is correct knowledge MCQs over knowledge MCQs attempted.
`literacy_mean`, `attitude_mean` and `selfefficacy_mean` are means of the Likert
**scores** — that is, after reverse scoring. Without that step a negatively worded item
drags the construct mean the wrong way and the scale measures nothing.

Both the item-level answers (`TestResponses`, the long-format research export) and the
aggregates (`TestScores`) are written, inside one lock, in one go.

### Two deliberately awkward decisions

**A half-finished paper is refused outright.** A paper with gaps looks like data but its
construct means are computed over a different set of items from everybody else's. The
app marks the unanswered questions red and scrolls to the first one; nothing is sent to
the server until the paper is complete. Answers are kept in the browser's session
storage meanwhile, so an accidental page reload does not lose them — but closing the tab
does, and the server never sees a partial attempt.

**The pre-test score is not shown to the participant.** Telling somebody their pre-test
score before the workshop invites them to study the questions rather than the subject,
and the pre-test is meant to measure where they started. After the post-test they see
both scores and the change. `show_test_score` in `Config` takes `post_only` (default),
`always` or `never`.

### What the facilitator sees

Per workshop: active questions, people who attended, pre-tests done, post-tests done,
and **linked** — the number with both. The linked figure is the sample size of the
paired analysis, and it is the only one of the five that matters for the paper. The
panel also flags anybody who sat a test with no attendance record, which in practice
almost always means a missed check-in rather than a faked test.

### The starter question bank

41 draft questions (knowledge MCQs plus a common core of AI-literacy, attitude and
self-efficacy Likert items) can be loaded from **HIO Admin → Test data → Add the
starter question bank**. They exist so the system can be tested end to end on the day it
is installed and so HIO has something concrete to argue with rather than a blank sheet.
**They are not an approved instrument.** Review them before the first cohort, because
after that they are frozen.

---

## 3C. Feedback, outputs and follow-up (Stage 4)

Stage 4 is where the system stops recording attendance and starts recording **whether the
training changed anything**. Three separate things, deliberately kept apart:

| | Asked when | Answers | Stored in |
|---|---|---|---|
| Class feedback | right after each class | how the class went | `Feedback` |
| Output register | whenever the person builds something | what they built, and its measured effect | `Outputs` |
| 90-day follow-up | 90 days after the workshop ends | whether they still use it | `FollowUp` |

### Feedback is anonymous to the facilitator, not to the system

Feedback rows carry the participant code, because the research dataset needs to link a
rating to a person's cadre and their test scores. But the person who taught the class must
not be able to work out who said what, or honest feedback stops arriving.

So the server applies the rule, not the screen:

- `feedbackForSession_` checks the caller's role. A **facilitator** gets the ratings, the
  means, the NPS and the comments — with the participant code and the submission time
  **stripped out on the server**, and the comments **shuffled**, so their order cannot be
  matched against the attendance list.
- An **Admin** gets attribution, and the system writes a `VIEW_FEEDBACK_ATTRIBUTED` row in
  the AuditLog every single time. Looking is allowed; looking unobserved is not.
- The `FEEDBACK_SUBMIT` audit row records *that* feedback arrived and from whom — never
  what it said. Otherwise the audit log would become a back door to attributed comments.

One response per person per class, enforced inside the lock. Feedback on a class with no
attendance record is refused outright.

### The baseline rule

> **A current value cannot be recorded unless a baseline value, its measurement period and
> the metric were recorded first. Once a current value exists, the baseline is frozen.**

This is the single most important rule in the whole system, and it exists because of how
AI training programmes are usually evaluated: somebody builds a dashboard, somebody else
asks "so how much time did it save?", and a number is produced afterwards by recalling what
things used to be like. That number cannot be defended in a peer-reviewed paper and should
not be put in front of management either.

The rule is enforced in three places so that no route around it exists:

1. A baseline is **all three parts or none**: the metric, the value before the change, and
   the period that value covers. Two out of three is refused, because a number with no
   metric and no period cannot be interpreted by anybody later.
2. A **current value is refused** unless a complete baseline is already stored, and unless
   its own measurement period is given.
3. Once a current value exists, any attempt to change the metric, the baseline value or the
   baseline period is **refused with the specific fields named**. The screen also greys
   those boxes out, so nobody types a full revision before finding out. If a baseline is
   genuinely wrong, the entry is retired and a replacement registered — which leaves both
   versions in the record, as it should.

`outputs_require_baseline` in Config can switch the rule off. It ships `TRUE`. Switching it
off is a decision somebody should have to make on purpose, and it is visible in the Admin
panel.

The impact summary reports **`with_baseline`** and **`with_result`** as two separate
counts. The gap between them is the honest state of the programme's impact evidence, and it
is usually wider than anybody expects. The summary also refuses to call a change an
"improvement": it reports `value_went_up` and `value_went_down`, because whether up is
better depends entirely on the metric and the system does not know the metric's direction.

### The 90-day follow-up and its sweep

The survey opens 90 days (`followup_days`) after the workshop's **final class ends** — the
same anchor Stage 3 uses for the post-test, so "finished" means one thing everywhere. It
closes after 150 days (`followup_close_days`), because an answer given five months later is
not measuring the same thing.

The nightly sweep does four things in order:

1. Creates a `FollowUp` row for every attendee now due, skipping anyone withdrawn.
2. Sends the invitation for rows at `Pending` past day 90.
3. Sends one reminder for rows still at `Invited` past day 97 (`followup_reminder_days`).
4. Marks anything past day 150 `Closed`.

**The row is written before the e-mail is counted as done, and each write is its own small
transaction.** If the script dies half way through — Apps Script enforces a six-minute
limit — the rows already handled carry their new state, and the next run picks up exactly
where it stopped. A crash can therefore lose an e-mail, but it cannot send one twice, and
losing one matters far less: the reminder catches it, and the survey is reachable from the
app regardless.

A delivery failure never stops the sweep. The row is marked `Failed` and the run continues
to the other eighty people.

### Hours saved is reported as a median, and labelled a self-report

`hours_saved_per_week_self_report` is the weakest number in the dataset. The system treats
it accordingly:

- it is **stored exactly as given**, with no rounding or adjustment;
- it is **summarised as a median, never a mean**, so that one person claiming forty hours a
  week cannot carry the figure — with three answers of 2, 3 and 40, the median reads 3 while
  the mean would read 15;
- it is reported with its `n`, and the words "self-report" appear beside it on every screen
  that shows it;
- values above 60 hours a week are refused outright, in both the app and the Sheet.

Do not put this number in a management report without the sentence that goes with it.

---

## 3D. The dashboard and the data quality panel (Stage 5)

### "Trained" is a definition, not a fact

The programme's target is to train 85% of HTPN clinical staff. Before that
sentence can become a number, somebody has to decide what counts as trained, and
the three reasonable answers give three different numbers from the same data:

| `target_definition` | Counts | On the Stage 5 test cohort |
|---|---|---|
| `registered` | Everybody with a participant record | 33.3% |
| `attended_any` *(default)* | Checked in to at least one class | 26.7% |
| `completed_workshop` | Checked in to the final class of a workshop | 20.0% |

Those three figures come from one unchanged dataset. The system therefore prints
the definition in force **beside the number, every time**, and the automated test
suite asserts that it does. The default is `attended_any`; `completed_workshop` is
the strictest and the closest to what "trained" means in plain English.

If you quote 85% progress to anybody — management, a ministry return, a reviewer —
quote the definition with it. Change it in Config, not in code.

### The numerator and the denominator come from different places

The numerator is this system's own attendance data. The denominator is the HR
establishment file, pasted into the `StaffDenominator` sheet. The two name
departments independently, and nothing makes them agree, so three things can go
wrong and all three are reported rather than hidden:

- **a department with trainees and no HR headcount** — those people are silently
  missing from the overall percentage. Reported as *critical*.
- **more trained than the department has staff** — the names do not match, or the
  headcount is stale. Reported as *critical*, and the row's bar turns orange with
  the words beside it.
- **two `as_of_date` values in the sheet** — somebody appended this month's file
  below last month's instead of replacing it, so the denominator is double-counted.
  Reported as a *warning*.

The HR file is pasted into the sheet rather than uploaded through the app. That is
deliberate: an establishment file is twenty to forty rows, pasting takes seconds and
any clerk can do it, while a row-at-a-time web form would take twenty minutes a
month and invite typing errors. The app's job is to check what was pasted.
**HIO Admin → Stamp this month's HR headcount** then records who pasted it and
when, without touching a single figure.

### The funnel counts people, never rows

Registered → attended → pre-test → post-test → **paired** → feedback → output →
follow-up. Each stage counts distinct participant codes and is a subset of the
first, so the bars can only shrink. Two attendance rows for one person count once,
and the suite tests exactly that.

The stage that matters for the research is **paired**: people with both a pre-test
and a post-test for the same workshop. It is usually the narrowest part of the
funnel and it is the denominator of every gain figure on the screen.

### Gain is calculated on paired participants only

A "gain" computed from everyone who sat the pre-test and everyone who sat the
post-test is not a gain — it is the difference between two different groups of
people. `gainForWorkshop_` therefore uses only those who sat both, reports
`pre_only` and `post_only` separately, and the suite asserts every measure uses the
paired n.

Knowledge is a percentage and the other three constructs are means on the 1–5
Likert scale, so they are drawn as two blocks with their own axes. Putting a
percentage and a 1–5 mean on one axis would say nothing true.

Below `dashboard_min_paired` (default 5) the figures carry a warning but are still
shown. Hiding a number that is visible in the Sheet anyway only teaches people to
go round the app.

### How the charts were chosen, and why there is no pie chart

No charting library is loaded, because none can be: the page is served by Apps
Script inside the hospital and nothing may be fetched from outside it. Every chart
is plain `<div>`s and CSS widths. The forms were chosen by the job the reader has:

| The reader must… | Form used |
|---|---|
| read one ratio against a limit | hero figure + meter, with the 85% line drawn across the track |
| compare many ratios, each against its own whole | meter list — name, bar, figure per row, worst first |
| read an ordered set of counts | ranked bars, one hue |
| see before and after for each measure | dumbbell — one hue in two shades |

The chart colours are not a matter of taste. They were run through a colour-vision
validator against this app's white card surface:

- the two categorical slots (`#0079a3`, `#c2570f`) separate by ΔE 18.0 under
  protanopia against a floor of 8, and 26.8 for normal vision against a floor of 15
- magnitude bars use **one** hue. Colouring each bar darker-where-bigger would
  spend the only free channel on information the bar length already carries
- the funnel is an ordered set, which would normally earn a light-to-dark ordinal
  ramp, but **eight steps cannot all clear the 2:1 contrast floor against white** —
  the validator says so — so the funnel keeps one hue and lets row order and bar
  length carry the sequence

Before changing any of those values, re-run that check. A pair that looks different
to you may be identical to a colleague with deuteranopia, which is roughly one man
in twelve.

Every chart has a plain-table twin behind **Papar sebagai jadual / Show as a
table**, so no figure on the screen is reachable only through colour. The toggle
redraws from data already in hand: no second trip to the server.

### The data quality panel

Thirty-three checks in six groups. Each reports a count, up to twenty-five of the
records at fault, and one line saying what to do — because a list of broken record
ids with no instruction is not a panel, it is a complaint. A check with nothing to
report is shown as a green zero, not hidden: an Admin needs to see that it ran.

| Severity | Means |
|---|---|
| **Critical** | A number on the dashboard is wrong *right now*, or data that should not exist does. Fix before the next management report. |
| **Warning** | Probably wrong, or will become wrong if ignored. Look at it this week. |
| **For information** | Expected during a running programme. Shown so nobody mistakes it for a problem, and so its size is known. |

Severity is never carried by colour alone — the word is printed in the badge.

The last group is a **privacy sweep** over every free-text column in the system. It
looks for anything shaped like a MyKad number (both the dashed and the plain
12-digit form), anything that might be a patient reference, and an email address in
a sheet meant to carry codes only. The patient-reference check is a heuristic and
is deliberately over-sensitive: it will flag ordinary reference numbers too. That is
the right way round. A human glancing at a short list of maybes costs minutes; a
patient identifier in a training database costs a great deal more.

Four kinds of column are deliberately **not** swept, and the reasons are written
above `DQ_FREE_TEXT_()`: provenance columns that hold a staff email by design; the
Labels, Lists and Config sheets, which are settings rather than data; the
Participants sheet's name and email, which are what that sheet is for; and the
AuditLog, because sweeping the record of what happened would flag the sweep's own
findings and invite somebody to edit the log. A test in the Stage 5 suite fails if a
later stage adds a free-text column and forgets to sweep it.

Reading the panel is itself audited (`VIEW_DATA_QUALITY`).

---

## 4. Deliberate departures from the specification

Each one is additive — nothing specified was removed, and the specified column order is
preserved by appending new columns at the end of each table.

| Table | Added | Why |
|---|---|---|
| `Participants` | `consent_training`, `consent_training_timestamp` | The specification asks for two separate tick boxes but gave a column for only one. Two consents need two timestamps to be defensible to an ethics committee. |
| `Participants` | `cadre_other` | The cadre list includes "Other (specify)" with nowhere to put the specified text. |
| `Participants` | `status`, `last_updated`, `updated_by` | Withdrawal handling and an edit trail. |
| `Sessions` | `is_final_session` | Stage 3 must open the post-test "in the last 30 minutes of the final session of that workshop". Without this flag the rule cannot be evaluated. |
| `Sessions` | `status`, `created_by`, `created_at` | Session lifecycle and provenance. |
| `TestItems` | `reverse_scored` | Negatively worded attitude items must be reverse scored or the construct mean is wrong. |
| `TestItems` | `sort_order`, `created_by`, `created_at`, `retired_at` | Item bank governance; `active` alone loses the retirement date. |
| `TestScores` | `items_answered`, `knowledge_items` | Needed to judge whether a scale was complete enough to analyse. |
| `FollowUp` | `followup_id` | The only table specified without a primary key; duplicates could not otherwise be identified. |
| `Outputs`, `StaffDenominator` | `created_at` / `updated_by` / `uploaded_by` / `uploaded_at` | Provenance for the monthly HR upload and for impact figures. |
| New sheet | `Lists` | So cadres, departments and every other dropdown can be edited without code changes, exactly as `Labels` allows for wording. |
| `Sessions` | `checkin_token` reinterpreted | Stores the class's secret seed rather than the current code, so the code can rotate every minute without a write. See section 3A. |
| `Sessions` | `token_expires` reinterpreted | Stores the time check-in closes, which is what the column is actually used for. |
| `Attendance` | `method` values `qr` / `manual` | Analysis must be able to separate scanned attendance from attendance a facilitator entered by hand. |
| New list | `likert5` | The 5-point scale is shared by every Likert question, so it is seeded once in `Lists` and reworded there rather than repeated in `options_json` on every item. |
| `TestItems` | editing frozen after first answer | Not specified, and not optional: without it the pre/post comparison can be silently invalidated by a well-meaning edit. |
| New Config | `posttest_requires_attendance`, `show_test_score`, `likert_points` | The first two are policy decisions HIO should be able to change without a developer; the third lets the scale move from 5 points without touching the scoring code. |
| `FollowUp` | `due_date`, `invited_at`, `reminded_at`, `invite_status` | The specification describes a 90-day survey with a 97-day reminder but gives nowhere to record whether either was sent. Without these the sweep cannot be made safe to re-run. |
| `Outputs` | baseline fields enforced rather than merely present | The specified columns allowed a result with no baseline. See the baseline rule in section 3C. |
| New Config | `followup_send_enabled`, `followup_close_days`, `followup_emails_per_run`, `outputs_require_baseline` | E-mail must ship off so a test run cannot write to real staff; the survey must close eventually; a night's sending must be capped below the Workspace quota; and switching off the baseline rule must be a deliberate, visible act. |
| Feedback summary | unattributed and shuffled for facilitators, audited for Admins | Not specified. Without it, honest feedback about a facilitator stops arriving once people work out who reads it. |
| New Config | `target_definition` | The specification names an 85% target but not what counts as trained. The three reasonable answers differ by thirteen percentage points on the same data, so the choice is made explicit, stored, and printed beside every figure it produces. |
| New Config | `denominator_stale_days`, `dashboard_min_paired` | An HR headcount nobody has refreshed is the quietest way for a dashboard to go wrong; and a gain computed from three people should say so on its face. |
| Dashboard | gain uses paired participants only | Not specified. A change computed across two different groups of people is not a change, and this is the single easiest way for a training evaluation to overstate itself. |
| Data quality | severities, remedies, and a privacy sweep | The specification asks for a data quality panel. A panel that lists broken record ids without saying what to do about them does not get used, so each check carries one line of instruction. |

`grade` is stored as free text rather than a dropdown: MOH grade codes vary by scheme and
change over time, and an incomplete seeded list would force staff into a wrong value.

---

## 5. Stage roadmap

| Stage | Contents | State |
|---|---|---|
| 1 | Sheet setup, Roles, registration with consent, AuditLog, LockService | **Delivered** |
| 2 | Sessions, rotating QR check-in, facilitator view | **Delivered** |
| 3 | Item bank, pre/post tests with timing rules, automatic scoring | **Delivered** |
| 4 | Feedback, outputs with baseline enforcement, 90/97-day follow-up e-mails | **Delivered** |
| 5 | Admin dashboard and data quality panel | **Delivered** |
| 6 | Management and research exports, auto-generated data dictionary | Next |

Stage 1 already seeds the Config keys that Stages 2–4 read
(`checkin_token_seconds`, `pretest_open_hours_before`, `posttest_open_minutes_before_end`,
`followup_days` and the rest), so those stages need no further configuration work.

---

## 6. Routine maintenance

| Task | How |
|---|---|
| Change any wording or translation | Edit the `bm` / `en` column in `Labels`. Takes effect within 60 seconds. |
| Add a department or cadre | Add a row to `Lists`, then **HIO Admin → Refresh lists and validation**. |
| Change the 85% target | Edit `target_pct` in `Config`. |
| Change a test window | Edit `pretest_open_hours_before`, `pretest_close_minutes_after_start`, `posttest_open_minutes_before_end` or `posttest_close_hours_after` in `Config`. |
| Add or reword a question | **Admin → Bank Soalan**. A question that has been answered can only be retired, not reworded. |
| Reword the 1–5 scale | Edit the `likert5` rows in `Lists`. Every Likert question changes with it. |
| Show participants their pre-test score | Set `show_test_score` to `always` in `Config`. |
| Grant Admin or Facilitator | Add a row to `Roles`, or use the Admin panel in the web app. |
| Check what happened | `AuditLog` sheet, or the Admin panel's *Audit Log* tab. |
| A column or tab was deleted by accident | **HIO Admin → 1. Create or repair sheets**. Data in other columns is untouched. |
| Load this month's HR headcount | Paste it into `StaffDenominator`, replacing the old rows, then **HIO Admin → Stamp this month's HR headcount**. |
| Change what counts as trained | `target_definition` in `Config`. The dashboard will say which one is in force. |
| Change when the headcount is called stale | `denominator_stale_days` in `Config`. |
| Check the figures before a report | **Admin → Kualiti Data**. Clear everything marked Critical first. |
| Run the follow-up sweep by hand | **HIO Admin → 90-day follow-up → Run the sweep now**. Safe to run twice: it repeats nothing. |
| Start or stop follow-up e-mails | Set `followup_send_enabled` in `Config`, then install or remove the daily trigger from the same menu. |
| Change when the follow-up opens, reminds or closes | `followup_days`, `followup_reminder_days`, `followup_close_days` in `Config`. |
| Allow a result with no baseline | Set `outputs_require_baseline` to `FALSE` in `Config`. Think hard first; section 3C explains why. |
| See who read attributed feedback | `AuditLog`, action `VIEW_FEEDBACK_ATTRIBUTED`. |
| See who you are to the system | **HIO Admin → Show my role**. |

The `Labels`, `Lists` and `Config` tables are cached for 60 seconds. If an edit does not
appear, wait a minute or press **Refresh lists and validation**.

---

## 7. Verification already carried out

Everything below was run by machine before delivery. It is not a substitute for the test
checklists, which exercise the parts only Google can provide: real authentication, real
concurrency, real phones, and the Sheet's own dropdown validation.

**286 automated checks pass** across Stages 1–5, plus a cross-reference pass over every
label key, dropdown list, Config key and server function the browser calls, plus 25
screens rendered in a real browser with zero console errors.

### Stage 1 — 63 checks pass

The server logic was executed against an in-memory stand-in for the Google Sheets, Lock,
Cache, Properties and Session services, and the HTML was rendered in a real browser.

- setup creates all 15 tables with exactly the specified headers, in order, and is
  idempotent; re-running changes no data
- a deleted tab is rebuilt by the repair button without losing the other tables
- a new column can be appended by a later stage without shifting existing data
- role resolution, the owner lock-out guard, domain refusal, inactive-role fallback
- registration: sequential codes with no gaps or repeats, required training consent,
  IC-number rejection, invalid cadre rejection, duplicate-registration rejection,
  and that a browser cannot submit someone else's email
- consent withdrawal re-stamps `consent_timestamp` only, leaves the training consent
  timestamp alone, and writes the matching audit row
- all six Admin endpoints refuse a Participant
- no nested lock anywhere (which would deadlock), and a busy lock returns `E_BUSY`
  without writing a partial row
- no `Date` object reaches the browser in any API reply
- the phone layout has no horizontal overflow, 16 px inputs (so iOS does not zoom)
  and no console errors

### Stage 2 — 48 further checks pass

- the Stage 2 upgrade adds its columns, labels and Config keys to a Sheet that already
  holds Stage 1 data, without disturbing it, and is idempotent
- class creation: duplicate workshop-and-session-number refused, end before start
  refused, a facilitator cannot assign a class to someone else, a participant cannot
  create one at all
- only one class per workshop can be the final one; moving the flag is audited
- the rotating code is six digits, is stable within its minute, changes at the minute
  boundary, and differs between classes at the same moment
- 4,984 distinct codes in 5,000 consecutive windows — no visible bias
- **a code three minutes old is refused**, and the refusal is written to `AuditLog`
  with no attendance row created; this is the test the whole scheme exists for
- check-in is refused before the window opens, accepted inside it, refused after it
  closes, and refused for a cancelled class
- checking in twice creates one row, not two
- manual check-in by the facilitator works with no code and outside the window, is
  marked `manual`, and refuses an unknown participant code
- a second facilitator can neither see nor touch the first one's class; an Admin can
  see every class
- removing a check-in writes the entire removed record to `AuditLog` before deleting
- a participant's own screen shows only their own attendance
- the class-list CSV carries a byte order mark (so Excel reads Malay names correctly)
  and escapes commas and quotation marks
- **the class secret appears in no reply sent to the browser, and in no export**
- times and dates typed by hand into the Sheet in seven different formats are
  understood; nonsense is rejected rather than guessed at
- a class running past midnight produces a sane check-in window
- no nested lock in any Stage 2 path; a busy lock writes nothing
- no `Date` object reaches the browser

### Stage 3 — 52 further checks pass

- the Stage 3 upgrade adds its Config keys, the shared Likert scale and 78 labels to a
  Sheet already holding Stage 1 and Stage 2 data, and is idempotent
- the starter bank seeds 41 questions and seeds them only once; every workshop ends up
  with all four constructs; every MCQ has a workable key within its option range; no
  Likert item carries a key or options
- the item bank refuses: a one-option MCQ, an MCQ with no key marked, a reverse-scored
  MCQ; a Facilitator or Participant cannot add a question
- a question written in one language only is shown in that language rather than blank
- the pre-test anchors to the first class and the post-test to the flagged final class,
  with the exact opening and closing times the Config rows specify; a cancelled class is
  skipped; a missing final flag falls back **and reports the fallback**
- **the paper carries no answer key** — asserted over every participant-facing reply
- a half-finished paper is refused, names the missing questions, and writes nothing
- a full paper is accepted, scored, and written as one row per item plus one score row
- a second attempt is refused and the first score is not overwritten
- **reverse scoring verified end to end**: an answer of 5 to a negatively worded item
  scores 1, and the attitude mean is 3.667 rather than 5 for a participant who answered
  5 to all three attitude items
- the pre-test score is recorded but not revealed; the post-test returns the score, the
  pre-test score and the change
- the pre and post rows pair on `participant_code` + `workshop`, over identical item sets
- an answered question cannot be reworded and cannot have its key moved, but **can** be
  retired with a date and restored; an unanswered one is freely editable
- the facilitator's progress panel counts attended, pre, post and linked correctly, and
  flags somebody who sat a test with no attendance record
- no nested lock; a busy lock writes no paper; every write is audited
- no `Date` object reaches the browser; scoring an empty paper yields blanks not `NaN`;
  a Likert answer outside 1–5 is dropped rather than scored

### Stage 4 — 63 further checks pass

Run against the same simulated Sheet, with a clock the tests move forward so that day 60,
day 91, day 98, day 99 and day 151 can all be exercised in one run. Among them:

- a complete baseline is accepted; **half a baseline is refused**, naming the missing parts
- **a current value with no baseline is refused**, and the refusal says why in a sentence a
  clinician can act on
- **moving a baseline after a result exists is refused, and the stored baseline is checked
  afterwards to confirm it did not move**
- the audit row for an output edit contains `current_value: 12 -> 10` and does *not*
  contain the baseline
- an IC number is refused in the team list, in both the dashed and the plain 12-digit form
- a facilitator's view of feedback carries **no participant code and no submission time**
  on any comment; an Admin's view does, and writes `VIEW_FEEDBACK_ATTRIBUTED`
- the `FEEDBACK_SUBMIT` audit rows are checked to contain **none of the comment text**
- the sweep creates one row per attendee, invites each once, and a second sweep the same
  day repeats nothing
- with sending off, four invitations are *simulated* and `SIM.mail.length === 0` is
  asserted — the suite proves no e-mail left the building
- with sending on, exactly one e-mail goes out, to the right address, carrying the app link
  and the reader's own code but nobody else's
- a simulated delivery failure marks that row `Failed` and the sweep carries on
- a withdrawn participant is marked `Failed` rather than e-mailed
- the trigger is installed three times and exactly one trigger exists, set to daily at 09:00
- hours of 2, 3 and 40 give a median of 3, and the suite asserts the summary reports **no
  mean at all**
- the `Feedback` and `FollowUp` sheets are scanned for any column whose name suggests a
  name, an e-mail or an IC number

### Defects found while building Stage 4, and fixed

Three were found by reading, three by rendering:

1. A blank "is the output still in use?" answer defaulted to the *label* `Not applicable`
   rather than the stored value `NA`, so **every follow-up submitted without that question
   answered would have been refused**. The browser pre-selected the same non-existent
   value, so the default radio appeared unselected.
2. `Setup.gs` carried **duplicate Sheet-validation rules** for three `FollowUp` columns,
   and the duplicate set the hours limit to 0–80 while the server enforces 0–60 — a value
   typed into the Sheet by hand would have passed the Sheet and failed the app. The
   duplicates are gone and the remaining rule matches the server.
3. An omitted `baseline_value` or `current_value` was read as the text `"undefined"` and
   rejected as "must be a number", so a caller that simply left the field out was refused.
4. *(rendering)* The frozen baseline boxes **were** disabled but did not look disabled:
   the card's own CSS overrode the browser's greying. Disabled inputs now carry a grey
   fill, a dashed border and a not-allowed cursor.
5. *(rendering)* `url`, `number` and `date` inputs were missing from the base input rule,
   so the output register's link, baseline and deployment-date boxes rendered as narrow
   browser defaults in the middle of an otherwise full-width form.
6. *(rendering)* The five-tab bar measured 491 px against a 390 px phone, so **the last tab
   sat entirely off-screen** behind a sideways swipe. Three Bahasa Melayu tab labels were
   shortened and the padding tightened below 430 px; the bar now measures exactly 390 px.

### Stage 5 — 60 further checks pass

Among them:

- the same unchanged cohort reads **33.3%, 26.7% or 20.0%** under the three target
  definitions, and the suite asserts all three figures
- a definition nobody recognises, typed into Config by hand, falls back to the
  default rather than crashing the dashboard
- the shortfall is expressed in **people** (18), not percentage points
- withdrawing a participant removes them from the numerator; cancelling a class
  removes the people who only attended it
- with no HR headcount the percentage is **null** — not zero, not 100
- a department with trainees but no HR headcount still appears on the dashboard,
  marked, and is reported as critical by name
- more trained than staff is caught, flagged on the row, and reported as critical
- the funnel counts 8 people from 15 attendance rows, so it is counting people
- the gain uses the 5 paired participants, with 1 pre-only and 1 post-only reported
  separately, and every measure asserted to use n=5
- a workshop nobody has tested reports `paired: 0` and null figures, not a false zero
- all 33 checks are asserted to carry a severity, a title label **and** a
  "what to do" label — a check with no remedy fails the suite
- the privacy sweep finds a MyKad number in both forms, finds a stray email, raises
  a possible patient reference as a *maybe*, and produces **no false positives**
  across the entire seeded question bank
- a test walks the schema and **fails if any free-text column is not swept**, with
  the out-of-scope columns listed and reasoned one by one
- stamping the HR upload fills provenance on 2 rows and a second run stamps 0
- a participant and a facilitator are both refused the dashboard, the data quality
  panel and the headcount screen
- nothing in the dashboard reply contains an `@moh.gov.my` address or a participant
  name, and no `Date` object escapes into any of the three replies

### Defects found while building Stage 5, and fixed

1. The privacy sweep missed three columns a person can type into —
   `Participants.department`, `StaffDenominator.department` and `Outputs.link`.
   Found by the schema-walking test described above, which now guards against the
   same omission in Stage 6.
2. *(rendering)* The Admin tab strip reached nine tabs and ran off the right of a
   1280 px screen in Bahasa Melayu, leaving the last tab behind a sideways scroll.
   The strip now wraps. Wrapping copes with any number of tabs in any language;
   shortening the words would only buy room until the next stage.
3. *(rendering)* The data quality panel's three counts at the top of the screen
   counted **findings** while the line beside them counted **checks**, so the panel
   read "18" next to "26 / 33" with nothing to say the two numbers were in different
   units. Each count now states how many checks its findings came from: *Amaran 18,
   dalam 4 pemeriksaan*. Only found by reading the rendered screen as a user would;
   every underlying number was already correct.

### The chart palette

Checked with a colour-vision validator against this app's white card surface, not
by eye:

- categorical slots `#0079a3` and `#c2570f`: worst-case CVD ΔE **18.0** (protan)
  against a floor of 8, normal-vision ΔE **26.8** against a floor of 15, both above
  3:1 contrast on white
- the six-step teal ramp passes monotone lightness, a minimum step gap, single-hue
  spread (13°) and the 2:1 light-end floor
- an **eight**-step ramp for the funnel was tried and **failed** the light-end
  floor at 1.63:1, which is why the funnel uses one hue

### The QR encoder

`QrJs.html` was checked against two independent implementations:

- its output was compared symbol by symbol with the `segno` reference encoder across
  all 40 versions and all four error-correction levels
- **681 of 681 generated symbols were decoded by ZXing back to the exact original
  text**, with no misreads and no failures
- the QR actually drawn on the rendered facilitator screen was decoded by ZXing and
  matched the check-in URL the server had generated, character for character

### Defects found by rendering the screens, and fixed

Rendering the real screens in a browser found faults that no unit test would have
caught, all now corrected in `ClientJs.html`:

1. *(Stage 2)* `renderTabs()` sent any screen without a tab of its own back to the home
   screen. The live check-in screen is opened from the class list, not from a tab, so
   **the facilitator could never open it**. Screens reached from inside other screens
   are now declared in `SUBVIEWS` and keep their parent tab highlighted.
2. *(Stage 2)* Start-up sent every person without a participant record to the
   registration form — including facilitators and Admins, who run the programme and may
   never attend it. They now land on the home screen, which still offers them
   registration if they want it.
3. *(Stage 2)* The QR code was drawn at a fixed 320 px, too small to scan from the back
   of a training room. It now scales with the screen and is redrawn on resize.
4. *(Stage 3)* The item bank form showed the "this question is locked" warning but left
   every field editable, so an Admin could type a whole revision and only be refused on
   save. The frozen fields are now disabled, leaving only the two changes the server
   will actually accept.
5. *(Stage 3)* The reverse-scoring tick box was offered on multiple-choice questions,
   where the server rejects it. It now appears only with the Likert scale.

### Reproducing this

The verification harness is not part of the deployed system and is not in this folder;
it runs the `.gs` files under Node against stand-in Google services. If you want it for
a future stage, ask, and it can be committed under `tools/`.
