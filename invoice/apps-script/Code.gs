/**
 * ISS invoice email: sends one email with SAP's invoice PDFs attached, or puts it in Gmail's drafts, for whoever is signed in (decision D160).
 *
 * The AIMS button "Generate Invoicing Email" (the invoice part of iss-aims-restyle.user.js) posts the finished email and the PDFs here.
 * Its own Apps Script project, so Finance grants two things only: writing and sending mail, and seeing which address is signed in.
 * Three guards on a send:
 *  - the person saw the address in AIMS first: AIMS says which one it showed, and any other signed-in account is refused;
 *  - only AIMS can ask: a key per person, told to the AIMS page alone, so no other website can make someone's browser send;
 *  - never twice: each invoice is marked before it is sent, under a lock. Sending it again needs the time of the earlier sending.
 * Kept, in the person's own user properties: the key, and per invoice a hash and a time. Logs hold only an outcome.
 * Deploy: Web app, Execute as "User accessing the web app", access "Anyone within ISS".
 */
var SITES = { 'isstest.aimsapp.com': { test: true }, 'iss.aimsapp.com': { test: false } }; // test: everything goes to the signed-in person only. Live (Liang, 23 Dec 2026): the real To and Cc
var DOMAIN_RE = /^[^\s@]+@iss\.edu\.sg$/;
var IMG_OK = 'https://www.iss.edu.sg/';
var MAX_B64 = 12 * 1024 * 1024;
var SCOPES = ['https://www.googleapis.com/auth/gmail.compose', 'https://www.googleapis.com/auth/userinfo.email'];
var KEEP_MARKS = 2000;

function esc_(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function log_(what) { console.log('invoice-email ' + what); }
function refuse_(why, code) { var e = new Error(why); e.shown = true; e.code = code; return e; }
function own_(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
function site_(aims) { return typeof aims === 'string' && own_(SITES, aims) ? SITES[aims] : null; }
// Someone may untick Gmail on Google's permission screen: this asks again instead of failing. It ends the run, so it stays outside any try.
function permission_() { if (typeof ScriptApp !== 'undefined' && ScriptApp.requireScopes) ScriptApp.requireScopes(ScriptApp.AuthMode.FULL, SCOPES); }
function user_() {
  var user = ''; try { user = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase(); } catch (x) { user = ''; }
  if (!user) throw refuse_('Google didn’t say who is signed in. Sign in to your ISS Google account in Chrome, then try again.', 'nouser');
  if (!DOMAIN_RE.test(user)) throw refuse_('Chrome is signed in to Google as ' + user + ', which isn’t an ISS account. Switch to your ISS account, then try again.', 'domain');
  return user;
}
function key_() {
  var props = PropertiesService.getUserProperties(), k = props.getProperty('key');
  if (!k) { k = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); props.setProperty('key', k); }
  return k;
}

// AIMS asks which account this is (check=1). Google's permission screen also comes back here.
function doGet(e) {
  permission_();
  var q = e && e.parameter || {};
  if (q.check !== '1') return page_('Ready', ['Google has your permission. Close this window, go back to AIMS and press the button again.'], []);
  var tell = teller_(q.aims, q.ref);
  try {
    if (!site_(q.aims)) throw refuse_('This isn’t switched on for that AIMS site yet.', 'site');
    var user = user_(), key = key_();
    return page_('Your Google account', ['AIMS will send from ' + user + '.', 'You can close this window and go back to AIMS.'], [], null, tell({ state: 'ready', from: user, key: key }));
  } catch (err) { return refused_(err, tell); }
}

function doPost(e) {
  permission_();
  var p = null; try { p = JSON.parse(String(e.parameter.payload)); } catch (x) { p = null; }
  var tell = teller_(p && p.aims, p && p.ref);
  try {
    if (!p || typeof p !== 'object' || p.v !== 2 || (p.mode !== 'send' && p.mode !== 'draft')) throw refuse_('AIMS didn’t send a complete email. Reload AIMS and try again.', 'payload');
    var site = site_(p.aims); if (!site) throw refuse_('This isn’t switched on for that AIMS site yet.', 'site');
    var user = user_(), key = key_();
    if (p.key !== key || String(p.from || '').trim().toLowerCase() !== user) {
      var other = String(p.from || '').trim().toLowerCase() !== user; log_('refused ' + (other ? 'wrongfrom' : 'badkey'));
      return page_('Nothing was sent', [other ? 'Google is signed in as ' + user + ' in this Chrome, not the address shown in AIMS. Go back to AIMS to choose.' : 'AIMS needed to check your Google account again. Go back to AIMS and press the button once more.'], [], null, tell({ state: other ? 'wrongfrom' : 'badkey', from: user, key: key }));
    }
    var m = read_(p, site), to = m.test ? [user] : m.to, cc = m.test ? [] : m.cc, subject = (m.test ? '[TEST] ' : '') + m.subject;
    var raw = Utilities.base64EncodeWebSafe(mime_(user, to, cc, subject, m)), facts = [['To', to.join(', ')], ['Cc', cc.join(', ') || 'None'], ['Subject', subject], ['Attached', m.files.map(function (f) { return f.name; }).join('\n')]];
    return p.mode === 'draft' ? draft_(user, raw, m, facts, tell) : send_(user, raw, m, facts, tell);
  } catch (err) { return refused_(err, tell); }
}
function refused_(err, tell) {
  log_('refused ' + (err && err.shown ? err.code : 'error'));
  var why = err && err.shown ? err.message : 'Something went wrong. Reload AIMS and try again.';
  var code = err && err.shown ? err.code : '';
  return page_(code === 'busy' ? 'Nothing was sent just now' : 'Nothing was sent', code === 'busy' || code === 'maybe' ? [why] : [why, 'No draft was made.'], [], null, tell({ state: 'refused', why: why, busy: code === 'busy' }));
}
function clientError_(x) { var c = x && x.details && Number(x.details.code); return c >= 400 && c < 500; }

function draft_(user, raw, m, facts, tell) {
  var made; try { made = Gmail.Users.Drafts.create({ message: { raw: raw } }, 'me'); }
  catch (x) { throw refuse_(clientError_(x) ? 'Gmail didn’t accept this email.' : 'Gmail didn’t answer. Look in your Gmail drafts before you try again.', clientError_(x) ? 'gmail' : 'maybe'); }
  if (!made || !made.id) throw refuse_('Gmail didn’t confirm it. Look in your Gmail drafts before you try again.', 'maybe');
  log_('drafted, files ' + m.files.length + (m.test ? ', test' : ''));
  var link = 'https://mail.google.com/mail/?authuser=' + encodeURIComponent(user) + '#drafts' + (made.message && made.message.id ? '?compose=' + encodeURIComponent(made.message.id) : '');
  return page_('The draft is ready', ['It is in the Gmail drafts of ' + user + '. It has not been sent.'].concat(testLine_(m)), facts, [link, 'Open the draft in Gmail'], tell({ state: 'drafted', from: user, at: Date.now(), link: link }));
}
function testLine_(m) { return m.test ? ['Test site: this goes to you only, not to the family.'] : []; }

function send_(user, raw, m, facts, tell) {
  var lock = LockService.getUserLock(), got = false; try { got = lock.tryLock(30000); } catch (x) { got = false; }
  if (!got) throw refuse_('An earlier email is still being sent. Wait a minute, then look in your Sent folder.', 'busy');
  try {
    var props = PropertiesService.getUserProperties(), keys = m.invoices.map(function (n) { return (m.test ? 't:' : 'i:') + hash_(n); }), old = {}, sent = 0, open = 0;
    keys.forEach(function (k) { old[k] = props.getProperty(k); var r = /^([se]):(\d+)$/.exec(old[k] || ''); if (r && r[1] === 's') sent = Math.max(sent, +r[2]); if (r && r[1] === 'e') open = Math.max(open, +r[2]); });
    var before = Math.max(sent, open);
    if (before && m.again !== before) {
      log_(open ? 'unsure before' : 'already'); var at = 'on ' + Utilities.formatDate(new Date(before), 'Asia/Singapore', 'd MMM yyyy, HH:mm');
      return open ? page_('It may have been sent', ['An earlier try ' + at + ' didn’t finish. Nothing was sent now. Look in the Sent folder of ' + user + '.'], [], null, tell({ state: 'unsure', from: user, at: before }))
        : page_('Nothing was sent', ['These invoices were already sent from ' + user + ' ' + at + '.'], [], null, tell({ state: 'already', from: user, at: before }));
    }
    var now = Math.max(Date.now(), before + 1), back = function () { keys.forEach(function (k) { if (old[k]) props.setProperty(k, old[k]); else props.deleteProperty(k); }); }; // later than before, so an "again" can be used once
    try { prune_(props); keys.forEach(function (k) { props.setProperty(k, 'e:' + now); }); }
    catch (x) { try { back(); } catch (y) { /* nothing was sent: at worst the next try asks to look in Sent */ } throw refuse_('Google couldn’t keep a record of this sending. Try again in a minute.', 'record'); }
    var made = null, err = null; try { made = Gmail.Users.Messages.send({ raw: raw }, 'me'); } catch (x) { err = x; }
    if (err && clientError_(err)) { back(); throw refuse_('Gmail didn’t accept this email.', 'gmail'); }
    if (err || !made || !made.id) { log_('unsure'); return page_('It may have been sent', ['Gmail didn’t confirm it. Look in the Sent folder of ' + user + ' before you try again.'], facts, null, tell({ state: 'unsure', from: user, at: now })); }
    try { keys.forEach(function (k) { props.setProperty(k, 's:' + now); }); } catch (x) { log_('record not finished'); } // still marked: a second press is stopped either way
    log_('sent, files ' + m.files.length + (m.test ? ', test' : ''));
    var mail = 'https://mail.google.com/mail/?authuser=' + encodeURIComponent(user) + '#all/' + encodeURIComponent(made.id);
    return page_('Sent', ['Sent from ' + user + '. It is in your Sent folder.'].concat(testLine_(m)), facts, [mail, 'Open the email in Gmail'], tell({ state: 'sent', from: user, at: now, link: mail }));
  } finally { try { lock.releaseLock(); } catch (x) { /* it lapses by itself; the answer above stands */ } }
}
function hash_(n) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, n)).slice(0, 27); }
// User properties hold about 500 KB; the oldest marks go first
function prune_(props) {
  var all = props.getProperties(), marks = Object.keys(all).filter(function (k) { return /^[it]:/.test(k); }); if (marks.length <= KEEP_MARKS) return;
  marks.sort(function (a, b) { return Number(all[a].slice(2)) - Number(all[b].slice(2)); }).slice(0, marks.length - KEEP_MARKS + 200).forEach(function (k) { props.deleteProperty(k); });
}

// ---------- What AIMS sent, checked ----------
function read_(p, site) {
  var addresses = function (v, need) {
    if (!Array.isArray(v) || v.length > 10 || (need && !v.length)) throw refuse_('An address is missing or wrong. Check To and Cc in AIMS.', 'address');
    return v.map(function (a) { if (typeof a !== 'string' || a.length > 254 || !/^[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(a)) throw refuse_('An address is missing or wrong. Check To and Cc in AIMS.', 'address'); return a; });
  };
  var to = addresses(p.to, true), cc = addresses(p.cc == null ? [] : p.cc, false);
  if (typeof p.subject !== 'string' || !p.subject.trim() || p.subject.length > 300 || /[\x00-\x1f\x7f\u2028\u2029]/.test(p.subject)) throw refuse_('The subject is missing or wrong.', 'subject');
  if (typeof p.html !== 'string' || !p.html.trim() || p.html.length > 400000 || !safeHtml_(p.html)) throw refuse_('The email has something in it that this tool doesn’t allow.', 'html');
  if (!Array.isArray(p.files) || !p.files.length || p.files.length > 30) throw refuse_('The invoice PDFs are missing.', 'files');
  if (!Array.isArray(p.invoices) || !p.invoices.length || p.invoices.length > 30 || !p.invoices.every(function (n) { return typeof n === 'string' && /^(IN|CN)\d{9}$/.test(n); })) throw refuse_('The invoice numbers are missing or wrong. Reload AIMS and try again.', 'invoices');
  var size = 0, files = p.files.map(function (f) {
    var b = f && typeof f.b64 === 'string' ? f.b64 : '', n = f && typeof f.name === 'string' ? f.name : '';
    if (!/^[A-Za-z0-9+\/]+={0,2}$/.test(b) || b.length % 4 || b.indexOf('JVBERi') !== 0) throw refuse_('One of the attachments isn’t a PDF.', 'pdf'); // "%PDF-" in base64
    if (!n || n.length > 200 || /[\x00-\x1f\x7f\u2028\u2029"\\\/]/.test(n)) throw refuse_('One of the PDFs has a name this tool can’t use. Rename it and try again.', 'name');
    size += b.length; return { name: /\.pdf$/i.test(n) ? n : n + '.pdf', b64: b };
  });
  if (size > MAX_B64) throw refuse_('The PDFs are too large together for one email.', 'size');
  return { test: !!site.test, to: to, cc: cc, subject: p.subject.trim(), html: p.html, text: typeof p.text === 'string' ? p.text.slice(0, 100000) : '', files: files,
    invoices: p.invoices.filter(function (n, i, a) { return a.indexOf(n) === i; }), again: typeof p.again === 'number' ? p.again : 0 };
}
// Only the tags, attributes and addresses the approved email uses
var TAGS_ = ['a', 'b', 'br', 'div', 'i', 'img', 'p', 'span', 'strong', 'em', 'table', 'tbody', 'td', 'tr', 'h1', 'h2', 'h3', 'ul', 'ol', 'li', 'html', 'body', 'head', 'meta'];
var ATTRS_ = ['align', 'alt', 'bgcolor', 'border', 'cellpadding', 'cellspacing', 'charset', 'colspan', 'dir', 'height', 'href', 'lang', 'src', 'style', 'target', 'title', 'valign', 'value', 'width'];
function safeHtml_(html) {
  var rest = html.replace(/<!doctype html>/i, '').replace(/<(\/?)([A-Za-z][A-Za-z0-9]*)((?:\s+[A-Za-z][A-Za-z-]*\s*=\s*"[^"<>]*")*)\s*\/?>/g, function (all, close, tag, attrs) {
    tag = tag.toLowerCase(); if (TAGS_.indexOf(tag) < 0) return '<';
    var bad = false, m, re = /([A-Za-z][A-Za-z-]*)\s*=\s*"([^"]*)"/g;
    while ((m = re.exec(attrs))) {
      var a = m[1].toLowerCase(), v = m[2].replace(/&amp;/g, '&');
      if (ATTRS_.indexOf(a) < 0) bad = true;
      else if (a === 'src' && (tag !== 'img' || v.indexOf(IMG_OK) !== 0)) bad = true;
      else if (a === 'href' && !/^(https:\/\/|mailto:|tel:)[^\s]*$/i.test(v)) bad = true;
      else if (a === 'style' && /url\s*\(|expression|@import|behavior|\\|\/\*/i.test(v.replace(/&#39;/g, "'"))) bad = true;
      else if (a === 'style' && /&(?!#39;|quot;)/.test(v)) bad = true;
    }
    return bad ? '<' : '';
  });
  return rest.indexOf('<') < 0;
}

// ---------- The message ----------
function utf8b64_(s) { return Utilities.base64Encode(s, Utilities.Charset.UTF_8); }
function wrap_(b) { return b.replace(/(.{76})(?=.)/g, '$1\r\n'); }
// RFC 2047: encoded words of at most 75 characters, never splitting a character
function header_(s) {
  if (/^[\x20-\x7e]*$/.test(s) && s.indexOf('=?') < 0) return s;
  var out = [], cur = '';
  Array.from(s).forEach(function (c) { if (unescape(encodeURIComponent(cur + c)).length > 42) { out.push(cur); cur = ''; } cur += c; });
  out.push(cur);
  return out.map(function (w) { return '=?UTF-8?B?' + utf8b64_(w) + '?='; }).join('\r\n ');
}
function mime_(from, to, cc, subject, p) {
  var id = 'iss' + Utilities.getUuid().replace(/-/g, ''), mix = id + 'm', alt = id + 'a', L = [];
  L.push('From: ' + from, 'To: ' + to.join(', ')); // named, so a different default “send as” address in that Gmail isn't used
  if (cc.length) L.push('Cc: ' + cc.join(', '));
  L.push('Subject: ' + header_(subject), 'MIME-Version: 1.0', 'Content-Type: multipart/mixed; boundary="' + mix + '"', '');
  L.push('--' + mix, 'Content-Type: multipart/alternative; boundary="' + alt + '"', '');
  L.push('--' + alt, 'Content-Type: text/plain; charset="UTF-8"', 'Content-Transfer-Encoding: base64', '', wrap_(utf8b64_(p.text || 'Please open this email in a mail app that shows formatting.')));
  L.push('--' + alt, 'Content-Type: text/html; charset="UTF-8"', 'Content-Transfer-Encoding: base64', '', wrap_(utf8b64_(p.html)), '--' + alt + '--', '');
  p.files.forEach(function (f) {
    var ascii = /^[\x20-\x7e]*$/.test(f.name), fn = ascii ? 'filename="' + f.name + '"' : 'filename="invoice.pdf"; filename*=UTF-8\'\'' + encodeURIComponent(f.name).replace(/['()*]/g, function (c) { return '%' + c.charCodeAt(0).toString(16).toUpperCase(); });
    L.push('--' + mix, 'Content-Type: application/pdf', 'Content-Disposition: attachment; ' + fn, 'Content-Transfer-Encoding: base64', '', wrap_(f.b64));
  });
  L.push('--' + mix + '--', '');
  return L.join('\r\n');
}

// ---------- Telling AIMS, and the page in the small window ----------
// The AIMS page that opened this window hears what happened: that host only, with the ref it gave. Anyone else hears nothing.
function teller_(aims, ref) {
  var ok = !!site_(aims) && typeof ref === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(ref);
  return function (msg) {
    if (!ok) return ''; msg.type = 'iss-invoice'; msg.ref = ref;
    return '<script>(function(){try{var w=window.top.opener;if(w)w.postMessage(' + JSON.stringify(msg).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029') + ',' + JSON.stringify('https://' + aims) + ');}catch(x){}})();</' + 'script>';
  };
}
function page_(title, lines, facts, link, tell) {
  var html = '<!DOCTYPE html><html lang="en-GB"><head><base target="_top"><meta charset="utf-8"><style>body{margin:0;background:#faf7f5;color:#262626;font:400 15px/24px Montserrat,"Segoe UI",Arial,sans-serif}main{max-width:600px;margin:24px auto;background:#fff;border:1px solid #e9e2e5;border-radius:16px;padding:32px}h1{margin:0 0 12px;font-size:24px;line-height:32px;color:#8B1B3F}p{margin:0 0 12px}dl{margin:20px 0;display:grid;grid-template-columns:88px 1fr;gap:8px 16px}dt{color:#6b6b6b}dd{margin:0;white-space:pre-line;overflow-wrap:anywhere}a{display:inline-block;margin-top:8px;background:#8B1B3F;color:#fff;font-weight:600;text-decoration:none;border-radius:999px;padding:11px 22px}</style></head><body><main><h1>' + esc_(title) + '</h1>'
    + lines.map(function (l) { return '<p>' + esc_(l) + '</p>'; }).join('')
    + (facts.length ? '<dl>' + facts.map(function (f) { return '<dt>' + esc_(f[0]) + '</dt><dd>' + esc_(f[1]) + '</dd>'; }).join('') + '</dl>' : '')
    + (link ? '<a href="' + esc_(link[0]) + '" target="_blank" rel="noopener">' + esc_(link[1]) + '</a>' : '') + '</main>' + (tell || '') + '</body></html>';
  return HtmlService.createHtmlOutput(html).setTitle(title);
}
