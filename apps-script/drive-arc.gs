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
 * copied into the case folder's subfolder for its AIMS category (CATEGORY_SUB), named as in AIMS, with "AIMS row <row ID>" in its
 * description so a row is never filed twice (a non-binned file anywhere under the case folder). Nothing is replaced, moved or deleted.
 * All filed and nothing else to report: the page says so, answers the AIMS tab with the row IDs and goes to the folder; otherwise it
 * shows what was filed, what was already there and what was not filed and why.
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
var STEPS = { preview: 1, make: 1, rename: 1, move: 1, selftest: 1, file: 1 };
var GRADES = ['K1', 'K2', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
var FOLDER_URL = 'https://drive.google.com/drive/folders/';
// D106 (Liang, 8 Dec 2026): made inside every case folder; which AIMS document category goes where is in proposals/aims-drive-subfolders.md
var SUBFOLDERS = ["1. Student's Document", "2. Parents' Document", '3. Academic Reports', '4. Others'];
// D107: which subfolder each AIMS Application Folder category goes in (proposals/aims-drive-subfolders.md); any other category: 4. Others
var CATEGORY_SUB = {
  'Birth Certificate': 0, 'Passport': 0, 'Photograph': 0, 'NRIC/ Re-Entry Permit (Permanent Resident only) / FIN card': 0, 'Immunisation Record': 0, 'Medical Report': 0,
  'Relevant medical, psychoeducation, developmental or special education evaluation reports': 0,
  "Father's NRIC/ Re-Entry Permit (Permanent Resident only) / FIN card": 1, "Father's Passport": 1, "Father's Photograph": 1,
  "Mother's NRIC/ Re-Entry Permit (Permanent Resident only) / FIN card": 1, "Mother's Passport": 1, "Mother's Photograph": 1, 'Parent Letter of Consent': 1,
  "Parents' Marriage Certificate / Divorce Certificate & Official Custody Papers": 1,
  'Academic Progress Report': 2, 'Transfer Certificate': 3, 'Others': 3
};
var SANDBOX_ID = '1UAqAD41Nsz9JB_kLiIZPdfcNXi-PLML3'; // Admissions shared drive > Iris test – 1. Applications (D104, made 8 Dec 2026)
// D104: the AIMS sites this web app serves, by host, and the Drive root each may write in. The links go back only to https://<host>.
// Live AIMS is added here with its address: '<live host>': { root: APPLICATIONS_ID, label: '2. Admissions Ops' } (the real root's name in Drive).
var SITES = {
  'isstest.aimsapp.com': { root: SANDBOX_ID, label: 'Iris test – 1. Applications' },
  'iss.aimsapp.com': { root: APPLICATIONS_ID, label: '2. Admissions Ops' } // live AIMS (D104, Liang's card 8 Dec 2026)
};
function siteOf_(host) { return Object.prototype.hasOwnProperty.call(SITES, host) ? SITES[host] : null; }

// ============================== entry points ==============================
function doPost(e) {
  var p = readParams_(e);
  try {
    if (p.step === 'selftest') return tokenOk_(p.token, 'selftest') ? selfTest_() : accessCheck_();
    if (!p.site) { log_(p, 'unknown-site'); return page_('Nothing made', '', [para_('This AIMS site is not set up for Google Drive, so nothing was made. Ask Claude to add it.')], []); }
    if (p.step === 'file') return file_(p);
    return run_(p);
  } catch (err) {
    log_(p, 'unexpected', err);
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
    docs: p_docs_(q), pick: s('pick') === '1', folder: s('folder') === '1', arc: s('arc') === '1',
    aims: siteOf_(s('aims').trim()) ? s('aims').trim() : '', site: siteOf_(s('aims').trim()) }; // D104: the AIMS site, only if listed
}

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
    var row = String(d.row == null ? '' : d.row).trim(); if (!ROW_ID_.test(row) || seen[row]) return; seen[row] = 1;
    var str = function (v) { return v == null ? '' : String(v).replace(/\s+/g, ' ').trim(); };
    out.push({ row: row, subject: str(d.subject), category: str(d.category), name: str(d.name), type: str(d.type), size: Number(d.size) || 0,
      state: DOC_STATES_.hasOwnProperty(d.state) ? d.state : 'unreadable', data: d.state === 'file' && typeof d.data === 'string' ? d.data : '' });
  });
  return out;
}

// Intake ID such as AY26-27-G3 or AY27-28-K2 -> { ay: 'AY 2026-2027', start: 2026, label: 'Grade 3' | 'K2', grade: 3 | null }
function parseIntake_(intake) {
  var m = /^AY(\d{2})-(\d{2})-(?:G(\d{1,2})|(K[12]))$/i.exec(intake);
  if (!m) return null;
  var y1 = 2000 + Number(m[1]), y2 = 2000 + Number(m[2]);
  if (y2 !== y1 + 1) return null;
  if (m[3]) { var g = Number(m[3]); if (g < 1 || g > 12) return null; return { ay: 'AY ' + y1 + '-' + y2, start: y1, label: 'Grade ' + g, grade: g }; }
  return { ay: 'AY ' + y1 + '-' + y2, start: y1, label: m[4].toUpperCase(), grade: null };
}

function parseDob_(dob) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
  if (!m) return null;
  var y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  var t = new Date(Date.UTC(y, mo - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d || y < 1990) return null;
  return { y: y, m: mo, d: d, text: d + ' ' + MONTHS[mo - 1] + ' ' + y };
}

// The iss.edu.sg age chart: Grade N in AY Y-(Y+1) if the child turns N+5 between 1 Sep Y-1 and 31 Aug Y (K1 turns 4, K2 turns 5).
function eligibleGrade_(dob, ayStart) {
  var cohort = dob.m >= 9 ? dob.y : dob.y - 1;
  var i = ayStart - cohort - 5;
  if (i < 0 || i >= GRADES.length) return '';
  return /^K/.test(GRADES[i]) ? GRADES[i] : 'Grade ' + GRADES[i];
}

var bandOf_ = function (grade) { return grade == null ? null : (grade <= 5 ? '1-5' : '6-12'); };
var templateOf_ = function (band) { return band === '1-5' ? TEMPLATE_1_5 : TEMPLATE_6_12; };
var templateName_ = function (band) { return band === '1-5' ? 'Grades 1 to 5' : 'Grades 6 to 12'; };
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

var TOKEN_RE_ = '\\{\\{\\s*(first_name|last_name|full_name|name|student_name|birth_date|grade|eligible_grade|current_grade|admissions_notes|app_id|applicant_id|intake|academic_year)?\\s*\\}\\}';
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
  if (!hits.length) { s.state = it.grade == null ? 'confirmK' : 'confirm'; return s; }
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
  else if (s.gradeChanged && it.grade == null) s.state = 'renameK';
  else if (s.gradeChanged && s.arc && s.arcBand !== s.band) s.state = 'renameNewArc';
  else if (s.gradeChanged && s.arc) s.state = 'rename';
  else if (it.grade != null && (!s.arc || !(s.arcFilled = isFilled_(s.arc)))) s.state = 'arcMissing'; // an unfilled ARC (a fill that stopped) is not "made"
  else if (s.subMissing.length) s.state = 'subMissing'; // D106: folders made before the subfolders existed
  else s.state = 'ready';
  return s;
}

var ACTION_OF = { confirm: 'make', confirmK: 'make', arcMissing: 'make', subMissing: 'make', rename: 'rename', renameNewArc: 'rename', renameK: 'rename', move: 'move' };

// ============================== the run ==============================
// The press matches what Drive holds now: the same state the page showed, or a "make" page whose folder was made before a
// failure (Try again on "Couldn't finish" then makes only the ARC, which that press already asked for).
function pressFits_(p, state) {
  if (ACTION_OF[state] !== p.step) return false;
  return p.seen === state || (p.step === 'make' && ((state === 'arcMissing' && p.seen === 'confirm') || (state === 'subMissing' && (p.seen === 'confirm' || p.seen === 'confirmK'))));
}

// D103: with no folder yet, the press must ask for the folder (the ARC is saved inside it)
function picksFit_(ctx, s) { return s.state !== 'confirm' && s.state !== 'confirmK' ? true : ctx.wantFolder; }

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
  if (it.grade != null && !dob) return nothingMade_(p, 'AIMS has no date of birth for this application, so the ARC can’t be filled. Add it in AIMS, save, then try again.', false);
  // D103: what the press asked for. No pick (a page open from before) means both; the ARC needs the folder when there is none yet.
  var ctx = { p: p, it: it, dob: dob, elig: dob ? eligibleGrade_(dob, it.start) : '', wantFolder: !p.pick || p.folder, wantArc: !p.pick || p.arc };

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
function apply_(ctx, s) {
  var p = ctx.p, it = ctx.it, done = [], folder = s.folder, tpl = null, arc = null;
  var stage = 'template';
  try {
    if (s.state === 'subMissing') { // D106: only the subfolders; the ARC is left exactly as it is
      stage = 'subfolders'; addSubs_(folder, s, p.appId, done);
      return madePage_(ctx, s, folder, it.grade == null ? null : s.arc, done);
    }
    if (it.grade != null && ctx.wantArc && (s.state === 'confirm' || ((!s.arc || s.arcBand !== s.band) && s.state !== 'renameK'))) {
      try { tpl = DriveApp.getFileById(templateOf_(s.band)); } catch (err) { return failed_(ctx, s, done, folder, 'template', err); }
    }
    stage = 'folder';
    if (!folder) {
      folder = s.ayFolder.createFolder(folderNameFor_(p, it));
      remember_('folder:' + p.appId, folder.getId());
      done.push('Folder made');
    } else {
      if (s.state === 'move') { folder.moveTo(s.ayFolder); done.push('Folder moved to ' + it.ay); }
      if (folder.getName() !== s.newFolderName && (s.gradeChanged || s.state === 'move')) { folder.setName(s.newFolderName); done.push('Folder renamed'); }
    }
    ensureDescription_(folder, p);
    if (it.grade == null || !ctx.wantArc) { stage = 'subfolders'; addSubs_(folder, s, p.appId, done); return madePage_(ctx, s, folder, s.state === 'confirm' || s.state === 'arcMissing' ? null : s.arc, done); }

    stage = 'arc';
    if (s.arc && s.arcBand !== s.band) {
      var old = firstLive_(folder.getFoldersByName('Old')) || folder.createFolder('Old');
      s.arc.moveTo(old); done.push('Old ARC moved to "Old"');
      s.arc = null;
    }
    if (!s.arc) {
      arc = tpl.makeCopy(arcNameFor_(p, it), folder); remember_('arc:' + p.appId, arc.getId()); done.push('ARC copied');
      stage = 'fill'; fillArc_(arc, ctx); done.push('ARC filled');
    } else {
      arc = s.arc;
      if (s.state === 'arcMissing') { stage = 'fill'; fillArc_(arc, ctx); done.push('ARC filled'); }
      if (arc.getName() !== s.newArcName && (s.gradeChanged || s.state === 'move')) { arc.setName(s.newArcName); done.push('ARC renamed'); }
    }
    stage = 'subfolders'; addSubs_(folder, s, p.appId, done); // D106: after the ARC, so a subfolder failure never costs the ARC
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
function fillArc_(file, ctx) {
  var p = ctx.p, ss = SpreadsheetApp.openById(file.getId());
  var text = { first_name: p.fullName, full_name: p.fullName, name: p.fullName, student_name: p.fullName, last_name: '', grade: ctx.elig,
    eligible_grade: ctx.elig, birth_date: ctx.dob.text, app_id: p.appId, applicant_id: p.applicantId, intake: p.intake, academic_year: ctx.it.ay };
  var blank = { '': 1, current_grade: 1, admissions_notes: 1 };
  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    var cells = sheets[i].createTextFinder('{{').findAll();
    for (var j = 0; j < cells.length; j++) {
      var r = cells[j];
      if (r.getFormula()) continue;
      var v = String(r.getValue());
      var only = /^\s*\{\{\s*([a-z_]*)\s*\}\}\s*$/i.exec(v);
      if (only && only[1].toLowerCase() === 'birth_date') { r.setValue(p.dob); continue; } // ISO yyyy-mm-dd: Sheets reads it as a date in every locale and time zone
      if (only && blank.hasOwnProperty(only[1].toLowerCase())) { r.clearContent(); continue; }
      var out = v.replace(/\{\{\s*first_name\s*\}\}\s*\{\{\s*last_name\s*\}\}/gi, p.fullName)
        .replace(/\{\{\s*([a-z_]*)\s*\}\}/gi, function (m, k) { k = k.toLowerCase(); return text.hasOwnProperty(k) ? text[k] : ''; });
      if (!out.trim()) r.clearContent(); else r.setValue("'" + out); // the apostrophe keeps = + - @ as text
    }
  }
  SpreadsheetApp.flush();
}

// ============================== pages ==============================
var esc_ = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); };
function para_(t, cls) { return '<p' + (cls ? ' class="' + cls + '"' : '') + '>' + esc_(t) + '</p>'; }
function factsOf_(p, extra) { return [p.fullName, p.appId].concat(extra === undefined ? (p.intake ? [p.intake] : []) : extra).filter(Boolean).join(' · '); }
function item_(label, value, note) {
  return '<div><small>' + esc_(label) + '</small>' + (value ? '<span class="v">' + esc_(value) + '</span>' : '') + (note ? '<span class="note">' + esc_(note) + '</span>' : '') + '</div>';
}
function items_(list) { return '<div class="items">' + list.join('') + '</div>'; }
function fills_(ctx) { return 'Fills name, date of birth (' + ctx.dob.text + ') and age-eligible grade (' + (ctx.elig || 'outside the K1 to Grade 12 chart') + ').'; }

// a form that posts the same five fields back with a step; target _top because the page runs inside Google's frame
// a button's code covers the application, its intake and the AIMS site, so a page shown for one site can't write for another (D104)
function codeFor_(p) { return p.appId + '|' + p.intake + '|' + p.aims; }
function postForm_(p, step, label, primary, busy, seen, extra, id) {
  var url = execUrl_();
  var f = '<form method="post" action="' + esc_(url) + '" target="_top"' + (id ? ' id="' + esc_(id) + '"' : '') + (busy ? ' data-busy="' + esc_(busy) + '"' : '') + '>';
  if (p.ref) f += '<input type="hidden" name="ref" value="' + esc_(p.ref) + '">';
  if (extra) f += extra;
  ['appId', 'applicantId', 'fullName', 'dob', 'intake', 'aims'].forEach(function (k) { f += '<input type="hidden" name="' + k + '" value="' + esc_(p[k]) + '">'; });
  f += '<input type="hidden" name="step" value="' + esc_(step) + '"><input type="hidden" name="token" value="' + esc_(tokenFor_(codeFor_(p), 0)) + '">';
  if (seen) f += '<input type="hidden" name="seen" value="' + esc_(seen) + '">';
  return f + '<button type="submit" class="' + (primary ? 'btn' : 'link') + '">' + esc_(label) + '</button></form>';
}
function tryAgain_(p, primary) { // keeps the choice that was pressed (D103)
  var keep = p.pick ? '<input type="hidden" name="pick" value="1">' + (p.folder ? '<input type="hidden" name="folder" value="1">' : '') + (p.arc ? '<input type="hidden" name="arc" value="1">' : '') : '';
  return postForm_(p, p.step || 'preview', 'Try again', primary, 'Trying again…', p.seen, keep);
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
    'if(d.saved==="saving"){say("Saving in AIMS…");leave();return;}done=true;if(d.saved==="kept"){say("AIMS already holds links for this application, so nothing was changed there.");leave();return;}' +
    'say(d.saved===true?"Saved in AIMS":"Filled in AIMS. Press Save there.");leave();});' +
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

function page_(title, facts, body, actions, script) {
  var html = '<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>' + CSS_ + '</style></head><body><main class="page">' +
    '<div class="brand">ISS Admissions · Drive folder and ARC</div><h1 id="h">' + esc_(title) + '</h1>' + (facts ? '<p class="facts">' + esc_(facts) + '</p>' : '') +
    body.join('') + (actions.length ? '<div class="acts">' + actions.join('') + '</div>' : '') + '<p class="busy" id="busy" hidden></p></main>' +
    '<script>' + PAGE_JS_ + (script || '') + '</script></body></html>';
  return HtmlService.createHtmlOutput(html).setTitle(title + ' · Drive folder and ARC');
}
// while a button's request is on its way: say what is happening and take the buttons away, so nothing is pressed twice
var PAGE_JS_ = 'document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-copy]");if(!b)return;var t=b.getAttribute("data-copy"),m=b.nextElementSibling;' +
  'var ok=function(){if(m)m.textContent="Copied";};var old=function(){try{var a=document.createElement("textarea");a.value=t;a.setAttribute("readonly","");a.style.position="fixed";a.style.opacity="0";document.body.appendChild(a);a.select();var r=document.execCommand("copy");document.body.removeChild(a);if(r)ok();else if(m)m.textContent="Could not copy. Copy the address from Drive instead.";}catch(x){if(m)m.textContent="Could not copy. Copy the address from Drive instead.";}};' +
  'if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(ok,old);}else old();});' +
  'document.addEventListener("submit",function(e){var f=e.target,b=f.getAttribute("data-busy");if(!b)return;' +
  'document.getElementById("h").textContent=b;var a=document.querySelector(".acts");if(a)a.style.display="none";' +
  'var s=document.getElementById("busy");s.textContent="This takes a few seconds. Keep this tab open.";s.hidden=false;});';
var CSS_ = ':root{--maroon:#8B1B3F;--navy:#233746;--charcoal:#262626;--muted:#6b6b6b;--line:#e9e2e5;--tint:#fef0e5;--ortext:#A85602;--ok:#1d6b3a;--bad:#a4262c}' +
  '*{box-sizing:border-box}body{margin:0;font:15px/1.45 Montserrat,"Segoe UI",system-ui,sans-serif;color:var(--charcoal);background:#f3f1f0;padding:32px 16px}' +
  '.page{max-width:600px;margin:0 auto;background:#fff;border:1px solid var(--line);border-radius:10px;padding:28px 32px}' +
  '.brand{font-size:12px;color:var(--muted);margin-bottom:14px}h1{font-size:20px;margin:0 0 6px;color:var(--navy)}p{margin:6px 0 14px}' +
  '.facts{font-size:13px;color:var(--muted);margin:-2px 0 12px}.items{border:1px solid var(--line);border-radius:8px;margin:14px 0}' +
  '.items>div{padding:10px 14px;border-bottom:1px solid var(--line);font-size:14px}.items>div:last-child{border:0}' +
  '.items small{display:block;color:var(--muted);font-size:12px;margin-bottom:2px}.items .v{display:block;overflow-wrap:anywhere}.items .note{display:block;color:var(--muted);font-size:13px}' +
  '.acts{display:flex;flex-wrap:wrap;align-items:center;gap:8px 20px;margin-top:18px}.acts form{margin:0}' +
  '.btn{display:inline-block;background:var(--maroon);color:#fff;border:0;border-radius:6px;padding:10px 18px;font:600 14px inherit;font-family:inherit;text-decoration:none;cursor:pointer}' +
  '.link{background:none;border:0;padding:4px 0;color:var(--maroon);font:600 14px inherit;font-family:inherit;text-decoration:underline;text-underline-offset:2px;cursor:pointer}' +
  '.btn:focus-visible,.link:focus-visible{outline:2px solid var(--maroon);outline-offset:2px}' +
  '.steps{list-style:none;padding:0;margin:10px 0}.steps li{padding:3px 0;font-size:14px}.steps .d{color:var(--ok)}.steps .x{color:var(--bad)}' +
  '.pick{display:flex;gap:12px;align-items:flex-start;padding:10px 14px;border-bottom:1px solid var(--line);font-size:14px;cursor:pointer}.items>.pick:last-child{border:0}' +
  '.pick input{width:18px;height:18px;margin:2px 0 0;flex:none;accent-color:var(--maroon);cursor:pointer}.pick-b{min-width:0}.pick small{display:block;color:var(--muted);font-size:12px;margin-bottom:2px}' +
  '.pick .v{display:block;overflow-wrap:anywhere}.pick .note,.pick .needs{display:block;color:var(--muted);font-size:13px}.pick .needs[hidden]{display:none}.pick.off .v{color:var(--muted)}' +
  '.pickmsg{color:var(--bad);font-size:14px;margin:-4px 0 10px}.lstat{font-size:13px;color:var(--charcoal);margin:8px 0 0}.lstat:empty{display:none}' +
  '.copied{margin-left:8px;color:var(--ok);font-size:13px}.warn{background:var(--tint);color:var(--ortext);padding:10px 14px;border-radius:8px;font-size:14px}.busy{color:var(--muted)}' +
  'h2{font-size:15px;margin:18px 0 4px;color:var(--navy)}details.items summary{padding:10px 14px;cursor:pointer;color:var(--maroon);font-weight:600;font-size:14px}details.items>div{padding:8px 14px;border-top:1px solid var(--line);font-size:14px}';

function previewPage_(ctx, s) {
  var p = ctx.p, it = ctx.it, band = s.band, folderUrl = s.folder ? FOLDER_URL + s.folder.getId() : '';
  var arcItem = function () { return item_('ARC, from the ' + templateName_(band) + ' template', arcNameFor_(p, it), fills_(ctx)); };
  var asIs = s.folder ? openLink_(folderUrl, 'Open folder as it is') : '';
  var subsItem = function () { return s.folder && s.subMissing && s.subMissing.length ? [item_('Add subfolders', s.subMissing.join(', '), 'Nothing in the folder moves.')] : []; };
  switch (s.state) {
    case 'confirm':
      return page_('Generate in Google Drive?', factsOf_(p), [items_([
        pickItem_('folder', 'Folder, in ' + p.site.label + ' › ' + it.ay, folderNameFor_(p, it), (p.applicantId ? 'Description: Applicant ' + p.applicantId + '. ' : '') + subsNote_),
        pickItem_('arc', 'ARC, from the ' + templateName_(band) + ' template', arcNameFor_(p, it), fills_(ctx) + ' Current grade and notes stay blank for you.',
          '<span class="needs" hidden>Needs the folder: the ARC is saved inside it.</span>')]), '<p class="pickmsg" id="pickmsg" role="alert" hidden>Tick the folder to generate.</p>'],
        [postForm_(p, 'make', 'Generate', true, 'Generating…', s.state, '<input type="hidden" name="pick" value="1">', 'gen'), closeLink_], PICK_JS_);
    case 'confirmK':
      return page_('Generate in Google Drive?', factsOf_(p), [items_([
        item_('Folder, in ' + p.site.label + ' › ' + it.ay, folderNameFor_(p, it), (p.applicantId ? 'Description: Applicant ' + p.applicantId + '. ' : '') + subsNote_),
        item_('ARC', '', 'No ARC for K1 and K2.')])],
        [postForm_(p, 'make', 'Generate', true, 'Generating…', s.state), closeLink_]);
    case 'ready':
      var arcUrl = s.arc ? s.arc.getUrl() : '';
      return page_('Opening the folder…', s.folder.getName() + ' · ' + s.oldAy, [linkStatus_(p)],
        [openLink_(folderUrl, 'Open folder', true), arcUrl ? openLink_(arcUrl, 'Open ARC') : ''],
        sendLinks_(p, s.folder, it.grade == null ? null : s.arc, 'try{window.top.location.href=' + JSON.stringify(folderUrl) + '}catch(e){}'));
    case 'arcMissing':
      var list = [];
      if (s.gradeChanged) list.push(item_('Rename folder to', s.newFolderName));
      list.push(s.arc ? item_('Fill the ARC already there', s.arc.getName(), fills_(ctx)) : arcItem());
      list = list.concat(subsItem());
      return page_(s.arc ? 'The folder is here, but its ARC isn’t filled' : 'The folder is here, but the ARC is missing', s.folder.getName() + ' · ' + s.oldAy, [items_(list)],
        [postForm_(p, 'make', 'Generate', true, 'Generating…', s.state), openLink_(folderUrl, 'Open folder'), copyLink_(folderUrl)]);
    case 'subMissing':
      return page_(s.subMissing.length === SUBFOLDERS.length ? 'The folder is here, but its subfolders are missing' : s.subMissing.length === 1 ? 'The folder is here, but a subfolder is missing' : 'The folder is here, but some subfolders are missing', s.folder.getName() + ' · ' + s.oldAy, [items_(subsItem())],
        [postForm_(p, 'make', 'Generate', true, 'Generating…', s.state), openLink_(folderUrl, 'Open folder'), copyLink_(folderUrl)]);
    case 'rename':
      return page_('AIMS now says ' + it.label, factsOf_(p), [para_('The folder and ARC are named ' + s.oldLabel + '. Rename below, or open the folder as it is.'), items_([
        item_('Rename folder to', s.newFolderName), item_('Rename ARC to', s.newArcName, 'Same template; the ARC’s contents are not changed.')].concat(subsItem()))],
        [postForm_(p, 'rename', 'Rename folder and ARC', true, 'Renaming…', s.state), asIs]);
    case 'renameNewArc':
      return page_('AIMS now says ' + it.label, factsOf_(p), [para_('The folder is named ' + s.oldLabel + ' and its ARC uses the ' + templateName_(s.arcBand) + ' template. Rename below, or open the folder as it is.'), items_([
        item_('Rename folder to', s.newFolderName),
        item_('ARC', arcNameFor_(p, it), 'A new ARC from the ' + templateName_(band) + ' template. The old ARC moves to a subfolder "Old", so the folder holds one ARC. ' + fills_(ctx))].concat(subsItem()))],
        [postForm_(p, 'rename', 'Rename and make new ARC', true, 'Renaming and making the new ARC…', s.state), asIs]);
    case 'renameK':
      return page_('AIMS now says ' + it.label, factsOf_(p), [para_('The folder is named ' + s.oldLabel + '. Rename below, or open the folder as it is.'), items_([
        item_('Rename folder to', s.newFolderName), item_('ARC', '', s.arc ? 'The ARC stays as it is. K1 and K2 have no ARC.' : 'No ARC for K1 and K2.')].concat(subsItem()))],
        [postForm_(p, 'rename', 'Rename folder', true, 'Renaming…', s.state), asIs]);
    case 'move':
      var mv = [item_('Move to ' + p.site.label + ' › ' + it.ay + ' and rename', s.newFolderName)];
      if (it.grade == null) mv.push(item_('ARC', '', s.arc ? 'The ARC stays as it is. K1 and K2 have no ARC.' : 'No ARC for K1 and K2.'));
      else if (!s.arc) mv.push(arcItem());
      else if (s.arcBand !== band) mv.push(item_('ARC', arcNameFor_(p, it), 'A new ARC from the ' + templateName_(band) + ' template. The old ARC moves to a subfolder "Old", so the folder holds one ARC. ' + fills_(ctx)));
      else mv.push(item_('Rename ARC to', s.newArcName, 'Same template; the ARC’s contents are not changed.'));
      mv = mv.concat(subsItem());
      return page_('AIMS now says ' + it.ay, factsOf_(p), [para_('The folder is in ' + s.oldAy + '. Move it below, or open it as it is.'), items_(mv)],
        [postForm_(p, 'move', 'Move and rename', true, 'Moving and renaming…', s.state), asIs]);
  }
  throw new Error('unknown state ' + s.state);
}

function madePage_(ctx, s, folder, arc, done) {
  var p = ctx.p, title = s.state === 'confirm' ? (arc ? 'Folder and ARC made' : 'Folder made') : s.state === 'confirmK' ? 'Folder made' : s.state === 'arcMissing' ? (!arc ? 'Folder made' : s.arc ? 'ARC filled' : 'ARC made') : s.state === 'subMissing' ? 'Subfolders added' : 'Done';
  var list = [item_('Folder', folder.getName()), item_('Subfolders', SUBFOLDERS.join(', '))];
  if (arc) list.push(item_('ARC', arc.getName()));
  log_(p, 'ok:' + s.state);
  return page_(title, factsOf_(p, []), [items_(list), s.state === 'confirm' || s.state === 'confirmK' || !done.length ? '' : steps_(done, []), linkStatus_(p)],
    arc ? [openLink_(arc.getUrl(), 'Open ARC', true), openLink_(FOLDER_URL + folder.getId(), 'Open folder'), copyLink_(FOLDER_URL + folder.getId())] : [openLink_(FOLDER_URL + folder.getId(), 'Open folder', true), copyLink_(FOLDER_URL + folder.getId())],
    sendLinks_(p, folder, ctx.it.grade == null ? null : arc, ''));
}

function steps_(done, bad) {
  return '<ul class="steps">' + done.map(function (t) { return '<li class="d">✓ ' + esc_(t) + '</li>'; }).join('') +
    bad.map(function (t) { return '<li class="x">✕ ' + esc_(t) + '</li>'; }).join('') + '</ul>';
}

function kindOf_(err) {
  var m = String(err && err.message || err);
  if (/access denied|do not have permission to access the requested|not have permission to edit|insufficient permission/i.test(m)) return 'denied';
  if (/no item with the given id|not found|do not have permission to access it/i.test(m)) return 'notfound';
  return 'passing';
}

function failed_(ctx, s, done, folder, stage, err) {
  var p = ctx.p, kind = kindOf_(err);
  log_(p, 'failed:' + stage + ':' + kind, err);
  if (kind === 'denied' && (stage === 'folder' || stage === 'arc' || stage === 'fill' || stage === 'subfolders')) {
    var what = s.folder ? 'change folders' : 'add folders';
    return page_(done.length ? 'Couldn’t finish' : 'Nothing made', factsOf_(p), [done.length ? steps_(done, []) : '', para_('Your account can’t ' + what + ' in ' + p.site.label + '. Ask the drive’s manager.')],
      folder ? [openLink_(FOLDER_URL + folder.getId(), 'Open folder'), copyLink_(FOLDER_URL + folder.getId())] : []);
  }
  if (stage === 'template') {
    var tid = templateOf_(s.band);
    return page_('Couldn’t finish', factsOf_(p, []), [steps_(done, ['ARC not copied: your account can’t open the ' + templateName_(s.band) + ' template. Ask its owner to share it with you.']),
      para_(folder ? 'Nothing else was changed.' : 'Nothing was made. Once the template is shared with you, try again.')],
      [openLink_('https://docs.google.com/spreadsheets/d/' + tid + '/edit', 'Open the template', true), tryAgain_(p, false), folder ? openLink_(FOLDER_URL + folder.getId(), 'Open folder') : '', folder ? copyLink_(FOLDER_URL + folder.getId()) : '']);
  }
  var why = kind === 'notfound' ? 'Google couldn’t find a file it had just made, or your account lost access to it. Try again; it makes only what is missing.'
    : 'Google didn’t answer in time. Try again; it makes only what is missing.';
  var bad = stage === 'folder' ? (s.folder ? 'Folder not moved or renamed: ' : 'Folder not made: ') + why
    : stage === 'fill' ? 'ARC not filled: ' + why : stage === 'subfolders' ? 'Subfolders not all made: ' + why : 'ARC not copied: ' + why;
  return page_('Couldn’t finish', factsOf_(p, []), [steps_(done, [bad])],
    [tryAgain_(p, true), folder ? openLink_(FOLDER_URL + folder.getId(), 'Open folder') : '', folder ? copyLink_(FOLDER_URL + folder.getId()) : '']);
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
    para_('This page only works with your ISS account, and that account needs edit access to the Admissions shared drive.')],
    [openLink_(back, 'Switch to your ISS account', true)]);
}

// ============================== D107/D108: file the AIMS Folder documents ==============================
var REASON_ = { nofile: 'AIMS has no file', unreadable: 'Couldn’t read from AIMS', toolarge: 'Too large, file it by hand', left: 'Left for your next press (size limit)' };
var TYPES_ = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', heic: 'image/heic', tif: 'image/tiff', tiff: 'image/tiff',
  doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', txt: 'text/plain' };
var CATEGORY_KEYS_ = (function () { var o = {}; Object.keys(CATEGORY_SUB).forEach(function (k) { o[subKey_(k)] = CATEGORY_SUB[k]; }); return o; })();
function subIndexOf_(category) { var k = subKey_(category); return CATEGORY_KEYS_.hasOwnProperty(k) ? CATEGORY_KEYS_[k] : -1; }
function typeOf_(d) {
  if (d.type && !/octet-stream|^text\/html/i.test(d.type)) return d.type.split(';')[0].trim();
  var m = /\.([A-Za-z0-9]{1,5})$/.exec(d.name || ''); return m && TYPES_[m[1].toLowerCase()] || 'application/octet-stream';
}
var plural_ = function (n, one) { return n + ' ' + one + (n === 1 ? '' : 's'); };
// every row ID in a live file's description anywhere under the case folder (any depth, binned items skipped)
function filedRows_(folder) {
  var rows = {}, stack = [folder], guard = 0;
  while (stack.length && guard++ < 500) {
    var f = stack.pop();
    live_(f.getFiles()).forEach(function (x) { var d = x.getDescription() || ''; var m = d.match(/GIDA[0-9A-Za-z]+/g); if (m) m.forEach(function (r) { rows[r] = 1; }); });
    live_(f.getFolders()).forEach(function (x) { stack.push(x); });
  }
  return rows;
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
    if (!hits.length) { log_(p, 'file:no-folder'); return page_('No folder yet', facts, [para_('There is no folder for ' + p.appId + ' in ' + p.site.label + ', so nothing was filed.'), para_('Generate the folder first in AIMS, then press Open again.')], []); }
    if (hits.length > 1) {
      log_(p, 'file:several-folders');
      return page_('Found ' + hits.length + ' folders for this application', facts, [para_('Nothing was filed.'),
        items_(hits.map(function (h) { return '<div><small>' + esc_(h.parent.getName()) + '</small><a class="link" target="_top" href="' + esc_(FOLDER_URL + h.folder.getId()) + '">' + esc_(h.folder.getName()) + '</a></div>'; })),
        para_('Bin or merge one in Drive, then press again.')], []);
    }
    folder = hits[0].folder; facts += ' · ' + folder.getName();
    var have = filedRows_(folder);
    var cached = recalled_('rows:' + folder.getId()) || '';
    cached.split(',').forEach(function (pair) { // filed in the last 10 minutes (Drive's listing can lag)
      var kv = pair.split(':'); if (kv.length !== 2 || have[kv[0]]) return;
      try { if (!DriveApp.getFileById(kv[1]).isTrashed()) have[kv[0]] = 1; } catch (e) { /* binned or gone */ }
    });
    p.docs.forEach(function (d) {
      if (d.state !== 'file') return;
      if (have[d.row]) { already.push(d); return; }
      var bytes = Utilities.base64Decode(d.data || '');
      if (bytes.length !== d.size) { d.state = 'unreadable'; return; } // cut short on the way: not filed
      var idx = subIndexOf_(d.category); var subName = SUBFOLDERS[idx < 0 ? 3 : idx];
      var sub = subFolder_(folder, subName, p.appId, subsMade);
      var name = (d.name || ('AIMS document ' + d.row)).slice(0, 250);
      var file = sub.createFile(Utilities.newBlob(bytes, typeOf_(d), name));
      try { file.setDescription('AIMS row ' + d.row + ' (filed by Iris from AIMS)'); } catch (err) { try { file.setTrashed(true); } catch (e2) { /* left without a row ID */ } throw err; }
      have[d.row] = 1; cached = (cached ? cached + ',' : '') + d.row + ':' + file.getId(); remember_('rows:' + folder.getId(), cached);
      filed.push({ d: d, sub: subName }); if (idx < 0) fresh.push(d);
    });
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
// D108: the row IDs this post filed or found, to the AIMS tab that posted (its origin only, with its ref); ids only, never names or
// links. With goUrl, the page then asks that tab to move this one to the folder, and tries itself (Google's frame may refuse).
function sendFiled_(p, filed, already, goUrl) {
  if (!p.ref) return goUrl ? 'setTimeout(function(){try{window.top.location.href=' + JSON.stringify(goUrl) + ';}catch(x){}},2000);' : '';
  var M = { type: 'iris-drive-filed', ref: p.ref, appId: p.appId, filed: filed.map(function (x) { return x.d.row; }), already: already.map(function (d) { return d.row; }) };
  var js = '(function(){var O=' + JSON.stringify('https://' + p.aims) + ',M=' + JSON.stringify(M).replace(/</g, '\\u003c') + ';' +
    'var send=function(m){try{var w=window.top.opener;if(w)w.postMessage(m,O);}catch(x){}};send(M);';
  if (goUrl) js += 'setTimeout(function(){send(' + JSON.stringify({ type: 'iris-drive-go', ref: p.ref, folder: goUrl }).replace(/</g, '\\u003c') + ');},1500);' +
    'setTimeout(function(){try{window.top.location.href=' + JSON.stringify(goUrl) + ';}catch(x){}},2000);';
  return js + '})();';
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
  [[TEMPLATE_1_5, 'Grades 1 to 5'], [TEMPLATE_6_12, 'Grades 6 to 12']].forEach(function (t) {
    try { DriveApp.getFileById(t[0]); rows.push(item_('ARC template, ' + t[1], 'Can open it')); } catch (e) { ok = false; rows.push(item_('ARC template, ' + t[1], 'Can’t open it')); }
  });
  var body = [para_('If you came here from AIMS, go back and use Google Drive, Generate, again: Google asked you to sign in, which loses what AIMS sent.'), items_(rows)];
  var acts = [];
  if (ok) {
    body.push(para_('The write test makes a folder "[TEST] Iris write test" in the newest year folder of ' + SITES['isstest.aimsapp.com'].label + ', copies and fills the Grades 1 to 5 template with an invented child, reads it back, then moves both to the bin.'));
    acts.push('<form method="post" action="' + esc_(execUrl_()) + '" target="_top" data-busy="Running the write test…"><input type="hidden" name="step" value="selftest"><input type="hidden" name="token" value="' + esc_(tokenFor_('selftest', 0)) + '"><button class="btn" type="submit">Run the write test</button></form>');
  }
  return page_(ok ? 'Access check: OK' : 'Access check: something is missing', '', body, acts);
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
