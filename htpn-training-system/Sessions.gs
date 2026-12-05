/**
 * ============================================================================
 * Sessions.gs  --  CLASSES, ROTATING QR CHECK-IN, AND THE FACILITATOR VIEW
 * HIO Training & Impact Evaluation System, HTPN Kajang (Stage 2)
 *
 * HOW THE CHECK-IN WORKS, IN PLAIN LANGUAGE
 *   When a class is created, the system gives it a long secret that is stored
 *   once in the Sessions sheet (column checkin_token) and is never shown to
 *   anybody. The facilitator's screen asks the server for the current code.
 *   The server works that code out from the secret and the clock:
 *
 *       code = first 6 digits of HMAC-SHA256(secret, session_id + window)
 *       window = how many 60-second periods have passed since 1 Jan 1970
 *
 *   Because the window changes every 60 seconds, the code changes every 60
 *   seconds. A photograph of the QR code sent on WhatsApp is therefore
 *   useless within about a minute.
 *
 *   Nothing is written to the Sheet when the code rotates. The server can
 *   always recompute the code for any window, so there is no clock to keep in
 *   step, no write every minute, and no lock contention while a class of
 *   thirty is checking in at once.
 *
 *   WHAT THIS DOES AND DOES NOT STOP
 *     It stops a code being shared later: after a minute or two it is dead.
 *     It does NOT stop a colleague in the room reading the code aloud to
 *     someone down the corridor within that minute. No QR scheme can. The
 *     defences against that are the live attendance count on the facilitator's
 *     screen and the fact that the post-test (Stage 3) needs the person to be
 *     checked in AND to sit the test.
 * ============================================================================
 */

/* ========================================================================== */
/* 1. READING AND WRITING SESSIONS                                            */
/* ========================================================================== */

function findSessionById_(sessionId) {
  var id = str_(sessionId).toUpperCase();
  if (!id) { return null; }
  var objs = readTable_(SHEET.SESSIONS).objects;
  for (var i = 0; i < objs.length; i++) {
    if (str_(objs[i].session_id).toUpperCase() === id) { return objs[i]; }
  }
  return null;
}

function nextSessionId_() {
  return nextSequentialId_(SHEET.SESSIONS, 'session_id',
    String(getConfig_('session_code_prefix', 'HTPN-S-')),
    getConfigNum_('session_code_digits', 5));
}

function nextAttendanceId_() {
  return nextSequentialId_(SHEET.ATTENDANCE, 'attendance_id',
    String(getConfig_('attendance_code_prefix', 'HTPN-A-')),
    getConfigNum_('attendance_code_digits', 6));
}

/**
 * Reads a date out of a cell that may hold a real date or the text
 * "2026-12-05". Returns {y, m, d} or null.
 */
function parseDateCell_(value) {
  if (value instanceof Date && !isNaN(value.getTime())) {
    return { y: value.getFullYear(), m: value.getMonth() + 1, d: value.getDate() };
  }
  var s = str_(value);
  var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) { return { y: +m[1], m: +m[2], d: +m[3] }; }
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);          // 5/12/2026, day first
  if (m) { return { y: +m[3], m: +m[2], d: +m[1] }; }
  return null;
}

/**
 * Reads a time out of a cell that may hold the text "09:00", "9.00 am", or a
 * real time value typed into the Sheet by hand. Returns {h, mi} or null.
 */
function parseClockCell_(value) {
  if (value instanceof Date && !isNaN(value.getTime())) {
    return { h: value.getHours(), mi: value.getMinutes() };
  }
  var s = str_(value).toLowerCase().replace(/\s+/g, '');
  var pm = /pm$/.test(s), am = /am$/.test(s);
  s = s.replace(/[ap]m$/, '');
  var m = s.match(/^(\d{1,2})[:.](\d{2})$/) || s.match(/^(\d{1,2})$/);
  if (!m) { return null; }
  var h = +m[1], mi = m[2] ? +m[2] : 0;
  if (pm && h < 12) { h += 12; }
  if (am && h === 12) { h = 0; }
  if (h > 23 || mi > 59) { return null; }
  return { h: h, mi: mi };
}

function clockText_(c) {
  function p(n) { return (n < 10 ? '0' : '') + n; }
  return p(c.h) + ':' + p(c.mi);
}

/** The real start and end moments of a class, as Date objects. */
function sessionWindow_(s) {
  var d = parseDateCell_(s.date);
  var a = parseClockCell_(s.start_time);
  var b = parseClockCell_(s.end_time);
  if (!d || !a || !b) { return null; }
  var start = new Date(d.y, d.m - 1, d.d, a.h, a.mi, 0, 0);
  var end = new Date(d.y, d.m - 1, d.d, b.h, b.mi, 0, 0);
  if (end.getTime() <= start.getTime()) {       // a class that runs past midnight
    end = new Date(end.getTime() + 24 * 3600 * 1000);
  }
  return { start: start, end: end };
}

/** When check-in opens and closes for a class. */
function checkinWindow_(s) {
  var w = sessionWindow_(s);
  if (!w) { return null; }
  var before = getConfigNum_('checkin_opens_minutes_before', 30);
  var after = getConfigNum_('checkin_closes_minutes_after', 30);
  return {
    opens: new Date(w.start.getTime() - before * 60000),
    closes: new Date(w.end.getTime() + after * 60000),
    start: w.start,
    end: w.end
  };
}

/* ========================================================================== */
/* 2. THE ROTATING CODE                                                       */
/* ========================================================================== */

function tokenSeconds_() {
  var n = getConfigNum_('checkin_token_seconds', 60);
  return (n >= 15 && n <= 600) ? n : 60;      // keep it sane whatever the Sheet says
}

/** A long random secret, made once per class and never shown to anyone. */
function newSessionSecret_() {
  return Utilities.getUuid().replace(/-/g, '') +
         Utilities.getUuid().replace(/-/g, '');
}

/**
 * The six-digit code for one 60-second window.
 * This is the same construction as a bank token: take an HMAC, pick four
 * bytes from a position the HMAC itself chooses, and reduce to six digits.
 */
function codeForWindow_(secret, sessionId, windowIndex) {
  var sig = Utilities.computeHmacSha256Signature(
    String(sessionId).toUpperCase() + '|' + windowIndex, String(secret));
  var offset = sig[sig.length - 1] & 0x0f;
  var value = ((sig[offset] & 0x7f) << 24) |
              ((sig[offset + 1] & 0xff) << 16) |
              ((sig[offset + 2] & 0xff) << 8) |
              (sig[offset + 3] & 0xff);
  var code = String(value % 1000000);
  while (code.length < 6) { code = '0' + code; }
  return code;
}

function windowIndexAt_(ms) {
  return Math.floor(ms / (tokenSeconds_() * 1000));
}

/** The code to show right now, plus when it expires. */
function currentCode_(s, nowMs) {
  var secs = tokenSeconds_();
  var win = windowIndexAt_(nowMs);
  return {
    code: codeForWindow_(s.checkin_token, s.session_id, win),
    window_seconds: secs,
    expires_ms: (win + 1) * secs * 1000,
    now_ms: nowMs
  };
}

/**
 * Is this the code for the current window, or one of the few just before it?
 * The grace windows exist because a phone's clock, the network and the time
 * taken to walk to the front of the room are all slightly behind the server.
 */
function codeIsValid_(s, code, nowMs) {
  var want = str_(code).replace(/\D/g, '');
  if (want.length !== 6) { return false; }
  var win = windowIndexAt_(nowMs);
  var grace = Math.max(0, Math.min(10, getConfigNum_('checkin_token_grace_windows', 1)));
  for (var back = 0; back <= grace; back++) {
    if (codeForWindow_(s.checkin_token, s.session_id, win - back) === want) { return true; }
  }
  return false;
}

/* ========================================================================== */
/* 3. CREATING AND EDITING A CLASS                                            */
/* ========================================================================== */

/** Checks a session form. Returns {values, errors}. */
function validateSessionPayload_(ctx, payload, existing) {
  payload = payload || {};
  var errors = {}, v = {};

  v.workshop = str_(payload.workshop, 10);
  if (!isOneOf_(v.workshop, listValues_('workshop'))) { errors.workshop = 'Choose a workshop.'; }

  v.session_number = Math.round(Number(payload.session_number));
  if (!(v.session_number >= 1 && v.session_number <= 99)) {
    errors.session_number = 'Session number must be between 1 and 99.';
  }

  var d = parseDateCell_(payload.date);
  if (!d) { errors.date = 'Give the date as YYYY-MM-DD.'; }
  else { v.date = new Date(d.y, d.m - 1, d.d); }

  var a = parseClockCell_(payload.start_time), b = parseClockCell_(payload.end_time);
  if (!a) { errors.start_time = 'Give the start time as HH:MM.'; }
  if (!b) { errors.end_time = 'Give the end time as HH:MM.'; }
  if (a && b) {
    v.start_time = clockText_(a);
    v.end_time = clockText_(b);
    if (a.h * 60 + a.mi === b.h * 60 + b.mi) { errors.end_time = 'The class cannot be zero minutes long.'; }
  }

  v.venue = str_(payload.venue, 120);
  if (!v.venue) { errors.venue = 'Give a venue, or the meeting link for an online class.'; }

  v.mode = str_(payload.mode, 20);
  if (!isOneOf_(v.mode, listValues_('mode'))) { errors.mode = 'Choose in-person or online.'; }

  // A facilitator may only run their own classes. An Admin may assign anyone.
  var fac = String(payload.facilitator_email || '').toLowerCase().trim();
  if (!fac) { fac = ctx.email; }
  if (fac !== ctx.email && !isAdmin_(ctx)) {
    errors.facilitator_email = 'Only an Admin can assign a class to someone else.';
  } else if (!isAllowedDomain_(fac)) {
    errors.facilitator_email = 'The facilitator must have a moh.gov.my account.';
  }
  v.facilitator_email = fac;

  v.capacity = Math.round(Number(payload.capacity));
  if (!(v.capacity >= 1 && v.capacity <= 1000)) { errors.capacity = 'Capacity must be between 1 and 1000.'; }

  v.is_final_session = toBool_(payload.is_final_session) ? 'Yes' : 'No';

  v.status = str_(payload.status, 20) || 'Planned';
  if (!isOneOf_(v.status, listValues_('session_status'))) { errors.status = 'Choose a status.'; }

  // Two classes of the same workshop may not share a session number.
  var clash = readTable_(SHEET.SESSIONS).objects.filter(function (r) {
    if (existing && str_(r.session_id) === str_(existing.session_id)) { return false; }
    if (str_(r.status) === 'Cancelled') { return false; }
    return str_(r.workshop) === v.workshop && Number(r.session_number) === v.session_number;
  });
  if (clash.length) {
    errors.session_number = 'Session ' + v.session_number + ' of ' + v.workshop +
      ' already exists (' + str_(clash[0].session_id) + ').';
  }

  return { values: v, errors: errors };
}

function createSession_(ctx, payload) {
  requireFacilitator_(ctx);
  var checked = validateSessionPayload_(ctx, payload, null);
  if (Object.keys(checked.errors).length) {
    return { ok: false, code: 'E_VALIDATION', fields: checked.errors };
  }
  var v = checked.values;

  return withLock_(function () {
    var again = validateSessionPayload_(ctx, payload, null);    // re-check inside the lock
    if (Object.keys(again.errors).length) {
      return { ok: false, code: 'E_VALIDATION', fields: again.errors };
    }
    var id = nextSessionId_();
    var now = new Date();
    var win = { start: null, end: null };
    var row = {
      session_id: id,
      workshop: v.workshop,
      session_number: v.session_number,
      date: v.date,
      start_time: v.start_time,
      end_time: v.end_time,
      venue: v.venue,
      mode: v.mode,
      facilitator_email: v.facilitator_email,
      capacity: v.capacity,
      checkin_token: newSessionSecret_(),
      token_expires: '',
      is_final_session: v.is_final_session,
      status: v.status,
      created_by: ctx.email,
      created_at: now
    };
    var w = checkinWindow_(row);
    row.token_expires = w ? w.closes : '';
    appendObject_(SHEET.SESSIONS, row);

    if (v.is_final_session === 'Yes') { clearOtherFinals_(v.workshop, id); }

    logAudit_('SESSION_CREATE', SHEET.SESSIONS, id, {
      workshop: v.workshop, session_number: v.session_number,
      date: fmtStamp_(v.date).substring(0, 10), facilitator: v.facilitator_email
    });
    void win;
    return { ok: true, session: sessionAdminView_(findSessionById_(id)) };
  });
}

function updateSession_(ctx, payload) {
  requireFacilitator_(ctx);
  var existing = findSessionById_(payload && payload.session_id);
  if (!existing) { throw new HtpnError_('E_NOT_FOUND', 'No such session.'); }
  requireOwnsSession_(ctx, existing);

  var checked = validateSessionPayload_(ctx, payload, existing);
  if (Object.keys(checked.errors).length) {
    return { ok: false, code: 'E_VALIDATION', fields: checked.errors };
  }
  var v = checked.values;

  return withLock_(function () {
    var row = findSessionById_(payload.session_id);
    if (!row) { throw new HtpnError_('E_NOT_FOUND', 'No such session.'); }
    var patch = {
      workshop: v.workshop, session_number: v.session_number, date: v.date,
      start_time: v.start_time, end_time: v.end_time, venue: v.venue, mode: v.mode,
      facilitator_email: v.facilitator_email, capacity: v.capacity,
      is_final_session: v.is_final_session, status: v.status
    };
    var merged = {};
    Object.keys(row).forEach(function (k) { merged[k] = row[k]; });
    Object.keys(patch).forEach(function (k) { merged[k] = patch[k]; });
    var w = checkinWindow_(merged);
    patch.token_expires = w ? w.closes : '';

    patchRow_(SHEET.SESSIONS, row._row, patch);
    if (v.is_final_session === 'Yes') { clearOtherFinals_(v.workshop, str_(row.session_id)); }

    logAudit_('SESSION_UPDATE', SHEET.SESSIONS, str_(row.session_id), {
      status: v.status, date: fmtStamp_(v.date).substring(0, 10)
    });
    return { ok: true, session: sessionAdminView_(findSessionById_(payload.session_id)) };
  });
}

/**
 * Only one class per workshop may be the final one, because Stage 3 opens the
 * post-test in the last minutes of that class. Marking a new one unmarks the old.
 */
function clearOtherFinals_(workshop, keepId) {
  readTable_(SHEET.SESSIONS).objects.forEach(function (r) {
    if (str_(r.workshop) !== workshop) { return; }
    if (str_(r.session_id).toUpperCase() === str_(keepId).toUpperCase()) { return; }
    if (str_(r.is_final_session) !== 'Yes') { return; }
    patchRow_(SHEET.SESSIONS, r._row, { is_final_session: 'No' });
    logAudit_('SESSION_FINAL_MOVED', SHEET.SESSIONS, str_(r.session_id),
      { workshop: workshop, now_final: keepId });
  });
}

/** A facilitator may only touch their own classes; an Admin may touch any. */
function requireOwnsSession_(ctx, s) {
  if (isAdmin_(ctx)) { return; }
  if (String(s.facilitator_email).toLowerCase().trim() === ctx.email) { return; }
  throw new HtpnError_('E_FORBIDDEN', 'This class belongs to another facilitator.');
}

/* ========================================================================== */
/* 4. VIEWS OF A SESSION                                                      */
/*    The secret never appears in either of them.                             */
/* ========================================================================== */

/** What a participant may see about a class. */
function sessionPublicView_(s) {
  var w = checkinWindow_(s);
  return {
    session_id: str_(s.session_id),
    workshop: str_(s.workshop),
    session_number: Number(s.session_number) || 0,
    date: fmtStamp_(s.date instanceof Date ? s.date : new Date()).substring(0, 10),
    start_time: str_(s.start_time),
    end_time: str_(s.end_time),
    venue: str_(s.venue),
    mode: str_(s.mode),
    status: str_(s.status),
    checkin_opens: w ? fmtStamp_(w.opens) : '',
    checkin_closes: w ? fmtStamp_(w.closes) : ''
  };
}

/** What the facilitator or an Admin may see. Still no secret. */
function sessionAdminView_(s) {
  var v = sessionPublicView_(s);
  v.facilitator_email = str_(s.facilitator_email);
  v.capacity = Number(s.capacity) || 0;
  v.is_final_session = str_(s.is_final_session) || 'No';
  v.created_by = str_(s.created_by);
  v.attendance_count = countAttendance_(v.session_id);
  return v;
}

function countAttendance_(sessionId) {
  var id = str_(sessionId).toUpperCase();
  var n = 0;
  readTable_(SHEET.ATTENDANCE).objects.forEach(function (r) {
    if (str_(r.session_id).toUpperCase() === id) { n++; }
  });
  return n;
}

/** The classes this person may manage: their own, or all of them for an Admin. */
function listSessionsFor_(ctx) {
  requireFacilitator_(ctx);
  var mine = !isAdmin_(ctx);
  var out = [];
  readTable_(SHEET.SESSIONS).objects.forEach(function (s) {
    if (mine && String(s.facilitator_email).toLowerCase().trim() !== ctx.email) { return; }
    out.push(sessionAdminView_(s));
  });
  out.sort(function (a, b) {
    var k1 = a.date + a.start_time, k2 = b.date + b.start_time;
    return k1 < k2 ? 1 : (k1 > k2 ? -1 : 0);          // newest first
  });
  return out;
}

/** Every class a participant could check in to at this moment. */
function openSessionsNow_(nowMs) {
  var now = nowMs || Date.now();
  var out = [];
  readTable_(SHEET.SESSIONS).objects.forEach(function (s) {
    var status = str_(s.status);
    if (status === 'Cancelled' || status === 'Closed') { return; }
    var w = checkinWindow_(s);
    if (!w) { return; }
    if (now >= w.opens.getTime() && now <= w.closes.getTime()) {
      out.push(sessionPublicView_(s));
    }
  });
  out.sort(function (a, b) { return a.start_time < b.start_time ? -1 : 1; });
  return out;
}

/* ========================================================================== */
/* 5. CHECKING IN                                                             */
/* ========================================================================== */

function findAttendance_(sessionId, participantCode) {
  var sid = str_(sessionId).toUpperCase(), pc = str_(participantCode).toUpperCase();
  var objs = readTable_(SHEET.ATTENDANCE).objects;
  for (var i = 0; i < objs.length; i++) {
    if (str_(objs[i].session_id).toUpperCase() === sid &&
        str_(objs[i].participant_code).toUpperCase() === pc) { return objs[i]; }
  }
  return null;
}

/**
 * Writes one attendance row. Must be called inside withLock_().
 * Returns {created: true|false, attendance: {...}} - false means the person
 * was already checked in, which is not an error.
 */
function recordAttendance_(sessionId, participantCode, method, byEmail) {
  var already = findAttendance_(sessionId, participantCode);
  if (already) {
    return {
      created: false,
      attendance: {
        attendance_id: str_(already.attendance_id),
        session_id: str_(already.session_id),
        participant_code: str_(already.participant_code),
        checkin_time: fmtStamp_(already.checkin_time),
        method: str_(already.method)
      }
    };
  }
  var id = nextAttendanceId_();
  var now = new Date();
  appendObject_(SHEET.ATTENDANCE, {
    attendance_id: id,
    session_id: str_(sessionId),
    participant_code: str_(participantCode),
    checkin_time: now,
    method: method,
    checked_in_by: byEmail
  });
  logAudit_('CHECKIN', SHEET.ATTENDANCE, id,
    { session: str_(sessionId), participant: str_(participantCode), method: method });
  return {
    created: true,
    attendance: {
      attendance_id: id,
      session_id: str_(sessionId),
      participant_code: str_(participantCode),
      checkin_time: fmtStamp_(now),
      method: method
    }
  };
}

/** A participant checking themselves in, by QR scan or by typing the code. */
function checkInSelf_(ctx, sessionId, code) {
  var me = findParticipantByEmail_(ctx.email);
  if (!me) { throw new HtpnError_('E_NOT_REGISTERED', 'Register before checking in.'); }

  var s = findSessionById_(sessionId);
  if (!s) { throw new HtpnError_('E_NOT_FOUND', 'No such class.'); }

  var status = str_(s.status);
  if (status === 'Cancelled') { throw new HtpnError_('E_SESSION_CANCELLED', 'This class was cancelled.'); }
  if (status === 'Closed') { throw new HtpnError_('E_CHECKIN_CLOSED', 'This class is closed.'); }

  var w = checkinWindow_(s);
  if (!w) { throw new HtpnError_('E_SESSION_INCOMPLETE', 'This class has no valid date or time.'); }
  var now = Date.now();
  if (now < w.opens.getTime()) {
    throw new HtpnError_('E_CHECKIN_NOT_OPEN', fmtStamp_(w.opens));
  }
  if (now > w.closes.getTime()) {
    throw new HtpnError_('E_CHECKIN_CLOSED', fmtStamp_(w.closes));
  }
  if (!codeIsValid_(s, code, now)) {
    logAudit_('CHECKIN_BAD_CODE', SHEET.ATTENDANCE, str_(s.session_id),
      { participant: str_(me.participant_code) });
    throw new HtpnError_('E_BAD_CODE', 'The code has expired or is wrong.');
  }

  return withLock_(function () {
    var res = recordAttendance_(str_(s.session_id), str_(me.participant_code), 'QR', ctx.email);
    res.session = sessionPublicView_(s);
    res.ok = true;
    return res;
  });
}

/** The facilitator ticking somebody off the list by hand. */
function checkInManual_(ctx, sessionId, participantCode) {
  requireFacilitator_(ctx);
  var s = findSessionById_(sessionId);
  if (!s) { throw new HtpnError_('E_NOT_FOUND', 'No such class.'); }
  requireOwnsSession_(ctx, s);
  if (str_(s.status) === 'Cancelled') {
    throw new HtpnError_('E_SESSION_CANCELLED', 'This class was cancelled.');
  }
  var p = findParticipantByCode_(participantCode);
  if (!p) { throw new HtpnError_('E_NOT_FOUND', 'No participant with that code.'); }

  return withLock_(function () {
    var res = recordAttendance_(str_(s.session_id), str_(p.participant_code), 'manual', ctx.email);
    res.ok = true;
    res.full_name = str_(p.full_name);
    return res;
  });
}

/**
 * Removes one attendance row, for the times somebody is checked in twice or
 * in the wrong class. The removed row is written to the audit log in full, so
 * nothing is ever lost without trace.
 */
function undoCheckIn_(ctx, attendanceId) {
  requireFacilitator_(ctx);
  var id = str_(attendanceId).toUpperCase();

  return withLock_(function () {
    var t = readTable_(SHEET.ATTENDANCE);
    var hit = null;
    for (var i = 0; i < t.objects.length; i++) {
      if (str_(t.objects[i].attendance_id).toUpperCase() === id) { hit = t.objects[i]; break; }
    }
    if (!hit) { throw new HtpnError_('E_NOT_FOUND', 'No such attendance record.'); }

    var s = findSessionById_(hit.session_id);
    if (s) { requireOwnsSession_(ctx, s); }

    logAudit_('CHECKIN_UNDO', SHEET.ATTENDANCE, str_(hit.attendance_id), {
      session: str_(hit.session_id), participant: str_(hit.participant_code),
      checkin_time: fmtStamp_(hit.checkin_time), method: str_(hit.method),
      checked_in_by: str_(hit.checked_in_by)
    });
    getSheet_(SHEET.ATTENDANCE).deleteRow(hit._row);
    return { ok: true, removed: str_(hit.attendance_id) };
  });
}

/* ========================================================================== */
/* 6. THE FACILITATOR'S LIVE SCREEN                                           */
/* ========================================================================== */

/** Names are shown here because a facilitator must know who is in the room. */
function attendanceList_(sessionId) {
  var id = str_(sessionId).toUpperCase();
  var byCode = {};
  readTable_(SHEET.PARTICIPANTS).objects.forEach(function (p) {
    byCode[str_(p.participant_code).toUpperCase()] = p;
  });
  var out = [];
  readTable_(SHEET.ATTENDANCE).objects.forEach(function (a) {
    if (str_(a.session_id).toUpperCase() !== id) { return; }
    var p = byCode[str_(a.participant_code).toUpperCase()] || {};
    out.push({
      attendance_id: str_(a.attendance_id),
      participant_code: str_(a.participant_code),
      full_name: str_(p.full_name),
      cadre: str_(p.cadre),
      department: str_(p.department),
      checkin_time: fmtStamp_(a.checkin_time),
      method: str_(a.method)
    });
  });
  out.sort(function (x, y) { return x.checkin_time < y.checkin_time ? 1 : -1; });
  return out;
}

/**
 * Everything the facilitator's screen needs in ONE call: the code to display,
 * when it expires, the server's own clock, and the live attendance list.
 * One call rather than two keeps the polling light during a class.
 */
function facilitatorLive_(ctx, sessionId) {
  requireFacilitator_(ctx);
  var s = findSessionById_(sessionId);
  if (!s) { throw new HtpnError_('E_NOT_FOUND', 'No such class.'); }
  requireOwnsSession_(ctx, s);

  var now = Date.now();
  var w = checkinWindow_(s);
  var status = str_(s.status);
  var isOpen = !!w && now >= w.opens.getTime() && now <= w.closes.getTime() &&
               status !== 'Cancelled' && status !== 'Closed';
  // When it is not open, say plainly why, so the screen shows the right message.
  var reason = '';
  if (!isOpen) {
    if (status === 'Cancelled') { reason = 'err_E_SESSION_CANCELLED'; }
    else if (!w) { reason = 'err_E_SESSION_INCOMPLETE'; }
    else if (status === 'Closed' || now > w.closes.getTime()) { reason = 'run_closed'; }
    else { reason = 'run_not_open'; }
  }
  var token = isOpen ? currentCode_(s, now) : { code: '', window_seconds: tokenSeconds_(),
                                                expires_ms: 0, now_ms: now };
  var list = attendanceList_(s.session_id);

  return {
    session: sessionAdminView_(s),
    open: isOpen,
    closed_reason: reason,
    opens_at: w ? fmtStamp_(w.opens) : '',
    closes_at: w ? fmtStamp_(w.closes) : '',
    token: token,
    checkin_url: checkinUrlFor_(s.session_id, token.code),
    attendance: list,
    count: list.length,
    poll_seconds: Math.max(5, Math.min(60, getConfigNum_('facilitator_poll_seconds', 10)))
  };
}

/** The address the QR code carries. */
function webAppUrl_() {
  var override = str_(getConfig_('webapp_url', ''));
  if (override) { return override; }
  try { return ScriptApp.getService().getUrl() || ''; } catch (e) { return ''; }
}

function checkinUrlFor_(sessionId, code) {
  var base = webAppUrl_();
  if (!base || !code) { return ''; }
  return base + (base.indexOf('?') === -1 ? '?' : '&') +
         'p=checkin&s=' + encodeURIComponent(sessionId) + '&c=' + encodeURIComponent(code);
}

/* ========================================================================== */
/* 7. THE CLASS LIST EXPORT                                                   */
/* ========================================================================== */

function csvCell_(v) {
  var s = (v === null || v === undefined) ? '' : String(v);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function csvRows_(rows) {
  return rows.map(function (r) { return r.map(csvCell_).join(','); }).join('\r\n');
}

/**
 * The class register as CSV, for the facilitator's own records and for the
 * training file. UTF-8 with a byte order mark so Excel opens Malay text
 * correctly without the user having to choose an encoding.
 */
function classListCsv_(ctx, sessionId) {
  requireFacilitator_(ctx);
  var s = findSessionById_(sessionId);
  if (!s) { throw new HtpnError_('E_NOT_FOUND', 'No such class.'); }
  requireOwnsSession_(ctx, s);

  var v = sessionAdminView_(s);
  var head = [
    ['HIO Training & Impact Evaluation System'],
    ['Class register'],
    ['Session', v.session_id],
    ['Workshop', v.workshop],
    ['Session number', v.session_number],
    ['Date', v.date],
    ['Time', v.start_time + ' - ' + v.end_time],
    ['Venue', v.venue],
    ['Mode', v.mode],
    ['Facilitator', v.facilitator_email],
    ['Capacity', v.capacity],
    ['Checked in', v.attendance_count],
    ['Exported at', fmtStamp_(new Date())],
    ['Exported by', ctx.email],
    []
  ];
  var cols = ['No', 'participant_code', 'full_name', 'cadre', 'department',
              'checkin_time', 'method'];
  var body = attendanceList_(s.session_id)
    .slice().reverse()                                  // earliest first on paper
    .map(function (a, i) {
      return [i + 1, a.participant_code, a.full_name, a.cadre, a.department,
              a.checkin_time, a.method];
    });

  logAudit_('EXPORT_CLASS_LIST', SHEET.ATTENDANCE, v.session_id, { rows: body.length });

  return {
    filename: 'HTPN_class_list_' + v.session_id + '_' + v.date + '.csv',
    csv: '﻿' + csvRows_(head.concat([cols]).concat(body)),
    rows: body.length
  };
}

/* ========================================================================== */
/* 8. WHAT A PARTICIPANT SEES ABOUT THEIR OWN ATTENDANCE                      */
/* ========================================================================== */

function myAttendance_(ctx) {
  var me = findParticipantByEmail_(ctx.email);
  if (!me) { return []; }
  var code = str_(me.participant_code).toUpperCase();
  var sessions = {};
  readTable_(SHEET.SESSIONS).objects.forEach(function (s) {
    sessions[str_(s.session_id).toUpperCase()] = s;
  });
  var out = [];
  readTable_(SHEET.ATTENDANCE).objects.forEach(function (a) {
    if (str_(a.participant_code).toUpperCase() !== code) { return; }
    var s = sessions[str_(a.session_id).toUpperCase()];
    out.push({
      session_id: str_(a.session_id),
      workshop: s ? str_(s.workshop) : '',
      session_number: s ? (Number(s.session_number) || 0) : 0,
      date: s ? fmtStamp_(s.date instanceof Date ? s.date : new Date()).substring(0, 10) : '',
      venue: s ? str_(s.venue) : '',
      checkin_time: fmtStamp_(a.checkin_time),
      method: str_(a.method)
    });
  });
  out.sort(function (x, y) { return x.checkin_time < y.checkin_time ? 1 : -1; });
  return out;
}
