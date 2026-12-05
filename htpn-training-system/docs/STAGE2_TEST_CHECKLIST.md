# Stage 2 test checklist — sessions, rotating QR check-in, facilitator view

Run this after deploying Stage 2. It takes about 30 minutes with five dummy
users. Tick each box. Anything that fails, stop and report it before using the
system with a real class.

**What you need**

- Five test accounts on `@moh.gov.my`. Five real colleagues with phones is
  better than five browser tabs, because the point of most of these tests is
  what happens on a phone.
- One laptop for the facilitator, ideally connected to a projector or large
  screen.
- One Admin account (the account that owns the Sheet).

Throughout, "the Sheet" means the Google Sheet behind the web app. Keep it open
on a second window so you can watch rows appear.

---

## A. Upgrading from Stage 1 (do this first)

Stage 2 adds columns and labels to a Sheet that already holds Stage 1 data. It
must not disturb anything already there.

- [ ] **A1** Before upgrading, note the number of rows in `Participants` and
      in `AuditLog`: ______ and ______
- [ ] **A2** In the Apps Script editor, replace the files with the Stage 2
      versions and save.
- [ ] **A3** In the Sheet, choose **HIO Training → Run setup / upgrade**.
- [ ] **A4** The message lists what changed. It should mention new columns and
      new labels, and should not mention deleting anything.
- [ ] **A5** The row counts from A1 are unchanged.
- [ ] **A6** Open the `Sessions` sheet. The columns `checkin_token` and
      `token_expires` exist. **Do not type anything into `checkin_token`.**
      (See "What the two token columns hold" in the README.)
- [ ] **A7** Open `Config`. The rows `checkin_token_seconds` (60),
      `checkin_opens_minutes_before` (30) and `checkin_closes_minutes_after`
      (30) exist.
- [ ] **A8** Run setup a second time. It reports no changes. Running it twice
      must be harmless.

## B. Creating a class

Sign in as the **Facilitator**.

- [ ] **B1** A **Kelas / Classes** tab appears in the top bar. A participant
      who is not a facilitator does not see it.
- [ ] **B2** Press **Kelas baharu / New class**. Fill in: workshop W1, session
      number 1, today's date, a start time 10 minutes from now, an end time
      three hours later, a venue, mode, capacity 30, status **Dibuka / Open**.
      Save.
- [ ] **B3** The class appears in the list with a session ID like
      `HTPN-S-00001`, and a row appears in the `Sessions` sheet.
- [ ] **B4** Try to save a second class with **the same workshop and the same
      session number**. It is refused with a message naming the existing class.
- [ ] **B5** Try to save a class whose end time is before its start time. It is
      refused.
- [ ] **B6** Create a second class for W1, session number 2, and tick **Kelas
      terakhir / Final class**. Save.
- [ ] **B7** Go back and tick **Final class** on session 1 as well. Save. Check
      the list: only session 1 is now marked final. The tick has moved, not
      been duplicated.
- [ ] **B8** In `AuditLog`, find the `SESSION_FINAL_MOVED` row recording that.

## C. The rotating code

Still as the Facilitator, on the laptop.

- [ ] **C1** Press **Buka skrin kehadiran / Open check-in screen** on the open
      class. A QR code and a large six-digit number appear.
- [ ] **C2** The bar under the number empties over about a minute, then the
      number changes. Watch two changes.
- [ ] **C3** Photograph the screen with your phone, then **wait three minutes**.
- [ ] **C4** Open the second class's check-in screen. Its code is different
      from the first class's code at the same moment.
- [ ] **C5** Leave the screen open for ten minutes while you do section D. It
      should keep rotating without you touching it, and without the attendance
      list flickering or losing rows.

## D. Five people check in

Each tester uses their own phone.

- [ ] **D1** Tester 1 scans the QR code on the projector. Their phone opens the
      web app and they are checked in **without typing anything**. The
      facilitator's screen shows their name within about ten seconds.
- [ ] **D2** Tester 2 opens the web app by link, goes to **Daftar Hadir /
      Check in**, picks the class, and types the six digits. They are checked
      in.
- [ ] **D3** Tester 2 presses check in **again** with a fresh code. The app
      says they are already checked in, and the `Attendance` sheet still has
      **one** row for them, not two.
- [ ] **D4** Tester 3 types the code **from the photograph taken in C3**. It is
      refused. In `AuditLog` there is a `CHECKIN_BAD_CODE` row. In `Attendance`
      there is **no** row for Tester 3. *This is the test that matters most: it
      is the whole reason the code rotates.*
- [ ] **D5** Tester 3 then types the code currently on screen. They are checked
      in.
- [ ] **D6** Tester 4 types a made-up code such as 111111. It is refused.
- [ ] **D7** Tester 5 says their phone is flat. The facilitator types Tester 5's
      participant code (`HTPN-P-000xx`) into **Daftar hadir secara manual /
      Manual check-in** and presses Add. Tester 5 appears in the list with
      method **Manual oleh fasilitator**.
- [ ] **D8** In the `Attendance` sheet there are now five rows for this class,
      each with a different `participant_code`, and the `method` column
      distinguishes QR check-ins from the manual one.
- [ ] **D9** Each tester opens **Daftar Hadir / Check in** on their own phone
      and sees **only their own** attendance under "Kehadiran saya". Nobody
      sees anybody else's.

## E. Mistakes and corrections

- [ ] **E1** The facilitator presses **Buang / Remove** next to Tester 4. The
      row disappears from the list and from the `Attendance` sheet.
- [ ] **E2** In `AuditLog` there is a `CHECKIN_UNDO` row, and its details
      column contains the whole removed record, including the participant code
      and the original check-in time. *A deletion must never be silent.*
- [ ] **E3** The facilitator checks Tester 4 back in manually.
- [ ] **E4** Press **Muat turun senarai kelas (CSV)**. A file downloads. Open
      it in Excel: the names show correctly, including any with accents, and
      the columns line up.

## F. The check-in window

- [ ] **F1** Create a class for **tomorrow**. As a participant, go to the
      check-in screen. Tomorrow's class is **not** in the list of classes you
      can check into.
- [ ] **F2** On the facilitator's screen for tomorrow's class, there is no code
      and a message saying check-in is not open yet.
- [ ] **F3** Edit today's open class and set its status to **Dibatalkan /
      Cancelled**. A participant trying to check in is refused.
- [ ] **F4** Set it back to **Dibuka / Open**.
- [ ] **F5** (Optional, if you can wait.) Thirty-one minutes after the class
      end time, check-in is refused as closed. If you cannot wait, change the
      class's end time to an hour ago and try: it should be refused.

## G. Who can do what

- [ ] **G1** A **participant** has no Classes tab, and cannot reach the
      facilitator screen.
- [ ] **G2** Ask a **second facilitator** to sign in. They see their own
      classes only, not the first facilitator's.
- [ ] **G3** The second facilitator cannot open the first facilitator's
      check-in screen even if given the link.
- [ ] **G4** An **Admin** sees every class, whoever created it.
- [ ] **G5** Someone who has never registered scans the QR code. They are sent
      to the registration form first, and are checked in automatically as soon
      as they finish registering.

## H. Bilingual and mobile

- [ ] **H1** Press the language button on every Stage 2 screen. Everything
      changes language — no English words left on the Malay screens and none
      left over in Malay on the English ones.
- [ ] **H2** On a phone, the six-digit box brings up the **number** keypad, not
      the letter keyboard.
- [ ] **H3** The whole check-in can be done one-handed on a phone without
      zooming.
- [ ] **H4** On the projector, the QR code and the six digits are readable from
      the back of the training room. If not, move the laptop closer or use a
      larger display — the code grows with the screen but cannot exceed it.

## I. Load

- [ ] **I1** Have all five testers press check in at the **same moment** (count
      down from three). All five succeed. No one sees an error about the system
      being busy. The `Attendance` sheet has exactly five new rows, with no
      blank or half-written rows.
- [ ] **I2** Look down the `attendance_id` column: every value is different.

## J. Nothing that should not be there

- [ ] **J1** Search the whole Sheet for any IC (MyKad) number. There are none.
- [ ] **J2** The `Attendance` sheet holds participant **codes**, not names.
      Names appear only in `Participants`.
- [ ] **J3** On any Stage 2 screen, right-click → View page source, and search
      for the value in `Sessions!checkin_token`. **It must not appear.** The
      secret never leaves the server.
- [ ] **J4** The footer still reads "Tiada data pesakit. Tiada nombor kad
      pengenalan."

---

## Notes for the tester

- **The date box shows mm/dd/yyyy.** That is the browser's own date picker
  following the computer's language setting, not the app. The value stored is
  always `YYYY-MM-DD`. Set Chrome's language to English (United Kingdom) if the
  American order bothers your facilitators.
- **The code on the screen and the code in the QR are the same code.** A
  participant can use either.
- **A code stays valid for up to two minutes**, not one. The extra minute
  covers phones whose clocks are slightly out and people who start typing just
  as the code changes. This is deliberate.

## Sign-off

| | |
|---|---|
| Tested by | |
| Date | |
| Deployment version | |
| Result | Pass / Pass with notes / Fail |
| Notes | |
