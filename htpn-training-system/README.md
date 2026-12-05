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
| `Setup.gs` | The database definition, one-click setup, seed data, demo data | ~940 |
| `Auth.gs` | Role resolution and role maintenance | ~155 |
| `Participants.gs` | Registration, consent, profile, participant codes | ~280 |
| `Admin.gs` | Roles, participant list, audit viewer, system status, data quality | ~145 |
| `Index.html` | The single page the browser loads | 49 |
| `Styles.html` | The look. Mobile-first CSS | ~170 |
| `ClientJs.html` | All browser behaviour: screens, forms, validation | ~830 |
| `docs/STAGE1_TEST_CHECKLIST.md` | The test run with five dummy users | — |

Read the files in this order if you are new: `Code.gs`, `Core.gs`, `Setup.gs`, `Auth.gs`,
`Participants.gs`, `Admin.gs`, then the three HTML files.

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
   | HTML | `Index` | `Index.html` — replace all the sample content |
   | HTML | `Styles` | `Styles.html` |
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
    - **Description:** `Stage 1`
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

`grade` is stored as free text rather than a dropdown: MOH grade codes vary by scheme and
change over time, and an incomplete seeded list would force staff into a wrong value.

---

## 5. Stage roadmap

| Stage | Contents | State |
|---|---|---|
| 1 | Sheet setup, Roles, registration with consent, AuditLog, LockService | **Delivered** |
| 2 | Sessions, rotating QR check-in, facilitator view | Next |
| 3 | Item bank, pre/post tests with timing rules, automatic scoring | |
| 4 | Feedback, outputs with baseline enforcement, 90/97-day follow-up emails | |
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
| Grant Admin or Facilitator | Add a row to `Roles`, or use the Admin panel in the web app. |
| Check what happened | `AuditLog` sheet, or the Admin panel's *Audit Log* tab. |
| A column or tab was deleted by accident | **HIO Admin → 1. Create or repair sheets**. Data in other columns is untouched. |
| See who you are to the system | **HIO Admin → Show my role**. |

The `Labels`, `Lists` and `Config` tables are cached for 60 seconds. If an edit does not
appear, wait a minute or press **Refresh lists and validation**.

---

## 7. Verification already carried out

The server logic was executed against an in-memory stand-in for the Google Sheets,
Lock, Cache, Properties and Session services, and the three HTML files were rendered
in a real browser. 63 checks pass, covering:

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

This is not a substitute for the test checklist in `docs/STAGE1_TEST_CHECKLIST.md`,
which exercises the parts only Google can provide: real authentication, real
concurrency, and the Sheet's own dropdown validation.
