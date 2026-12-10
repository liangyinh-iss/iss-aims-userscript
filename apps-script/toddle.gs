/**
 * ISS Admissions: Send to Toddle from an AIMS enrolment (decision D120; brief proposals/toddle-sync.md).
 *
 * A second file in the same Apps Script project as drive-arc.gs ("Iris AIMS"); it uses that file's page_, para_, esc_, item_, items_,
 * tokenFor_, tokenOk_, sha256_, props_, lockOr_, execUrl_ and step_/stepList_. drive-arc.gs's doPost sends step=toddle here.
 *
 * The AIMS userscript's "Send to Toddle" (enrolment record, test site only) posts one enrolment: Enrol ID, Applicant ID (URID),
 * name, date of birth, gender, nationality, intake, start date, the Parent/Guardian AIMS shows and the primary e-mail. The first
 * answer reads Toddle only (schools, year groups, students, parents) and shows what will be sent; names can be corrected there.
 * Nothing is written before the press. The press creates the student (sourceId = URID), reads it back, then adds the child to a
 * parent with the same e-mail or creates that parent. A student already in Toddle (same sourceId, or same name and date of birth)
 * stops it: nothing is created or changed.
 *
 * Which Toddle: TODDLE_SITES, by AIMS host, set here and never taken from the page. Only the AIMS test site is listed, and it uses the
 * Toddle sandbox (Liang, 10 Dec 2026: build for the test environment only). Its address and key are Script Properties set by the owner:
 * TODDLE_SANDBOX_URL (https://<region>-...toddleapp.com) and TODDLE_SANDBOX_TOKEN. TODDLE_SENDERS lists the ISS e-mails that may send
 * (comma separated); the signed-in Google account is checked here, not anything the page posts. TODDLE_YEAR_GROUPS (optional JSON)
 * maps an intake without its year, e.g. {"IBMYP-G10":"<Toddle year group id>"}, when the automatic match can't decide.
 *
 * Safety: no Claude call; logs carry the Enrol ID and an error kind only (never a name, e-mail or Toddle's answer); Toddle's
 * answers are never shown raw; one script lock stops a double press creating two students.
 */
var TODDLE_SITES = {
  'isstest.aimsapp.com': { label: 'Toddle sandbox', urlKey: 'TODDLE_SANDBOX_URL', tokenKey: 'TODDLE_SANDBOX_TOKEN' }
  // Live AIMS is deliberately not listed (D120): live Toddle needs Liang's card, a fresh production key and its own entry here.
};
var TODDLE_PAGE_SIZE = 400, TODDLE_MAX_PAGES = 25;

function toddleSite_(host) { return Object.prototype.hasOwnProperty.call(TODDLE_SITES, host) ? TODDLE_SITES[host] : null; }

// ============================== the request ==============================
function toddleParams_(e) {
  var q = (e && e.parameter) || {};
  var s = function (k, max) { return q[k] == null ? '' : String(q[k]).replace(/\s+/g, ' ').trim().slice(0, max || 120); };
  var iso = function (v) { return /^\d{4}-\d{2}-\d{2}$/.test(v) && parseDob_(v, 1900) ? v : ''; };
  var email = s('parentEmail', 200).toLowerCase();
  var host = s('aims');
  return {
    step: 'toddle', aims: toddleSite_(host) ? host : '', host: host,
    enrolId: /^EN\d{3,12}$/i.test(s('enrolId')) ? s('enrolId').toUpperCase() : '',
    urid: /^URID\d{3,12}$/i.test(s('urid')) ? s('urid').toUpperCase() : '',
    fullName: s('fullName'), dob: iso(s('dob')), startDate: iso(s('startDate')),
    gender: s('gender'), nationality: s('nationality'), intake: s('intake').toUpperCase(),
    parentName: s('parentName'), parentEmail: /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(email) ? email : '',
    parentEmailRaw: s('parentEmail', 200),
    first: s('first'), last: s('last'), pFirst: s('pFirst'), pLast: s('pLast'),
    token: s('token', 80), ref: /^[A-Za-z0-9_-]{16,64}$/.test(s('ref', 80)) ? s('ref', 80) : ''
  };
}
function toddleCode_(p) { return 'toddle|' + p.enrolId + '|' + p.urid + '|' + p.aims; }
function tlog_(p, what, err) { console.log('toddle ' + (p.enrolId || '-') + ' ' + what + (err ? ' (' + (err.kind || (err.name || 'Error')) + ')' : '')); }

// ============================== names, gender, nationality ==============================
// AIMS keeps one Full Name. A family name written in capitals ("Ayaka SUMI", "CHEN Yinuo") is the last name; otherwise the last word.
function splitName_(full) {
  var w = String(full || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (!w.length) return { first: '', last: '' };
  if (w.length === 1) return { first: w[0], last: w[0] };
  var caps = function (x) { return /[A-Z]{2}/.test(x) && x === x.toUpperCase(); };
  var c = w.filter(caps);
  if (c.length && c.length < w.length) return { first: w.filter(function (x) { return !caps(x); }).join(' '), last: c.join(' ') };
  return { first: w.slice(0, -1).join(' '), last: w[w.length - 1] };
}
function genderOf_(g) { g = String(g || '').toLowerCase(); return /^m(ale)?$/.test(g) ? 'M' : (/^f(emale)?$/.test(g) ? 'F' : ''); }
var NATIONS_ = 'AF Afghan|Afghanistan;AL Albania|Albanian;DZ Algeria|Algerian;AR Argentina|Argentinian|Argentine;AM Armenia|Armenian;AU Australia|Australian;' +
  'AT Austria|Austrian;AZ Azerbaijan|Azerbaijani;BH Bahrain|Bahraini;BD Bangladesh|Bangladeshi;BY Belarus|Belarusian;BE Belgium|Belgian;BT Bhutan|Bhutanese;' +
  'BO Bolivia|Bolivian;BR Brazil|Brazilian;BN Brunei|Brunei Darussalam|Bruneian;BG Bulgaria|Bulgarian;KH Cambodia|Cambodian;CA Canada|Canadian;CL Chile|Chilean;' +
  'CN China|Chinese|China, People\'s Republic of;CO Colombia|Colombian;HR Croatia|Croatian;CY Cyprus|Cypriot;CZ Czech Republic|Czechia|Czech;DK Denmark|Danish;' +
  'EG Egypt|Egyptian;EE Estonia|Estonian;ET Ethiopia|Ethiopian;FJ Fiji|Fijian;FI Finland|Finnish;FR France|French;GE Georgia|Georgian;DE Germany|German;' +
  'GH Ghana|Ghanaian;GR Greece|Greek;HK Hong Kong|Hong Kong SAR|Hong Konger;HU Hungary|Hungarian;IS Iceland|Icelandic;IN India|Indian;ID Indonesia|Indonesian;' +
  'IR Iran|Iranian|Iran, Islamic Republic of;IQ Iraq|Iraqi;IE Ireland|Irish;IL Israel|Israeli;IT Italy|Italian;JM Jamaica|Jamaican;JP Japan|Japanese;' +
  'JO Jordan|Jordanian;KZ Kazakhstan|Kazakh;KE Kenya|Kenyan;KR Korea|South Korea|Korea, Republic of|Korean|South Korean;KW Kuwait|Kuwaiti;' +
  'KG Kyrgyzstan|Kyrgyz;LA Laos|Lao|Lao People\'s Democratic Republic;LV Latvia|Latvian;LB Lebanon|Lebanese;LT Lithuania|Lithuanian;LU Luxembourg;' +
  'MO Macau|Macao|Macanese;MY Malaysia|Malaysian;MV Maldives|Maldivian;MT Malta|Maltese;MU Mauritius|Mauritian;MX Mexico|Mexican;MN Mongolia|Mongolian;' +
  'MA Morocco|Moroccan;MM Myanmar|Burma|Burmese;NP Nepal|Nepalese|Nepali;NL Netherlands|Dutch;NZ New Zealand|New Zealander;NG Nigeria|Nigerian;' +
  'NO Norway|Norwegian;OM Oman|Omani;PK Pakistan|Pakistani;PE Peru|Peruvian;PH Philippines|Filipino|Philippine;PL Poland|Polish;PT Portugal|Portuguese;' +
  'QA Qatar|Qatari;RO Romania|Romanian;RU Russia|Russian|Russian Federation;SA Saudi Arabia|Saudi;RS Serbia|Serbian;SG Singapore|Singaporean;' +
  'SK Slovakia|Slovak;SI Slovenia|Slovenian;ZA South Africa|South African;ES Spain|Spanish;LK Sri Lanka|Sri Lankan;SE Sweden|Swedish;CH Switzerland|Swiss;' +
  'TW Taiwan|Taiwanese|Taiwan, Province of China;TH Thailand|Thai;TR Turkey|Turkish|Turkiye;UA Ukraine|Ukrainian;AE United Arab Emirates|UAE|Emirati;' +
  'GB United Kingdom|UK|British|Great Britain;US United States|United States of America|USA|American;UY Uruguay|Uruguayan;UZ Uzbekistan|Uzbek;' +
  'VE Venezuela|Venezuelan;VN Vietnam|Viet Nam|Vietnamese;ZW Zimbabwe|Zimbabwean';
function nationCode_(name) {
  var n = String(name || '').toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim(); if (!n) return '';
  var rows = NATIONS_.split(';');
  for (var i = 0; i < rows.length; i++) {
    var code = rows[i].slice(0, 2), names = rows[i].slice(3).split('|');
    for (var j = 0; j < names.length; j++) if (names[j].toLowerCase() === n) return code;
  }
  return '';
}

// ============================== which school and year group ==============================
// Intakes look like AY26-27-G3 or AY26-27-IBMYP-G10 (D112). The programme is the word before the grade; without one, K1 to Grade 5
// is PYP and Grades 6 to 10 MYP; Grades 11 and 12 need the programme (DP or HSD).
function toddleIntake_(intake) {
  var m = /^AY\d{2}-\d{2}-(?:([A-Z][A-Z0-9]*)-)*(G(\d{1,2})|K([12]))$/.exec(intake || '');
  if (!m) return null;
  var key = intake.replace(/^AY\d{2}-\d{2}-/, ''), grade = m[3] ? Number(m[3]) : null, k = m[4] ? Number(m[4]) : null;
  if (grade !== null && (grade < 1 || grade > 12)) return null;
  var word = m[1] || '', prog = '';
  if (/HSD/.test(word)) prog = 'HSD'; else if (/MYP/.test(word)) prog = 'MYP'; else if (/PYP/.test(word)) prog = 'PYP'; else if (/DP$/.test(word)) prog = 'DP';
  else if (word) prog = '?';
  else if (k !== null || grade <= 5) prog = 'PYP'; else if (grade <= 10) prog = 'MYP';
  return { key: key, grade: grade, k: k, prog: prog, word: word, label: k !== null ? 'K' + k : 'Grade ' + grade };
}
var PROG_RE_ = { PYP: /PYP|primary/i, MYP: /MYP|middle/i, DP: /(^|[^A-Z])I?B?_?DP([^A-Z]|$)|diploma programme/i, HSD: /HSD|high school diploma/i };
function schoolFor_(curricula, prog) {
  var re = PROG_RE_[prog]; if (!re) return [];
  return curricula.filter(function (c) {
    var t = String(c.title || '') + ' ' + String(c.label || '');
    if (!re.test(t)) return false;
    if (prog === 'DP' && (PROG_RE_.MYP.test(t) || PROG_RE_.PYP.test(t) || PROG_RE_.HSD.test(t))) return false;
    return true;
  });
}
function yearGroupFor_(groups, it) {
  return groups.filter(function (g) {
    var n = String(g.name || '').replace(/\s+/g, ' ').trim();
    if (it.k !== null) return new RegExp('^(k|kg|kindergarten)\\s*' + it.k + '$', 'i').test(n);
    return new RegExp('^(grade|gr|g|year|yr)\\s*0?' + it.grade + '$', 'i').test(n);
  });
}

// ============================== Toddle calls ==============================
function toddleConfig_(p) {
  var site = toddleSite_(p.aims); if (!site) return { why: 'site' };
  var url = String(props_().getProperty(site.urlKey) || '').trim().replace(/\/+$/, ''), token = String(props_().getProperty(site.tokenKey) || '').trim();
  if (!/^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.toddleapp\.com$/.test(url) || !token) return { why: 'config', site: site };
  // Never live Toddle from the test site: refuse any production host, whatever the property says.
  if (/production/i.test(url)) return { why: 'prod', site: site };
  return { site: site, base: url + '/public/v2', token: token };
}
function toddleError_(kind) { var e = new Error('toddle ' + kind); e.kind = kind; return e; }
function tcall_(cfg, method, path, body) {
  var opt = { method: method, muteHttpExceptions: true, followRedirects: false, headers: { Authorization: 'Bearer ' + cfg.token, Accept: 'application/json' } };
  if (body) { opt.contentType = 'application/json'; opt.payload = JSON.stringify(body); }
  var r;
  try { r = UrlFetchApp.fetch(cfg.base + path, opt); } catch (e) { throw toddleError_('network'); }
  var code = r.getResponseCode();
  if (code === 401 || code === 403) throw toddleError_('key');
  if (code === 429) throw toddleError_('busy');
  if (code < 200 || code > 299) throw toddleError_('http' + code);
  var j; try { j = JSON.parse(r.getContentText() || '{}'); } catch (e) { throw toddleError_('reply'); }
  return (j && j.response) || j || {};
}
// A list Toddle must send; anything else is an answer Iris can't trust, so it stops rather than guess "not there".
function tlist_(cfg, path, key) {
  var r = tcall_(cfg, 'get', path), list = r && r[key];
  if (!Array.isArray(list)) throw toddleError_('reply');
  return list;
}
function qs_(o) { return '?' + Object.keys(o).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(o[k]); }).join('&'); }
var normName_ = function (s) { return String(s || '').toLowerCase().replace(/[^a-z0-9À-￿ ]+/g, ' ').split(/\s+/).filter(Boolean).sort().join(' '); };
function ygName_(y) { return y && typeof y === 'object' ? String(y.name || y.title || '') : String(y || ''); }
function studentName_(s) { return [s.firstName, s.middleName, s.lastName].filter(Boolean).join(' '); }
function studentDob_(s) { var d = String(s.dob || s.dateOfBirth || s.date_of_birth || '').slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : ''; }
// A student already there: the same sourceId, or the same name (any word order) with no different date of birth.
function findStudent_(cfg, p) {
  var same = tlist_(cfg, '/students' + qs_({ sourceIds: p.urid }), 'students').filter(function (s) { return String(s.sourceId || '') === p.urid; });
  if (same.length) return { student: same[0], how: 'id' };
  var want = normName_(p.fullName);
  var seen = '';
  for (var page = 1; page <= TODDLE_MAX_PAGES; page++) {
    var list = tlist_(cfg, '/students' + qs_({ pageNumber: page, pageSize: TODDLE_PAGE_SIZE }), 'students');
    if (!list.length) return null; // only an empty page ends the list
    var first = String(list[0].id || '') + '|' + studentName_(list[0]);
    if (first === seen) throw toddleError_('reply'); // the same page twice: Toddle isn't paging as expected
    seen = first;
    for (var i = 0; i < list.length; i++) {
      var s = list[i], d = studentDob_(s);
      if (normName_(studentName_(s)) === want && (!d || !p.dob || d === p.dob)) return { student: s, how: 'name' };
    }
  }
  throw toddleError_('toomany');
}
function findParent_(cfg, email) {
  if (!email) return null;
  var list = tlist_(cfg, '/parents', 'parents');
  var hit = list.filter(function (x) { return String(x.email || '').toLowerCase() === email; });
  return hit.length === 1 ? { parent: hit[0] } : (hit.length > 1 ? { many: hit.length } : null);
}
// What will be sent: school, year group, existing student and parent. Reads only.
function toddlePlan_(cfg, p) {
  var it = toddleIntake_(p.intake);
  if (!it) return { why: 'intake', text: 'AIMS’s intake “' + (p.intake || 'none') + '” isn’t one Iris can read, so nothing was sent.' };
  var curricula = tlist_(cfg, '/curriculums', 'curriculums');
  var org = curricula.length ? String(curricula[0].organizationName || '') : '';
  var map = null; try { map = JSON.parse(props_().getProperty('TODDLE_YEAR_GROUPS') || 'null'); } catch (e) { map = null; }
  var plan = { it: it, org: org };
  if (map && Object.prototype.hasOwnProperty.call(map, it.key)) {
    var yid = String(map[it.key]), yg = null;
    for (var c = 0; c < curricula.length && !yg; c++) {
      yg = tlist_(cfg, '/year-groups' + qs_({ curriculumId: curricula[c].id }), 'yearGroups').filter(function (g) { return String(g.id) === yid; })[0] || null;
    }
    if (!yg) return { why: 'map', text: 'TODDLE_YEAR_GROUPS sends ' + it.key + ' to a year group Toddle doesn’t have, so nothing was sent.' };
    plan.school = 'set in TODDLE_YEAR_GROUPS'; plan.yg = yg;
  } else {
    if (!it.prog) return { why: 'prog', text: 'The intake ' + p.intake + ' doesn’t say whether ' + it.label + ' is DP or HSD, so nothing was sent. Add it to TODDLE_YEAR_GROUPS in the script’s properties.' };
    if (it.prog === '?') return { why: 'prog', text: 'Iris doesn’t know which Toddle school the programme ' + it.word + ' belongs to, so nothing was sent. Add ' + it.key + ' to TODDLE_YEAR_GROUPS in the script’s properties.' };
    var schools = schoolFor_(curricula, it.prog);
    if (schools.length !== 1) return { why: 'school', text: (schools.length ? 'Toddle has ' + schools.length + ' schools that look like ' : 'Toddle has no school that looks like ') + it.prog + ', so nothing was sent. Add ' + it.key + ' to TODDLE_YEAR_GROUPS in the script’s properties.' };
    var groups = tlist_(cfg, '/year-groups' + qs_({ curriculumId: schools[0].id }), 'yearGroups');
    var ygs = yearGroupFor_(groups, it);
    if (ygs.length !== 1) return { why: 'yeargroup', text: 'No Toddle year group for ' + p.intake + ' (' + (ygs.length ? ygs.length + ' look like ' : 'none looks like ') + it.label + ' in ' + (schools[0].label || schools[0].title) + '), so nothing was sent. Add ' + it.key + ' to TODDLE_YEAR_GROUPS in the script’s properties.' };
    plan.school = String(schools[0].label || schools[0].title || ''); plan.yg = ygs[0];
  }
  plan.match = findStudent_(cfg, p);
  plan.parent = findParent_(cfg, p.parentEmail);
  return plan;
}

// ============================== pages ==============================
var TODDLE_BRAND_ = 'Send to Toddle';
var closeToddle_ = '<button type="button" class="link" onclick="try{window.top.close()}catch(e){};this.textContent=\'You can close this tab.\'">Close without sending</button>';
var closeTab_ = '<button type="button" class="link" onclick="try{window.top.close()}catch(e){};this.textContent=\'You can close this tab.\'">Close this tab</button>';
var TODDLE_CSS_ = '<style>.tf{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:8px 0 16px}.tf label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--text-secondary)}' +
  '.tf input{font:inherit;font-size:15px;color:var(--text-primary);padding:8px 10px;border:1px solid var(--border-default);border-radius:8px;background:#fff}.tf input:focus-visible{outline:2px solid #5B5BD6;outline-offset:1px}</style>';
function toddleFacts_(p) { return [p.fullName, p.enrolId, p.intake].filter(Boolean).join(' · '); }
function tell_(p, state, toddleId) { // the AIMS tab that opened this one hears what happened (its host only, with its ref)
  if (!p.ref || !p.aims) return '';
  var msg = { type: 'iris-toddle', ref: p.ref, enrolId: p.enrolId, state: state, toddleId: toddleId ? String(toddleId) : '' };
  return '(function(){try{var w=window.top.opener;if(w)w.postMessage(' + JSON.stringify(msg).replace(/</g, '\\u003c') + ',' + JSON.stringify('https://' + p.aims) + ');}catch(x){}})();';
}
function toddlePage_(title, p, body, actions, script) { return page_(title, toddleFacts_(p), body, actions, script, TODDLE_BRAND_); }
function noSend_(p, kind, text) { tlog_(p, 'no:' + kind); return toddlePage_('Nothing sent to Toddle', p, [para_(text)], [closeTab_]); }
function already_(p, plan, cfg) {
  var s = plan.match.student;
  var why = plan.match.how === 'id' ? 'A student with this AIMS ID (' + p.urid + ') is already in ' + cfg.site.label + '.' :
    'A student with the same name' + (studentDob_(s) ? ' and date of birth' : '') + ' is already in ' + cfg.site.label + ': ' + studentName_(s) + (ygName_(s.yearGroup) ? ' (' + ygName_(s.yearGroup) + ')' : '') + '. It may be this child from before AIMS.';
  tlog_(p, 'already:' + plan.match.how);
  return toddlePage_('Already in Toddle', p, [para_(why), para_('Nothing was created or changed. If it is a different child, ask Claude to look at it.')], [closeTab_], tell_(p, 'already', s.id));
}
function confirmPage_(p, plan, cfg) {
  var n = splitName_(p.fullName), pn = splitName_(p.parentName), nat = nationCode_(p.nationality), g = genderOf_(p.gender);
  var input = function (name, label, value) { return '<label>' + esc_(label) + '<input type="text" name="' + name + '" value="' + esc_(value) + '" required maxlength="80" form="tsend"></label>'; };
  var rows = [
    item_('Toddle', cfg.site.label + (plan.org ? ': ' + plan.org : ''), 'Live AIMS never sends here; only the AIMS test site does.'),
    item_('School and year group', [plan.school, plan.yg.name].filter(Boolean).join(' · ')),
    item_('Date of birth', p.dob ? longDate_(p.dob) : 'Not in AIMS', ''),
    item_('Gender', g === 'M' ? 'Male' : (g === 'F' ? 'Female' : 'Not sent'), g ? '' : 'AIMS has ' + (p.gender || 'none') + '; Toddle takes M or F.'),
    item_('Nationality', nat ? p.nationality + ' (' + nat + ')' : 'Not sent', nat ? '' : (p.nationality ? 'Iris doesn’t know the code for ' + p.nationality + '.' : 'AIMS has none.')),
    item_('Start date', p.startDate ? longDate_(p.startDate) : 'Not sent', ''),
    item_('AIMS ID kept in Toddle', p.urid, 'Toddle’s sourceId: a second press finds this student and sends nothing.')];
  var parent;
  if (!p.parentEmail) parent = [item_('Parent', 'Not added', p.parentEmailRaw ? 'The e-mail in AIMS doesn’t look like an e-mail address.' : 'AIMS has no e-mail for this enrolment, and Toddle needs one.')];
  else if (plan.parent && plan.parent.many) parent = [item_('Parent', 'Not added', plan.parent.many + ' Toddle parents share ' + p.parentEmail + ', so Iris can’t tell which one. Link the child in Toddle by hand.')];
  else if (plan.parent) parent = [item_('Parent', studentName_(plan.parent.parent) + ' · ' + p.parentEmail, 'Already in Toddle (a sibling’s parent): this child is added to them.')];
  else parent = ['<div class="tf">' + input('pFirst', 'Parent’s first name', pn.first) + input('pLast', 'Parent’s last name', pn.last) + '</div>', item_('Parent’s e-mail', p.parentEmail, 'A new Toddle parent. Toddle may e-mail them an invitation.')];
  var steps = [{ t: 'Create the student in Toddle' }, { t: 'Read the student back' }, { t: 'Link the parent' }];
  var f = '<form id="tsend" method="post" action="' + esc_(execUrl_()) + '" target="_top" data-busy="Sending to Toddle…" data-steps="' + esc_(JSON.stringify(steps)) + '">';
  ['enrolId', 'urid', 'fullName', 'dob', 'startDate', 'gender', 'nationality', 'intake', 'parentName', 'parentEmail', 'aims', 'ref'].forEach(function (k) { f += '<input type="hidden" name="' + k + '" value="' + esc_(p[k]) + '">'; });
  f += '<input type="hidden" name="step" value="toddle"><input type="hidden" name="token" value="' + esc_(tokenFor_(toddleCode_(p), 0)) + '">';
  f += '<button type="submit" class="btn">Send to ' + esc_(cfg.site.label) + '</button></form>';
  return toddlePage_('Send to Toddle?', p, [TODDLE_CSS_, para_('Check the names. Nothing is sent until you press Send.'),
    '<div class="tf">' + input('first', 'First name', n.first) + input('last', 'Last name', n.last) + '</div>', items_(rows), '<h2>Parent</h2>', items_(parent)], [f, closeToddle_]);
}

// ============================== entry: step=toddle (called from drive-arc.gs doPost) ==============================
function toddle_(e) {
  var p = toddleParams_(e), cfg;
  try {
    if (!p.aims) return noSend_(p, 'site', 'Send to Toddle is only switched on for the AIMS test site, so nothing was sent.');
    var who = ''; try { who = String(Session.getActiveUser().getEmail() || '').toLowerCase(); } catch (x) { who = ''; }
    var senders = String(props_().getProperty('TODDLE_SENDERS') || '').toLowerCase().split(/[\s,;]+/).filter(Boolean);
    if (!who || senders.indexOf(who) < 0) return noSend_(p, 'sender', 'Your Google account isn’t on the list of people who may send to Toddle, so nothing was sent. The script’s owner adds e-mails to TODDLE_SENDERS in the script’s properties.');
    if (!p.enrolId || !p.urid) return noSend_(p, 'ids', 'AIMS didn’t send an Enrol ID and Applicant ID, so nothing was sent.');
    if (!p.fullName) return noSend_(p, 'name', 'AIMS didn’t send the student’s name, so nothing was sent.');
    cfg = toddleConfig_(p);
    if (cfg.why === 'prod') return noSend_(p, 'config', 'TODDLE_SANDBOX_URL points at live Toddle, so nothing was sent. The test site only ever sends to the Toddle sandbox: put the sandbox address Toddle gives you in Script properties.');
    if (cfg.why) return noSend_(p, 'config', 'The Toddle sandbox isn’t set up yet, so nothing was sent. The script’s owner adds TODDLE_SANDBOX_URL and TODDLE_SANDBOX_TOKEN in Project Settings › Script properties.');
    var plan = toddlePlan_(cfg, p);
    if (plan.why) return noSend_(p, plan.why, plan.text);
    if (plan.match) return already_(p, plan, cfg);
    if (!tokenOk_(p.token, toddleCode_(p))) return confirmPage_(p, plan, cfg);
    var first = p.first || splitName_(p.fullName).first, last = p.last || splitName_(p.fullName).last;
    if (!first || !last) return noSend_(p, 'names', 'The first or last name was empty, so nothing was sent. Press Send to Toddle in AIMS again.');
    var lock = lockOr_(10000); if (!lock) return noSend_(p, 'busy', 'Iris is busy with another job, so nothing was sent. Wait a few seconds, then press Send to Toddle in AIMS again.');
    try { return send_(p, cfg, first, last); } finally { lock.releaseLock(); }
  } catch (err) {
    tlog_(p, 'error', err);
    var k = err && err.kind;
    var text = k === 'key' ? 'Toddle refused the key, so nothing was sent. Ask Toddle for a new sandbox key and put it in TODDLE_SANDBOX_TOKEN.' :
      k === 'busy' ? 'Toddle asked Iris to slow down. Wait a minute, then press Send to Toddle in AIMS again.' :
      k === 'toomany' ? 'Toddle has more students than Iris can check for a duplicate, so nothing was sent.' :
      'Iris couldn’t reach Toddle or understand its answer' + (k && /^http/.test(k) ? ' (' + k.replace('http', 'error ') + ')' : '') + '. Press Send to Toddle in AIMS again; a student already sent is found and not sent twice.';
    return noSend_(p, 'error', text);
  }
}
// The press: checked again under the lock (a second tab may have sent it), then student, read-back, parent.
function send_(p, cfg, first, last) {
  var plan = toddlePlan_(cfg, p);
  if (plan.why) return noSend_(p, plan.why, plan.text);
  if (plan.match) return already_(p, plan, cfg);
  var body = { firstName: first, lastName: last, yearGroupId: String(plan.yg.id), sourceId: p.urid };
  if (p.dob) body.dob = p.dob; if (p.startDate) body.enrollmentDate = p.startDate;
  var g = genderOf_(p.gender); if (g) body.gender = g;
  var nat = nationCode_(p.nationality); if (nat) body.primaryNationality = nat;
  var made = tcall_(cfg, 'post', '/students', body).student || {};
  var sid = made.id ? String(made.id) : '';
  var done = [], bad = [];
  var back = tlist_(cfg, '/students' + qs_({ sourceIds: p.urid }), 'students').filter(function (s) { return String(s.sourceId || '') === p.urid; })[0];
  if (back) { sid = String(back.id); done.push('Student created in ' + cfg.site.label + ': ' + first + ' ' + last + ', ' + plan.yg.name); }
  else if (sid) bad.push('Toddle answered that the student was created, but Iris couldn’t find it again by its AIMS ID. Check in Toddle before sending again.');
  else { tlog_(p, 'create:noid'); return noSend_(p, 'create', 'Toddle took the student but didn’t confirm it, so the parent wasn’t linked. The student may now be in Toddle: look for ' + p.fullName + ' there and link the parent by hand. Don’t press Send to Toddle again for this child.'); }
  if (sid) {
    try {
      if (!p.parentEmail) bad.push('Parent not added: AIMS has no e-mail for this enrolment.');
      else if (plan.parent && plan.parent.many) bad.push('Parent not added: ' + plan.parent.many + ' Toddle parents share that e-mail.');
      else if (plan.parent) { tcall_(cfg, 'put', '/parents/' + encodeURIComponent(plan.parent.parent.id), { addedChildren: [sid] }); done.push('Child added to ' + studentName_(plan.parent.parent) + ', already in Toddle'); }
      else {
        var pn = splitName_(p.parentName), pf = p.pFirst || pn.first, pl = p.pLast || pn.last;
        if (!pf || !pl) bad.push('Parent not added: AIMS has no Parent/Guardian name.');
        else { tcall_(cfg, 'post', '/parents', { firstName: pf, lastName: pl, email: p.parentEmail, children: [sid] }); done.push('Parent ' + pf + ' ' + pl + ' created and linked'); }
      }
    } catch (err) { tlog_(p, 'parent', err); bad.push('The student was created, but the parent wasn’t linked (' + (err.kind === 'key' ? 'Toddle refused the key' : 'Toddle didn’t answer') + '). Link them in Toddle.'); }
  }
  tlog_(p, bad.length ? 'sent:partly' : 'sent');
  return toddlePage_(bad.length ? 'Sent to Toddle, with a gap' : 'Sent to Toddle', p, [steps_(done, bad)], [closeTab_], tell_(p, 'sent', sid));
}
