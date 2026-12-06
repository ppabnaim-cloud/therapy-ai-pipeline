/**
 * ============================================================================
 * Tests.gs  --  THE ITEM BANK, THE PRE-TEST AND POST-TEST, AND SCORING
 * HIO Training & Impact Evaluation System, HTPN Kajang (Stage 3)
 *
 * WHAT THIS FILE IS FOR
 *   Stage 3 is where the programme stops being an attendance register and
 *   starts being an evaluation. Everything here exists to make one comparison
 *   trustworthy: the same person, the same questions, before and after.
 *
 * THE FOUR RULES THAT PROTECT THAT COMPARISON
 *
 *   1. LINKAGE IS BY PARTICIPANT CODE, NEVER BY NAME OR EMAIL.
 *      A pre-test and a post-test belong to the same person when they carry
 *      the same participant_code and the same workshop. Nothing else is used.
 *
 *   2. AN ITEM THAT HAS BEEN ANSWERED CAN NO LONGER BE REWORDED.
 *      If somebody edits the wording, the scoring key or the construct of a
 *      question after the pre-test has been sat, the pre-test and the
 *      post-test are no longer measuring the same thing, and the paired
 *      analysis is void. The system refuses the edit. An item that is wrong
 *      can be RETIRED and replaced, which leaves a visible trail.
 *
 *   3. ONE ATTEMPT PER PERSON PER PHASE PER WORKSHOP.
 *      Set by test_attempts_allowed in Config. A second attempt is refused,
 *      not silently overwritten.
 *
 *   4. THE SCORING KEY NEVER REACHES THE BROWSER.
 *      correct_option is stripped from every reply. A participant cannot read
 *      the answers out of the page source. Scoring happens on the server.
 *
 * WHEN EACH TEST IS OPEN
 *   A workshop (W1, W2, W3) is a short series of classes that one cohort
 *   attends. The windows are anchored to two of those classes:
 *
 *     PRE   opens  pretest_open_hours_before          (24) hours before the
 *                  START of the workshop's FIRST class
 *           closes pretest_close_minutes_after_start  (15) minutes after that
 *                  same start time
 *
 *     POST  opens  posttest_open_minutes_before_end   (30) minutes before the
 *                  END of the class flagged is_final_session
 *           closes posttest_close_hours_after         (48) hours after it ends
 *
 *   Every one of those numbers is a row in Config. Change the row, not this
 *   file.
 * ============================================================================
 */

/* ========================================================================== */
/* 1. THE ITEM BANK                                                           */
/* ========================================================================== */

function nextItemId_() {
  return nextSequentialId_(SHEET.ITEMS, 'item_id',
    String(getConfig_('item_code_prefix', 'HTPN-I-')),
    getConfigNum_('item_code_digits', 4));
}

function nextResponseId_() {
  return nextSequentialId_(SHEET.RESPONSES, 'response_id',
    String(getConfig_('response_code_prefix', 'HTPN-R-')),
    getConfigNum_('response_code_digits', 7));
}

function findItemById_(itemId) {
  var id = str_(itemId).toUpperCase();
  if (!id) { return null; }
  var objs = readTable_(SHEET.ITEMS).objects;
  for (var i = 0; i < objs.length; i++) {
    if (str_(objs[i].item_id).toUpperCase() === id) { return objs[i]; }
  }
  return null;
}

/** How many points a Likert item is worth at most. Used for reverse scoring. */
function likertPoints_() {
  var n = getConfigNum_('likert_points', 5);
  return (n >= 2 && n <= 10) ? n : 5;
}

/**
 * Reads the options of a multiple-choice item out of options_json.
 *
 * Two shapes are accepted, so that a clinician editing the Sheet by hand has
 * an easy option and a bilingual option:
 *
 *   ["Gemini", "NotebookLM", "Sheets"]                    same text both languages
 *   [{"bm":"Betul","en":"True"}, {"bm":"Salah","en":"False"}]
 *
 * Returns [] for a Likert item or for unreadable JSON, and never throws: a
 * broken row in the item bank must not take the whole test screen down.
 */
function parseOptions_(item) {
  var raw = str_(item && item.options_json);
  if (!raw) { return []; }
  var parsed;
  try { parsed = JSON.parse(raw); } catch (e) { return []; }
  if (!parsed || !parsed.length) { return []; }
  var out = [];
  for (var i = 0; i < parsed.length; i++) {
    var o = parsed[i];
    if (o === null || o === undefined) { continue; }
    if (typeof o === 'object') {
      out.push({ n: out.length + 1, bm: str_(o.bm || o.en), en: str_(o.en || o.bm) });
    } else {
      out.push({ n: out.length + 1, bm: str_(o), en: str_(o) });
    }
  }
  return out;
}

/**
 * Turns whatever is in correct_option into a 1-based option number.
 * Accepts 2, "2", "B" or "b" so that the column can be filled in by hand.
 * Returns 0 when there is no usable key.
 */
function correctOptionNumber_(item) {
  var raw = str_(item && item.correct_option);
  if (!raw) { return 0; }
  if (/^\d+$/.test(raw)) { return parseInt(raw, 10); }
  var m = raw.toUpperCase().match(/^([A-J])$/);
  if (m) { return m[1].charCodeAt(0) - 64; }      // A = 1, B = 2, ...
  return 0;
}

/**
 * The version of an item that is safe to send to a participant.
 * NOTE the deliberate absence of correct_option. Do not add it.
 */
function itemPaperView_(item) {
  return {
    item_id   : str_(item.item_id),
    workshop  : str_(item.workshop),
    construct : str_(item.construct),
    type      : str_(item.type),
    text_bm   : str_(item.item_text_bm),
    text_en   : str_(item.item_text_en),
    options   : parseOptions_(item)
  };
}

/** The fuller view an Admin sees in the item bank screen, with the key. */
function itemAdminView_(item, answered) {
  return {
    item_id       : str_(item.item_id),
    workshop      : str_(item.workshop),
    construct     : str_(item.construct),
    type          : str_(item.type),
    text_bm       : str_(item.item_text_bm),
    text_en       : str_(item.item_text_en),
    options       : parseOptions_(item),
    correct_option: correctOptionNumber_(item),
    active        : str_(item.active) === 'Yes',
    reverse_scored: str_(item.reverse_scored) === 'Yes',
    sort_order    : Number(item.sort_order) || 0,
    created_by    : str_(item.created_by),
    created_at    : fmtStamp_(item.created_at),
    retired_at    : fmtStamp_(item.retired_at),
    answered      : answered || 0,
    locked        : (answered || 0) > 0
  };
}

/** Every active item for a workshop, in the order they should be shown. */
function activeItemsFor_(workshop) {
  var w = str_(workshop).toUpperCase();
  return readTable_(SHEET.ITEMS).objects
    .filter(function (r) {
      return str_(r.workshop).toUpperCase() === w && str_(r.active) === 'Yes';
    })
    .sort(function (a, b) {
      var sa = Number(a.sort_order) || 0, sb = Number(b.sort_order) || 0;
      if (sa !== sb) { return sa - sb; }
      return str_(a.item_id) < str_(b.item_id) ? -1 : 1;
    });
}

/** How many answers an item already has. Used to lock it against editing. */
function countResponsesForItem_(itemId) {
  var id = str_(itemId).toUpperCase();
  var n = 0;
  readTable_(SHEET.RESPONSES).objects.forEach(function (r) {
    if (str_(r.item_id).toUpperCase() === id) { n++; }
  });
  return n;
}

/** One pass over TestResponses counting answers per item. */
function responseCountsByItem_() {
  var counts = {};
  readTable_(SHEET.RESPONSES).objects.forEach(function (r) {
    var id = str_(r.item_id).toUpperCase();
    counts[id] = (counts[id] || 0) + 1;
  });
  return counts;
}

function itemBankFor_(ctx, workshop) {
  requireFacilitator_(ctx);
  var counts = responseCountsByItem_();
  var w = str_(workshop).toUpperCase();
  var rows = readTable_(SHEET.ITEMS).objects
    .filter(function (r) { return !w || str_(r.workshop).toUpperCase() === w; })
    .sort(function (a, b) {
      var wa = str_(a.workshop), wb = str_(b.workshop);
      if (wa !== wb) { return wa < wb ? -1 : 1; }
      var sa = Number(a.sort_order) || 0, sb = Number(b.sort_order) || 0;
      if (sa !== sb) { return sa - sb; }
      return str_(a.item_id) < str_(b.item_id) ? -1 : 1;
    })
    .map(function (r) {
      return itemAdminView_(r, counts[str_(r.item_id).toUpperCase()] || 0);
    });
  return { items: rows, workshop: w };
}

/* -------------------------------------------------------------------------- */
/* Validating an item before it is saved                                       */
/* -------------------------------------------------------------------------- */

function validateItemPayload_(payload, existing) {
  var p = payload || {};
  var errors = {};
  var v = {};

  v.workshop = str_(p.workshop, 10).toUpperCase();
  if (!isOneOf_(v.workshop, listValues_('workshop'))) {
    errors.workshop = 'Choose a workshop from the list.';
  }

  v.construct = str_(p.construct, 40);
  if (!isOneOf_(v.construct, listValues_('construct'))) {
    errors.construct = 'Choose a construct from the list.';
  }

  v.type = str_(p.type, 20);
  if (!isOneOf_(v.type, listValues_('item_type'))) {
    errors.type = 'Choose an item type from the list.';
  }

  v.item_text_bm = str_(p.text_bm, 500);
  v.item_text_en = str_(p.text_en, 500);
  if (!v.item_text_bm && !v.item_text_en) {
    errors.text_bm = 'Write the question in at least one language.';
  }
  // A question that exists in only one language is shown in that language to
  // everybody, which is better than showing a blank. Fill the gap.
  if (!v.item_text_bm) { v.item_text_bm = v.item_text_en; }
  if (!v.item_text_en) { v.item_text_en = v.item_text_bm; }

  // Options: supplied as plain text boxes by the screen, never as JSON typed
  // by a human. An empty box ends the list.
  var opts = [];
  var given = (p.options && p.options.length) ? p.options : [];
  for (var i = 0; i < given.length; i++) {
    var o = given[i] || {};
    var bm = str_(o.bm, 200), en = str_(o.en, 200);
    if (!bm && !en) { continue; }
    opts.push({ bm: bm || en, en: en || bm });
  }

  v.correct_option = '';
  if (v.type === 'MCQ') {
    if (opts.length < 2) {
      errors.options = 'A multiple-choice question needs at least two options.';
    }
    var correct = parseInt(str_(p.correct_option), 10);
    if (!correct || correct < 1 || correct > opts.length) {
      errors.correct_option = 'Mark which option is the correct one.';
    } else {
      v.correct_option = String(correct);
    }
    v.options_json = JSON.stringify(opts);
  } else {
    // A Likert item uses the shared 5-point scale from the Lists sheet, so it
    // carries no options of its own and has no right answer.
    v.options_json = '';
    if (opts.length) {
      errors.options = 'A Likert question uses the shared scale. Leave the options empty.';
    }
  }

  v.active = toBool_(p.active) ? 'Yes' : 'No';
  v.reverse_scored = (v.type === 'Likert5' && toBool_(p.reverse_scored)) ? 'Yes' : 'No';
  if (v.type === 'MCQ' && toBool_(p.reverse_scored)) {
    errors.reverse_scored = 'Only a Likert question can be reverse scored.';
  }

  var order = parseInt(str_(p.sort_order), 10);
  v.sort_order = (order && order > 0) ? order : 0;

  // An item that has already been answered is frozen. See rule 2 at the top.
  if (existing) {
    var answered = countResponsesForItem_(existing.item_id);
    if (answered > 0) {
      var changed = [];
      if (str_(existing.item_text_bm) !== v.item_text_bm) { changed.push('item_text_bm'); }
      if (str_(existing.item_text_en) !== v.item_text_en) { changed.push('item_text_en'); }
      if (str_(existing.construct) !== v.construct) { changed.push('construct'); }
      if (str_(existing.type) !== v.type) { changed.push('type'); }
      if (str_(existing.options_json) !== v.options_json) { changed.push('options'); }
      if (String(correctOptionNumber_(existing)) !== String(correctOptionNumber_(v))) {
        changed.push('correct_option');
      }
      if (str_(existing.reverse_scored) !== v.reverse_scored) { changed.push('reverse_scored'); }
      if (changed.length) {
        errors.locked = 'This question has already been answered ' + answered +
          ' time(s). Its wording and scoring can no longer be changed, because ' +
          'that would break the comparison between the pre-test and the ' +
          'post-test. Retire it and add a replacement instead. ' +
          '(Blocked changes: ' + changed.join(', ') + '.)';
      }
    }
  }

  return { values: v, errors: errors };
}

function saveItem_(ctx, payload) {
  requireAdmin_(ctx);
  var p = payload || {};
  var existing = p.item_id ? findItemById_(p.item_id) : null;
  if (p.item_id && !existing) { throw new HtpnError_('E_NOT_FOUND', 'No such question.'); }

  var checked = validateItemPayload_(p, existing);
  if (Object.keys(checked.errors).length) {
    return { ok: false, code: 'E_VALIDATION', fields: checked.errors };
  }

  return withLock_(function () {
    // Re-read and re-check inside the lock: somebody may have answered the
    // question in the moment between the first check and this one.
    var fresh = p.item_id ? findItemById_(p.item_id) : null;
    var again = validateItemPayload_(p, fresh);
    if (Object.keys(again.errors).length) {
      return { ok: false, code: 'E_VALIDATION', fields: again.errors };
    }
    var v = again.values;
    var now = new Date();

    if (fresh) {
      var patch = {
        workshop: v.workshop, construct: v.construct,
        item_text_bm: v.item_text_bm, item_text_en: v.item_text_en,
        type: v.type, options_json: v.options_json,
        correct_option: v.correct_option, active: v.active,
        reverse_scored: v.reverse_scored, sort_order: v.sort_order
      };
      // Retiring and un-retiring are both recorded.
      if (v.active === 'No' && str_(fresh.active) === 'Yes') { patch.retired_at = now; }
      if (v.active === 'Yes' && str_(fresh.active) === 'No') { patch.retired_at = ''; }
      patchRow_(SHEET.ITEMS, fresh._row, patch);
      logAudit_('ITEM_UPDATE', SHEET.ITEMS, str_(fresh.item_id),
        { workshop: v.workshop, active: v.active, construct: v.construct });
      return { ok: true, item: itemAdminView_(findItemById_(fresh.item_id),
        countResponsesForItem_(fresh.item_id)) };
    }

    var id = nextItemId_();
    if (!v.sort_order) {
      // Put a new question at the end of its workshop, in tens, so that a
      // later question can be slipped in between two without renumbering.
      var last = 0;
      activeItemsFor_(v.workshop).forEach(function (r) {
        last = Math.max(last, Number(r.sort_order) || 0);
      });
      v.sort_order = last + 10;
    }
    appendObject_(SHEET.ITEMS, {
      item_id: id, workshop: v.workshop, construct: v.construct,
      item_text_bm: v.item_text_bm, item_text_en: v.item_text_en,
      type: v.type, options_json: v.options_json,
      correct_option: v.correct_option, active: v.active,
      reverse_scored: v.reverse_scored, sort_order: v.sort_order,
      created_by: ctx.email, created_at: now, retired_at: ''
    });
    logAudit_('ITEM_CREATE', SHEET.ITEMS, id,
      { workshop: v.workshop, construct: v.construct, type: v.type });
    return { ok: true, item: itemAdminView_(findItemById_(id), 0) };
  });
}

/* ========================================================================== */
/* 2. WHEN EACH TEST IS OPEN                                                  */
/* ========================================================================== */

/**
 * Which class a phase hangs off.
 *   PRE  the first class of the workshop (lowest session_number)
 *   POST the class flagged is_final_session; if nobody has flagged one, the
 *        last class by session_number, so the system still works, and the
 *        data quality panel can point out the missing flag.
 * Cancelled classes are ignored for both.
 */
function anchorSessionFor_(workshop, phase) {
  var w = str_(workshop).toUpperCase();
  var live = readTable_(SHEET.SESSIONS).objects.filter(function (s) {
    return str_(s.workshop).toUpperCase() === w && str_(s.status) !== 'Cancelled';
  });
  if (!live.length) { return null; }

  if (phase === 'PRE') {
    return live.sort(function (a, b) {
      return (Number(a.session_number) || 0) - (Number(b.session_number) || 0);
    })[0];
  }

  var flagged = live.filter(function (s) { return str_(s.is_final_session) === 'Yes'; });
  if (flagged.length) { return flagged[0]; }
  return live.sort(function (a, b) {
    return (Number(b.session_number) || 0) - (Number(a.session_number) || 0);
  })[0];
}

/**
 * When a test opens and closes, as Date objects, plus the class it hangs off.
 * Returns null when the workshop has no usable class yet.
 */
function testWindow_(workshop, phase) {
  var anchor = anchorSessionFor_(workshop, phase);
  if (!anchor) { return null; }
  var w = sessionWindow_(anchor);
  if (!w) { return null; }

  if (phase === 'PRE') {
    var hoursBefore = getConfigNum_('pretest_open_hours_before', 24);
    var minsAfter = getConfigNum_('pretest_close_minutes_after_start', 15);
    return {
      opens : new Date(w.start.getTime() - hoursBefore * 3600 * 1000),
      closes: new Date(w.start.getTime() + minsAfter * 60 * 1000),
      anchor: anchor,
      anchor_is_flagged: true
    };
  }

  var minsBefore = getConfigNum_('posttest_open_minutes_before_end', 30);
  var hoursAfter = getConfigNum_('posttest_close_hours_after', 48);
  return {
    opens : new Date(w.end.getTime() - minsBefore * 60 * 1000),
    closes: new Date(w.end.getTime() + hoursAfter * 3600 * 1000),
    anchor: anchor,
    anchor_is_flagged: str_(anchor.is_final_session) === 'Yes'
  };
}

/** Has this participant been checked in to any class of this workshop? */
function attendedWorkshop_(participantCode, workshop) {
  var code = str_(participantCode).toUpperCase();
  var w = str_(workshop).toUpperCase();
  var ids = {};
  readTable_(SHEET.SESSIONS).objects.forEach(function (s) {
    if (str_(s.workshop).toUpperCase() === w) { ids[str_(s.session_id).toUpperCase()] = 1; }
  });
  var rows = readTable_(SHEET.ATTENDANCE).objects;
  for (var i = 0; i < rows.length; i++) {
    if (str_(rows[i].participant_code).toUpperCase() === code &&
        ids[str_(rows[i].session_id).toUpperCase()]) {
      return true;
    }
  }
  return false;
}

function findScore_(participantCode, workshop, phase) {
  var code = str_(participantCode).toUpperCase();
  var w = str_(workshop).toUpperCase();
  var objs = readTable_(SHEET.SCORES).objects;
  for (var i = 0; i < objs.length; i++) {
    if (str_(objs[i].participant_code).toUpperCase() === code &&
        str_(objs[i].workshop).toUpperCase() === w &&
        str_(objs[i].phase).toUpperCase() === phase) {
      return objs[i];
    }
  }
  return null;
}

function countAttempts_(participantCode, workshop, phase) {
  var code = str_(participantCode).toUpperCase();
  var w = str_(workshop).toUpperCase();
  var seen = {};
  readTable_(SHEET.RESPONSES).objects.forEach(function (r) {
    if (str_(r.participant_code).toUpperCase() === code &&
        str_(r.workshop).toUpperCase() === w &&
        str_(r.phase).toUpperCase() === phase) {
      seen[fmtStamp_(r.submitted_at)] = 1;
    }
  });
  return Object.keys(seen).length;
}

/**
 * Everything the screen needs to know about one test for one person:
 * whether it can be sat now, and if not, why not.
 *
 * state is one of
 *   no_items          nobody has written the questions yet
 *   no_session        the workshop has no class scheduled
 *   bad_session       the anchor class has no usable date or time
 *   not_open          too early; opens_at says when
 *   closed            too late; closes_at says when
 *   needs_attendance  the post-test, for somebody who never attended
 *   done              already sat
 *   open              go ahead
 */
function testStatusFor_(participantCode, workshop, phase, nowMs) {
  var now = (nowMs === undefined) ? Date.now() : nowMs;
  var out = {
    workshop: str_(workshop).toUpperCase(),
    phase: phase,
    state: 'open',
    opens_at: '', closes_at: '',
    item_count: 0,
    anchor_session: '', anchor_is_flagged: true,
    submitted_at: ''
  };

  var items = activeItemsFor_(workshop);
  out.item_count = items.length;

  var existing = findScore_(participantCode, workshop, phase);
  if (existing) {
    out.submitted_at = fmtStamp_(existing.completed_at);
  }

  var win = testWindow_(workshop, phase);
  if (win) {
    out.opens_at = fmtStamp_(win.opens);
    out.closes_at = fmtStamp_(win.closes);
    out.anchor_session = str_(win.anchor.session_id);
    out.anchor_is_flagged = win.anchor_is_flagged;
  }

  // The order of these checks is the order of usefulness to the person
  // reading the screen: "you have already done it" beats "it is closed".
  var allowed = getConfigNum_('test_attempts_allowed', 1);
  if (existing && countAttempts_(participantCode, workshop, phase) >= allowed) {
    out.state = 'done';
    return out;
  }
  if (!items.length)      { out.state = 'no_items';  return out; }
  if (!anchorSessionFor_(workshop, phase)) { out.state = 'no_session'; return out; }
  if (!win)               { out.state = 'bad_session'; return out; }
  if (now < win.opens.getTime())  { out.state = 'not_open'; return out; }
  if (now > win.closes.getTime()) { out.state = 'closed';   return out; }

  if (phase === 'POST' && getConfigBool_('posttest_requires_attendance', true) &&
      !attendedWorkshop_(participantCode, workshop)) {
    out.state = 'needs_attendance';
    return out;
  }

  return out;
}

/** Both tests for every workshop, for the person signed in. */
function myTests_(ctx) {
  var me = findParticipantByEmail_(ctx.email);
  if (!me) { throw new HtpnError_('E_NOT_REGISTERED', 'Register before sitting a test.'); }
  var code = str_(me.participant_code);
  var now = Date.now();
  var out = [];
  listValues_('workshop').forEach(function (w) {
    out.push({
      workshop: w,
      pre : testStatusFor_(code, w, 'PRE', now),
      post: testStatusFor_(code, w, 'POST', now)
    });
  });
  return { workshops: out, participant_code: code, server_now: fmtStamp_(new Date()) };
}

/* ========================================================================== */
/* 3. SITTING THE TEST                                                        */
/* ========================================================================== */

/**
 * The paper itself. Refuses unless the test is open for this person, so a
 * participant cannot read the questions early by calling the server directly.
 */
function testPaper_(ctx, workshop, phase) {
  var me = findParticipantByEmail_(ctx.email);
  if (!me) { throw new HtpnError_('E_NOT_REGISTERED', 'Register before sitting a test.'); }
  phase = str_(phase).toUpperCase();
  if (phase !== 'PRE' && phase !== 'POST') {
    throw new HtpnError_('E_VALIDATION', 'Unknown test phase.');
  }

  var status = testStatusFor_(str_(me.participant_code), workshop, phase);
  if (status.state !== 'open') {
    throw new HtpnError_(stateToErrorCode_(status.state), JSON.stringify(status));
  }

  return {
    workshop: status.workshop,
    phase: phase,
    items: activeItemsFor_(workshop).map(itemPaperView_),
    likert: listOptionsForScreen_('likert5'),
    closes_at: status.closes_at,
    participant_code: str_(me.participant_code)
  };
}

/** Turns a blocked state into the error code the browser can translate. */
function stateToErrorCode_(state) {
  switch (state) {
    case 'no_items':         return 'E_TEST_NO_ITEMS';
    case 'no_session':       return 'E_TEST_NO_SESSION';
    case 'bad_session':      return 'E_SESSION_INCOMPLETE';
    case 'not_open':         return 'E_TEST_NOT_OPEN';
    case 'closed':           return 'E_TEST_CLOSED';
    case 'needs_attendance': return 'E_TEST_NEEDS_ATTENDANCE';
    case 'done':             return 'E_TEST_DONE';
    default:                 return 'E_SERVER';
  }
}

/** A dropdown list in the shape the test screen wants. */
function listOptionsForScreen_(name) {
  var rows = (getLists_()[name] || []);
  return rows.map(function (r) {
    return { value: str_(r.value), bm: str_(r.bm), en: str_(r.en) };
  });
}

/* -------------------------------------------------------------------------- */
/* Scoring                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * Works out the score for one submission.
 *
 * MCQ        1 if the chosen option number equals correct_option, else 0.
 * Likert5    the number chosen, 1 to 5; if the item is reverse_scored the
 *            score becomes (points + 1) - chosen, so that on every item a
 *            higher score means a more positive answer. Without this, a
 *            negatively worded item would pull the construct mean the wrong
 *            way and the scale would measure nothing.
 *
 * Returns the per-item rows to write and the aggregates for TestScores.
 */
function scoreSubmission_(items, answers) {
  var points = likertPoints_();
  var rows = [];
  var knowledgeRight = 0, knowledgeItems = 0;
  var sums = {}, counts = {};

  items.forEach(function (item) {
    var id = str_(item.item_id);
    var raw = answers[id];
    if (raw === undefined || raw === null || String(raw) === '') { return; }
    var chosen = parseInt(String(raw), 10);
    if (isNaN(chosen)) { return; }

    var type = str_(item.type);
    var construct = str_(item.construct);
    var score;

    if (type === 'MCQ') {
      var key = correctOptionNumber_(item);
      score = (key > 0 && chosen === key) ? 1 : 0;
      if (construct === 'knowledge') {
        knowledgeItems++;
        knowledgeRight += score;
      }
    } else {
      if (chosen < 1 || chosen > points) { return; }
      score = (str_(item.reverse_scored) === 'Yes') ? (points + 1 - chosen) : chosen;
      sums[construct] = (sums[construct] || 0) + score;
      counts[construct] = (counts[construct] || 0) + 1;
    }

    rows.push({ item_id: id, answer: chosen, score: score, construct: construct, type: type });
  });

  function mean(construct) {
    if (!counts[construct]) { return ''; }
    return Math.round((sums[construct] / counts[construct]) * 1000) / 1000;
  }

  return {
    rows: rows,
    items_answered: rows.length,
    knowledge_items: knowledgeItems,
    knowledge_score_pct: knowledgeItems
      ? Math.round((knowledgeRight / knowledgeItems) * 1000) / 10 : '',
    literacy_mean    : mean('AI literacy'),
    attitude_mean    : mean('attitude'),
    selfefficacy_mean: mean('self-efficacy')
  };
}

/**
 * Takes a completed paper, scores it, and writes it down.
 *
 * Everything that changes the Sheet happens inside one lock, and the window
 * and attempt rules are checked again inside that lock: thirty people
 * submitting at the end of a class must not be able to slip a second attempt
 * through the gap between the first check and the write.
 */
function submitTest_(ctx, workshop, phase, answers) {
  var me = findParticipantByEmail_(ctx.email);
  if (!me) { throw new HtpnError_('E_NOT_REGISTERED', 'Register before sitting a test.'); }
  var code = str_(me.participant_code);
  phase = str_(phase).toUpperCase();
  if (phase !== 'PRE' && phase !== 'POST') {
    throw new HtpnError_('E_VALIDATION', 'Unknown test phase.');
  }
  answers = answers || {};

  var status = testStatusFor_(code, workshop, phase);
  if (status.state !== 'open') {
    throw new HtpnError_(stateToErrorCode_(status.state), JSON.stringify(status));
  }

  var items = activeItemsFor_(workshop);
  var missing = items.filter(function (it) {
    var a = answers[str_(it.item_id)];
    return a === undefined || a === null || String(a) === '';
  }).map(function (it) { return str_(it.item_id); });

  if (missing.length) {
    // A half-finished paper is worse than no paper: it looks like data but
    // the construct means are computed over a different set of items from
    // everybody else's. Refuse it and say which questions are blank.
    throw new HtpnError_('E_TEST_INCOMPLETE', JSON.stringify({ missing: missing }));
  }

  return withLock_(function () {
    var again = testStatusFor_(code, workshop, phase);
    if (again.state !== 'open') {
      throw new HtpnError_(stateToErrorCode_(again.state), JSON.stringify(again));
    }

    var scored = scoreSubmission_(items, answers);
    var now = new Date();
    var w = str_(workshop).toUpperCase();
    var anchor = anchorSessionFor_(w, phase);
    var sessionId = anchor ? str_(anchor.session_id) : '';

    scored.rows.forEach(function (r) {
      appendObject_(SHEET.RESPONSES, {
        response_id: nextResponseId_(),
        participant_code: code,
        session_id: sessionId,
        workshop: w,
        phase: phase,
        item_id: r.item_id,
        answer: r.answer,
        score: r.score,
        submitted_at: now
      });
    });

    appendObject_(SHEET.SCORES, {
      participant_code: code,
      workshop: w,
      phase: phase,
      knowledge_score_pct: scored.knowledge_score_pct,
      literacy_mean: scored.literacy_mean,
      attitude_mean: scored.attitude_mean,
      selfefficacy_mean: scored.selfefficacy_mean,
      completed_at: now,
      items_answered: scored.items_answered,
      knowledge_items: scored.knowledge_items,
      updated_at: now
    });

    logAudit_('TEST_SUBMIT', SHEET.SCORES, code + '|' + w + '|' + phase, {
      items: scored.items_answered,
      knowledge_pct: scored.knowledge_score_pct,
      session: sessionId
    });

    return {
      ok: true,
      workshop: w,
      phase: phase,
      items_answered: scored.items_answered,
      submitted_at: fmtStamp_(now),
      result: resultForParticipant_(code, w, phase)
    };
  });
}

/* ========================================================================== */
/* 4. RESULTS                                                                 */
/* ========================================================================== */

/**
 * What a participant is allowed to see about their own performance.
 *
 * Controlled by show_test_score in Config:
 *   post_only  (default) nothing after the pre-test, the score and the change
 *              after the post-test
 *   always     the score after either test
 *   never      no score at either point, only "submitted"
 *
 * post_only is the default on purpose. Telling somebody their pre-test score
 * before the workshop invites them to study the questions rather than the
 * subject, and the pre-test is supposed to measure where they started.
 */
function resultForParticipant_(participantCode, workshop, phase) {
  var mode = str_(getConfig_('show_test_score', 'post_only')).toLowerCase();
  var out = { show: false, phase: phase, workshop: str_(workshop).toUpperCase() };
  if (mode === 'never') { return out; }
  if (mode === 'post_only' && phase !== 'POST') { return out; }

  var score = findScore_(participantCode, workshop, phase);
  if (!score) { return out; }
  out.show = true;
  out.knowledge_score_pct = score.knowledge_score_pct === '' ? null
    : Number(score.knowledge_score_pct);
  out.knowledge_items = Number(score.knowledge_items) || 0;

  if (phase === 'POST') {
    var pre = findScore_(participantCode, workshop, 'PRE');
    if (pre && pre.knowledge_score_pct !== '' && out.knowledge_score_pct !== null) {
      out.pre_knowledge_score_pct = Number(pre.knowledge_score_pct);
      out.change_pct = Math.round(
        (out.knowledge_score_pct - out.pre_knowledge_score_pct) * 10) / 10;
    }
  }
  return out;
}

/** Every score this participant has, for their own results screen. */
function myResults_(ctx) {
  var me = findParticipantByEmail_(ctx.email);
  if (!me) { throw new HtpnError_('E_NOT_REGISTERED', 'Register first.'); }
  var code = str_(me.participant_code).toUpperCase();
  var mode = str_(getConfig_('show_test_score', 'post_only')).toLowerCase();

  var rows = readTable_(SHEET.SCORES).objects
    .filter(function (r) { return str_(r.participant_code).toUpperCase() === code; })
    .map(function (r) {
      var phase = str_(r.phase);
      var showScore = (mode === 'always') || (mode === 'post_only' && phase === 'POST');
      return {
        workshop: str_(r.workshop),
        phase: phase,
        completed_at: fmtStamp_(r.completed_at),
        items_answered: Number(r.items_answered) || 0,
        knowledge_score_pct: showScore && r.knowledge_score_pct !== ''
          ? Number(r.knowledge_score_pct) : null,
        show_score: showScore
      };
    });
  return { results: rows, show_mode: mode };
}

/* ========================================================================== */
/* 5. WHAT THE FACILITATOR SEES                                               */
/* ========================================================================== */

/**
 * How many of the people who attended a workshop have sat each test, and how
 * many are linked (have BOTH). The linked figure is the one that matters:
 * it is the sample size of the paired analysis.
 */
function testProgressFor_(ctx, workshop) {
  requireFacilitator_(ctx);
  var w = str_(workshop).toUpperCase();

  var sessionIds = {};
  readTable_(SHEET.SESSIONS).objects.forEach(function (s) {
    if (str_(s.workshop).toUpperCase() === w) { sessionIds[str_(s.session_id).toUpperCase()] = 1; }
  });
  var attended = {};
  readTable_(SHEET.ATTENDANCE).objects.forEach(function (a) {
    if (sessionIds[str_(a.session_id).toUpperCase()]) {
      attended[str_(a.participant_code).toUpperCase()] = 1;
    }
  });

  var pre = {}, post = {};
  readTable_(SHEET.SCORES).objects.forEach(function (r) {
    if (str_(r.workshop).toUpperCase() !== w) { return; }
    var c = str_(r.participant_code).toUpperCase();
    if (str_(r.phase).toUpperCase() === 'PRE')  { pre[c] = 1; }
    if (str_(r.phase).toUpperCase() === 'POST') { post[c] = 1; }
  });

  var linked = Object.keys(pre).filter(function (c) { return post[c]; });
  // Somebody who sat a test but never checked in: worth knowing about, since
  // it usually means a check-in was missed rather than a test was faked.
  var testedNotAttended = Object.keys(pre).concat(Object.keys(post))
    .filter(function (c, i, arr) { return arr.indexOf(c) === i && !attended[c]; });

  return {
    workshop: w,
    attended: Object.keys(attended).length,
    pre_done: Object.keys(pre).length,
    post_done: Object.keys(post).length,
    linked: linked.length,
    tested_but_not_checked_in: testedNotAttended.length,
    pre_window : windowSummary_(w, 'PRE'),
    post_window: windowSummary_(w, 'POST'),
    item_count : activeItemsFor_(w).length
  };
}

function windowSummary_(workshop, phase) {
  var win = testWindow_(workshop, phase);
  if (!win) { return { opens_at: '', closes_at: '', anchor_session: '', anchor_is_flagged: false }; }
  return {
    opens_at: fmtStamp_(win.opens),
    closes_at: fmtStamp_(win.closes),
    anchor_session: str_(win.anchor.session_id),
    anchor_is_flagged: win.anchor_is_flagged
  };
}

/**
 * The same figures for every workshop at once, so the facilitator's screen
 * needs one call rather than three. Each workshop re-reads the tables; with
 * three workshops and a few thousand rows that is well inside the Apps Script
 * time limit, and it keeps the code obvious.
 */
function testProgressAll_(ctx) {
  requireFacilitator_(ctx);
  return {
    progress: listValues_('workshop').map(function (w) {
      return testProgressFor_(ctx, w);
    })
  };
}
