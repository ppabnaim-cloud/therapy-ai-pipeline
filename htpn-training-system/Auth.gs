/**
 * ============================================================================
 * Auth.gs  --  WHO IS ALLOWED TO DO WHAT
 * HIO Training & Impact Evaluation System, HTPN Kajang (Stage 1)
 *
 * There are three roles plus one implicit one:
 *   Admin        full access, including names and emails
 *   Facilitator  may run sessions and check people in (Stage 2)
 *   Participant  sees only their own records
 *   Guest        signed in with a moh.gov.my account but not yet registered
 *
 * How a role is decided, in order:
 *   1. the account that deployed the web app is always Admin
 *      (this is the lock-out protection: it cannot be removed from the Sheet)
 *   2. any email listed in Config > admin_bootstrap_email
 *   3. the highest active role in the Roles sheet
 *   4. anyone with a row in Participants is a Participant
 *   5. otherwise Guest
 * ============================================================================
 */

/** Rank used when someone appears more than once in Roles. */
function roleRank_(role) {
  if (role === ROLE.ADMIN) { return 3; }
  if (role === ROLE.FACILITATOR) { return 2; }
  if (role === ROLE.PARTICIPANT) { return 1; }
  return 0;
}

/** Works out one person's role. See the order above. */
function resolveRole_(email) {
  var e = String(email || '').toLowerCase().trim();
  if (!e) { return ROLE.GUEST; }

  // 1. the deploying account
  if (e === getOwnerEmail_()) { return ROLE.ADMIN; }

  // 2. the emergency admin list in Config
  var boot = String(getConfig_('admin_bootstrap_email', '') || '').toLowerCase();
  if (boot) {
    var bootList = boot.split(',').map(function (x) { return x.trim(); });
    if (bootList.indexOf(e) !== -1) { return ROLE.ADMIN; }
  }

  // 3. the Roles sheet, taking the highest active grant
  var best = ROLE.GUEST;
  try {
    readTable_(SHEET.ROLES).objects.forEach(function (r) {
      if (String(r.email).toLowerCase().trim() !== e) { return; }
      if (String(r.active).toLowerCase() === 'no') { return; }
      var role = str_(r.role);
      if (roleRank_(role) > roleRank_(best)) { best = role; }
    });
  } catch (err) { /* Roles sheet missing: setup has not run yet */ }
  if (best !== ROLE.GUEST) { return best; }

  // 4. registered staff are Participants without needing a Roles row
  try {
    if (findParticipantByEmail_(e)) { return ROLE.PARTICIPANT; }
  } catch (err2) { /* Participants sheet missing */ }

  return ROLE.GUEST;
}

function isAdmin_(ctx) { return ctx && ctx.role === ROLE.ADMIN; }

function isFacilitator_(ctx) {
  return ctx && (ctx.role === ROLE.ADMIN || ctx.role === ROLE.FACILITATOR);
}

/** Throws a translatable E_FORBIDDEN unless the caller is an Admin. */
function requireAdmin_(ctx) {
  if (!isAdmin_(ctx)) {
    throw new HtpnError_('E_FORBIDDEN', 'Admin role required.');
  }
}

/** Throws unless the caller is an Admin or a Facilitator. Used from Stage 2. */
function requireFacilitator_(ctx) {
  if (!isFacilitator_(ctx)) {
    throw new HtpnError_('E_FORBIDDEN', 'Facilitator role required.');
  }
}

/** Throws unless the caller is inside the permitted email domain. */
function requireAllowedDomain_(email) {
  if (!isAllowedDomain_(email)) {
    throw new HtpnError_('E_DOMAIN', 'Email outside the permitted domain.');
  }
}

/* ========================================================================== */
/* ROLE MAINTENANCE (used by the Admin panel)                                 */
/* ========================================================================== */

/** Every row of the Roles sheet, newest first. Admin only. */
function listRoles_() {
  return readTable_(SHEET.ROLES).objects.map(function (r) {
    return {
      email    : str_(r.email),
      role     : str_(r.role),
      full_name: str_(r.full_name),
      active   : str_(r.active) || 'Yes',
      added_on : r.added_on,
      added_by : str_(r.added_by),
      notes    : str_(r.notes)
    };
  }).reverse();
}

/**
 * Adds a role, or updates the existing row for that email.
 * Guard rails: the deploying account can never be demoted or deactivated.
 */
function saveRole_(ctx, payload) {
  requireAdmin_(ctx);
  var email = String(payload && payload.email || '').toLowerCase().trim();
  var role  = str_(payload && payload.role);
  var name  = str_(payload && payload.full_name, 120);
  var notes = str_(payload && payload.notes, 200);
  var active = (payload && payload.active === false) ? 'No' : 'Yes';

  if (!email || email.indexOf('@') === -1) {
    throw new HtpnError_('E_VALIDATION', 'A valid email is required.');
  }
  requireAllowedDomain_(email);
  if (!isOneOf_(role, [ROLE.ADMIN, ROLE.FACILITATOR, ROLE.PARTICIPANT])) {
    throw new HtpnError_('E_VALIDATION', 'Role must be Admin, Facilitator or Participant.');
  }
  if (email === getOwnerEmail_() && (role !== ROLE.ADMIN || active === 'No')) {
    throw new HtpnError_('E_FORBIDDEN', 'The system owner must stay an active Admin.');
  }

  return withLock_(function () {
    var t = readTable_(SHEET.ROLES);
    for (var i = 0; i < t.objects.length; i++) {
      if (String(t.objects[i].email).toLowerCase().trim() === email) {
        var before = { role: str_(t.objects[i].role), active: str_(t.objects[i].active) };
        patchRow_(SHEET.ROLES, t.objects[i]._row, {
          role: role, full_name: name, active: active, notes: notes
        });
        logAudit_('ROLE_UPDATE', SHEET.ROLES, email,
          { from: before, to: { role: role, active: active } });
        return { email: email, role: role, active: active, created: false };
      }
    }
    appendObject_(SHEET.ROLES, {
      email: email, role: role, full_name: name, active: active,
      added_on: new Date(), added_by: ctx.email, notes: notes
    });
    logAudit_('ROLE_ADD', SHEET.ROLES, email, { role: role, active: active });
    return { email: email, role: role, active: active, created: true };
  });
}
