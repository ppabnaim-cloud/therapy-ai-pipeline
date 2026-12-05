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
        'barriers', 'submitted_at'],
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
    ['followup_days', 90, 'Stage 4: days after workshop completion to send the follow-up survey.'],
    ['followup_reminder_days', 97, 'Stage 4: days after completion to send one reminder.'],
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
    ['dq_all_clear', 'Tiada isu dijumpai.', 'No issues found.', 'admin'],

    ['nav_checkin', 'Daftar Hadir', 'Check in', 'nav'],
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

    { sheet: SHEET.FOLLOWUP, col: 'workshop', list: 'workshop' },
    { sheet: SHEET.FOLLOWUP, col: 'still_using_ai_weekly', list: 'yes_no' },
    { sheet: SHEET.FOLLOWUP, col: 'output_still_in_use', list: 'yes_no_na' },
    { sheet: SHEET.FOLLOWUP, col: 'hours_saved_per_week_self_report', number: { min: 0, max: 80 } },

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
function toast_(message) {
  try { SpreadsheetApp.getActive().toast(message, 'HIO Training System', 10); }
  catch (e) { console.log(message); }
}
