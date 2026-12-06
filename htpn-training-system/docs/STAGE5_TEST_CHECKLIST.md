# Stage 5 test checklist — dashboard and data quality panel

Run this after deploying Stage 5. Allow about 40 minutes. Unlike the earlier
stages this one is mostly about **arithmetic**: you are checking that the
numbers on the screen are the numbers in the Sheet, and that the screen says
so when they cannot be trusted.

**What you need**

- The five dummy users from the Stage 1–4 runs, with some attendance and at
  least a few pre and post tests between them.
- One Admin account, one Facilitator account, one plain participant.
- A pocket calculator, or a spare corner of the Sheet. Several checks ask you
  to work a percentage out by hand and compare.
- **Write down anything you change in the Sheet**, because sections C and E
  ask you to break things deliberately and put them back.

---

## A. Upgrading from Stage 4

- [ ] **A1** Note the row counts in `Participants`, `Attendance`, `TestScores`
      and `AuditLog`: ______ , ______ , ______ , ______
- [ ] **A2** Replace the contents of `Code`, `Core`, `Setup`, `Admin`,
      `Styles` and `ClientJs`, and add two new script files: `Dashboard` and
      `DataQuality`.
- [ ] **A3** **HIO Admin → 1. Create or repair sheets.**
- [ ] **A4** The counts from A1 are unchanged. *No sheet gains a column in
      Stage 5: the dashboard reads what the earlier stages already wrote.*
- [ ] **A5** `Config` now has `target_definition` (`attended_any`),
      `denominator_stale_days` (45) and `dashboard_min_paired` (5).
- [ ] **A6** `Lists` now has a `target_definition` list with three values.
- [ ] **A7** Run setup a second time. It reports no changes.
- [ ] **A8** Open the app as **Admin**. The panel now opens on **Papan Pemuka /
      Dashboard**, and the tab strip wraps onto a second line rather than
      running off the screen.

## B. The HR headcount

- [ ] **B1** Open **Admin → Bilangan Staf (HR) / HR headcount**. It says the
      sheet is empty.
- [ ] **B2** The dashboard shows the percentage as **–**, not 0% and not 100%,
      and carries a warning that the denominator is missing.
- [ ] **B3** Paste a small headcount into `StaffDenominator`: one row per
      department and cadre, with a headcount and today's date in `as_of_date`.
      Use department names that **exactly match** what your dummy users chose.
- [ ] **B4** Reload the headcount tab. The total is the sum you pasted, the
      "as of" date is today, and the age is 0 days.
- [ ] **B5** **HIO Admin → Stamp this month's HR headcount.** It reports the
      number of rows stamped.
- [ ] **B6** The `uploaded_by` and `uploaded_at` columns are filled in, and
      **no headcount, department or date has changed**.
- [ ] **B7** Run the stamp again. It stamps 0. *Re-running cannot rewrite
      history.*
- [ ] **B8** Change one `as_of_date` to 90 days ago. The dashboard and the
      headcount tab both warn that the data is stale, and the data quality
      panel reports it with its age. Put the date back.

## C. The 85% target, and what "trained" means

This is the most important section in the checklist.

- [ ] **C1** On the dashboard, write down the percentage you see: ______ %
- [ ] **C2** Work it out by hand: count the distinct participant codes in
      `Attendance` for classes that are not Cancelled, divide by the total
      headcount. It matches C1.
- [ ] **C3** The definition in force is printed **in the box with the number**,
      not somewhere else on the page.
- [ ] **C4** In `Config`, set `target_definition` to `registered`. Wait a
      minute (the Config cache) and reload. **The percentage goes up**, and the
      box now says "Registered in the system".
- [ ] **C5** Set it to `completed_workshop`. **The percentage goes down**, and
      only people who attended the class flagged `is_final_session` are counted.
- [ ] **C6** Write all three down side by side: ______ / ______ / ______ %.
      *This is the whole point of the section. One dataset, three defensible
      numbers. Decide which one your programme means, write the decision into
      the protocol, and never quote the figure without it.*
- [ ] **C7** Set `target_definition` to something meaningless, for example
      `banana`. The dashboard does not break: it falls back to `attended_any`.
      Set it back to your chosen value.
- [ ] **C8** "Lagi perlu dilatih / Still to train" is a number of **people**,
      not percentage points. Check it: 85% of your headcount, rounded up, minus
      the trained count.
- [ ] **C9** Set one participant's `status` to `Withdrawn`. The trained count
      falls by one. Set it back.
- [ ] **C10** Set one class's `status` to `Cancelled`. Anybody who attended only
      that class drops out of the count. Set it back.

## D. Coverage by department and cadre

- [ ] **D1** Each department's bar is measured against **its own** headcount,
      not the total. Check one by hand.
- [ ] **D2** The **worst-covered** department is at the top of the list. *A
      dashboard should open on the problem, not on the best performer.*
- [ ] **D3** The 85% target is drawn as a thin line across each bar.
- [ ] **D4** Change one participant's department to something HR has never
      heard of, for example `Radiologi`. That department still appears, marked
      "no HR headcount", with its percentage shown as **–** rather than being
      silently dropped.
- [ ] **D5** The data quality panel reports it as **Critical**, by name, with
      the instruction to make the spelling match the HR file. Put it back.
- [ ] **D6** Temporarily set one department's headcount to a number smaller
      than the people you have trained in it. The row's bar turns orange, the
      words "more trained than staff" appear beside it, and the data quality
      panel reports it as Critical. Put the headcount back.

## E. The funnel and the pre/post gain

- [ ] **E1** The funnel's first stage equals your registered, non-withdrawn
      participant count.
- [ ] **E2** Every stage below is less than or equal to the one above. *The
      bars can only shrink; if one grows, a stage is counting rows.*
- [ ] **E3** Add a second attendance row for somebody who is already checked
      in to a class. The "attended" stage **does not change**. The data quality
      panel reports the duplicate as a warning. Delete the extra row.
- [ ] **E4** Under "Perubahan pra ke pasca / Pre to post change", the paired
      count is the number of people with **both** a pre and a post for that
      workshop. Count them in `TestScores` by hand; it matches.
- [ ] **E5** "Pra sahaja / Pre only" and "Pasca sahaja / Post only" are
      reported separately and are **not** in the paired figure.
- [ ] **E6** Every measure shows the same `n`, and that `n` is the paired
      count — not the number who sat the pre-test.
- [ ] **E7** Knowledge is drawn on a 0–100 axis and the three Likert measures
      on a 1–5 axis, in two separate blocks. *A percentage and a 1–5 mean must
      never share an axis.*
- [ ] **E8** Raise `dashboard_min_paired` above your paired count. A warning
      appears, **and the figures are still shown**. Put it back.
- [ ] **E9** A workshop nobody has tested shows "nobody has sat both tests
      yet", not a row of zeros.
- [ ] **E10** If anyone sat a post-test with no pre-test, the data quality
      panel reports it as **Critical**. A pre-test still waiting for a post-test
      is reported only as information.

## F. Reading the charts

- [ ] **F1** Press **Papar sebagai jadual / Show as a table**. Every bar and
      every dot is replaced by a plain table carrying the same figures.
- [ ] **F2** The switch is instant: it does not go back to the server.
- [ ] **F3** Press it again to return to the charts.
- [ ] **F4** Every bar carries its number in writing beside it. *Nothing on
      this screen can only be read by comparing colours.*
- [ ] **F5** The before-and-after chart has a legend naming the two dots.
- [ ] **F6** Switch to English and back. Every figure, label and warning is
      translated. No label key such as `dash_funnel` appears anywhere.
- [ ] **F7** Open the dashboard on a **phone**. Nothing runs off the right-hand
      edge, and the bars sit under their names rather than beside them.

## G. The data quality panel

- [ ] **G1** Open **Admin → Kualiti Data**. The three counts at the top —
      Critical, Warning, For information — and "26 / 33 checks clean" or
      similar.
- [ ] **G1a** Each of the three counts says how many **checks** its findings came
      from — "18, in 4 checks". *A count of findings and a count of checks are
      different units and must never sit side by side unlabelled.*
- [ ] **G2** Checks with nothing to report are shown with a green **0**, not
      hidden. *You need to see that the check ran.*
- [ ] **G3** Every flagged check names its severity **in words** inside the
      badge, not just by colour.
- [ ] **G4** Every flagged check carries a "What to do" line. *If any does not,
      report it: a list of broken ids with no instruction does not get used.*
- [ ] **G5** Break something on purpose: in `Attendance`, change one
      `session_id` to `HTPN-S-99999`. It is reported as **Critical**, naming
      the attendance id. Put it back.
- [ ] **G6** Flag a second class in a workshop as `is_final_session`. Reported
      as Critical, because the post-test window **and** the 90-day follow-up
      clock both hang off that flag. Put it back.
- [ ] **G7** Un-flag the final class entirely. Also Critical. Put it back.
- [ ] **G8** Type `850101-10-5566` into an output's team members box. The
      privacy sweep reports it as **Critical**, naming the sheet and the
      column. Remove it.
- [ ] **G9** Try the plain form, `850101105566`. Also caught. Remove it.
- [ ] **G10** Type `Kes pesakit 4471239 lambat` into an output's problem
      statement. It is raised as a **Warning**, not a Critical. *The check is a
      deliberately over-sensitive heuristic; a human decides.* Remove it.
- [ ] **G11** Type an ordinary sentence with no numbers in it. Nothing is
      flagged.
- [ ] **G12** In `AuditLog`, a `VIEW_DATA_QUALITY` row was written each time
      you opened the panel.

## H. Who may see any of this

- [ ] **H1** Sign in as a plain **participant**. There is no Admin tab.
- [ ] **H2** Sign in as a **Facilitator**. There is still no Admin tab: the
      dashboard is management, not teaching. They keep their own class screens.
- [ ] **H3** Nothing on the dashboard shows a name or an email address — only
      codes, counts and department names.

## I. Before you call the figures reportable

- [ ] **I1** Every **Critical** check is clear.
- [ ] **I2** The HR headcount is this month's, and stamped.
- [ ] **I3** You have written down which `target_definition` produced the
      figure you are about to quote.
- [ ] **I4** You have stated the paired `n` next to any pre/post change.

---

**Result:** ______ of 69 checks passed.
**Run by:** ______________________  **Date:** ______________
**Anything that failed, and what was done about it:**
