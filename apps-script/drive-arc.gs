/**
 * ISS Admissions: Drive folder and ARC from AIMS (decision D99; brief proposals/aims-drive-folder-arc.md).
 *
 * The AIMS userscript posts one saved application (appId, applicantId, fullName, dob YYYY-MM-DD, intake) to this web app in a
 * new tab. The page shows what it will make; nothing is made before a button press. Then it finds or makes
 * "[APP ID] Full Name (Grade N)" in the AY folder named by the intake, and copies and fills the ARC (Grades 1 to 12).
 *
 * Deploy: Web app, Execute as "User accessing the web app", Who has access "Anyone within ISS". It runs as the person clicking,
 * so it can only make what that person can already make in the Admissions shared drive. No stored credential; each page's
 * buttons carry a short code so only this page can start a write; the IDs of folders it just made are cached for 10 minutes.
 * Opening the /exec address directly (GET) shows an access check, with a write test that cleans up after itself.
 *
 * D103: the confirm page's Folder and ARC cards are tick boxes (the ARC needs the folder); a success page sends the folder and ARC
 * links to the AIMS tab that opened it (window.top.opener, that AIMS site's origin only, with the ref that tab sent), which fills and
 * saves Other 1 and Other 2 and answers; Copy folder link stays as the fallback.
 *
 * D104: the userscript sends its AIMS host as `aims`; SITES says which Drive root that site may use (test site: the sandbox
 * "Iris test – 1. Applications"; live AIMS: the real root, added with the live address). Any other host: nothing is made.
 *
 * D106: every case folder holds four subfolders (SUBFOLDERS, Liang's names); the ARC stays at the top. Generate adds any that
 * are missing (a name matches after trimming, ignoring case, ’ read as '); nothing in the folder is moved or renamed.
 *
 * D107/D108: step=file. Open on the AIMS application page posts the new Folder-tab uploads (base64, one form); each real file is
 * copied into the case folder's subfolder for its AIMS category (CATEGORY_SUB; D129: some one level deeper, CATEGORY_INNER), named as in AIMS, with "AIMS row <row ID>" in its
 * description so a row is never filed twice (a non-binned file anywhere under the case folder). Nothing is replaced, moved or deleted.
 * All filed and nothing else to report: the page says so, answers the AIMS tab with the row IDs and goes to the folder; otherwise it
 * shows what was filed, what was already there and what was not filed and why.
 *
 * D109: Generate fills every ARC token (gender, nationality, applying grade, start date = AIMS Course Period start, today's date as
 * document date), makes K1 and K2 ARCs from the PYP template, files the AIMS uploads it was sent (the D108 filing), then leaves Iris's
 * waiting text in the notes cell and queues a notes job. The job (runNotesJob_) reads the case folder's subfolders 1, 3 and 4 (never
 * parents' or medical documents), asks Claude (one call, structured JSON) and writes the admissions notes and, if blank, the current
 * grade, only into a cell that still holds Iris's own waiting text. The result page starts the job at once (google.script.run);
 * a 5-minute trigger (notesTick, turned on from the check page) finishes it when the tab is closed. The queue in Script Properties
 * holds ids, agent, resident status and dates only. Notes run only on sites with notes: true (both sites since 9 Dec 2026, D111).
 *
 * D111: Open also sends Other 1's address as `link`. When no Iris case folder exists (a folder made by hand before Iris), nothing is
 * filed and the page sends the tab to that folder (a plain Drive folder address only), so Open still opens the family's folder.
 *
 * Safety: details come by POST, never in a URL; logs carry the App ID and an error kind only, never a name, Applicant ID or
 * date of birth; names are written to the sheet as text; one script lock stops a double click making two folders.
 */
var APPLICATIONS_ID = '1vWAYxOsZIyvLFBNtP_2w_hHqh5ox3GkR'; // Admissions shared drive > 2. Admissions Ops (the real root; briefs call it "1. Applications")
var TEMPLATE_1_5 = '1o5DLjGlPzGDF3yd3yPoHBJy9JfTWGCjfi0yCILSN9aU'; // ARC template, Grades 1 to 5
var TEMPLATE_6_12 = '1DJEf0yyM8xC8bSKWfs_7Zmfl4P-5nGYznXFvhYSJktM'; // ARC template, Grades 6 to 12
var EXEC_URL = ''; // leave empty unless the page's buttons post to a /dev address: then paste the deployment's /exec address here
var LOCK_WAIT_MS = 8000;
var TOKEN_DAYS = 2; // a button's code works on the day its page was shown and the next
var STEPS = { preview: 1, make: 1, rename: 1, move: 1, selftest: 1, file: 1, bgon: 1, bgoff: 1, notes: 1 }; // notes: D114 rewrite from AIMS; step=toddle goes to toddle.gs (D120)
var GRADES = ['K1', 'K2', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
var MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
var FOLDER_URL = 'https://drive.google.com/drive/folders/';
// D106 (Liang, 8 Dec 2026): made inside every case folder; which AIMS document category goes where is in proposals/aims-drive-subfolders.md
var SUBFOLDERS = ["1. Student's Document", "2. Parents' Document", '3. Academic Reports', '4. Others'];
// D107: which subfolder each AIMS Application Folder category goes in (proposals/aims-drive-subfolders.md); any other category: 4. Others
var CATEGORY_SUB = {
  'Birth Certificate': 0, 'Passport': 0, 'Photograph': 0, 'NRIC/ Re-Entry Permit (Permanent Resident only) / FIN card': 0, 'Immunisation Record': 0, 'Medical Report': 0,
  'Relevant medical, psychoeducation, developmental or special education evaluation reports': 3, // D129: into 4. Others / Psych Reports
  "Father's NRIC/ Re-Entry Permit (Permanent Resident only) / FIN card": 1, "Father's Passport": 1, "Father's Photograph": 1,
  "Mother's NRIC/ Re-Entry Permit (Permanent Resident only) / FIN card": 1, "Mother's Passport": 1, "Mother's Photograph": 1, 'Parent Letter of Consent': 1,
  "Parents' Marriage Certificate / Divorce Certificate & Official Custody Papers": 1,
  'Academic Progress Report': 2, 'Transfer Certificate': 3, 'Others': 3
};
// D129 (Liang, 14 Dec 2026): categories filed one folder deeper, inside their subfolder; the folder is made the first time it's needed
var CATEGORY_INNER = { 'Relevant medical, psychoeducation, developmental or special education evaluation reports': 'Psych Reports' };
var SANDBOX_ID = '1UAqAD41Nsz9JB_kLiIZPdfcNXi-PLML3'; // Admissions shared drive > Iris test – 1. Applications (D104, made 8 Dec 2026)
// D104: the AIMS sites this web app serves, by host, and the Drive root each may write in. The links go back only to https://<host>.
// Live AIMS is added here with its address: '<live host>': { root: APPLICATIONS_ID, label: '2. Admissions Ops' } (the real root's name in Drive).
var SITES = {
  'isstest.aimsapp.com': { root: SANDBOX_ID, label: 'Iris test – 1. Applications', notes: true }, // D109 notes; live too since D111
  'iss.aimsapp.com': { root: APPLICATIONS_ID, label: '2. Admissions Ops', notes: true } // live AIMS (D104; notes on, D111, Liang 9 Dec 2026)
};
function siteOf_(host) { return Object.prototype.hasOwnProperty.call(SITES, host) ? SITES[host] : null; }

// ============================== entry points ==============================
function doPost(e) {
  if (e && e.parameter && e.parameter.step === 'contract') return contract_(e); // D128: Request Contract & Invoice, in contract.gs
  if (e && e.parameter && e.parameter.step === 'toddle') return toddle_(e); // D120: Send to Toddle, in toddle.gs (its own checks and pages)
  var p = readParams_(e);
  try {
    if (p.step === 'selftest') return tokenOk_(p.token, 'selftest') ? selfTest_() : accessCheck_();
    if (p.step === 'bgon' || p.step === 'bgoff') { if (tokenOk_(p.token, 'background') && isOwner_()) setBackground_(p.step === 'bgon'); return accessCheck_(); }
    if (!p.site) { log_(p, 'unknown-site'); return page_('Nothing made', '', [para_('This AIMS site is not set up for Google Drive, so nothing was made. Ask Claude to add it.')], []); }
    if (p.step === 'file') return file_(p);
    if (p.step === 'notes') return rewrite_(p); // D114: Rewrite admissions notes, from the link beside AIMS's ARC field
    return run_(p);
  } catch (err) {
    log_(p, 'unexpected', err);
    if (p.step === 'notes') return page_('Couldn’t finish', factsOf_(p), [para_('Something went wrong on Google’s side, so the notes may not have been rewritten. Press Rewrite admissions notes in AIMS again. If the notes box already says Iris is writing them, Iris finishes them on its own.')], [closeRewrite_]); // D114 review S1
    return page_('Couldn’t finish', factsOf_(p), [para_('Something went wrong on Google’s side. Nothing more was changed. Try again; it makes only what is missing.')],
      [tryAgain_(p, true)]);
  }
}

function execUrl_() { return EXEC_URL || ScriptApp.getService().getUrl(); }

function doGet() {
  return accessCheck_();
}

// ============================== the request ==============================
function readParams_(e) {
  var q = (e && e.parameter) || {};
  var s = function (k) { return q[k] == null ? '' : String(q[k]); };
  var step = s('step');
  return { step: STEPS.hasOwnProperty(step) ? step : '', rawStep: step, appId: s('appId').trim().toUpperCase(), applicantId: s('applicantId').trim(),
    fullName: s('fullName').replace(/^\s+|\s+$/g, ''), dob: s('dob').trim(), intake: s('intake').trim(), token: s('token').trim(), seen: s('seen').trim(),
    ref: /^[A-Za-z0-9_-]{16,64}$/.test(s('ref').trim()) ? s('ref').trim() : '', // the AIMS tab's one-time code for the links it gets back (D103)
    arcId: /^[A-Za-z0-9_-]{20,100}$/.test(s('arcId').trim()) ? s('arcId').trim() : '', // D114: the ARC id from AIMS's Other 2 link
    docs: p_docs_(q), docsRaw: p_docs_(q) ? String(q.docs) : '', pick: s('pick') === '1', folder: s('folder') === '1', arc: s('arc') === '1',
    aims: siteOf_(s('aims').trim()) ? s('aims').trim() : '', site: siteOf_(s('aims').trim()), // D104: the AIMS site, only if listed
    // D109: AIMS's own display texts, read at the click; '' when AIMS has none (agent '' = Direct)
    gender: fact_(s('gender')), nationality: fact_(s('nationality')), residentStatus: fact_(s('residentStatus')), agent: fact_(s('agent')),
    startDate: parseDob_(s('startDate').trim(), 2000) ? s('startDate').trim() : '',
    lang: cleanLang_(s('lang')), // D121: the application form's language answers (Part F, questions 1 to 7), read by the AIMS tab
    // live fix 9 Dec 2026 (APP100035): the uploads stay in the AIMS tab; the press asks for them, so no page carries them
    docsAsk: s('docsAsk') === '1', uploads: /^\d{1,3}$/.test(s('uploads')) ? Number(s('uploads')) : 0,
    link: folderLink_(s('link')) }; // D111: Other 1, rebuilt as a plain folder address, or ''
}
// D111: a Drive folder address as people paste it (…/drive/folders/<id>, …/drive/u/0/folders/<id>, ?usp=sharing) -> FOLDER_URL + id, else ''
// D121: plain text, line breaks kept, other control characters out, at most 600 characters; never logged
function cleanLang_(v) {
  return String(v || '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').split('\n')
    .map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean).join('\n').slice(0, LANG_MAX_).trim();
}
var LANG_MAX_ = 600;
function folderLink_(v) {
  var m = /^https:\/\/drive\.google\.com\/(?:drive\/(?:u\/\d{1,2}\/)?)?folders\/([A-Za-z0-9_-]{10,})\/?(?:[?#][^\s"'<>]*)?$/.exec(String(v || '').trim());
  return m ? FOLDER_URL + m[1] : '';
}
function fact_(v) { v = String(v || '').replace(/\s+/g, ' ').trim(); return /^-+\s*select\s*-+$/i.test(v) ? '' : v.slice(0, 120); }

// D107: the docs field (JSON array). null when it is missing or not readable: then nothing is filed.
var ROW_ID_ = /^GIDA[0-9A-Za-z]+$/;
var DOC_STATES_ = { file: 1, nofile: 1, unreadable: 1, toolarge: 1, left: 1 };
function p_docs_(q) {
  if (q.docs == null) return null;
  var list; try { list = JSON.parse(String(q.docs)); } catch (e) { return null; }
  if (!Array.isArray(list)) return null;
  var seen = {}, out = [];
  list.forEach(function (d) {
    if (!d || typeof d !== 'object') return;
    var row = String(d.row == null ? '' : d.row).trim(); if (!ROW_ID_.test(row)) return;
    // D113: one entry per file. A Folder row can hold several files: file is then each link's own id (its strRefID), and the row
    // id when the row has one link (so ids kept before D113 still hold); media is always the link's strRefID. A post from an older
    // userscript has neither, so the row id stands for its one file. A file id that is sent but not a GIDA id is not filed.
    var fileId = d.file == null ? row : String(d.file).trim(); if (!ROW_ID_.test(fileId)) return;
    var media = String(d.media == null ? '' : d.media).trim(); if (!ROW_ID_.test(media)) media = fileId !== row ? fileId : '';
    if (seen[fileId]) return; seen[fileId] = 1;
    var str = function (v) { return v == null ? '' : String(v).replace(/\s+/g, ' ').trim(); };
    out.push({ row: row, file: fileId, media: media, subject: str(d.subject), category: str(d.category), name: str(d.name), type: str(d.type), size: Number(d.size) || 0,
      state: DOC_STATES_.hasOwnProperty(d.state) ? d.state : 'unreadable', data: d.state === 'file' && typeof d.data === 'string' ? d.data : '' });
  });
  return out;
}

// Intake ID {AY}-{programme id}-{grade}, programme id optional: AY26-27-G3, AY26-27-IBMYP-G10, AY26-27-HSD-G11, AY27-28-K2
// -> { ay: 'AY 2026-2027', start: 2026, label: 'Grade 3' | 'K2', grade: 3 | null }. The year is the AY part and the grade is the final
// G or K part; whatever sits between (the programme id) is ignored. Live intake IDs can't be renamed (read 9 Dec 2026).
function parseIntake_(intake) {
  var m = /^AY(\d{2})-(\d{2})(?:-[A-Z][A-Z0-9]*)*-(?:G(\d{1,2})|(K[12]))$/i.exec(intake);
  if (!m) return null;
  var y1 = 2000 + Number(m[1]), y2 = 2000 + Number(m[2]);
  if (y2 !== y1 + 1) return null;
  if (m[3]) { var g = Number(m[3]); if (g < 1 || g > 12) return null; return { ay: 'AY ' + y1 + '-' + y2, start: y1, label: 'Grade ' + g, grade: g }; }
  return { ay: 'AY ' + y1 + '-' + y2, start: y1, label: m[4].toUpperCase(), grade: null };
}

function parseDob_(dob, minYear) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
  if (!m) return null;
  var y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  var t = new Date(Date.UTC(y, mo - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d || y < (minYear || 1990)) return null;
  return { y: y, m: mo, d: d, text: d + ' ' + MONTHS_LONG[mo - 1] + ' ' + y }; // dates spelt in full (D109 design)
}

// The iss.edu.sg age chart: Grade N in AY Y-(Y+1) if the child turns N+5 between 1 Sep Y-1 and 31 Aug Y (K1 turns 4, K2 turns 5).
function eligibleGrade_(dob, ayStart) {
  var cohort = dob.m >= 9 ? dob.y : dob.y - 1;
  var i = ayStart - cohort - 5;
  if (i < 0 || i >= GRADES.length) return '';
  return /^K/.test(GRADES[i]) ? GRADES[i] : 'Grade ' + GRADES[i];
}

var bandOf_ = function (grade) { return grade == null || grade <= 5 ? '1-5' : '6-12'; }; // D109 R8: K1 and K2 take the PYP template
var templateOf_ = function (band) { return band === '1-5' ? TEMPLATE_1_5 : TEMPLATE_6_12; };
var templateName_ = function (band) { return band === '1-5' ? 'PYP (K1 to Grade 5)' : 'MYP and DP (Grades 6 to 12)'; };
var templateCard_ = function (band) { return band === '1-5' ? 'PYP template (K1 to Grade 5)' : 'MYP and DP (Grades 6 to 12) template'; };
var gradeInName_ = function (name) { var m = /\((Grade (\d{1,2})|K[12])\)\s*$/.exec(name || ''); return m ? { label: m[1], grade: m[2] ? Number(m[2]) : null } : null; };
var arcGradeInName_ = function (name) { var m = /\((?:Grade (\d{1,2})|K[12])\s*,[^)]*\)\s*$/.exec(name || ''); return m && m[1] ? Number(m[1]) : null; };

function folderNameFor_(p, it) { return '[' + p.appId + '] ' + p.fullName + ' (' + it.label + ')'; }
function arcNameFor_(p, it) { return 'ARC - ' + p.fullName + ' (' + it.label + ', ' + it.ay + ')'; }
// rename keeps the name as it is in Drive (E161: a renamed child keeps the old name) and changes only the grade and year
function renamedFolder_(name, it) { return /\((Grade \d{1,2}|K[12])\)\s*$/.test(name) ? name.replace(/\((Grade \d{1,2}|K[12])\)\s*$/, '(' + it.label + ')') : name + ' (' + it.label + ')'; }
function renamedArc_(name, p, it) { var re = /\((Grade \d{1,2}|K[12])\s*,\s*AY \d{4}-\d{4}\)\s*$/; return re.test(name) ? name.replace(re, '(' + it.label + ', ' + it.ay + ')') : arcNameFor_(p, it); }

// ============================== reading Drive ==============================
function first_(it) { return it.hasNext() ? it.next() : null; }
function list_(it) { var out = []; while (it.hasNext()) out.push(it.next()); return out; }
// Drive listings include items in the bin: never use one
function live_(it) { return list_(it).filter(function (x) { return !x.isTrashed(); }); }
function firstLive_(it) { return live_(it)[0] || null; }

// every folder whose name starts "[APP ID]" in 1. Applications or any folder directly in it (the AY folders)
function findCaseFolders_(apps, appId) {
  var prefix = '[' + appId + ']';
  var hits = [];
  var ays = live_(apps.getFolders());
  for (var i = 0; i < ays.length; i++) {
    if (ays[i].getName().indexOf(prefix) === 0) { hits.push({ folder: ays[i], parent: apps }); continue; }
    var kids = ays[i].getFolders();
    while (kids.hasNext()) { var f = kids.next(); if (f.getName().indexOf(prefix) === 0 && !f.isTrashed()) hits.push({ folder: f, parent: ays[i] }); }
  }
  return hits;
}

// D106: the subfolders this case folder still lacks (binned ones don't count; near names do)
var subKey_ = function (n) { return String(n || '').replace(/[\u2018\u2019\u02bc`]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase(); };
// Drive's listing can lag behind a folder just made, so subfolders made in the last 10 minutes also count from the script cache
function missingSubs_(folder, appId) {
  var have = {};
  live_(folder.getFolders()).forEach(function (f) { have[subKey_(f.getName())] = true; });
  (recalled_('subs:' + appId) || '').split(',').filter(Boolean).forEach(function (id) {
    try { var f = DriveApp.getFolderById(id); var par = firstLive_(f.getParents()); if (!f.isTrashed() && par && par.getId() === folder.getId()) have[subKey_(f.getName())] = true; } catch (e) { /* gone */ }
  });
  return SUBFOLDERS.filter(function (n) { return !have[subKey_(n)]; });
}
// Makes the missing ones; if one fails, the ones made are listed before the error goes on
function addSubs_(folder, s, appId, done) {
  var made = [], ids = (recalled_('subs:' + appId) || '').split(',').filter(Boolean);
  try {
    (s.folder ? s.subMissing : SUBFOLDERS).forEach(function (n) { ids.push(folder.createFolder(n).getId()); remember_('subs:' + appId, ids.join(',')); made.push(n); });
  } finally {
    if (made.length) done.push((made.length === SUBFOLDERS.length ? 'Subfolders made: ' : 'Subfolders added: ') + made.join(', '));
  }
}
var subsNote_ = 'With subfolders ' + SUBFOLDERS.join(', ') + '. The ARC stays at the top.';

function arcsIn_(folder) {
  return live_(folder.getFilesByType(MimeType.GOOGLE_SHEETS)).filter(function (f) { return /^ARC/i.test(f.getName()); });
}

var TOKEN_RE_ = '\\{\\{\\s*[a-z_]*\\s*\\}\\}'; // D109: any token left means the fill stopped
function isFilled_(file) {
  var ss = SpreadsheetApp.openById(file.getId());
  return ss.createTextFinder(TOKEN_RE_).useRegularExpression(true).findAll().length === 0;
}

// What this script just made, by App ID, in the script cache (shared by everyone who runs it, kept 10 minutes). Drive's
// listing can lag a few seconds behind a new folder or file, so a second tab or a quick Try again also checks this record.
var RECORD_SECONDS = 600;
function cache_() { try { return CacheService.getScriptCache(); } catch (e) { return null; } }
function remember_(key, id) { var c = cache_(); if (c) try { c.put(key, id, RECORD_SECONDS); } catch (e) { /* the listing still finds it */ } }
function recalled_(key) { var c = cache_(); if (!c) return null; try { return c.get(key); } catch (e) { return null; } }
// the listing plus the recorded folder (once), only while the recorded one is live and sits in 1. Applications or a folder in it
function withRecorded_(hits, apps, appId) {
  var id = recalled_('folder:' + appId); if (!id || hits.some(function (h) { return h.folder.getId() === id; })) return hits;
  try {
    var f = DriveApp.getFolderById(id); if (f.isTrashed() || f.getName().indexOf('[' + appId + ']') !== 0) return hits;
    var parent = firstLive_(f.getParents()); if (!parent) return hits;
    var inApps = parent.getId() === apps.getId() || live_(parent.getParents()).some(function (g) { return g.getId() === apps.getId(); });
    return inApps ? hits.concat([{ folder: f, parent: parent }]) : hits;
  } catch (e) { return hits; }
}
function recordedArc_(appId, folder) {
  var id = recalled_('arc:' + appId); if (!id) return null;
  try { var a = DriveApp.getFileById(id); var par = firstLive_(a.getParents()); return !a.isTrashed() && par && par.getId() === folder.getId() && /^ARC/i.test(a.getName()) ? a : null; } catch (e) { return null; }
}

// What is there now, and what this application needs (no writes)
function survey_(p, it, apps) {
  var s = { it: it, apps: apps };
  s.ayFolder = firstLive_(apps.getFoldersByName(it.ay));
  if (!s.ayFolder) { s.state = 'noYear'; return s; }
  var hits = withRecorded_(findCaseFolders_(apps, p.appId), apps, p.appId);
  if (hits.length > 1) { s.state = 'several'; s.hits = hits; return s; }
  s.band = bandOf_(it.grade);
  if (!hits.length) { s.state = 'confirm'; return s; }
  s.folder = hits[0].folder; s.parent = hits[0].parent;
  s.subMissing = missingSubs_(s.folder, p.appId);
  s.oldAy = s.parent.getName();
  var arcs = arcsIn_(s.folder); s.arc = arcs[0] || recordedArc_(p.appId, s.folder) || null;
  var old = gradeInName_(s.folder.getName());
  s.oldLabel = old ? old.label : null;
  var arcGrade = s.arc ? arcGradeInName_(s.arc.getName()) : null;
  if (arcGrade == null && old) arcGrade = old.grade;
  s.arcBand = s.arc ? (bandOf_(arcGrade) || s.band) : null;
  s.gradeChanged = !!(old && old.label !== it.label);
  s.newFolderName = renamedFolder_(s.folder.getName(), it);
  s.newArcName = s.arc ? renamedArc_(s.arc.getName(), p, it) : arcNameFor_(p, it);
  if (s.parent.getId() !== s.ayFolder.getId()) s.state = 'move';
  else if (s.gradeChanged && s.arc && s.arcBand !== s.band) s.state = 'renameNewArc';
  else if (s.gradeChanged && s.arc) s.state = 'rename';
  else if (!s.arc || !(s.arcFilled = isFilled_(s.arc))) s.state = 'arcMissing'; // an unfilled ARC (a fill that stopped) is not "made"
  else if (s.subMissing.length) s.state = 'subMissing'; // D106: folders made before the subfolders existed
  else s.state = 'ready';
  return s;
}

var ACTION_OF = { confirm: 'make', arcMissing: 'make', subMissing: 'make', rename: 'rename', renameNewArc: 'rename', move: 'move' };

// ============================== the run ==============================
// The press matches what Drive holds now: the same state the page showed, or a "make" page whose folder was made before a
// failure (Try again on "Couldn't finish" then makes only the ARC, which that press already asked for).
function pressFits_(p, state) {
  if (ACTION_OF[state] !== p.step) return false;
  return p.seen === state || (p.step === 'make' && ((state === 'arcMissing' && p.seen === 'confirm') || (state === 'subMissing' && p.seen === 'confirm')));
}

// D103: with no folder yet, the press must ask for the folder (the ARC is saved inside it)
function picksFit_(ctx, s) { return s.state !== 'confirm' ? true : ctx.wantFolder; }

function run_(p) {
  if (!/^APP\d+$/i.test(p.appId) || !p.fullName) {
    return page_('Nothing made', factsOf_(p), [para_('This page opens from an application in AIMS. Open the application there and use Google Drive, Generate.')], []);
  }
  var apps;
  try { apps = DriveApp.getFolderById(p.site.root); } catch (err) { log_(p, 'no-drive-access', err); return wrongAccount_(); }
  if (!p.intake) return nothingMade_(p, 'This application has no intake yet. Add one in AIMS with Apply for Programme, then try again.', true);
  var it = parseIntake_(p.intake);
  if (!it) return nothingMade_(p, 'We couldn’t read a year and grade from intake ' + p.intake + '. Intakes look like AY26-27-G3.', false);
  var dob = parseDob_(p.dob);
  if (!dob) return nothingMade_(p, 'AIMS has no date of birth for this application, so the ARC can’t be filled. Add it in AIMS, save, then try again.', false);
  // D103: what the press asked for. No pick (a page open from before) means both; the ARC needs the folder when there is none yet.
  var ctx = { p: p, it: it, dob: dob, elig: dob ? eligibleGrade_(dob, it.start) : '', wantFolder: !p.pick || p.folder, wantArc: !p.pick || p.arc,
    start: parseDob_(p.startDate, 2000), notes: !!p.site.notes };

  var s = survey_(p, it, apps);
  if (s.state === 'noYear') return nothingMade_(p, 'There’s no ' + it.ay + ' folder in ' + p.site.label + '. Add it in Drive, then try again.', true);
  if (s.state === 'several') return severalFolders_(p, s);
  var want = ACTION_OF[s.state];
  // A write needs this page's own button: the step it offered, the state it showed, and its code (another site can't read the code)
  if (p.step === 'preview' || !want || !pressFits_(p, s.state) || !tokenOk_(p.token, codeFor_(p)) || !picksFit_(ctx, s)) return previewPage_(ctx, s);

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(LOCK_WAIT_MS)) {
    return page_('Already being made', factsOf_(p), [para_('Another tab started this a moment ago. Wait a few seconds, then try again.')], [tryAgain_(p, true)]);
  }
  try {
    s = survey_(p, it, apps); // again, inside the lock: another tab may have just made it
    if (s.state === 'noYear') return nothingMade_(p, 'There’s no ' + it.ay + ' folder in ' + p.site.label + '. Add it in Drive, then try again.', true);
    if (s.state === 'several') return severalFolders_(p, s);
    if (!pressFits_(p, s.state) || !picksFit_(ctx, s)) return previewPage_(ctx, s);
    return apply_(ctx, s);
  } finally {
    lock.releaseLock();
  }
}

// Makes, moves and renames what the survey says, then the ARC. Each finished step is listed if a later one fails.
// D110: ctx.plan is the list the press page showed; ctx.prog marks the steps finished and ctx.cur the one under way, so a "Couldn't
// finish" page can repeat that list as it really ended. The subfolders now come before the ARC (as listed); a subfolder failure still
// never costs the ARC: it is held until the ARC is made, then reported.
function apply_(ctx, s) {
  var p = ctx.p, it = ctx.it, done = ctx.done = [], folder = s.folder, tpl = null, arc = null, prog = ctx.prog = {}, subErr = null;
  ctx.plan = plan_(ctx, s);
  var stage = 'template', at = function (k) { ctx.cur = k; };
  var subs = function () { stage = 'subfolders'; at('subs'); try { addSubs_(folder, s, p.appId, done); prog.subs = true; } catch (err) { subErr = err; prog.subs = 'bad'; } };
  var filing = function () { at('file'); fileOnGenerate_(ctx, folder); prog.file = true; at(''); };
  try {
    if (s.state === 'subMissing') { // D106: only the subfolders; the ARC is left exactly as it is
      subs(); if (subErr) throw subErr;
      filing();
      return madePage_(ctx, s, folder, s.arc, done);
    }
    if (ctx.wantArc && (s.state === 'confirm' || !s.arc || s.arcBand !== s.band)) {
      at('copy'); try { tpl = DriveApp.getFileById(templateOf_(s.band)); } catch (err) { return failed_(ctx, s, done, folder, 'template', err); } at('');
    }
    stage = 'folder';
    if (!folder) {
      at('folder'); folder = s.ayFolder.createFolder(folderNameFor_(p, it));
      remember_('folder:' + p.appId, folder.getId());
      done.push('Folder made'); prog.folder = true;
    } else {
      if (s.state === 'move') { at('move'); folder.moveTo(s.ayFolder); done.push('Folder moved to ' + it.ay); prog.move = true; }
      if (folder.getName() !== s.newFolderName && (s.gradeChanged || s.state === 'move')) { at('rename'); folder.setName(s.newFolderName); done.push('Folder renamed'); prog.rename = true; }
    }
    at(''); ensureDescription_(folder, p);
    subs();
    if (!ctx.wantArc) { if (subErr) throw subErr; filing(); return madePage_(ctx, s, folder, s.state === 'confirm' || s.state === 'arcMissing' ? null : s.arc, done); }

    stage = 'arc';
    if (s.arc && s.arcBand !== s.band) {
      at('old'); var old = firstLive_(folder.getFoldersByName('Old')) || folder.createFolder('Old');
      s.arc.moveTo(old); done.push('Old ARC moved to "Old"'); prog.old = true;
      s.arc = null;
    }
    if (!s.arc) {
      at('copy'); arc = tpl.makeCopy(arcNameFor_(p, it), folder); remember_('arc:' + p.appId, arc.getId()); done.push('ARC copied'); prog.copy = true;
      stage = 'fill'; at('fill'); fillArc_(arc, ctx); done.push('ARC filled'); prog.fill = true;
    } else {
      arc = s.arc;
      if (s.state === 'arcMissing') { stage = 'fill'; at('fill'); fillArc_(arc, ctx); done.push('ARC filled'); prog.fill = true; }
      if (arc.getName() !== s.newArcName && (s.gradeChanged || s.state === 'move')) { at('arcrename'); arc.setName(s.newArcName); done.push('ARC renamed'); prog.arcrename = true; }
    }
    if (subErr) { stage = 'subfolders'; at('subs'); throw subErr; } // the ARC is made; now the subfolder failure is reported
    filing(); // D109 R2a: the AIMS uploads this press carried, into the subfolders (never stops Generate)
    if (ctx.filledCell) startNotes_(ctx, folder, arc); // D109 R2: waiting text and a queued job; Claude is never called here
    return madePage_(ctx, s, folder, arc, done);
  } catch (err) {
    return failed_(ctx, s, done, folder, stage, err);
  }
}

function ensureDescription_(folder, p) {
  if (!p.applicantId) return;
  var d = folder.getDescription() || '';
  if (d.indexOf(p.applicantId) >= 0) return;
  folder.setDescription((d ? d + '\n' : '') + 'Applicant ' + p.applicantId);
}

// ============================== the ARC ==============================
// Tokens are found wherever the template puts them, so a layout change in the template needs no code change.
// D109: a cell holding only a date token gets a real date shown "8 December 2026"; the notes and current-grade cells are left blank
// and their places kept in ctx (filledCell, gradeCell) for the notes job.
var DATE_FORMAT_ = 'd mmmm yyyy';
function todayIso_() { return Utilities.formatDate(new Date(), 'Asia/Singapore', 'yyyy-MM-dd'); }
function longDate_(iso) { var d = parseDob_(iso, 2000); return d ? d.text : ''; }
function fillArc_(file, ctx) {
  var p = ctx.p, ss = SpreadsheetApp.openById(file.getId()), today = todayIso_();
  var dates = { birth_date: p.dob, document_date: today, start_date: ctx.start ? p.startDate : '' };
  var text = { first_name: p.fullName, full_name: p.fullName, name: p.fullName, student_name: p.fullName, last_name: '', grade: ctx.elig,
    eligible_grade: ctx.elig, birth_date: ctx.dob.text, app_id: p.appId, applicant_id: p.applicantId, intake: p.intake, academic_year: ctx.it.ay,
    gender: p.gender, nationality: p.nationality, applying_grade: ctx.it.label, document_date: longDate_(today), start_date: ctx.start ? ctx.start.text : '',
    resident_status: p.residentStatus };
  var blank = { '': 1, current_grade: 1, admissions_notes: 1 };
  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    var cells = sheets[i].createTextFinder('{{').findAll();
    for (var j = 0; j < cells.length; j++) {
      var r = cells[j];
      if (r.getFormula()) continue;
      var v = String(r.getValue());
      var only = /^\s*\{\{\s*([a-z_]*)\s*\}\}\s*$/i.exec(v), key = only ? only[1].toLowerCase() : null;
      if (key === 'birth_date') { r.setValue(p.dob); continue; } // ISO yyyy-mm-dd: Sheets reads it as a date in every locale and time zone
      if (key === 'document_date' || key === 'start_date') {
        if (!dates[key]) { r.clearContent(); continue; } // E236: no Course Period in AIMS: blank, never a guess
        r.setNumberFormat(DATE_FORMAT_); r.setValue(dates[key]); continue;
      }
      if (key && blank.hasOwnProperty(key)) {
        var at = { sheet: sheets[i].getSheetId(), row: r.getRow(), col: r.getColumn() };
        if (key === 'admissions_notes' && !ctx.filledCell) ctx.filledCell = at;
        if (key === 'current_grade' && !ctx.gradeCell) ctx.gradeCell = at;
        r.clearContent(); continue;
      }
      var out = v.replace(/\{\{\s*first_name\s*\}\}\s*\{\{\s*last_name\s*\}\}/gi, p.fullName)
        .replace(/\{\{\s*([a-z_]*)\s*\}\}/gi, function (m, k) { k = k.toLowerCase(); return text.hasOwnProperty(k) ? text[k] : ''; });
      if (!out.trim()) r.clearContent(); else r.setValue("'" + out); // the apostrophe keeps = + - @ as text
    }
  }
  SpreadsheetApp.flush();
  ctx.filled = true;
}

// ============================== pages ==============================
var esc_ = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); };
function para_(t, cls) { return '<p' + (cls ? ' class="' + cls + '"' : '') + '>' + esc_(t) + '</p>'; }
function factsOf_(p, extra) { return [p.fullName, p.appId].concat(extra === undefined ? (p.intake ? [p.intake] : []) : extra).filter(Boolean).join(' · '); }
function item_(label, value, note) {
  return '<div><small>' + esc_(label) + '</small>' + (value ? '<span class="v">' + esc_(value) + '</span>' : '') + (note ? '<span class="note">' + esc_(note) + '</span>' : '') + '</div>';
}
function items_(list) { return '<div class="items">' + list.join('') + '</div>'; }
// D109 design: every value named, dates spelt in full, a value AIMS doesn't have named as missing
function fills_(ctx) {
  var p = ctx.p, miss = function (v, what) { return v ? what : what + ' (not in AIMS)'; };
  return 'Fills name, date of birth (' + ctx.dob.text + '), ' + miss(p.gender, 'gender') + ', ' + miss(p.nationality, 'nationality') + ', age-eligible grade (' +
    (ctx.elig || 'outside the K1 to Grade 12 chart') + '), applying grade (' + ctx.it.label + '), start date (' + (ctx.start ? ctx.start.text : 'not in AIMS: Course Period empty') +
    ') and today’s date.' + (ctx.notes ? ' Iris then writes the admissions notes and current grade from the documents.' : ' Current grade and notes stay blank for you.');
}
function uploadsNote_(p) { var n = p.docs ? p.docs.filter(function (d) { return d.state === 'file'; }).length : p.docsAsk ? p.uploads : 0; return n ? 'The family’s ' + plural_(n, 'upload') + ' in AIMS are filed into them.' : 'No uploads in AIMS yet.'; }

// a form that posts the same five fields back with a step; target _top because the page runs inside Google's frame
// a button's code covers the application, its intake and the AIMS site, so a page shown for one site can't write for another (D104)
function codeFor_(p) { return p.appId + '|' + p.intake + '|' + p.aims; }
var DOCS_ECHO_MAX_ = 1000000;
var FIELDS_ = ['appId', 'applicantId', 'fullName', 'dob', 'intake', 'aims', 'gender', 'nationality', 'residentStatus', 'agent', 'startDate', 'docsAsk', 'uploads', 'lang'];
function getLabel_(p) { return p.uploads > 0 ? 'Get the ' + plural_(p.uploads, 'upload') + ' from AIMS' : 'Get the uploads from AIMS'; }
var GENERIC_STEPS_ = ['Check what is already in Google Drive', 'Make what is missing'];
function postForm_(p, step, label, primary, busy, seen, extra, id, steps) {
  var url = execUrl_();
  var ask = !(p.docsRaw && step !== 'file' && p.docsRaw.length <= DOCS_ECHO_MAX_) && p.docsAsk && (step === 'make' || step === 'preview') && p.ref; // the press asks the AIMS tab for the uploads
  var labels = (steps && steps.length ? steps : GENERIC_STEPS_).map(function (x) { return typeof x === 'string' ? { t: x } : { t: x.t, g: x.g || undefined }; });
  if (ask) labels.unshift({ t: getLabel_(p) }); // the first step is the real one: the uploads from the AIMS tab
  var f = '<form method="post" action="' + esc_(url) + '" target="_top"' + (id ? ' id="' + esc_(id) + '"' : '') + (busy ? ' data-busy="' + esc_(busy) + '" data-steps="' + esc_(JSON.stringify(labels)) + '"' + (ask ? ' data-real="1"' : '') : '') + '>';
  if (p.ref) f += '<input type="hidden" name="ref" value="' + esc_(p.ref) + '">';
  if (extra) f += extra;
  FIELDS_.forEach(function (k) { f += '<input type="hidden" name="' + k + '" value="' + esc_(k === 'docsAsk' ? (p[k] ? '1' : '') : p[k]) + '">'; }); // docsAsk is read back as "1" (D110 found it echoed as "true", so a press page never knew uploads had been asked)
  if (p.docsRaw && step !== 'file' && p.docsRaw.length <= DOCS_ECHO_MAX_) f += '<input type="hidden" name="docs" value="' + esc_(p.docsRaw) + '">'; // D109 R2a: small sets only
  else if (ask) f += '<input type="hidden" name="docs" value="" data-ask="' + esc_('https://' + p.aims) + '">'; // filled from the AIMS tab at the press
  f += '<input type="hidden" name="step" value="' + esc_(step) + '"><input type="hidden" name="token" value="' + esc_(tokenFor_(codeFor_(p), 0)) + '">';
  if (seen) f += '<input type="hidden" name="seen" value="' + esc_(seen) + '">';
  return f + '<button type="submit" class="' + (primary ? 'btn' : 'link') + '">' + esc_(label) + '</button></form>';
}
function tryAgain_(p, primary, steps) { // keeps the choice that was pressed (D103)
  var keep = p.pick ? '<input type="hidden" name="pick" value="1">' + (p.folder ? '<input type="hidden" name="folder" value="1">' : '') + (p.arc ? '<input type="hidden" name="arc" value="1">' : '') : '';
  return postForm_(p, p.step || 'preview', 'Try again', primary, 'Trying again…', p.seen, keep, '', steps);
}
// D103: a card the press can leave out. The tick box belongs to the Generate form (form="gen") although the card sits above it.
function pickItem_(name, label, value, note, extra) {
  return '<label class="pick"><input type="checkbox" name="' + name + '" value="1" form="gen" checked><span class="pick-b"><small>' + esc_(label) + '</small>' +
    (value ? '<span class="v">' + esc_(value) + '</span>' : '') + (note ? '<span class="note">' + esc_(note) + '</span>' : '') + (extra || '') + '</span></label>';
}
// D103: tell the AIMS tab that opened this one where the folder and ARC are; it fills and saves Other 1 and Other 2, then answers.
function linkStatus_(p) { return p.ref ? '<p class="lstat" id="lstat" role="status" aria-live="polite"></p>' : ''; }
function sendLinks_(p, folder, arc, then) {
  if (!p.ref) return then ? 'setTimeout(function(){' + then + '},150);' : '';
  var msg = { type: 'iris-drive-links', ref: p.ref, appId: p.appId, folder: FOLDER_URL + folder.getId(), arc: arc ? 'https://docs.google.com/spreadsheets/d/' + arc.getId() + '/edit' : '' };
  return '(function(){var M=' + JSON.stringify(msg).replace(/</g, '\\u003c') + ',O=' + JSON.stringify('https://' + p.aims) + ',done=false,st=document.getElementById("lstat");' +
    'var say=function(t){if(st)st.textContent=t;};var go=function(){' + (then || '') + '};' +
    // "saving" first (AIMS is saving), then true or false once AIMS has read the fields back
    'var heard=false,left=false,leave=function(){if(!left){left=true;' + (then ? 'setTimeout(go,150);' : '') + '}};' +
    'window.addEventListener("message",function(e){var d=e.data;if(done||e.origin!==O||!d||d.type!=="iris-drive-ack"||d.ref!==M.ref)return;heard=true;' +
    'if(d.saved==="saving"){say("Saving links in AIMS…");leave();return;}done=true;if(d.saved==="kept"){say("AIMS already holds links for this application, so nothing was changed there.");leave();return;}' +
    'say(d.saved===true?"Links saved in AIMS":"Links filled in AIMS. Press Save there.");leave();});' +
    'try{var w=window.top.opener;if(w)w.postMessage(M,O);}catch(x){}' +
    (then ? 'setTimeout(leave,1500);' : '') +
    'setTimeout(function(){if(!heard)say("Couldn’t reach the AIMS tab. Copy the folder link and paste it in AIMS.");},3000);})();';
}
function openLink_(url, label, primary) { return '<a class="' + (primary ? 'btn' : 'link') + '" href="' + esc_(url) + '" target="_top">' + esc_(label) + '</a>'; }
// D101: "Copy folder link" next to "Open folder" on pages that do not redirect, so Liang can paste the address into AIMS's Other 1
function copyLink_(url) { return '<button type="button" class="link" data-copy="' + esc_(url) + '">Copy folder link</button><span class="copied" role="status" aria-live="polite"></span>'; }
// D103: the ARC needs the folder. Unticking Folder unticks ARC; ticking ARC ticks Folder; nothing ticked says so and sends nothing.
var PICK_JS_ = '(function(){var f=document.getElementById("gen");if(!f)return;var fo=document.querySelector("input[name=folder][form=gen]"),ar=document.querySelector("input[name=arc][form=gen]"),' +
  'msg=document.getElementById("pickmsg");var paint=function(){[fo,ar].forEach(function(b){if(b)b.closest(".pick").classList.toggle("off",!b.checked);});' +
  'var n=ar&&ar.closest(".pick").querySelector(".needs");if(n)n.hidden=!(ar&&!ar.checked&&fo&&!fo.checked);if(msg&&fo&&fo.checked)msg.hidden=true;};' +
  'if(fo)fo.addEventListener("change",function(){if(!fo.checked&&ar)ar.checked=false;paint();});if(ar)ar.addEventListener("change",function(){if(ar.checked&&fo)fo.checked=true;paint();});' +
  'f.addEventListener("submit",function(e){if(fo&&!fo.checked){e.preventDefault();e.stopImmediatePropagation();if(msg)msg.hidden=false;}},true);paint();})();';
var closeLink_ = '<button type="button" class="link" onclick="try{window.top.close()}catch(e){};this.textContent=\'You can close this tab.\'">Close without generating</button>';

// ============================== D110: the Iris look ==============================
// Every page is the Iris shell: lockup, indigo, Geist, slate neutrals (tokens from the Iris Design System; brief proposals/generate-screens-iris.md)
var ICON_URL_ = 'https://raw.githubusercontent.com/liangyinh-iss/iss-aims-userscript/ab4592c815dfd66e3b97bce4b4c227e4f6ddd295/iris-icon/iris-app-icon.png';
var FONT_URL_ = 'https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&display=swap';
var LOCKUP_ = '<svg class="lockup" viewBox="0 0 262 100" role="img" aria-label="Iris"><g transform="translate(50,50) scale(0.92) translate(-50,-50)"><g transform="translate(50,50) scale(0.86) translate(-50,-50)"><path d="M50,49 C36,34 44,10 61,5 C55,20 57,37 50,49 Z" fill="#5B5BD6" transform="rotate(0,50,50) translate(0,-8)"/><path d="M50,49 C36,34 44,10 61,5 C55,20 57,37 50,49 Z" fill="#4747C2" transform="rotate(60,50,50) translate(0,-8)"/><path d="M50,49 C36,34 44,10 61,5 C55,20 57,37 50,49 Z" fill="#5B5BD6" transform="rotate(120,50,50) translate(0,-8)"/><path d="M50,49 C36,34 44,10 61,5 C55,20 57,37 50,49 Z" fill="#4747C2" transform="rotate(180,50,50) translate(0,-8)"/><path d="M50,49 C36,34 44,10 61,5 C55,20 57,37 50,49 Z" fill="#5B5BD6" transform="rotate(240,50,50) translate(0,-8)"/><path d="M50,49 C36,34 44,10 61,5 C55,20 57,37 50,49 Z" fill="#4747C2" transform="rotate(300,50,50) translate(0,-8)"/></g></g><path transform="translate(128,28) scale(0.62)" d="M18.94 0 L20.57 0 L21.88 1.31 L21.71 53.06 L22.2 61.71 L22.86 64.33 L24.16 66.29 L25.96 67.1 L30.04 67.1 L30.69 67.43 L30.86 68.57 L25.63 69.88 L9.8 71.51 L4.41 71.67 L3.1 70.69 L3.92 69.55 L8.16 68.24 L9.47 66.78 L9.8 65.63 L9.8 18.94 L9.14 12.24 L8 8.82 L5.88 6.69 L0.49 5.06 L0 3.43 L1.96 2.45 L10.61 1.63 L18.78 0.16 ZM169.63 22.2 L177.31 22.69 L182.86 24.49 L184.65 25.96 L184.65 31.84 L183.18 33.96 L181.88 34.45 L178.94 34.12 L178.12 33.31 L177.63 31.35 L176 28.41 L174.2 26.78 L171.43 25.8 L167.35 25.96 L164.73 27.27 L162.45 30.2 L162.12 33.14 L163.1 35.43 L164.9 37.22 L182.2 46.04 L185.47 48.49 L187.43 50.78 L189.06 54.69 L189.22 59.43 L188.57 62.04 L186.29 65.8 L184.33 67.76 L181.22 69.71 L175.67 71.51 L171.92 72 L165.71 72 L158.53 70.69 L155.76 69.22 L153.31 66.12 L152.65 63.67 L153.31 60.9 L154.61 59.43 L157.39 58.12 L159.67 58.12 L160.82 58.78 L162.94 65.31 L164.57 66.94 L167.35 68.24 L172.08 68.57 L174.2 68.08 L176 67.1 L178.29 64.16 L178.78 60.73 L178.29 58.61 L177.14 56.65 L173.71 53.88 L163.27 48.33 L158.69 45.39 L155.27 41.96 L153.47 38.04 L153.14 34.78 L153.96 31.02 L155.1 28.9 L157.39 26.45 L161.63 24 L165.39 22.86 L169.47 22.37 ZM84.08 21.88 L89.96 22.04 L94.37 23.67 L96.16 25.47 L96.82 26.78 L97.14 30.86 L96.33 32.65 L94.86 34.12 L91.76 35.92 L87.35 37.06 L81.63 36.9 L81.14 36.57 L81.31 35.76 L83.59 35.43 L86.04 33.8 L87.02 32.16 L87.35 30.04 L86.69 27.92 L85.06 26.12 L83.1 25.31 L80.82 25.14 L78.37 25.8 L75.92 27.27 L73.8 29.22 L71.18 32.98 L68.57 39.51 L67.59 44.41 L67.59 59.59 L68.08 63.35 L69.06 65.8 L70.69 67.1 L74.29 67.76 L74.78 68.9 L72.98 69.71 L55.35 71.51 L51.27 71.67 L50.29 71.02 L50.78 69.71 L54.2 68.57 L55.67 66.45 L55.67 40.98 L55.18 35.59 L54.2 32.16 L52.24 30.37 L48.98 30.37 L48.16 30.04 L47.84 29.22 L49.47 27.92 L56.65 25.14 L64.33 22.53 L65.8 22.53 L67.27 24 L67.43 33.8 L70.04 29.22 L73.8 25.47 L78.2 23.18 L83.92 22.04 ZM124.24 23.51 L126.04 23.51 L127.35 24.98 L127.35 60.41 L128 64 L129.8 66.78 L131.27 67.43 L136.16 67.1 L136.82 68.41 L134.04 69.88 L128.49 71.51 L122.12 72 L119.02 70.86 L117.71 69.55 L116.57 66.94 L115.92 61.39 L115.92 41.31 L115.1 33.8 L113.63 31.02 L111.84 30.2 L108.9 30.2 L108.41 29.06 L109.22 28.24 L124.08 23.67 ZM120.49 3.59 L124.73 4.41 L128.16 7.18 L129.14 9.47 L129.31 12.24 L128.82 14.04 L127.51 16 L123.92 18.29 L120.49 18.78 L116.24 17.63 L113.31 14.86 L112.33 11.59 L113.31 7.67 L116.08 4.9 L118.37 3.92 L120.33 3.76 Z" fill="#1B1B4B"/></svg>';
function page_(title, facts, body, actions, script, brand) { // brand: the words beside the logo (D120 Send to Toddle)
  var html = '<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="' + FONT_URL_ + '">' +
    '<style>' + CSS_ + '</style></head><body><main class="page">' +
    '<div class="brand">' + LOCKUP_ + '<span>' + esc_(brand || 'Drive folder and ARC') + '</span></div><h1 id="h">' + esc_(title) + '</h1>' + (facts ? '<p class="facts">' + esc_(facts) + '</p>' : '') +
    '<div id="pg">' + body.join('') + (actions.length ? '<div class="acts">' + actions.join('') + '</div>' : '') + '</div><div id="work" hidden></div></main>' +
    '<script>' + PAGE_JS_ + (script || '') + '</script></body></html>';
  return HtmlService.createHtmlOutput(html).setTitle(title + ' · Iris').setFaviconUrl(ICON_URL_);
}

// The Steps component (R2): one row per step. cls: '' waiting, now, done, 'done est' (staged: a timer tick, not confirmed), bad, nd (not done)
function step_(cls, label, sub, extra) {
  return '<li' + (cls ? ' class="' + cls + '"' : '') + '><span class="ic" aria-hidden="true"></span><span>' + esc_(label) + (sub ? '<span class="sub">' + esc_(sub) + '</span>' : '') + (extra || '') + '</span></li>';
}
function stepList_(rows, attrs) { return '<ul class="steps" role="list" aria-live="polite"' + (attrs || '') + '>' + rows.join('') + '</ul>'; }
function steps_(done, bad) { // a plain list of what was done (and what stopped), all confirmed
  return stepList_(done.map(function (t) { return step_('done', t); }).concat(bad.map(function (t) { return step_('bad', t); })));
}
var BAR_HTML_ = '<span class="bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></span>';

// Client script, one function so it can be read and tested; it is sent as text. The copy link, and the press's working view (R3 to R5):
// a bar and the steps the page offered (data-steps). With uploads asked from AIMS the first step is real and ticks when AIMS answers
// (or after 2 minutes); every later step ticks on a timer as staged (grey), and the last step never ticks: Google's answer replaces the page.
function pageClient_() {
  var $ = function (id) { return document.getElementById(id); };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-copy]'); if (!b) return;
    var t = b.getAttribute('data-copy'), m = b.nextElementSibling;
    var ok = function () { if (m) m.textContent = 'Copied'; };
    var old = function () { try { var a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); var r = document.execCommand('copy'); document.body.removeChild(a); if (r) ok(); else if (m) m.textContent = 'Could not copy. Copy the address from Drive instead.'; } catch (x) { if (m) m.textContent = 'Could not copy. Copy the address from Drive instead.'; } };
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(ok, old); } else old();
  });
  var W = null;
  function view(f) {
    var labels = []; try { labels = JSON.parse(f.getAttribute('data-steps') || '[]'); } catch (x) { labels = []; }
    labels = labels.filter(function (x) { if (!x.g) return true; var cb = document.querySelector('input[name=' + x.g + '][form=gen]'); return !cb || cb.checked; }).map(function (x) { return x.t; }); // a step tied to an unticked box is not listed
    if (!labels.length) labels = ['Work in Google Drive'];
    var b = f.getAttribute('data-busy'); if (b) $('h').textContent = b;
    $('pg').hidden = true;
    var w = $('work'); w.hidden = false; while (w.firstChild) w.removeChild(w.firstChild);
    var bar = document.createElement('span'); bar.className = 'bar'; bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', 'Progress'); bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', '100');
    var fill = document.createElement('i'); bar.appendChild(fill);
    var ul = document.createElement('ul'); ul.className = 'steps'; ul.setAttribute('role', 'list'); ul.setAttribute('aria-live', 'polite');
    var lis = labels.map(function (t) { var li = document.createElement('li'), ic = document.createElement('span'), tx = document.createElement('span'); ic.className = 'ic'; ic.setAttribute('aria-hidden', 'true'); tx.textContent = t; li.appendChild(ic); li.appendChild(tx); ul.appendChild(li); return li; });
    var slow = document.createElement('p'); slow.className = 'slow';
    w.appendChild(bar); w.appendChild(ul); w.appendChild(slow);
    var n = labels.length, st = labels.map(function () { return ''; }), k = 0, real = f.getAttribute('data-real') === '1';
    var paint = function () {
      var ticked = 0;
      for (var i = 0; i < n; i++) { if (st[i] === 'done' || st[i] === 'done est') ticked++; lis[i].className = st[i]; }
      var pct = Math.min(99, Math.round(1000 * (ticked + 0.5) / n) / 10); bar.setAttribute('aria-valuenow', String(pct)); fill.style.width = pct + '%';
    };
    var tick = function () { if (k >= n - 1) return; st[k] = 'done est'; k++; st[k] = 'now'; paint(); setTimeout(tick, 1200); };
    st[0] = 'now'; k = 0; paint();
    slow.textContent = real ? 'Getting the family’s uploads from the AIMS tab. Keep both tabs open.' : 'Usually under a minute. Keep this tab open.';
    var sent = function () { // the press goes to Google now
      slow.textContent = 'Usually under a minute. Keep this tab open.';
      if (real) { st[0] = 'done'; if (n > 1) { k = 1; st[1] = 'now'; } } paint();
      if (n > (real ? 2 : 1)) setTimeout(tick, 1200);
      setTimeout(function () { slow.textContent = 'Taking longer than usual: Google is still working on these steps. Keep this tab open; it finishes on its own.'; }, 30000);
    };
    if (!real) sent();
    return { sent: sent };
  }
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f || f.nodeName !== 'FORM' || e.defaultPrevented || f.getAttribute('data-started')) return;
    var d = f.querySelector('input[name=docs][data-ask]');
    if (f.getAttribute('data-busy') == null && !d) return;
    f.setAttribute('data-started', '1');
    if (!d) { view(f); return; } // the form goes on by itself
    e.preventDefault(); e.stopImmediatePropagation();
    var O = d.getAttribute('data-ask'), r = f.querySelector('input[name=ref]'), ref = r ? r.value : '', gone = false;
    var v = view(f);
    var go = function (docs) { if (gone) return; gone = true; window.removeEventListener('message', on); d.value = docs || ''; v.sent(); f.submit(); };
    var on = function (m) { var x = m.data; if (m.origin !== O || !x || x.type !== 'iris-drive-docs' || x.ref !== ref) return; go(typeof x.docs === 'string' ? x.docs : ''); };
    window.addEventListener('message', on);
    try { var w = window.top.opener; if (w) w.postMessage({ type: 'iris-drive-docs-ask', ref: ref }, O); else go(''); } catch (x) { go(''); }
    setTimeout(function () { go(''); }, 120000);
  });
}
var PAGE_JS_ = '(' + pageClient_.toString() + ')();';

var CSS_ = ':root{--bg-app:#F9F9FB;--bg-surface:#FFFFFF;--bg-inset:#F0F0F3;--border-hairline:#E8E8EC;--border-default:#D9D9DE;--text-primary:#1C2024;--text-secondary:#60646C;--text-disabled:#8B8D98;' +
  '--accent-solid:#5B5BD6;--accent-solid-hover:#5151CD;--accent-text:#4747C2;--success-text:#2A7E3B;--danger-solid:#E5484D;--danger-text:#CE2C31;--warning-subtle-bg:#FFF7C2;--warning-border:#F3D673;' +
  '--font-sans:"Geist","Geist Sans",-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}' +
  '*{box-sizing:border-box}[hidden]{display:none!important}body{margin:0;font:14px/1.5 var(--font-sans);color:var(--text-primary);background:var(--bg-app);padding:32px 16px}' +
  '.page{max-width:600px;margin:0 auto;background:var(--bg-surface);border:1px solid var(--border-default);border-radius:8px;padding:24px 28px}' +
  '.brand{display:flex;align-items:center;gap:10px;margin-bottom:18px;padding-bottom:14px;border-bottom:1px solid var(--border-hairline)}.lockup{width:64px;height:auto;display:block}' +
  '.brand span{font-size:13px;color:var(--text-secondary);padding-left:10px;border-left:1px solid var(--border-default);line-height:18px}' +
  'h1{font-size:18px;line-height:26px;font-weight:600;margin:0 0 4px;color:var(--text-primary)}p{margin:6px 0 14px}' +
  '.facts{font-size:13px;color:var(--text-secondary);margin:0 0 14px;font-variant-numeric:tabular-nums}.items{border:1px solid var(--border-default);border-radius:8px;margin:14px 0}' +
  '.items>div{padding:10px 14px;border-bottom:1px solid var(--border-hairline);font-size:14px}.items>:last-child{border-bottom:0}' +
  '.items small{display:block;color:var(--text-secondary);font-size:12px;margin-bottom:2px}.items .v{display:block;overflow-wrap:anywhere}.items .note{display:block;color:var(--text-secondary);font-size:13px}' +
  '.acts{display:flex;flex-wrap:wrap;align-items:center;gap:8px 20px;margin-top:18px}.acts form{margin:0}' +
  '.btn{display:inline-flex;align-items:center;height:36px;background:var(--accent-solid);color:#fff;border:0;border-radius:6px;padding:0 16px;font:500 14px var(--font-sans);text-decoration:none;cursor:pointer}.btn:hover{background:var(--accent-solid-hover)}' +
  '.link{background:none;border:0;padding:4px 0;color:var(--accent-text);font:500 14px var(--font-sans);text-decoration:underline;text-underline-offset:2px;cursor:pointer}' +
  '.btn:focus-visible,.link:focus-visible{outline:2px solid var(--accent-solid);outline-offset:2px}' +
  '.pick{display:flex;gap:12px;align-items:flex-start;padding:10px 14px;border-bottom:1px solid var(--border-hairline);font-size:14px;cursor:pointer}.items>.pick:last-child{border:0}' +
  '.pick input{width:16px;height:16px;margin:3px 0 0;flex:none;accent-color:var(--accent-solid);cursor:pointer}.pick-b{min-width:0}.pick small{display:block;color:var(--text-secondary);font-size:12px;margin-bottom:2px}' +
  '.pick .v{display:block;overflow-wrap:anywhere}.pick .note,.pick .needs{display:block;color:var(--text-secondary);font-size:13px}.pick .needs[hidden]{display:none}.pick.off .v{color:var(--text-secondary)}' +
  '.pickmsg{color:var(--danger-text);font-size:14px;margin:-4px 0 10px}.lstat{font-size:13px;color:var(--text-primary);margin:8px 0 0}.lstat:empty{display:none}' +
  '.copied{margin-left:8px;color:var(--success-text);font-size:13px}.warn{background:var(--warning-subtle-bg);color:var(--text-primary);border:1px solid var(--warning-border);padding:10px 14px;border-radius:8px;font-size:13px}' +
  'h2{font-size:15px;margin:18px 0 4px;color:var(--text-primary)}details.items summary{padding:10px 14px;cursor:pointer;color:var(--accent-text);font-weight:500;font-size:14px}details.items>div{padding:8px 14px;border-top:1px solid var(--border-hairline);font-size:14px}' +
  // the Steps component (R2) and the moving bar (R2b)
  '.steps{list-style:none;margin:16px 0 6px;padding:0}.steps li{display:flex;gap:10px;align-items:flex-start;padding:6px 0;font-size:14px;color:var(--text-secondary)}' +
  '.steps li .ic{flex:none;width:18px;height:18px;margin-top:1px;border-radius:50%;border:1.5px solid var(--text-disabled);display:grid;place-items:center;font-size:11px;line-height:1;color:#fff}' +
  '.steps li.now{color:var(--text-primary);font-weight:500}.steps li.done{color:var(--text-primary)}' +
  '.steps li.done .ic{background:var(--success-text);border-color:var(--success-text)}.steps li.done.est .ic{background:var(--text-disabled);border-color:var(--text-disabled)}.steps li.done .ic::after{content:"✓"}' +
  '.steps li.bad{color:var(--danger-text)}.steps li.bad .ic{background:var(--danger-solid);border-color:var(--danger-solid)}.steps li.bad .ic::after{content:"✕"}.steps li.nd .ic{border-style:dashed}' +
  '.steps li .sub{display:block;font-weight:400;font-size:13px;color:var(--text-secondary)}.slow{font-size:13px;color:var(--text-secondary);margin:4px 0 0}' +
  '@keyframes spin{to{transform:rotate(360deg)}}' +
  '.steps li.now .ic{border-width:2.5px;border-color:var(--accent-solid);border-right-color:transparent;animation:spin .8s linear infinite}' +
  '.steps li.still .ic{animation:none;border-width:1.5px;border-color:var(--accent-solid);background:radial-gradient(var(--accent-solid) 35%,transparent 40%)}' +
  '.items .steps{margin:4px 0 0}.items .steps li{padding:3px 0;font-size:13px}.items .steps li .ic{width:16px;height:16px;font-size:10px}' +
  '.bar{display:block;position:relative;height:6px;border-radius:3px;background:var(--bg-inset);overflow:hidden;margin:14px 0 4px}' +
  '.bar>i{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:3px;background:var(--accent-solid);transition:width .6s ease;overflow:hidden}' +
  '.bar>i::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);transform:translateX(-100%);animation:sweep 1.4s ease-in-out infinite}' +
  '@keyframes sweep{to{transform:translateX(100%)}}@keyframes barout{to{opacity:0;visibility:hidden;height:0;margin:0}}' +
  '.bar.fin{animation:barout .1s .45s forwards}.bar.fin>i::after{animation:none}.steps li .bar{margin:8px 0 2px}' +
  '@media (prefers-reduced-motion:reduce){.bar>i{transition:none}.bar>i::after{animation:none}.bar.fin{animation:none;display:none}' +
  '.steps li.now .ic{animation:none;border-width:1.5px;border-color:var(--accent-solid);background:radial-gradient(var(--accent-solid) 35%,transparent 40%)}}';

// D110 R4: the steps a press will do, in the order the page lists them (the same words on the press page and on a "Couldn't finish" page).
// The first step (the uploads from the AIMS tab) is added by postForm_; g marks the steps that go with the ARC box on the confirm page.
function uploadCount_(p, step) { return p.docsAsk && p.uploads > 0 && (step || p.step) !== 'rename' && (step || p.step) !== 'move' ? p.uploads : (p.docs ? p.docs.filter(function (d) { return d.state === 'file'; }).length : 0); }
function plan_(ctx, s, step) {
  var p = ctx.p, it = ctx.it, st = s.state, out = [], tpl = s.band === '1-5' ? 'PYP' : 'MYP and DP', fresh = !s.folder;
  var add = function (k, t, g) { out.push({ k: k, t: t, g: g && st === 'confirm' ? g : undefined }); };
  var subsT = function () { var n = fresh ? SUBFOLDERS.length : s.subMissing.length; return n === SUBFOLDERS.length ? 'Add the four subfolders' : n === 1 ? 'Add the missing subfolder' : 'Add the ' + n + ' missing subfolders'; };
  var needSubs = fresh || (s.subMissing && s.subMissing.length > 0);
  if (st === 'subMissing') add('subs', subsT());
  else {
    if (fresh) add('folder', 'Make the folder in ' + it.ay);
    else {
      if (st === 'move') add('move', 'Move the folder to ' + it.ay);
      if ((s.gradeChanged || st === 'move') && s.folder.getName() !== s.newFolderName) add('rename', 'Rename the folder');
    }
    if (needSubs) add('subs', subsT());
    if (ctx.wantArc) {
      var newArc = !s.arc || s.arcBand !== s.band;
      if (s.arc && s.arcBand !== s.band) add('old', 'Move the old ARC to "Old"');
      if (newArc) { add('copy', 'Copy the ARC from the ' + tpl + ' template', 'arc'); add('fill', 'Fill the ARC', 'arc'); }
      else {
        if (st === 'arcMissing') add('fill', 'Fill the ARC');
        if (s.arc.getName() !== s.newArcName && (s.gradeChanged || st === 'move')) add('arcrename', 'Rename the ARC');
      }
    }
  }
  var nFile = uploadCount_(p, step);
  if (nFile) add('file', 'File the ' + plural_(nFile, 'document') + ' into their subfolders');
  return out;
}

function previewPage_(ctx, s) {
  var p = ctx.p, it = ctx.it, band = s.band, folderUrl = s.folder ? FOLDER_URL + s.folder.getId() : '';
  var arcItem = function () { return item_('ARC, from the ' + templateCard_(band), arcNameFor_(p, it), fills_(ctx)); };
  var asIs = s.folder ? openLink_(folderUrl, 'Open folder as it is') : '';
  var subsItem = function () { return s.folder && s.subMissing && s.subMissing.length ? [item_('Add subfolders', s.subMissing.join(', '), 'Nothing in the folder moves.')] : []; };
  switch (s.state) {
    case 'confirm':
      return page_('Generate in Google Drive?', factsOf_(p), [items_([
        pickItem_('folder', 'Folder, in ' + p.site.label + ' › ' + it.ay, folderNameFor_(p, it), (p.applicantId ? 'Description: Applicant ' + p.applicantId + '. ' : '') + subsNote_ + ' ' + uploadsNote_(p)),
        pickItem_('arc', 'ARC, from the ' + templateCard_(band), arcNameFor_(p, it), fills_(ctx),
          '<span class="needs" hidden>Needs the folder: the ARC is saved inside it.</span>')]), '<p class="pickmsg" id="pickmsg" role="alert" hidden>Tick the folder to generate.</p>'],
        [postForm_(p, 'make', 'Generate', true, 'Generating…', s.state, '<input type="hidden" name="pick" value="1">', 'gen', plan_(ctx, s, 'make')), closeLink_], PICK_JS_);
    case 'ready':
      var arcUrl = s.arc ? s.arc.getUrl() : '';
      return page_('Opening the folder…', s.folder.getName() + ' · ' + s.oldAy, [linkStatus_(p)],
        [openLink_(folderUrl, 'Open folder', true), arcUrl ? openLink_(arcUrl, 'Open ARC') : ''],
        sendLinks_(p, s.folder, s.arc, 'try{window.top.location.href=' + JSON.stringify(folderUrl) + '}catch(e){}'));
    case 'arcMissing':
      var list = [];
      if (s.gradeChanged) list.push(item_('Rename folder to', s.newFolderName));
      list.push(s.arc ? item_('Fill the ARC already there', s.arc.getName(), fills_(ctx)) : arcItem());
      list = list.concat(subsItem());
      return page_(s.arc ? 'The folder is here, but its ARC isn’t filled' : 'The folder is here, but the ARC is missing', s.folder.getName() + ' · ' + s.oldAy, [items_(list)],
        [postForm_(p, 'make', 'Generate', true, 'Generating…', s.state, '', '', plan_(ctx, s, 'make')), openLink_(folderUrl, 'Open folder'), copyLink_(folderUrl)]);
    case 'subMissing':
      return page_(s.subMissing.length === SUBFOLDERS.length ? 'The folder is here, but its subfolders are missing' : s.subMissing.length === 1 ? 'The folder is here, but a subfolder is missing' : 'The folder is here, but some subfolders are missing', s.folder.getName() + ' · ' + s.oldAy, [items_(subsItem())],
        [postForm_(p, 'make', 'Generate', true, 'Generating…', s.state, '', '', plan_(ctx, s, 'make')), openLink_(folderUrl, 'Open folder'), copyLink_(folderUrl)]);
    case 'rename':
      return page_('AIMS now says ' + it.label, factsOf_(p), [para_('The folder and ARC are named ' + s.oldLabel + '. Rename below, or open the folder as it is.'), items_([
        item_('Rename folder to', s.newFolderName), item_('Rename ARC to', s.newArcName, 'Same template; the ARC’s contents are not changed.')].concat(subsItem()))],
        [postForm_(p, 'rename', 'Rename folder and ARC', true, 'Renaming…', s.state, '', '', plan_(ctx, s, 'rename')), asIs]);
    case 'renameNewArc':
      return page_('AIMS now says ' + it.label, factsOf_(p), [para_('The folder is named ' + s.oldLabel + ' and its ARC uses the ' + templateName_(s.arcBand) + ' template. Rename below, or open the folder as it is.'), items_([
        item_('Rename folder to', s.newFolderName),
        item_('ARC', arcNameFor_(p, it), 'A new ARC from the ' + templateName_(band) + ' template. The old ARC moves to a subfolder "Old", so the folder holds one ARC. ' + fills_(ctx))].concat(subsItem()))],
        [postForm_(p, 'rename', 'Rename and make new ARC', true, 'Renaming and making the new ARC…', s.state, '', '', plan_(ctx, s, 'rename')), asIs]);
    case 'move':
      var mv = [item_('Move to ' + p.site.label + ' › ' + it.ay + ' and rename', s.newFolderName)];
      if (!s.arc) mv.push(arcItem());
      else if (s.arcBand !== band) mv.push(item_('ARC', arcNameFor_(p, it), 'A new ARC from the ' + templateName_(band) + ' template. The old ARC moves to a subfolder "Old", so the folder holds one ARC. ' + fills_(ctx)));
      else mv.push(item_('Rename ARC to', s.newArcName, 'Same template; the ARC’s contents are not changed.'));
      mv = mv.concat(subsItem());
      return page_('AIMS now says ' + it.ay, factsOf_(p), [para_('The folder is in ' + s.oldAy + '. Move it below, or open it as it is.'), items_(mv)],
        [postForm_(p, 'move', 'Move and rename', true, 'Moving and renaming…', s.state, '', '', plan_(ctx, s, 'move')), asIs]);
  }
  throw new Error('unknown state ' + s.state);
}

// R8: "Parents' passport", not "Passport": what was filed, named by AIMS category and counted
function docKind_(category) {
  var c = String(category || '').replace(/[‘’ʼ`]/g, "'").trim(), m = /^(father|mother)'s (passport|photograph|nric.*)$/i.exec(c);
  if (m) return 'Parents’ ' + (/^nric/i.test(m[2]) ? 'ID card' : m[2].toLowerCase());
  if (/^parent letter of consent$/i.test(c)) return 'Parent letter of consent';
  if (/^parents'/i.test(c)) return 'Parents’ marriage, divorce or custody papers';
  if (/^academic progress report$/i.test(c)) return 'academic report';
  if (/^relevant medical/i.test(c)) return 'medical report';
  if (/^nric/i.test(c)) return 'ID card';
  return c ? c.charAt(0).toLowerCase() + c.slice(1) : 'document';
}
function filedNames_(filed) {
  var counts = {}, order = [];
  filed.forEach(function (x) { var k = docKind_(x.d.category); if (!counts[k]) { counts[k] = 0; order.push(k); } counts[k]++; });
  return order.map(function (k, i) {
    var t = counts[k] > 1 ? counts[k] + ' ' + k.charAt(0).toLowerCase() + k.slice(1) + (/s$/.test(k) ? '' : 's') : k;
    return i === 0 ? t.charAt(0).toUpperCase() + t.slice(1) : t;
  }).join(', ');
}
function madePage_(ctx, s, folder, arc, done) {
  var p = ctx.p, title = s.state === 'confirm' ? (arc ? 'Folder and ARC made' : 'Folder made') : s.state === 'arcMissing' ? (!arc ? 'Folder made' : s.arc ? 'ARC filled' : 'ARC made') : s.state === 'subMissing' ? 'Subfolders added' : 'Done';
  // R8: the links-to-AIMS status is the Folder row's own note, and it is true only once AIMS answers
  var folderRow = '<div><small>Folder</small><span class="v">' + esc_(folder.getName()) + '</span>' + (p.ref ? '<span class="note" id="lstat" role="status" aria-live="polite">Links saved in AIMS: waiting for AIMS…</span>' : '') + '</div>';
  var list = [folderRow, item_('Subfolders', SUBFOLDERS.join(', '))], script = '', fd = ctx.filing;
  if (arc) list.push(item_('ARC', arc.getName(), ctx.filled ? arcFilledNote_(ctx) : ''));
  if (fd) list.push(item_('Documents', fd.error ? 'Not all filed' : fd.filed.length ? fd.filed.length + ' filed from AIMS' : fd.already.length ? 'Already in Drive' : 'None filed',
    (fd.filed.length ? filedNames_(fd.filed) + '. ' : '') + (fd.error ? 'Google stopped part-way. Press Open in AIMS; it files only the rest.' : fd.not.length ? plural_(fd.not.length, 'upload') + ' not filed: press Open in AIMS to try again.' : '')));
  else if (ctx.notesState || (p.step === 'make' && p.docsAsk && p.docsRaw === '')) list.push(item_('Documents', p.docsAsk && p.docsRaw === '' ? 'Not brought from AIMS. Press Open in AIMS to file them.' : 'None in AIMS yet'));
  if (ctx.notesState === 'nodocs') list.push(item_('Admissions notes', 'Waiting for documents', 'Written when you press Open in AIMS after the family uploads documents.'));
  if (ctx.notesState === 'writing') { list.push(notesBlock_(ctx.notesPlan)); script = notesScript_(ctx.notesArc); }
  log_(p, 'ok:' + s.state + (ctx.notesState ? ':notes-' + ctx.notesState : ''));
  return page_(title, factsOf_(p), [items_(list), s.state === 'confirm' || !done.length ? '' : steps_(done, [])],
    arc ? [openLink_(arc.getUrl(), 'Open ARC', true), openLink_(FOLDER_URL + folder.getId(), 'Open folder'), copyLink_(FOLDER_URL + folder.getId())] : [openLink_(FOLDER_URL + folder.getId(), 'Open folder', true), copyLink_(FOLDER_URL + folder.getId())],
    sendLinks_(p, folder, arc, '') + (fd && (fd.filed.length || fd.already.length) ? sendFiled_(p, fd.filed, fd.already, null) : '') + script);
}
function arcFilledNote_(ctx) {
  return 'Filled: name, date of birth, gender, nationality, age-eligible and applying grade, ' +
    (ctx.start ? 'start date ' + ctx.start.text : 'start date left blank (the Course Period is empty in AIMS)') + ', today’s date.' +
    (ctx.notesState ? ' Current grade comes with the notes.' : ' Current grade and notes stay blank for you.');
}
// D109 R2a: the uploads this Generate press carried, filed like Open files them. A failure here never stops Generate.
function fileOnGenerate_(ctx, folder) {
  var p = ctx.p; if (!p.docs || !p.docs.length) return;
  var fd = ctx.filing = { filed: [], already: [], fresh: [], subs: [], not: [], error: false };
  try { fileDocs_(p, folder, fd.filed, fd.already, fd.fresh, fd.subs); }
  catch (err) { fd.error = true; log_(p, 'generate:file-failed:' + kindOf_(err) + ':filed=' + fd.filed.length, err); }
  fd.not = p.docs.filter(function (d) { return d.state !== 'file'; });
}
// The result page starts the notes job at once and learns the outcome; after 90 s it says whether the tab may close (D109 R3).
// D110 R6: the three steps change only on what the server says; the Write bar fills towards about 90% over 2 minutes and shows 100% only when done.
// The notes progress block of the Generate result page, also shown after a rewrite (D114)
function notesSkipNote_(plan) {
  var outs = plan.skip.map(function (x) { return x.file.getName(); }), why = plan.skip.some(function (x) { return x.why === 'medical'; }) ? 'parents’ and medical documents stay out' : 'parents’ documents stay out';
  return outs.length ? 'Not sent to Claude: ' + outs.join(', ') + ' (' + why + ').' : '';
}
function notesBlock_(plan) {
  return '<div><small>Admissions notes</small>' + stepList_([
    step_('done', 'Read ' + plural_(plan.send.length, 'document'), notesSkipNote_(plan)),
    '<li class="now" id="nwrite"><span class="ic" aria-hidden="true"></span><span>Write the notes with Claude<span class="sub" id="nnote">Usually 1 to 2 minutes.</span>' + BAR_HTML_ + '</span></li>',
    '<li id="nadd"><span class="ic" aria-hidden="true"></span><span>Add them to the ARC</span></li>'], ' id="nsteps"') + '</div>';
}
function notesScript_(arcId) { return '(' + notesClient_.toString() + ')(' + JSON.stringify(notesJob_(arcId)).replace(/</g, '\\u003c') + ');'; }
function notesJob_(arcId) { return { arc: arcId, token: tokenFor_('notes|' + arcId, 0), bg: backgroundState_().on, check: execUrl_() }; }
function notesClient_(J) {
  var $ = function (id) { return document.getElementById(id); };
  var li = $('nwrite'), sub = $('nnote'), add = $('nadd'), steps = $('nsteps'), bar = li.querySelector('.bar'), fill = bar.firstElementChild;
  var done = false, polls = 0, t0 = Date.now(), clock = 0, late = 0;
  var setBar = function (pct) { pct = Math.round(pct * 10) / 10; bar.setAttribute('aria-valuenow', String(pct)); fill.style.width = pct + '%'; };
  var grow = function () { if (done) return; var t = Math.min(120, (Date.now() - t0) / 1000), r = 1 - t / 120; setBar(90 * (1 - r * r)); };
  setBar(0); clock = setInterval(grow, 1000);
  var stop = function (fin) { done = true; clearInterval(clock); if (fin) { setBar(100); bar.classList.add('fin'); } else bar.hidden = true; };
  var link = function (t, href) { var a = document.createElement('a'); a.className = 'link'; a.href = href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = t; return a; };
  var poll = function () { if (done || polls++ > 80) return; google.script.run.withSuccessHandler(got).withFailureHandler(function () { setTimeout(poll, 30000); }).notesStatus(J.arc, J.token); };
  var retry = function () {
    done = false; polls = 0; t0 = Date.now(); arm(); li.className = 'now'; sub.textContent = 'Usually 1 to 2 minutes.'; add.className = ''; bar.hidden = false; bar.className = 'bar'; setBar(0); clock = setInterval(grow, 1000);
    google.script.run.withSuccessHandler(got).withFailureHandler(function () { setTimeout(poll, 15000); }).notesRetry(J.arc, J.token);
  };
  var got = function (r) {
    if (done) return; var s = r && r.state;
    if (s === 'done') { stop(true); li.className = 'done'; sub.textContent = ''; add.className = 'done'; add.lastChild.appendChild(Object.assign(document.createElement('span'), { className: 'sub', textContent: 'Review them in the ARC under Comments by admissions staff, Other.' })); return; }
    if (s === 'failed') {
      stop(false); li.className = 'bad'; sub.textContent = 'Couldn’t write them: ' + r.reason + '. The ARC says so in the notes box. ';
      var b = document.createElement('button'); b.type = 'button'; b.className = 'link'; b.textContent = 'Try again'; b.onclick = retry; sub.appendChild(b); sub.appendChild(document.createTextNode(' or write them yourself.')); return;
    }
    if (s === 'gone') { stop(false); li.className = 'bad'; sub.textContent = 'Not written: the ARC was moved, binned or changed before the notes were ready, so Iris left it.'; add.className = 'nd'; add.lastChild.appendChild(Object.assign(document.createElement('span'), { className: 'sub', textContent: 'Not done' })); return; }
    if (s === 'nodocs') { stop(false); steps.outerHTML = '<span class="v">Waiting for documents</span><span class="note">Written when you press Open in AIMS after the family uploads documents.</span>'; return; }
    setTimeout(poll, 15000);
  };
  var arm = function () { clearTimeout(late); late = setTimeout(function () {
    if (done) return; sub.textContent = 'Still writing. ';
    if (J.bg) { sub.textContent += 'You can close this tab: Google adds them to the ARC within about 10 minutes.'; li.className = 'now still'; }
    else { sub.textContent += 'Keep this tab open until they’re added. Background notes are off. '; sub.appendChild(link('Turn on background notes', J.check)); }
  }, 90000); };
  arm();
  google.script.run.withSuccessHandler(got).withFailureHandler(function () { setTimeout(poll, 15000); }).notesNow(J.arc, J.token);
}

function kindOf_(err) {
  var m = String(err && err.message || err);
  if (/access denied|do not have permission to access the requested|not have permission to edit|insufficient permission/i.test(m)) return 'denied';
  if (/no item with the given id|not found|do not have permission to access it/i.test(m)) return 'notfound';
  return 'passing';
}

// D110 R7: the list the press showed, now confirmed: done (green), the step that stopped (red, with why), the rest not done.
function pressRows_(ctx, s, failKey, why) {
  var p = ctx.p, prog = ctx.prog || {}, plan = ctx.plan || plan_(ctx, s, p.step), rows = [], pending = [];
  var keys = plan.map(function (x) { return x.k; });
  if (keys.indexOf(failKey) < 0 || prog[failKey] === true) { var first = plan.filter(function (x) { return prog[x.k] !== true; })[0]; failKey = first ? first.k : ''; }
  if (p.docsAsk && p.ref && p.step === 'make') rows.push(step_(p.docsRaw !== '' ? 'done' : 'nd', getLabel_(p), p.docsRaw !== '' ? '' : 'Not done'));
  plan.forEach(function (x) {
    if (prog[x.k] === true) { rows.push(step_('done', x.t)); return; }
    pending.push(x.t);
    if (x.k === failKey) rows.push(step_('bad', x.t, (x.k === 'subs' ? madeSubs_(ctx) : '') + why));
    else if (prog[x.k] === 'bad') rows.push(step_('bad', x.t, madeSubs_(ctx) + 'Google couldn’t make all of them. Try again; it makes only what is missing.'));
    else rows.push(step_('nd', x.t, 'Not done'));
  });
  return { list: stepList_(rows), pending: pending };
}
function madeSubs_(ctx) { // D106: a failure part-way still names the subfolders that were made
  var m = (ctx.done || []).filter(function (t) { return /^Subfolders (made|added): /.test(t); })[0];
  return m ? m + '. ' : '';
}
function failPage_(ctx, s, title, failKey, why, extra, actions) {
  var p = ctx.p, r = pressRows_(ctx, s, failKey, why);
  return page_(title, factsOf_(p), [r.list].concat(extra || []), actions(r.pending));
}
function failed_(ctx, s, done, folder, stage, err) {
  var p = ctx.p, kind = kindOf_(err), key = ctx.cur || '';
  log_(p, 'failed:' + stage + ':' + kind, err);
  var fl = folder ? FOLDER_URL + folder.getId() : '';
  if (kind === 'denied' && (stage === 'folder' || stage === 'arc' || stage === 'fill' || stage === 'subfolders')) {
    var what = s.folder ? 'change folders' : 'add folders';
    return failPage_(ctx, s, done.length ? 'Couldn’t finish' : 'Nothing made', key, 'Your account can’t ' + what + ' in ' + p.site.label + '. Ask the drive’s manager.', [],
      function () { return folder ? [openLink_(fl, 'Open folder', true), copyLink_(fl)] : []; });
  }
  if (stage === 'template') {
    var tid = templateOf_(s.band);
    return failPage_(ctx, s, 'Couldn’t finish', 'copy', 'Your account can’t open the ' + templateName_(s.band) + ' template. Ask its owner to share it with you.',
      [para_(folder ? 'Nothing else was changed.' : 'Nothing was made. Once the template is shared with you, try again.')],
      function (pending) { return [folder ? openLink_(fl, 'Open folder', true) : openLink_('https://docs.google.com/spreadsheets/d/' + tid + '/edit', 'Open the template', true),
        folder ? openLink_('https://docs.google.com/spreadsheets/d/' + tid + '/edit', 'Open the template') : '', tryAgain_(p, false, pending), folder ? copyLink_(fl) : '']; });
  }
  var why = kind === 'notfound' ? 'Google couldn’t find a file it had just made, or your account lost access to it. Try again; it makes only what is missing.'
    : 'Google didn’t answer in time. Try again; it makes only what is missing.';
  return failPage_(ctx, s, 'Couldn’t finish', key, why, [],
    function (pending) { return [tryAgain_(p, true, pending), folder ? openLink_(fl, 'Open folder') : '', folder ? copyLink_(fl) : '']; });
}

function nothingMade_(p, sentence, withFolderLink) {
  var facts = [p.fullName, p.appId].concat(p.intake ? ['Intake ' + p.intake] : []).filter(Boolean).join(' · ');
  return page_('Nothing made', facts, [para_(sentence)],
    (withFolderLink ? [openLink_(FOLDER_URL + p.site.root, 'Open ' + p.site.label)] : []).concat([tryAgain_(p, true)]));
}

function severalFolders_(p, s) {
  log_(p, 'several-folders');
  return page_('Nothing made', factsOf_(p), [para_('There are ' + s.hits.length + ' folders for ' + p.appId + ' in ' + p.site.label + '. Keep one (move the other’s files into it), then try again.'),
    items_(s.hits.map(function (h) { return '<div><small>' + esc_(h.parent.getName()) + '</small><a class="link" target="_top" href="' + esc_(FOLDER_URL + h.folder.getId()) + '">' + esc_(h.folder.getName()) + '</a></div>'; }))],
    [tryAgain_(p, true)]);
}

function wrongAccount_() {
  var email = '';
  try { email = Session.getActiveUser().getEmail(); } catch (e) { email = ''; }
  var back = 'https://accounts.google.com/AccountChooser?continue=' + encodeURIComponent(execUrl_());
  return page_('Wrong Google account', '', [para_(email ? 'Signed in as ' + email : 'Google didn’t say which account is signed in.'),
    para_('Iris works only with your ISS Google account, and that account needs edit access to the Admissions shared drive. Switch to it, then press Generate again in AIMS.')],
    [openLink_(back, 'Switch account', true)]);
}

// ============================== D107/D108: file the AIMS Folder documents ==============================
var REASON_ = { nofile: 'AIMS has no file', unreadable: 'Couldn’t read from AIMS', toolarge: 'Too large, file it by hand', left: 'Left for your next press (size limit)' };
var TYPES_ = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', heic: 'image/heic', tif: 'image/tiff', tiff: 'image/tiff',
  doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', txt: 'text/plain' };
var CATEGORY_KEYS_ = (function () { var o = {}; Object.keys(CATEGORY_SUB).forEach(function (k) { o[subKey_(k)] = CATEGORY_SUB[k]; }); return o; })();
var CATEGORY_INNER_KEYS_ = (function () { var o = {}; Object.keys(CATEGORY_INNER).forEach(function (k) { o[subKey_(k)] = CATEGORY_INNER[k]; }); return o; })();
function innerOf_(category) { var k = subKey_(category); return CATEGORY_INNER_KEYS_.hasOwnProperty(k) ? CATEGORY_INNER_KEYS_[k] : ''; }
function subIndexOf_(category) { var k = subKey_(category); return CATEGORY_KEYS_.hasOwnProperty(k) ? CATEGORY_KEYS_[k] : -1; }
function typeOf_(d) {
  if (d.type && !/octet-stream|^text\/html/i.test(d.type)) return d.type.split(';')[0].trim();
  var m = /\.([A-Za-z0-9]{1,5})$/.exec(d.name || ''); return m && TYPES_[m[1].toLowerCase()] || 'application/octet-stream';
}
var plural_ = function (n, one) { return n + ' ' + one + (n === 1 ? '' : 's'); };
// D113: a filed copy's description. "AIMS row <row>, file <the link's strRefID>"; before D113 (or from an older userscript) only
// "AIMS row <row>". filedRows_ reads this shape; notesPlan_'s pre-D109 check (no category) does not match the new one.
var FILED_NEW_RE_ = /^AIMS row (GIDA[0-9A-Za-z]+), file (GIDA[0-9A-Za-z]+)\b/;
var FILED_OLD_RE_ = /^AIMS row (GIDA[0-9A-Za-z]+) \(filed by Iris/;
function filedDesc_(d) { return 'AIMS row ' + d.row + (d.media ? ', file ' + d.media : '') + ' (filed by Iris from AIMS; category ' + (d.category || 'none') + ')'; }
// What is filed anywhere under the case folder (any depth, binned items skipped): the file id of each copy filed since D113; the row
// id of each older copy (also kept in legacy, as it stands for one file of a row that may now hold several); any GIDA id in another
// description (written by hand).
function filedRows_(folder) {
  var rows = {}, legacy = [], stack = [folder], guard = 0;
  while (stack.length && guard++ < 500) {
    var f = stack.pop();
    live_(f.getFiles()).forEach(function (x) {
      var d = x.getDescription() || '', m;
      if ((m = FILED_NEW_RE_.exec(d))) rows[m[2]] = 1;
      else if ((m = FILED_OLD_RE_.exec(d))) { rows[m[1]] = 1; legacy.push({ row: m[1], name: x.getName(), size: x.getSize(), f: x, desc: d }); }
      else (d.match(/GIDA[0-9A-Za-z]+/g) || []).forEach(function (r) { rows[r] = 1; });
    });
    live_(f.getFolders()).forEach(function (x) { stack.push(x); });
  }
  return { ids: rows, legacy: legacy };
}
// D113: an older copy ("AIMS row <row>" only) of a row that now holds several files stands for the posted file of that row with the
// same name and size, else the same size (renamed in Drive), else the same name; it counts only when that file was read whole this
// time, so a file not read this time is never taken for it. The match is written onto the copy (", file <id>"), so it is decided once; if that write fails it still counts for this press.
function claimLegacy_(docs, legacy, have) {
  legacy.forEach(function (L) {
    var mine = docs.filter(function (d) { return d.row === L.row && d.file !== d.row && !have[d.file]; }); if (!mine.length) return;
    var hit = mine.filter(function (d) { return d.name === L.name && d.size === L.size; })[0] || mine.filter(function (d) { return d.size === L.size; })[0] ||
      mine.filter(function (d) { return d.name && d.name === L.name; })[0];
    if (!hit || hit.state !== 'file') return; // the copy's file wasn't read whole this time: decide when it is
    have[hit.file] = 1;
    try { L.f.setDescription(L.desc.replace(/^AIMS row GIDA[0-9A-Za-z]+/, function (x) { return x + ', file ' + hit.media; })); } catch (e) { /* matched again next press */ }
  });
}
// the case folder's subfolder by name (D106 match), made when missing; subfolders made in the last 10 minutes come from the cache
function subFolder_(folder, name, appId, made) {
  var want = subKey_(name);
  var hit = live_(folder.getFolders()).filter(function (f) { return subKey_(f.getName()) === want; })[0];
  if (hit) return hit;
  var ids = (recalled_('subs:' + appId) || '').split(',').filter(Boolean);
  for (var i = 0; i < ids.length; i++) {
    try { var f = DriveApp.getFolderById(ids[i]); var par = firstLive_(f.getParents()); if (!f.isTrashed() && par && par.getId() === folder.getId() && subKey_(f.getName()) === want) return f; } catch (e) { /* gone */ }
  }
  var nf = folder.createFolder(name); ids.push(nf.getId()); remember_('subs:' + appId, ids.join(',')); made.push(name);
  return nf;
}
function file_(p) {
  var facts = '[' + p.appId + '] ' + p.fullName;
  if (!/^APP\d+$/i.test(p.appId) || !p.docs) {
    log_(p, p.docs ? 'no-app' : 'bad-docs');
    return page_('Nothing filed', '', [para_('This page opens from Open on an application in AIMS, and what it sent could not be read. Nothing was filed. Press Open again in AIMS.')], []);
  }
  var apps; try { apps = DriveApp.getFolderById(p.site.root); } catch (err) { log_(p, 'no-drive-access', err); return wrongAccount_(); }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(LOCK_WAIT_MS)) return page_('Already filing', facts, [para_('Another tab is filing or making folders a moment ago. Wait a few seconds, then press Open again in AIMS.')], []);
  var filed = [], already = [], fresh = [], subsMade = [], folder = null;
  try {
    var hits = withRecorded_(findCaseFolders_(apps, p.appId), apps, p.appId);
    if (!hits.length && p.link) { // D111: a folder made by hand before Iris: file nothing, open that folder as a plain Open would
      log_(p, 'file:hand-folder');
      return page_('Nothing filed', facts, [para_('Iris found no folder named [' + p.appId + '] in ' + p.site.label + ', so the AIMS documents were not filed. Opening the folder in AIMS’s Google Drive field…'),
        para_('Iris files documents only into folders made with Generate.')], [openLink_(p.link, 'Open folder', true)], sendFiled_(p, [], [], p.link));
    }
    if (!hits.length) { log_(p, 'file:no-folder'); return page_('No folder yet', facts, [para_('There is no folder for ' + p.appId + ' in ' + p.site.label + ', so nothing was filed.'), para_('Generate the folder first in AIMS, then press Open again.')], []); }
    if (hits.length > 1) {
      log_(p, 'file:several-folders');
      return page_('Found ' + hits.length + ' folders for this application', facts, [para_('Nothing was filed.'),
        items_(hits.map(function (h) { return '<div><small>' + esc_(h.parent.getName()) + '</small><a class="link" target="_top" href="' + esc_(FOLDER_URL + h.folder.getId()) + '">' + esc_(h.folder.getName()) + '</a></div>'; })),
        para_('Bin or merge one in Drive, then press again.')], []);
    }
    folder = hits[0].folder; facts += ' · ' + folder.getName();
    fileDocs_(p, folder, filed, already, fresh, subsMade);
    if (filed.length) requeueNotes_(p, folder); // D109 R7: a cell holding Iris's no-documents or failed text is written again
  } catch (err) {
    log_(p, 'file:failed:' + kindOf_(err) + ':filed=' + filed.length, err);
    if (!folder) return page_('Couldn’t finish', facts, [para_('Google didn’t answer in time. Nothing was filed. Press Open again in AIMS.')], []);
    return page_('Couldn’t finish', facts, [steps_(filed.map(function (x) { return x.d.name + ' → ' + x.sub; }), [kindOf_(err) === 'denied' ? 'Your account can’t add files in ' + p.site.label + '. Ask the drive’s manager.' : 'Google didn’t answer in time.']),
      para_('Press Open again in AIMS; it files only the rest.')], [openLink_(FOLDER_URL + folder.getId(), 'Open folder', true)], sendFiled_(p, filed, already, null));
  } finally {
    lock.releaseLock();
  }
  var not = p.docs.filter(function (d) { return d.state !== 'file'; });
  var left = not.filter(function (d) { return d.state === 'left'; }).length;
  log_(p, 'file:filed=' + filed.length + ',already=' + already.length + ',not=' + not.length + ',subs=' + subsMade.length);
  var url = FOLDER_URL + folder.getId();
  var title = filed.length ? 'Filed ' + plural_(filed.length, 'document') : already.length ? 'Nothing new to file' : 'Nothing filed';
  if (!not.length && !fresh.length) { // D108: everything new was filed (or was there already): straight to the folder
    return page_(title, facts, [para_('Opening the folder… If it doesn’t open by itself, use Open folder.')], [openLink_(url, 'Open folder', true)], sendFiled_(p, filed, already, url));
  }
  var body = [];
  if (left) body.push(para_(left + ' left. Press Open again in AIMS.'));
  if (filed.length) body.push('<h2>Filed</h2>', items_(filed.map(function (x) { return '<div>' + esc_(x.d.name + ' → ' + x.sub) + '</div>'; })));
  if (not.length) body.push('<h2>Not filed</h2>', items_(not.map(function (d) { return '<div>' + esc_((d.subject || d.name || d.row) + ': ' + REASON_[d.state]) + '</div>'; })));
  if (already.length) body.push('<h2>Already in Drive · ' + already.length + '</h2>', '<details class="items"><summary>Show</summary>' +
    already.map(function (d) { return '<div>' + esc_(d.name || d.row) + '</div>'; }).join('') + '</details>');
  if (fresh.length) body.push('<h2>Filed in 4. Others because the category is new to Iris</h2>', items_(fresh.map(function (d) { return '<div>' + esc_(d.name) + '<span class="note">' + esc_(d.category || 'No category') + '</span></div>'; })));
  if (subsMade.length) body.push(para_('Subfolders added: ' + subsMade.join(', ') + '.'));
  if (filed.length) body.push(para_('To undo, bin these files in Drive.', 'facts'));
  return page_(title, facts, body, [openLink_(url, 'Open folder', true)], sendFiled_(p, filed, already, null));
}

// D107/D108 filing, shared by Open (file_) and Generate (D109 R2a). Fills the four lists as it goes, so a failure part-way still
// reports what was filed. Runs inside the caller's script lock.
function fileDocs_(p, folder, filed, already, fresh, subsMade) {
    var found = filedRows_(folder), have = found.ids;
    var cached = recalled_('rows:' + folder.getId()) || '';
    cached.split(',').forEach(function (pair) { // filed in the last 10 minutes (Drive's listing can lag)
      var kv = pair.split(':'); if (kv.length !== 2 || have[kv[0]]) return;
      try { if (!DriveApp.getFileById(kv[1]).isTrashed()) have[kv[0]] = 1; } catch (e) { /* binned or gone */ }
    });
    claimLegacy_(p.docs, found.legacy, have);
    p.docs.forEach(function (d) {
      if (d.state !== 'file') return;
      if (have[d.file] || (d.media && have[d.media])) { already.push(d); return; }
      var bytes = Utilities.base64Decode(d.data || '');
      if (bytes.length !== d.size) { d.state = 'unreadable'; return; } // cut short on the way: not filed
      var idx = subIndexOf_(d.category); var subName = SUBFOLDERS[idx < 0 ? 3 : idx];
      var sub = subFolder_(folder, subName, p.appId, subsMade), inner = innerOf_(d.category);
      if (inner) { var n0 = subsMade.length; sub = subFolder_(sub, inner, p.appId, subsMade); if (subsMade.length > n0) subsMade[n0] = subName + ' / ' + inner; subName += ' / ' + inner; }
      var name = (d.name || ('AIMS document ' + d.row)).slice(0, 250);
      var file = sub.createFile(Utilities.newBlob(bytes, typeOf_(d), name));
      try { file.setDescription(filedDesc_(d)); } catch (err) { try { file.setTrashed(true); } catch (e2) { /* left without a row ID */ } throw err; }
      have[d.file] = 1; cached = (cached ? cached + ',' : '') + (d.media || d.file) + ':' + file.getId(); remember_('rows:' + folder.getId(), cached);
      filed.push({ d: d, sub: subName }); if (idx < 0) fresh.push(d);
    });
}
// D108: the row IDs this post filed or found, to the AIMS tab that posted (its origin only, with its ref); ids only, never names or
// links. With goUrl, the page then asks that tab to move this one to the folder, and tries itself (Google's frame may refuse).
function sendFiled_(p, filed, already, goUrl) {
  if (!p.ref) return goUrl ? 'setTimeout(function(){try{window.top.location.href=' + JSON.stringify(goUrl) + ';}catch(x){}},2000);' : '';
  var M = { type: 'iris-drive-filed', ref: p.ref, appId: p.appId, filed: filed.map(function (x) { return x.d.file; }), already: already.map(function (d) { return d.file; }) };
  var js = '(function(){var O=' + JSON.stringify('https://' + p.aims) + ',M=' + JSON.stringify(M).replace(/</g, '\\u003c') + ';' +
    'var send=function(m){try{var w=window.top.opener;if(w)w.postMessage(m,O);}catch(x){}};send(M);';
  if (goUrl) js += 'setTimeout(function(){send(' + JSON.stringify({ type: 'iris-drive-go', ref: p.ref, folder: goUrl }).replace(/</g, '\\u003c') + ');},1500);' +
    'setTimeout(function(){try{window.top.location.href=' + JSON.stringify(goUrl) + ';}catch(x){}},2000);';
  return js + '})();';
}

// ============================== D109: admissions notes (brief proposals/aims-arc-notes.md) ==============================
// Queue in Script Properties, ids and AIMS facts only (never a name, file name or text):
//   arc:<ARC id> = { app, folder, host, agent, res, start, grade, cg }   kept, so Open can queue the job again (R7)
//   job:<ARC id> = { tries, lease, at }                                   while the notes are waiting
// A job runs from the result page at once (notesNow) or from the 5-minute trigger (notesTick). Each run claims the job under
// the script lock with an 8-minute lease, calls Claude outside the lock, then writes under the lock only into a cell that still
// holds Iris's waiting text (E225, E241). 3 tries, then the cell says why (R9).
var CONFIG_DB_ID = '1L-DKD9d4hilQEWhTlacxBfYKU4Bh_lL7Ar7W9TWmj7A'; // Configuration Database: tab ARC_ExpectedDocs (doc_type, classified_as, notes)
var CLAUDE_URL_ = 'https://api.anthropic.com/v1/messages';
var NOTES_MODEL = 'claude-opus-5-5'; // D109: Opus 5.5 at high effort, subject to the 5-family eval; Sonnet 5.5 is the fallback
var NOTES_EFFORT = 'high';
var NOTES_TRIES = 3, NOTES_LEASE_MS = 8 * 60000, NOTES_EVERY_MIN = 5, NOTES_RUN_MS = 60000; // a tick starts no job after its first minute, so a long job never runs past 6 minutes
var NOTES_MAX_BYTES = 22 * 1024 * 1024; // file bytes per request: base64 makes it about 29 MB, under the API's 32 MB (E230)
var IMAGE_MAX_BYTES = 5 * 1024 * 1024;   // the API's limit for one image (E229)
var NOTES_HANDLER = 'notesTick';
var W_WRITING_ = 'Admissions notes are being written. They appear here within about 10 minutes.'; // D134: no tool named in the ARC
var W_WRITING_OLD_ = 'Iris is writing these notes. They appear here within about 10 minutes.'; // ARCs made before D134
var WRITING_PROBE_ = 'They appear here within about 10 minutes', FAIL_PROBE_ = 'Press Open in AIMS to try again, or write them yourself';
var W_NODOCS_ = 'No documents in the Drive folder yet. Notes are written after Open in AIMS files the family’s documents.';
function wFail_(why) { return 'Admissions notes not written (' + why + '). Press Open in AIMS to try again, or write them yourself.'; }
var W_FAIL_RE_ = /^(?:Admissions notes not written|Iris couldn[’']t write these notes) \((.+)\)\. Press Open in AIMS to try again, or write them yourself\.$/; // D134: the old text too
var NO_KEY_ = 'the API key isn’t set up';
var MEDICAL_RE_ = /category (Medical Report|Relevant medical, psychoeducation)/i;
// D111 (live): a file added to Drive by hand has no AIMS category, so its name is checked; a medical scan with a plain name still goes
var MEDICAL_NAME_RE_ = /medical|health|psych|diagnos|therap|clinic|hospital|doctor|vaccin|immuni|allerg|speech|occupational|neuro|adhd|autism|\bASD\b|learning support|educational (needs|assessment)|\bIEP\b|evaluation/i;
var IMAGE_TYPES_ = { 'image/jpeg': 1, 'image/png': 1, 'image/gif': 1, 'image/webp': 1 };

function props_() { return PropertiesService.getScriptProperties(); }
function readJson_(key) { var v = props_().getProperty(key); if (!v) return null; try { return JSON.parse(v); } catch (e) { return null; } }
function lockOr_(ms) { var l = LockService.getScriptLock(); return l.tryLock(ms) ? l : null; }
function cellOf_(ss, at) {
  var sh = ss.getSheets().filter(function (x) { return x.getSheetId() === at.sheet; })[0];
  return sh ? sh.getRange(at.row, at.col) : null;
}
// the one cell in the ARC whose whole text is `text` (or matches re), or null
function irisCell_(ss, probe, test) {
  var named = namedCell_(ss, NOTES_RANGE_); // D114: an ARC with the named range uses only that cell, so a stray copy of the text elsewhere is never taken
  if (named) return !named.getFormula() && test(String(named.getValue())) ? named : null;
  var hits = ss.createTextFinder(probe).findAll();
  for (var i = 0; i < hits.length; i++) { var v = String(hits[i].getValue()); if (!hits[i].getFormula() && test(v)) return hits[i]; }
  return null;
}
// D114: the notes and current-grade cells by the named ranges both templates carry (they move with inserted rows); null when absent
var NOTES_RANGE_ = 'admissions_notes', GRADE_RANGE_ = 'current_grade';
function namedCell_(ss, name) { try { var r = ss.getRangeByName(name); return r ? r.getCell(1, 1) : null; } catch (e) { return null; } }
var isWriting_ = function (v) { return v === W_WRITING_ || v === W_WRITING_OLD_; };
var isNoDocs_ = function (v) { return v === W_NODOCS_; };
var isFail_ = function (v) { return W_FAIL_RE_.test(v); };

// ---- Generate: waiting text and the job (R2). No Claude call here. ----
function startNotes_(ctx, folder, arc) {
  var p = ctx.p;
  if (!ctx.notes) return;
  try {
    var arcId = arc.getId();
    saveArcInfo_(arcId, p, folder, ctx.it.label, ctx.gradeCell || null, (readJson_('arc:' + arcId) || {}).lang);
    var ss = SpreadsheetApp.openById(arcId), plan = notesPlan_(folder), cell = namedCell_(ss, NOTES_RANGE_) || cellOf_(ss, ctx.filledCell);
    if (!cell) return;
    ctx.notesPlan = plan; ctx.notesArc = arcId;
    if (!plan.send.length) { cell.setValue(W_NODOCS_); ctx.notesState = 'nodocs'; return; } // E221: Open queues it later (R7)
    cell.setValue(W_WRITING_); queueJob_(arcId); ctx.notesState = 'writing';
  } catch (err) { log_(p, 'notes:start-failed', err); ctx.notesState = null; }
}
// what the notes job knows about an ARC: the application, its case folder, and AIMS's facts at the last Generate or rewrite
// D121: the language answers too (new ones replace, none keeps the earlier); a full store drops them, never the record
function saveArcInfo_(arcId, p, folder, grade, cg, prevLang) {
  var rec = { app: p.appId, folder: folder.getId(), host: p.aims, agent: p.agent, res: p.residentStatus, start: p.startDate, grade: grade, cg: cg };
  var lang = p.lang || prevLang || '';
  if (lang) { rec.lang = lang; try { props_().setProperty('arc:' + arcId, JSON.stringify(rec)); return; } catch (err) { log_(p, 'notes:lang-not-kept', err); delete rec.lang; } }
  props_().setProperty('arc:' + arcId, JSON.stringify(rec));
}
function queueJob_(arcId) { props_().setProperty('job:' + arcId, JSON.stringify({ tries: 0, lease: 0, at: Date.now() })); }

// ---- Open (D108) filed something: a cell with Iris's no-documents or failed text is queued again (R7); anything else is Liang's ----
function requeueNotes_(p, folder) {
  try {
    if (!p.site || !p.site.notes) return;
    var arcs = arcsIn_(folder); if (arcs.length !== 1) return;
    var arcId = arcs[0].getId(), info = readJson_('arc:' + arcId); if (!info || info.folder !== folder.getId()) return; // E242: made before D109
    var ss = SpreadsheetApp.openById(arcId);
    var cell = irisCell_(ss, 'No documents in the Drive folder yet', isNoDocs_) || irisCell_(ss, FAIL_PROBE_, isFail_);
    if (cell && !backgroundState_().on) { cell.setValue(wFail_('background notes are off; turn them on on the access check page')); log_(p, 'notes:background-off'); return; } // review S6
    if (cell) { cell.setValue(W_WRITING_); queueJob_(arcId); log_(p, 'notes:queued-after-open'); return; }
    if (!props_().getProperty('job:' + arcId) && irisCell_(ss, WRITING_PROBE_, isWriting_)) { queueJob_(arcId); log_(p, 'notes:requeued'); }
  } catch (err) { log_(p, 'notes:requeue-failed', err); }
}

// ---- what the job reads: subfolders 1, 3 and 4 (reports first); never 2 or a medical upload (R6, E246) ----
function filesUnder_(folder) {
  var out = [], stack = [folder], guard = 0;
  while (stack.length && guard++ < 200) {
    var f = stack.pop();
    live_(f.getFiles()).sort(function (a, b) { return a.getName() < b.getName() ? -1 : 1; }).forEach(function (x) { out.push(x); });
    live_(f.getFolders()).forEach(function (x) { stack.push(x); });
  }
  return out;
}
function notesPlan_(folder) {
  var subs = {}, send = [], skip = [];
  live_(folder.getFolders()).forEach(function (f) { subs[subKey_(f.getName())] = f; });
  [2, 0, 3].forEach(function (i) {
    var sub = subs[subKey_(SUBFOLDERS[i])]; if (!sub) return;
    filesUnder_(sub).forEach(function (f) {
      var d = f.getDescription() || '';
      if (MEDICAL_RE_.test(d)) skip.push({ file: f, why: 'medical' });
      else if (!/^AIMS row /.test(d) && MEDICAL_NAME_RE_.test(f.getName())) skip.push({ file: f, why: 'medical' }); // D111: added by hand, medical by its name
      else if (/^AIMS row \S+ \(filed by Iris from AIMS\)/.test(d)) skip.push({ file: f, why: 'uncategorised' }); // review B2: filed before D109, category unknown
      else send.push(f);
    });
  });
  var par = subs[subKey_(SUBFOLDERS[1])];
  if (par) filesUnder_(par).forEach(function (f) { skip.push({ file: f, why: 'parent' }); });
  return { send: send, skip: skip };
}

// ---- turning Drive files into content blocks (E228 to E231, E244) ----
function bytesText_(bytes, from, to) { var s = ''; for (var i = Math.max(0, from); i < Math.min(bytes.length, to); i++) s += String.fromCharCode(bytes[i] & 255); return s; }
function sniff_(bytes) {
  var h = bytesText_(bytes, 0, 16);
  if (h.indexOf('%PDF') === 0) return 'application/pdf';
  if ((bytes[0] & 255) === 0xFF && (bytes[1] & 255) === 0xD8) return 'image/jpeg';
  if (h.indexOf('\x89PNG') === 0) return 'image/png';
  if (h.indexOf('GIF8') === 0) return 'image/gif';
  if (h.indexOf('RIFF') === 0 && h.slice(8, 12) === 'WEBP') return 'image/webp';
  return '';
}
function encrypted_(bytes) { return bytesText_(bytes, bytes.length - 1048576, bytes.length).indexOf('/Encrypt') >= 0 || bytesText_(bytes, 0, 65536).indexOf('/Encrypt') >= 0; }
function docBlocks_(plan) {
  var out = { blocks: [], files: [], notSent: [] }, total = 0, seen = {};
  var no = function (f, why) { out.notSent.push(f.getName() + ' ' + why); };
  plan.send.forEach(function (f) {
    var name = f.getName(), mime = f.getMimeType() || '', blob = null, type = '';
    try {
      if (mime === MimeType.FOLDER) return;
      if (/^application\/vnd\.google-apps\./.test(mime)) { blob = f.getAs('application/pdf'); type = 'application/pdf'; }
      else {
        blob = f.getBlob(); var raw = blob.getBytes();
        if (!raw.length) { no(f, 'is empty, so it could not be opened; the family should upload it again'); return; }
        type = sniff_(raw) || mime.split(';')[0];
        if (/officedocument|msword|ms-excel|ms-powerpoint|opendocument/i.test(type)) {
          try { blob = f.getAs('application/pdf'); type = 'application/pdf'; } catch (e) { no(f, 'could not be opened; a fresh copy is needed'); return; }
        } else if (type === 'application/pdf') {
          if (encrypted_(raw)) { no(f, 'is password-protected and could not be opened; an unlocked copy is needed'); return; }
        } else if (IMAGE_TYPES_[type]) {
          if (raw.length > IMAGE_MAX_BYTES) { try { blob = blob.getAs('application/pdf'); type = 'application/pdf'; } catch (e) { no(f, 'is a photo too large to be opened; a smaller copy or a PDF is needed'); return; } }
        } else if (/^image\//.test(type)) { // HEIC, TIFF, BMP: through Drive's conversion when it can
          try { blob = blob.getAs('image/jpeg'); type = 'image/jpeg'; if (blob.getBytes().length > IMAGE_MAX_BYTES) { blob = blob.getAs('application/pdf'); type = 'application/pdf'; } }
          catch (e) { no(f, 'is a ' + (type.split('/')[1] || 'image').toUpperCase() + ' photo that could not be opened; a PDF or JPEG copy is needed'); return; }
        } else { no(f, 'is in a format that could not be opened; a PDF copy is needed'); return; }
      }
      var bytes = blob.getBytes();
      if (!bytes.length) { no(f, 'is empty, so it could not be opened; the family should upload it again'); return; }
      var digest = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, bytes));
      if (seen[digest]) return; // E244: the same file twice is read once
      if (total + bytes.length > NOTES_MAX_BYTES) { no(f, 'is not covered in these notes; please see it in the application folder'); return; }
      seen[digest] = 1; total += bytes.length;
      var data = Utilities.base64Encode(bytes);
      out.files.push(name);
      out.blocks.push({ type: 'text', text: 'File: ' + name });
      out.blocks.push(type === 'application/pdf' ? { type: 'document', title: name.slice(0, 200), source: { type: 'base64', media_type: 'application/pdf', data: data } }
        : { type: 'image', source: { type: 'base64', media_type: type, data: data } });
    } catch (err) { no(f, 'could not be opened; a fresh copy is needed'); }
  });
  return out;
}

// ---- ARC_ExpectedDocs (C6): [{ doc: 'School Transfer Form', kind: 'school_transfer_form', notes }] ----
function expectedDocs_() {
  try {
    var sh = SpreadsheetApp.openById(CONFIG_DB_ID).getSheetByName('ARC_ExpectedDocs'); if (!sh) return null;
    var rows = sh.getDataRange().getValues(), head = rows[0].map(function (h) { return String(h).trim().toLowerCase(); });
    var d = head.indexOf('doc_type'), k = head.indexOf('classified_as'), n = head.indexOf('notes'); if (d < 0 || k < 0) return null;
    return rows.slice(1).filter(function (r) { return String(r[d]).trim() && String(r[k]).trim(); })
      .map(function (r) { return { doc: String(r[d]).trim(), kind: String(r[k]).trim().toLowerCase(), notes: n >= 0 ? String(r[n]).trim() : '' }; });
  } catch (e) { return null; }
}

// ---- the Claude call: one per applicant, structured JSON out; code renders the note ----
var NOTES_SYSTEM_ = [
  'You read the documents an international school\'s admissions office holds for one applicant and return facts for the admissions notes on the',
  'Admissions Review Checklist (ARC). The programme head and the Deputy CEO read these notes to decide whether the child joins the grade applied for,',
  'so they need where the child has studied, which reports exist for the two grades below the applying grade, and what is missing or worth checking.',
  'The admissions officer reviews and edits the notes before anyone else sees them.',
  '',
  'Voice (D134): every sentence you write goes into the notes as if the admissions officer wrote it. The programme head and the Deputy CEO',
  'do not know how the notes were prepared, so never mention software, AI, a model, a tool or yourself; write in the third person and never',
  'use "I", "me" or "we". Never write "the facts", "the details provided", "the documents provided" or "the documents below", and never say',
  'what was or was not sent to you. Call the application record "AIMS" (the readers know it), for example "AIMS gives the start date as".',
  'Call the documents "the documents" or by what they are, and the case folder "the application folder".',
  'Write each sentence as an officer who had read the folder by hand would write it. When something is absent, say what AIMS or the',
  'documents do not show (for example "AIMS lists no earlier school"), not what you were or were not given.',
  '',
  'How to read the documents:',
  '- Classify each document by what it is, not by its file name or folder. A file named "transfer form" may be a report card.',
  '- Decide whether each document belongs to the applicant named in AIMS. A sibling\'s or another child\'s document is other_child true.',
  '- reports: one entry per distinct report or transcript of the applicant: the school as written on the report, plus its English name in',
  '  brackets if it is written in another language; the report\'s own title; its period as written (term, semester, year); and grades: the grade',
  '  or grades it covers, as "K1", "K2" or "1" to "12" in the school\'s own numbering when it maps clearly, else the label the school uses (for',
  '  example "N2" for a nursery class). A transcript covering two years lists both grades. The same report uploaded twice is one entry.',
  '- comments: two to four plain sentences on the schools attended in order, with dates, and any gap, overlap or change of curriculum.',
  '  Facts only: no marks, scores, judgement of the child, or recommendation.',
  '- current_grade: the grade the child is in now or last attended: the grade of the most recent report, or the current grade the application form',
  '  gives, even when that school year has ended or the child has since left school; as "1" to "12", "K1" or "K2"; "" only when no document shows it.',
  '- pass: the Singapore pass shown in the documents (Student\'s Pass, Dependant\'s Pass and so on) with its expiry as yyyy-mm-dd, or null.',
  '- passport_expiry: the applicant\'s passport expiry as yyyy-mm-dd, or null.',
  '- flags: one sentence for each thing the officer should check: a document that is hard to read, a name or date of birth that differs between',
  '  documents, a pass or passport that expires before the start date, a report that seems incomplete. Leave it empty when nothing needs checking.',
  '  Do not describe medical, psychological or learning-support content; at most say that such a report exists.',
  '- english (D121): your best guess whether English is the child\'s native language, for the admissions officer and the EAL team (a screener',
  '  decides later). Reason from the answers the family gave in the language section of the application form (given below); the documents may',
  '  support or question them. What weighs most is the language or languages used at home and learnt first; then the language of',
  '  schooling and how many years of it; then any EAL or ESL support received; the family\'s own description of proficiency supports but can',
  '  over- or under-state. A child who has had English and another language at home from the start is never "native": say "unclear" or',
  '  "non_native" and say bilingual in a reason. For K1 and K2 children, schooling answers such as "Never" in an English-medium school say',
  '  little, so the home language decides, unless other answers contradict it (a beginning level of English, EAL support). When answers',
  '  point in different directions, at any age, say "unclear" and name the conflict. Never judge',
  '  from nationality, passport, the child\'s or family\'s name, country of residence, or the language a school\'s name suggests.',
  '  reasons: one to three short sentences, each quoting what the answers or documents say (AIMS codes such as LANG-ENG or EN mean',
  '  English). When the family did not complete the language section, still fill english (the outcome will not be shown) and say nothing',
  '  about that in comments or flags.',
  '  Do not repeat medical, psychological or learning-support detail from the answers.',
  'Use British English. Write nothing that is not in the documents or in AIMS.'
].join('\n');
function notesSchema_(kinds) {
  var str = { type: 'string' };
  return { type: 'object', additionalProperties: false, required: ['documents', 'pass', 'passport_expiry', 'comments', 'reports', 'current_grade', 'flags', 'english'], properties: {
    english: { type: 'object', additionalProperties: false, required: ['outcome', 'reasons'], properties: { outcome: { type: 'string', enum: ['native', 'non_native', 'unclear'] }, reasons: { type: 'array', items: str } } }, // D121
    documents: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['file', 'kind', 'other_child'], properties: { file: str, kind: { type: 'string', enum: kinds }, other_child: { type: 'boolean' } } } },
    pass: { anyOf: [{ type: 'object', additionalProperties: false, required: ['type', 'expiry'], properties: { type: str, expiry: str } }, { type: 'null' }] },
    passport_expiry: { anyOf: [str, { type: 'null' }] }, comments: str,
    reports: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['school', 'title', 'period', 'grades'], properties: { school: str, title: str, period: str, grades: { type: 'array', items: str } } } },
    current_grade: str, flags: { type: 'array', items: str } } };
}
function askClaude_(key, content, expected) {
  var kinds = (expected || []).map(function (e) { return e.kind; }).concat(['passport', 'student_pass', 'dependant_pass', 'other'])
    .filter(function (k, i, a) { return a.indexOf(k) === i; });
  var body = { model: NOTES_MODEL, max_tokens: 16000, thinking: { type: 'adaptive' }, output_config: { effort: NOTES_EFFORT, format: { type: 'json_schema', schema: notesSchema_(kinds) } },
    system: NOTES_SYSTEM_, messages: [{ role: 'user', content: content }] };
  var r;
  try { r = UrlFetchApp.fetch(CLAUDE_URL_, { method: 'post', contentType: 'application/json', headers: { 'x-api-key': key, 'anthropic-version': '2026-10-21' }, payload: JSON.stringify(body), muteHttpExceptions: true }); }
  catch (err) { return { retry: true, why: 'the service did not respond in time', kind: /timeout/i.test(String(err && err.message)) ? 'timeout' : 'unreachable' }; }
  var code = r.getResponseCode(), j = null; try { j = JSON.parse(r.getContentText()); } catch (e) { j = null; }
  var msg = j && j.error && j.error.message ? String(j.error.message) : '';
  if (code === 401 || code === 403) return { fail: true, why: NO_KEY_, kind: 'auth' };
  if (code === 413) return { fail: true, why: 'the documents were too large to send', kind: '413' };
  if (code === 429) return { retry: true, why: 'too many requests at once', kind: '429' };
  if (code === 400 && /credit balance/i.test(msg)) return { retry: true, why: 'the API account is out of credit', kind: 'credit' };
  if (code >= 500) return { retry: true, why: 'the service was busy', kind: String(code) };
  if (code === 400) return { fail: true, why: 'the documents could not be processed (error 400)', kind: '400' };
  if (code !== 200 || !j) return { retry: true, why: 'the service returned an error', kind: String(code) };
  if (j.stop_reason === 'refusal') return { retry: true, why: 'the documents could not be processed', kind: 'refusal' };
  if (j.stop_reason === 'max_tokens') return { fail: true, why: 'the documents were too long to summarise in one go', kind: 'max-tokens' };
  var text = (j.content || []).filter(function (b) { return b && b.type === 'text'; }).map(function (b) { return b.text; }).join('');
  try { var a = JSON.parse(text); if (a && typeof a === 'object') return { answer: a }; } catch (e) { /* below */ }
  return { retry: true, why: 'the result came back incomplete', kind: 'parse' };
}

// ---- the note, rendered by code from Claude's answer (R4 shape; C12) ----
var normKey_ = function (s) { return String(s || '').toLowerCase().replace(/[’'`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); };
function gradeKey_(g) { var s = String(g || '').trim().toUpperCase().replace(/^(GRADE|GR\.?|G|YEAR|YR)\s*/, ''); return /^\d+$/.test(s) ? String(Number(s)) : s; }
function gradeLabel_(n) { return n === 0 ? 'K2' : n === -1 ? 'K1' : 'Grade ' + n; }
// D134: the notes read as Liang's own: "the facts" becomes AIMS; a sentence naming Iris, Claude or AI is dropped
var LEAK_RE_ = /\b(Iris|Claude|Anthropic|LLM|language model|chatbot)\b/i, LEAK_AI_RE_ = /\bAI\b/;
// a remark that the input lacked language answers says nothing to the reader
var NO_ANSWERS_RE_ = /\bno language answers\b|\b(there (are|were|is)|carr(y|ies)|give|gives|has|have|contains?|holds?) no answers\b|\bno answers\b.{0,60}\b(language|application form)\b/i;
var AIMS_VERB_ = { carry: 'lists', give: 'gives', show: 'shows', say: 'says', list: 'lists', state: 'states', record: 'records', have: 'has', do: 'does', are: 'is', were: 'was', 'don’t': 'doesn’t', "don't": "doesn't", 'do not': 'does not', mention: 'mentions', indicate: 'indicates', contain: 'contains', note: 'notes', confirm: 'confirms', suggest: 'suggests' };
var applicantName_ = ''; // set by renderNote_: words of the applicant's own name never count as a leak (Iris Tan, Ai Ling)
var WORDS_ = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
function plain_(s) {
  s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  var probe = s; applicantName_.split(/[^A-Za-z]+/).filter(function (w) { return w.length > 1; }).forEach(function (w) { probe = probe.replace(new RegExp('\\b' + w + '\\b', 'gi'), ''); });
  if (LEAK_RE_.test(probe) || LEAK_AI_RE_.test(probe) || NO_ANSWERS_RE_.test(s)) return '';
  return s.replace(/\bthe facts\b/gi, 'AIMS').replace(/\bAIMS ((?:also |only |both |all )?)(carry|give|show|say|list|state|record|have|are|were|don[’']t|do not|do|mention|indicate|contain|note|confirm|suggest)\b/g, function (m, adv, v) { return 'AIMS ' + adv + AIMS_VERB_[v]; })
    .replace(/\blanguage answers\b/gi, 'answers in the language section');
}
// sentences end at . ! or ? followed by a space and a capital (so "e.g. in", "3.5" and "15.12.2025" stay whole)
function plainText_(s) { var t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return t ? t.split(/(?<=[.!?])\s+(?=[A-Z“"'(])/).map(plain_).filter(Boolean).join(' ') : ''; }
var PR_RE_ = /\bPR\b|permanent resident|re-?entry permit/i;
var DRIVE_HEAD_ = 'GOOGLE DRIVE', DRIVE_LINK_ = 'Application folder';
// D134: the note as rich text; its last line, "Application folder", links to the case folder (never the raw address)
function noteRich_(note, folderUrl) {
  var b = SpreadsheetApp.newRichTextValue().setText(note), at = note.lastIndexOf(DRIVE_LINK_);
  if (folderUrl && at >= 0 && at + DRIVE_LINK_.length === note.length) {
    b.setLinkUrl(at, note.length, folderUrl);
    b.setTextStyle(at, note.length, SpreadsheetApp.newTextStyle().setUnderline(true).setForegroundColor('#1155cc').build());
  }
  return b.build();
}
function renderNote_(ans, info, expected, notSent, medical, folderUrl) {
  applicantName_ = String(info.name || '');
  var out = [], other = [], flags = (ans.flags || []).map(plain_).filter(Boolean);
  var said = function (re) { return flags.some(function (f) { return re.test(f); }); };
  out.push('APPLICATION TYPE', info.agent ? 'Via ' + info.agent : 'Direct', '');
  var pass = ans.pass && ans.pass.type ? ans.pass : null, passLine = info.res || (pass ? pass.type : 'Not given in AIMS');
  var samePass = pass && info.res && (normKey_(pass.type) === normKey_(info.res) || (PR_RE_.test(pass.type) && PR_RE_.test(info.res))); // D134: Re-entry Permit = PR
  if (samePass && longDate_(pass.expiry)) passLine += ', expires ' + longDate_(pass.expiry);
  if (pass && info.res && !samePass) other.push('The documents show a ' + pass.type + (longDate_(pass.expiry) ? ' (expires ' + longDate_(pass.expiry) + ')' : '') + '; AIMS records ' + info.res + '.');
  out.push('PASS HELD', passLine, '');
  englishBlock_(ans.english, info.lang, ans.read !== false).forEach(function (x) { out.push(x); }); out.push('');
  out.push('ACADEMIC HISTORY', 'Comments: ' + (plainText_(ans.comments) || 'None.'), '');
  var reps = [], keys = {};
  (ans.reports || []).forEach(function (r) { var k = normKey_(r.school) + '|' + normKey_(r.title) + '|' + normKey_(r.period); if (keys[k]) return; keys[k] = 1; reps.push(r); });
  var line = function (r) { return '- ' + [r.school, r.title, r.period].map(function (x) { return String(x || '').trim(); }).filter(Boolean).join(', '); };
  var m = /^Grade (\d{1,2})$/.exec(info.grade || ''), g = m ? Number(m[1]) : null;
  if (g != null && g >= 2) { // E234: the two grades below; K1, K2 and Grade 1 are listed without grade groups
    [g - 1, g - 2].forEach(function (n) { // one below first, as Liang's notes read
      var label = gradeLabel_(n), key = n <= 0 ? label : String(n);
      var in_ = reps.filter(function (r) { return (r.grades || []).some(function (x) { return gradeKey_(x) === key; }); });
      out.push(label); (in_.length ? in_.map(line) : ['No reports found']).forEach(function (x) { out.push(x); }); out.push('');
    });
    // a report for the applying grade or above, or one whose grade can't be read, is listed too; older ones are left to the Comments
    var num = function (x) { var k = gradeKey_(x); return k === 'K1' ? -1 : k === 'K2' ? 0 : /^\d+$/.test(k) ? Number(k) : null; };
    var rest = reps.filter(function (r) { var ns = (r.grades || []).map(num); return !ns.length || ns.some(function (n) { return n == null || n >= g; }); });
    if (rest.length) { out.push('Other reports'); rest.forEach(function (r) { out.push(line(r)); }); out.push(''); }
    var top = Math.max.apply(null, [-9].concat(reps.map(function (r) { return Math.max.apply(null, [-9].concat((r.grades || []).map(num).filter(function (n) { return n != null; }))); })));
    if (top >= g) other.push('The reports go up to ' + gradeLabel_(top) + ', at or above the applying grade (' + info.grade + ').');
  } else { (reps.length ? reps.map(line) : ['No reports found.']).forEach(function (x) { out.push(x); }); out.push(''); }
  var mine = {}; (ans.documents || []).forEach(function (d) { if (d && !d.other_child) mine[String(d.kind || '').toLowerCase()] = 1; });
  var missing = expected ? expected.filter(function (e) { return !mine[e.kind]; }).map(function (e) { return e.doc; }) : null;
  out.push('DOCUMENTS MISSING', missing == null ? 'To be confirmed.' : missing.length ? missing.join(', ') : 'None identified.', '');
  (ans.documents || []).forEach(function (d) {
    if (d && d.other_child && !flags.some(function (f) { return f.indexOf(d.file) >= 0; })) other.push(d.file + ' appears to belong to another child and is not counted.');
  });
  var start = info.start || '';
  if (start && ans.passport_expiry && ans.passport_expiry < start && !said(/passport/i)) other.push('The passport expires on ' + (longDate_(ans.passport_expiry) || ans.passport_expiry) + ', before the start date (' + longDate_(start) + ').');
  if (start && pass && pass.expiry && pass.expiry < start && !said(/pass\b.*expir|expir.*pass\b/i)) other.push('The ' + pass.type + ' expires on ' + (longDate_(pass.expiry) || pass.expiry) + ', before the start date (' + longDate_(start) + ').');
  other = flags.concat(other, notSent.map(function (x) { return x + '.'; }));
  if (medical) other.push('A medical or evaluation report is in the application folder and has not been reviewed for these notes.');
  if (other.length) { out.push('OTHER NOTES'); other.forEach(function (x) { out.push('- ' + x); }); }
  while (out.length && out[out.length - 1] === '') out.pop();
  if (folderUrl) out.push('', DRIVE_HEAD_, DRIVE_LINK_);
  return out.join('\n');
}

// D121: ENGLISH LANGUAGE, before ACADEMIC HISTORY. An outcome only from the family's answers; without them, or with no Claude
// reading, "Not judged" (with at most one reason, e.g. the schooling language the documents show)
var EN_OUTCOME_ = { native: 'Likely native English speaker', non_native: 'Likely non-native English speaker', unclear: 'Unclear: answers point both ways' };
var EN_NOT_JUDGED_ = 'Not assessed: see the language section of the application form'; // D134
function englishBlock_(e, lang, read) {
  var reasons = (e && Array.isArray(e.reasons) ? e.reasons : []).map(function (r) { return String(r == null ? '' : r).replace(/\s+/g, ' ').trim(); }).filter(Boolean);
  var judged = !!(lang && read && e && EN_OUTCOME_.hasOwnProperty(e.outcome));
  var head = judged ? EN_OUTCOME_[e.outcome] : EN_NOT_JUDGED_;
  reasons = judged ? reasons.map(plain_).filter(Boolean).slice(0, 3) : []; // D134: no reason under Not assessed
  return ['ENGLISH LANGUAGE', head].concat(reasons.map(function (r) { return '- ' + r; }));
}

// ---- one run of one job ----
function claimJob_(arcId) {
  var lock = lockOr_(10000); if (!lock) return null;
  try {
    var job = readJson_('job:' + arcId); if (!job) return null;
    var now = Date.now(); if (job.lease && job.lease > now) return null; // another run has it (E225, X1)
    if ((job.tries || 0) >= NOTES_TRIES) { // review B1: every try was cut off (Apps Script stopped the run): end it, say so
      props_().deleteProperty('job:' + arcId);
      try { var c = irisCell_(SpreadsheetApp.openById(arcId), WRITING_PROBE_, isWriting_); if (c) c.setValue(wFail_('it took too long')); } catch (e) { /* the ARC has gone */ }
      log_({ appId: (readJson_('arc:' + arcId) || {}).app, step: 'notes' }, 'notes:failed:cut-off:try=' + job.tries);
      return null;
    }
    job.tries = (job.tries || 0) + 1; job.lease = now + NOTES_LEASE_MS;
    props_().setProperty('job:' + arcId, JSON.stringify(job));
    return job;
  } finally { lock.releaseLock(); }
}
// what the job may touch: the ARC, still in its case folder, under the root of a site with notes on (E240, E243)
function jobTargets_(arcId, info) {
  var site = siteOf_(info.host); if (!site || !site.notes) return null;
  var arc, folder; try { arc = DriveApp.getFileById(arcId); folder = DriveApp.getFolderById(info.folder); } catch (e) { return null; }
  if (arc.isTrashed() || folder.isTrashed()) return null;
  if (!live_(arc.getParents()).some(function (x) { return x.getId() === info.folder; })) return null; // moved to "Old" or elsewhere
  return underRoot_(folder, site.root) ? { arc: arc, folder: folder } : null;
}
// the case folder sits in the site's root or in a year folder in it
function underRoot_(folder, root) {
  return live_(folder.getParents()).some(function (x) { return x.getId() === root || live_(x.getParents()).some(function (y) { return y.getId() === root; }); });
}
function runJob_(arcId) {
  var info = readJson_('arc:' + arcId);
  if (!info) { props_().deleteProperty('job:' + arcId); return { state: 'gone' }; }
  var lp = { appId: info.app, step: 'notes' };
  var job = claimJob_(arcId); if (!job) return null;
  var res;
  try { res = writeNotes_(arcId, info); }
  catch (err) { res = { retry: true, why: 'Google didn’t answer', kind: 'google-' + kindOf_(err) }; }
  log_(lp, 'notes:' + (res.done ? 'written' : res.end ? 'ended' : res.nodocs ? 'no-documents' : (res.fail ? 'failed:' : 'retry:') + res.kind) + ':try=' + job.tries);
  return finishJob_(arcId, job, res);
}
function writeNotes_(arcId, info) {
  var t = jobTargets_(arcId, info); if (!t) return { end: true };
  var ss = SpreadsheetApp.openById(arcId);
  if (!irisCell_(ss, WRITING_PROBE_, isWriting_)) return { end: true }; // Liang wrote there, or it is done (R7)
  var key = props_().getProperty('ANTHROPIC_API_KEY'); if (!key) return { fail: true, why: NO_KEY_, kind: 'no-key' };
  var plan = notesPlan_(t.folder); if (!plan.send.length) return { nodocs: true };
  var docs = docBlocks_(plan), expected = expectedDocs_(), medical = plan.skip.some(function (x) { return x.why === 'medical'; });
  if (!expected) log_({ appId: info.app, step: 'notes' }, 'notes:expected-docs-unreadable'); // D134: the note now says only "To be confirmed."
  var unc = plan.skip.filter(function (x) { return x.why === 'uncategorised'; }).length;
  if (unc) docs.notSent = (docs.notSent || []).concat([unc === 1 ? 'One further document in the application folder may be a medical report and is not summarised in these notes' : (WORDS_[unc] || String(unc)).replace(/^./, function (c) { return c.toUpperCase(); }) + ' further documents in the application folder may be medical reports and are not summarised in these notes']);
  var name = (/^\[[^\]]+\]\s*(.*?)\s*(\((Grade \d{1,2}|K[12])\))?$/.exec(t.folder.getName()) || [])[1] || '';
  var ans = { documents: [], pass: null, passport_expiry: null, comments: 'The academic history cannot be summarised until readable copies of the reports are received.', reports: [], current_grade: '', flags: [], english: null, read: false };
  if (docs.blocks.length) {
    var facts = ['From AIMS, the application record:', 'The applicant: ' + (name || 'named on the documents') + '.', 'Applying to: ' + info.grade + '.',
      'Expected start date: ' + (longDate_(info.start) || 'not given') + '.', 'Today: ' + longDate_(todayIso_()) + '.',
      'Resident status in AIMS: ' + (info.res || 'not given') + '.', 'Agent: ' + (info.agent || 'none (direct application)') + '.',
      'Document kinds the school expects: ' + (expected ? expected.map(function (e) { return e.kind + ' (' + e.doc + (e.notes ? ': ' + e.notes : '') + ')'; }).join('; ') : 'not known') +
      '. Use passport, student_pass, dependant_pass or other for any other document.',
      'Language answers from the application form: ' + (info.lang ? '\n' + info.lang : 'none.'), // D121
      'The applicant\'s ' + docs.files.length + ' documents follow, each after a line giving its file name.'];
    var r = askClaude_(key, [{ type: 'text', text: facts.join('\n') }].concat(docs.blocks), expected);
    if (!r.answer) return r;
    ans = r.answer;
  }
  var folderUrl = FOLDER_URL + t.folder.getId();
  info = Object.assign({}, info, { name: name });
  return { done: true, note: renderNote_(ans, info, expected, docs.notSent, medical, folderUrl), folderUrl: folderUrl, grade: String(ans.current_grade || '').trim() };
}
function finishJob_(arcId, job, res) {
  var lock = lockOr_(60000); if (!lock) return { state: 'waiting' }; // review S8: filing 20 MB can hold the lock; a paid answer is worth waiting for
  try {
    var key = 'job:' + arcId, info = readJson_('arc:' + arcId);
    if (res.end) { props_().deleteProperty(key); return { state: 'gone' }; }
    if (res.retry && job.tries < NOTES_TRIES) { job.lease = 0; props_().setProperty(key, JSON.stringify(job)); return { state: 'waiting' }; }
    var ss = SpreadsheetApp.openById(arcId), cell = irisCell_(ss, WRITING_PROBE_, isWriting_); // E241: checked just before writing
    props_().deleteProperty(key);
    if (!cell) return { state: 'gone' };
    if (res.nodocs) { cell.setValue(W_NODOCS_); return { state: 'nodocs' }; }
    if (!res.done) { var why = res.why + (res.retry ? ' after ' + NOTES_TRIES + ' tries' : ''); cell.setValue(wFail_(why)); return { state: 'failed', reason: why }; }
    cell.setRichTextValue(noteRich_(res.note, res.folderUrl)); // D134
    var g = res.grade ? namedCell_(ss, GRADE_RANGE_) || (info && info.cg ? cellOf_(ss, info.cg) : null) : null; // D114: named range, then the recorded place
    if (g) { // R5: only into a blank current-grade cell
      if (String(g.getValue()).trim() === '' && !g.getFormula()) g.setValue(/^\d{1,2}$/.test(res.grade) ? 'Grade ' + Number(res.grade) : res.grade);
    }
    SpreadsheetApp.flush();
    return { state: 'done' };
  } finally { lock.releaseLock(); }
}
// what the result page shows when it can't run the job itself
function notesState_(arcId) {
  if (props_().getProperty('job:' + arcId)) return { state: 'waiting' };
  try {
    var ss = SpreadsheetApp.openById(arcId), f = irisCell_(ss, FAIL_PROBE_, isFail_);
    if (f) return { state: 'failed', reason: W_FAIL_RE_.exec(String(f.getValue()))[1] };
    if (irisCell_(ss, 'No documents in the Drive folder yet', isNoDocs_)) return { state: 'nodocs' };
    if (irisCell_(ss, WRITING_PROBE_, isWriting_)) return { state: 'gone' };
    return { state: 'done' };
  } catch (e) { return { state: 'gone' }; }
}

// ---- called by the result page (google.script.run) and the trigger ----
function notesNow(arcId, token) {
  arcId = String(arcId || ''); if (!tokenOk_(String(token || ''), 'notes|' + arcId)) return { state: 'gone' };
  return runJob_(arcId) || notesState_(arcId);
}
function notesStatus(arcId, token) {
  arcId = String(arcId || ''); if (!tokenOk_(String(token || ''), 'notes|' + arcId)) return { state: 'gone' };
  return notesState_(arcId);
}
// "Try again" on the result page: the failed cell goes back to the waiting text and the job runs now
function notesRetry(arcId, token) {
  arcId = String(arcId || ''); if (!tokenOk_(String(token || ''), 'notes|' + arcId)) return { state: 'gone' };
  var lock = lockOr_(10000); if (!lock) return { state: 'waiting' };
  try {
    if (!readJson_('arc:' + arcId)) return { state: 'gone' };
    var cell = irisCell_(SpreadsheetApp.openById(arcId), FAIL_PROBE_, isFail_);
    if (cell) { cell.setValue(W_WRITING_); queueJob_(arcId); }
  } finally { lock.releaseLock(); }
  return runJob_(arcId) || notesState_(arcId);
}
// the 5-minute trigger: every waiting job, oldest first, while the run has time
function notesTick() {
  var t0 = Date.now();
  var ids = props_().getKeys().filter(function (k) { return k.indexOf('job:') === 0; }).map(function (k) { return k.slice(4); });
  for (var i = 0; i < ids.length && Date.now() - t0 < NOTES_RUN_MS; i++) {
    try { runJob_(ids[i]); } catch (err) { log_({ appId: '', step: 'notes' }, 'notes:tick-error', err); }
  }
}

// ---- background notes on the check page (R3, E224, E248) ----
function backgroundState_() {
  var st = { on: false, permission: true };
  try { st.on = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === NOTES_HANDLER; }); } catch (e) { st.on = false; }
  try { st.permission = ScriptApp.getAuthorizationInfo(ScriptApp.AuthMode.FULL).getAuthorizationStatus() !== ScriptApp.AuthorizationStatus.REQUIRED; } catch (e) { st.permission = true; }
  return st;
}
function isOwner_() { // review S5
  try { var o = DriveApp.getFileById(ScriptApp.getScriptId()).getOwner(); return !o || o.getEmail() === Session.getActiveUser().getEmail(); } catch (e) { return true; }
}
function setBackground_(on) {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === NOTES_HANDLER) ScriptApp.deleteTrigger(t); });
  if (on) ScriptApp.newTrigger(NOTES_HANDLER).timeBased().everyMinutes(NOTES_EVERY_MIN).create();
  console.log('drive-arc background notes ' + (on ? 'on' : 'off'));
}
function notesRows_() {
  var key = !!props_().getProperty('ANTHROPIC_API_KEY'), bg = backgroundState_();
  var waiting = props_().getKeys().filter(function (k) { return k.indexOf('job:') === 0; }).length, w = waiting ? plural_(waiting, 'note') + ' waiting.' : '';
  var rows = [item_('Claude API key', key ? 'Set' : 'Not set', key ? '' : 'In the Apps Script editor: Project Settings › Script properties › Add ANTHROPIC_API_KEY.')];
  if (!bg.permission) rows.push(item_('Background notes', (bg.on ? 'On, but needs permission' : 'Off, needs permission'), 'Google needs a new permission: open the Apps Script editor, run notesTick once and allow it. ' + w));
  else if (bg.on) rows.push(item_('Background notes', 'On, every ' + NOTES_EVERY_MIN + ' minutes', (key ? '' : 'Notes can’t be written until the API key is set. ') + w));
  else rows.push(item_('Background notes', 'Off', 'Without it, notes are written only while the Generate tab stays open. ' + w));
  var form = function (step, label, primary) { return '<form method="post" action="' + esc_(execUrl_()) + '" target="_top"><input type="hidden" name="step" value="' + step + '"><input type="hidden" name="token" value="' + esc_(tokenFor_('background', 0)) + '"><button class="' + (primary ? 'btn' : 'link') + '" type="submit">' + label + '</button></form>'; };
  if (!isOwner_()) rows.push(item_('Who can change it', 'Only the owner of the Iris AIMS script'));
  return { rows: rows, key: key, action: !isOwner_() ? '' : bg.on ? form('bgoff', 'Turn off background notes', false) : form('bgon', 'Turn on background notes', true) };
}

// ============================== logs (no personal data) ==============================
function log_(p, what, err) {
  var line = 'drive-arc ' + (p.appId && /^APP\d+$/i.test(p.appId) ? p.appId : '-') + ' ' + (p.step || '-') + ' ' + what;
  if (err) line += ' (' + (err && err.name ? err.name : 'Error') + ', ' + kindOf_(err) + ')';
  console.log(line);
}

// ============================== access check and write test (GET, and step=selftest) ==============================
function accessCheck_() {
  var rows = [], ok = true, email = '';
  try { email = Session.getActiveUser().getEmail(); } catch (e) { email = ''; }
  rows.push(item_('Signed in as', email || 'not known'));
  var apps = null;
  Object.keys(SITES).forEach(function (host) { // D104: every site's root
    var st = SITES[host], f = null;
    try { f = DriveApp.getFolderById(st.root); rows.push(item_(st.label + ' (' + host + ')', 'Can open it')); } catch (e) { ok = false; rows.push(item_(st.label + ' (' + host + ')', 'Can’t open it')); }
    if (st.root === SANDBOX_ID) apps = f;
  });
  if (apps) {
    var ays = live_(apps.getFolders()).map(function (f) { return f.getName(); }).filter(function (n) { return /^AY \d{4}-\d{4}$/.test(n); }).sort();
    rows.push(item_('Year folders', ays.length ? ays.join(', ') : 'None found'));
    if (!ays.length) ok = false;
  }
  [[TEMPLATE_1_5, templateName_('1-5')], [TEMPLATE_6_12, templateName_('6-12')]].forEach(function (t) {
    try { DriveApp.getFileById(t[0]); rows.push(item_('ARC template, ' + t[1], 'Can open it')); } catch (e) { ok = false; rows.push(item_('ARC template, ' + t[1], 'Can’t open it')); }
  });
  var nr = notesRows_(); rows = rows.concat(nr.rows); // D109: Claude API key and background notes
  var body = [para_('If you came here from AIMS, go back and use Google Drive, Generate, again: Google asked you to sign in, which loses what AIMS sent.'), items_(rows)];
  var acts = [];
  if (ok) {
    body.push(para_('The write test makes a folder "[TEST] Iris write test" in the newest year folder of ' + SITES['isstest.aimsapp.com'].label + ', copies and fills the Grades 1 to 5 template with an invented child, reads it back, then moves both to the bin.'));
    acts.push('<form method="post" action="' + esc_(execUrl_()) + '" target="_top" data-busy="Running the write test…" data-steps="' + esc_(JSON.stringify([{ t: 'Make a test folder and copy the template into it' }, { t: 'Fill it with an invented child and read it back' }, { t: 'Move the test files to the bin' }])) + '"><input type="hidden" name="step" value="selftest"><input type="hidden" name="token" value="' + esc_(tokenFor_('selftest', 0)) + '"><button class="btn" type="submit">Run the write test</button></form>');
  }
  acts.push(nr.action); // D109: after the write test, so its form stays the first on the page
  return page_(!nr.key ? 'Access check: Iris AIMS needs one more step' : ok ? 'Access check: OK' : 'Access check: something is missing', '', body, acts);
}

function selfTest_() {
  var done = [], bad = [], folder = null;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(LOCK_WAIT_MS)) return page_('Already being made', '', [para_('Another tab is running. Wait a few seconds, then try again.')], []);
  try {
    var apps = DriveApp.getFolderById(SANDBOX_ID); // D104: never in the real 1. Applications
    var ays = live_(apps.getFolders()).filter(function (f) { return /^AY \d{4}-\d{4}$/.test(f.getName()); }).sort(function (a, b) { return a.getName() < b.getName() ? 1 : -1; });
    if (!ays.length) throw new Error('no year folder');
    var ay = ays[0], start = Number(ay.getName().slice(3, 7));
    folder = ay.createFolder('[TEST] Iris write test (delete me)'); done.push('Folder made in ' + ay.getName());
    folder.setDescription('Applicant TEST'); done.push('Description set');
    var copy = DriveApp.getFileById(TEMPLATE_1_5).makeCopy('ARC - Test CHILD (Grade 3, ' + ay.getName() + ')', folder); done.push('ARC copied');
    var p = { appId: 'APP000000', applicantId: 'TEST', fullName: '=Test CHILD', dob: (start - 9) + '-03-14', intake: 'AY' + String(start).slice(2) + '-' + String(start + 1).slice(2) + '-G3', step: 'selftest' };
    var dob = parseDob_(p.dob);
    fillArc_(copy, { p: p, it: parseIntake_(p.intake), dob: dob, elig: eligibleGrade_(dob, start) }); done.push('ARC filled');
    var ss = SpreadsheetApp.openById(copy.getId());
    var left = ss.createTextFinder('{{').findAll().length;
    var nameCell = ss.createTextFinder('=Test CHILD').matchEntireCell(true).findAll();
    if (left) bad.push(left + ' token(s) left in the ARC'); else done.push('No tokens left');
    if (!nameCell.length || nameCell[0].getFormula()) bad.push('The name was not written as plain text'); else done.push('Name kept as text (starts with =)');
    var dateOk = false; ss.getSheets().forEach(function (sh) { sh.getDataRange().getValues().forEach(function (row) { row.forEach(function (v) { if (Object.prototype.toString.call(v) === '[object Date]' && v.getFullYear() === start - 9 && v.getMonth() === 2 && v.getDate() === 14) dateOk = true; }); }); });
    if (dateOk) done.push('Date of birth is a real date (14 Mar ' + (start - 9) + ')'); else bad.push('No real date 14 Mar ' + (start - 9) + ' found in the ARC');
  } catch (err) {
    bad.push('Stopped: ' + kindOf_(err) + ' (' + String(err && err.message || err).slice(0, 140) + ')');
  } finally {
    if (folder) { try { folder.setTrashed(true); done.push('Test folder and ARC moved to the bin'); } catch (e) { bad.push('Couldn’t bin the test folder: delete "[TEST] Iris write test (delete me)" by hand'); } }
    lock.releaseLock();
  }
  console.log('drive-arc selftest ' + (bad.length ? 'failed' : 'ok'));
  return page_(bad.length ? 'Write test: problems' : 'Write test: OK', '', [steps_(done, bad)], []);
}

// ============================== button codes ==============================
// A code = SHA-256 of this script's id (seen only by its editors, never in a URL or the repo), what it is for, and the day.
// The page puts it in its own buttons; a page on another site can post to this web app but can't read the code.
function dayKey_(back) { return Utilities.formatDate(new Date(Date.now() - back * 86400000), 'Asia/Singapore', 'yyyyMMdd'); }
function tokenFor_(what, back) { return sha256_(ScriptApp.getScriptId() + '|' + what + '|' + dayKey_(back)).slice(0, 32); }
function tokenOk_(token, what) {
  if (!token) return false;
  for (var b = 0; b < TOKEN_DAYS; b++) if (token === tokenFor_(what, b)) return true;
  return false;
}
function sha256_(text) {
  var bytes = unescape(encodeURIComponent(text)), K = [], H = [], i, j;
  var isPrime = function (n) { for (var f = 2; f * f <= n; f++) if (n % f === 0) return false; return true; };
  for (var n = 2, c = 0; c < 64; n++) if (isPrime(n)) { if (c < 8) H[c] = (Math.pow(n, 1 / 2) * 4294967296) | 0; K[c++] = (Math.pow(n, 1 / 3) * 4294967296) | 0; }
  var words = [], len = bytes.length * 8;
  for (i = 0; i < bytes.length; i++) words[i >> 2] |= bytes.charCodeAt(i) << (24 - (i % 4) * 8);
  words[len >> 5] |= 0x80 << (24 - len % 32); words[((len + 64 >> 9) << 4) + 15] = len;
  var rot = function (x, r) { return (x >>> r) | (x << (32 - r)); };
  for (i = 0; i < words.length; i += 16) {
    var w = [], a = H.slice(0);
    for (j = 0; j < 16; j++) w[j] = words[i + j] | 0;
    for (j = 0; j < 64; j++) {
      if (j >= 16) { var w15 = w[j - 15], w2 = w[j - 2]; w[j] = (w[j - 16] + (rot(w15, 7) ^ rot(w15, 18) ^ (w15 >>> 3)) + w[j - 7] + (rot(w2, 17) ^ rot(w2, 19) ^ (w2 >>> 10))) | 0; }
      var t1 = (a[7] + (rot(a[4], 6) ^ rot(a[4], 11) ^ rot(a[4], 25)) + ((a[4] & a[5]) ^ (~a[4] & a[6])) + K[j] + (w[j] | 0)) | 0;
      var t2 = ((rot(a[0], 2) ^ rot(a[0], 13) ^ rot(a[0], 22)) + ((a[0] & a[1]) ^ (a[0] & a[2]) ^ (a[1] & a[2]))) | 0;
      a = [(t1 + t2) | 0].concat(a.slice(0, 7)); a[4] = (a[4] + t1) | 0;
    }
    for (j = 0; j < 8; j++) H[j] = (H[j] + a[j]) | 0;
  }
  return H.map(function (x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
}


// ============================== D114: Rewrite admissions notes from AIMS ==============================
// The link beside AIMS's ARC field (Other 2) posts step=notes. The first answer is one confirm page and writes nothing. Its press keeps
// the cell's text as a cell note, puts Iris's waiting text in, and queues the same notes job Generate queues (runJob_ -> writeNotes_ ->
// finishJob_), so the documents are read again and nothing here calls Claude. Brief proposals/aims-rewrite-notes.md.
var REWRITE_FIELDS_ = ['appId', 'fullName', 'intake', 'aims', 'arcId', 'gender', 'nationality', 'residentStatus', 'agent', 'startDate', 'lang'];
function seenOf_(text) { return sha256_(String(text)).slice(0, 16); } // the notes the confirm page saw
function rewriteCode_(p) { return 'rewrite|' + p.appId + '|' + p.arcId + '|' + p.aims; }
var closeRewrite_ = '<button type="button" class="link" onclick="try{window.top.close()}catch(e){};this.textContent=\'You can close this tab.\'">Close without rewriting</button>';
function rewrite_(p) {
  var facts = factsOf_(p);
  var no = function (why, text) { log_(p, 'rewrite:no:' + why); return page_('Notes not rewritten', facts, [para_(text)], [closeRewrite_]); };
  if (!/^APP\d+$/.test(p.appId)) return no('app', 'AIMS didn’t send an App ID, so nothing was changed.');
  if (!p.site.notes) return no('off', 'Admissions notes are off for this AIMS site, so nothing was changed.');
  if (!props_().getProperty('ANTHROPIC_API_KEY')) return no('key', 'The Claude API key isn’t set up, so nothing was changed. In the Apps Script editor: Project Settings › Script properties › ANTHROPIC_API_KEY.');
  var t = rewriteTarget_(p); if (t.why) return no(t.kind, t.why);
  var plan = notesPlan_(t.folder);
  if (!plan.send.length) return no('nodocs', 'No documents in the Drive folder yet. Press Open in AIMS to file them first.');
  if (!tokenOk_(p.token, rewriteCode_(p))) return rewriteConfirm_(p, t, plan);
  var lock = lockOr_(10000); if (!lock) return no('busy', 'Iris is busy with another job. Nothing was changed. Wait a few seconds, then press Rewrite admissions notes in AIMS again.');
  var kept = false, already = false;
  try {
    t = rewriteTarget_(p); if (t.why) return no(t.kind, t.why); // checked again under the lock: the ARC may have changed since the confirm
    var arcId = t.arc.getId(), old = String(t.cell.getValue()), hasJob = !!props_().getProperty('job:' + arcId), writing = isWriting_(old);
    if (hasJob && writing) already = true; // R8: a job is queued or running and will write once, into the waiting text
    else if (p.seen !== seenOf_(old) && !writing) return no('changed', 'The notes in the ARC changed after this page was shown, so nothing was changed. Press Rewrite admissions notes in AIMS again.'); // a stale or reloaded page never rewrites twice
    else {
      if (old.trim() && !writing && !isNoDocs_(old) && !isFail_(old)) { t.cell.setNote('Notes before the rewrite on ' + longDate_(todayIso_()) + ':\n' + old); kept = true; } // R5
      if (t.how !== 'named') t.ss.setNamedRange(NOTES_RANGE_, t.cell.isPartOfMerge() ? t.cell.getMergedRanges()[0] : t.cell); // R6: found once, named for next time
      var prev = readJson_('arc:' + arcId) || {}, it = parseIntake_(p.intake), inName = gradeInName_(t.folder.getName());
      saveArcInfo_(arcId, p, t.folder, it ? it.label : prev.grade || (inName ? inName.label : ''), prev.cg || null, prev.lang); // R4: AIMS's facts now; D121 answers kept unless new ones came
      if (!writing) t.cell.setValue(W_WRITING_);
      if (!hasJob) queueJob_(arcId); // a queued or running job (Liang typed over its waiting text) writes into the waiting text again
      SpreadsheetApp.flush();
    }
  } finally { lock.releaseLock(); }
  log_(p, 'rewrite:' + (already ? 'already' : 'queued') + (kept ? ':kept' : ''));
  var list = [item_('ARC', t.arc.getName(), already ? 'Iris was already writing these notes, so nothing more was changed.' : kept ? 'Your earlier text is kept as a note on the notes cell.' : ''), notesBlock_(plan)];
  return page_(already ? 'Already writing the admissions notes' : 'Rewriting the admissions notes', facts, [items_(list)], [openLink_(t.arc.getUrl(), 'Open ARC', true)], notesScript_(t.arc.getId()));
}
// The ARC named in AIMS, inside this application's case folder under the site's root, and its notes cell (E262, E265)
function rewriteTarget_(p) {
  var bad = function (kind, why) { return { kind: kind, why: why }; };
  if (!p.arcId) return bad('nolink', 'AIMS’s ARC field doesn’t hold a Google Sheets link, so nothing was changed.');
  var arc; try { arc = DriveApp.getFileById(p.arcId); } catch (e) { return bad('noarc', 'Iris can’t open the ARC in AIMS’s ARC field. It may have been deleted. Nothing was changed.'); }
  if (arc.isTrashed()) return bad('trashed', 'The ARC in AIMS’s ARC field is in the bin. Nothing was changed.');
  if (arc.getMimeType() !== MimeType.GOOGLE_SHEETS) return bad('notsheet', 'AIMS’s ARC field doesn’t point to a Google Sheet. Nothing was changed.');
  var folder = live_(arc.getParents()).filter(function (f) { return f.getName().indexOf('[' + p.appId + ']') === 0 && underRoot_(f, p.site.root); })[0];
  if (!folder) return bad('elsewhere', 'The ARC in AIMS’s ARC field isn’t in ' + p.appId + '’s folder in ' + p.site.label + ', so Iris left it. Check the link in AIMS.');
  var ss = SpreadsheetApp.openById(p.arcId), f = notesCellFor_(ss);
  if (!f) return bad('nocell', 'Iris can’t find the notes box in this ARC (Comments by admissions staff, Other). Nothing was changed.');
  return { arc: arc, folder: folder, ss: ss, cell: f.cell, how: f.how };
}
// R6: the named range; else Iris's own text; else the cell right of "Other" under "COMMENTS BY ADMISSIONS STAFF" (ARCs made before 9 Dec 2026)
function notesCellFor_(ss) {
  var c = namedCell_(ss, NOTES_RANGE_); if (c) return { cell: c, how: 'named' };
  c = irisCell_(ss, WRITING_PROBE_, isWriting_) || irisCell_(ss, FAIL_PROBE_, isFail_) || irisCell_(ss, 'No documents in the Drive folder yet', isNoDocs_);
  if (c) return { cell: c, how: 'text' };
  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    var sh = sheets[i], head = sh.createTextFinder('COMMENTS BY ADMISSIONS STAFF').findAll()[0]; if (!head) continue;
    var labels = sh.createTextFinder('Other').findAll().filter(function (r) { return r.getRow() > head.getRow() && /^other:?$/i.test(String(r.getValue()).trim()); })
      .sort(function (a, b) { return a.getRow() - b.getRow(); });
    if (!labels.length) continue;
    var lab = labels[0], span = lab.isPartOfMerge() ? lab.getMergedRanges()[0] : lab;
    return { cell: sh.getRange(lab.getRow(), span.getLastColumn() + 1), how: 'label' };
  }
  return null;
}
function rewriteConfirm_(p, t, plan) {
  var skip = notesSkipNote_(plan);
  var f = '<form method="post" action="' + esc_(execUrl_()) + '" target="_top" data-busy="Starting…" data-steps="' + esc_(JSON.stringify([{ t: 'Check the ARC and the documents' }, { t: 'Start writing the notes' }])) + '">';
  REWRITE_FIELDS_.forEach(function (k) { f += '<input type="hidden" name="' + k + '" value="' + esc_(p[k]) + '">'; });
  f += '<input type="hidden" name="seen" value="' + esc_(seenOf_(String(t.cell.getValue()))) + '">';
  f += '<input type="hidden" name="step" value="notes"><input type="hidden" name="token" value="' + esc_(tokenFor_(rewriteCode_(p), 0)) + '"><button type="submit" class="btn">Rewrite notes</button></form>';
  return page_('Rewrite the admissions notes?', factsOf_(p), [items_([
    item_('Documents Iris reads again', plural_(plan.send.length, 'document') + ' in ' + t.folder.getName(), (skip ? skip + ' ' : '') + 'If a new upload in AIMS is missing, press Open in AIMS first to file it.'),
    item_('ARC', t.arc.getName(), 'The notes under Comments by admissions staff, Other, are replaced, including any edits made there. The current text is kept as a note on that cell. Current grade is filled only if it is blank.')])],
    [f, closeRewrite_]);
}
