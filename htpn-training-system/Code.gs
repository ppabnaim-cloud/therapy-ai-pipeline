/**
 * ============================================================================
 *  HIO TRAINING & IMPACT EVALUATION SYSTEM
 *  Healthcare Intelligence Office (HIO)
 *  Hospital Tengku Permaisuri Norashikin (HTPN), Kajang
 *  Ministry of Health Malaysia
 *
 *  FILE: Code.gs  --  WEB APP ENTRY POINT, SHEET MENU, AND THE PUBLIC API
 *
 *  STAGE 1 OF 6. What works in this stage:
 *    - one-click creation of every sheet, header, dropdown and seed row
 *    - bilingual interface (Bahasa Melayu / English) driven by the Labels sheet
 *    - Roles: Admin, Facilitator, Participant
 *    - participant self-registration with TWO separate consent tick boxes
 *    - pseudonymous participant codes (HTPN-P-00001)
 *    - My Profile, including withdrawing research consent
 *    - Admin panel: roles, participant list, audit log, system status,
 *      Stage 1 data quality checks
 *    - AuditLog entry for every write, LockService around every write
 *
 *  THE FILES, IN THE ORDER A NEW MAINTAINER SHOULD READ THEM
 *    Code.gs          this file: the doors in and out
 *    Core.gs          plumbing: locks, audit, config, labels, lists
 *    Setup.gs         the database definition and the one-click setup
 *    Auth.gs          who is allowed to do what
 *    Participants.gs  registration, consent, profile
 *    Admin.gs         roles, audit viewer, system status, data quality
 *    Index.html       the single page the browser loads
 *    Styles.html      the look, designed for a phone first
 *    ClientJs.html    the behaviour inside the browser
 *
 *  THREE RULES FOR ANYONE WHO EDITS THIS SYSTEM
 *    1. No patient data. No IC (MyKad) numbers. Ever.
 *    2. Only functions whose name starts with "api" may be called from the
 *       browser. Functions ending in "_" are private to the server.
 *    3. Every write goes through withLock_() and calls logAudit_().
 * ============================================================================
 */

/* ========================================================================== */
/* 1. THE WEB APP                                                             */
/* ========================================================================== */

/**
 * Serves the single page. Called by Google when a user opens the web app URL.
 * We push the first batch of data (labels, lists, the user's own record) into
 * the page itself, so the app is usable on the first paint instead of waiting
 * for a second round trip on a hospital wifi connection.
 */
function doGet(e) {
  var boot;
  var deeplink = readDeepLink_(e);
  try {
    boot = getBootstrap_();
    boot.deeplink = deeplink;
  } catch (err) {
    console.error('doGet bootstrap failed: ' + (err && err.stack ? err.stack : err));
    boot = {
      ok: false, code: 'E_SERVER', detail: String(err && err.message ? err.message : err),
      email: '', role: ROLE.GUEST, participant: null,
      labels: defaultLabelsAsMap_(), lists: defaultListsAsMap_(), config: {},
      deeplink: deeplink
    };
  }
  var tpl = HtmlService.createTemplateFromFile('Index');
  // The JSON is written straight into a <script> block, so any "</" inside a
  // translated label (for example in a note an Admin typed) must be escaped or
  // the browser would treat it as the end of the script.
  tpl.bootJson = JSON.stringify(boot).replace(/<\//g, '<\\/');
  return tpl.evaluate()
    .setTitle('HIO Training & Impact Evaluation System — HTPN')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0')
    .setFaviconUrl('https://ssl.gstatic.com/docs/script/images/favicon.ico');
}

/**
 * Reads the parameters a scanned QR code carries:
 *   ...exec?p=checkin&s=HTPN-S-00001&c=482917
 * Anything unexpected is ignored, so a mistyped link cannot break the page.
 */
function readDeepLink_(e) {
  var p = (e && e.parameter) ? e.parameter : {};
  if (String(p.p || '') !== 'checkin') { return null; }
  var sid = String(p.s || '').trim().toUpperCase().substring(0, 40);
  var code = String(p.c || '').replace(/\D/g, '').substring(0, 6);
  if (!sid) { return null; }
  return { page: 'checkin', session_id: sid, code: code };
}

/** Lets one HTML file pull in another (used for Styles and ClientJs). */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * Everything the browser needs on start-up:
 *   who you are, your role, your own participant record (if any),
 *   all labels, all dropdown lists, and the public settings.
 * If the database has not been set up yet we say so, and tell the browser
 * whether this user is allowed to press the setup button.
 */
function getBootstrap_() {
  var email = getActiveEmail_();
  var status = checkSetup_();

  if (!status.ok) {
    var isOwner = !!email && email === getOwnerEmail_();
    return {
      ok: false, code: 'E_SETUP',
      detail: 'Missing sheets: ' + status.missing.join(', '),
      email: email, role: isOwner ? ROLE.ADMIN : ROLE.GUEST,
      participant: null, missing_sheets: status.missing, can_setup: isOwner,
      labels: defaultLabelsAsMap_(), lists: defaultListsAsMap_(),
      config: { default_language: 'bm' }
    };
  }

  var role = resolveRole_(email);
  var participant = email ? findParticipantByEmail_(email) : null;

  return sanitise_({
    ok: true,
    email      : email,
    role       : role,
    domain_ok  : isAllowedDomain_(email),
    participant: ownView_(participant),
    can_facilitate: (role === ROLE.ADMIN || role === ROLE.FACILITATOR),
    labels     : getLabels_(),
    lists      : getLists_(),
    config     : {
      default_language : String(getConfig_('default_language', 'bm')),
      organisation_name: String(getConfig_('organisation_name', '')),
      unit_name        : String(getConfig_('unit_name', '')),
      support_email    : String(getConfig_('support_email', '')),
      target_pct       : getConfigNum_('target_pct', 0.85),
      allowed_domain   : String(getConfig_('allowed_email_domain', 'moh.gov.my')),
      app_version      : SETUP_VERSION
    }
  });
}

/* ========================================================================== */
/* 2. THE PUBLIC API                                                          */
/*    These are the ONLY functions the browser may call. Each one returns     */
/*    { ok: true, data: ... } or { ok: false, code: 'E_XXX' }.                */
/* ========================================================================== */

/** Re-reads everything. Used after registering and by the Refresh button. */
function apiBootstrap() {
  try {
    return ok_(getBootstrap_());
  } catch (err) {
    console.error('apiBootstrap failed: ' + (err && err.stack ? err.stack : err));
    return fail_('E_SERVER', String(err && err.message ? err.message : err));
  }
}

/** Registers the signed-in user. See Participants.gs. */
function apiRegister(payload) {
  return apiCall_('apiRegister', function (ctx) {
    var res = registerParticipant_(ctx, payload);
    if (res.ok === false) { return fail_(res.code, JSON.stringify(res.fields || {})); }
    return ok_(res);
  });
}

/** Updates the signed-in user's own record. See Participants.gs. */
function apiUpdateProfile(payload) {
  return apiCall_('apiUpdateProfile', function (ctx) {
    var res = updateOwnProfile_(ctx, payload);
    if (res.ok === false) { return fail_(res.code, JSON.stringify(res.fields || {})); }
    return ok_(res);
  });
}

/* --- Stage 2: classes, check-in and the facilitator view ------------------ */

/** Classes open for check-in right now. Any registered participant may ask. */
function apiOpenSessions() {
  return apiCall_('apiOpenSessions', function (ctx) {
    return ok_({ sessions: openSessionsNow_(Date.now()), server_now: fmtStamp_(new Date()) });
  });
}

/** A participant checking in, by QR scan or by typing the 6-digit code. */
function apiCheckIn(payload) {
  return apiCall_('apiCheckIn', function (ctx) {
    payload = payload || {};
    return ok_(checkInSelf_(ctx, payload.session_id, payload.code));
  });
}

/** The participant's own attendance history. */
function apiMyAttendance() {
  return apiCall_('apiMyAttendance', function (ctx) {
    return ok_({ attendance: myAttendance_(ctx) });
  });
}

/** The classes this facilitator may manage (all of them, for an Admin). */
function apiSessionsList() {
  return apiCall_('apiSessionsList', function (ctx) {
    return ok_({ sessions: listSessionsFor_(ctx), me: ctx.email, is_admin: isAdmin_(ctx) });
  });
}

/** Creates a class, or saves changes to one. */
function apiSessionSave(payload) {
  return apiCall_('apiSessionSave', function (ctx) {
    payload = payload || {};
    var res = payload.session_id ? updateSession_(ctx, payload) : createSession_(ctx, payload);
    if (res.ok === false) { return fail_(res.code, JSON.stringify(res.fields || {})); }
    return ok_(res);
  });
}

/** Everything the running check-in screen needs, in one call. */
function apiSessionLive(sessionId) {
  return apiCall_('apiSessionLive', function (ctx) {
    return ok_(facilitatorLive_(ctx, sessionId));
  });
}

/** The facilitator checking somebody in by hand. */
function apiCheckInManual(payload) {
  return apiCall_('apiCheckInManual', function (ctx) {
    payload = payload || {};
    return ok_(checkInManual_(ctx, payload.session_id, payload.participant_code));
  });
}

/** Removing an attendance record that should not be there. */
function apiUndoCheckIn(attendanceId) {
  return apiCall_('apiUndoCheckIn', function (ctx) {
    return ok_(undoCheckIn_(ctx, attendanceId));
  });
}

/** The class register as CSV text, which the browser then saves to a file. */
function apiClassListCsv(sessionId) {
  return apiCall_('apiClassListCsv', function (ctx) {
    return ok_(classListCsv_(ctx, sessionId));
  });
}

/* --- Stage 3: the pre-test and the post-test ------------------------------- */

/** Which tests this participant can sit, and when each opens. */
function apiMyTests() {
  return apiCall_('apiMyTests', function (ctx) {
    return ok_(myTests_(ctx));
  });
}

/**
 * The questions themselves. The server refuses unless the test is open for
 * this person, so the paper cannot be read early by calling this directly.
 */
function apiTestPaper(payload) {
  return apiCall_('apiTestPaper', function (ctx) {
    payload = payload || {};
    return ok_(testPaper_(ctx, payload.workshop, payload.phase));
  });
}

/** A completed paper. Scored and written inside one lock. */
function apiSubmitTest(payload) {
  return apiCall_('apiSubmitTest', function (ctx) {
    payload = payload || {};
    return ok_(submitTest_(ctx, payload.workshop, payload.phase, payload.answers));
  });
}

/** The participant's own scores, subject to the show_test_score setting. */
function apiMyResults() {
  return apiCall_('apiMyResults', function (ctx) {
    return ok_(myResults_(ctx));
  });
}

/** How many people have sat each test for a workshop. Facilitator and Admin. */
function apiTestProgress(workshop) {
  return apiCall_('apiTestProgress', function (ctx) {
    var w = str_(workshop);
    return ok_(w ? { progress: [testProgressFor_(ctx, w)] } : testProgressAll_(ctx));
  });
}

/* --- Stage 4: feedback, outputs and the 90-day follow-up ------------------- */

/** The classes this person attended, and whether they have commented. */
function apiMyFeedback() {
  return apiCall_('apiMyFeedback', function (ctx) {
    return ok_(myFeedbackList_(ctx));
  });
}

function apiSubmitFeedback(payload) {
  return apiCall_('apiSubmitFeedback', function (ctx) {
    var res = submitFeedback_(ctx, payload || {});
    if (res.ok === false) { return fail_(res.code, JSON.stringify(res.fields || {})); }
    return ok_(res);
  });
}

/**
 * The feedback summary for one class. A Facilitator gets the averages and
 * unattributed comments; only an Admin sees who wrote what.
 */
function apiFeedbackForSession(sessionId) {
  return apiCall_('apiFeedbackForSession', function (ctx) {
    return ok_(feedbackForSession_(ctx, sessionId));
  });
}

/** The output register: your own, or all of them if you are staff. */
function apiOutputs() {
  return apiCall_('apiOutputs', function (ctx) {
    return ok_(listOutputs_(ctx));
  });
}

function apiOutputSave(payload) {
  return apiCall_('apiOutputSave', function (ctx) {
    var res = saveOutput_(ctx, payload || {});
    if (res.ok === false) { return fail_(res.code, JSON.stringify(res.fields || {})); }
    return ok_(res);
  });
}

function apiOutputsSummary() {
  return apiCall_('apiOutputsSummary', function (ctx) {
    return ok_(outputsSummary_(ctx));
  });
}

/** Which 90-day surveys this person can answer. */
function apiMyFollowUps() {
  return apiCall_('apiMyFollowUps', function (ctx) {
    return ok_(myFollowUps_(ctx));
  });
}

function apiSubmitFollowUp(payload) {
  return apiCall_('apiSubmitFollowUp', function (ctx) {
    var res = submitFollowUp_(ctx, payload || {});
    if (res.ok === false) { return fail_(res.code, JSON.stringify(res.fields || {})); }
    return ok_(res);
  });
}

function apiFollowUpSummary() {
  return apiCall_('apiFollowUpSummary', function (ctx) {
    return ok_(followUpSummary_(ctx));
  });
}

/* --- Admin only ----------------------------------------------------------- */

/** The item bank for one workshop. */
function apiItemBank(workshop) {
  return apiCall_('apiItemBank', function (ctx) {
    return ok_(itemBankFor_(ctx, workshop));
  });
}

/** Creates a question, or saves changes to one. */
function apiItemSave(payload) {
  return apiCall_('apiItemSave', function (ctx) {
    var res = saveItem_(ctx, payload || {});
    if (res.ok === false) { return fail_(res.code, JSON.stringify(res.fields || {})); }
    return ok_(res);
  });
}


function apiAdminRoles() {
  return apiCall_('apiAdminRoles', function (ctx) {
    requireAdmin_(ctx);
    return ok_({ roles: listRoles_(), role_options: listValues_('role') });
  });
}

function apiAdminSaveRole(payload) {
  return apiCall_('apiAdminSaveRole', function (ctx) {
    return ok_(saveRole_(ctx, payload));
  });
}

function apiAdminParticipants(limit) {
  return apiCall_('apiAdminParticipants', function (ctx) {
    return ok_(adminParticipants_(ctx, limit));
  });
}

function apiAdminAudit(limit) {
  return apiCall_('apiAdminAudit', function (ctx) {
    return ok_({ entries: adminAuditTail_(ctx, limit) });
  });
}

function apiAdminSystemStatus() {
  return apiCall_('apiAdminSystemStatus', function (ctx) {
    return ok_(adminSystemStatus_(ctx));
  });
}

/* ---------- Stage 5: the dashboard and the data quality panel ------------ */

/** Every figure the management dashboard shows, in one call. Admin only. */
function apiAdminDashboard() {
  return apiCall_('apiAdminDashboard', function (ctx) {
    return ok_(dashboard_(ctx));
  });
}

/** The HR headcount sheet, with its age and its problems. Admin only. */
function apiAdminDenominator() {
  return apiCall_('apiAdminDenominator', function (ctx) {
    return ok_(denominatorView_(ctx));
  });
}

/** Every data quality check. Admin only, and the look is audited. */
function apiAdminDataQuality() {
  return apiCall_('apiAdminDataQuality', function (ctx) {
    return ok_(dataQuality_(ctx));
  });
}

function apiAdminRunSetup() {
  return apiCall_('apiAdminRunSetup', function (ctx) {
    // Special case: during the very first run the Roles sheet may not exist,
    // so resolveRole_ cannot see a grant. Only the deploying account is
    // allowed through in that situation.
    if (!isAdmin_(ctx) && ctx.email !== getOwnerEmail_()) {
      throw new HtpnError_('E_FORBIDDEN', 'Admin role required.');
    }
    var report = setupSystem();
    logAudit_('SETUP_FROM_WEBAPP', '', '', report.join(' | '));
    return ok_({ report: report, bootstrap: getBootstrap_() });
  });
}

function apiAdminRefreshValidation() {
  return apiCall_('apiAdminRefreshValidation', function (ctx) {
    return ok_(adminRefreshValidation_(ctx));
  });
}

/* ========================================================================== */
/* 3. THE MENU INSIDE THE GOOGLE SHEET                                        */
/*    Open the Sheet and you will see an "HIO Admin" menu.                    */
/* ========================================================================== */

function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('HIO Admin')
      .addItem('1. Create or repair sheets', 'menuSetup_')
      .addItem('2. Refresh lists and validation', 'menuRefreshValidation_')
      .addSeparator()
      .addItem('Show the web app address', 'menuShowUrl_')
      .addItem('Show my role', 'menuShowRole_')
      .addSeparator()
      .addSubMenu(
        SpreadsheetApp.getUi().createMenu('Test data (not for live use)')
          .addItem('Add five demo participants', 'seedDemoParticipants')
          .addItem('Delete all demo participants', 'deleteDemoParticipants')
          .addSeparator()
          .addItem('Add the starter question bank (drafts)', 'seedStarterItems')
      )
      .addSeparator()
      .addItem('Stamp this month\'s HR headcount', 'stampDenominatorUpload')
      .addSeparator()
      .addSubMenu(
        SpreadsheetApp.getUi().createMenu('90-day follow-up')
          .addItem('Run the follow-up check now', 'menuRunFollowUpSweep_')
          .addItem('Install the daily check', 'installFollowUpTrigger')
          .addItem('Stop the daily check', 'removeFollowUpTrigger')
      )
      .addToUi();
  } catch (e) {
    console.error('onOpen failed: ' + e);
  }
}

function menuSetup_() {
  var report = setupSystem();
  SpreadsheetApp.getUi().alert('Setup complete\n\n' + report.join('\n'));
}

function menuRefreshValidation_() {
  cacheClear_();
  var report = withLock_(function () { return applyValidation_(); });
  logAudit_('REFRESH_VALIDATION', '', '', report.join(' | '));
  SpreadsheetApp.getUi().alert('Lists and validation refreshed\n\n' + report.join('\n'));
}

function menuShowUrl_() {
  var url = '';
  try { url = ScriptApp.getService().getUrl() || ''; } catch (e) { url = ''; }
  SpreadsheetApp.getUi().alert(
    url
      ? 'Web app address:\n\n' + url + '\n\nShare this link with staff.'
      : 'The web app has not been deployed yet.\n\nIn the Apps Script editor: Deploy > New deployment > Web app.'
  );
}

function menuShowRole_() {
  var email = getActiveEmail_() || getOwnerEmail_();
  SpreadsheetApp.getUi().alert('You are signed in as:\n' + email + '\n\nYour role: ' + resolveRole_(email));
}
