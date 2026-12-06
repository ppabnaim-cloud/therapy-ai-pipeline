/**
 * ============================================================================
 * Setup.gs  --  THE DATABASE DEFINITION AND THE ONE-CLICK SETUP
 * HIO Training & Impact Evaluation System, HTPN Kajang (Stage 1)
 *
 * This file is the single place where the shape of the database is written
 * down. setupSystem() is safe to run again at any time: it creates what is
 * missing and NEVER deletes or overwrites data you already have.
 *
 * Run it from the Sheet menu:  HIO Admin > Create or repair sheets
 * ============================================================================
 */

/* ========================================================================== */
/* 1. THE TABLES AND THEIR COLUMNS                                            */
/*    Columns marked (+) are additions to the original specification; the     */
/*    reason is given in the comment. They are appended at the end of each    */
/*    table so the specified column order is preserved.                       */
/* ========================================================================== */

function SCHEMA_() {
  return [
    {
      name: SHEET.PARTICIPANTS,
      note: 'Identifiable. Admin access only. Never share this spreadsheet.',
      headers: [
        'participant_code', 'full_name', 'email',
        'consent_research', 'consent_timestamp',
        'cadre', 'grade', 'department', 'unit',
        'years_in_service_band', 'age_band', 'gender',
        'prior_ai_use', 'registered_on',
        // (+) the specification asks for TWO separate consent tick boxes;
        //     only the research one had a column, so training consent is here.
        'consent_training', 'consent_training_timestamp',
        // (+) free text for the "Other (specify)" cadre option
        'cadre_other',
        // (+) housekeeping: Active / Inactive / Withdrawn, and an edit trail
        'status', 'last_updated', 'updated_by'
      ],
      wide: ['full_name', 'email', 'department', 'unit', 'cadre_other']
    },
    {
      name: SHEET.DENOMINATOR,
      note: 'Monthly HR headcount. The denominator for the 85% target.',
      headers: ['department', 'cadre', 'headcount', 'as_of_date',
                'uploaded_by', 'uploaded_at'],   // (+) provenance of the upload
      wide: ['department']
    },
    {
      name: SHEET.SESSIONS,
      note: 'One row per class.',
      headers: ['session_id', 'workshop', 'session_number', 'date',
                'start_time', 'end_time', 'venue', 'mode',
                'facilitator_email', 'capacity', 'checkin_token', 'token_expires',
                // (+) Stage 3 must know which class is the LAST of a workshop
                //     in order to open the post-test window.
                'is_final_session',
                // (+) Planned / Open / Closed / Cancelled, and an edit trail
                'status', 'created_by', 'created_at'],
      wide: ['venue', 'facilitator_email']
    },
    {
      name: SHEET.ATTENDANCE,
      note: 'One row per person per class.',
      headers: ['attendance_id', 'session_id', 'participant_code',
                'checkin_time', 'method', 'checked_in_by'],
      wide: ['checked_in_by']
    },
    {
      name: SHEET.ITEMS,
      note: 'The item bank. Edited by Admin in Stage 3, never in code.',
      headers: ['item_id', 'workshop', 'construct', 'item_text_bm', 'item_text_en',
                'type', 'options_json', 'correct_option', 'active',
                // (+) negatively worded attitude items must be reverse scored
                'reverse_scored',
                // (+) display order, and a retirement trail for the item bank
                'sort_order', 'created_by', 'created_at', 'retired_at'],
      wide: ['item_text_bm', 'item_text_en', 'options_json']
    },
    {
      name: SHEET.RESPONSES,
      note: 'Item-level answers. The long-format research export.',
      headers: ['response_id', 'participant_code', 'session_id', 'workshop',
                'phase', 'item_id', 'answer', 'score', 'submitted_at']
    },
    {
      name: SHEET.SCORES,
      note: 'Calculated in Stage 3. Do not type into this sheet by hand.',
      headers: ['participant_code', 'workshop', 'phase',
                'knowledge_score_pct', 'literacy_mean', 'attitude_mean',
                'selfefficacy_mean', 'completed_at',
                // (+) needed to judge whether a scale was complete enough to use
                'items_answered', 'knowledge_items', 'updated_at']
    },
    {
      name: SHEET.FEEDBACK,
      note: 'Shown straight after the post-test.',
      headers: ['feedback_id', 'participant_code', 'session_id',
                'overall_rating', 'relevance', 'facilitator', 'pace', 'nps',
                'most_useful', 'improve', 'submitted_at'],
      wide: ['most_useful', 'improve']
    },
    {
      name: SHEET.OUTPUTS,
      note: 'Apps, dashboards and notebooks built by participants.',
      headers: ['output_id', 'participant_code', 'team_members', 'workshop',
                'output_type', 'title', 'problem_statement', 'link', 'department',
                'status', 'date_deployed', 'primary_metric',
                'baseline_value', 'baseline_period', 'current_value',
                'measurement_period', 'jpict_status', 'kik_status', 'myipo_status',
                'last_updated',
                'created_at', 'updated_by'],   // (+) edit trail
      wide: ['team_members', 'title', 'problem_statement', 'link', 'primary_metric']
    },
    {
      name: SHEET.FOLLOWUP,
      note: 'Sent automatically 90 days after a workshop (Stage 4).',
      headers: [
        // (+) a primary key, so a duplicate submission can be identified
        'followup_id',
        'participant_code', 'workshop', 'still_using_ai_weekly', 'uses',
        'hours_saved_per_week_self_report', 'output_still_in_use',
        'barriers', 'submitted_at',
        // (+) Stage 4: the row is created when the invitation goes out, so the
        //     nightly sweep can tell who has been asked and who has replied.
        //     Without these the sweep would email the same person every night.
        'due_date', 'invited_at', 'reminded_at', 'invite_status'],
      wide: ['uses', 'barriers']
    },
    {
      name: SHEET.ROLES,
      note: 'Admin and Facilitator grants. Registered staff are Participants automatically.',
      headers: ['email', 'role', 'full_name', 'active', 'added_on', 'added_by', 'notes'],
      wide: ['email', 'full_name', 'notes']
    },
    {
      name: SHEET.LABELS,
      note: 'Every word on the screen. Edit the bm / en columns to retranslate.',
      headers: ['key', 'bm', 'en', 'screen', 'notes'],
      wide: ['key', 'bm', 'en', 'notes']
    },
    {
      name: SHEET.LISTS,
      note: 'Every dropdown. Add a department here, not in the code.',
      headers: ['list_name', 'value_code', 'label_bm', 'label_en', 'sort_order', 'active'],
      wide: ['value_code', 'label_bm', 'label_en']
    },
    {
      name: SHEET.CONFIG,
      note: 'Switches and rules: the 85% target, test windows, token seconds.',
      headers: ['key', 'value', 'description'],
      wide: ['key', 'description']
    },
    {
      name: SHEET.AUDIT,
      note: 'Append only. Never edit or delete rows in this sheet.',
      headers: ['timestamp', 'user_email', 'action', 'sheet', 'record_id', 'details'],
      wide: ['user_email', 'details']
    }
  ];
}

/* ========================================================================== */
/* 2. THE DROPDOWN LISTS (seeded once, then owned by Admin)                    */
/*    [list_name, value_code, label_bm, label_en, sort_order]                  */
/*    value_code is what is STORED. label_bm / label_en are what is SHOWN.     */
/* ========================================================================== */

function DEFAULT_LISTS_() {
  var L = [];
  function add(list, rows) {
    rows.forEach(function (r, i) { L.push([list, r[0], r[1], r[2], i + 1]); });
  }

  add('yes_no', [
    ['Yes', 'Ya', 'Yes'],
    ['No', 'Tidak', 'No']
  ]);
  add('yes_no_na', [
    ['Yes', 'Ya', 'Yes'],
    ['No', 'Tidak', 'No'],
    ['NA', 'Tidak berkenaan', 'Not applicable']
  ]);
  add('role', [
    ['Admin', 'Admin', 'Admin'],
    ['Facilitator', 'Fasilitator', 'Facilitator'],
    ['Participant', 'Peserta', 'Participant']
  ]);
  add('cadre', [
    ['Specialist', 'Pakar', 'Specialist'],
    ['Medical Officer', 'Pegawai Perubatan', 'Medical Officer'],
    ['House Officer', 'Pegawai Perubatan Siswazah', 'House Officer'],
    ['Pharmacist', 'Ahli Farmasi', 'Pharmacist'],
    ['Provisional Pharmacist', 'Ahli Farmasi Sementara', 'Provisional Pharmacist'],
    ['Staff Nurse', 'Jururawat', 'Staff Nurse'],
    ['Community Nurse', 'Jururawat Masyarakat', 'Community Nurse'],
    ['Assistant Medical Officer (Medical Assistant)', 'Penolong Pegawai Perubatan', 'Assistant Medical Officer'],
    ['Allied Health', 'Kesihatan Bersekutu', 'Allied Health'],
    ['Administrative', 'Pentadbiran', 'Administrative'],
    ['Other (specify)', 'Lain-lain (nyatakan)', 'Other (specify)']
  ]);
  // Replace this seed list with the real HTPN department list before go-live.
  add('department', [
    ['Emergency & Trauma', 'Kecemasan & Trauma', 'Emergency & Trauma'],
    ['Anaesthesiology & Intensive Care', 'Anestesiologi & Rawatan Rapi', 'Anaesthesiology & Intensive Care'],
    ['Internal Medicine', 'Perubatan Dalaman', 'Internal Medicine'],
    ['General Surgery', 'Pembedahan Am', 'General Surgery'],
    ['Orthopaedics', 'Ortopedik', 'Orthopaedics'],
    ['Paediatrics', 'Pediatrik', 'Paediatrics'],
    ['Obstetrics & Gynaecology', 'Obstetrik & Ginekologi', 'Obstetrics & Gynaecology'],
    ['Pathology', 'Patologi', 'Pathology'],
    ['Radiology', 'Radiologi', 'Radiology'],
    ['Psychiatry & Mental Health', 'Psikiatri & Kesihatan Mental', 'Psychiatry & Mental Health'],
    ['Rehabilitation Medicine', 'Perubatan Rehabilitasi', 'Rehabilitation Medicine'],
    ['Pharmacy', 'Farmasi', 'Pharmacy'],
    ['Nursing', 'Kejururawatan', 'Nursing'],
    ['Dietetics & Food Service', 'Dietetik & Sajian', 'Dietetics & Food Service'],
    ['Medical Records', 'Rekod Perubatan', 'Medical Records'],
    ['Quality & Patient Safety', 'Kualiti & Keselamatan Pesakit', 'Quality & Patient Safety'],
    ['Healthcare Intelligence Office', 'Pejabat Kepintaran Penjagaan Kesihatan', 'Healthcare Intelligence Office'],
    ['Administration & Finance', 'Pentadbiran & Kewangan', 'Administration & Finance'],
    ['Other', 'Lain-lain', 'Other']
  ]);
  add('years_band', [
    ['<1', 'Kurang 1 tahun', 'Less than 1 year'],
    ['1-4', '1-4 tahun', '1-4 years'],
    ['5-9', '5-9 tahun', '5-9 years'],
    ['10-19', '10-19 tahun', '10-19 years'],
    ['20+', '20 tahun dan ke atas', '20 years or more']
  ]);
  add('age_band', [
    ['<25', 'Bawah 25', 'Under 25'],
    ['25-34', '25-34', '25-34'],
    ['35-44', '35-44', '35-44'],
    ['45-54', '45-54', '45-54'],
    ['55+', '55 dan ke atas', '55 and above']
  ]);
  add('gender', [
    ['Female', 'Perempuan', 'Female'],
    ['Male', 'Lelaki', 'Male'],
    ['Prefer not to say', 'Tidak mahu menyatakan', 'Prefer not to say']
  ]);
  add('prior_ai_use', [
    ['None', 'Tiada', 'None'],
    ['Occasional', 'Kadang-kadang', 'Occasional'],
    ['Weekly', 'Mingguan', 'Weekly'],
    ['Daily', 'Harian', 'Daily']
  ]);
  add('participant_status', [
    ['Active', 'Aktif', 'Active'],
    ['Inactive', 'Tidak aktif', 'Inactive'],
    ['Withdrawn', 'Menarik diri', 'Withdrawn']
  ]);
  add('workshop', [
    ['W1', 'W1: Gemini & NotebookLM', 'W1: Gemini & NotebookLM'],
    ['W2', 'W2: Gemini dalam Sheets, papan pemuka & Google Sites', 'W2: Gemini in Sheets, dashboards & Google Sites'],
    ['W3', 'W3: Pembangunan aplikasi web', 'W3: Web app development']
  ]);
  add('mode', [
    ['in-person', 'Bersemuka', 'In person'],
    ['online', 'Dalam talian', 'Online']
  ]);
  add('session_status', [
    ['Planned', 'Dirancang', 'Planned'],
    ['Open', 'Dibuka', 'Open'],
    ['Closed', 'Ditutup', 'Closed'],
    ['Cancelled', 'Dibatalkan', 'Cancelled']
  ]);
  add('method', [
    ['QR', 'Kod QR', 'QR code'],
    ['manual', 'Manual oleh fasilitator', 'Manual by facilitator']
  ]);
  add('construct', [
    ['knowledge', 'Pengetahuan', 'Knowledge'],
    ['AI literacy', 'Literasi AI', 'AI literacy'],
    ['attitude', 'Sikap', 'Attitude'],
    ['self-efficacy', 'Efikasi diri', 'Self-efficacy']
  ]);
  add('item_type', [
    ['MCQ', 'Soalan objektif', 'Multiple choice'],
    ['Likert5', 'Skala Likert 5 mata', '5-point Likert']
  ]);
  // The shared 5-point scale every Likert question uses. Reword it here and
  // every question changes with it. If you add or remove a point, change
  // likert_points in Config to match.
  add('likert5', [
    ['1', '1 - Sangat tidak setuju', '1 - Strongly disagree'],
    ['2', '2 - Tidak setuju', '2 - Disagree'],
    ['3', '3 - Neutral', '3 - Neutral'],
    ['4', '4 - Setuju', '4 - Agree'],
    ['5', '5 - Sangat setuju', '5 - Strongly agree']
  ]);
  add('phase', [
    ['PRE', 'Pra-ujian', 'Pre-test'],
    ['POST', 'Pasca-ujian', 'Post-test'],
    ['FOLLOWUP_3M', 'Susulan 3 bulan', '3-month follow-up']
  ]);
  add('pace', [
    ['Too slow', 'Terlalu perlahan', 'Too slow'],
    ['Right', 'Sesuai', 'Just right'],
    ['Too fast', 'Terlalu cepat', 'Too fast']
  ]);
  add('rating5', [
    ['1', '1 - Sangat lemah', '1 - Very poor'],
    ['2', '2 - Lemah', '2 - Poor'],
    ['3', '3 - Sederhana', '3 - Fair'],
    ['4', '4 - Baik', '4 - Good'],
    ['5', '5 - Sangat baik', '5 - Very good']
  ]);
  var nps = [];
  for (var n = 0; n <= 10; n++) { nps.push([String(n), String(n), String(n)]); }
  add('nps', nps);
  // Where a follow-up invitation has got to. Written by the nightly sweep.
  add('invite_status', [
    ['Pending', 'Menunggu', 'Pending'],
    ['Invited', 'Dijemput', 'Invited'],
    ['Reminded', 'Diingatkan', 'Reminded'],
    ['Answered', 'Dijawab', 'Answered'],
    ['Closed', 'Ditutup', 'Closed'],
    ['Failed', 'Gagal dihantar', 'Could not be sent']
  ]);
  // Stage 5: who counts as "trained" for the 85% target. The dashboard prints
  // the one in force beside the number, because the number means a different
  // thing under each of these and the difference is not small.
  add('target_definition', [
    ['registered', 'Berdaftar dalam sistem', 'Registered in the system'],
    ['attended_any', 'Hadir sekurang-kurangnya satu kelas', 'Attended at least one class'],
    ['completed_workshop', 'Menamatkan sekurang-kurangnya satu bengkel', 'Completed at least one workshop']
  ]);
  add('output_type', [
    ['NotebookLM notebook', 'Buku nota NotebookLM', 'NotebookLM notebook'],
    ['Dashboard', 'Papan pemuka', 'Dashboard'],
    ['Google Site', 'Google Site', 'Google Site'],
    ['Web app', 'Aplikasi web', 'Web app'],
    ['Game', 'Permainan', 'Game'],
    ['Other', 'Lain-lain', 'Other']
  ]);
  add('output_status', [
    ['Prototype', 'Prototaip', 'Prototype'],
    ['Pilot', 'Rintis', 'Pilot'],
    ['In routine use', 'Digunakan secara rutin', 'In routine use'],
    ['Retired', 'Tidak lagi digunakan', 'Retired']
  ]);
  add('gov_status', [
    ['Not applicable', 'Tidak berkenaan', 'Not applicable'],
    ['Planned', 'Dirancang', 'Planned'],
    ['Submitted', 'Dihantar', 'Submitted'],
    ['Approved', 'Diluluskan', 'Approved'],
    ['Registered', 'Didaftarkan', 'Registered']
  ]);
  return L;
}

function defaultListsAsMap_() {
  var out = {};
  DEFAULT_LISTS_().forEach(function (r) {
    if (!out[r[0]]) { out[r[0]] = []; }
    out[r[0]].push({ value: r[1], bm: r[2], en: r[3], sort: r[4] });
  });
  return out;
}

/* ========================================================================== */
/* 3. CONFIG DEFAULTS                                                         */
/* ========================================================================== */

function DEFAULT_CONFIG_() {
  return [
    ['target_pct', 0.85, 'Share of HTPN clinical staff to be trained (0-1).'],
    ['allowed_email_domain', 'moh.gov.my', 'Only this email domain may register. Blank = any.'],
    ['default_language', 'bm', 'Language the app opens in: bm or en.'],
    ['participant_code_prefix', 'HTPN-P-', 'Prefix of the pseudonymous participant code.'],
    ['participant_code_digits', 5, 'Number of digits after the prefix, e.g. 5 gives HTPN-P-00001.'],
    ['organisation_name', 'Hospital Tengku Permaisuri Norashikin, Kajang', 'Shown in the app footer and in exports.'],
    ['unit_name', 'Healthcare Intelligence Office (HIO)', 'The team running the programme.'],
    ['admin_bootstrap_email', '', 'Extra Admin emails, comma separated. Use only if you are locked out.'],
    ['support_email', '', 'Where users should write if something is wrong.'],
    ['checkin_token_seconds', 60, 'Stage 2: how often the check-in QR code changes.'],
    ['checkin_token_grace_windows', 1, 'Stage 2: how many expired windows are still accepted (clock drift).'],
    ['session_code_prefix', 'HTPN-S-', 'Prefix of the session id.'],
    ['session_code_digits', 5, 'Digits after the session prefix, e.g. HTPN-S-00001.'],
    ['attendance_code_prefix', 'HTPN-A-', 'Prefix of the attendance id.'],
    ['attendance_code_digits', 6, 'Digits after the attendance prefix.'],
    ['checkin_opens_minutes_before', 30, 'Check-in opens this many minutes before the class starts.'],
    ['checkin_closes_minutes_after', 30, 'Check-in closes this many minutes after the class ends.'],
    ['facilitator_poll_seconds', 10, 'How often the facilitator screen refreshes the live list.'],
    ['webapp_url', '', 'Only set this if the QR code points at the wrong address. Blank = work it out automatically.'],
    ['pretest_open_hours_before', 24, 'Stage 3: pre-test opens this many hours before the session starts.'],
    ['pretest_close_minutes_after_start', 15, 'Stage 3: pre-test closes this many minutes after the start time.'],
    ['posttest_open_minutes_before_end', 30, 'Stage 3: post-test opens in the last N minutes of the final session.'],
    ['posttest_close_hours_after', 48, 'Stage 3: post-test closes this many hours after the final session ends.'],
    ['test_attempts_allowed', 1, 'Stage 3: attempts per participant per phase per workshop.'],
    ['posttest_requires_attendance', 'TRUE', 'Stage 3: refuse a post-test from somebody with no attendance for that workshop.'],
    ['show_test_score', 'post_only', 'Stage 3: when a participant sees their own score: post_only, always or never.'],
    ['likert_points', 5, 'Stage 3: points on the Likert scale. Reverse scoring uses (points + 1) - answer.'],
    ['item_code_prefix', 'HTPN-I-', 'Prefix of the question id in the item bank.'],
    ['item_code_digits', 4, 'Digits after the item prefix, e.g. HTPN-I-0001.'],
    ['response_code_prefix', 'HTPN-R-', 'Prefix of the answer id.'],
    ['response_code_digits', 7, 'Digits after the answer prefix.'],
    ['followup_days', 90, 'Stage 4: days after workshop completion to send the follow-up survey.'],
    ['followup_reminder_days', 97, 'Stage 4: days after completion to send one reminder.'],
    ['followup_close_days', 150, 'Stage 4: the follow-up survey stops accepting answers this many days after completion.'],
    ['followup_emails_per_run', 80, 'Stage 4: most emails one nightly run will send. Keeps well inside the Gmail quota.'],
    ['followup_send_enabled', 'FALSE', 'Stage 4: set to TRUE only when you are ready for real emails to go out.'],
    ['feedback_code_prefix', 'HTPN-F-', 'Prefix of the feedback id.'],
    ['feedback_code_digits', 6, 'Digits after the feedback prefix.'],
    ['output_code_prefix', 'HTPN-O-', 'Prefix of the output id.'],
    ['output_code_digits', 4, 'Digits after the output prefix.'],
    ['followup_code_prefix', 'HTPN-U-', 'Prefix of the follow-up id.'],
    ['followup_code_digits', 6, 'Digits after the follow-up prefix.'],
    ['outputs_require_baseline', 'TRUE', 'Stage 4: refuse a current value unless a baseline and its period were recorded first.'],
    ['target_definition', 'attended_any', 'Stage 5: who counts as trained for the 85% target: registered, attended_any or completed_workshop. The dashboard always shows which one is in force.'],
    ['denominator_stale_days', 45, 'Stage 5: warn when the HR headcount in StaffDenominator is older than this many days.'],
    ['dashboard_min_paired', 5, 'Stage 5: below this many paired pre/post participants, the gain figures are shown but marked as too few to interpret.'],
    ['research_export_requires_consent', 'TRUE', 'Stage 6: never export a participant whose consent_research is not Yes.'],
    ['setup_version', SETUP_VERSION, 'Which build of the setup script last ran. Do not edit.']
  ];
}

/* ========================================================================== */
/* 4. LABEL DEFAULTS (Bahasa Melayu / English)                                */
/*    [key, bm, en, screen]                                                   */
/*    Edit the Labels sheet to change any wording. Keys are never shown.      */
/* ========================================================================== */

function DEFAULT_LABELS_() {
  return [
    ['app_title', 'Sistem Latihan & Penilaian Impak HIO', 'HIO Training & Impact Evaluation System', 'all'],
    ['app_subtitle', 'Pejabat Kepintaran Penjagaan Kesihatan, HTPN Kajang', 'Healthcare Intelligence Office, HTPN Kajang', 'all'],
    ['lang_switch_to', 'English', 'Bahasa Melayu', 'all'],
    ['nav_home', 'Utama', 'Home', 'nav'],
    ['nav_register', 'Pendaftaran', 'Register', 'nav'],
    ['nav_profile', 'Profil Saya', 'My Profile', 'nav'],
    ['nav_admin', 'Admin', 'Admin', 'nav'],
    ['btn_save', 'Simpan', 'Save', 'all'],
    ['btn_submit', 'Hantar', 'Submit', 'all'],
    ['btn_cancel', 'Batal', 'Cancel', 'all'],
    ['btn_edit', 'Kemas kini', 'Edit', 'all'],
    ['btn_refresh', 'Muat semula', 'Refresh', 'all'],
    ['btn_close', 'Tutup', 'Close', 'all'],
    ['loading', 'Memuatkan...', 'Loading...', 'all'],
    ['saving', 'Menyimpan...', 'Saving...', 'all'],
    ['msg_saved', 'Berjaya disimpan.', 'Saved successfully.', 'all'],
    ['msg_registered', 'Pendaftaran berjaya. Kod peserta anda ditunjukkan di bawah.', 'Registration complete. Your participant code is shown below.', 'register'],
    ['required_marker', '*', '*', 'all'],
    ['opt_select', '— Pilih —', '— Select —', 'all'],
    ['tbl_no_rows', 'Tiada rekod.', 'No records.', 'all'],
    ['confirm_submit', 'Hantar maklumat ini?', 'Submit this information?', 'all'],

    ['home_hello', 'Selamat datang', 'Welcome', 'home'],
    ['home_your_code', 'Kod peserta anda', 'Your participant code', 'home'],
    ['home_role', 'Peranan', 'Role', 'home'],
    ['home_dept', 'Jabatan', 'Department', 'home'],
    ['home_not_registered', 'Anda belum berdaftar dalam program latihan ini.', 'You are not registered for this training programme yet.', 'home'],
    ['home_register_cta', 'Daftar sekarang', 'Register now'],
    ['home_profile_cta', 'Lihat / kemas kini profil', 'View / update my profile', 'home'],
    ['home_next_modules', 'Modul seterusnya', 'Coming next', 'home'],
    ['home_next_modules_text', 'Daftar kehadiran melalui kod QR, pra-ujian dan pasca-ujian, maklum balas, penyerahan hasil kerja dan papan pemuka pengurusan akan dibuka dalam peringkat pembangunan berikutnya.', 'QR check-in, pre- and post-tests, feedback, output submission and the management dashboard will be enabled in the next build stages.', 'home'],

    ['reg_title', 'Pendaftaran Peserta', 'Participant Registration', 'register'],
    ['reg_intro', 'Sila lengkapkan maklumat di bawah untuk menyertai program latihan AI HIO. Maklumat ini digunakan untuk pelaporan latihan dan, jika anda bersetuju, untuk penyelidikan.', 'Please complete the information below to join the HIO AI training programme. It is used for training reports and, if you agree, for research.', 'register'],
    ['reg_section_consent', '1. Persetujuan', '1. Consent', 'register'],
    ['reg_section_identity', '2. Maklumat Pengenalan', '2. Identity', 'register'],
    ['reg_section_work', '3. Maklumat Perkhidmatan', '3. Service details', 'register'],
    ['reg_section_background', '4. Latar Belakang AI', '4. AI background', 'register'],
    ['consent_privacy', 'Sistem ini TIDAK mengumpul data pesakit dan TIDAK mengumpul nombor kad pengenalan. Setiap peserta diberi kod tanpa nama (contoh: HTPN-P-00001) yang digunakan untuk semua analisis. Nama dan e-mel anda disimpan dalam satu helaian yang hanya boleh dibuka oleh Admin HIO.', 'This system does NOT collect patient data and does NOT collect IC (MyKad) numbers. Each participant receives a pseudonymous code (e.g. HTPN-P-00001) which is used for all analysis. Your name and email are held in a single sheet that only HIO Admins can open.', 'register'],
    ['consent_training_label', 'Saya bersetuju untuk menyertai program latihan ini dan memahami bahawa kehadiran serta keputusan ujian saya direkodkan untuk tujuan pelaporan latihan.', 'I agree to take part in this training programme and understand that my attendance and test results are recorded for training reporting.', 'register'],
    ['consent_research_label', 'Saya bersetuju data saya yang telah dinyahkenalan (tanpa nama dan e-mel) digunakan untuk penyelidikan, pembentangan dan penerbitan.', 'I agree that my de-identified data (without name or email) may be used for research, presentation and publication.', 'register'],
    ['consent_research_note', 'Anda tetap boleh mengikuti latihan walaupun tidak bersetuju dengan item penyelidikan. Jika tidak bersetuju, data anda akan dikecualikan sepenuhnya daripada eksport penyelidikan. Anda boleh menukar keputusan ini pada bila-bila masa melalui Profil Saya.', 'You may still attend the training if you decline the research item. If you decline, your data is excluded entirely from research exports. You may change this decision at any time under My Profile.', 'register'],
    ['consent_voluntary', 'Penyertaan adalah secara sukarela dan tidak mempengaruhi penilaian prestasi anda.', 'Participation is voluntary and does not affect your performance appraisal.', 'register'],

    ['f_full_name', 'Nama penuh', 'Full name', 'register'],
    ['f_email', 'E-mel rasmi', 'Official email', 'register'],
    ['f_email_note', 'Diambil secara automatik daripada akaun Google anda dan tidak boleh diubah.', 'Taken automatically from your Google account and cannot be changed.', 'register'],
    ['f_cadre', 'Kategori perkhidmatan', 'Cadre', 'register'],
    ['f_cadre_other', 'Nyatakan kategori perkhidmatan', 'Specify cadre', 'register'],
    ['f_grade', 'Gred', 'Grade', 'register'],
    ['f_grade_hint', 'Contoh: UD 44, UF 41, U 29, N 19', 'For example: UD 44, UF 41, U 29, N 19', 'register'],
    ['f_department', 'Jabatan', 'Department', 'register'],
    ['f_unit', 'Unit / Wad (jika ada)', 'Unit / Ward (optional)', 'register'],
    ['f_years_in_service_band', 'Tempoh perkhidmatan', 'Years in service', 'register'],
    ['f_age_band', 'Kumpulan umur', 'Age band', 'register'],
    ['f_gender', 'Jantina', 'Gender', 'register'],
    ['f_prior_ai_use', 'Penggunaan alat AI sebelum latihan ini', 'Use of AI tools before this training', 'register'],

    ['profile_title', 'Profil Saya', 'My Profile', 'profile'],
    ['profile_code', 'Kod peserta', 'Participant code', 'profile'],
    ['profile_registered_on', 'Tarikh pendaftaran', 'Registered on', 'profile'],
    ['profile_consent_research', 'Persetujuan penyelidikan', 'Research consent', 'profile'],
    ['profile_consent_on', 'Dikemas kini pada', 'Last updated on', 'profile'],
    ['profile_note', 'Anda boleh mengemas kini maklumat perkhidmatan dan menukar persetujuan penyelidikan anda di sini. Kod peserta dan e-mel tidak boleh diubah.', 'You may update your service details and change your research consent here. Your participant code and email cannot be changed.', 'profile'],
    ['profile_withdraw_warning', 'Jika anda menarik balik persetujuan penyelidikan, data anda akan dikecualikan daripada semua eksport penyelidikan pada masa hadapan.', 'If you withdraw research consent, your data will be excluded from all future research exports.', 'profile'],

    ['admin_title', 'Panel Admin', 'Admin Panel', 'admin'],
    ['admin_tab_roles', 'Peranan', 'Roles', 'admin'],
    ['admin_tab_participants', 'Peserta', 'Participants', 'admin'],
    ['admin_tab_audit', 'Log Audit', 'Audit Log', 'admin'],
    ['admin_tab_system', 'Sistem', 'System', 'admin'],
    ['admin_tab_quality', 'Kualiti Data', 'Data Quality', 'admin'],
    ['admin_roles_intro', 'Berikan peranan Admin atau Fasilitator di sini. Kakitangan yang mendaftar menjadi Peserta secara automatik dan tidak perlu disenaraikan.', 'Grant Admin or Facilitator here. Staff who register become Participants automatically and do not need to be listed.', 'admin'],
    ['admin_role_email', 'E-mel', 'Email', 'admin'],
    ['admin_role_role', 'Peranan', 'Role', 'admin'],
    ['admin_role_name', 'Nama', 'Name', 'admin'],
    ['admin_role_active', 'Aktif', 'Active', 'admin'],
    ['admin_role_added', 'Ditambah', 'Added', 'admin'],
    ['admin_role_save', 'Simpan peranan', 'Save role', 'admin'],
    ['admin_participants_intro', 'Senarai ini mengandungi nama dan e-mel. Ia hanya boleh dilihat oleh Admin dan tidak boleh dikongsi.', 'This list contains names and emails. It is visible to Admins only and must not be shared.', 'admin'],
    ['admin_audit_intro', '100 tindakan terkini. Helaian AuditLog menyimpan rekod penuh.', 'The latest 100 actions. The AuditLog sheet holds the full record.', 'admin'],
    ['admin_system_intro', 'Status helaian, bilangan rekod dan tetapan utama.', 'Sheet status, record counts and key settings.', 'admin'],
    ['admin_btn_setup', 'Cipta / betulkan helaian', 'Create or repair sheets', 'admin'],
    ['admin_btn_validation', 'Segarkan senarai & pengesahan', 'Refresh lists and validation', 'admin'],
    ['admin_quality_intro', 'Pemeriksaan kualiti data untuk Peringkat 1. Pemeriksaan penuh disediakan dalam papan pemuka Admin (Peringkat 5).', 'Stage 1 data quality checks. The full panel arrives with the Admin dashboard in Stage 5.', 'admin'],
    ['dq_duplicate_emails', 'E-mel berulang dalam helaian Participants', 'Duplicate emails in Participants', 'admin'],
    ['dq_missing_training_consent', 'Peserta tanpa persetujuan latihan', 'Participants without training consent', 'admin'],
    ['dq_missing_department', 'Peserta tanpa jabatan', 'Participants with no department', 'admin'],
    ['dq_cadre_other_blank', 'Kategori "Lain-lain" tanpa penjelasan', 'Cadre "Other" with no specified text', 'admin'],
    ['dq_unknown_department', 'Jabatan yang tiada dalam senarai', 'Departments not in the Lists sheet', 'admin'],
    ['atab_dashboard', 'Papan Pemuka', 'Dashboard', 'admin'],
    ['atab_denominator', 'Bilangan Staf (HR)', 'HR headcount', 'admin'],
    ['dash_title', 'Papan pemuka program', 'Programme dashboard', 'admin'],
    ['dash_generated', 'Dijana pada', 'Generated at', 'admin'],
    ['dash_target_title', 'Sasaran latihan', 'Training target', 'admin'],
    ['dash_trained', 'Dilatih', 'Trained', 'admin'],
    ['dash_of_staff', 'daripada staf', 'of staff', 'admin'],
    ['dash_target_line', 'Sasaran', 'Target', 'admin'],
    ['dash_status', 'Keadaan', 'Status', 'admin'],
    ['dash_shortfall', 'Lagi perlu dilatih', 'Still to train', 'admin'],
    ['dash_met', 'Sasaran dicapai', 'Target met', 'admin'],
    ['dash_not_met', 'Belum mencapai sasaran', 'Below target', 'admin'],
    ['dash_definition', 'Takrif "dilatih"', 'What "trained" counts as', 'admin'],
    ['dash_definition_note', 'Angka ini berubah besar mengikut takrif di atas. Jangan petik peratusan ini tanpa menyatakan takrifnya. Tukar di Config: target_definition.', 'This figure changes substantially with the definition above. Never quote the percentage without it. Change it in Config: target_definition.', 'admin'],
    ['dash_no_denominator', 'Helaian StaffDenominator kosong, jadi tiada peratusan boleh dikira. Tampal fail bilangan staf HR ke dalam helaian itu.', 'StaffDenominator is empty, so no percentage can be calculated. Paste the HR headcount file into that sheet.', 'admin'],
    ['dash_denominator_stale', 'Bilangan staf HR sudah lama. Minta fail terkini daripada HR.', 'The HR headcount is out of date. Ask HR for the current file.', 'admin'],
    ['dash_denominator_many_dates', 'Terdapat lebih daripada satu as_of_date dalam StaffDenominator. Fail baharu mungkin ditambah, bukan digantikan, jadi jumlah staf mungkin berganda.', 'StaffDenominator holds more than one as_of_date. A new file was probably appended rather than replacing the old one, so the headcount may be double-counted.', 'admin'],
    ['dash_by_department', 'Liputan mengikut jabatan', 'Coverage by department', 'admin'],
    ['dash_by_cadre', 'Liputan mengikut kategori perkhidmatan', 'Coverage by cadre', 'admin'],
    ['dash_coverage_note', 'Liputan terburuk didahulukan. Pengangka datang daripada sistem ini, penyebut daripada HR; nama jabatan yang tidak sepadan ditandakan.', 'Worst coverage first. The numerator comes from this system and the denominator from HR; department names that do not match are flagged.', 'admin'],
    ['dash_no_headcount', 'tiada bilangan HR', 'no HR headcount', 'admin'],
    ['dash_no_trainees', 'belum ada yang dilatih', 'nobody trained yet', 'admin'],
    ['dash_over_headcount', 'melebihi bilangan HR', 'more trained than staff', 'admin'],
    ['dash_nobody_here', 'Tiada data untuk dipaparkan lagi.', 'Nothing to show yet.', 'admin'],
    ['dash_funnel', 'Corong latihan', 'Training funnel', 'admin'],
    ['dash_funnel_note', 'Setiap peringkat mengira ORANG yang berlainan, bukan baris, dan setiap peringkat ialah subset peringkat pertama.', 'Each stage counts distinct PEOPLE, not rows, and every stage is a subset of the first.', 'admin'],
    ['funnel_registered', 'Berdaftar', 'Registered', 'admin'],
    ['funnel_attended', 'Hadir sekurang-kurangnya satu kelas', 'Attended at least one class', 'admin'],
    ['funnel_pretest', 'Menjawab pra-ujian', 'Sat a pre-test', 'admin'],
    ['funnel_posttest', 'Menjawab pasca-ujian', 'Sat a post-test', 'admin'],
    ['funnel_paired', 'Pra DAN pasca (pasangan lengkap)', 'Both pre and post (paired)', 'admin'],
    ['funnel_feedback', 'Memberi maklum balas', 'Gave feedback', 'admin'],
    ['funnel_output', 'Mendaftarkan hasil kerja', 'Registered an output', 'admin'],
    ['funnel_followup', 'Menjawab soal selidik 90 hari', 'Answered the 90-day survey', 'admin'],
    ['dash_gain', 'Perubahan pra ke pasca', 'Pre to post change', 'admin'],
    ['dash_gain_note', 'Dikira HANYA untuk mereka yang menjawab KEDUA-DUA ujian. Perubahan yang dikira merentas dua kumpulan orang yang berbeza bukan perubahan.', 'Calculated ONLY for people who sat BOTH tests. A change calculated across two different groups of people is not a change.', 'admin'],
    ['dash_paired', 'Pasangan lengkap', 'Paired', 'admin'],
    ['dash_pre_only', 'Pra sahaja', 'Pre only', 'admin'],
    ['dash_post_only', 'Pasca sahaja', 'Post only', 'admin'],
    ['dash_too_few', 'Terlalu sedikit pasangan untuk ditafsir. Angka ditunjukkan supaya anda tahu keadaannya, bukan untuk dilaporkan.', 'Too few pairs to interpret. The figures are shown so you know where things stand, not for reporting.', 'admin'],
    ['dash_no_pairs', 'Belum ada sesiapa yang menjawab kedua-dua ujian untuk bengkel ini.', 'Nobody has sat both tests for this workshop yet.', 'admin'],
    ['gain_knowledge', 'Pengetahuan', 'Knowledge', 'admin'],
    ['gain_literacy', 'Celik AI', 'AI literacy', 'admin'],
    ['gain_attitude', 'Sikap', 'Attitude', 'admin'],
    ['gain_selfefficacy', 'Keyakinan diri', 'Self-efficacy', 'admin'],
    ['dash_pre', 'Pra', 'Pre', 'admin'],
    ['dash_post', 'Pasca', 'Post', 'admin'],
    ['dash_change', 'Perubahan', 'Change', 'admin'],
    ['dash_improved', 'Meningkat', 'Went up', 'admin'],
    ['dash_unchanged', 'Tiada perubahan', 'Unchanged', 'admin'],
    ['dash_worsened', 'Menurun', 'Went down', 'admin'],
    ['dash_scale_pct', 'peratus betul', 'per cent correct', 'admin'],
    ['dash_scale_likert', 'min skala 1-%MAX%', 'mean on a 1-%MAX% scale', 'admin'],
    ['dash_activity', 'Aktiviti setakat ini', 'Activity so far', 'admin'],
    ['dash_sessions_held', 'Kelas telah diadakan', 'Classes held', 'admin'],
    ['dash_sessions_total', 'Kelas dijadualkan', 'Classes scheduled', 'admin'],
    ['dash_attendance_rows', 'Rekod kehadiran', 'Attendance records', 'admin'],
    ['dash_participants', 'Peserta berdaftar', 'Registered participants', 'admin'],
    ['dash_withdrawn', 'Menarik diri', 'Withdrawn', 'admin'],
    ['dash_research_consent', 'Bersetuju untuk penyelidikan', 'Consented to research', 'admin'],
    ['dash_table_view', 'Papar sebagai jadual', 'Show as a table', 'admin'],
    ['dash_chart_view', 'Papar sebagai carta', 'Show as a chart', 'admin'],
    ['den_title', 'Bilangan staf HR (penyebut sasaran)', 'HR headcount (the target denominator)', 'admin'],
    ['den_how', 'Tampal fail establismen bulanan HR terus ke dalam helaian StaffDenominator: satu baris bagi setiap jabatan dan kategori perkhidmatan. GANTIKAN baris lama, jangan tambah di bawahnya. Kemudian pilih HIO Admin → Cap bilangan staf HR bulan ini.', 'Paste the monthly HR establishment file straight into the StaffDenominator sheet: one row per department and cadre. REPLACE the old rows, do not append below them. Then choose HIO Admin → Stamp this month\'s HR headcount.', 'admin'],
    ['den_total', 'Jumlah staf', 'Total staff', 'admin'],
    ['den_as_of', 'Setakat', 'As of', 'admin'],
    ['den_age', 'Umur data', 'Age of the data', 'admin'],
    ['den_days', 'hari', 'days', 'admin'],
    ['den_rows', 'Baris', 'Rows', 'admin'],
    ['den_unstamped', 'Baris tanpa cap muat naik', 'Rows with no upload stamp', 'admin'],
    ['den_department', 'Jabatan', 'Department', 'admin'],
    ['den_cadre', 'Kategori', 'Cadre', 'admin'],
    ['den_headcount', 'Bilangan', 'Headcount', 'admin'],
    ['den_uploaded_by', 'Dimuat naik oleh', 'Uploaded by', 'admin'],
    ['den_empty', 'Helaian StaffDenominator masih kosong.', 'The StaffDenominator sheet is still empty.', 'admin'],
    ['dq_title', 'Pemeriksaan kualiti data', 'Data quality checks', 'admin'],
    ['dq_intro', 'Jalankan ini sebelum setiap laporan bulanan. Kritikal bermaksud satu angka pada papan pemuka memang salah sekarang.', 'Run this before every monthly report. Critical means a figure on the dashboard is wrong right now.', 'admin'],
    ['dq_critical', 'Kritikal', 'Critical', 'admin'],
    ['dq_warning', 'Amaran', 'Warning', 'admin'],
    ['dq_info', 'Maklumat', 'For information', 'admin'],
    ['dq_checks_clean', 'pemeriksaan bersih', 'checks clean', 'admin'],
    // The three counts at the top of the panel are counts of FINDINGS, while
    // "checks clean" counts CHECKS. Two different units side by side read as a
    // contradiction, so each count states how many checks its findings came from.
    ['dq_in_checks', 'dalam %N% pemeriksaan', 'in %N% checks', 'admin'],
    ['dq_everything_clean', 'Semua pemeriksaan bersih.', 'Every check is clean.', 'admin'],
    ['dq_and_more', 'dan %N% lagi', 'and %N% more', 'admin'],
    ['dq_what_to_do', 'Apa yang perlu dibuat', 'What to do', 'admin'],
    ['dqg_people', 'Peserta', 'People', 'admin'],
    ['dqg_denominator', 'Penyebut HR', 'The HR denominator', 'admin'],
    ['dqg_sessions', 'Kelas dan kehadiran', 'Classes and attendance', 'admin'],
    ['dqg_tests', 'Ujian', 'Tests', 'admin'],
    ['dqg_stage4', 'Maklum balas, hasil kerja, susulan', 'Feedback, outputs, follow-up', 'admin'],
    ['dqg_privacy', 'Imbasan privasi', 'Privacy sweep', 'admin'],
    ['dq_unknown_cadre', 'Kategori perkhidmatan yang tiada dalam senarai', 'Cadres not in the Lists sheet', 'admin'],
    ['dq_unknown_cadre_fix', 'Betulkan ejaan dalam Participants, atau tambah kategori itu ke helaian Lists.', 'Correct the spelling in Participants, or add that cadre to the Lists sheet.', 'admin'],
    ['dq_denominator_missing', 'Tiada bilangan staf HR', 'No HR headcount at all', 'admin'],
    ['dq_denominator_missing_fix', 'Tampal fail establismen HR ke dalam helaian StaffDenominator.', 'Paste the HR establishment file into the StaffDenominator sheet.', 'admin'],
    ['dq_denominator_over', 'Lebih ramai dilatih daripada bilangan staf', 'More people trained than the department has staff', 'admin'],
    ['dq_denominator_over_fix', 'Nama jabatan tidak sepadan, atau bilangan HR sudah lapuk. Semak kedua-duanya sebelum memetik peratusan jabatan itu.', 'Either the department names do not match or the HR headcount is out of date. Check both before quoting that department\'s percentage.', 'admin'],
    ['dq_denominator_orphan_dept', 'Jabatan dengan peserta tetapi tiada bilangan HR', 'Departments with trainees but no HR headcount', 'admin'],
    ['dq_denominator_orphan_dept_fix', 'Jabatan ini tidak dikira dalam peratusan keseluruhan. Samakan ejaan dengan fail HR, atau minta HR memasukkan jabatan itu.', 'These departments are missing from the overall percentage. Make the spelling match the HR file, or ask HR to include the department.', 'admin'],
    ['dq_denominator_stale', 'Bilangan staf HR sudah lapuk', 'The HR headcount is out of date', 'admin'],
    ['dq_denominator_stale_fix', 'Minta fail bulan ini daripada HR dan gantikan baris lama.', 'Ask HR for this month\'s file and replace the old rows.', 'admin'],
    ['dq_denominator_many_dates', 'Lebih daripada satu tarikh dalam StaffDenominator', 'More than one as_of_date in StaffDenominator', 'admin'],
    ['dq_denominator_many_dates_fix', 'Padam baris bulan lama. Menambah fail baharu di bawah yang lama menggandakan penyebut.', 'Delete the older month\'s rows. Appending a new file below the old one doubles the denominator.', 'admin'],
    ['dq_denominator_unreadable', 'Bilangan staf yang bukan nombor', 'Headcount values that are not numbers', 'admin'],
    ['dq_denominator_unreadable_fix', 'Buang koma, ruang dan nota daripada lajur headcount.', 'Remove commas, spaces and notes from the headcount column.', 'admin'],
    ['dq_denominator_dept_not_in_list', 'Jabatan HR yang tiada dalam senarai Lists', 'HR departments not in the Lists sheet', 'admin'],
    ['dq_denominator_dept_not_in_list_fix', 'Tambah jabatan itu ke helaian Lists supaya peserta boleh memilihnya semasa mendaftar.', 'Add the department to the Lists sheet so participants can pick it when they register.', 'admin'],
    ['dq_attendance_orphan_session', 'Kehadiran bagi kelas yang tidak wujud', 'Attendance for a class that does not exist', 'admin'],
    ['dq_attendance_orphan_session_fix', 'Kelas itu telah dipadam daripada helaian Sessions. Kembalikan baris kelas itu, atau padam rekod kehadiran yang tergantung.', 'The class was deleted from the Sessions sheet. Restore the class row, or delete the dangling attendance records.', 'admin'],
    ['dq_attendance_orphan_person', 'Kehadiran bagi kod peserta yang tidak wujud', 'Attendance for a participant code that does not exist', 'admin'],
    ['dq_attendance_orphan_person_fix', 'Kod peserta telah dipadam atau ditaip salah. Jangan padam baris Participants; tandakan status Withdrawn.', 'The participant code was deleted or mistyped. Never delete a Participants row; set its status to Withdrawn instead.', 'admin'],
    ['dq_final_session', 'Masalah dengan kelas terakhir bengkel', 'A problem with which class is the final one', 'admin'],
    ['dq_final_session_fix', 'Tetingkap pasca-ujian dan jam susulan 90 hari kedua-duanya bergantung pada SATU kelas yang ditanda is_final_session bagi setiap bengkel. Betulkan segera.', 'The post-test window and the 90-day follow-up clock both hang off exactly ONE class flagged is_final_session per workshop. Fix this now.', 'admin'],
    ['dq_attendance_duplicate', 'Kehadiran berulang bagi orang yang sama', 'The same person checked in twice to one class', 'admin'],
    ['dq_attendance_duplicate_fix', 'Padam baris yang berlebihan. Kiraan kehadiran mengira baris, jadi pendua menaikkan angka.', 'Delete the extra row. Attendance counts rows, so a duplicate inflates the figure.', 'admin'],
    ['dq_session_empty', 'Kelas telah tamat tanpa sesiapa mendaftar hadir', 'Classes that finished with nobody checked in', 'admin'],
    ['dq_session_empty_fix', 'Sama ada kelas itu tidak jadi diadakan, atau daftar hadir tidak pernah dibuka. Tandakan Cancelled, atau masukkan kehadiran secara manual.', 'Either the class did not run, or check-in was never opened. Mark it Cancelled, or enter the attendance by hand.', 'admin'],
    ['dq_session_past_open', 'Kelas lepas yang masih bertanda Dibuka atau Dirancang', 'Past classes still marked Open or Planned', 'admin'],
    ['dq_session_past_open_fix', 'Tukar statusnya kepada Closed. Ini kemasan, bukan ralat.', 'Set the status to Closed. This is tidiness, not an error.', 'admin'],
    ['dq_post_without_pre', 'Pasca-ujian tanpa pra-ujian', 'A post-test with no pre-test', 'admin'],
    ['dq_post_without_pre_fix', 'Orang ini tidak boleh dimasukkan ke dalam analisis berpasangan. Siasat bagaimana mereka terlepas pra-ujian; biasanya mereka menyertai bengkel lewat.', 'These people cannot enter the paired analysis. Find out how they missed the pre-test; usually they joined the workshop late.', 'admin'],
    ['dq_response_orphan_item', 'Jawapan bagi soalan yang tiada dalam bank', 'Answers pointing at a question that is not in the bank', 'admin'],
    ['dq_response_orphan_item_fix', 'Soalan itu telah dipadam daripada helaian TestItems. Kembalikan baris soalan; jangan sekali-kali padam soalan yang telah dijawab, bersarakan sahaja.', 'The question was deleted from the TestItems sheet. Restore it; never delete an answered question, retire it instead.', 'admin'],
    ['dq_score_orphan_person', 'Markah bagi kod peserta yang tidak wujud', 'Scores for a participant code that does not exist', 'admin'],
    ['dq_score_orphan_person_fix', 'Kembalikan baris Participants, atau buang baris markah itu daripada analisis.', 'Restore the Participants row, or exclude those score rows from the analysis.', 'admin'],
    ['dq_score_without_answers', 'Markah tanpa jawapan di belakangnya', 'Scores with no answers behind them', 'admin'],
    ['dq_score_without_answers_fix', 'Markah ini tidak boleh dikira semula atau disemak. Ia mungkin ditaip ke dalam helaian TestScores dengan tangan, yang tidak sepatutnya berlaku.', 'These scores cannot be recalculated or checked. They were probably typed into the TestScores sheet by hand, which should never happen.', 'admin'],
    ['dq_empty_item_bank', 'Bengkel tanpa soalan aktif', 'Workshops with no active questions', 'admin'],
    ['dq_empty_item_bank_fix', 'Tiada ujian boleh dijawab untuk bengkel ini. Tambah soalan melalui tab Bank Soalan.', 'No test can be sat for this workshop. Add questions through the Item bank tab.', 'admin'],
    ['dq_pre_without_post', 'Pra-ujian masih menunggu pasca-ujian', 'Pre-tests still waiting for a post-test', 'admin'],
    ['dq_pre_without_post_fix', 'Dijangka semasa bengkel masih berjalan. Jika bengkel sudah tamat, inilah kehilangan sebenar analisis berpasangan anda.', 'Expected while a workshop is still running. If the workshop has finished, this is your actual paired-analysis loss.', 'admin'],
    ['dq_result_without_baseline', 'Hasil kerja dengan keputusan tetapi tiada baseline', 'Outputs with a result but no baseline', 'admin'],
    ['dq_result_without_baseline_fix', 'Ini sepatutnya mustahil. Seseorang telah mematikan outputs_require_baseline. Dapatkan baseline, atau keluarkan keputusan ini daripada laporan.', 'This should be impossible. Somebody switched outputs_require_baseline off. Get a baseline, or take these results out of the report.', 'admin'],
    ['dq_feedback_duplicate', 'Maklum balas berulang bagi kelas yang sama', 'Two feedback rows for one person and one class', 'admin'],
    ['dq_feedback_duplicate_fix', 'Padam baris yang berlebihan: purata dikira daripada baris.', 'Delete the extra row: the averages are calculated from rows.', 'admin'],
    ['dq_followup_duplicate', 'Baris susulan berulang', 'Two follow-up rows for one person and workshop', 'admin'],
    ['dq_followup_duplicate_fix', 'Padam baris yang berlebihan, simpan yang telah dijawab.', 'Delete the extra row, keeping the one that was answered.', 'admin'],
    ['dq_output_orphan_person', 'Hasil kerja milik kod peserta yang tidak wujud', 'Outputs owned by a participant code that does not exist', 'admin'],
    ['dq_output_orphan_person_fix', 'Kembalikan baris Participants, atau tukar pemilik hasil kerja itu.', 'Restore the Participants row, or change who owns the output.', 'admin'],
    ['dq_followup_failed', 'E-mel susulan yang gagal dihantar', 'Follow-up invitations that could not be sent', 'admin'],
    ['dq_followup_failed_fix', 'Semak alamat e-mel orang itu, betulkan, kemudian tukar invite_status kepada Pending supaya sapuan malam mencubanya semula.', 'Check the person\'s email address, correct it, then set invite_status back to Pending so the nightly sweep tries again.', 'admin'],
    ['dq_ic_number', 'Nombor kad pengenalan dalam ruangan teks bebas', 'Something shaped like an IC (MyKad) number in free text', 'admin'],
    ['dq_ic_number_fix', 'Buang serta-merta. Sistem ini tidak pernah menyimpan nombor kad pengenalan, dan ini termasuk apa yang ditaip oleh pengguna.', 'Remove it at once. This system never stores an IC number, and that includes one a user has typed.', 'admin'],
    ['dq_patient_ref', 'Mungkin pengenalan pesakit dalam ruangan teks bebas', 'Possible patient identifier in free text', 'admin'],
    ['dq_patient_ref_fix', 'Pemeriksaan ini sengaja terlalu peka dan akan menanda nombor rujukan biasa juga. Lihat setiap satu dengan mata manusia; buang apa-apa yang berkaitan pesakit.', 'This check is deliberately over-sensitive and will flag ordinary reference numbers too. Look at each one with a human eye; remove anything that relates to a patient.', 'admin'],
    ['dq_stray_email', 'Alamat e-mel dalam helaian yang sepatutnya tanpa nama', 'An email address in a sheet that is meant to carry codes only', 'admin'],
    ['dq_stray_email_fix', 'Buang alamat itu. Nama dan e-mel hanya tinggal dalam helaian Participants, yang hanya Admin boleh buka.', 'Remove it. Names and emails live only in the Participants sheet, which only an Admin can open.', 'admin'],
    ['dq_duplicate_emails_fix', 'Dua kod peserta berkongsi satu e-mel. Gabungkan rekod itu dan tandakan satu sebagai Withdrawn.', 'Two participant codes share one email. Merge the records and mark one Withdrawn.', 'admin'],
    ['dq_missing_training_consent_fix', 'Tanpa persetujuan latihan, orang itu tidak sepatutnya berada dalam program. Semak borang pendaftaran mereka.', 'Without training consent the person should not be in the programme. Check their registration.', 'admin'],
    ['dq_missing_department_fix', 'Tanpa jabatan, orang itu tidak boleh dikira dalam mana-mana liputan jabatan.', 'With no department, the person cannot be counted in any department\'s coverage.', 'admin'],
    ['dq_unknown_department_fix', 'Betulkan ejaan dalam Participants, atau tambah jabatan itu ke helaian Lists.', 'Correct the spelling in Participants, or add the department to the Lists sheet.', 'admin'],
    ['dq_cadre_other_blank_fix', 'Tanya orang itu kategori sebenar mereka, atau biarkan: ini tidak menjejaskan sebarang angka.', 'Ask the person what their cadre really is, or leave it: this affects no figure.', 'admin'],
    ['dq_all_clear', 'Tiada isu dijumpai.', 'No issues found.', 'admin'],

    ['nav_checkin', 'Hadir', 'Check in', 'nav'],
    ['nav_sessions', 'Kelas', 'Classes', 'nav'],

    ['checkin_title', 'Daftar Kehadiran', 'Check in', 'checkin'],
    ['checkin_intro', 'Imbas kod QR yang dipaparkan oleh fasilitator, atau pilih kelas di bawah dan masukkan kod 6 angka yang dipaparkan di skrin.', 'Scan the QR code the facilitator is showing, or pick your class below and type the 6-digit code on the screen.', 'checkin'],
    ['checkin_no_open', 'Tiada kelas dibuka untuk pendaftaran kehadiran pada masa ini.', 'No class is open for check-in at the moment.', 'checkin'],
    ['checkin_pick', 'Pilih kelas', 'Choose your class', 'checkin'],
    ['checkin_code', 'Kod 6 angka', '6-digit code', 'checkin'],
    ['checkin_code_hint', 'Kod bertukar setiap minit. Masukkan kod yang dipaparkan sekarang.', 'The code changes every minute. Type the code showing right now.', 'checkin'],
    ['checkin_btn', 'Daftar hadir', 'Check in', 'checkin'],
    ['checkin_working', 'Mendaftarkan kehadiran anda...', 'Checking you in...', 'checkin'],
    ['checkin_done', 'Kehadiran anda telah direkodkan.', 'Your attendance has been recorded.', 'checkin'],
    ['checkin_already', 'Anda telah pun berdaftar hadir untuk kelas ini.', 'You were already checked in for this class.', 'checkin'],
    ['checkin_my_list', 'Kehadiran saya', 'My attendance', 'checkin'],
    ['checkin_none_yet', 'Belum ada rekod kehadiran.', 'No attendance recorded yet.', 'checkin'],
    ['checkin_register_first', 'Sila daftar sebagai peserta dahulu. Kehadiran anda akan direkodkan selepas itu.', 'Please register as a participant first. Your attendance will be recorded afterwards.', 'checkin'],

    ['f_workshop', 'Bengkel', 'Workshop', 'session'],
    ['f_session_number', 'Sesi ke-', 'Session number', 'session'],
    ['f_date', 'Tarikh', 'Date', 'session'],
    ['f_start_time', 'Masa mula', 'Start time', 'session'],
    ['f_end_time', 'Masa tamat', 'End time', 'session'],
    ['f_venue', 'Tempat / pautan', 'Venue or link', 'session'],
    ['f_mode', 'Kaedah', 'Mode', 'session'],
    ['f_facilitator', 'Fasilitator', 'Facilitator', 'session'],
    ['f_capacity', 'Kapasiti', 'Capacity', 'session'],
    ['f_is_final_session', 'Kelas terakhir bengkel ini', 'Final class of this workshop', 'session'],
    ['f_is_final_hint', 'Tandakan satu kelas sahaja bagi setiap bengkel. Pasca-ujian akan dibuka pada kelas ini.', 'Tick exactly one class per workshop. The post-test opens during this class.', 'session'],
    ['f_status', 'Status', 'Status', 'session'],

    ['sess_title', 'Kelas Saya', 'My Classes', 'session'],
    ['sess_title_admin', 'Semua Kelas', 'All Classes', 'session'],
    ['sess_intro', 'Cipta kelas, paparkan kod QR berputar, dan pantau kehadiran secara langsung.', 'Create a class, show the rotating QR code, and watch attendance as it happens.', 'session'],
    ['sess_new', 'Kelas baharu', 'New class', 'session'],
    ['sess_edit', 'Kemas kini kelas', 'Edit class', 'session'],
    ['sess_none', 'Belum ada kelas.', 'No classes yet.', 'session'],
    ['sess_run', 'Buka skrin kehadiran', 'Open check-in screen', 'session'],
    ['sess_back', 'Kembali ke senarai kelas', 'Back to the class list', 'session'],
    ['sess_attended', 'Hadir', 'Checked in', 'session'],
    ['sess_final_badge', 'Kelas terakhir', 'Final class', 'session'],
    ['sess_saved', 'Kelas telah disimpan.', 'The class has been saved.', 'session'],

    ['run_title', 'Skrin Kehadiran', 'Check-in screen', 'run'],
    ['run_projector', 'Paparkan skrin ini kepada peserta. Kod bertukar setiap minit.', 'Show this screen to the class. The code changes every minute.', 'run'],
    ['run_code_label', 'Kod kehadiran', 'Check-in code', 'run'],
    ['run_expires_in', 'Kod baharu dalam', 'New code in', 'run'],
    ['run_seconds', 'saat', 'seconds', 'run'],
    ['run_not_open', 'Pendaftaran kehadiran belum dibuka untuk kelas ini.', 'Check-in is not open for this class yet.', 'run'],
    ['run_closed', 'Pendaftaran kehadiran telah ditutup untuk kelas ini.', 'Check-in has closed for this class.', 'run'],
    ['run_opens_at', 'Dibuka pada', 'Opens at', 'run'],
    ['run_closes_at', 'Ditutup pada', 'Closes at', 'run'],
    ['run_live', 'Kehadiran langsung', 'Live attendance', 'run'],
    ['run_of_capacity', 'daripada kapasiti', 'of capacity', 'run'],
    ['run_over_capacity', 'Kehadiran melebihi kapasiti yang dirancang.', 'Attendance is above the planned capacity.', 'run'],
    ['run_manual', 'Daftar hadir secara manual', 'Check someone in by hand', 'run'],
    ['run_manual_hint', 'Masukkan kod peserta (contoh: HTPN-P-00001) bagi peserta yang tidak dapat mengimbas.', 'Enter the participant code (for example HTPN-P-00001) for anyone who cannot scan.', 'run'],
    ['run_manual_add', 'Tambah', 'Add', 'run'],
    ['run_export', 'Muat turun senarai kelas (CSV)', 'Download the class list (CSV)', 'run'],
    ['run_undo', 'Buang', 'Remove', 'run'],
    ['run_undo_confirm', 'Buang rekod kehadiran ini? Tindakan ini direkodkan dalam log audit.', 'Remove this attendance record? The removal is written to the audit log.', 'run'],
    ['run_qr_unavailable', 'Kod QR tidak dapat dipaparkan kerana alamat aplikasi web belum diketahui. Sebarkan kod 6 angka, atau tetapkan webapp_url dalam helaian Config.', 'The QR code cannot be shown because the web app address is not known yet. Read out the 6-digit code instead, or set webapp_url in the Config sheet.', 'run'],
    ['run_no_attendance', 'Belum ada peserta mendaftar hadir.', 'Nobody has checked in yet.', 'run'],

    ['err_E_BAD_CODE', 'Kod itu salah atau telah luput. Sila lihat skrin dan masukkan kod terkini.', 'That code is wrong or has expired. Look at the screen and type the current code.', 'all'],
    ['err_E_CHECKIN_NOT_OPEN', 'Pendaftaran kehadiran belum dibuka untuk kelas ini.', 'Check-in has not opened for this class yet.', 'all'],
    ['err_E_CHECKIN_CLOSED', 'Pendaftaran kehadiran telah ditutup untuk kelas ini.', 'Check-in has closed for this class.', 'all'],
    ['err_E_SESSION_CANCELLED', 'Kelas ini telah dibatalkan.', 'This class was cancelled.', 'all'],
    ['err_E_SESSION_INCOMPLETE', 'Tarikh atau masa kelas ini tidak lengkap. Sila hubungi fasilitator.', 'This class has an incomplete date or time. Please tell the facilitator.', 'all'],
    ['nav_tests', 'Ujian', 'Tests', 'nav'],
    ['atab_items', 'Bank Soalan', 'Item bank', 'admin'],
    ['tests_title', 'Pra-ujian & Pasca-ujian', 'Pre-test & Post-test', 'tests'],
    ['tests_intro', 'Pra-ujian dijawab sebelum bengkel bermula. Pasca-ujian dijawab pada penghujung bengkel. Kedua-duanya menggunakan soalan yang sama supaya perubahan boleh diukur.', 'The pre-test is taken before the workshop begins and the post-test at the end. Both use the same questions, so the change can be measured.', 'tests'],
    ['tests_pre', 'Pra-ujian', 'Pre-test', 'tests'],
    ['tests_post', 'Pasca-ujian', 'Post-test', 'tests'],
    ['tests_start', 'Mula', 'Start', 'tests'],
    ['tests_resume', 'Sambung', 'Resume', 'tests'],
    ['tests_opens_at', 'Dibuka pada', 'Opens', 'tests'],
    ['tests_closes_at', 'Ditutup pada', 'Closes', 'tests'],
    ['tests_questions', 'soalan', 'questions', 'tests'],
    ['tests_submitted_on', 'Dihantar pada', 'Submitted', 'tests'],
    ['tests_state_open', 'Boleh dijawab sekarang', 'Open now', 'tests'],
    ['tests_state_not_open', 'Belum dibuka', 'Not open yet', 'tests'],
    ['tests_state_closed', 'Sudah ditutup', 'Closed', 'tests'],
    ['tests_state_done', 'Selesai', 'Completed', 'tests'],
    ['tests_state_no_items', 'Soalan belum disediakan', 'No questions set yet', 'tests'],
    ['tests_state_no_session', 'Kelas belum dijadualkan', 'No class scheduled yet', 'tests'],
    ['tests_state_bad_session', 'Tarikh kelas tidak lengkap', 'The class date is incomplete', 'tests'],
    ['tests_state_needs_attendance', 'Perlu mendaftar hadir dahulu', 'Check in to the class first', 'tests'],
    ['tests_my_results', 'Keputusan saya', 'My results', 'tests'],
    ['tests_no_results', 'Tiada keputusan lagi.', 'No results yet.', 'tests'],
    ['tests_score_hidden', 'Keputusan pra-ujian tidak dipaparkan sehingga pasca-ujian selesai.', 'The pre-test score is not shown until the post-test is done.', 'tests'],
    ['tests_score', 'Markah pengetahuan', 'Knowledge score', 'tests'],
    ['tests_change', 'Perubahan', 'Change', 'tests'],
    ['paper_intro', 'Jawab semua soalan, kemudian tekan Hantar. Anda hanya boleh menghantar sekali.', 'Answer every question, then press Submit. You may only submit once.', 'tests'],
    ['paper_question', 'Soalan', 'Question', 'tests'],
    ['paper_answered', 'Dijawab', 'Answered', 'tests'],
    ['paper_submit', 'Hantar jawapan', 'Submit answers', 'tests'],
    ['paper_confirm', 'Hantar sekarang? Jawapan tidak boleh diubah selepas dihantar.', 'Submit now? Answers cannot be changed afterwards.', 'tests'],
    ['paper_unanswered', 'Masih ada soalan yang belum dijawab. Soalan tersebut ditanda merah.', 'Some questions are still unanswered. They are marked in red.', 'tests'],
    ['paper_kept_locally', 'Jawapan anda disimpan dalam pelayar ini sehingga anda menghantar, jadi halaman yang tersilap tutup tidak akan menghilangkannya.', 'Your answers are kept in this browser until you submit, so closing the page by accident will not lose them.', 'tests'],
    ['paper_thanks', 'Terima kasih. Jawapan anda telah direkodkan.', 'Thank you. Your answers have been recorded.', 'tests'],
    ['paper_result_pre', 'Pra-ujian', 'Pre-test', 'tests'],
    ['paper_result_post', 'Pasca-ujian', 'Post-test', 'tests'],
    ['paper_leave_warning', 'Jawapan belum dihantar.', 'Your answers have not been submitted.', 'tests'],
    ['items_title', 'Bank Soalan', 'Item bank', 'admin'],
    ['items_intro', 'Soalan yang sama digunakan untuk pra-ujian dan pasca-ujian. Soalan yang telah dijawab tidak boleh diubah perkataannya.', 'The same questions are used for the pre-test and the post-test. A question that has been answered can no longer be reworded.', 'admin'],
    ['items_new', 'Soalan baharu', 'New question', 'admin'],
    ['items_none', 'Tiada soalan untuk bengkel ini.', 'No questions for this workshop.', 'admin'],
    ['items_filter', 'Bengkel', 'Workshop', 'admin'],
    ['items_answered_n', 'jawapan', 'answers', 'admin'],
    ['items_locked', 'Dikunci', 'Locked', 'admin'],
    ['items_locked_why', 'Soalan ini telah dijawab. Perkataan dan kunci markah tidak boleh diubah lagi kerana ia akan merosakkan perbandingan pra/pasca. Bersarakan soalan ini dan tambah gantian.', 'This question has been answered. Its wording and scoring key can no longer be changed, because that would break the pre/post comparison. Retire it and add a replacement.', 'admin'],
    ['items_active', 'Digunakan', 'In use', 'admin'],
    ['items_retired', 'Bersara', 'Retired', 'admin'],
    ['i_workshop', 'Bengkel', 'Workshop', 'admin'],
    ['i_construct', 'Konstruk', 'Construct', 'admin'],
    ['i_type', 'Jenis soalan', 'Question type', 'admin'],
    ['i_text_bm', 'Soalan (Bahasa Melayu)', 'Question (Bahasa Melayu)', 'admin'],
    ['i_text_en', 'Soalan (English)', 'Question (English)', 'admin'],
    ['i_options', 'Pilihan jawapan', 'Answer options', 'admin'],
    ['i_options_hint', 'Isi dua hingga lima pilihan. Biarkan kosong yang tidak digunakan.', 'Fill in two to five options. Leave the unused ones blank.', 'admin'],
    ['i_option', 'Pilihan', 'Option', 'admin'],
    ['i_correct', 'Jawapan betul', 'Correct answer', 'admin'],
    ['i_correct_hint', 'Nombor pilihan yang betul, contohnya 2.', 'The number of the correct option, for example 2.', 'admin'],
    ['i_active', 'Digunakan dalam ujian', 'Used in the test', 'admin'],
    ['i_reverse', 'Markah songsang', 'Reverse scored', 'admin'],
    ['i_reverse_hint', 'Tandakan bagi kenyataan negatif, supaya markah tinggi sentiasa bermaksud jawapan positif.', 'Tick this for a negatively worded statement, so that a high score always means a positive answer.', 'admin'],
    ['i_sort', 'Susunan', 'Order', 'admin'],
    ['i_likert_note', 'Soalan Likert menggunakan skala 5 mata yang sama. Tiada pilihan perlu diisi.', 'A Likert question uses the same 5-point scale. No options are needed.', 'admin'],
    ['prog_title', 'Kemajuan ujian', 'Test progress', 'sessions'],
    ['prog_attended', 'Hadir', 'Attended', 'sessions'],
    ['prog_pre', 'Pra-ujian', 'Pre-test', 'sessions'],
    ['prog_post', 'Pasca-ujian', 'Post-test', 'sessions'],
    ['prog_linked', 'Berpasangan (pra + pasca)', 'Linked (pre + post)', 'sessions'],
    ['prog_linked_note', 'Angka berpasangan ialah saiz sampel untuk analisis. Ia yang penting.', 'The linked figure is the sample size for the analysis. That is the number that matters.', 'sessions'],
    ['prog_orphan', 'Menjawab ujian tetapi tiada rekod hadir', 'Sat a test with no attendance record', 'sessions'],
    ['prog_no_final', 'Tiada kelas ditanda sebagai kelas terakhir bengkel ini, jadi pasca-ujian digantung pada kelas terakhir mengikut nombor sesi.', 'No class is flagged as the final one for this workshop, so the post-test hangs off the last class by session number.', 'sessions'],
    ['prog_items', 'Soalan aktif', 'Active questions', 'sessions'],
    ['err_E_TEST_NOT_OPEN', 'Ujian ini belum dibuka.', 'This test is not open yet.', 'all'],
    ['err_E_TEST_CLOSED', 'Ujian ini telah ditutup.', 'This test has closed.', 'all'],
    ['err_E_TEST_DONE', 'Anda telah menjawab ujian ini.', 'You have already sat this test.', 'all'],
    ['err_E_TEST_NO_ITEMS', 'Soalan untuk bengkel ini belum disediakan.', 'The questions for this workshop have not been set yet.', 'all'],
    ['err_E_TEST_NO_SESSION', 'Belum ada kelas dijadualkan untuk bengkel ini.', 'No class has been scheduled for this workshop yet.', 'all'],
    ['err_E_TEST_NEEDS_ATTENDANCE', 'Daftar hadir pada kelas bengkel ini sebelum menjawab pasca-ujian.', 'Check in to a class of this workshop before sitting the post-test.', 'all'],
    ['err_E_TEST_INCOMPLETE', 'Masih ada soalan yang belum dijawab.', 'Some questions are still unanswered.', 'all'],
    ['err_E_ITEM_LOCKED', 'Soalan ini telah dijawab dan tidak boleh diubah lagi.', 'This question has been answered and can no longer be changed.', 'all'],
    ['nav_feedback', 'Maklum', 'Feedback', 'nav'],
    ['nav_outputs', 'Hasil', 'Outputs', 'nav'],
    ['atab_followup', 'Susulan 90 Hari', '90-day follow-up', 'admin'],
    ['fb_title', 'Maklum Balas Kelas', 'Class feedback', 'feedback'],
    ['fb_intro', 'Maklum balas anda membantu kami memperbaiki bengkel seterusnya. Sila jawab sejurus selepas kelas, semasa ia masih segar.', 'Your feedback helps us improve the next workshop. Please answer straight after the class, while it is still fresh.', 'feedback'],
    ['fb_privacy', 'Fasilitator melihat purata markah dan komen anda TANPA nama atau kod anda. Hanya Admin HIO boleh melihat siapa menulis apa, dan setiap kali mereka melihatnya ia direkodkan.', 'Facilitators see the average ratings and your comments WITHOUT your name or code. Only an HIO Admin can see who wrote what, and every time they look it is recorded.', 'feedback'],
    ['fb_none', 'Tiada kelas yang menunggu maklum balas.', 'No class is waiting for feedback.', 'feedback'],
    ['fb_give', 'Beri maklum balas', 'Give feedback', 'feedback'],
    ['fb_done_on', 'Maklum balas diberi', 'Feedback given', 'feedback'],
    ['fb_overall', 'Keseluruhan bengkel', 'The workshop overall', 'feedback'],
    ['fb_relevance', 'Kaitan dengan kerja saya', 'Relevance to my work', 'feedback'],
    ['fb_facilitator', 'Fasilitator', 'The facilitator', 'feedback'],
    ['fb_pace', 'Kelajuan', 'Pace', 'feedback'],
    ['fb_nps', 'Sejauh mana anda akan mencadangkan bengkel ini kepada rakan sekerja? (0-10)', 'How likely are you to recommend this workshop to a colleague? (0-10)', 'feedback'],
    ['fb_most_useful', 'Apakah bahagian yang paling berguna?', 'What was most useful?', 'feedback'],
    ['fb_improve', 'Apakah yang patut diperbaiki?', 'What should be improved?', 'feedback'],
    ['fb_optional', 'Tidak wajib', 'Optional', 'feedback'],
    ['fb_thanks', 'Terima kasih atas maklum balas anda.', 'Thank you for your feedback.', 'feedback'],
    ['fb_summary', 'Ringkasan maklum balas', 'Feedback summary', 'sessions'],
    ['fb_responses', 'Jawapan', 'Responses', 'sessions'],
    ['fb_nps_score', 'Skor NPS', 'NPS score', 'sessions'],
    ['fb_comments', 'Komen', 'Comments', 'sessions'],
    ['fb_anonymous_note', 'Komen dipaparkan tanpa nama dan dalam susunan rawak.', 'Comments are shown with no name and in a random order.', 'sessions'],
    ['fb_no_comments', 'Tiada komen bertulis.', 'No written comments.', 'sessions'],
    ['out_title', 'Hasil Kerja', 'Outputs', 'outputs'],
    ['out_intro', 'Daftarkan alat yang anda bina: papan pemuka, buku nota, aplikasi web. Kemudian rekodkan kesannya.', 'Register what you built: a dashboard, a notebook, a web app. Then record what difference it made.', 'outputs'],
    ['out_new', 'Daftar hasil kerja', 'Register an output', 'outputs'],
    ['out_none', 'Belum ada hasil kerja didaftarkan.', 'No outputs registered yet.', 'outputs'],
    ['out_mine_only', 'Anda melihat hasil kerja anda sendiri sahaja.', 'You are seeing only your own outputs.', 'outputs'],
    ['o_title', 'Nama', 'Name', 'outputs'],
    ['o_type', 'Jenis', 'Type', 'outputs'],
    ['o_workshop', 'Bengkel', 'Workshop', 'outputs'],
    ['o_problem', 'Masalah yang diselesaikan', 'The problem it solves', 'outputs'],
    ['o_problem_hint', 'Satu atau dua ayat. Apa yang sukar sebelum ini?', 'One or two sentences. What was difficult before?', 'outputs'],
    ['o_link', 'Pautan', 'Link', 'outputs'],
    ['o_link_hint', 'Mesti bermula dengan https://. Kongsi dalam domain hospital sahaja.', 'Must begin with https://. Share within the hospital domain only.', 'outputs'],
    ['o_department', 'Jabatan', 'Department', 'outputs'],
    ['o_team', 'Ahli pasukan', 'Team members', 'outputs'],
    ['o_team_hint', 'Nama atau kod peserta, dipisahkan dengan koma. Jangan masukkan nombor kad pengenalan.', 'Names or participant codes, separated by commas. Do not enter IC numbers.', 'outputs'],
    ['o_status', 'Status', 'Status', 'outputs'],
    ['o_deployed', 'Tarikh mula digunakan', 'Date it went into use', 'outputs'],
    ['o_measure', 'Pengukuran kesan', 'Measuring the impact', 'outputs'],
    ['o_metric', 'Apa yang diukur', 'What is measured', 'outputs'],
    ['o_metric_hint', 'Contohnya: minit untuk menyediakan laporan serah tugas.', 'For example: minutes to prepare the handover report.', 'outputs'],
    ['o_baseline', 'Nilai sebelum (baseline)', 'Value before (baseline)', 'outputs'],
    ['o_baseline_period', 'Tempoh baseline', 'Baseline period', 'outputs'],
    ['o_baseline_period_hint', 'Contohnya: Januari 2027, purata 4 minggu.', 'For example: January 2027, average of 4 weeks.', 'outputs'],
    ['o_current', 'Nilai sekarang', 'Value now', 'outputs'],
    ['o_current_period', 'Tempoh pengukuran sekarang', 'Current measurement period', 'outputs'],
    ['o_governance', 'Tadbir urus', 'Governance', 'outputs'],
    ['o_jpict', 'Status JPICT', 'JPICT status', 'outputs'],
    ['o_kik', 'Status KIK', 'KIK status', 'outputs'],
    ['o_myipo', 'Status MyIPO', 'MyIPO status', 'outputs'],
    ['out_baseline_first', 'Rekodkan baseline SEBELUM anda ada keputusan. Setelah nilai sekarang dimasukkan, baseline dikunci: baseline yang diubah selepas keputusan diketahui bukan lagi baseline.', 'Record the baseline BEFORE you have a result. Once a current value is entered the baseline is locked: a baseline changed after the result is known is no longer a baseline.', 'outputs'],
    ['out_baseline_locked', 'Baseline dikunci kerana keputusan telah direkodkan. Jika baseline benar-benar salah, bersarakan entri ini dan daftar yang baharu.', 'The baseline is locked because a result has been recorded. If the baseline is genuinely wrong, retire this entry and register a replacement.', 'outputs'],
    ['out_no_baseline_yet', 'Tiada baseline lagi', 'No baseline yet', 'outputs'],
    ['out_summary', 'Ringkasan hasil kerja', 'Outputs summary', 'admin'],
    ['out_total', 'Jumlah hasil kerja', 'Outputs registered', 'admin'],
    ['out_with_baseline', 'Ada baseline', 'With a baseline', 'admin'],
    ['out_with_result', 'Ada keputusan', 'With a result', 'admin'],
    ['out_gap_note', 'Jurang antara "ada baseline" dan "ada keputusan" ialah keadaan sebenar bukti impak program.', 'The gap between "with a baseline" and "with a result" is the honest state of the programme impact evidence.', 'admin'],
    ['out_in_use', 'Digunakan secara rutin', 'In routine use', 'admin'],
    ['fu_title', 'Soal Selidik Susulan 90 Hari', '90-day follow-up', 'followup'],
    ['fu_intro', 'Kira-kira 90 hari selepas bengkel, kami bertanya sama ada anda masih menggunakan apa yang dipelajari. Lima soalan, dua minit.', 'About 90 days after the workshop we ask whether you are still using what you learnt. Five questions, two minutes.', 'followup'],
    ['fu_none', 'Tiada soal selidik susulan untuk anda sekarang.', 'No follow-up survey for you at the moment.', 'followup'],
    ['fu_state_not_due', 'Belum tiba masanya', 'Not due yet', 'followup'],
    ['fu_state_open', 'Boleh dijawab sekarang', 'Open now', 'followup'],
    ['fu_state_closed', 'Sudah ditutup', 'Closed', 'followup'],
    ['fu_state_done', 'Selesai', 'Completed', 'followup'],
    ['fu_due_on', 'Dibuka pada', 'Opens', 'followup'],
    ['fu_closes_on', 'Ditutup pada', 'Closes', 'followup'],
    ['fu_completed_on', 'Bengkel tamat pada', 'Workshop finished', 'followup'],
    ['fu_still_using', 'Adakah anda masih menggunakan alat AI sekurang-kurangnya seminggu sekali?', 'Are you still using AI tools at least once a week?', 'followup'],
    ['fu_uses', 'Untuk apa anda menggunakannya?', 'What do you use them for?', 'followup'],
    ['fu_hours', 'Anggaran jam dijimatkan seminggu', 'Estimated hours saved per week', 'followup'],
    ['fu_hours_hint', 'Anggaran anda sendiri. Biarkan kosong jika anda tidak pasti. Ia direkodkan sebagai laporan kendiri, bukan ukuran.', 'Your own estimate. Leave it blank if you are unsure. It is recorded as a self-report, not a measurement.', 'followup'],
    ['fu_output_in_use', 'Adakah alat yang anda bina masih digunakan?', 'Is the thing you built still in use?', 'followup'],
    ['fu_barriers', 'Apakah yang menghalang anda?', 'What is getting in the way?', 'followup'],
    ['fu_thanks', 'Terima kasih. Jawapan susulan anda telah direkodkan.', 'Thank you. Your follow-up answers have been recorded.', 'followup'],
    ['fu_admin_title', 'Susulan 90 hari', '90-day follow-up', 'admin'],
    ['fu_response_rate', 'Kadar jawapan', 'Response rate', 'admin'],
    ['fu_still_using_pct', 'Masih menggunakan setiap minggu', 'Still using weekly', 'admin'],
    ['fu_hours_median', 'Median jam dijimatkan (laporan kendiri)', 'Median hours saved (self-reported)', 'admin'],
    ['fu_hours_median_note', 'Median, bukan purata: satu jawapan melampau tidak sepatutnya menentukan angka ini. Ia laporan kendiri dan bukan ukuran.', 'A median, not a mean: one extreme answer should not decide this figure. It is a self-report, not a measurement.', 'admin'],
    ['fu_trigger', 'Pemicu harian', 'Daily check', 'admin'],
    ['fu_trigger_on', 'Dipasang', 'Installed', 'admin'],
    ['fu_trigger_off', 'Belum dipasang', 'Not installed', 'admin'],
    ['fu_send_on', 'E-mel DIHIDUPKAN', 'Email is ON', 'admin'],
    ['fu_send_off', 'E-mel DIMATIKAN (ujian sahaja)', 'Email is OFF (test mode)', 'admin'],
    ['fu_send_note', 'Hidupkan e-mel dengan menetapkan followup_send_enabled kepada TRUE dalam Config, dan pasang pemicu harian dari menu HIO Admin dalam Sheet.', 'Turn email on by setting followup_send_enabled to TRUE in Config, and install the daily check from the HIO Admin menu in the Sheet.', 'admin'],
    ['mail_greeting', 'Salam sejahtera,', 'Dear colleague,', 'email'],
    ['mail_followup_intro', 'Kira-kira 90 hari lalu anda menyertai bengkel latihan AI anjuran Pejabat Kepintaran Penjagaan Kesihatan (HIO), HTPN Kajang.', 'About 90 days ago you attended an AI training workshop run by the Healthcare Intelligence Office (HIO), HTPN Kajang.', 'email'],
    ['mail_followup_reminder_intro', 'Ini peringatan terakhir. Jika anda sudah menjawab, abaikan e-mel ini.', 'This is the only reminder. If you have already answered, please ignore this email.', 'email'],
    ['mail_followup_ask', 'Sila luangkan dua minit untuk menjawab lima soalan pendek. Jawapan anda membantu kami menilai program ini.', 'Please spare two minutes for five short questions. Your answers help us evaluate the programme.', 'email'],
    ['mail_no_patient_data', 'Peringatan: jangan masukkan sebarang maklumat pesakit ke dalam sistem ini.', 'A reminder: never enter any patient information into this system.', 'email'],
    ['mail_signoff', 'Pejabat Kepintaran Penjagaan Kesihatan (HIO), Hospital Tengku Permaisuri Norashikin, Kajang', 'Healthcare Intelligence Office (HIO), Hospital Tengku Permaisuri Norashikin, Kajang', 'email'],
    ['err_E_NOT_ATTENDED', 'Tiada rekod kehadiran anda bagi kelas itu.', 'You have no attendance record for that class.', 'all'],
    ['err_E_FEEDBACK_DONE', 'Anda telah memberi maklum balas bagi kelas ini.', 'You have already given feedback for this class.', 'all'],
    ['err_E_FOLLOWUP_NOT_DUE', 'Soal selidik susulan belum dibuka.', 'The follow-up survey is not open yet.', 'all'],
    ['err_E_FOLLOWUP_CLOSED', 'Soal selidik susulan telah ditutup.', 'The follow-up survey has closed.', 'all'],
    ['err_E_FOLLOWUP_DONE', 'Anda telah menjawab soal selidik susulan ini.', 'You have already answered this follow-up survey.', 'all'],

    ['err_required', 'Medan ini wajib diisi.', 'This field is required.', 'all'],
    ['err_E_BUSY', 'Sistem sedang sibuk kerana ramai pengguna menghantar maklumat pada masa yang sama. Sila cuba lagi dalam beberapa saat.', 'The system is busy because several people are submitting at once. Please try again in a few seconds.', 'all'],
    ['err_E_NOT_SIGNED_IN', 'Sila log masuk menggunakan akaun moh.gov.my anda.', 'Please sign in with your moh.gov.my account.', 'all'],
    ['err_E_DOMAIN', 'Hanya akaun moh.gov.my dibenarkan menggunakan sistem ini.', 'Only moh.gov.my accounts may use this system.', 'all'],
    ['err_E_ALREADY_REGISTERED', 'Anda telah berdaftar. Gunakan Profil Saya untuk mengemas kini maklumat.', 'You are already registered. Use My Profile to update your details.', 'all'],
    ['err_E_NOT_REGISTERED', 'Anda belum berdaftar.', 'You are not registered yet.', 'all'],
    ['err_E_FORBIDDEN', 'Anda tidak mempunyai kebenaran untuk tindakan ini.', 'You do not have permission for this action.', 'all'],
    ['err_E_VALIDATION', 'Terdapat maklumat yang tidak lengkap atau tidak sah.', 'Some information is missing or invalid.', 'all'],
    ['err_E_CONSENT_REQUIRED', 'Persetujuan untuk menyertai latihan diperlukan sebelum pendaftaran.', 'Consent to take part in the training is required before registering.', 'all'],
    ['err_E_NOT_FOUND', 'Rekod tidak dijumpai.', 'Record not found.', 'all'],
    ['err_E_SETUP', 'Pangkalan data belum disediakan. Sila hubungi Admin HIO.', 'The database has not been set up yet. Please contact the HIO Admin.', 'all'],
    ['err_E_SERVER', 'Ralat sistem. Sila cuba lagi atau hubungi HIO.', 'A system error occurred. Please try again or contact HIO.', 'all'],
    ['err_generic', 'Ralat tidak diketahui.', 'An unknown error occurred.', 'all'],

    ['tbl_sheet', 'Helaian', 'Sheet', 'admin'],
    ['tbl_status', 'Status', 'Status', 'admin'],
    ['tbl_rows', 'Baris', 'Rows', 'admin'],
    ['tbl_cols', 'Lajur', 'Columns', 'admin'],
    ['tbl_purpose', 'Tujuan', 'Purpose', 'admin'],
    ['tbl_timestamp', 'Masa', 'Timestamp', 'admin'],
    ['tbl_user', 'Pengguna', 'User', 'admin'],
    ['tbl_action', 'Tindakan', 'Action', 'admin'],
    ['tbl_record', 'Rekod', 'Record', 'admin'],
    ['tbl_details', 'Butiran', 'Details', 'admin'],
    ['tbl_code', 'Kod', 'Code', 'admin'],
    ['tbl_notes', 'Catatan', 'Notes', 'admin'],
    ['tbl_total', 'Jumlah rekod', 'Total records', 'admin'],
    ['col_consent_training', 'Persetujuan latihan', 'Training consent', 'admin'],
    ['col_consent_research', 'Persetujuan penyelidikan', 'Research consent', 'admin'],
    ['sys_spreadsheet', 'Hamparan', 'Spreadsheet', 'admin'],
    ['sys_timezone', 'Zon waktu', 'Time zone', 'admin'],
    ['sys_version', 'Versi penyediaan / kod', 'Setup / code version', 'admin'],
    ['sys_owner', 'Pemilik sistem', 'System owner', 'admin'],
    ['sys_you', 'Anda', 'You', 'admin'],
    ['sys_target', 'Sasaran latihan', 'Training target', 'admin'],
    ['sys_domain', 'Domain dibenarkan', 'Permitted domain', 'admin'],
    ['sys_labels_lists', 'Label / senarai', 'Labels / lists', 'admin'],
    ['sys_missing', 'Helaian yang tiada', 'Missing sheets', 'admin'],
    ['sys_ok', 'OK', 'OK', 'admin'],
    ['sys_missing_short', 'Tiada', 'Missing', 'admin'],
    ['footer_no_patient_data', 'Tiada data pesakit. Tiada nombor kad pengenalan.', 'No patient data. No IC numbers.', 'all'],
    ['setup_needed_title', 'Sistem belum disediakan', 'System not set up yet', 'all'],
    ['setup_needed_admin', 'Anda adalah pemilik sistem. Tekan butang di bawah untuk mencipta semua helaian pangkalan data.', 'You are the system owner. Press the button below to create all database sheets.', 'all']
  ];
}

function defaultLabelsAsMap_() {
  var out = {};
  DEFAULT_LABELS_().forEach(function (r) { out[r[0]] = { bm: r[1], en: r[2] }; });
  return out;
}

/* ========================================================================== */
/* 5. DATA VALIDATION RULES (the dropdowns you see inside the Sheet)          */
/* ========================================================================== */

function VALIDATION_() {
  return [
    { sheet: SHEET.PARTICIPANTS, col: 'consent_research', list: 'yes_no' },
    { sheet: SHEET.PARTICIPANTS, col: 'consent_training', list: 'yes_no' },
    { sheet: SHEET.PARTICIPANTS, col: 'cadre', list: 'cadre' },
    { sheet: SHEET.PARTICIPANTS, col: 'department', list: 'department' },
    { sheet: SHEET.PARTICIPANTS, col: 'years_in_service_band', list: 'years_band' },
    { sheet: SHEET.PARTICIPANTS, col: 'age_band', list: 'age_band' },
    { sheet: SHEET.PARTICIPANTS, col: 'gender', list: 'gender' },
    { sheet: SHEET.PARTICIPANTS, col: 'prior_ai_use', list: 'prior_ai_use' },
    { sheet: SHEET.PARTICIPANTS, col: 'status', list: 'participant_status' },

    { sheet: SHEET.DENOMINATOR, col: 'department', list: 'department' },
    { sheet: SHEET.DENOMINATOR, col: 'cadre', list: 'cadre' },
    { sheet: SHEET.DENOMINATOR, col: 'headcount', number: { min: 0, max: 100000 } },
    { sheet: SHEET.DENOMINATOR, col: 'as_of_date', date: true },

    { sheet: SHEET.SESSIONS, col: 'workshop', list: 'workshop' },
    { sheet: SHEET.SESSIONS, col: 'mode', list: 'mode' },
    { sheet: SHEET.SESSIONS, col: 'status', list: 'session_status' },
    { sheet: SHEET.SESSIONS, col: 'is_final_session', list: 'yes_no' },
    { sheet: SHEET.SESSIONS, col: 'date', date: true },
    { sheet: SHEET.SESSIONS, col: 'session_number', number: { min: 1, max: 99 } },
    { sheet: SHEET.SESSIONS, col: 'capacity', number: { min: 1, max: 1000 } },

    { sheet: SHEET.ATTENDANCE, col: 'method', list: 'method' },

    { sheet: SHEET.ITEMS, col: 'workshop', list: 'workshop' },
    { sheet: SHEET.ITEMS, col: 'construct', list: 'construct' },
    { sheet: SHEET.ITEMS, col: 'type', list: 'item_type' },
    { sheet: SHEET.ITEMS, col: 'active', list: 'yes_no' },
    { sheet: SHEET.ITEMS, col: 'reverse_scored', list: 'yes_no' },

    { sheet: SHEET.RESPONSES, col: 'workshop', list: 'workshop' },
    { sheet: SHEET.RESPONSES, col: 'phase', list: 'phase' },

    { sheet: SHEET.SCORES, col: 'workshop', list: 'workshop' },
    { sheet: SHEET.SCORES, col: 'phase', list: 'phase' },

    { sheet: SHEET.FOLLOWUP, col: 'workshop', list: 'workshop' },
    { sheet: SHEET.FOLLOWUP, col: 'still_using_ai_weekly', list: 'yes_no' },
    { sheet: SHEET.FOLLOWUP, col: 'output_still_in_use', list: 'yes_no_na' },
    { sheet: SHEET.FOLLOWUP, col: 'invite_status', list: 'invite_status' },
    { sheet: SHEET.FOLLOWUP, col: 'due_date', date: true },
    // 0-60 matches the limit Followup.gs enforces on submission. If the two
    // ever disagree, a value typed into the Sheet by hand would pass the
    // Sheet and fail the app, which is worse than either limit alone.
    { sheet: SHEET.FOLLOWUP, col: 'hours_saved_per_week_self_report',
      number: { min: 0, max: 60 } },

    { sheet: SHEET.FEEDBACK, col: 'overall_rating', list: 'rating5' },
    { sheet: SHEET.FEEDBACK, col: 'relevance', list: 'rating5' },
    { sheet: SHEET.FEEDBACK, col: 'facilitator', list: 'rating5' },
    { sheet: SHEET.FEEDBACK, col: 'pace', list: 'pace' },
    { sheet: SHEET.FEEDBACK, col: 'nps', list: 'nps' },

    { sheet: SHEET.OUTPUTS, col: 'workshop', list: 'workshop' },
    { sheet: SHEET.OUTPUTS, col: 'output_type', list: 'output_type' },
    { sheet: SHEET.OUTPUTS, col: 'status', list: 'output_status' },
    { sheet: SHEET.OUTPUTS, col: 'department', list: 'department' },
    { sheet: SHEET.OUTPUTS, col: 'jpict_status', list: 'gov_status' },
    { sheet: SHEET.OUTPUTS, col: 'kik_status', list: 'gov_status' },
    { sheet: SHEET.OUTPUTS, col: 'myipo_status', list: 'gov_status' },
    { sheet: SHEET.OUTPUTS, col: 'date_deployed', date: true },

    { sheet: SHEET.ROLES, col: 'role', list: 'role' },
    { sheet: SHEET.ROLES, col: 'active', list: 'yes_no' },
    { sheet: SHEET.LISTS, col: 'active', list: 'yes_no' }
  ];
}

/* ========================================================================== */
/* 6. THE SETUP ITSELF                                                        */
/* ========================================================================== */

/**
 * Creates or repairs the whole database. SAFE TO RE-RUN.
 * What it does:  creates missing tabs, adds missing columns on the right,
 *                seeds any missing Lists / Labels / Config rows, re-applies
 *                dropdown validation, protects the header rows.
 * What it never does: delete a tab, delete a column, overwrite your data or
 *                overwrite a translation you have edited.
 * Returns an array of plain-English lines describing what changed.
 */
function setupSystem() {
  return withLock_(function () { return runSetup_(); }, 120000);
}

function runSetup_() {
  var ss = getDb_();
  var report = [];

  PropertiesService.getScriptProperties().setProperty(PROP_DB_ID, ss.getId());

  if (ss.getSpreadsheetTimeZone() !== 'Asia/Kuala_Lumpur') {
    ss.setSpreadsheetTimeZone('Asia/Kuala_Lumpur');
    report.push('Time zone set to Asia/Kuala_Lumpur.');
  }

  SCHEMA_().forEach(function (def) {
    var sh = ss.getSheetByName(def.name);
    if (!sh) {
      sh = ss.insertSheet(def.name);
      report.push('Created sheet: ' + def.name);
    }
    ensureHeaders_(sh, def.headers, report);
    styleSheet_(sh, def);
  });

  report = report.concat(seedLists_());
  report = report.concat(seedLabels_());
  report = report.concat(seedConfig_());
  report = report.concat(seedOwnerAsAdmin_());

  cacheClear_();                       // so the new Lists/Labels are picked up
  report = report.concat(applyValidation_());
  report = report.concat(protectHeaders_());
  reorderSheets_(ss, report);
  removeDefaultSheet_(ss, report);

  upsertConfig_('setup_version', SETUP_VERSION);
  cacheClear_();

  if (report.length === 0) { report.push('Everything was already in place. Nothing to change.'); }
  logAudit_('SETUP_RUN', '', SETUP_VERSION, report.join(' | '));
  return report;
}

/**
 * Writes the header row if the sheet is empty; otherwise appends only the
 * columns that are missing, at the right-hand end. Existing data is untouched,
 * which is what lets later stages add columns to a live system.
 */
function ensureHeaders_(sh, headers, report) {
  var current = headerRow_(sh);
  if (current.length === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    return;
  }
  var missing = headers.filter(function (h) { return current.indexOf(h) === -1; });
  if (missing.length) {
    sh.getRange(1, current.length + 1, 1, missing.length).setValues([missing]);
    report.push(sh.getName() + ': added column(s) ' + missing.join(', '));
  }
}

/**
 * Freezes and formats the header row, sets sensible column widths, and gives
 * every timestamp column a readable date format so Admins can scan the sheet.
 */
function styleSheet_(sh, def) {
  var headers = headerRow_(sh);
  if (!headers.length) { return; }

  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, headers.length)
    .setFontWeight('bold').setFontColor('#ffffff').setBackground('#0b5c7a')
    .setVerticalAlignment('middle').setWrap(false);
  sh.setRowHeight(1, 32);

  // One call for all columns, then widen only the free-text ones.
  sh.setColumnWidths(1, headers.length, 150);
  (def.wide || []).forEach(function (name) {
    var i = headers.indexOf(name);
    if (i !== -1) { sh.setColumnWidth(i + 1, 260); }
  });

  // Date and timestamp columns, recognised by their name.
  var rows = Math.max(sh.getMaxRows() - 1, 1);
  var clockOnly = ['start_time', 'end_time'];     // kept as the text 09:00
  var dateOnly  = ['date', 'as_of_date', 'date_deployed'];  // 2026-12-05
  headers.forEach(function (h, i) {
    var fmt = null;
    if (clockOnly.indexOf(h) !== -1)      { fmt = '@'; }   // plain text 09:00
    else if (dateOnly.indexOf(h) !== -1)  { fmt = 'yyyy-mm-dd'; }
    else if (/(_at|_on|_time|_timestamp|_expires)$/.test(h)) { fmt = 'yyyy-mm-dd hh:mm:ss'; }
    if (fmt) { sh.getRange(2, i + 1, rows, 1).setNumberFormat(fmt); }
  });

  if (def.note) {
    sh.getRange(1, 1).setNote(def.name + ' — ' + def.note);
  }
}

/** Adds any missing dropdown values. Your edits to existing rows are kept. */
function seedLists_() {
  var report = [];
  var t = readTable_(SHEET.LISTS);
  var have = {};
  t.objects.forEach(function (r) {
    have[String(r.list_name).trim() + '||' + String(r.value_code).trim()] = true;
  });
  var rows = [];
  DEFAULT_LISTS_().forEach(function (r) {
    if (!have[r[0] + '||' + r[1]]) {
      rows.push([r[0], r[1], r[2], r[3], r[4], 'Yes']);
    }
  });
  if (rows.length) {
    var sh = getSheet_(SHEET.LISTS);
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, 6).setValues(rows);
    report.push('Lists: seeded ' + rows.length + ' dropdown value(s).');
  }
  return report;
}

/** Adds any missing label keys. Translations you have edited are never touched. */
function seedLabels_() {
  var report = [];
  var t = readTable_(SHEET.LABELS);
  var have = {};
  t.objects.forEach(function (r) { have[String(r.key).trim()] = true; });
  var rows = [];
  DEFAULT_LABELS_().forEach(function (r) {
    if (!have[r[0]]) { rows.push([r[0], r[1], r[2], r[3] || '', '']); }
  });
  if (rows.length) {
    var sh = getSheet_(SHEET.LABELS);
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, 5).setValues(rows);
    report.push('Labels: seeded ' + rows.length + ' bilingual label(s).');
  }
  return report;
}

/** Adds any missing Config key. Values you have changed are never touched. */
function seedConfig_() {
  var report = [];
  var t = readTable_(SHEET.CONFIG);
  var have = {};
  t.objects.forEach(function (r) { have[String(r.key).trim()] = true; });
  var rows = [];
  DEFAULT_CONFIG_().forEach(function (r) {
    if (!have[r[0]]) { rows.push([r[0], r[1], r[2]]); }
  });
  if (rows.length) {
    var sh = getSheet_(SHEET.CONFIG);
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, 3).setValues(rows);
    report.push('Config: seeded ' + rows.length + ' setting(s).');
  }
  return report;
}

/** Sets or updates one Config value. Call inside withLock_(). */
function upsertConfig_(key, value) {
  var t = readTable_(SHEET.CONFIG);
  for (var i = 0; i < t.objects.length; i++) {
    if (String(t.objects[i].key).trim() === key) {
      patchRow_(SHEET.CONFIG, t.objects[i]._row, { value: value });
      cacheClear_();
      return;
    }
  }
  appendObject_(SHEET.CONFIG, { key: key, value: value, description: '' });
  cacheClear_();
}

/** The person who deploys the app must always be an Admin, or nobody can log in. */
function seedOwnerAsAdmin_() {
  var report = [];
  var owner = getOwnerEmail_();
  if (!owner) { return report; }
  var t = readTable_(SHEET.ROLES);
  for (var i = 0; i < t.objects.length; i++) {
    if (String(t.objects[i].email).toLowerCase().trim() === owner) { return report; }
  }
  appendObject_(SHEET.ROLES, {
    email: owner, role: ROLE.ADMIN, full_name: '', active: 'Yes',
    added_on: new Date(), added_by: 'setupSystem',
    notes: 'System owner. Do not remove.'
  });
  report.push('Roles: added the system owner (' + owner + ') as Admin.');
  return report;
}

/**
 * Puts a dropdown (or date / number rule) on the right column of every sheet,
 * from row 2 to the bottom of the sheet. Re-run this after editing Lists.
 */
function applyValidation_() {
  var report = [];
  var byList = getLists_();
  var applied = 0;
  VALIDATION_().forEach(function (rule) {
    var sh = getDb_().getSheetByName(rule.sheet);
    if (!sh) { return; }
    var headers = headerRow_(sh);
    var idx = headers.indexOf(rule.col);
    if (idx === -1) { return; }
    var rows = sh.getMaxRows() - 1;
    if (rows < 1) { sh.insertRowsAfter(sh.getMaxRows(), 10); rows = sh.getMaxRows() - 1; }
    var range = sh.getRange(2, idx + 1, rows, 1);
    var dv = null;
    if (rule.list) {
      var values = (byList[rule.list] || []).map(function (x) { return x.value; });
      if (!values.length) { return; }
      dv = SpreadsheetApp.newDataValidation()
        .requireValueInList(values, true)
        .setAllowInvalid(false)
        .setHelpText('Choose one of: ' + values.join(', '))
        .build();
    } else if (rule.date) {
      dv = SpreadsheetApp.newDataValidation()
        .requireDate().setAllowInvalid(false)
        .setHelpText('Enter a date.').build();
    } else if (rule.number) {
      dv = SpreadsheetApp.newDataValidation()
        .requireNumberBetween(rule.number.min, rule.number.max)
        .setAllowInvalid(false)
        .setHelpText('Enter a number between ' + rule.number.min + ' and ' + rule.number.max + '.')
        .build();
    }
    if (dv) { range.setDataValidation(dv); applied++; }
  });
  report.push('Validation: applied ' + applied + ' dropdown / date / number rule(s).');
  return report;
}

/** Stops anyone accidentally renaming a header, which would break the code. */
function protectHeaders_() {
  var report = [];
  var ss = getDb_();
  var tag = 'HTPN header row - do not rename columns';
  SCHEMA_().forEach(function (def) {
    var sh = ss.getSheetByName(def.name);
    if (!sh) { return; }
    sh.getProtections(SpreadsheetApp.ProtectionType.RANGE).forEach(function (p) {
      if (p.getDescription() === tag) { p.remove(); }
    });
    var cols = Math.max(headerRow_(sh).length, 1);
    sh.getRange(1, 1, 1, cols).protect().setDescription(tag).setWarningOnly(true);
  });
  report.push('Protection: header rows are warning-protected on all sheets.');
  return report;
}

/** Puts the tabs in a sensible order: data first, configuration last. */
function reorderSheets_(ss, report) {
  var order = SCHEMA_().map(function (d) { return d.name; });
  var moved = 0;
  order.forEach(function (name, i) {
    var sh = ss.getSheetByName(name);
    if (!sh) { return; }
    if (sh.getIndex() !== i + 1) {
      ss.setActiveSheet(sh);
      ss.moveActiveSheet(i + 1);
      moved++;
    }
  });
  if (moved) { report.push('Reordered ' + moved + ' tab(s).'); }
}

/** Deletes the empty "Sheet1" Google creates with every new spreadsheet. */
function removeDefaultSheet_(ss, report) {
  var names = ['Sheet1', 'Helaian1'];
  names.forEach(function (n) {
    var sh = ss.getSheetByName(n);
    if (sh && sh.getLastRow() === 0 && ss.getSheets().length > 1) {
      ss.deleteSheet(sh);
      report.push('Removed the empty default sheet "' + n + '".');
    }
  });
}

/** Which tabs exist and which are missing. Used by the web app on start-up. */
function checkSetup_() {
  var missing = [];
  SCHEMA_().forEach(function (def) {
    if (!sheetExists_(def.name)) { missing.push(def.name); }
  });
  return { ok: missing.length === 0, missing: missing };
}

/* ========================================================================== */
/* 7. TEST DATA  --  five dummy participants for the Stage 1 test checklist   */
/*    Menu: HIO Admin > Test data > Add five demo participants                */
/* ========================================================================== */

function DEMO_ROWS_() {
  return [
    ['Demo Satu Pakar',      'htpn.demo1@moh.gov.my', 'Specialist',      'UD 54', 'Internal Medicine',        'Ward 5A',   '10-19', '45-54', 'Female',            'Occasional', 'Yes'],
    ['Demo Dua Pegawai',     'htpn.demo2@moh.gov.my', 'Medical Officer', 'UD 44', 'Emergency & Trauma',       'Red Zone',  '5-9',   '35-44', 'Male',              'Weekly',     'Yes'],
    ['Demo Tiga Jururawat',  'htpn.demo3@moh.gov.my', 'Staff Nurse',     'U 29',  'Nursing',                  'Ward 3B',   '1-4',   '25-34', 'Female',            'None',       'No'],
    ['Demo Empat Farmasi',   'htpn.demo4@moh.gov.my', 'Pharmacist',      'UF 44', 'Pharmacy',                 'Outpatient', '10-19', '35-44', 'Female',           'Daily',      'Yes'],
    ['Demo Lima Pentadbir',  'htpn.demo5@moh.gov.my', 'Administrative',  'N 29',  'Administration & Finance', '',          '20+',   '55+',   'Prefer not to say', 'None',       'No']
  ];
}

/** Adds the five demo participants. Does nothing for one that already exists. */
function seedDemoParticipants() {
  var added = withLock_(function () {
    var out = [];
    DEMO_ROWS_().forEach(function (d) {
      if (findParticipantByEmail_(d[1])) { return; }
      var code = nextParticipantCode_();
      var now = new Date();
      appendObject_(SHEET.PARTICIPANTS, {
        participant_code: code,
        full_name: d[0],
        email: d[1],
        consent_research: d[10],
        consent_timestamp: now,
        cadre: d[2],
        grade: d[3],
        department: d[4],
        unit: d[5],
        years_in_service_band: d[6],
        age_band: d[7],
        gender: d[8],
        prior_ai_use: d[9],
        registered_on: now,
        consent_training: 'Yes',
        consent_training_timestamp: now,
        cadre_other: '',
        status: 'Active',
        last_updated: now,
        updated_by: 'seedDemoParticipants'
      });
      logAudit_('REGISTER_DEMO', SHEET.PARTICIPANTS, code, { email: d[1] });
      out.push(code + ' ' + d[1]);
    });
    return out;
  });
  var msg = added.length
    ? 'Added ' + added.length + ' demo participant(s):\n' + added.join('\n')
    : 'All five demo participants already exist.';
  toast_(msg);
  return added;
}

/** Removes every row whose email contains "htpn.demo". Test data only. */
function deleteDemoParticipants() {
  var removed = withLock_(function () {
    var sh = getSheet_(SHEET.PARTICIPANTS);
    var t = readTable_(SHEET.PARTICIPANTS);
    var kill = t.objects.filter(function (r) {
      return String(r.email).toLowerCase().indexOf('htpn.demo') !== -1;
    }).map(function (r) { return r._row; }).sort(function (a, b) { return b - a; });
    kill.forEach(function (row) { sh.deleteRow(row); });
    logAudit_('DELETE_DEMO', SHEET.PARTICIPANTS, '', { rows_removed: kill.length });
    return kill.length;
  });
  toast_('Removed ' + removed + ' demo participant row(s).');
  return removed;
}

/** Small helper: a toast in the Sheet if we are in the Sheet, else a log line. */
/* ========================================================================== */
/* A STARTER QUESTION BANK                                                    */
/*                                                                            */
/* These are DRAFTS. They are here so that the system can be tested end to    */
/* end on the day it is installed, and so that HIO has something concrete to  */
/* argue with rather than a blank sheet.                                      */
/*                                                                            */
/* Before the first real cohort sits the pre-test, HIO must review every      */
/* question for accuracy and wording, and the research team must be content   */
/* that the Likert items measure what the paper claims they measure. Once a   */
/* question has been answered it can no longer be reworded, so the review     */
/* has to happen first. Nothing is seeded automatically: an Admin chooses     */
/* HIO Admin -> Test data -> Add the starter question bank.                   */
/* ========================================================================== */

/** The Likert items that are the same for all three workshops. */
function STARTER_LIKERT_() {
  return [
    ['AI literacy', 'Saya boleh menerangkan kepada rakan sekerja apa yang AI generatif boleh dan tidak boleh lakukan.',
     'I can explain to a colleague what generative AI can and cannot do.', false],
    ['AI literacy', 'Saya tahu cara menyemak sama ada jawapan yang diberikan oleh alat AI itu tepat.',
     'I know how to check whether an answer from an AI tool is accurate.', false],
    ['AI literacy', 'Saya faham risiko privasi apabila maklumat dimasukkan ke dalam alat AI awam.',
     'I understand the privacy risks of putting information into a public AI tool.', false],
    ['attitude', 'Alat AI boleh meningkatkan mutu kerja saya.',
     'AI tools can improve the quality of my work.', false],
    ['attitude', 'Penggunaan AI dalam kerja hospital lebih banyak mendatangkan risiko berbanding manfaat.',
     'Using AI in hospital work brings more risk than benefit.', true],
    ['attitude', 'Saya bersedia mencuba alat AI baharu dalam kerja harian saya.',
     'I am willing to try new AI tools in my daily work.', false],
    ['self-efficacy', 'Saya yakin boleh menggunakan alat yang diajar tanpa bantuan.',
     'I am confident I can use the tools taught without help.', false],
    ['self-efficacy', 'Saya yakin boleh mengajar rakan sekerja menggunakan alat ini.',
     'I am confident I could teach a colleague to use these tools.', false],
    ['self-efficacy', 'Saya yakin boleh menyelesaikan masalah apabila alat tidak berfungsi seperti dijangka.',
     'I am confident I can work out what to do when a tool does not behave as expected.', false]
  ];
}

/** The knowledge questions, which differ by workshop. */
function STARTER_MCQ_() {
  return {
    W1: [
      ['Apakah yang dimaksudkan dengan "prompt" apabila menggunakan Gemini?',
       'What is a "prompt" when using Gemini?',
       [['Arahan atau soalan yang anda berikan kepada alat itu', 'The instruction or question you give the tool'],
        ['Nama model AI tersebut', 'The name of the AI model'],
        ['Fail yang dimuat naik', 'A file you upload'],
        ['Laporan yang dihasilkan', 'The report it produces']], 1],
      ['NotebookLM menjawab soalan berdasarkan apa?',
       'What does NotebookLM base its answers on?',
       [['Keseluruhan internet', 'The whole internet'],
        ['Sumber yang anda muat naik ke dalam buku nota itu', 'The sources you upload into the notebook'],
        ['Rekod perubatan hospital', 'The hospital medical records'],
        ['Data latihan model sahaja', 'The model training data only']], 2],
      ['Antara berikut, yang manakah TIDAK boleh sekali-kali dimasukkan ke dalam alat AI awam?',
       'Which of the following must NEVER be put into a public AI tool?',
       [['Soalan am tentang garis panduan klinikal', 'A general question about a clinical guideline'],
        ['Draf minit mesyuarat tanpa nama pesakit', 'A draft of meeting minutes with no patient names'],
        ['Nama, nombor kad pengenalan atau rekod pesakit', 'A patient name, IC number or record'],
        ['Senarai semak latihan', 'A training checklist']], 3],
      ['Apakah maksud "hallucination" dalam konteks AI generatif?',
       'What does "hallucination" mean for generative AI?',
       [['Alat itu menjadi perlahan', 'The tool becomes slow'],
        ['Alat itu memberikan jawapan yang kedengaran yakin tetapi salah', 'The tool gives an answer that sounds confident but is wrong'],
        ['Alat itu enggan menjawab', 'The tool refuses to answer'],
        ['Alat itu memaparkan imej', 'The tool shows an image']], 2],
      ['Mengapakah petikan sumber (citation) dalam NotebookLM berguna?',
       'Why are the source citations in NotebookLM useful?',
       [['Ia menjadikan jawapan lebih panjang', 'They make the answer longer'],
        ['Ia membolehkan anda menyemak jawapan terhadap dokumen asal', 'They let you check the answer against the original document'],
        ['Ia mempercepatkan alat itu', 'They make the tool faster'],
        ['Ia diperlukan oleh undang-undang', 'They are required by law']], 2],
      ['Apakah langkah terbaik sebelum menggunakan jawapan AI dalam laporan rasmi?',
       'What is the best step before using an AI answer in an official report?',
       [['Menghantarnya terus kerana ia pantas', 'Send it straight on because it is quick'],
        ['Menyemak fakta terhadap sumber yang boleh dipercayai', 'Check the facts against a trustworthy source'],
        ['Menukar beberapa perkataan', 'Change a few words'],
        ['Meminta alat itu menyemak dirinya sendiri', 'Ask the tool to check itself']], 2]
    ],
    W2: [
      ['Apakah yang perlu ditentukan TERLEBIH DAHULU sebelum membina papan pemuka?',
       'What should be decided FIRST before building a dashboard?',
       [['Warna carta', 'The chart colours'],
        ['Keputusan yang hendak disokong oleh papan pemuka itu', 'The decision the dashboard is meant to support'],
        ['Bilangan carta', 'The number of charts'],
        ['Jenis fail output', 'The output file type']], 2],
      ['Carta yang dikemas kini secara automatik apabila data berubah memerlukan apa?',
       'A chart that updates automatically when the data changes needs what?',
       [['Imej carta yang ditampal', 'A pasted picture of the chart'],
        ['Rujukan langsung kepada julat data', 'A live reference to the data range'],
        ['Fail PDF', 'A PDF file'],
        ['Cetakan mingguan', 'A weekly printout']], 2],
      ['Papan pemuka yang memaparkan data agregat peringkat wad patut dikongsi di mana?',
       'Where should a dashboard showing ward-level aggregate data be shared?',
       [['Laman awam di internet', 'A public website'],
        ['Kumpulan WhatsApp jabatan', 'A department WhatsApp group'],
        ['Google Site yang dihadkan kepada domain hospital', 'A Google Site restricted to the hospital domain'],
        ['Pemacu peribadi', 'A personal drive']], 3],
      ['Dalam kadar (rate), apakah peranan penyebut (denominator)?',
       'In a rate, what is the role of the denominator?',
       [['Bilangan kes', 'The number of cases'],
        ['Populasi atau peluang yang dirujuk oleh kes itu', 'The population or opportunities the cases are drawn from'],
        ['Sasaran prestasi', 'The performance target'],
        ['Tempoh masa sahaja', 'The time period only']], 2]
    ],
    W3: [
      ['Dalam Apps Script, apakah maksud "Execute as: me"?',
       'In Apps Script, what does "Execute as: me" mean?',
       [['Setiap pengguna menjalankan skrip dengan kebenaran mereka sendiri', 'Each user runs the script with their own permissions'],
        ['Skrip berjalan dengan kebenaran pemilik, bukan pengguna', 'The script runs with the owner permissions, not the user'],
        ['Skrip hanya berjalan untuk pentadbir', 'The script only runs for administrators'],
        ['Skrip tidak memerlukan kebenaran', 'The script needs no permissions']], 2],
      ['Mengapakah LockService digunakan semasa menulis ke dalam Sheet?',
       'Why is LockService used when writing to a Sheet?',
       [['Untuk menjadikan skrip lebih pantas', 'To make the script faster'],
        ['Untuk menghalang dua penulisan serentak daripada bertindih', 'To stop two simultaneous writes from clashing'],
        ['Untuk menyulitkan data', 'To encrypt the data'],
        ['Untuk menyimpan tetapan', 'To store settings']], 2],
      ['Apakah yang tidak sekali-kali patut disimpan dalam aplikasi web latihan seperti ini?',
       'What should never be stored in a training web app like this one?',
       [['Kod peserta', 'A participant code'],
        ['Tarikh kelas', 'A class date'],
        ['Data pesakit yang boleh dikenal pasti', 'Patient identifiable data'],
        ['Markah ujian', 'A test score']], 3],
      ['Apakah tujuan utama log audit?',
       'What is the main purpose of an audit log?',
       [['Menjimatkan ruang simpanan', 'To save storage space'],
        ['Merekodkan siapa menukar apa dan bila', 'To record who changed what and when'],
        ['Mempercepatkan aplikasi', 'To speed up the app'],
        ['Menggantikan sandaran', 'To replace backups']], 2]
    ]
  };
}

/**
 * Adds the starter questions to the item bank. Safe to run twice: a question
 * whose English wording already exists for that workshop is skipped, so no
 * duplicates appear and nothing already answered is touched.
 */
function seedStarterItems() {
  var ui = null;
  try { ui = SpreadsheetApp.getUi(); } catch (e) { ui = null; }
  if (ui) {
    var answer = ui.alert('Add the starter question bank?',
      'This adds about 41 DRAFT questions to the item bank for W1, W2 and W3.\n\n' +
      'They are a starting point, not an approved instrument. Review every one ' +
      'before a real cohort sits the pre-test: once a question has been ' +
      'answered its wording can no longer be changed.\n\nContinue?',
      ui.ButtonSet.YES_NO);
    if (answer !== ui.Button.YES) { return; }
  }

  var email = getActiveEmail_() || getOwnerEmail_();
  var added = 0, skipped = 0;

  withLock_(function () {
    var existing = {};
    readTable_(SHEET.ITEMS).objects.forEach(function (r) {
      existing[str_(r.workshop).toUpperCase() + '||' + str_(r.item_text_en).toLowerCase()] = 1;
    });

    var mcq = STARTER_MCQ_();
    var likert = STARTER_LIKERT_();
    var now = new Date();

    ['W1', 'W2', 'W3'].forEach(function (w) {
      var order = 0;

      (mcq[w] || []).forEach(function (q) {
        order += 10;
        var key = w + '||' + String(q[1]).toLowerCase();
        if (existing[key]) { skipped++; return; }
        var options = q[2].map(function (o) { return { bm: o[0], en: o[1] }; });
        appendObject_(SHEET.ITEMS, {
          item_id: nextItemId_(), workshop: w, construct: 'knowledge',
          item_text_bm: q[0], item_text_en: q[1], type: 'MCQ',
          options_json: JSON.stringify(options), correct_option: String(q[3]),
          active: 'Yes', reverse_scored: 'No', sort_order: order,
          created_by: email, created_at: now, retired_at: ''
        });
        added++;
      });

      likert.forEach(function (q) {
        order += 10;
        var key = w + '||' + String(q[2]).toLowerCase();
        if (existing[key]) { skipped++; return; }
        appendObject_(SHEET.ITEMS, {
          item_id: nextItemId_(), workshop: w, construct: q[0],
          item_text_bm: q[1], item_text_en: q[2], type: 'Likert5',
          options_json: '', correct_option: '',
          active: 'Yes', reverse_scored: q[3] ? 'Yes' : 'No', sort_order: order,
          created_by: email, created_at: now, retired_at: ''
        });
        added++;
      });
    });

    logAudit_('ITEM_SEED', SHEET.ITEMS, '', { added: added, skipped: skipped });
    return true;
  });

  toast_('Starter questions: ' + added + ' added, ' + skipped + ' already there.');
  return { added: added, skipped: skipped };
}

function toast_(message) {
  try { SpreadsheetApp.getActive().toast(message, 'HIO Training System', 10); }
  catch (e) { console.log(message); }
}
