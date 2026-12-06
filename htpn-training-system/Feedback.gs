/**
 * ============================================================================
 * Feedback.gs  --  WHAT PARTICIPANTS THOUGHT OF THE CLASS
 * HIO Training & Impact Evaluation System, HTPN Kajang (Stage 4)
 *
 * WHEN IT IS ASKED FOR
 *   Straight after the post-test, while the class is still in the room. That
 *   is the only moment at which a decent response rate is realistic. The
 *   screen also lists any other class the person attended but has not yet
 *   commented on, so a missed one can be caught up later.
 *
 * WHO CAN SEE WHAT, AND WHY IT MATTERS
 *   Feedback is stored against the participant code, because the research
 *   needs to relate it to the rest of that person's record. But a facilitator
 *   who can see which named colleague wrote "the pace was far too fast and
 *   the examples were poor" will, sooner or later, read it as a complaint
 *   about them personally, and word will get round. After that the feedback
 *   is worthless.
 *
 *   So: a FACILITATOR sees the rating averages and the free text with no
 *   participant code attached. Only an ADMIN can see who wrote what, and the
 *   system records in the audit log every time an Admin does.
 *
 *   Participants are told this in plain language on the form itself.
 * ============================================================================
 */

function nextFeedbackId_() {
  return nextSequentialId_(SHEET.FEEDBACK, 'feedback_id',
    String(getConfig_('feedback_code_prefix', 'HTPN-F-')),
    getConfigNum_('feedback_code_digits', 6));
}

function findFeedback_(participantCode, sessionId) {
  var code = str_(participantCode).toUpperCase();
  var sid = str_(sessionId).toUpperCase();
  var objs = readTable_(SHEET.FEEDBACK).objects;
  for (var i = 0; i < objs.length; i++) {
    if (str_(objs[i].participant_code).toUpperCase() === code &&
        str_(objs[i].session_id).toUpperCase() === sid) {
      return objs[i];
    }
  }
  return null;
}

/**
 * The classes this person attended, each marked with whether they have
 * already commented on it. The newest class comes first, because that is
 * nearly always the one being asked about.
 */
function myFeedbackList_(ctx) {
  var me = findParticipantByEmail_(ctx.email);
  if (!me) { throw new HtpnError_('E_NOT_REGISTERED', 'Register first.'); }
  var code = str_(me.participant_code).toUpperCase();

  var attended = {};
  readTable_(SHEET.ATTENDANCE).objects.forEach(function (a) {
    if (str_(a.participant_code).toUpperCase() === code) {
      attended[str_(a.session_id).toUpperCase()] = true;
    }
  });

  var done = {};
  readTable_(SHEET.FEEDBACK).objects.forEach(function (f) {
    if (str_(f.participant_code).toUpperCase() === code) {
      done[str_(f.session_id).toUpperCase()] = fmtStamp_(f.submitted_at);
    }
  });

  var rows = readTable_(SHEET.SESSIONS).objects
    .filter(function (s) { return attended[str_(s.session_id).toUpperCase()]; })
    .map(function (s) {
      var v = sessionPublicView_(s);
      v.feedback_given = done[str_(s.session_id).toUpperCase()] || '';
      return v;
    })
    .sort(function (a, b) { return a.date < b.date ? 1 : -1; });

  return { sessions: rows, participant_code: str_(me.participant_code) };
}

function validateFeedbackPayload_(payload) {
  var p = payload || {};
  var errors = {};
  var v = {};

  v.session_id = str_(p.session_id, 40).toUpperCase();
  if (!v.session_id) { errors.session_id = 'Choose the class.'; }

  // The three 1-5 ratings and the pace are required: they are the only part
  // of this form that can be counted, and a form of all free text tells the
  // monthly report nothing.
  ['overall_rating', 'relevance', 'facilitator'].forEach(function (k) {
    var raw = str_(p[k]);
    if (!isOneOf_(raw, listValues_('rating5'))) {
      errors[k] = 'Choose a rating from 1 to 5.';
    } else {
      v[k] = raw;
    }
  });

  v.pace = str_(p.pace, 20);
  if (!isOneOf_(v.pace, listValues_('pace'))) {
    errors.pace = 'Say whether the pace was right.';
  }

  v.nps = str_(p.nps);
  if (!isOneOf_(v.nps, listValues_('nps'))) {
    errors.nps = 'Choose a number from 0 to 10.';
  }

  // Free text is optional. Most people leave it blank, and forcing a sentence
  // out of them produces "ok" rather than anything useful.
  v.most_useful = str_(p.most_useful, 1000);
  v.improve = str_(p.improve, 1000);

  return { values: v, errors: errors };
}

function submitFeedback_(ctx, payload) {
  var me = findParticipantByEmail_(ctx.email);
  if (!me) { throw new HtpnError_('E_NOT_REGISTERED', 'Register first.'); }
  var code = str_(me.participant_code);

  var checked = validateFeedbackPayload_(payload);
  if (Object.keys(checked.errors).length) {
    return { ok: false, code: 'E_VALIDATION', fields: checked.errors };
  }
  var v = checked.values;

  var session = findSessionById_(v.session_id);
  if (!session) { throw new HtpnError_('E_NOT_FOUND', 'No such class.'); }

  // Feedback on a class you did not attend is not feedback.
  if (!findAttendance_(v.session_id, code)) {
    throw new HtpnError_('E_NOT_ATTENDED', 'You have no attendance record for that class.');
  }

  return withLock_(function () {
    if (findFeedback_(code, v.session_id)) {
      throw new HtpnError_('E_FEEDBACK_DONE', 'You have already commented on this class.');
    }
    var id = nextFeedbackId_();
    var now = new Date();
    appendObject_(SHEET.FEEDBACK, {
      feedback_id: id,
      participant_code: code,
      session_id: v.session_id,
      overall_rating: Number(v.overall_rating),
      relevance: Number(v.relevance),
      facilitator: Number(v.facilitator),
      pace: v.pace,
      nps: Number(v.nps),
      most_useful: v.most_useful,
      improve: v.improve,
      submitted_at: now
    });
    // The audit row deliberately records that feedback arrived, not what it
    // said: the log is readable by Admins and should not become a back door
    // to attributed comments.
    logAudit_('FEEDBACK_SUBMIT', SHEET.FEEDBACK, id,
      { session: v.session_id, participant: code });
    return { ok: true, feedback_id: id, submitted_at: fmtStamp_(now) };
  });
}

/* ========================================================================== */
/* WHAT THE FACILITATOR AND THE ADMIN SEE                                     */
/* ========================================================================== */

function mean_(values) {
  if (!values.length) { return null; }
  var total = 0;
  for (var i = 0; i < values.length; i++) { total += values[i]; }
  return Math.round((total / values.length) * 100) / 100;
}

/**
 * The summary for one class.
 *
 * withNames is true only for an Admin. For a facilitator the comments come
 * back without a participant code, in a shuffled order, so that the order of
 * the attendance list cannot be used to work out who said what.
 */
function feedbackSummary_(ctx, sessionId, withNames) {
  var s = findSessionById_(sessionId);
  if (!s) { throw new HtpnError_('E_NOT_FOUND', 'No such class.'); }
  requireOwnsSession_(ctx, s);

  var rows = readTable_(SHEET.FEEDBACK).objects.filter(function (f) {
    return str_(f.session_id).toUpperCase() === str_(sessionId).toUpperCase();
  });

  var nums = { overall_rating: [], relevance: [], facilitator: [], nps: [] };
  var paceCount = {};
  var comments = [];

  rows.forEach(function (f) {
    Object.keys(nums).forEach(function (k) {
      var n = Number(f[k]);
      if (!isNaN(n) && String(f[k]) !== '') { nums[k].push(n); }
    });
    var pace = str_(f.pace);
    if (pace) { paceCount[pace] = (paceCount[pace] || 0) + 1; }

    var useful = str_(f.most_useful), improve = str_(f.improve);
    if (useful || improve) {
      comments.push({
        most_useful: useful,
        improve: improve,
        participant_code: withNames ? str_(f.participant_code) : '',
        submitted_at: withNames ? fmtStamp_(f.submitted_at) : ''
      });
    }
  });

  if (!withNames) { shuffle_(comments); }

  var promoters = nums.nps.filter(function (n) { return n >= 9; }).length;
  var detractors = nums.nps.filter(function (n) { return n <= 6; }).length;

  return {
    session: sessionPublicView_(s),
    responses: rows.length,
    attended: countAttendance_(sessionId),
    overall_rating: mean_(nums.overall_rating),
    relevance: mean_(nums.relevance),
    facilitator: mean_(nums.facilitator),
    nps_mean: mean_(nums.nps),
    nps_score: nums.nps.length
      ? Math.round(((promoters - detractors) / nums.nps.length) * 100) : null,
    pace: paceCount,
    comments: comments,
    attributed: !!withNames
  };
}

/** Fisher-Yates. Used so a facilitator cannot infer who wrote a comment. */
function shuffle_(a) {
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return a;
}

function feedbackForSession_(ctx, sessionId) {
  requireFacilitator_(ctx);
  var asAdmin = isAdmin_(ctx);
  if (asAdmin) {
    // Reading attributed feedback is a privileged act and is recorded as one.
    logAudit_('VIEW_FEEDBACK_ATTRIBUTED', SHEET.FEEDBACK, str_(sessionId), {});
  }
  return feedbackSummary_(ctx, sessionId, asAdmin);
}
