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
  try {
    boot = getBootstrap_();
  } catch (err) {
    console.error('doGet bootstrap failed: ' + (err && err.stack ? err.stack : err));
    boot = {
      ok: false, code: 'E_SERVER', detail: String(err && err.message ? err.message : err),
      email: '', role: ROLE.GUEST, participant: null,
      labels: defaultLabelsAsMap_(), lists: defaultListsAsMap_(), config: {}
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

/* --- Admin only ----------------------------------------------------------- */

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

function apiAdminDataQuality() {
  return apiCall_('apiAdminDataQuality', function (ctx) {
    return ok_(adminDataQuality_(ctx));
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
