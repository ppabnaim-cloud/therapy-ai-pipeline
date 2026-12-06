/**
 * ============================================================================
 * DataQuality.gs  --  THE PANEL THAT DECIDES WHETHER THE DASHBOARD IS TRUE
 * HIO Training & Impact Evaluation System, HTPN Kajang (Stage 5)
 *
 * A dashboard that cannot be audited is decoration. This file runs every
 * check that could invalidate a figure on the dashboard or a row in the
 * research export, and reports each one as a count, a list of the records at
 * fault, and one line saying what to do about it.
 *
 * THREE SEVERITIES, AND THEY MEAN DIFFERENT THINGS
 *
 *   critical  A number on the dashboard is currently WRONG, or data that
 *             should not exist does. Fix before the next management report.
 *   warning   Something is probably wrong, or will become wrong if ignored.
 *             Look at it this week.
 *   info      Expected during a running programme. Shown so that nobody
 *             mistakes it for a problem, and so the size of it is known.
 *
 * Nothing in this file writes to the database. It reads, counts and reports.
 * Running it is cheap and safe and an Admin should do it before every
 * monthly report.
 * ============================================================================
 */

/** How many offending records to name on screen. The count is always exact. */
var DQ_MAX_ITEMS = 25;

function dqCheck_(key, severity, items, extra) {
  var out = {
    key: key,
    severity: severity,
    count: items.length,
    items: items.slice(0, DQ_MAX_ITEMS),
    truncated: items.length > DQ_MAX_ITEMS
  };
  if (extra) { Object.keys(extra).forEach(function (k) { out[k] = extra[k]; }); }
  return out;
}

/* ========================================================================== */
/* 1. PEOPLE                                                                  */
/* ========================================================================== */

function dqParticipants_() {
  var objs = readTable_(SHEET.PARTICIPANTS).objects;
  var knownDepts = listValues_('department');
  var knownCadres = listValues_('cadre');

  var seen = {}, duplicates = [], noTrainingConsent = [], noDepartment = [];
  var unknownDepartment = [], cadreOtherBlank = [], unknownCadre = [];

  objs.forEach(function (p) {
    var email = String(p.email).toLowerCase().trim();
    var code = str_(p.participant_code);
    if (email) {
      if (seen[email]) { duplicates.push(code + ' / ' + email + ' (also ' + seen[email] + ')'); }
      else { seen[email] = code; }
    }
    if (str_(p.consent_training) !== 'Yes') { noTrainingConsent.push(code); }
    var dept = str_(p.department);
    if (!dept) { noDepartment.push(code); }
    else if (knownDepts.indexOf(dept) === -1) { unknownDepartment.push(code + ' / ' + dept); }
    var cadre = str_(p.cadre);
    if (cadre && knownCadres.indexOf(cadre) === -1) { unknownCadre.push(code + ' / ' + cadre); }
    if (cadre === 'Other (specify)' && !str_(p.cadre_other)) { cadreOtherBlank.push(code); }
  });

  return [
    dqCheck_('dq_duplicate_emails', 'critical', duplicates),
    dqCheck_('dq_missing_training_consent', 'critical', noTrainingConsent),
    dqCheck_('dq_missing_department', 'warning', noDepartment),
    dqCheck_('dq_unknown_department', 'warning', unknownDepartment),
    dqCheck_('dq_unknown_cadre', 'warning', unknownCadre),
    dqCheck_('dq_cadre_other_blank', 'info', cadreOtherBlank)
  ];
}

/* ========================================================================== */
/* 2. THE DENOMINATOR -- WHY THE 85% FIGURE MIGHT BE WRONG                    */
/* ========================================================================== */

function dqDenominator_() {
  var den = denominatorTotals_();
  var trained = trainedSet_();
  var index = participantIndex_();
  var knownDepts = listValues_('department');

  var empty = den.total === 0
    ? ['StaffDenominator has no usable headcount, so every percentage on the dashboard is blank.']
    : [];
  var stale = den.stale
    ? ['The newest as_of_date is ' + den.as_of + ', ' + den.age_days + ' days old.']
    : [];
  var manyDates = den.as_of_dates.length > 1
    ? ['Dates found: ' + den.as_of_dates.join(', ')]
    : [];
  var unreadable = [];
  if (den.unreadable_rows > 0) {
    unreadable.push(den.unreadable_rows + ' row(s) have a headcount that is not a number.');
  }

  // A department HR has never heard of, or one we have never trained.
  var denDepts = den.by_department;
  var notInList = Object.keys(denDepts).filter(function (d) {
    return d !== '(blank)' && knownDepts.indexOf(d) === -1;
  });

  var trainedBy = groupTrained_(trained, index, 'department');
  var noHeadcount = Object.keys(trainedBy).filter(function (d) {
    return !denDepts[d];
  }).map(function (d) { return d + ' (' + trainedBy[d] + ' trained, no HR headcount)'; });

  var overCount = Object.keys(trainedBy).filter(function (d) {
    return denDepts[d] && trainedBy[d] > denDepts[d];
  }).map(function (d) {
    return d + ' (' + trainedBy[d] + ' trained of ' + denDepts[d] + ' staff)';
  });

  return [
    dqCheck_('dq_denominator_missing', 'critical', empty),
    dqCheck_('dq_denominator_over', 'critical', overCount),
    dqCheck_('dq_denominator_orphan_dept', 'critical', noHeadcount),
    dqCheck_('dq_denominator_stale', 'warning', stale,
      { as_of: den.as_of, age_days: den.age_days }),
    dqCheck_('dq_denominator_many_dates', 'warning', manyDates),
    dqCheck_('dq_denominator_unreadable', 'warning', unreadable),
    dqCheck_('dq_denominator_dept_not_in_list', 'warning', notInList)
  ];
}

/* ========================================================================== */
/* 3. CLASSES AND ATTENDANCE                                                  */
/* ========================================================================== */

function dqSessions_() {
  var sessions = readTable_(SHEET.SESSIONS).objects;
  var attendance = readTable_(SHEET.ATTENDANCE).objects;
  var people = participantIndex_();

  var sessionById = {};
  sessions.forEach(function (s) { sessionById[str_(s.session_id).toUpperCase()] = s; });

  var orphanSession = [], orphanPerson = [], duplicateAttendance = [];
  var pairSeen = {}, attendedIds = {};

  attendance.forEach(function (a) {
    var sid = str_(a.session_id).toUpperCase();
    var code = str_(a.participant_code).toUpperCase();
    if (!sessionById[sid]) {
      orphanSession.push(str_(a.attendance_id) + ' → class ' + str_(a.session_id));
    } else {
      attendedIds[sid] = (attendedIds[sid] || 0) + 1;
    }
    if (!people[code]) {
      orphanPerson.push(str_(a.attendance_id) + ' → participant ' + str_(a.participant_code));
    }
    var pair = sid + '|' + code;
    if (pairSeen[pair]) { duplicateAttendance.push(code + ' in ' + sid); }
    else { pairSeen[pair] = 1; }
  });

  // A class that finished with nobody checked in: either it did not happen, or
  // check-in was never opened. Both need a human to decide which.
  var emptyHeld = [], pastNotClosed = [];
  sessions.forEach(function (s) {
    if (str_(s.status) === 'Cancelled') { return; }
    var win = sessionWindow_(s);
    if (!win || win.end.getTime() >= Date.now()) { return; }
    var id = str_(s.session_id).toUpperCase();
    if (!attendedIds[id]) {
      emptyHeld.push(str_(s.session_id) + ' ' + str_(s.workshop) +
        ' ' + fmtStamp_(s.date).substring(0, 10));
    }
    if (str_(s.status) !== 'Closed') {
      pastNotClosed.push(str_(s.session_id) + ' still marked ' + (str_(s.status) || '(blank)'));
    }
  });

  // Stage 3's test windows and Stage 4's follow-up clock both hang off the
  // class flagged is_final_session. Zero or two of them breaks both.
  var finals = {};
  listValues_('workshop').forEach(function (w) { finals[w] = 0; });
  sessions.forEach(function (s) {
    if (str_(s.status) === 'Cancelled') { return; }
    if (!toBool_(s.is_final_session)) { return; }
    var w = str_(s.workshop).toUpperCase();
    finals[w] = (finals[w] || 0) + 1;
  });
  var badFinals = [];
  Object.keys(finals).forEach(function (w) {
    var hasAny = sessions.some(function (s) {
      return str_(s.workshop).toUpperCase() === w && str_(s.status) !== 'Cancelled';
    });
    if (!hasAny) { return; }                       // workshop not scheduled yet
    if (finals[w] === 0) { badFinals.push(w + ': no class flagged as the final one'); }
    if (finals[w] > 1) { badFinals.push(w + ': ' + finals[w] + ' classes flagged as final'); }
  });

  return [
    dqCheck_('dq_attendance_orphan_session', 'critical', orphanSession),
    dqCheck_('dq_attendance_orphan_person', 'critical', orphanPerson),
    dqCheck_('dq_final_session', 'critical', badFinals),
    dqCheck_('dq_attendance_duplicate', 'warning', duplicateAttendance),
    dqCheck_('dq_session_empty', 'warning', emptyHeld),
    dqCheck_('dq_session_past_open', 'warning', pastNotClosed)
  ];
}

/* ========================================================================== */
/* 4. TESTS                                                                   */
/* ========================================================================== */

function dqTests_() {
  var scores = readTable_(SHEET.SCORES).objects;
  var responses = readTable_(SHEET.RESPONSES).objects;
  var items = readTable_(SHEET.ITEMS).objects;
  var people = participantIndex_();

  var itemIds = {};
  items.forEach(function (i) { itemIds[str_(i.item_id).toUpperCase()] = 1; });

  var byPerson = {};
  scores.forEach(function (sc) {
    var key = str_(sc.participant_code).toUpperCase() + '|' + str_(sc.workshop).toUpperCase();
    byPerson[key] = byPerson[key] || {};
    byPerson[key][str_(sc.phase).toUpperCase()] = sc;
  });

  var preOnly = [], postOnly = [], orphanScore = [];
  Object.keys(byPerson).forEach(function (key) {
    var parts = key.split('|');
    var e = byPerson[key];
    if (!people[parts[0]]) { orphanScore.push(key); return; }
    if (e.PRE && !e.POST) { preOnly.push(parts[0] + ' ' + parts[1]); }
    if (e.POST && !e.PRE) { postOnly.push(parts[0] + ' ' + parts[1]); }
  });

  var orphanResponse = [], responseKeys = {};
  responses.forEach(function (r) {
    if (!itemIds[str_(r.item_id).toUpperCase()]) {
      orphanResponse.push(str_(r.response_id) + ' → question ' + str_(r.item_id));
    }
    responseKeys[str_(r.participant_code).toUpperCase() + '|' +
                 str_(r.workshop).toUpperCase() + '|' +
                 str_(r.phase).toUpperCase()] = 1;
  });

  // A score row with no answers behind it cannot be recalculated or checked.
  var scoreWithoutAnswers = scores.filter(function (sc) {
    var k = str_(sc.participant_code).toUpperCase() + '|' +
            str_(sc.workshop).toUpperCase() + '|' + str_(sc.phase).toUpperCase();
    return !responseKeys[k];
  }).map(function (sc) {
    return str_(sc.participant_code) + ' ' + str_(sc.workshop) + ' ' + str_(sc.phase);
  });

  // A workshop with no live questions cannot be tested at all.
  var emptyBank = listValues_('workshop').filter(function (w) {
    return activeItemsFor_(w).length === 0;
  });

  return [
    dqCheck_('dq_post_without_pre', 'critical', postOnly),
    dqCheck_('dq_response_orphan_item', 'critical', orphanResponse),
    dqCheck_('dq_score_orphan_person', 'critical', orphanScore),
    dqCheck_('dq_score_without_answers', 'warning', scoreWithoutAnswers),
    dqCheck_('dq_empty_item_bank', 'warning', emptyBank),
    dqCheck_('dq_pre_without_post', 'info', preOnly)
  ];
}

/* ========================================================================== */
/* 5. FEEDBACK, OUTPUTS AND FOLLOW-UP                                         */
/* ========================================================================== */

function dqStageFour_() {
  var people = participantIndex_();

  var fbSeen = {}, fbDuplicate = [];
  readTable_(SHEET.FEEDBACK).objects.forEach(function (f) {
    var k = str_(f.participant_code).toUpperCase() + '|' + str_(f.session_id).toUpperCase();
    if (fbSeen[k]) { fbDuplicate.push(k); } else { fbSeen[k] = 1; }
  });

  var fuSeen = {}, fuDuplicate = [], fuFailed = [];
  readTable_(SHEET.FOLLOWUP).objects.forEach(function (f) {
    var k = str_(f.participant_code).toUpperCase() + '|' + str_(f.workshop).toUpperCase();
    if (fuSeen[k]) { fuDuplicate.push(k); } else { fuSeen[k] = 1; }
    if (str_(f.invite_status) === 'Failed') {
      fuFailed.push(str_(f.followup_id) + ' ' + str_(f.participant_code));
    }
  });

  // This should be impossible while outputs_require_baseline is TRUE. If any
  // turn up, the rule was switched off at some point and those rows carry a
  // claim with nothing to compare it against.
  var resultNoBaseline = readTable_(SHEET.OUTPUTS).objects.filter(function (o) {
    return hasCurrentValue_(o) && !hasBaseline_(o);
  }).map(function (o) { return str_(o.output_id) + ' ' + str_(o.title); });

  var orphanOutput = readTable_(SHEET.OUTPUTS).objects.filter(function (o) {
    return !people[str_(o.participant_code).toUpperCase()];
  }).map(function (o) { return str_(o.output_id) + ' → ' + str_(o.participant_code); });

  return [
    dqCheck_('dq_result_without_baseline', 'critical', resultNoBaseline),
    dqCheck_('dq_feedback_duplicate', 'critical', fbDuplicate),
    dqCheck_('dq_followup_duplicate', 'critical', fuDuplicate),
    dqCheck_('dq_output_orphan_person', 'warning', orphanOutput),
    dqCheck_('dq_followup_failed', 'warning', fuFailed)
  ];
}

/* ========================================================================== */
/* 6. THE PRIVACY SWEEP                                                       */
/* ========================================================================== */

/**
 * Every free-text column in the system, and what it belongs to. Anything a
 * human can type into is listed here. If a later stage adds a free-text
 * column, add it to this list or the sweep will quietly stop covering it --
 * `run5.js` has a test that fails when one is forgotten.
 *
 * Four kinds of column are deliberately NOT swept:
 *   - provenance columns that hold a staff email by design
 *     (facilitator_email, created_by, updated_by, checked_in_by, uploaded_by)
 *   - the Labels, Lists and Config sheets, which are the system's own
 *     settings rather than anybody's data
 *   - the Participants sheet's name and email, which are what that sheet is
 *     for and which only an Admin can open
 *   - the AuditLog, which is the record of what happened. Sweeping it would
 *     flag the sweep's own findings and invite somebody to edit the log.
 */
function DQ_FREE_TEXT_() {
  return [
    { sheet: SHEET.PARTICIPANTS, id: 'participant_code',
      cols: ['unit', 'cadre_other', 'grade', 'department'] },
    { sheet: SHEET.DENOMINATOR, id: 'department', cols: ['department', 'cadre'] },
    { sheet: SHEET.SESSIONS, id: 'session_id', cols: ['venue'] },
    { sheet: SHEET.ITEMS, id: 'item_id', cols: ['item_text_bm', 'item_text_en', 'options_json'] },
    { sheet: SHEET.FEEDBACK, id: 'feedback_id', cols: ['most_useful', 'improve'] },
    { sheet: SHEET.OUTPUTS, id: 'output_id',
      cols: ['team_members', 'title', 'problem_statement', 'primary_metric',
             'baseline_period', 'measurement_period',
             // A link is swept too: a patient reference pasted into a query
             // string is still a patient reference in the database.
             'link'] },
    { sheet: SHEET.FOLLOWUP, id: 'followup_id', cols: ['uses', 'barriers'] }
  ];
}

/** A MyKad number: 6 digits, 2 digits, 4 digits, with or without dashes. */
function looksLikeIc_(text) {
  return /\b\d{6}[-\s]?\d{2}[-\s]?\d{4}\b/.test(text) || /\b\d{12}\b/.test(text);
}

/**
 * A possible patient identifier. This is a HEURISTIC and it will produce
 * false positives -- a long reference number in a metric description will
 * trip it. That is the right way round: a human glancing at a short list of
 * maybes costs minutes, and a patient identifier in a training database costs
 * a great deal more.
 */
function looksLikePatientRef_(text) {
  if (/\b(?:rn|mrn|no\.?\s*pendaftaran|patient\s*(?:id|no|number)|pesakit)\b[\s:#-]*\d{4,}/i.test(text)) {
    return true;
  }
  // A bare run of 8 or more digits that is not a date and not an IC.
  return /(?:^|[^\d])\d{8,11}(?:[^\d]|$)/.test(text) && !looksLikeIc_(text);
}

function dqPrivacy_() {
  var icHits = [], patientHits = [];
  DQ_FREE_TEXT_().forEach(function (def) {
    var t = readTable_(def.sheet);
    t.objects.forEach(function (row) {
      def.cols.forEach(function (col) {
        var value = str_(row[col]);
        if (!value) { return; }
        var where = def.sheet + ' ' + str_(row[def.id]) + ' / ' + col;
        if (looksLikeIc_(value)) { icHits.push(where); }
        else if (looksLikePatientRef_(value)) { patientHits.push(where); }
      });
    });
  });

  // The Participants sheet is the only place a name belongs. A name typed
  // into any other sheet is a leak of exactly the kind the pseudonymous code
  // exists to prevent, so check the obvious one: an @ sign outside Roles.
  var strayEmail = [];
  [SHEET.FEEDBACK, SHEET.FOLLOWUP, SHEET.OUTPUTS].forEach(function (name) {
    var t = readTable_(name);
    var textCols = t.headers.filter(function (h) {
      return h !== 'updated_by' && h !== 'checked_in_by';
    });
    t.objects.forEach(function (row) {
      textCols.forEach(function (col) {
        var v = str_(row[col]);
        if (v.indexOf('@') >= 0 && /@[a-z0-9.-]+\.[a-z]{2,}/i.test(v)) {
          strayEmail.push(name + ' ' + col);
        }
      });
    });
  });

  return [
    dqCheck_('dq_ic_number', 'critical', icHits),
    dqCheck_('dq_patient_ref', 'warning', patientHits),
    dqCheck_('dq_stray_email', 'warning', strayEmail)
  ];
}

/* ========================================================================== */
/* 7. THE WHOLE PANEL                                                         */
/* ========================================================================== */

/**
 * Every check, grouped, with a headline count per severity so an Admin can
 * tell at a glance whether this month's report can be trusted.
 */
function dataQuality_(ctx) {
  requireAdmin_(ctx);

  var groups = [
    { key: 'dqg_people',     checks: dqParticipants_() },
    { key: 'dqg_denominator', checks: dqDenominator_() },
    { key: 'dqg_sessions',   checks: dqSessions_() },
    { key: 'dqg_tests',      checks: dqTests_() },
    { key: 'dqg_stage4',     checks: dqStageFour_() },
    { key: 'dqg_privacy',    checks: dqPrivacy_() }
  ];

  // Two different units are counted here, and the panel keeps them apart.
  //   critical / warning / info  = how many FINDINGS there are (records at fault)
  //   *_checks                   = how many CHECKS produced those findings
  //   checks / clean             = how many checks ran, and how many found nothing
  // One warning check listing ten bad rows is 10 findings but 1 check. Showing
  // "18" beside "26 / 33 checks clean" with no unit reads as a contradiction,
  // so the panel prints both numbers.
  var totals = {
    critical: 0, warning: 0, info: 0,
    critical_checks: 0, warning_checks: 0, info_checks: 0,
    checks: 0, clean: 0
  };
  groups.forEach(function (g) {
    g.critical = 0; g.warning = 0; g.info = 0;
    g.checks.forEach(function (c) {
      totals.checks++;
      if (c.count === 0) { totals.clean++; return; }
      totals[c.severity] += c.count;
      totals[c.severity + '_checks']++;
      g[c.severity] += c.count;
    });
  });

  logAudit_('VIEW_DATA_QUALITY', '', '',
    { critical: totals.critical, warning: totals.warning });

  return {
    generated_at: fmtStamp_(new Date()),
    participants_total: readTable_(SHEET.PARTICIPANTS).objects.length,
    totals: totals,
    groups: groups
  };
}
