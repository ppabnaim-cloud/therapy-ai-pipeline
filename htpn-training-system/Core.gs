/**
 * ============================================================================
 * Core.gs  --  SHARED PLUMBING
 * HIO Training & Impact Evaluation System, HTPN Kajang (Stage 1)
 *
 * Everything in this file is used by every other file: how we open the
 * spreadsheet, how we read and write rows, how we lock, how we log, and how
 * we read the Config / Labels / Lists tables.
 *
 * MAINTAINER NOTES
 *  - A function name ending in an underscore (e.g. logAudit_) is PRIVATE.
 *    The browser can never call it. Only functions starting with "api" can be
 *    called from the browser (see Code.gs).
 *  - Never write to a sheet outside withLock_(). Thirty people submitting at
 *    the same time will otherwise overwrite each other.
 * ============================================================================
 */

/** The name of every tab (table) in the database spreadsheet. */
var SHEET = {
  PARTICIPANTS: 'Participants',
  DENOMINATOR : 'StaffDenominator',
  SESSIONS    : 'Sessions',
  ATTENDANCE  : 'Attendance',
  ITEMS       : 'TestItems',
  RESPONSES   : 'TestResponses',
  SCORES      : 'TestScores',
  FEEDBACK    : 'Feedback',
  OUTPUTS     : 'Outputs',
  FOLLOWUP    : 'FollowUp',
  ROLES       : 'Roles',
  LABELS      : 'Labels',
  AUDIT       : 'AuditLog',
  CONFIG      : 'Config',
  LISTS       : 'Lists'
};

/** The three roles, plus "Guest" for a signed-in person who has not registered. */
var ROLE = {
  ADMIN      : 'Admin',
  FACILITATOR: 'Facilitator',
  PARTICIPANT: 'Participant',
  GUEST      : 'Guest'
};

var PROP_DB_ID    = 'HTPN_SPREADSHEET_ID'; // remembers the Sheet id for triggers
var CACHE_SECONDS = 60;                    // how long Config/Labels/Lists are cached
var LOCK_WAIT_MS  = 30000;                 // how long a writer waits for the lock
var SETUP_VERSION = 'stage3-1.0.0';

/* ========================================================================== */
/* 1. GETTING AT THE SPREADSHEET                                              */
/* ========================================================================== */

/**
 * Returns the database spreadsheet.
 * Normally the script is bound to the Sheet (Extensions > Apps Script), so
 * SpreadsheetApp.getActive() works. Time-driven triggers in later stages have
 * no "active" spreadsheet, so we fall back to the id we saved during setup.
 */
function getDb_() {
  var ss = null;
  try { ss = SpreadsheetApp.getActive(); } catch (e) { ss = null; }
  if (ss) return ss;
  var id = PropertiesService.getScriptProperties().getProperty(PROP_DB_ID);
  if (!id) {
    throw new Error('No spreadsheet found. Open the Sheet, then run setupSystem() once.');
  }
  return SpreadsheetApp.openById(id);
}

/** Returns one tab, or throws a clear error telling you to run setup. */
function getSheet_(name) {
  var sh = getDb_().getSheetByName(name);
  if (!sh) {
    throw new Error('The sheet "' + name + '" is missing. Run: HIO Admin > Create or repair sheets.');
  }
  return sh;
}

/** True if the tab exists. Used by the system-status panel. */
function sheetExists_(name) {
  try { return !!getDb_().getSheetByName(name); } catch (e) { return false; }
}

/** The time zone used for every stored timestamp (Asia/Kuala_Lumpur). */
function getTz_() {
  try { return getDb_().getSpreadsheetTimeZone() || 'Asia/Kuala_Lumpur'; }
  catch (e) { return 'Asia/Kuala_Lumpur'; }
}

/* ========================================================================== */
/* 2. READING AND WRITING TABLES                                              */
/*    We always work by COLUMN NAME, never by column number, so inserting a   */
/*    column in the Sheet cannot break the code.                              */
/* ========================================================================== */

/** The header names of a tab, with trailing blanks removed. */
function headerRow_(sh) {
  var lastCol = sh.getLastColumn() || 1;
  var out = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(function (v) {
    return String(v).trim();
  });
  while (out.length && out[out.length - 1] === '') { out.pop(); }
  return out;
}

/**
 * Reads a whole tab.
 * Returns { headers: [...], objects: [ {col: value, ..., _row: 7}, ... ] }
 * "_row" is the real spreadsheet row number, needed when we update a record.
 */
function readTable_(name) {
  var sh = getSheet_(name);
  var headers = headerRow_(sh);
  var lastRow = sh.getLastRow();
  if (lastRow < 2 || headers.length === 0) {
    return { headers: headers, objects: [], sheet: sh };
  }
  var values = sh.getRange(2, 1, lastRow - 1, headers.length).getValues();
  var objects = [];
  for (var i = 0; i < values.length; i++) {
    if (values[i].join('') === '') { continue; }        // skip blank rows
    var o = { _row: i + 2 };
    for (var c = 0; c < headers.length; c++) { o[headers[c]] = values[i][c]; }
    objects.push(o);
  }
  return { headers: headers, objects: objects, sheet: sh };
}

/**
 * Appends one record, given as an object keyed by column name.
 * Columns not supplied are left blank. Always call inside withLock_().
 */
function appendObject_(name, obj) {
  var sh = getSheet_(name);
  var headers = headerRow_(sh);
  var row = headers.map(function (h) {
    return Object.prototype.hasOwnProperty.call(obj, h) ? obj[h] : '';
  });
  sh.appendRow(row);
  return sh.getLastRow();
}

/**
 * Updates only the named columns of one existing row.
 * Always call inside withLock_().
 */
function patchRow_(name, rowNumber, patch) {
  var sh = getSheet_(name);
  var headers = headerRow_(sh);
  var row = sh.getRange(rowNumber, 1, 1, headers.length).getValues()[0];
  Object.keys(patch).forEach(function (k) {
    var idx = headers.indexOf(k);
    if (idx === -1) { throw new Error('Column "' + k + '" does not exist in ' + name); }
    row[idx] = patch[k];
  });
  sh.getRange(rowNumber, 1, 1, headers.length).setValues([row]);
}

/**
 * Builds the next id of the form PREFIX00001 by looking at the highest number
 * already present in a column. Used for participant_code and, in later
 * stages, for session_id / attendance_id / response_id.
 * Always call inside withLock_() so two people cannot get the same number.
 */
function nextSequentialId_(sheetName, columnName, prefix, digits) {
  var t = readTable_(sheetName);
  var max = 0;
  t.objects.forEach(function (r) {
    var m = String(r[columnName] || '').match(/(\d+)\s*$/);
    if (m) {
      var n = parseInt(m[1], 10);
      if (n > max) { max = n; }
    }
  });
  var s = String(max + 1);
  while (s.length < digits) { s = '0' + s; }
  return prefix + s;
}

/* ========================================================================== */
/* 3. LOCKING  --  the single most important rule in this project             */
/* ========================================================================== */

/**
 * Runs fn() while holding the script lock, so only one write happens at a
 * time. Pattern:
 *
 *   return withLock_(function () {
 *       ... read, decide, write ...
 *       return something;
 *   });
 *
 * If the lock cannot be obtained we tell the user to retry rather than
 * writing a half-finished record.
 */
function withLock_(fn, waitMs) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(waitMs || LOCK_WAIT_MS)) {
    throw new HtpnError_('E_BUSY', 'Could not obtain the script lock.');
  }
  try {
    var result = fn();
    SpreadsheetApp.flush();   // force the write out before we let go of the lock
    return result;
  } finally {
    lock.releaseLock();
  }
}

/* ========================================================================== */
/* 4. WHO IS THE USER                                                         */
/* ========================================================================== */

/**
 * The signed-in person's email, lower-cased. Returns '' if Google cannot tell
 * us (that only happens outside the domain). We deliberately do NOT fall back
 * to the effective user, because with "Execute as: me" that would return the
 * owner and mis-identify everybody.
 */
function getActiveEmail_() {
  var e = '';
  try { e = Session.getActiveUser().getEmail() || ''; } catch (err) { e = ''; }
  return String(e).toLowerCase().trim();
}

/** The account that deployed the web app (always an Admin). */
function getOwnerEmail_() {
  try { return String(Session.getEffectiveUser().getEmail() || '').toLowerCase().trim(); }
  catch (e) { return ''; }
}

/** Only moh.gov.my accounts may register. The owner is always allowed. */
function isAllowedDomain_(email) {
  var e = String(email || '').toLowerCase().trim();
  if (!e) { return false; }
  if (e === getOwnerEmail_()) { return true; }
  var dom = '';
  try { dom = String(getConfig_('allowed_email_domain', 'moh.gov.my')).toLowerCase().trim(); }
  catch (err) { dom = 'moh.gov.my'; }
  if (!dom) { return true; }
  return e.length > dom.length && e.slice(-(dom.length + 1)) === '@' + dom;
}

/* ========================================================================== */
/* 5. AUDIT LOG  --  every write is recorded                                  */
/* ========================================================================== */

/**
 * Writes one line to AuditLog. Never throws: a failure to log must not stop
 * the clinician's submission, but it is written to the Apps Script log.
 *
 * action    short verb, e.g. REGISTER, PROFILE_UPDATE, ROLE_SAVE
 * sheetName which table changed
 * recordId  the key of the record (participant_code, session_id, ...)
 * details   free text or an object; objects are stored as JSON
 */
function logAudit_(action, sheetName, recordId, details) {
  try {
    var sh = getDb_().getSheetByName(SHEET.AUDIT);
    if (!sh) { return; }
    var who = getActiveEmail_() || ('system:' + getOwnerEmail_());
    var text = (typeof details === 'string') ? details : JSON.stringify(details || {});
    sh.appendRow([
      new Date(),
      who,
      String(action || ''),
      String(sheetName || ''),
      String(recordId || ''),
      String(text).substring(0, 4000)
    ]);
  } catch (e) {
    console.error('AuditLog write failed: ' + e);
  }
}

/* ========================================================================== */
/* 6. CONFIG, LABELS AND LISTS                                                */
/*    All three are cached for 60 seconds so a busy class does not re-read    */
/*    the same rows thirty times.                                             */
/* ========================================================================== */

function cacheGet_(key) {
  try {
    var raw = CacheService.getScriptCache().get('HTPN_' + key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

function cachePut_(key, obj) {
  try {
    CacheService.getScriptCache().put('HTPN_' + key, JSON.stringify(obj), CACHE_SECONDS);
  } catch (e) { /* cache is a nicety, never a requirement */ }
}

/** Call this after editing Config, Labels or Lists so changes appear at once. */
function cacheClear_() {
  try {
    CacheService.getScriptCache().removeAll(['HTPN_config', 'HTPN_labels', 'HTPN_lists']);
  } catch (e) { /* ignore */ }
}

/** Config as a plain {key: value} map. */
function getConfigAll_() {
  var cached = cacheGet_('config');
  if (cached) { return cached; }
  var out = {};
  var t = readTable_(SHEET.CONFIG);
  t.objects.forEach(function (r) {
    var k = String(r.key || '').trim();
    if (k) { out[k] = r.value; }
  });
  cachePut_('config', out);
  return out;
}

function getConfig_(key, fallback) {
  var v = getConfigAll_()[key];
  return (v === undefined || v === null || v === '') ? fallback : v;
}

function getConfigNum_(key, fallback) {
  var v = Number(getConfig_(key, fallback));
  return isNaN(v) ? fallback : v;
}

function getConfigBool_(key, fallback) {
  var v = String(getConfig_(key, fallback)).toLowerCase().trim();
  return v === 'true' || v === 'yes' || v === '1';
}

/**
 * Labels as {key: {bm: '...', en: '...'}}.
 * If the Labels sheet is missing (first run) we fall back to the built-in
 * defaults in Setup.gs so the screen is still readable.
 */
function getLabels_() {
  var cached = cacheGet_('labels');
  if (cached) { return cached; }
  var out = {};
  try {
    readTable_(SHEET.LABELS).objects.forEach(function (r) {
      var k = String(r.key || '').trim();
      if (k) { out[k] = { bm: String(r.bm || ''), en: String(r.en || '') }; }
    });
  } catch (e) {
    out = defaultLabelsAsMap_();
  }
  if (Object.keys(out).length === 0) { out = defaultLabelsAsMap_(); }
  cachePut_('labels', out);
  return out;
}

/**
 * Lists as {list_name: [{value, bm, en}, ...]}, active rows only, sorted.
 * These drive every dropdown in the web app AND the data validation in the
 * Sheet, so a new department can be added without touching the code.
 */
function getLists_() {
  var cached = cacheGet_('lists');
  if (cached) { return cached; }
  var out = {};
  try {
    readTable_(SHEET.LISTS).objects.forEach(function (r) {
      if (String(r.active).toLowerCase() === 'no') { return; }
      var n = String(r.list_name || '').trim();
      var v = String(r.value_code || '').trim();
      if (!n || !v) { return; }
      if (!out[n]) { out[n] = []; }
      out[n].push({
        value: v,
        bm   : String(r.label_bm || v),
        en   : String(r.label_en || v),
        sort : Number(r.sort_order) || 0
      });
    });
  } catch (e) {
    out = defaultListsAsMap_();
  }
  if (Object.keys(out).length === 0) { out = defaultListsAsMap_(); }
  Object.keys(out).forEach(function (k) {
    out[k].sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); });
  });
  cachePut_('lists', out);
  return out;
}

/** Just the stored values of one list, e.g. ['Specialist','Medical Officer',...]. */
function listValues_(name) {
  return (getLists_()[name] || []).map(function (x) { return x.value; });
}

/* ========================================================================== */
/* 7. THE ENVELOPE EVERY API FUNCTION RETURNS                                 */
/*    { ok: true, data: ... }  or  { ok: false, code: 'E_XXX', detail: '' }   */
/*    The browser turns the code into a bilingual message using the Labels    */
/*    key "err_E_XXX", so error text is translatable too.                     */
/* ========================================================================== */

/** An expected, explainable problem (not a bug). Carries a label code. */
function HtpnError_(code, detail) {
  this.name = 'HtpnError';
  this.code = code;
  this.message = detail || code;
}
HtpnError_.prototype = Object.create(Error.prototype);

function ok_(data) {
  return { ok: true, data: (data === undefined ? null : sanitise_(data)) };
}

function fail_(code, detail) {
  return { ok: false, code: code, detail: String(detail || '') };
}

/**
 * Wraps every api* function: identifies the user, resolves their role,
 * converts expected problems into {ok:false, code}, and logs real bugs.
 */
function apiCall_(name, handler) {
  try {
    var email = getActiveEmail_();
    if (!email) { return fail_('E_NOT_SIGNED_IN'); }
    var ctx = { email: email, role: resolveRole_(email) };
    return handler(ctx);
  } catch (err) {
    if (err && err.name === 'HtpnError') {
      return fail_(err.code, err.message);
    }
    console.error(name + ' failed: ' + (err && err.stack ? err.stack : err));
    logAudit_('ERROR', '', name, String(err && err.message ? err.message : err));
    return fail_('E_SERVER', String(err && err.message ? err.message : err));
  }
}

/* ========================================================================== */
/* 8. SMALL HELPERS                                                           */
/* ========================================================================== */

/** Trims, collapses runs of spaces and (optionally) truncates. */
function str_(v, max) {
  var s = (v === null || v === undefined) ? '' : String(v);
  s = s.replace(/\s+/g, ' ').trim();
  if (max && s.length > max) { s = s.substring(0, max); }
  return s;
}

function isOneOf_(v, arr) { return arr.indexOf(v) !== -1; }

function toBool_(v) {
  var s = String(v).toLowerCase().trim();
  return v === true || s === 'true' || s === 'yes' || s === '1';
}

function yesNo_(b) { return b ? 'Yes' : 'No'; }

/** Dates as text, e.g. 2026-12-05 14:30:00, in Malaysian time. */
function fmtStamp_(d) {
  if (!(d instanceof Date)) { return String(d || ''); }
  return Utilities.formatDate(d, getTz_(), 'yyyy-MM-dd HH:mm:ss');
}

/**
 * Makes a value safe to send to the browser: Date objects become readable
 * text, everything else is passed through. google.script.run cannot carry
 * raw Date objects reliably, so this runs on every reply.
 */
function sanitise_(value) {
  if (value instanceof Date) { return fmtStamp_(value); }
  if (Array.isArray(value)) { return value.map(sanitise_); }
  if (value && typeof value === 'object') {
    var o = {};
    Object.keys(value).forEach(function (k) { o[k] = sanitise_(value[k]); });
    return o;
  }
  return value;
}
