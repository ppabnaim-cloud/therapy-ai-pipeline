/**
 * ============================================================================
 * Followup.gs  --  THE 90-DAY FOLLOW-UP SURVEY, ITS TRIGGER AND ITS EMAILS
 * HIO Training & Impact Evaluation System, HTPN Kajang (Stage 4)
 *
 * WHAT THIS DOES
 *   Ninety days after somebody finishes a workshop, the system emails them a
 *   link to a short survey: are you still using any of this, what for, how
 *   much time do you think it saves you, is the thing you built still in use,
 *   and what is getting in the way. Seven days later it sends one reminder to
 *   anybody who has not answered. One reminder, not three.
 *
 * HOW THE SENDING WORKS, AND WHY IT IS BUILT THIS WAY
 *   A single daily trigger runs runFollowUpSweep(). Each run:
 *     1. finds everybody whose workshop completed followup_days ago and who
 *        has no FollowUp row, and creates one marked Pending
 *     2. emails the Pending ones and marks them Invited
 *     3. emails one reminder to Invited rows that are now
 *        followup_reminder_days old and marks them Reminded
 *     4. marks anything past followup_close_days as Closed
 *
 *   The row is written BEFORE the email is sent, and the state is stored in
 *   the Sheet rather than worked out afresh each night. That is the whole
 *   defence against the classic failure of this kind of job: a crash halfway
 *   through, a rerun, and ninety people receiving the same email four times.
 *   If sending fails the row is marked Failed and left alone; the sweep does
 *   not keep retrying for ever.
 *
 *   followup_emails_per_run caps each night's sending well inside the Gmail
 *   quota, and the rest wait for tomorrow.
 *
 *   NOTHING IS SENT until followup_send_enabled is set to TRUE in Config.
 *   Until then the sweep does all its work and writes "would have sent" to
 *   the audit log, so the whole mechanism can be tested on real data without
 *   a single email leaving the hospital. Turn it on deliberately.
 *
 * WHO IS ASKED
 *   Anybody with an attendance record for a class of that workshop, whose
 *   participant status is not Withdrawn. The survey is programme evaluation,
 *   covered by the training consent everybody gives at registration, so it
 *   does not depend on the separate research consent. A person who withdraws
 *   is never contacted again.
 * ============================================================================
 */

function nextFollowUpId_() {
  return nextSequentialId_(SHEET.FOLLOWUP, 'followup_id',
    String(getConfig_('followup_code_prefix', 'HTPN-U-')),
    getConfigNum_('followup_code_digits', 6));
}

function findFollowUp_(participantCode, workshop) {
  var code = str_(participantCode).toUpperCase();
  var w = str_(workshop).toUpperCase();
  var objs = readTable_(SHEET.FOLLOWUP).objects;
  for (var i = 0; i < objs.length; i++) {
    if (str_(objs[i].participant_code).toUpperCase() === code &&
        str_(objs[i].workshop).toUpperCase() === w) {
      return objs[i];
    }
  }
  return null;
}

/**
 * The day a workshop finished, as a Date, or null.
 * This is the end of the class flagged is_final_session, which is the same
 * anchor Stage 3 uses for the post-test. One definition of "finished", used
 * everywhere, is worth more than a cleverer one used in two places.
 */
function workshopCompletedAt_(workshop) {
  var anchor = anchorSessionFor_(workshop, 'POST');
  if (!anchor) { return null; }
  var w = sessionWindow_(anchor);
  return w ? w.end : null;
}

function daysBetween_(fromDate, toDate) {
  return Math.floor((toDate.getTime() - fromDate.getTime()) / 86400000);
}

/* ========================================================================== */
/* 1. THE SURVEY ITSELF                                                       */
/* ========================================================================== */

/**
 * Which follow-up surveys this person can fill in now.
 * A survey is open from the day the invitation is due until
 * followup_close_days after the workshop finished.
 */
function myFollowUps_(ctx, nowMs) {
  var me = findParticipantByEmail_(ctx.email);
  if (!me) { throw new HtpnError_('E_NOT_REGISTERED', 'Register first.'); }
  var code = str_(me.participant_code);
  var now = new Date(nowMs === undefined ? Date.now() : nowMs);

  var dueDays = getConfigNum_('followup_days', 90);
  var closeDays = getConfigNum_('followup_close_days', 150);

  var out = [];
  listValues_('workshop').forEach(function (w) {
    if (!attendedWorkshop_(code, w)) { return; }
    var done = workshopCompletedAt_(w);
    if (!done) { return; }
    var age = daysBetween_(done, now);
    var existing = findFollowUp_(code, w);

    var state = 'not_due';
    if (existing && str_(existing.submitted_at)) { state = 'done'; }
    else if (age >= closeDays) { state = 'closed'; }
    else if (age >= dueDays) { state = 'open'; }

    out.push({
      workshop: w,
      state: state,
      completed_on: fmtStamp_(done).substring(0, 10),
      due_on: fmtStamp_(new Date(done.getTime() + dueDays * 86400000)).substring(0, 10),
      closes_on: fmtStamp_(new Date(done.getTime() + closeDays * 86400000)).substring(0, 10),
      days_since: age,
      submitted_at: existing ? fmtStamp_(existing.submitted_at) : ''
    });
  });
  return { followups: out, participant_code: code };
}

function validateFollowUpPayload_(payload) {
  var p = payload || {};
  var errors = {};
  var v = {};

  v.workshop = str_(p.workshop, 10).toUpperCase();
  if (!isOneOf_(v.workshop, listValues_('workshop'))) {
    errors.workshop = 'Choose a workshop from the list.';
  }

  v.still_using_ai_weekly = toBool_(p.still_using_ai_weekly) ? 'Yes' : 'No';

  v.uses = str_(p.uses, 1000);
  if (v.still_using_ai_weekly === 'Yes' && !v.uses) {
    errors.uses = 'Say briefly what you use it for.';
  }

  // Self-reported time saved. Deliberately stored as given, with no rounding
  // or adjustment, and labelled a self-report everywhere it is shown: it is
  // the weakest number in the whole dataset and should never be presented as
  // a measurement.
  var hours = str_(p.hours_saved_per_week_self_report);
  if (hours === '') {
    v.hours_saved_per_week_self_report = '';
  } else {
    var n = Number(hours.replace(/,/g, ''));
    if (isNaN(n) || n < 0 || n > 60) {
      errors.hours_saved_per_week_self_report =
        'Give a number of hours between 0 and 60, or leave it blank.';
    } else {
      v.hours_saved_per_week_self_report = n;
    }
  }

  // 'NA' is the stored value; its label reads "Tidak berkenaan / Not
  // applicable". The stored value must be one of the yes_no_na list values,
  // never its label, or every blank answer would be refused.
  v.output_still_in_use = str_(p.output_still_in_use, 20) || 'NA';
  if (!isOneOf_(v.output_still_in_use, listValues_('yes_no_na'))) {
    errors.output_still_in_use = 'Choose an answer from the list.';
  }

  v.barriers = str_(p.barriers, 1000);

  return { values: v, errors: errors };
}

function submitFollowUp_(ctx, payload) {
  var me = findParticipantByEmail_(ctx.email);
  if (!me) { throw new HtpnError_('E_NOT_REGISTERED', 'Register first.'); }
  var code = str_(me.participant_code);

  var checked = validateFollowUpPayload_(payload);
  if (Object.keys(checked.errors).length) {
    return { ok: false, code: 'E_VALIDATION', fields: checked.errors };
  }
  var v = checked.values;

  var mine = myFollowUps_(ctx).followups.filter(function (f) {
    return f.workshop === v.workshop;
  })[0];
  if (!mine) { throw new HtpnError_('E_NOT_ATTENDED', 'You did not attend that workshop.'); }
  if (mine.state === 'not_due') { throw new HtpnError_('E_FOLLOWUP_NOT_DUE', mine.due_on); }
  if (mine.state === 'closed')  { throw new HtpnError_('E_FOLLOWUP_CLOSED', mine.closes_on); }
  if (mine.state === 'done')    { throw new HtpnError_('E_FOLLOWUP_DONE', mine.submitted_at); }

  return withLock_(function () {
    var existing = findFollowUp_(code, v.workshop);
    if (existing && str_(existing.submitted_at)) {
      throw new HtpnError_('E_FOLLOWUP_DONE', fmtStamp_(existing.submitted_at));
    }
    var now = new Date();
    var patch = {
      still_using_ai_weekly: v.still_using_ai_weekly,
      uses: v.uses,
      hours_saved_per_week_self_report: v.hours_saved_per_week_self_report,
      output_still_in_use: v.output_still_in_use,
      barriers: v.barriers,
      submitted_at: now,
      invite_status: 'Answered'
    };

    var id;
    if (existing) {
      // The usual case: the nightly sweep created the row when it invited them.
      id = str_(existing.followup_id);
      patchRow_(SHEET.FOLLOWUP, existing._row, patch);
    } else {
      // Somebody who found the survey without an invitation, for example
      // because email was switched off. Still welcome.
      id = nextFollowUpId_();
      patch.followup_id = id;
      patch.participant_code = code;
      patch.workshop = v.workshop;
      patch.due_date = mine.due_on;
      patch.invited_at = '';
      patch.reminded_at = '';
      appendObject_(SHEET.FOLLOWUP, patch);
    }
    logAudit_('FOLLOWUP_SUBMIT', SHEET.FOLLOWUP, id,
      { participant: code, workshop: v.workshop });
    return { ok: true, followup_id: id, submitted_at: fmtStamp_(now) };
  });
}

/* ========================================================================== */
/* 2. THE NIGHTLY SWEEP                                                       */
/* ========================================================================== */

/**
 * Installs the daily trigger. Safe to run twice: any existing trigger for
 * this function is removed first, so there is never a second copy quietly
 * doubling every email.
 */
function installFollowUpTrigger() {
  var removed = 0;
  ScriptApp.getProjectTriggers().forEach(function (tr) {
    if (tr.getHandlerFunction() === 'runFollowUpSweep') {
      ScriptApp.deleteTrigger(tr);
      removed++;
    }
  });
  ScriptApp.newTrigger('runFollowUpSweep').timeBased().atHour(9).everyDays(1).create();
  logAudit_('TRIGGER_INSTALL', '', 'runFollowUpSweep', { removed_existing: removed });
  toast_('Daily follow-up check installed for about 09:00. ' +
    (removed ? 'Removed ' + removed + ' old one(s).' : ''));
  return { installed: true, removed: removed };
}

function removeFollowUpTrigger() {
  var removed = 0;
  ScriptApp.getProjectTriggers().forEach(function (tr) {
    if (tr.getHandlerFunction() === 'runFollowUpSweep') {
      ScriptApp.deleteTrigger(tr);
      removed++;
    }
  });
  logAudit_('TRIGGER_REMOVE', '', 'runFollowUpSweep', { removed: removed });
  toast_('Removed ' + removed + ' follow-up trigger(s). No more reminders will be sent.');
  return { removed: removed };
}

function followUpTriggerStatus_() {
  var found = ScriptApp.getProjectTriggers().filter(function (tr) {
    return tr.getHandlerFunction() === 'runFollowUpSweep';
  });
  return {
    installed: found.length > 0,
    count: found.length,
    sending_enabled: getConfigBool_('followup_send_enabled', false)
  };
}

/**
 * The job the trigger runs. Also safe to run by hand from the Sheet menu,
 * which is how it should be tested.
 */
function runFollowUpSweep() {
  var started = new Date();
  var report = { created: 0, invited: 0, reminded: 0, closed: 0, failed: 0, skipped: 0 };
  var sendingOn = getConfigBool_('followup_send_enabled', false);
  var budget = getConfigNum_('followup_emails_per_run', 80);
  var dueDays = getConfigNum_('followup_days', 90);
  var remindDays = getConfigNum_('followup_reminder_days', 97);
  var closeDays = getConfigNum_('followup_close_days', 150);

  // Step 1: create the rows that are now due. One lock for all of them.
  withLock_(function () {
    var now = new Date();
    listValues_('workshop').forEach(function (w) {
      var done = workshopCompletedAt_(w);
      if (!done || daysBetween_(done, now) < dueDays) { return; }

      var sessionIds = {};
      readTable_(SHEET.SESSIONS).objects.forEach(function (s) {
        if (str_(s.workshop).toUpperCase() === w.toUpperCase()) {
          sessionIds[str_(s.session_id).toUpperCase()] = 1;
        }
      });
      var attendees = {};
      readTable_(SHEET.ATTENDANCE).objects.forEach(function (a) {
        if (sessionIds[str_(a.session_id).toUpperCase()]) {
          attendees[str_(a.participant_code).toUpperCase()] = 1;
        }
      });

      Object.keys(attendees).forEach(function (code) {
        if (findFollowUp_(code, w)) { return; }
        var p = findParticipantByCode_(code);
        if (!p) { report.skipped++; return; }
        if (str_(p.status) === 'Withdrawn') { report.skipped++; return; }
        appendObject_(SHEET.FOLLOWUP, {
          followup_id: nextFollowUpId_(),
          participant_code: code,
          workshop: w,
          still_using_ai_weekly: '', uses: '',
          hours_saved_per_week_self_report: '',
          output_still_in_use: '', barriers: '', submitted_at: '',
          due_date: new Date(done.getTime() + dueDays * 86400000),
          invited_at: '', reminded_at: '', invite_status: 'Pending'
        });
        report.created++;
      });
    });
    return true;
  });

  // Step 2 and 3: send. Each send is followed immediately by its own small
  // write, so a failure part way through loses at most one row's state.
  var rows = readTable_(SHEET.FOLLOWUP).objects;
  var now2 = new Date();
  var sent = 0;

  for (var i = 0; i < rows.length && sent < budget; i++) {
    var r = rows[i];
    if (str_(r.submitted_at)) { continue; }
    var status = str_(r.invite_status);
    if (status === 'Answered' || status === 'Closed' || status === 'Failed') { continue; }

    var done2 = workshopCompletedAt_(str_(r.workshop));
    if (!done2) { continue; }
    var age = daysBetween_(done2, now2);

    var kind = null;
    if (status === 'Pending' && age >= dueDays) { kind = 'invite'; }
    else if (status === 'Invited' && age >= remindDays) { kind = 'remind'; }
    if (!kind) { continue; }

    var p2 = findParticipantByCode_(str_(r.participant_code));
    if (!p2 || !str_(p2.email) || str_(p2.status) === 'Withdrawn') {
      markFollowUpRow_(r, { invite_status: 'Failed' });
      report.failed++;
      continue;
    }

    var outcome = sendFollowUpEmail_(p2, str_(r.workshop), kind, sendingOn);
    if (outcome.sent || outcome.simulated) {
      if (kind === 'invite') {
        markFollowUpRow_(r, { invited_at: now2, invite_status: 'Invited' });
        report.invited++;
      } else {
        markFollowUpRow_(r, { reminded_at: now2, invite_status: 'Reminded' });
        report.reminded++;
      }
      if (outcome.sent) { sent++; }
    } else {
      markFollowUpRow_(r, { invite_status: 'Failed' });
      report.failed++;
      console.error('follow-up email failed: ' + outcome.error);
    }
  }

  // Step 4: close anything too old to be worth chasing.
  withLock_(function () {
    readTable_(SHEET.FOLLOWUP).objects.forEach(function (r) {
      if (str_(r.submitted_at) || str_(r.invite_status) === 'Closed') { return; }
      var done3 = workshopCompletedAt_(str_(r.workshop));
      if (!done3) { return; }
      if (daysBetween_(done3, new Date()) >= closeDays) {
        patchRow_(SHEET.FOLLOWUP, r._row, { invite_status: 'Closed' });
        report.closed++;
      }
    });
    return true;
  });

  report.sending_enabled = sendingOn;
  report.seconds = Math.round((new Date().getTime() - started.getTime()) / 1000);
  logAudit_('FOLLOWUP_SWEEP', SHEET.FOLLOWUP, '', report);
  return report;
}

function markFollowUpRow_(row, patch) {
  withLock_(function () {
    // Re-find the row: another writer may have moved it since it was read.
    var fresh = findFollowUp_(str_(row.participant_code), str_(row.workshop));
    if (fresh) { patchRow_(SHEET.FOLLOWUP, fresh._row, patch); }
    return true;
  });
}

/**
 * Sends one email, or pretends to when followup_send_enabled is FALSE.
 * Returns {sent} or {simulated} or {error}. It never throws: one bad address
 * must not stop the sweep reaching the other eighty people.
 */
function sendFollowUpEmail_(participant, workshop, kind, reallySend) {
  var labels = getLabels_();
  function L(key, fallbackBm) {
    var row = labels[key];
    if (!row) { return fallbackBm; }
    // Both languages in one email: we do not know which the reader prefers.
    return str_(row.bm) + '\n' + str_(row.en);
  }

  var url = webAppUrl_();
  var subject = kind === 'remind'
    ? 'Peringatan: Soal selidik susulan latihan AI HIO / Reminder: HIO AI training follow-up'
    : 'Soal selidik susulan latihan AI HIO / HIO AI training follow-up';

  var body =
    L('mail_greeting', 'Salam sejahtera,') + '\n\n' +
    (kind === 'remind'
      ? L('mail_followup_reminder_intro', 'Ini peringatan terakhir.') + '\n\n'
      : '') +
    L('mail_followup_intro',
      'Kira-kira 90 hari lalu anda menyertai bengkel latihan AI HIO.') + '\n\n' +
    'Bengkel / Workshop: ' + workshop + '\n' +
    'Kod peserta / Participant code: ' + str_(participant.participant_code) + '\n\n' +
    L('mail_followup_ask',
      'Sila luangkan dua minit untuk menjawab lima soalan pendek.') + '\n\n' +
    (url ? url + '\n\n' : '') +
    L('mail_no_patient_data',
      'Jangan masukkan sebarang maklumat pesakit dalam sistem ini.') + '\n\n' +
    L('mail_signoff', 'Pejabat Kepintaran Penjagaan Kesihatan (HIO), HTPN Kajang');

  if (!reallySend) {
    logAudit_('FOLLOWUP_EMAIL_SIMULATED', SHEET.FOLLOWUP,
      str_(participant.participant_code), { workshop: workshop, kind: kind });
    return { simulated: true };
  }

  try {
    MailApp.sendEmail({ to: str_(participant.email), subject: subject, body: body });
    logAudit_('FOLLOWUP_EMAIL_SENT', SHEET.FOLLOWUP,
      str_(participant.participant_code), { workshop: workshop, kind: kind });
    return { sent: true };
  } catch (e) {
    return { error: String(e && e.message ? e.message : e) };
  }
}

/** Run the sweep by hand from the Sheet menu, and show what it did. */
function menuRunFollowUpSweep_() {
  var r = runFollowUpSweep();
  toast_('Follow-up sweep: ' + r.created + ' new, ' + r.invited + ' invited, ' +
    r.reminded + ' reminded, ' + r.closed + ' closed, ' + r.failed + ' failed.' +
    (r.sending_enabled ? '' : ' (Email is OFF: nothing was actually sent.)'));
}

/* ========================================================================== */
/* 3. WHAT THE ADMIN SEES                                                     */
/* ========================================================================== */

function followUpSummary_(ctx) {
  requireFacilitator_(ctx);
  var rows = readTable_(SHEET.FOLLOWUP).objects;
  var byStatus = {}, byWorkshop = {};
  var answered = 0, stillUsing = 0, hours = [], outputInUse = 0, outputAsked = 0;

  rows.forEach(function (r) {
    var st = str_(r.invite_status) || 'Pending';
    byStatus[st] = (byStatus[st] || 0) + 1;
    var w = str_(r.workshop);
    if (!byWorkshop[w]) { byWorkshop[w] = { invited: 0, answered: 0 }; }
    byWorkshop[w].invited++;

    if (!str_(r.submitted_at)) { return; }
    answered++;
    byWorkshop[w].answered++;
    if (str_(r.still_using_ai_weekly) === 'Yes') { stillUsing++; }
    var h = Number(r.hours_saved_per_week_self_report);
    if (!isNaN(h) && String(r.hours_saved_per_week_self_report) !== '') { hours.push(h); }
    var inUse = str_(r.output_still_in_use);
    if (inUse === 'Yes' || inUse === 'No') {
      outputAsked++;
      if (inUse === 'Yes') { outputInUse++; }
    }
  });

  hours.sort(function (a, b) { return a - b; });
  var median = hours.length
    ? (hours.length % 2
        ? hours[(hours.length - 1) / 2]
        : Math.round(((hours[hours.length / 2 - 1] + hours[hours.length / 2]) / 2) * 100) / 100)
    : null;

  return {
    rows: rows.length,
    answered: answered,
    response_rate_pct: rows.length
      ? Math.round((answered / rows.length) * 1000) / 10 : null,
    by_status: byStatus,
    by_workshop: byWorkshop,
    still_using_weekly: stillUsing,
    still_using_pct: answered ? Math.round((stillUsing / answered) * 1000) / 10 : null,
    // A median, not a mean: one person claiming 40 hours a week would
    // otherwise carry the whole figure, and this number is a self-report.
    hours_saved_median: median,
    hours_saved_n: hours.length,
    output_still_in_use: outputInUse,
    output_asked: outputAsked,
    trigger: followUpTriggerStatus_()
  };
}
