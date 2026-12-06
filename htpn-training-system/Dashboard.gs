/**
 * ============================================================================
 * Dashboard.gs  --  THE MANAGEMENT DASHBOARD
 * HIO Training & Impact Evaluation System, HTPN Kajang (Stage 5)
 *
 * This file produces the numbers that go into the monthly report and, later,
 * into the paper. Everything here is read-only: it calculates, it never
 * writes. If a figure on screen looks wrong, the fault is in the data, and
 * the Data Quality panel is the place to find it.
 *
 * THREE THINGS TO UNDERSTAND BEFORE YOU QUOTE ANY NUMBER FROM THIS SCREEN
 *
 * 1. "Trained" is a DEFINITION, not a fact. Registering for the programme,
 *    turning up to one class, and finishing a whole workshop are three very
 *    different achievements, and the 85% figure changes substantially
 *    depending on which one you count. The definition lives in Config
 *    (`target_definition`) and the dashboard prints it beside the number
 *    every single time. Never quote the percentage without it.
 *
 * 2. The denominator comes from HR, the numerator from this system. The two
 *    name departments independently, so a department spelled one way in
 *    StaffDenominator and another way in Participants produces a department
 *    with staff and no trainees sitting next to one with trainees and no
 *    staff. The dashboard shows those mismatches rather than hiding them,
 *    and the Data Quality panel lists them by name.
 *
 * 3. Pre/post gain is calculated on PAIRED participants only -- people who
 *    sat both tests. Anyone who sat one and not the other is excluded from
 *    the gain, counted in the funnel, and reported as a separate number,
 *    because a gain calculated across two different groups of people is not
 *    a gain.
 * ============================================================================
 */

/* ========================================================================== */
/* 1. THE DENOMINATOR                                                         */
/* ========================================================================== */

/**
 * The HR headcount, summed three ways, plus how old it is.
 *
 * StaffDenominator holds one row per department-and-cadre combination. If HR
 * send a fresh file every month and it is pasted over the old one, this is
 * simply the current establishment. If somebody appends instead of replacing,
 * the totals double -- which is why `as_of_dates` returns every distinct date
 * found and the Data Quality panel complains when there is more than one.
 */
function denominatorTotals_() {
  var rows = readTable_(SHEET.DENOMINATOR).objects;
  var byDepartment = {}, byCadre = {};
  var total = 0;
  var dates = {};
  var badRows = 0;

  rows.forEach(function (r) {
    var n = Number(r.headcount);
    if (isNaN(n) || n < 0) { badRows++; return; }
    var dept = str_(r.department) || '(blank)';
    var cadre = str_(r.cadre) || '(blank)';
    byDepartment[dept] = (byDepartment[dept] || 0) + n;
    byCadre[cadre] = (byCadre[cadre] || 0) + n;
    total += n;
    var d = parseDateCell_(r.as_of_date);
    if (d) { dates[d.y + '-' + pad2_(d.m) + '-' + pad2_(d.d)] = 1; }
  });

  var dateList = Object.keys(dates).sort();
  var newest = dateList.length ? dateList[dateList.length - 1] : '';
  var ageDays = null;
  if (newest) {
    var parts = newest.split('-');
    var when = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    ageDays = Math.floor((Date.now() - when.getTime()) / 86400000);
  }

  return {
    rows: rows.length,
    total: total,
    by_department: byDepartment,
    by_cadre: byCadre,
    as_of_dates: dateList,
    as_of: newest,
    age_days: ageDays,
    stale: ageDays !== null && ageDays > getConfigNum_('denominator_stale_days', 45),
    stale_after_days: getConfigNum_('denominator_stale_days', 45),
    unreadable_rows: badRows
  };
}

/** Two digits, for building a yyyy-mm-dd string without a formatter. */
function pad2_(n) { return (Number(n) < 10 ? '0' : '') + Number(n); }

/* ========================================================================== */
/* 2. WHO COUNTS AS TRAINED                                                   */
/* ========================================================================== */

/**
 * The set of participant codes that count as trained, under whichever
 * definition is in force.
 *
 *   registered          every participant row that is not Withdrawn
 *   attended_any        checked in to at least one class (the default)
 *   completed_workshop  checked in to the class flagged is_final_session of
 *                       at least one workshop -- the strictest of the three,
 *                       and the one closest to what "trained" means in plain
 *                       English
 *
 * Returns { set: {CODE: true}, count, definition }.
 */
function trainedSet_() {
  var definition = str_(getConfig_('target_definition', 'attended_any')) || 'attended_any';
  if (!isOneOf_(definition, listValues_('target_definition'))) {
    definition = 'attended_any';
  }

  var active = {};
  readTable_(SHEET.PARTICIPANTS).objects.forEach(function (p) {
    if (str_(p.status) === 'Withdrawn') { return; }
    active[str_(p.participant_code).toUpperCase()] = true;
  });

  if (definition === 'registered') {
    return { set: active, count: Object.keys(active).length, definition: definition };
  }

  // Which classes count. For completed_workshop, only the final class of each
  // workshop; for attended_any, every class that was not cancelled.
  var sessions = readTable_(SHEET.SESSIONS).objects.filter(function (s) {
    return str_(s.status) !== 'Cancelled';
  });
  var counts = {};
  sessions.forEach(function (s) {
    if (definition === 'completed_workshop' && !toBool_(s.is_final_session)) { return; }
    counts[str_(s.session_id).toUpperCase()] = true;
  });

  var set = {};
  readTable_(SHEET.ATTENDANCE).objects.forEach(function (a) {
    var code = str_(a.participant_code).toUpperCase();
    if (!counts[str_(a.session_id).toUpperCase()]) { return; }
    if (!active[code]) { return; }       // withdrawn, or an orphan attendance row
    set[code] = true;
  });

  return { set: set, count: Object.keys(set).length, definition: definition };
}

/** Department and cadre of every active participant, keyed by code. */
function participantIndex_() {
  var byCode = {};
  readTable_(SHEET.PARTICIPANTS).objects.forEach(function (p) {
    byCode[str_(p.participant_code).toUpperCase()] = {
      department: str_(p.department) || '(blank)',
      cadre: str_(p.cadre) || '(blank)',
      status: str_(p.status) || 'Active',
      consent_research: str_(p.consent_research)
    };
  });
  return byCode;
}

/* ========================================================================== */
/* 3. COVERAGE AGAINST THE 85% TARGET                                         */
/* ========================================================================== */

/**
 * Builds one "meter list" row per group: the name, how many were trained, the
 * headcount, the percentage, and whether the group exists on both sides.
 *
 * `trainedBy` and `headcountBy` are plain {name: number} maps. A name present
 * in one and absent from the other is NOT dropped: it is returned with the
 * missing side marked, because a department that HR has never heard of is
 * exactly the thing somebody needs to see.
 */
function coverageRows_(trainedBy, headcountBy, targetPct) {
  var names = {};
  Object.keys(trainedBy).forEach(function (k) { names[k] = 1; });
  Object.keys(headcountBy).forEach(function (k) { names[k] = 1; });

  var rows = Object.keys(names).map(function (name) {
    var trained = trainedBy[name] || 0;
    var head = headcountBy[name] || 0;
    var pct = head > 0 ? Math.round((trained / head) * 1000) / 10 : null;
    return {
      name: name,
      trained: trained,
      headcount: head,
      pct: pct,
      meets_target: pct !== null && pct >= targetPct * 100,
      // Three states worth telling apart on screen:
      no_headcount: head === 0,                 // trainees but no HR headcount
      no_trainees: head > 0 && trained === 0,   // staff but nobody trained
      over_headcount: head > 0 && trained > head // more trained than exist
    };
  });

  // Worst coverage first: a dashboard should open on the problem, not on the
  // best-performing department. Groups with no headcount go last, since their
  // percentage is unknowable rather than bad.
  rows.sort(function (a, b) {
    if (a.no_headcount !== b.no_headcount) { return a.no_headcount ? 1 : -1; }
    if (a.pct === b.pct) { return b.headcount - a.headcount; }
    return (a.pct === null ? 999 : a.pct) - (b.pct === null ? 999 : b.pct);
  });
  return rows;
}

/** Count trained people into {groupName: n} using one field of the index. */
function groupTrained_(trained, index, field) {
  var out = {};
  Object.keys(trained.set).forEach(function (code) {
    var p = index[code];
    if (!p) { return; }
    var key = p[field] || '(blank)';
    out[key] = (out[key] || 0) + 1;
  });
  return out;
}

/* ========================================================================== */
/* 4. THE TRAINING FUNNEL                                                     */
/* ========================================================================== */

/**
 * How far the cohort got, stage by stage. Each stage counts DISTINCT people,
 * never rows, and every stage is a subset of "registered" -- so the numbers
 * can only go down, which is what makes a funnel readable.
 *
 * "Paired" is the stage that matters for the research: people with both a
 * pre-test and a post-test for the same workshop. It is usually the narrowest
 * part of the funnel and it is the denominator of every gain figure.
 */
function funnelCounts_() {
  var index = participantIndex_();
  var registered = {};
  Object.keys(index).forEach(function (c) {
    if (index[c].status !== 'Withdrawn') { registered[c] = 1; }
  });

  var attended = {};
  var liveSessions = {};
  readTable_(SHEET.SESSIONS).objects.forEach(function (s) {
    if (str_(s.status) !== 'Cancelled') { liveSessions[str_(s.session_id).toUpperCase()] = 1; }
  });
  readTable_(SHEET.ATTENDANCE).objects.forEach(function (a) {
    var c = str_(a.participant_code).toUpperCase();
    if (registered[c] && liveSessions[str_(a.session_id).toUpperCase()]) { attended[c] = 1; }
  });

  var pre = {}, post = {}, paired = {};
  readTable_(SHEET.SCORES).objects.forEach(function (sc) {
    var c = str_(sc.participant_code).toUpperCase();
    if (!registered[c]) { return; }
    var w = str_(sc.workshop).toUpperCase();
    if (str_(sc.phase).toUpperCase() === 'PRE') { pre[c] = (pre[c] || {}); pre[c][w] = 1; }
    if (str_(sc.phase).toUpperCase() === 'POST') { post[c] = (post[c] || {}); post[c][w] = 1; }
  });
  Object.keys(pre).forEach(function (c) {
    if (!post[c]) { return; }
    var both = Object.keys(pre[c]).filter(function (w) { return post[c][w]; });
    if (both.length) { paired[c] = 1; }
  });

  var gaveFeedback = {};
  readTable_(SHEET.FEEDBACK).objects.forEach(function (f) {
    var c = str_(f.participant_code).toUpperCase();
    if (registered[c]) { gaveFeedback[c] = 1; }
  });

  var builtOutput = {};
  readTable_(SHEET.OUTPUTS).objects.forEach(function (o) {
    var c = str_(o.participant_code).toUpperCase();
    if (registered[c]) { builtOutput[c] = 1; }
  });

  var answeredFollowUp = {};
  readTable_(SHEET.FOLLOWUP).objects.forEach(function (f) {
    if (!str_(f.submitted_at)) { return; }
    var c = str_(f.participant_code).toUpperCase();
    if (registered[c]) { answeredFollowUp[c] = 1; }
  });

  var n = function (o) { return Object.keys(o).length; };
  var base = n(registered);
  function stage(key, count) {
    return {
      key: key,
      count: count,
      pct_of_registered: base > 0 ? Math.round((count / base) * 1000) / 10 : null
    };
  }
  return {
    registered: base,
    stages: [
      stage('funnel_registered', base),
      stage('funnel_attended', n(attended)),
      stage('funnel_pretest', n(pre)),
      stage('funnel_posttest', n(post)),
      stage('funnel_paired', n(paired)),
      stage('funnel_feedback', n(gaveFeedback)),
      stage('funnel_output', n(builtOutput)),
      stage('funnel_followup', n(answeredFollowUp))
    ]
  };
}

/* ========================================================================== */
/* 5. PRE / POST GAIN, ON PAIRED PARTICIPANTS ONLY                            */
/* ========================================================================== */

/** Mean of an array, to one decimal place, or null if the array is empty. */
function mean1_(values) {
  if (!values.length) { return null; }
  var total = 0;
  for (var i = 0; i < values.length; i++) { total += values[i]; }
  return Math.round((total / values.length) * 10) / 10;
}

/**
 * For one workshop: the mean pre score, the mean post score and the change,
 * for each of the four constructs, calculated across the people who sat BOTH.
 *
 * The four measures are not on one scale -- knowledge is a percentage, the
 * other three are means on a 1-5 Likert scale -- so they are returned with
 * their scale named and the screen plots them separately. Putting a
 * percentage and a 1-5 mean on one axis would be meaningless.
 */
function gainForWorkshop_(workshop) {
  var w = str_(workshop).toUpperCase();
  var byCode = {};
  readTable_(SHEET.SCORES).objects.forEach(function (sc) {
    if (str_(sc.workshop).toUpperCase() !== w) { return; }
    var code = str_(sc.participant_code).toUpperCase();
    var phase = str_(sc.phase).toUpperCase();
    if (phase !== 'PRE' && phase !== 'POST') { return; }
    byCode[code] = byCode[code] || {};
    byCode[code][phase] = sc;
  });

  var fields = [
    { key: 'knowledge_score_pct', label: 'gain_knowledge', scale: 'pct', max: 100 },
    { key: 'literacy_mean',       label: 'gain_literacy',  scale: 'likert',
      max: getConfigNum_('likert_points', 5) },
    { key: 'attitude_mean',       label: 'gain_attitude',  scale: 'likert',
      max: getConfigNum_('likert_points', 5) },
    { key: 'selfefficacy_mean',   label: 'gain_selfefficacy', scale: 'likert',
      max: getConfigNum_('likert_points', 5) }
  ];

  var pairedCodes = Object.keys(byCode).filter(function (c) {
    return byCode[c].PRE && byCode[c].POST;
  });

  var measures = fields.map(function (f) {
    var pre = [], post = [], diffs = [];
    pairedCodes.forEach(function (c) {
      var a = Number(byCode[c].PRE[f.key]);
      var b = Number(byCode[c].POST[f.key]);
      if (isNaN(a) || isNaN(b) || String(byCode[c].PRE[f.key]) === '' ||
          String(byCode[c].POST[f.key]) === '') { return; }
      pre.push(a); post.push(b); diffs.push(b - a);
    });
    var improved = diffs.filter(function (d) { return d > 0; }).length;
    return {
      key: f.key,
      label: f.label,
      scale: f.scale,
      max: f.max,
      n: diffs.length,
      pre: mean1_(pre),
      post: mean1_(post),
      change: diffs.length ? Math.round(mean1_(diffs) * 10) / 10 : null,
      improved: improved,
      unchanged: diffs.filter(function (d) { return d === 0; }).length,
      worsened: diffs.filter(function (d) { return d < 0; }).length
    };
  });

  var minN = getConfigNum_('dashboard_min_paired', 5);
  return {
    workshop: w,
    paired: pairedCodes.length,
    pre_only: Object.keys(byCode).filter(function (c) {
      return byCode[c].PRE && !byCode[c].POST; }).length,
    post_only: Object.keys(byCode).filter(function (c) {
      return byCode[c].POST && !byCode[c].PRE; }).length,
    measures: measures,
    // Shown on screen as a warning, not used to hide the figures: hiding a
    // number people can see in the Sheet anyway only breeds workarounds.
    too_few: pairedCodes.length < minN,
    min_paired: minN
  };
}

/* ========================================================================== */
/* 6. THE WHOLE DASHBOARD, IN ONE CALL                                        */
/* ========================================================================== */

/**
 * Everything the dashboard screen needs. One call, because eight separate
 * calls would each re-read the same sheets and the Apps Script quota is not
 * generous.
 */
function dashboard_(ctx) {
  requireAdmin_(ctx);

  var targetPct = getConfigNum_('target_pct', 0.85);
  var den = denominatorTotals_();
  var trained = trainedSet_();
  var index = participantIndex_();

  var overallPct = den.total > 0
    ? Math.round((trained.count / den.total) * 1000) / 10 : null;
  var shortfall = den.total > 0
    ? Math.max(0, Math.ceil(den.total * targetPct) - trained.count) : null;

  var attendance = readTable_(SHEET.ATTENDANCE).objects;
  var sessions = readTable_(SHEET.SESSIONS).objects;
  var heldCount = 0;
  sessions.forEach(function (s) {
    var win = sessionWindow_(s);
    if (str_(s.status) === 'Cancelled') { return; }
    if (win && win.end.getTime() < Date.now()) { heldCount++; }
  });

  return {
    generated_at: fmtStamp_(new Date()),

    target: {
      definition: trained.definition,
      target_pct: Math.round(targetPct * 1000) / 10,
      trained: trained.count,
      denominator: den.total,
      pct: overallPct,
      shortfall: shortfall,
      meets_target: overallPct !== null && overallPct >= targetPct * 100
    },

    denominator: {
      rows: den.rows,
      as_of: den.as_of,
      age_days: den.age_days,
      stale: den.stale,
      stale_after_days: den.stale_after_days,
      multiple_dates: den.as_of_dates.length > 1,
      as_of_dates: den.as_of_dates,
      unreadable_rows: den.unreadable_rows,
      missing: den.total === 0
    },

    by_department: coverageRows_(
      groupTrained_(trained, index, 'department'), den.by_department, targetPct),
    by_cadre: coverageRows_(
      groupTrained_(trained, index, 'cadre'), den.by_cadre, targetPct),

    funnel: funnelCounts_(),

    gains: listValues_('workshop').map(function (w) { return gainForWorkshop_(w); }),

    activity: {
      sessions_total: sessions.length,
      sessions_held: heldCount,
      attendance_rows: attendance.length,
      participants: Object.keys(index).length,
      withdrawn: Object.keys(index).filter(function (c) {
        return index[c].status === 'Withdrawn'; }).length,
      research_consent: Object.keys(index).filter(function (c) {
        return index[c].consent_research === 'Yes'; }).length
    }
  };
}

/* ========================================================================== */
/* 7. THE HR HEADCOUNT SHEET                                                  */
/* ========================================================================== */

/**
 * What the Admin sees on the Denominator tab: the current headcount, where it
 * came from, and whether it can be trusted.
 *
 * The monthly HR file is PASTED INTO THE SHEET, not uploaded through this
 * screen. That is deliberate. An HR establishment file arrives as a
 * spreadsheet of twenty to forty rows; pasting it into a sheet takes seconds
 * and is something any clerk can do, while a row-at-a-time web form would
 * take twenty minutes a month and invite typing errors. The app's job is to
 * check what was pasted, not to re-implement paste.
 */
function denominatorView_(ctx) {
  requireAdmin_(ctx);
  var den = denominatorTotals_();
  var rows = readTable_(SHEET.DENOMINATOR).objects.map(function (r) {
    return {
      department: str_(r.department),
      cadre: str_(r.cadre),
      headcount: Number(r.headcount) || 0,
      as_of_date: fmtStamp_(r.as_of_date).substring(0, 10),
      uploaded_by: str_(r.uploaded_by),
      uploaded_at: fmtStamp_(r.uploaded_at)
    };
  }).sort(function (a, b) {
    if (a.department === b.department) { return a.cadre < b.cadre ? -1 : 1; }
    return a.department < b.department ? -1 : 1;
  });

  var unstamped = rows.filter(function (r) { return !r.uploaded_by; }).length;

  return {
    rows: rows,
    total: den.total,
    as_of: den.as_of,
    as_of_dates: den.as_of_dates,
    age_days: den.age_days,
    stale: den.stale,
    stale_after_days: den.stale_after_days,
    unreadable_rows: den.unreadable_rows,
    unstamped: unstamped,
    by_department: den.by_department
  };
}

/**
 * Fills in who pasted this month's headcount and when, for any row that does
 * not say. Run from the Sheet menu straight after pasting. It never changes a
 * headcount, a department or a date -- only the provenance columns, and only
 * where they are empty, so re-running it cannot rewrite history.
 */
function stampDenominatorUpload() {
  var email = getActiveEmail_();
  var result = withLock_(function () {
    var t = readTable_(SHEET.DENOMINATOR);
    var now = new Date();
    var stamped = 0;
    t.objects.forEach(function (r) {
      if (str_(r.uploaded_by)) { return; }
      patchRow_(SHEET.DENOMINATOR, r._row, { uploaded_by: email, uploaded_at: now });
      stamped++;
    });
    return { stamped: stamped, rows: t.objects.length };
  });
  logAudit_('DENOMINATOR_STAMP', SHEET.DENOMINATOR, '', result);
  toast_('Stamped ' + result.stamped + ' of ' + result.rows +
         ' headcount row(s) with your email and the time.');
  return result;
}
