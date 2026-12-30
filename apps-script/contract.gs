/**
 * ISS Admissions: Request Contract & Invoice from an AIMS application (decision D128; brief proposals/aims-contract-invoice.md).
 *
 * A third file in the "Iris AIMS" Apps Script project, beside drive-arc.gs and toddle.gs. It uses drive-arc.gs's page_, para_, esc_,
 * item_, items_, tokenFor_, tokenOk_, lockOr_, execUrl_, props_, parseIntake_, parseDob_, eligibleGrade_, longDate_, step_, stepList_,
 * steps_ and MONTHS_LONG. drive-arc.gs's doPost sends step=contract here.
 *
 * The AIMS userscript's "Request Contract & Invoice" (an Approved application) posts what AIMS shows: App ID, name, intake, start
 * date, gender, nationality, resident status, agent, sponsorship, conditions, Letter of Offer template, AIMS's own Student ID, the
 * Parent/ Guardian picked on the application and the family rows of the applicant profile. The first answer only reads the Sheet and
 * shows what will happen, with the Student ID it will get. The press, under one script lock and after reading the Sheet again:
 *   1. stops if the App ID is already in the AIMS ID column (nothing written, no ID used);
 *   2. takes the next ID from the grade's named range (idGroup_1 K1 to G5, idGroup_2 G6 to G8, idGroup_3 G9 to G12): "x26711" with
 *      source 1 gives 126711, and the range becomes "x26712" (the range moves first, so a failure later skips a number, never repeats one);
 *   3. adds the row (AIMS ID as a link to the application, Student ID, name, grade, gender, nationality, pass, start date, "Requested",
 *      offer conditions) and reads it back;
 *   4. makes one Gmail draft to Finance and the Registrar in the signed-in user's mailbox. Never sends.
 * Google may run this as another account than the one Liang expects (several signed in), and that account may have allowed the Sheet
 * but not Gmail. So Gmail's permission is checked before anything is written, and the pages name the mailbox (29 Dec 2026).
 * The test site writes only to a copy of the Sheet and drafts only to the signed-in user (CONTRACT_SITES). Live writes the real Sheet (Liang's card, 14 Dec 2026).
 * Logs carry the App ID and an outcome only, never a name, e-mail or Sheet value.
 */
var CONTRACT_SITES = {
  'isstest.aimsapp.com': { sheet: '1jnidUFm2RzGagOZ7N3CY3k2G28Dqvh15dMbUf4dg-XY', test: true, label: 'the test copy of New Student Enrollment' },
  // Live AIMS: the real Sheet and drafts to Finance and the Registrar, on Liang's card (D128, 14 Dec 2026)
  'iss.aimsapp.com': { sheet: '1g6OUEia7W6B2SCIk3zdzYBaIY3OjIAbFDZsvtefko1k', test: false, label: 'New Student Enrollment' }
};
var CONTRACT_TAB = 'New Student Enrollment';
var CONTRACT_TO = ['yapphekling@iss.edu.sg', 'registrar@iss.edu.sg'];
var CONTRACT_CC = ['meiso@iss.edu.sg', 'admissions@iss.edu.sg'];
var ID_GROUPS = [{ name: 'idGroup_1', from: -1, to: 5, label: 'K1 to Grade 5' }, { name: 'idGroup_2', from: 6, to: 8, label: 'Grades 6 to 8' }, { name: 'idGroup_3', from: 9, to: 12, label: 'Grades 9 to 12' }];
var CONTRACT_COLS = { source: 'Application Source', aims: 'AIMS ID', sid: 'Student ID', name: 'Student Name', grade: 'Grade', gender: 'Gender', nation: 'Nationality',
  pass: 'Pass Type', start: 'Commencement Date', contract: 'Contract', conds: 'Offer conditions' };
// ISS terms (iss.edu.sg "Major Dates for 2026 2027"). A start date in a holiday belongs to the next term. Add each new year here.
var TERMS_ = [
  { ay: 2026, t: [['2026-08-03', '2026-10-01'], ['2026-10-12', '2026-12-11'], ['2027-01-07', '2027-03-19'], ['2027-04-05', '2027-06-10']] }
];
var FEES_LINE_RE_ = /^payment of all applicable fees\.?$/i;
var CONTRACT_BRAND_ = 'Contract and invoice';

function contractSite_(host) { return Object.prototype.hasOwnProperty.call(CONTRACT_SITES, host) ? CONTRACT_SITES[host] : null; }

// ============================== the request ==============================
function contractParams_(e) {
  var q = (e && e.parameter) || {};
  var s = function (k, max) { return q[k] == null ? '' : String(q[k]).replace(/\s+/g, ' ').trim().slice(0, max || 120); };
  var lines = function (k, max) { return q[k] == null ? '' : String(q[k]).replace(/\r\n?/g, '\n').split('\n').map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean).join('\n').slice(0, max || 600); };
  var iso = function (v) { return /^\d{4}-\d{2}-\d{2}$/.test(v) && parseDob_(v, 1900) ? v : ''; };
  var mail = function (v) { v = String(v || '').trim().toLowerCase(); return /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/.test(v) ? v : ''; };
  var host = s('aims');
  var fam = []; try { var raw = JSON.parse(String(q.family || '[]')); if (Array.isArray(raw)) fam = raw.slice(0, 8); } catch (x) { fam = []; }
  fam = fam.filter(function (r) { return r && typeof r === 'object'; }).map(function (r) {
    var t = function (v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n || 80); };
    return { name: t(r.name), rel: t(r.rel, 40), mobile: t(r.mobile, 40), tel: t(r.tel, 40), email: mail(r.email), email2: mail(r.email2), urid: /^URID\d{3,12}$/i.test(t(r.urid)) ? t(r.urid).toUpperCase() : '', guar: /^(y|true)/i.test(t(r.guar, 5)) };
  }).filter(function (r) { return r.name; });
  var src = s('source', 2);
  return {
    step: 'contract', host: host, aims: contractSite_(host) ? host : '', site: contractSite_(host),
    appId: /^APP\d{3,12}$/i.test(s('appId')) ? s('appId').toUpperCase() : '',
    urid: /^URID\d{3,12}$/i.test(s('urid')) ? s('urid').toUpperCase() : '',
    fullName: s('fullName'), intake: s('intake').toUpperCase(), startDate: iso(s('startDate')), dob: iso(s('dob')),
    gender: s('gender', 20), nationality: s('nationality', 80), residentStatus: s('residentStatus', 60), agent: s('agent', 80),
    sponsor: s('sponsor', 40), media: s('media', 60), approval: s('approval', 40), conditions: lines('conditions', 1000), template: s('template', 120),
    aimsSid: /^\d{4,10}$/.test(s('aimsSid')) ? s('aimsSid') : '', parentUrid: /^URID\d{3,12}$/i.test(s('parentUrid')) ? s('parentUrid').toUpperCase() : '',
    parentName: s('parentName', 80), priEmail: mail(s('priEmail', 200)), priTel: s('priTel', 40), address: lines('address', 300), family: fam, familyRaw: JSON.stringify(fam),
    source: /^[1-9]$/.test(src) ? Number(src) : 0, mail: s('mail', 2) === '1', nameOk: s('nameok', 2) === '1',
    rebates: s('rebates', 2000), rebatesCut: q.rebatesCut === '1' || q.rebates != null && String(q.rebates).replace(/\s+/g, ' ').trim().length > 2000, token: s('token', 80), ref: /^[A-Za-z0-9_-]{16,64}$/.test(s('ref', 80)) ? s('ref', 80) : ''
  };
}
function contractCode_(p) { return 'contract|' + p.appId + '|' + p.aims; }
function mailCode_(p) { return 'contractmail|' + p.appId + '|' + p.aims; }
function clog_(p, what, err) { console.log('contract ' + (p.appId || '-') + ' ' + what + (err ? ' (' + (err.kind || err.name || 'Error') + ')' : '')); }
function contractErr_(kind) { var e = new Error('contract ' + kind); e.kind = kind; return e; }

// ============================== Gmail permission ==============================
var GMAIL_SCOPE_ = 'https://mail.google.com/'; // what GmailApp.createDraft needs
// { url } when the account running this has not allowed Gmail; null when it has, or when Google can't say (the press then goes on)
function gmailMissing_(p) {
  try {
    var a = ScriptApp.getAuthorizationInfo(ScriptApp.AuthMode.FULL, [GMAIL_SCOPE_]);
    if (a.getAuthorizationStatus() !== ScriptApp.AuthorizationStatus.REQUIRED) return null;
    var u = String(a.getAuthorizationUrl() || ''); // Google's link names no account, so with several signed in it opens as the wrong one ("Page not found"): choose the account first
    return { url: /^https:\/\//.test(u) ? 'https://accounts.google.com/AccountChooser?continue=' + encodeURIComponent(u) : '' };
  } catch (x) { clog_(p, 'gmail-check-failed', x); return null; }
}
// Why Gmail refused a draft: 'permission' (another try can't help), 'nouser' or 'other' with Google's words, any address taken out
function refusal_(err) {
  var m = String(err && err.message || '');
  if (err && err.kind === 'nouser') return { kind: 'nouser', text: 'Iris couldn’t tell who is signed in.' };
  if (/permission|authori[sz]/i.test(m)) return { kind: 'permission', text: 'This Google account hasn’t allowed Iris to use Gmail.' };
  m = m.replace(/[^\s@<>]+@[^\s@<>]+/g, '(an address)').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 120);
  return { kind: 'other', text: m ? 'Google said: “' + m + '”' : 'Google gave no reason.' };
}
function mailbox_(user) { return user ? user + '’s Gmail' : 'the Gmail of the Google account running this page'; }

// ============================== facts from AIMS, in the Sheet's words ==============================
// Grade: from the intake only (one grade feeds the Sheet, the subject and the e-mail). K1 = -1, K2 = 0.
function contractGrade_(intake) {
  var it = parseIntake_(intake); if (!it) return null;
  var n = it.grade != null ? it.grade : (it.label === 'K1' ? -1 : 0);
  return { n: n, cell: n > 0 ? 'G' + n : it.label, words: n > 0 ? 'Grade ' + n : it.label, ay: it.start + '-' + String(it.start + 1).slice(2), ayStart: it.start };
}
function groupFor_(n) { for (var i = 0; i < ID_GROUPS.length; i++) if (n >= ID_GROUPS[i].from && n <= ID_GROUPS[i].to) return ID_GROUPS[i]; return null; }
function genderCell_(g) { g = String(g || '').toLowerCase(); return /^m(ale)?$/.test(g) ? 'M' : (/^f(emale)?$/.test(g) ? 'F' : ''); }
var titleCase_ = function (s) { return String(s || '').toLowerCase().replace(/(^|[\s\-(’'])([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); }); };
// AIMS's Nationality list holds country names in capitals; the Sheet holds nationalities ("Japanese").
var DEMONYMS_ = {
  'AFGHANISTAN': 'Afghan', 'ARGENTINA': 'Argentinian', 'AUSTRALIA': 'Australian', 'AUSTRIA': 'Austrian', 'BANGLADESH': 'Bangladeshi', 'BELGIUM': 'Belgian',
  'BRAZIL': 'Brazilian', 'BRUNEI DARUSSALAM': 'Bruneian', 'BRUNEI': 'Bruneian', 'CAMBODIA': 'Cambodian', 'CANADA': 'Canadian', 'CHILE': 'Chilean', 'CHINA': 'Chinese',
  'COLOMBIA': 'Colombian', 'CZECH REPUBLIC': 'Czech', 'DENMARK': 'Danish', 'EGYPT': 'Egyptian', 'FINLAND': 'Finnish', 'FRANCE': 'French', 'GERMANY': 'German',
  'GREECE': 'Greek', 'HONG KONG': 'Hong Konger', 'HUNGARY': 'Hungarian', 'INDIA': 'Indian', 'INDONESIA': 'Indonesian', 'IRAN': 'Iranian', 'IRELAND': 'Irish',
  'ISRAEL': 'Israeli', 'ITALY': 'Italian', 'JAPAN': 'Japanese', 'KAZAKHSTAN': 'Kazakh', 'KENYA': 'Kenyan', 'LAOS': 'Lao', 'MACAU': 'Macanese', 'MALAYSIA': 'Malaysian',
  'MEXICO': 'Mexican', 'MONGOLIA': 'Mongolian', 'MYANMAR': 'Myanmar', 'NEPAL': 'Nepalese', 'NETHERLANDS': 'Dutch', 'NEW ZEALAND': 'New Zealander', 'NIGERIA': 'Nigerian',
  'NORWAY': 'Norwegian', 'PAKISTAN': 'Pakistani', 'PHILIPPINES': 'Filipino', 'POLAND': 'Polish', 'PORTUGAL': 'Portuguese', 'QATAR': 'Qatari', 'RUSSIA': 'Russian',
  'RUSSIAN FEDERATION': 'Russian', 'SAUDI ARABIA': 'Saudi', 'SINGAPORE': 'Singaporean', 'SOUTH AFRICA': 'South African', 'SPAIN': 'Spanish', 'SRI LANKA': 'Sri Lankan',
  'SWEDEN': 'Swedish', 'SWITZERLAND': 'Swiss', 'TAIWAN': 'Taiwanese', 'THAILAND': 'Thai', 'TURKEY': 'Turkish', 'UKRAINE': 'Ukrainian', 'UNITED ARAB EMIRATES': 'Emirati',
  'UNITED STATES OF AMERICA': 'American', 'VIETNAM': 'Vietnamese', 'VIET NAM': 'Vietnamese', 'REPUBLIC OF KOREA': 'South Korean', 'KOREA': 'South Korean'
};
function nationalityCell_(country) {
  var c = String(country || '').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim().toUpperCase(); if (!c || c === 'NA') return '';
  if (/^UNITED KINGDOM/.test(c)) return 'British';
  if (/DEMOCRATIC PEOPLE'S REPUBLIC OF KOREA/.test(c)) return 'North Korean';
  return DEMONYMS_.hasOwnProperty(c) ? DEMONYMS_[c] : titleCase_(c);
}
// Resident Status -> the Sheet's Pass Type and the e-mail's sentence
function passOf_(rs) {
  var r = String(rs || '').replace(/[‘’]/g, "'").toUpperCase().trim();
  if (/^STUDENT'?S PASS/.test(r)) return { cell: 'STP', line: 'on <b>Student Pass</b>', text: 'Student Pass' };
  if (/^DEPENDENT'?S PASS|^DEPENDANT'?S PASS/.test(r)) return { cell: 'DP', line: 'on <b>Dependant Pass</b>', text: 'Dependant Pass' };
  if (/^DIPLOMATIC/.test(r)) return { cell: 'Dip Pass', line: 'on <b>Diplomatic Pass</b>', text: 'Diplomatic Pass' };
  if (/^SINGAPORE PR/.test(r)) return { cell: 'Singapore PR', line: 'a <b>Singapore PR</b>', text: 'Singapore PR' };
  if (/^SINGAPOREAN/.test(r)) return { cell: 'Singapore Citizen', line: 'a <b>Singapore Citizen</b>', text: 'Singapore Citizen' };
  if (/^LONG TERM VISIT/.test(r)) return { cell: 'LTVP', line: 'on <b>Long Term Visit Pass</b>', text: 'Long Term Visit Pass' };
  if (!r || r === 'NA' || r === 'OTHERS') return { cell: '', line: '', text: '' };
  var t = titleCase_(r); return { cell: t, line: 'on <b>' + esc_(t) + '</b>', text: t };
}
function termOf_(iso) {
  for (var i = 0; i < TERMS_.length; i++) {
    var t = TERMS_[i].t; if (iso < TERMS_[i].ay + '-07-01' || iso > t[3][1]) continue; // a July start belongs to Term 1
    for (var k = 0; k < 4; k++) if (iso <= t[k][1]) return { ay: TERMS_[i].ay, term: k + 1, sem: k < 2 ? 1 : 2 };
  }
  return null;
}
function conditionsOf_(text) { return String(text || '').split('\n').map(function (l) { return l.replace(/^\s*\d+[.)]\s*/, '').trim(); }).filter(function (l) { return l && !FEES_LINE_RE_.test(l); }); }
// Application source: the Sheet's own list ("1 = Direct (e.g., email)"), preset from AIMS: an agent -> Agent, Company-Sponsored -> Corporate
function presetSource_(p, list) {
  var find = function (re) { for (var i = 0; i < list.length; i++) if (re.test(list[i].label)) return list[i].n; return 0; };
  if (p.agent || /recruitment agent/i.test(p.media)) return find(/agent/i) || 2;
  if (/company/i.test(p.sponsor)) return find(/corporate|company/i) || 4;
  return find(/direct/i) || 1;
}
function sourceLabel_(list, n) { for (var i = 0; i < list.length; i++) if (list[i].n === n) return list[i].label; return ''; }
function sourceCell_(p, list, n) {
  var lab = sourceLabel_(list, n);
  if (/agent/i.test(lab)) return p.agent && !/name not shown/i.test(p.agent) ? p.agent : 'Agent';
  if (/direct/i.test(lab)) return 'none';
  return lab.replace(/\s*\(.*\)\s*$/, '');
}
function signerOf_(p) {
  var f = p.family, i;
  if (p.parentUrid) for (i = 0; i < f.length; i++) if (f[i].urid === p.parentUrid) return f[i];
  if (p.parentName) for (i = 0; i < f.length; i++) if (f[i].name.toLowerCase() === p.parentName.toLowerCase()) return f[i];
  return p.parentName ? { name: p.parentName, rel: 'Parent/ Guardian', email: p.priEmail, mobile: p.priTel, urid: p.parentUrid } : null;
}
var PARENT_REL_RE_ = /mother|father|parent|guardian|step|grand|aunt|uncle|relative/i;
function parentsOf_(p) { return p.family.filter(function (r) { return !r.rel || PARENT_REL_RE_.test(r.rel); }); }

// ============================== the Sheet ==============================
function openSheet_(site) {
  var ss = SpreadsheetApp.openById(site.sheet);
  var sh = ss.getSheetByName(CONTRACT_TAB);
  if (!sh) { var r = ss.getRangeByName('idGroup_1'); sh = r ? r.getSheet() : null; }
  if (!sh) throw contractErr_('notab');
  return { ss: ss, sh: sh };
}
// Everything the page and the press need, read fresh each time
function sheetState_(site, p) {
  var o = openSheet_(site), sh = o.sh, ss = o.ss;
  var lastRow = sh.getLastRow(), lastCol = Math.max(sh.getLastColumn(), 17);
  var top = sh.getRange(1, 1, Math.min(lastRow, 60) || 1, lastCol).getDisplayValues(), hdr = -1, cols = {};
  for (var r = 0; r < top.length && hdr < 0; r++) {
    var row = top[r].map(function (v) { return String(v).trim(); });
    if (row.indexOf(CONTRACT_COLS.aims) >= 0 && row.indexOf(CONTRACT_COLS.sid) >= 0) { hdr = r + 1; Object.keys(CONTRACT_COLS).forEach(function (k) { cols[k] = row.indexOf(CONTRACT_COLS[k]) + 1; }); }
  }
  if (hdr < 0 || !cols.aims || !cols.sid || !cols.name) throw contractErr_('noheader');
  var data = lastRow > hdr ? sh.getRange(hdr + 1, 1, lastRow - hdr, lastCol).getDisplayValues() : [];
  var dup = null, last = 0, sids = {}, same = null, want = normName_(p.fullName);
  for (var i = 0; i < data.length; i++) {
    var aims = String(data[i][cols.aims - 1]).trim().toUpperCase(), sid = String(data[i][cols.sid - 1]).trim(), nm = String(data[i][cols.name - 1]).trim();
    if (aims || sid || nm) last = i + 1;
    if (sid) sids[sid.replace(/[^\d]/g, '')] = hdr + 1 + i;
    if (!dup && p.appId && aims === p.appId) dup = { row: hdr + 1 + i, sid: sid, name: nm };
    // a row typed by hand (no AIMS ID) for the same student: the press asks before giving a second ID (review finding 3)
    if (!same && !aims && want && normName_(nm) === want) same = { row: hdr + 1 + i, sid: sid, name: nm };
  }
  var list = [];
  var srcRange = ss.getRangeByName('applicationSource');
  if (srcRange) srcRange.getDisplayValues().forEach(function (rw) { rw.forEach(function (v) { var m = /^\s*(\d)\s*=\s*(.+?)\s*$/.exec(String(v)); if (m) list.push({ n: Number(m[1]), label: m[2] }); }); });
  return { ss: ss, sh: sh, hdr: hdr, cols: cols, dup: dup, same: same, sids: sids, next: hdr + 1 + last, list: list, lastCol: lastCol };
}
function normName_(n) { return String(n || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean).sort().join(' '); }
// A text cell never starts a formula: AIMS values are typed by families and agents (review finding 4)
function safeText_(v) { return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v; }
function startDate_(ss, iso) {
  try { return Utilities.parseDate(iso, ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd'); } catch (x) { var d = parseDob_(iso, 2000); return new Date(d.y, d.m - 1, d.d); }
}
function groupNow_(ss, group) {
  var r = ss.getRangeByName(group.name); if (!r) return { why: 'norange' };
  var cell = r.getCell(1, 1), v = String(cell.getDisplayValue()).trim(), m = /^x(\d{3,8})$/i.exec(v);
  if (!m) return { why: 'badrange', raw: v, cell: cell };
  return { cell: cell, raw: v, digits: m[1], next: 'x' + String(Number(m[1]) + 1).padStart(m[1].length, '0') };
}
function rowUrl_(site, st, row) { return 'https://docs.google.com/spreadsheets/d/' + site.sheet + '/edit#gid=' + st.sh.getSheetId() + '&range=A' + row + ':Q' + row; }
function aimsUrl_(p) { return 'https://' + p.aims + '/aimsweb/admin/custom/ISS/app/frmAppACA.aspx?strID=' + encodeURIComponent(p.appId); }

// ============================== the e-mail ==============================
var M_ = { font: "-apple-system,'Segoe UI',Helvetica,Arial,sans-serif", ink: '#1c2024', muted: '#60646c', accent: '#a3264f', line: '#e0e0e5', panel: '#f6f7f9' };
function mKv_(rows) {
  return '<table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="' + M_.panel + '" style="background-color:' + M_.panel + ';border-radius:8px;font-family:' + M_.font + ';font-size:15px;line-height:22px">' +
    rows.map(function (r, i) { var pt = i ? 6 : 14, pb = i === rows.length - 1 ? 14 : 6;
      return '<tr><td width="176" style="width:176px;padding:' + pt + 'px 20px ' + pb + 'px 16px;color:' + M_.muted + ';vertical-align:top">' + esc_(r[0]) + '</td><td style="padding:' + pt + 'px 16px ' + pb + 'px 0;color:' + M_.ink + (r[2] ? ';font-weight:600' : '') + '">' + r[1] + '</td></tr>'; }).join('') + '</table>';
}
function mH2_(t) { return '<h2 style="margin:24px 0 8px 0;font-family:' + M_.font + ';font-size:18px;line-height:24px;font-weight:700;color:' + M_.accent + '">' + esc_(t) + '</h2>'; }
function mP_(html) { return '<p style="margin:0 0 12px 0;font-family:' + M_.font + ';font-size:15px;line-height:23px;color:' + M_.ink + '">' + html + '</p>'; }
function mList_(items) { return '<ul style="margin:0 0 12px 0;padding-left:22px;font-family:' + M_.font + ';font-size:15px;line-height:23px;color:' + M_.ink + '">' + items.map(function (t) { return '<li style="margin:0 0 4px 0">' + t + '</li>'; }).join('') + '</ul>'; }
var SIGNATURE_ = '<table cellpadding="0" cellspacing="0" border="0" style="font-family:Montserrat,Arial,sans-serif;border-collapse:collapse;margin-top:8px"><tr>' +
  '<td style="vertical-align:bottom;padding-right:16px"><img src="https://www.iss.edu.sg/wp-content/uploads/2026/08/email-signature_iss45.png" width="110" height="154" alt="ISS International School, 45 years" style="display:block;border:0"></td>' +
  '<td style="vertical-align:bottom;padding-left:16px"><table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse">' +
  '<tr><td style="font-size:15px;font-weight:600;color:#073763;line-height:1.35">Liang Yin HUANG</td></tr>' +
  '<tr><td style="font-size:13px;color:#073763;line-height:1.5">Assistant Manager, Marcom &amp; Admissions</td></tr>' +
  '<tr><td height="8" style="height:8px;line-height:8px;font-size:1px">&nbsp;</td></tr>' +
  '<tr><td style="font-size:13px;color:#073763;line-height:1.5">+65 6475 4188 | +65 6939 6122</td></tr>' +
  '<tr><td style="font-size:13px;color:#073763;line-height:1.5">21 Preston Road, Singapore 109355</td></tr>' +
  '<tr><td height="8" style="height:8px;line-height:8px;font-size:1px">&nbsp;</td></tr>' +
  '<tr><td style="font-size:13px;font-weight:700;font-style:italic;color:#8c1c40">Educating to Make a Difference</td></tr></table></td></tr></table>';
var SIGNER_EMAIL_ = 'liangyinh@iss.edu.sg';
// c: { p, sid, grade, pass, term, conds, signer, parents, bill (fees to bill), reb (Rebates lines, D131), test, user }
// D128 revision A (Liang, 14 Dec 2026: "what is student info, what is contractual info, and what is billable info"): one short ask, then
// three sections in ONE pattern (heading + grey label/value panel): Student, Contract, Billing. Each fact appears once; lists sit inside
// the panel as one line per item, the same in every section.
function contractMail_(c) {
  var p = c.p, g = c.grade, sd = p.startDate ? parseDob_(p.startDate, 2000) : null;
  var subject = 'Student Contract and Invoice - ' + p.fullName + ' (' + g.words + ')';
  var a = function (href, text) { return '<a href="' + esc_(href) + '" style="color:' + M_.accent + '">' + esc_(text) + '</a>'; };
  var lines = function (arr) { return arr.length ? arr.join('<br>') : '<span style="color:' + M_.muted + '">None</span>'; };
  var termTxt = 'Academic Year ' + g.ay + (c.term ? ', ' + (c.term.sem === 1 ? '1st' : '2nd') + ' Semester, Term ' + c.term.term : '');
  var start = sd ? sd.text + '<br><span style="color:' + M_.muted + '">' + esc_(termTxt) + '</span>' : 'Not in AIMS<br><span style="color:' + M_.muted + '">' + esc_(termTxt) + '</span>';
  var bill = c.bill || []; // D131: fees only; rebates and waivers sit in their own row
  var sg = c.signer;
  var person = function (r, withRel) {
    var bits = [esc_(r.name) + (withRel && r.rel ? ' (' + esc_(r.rel) + ')' : '')];
    if (r.mobile || r.tel) bits.push(esc_(r.mobile || r.tel));
    [r.email, r.email2].filter(Boolean).forEach(function (e) { bits.push(a('mailto:' + e, e)); });
    return bits.join('<br>');
  };
  var others = (c.parents.length ? c.parents : []).filter(function (r) { return !sg || r.name !== sg.name; });
  var signerCell = sg ? person(sg, true) + (sg.email ? '' : '<br><b>No e-mail in AIMS.</b> Add it before sending.') : '<b>No Parent/ Guardian in AIMS.</b> Add one before sending.';
  var sections = [
    ['Student', [['Name as per passport', esc_(p.fullName), true], ['Student ID', esc_(c.sid), true], ['AIMS ID', a(aimsUrl_(p), p.appId)], ['Grade', esc_(g.words)],
      ['Start date', start], ['Pass', c.pass.text ? esc_(c.pass.text) : 'Not stated in AIMS']]],
    ['Contract', [['Signed by (signer)', signerCell], ['Other parents', lines(others.map(function (r) { return person(r, true); }))], ['Offer conditions', lines(c.conds.map(esc_))]]],
    ['Billing', [['To bill', lines(bill.map(esc_))], ['Rebates', lines((c.reb || []).map(esc_))], ['Send invoices to', sg && sg.email ? esc_(sg.name) + ' (signer)<br>' + a('mailto:' + sg.email, sg.email) : 'The signer, once AIMS has an e-mail'],
      ['Billing address', p.address ? esc_(p.address).replace(/\n/g, '<br>') : 'Not in AIMS']]]
  ];
  var html = '<div lang="en-GB" style="background-color:#f3f4f6;padding:20px 8px"><table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:640px;margin:0 auto"><tr><td bgcolor="#ffffff" style="background-color:#ffffff;border-radius:12px;padding:24px 28px">' +
    '<p style="margin:0 0 6px 0;font-family:' + M_.font + ';font-size:14px;line-height:20px;font-weight:600;color:' + M_.accent + '">Student Contract and Invoice</p>' +
    '<h1 style="margin:0 0 16px 0;font-family:' + M_.font + ';font-size:24px;line-height:30px;font-weight:700;color:' + M_.ink + '">' + esc_(p.fullName) + '</h1>' +
    mP_('Dear Team,') + mP_('Please prepare the student contract and invoices for ' + esc_(p.fullName) + '. The details from AIMS are below.') +
    sections.map(function (sec) { return mH2_(sec[0]) + mKv_(sec[1]); }).join('') +
    '<p style="margin:20px 0 12px 0;font-family:' + M_.font + ';font-size:15px;line-height:23px;color:' + M_.ink + '">Please let me know if you have any questions.</p>' +
    mP_('Best regards,') + (c.user === SIGNER_EMAIL_ ? SIGNATURE_ : '') +
    '</td></tr></table></div>';
  var plain = function (v) { return String(v).replace(/<br>/g, '; ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'"); };
  var text = 'Dear Team,\n\nPlease prepare the student contract and invoices for ' + p.fullName + '. The details from AIMS are below.\n' +
    sections.map(function (sec) { return '\n' + sec[0].toUpperCase() + '\n' + sec[1].map(function (r) { return r[0] + ': ' + plain(r[1]); }).join('\n'); }).join('\n') +
    '\n\nPlease let me know if you have any questions.\n\nBest regards,';
  return { subject: (c.test ? '[TEST] ' : '') + subject, html: html, text: text, to: c.test ? c.user : CONTRACT_TO.join(','), cc: c.test ? '' : CONTRACT_CC.join(',') };
}
// ============================== D131: approved rebates (proposals/aims-rebates.md, Revision B) ==============================
// Rebates are fee components; the pre-approved table's columns are templates that tick them (Sheet 1ifsezhfMtsETXefDwgmKbqYnPZdTFACGiLsayL1WluE,
// updated 21 Sep 2026, copied here: a new table is a new release). The userscript saves "<Template>: <Fee> <value>, …" in the
// application's Other 3 (REB_CATS there must match these names). Values: rebate (billed, then credited), waived, n% off, first-year rebate.
var REBATE_SOURCE_ = 'Pre-approved Rebate Table';
var REBATE_FEES_ = ['Placement Test Fee', 'Enrolment Fee', 'Development Fee', 'EAL Fee', 'Tuition Fee'];
var REBATE_VALUES_ = { 'Placement Test Fee': ['rebate', 'waived'], 'Enrolment Fee': ['rebate', 'waived'], 'Development Fee': ['20% off'], 'EAL Fee': ['first-year rebate'], 'Tuition Fee': ['6% off', '10% off', '20% off'] };
var REBATE_TABLE_ = { // template -> { fee: value } (No / NA cells left out)
  'K1/K2 (Direct)':              { 'Enrolment Fee': 'rebate', 'Tuition Fee': '10% off' },
  'Chinese (Direct)':            { 'Enrolment Fee': 'rebate' },
  'Non-Chinese (Direct)':        { 'Placement Test Fee': 'rebate', 'Enrolment Fee': 'rebate' },
  'All Agents':                  { 'Enrolment Fee': 'rebate', 'Tuition Fee': '10% off' },
  'Japanese':                    { 'Placement Test Fee': 'rebate', 'Enrolment Fee': 'rebate', 'EAL Fee': 'first-year rebate' },
  'Open House':                  { 'Enrolment Fee': 'rebate' },
  'Embassy':                     { 'Placement Test Fee': 'waived', 'Enrolment Fee': 'waived', 'Development Fee': '20% off', 'Tuition Fee': '20% off' },
  'Alumni':                      { 'Enrolment Fee': 'rebate', 'Tuition Fee': '10% off' },
  'Educator Grant (Uni & Poly)': { 'Enrolment Fee': 'rebate', 'Tuition Fee': '6% off' }
};
var REBATE_NONE_ = 'No table category';
var AGENT_TUITION_UNTIL_ = '2026-08-31';
function longDateIso_(iso) { var d = parseDob_(iso, 2000); return d ? d.d + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.m - 1] + ' ' + d.y : iso; } // "#": the agent 10% needs the whole year paid by this day (Singapore time, inclusive)
// "<Fee> <value>, <Fee> <value>" or "none" -> { fee: value }; null when any piece is not a known fee and value
function rebateComps_(list) {
  var out = {}; if (/^none$/i.test(list)) return out;
  var ok = true;
  String(list).split(',').map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (piece) {
    var fee = REBATE_FEES_.filter(function (f) { return piece.toLowerCase().indexOf(f.toLowerCase() + ' ') === 0; })[0];
    var v = fee ? piece.slice(fee.length + 1).trim().toLowerCase() : '';
    if (fee && REBATE_VALUES_[fee].indexOf(v) >= 0) out[fee] = v; else ok = false;
  });
  return ok ? out : null;
}
function sameComps_(a, b) { return REBATE_FEES_.every(function (f) { return (a[f] || '') === (b[f] || ''); }); }
// Other 3's text -> { cat, comps, fam, ref, other[], kept[] }. A bare template name means its components. Unknown parts are kept as written.
function rebatesOf_(text) {
  var r = { cat: '', comps: {}, fam: '', ref: null, other: [], kept: [] };
  var isCat = function (x) { return REBATE_TABLE_.hasOwnProperty(x) || x === REBATE_NONE_; };
  String(text || '').split(';').map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).filter(Boolean).forEach(function (part) {
    var m, i = part.indexOf(':'), head = i > 0 ? part.slice(0, i).trim() : part;
    if (!r.cat && isCat(head)) {
      var comps = i > 0 ? rebateComps_(part.slice(i + 1).trim()) : (REBATE_TABLE_[head] ? JSON.parse(JSON.stringify(REBATE_TABLE_[head])) : {});
      if (comps) { r.cat = head; r.comps = comps; return; }
    }
    if (!r.fam && (m = /^Family Fee: (2nd child|3rd child onwards)$/i.exec(part))) { r.fam = m[1].toLowerCase(); return; }
    if (!r.ref && (m = /^Refer a Friend: (.+?)(?: \((\d{4,10})\))?$/i.exec(part))) { r.ref = { kind: 'friend', name: m[1], sid: m[2] || '' }; return; }
    if (!r.ref && (m = /^Alumni Referral: (.+)$/i.exec(part))) { r.ref = { kind: 'alumni', name: m[1] }; return; }
    if (!r.ref && (m = /^ISS Community Referral: (.+)$/i.exec(part))) { r.ref = { kind: 'community', name: m[1] }; return; }
    if ((m = /^Other: (.+) \(approved by (.+)\)$/i.exec(part))) { r.other.push({ what: m[1], who: m[2] }); return; }
    r.kept.push(part);
  });
  return r;
}
// The e-mail's Rebates lines, the fees that leave To bill, and confirm-page notes. g = contractGrade_ result; bill = { pt, eal }.
function rebateLines_(text, g, bill, todayIso) {
  var r = rebatesOf_(text), lines = [], waived = {}, notes = [], credited = false, anyComp = false;
  REBATE_FEES_.forEach(function (f) { if (r.comps[f]) anyComp = true; });
  if (r.cat && r.cat !== REBATE_NONE_) lines.push(REBATE_SOURCE_ + ': ' + r.cat + (sameComps_(r.comps, REBATE_TABLE_[r.cat]) ? '' : ', adjusted'));
  else if (r.cat === REBATE_NONE_ && anyComp) lines.push('Fee rebates (no template)');
  REBATE_FEES_.forEach(function (fee) {
    var v = r.comps[fee]; if (!v) return;
    if (fee === 'Placement Test Fee' && !bill.pt) { notes.push('Placement Test Fee rebate left out: no Placement Test Fee is billed.'); return; }
    if (fee === 'EAL Fee' && !(bill.eal && g && g.n >= 1)) { notes.push('EAL Fee rebate left out: EAL is not billed for this student.'); return; }
    if (fee === 'Tuition Fee' && r.cat === 'All Agents' && v === '10% off' && (todayIso || '') > AGENT_TUITION_UNTIL_) { notes.push('Agent 10% tuition: its ' + longDateIso_(AGENT_TUITION_UNTIL_) + ' payment date has passed, so it is not printed.'); return; }
    if (v === 'rebate') { lines.push(fee + ': rebate'); credited = true; }
    else if (v === 'first-year rebate') { lines.push(fee + ': rebate, first year'); credited = true; }
    else if (v === 'waived') { lines.push(fee + ': waived'); waived[fee] = true; }
    else lines.push(fee + ': ' + v);
  });
  if (credited || r.fam === '3rd child onwards') lines.push('Rebates are credited to the next school fees invoice.');
  if (r.fam === '2nd child') lines.push('Family Fee Programme, 2nd child: Tuition Fee 10% off');
  if (r.fam === '3rd child onwards') lines.push('Family Fee Programme, 3rd child onwards: Tuition Fee 15% off and Enrolment Fee rebate');
  if (r.ref && r.ref.kind === 'friend') lines.push('Refer a Friend: S$2,500 credit to this family and S$2,500 credit to the referring family, ' + r.ref.name + ' (' + (r.ref.sid || 'Student ID not given') + ')');
  if (r.ref && r.ref.kind === 'alumni') lines.push('Alumni Referral: S$2,500 credit to this family; S$2,500 paid to the alumnus, ' + r.ref.name + ', after one semester\'s fees are paid');
  if (r.ref && r.ref.kind === 'community') lines.push('ISS Community Referral: S$2,500 paid to the referrer, ' + r.ref.name + ', after one semester\'s fees are paid');
  r.other.forEach(function (o) { lines.push(o.what + ' (approved by ' + o.who + ')'); });
  r.kept.forEach(function (k) { lines.push(k); });
  return { lines: lines, waived: waived, notes: notes };
}
function toBill_(plan) {
  var w = plan.reb.waived;
  return ['Enrolment Fee'].concat(plan.billEAL ? ['EAL Fee'] : []).concat(plan.billPT ? ['Placement Test Fee'] : []).filter(function (f) { return !w[f]; });
}
// What the press will write and draft, worked out from the page's facts and the Sheet as read now
function contractPlan_(p, st) {
  var g = contractGrade_(p.intake); if (!g) return { why: 'grade' };
  var group = groupFor_(g.n); if (!group) return { why: 'grade' };
  var gn = groupNow_(st.ss, group); if (gn.why) return { why: gn.why, group: group, raw: gn.raw };
  var src = p.source && sourceLabel_(st.list, p.source) ? p.source : presetSource_(p, st.list);
  var sid = String(src) + gn.digits;
  if (st.sids && st.sids[sid]) return { why: 'inuse', group: group, sid: sid, row: st.sids[sid] };
  var pass = passOf_(p.residentStatus), conds = conditionsOf_(p.conditions);
  var dob = p.dob ? parseDob_(p.dob, 1900) : null, age = dob ? eligibleGrade_(dob, g.ayStart) : '';
  return withRebates_(p, { g: g, group: group, gn: gn, src: src, sid: sid, pass: pass, conds: conds, term: p.startDate ? termOf_(p.startDate) : null, age: age,
    signer: signerOf_(p), parents: parentsOf_(p), billEAL: g.n >= 1 && ealIn_(conds), // D131 (Kei NAGAURA): EAL is billed from Grade 1
    billPT: !!p.template && !/no placement test/i.test(p.template) });
}
function ealIn_(conds) { return conds.some(function (l) { return /\bEAL\b|English as an Additional Language/i.test(l); }); }
function withRebates_(p, plan) { // D131: the Rebates lines need the grade and what is billed
  plan.reb = rebateLines_(p.rebates, plan.g, { pt: plan.billPT, eal: plan.billEAL }, today_());
  if (p.rebatesCut) plan.reb.notes.push('Rebates in AIMS are longer than 2,000 characters, so the end was cut. Shorten them in AIMS.');
  return plan;
}

// ============================== pages ==============================
var closeContract_ = '<button type="button" class="link" onclick="try{window.top.close()}catch(e){};this.textContent=\'You can close this tab.\'">Close without writing</button>';
var closeTabC_ = '<button type="button" class="link" onclick="try{window.top.close()}catch(e){};this.textContent=\'You can close this tab.\'">Close this tab</button>';
var CONTRACT_CSS_ = '<style>.src{display:grid;gap:6px;margin:4px 0 16px;border:0;padding:0}.src legend{font-size:13px;color:var(--text-secondary);margin-bottom:4px}' +
  '.src label{display:flex;gap:8px;align-items:center;font-size:15px;color:var(--text-primary)}.src input{width:16px;height:16px;accent-color:#5B5BD6}.warn{color:#8a4b00}</style>';
function contractFacts_(p) { return [p.fullName, p.appId, p.intake].filter(Boolean).join(' · '); }
function contractPage_(title, p, body, actions, script) { return page_(title, contractFacts_(p), body, actions, script, CONTRACT_BRAND_); }
function tellC_(p, state, extra) { // the AIMS tab that opened this one hears what happened (its host only, with its ref)
  if (!p.ref || !p.aims) return '';
  var msg = { type: 'iris-contract', ref: p.ref, appId: p.appId, state: state, sid: extra && extra.sid ? String(extra.sid) : '', row: extra && extra.row ? Number(extra.row) : 0, draft: extra && extra.draft ? String(extra.draft) : '' };
  return '(function(){try{var w=window.top.opener;if(w)w.postMessage(' + JSON.stringify(msg).replace(/</g, '\\u003c') + ',' + JSON.stringify('https://' + p.aims) + ');}catch(x){}})();';
}
function noWrite_(p, kind, text) { clog_(p, 'no:' + kind); return contractPage_('Nothing written', p, [para_(text)], [closeTabC_]); }
function hidden_(p, extra) {
  var f = '';
  ['appId', 'urid', 'fullName', 'intake', 'startDate', 'dob', 'gender', 'nationality', 'residentStatus', 'agent', 'sponsor', 'media', 'approval', 'conditions', 'template', 'aimsSid', 'parentUrid', 'parentName', 'priEmail', 'priTel', 'address', 'rebates', 'aims', 'ref']
    .forEach(function (k) { f += '<input type="hidden" name="' + k + '" value="' + esc_(p[k]) + '">'; });
  if (p.rebatesCut) f += '<input type="hidden" name="rebatesCut" value="1">';
  f += '<input type="hidden" name="family" value="' + esc_(p.familyRaw) + '"><input type="hidden" name="step" value="contract">';
  return f + (extra || '');
}
function draftUrl_(user, msgId) { return 'https://mail.google.com/mail/?authuser=' + encodeURIComponent(user || '') + '#drafts' + (msgId ? '?compose=' + encodeURIComponent(msgId) : ''); }
function linkBtn_(url, label, primary) { return '<a class="' + (primary ? 'btn' : 'link') + '" href="' + esc_(url) + '" target="_blank" rel="noopener">' + esc_(label) + '</a>'; }
function mailForm_(p, label, primary) {
  var steps = [{ t: 'Draft the e-mail to Finance and the Registrar' }];
  return '<form method="post" action="' + esc_(execUrl_()) + '" target="_top" data-busy="Drafting the e-mail…" data-steps="' + esc_(JSON.stringify(steps)) + '">' + hidden_(p) +
    '<input type="hidden" name="mail" value="1"><input type="hidden" name="token" value="' + esc_(tokenFor_(mailCode_(p), 0)) + '"><button type="submit" class="' + (primary ? 'btn' : 'link') + '">' + esc_(label) + '</button></form>';
}
// Gmail isn't allowed: nothing is written or drafted. "I've allowed it" posts the same facts again. dup: the row already in the Sheet.
function allowPage_(p, url, dup) {
  clog_(p, 'no:gmail-permission');
  var user = activeUser_(), who = user || 'your Google account', rec = dup ? readRec_(p) : null;
  var body = [para_('Google is running this page as ' + who + ', which hasn’t allowed Iris to use its Gmail.'),
    para_(dup ? 'Row ' + dup.row + ' and Student ID ' + dup.sid + ' are already saved in the Sheet. ' + (rec && rec.draft ? 'Iris already drafted the e-mail on ' + longDate_(rec.day) + (rec.user ? ', in ' + mailbox_(rec.user) : '') + '. Going on makes a second draft.' : 'The e-mail isn’t drafted yet.') : 'Nothing was written and no Student ID was used.'),
    para_(url ? 'Press Allow Gmail' + (user ? ', choose ' + user : '') + ' and tick Gmail. Then come back to this tab and press I’ve allowed it.' :
      'Google gave Iris no link to allow it. Press Open Google permissions, switch to ' + who + ' and open Iris-AIMS to see whether Gmail is listed. If it is, press Try again.'),
    para_('The draft will be in ' + mailbox_(user) + '.')];
  var steps = dup ? [{ t: 'Draft the e-mail to Finance and the Registrar' }] : [{ t: 'Check the Sheet for this AIMS ID' }, { t: 'Show the Student ID and the e-mail' }];
  var extra = (p.source ? '<input type="hidden" name="source" value="' + p.source + '">' : '') +
    (dup ? '<input type="hidden" name="mail" value="1"><input type="hidden" name="token" value="' + esc_(tokenFor_(mailCode_(p), 0)) + '">' : '');
  var go = '<form method="post" action="' + esc_(execUrl_()) + '" target="_top" data-busy="' + (dup ? 'Drafting the e-mail…' : 'Checking the Sheet…') + '" data-steps="' + esc_(JSON.stringify(steps)) + '">' + hidden_(p, extra) +
    '<button type="submit" class="link">' + (url ? 'I’ve allowed it' : 'Try again') + '</button></form>';
  return contractPage_('Allow Gmail first', p, body, [linkBtn_(url || 'https://myaccount.google.com/connections', url ? 'Allow Gmail' : 'Open Google permissions', true), go, closeTabC_]);
}
function alreadyPage_(p, st) {
  var site = p.site, d = st.dup, rec = readRec_(p);
  clog_(p, 'already');
  var body = [para_(p.appId + ' is already in ' + site.label + ', row ' + d.row + (d.sid ? ', Student ID ' + d.sid : '') + '. Nothing was written and no Student ID was used.')];
  if (rec && rec.draft) body.push(para_('Iris drafted the e-mail on ' + longDate_(rec.day) + '. Look in the Drafts of ' + (rec.user ? mailbox_(rec.user) : 'the Gmail account you used') + ', or draft it again below.'));
  else body.push(para_('If the e-mail to Finance and the Registrar was never drafted, draft it now with this Student ID.'));
  return contractPage_('Already in the Sheet', p, body, [d.sid ? mailForm_(p, 'Draft the e-mail again', !(rec && rec.draft)) : '', linkBtn_(rowUrl_(site, st, d.row), 'Open the Sheet row', false), closeTabC_].filter(Boolean),
    tellC_(p, 'already', { sid: d.sid, row: d.row }));
}
function confirmContract_(p, st, plan) {
  var site = p.site, g = plan.g;
  var srcOpts = st.list.map(function (s) { return '<label><input type="radio" name="source" form="cgo" value="' + s.n + '"' + (s.n === plan.src ? ' checked' : '') + ' required> ' + esc_(s.n + ' · ' + s.label) + '</label>'; }).join('');
  var sd = p.startDate ? parseDob_(p.startDate, 2000) : null;
  var rows = [
    item_('Student ID', plan.sid, plan.group.name + ' (' + plan.group.label + ') holds ' + plan.gn.raw + '; it becomes ' + plan.gn.next + '. The first digit is the application source below.'),
    item_('Sheet', site.label + ', row ' + st.next, 'AIMS ID ' + p.appId + ' links to this application. In-Person Test is left empty.'),
    item_('Grade', g.cell, plan.age && plan.age !== (g.n > 0 ? 'Grade ' + g.n : g.cell) ? 'From the intake. By age the chart says ' + plan.age + '.' : 'From the intake ' + p.intake + '.'),
    item_('Gender · Nationality · Pass', [genderCell_(p.gender) || '–', nationalityCell_(p.nationality) || '–', plan.pass.cell || '–'].join(' · ')),
    item_('Start date', sd ? sd.text : 'Not in AIMS', plan.term ? 'Academic Year ' + g.ay + ', Semester ' + plan.term.sem + ', Term ' + plan.term.term : (sd ? 'Not in Iris’s term dates: the e-mail gives the academic year only.' : '')),
    item_('Offer conditions', plan.conds.length ? plan.conds.join('; ') : 'None')];
  if (p.aimsSid) rows.push(item_('AIMS already shows a Student ID', p.aimsSid, 'Check it matches before you send the e-mail.'));
  var sameBox = st.same ? '<p class="warn">Row ' + st.same.row + ' already has “' + esc_(st.same.name) + '”' + (st.same.sid ? ' with Student ID ' + esc_(st.same.sid) : '') + ' and no AIMS ID. If it is this student, close this tab and add the AIMS ID to that row by hand.</p>' +
    '<label class="src"><span><input type="checkbox" name="nameok" value="1" form="cgo" required> It is a different student: give a new Student ID</span></label>' : '';
  var to = site.test ? 'You only (test site)' : CONTRACT_TO.join(', ') + '; Cc ' + CONTRACT_CC.join(', ');
  var bill = toBill_(plan).join(', ') || 'Nothing';
  var reb = plan.reb.lines.length ? plan.reb.lines.join('; ') : 'None recorded in AIMS';
  var mail = [item_('Draft to', to, 'A Gmail draft only. Nothing is sent.'), item_('Draft saved in', mailbox_(activeUser_()), 'The Google account running this page. Open that mailbox to send it.'), item_('To bill', bill, 'EAL from the conditions; Placement Test Fee from the Letter of Offer template. Edit the draft if needed.'),
    item_('Rebates', reb, (String(p.rebates || '').trim() ? 'From Rebates (Other 3) on the AIMS application. ' : 'Choose them in AIMS under Contract and invoice, then press again. ') + plan.reb.notes.join(' ')),
    item_('Signer', plan.signer ? plan.signer.name + (plan.signer.email ? ' · ' + plan.signer.email : '') : 'None', plan.signer && plan.signer.email ? 'The Parent/ Guardian on the application.' : 'AIMS has no Parent/ Guardian e-mail: the draft says so.')];
  var guar = p.family.filter(function (r) { return r.guar && (!plan.signer || r.name !== plan.signer.name); });
  if (guar.length) mail.push(item_('Guarantor in AIMS', guar.map(function (r) { return r.name; }).join(', '), 'Marked Guarantor on the applicant profile, but not the Parent/ Guardian on the application.'));
  var steps = [{ t: 'Take Student ID from ' + plan.group.name }, { t: 'Add the row to the Sheet' }, { t: 'Read the row back' }, { t: 'Draft the e-mail to Finance and the Registrar' }];
  var f = '<form id="cgo" method="post" action="' + esc_(execUrl_()) + '" target="_top" data-busy="Writing to the Sheet…" data-steps="' + esc_(JSON.stringify(steps)) + '">' + hidden_(p) +
    '<input type="hidden" name="token" value="' + esc_(tokenFor_(contractCode_(p), 0)) + '"><button type="submit" class="btn">Add to the Sheet and draft the e-mail</button></form>';
  return contractPage_('Request Contract & Invoice?', p, [CONTRACT_CSS_, para_('Check the Student ID and source. Nothing is written until you press the button.'),
    items_(rows), sameBox, '<fieldset class="src"><legend>Application source</legend>' + srcOpts + '</fieldset>', '<h2>E-mail</h2>', items_(mail)], [f, closeContract_]);
}

// ============================== records ==============================
function recKey_(p) { return 'contract:' + p.aims + ':' + p.appId; }
function readRec_(p) { try { return JSON.parse(props_().getProperty(recKey_(p)) || 'null'); } catch (x) { return null; } }
function writeRec_(p, o) { try { props_().setProperty(recKey_(p), JSON.stringify(o)); } catch (x) { /* the Sheet is the record */ } }
function today_() { return Utilities.formatDate(new Date(), 'Asia/Singapore', 'yyyy-MM-dd'); }
function activeUser_() { try { return String(Session.getActiveUser().getEmail() || '').toLowerCase(); } catch (x) { return ''; } }

// ============================== entry: step=contract (called from drive-arc.gs doPost) ==============================
function contract_(e) {
  var p = contractParams_(e);
  try {
    if (!p.aims) return noWrite_(p, 'site', 'Request Contract & Invoice isn’t switched on for this AIMS site, so nothing was written.');
    if (!p.appId || !p.fullName) return noWrite_(p, 'ids', 'AIMS didn’t send the App ID and the student’s name, so nothing was written. Reload the application in AIMS and press again.');
    if (!/^approved$/i.test(p.approval)) return noWrite_(p, 'approval', 'AIMS shows this application as ' + (p.approval || 'not approved') + '. Request the contract and invoice once it is Approved.');
    if (!contractGrade_(p.intake)) return noWrite_(p, 'grade', 'Iris can’t read a grade from the intake ' + (p.intake || '(none)') + ', so it can’t pick the Student ID group. Nothing was written.');
    var st = sheetState_(p.site, p);
    if (p.mail) return mailOnly_(p, st);
    if (st.dup) return alreadyPage_(p, st);
    var plan = contractPlan_(p, st);
    if (plan.why === 'norange' || plan.why === 'badrange') return noWrite_(p, plan.why, 'The named range ' + plan.group.name + ' should hold x and digits (like x26711) but holds “' + (plan.raw || 'nothing') + '”. Fix it in the Sheet, then press again. Nothing was written.');
    if (plan.why === 'inuse') return noWrite_(p, 'inuse', 'Student ID ' + plan.sid + ' is already in row ' + plan.row + ', but ' + plan.group.name + ' says it is next. Fix the range in the Sheet, then press again. Nothing was written.');
    if (plan.why) return noWrite_(p, plan.why, 'Nothing was written.');
    var gm = gmailMissing_(p); if (gm) return allowPage_(p, gm.url, null); // before any ID is taken or row written
    if (!tokenOk_(p.token, contractCode_(p))) return confirmContract_(p, st, plan);
    if (st.same && !p.nameOk) return confirmContract_(p, st, plan);
    var lock = lockOr_(10000); if (!lock) return noWrite_(p, 'busy', 'Iris is busy with another job, so nothing was written. Wait a few seconds, then press Request Contract & Invoice in AIMS again.');
    try { return press_(p); } finally { lock.releaseLock(); }
  } catch (err) {
    clog_(p, 'error', err);
    var k = err && err.kind;
    return noWrite_(p, 'error', k === 'noheader' ? 'Iris couldn’t find the header row with “AIMS ID” and “Student ID” in the Sheet, so nothing was written.' :
      k === 'notab' ? 'Iris couldn’t find the “' + CONTRACT_TAB + '” tab in the Sheet, so nothing was written.' :
      'Iris couldn’t open or read the Sheet (' + String(err && err.message || 'error').slice(0, 80).replace(/[<>]/g, '') + '). Check that you can edit it, then press again. If a row appeared, the next press finds it and stops.');
  }
}
// The press, under the lock: the Sheet read again (another press may have written), the range moved first, then the row, then the draft
function press_(p) {
  var site = p.site, st = sheetState_(site, p);
  if (st.dup) return alreadyPage_(p, st);
  var plan = contractPlan_(p, st);
  if (plan.why === 'inuse') return noWrite_(p, 'inuse', 'Student ID ' + plan.sid + ' is already in row ' + plan.row + '. Fix ' + plan.group.name + ' in the Sheet, then press again. Nothing was written.');
  if (plan.why) return noWrite_(p, plan.why, plan.why === 'grade' ? 'Nothing was written.' : 'The named range ' + plan.group.name + ' changed to “' + (plan.raw || 'nothing') + '”, so nothing was written.');
  if (st.same && !p.nameOk) return noWrite_(p, 'same', 'Row ' + st.same.row + ' already has this student’s name. Nothing was written.');
  var done = [], bad = [], row = st.next, sid = plan.sid;
  plan.gn.cell.setValue(plan.gn.next);
  // From here the ID is taken: any failure says which ID and what was written (review finding 1), never "Nothing written"
  try { writeRow_(p, st, plan, row, sid); }
  catch (err) {
    clog_(p, 'gap:' + sid, err); writeRec_(p, { sid: sid, row: row, day: today_(), draft: '', gap: true });
    return contractPage_('Requested, with a gap', p, [para_('Student ID ' + sid + ' was taken (' + plan.group.name + ' is now ' + plan.gn.next + '), but writing row ' + row + ' stopped (' + String(err && err.message || 'error').slice(0, 80).replace(/[<>]/g, '') + ').'),
      para_('Open the row and finish it by hand with Student ID ' + sid + '. Don’t press again: the next press would take a new ID unless the AIMS ID is in the row.')], [linkBtn_(rowUrl_(site, st, row), 'Open the Sheet row', true), closeTabC_]);
  }
  done.push('Student ID ' + sid + ' taken; ' + plan.group.name + ' is now ' + plan.gn.next);
  var c = st.cols;
  var back = st.sh.getRange(row, 1, 1, st.lastCol).getDisplayValues()[0];
  var diff = [];
  if (String(back[c.aims - 1]).trim().toUpperCase() !== p.appId) diff.push('AIMS ID');
  if (String(back[c.sid - 1]).replace(/[^\d]/g, '') !== sid) diff.push('Student ID');
  if (String(back[c.name - 1]).trim() !== p.fullName) diff.push('Student Name');
  if (String(plan.gn.cell.getDisplayValue()).trim() !== plan.gn.next) diff.push(plan.group.name);
  if (diff.length) bad.push('Written, but the read-back differs in ' + diff.join(', ') + '. Check row ' + row + ' before sending.');
  else done.push('Row ' + row + ' added and read back: ' + p.appId + ', ' + sid + ', ' + p.fullName + ', ' + plan.g.cell);
  var rec = { sid: sid, row: row, day: today_(), draft: '' }; writeRec_(p, rec);
  var user = activeUser_(), draft = null;
  try { draft = makeDraft_(p, plan, sid, user); rec.draft = draft.id; rec.user = user; writeRec_(p, rec); done.push('E-mail drafted in Gmail' + (site.test ? ' (to you only: test site)' : ' to Finance and the Registrar') + ', in ' + mailbox_(user) + '. Not sent.'); }
  catch (err) {
    var why = refusal_(err); clog_(p, 'draft:' + why.kind, err);
    bad.push('The e-mail wasn’t drafted. ' + why.text + ' Row ' + row + ' and Student ID ' + sid + ' are saved in the Sheet. ' + (why.kind === 'permission' ? 'Allow Gmail first: press Draft the e-mail below and Iris shows how.' : 'Press Draft the e-mail below to try again; the Student ID stays ' + sid + '.'));
  }
  clog_(p, bad.length ? 'done:partly' : 'done');
  var acts = [draft ? linkBtn_(draftUrl_(user, draft.msg), 'Open the draft in Gmail', true) : mailForm_(p, 'Draft the e-mail', true), linkBtn_(rowUrl_(site, st, row), 'Open the Sheet row', false), closeTabC_];
  return contractPage_(bad.length ? 'Requested, with a gap' : 'Contract & invoice requested', p, [para_('Student ID ' + sid + '.'), steps_(done, bad)], acts,
    tellC_(p, 'done', { sid: sid, row: row, draft: draft ? draftUrl_(user, draft.msg) : '' }));
}
function writeRow_(p, st, plan, row, sid) {
  if (row > st.sh.getMaxRows()) st.sh.insertRowsAfter(st.sh.getMaxRows(), 1);
  var c = st.cols, put = function (k, v) { if (c[k]) st.sh.getRange(row, c[k]).setValue(safeText_(v)); };
  // AIMS ID first: if a later cell fails, the next press finds this row and stops instead of taking a second ID
  st.sh.getRange(row, c.aims).setRichTextValue(SpreadsheetApp.newRichTextValue().setText(p.appId).setLinkUrl(aimsUrl_(p)).build());
  put('source', sourceCell_(p, st.list, plan.src)); if (c.sid) st.sh.getRange(row, c.sid).setValue(Number(sid)); put('name', p.fullName); put('grade', plan.g.cell); put('gender', genderCell_(p.gender));
  put('nation', nationalityCell_(p.nationality)); put('pass', plan.pass.cell); if (p.startDate && c.start) st.sh.getRange(row, c.start).setValue(startDate_(st.ss, p.startDate)); put('contract', 'Requested'); put('conds', plan.conds.join('; '));
  SpreadsheetApp.flush();
}
function makeDraft_(p, plan, sid, user) {
  var m = contractMail_({ p: p, sid: sid, grade: plan.g, pass: plan.pass, term: plan.term, conds: plan.conds, signer: plan.signer, parents: plan.parents, bill: toBill_(plan), reb: plan.reb.lines, test: p.site.test, user: user });
  if (!m.to) throw contractErr_('nouser');
  var opt = { htmlBody: m.html }; if (m.cc) opt.cc = m.cc;
  var d = GmailApp.createDraft(m.to, m.subject, m.text, opt);
  var msg = ''; try { msg = d.getMessage().getId(); } catch (x) { msg = ''; }
  return { id: d.getId(), msg: msg };
}
// "Draft the e-mail (again)": only for a row already in the Sheet, with that row's Student ID; nothing in the Sheet changes
function mailOnly_(p, st) {
  if (!st.dup || !st.dup.sid) return noWrite_(p, 'mailnorow', p.appId + ' isn’t in the Sheet yet, so there is no Student ID to put in the e-mail. Press Request Contract & Invoice in AIMS.');
  if (!tokenOk_(p.token, mailCode_(p))) return alreadyPage_(p, st);
  var gm = gmailMissing_(p); if (gm) return allowPage_(p, gm.url, st.dup);
  var plan = contractPlan_(p, st); var user = activeUser_();
  if (plan.why === 'grade') return noWrite_(p, 'grade', 'Nothing was drafted.');
  if (!plan.g) plan = { g: contractGrade_(p.intake), pass: passOf_(p.residentStatus), conds: conditionsOf_(p.conditions), term: p.startDate ? termOf_(p.startDate) : null, signer: signerOf_(p), parents: parentsOf_(p),
    billEAL: !!(plan.g && plan.g.n >= 1) && ealIn_(conditionsOf_(p.conditions)), billPT: !!p.template && !/no placement test/i.test(p.template) };
  if (!plan.reb) withRebates_(p, plan);
  var lock = lockOr_(10000); if (!lock) return noWrite_(p, 'busy', 'Iris is busy with another job. Wait a few seconds, then press Draft the e-mail again.');
  try {
    var d = makeDraft_(p, plan, st.dup.sid, user);
    var rec = readRec_(p) || { sid: st.dup.sid, row: st.dup.row, day: today_() }; rec.draft = d.id; rec.user = user; rec.day = today_(); writeRec_(p, rec);
    clog_(p, 'mail');
    return contractPage_('E-mail drafted', p, [para_('Drafted with Student ID ' + st.dup.sid + ', in ' + mailbox_(user) + '. Nothing in the Sheet changed. Not sent.')], [linkBtn_(draftUrl_(user, d.msg), 'Open the draft in Gmail', true), closeTabC_], tellC_(p, 'done', { sid: st.dup.sid, row: st.dup.row, draft: draftUrl_(user, d.msg) }));
  } catch (err) {
    var why = refusal_(err); clog_(p, 'mail:' + why.kind, err);
    if (why.kind === 'permission') return allowPage_(p, '', st.dup);
    return contractPage_('E-mail not drafted', p, [para_('Gmail didn’t take the draft. ' + why.text), para_('Row ' + st.dup.row + ' and Student ID ' + st.dup.sid + ' are saved in the Sheet. Wait a minute, then try again.')], [mailForm_(p, 'Draft the e-mail', true), closeTabC_]);
  }
}
