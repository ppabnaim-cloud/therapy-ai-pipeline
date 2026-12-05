/**
 * ============================================================================
 * Participants.gs  --  REGISTRATION, CONSENT AND PROFILE
 * HIO Training & Impact Evaluation System, HTPN Kajang (Stage 1)
 *
 * PRIVACY RULES BUILT INTO THIS FILE
 *  - No IC (MyKad) number is asked for or accepted. There is no column for one.
 *  - No patient data is asked for or accepted.
 *  - The email is ALWAYS taken from the signed-in Google account on the
 *    server. Whatever the browser sends is ignored, so nobody can register
 *    on someone else's behalf.
 *  - Every participant receives a pseudonymous code (HTPN-P-00001). From
 *    Stage 2 onwards, only that code is written to Attendance, TestResponses,
 *    Feedback, Outputs and FollowUp. Name and email exist only here.
 *  - Two separate consents are recorded with separate timestamps: one to take
 *    part in the training, one for de-identified research use. Declining the
 *    research consent does not block training.
 * ============================================================================
 */

/* ========================================================================== */
/* 1. LOOKING UP A PARTICIPANT                                                */
/* ========================================================================== */

function findParticipantByEmail_(email) {
  var e = String(email || '').toLowerCase().trim();
  if (!e) { return null; }
  var objs = readTable_(SHEET.PARTICIPANTS).objects;
  for (var i = 0; i < objs.length; i++) {
    if (String(objs[i].email).toLowerCase().trim() === e) { return objs[i]; }
  }
  return null;
}

function findParticipantByCode_(code) {
  var c = str_(code).toUpperCase();
  if (!c) { return null; }
  var objs = readTable_(SHEET.PARTICIPANTS).objects;
  for (var i = 0; i < objs.length; i++) {
    if (str_(objs[i].participant_code).toUpperCase() === c) { return objs[i]; }
  }
  return null;
}

/**
 * The next pseudonymous code, e.g. HTPN-P-00001.
 * MUST be called inside withLock_() so two simultaneous registrations cannot
 * be given the same number.
 */
function nextParticipantCode_() {
  var prefix = String(getConfig_('participant_code_prefix', 'HTPN-P-'));
  var digits = getConfigNum_('participant_code_digits', 5);
  return nextSequentialId_(SHEET.PARTICIPANTS, 'participant_code', prefix, digits);
}

/**
 * The version of a participant record that may be shown to the participant
 * themselves. Name and email are included because it is their own record.
 */
function ownView_(p) {
  if (!p) { return null; }
  return {
    participant_code      : str_(p.participant_code),
    full_name             : str_(p.full_name),
    email                 : str_(p.email),
    cadre                 : str_(p.cadre),
    cadre_other           : str_(p.cadre_other),
    grade                 : str_(p.grade),
    department            : str_(p.department),
    unit                  : str_(p.unit),
    years_in_service_band : str_(p.years_in_service_band),
    age_band              : str_(p.age_band),
    gender                : str_(p.gender),
    prior_ai_use          : str_(p.prior_ai_use),
    consent_training      : str_(p.consent_training),
    consent_research      : str_(p.consent_research),
    consent_timestamp     : p.consent_timestamp,
    registered_on         : p.registered_on,
    status                : str_(p.status) || 'Active'
  };
}

/* ========================================================================== */
/* 2. VALIDATING WHAT THE BROWSER SENT                                        */
/*    The browser checks the same things for a friendly experience, but the   */
/*    server never trusts it. This is the only check that counts.            */
/* ========================================================================== */

/**
 * Cleans and checks a registration / profile payload.
 * Returns { values: {...}, errors: { field: 'reason' } }.
 */
function validateProfilePayload_(payload, opts) {
  payload = payload || {};
  opts = opts || {};
  var errors = {};
  var v = {};

  // --- name ---------------------------------------------------------------
  v.full_name = str_(payload.full_name, 120);
  if (v.full_name.length < 3) { errors.full_name = 'Please give your full name.'; }
  // Anything that looks like a MyKad number is rejected outright.
  if (/\b\d{6}[- ]?\d{2}[- ]?\d{4}\b/.test(v.full_name) || /\b\d{12}\b/.test(v.full_name)) {
    errors.full_name = 'Do not enter an IC (MyKad) number. This system never stores one.';
  }

  // --- cadre --------------------------------------------------------------
  var cadres = listValues_('cadre');
  v.cadre = str_(payload.cadre, 60);
  if (!isOneOf_(v.cadre, cadres)) { errors.cadre = 'Choose a cadre from the list.'; }
  v.cadre_other = str_(payload.cadre_other, 80);
  if (v.cadre === 'Other (specify)' && v.cadre_other.length < 2) {
    errors.cadre_other = 'Please state your cadre.';
  }
  if (v.cadre !== 'Other (specify)') { v.cadre_other = ''; }

  // --- grade: free text, because MOH grade codes change ------------------
  v.grade = str_(payload.grade, 30).toUpperCase();
  if (v.grade.length < 2) { errors.grade = 'Please give your grade, e.g. UD 44.'; }

  // --- department and unit -----------------------------------------------
  var depts = listValues_('department');
  v.department = str_(payload.department, 80);
  if (!isOneOf_(v.department, depts)) { errors.department = 'Choose a department from the list.'; }
  v.unit = str_(payload.unit, 80);

  // --- demographic bands --------------------------------------------------
  v.years_in_service_band = str_(payload.years_in_service_band, 20);
  if (!isOneOf_(v.years_in_service_band, listValues_('years_band'))) {
    errors.years_in_service_band = 'Choose a service band.';
  }
  v.age_band = str_(payload.age_band, 20);
  if (!isOneOf_(v.age_band, listValues_('age_band'))) {
    errors.age_band = 'Choose an age band.';
  }
  v.gender = str_(payload.gender, 30);
  if (!isOneOf_(v.gender, listValues_('gender'))) {
    errors.gender = 'Choose an option.';
  }
  v.prior_ai_use = str_(payload.prior_ai_use, 20);
  if (!isOneOf_(v.prior_ai_use, listValues_('prior_ai_use'))) {
    errors.prior_ai_use = 'Choose an option.';
  }

  // --- consent ------------------------------------------------------------
  v.consent_training = toBool_(payload.consent_training);
  v.consent_research = toBool_(payload.consent_research);
  if (opts.requireTrainingConsent && !v.consent_training) {
    errors.consent_training = 'Consent to take part in the training is required.';
  }

  return { values: v, errors: errors };
}

/* ========================================================================== */
/* 3. REGISTRATION                                                            */
/* ========================================================================== */

/**
 * Registers the signed-in user.
 * Rejects: a second registration, an email outside the domain, a missing
 * training consent, or any invalid field.
 */
function registerParticipant_(ctx, payload) {
  requireAllowedDomain_(ctx.email);

  var checked = validateProfilePayload_(payload, { requireTrainingConsent: true });
  if (Object.keys(checked.errors).length) {
    if (checked.errors.consent_training) {
      throw new HtpnError_('E_CONSENT_REQUIRED', 'Training consent not given.');
    }
    return { ok: false, code: 'E_VALIDATION', fields: checked.errors };
  }
  var v = checked.values;

  return withLock_(function () {
    // Re-check inside the lock: two taps on a slow phone must not create two rows.
    if (findParticipantByEmail_(ctx.email)) {
      throw new HtpnError_('E_ALREADY_REGISTERED', 'This email is already registered.');
    }
    var now = new Date();
    var code = nextParticipantCode_();

    appendObject_(SHEET.PARTICIPANTS, {
      participant_code          : code,
      full_name                 : v.full_name,
      email                     : ctx.email,          // from the session, never the browser
      consent_research          : yesNo_(v.consent_research),
      consent_timestamp         : now,
      cadre                     : v.cadre,
      grade                     : v.grade,
      department                : v.department,
      unit                      : v.unit,
      years_in_service_band     : v.years_in_service_band,
      age_band                  : v.age_band,
      gender                    : v.gender,
      prior_ai_use              : v.prior_ai_use,
      registered_on             : now,
      consent_training          : yesNo_(v.consent_training),
      consent_training_timestamp: now,
      cadre_other               : v.cadre_other,
      status                    : 'Active',
      last_updated              : now,
      updated_by                : ctx.email
    });

    logAudit_('REGISTER', SHEET.PARTICIPANTS, code, {
      cadre: v.cadre, department: v.department,
      consent_training: yesNo_(v.consent_training),
      consent_research: yesNo_(v.consent_research)
    });

    return { ok: true, participant: ownView_(findParticipantByCode_(code)), role: ROLE.PARTICIPANT };
  });
}

/* ========================================================================== */
/* 4. PROFILE UPDATE (including withdrawing research consent)                 */
/* ========================================================================== */

/**
 * Updates the signed-in user's own record. The participant code, the email
 * and the training consent timestamp can never be changed here.
 * A change to the research consent is timestamped and audited, because that
 * is an ethics-relevant event.
 */
function updateOwnProfile_(ctx, payload) {
  var existing = findParticipantByEmail_(ctx.email);
  if (!existing) { throw new HtpnError_('E_NOT_REGISTERED', 'No record for this email.'); }

  var checked = validateProfilePayload_(payload, { requireTrainingConsent: false });
  if (Object.keys(checked.errors).length) {
    return { ok: false, code: 'E_VALIDATION', fields: checked.errors };
  }
  var v = checked.values;

  return withLock_(function () {
    var row = findParticipantByEmail_(ctx.email);          // re-read inside the lock
    if (!row) { throw new HtpnError_('E_NOT_REGISTERED', 'No record for this email.'); }

    var now = new Date();
    var wasResearch = str_(row.consent_research) === 'Yes';
    var nowResearch = v.consent_research;

    var patch = {
      full_name            : v.full_name,
      cadre                : v.cadre,
      cadre_other          : v.cadre_other,
      grade                : v.grade,
      department           : v.department,
      unit                 : v.unit,
      years_in_service_band: v.years_in_service_band,
      age_band             : v.age_band,
      gender               : v.gender,
      prior_ai_use         : v.prior_ai_use,
      last_updated         : now,
      updated_by           : ctx.email
    };

    if (wasResearch !== nowResearch) {
      patch.consent_research  = yesNo_(nowResearch);
      patch.consent_timestamp = now;
    }

    patchRow_(SHEET.PARTICIPANTS, row._row, patch);

    logAudit_('PROFILE_UPDATE', SHEET.PARTICIPANTS, str_(row.participant_code), {
      department: v.department, cadre: v.cadre
    });
    if (wasResearch !== nowResearch) {
      logAudit_(nowResearch ? 'CONSENT_RESEARCH_GIVEN' : 'CONSENT_RESEARCH_WITHDRAWN',
        SHEET.PARTICIPANTS, str_(row.participant_code),
        { from: yesNo_(wasResearch), to: yesNo_(nowResearch) });
    }

    return { ok: true, participant: ownView_(findParticipantByEmail_(ctx.email)) };
  });
}
