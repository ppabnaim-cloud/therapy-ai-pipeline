/**
 * ============================================================================
 * Outputs.gs  --  THE REGISTER OF THINGS PARTICIPANTS BUILT, AND THEIR IMPACT
 * HIO Training & Impact Evaluation System, HTPN Kajang (Stage 4)
 *
 * WHY THIS FILE IS STRICTER THAN IT LOOKS
 *   This table is where the programme's impact claims come from. "The ward
 *   handover dashboard cut preparation time from 45 minutes to 12" is the
 *   sentence that ends up in a management report, a conference abstract and
 *   eventually the paper. If the 45 was written down months after the 12,
 *   from memory, it is not a baseline. It is a justification.
 *
 *   So the register enforces one rule above all others:
 *
 *       A CURRENT VALUE CANNOT BE RECORDED UNLESS A BASELINE VALUE, ITS
 *       MEASUREMENT PERIOD AND THE METRIC WERE RECORDED FIRST. ONCE A
 *       CURRENT VALUE EXISTS, THE BASELINE IS FROZEN.
 *
 *   This is the same principle as the frozen test question in Stage 3: the
 *   measurement is fixed before the result is known, and changing it
 *   afterwards is refused rather than merely discouraged. Somebody who
 *   genuinely got the baseline wrong retires the output and registers a new
 *   one, which leaves both versions visible.
 *
 *   Set outputs_require_baseline to FALSE in Config to turn the rule off.
 *   Doing so is a decision about the credibility of the evaluation, not a
 *   configuration tweak, and it is written to the audit log.
 *
 * WHO OWNS A ROW
 *   The participant who registered it. They may edit their own. A Facilitator
 *   sees all of them and may edit the governance fields (JPICT, KIK, MyIPO)
 *   and the status, because those are HIO's business rather than the
 *   author's. An Admin may edit anything that is not frozen.
 * ============================================================================
 */

function nextOutputId_() {
  return nextSequentialId_(SHEET.OUTPUTS, 'output_id',
    String(getConfig_('output_code_prefix', 'HTPN-O-')),
    getConfigNum_('output_code_digits', 4));
}

function findOutputById_(outputId) {
  var id = str_(outputId).toUpperCase();
  if (!id) { return null; }
  var objs = readTable_(SHEET.OUTPUTS).objects;
  for (var i = 0; i < objs.length; i++) {
    if (str_(objs[i].output_id).toUpperCase() === id) { return objs[i]; }
  }
  return null;
}

/** Is there a usable baseline on this row? All three parts, or none. */
function hasBaseline_(row) {
  return str_(row.primary_metric) !== '' &&
         String(row.baseline_value) !== '' &&
         str_(row.baseline_period) !== '';
}

/** Has a result been claimed against this row yet? */
function hasCurrentValue_(row) {
  return row && String(row.current_value) !== '' && row.current_value !== null;
}

function outputView_(row, canEdit) {
  return {
    output_id        : str_(row.output_id),
    participant_code : str_(row.participant_code),
    team_members     : str_(row.team_members),
    workshop         : str_(row.workshop),
    output_type      : str_(row.output_type),
    title            : str_(row.title),
    problem_statement: str_(row.problem_statement),
    link             : str_(row.link),
    department       : str_(row.department),
    status           : str_(row.status),
    date_deployed    : fmtStamp_(row.date_deployed).substring(0, 10),
    primary_metric   : str_(row.primary_metric),
    baseline_value   : String(row.baseline_value === undefined ? '' : row.baseline_value),
    baseline_period  : str_(row.baseline_period),
    current_value    : String(row.current_value === undefined ? '' : row.current_value),
    measurement_period: str_(row.measurement_period),
    jpict_status     : str_(row.jpict_status),
    kik_status       : str_(row.kik_status),
    myipo_status     : str_(row.myipo_status),
    last_updated     : fmtStamp_(row.last_updated),
    created_at       : fmtStamp_(row.created_at),
    updated_by       : str_(row.updated_by),
    // What the screen needs in order to grey the right boxes out.
    // has_baseline  : a measure, a value and a period were all recorded.
    // has_result    : a current value has been claimed against that baseline.
    // baseline_frozen: the same thing said from the baseline's point of view
    //                 -- once a result exists the baseline can no longer move.
    //                 Both names are kept because the screen reads better
    //                 with one and the dashboard with the other.
    has_baseline     : hasBaseline_(row),
    has_result       : hasCurrentValue_(row),
    baseline_frozen  : hasCurrentValue_(row),
    can_edit         : !!canEdit
  };
}

/** Everything this person is allowed to see. Participants see only their own. */
function listOutputs_(ctx) {
  var me = findParticipantByEmail_(ctx.email);
  var myCode = me ? str_(me.participant_code).toUpperCase() : '';
  var staff = isFacilitator_(ctx);

  var rows = readTable_(SHEET.OUTPUTS).objects
    .filter(function (r) {
      return staff || (myCode && str_(r.participant_code).toUpperCase() === myCode);
    })
    .map(function (r) {
      var mine = myCode && str_(r.participant_code).toUpperCase() === myCode;
      return outputView_(r, mine || isAdmin_(ctx) || staff);
    })
    .sort(function (a, b) { return a.output_id < b.output_id ? 1 : -1; });

  return {
    outputs: rows,
    is_staff: staff,
    my_code: me ? str_(me.participant_code) : '',
    require_baseline: getConfigBool_('outputs_require_baseline', true)
  };
}

function validateOutputPayload_(ctx, payload, existing) {
  var p = payload || {};
  var errors = {};
  var v = {};
  var requireBaseline = getConfigBool_('outputs_require_baseline', true);

  v.workshop = str_(p.workshop, 10).toUpperCase();
  if (!isOneOf_(v.workshop, listValues_('workshop'))) {
    errors.workshop = 'Choose a workshop from the list.';
  }

  v.output_type = str_(p.output_type, 40);
  if (!isOneOf_(v.output_type, listValues_('output_type'))) {
    errors.output_type = 'Choose what kind of thing this is.';
  }

  v.title = str_(p.title, 150);
  if (!v.title) { errors.title = 'Give it a name.'; }

  v.problem_statement = str_(p.problem_statement, 1000);
  if (!v.problem_statement) {
    errors.problem_statement = 'Say in one or two sentences what problem it solves.';
  }

  v.link = str_(p.link, 500);
  if (v.link && !/^https:\/\//i.test(v.link)) {
    errors.link = 'A link must begin with https://';
  }

  v.department = str_(p.department, 80);
  if (!isOneOf_(v.department, listValues_('department'))) {
    errors.department = 'Choose a department from the list.';
  }

  v.team_members = str_(p.team_members, 300);
  if (/\b\d{6}[- ]?\d{2}[- ]?\d{4}\b/.test(v.team_members) || /\b\d{12}\b/.test(v.team_members)) {
    errors.team_members = 'Do not enter an IC (MyKad) number. This system never stores one.';
  }

  v.status = str_(p.status, 40);
  if (!isOneOf_(v.status, listValues_('output_status'))) {
    errors.status = 'Choose a status from the list.';
  }

  v.date_deployed = str_(p.date_deployed, 20);
  if (v.date_deployed && !parseDateCell_(v.date_deployed)) {
    errors.date_deployed = 'Use the date box, or write the date as 2027-03-10.';
  }
  if ((v.status === 'Pilot' || v.status === 'In routine use') && !v.date_deployed) {
    errors.date_deployed = 'Give the date it went into use.';
  }

  ['jpict_status', 'kik_status', 'myipo_status'].forEach(function (k) {
    var raw = str_(p[k], 40) || 'Not applicable';
    if (!isOneOf_(raw, listValues_('gov_status'))) {
      errors[k] = 'Choose a status from the list.';
    } else {
      v[k] = raw;
    }
  });

  /* --- the measurement, and the rule that protects it ------------------- */

  v.primary_metric = str_(p.primary_metric, 150);
  v.baseline_value = numberOrBlank_(p.baseline_value);
  v.baseline_period = str_(p.baseline_period, 80);
  v.current_value = numberOrBlank_(p.current_value);
  v.measurement_period = str_(p.measurement_period, 80);

  // "Something was typed, but it was not a number" has to be told apart from
  // "the box was left empty" AND from "the caller did not send the field at
  // all". str_ turns null and undefined into '', which is what we want here:
  // a missing field is a blank one, not an error.
  if (str_(p.baseline_value) !== '' && v.baseline_value === '') {
    errors.baseline_value = 'The baseline must be a number.';
  }
  if (str_(p.current_value) !== '' && v.current_value === '') {
    errors.current_value = 'The current value must be a number.';
  }

  // A baseline is all three parts or none of them: a number with no metric
  // and no period cannot be interpreted by anybody later.
  var partsGiven = [v.primary_metric, str_(v.baseline_value), v.baseline_period]
    .filter(function (x) { return x !== ''; }).length;
  if (partsGiven > 0 && partsGiven < 3) {
    if (!v.primary_metric)  { errors.primary_metric = 'Name the measure, for example "minutes to prepare the handover".'; }
    if (v.baseline_value === '') { errors.baseline_value = 'Give the value before the change.'; }
    if (!v.baseline_period) { errors.baseline_period = 'Say over what period the baseline was measured.'; }
  }

  if (v.current_value !== '') {
    if (!v.measurement_period) {
      errors.measurement_period = 'Say over what period the current value was measured.';
    }
    if (requireBaseline && partsGiven < 3) {
      errors.current_value =
        'A current value cannot be recorded without a baseline. Record the ' +
        'metric, the value before the change and the period it covers first, ' +
        'then come back when you have a result to compare with it.';
    }
  }

  // Once a result exists the baseline is frozen. See the note at the top.
  if (existing && requireBaseline && hasCurrentValue_(existing)) {
    var moved = [];
    if (str_(existing.primary_metric) !== v.primary_metric) { moved.push('primary_metric'); }
    if (String(existing.baseline_value) !== String(v.baseline_value)) { moved.push('baseline_value'); }
    if (str_(existing.baseline_period) !== v.baseline_period) { moved.push('baseline_period'); }
    if (moved.length) {
      errors.baseline_frozen =
        'The baseline was fixed when the first result was recorded and can no ' +
        'longer be changed, because moving a baseline after the result is ' +
        'known is how impact gets manufactured. If the baseline is genuinely ' +
        'wrong, retire this entry and register a replacement. ' +
        '(Blocked changes: ' + moved.join(', ') + '.)';
    }
  }

  return { values: v, errors: errors };
}

/** A number, or '' if the box was left empty. Rejects text outright. */
function numberOrBlank_(raw) {
  var s = str_(raw).replace(/,/g, '');
  if (s === '') { return ''; }
  var n = Number(s);
  return isNaN(n) ? '' : n;
}

function requireOwnsOutput_(ctx, row) {
  if (isAdmin_(ctx) || isFacilitator_(ctx)) { return; }
  var me = findParticipantByEmail_(ctx.email);
  if (!me || str_(me.participant_code).toUpperCase() !== str_(row.participant_code).toUpperCase()) {
    throw new HtpnError_('E_FORBIDDEN', 'This entry belongs to somebody else.');
  }
}

function saveOutput_(ctx, payload) {
  var p = payload || {};
  var me = findParticipantByEmail_(ctx.email);
  var existing = p.output_id ? findOutputById_(p.output_id) : null;

  if (p.output_id && !existing) { throw new HtpnError_('E_NOT_FOUND', 'No such entry.'); }
  if (existing) {
    requireOwnsOutput_(ctx, existing);
  } else if (!me) {
    throw new HtpnError_('E_NOT_REGISTERED', 'Register before adding an output.');
  }

  var checked = validateOutputPayload_(ctx, p, existing);
  if (Object.keys(checked.errors).length) {
    return { ok: false, code: 'E_VALIDATION', fields: checked.errors };
  }

  return withLock_(function () {
    var fresh = p.output_id ? findOutputById_(p.output_id) : null;
    var again = validateOutputPayload_(ctx, p, fresh);
    if (Object.keys(again.errors).length) {
      return { ok: false, code: 'E_VALIDATION', fields: again.errors };
    }
    var v = again.values;
    var now = new Date();

    var row = {
      workshop: v.workshop, output_type: v.output_type, title: v.title,
      problem_statement: v.problem_statement, link: v.link,
      department: v.department, team_members: v.team_members,
      status: v.status, date_deployed: v.date_deployed,
      primary_metric: v.primary_metric,
      baseline_value: v.baseline_value, baseline_period: v.baseline_period,
      current_value: v.current_value, measurement_period: v.measurement_period,
      jpict_status: v.jpict_status, kik_status: v.kik_status,
      myipo_status: v.myipo_status,
      last_updated: now, updated_by: ctx.email
    };

    if (fresh) {
      // Record what actually changed, not just that something did: a later
      // reader of the audit log needs to see a number move.
      var changes = {};
      Object.keys(row).forEach(function (k) {
        if (k === 'last_updated' || k === 'updated_by') { return; }
        var before = (k === 'date_deployed')
          ? fmtStamp_(fresh[k]).substring(0, 10) : str_(fresh[k]);
        var after = String(row[k] === undefined ? '' : row[k]);
        if (String(before) !== after) { changes[k] = before + ' -> ' + after; }
      });
      patchRow_(SHEET.OUTPUTS, fresh._row, row);
      logAudit_('OUTPUT_UPDATE', SHEET.OUTPUTS, str_(fresh.output_id), changes);
      return { ok: true, output: outputView_(findOutputById_(fresh.output_id), true) };
    }

    var id = nextOutputId_();
    row.output_id = id;
    row.participant_code = str_(me.participant_code);
    row.created_at = now;
    appendObject_(SHEET.OUTPUTS, row);
    logAudit_('OUTPUT_CREATE', SHEET.OUTPUTS, id,
      { workshop: v.workshop, type: v.output_type, title: v.title });
    return { ok: true, output: outputView_(findOutputById_(id), true) };
  });
}

/* ========================================================================== */
/* THE IMPACT SUMMARY                                                         */
/* ========================================================================== */

/**
 * The figures a monthly management report needs.
 *
 * Note what is counted and what is not. "with_baseline" counts entries that
 * fixed a measure before claiming anything. "with_result" counts those that
 * then recorded one. The gap between the two is the honest state of the
 * programme's impact evidence, and it is usually wider than anybody expects.
 */
function outputsSummary_(ctx) {
  requireFacilitator_(ctx);
  var rows = readTable_(SHEET.OUTPUTS).objects;

  var byType = {}, byStatus = {}, byDepartment = {};
  var withBaseline = 0, withResult = 0;
  var improved = 0, worsened = 0, unchanged = 0;

  rows.forEach(function (r) {
    var type = str_(r.output_type) || 'Other';
    var status = str_(r.status) || 'Prototype';
    var dept = str_(r.department) || 'Unknown';
    byType[type] = (byType[type] || 0) + 1;
    byStatus[status] = (byStatus[status] || 0) + 1;
    byDepartment[dept] = (byDepartment[dept] || 0) + 1;

    if (hasBaseline_(r)) { withBaseline++; }
    if (hasCurrentValue_(r) && hasBaseline_(r)) {
      withResult++;
      var b = Number(r.baseline_value), c = Number(r.current_value);
      // Deliberately NOT reported as "improvement": whether up is better
      // depends entirely on the metric, and the system does not know that.
      if (c > b) { improved++; } else if (c < b) { worsened++; } else { unchanged++; }
    }
  });

  return {
    total: rows.length,
    by_type: byType,
    by_status: byStatus,
    by_department: byDepartment,
    with_baseline: withBaseline,
    with_result: withResult,
    value_went_up: improved,
    value_went_down: worsened,
    value_unchanged: unchanged,
    in_routine_use: byStatus['In routine use'] || 0,
    require_baseline: getConfigBool_('outputs_require_baseline', true)
  };
}
