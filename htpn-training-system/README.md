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
| `Code.gs` | Web app entry point, the public API, the Sheet menu | ~270 |
| `Core.gs` | Plumbing: locks, audit, config, labels, lists, table read/write | ~480 |
| `Setup.gs` | The database definition, one-click setup, seed data, the starter question bank | ~1230 |
| `Auth.gs` | Role resolution and role maintenance | ~155 |
| `Participants.gs` | Registration, consent, profile, participant codes | ~280 |
| `Admin.gs` | Roles, participant list, audit viewer, system status, data quality | ~145 |
| `Sessions.gs` | Classes, the rotating check-in code, attendance, the class list export | ~765 |
| `Tests.gs` | The item bank, the pre/post test windows, delivery and scoring | ~690 |
| `Index.html` | The single page the browser loads | 50 |
| `Styles.html` | The look. Mobile-first CSS | ~255 |
| `QrJs.html` | A QR code encoder written from scratch, so no token leaves the hospital | ~590 |
| `ClientJs.html` | All browser behaviour: screens, forms, validation | ~1960 |
| `docs/STAGE1_TEST_CHECKLIST.md` | Stage 1 test run with five dummy users | — |
| `docs/STAGE2_TEST_CHECKLIST.md` | Stage 2 test run with five dummy users | — |
| `docs/STAGE3_TEST_CHECKLIST.md` | Stage 3 test run with five dummy users | — |

Read the files in this order if you are new: `Code.gs`, `Core.gs`, `Setup.gs`, `Auth.gs`,
`Participants.gs`, `Admin.gs`, `Sessions.gs`, `Tests.gs`, then the HTML files. `QrJs.html` is the one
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

`grade` is stored as free text rather than a dropdown: MOH grade codes vary by scheme and
change over time, and an incomplete seeded list would force staff into a wrong value.

---

## 5. Stage roadmap

| Stage | Contents | State |
|---|---|---|
| 1 | Sheet setup, Roles, registration with consent, AuditLog, LockService | **Delivered** |
| 2 | Sessions, rotating QR check-in, facilitator view | **Delivered** |
| 3 | Item bank, pre/post tests with timing rules, automatic scoring | **Delivered** |
| 4 | Feedback, outputs with baseline enforcement, 90/97-day follow-up emails | Next |
| 5 | Admin dashboard and data quality panel | |
| 6 | Management and research exports, auto-generated data dictionary | |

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
| See who you are to the system | **HIO Admin → Show my role**. |

The `Labels`, `Lists` and `Config` tables are cached for 60 seconds. If an edit does not
appear, wait a minute or press **Refresh lists and validation**.

---

## 7. Verification already carried out

Everything below was run by machine before delivery. It is not a substitute for the test
checklists, which exercise the parts only Google can provide: real authentication, real
concurrency, real phones, and the Sheet's own dropdown validation.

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
