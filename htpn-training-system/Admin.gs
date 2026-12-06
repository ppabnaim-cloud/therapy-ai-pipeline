/**
 * ============================================================================
 * Admin.gs  --  THE ADMIN PANEL BEHIND THE SCENES
 * HIO Training & Impact Evaluation System, HTPN Kajang (Stage 1)
 *
 * Stage 1 gives Admins four things: roles, the participant list (the only
 * screen where names and emails appear), the audit log, and a system status
 * panel with the repair buttons. The Stage 5 management dashboard lives in
 * Dashboard.gs, and the data quality checks in DataQuality.gs.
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

/*
 * The Stage 1 data quality checks lived here. Stage 5 replaced them with the
 * full panel in DataQuality.gs, which keeps every one of them and adds the
 * denominator, attendance, test, Stage 4 and privacy checks. Nothing was
 * dropped; see `dqParticipants_()` for the original five.
 */

/** Re-applies the Sheet dropdowns after Lists has been edited. Admin only. */
function adminRefreshValidation_(ctx) {
  requireAdmin_(ctx);
  cacheClear_();
  var report = withLock_(function () { return applyValidation_(); });
  logAudit_('REFRESH_VALIDATION', '', '', report.join(' | '));
  return { report: report };
}
