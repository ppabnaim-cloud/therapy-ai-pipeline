# Stage 3 test checklist — item bank, pre/post tests, scoring

Run this after deploying Stage 3. Allow about 45 minutes with five dummy users.
Tick each box. Anything that fails, stop and report it before a real cohort
sits a test — a test taken under a broken rule cannot be re-taken.

**What you need**

- Five test accounts on `@moh.gov.my`, registered as participants.
- One Admin account and one Facilitator account.
- The Sheet open in a second window so you can watch `TestResponses` and
  `TestScores` fill up.
- A note of the current time. Several checks depend on moving class times
  about, so write down what you change and change it back afterwards.

---

## A. Upgrading from Stage 2

- [ ] **A1** Note the row counts in `Participants`, `Attendance` and
      `AuditLog`: ______ , ______ , ______
- [ ] **A2** Replace the file contents in the Apps Script editor with the
      Stage 3 versions, and add the new file `Tests` (Script).
- [ ] **A3** In the Sheet: **HIO Admin → 1. Create or repair sheets**.
- [ ] **A4** The counts from A1 are unchanged.
- [ ] **A5** Open `Config`. These rows now exist:
      `posttest_requires_attendance` (TRUE), `show_test_score` (post_only),
      `likert_points` (5), `item_code_prefix`, `response_code_prefix`.
- [ ] **A6** Open `Lists`. A `likert5` list exists with five bilingual points.
- [ ] **A7** Run setup a second time. It reports no changes.

## B. The question bank

- [ ] **B1** Sign in as **Admin**. A **Bank Soalan / Item bank** tab appears
      in the Admin panel. A Facilitator does not see the Admin panel at all.
- [ ] **B2** The bank is empty. In the Sheet choose
      **HIO Admin → Test data → Add the starter question bank (drafts)**.
      Confirm the warning. It reports 41 added.
- [ ] **B3** Run it again. It reports 0 added, 41 already there. *No duplicates.*
- [ ] **B4** Back in the web app, the item bank now lists 15 questions for W1.
      Switch the workshop dropdown to W2 and W3: 13 each.
- [ ] **B5** **Read every question.** They are drafts written by the system
      builder, not an approved instrument. Correct anything wrong **now** —
      once a question has been answered its wording is frozen.
- [ ] **B6** Press **Soalan baharu / New question**. Create a multiple-choice
      question with two options and mark option 2 as correct. Save. It appears
      in the list.
- [ ] **B7** Try to save a multiple-choice question with only one option. It is
      refused.
- [ ] **B8** Try to save a multiple-choice question with no correct option
      marked. It is refused.
- [ ] **B9** Change a question's type to **Skala Likert**. The answer options
      and the correct-answer box disappear and a reverse-scoring tick box
      appears in their place.
- [ ] **B10** Edit the question you created in B6 — change its wording and
      save. It saves without complaint, because nobody has answered it yet.

## C. Sitting the pre-test

- [ ] **C1** Schedule a W1 class starting **in about ten minutes** with status
      **Dibuka / Open**, and a second W1 class next week ticked as **Kelas
      terakhir / Final class**.
- [ ] **C2** As a participant, open the **Ujian / Tests** tab. W1 shows a
      pre-test marked **Boleh dijawab sekarang / Open now** (the window opened
      24 hours before the class) and a post-test marked **Belum dibuka /
      Not open yet**, with the date it opens.
- [ ] **C3** Press **Mula / Start**. The questions appear, numbered, with the
      construct named under each number.
- [ ] **C4** **Right-click → View page source and search for the word
      `correct`.** The answer key must not be there. *This is the check that
      matters most in section C.*
- [ ] **C5** Answer only half the questions and press **Hantar jawapan**. It
      refuses, the unanswered questions turn red, and the page scrolls to the
      first one. **Nothing is written to `TestResponses`.**
- [ ] **C6** Answer the rest and submit. Confirm the warning. You are thanked.
      **No score is shown** — that is deliberate for a pre-test.
- [ ] **C7** In the Sheet, `TestResponses` has one row per question for that
      person, each with an answer and a score, and `TestScores` has exactly
      one row with `phase = PRE`.
- [ ] **C8** Go back to **Ujian / Tests**. The pre-test now reads **Selesai /
      Completed** with the time, and there is no Start button.
- [ ] **C9** Have the other four participants sit the pre-test too, all at the
      same moment if you can. All five succeed; `TestScores` gains exactly
      five `PRE` rows and no blank rows.

## D. Scoring

Work through this with the Sheet open. You are checking arithmetic, not the app.

- [ ] **D1** Pick one participant. In `TestResponses`, count their knowledge
      questions answered correctly. Divide by the number of knowledge
      questions, multiply by 100. It matches `knowledge_score_pct` in
      `TestScores`.
- [ ] **D2** Find the **reverse-scored** attitude question (the starter bank
      has one per workshop: *"Using AI in hospital work brings more risk than
      benefit"*). For a participant who answered **5**, the `score` column
      reads **1**. For one who answered **1**, it reads **5**.
      *If this is wrong, every attitude mean in the study is wrong.*
- [ ] **D3** Average the three attitude `score` values (not the `answer`
      values) for one participant. It matches `attitude_mean`.
- [ ] **D4** `items_answered` equals the number of questions on the paper.
- [ ] **D5** No cell in `TestScores` reads `NaN`, `#DIV/0!` or `undefined`.

## E. Sitting the post-test

- [ ] **E1** Edit the final W1 class so that it **ends in about 20 minutes**.
      The post-test opens 30 minutes before the end, so it should now be open.
- [ ] **E2** As a participant who has **not** checked in to any W1 class, open
      the Tests tab. The post-test reads **Perlu mendaftar hadir dahulu /
      Check in to the class first** and offers no Start button.
- [ ] **E3** Check that person in to the class (QR or manual). Reload the Tests
      tab. The post-test is now open.
- [ ] **E4** Sit the post-test, answering some questions differently from the
      pre-test. On submission you **do** see the knowledge score, the pre-test
      score and the change between them.
- [ ] **E5** The change figure is arithmetically right: post minus pre.
- [ ] **E6** Try to sit it a second time. Refused.
- [ ] **E7** In `TestScores` that participant now has two rows, `PRE` and
      `POST`, with the **same `participant_code` and the same `workshop`**.
      *That pairing is the research dataset. Confirm it by eye.*
- [ ] **E8** In `TestResponses`, the set of `item_id` values for that person's
      `PRE` rows is identical to the set for their `POST` rows.

## F. The rule that protects the comparison

- [ ] **F1** As Admin, open the item bank and edit a question that has been
      answered. A red warning appears and **the wording, type, construct,
      options and correct answer are all greyed out**. Only "used in the test"
      and the order can be changed.
- [ ] **F2** The list shows that question with a **Dikunci / Locked** tag and
      the number of answers it has.
- [ ] **F3** Untick **Digunakan dalam ujian / Used in the test** and save. The
      question is retired; the Sheet records `retired_at`.
- [ ] **F4** A participant who has not yet sat the test no longer sees that
      question. Participants who already sat it keep their answers.
- [ ] **F5** Put it back in use and confirm `retired_at` is cleared.

## G. Timing boundaries

- [ ] **G1** Set a W1 class to start **three days from now**. The pre-test
      reads **Belum dibuka** and names the opening time, which is 24 hours
      before the start.
- [ ] **G2** Set it to have started **30 minutes ago**. The pre-test reads
      **Sudah ditutup / Closed** — it closes 15 minutes after the start.
- [ ] **G3** Delete the **Kelas terakhir** flag from every W1 class. The
      facilitator's **Kemajuan ujian / Test progress** panel shows a warning
      that the post-test is hanging off the last class by session number.
      Put the flag back.
- [ ] **G4** Cancel the first W1 class. The pre-test re-anchors to the next
      class. Un-cancel it.
- [ ] **G5** For a workshop with no class at all (W3, probably), both tests
      read **Kelas belum dijadualkan / No class scheduled yet**.

## H. Who can do what

- [ ] **H1** A **participant** has no Admin panel and cannot open the item
      bank or the progress figures.
- [ ] **H2** A **facilitator** can see the item bank through the progress
      panel figures but cannot add or change a question.
- [ ] **H3** A participant can see **only their own** results under
      **Keputusan saya / My results**.
- [ ] **H4** The facilitator's progress panel shows, per workshop: active
      questions, attended, pre-test done, post-test done, and **linked**.
- [ ] **H5** Remove one person's attendance record but leave their test. The
      panel flags "sat a test with no attendance record".

## I. Bilingual and mobile

- [ ] **I1** Press the language button on the Tests tab, on a paper, and on
      the item bank. Everything changes language.
- [ ] **I2** A question written in only one language shows that language to
      everybody rather than a blank.
- [ ] **I3** On a phone, each answer option is a large tappable box — you
      should not have to aim at the small circle.
- [ ] **I4** Start a paper on a phone, answer three questions, **reload the
      page**, and start the paper again. Your three answers are still there.
      (They are kept in the browser until you submit.)
- [ ] **I5** Close the tab entirely and reopen the app. The answers are gone.
      That is intended — nothing half-finished is ever sent to the server.

## J. Load and integrity

- [ ] **J1** Have all five participants submit a paper at the **same moment**.
      All five succeed. `TestScores` gains exactly five rows.
- [ ] **J2** Every `response_id` in `TestResponses` is unique.
- [ ] **J3** `AuditLog` contains a `TEST_SUBMIT` row per submission and an
      `ITEM_CREATE` or `ITEM_UPDATE` row per change to the bank.
- [ ] **J4** No IC number anywhere. `TestResponses` and `TestScores` hold
      participant **codes**, never names or emails.

---

## Notes for the tester

- **A pre-test cannot be re-taken, so test on dummy accounts.** There is no
  "undo submission" button by design: deleting a score to let somebody try
  again is exactly the kind of quiet change that makes a dataset untrustworthy.
  If a submission genuinely has to go, an Admin deletes the rows in the Sheet,
  which leaves the `AuditLog` entry behind as a record that it happened.
- **Why the pre-test score is hidden.** Showing it before the workshop invites
  people to study the questions instead of the subject. Change
  `show_test_score` in `Config` to `always` or `never` if HIO decides
  otherwise.
- **Somebody who joins at session 2 cannot sit the pre-test.** The window
  closes 15 minutes after session 1 starts. That is the specified rule and it
  is the right one for the research, but it means late joiners are missing
  from the paired analysis. They can still attend and sit the post-test; they
  simply will not count in the paired sample.

## Sign-off

| | |
|---|---|
| Tested by | |
| Date | |
| Deployment version | |
| Item bank reviewed by | |
| Result | Pass / Pass with notes / Fail |
| Notes | |
