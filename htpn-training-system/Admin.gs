/**
 * ============================================================================
 * Admin.gs  --  THE ADMIN PANEL BEHIND THE SCENES
 * HIO Training & Impact Evaluation System, HTPN Kajang (Stage 1)
 *
 * Stage 1 gives Admins four things: roles, the participant list (the only
 * screen where names and emails appear), the audit log, and a system status
 * panel with the repair buttons. The full management dashboard arrives in
 * Stage 5; the Stage 1 data quality checks here are the start of it.
 * ============================================================================
 */

/** Row counts and key settings. Admin only. */
function adminSystemStatus_(ctx) {
  requireAdmin_(ctx);
  var ss = getDb_();
  var sheets = SCHEMA_().map(function (def) {
    var sh = ss.getSheetByName(def.name);
    return {
      name   : def.name,
      exists : !!sh,
      rows   : sh ? Math.max(sh.getLastRow() - 1, 0) : 0,
      columns: sh ? headerRow_(sh).length : 0,
      note   : def.note || ''
    };
  });
  var cfg = getConfigAll_();
  return {
    spreadsheet_name: ss.getName(),
    spreadsheet_id  : ss.getId(),
    time_zone       : ss.getSpreadsheetTimeZone(),
    setup_version   : String(cfg.setup_version || '(not recorded)'),
    code_version    : SETUP_VERSION,
    owner_email     : getOwnerEmail_(),
    you             : ctx.email,
    your_role       : ctx.role,
    target_pct      : getConfigNum_('target_pct', 0.85),
    allowed_domain  : String(getConfig_('allowed_email_domain', 'moh.gov.my')),
    default_language: String(getConfig_('default_language', 'bm')),
    label_count     : Object.keys(getLabels_()).length,
    list_count      : Object.keys(getLists_()).length,
    sheets          : sheets
  };
}

/** The latest N audit entries, newest first. Admin only. */
function adminAuditTail_(ctx, limit) {
  requireAdmin_(ctx);
  var n = Math.min(Math.max(Number(limit) || 100, 1), 500);
  var sh = getSheet_(SHEET.AUDIT);
  var last = sh.getLastRow();
  if (last < 2) { return []; }
  var headers = headerRow_(sh);
  var first = Math.max(2, last - n + 1);
  var values = sh.getRange(first, 1, last - first + 1, headers.length).getValues();
  var out = values.map(function (r) {
    var o = {};
    headers.forEach(function (h, i) { o[h] = r[i]; });
    return o;
  });
  return out.reverse();
}

/**
 * The participant list. THIS IS THE ONLY PLACE names and emails are shown in
 * the web app, and only to an Admin. Every view is audited.
 */
function adminParticipants_(ctx, limit) {
  requireAdmin_(ctx);
  var n = Math.min(Math.max(Number(limit) || 200, 1), 2000);
  var objs = readTable_(SHEET.PARTICIPANTS).objects;
  var rows = objs.slice(Math.max(0, objs.length - n)).reverse().map(function (p) {
    return {
      participant_code: str_(p.participant_code),
      full_name       : str_(p.full_name),
      email           : str_(p.email),
      cadre           : str_(p.cadre) + (str_(p.cadre_other) ? ' (' + str_(p.cadre_other) + ')' : ''),
      grade           : str_(p.grade),
      department      : str_(p.department),
      unit            : str_(p.unit),
      prior_ai_use    : str_(p.prior_ai_use),
      consent_training: str_(p.consent_training),
      consent_research: str_(p.consent_research),
      registered_on   : p.registered_on,
      status          : str_(p.status) || 'Active'
    };
  });
  logAudit_('VIEW_PARTICIPANTS', SHEET.PARTICIPANTS, '', { rows_shown: rows.length });
  return { total: objs.length, rows: rows };
}

/**
 * Stage 1 data quality checks. Each check returns a short list of offending
 * records so an Admin can fix them before the next class.
 * Stage 5 adds: PRE without POST, sessions with no attendance, outputs
 * missing a baseline.
 */
function adminDataQuality_(ctx) {
  requireAdmin_(ctx);
  var objs = readTable_(SHEET.PARTICIPANTS).objects;
  var knownDepts = listValues_('department');

  var seen = {};
  var duplicates = [];
  var noTrainingConsent = [];
  var noDepartment = [];
  var cadreOtherBlank = [];
  var unknownDepartment = [];

  objs.forEach(function (p) {
    var email = String(p.email).toLowerCase().trim();
    var code = str_(p.participant_code);
    if (email) {
      if (seen[email]) { duplicates.push(code + ' / ' + email + ' (also ' + seen[email] + ')'); }
      else { seen[email] = code; }
    }
    if (str_(p.consent_training) !== 'Yes') { noTrainingConsent.push(code); }
    if (!str_(p.department)) { noDepartment.push(code); }
    else if (knownDepts.indexOf(str_(p.department)) === -1) {
      unknownDepartment.push(code + ' / ' + str_(p.department));
    }
    if (str_(p.cadre) === 'Other (specify)' && !str_(p.cadre_other)) {
      cadreOtherBlank.push(code);
    }
  });

  return {
    participants_total: objs.length,
    checks: [
      { key: 'dq_duplicate_emails',        items: duplicates },
      { key: 'dq_missing_training_consent', items: noTrainingConsent },
      { key: 'dq_missing_department',       items: noDepartment },
      { key: 'dq_unknown_department',       items: unknownDepartment },
      { key: 'dq_cadre_other_blank',        items: cadreOtherBlank }
    ]
  };
}

/** Re-applies the Sheet dropdowns after Lists has been edited. Admin only. */
function adminRefreshValidation_(ctx) {
  requireAdmin_(ctx);
  cacheClear_();
  var report = withLock_(function () { return applyValidation_(); });
  logAudit_('REFRESH_VALIDATION', '', '', report.join(' | '));
  return { report: report };
}
