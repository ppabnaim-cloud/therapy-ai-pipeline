# Stage 1 test checklist — five dummy users

Run this once after deployment, before any real class. Allow about 40 minutes.
Tick each row. Anything that fails is a Stage 1 defect, not a configuration problem.

## What you need

- Your own Admin account (the account that deployed the app).
- Five moh.gov.my test accounts, or five colleagues willing to spend two minutes each.
  Call them **U1 … U5**. If you have no spare accounts, the Sheet menu
  **HIO Admin → Test data → Add five demo participants** writes five rows directly so
  you can at least exercise the Admin screens, exports and the data quality checks.
- The web app URL, and the Sheet open in a second tab.

---

## A. Setup and structure

| # | Step | Expected result | Pass |
|---|---|---|---|
| A1 | Run `setupSystem` a second time from the editor | Finishes without error; the alert says nothing needed changing | ☐ |
| A2 | Look at the Sheet tabs | 15 tabs: Participants, StaffDenominator, Sessions, Attendance, TestItems, TestResponses, TestScores, Feedback, Outputs, FollowUp, Roles, Labels, Lists, Config, AuditLog | ☐ |
| A3 | Click cell `F2` of `Participants` (cadre) | A dropdown with 11 cadres appears | ☐ |
| A4 | Type `Nurse` into that cell | Rejected: "Choose one of: …" | ☐ |
| A5 | `Labels` tab | About 127 rows, each with `bm` and `en` filled in | ☐ |
| A6 | `Config` tab | `target_pct` = 0.85; `checkin_token_seconds` = 60; `followup_days` = 90 | ☐ |
| A7 | Try to retype a header in row 1 of any tab | A warning appears before the edit is accepted | ☐ |
| A8 | `Roles` tab | One row: your own email, `Admin`, `Yes` | ☐ |
| A9 | `AuditLog` tab | A `SETUP_RUN` row with your email and a timestamp | ☐ |

## B. Registration, as a participant (U1)

| # | Step | Expected result | Pass |
|---|---|---|---|
| B1 | U1 opens the web app URL | The registration screen opens in Bahasa Melayu | ☐ |
| B2 | Check the email field | U1's own address, greyed out, not editable | ☐ |
| B3 | Press **Hantar** with nothing filled in | A red consent box and the message about training consent; nothing is saved | ☐ |
| B4 | Tick only the research consent, press **Hantar** | Still blocked on training consent | ☐ |
| B5 | Tick training consent, press **Hantar** | Every required field turns red with "Medan ini wajib diisi."; nothing is saved | ☐ |
| B6 | Choose cadre = **Lain-lain (nyatakan)** | A "specify cadre" field appears | ☐ |
| B7 | Choose any other cadre | That field disappears again | ☐ |
| B8 | Put `880101-10-5577` in the name field and submit a complete form | Rejected with a message about IC numbers; nothing is saved | ☐ |
| B9 | Fix the name, complete the form with **both** consents ticked, confirm | Success message; the Home screen shows `HTPN-P-00001` | ☐ |
| B10 | Check the `Participants` sheet | One row: code `HTPN-P-00001`, `consent_training` = Yes, `consent_research` = Yes, two timestamps, `status` = Active | ☐ |
| B11 | Check the `AuditLog` sheet | A `REGISTER` row with U1's email and the participant code | ☐ |
| B12 | U1 reloads the web app | Lands on Home, not registration; the tab now reads *Profil Saya* | ☐ |

## C. Consent variations and duplicate protection (U2, U3)

| # | Step | Expected result | Pass |
|---|---|---|---|
| C1 | U2 registers with training consent only, research consent **unticked** | Registration succeeds; code `HTPN-P-00002` | ☐ |
| C2 | `Participants` row for U2 | `consent_research` = No, `consent_training` = Yes | ☐ |
| C3 | U3 registers normally | Code `HTPN-P-00003` — codes are sequential with no gaps or repeats | ☐ |
| C4 | U1 opens the app, switches to the *Register* URL state by reloading | No registration tab is offered at all | ☐ |
| C5 | While U2's form is open, submit it twice quickly (double-tap the button) | Only one row is created; the second attempt reports "already registered" | ☐ |

## D. Language toggle

| # | Step | Expected result | Pass |
|---|---|---|---|
| D1 | Press the **English** button in the top bar | Every label, tab, dropdown option and error message switches to English | ☐ |
| D2 | Reload the page | It stays in English | ☐ |
| D3 | In the Sheet, change the `bm` text of label `nav_home` to `Laman Utama`; wait one minute; reload the app | The first tab now reads *Laman Utama* | ☐ |
| D4 | Add a row to `Lists`: `department`, `Test Department`, `Jabatan Ujian`, `Test Department`, `99`, `Yes`. Run **HIO Admin → Refresh lists and validation**. Reload the app | The new department appears in the registration dropdown, in both languages, and in the Sheet's `F` column dropdown | ☐ |

## E. Profile and consent withdrawal (U1)

| # | Step | Expected result | Pass |
|---|---|---|---|
| E1 | U1 opens *My Profile* | Code, email and registration date shown; code and email not editable | ☐ |
| E2 | Change the unit, save | "Saved successfully"; the Sheet shows the new unit, with `last_updated` and `updated_by` set | ☐ |
| E3 | Untick research consent, save | Saved | ☐ |
| E4 | `Participants` row for U1 | `consent_research` = No and `consent_timestamp` is *now*; `consent_training_timestamp` unchanged | ☐ |
| E5 | `AuditLog` | A `CONSENT_RESEARCH_WITHDRAWN` row showing `from: Yes, to: No` | ☐ |
| E6 | Re-tick it and save | A `CONSENT_RESEARCH_GIVEN` row appears | ☐ |
| E7 | Clear the grade field and save | Blocked with a required-field message; nothing is saved | ☐ |

## F. Roles and access control (U4, U5)

| # | Step | Expected result | Pass |
|---|---|---|---|
| F1 | U4 (registered, no Roles row) opens the app | Home and *My Profile* only. **No Admin tab** | ☐ |
| F2 | As Admin, open the web app → *Admin* → *Roles*. Add U4 as `Facilitator`, Active | Saved; the row appears in the table and in the `Roles` sheet | ☐ |
| F3 | U4 reloads | Still no Admin tab (correct: Facilitator is not Admin) | ☐ |
| F4 | Promote U4 to `Admin`; U4 reloads | The Admin tab appears | ☐ |
| F5 | As U4 (now Admin), try to set your own owner account to `Facilitator` | Refused: the system owner must stay an active Admin | ☐ |
| F6 | Set U4 back to `Facilitator`; U4 reloads | Admin tab gone | ☐ |
| F7 | Try to add a role for `someone@gmail.com` | Refused: only moh.gov.my accounts | ☐ |
| F8 | In the Sheet, set U4's `Roles.active` to `No`; U4 reloads | U4 is a plain Participant again | ☐ |
| F9 | U5 registers, then an Admin opens *Admin → Participants* | All five rows with names and emails; `AuditLog` records a `VIEW_PARTICIPANTS` entry | ☐ |

## G. Admin panel

| # | Step | Expected result | Pass |
|---|---|---|---|
| G1 | *Admin → System* | All 15 sheets show **OK** with row counts; your role is Admin; target shows 85% | ☐ |
| G2 | Press **Create or repair sheets** from the panel | Report returns; no data lost | ☐ |
| G3 | In the Sheet, delete the whole `Feedback` tab. Reload the app | A "system not set up" screen with a setup button (you are the owner) | ☐ |
| G4 | Press that button | `Feedback` is recreated with its headers; the app returns to normal; the other tabs still hold their data | ☐ |
| G5 | *Admin → Audit Log* | Your actions in order, newest first | ☐ |
| G6 | *Admin → Data Quality* | Five checks, each with a count. All should be zero | ☐ |
| G7 | In the Sheet, blank one participant's `department` and set another's `cadre` to `Other (specify)` with no `cadre_other`. Reload *Data Quality* | Those two checks now show 1 each, naming the participant codes | ☐ |
| G8 | Copy a participant's email into a second row of `Participants`. Reload *Data Quality* | "Duplicate emails" shows 1. **Undo this change afterwards.** | ☐ |

## H. Concurrency (the thirty-people test)

| # | Step | Expected result | Pass |
|---|---|---|---|
| H1 | Have U1–U5 open *My Profile* and press Save at the same moment, on a count of three | All five succeed, or a few see "the system is busy, try again" and succeed on retry. No row is corrupted and no row is duplicated | ☐ |
| H2 | Check `Participants` | Still exactly five rows, each with the right code | ☐ |
| H3 | Check `AuditLog` | Five `PROFILE_UPDATE` rows with distinct timestamps | ☐ |

## I. Mobile

| # | Step | Expected result | Pass |
|---|---|---|---|
| I1 | Open the app on a phone | One column; no sideways scrolling on the forms | ☐ |
| I2 | Tap a text field | The page does **not** zoom in | ☐ |
| I3 | Tap the consent tick boxes | Large enough to hit first time | ☐ |
| I4 | Open *Admin → Participants* on the phone | The table scrolls sideways inside its own box; the rest of the page does not move | ☐ |
| I5 | Switch language on the phone | Everything switches; the layout does not break | ☐ |

## J. Clean up

| # | Step | Pass |
|---|---|---|
| J1 | Remove the `Test Department` row from `Lists`, then **Refresh lists and validation** | ☐ |
| J2 | Restore the `nav_home` label if you changed it | ☐ |
| J3 | **HIO Admin → Test data → Delete all demo participants**, if you used them | ☐ |
| J4 | Decide whether U1–U5 should stay. If not, delete their rows from `Participants` by hand — the audit log keeps the record of their registration | ☐ |

---

## Sign-off

| | |
|---|---|
| Tested by | |
| Date | |
| Web app URL | |
| Deployment version | |
| Failures found | |
