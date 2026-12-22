/**
 * ISS invoice email: puts one Gmail draft, with SAP's invoice PDFs attached, in the mailbox of whoever is signed in (decision D160).
 *
 * The AIMS button "Invoice email" (invoice/iss-invoice-email.user.js) posts the finished email and the PDFs here. This never sends,
 * keeps nothing, and logs only an outcome. Its own Apps Script project, so Finance grants two things only: making drafts, and
 * seeing which address is signed in. Deploy: Web app, Execute as "User accessing the web app", access "Anyone within ISS".
 */
var SITES = { 'isstest.aimsapp.com': { test: true } }; // live AIMS (iss.aimsapp.com) waits for Liang's say
var DOMAIN_RE = /^[^\s@]+@iss\.edu\.sg$/;
var IMG_OK = 'https://www.iss.edu.sg/';
var MAX_B64 = 12 * 1024 * 1024;

function esc_(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function log_(what) { console.log('invoice-email ' + what); }
function refuse_(why, code) { var e = new Error(why); e.shown = true; e.code = code; return e; }

// Google asks for permission before the first draft and then comes back here without the email
function doGet() {
  return page_('Ready', ['Google has your permission. Close this tab, go back to AIMS and press “Make the draft” again.'], []);
}

function doPost(e) {
  // Someone may untick Gmail on Google's permission screen: this asks again instead of failing. It ends the run, so it stays outside the try.
  if (typeof ScriptApp !== 'undefined' && ScriptApp.requireScopes) ScriptApp.requireScopes(ScriptApp.AuthMode.FULL, ['https://www.googleapis.com/auth/gmail.compose', 'https://www.googleapis.com/auth/userinfo.email']);
  try {
    var user = ''; try { user = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase(); } catch (x) { user = ''; }
    if (!user) throw refuse_('Google didn’t say who is signed in. Sign in to your ISS Google account in Chrome, then try again.', 'nouser');
    if (!DOMAIN_RE.test(user)) throw refuse_('Chrome is signed in to Google as ' + user + ', which isn’t an ISS account. Switch to your ISS account, then try again.', 'domain');
    var p = read_(e), to = p.test ? [user] : p.to, cc = p.test ? [] : p.cc, subject = (p.test ? '[TEST] ' : '') + p.subject;
    var made;
    try { made = Gmail.Users.Drafts.create({ message: { raw: Utilities.base64EncodeWebSafe(mime_(to, cc, subject, p)) } }, 'me'); }
    catch (x) { throw refuse_('Gmail didn’t take it. Try again in a minute, or press “Copy email” in AIMS and attach the PDFs yourself.', 'gmail'); }
    if (!made || !made.id) throw refuse_('Gmail didn’t confirm it. Look in your Gmail drafts before you try again.', 'noid');
    log_('drafted, files ' + p.files.length + (p.test ? ', test' : ''));
    var lines = ['It is in the Gmail drafts of ' + user + '. It has not been sent.'];
    if (p.test) lines.push('Test site: the draft is addressed to you only. On live AIMS it would go to ' + p.to.join(', ') + (p.cc.length ? ', Cc ' + p.cc.join(', ') : '') + '.');
    if (p.html.toLowerCase().indexOf('mailto:' + user + '"') < 0) lines.push('Check the contact details: the email gives families a different address from ' + user + '.');
    return page_('The draft is ready', lines, [['To', to.join(', ')], ['Cc', cc.join(', ') || 'None'], ['Subject', subject], ['Attached', p.files.map(function (f) { return f.name; }).join('\n')]],
      'https://mail.google.com/mail/?authuser=' + encodeURIComponent(user) + '#drafts' + (made.message && made.message.id ? '?compose=' + encodeURIComponent(made.message.id) : ''));
  } catch (err) {
    log_('refused ' + (err && err.shown ? err.code : 'error'));
    return page_('No draft was made', [err && err.shown ? err.message : 'Something went wrong. Reload AIMS and try again, or press “Copy email” there.'], []);
  }
}

// ---------- What AIMS sent, checked ----------
function read_(e) {
  var p = null; try { p = JSON.parse(String(e.parameter.payload)); } catch (x) { p = null; }
  if (!p || typeof p !== 'object' || p.v !== 1) throw refuse_('AIMS didn’t send a complete email. Reload AIMS and try again.', 'payload');
  var site = typeof p.aims === 'string' && Object.prototype.hasOwnProperty.call(SITES, p.aims) ? SITES[p.aims] : null;
  if (!site) throw refuse_('This isn’t switched on for that AIMS site yet.', 'site');
  var addresses = function (v, need) {
    if (!Array.isArray(v) || v.length > 10 || (need && !v.length)) throw refuse_('An address is missing or wrong. Check To and Cc in AIMS.', 'address');
    return v.map(function (a) { if (typeof a !== 'string' || a.length > 254 || !/^[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(a)) throw refuse_('An address is missing or wrong. Check To and Cc in AIMS.', 'address'); return a; });
  };
  var to = addresses(p.to, true), cc = addresses(p.cc == null ? [] : p.cc, false);
  if (typeof p.subject !== 'string' || !p.subject.trim() || p.subject.length > 300 || /[\x00-\x1f\x7f\u2028\u2029]/.test(p.subject)) throw refuse_('The subject is missing or wrong.', 'subject');
  if (typeof p.html !== 'string' || !p.html.trim() || p.html.length > 400000 || !safeHtml_(p.html)) throw refuse_('The email has something in it that this tool doesn’t allow.', 'html');
  if (!Array.isArray(p.files) || !p.files.length || p.files.length > 30) throw refuse_('The invoice PDFs are missing.', 'files');
  var size = 0, files = p.files.map(function (f) {
    var b = f && typeof f.b64 === 'string' ? f.b64 : '', n = f && typeof f.name === 'string' ? f.name : '';
    if (!/^[A-Za-z0-9+\/]+={0,2}$/.test(b) || b.length % 4 || b.indexOf('JVBERi') !== 0) throw refuse_('One of the attachments isn’t a PDF.', 'pdf'); // "%PDF-" in base64
    if (!n || n.length > 200 || /[\x00-\x1f\x7f\u2028\u2029"\\\/]/.test(n)) throw refuse_('One of the PDFs has a name this tool can’t use. Rename it and try again.', 'name');
    size += b.length; return { name: /\.pdf$/i.test(n) ? n : n + '.pdf', b64: b };
  });
  if (size > MAX_B64) throw refuse_('The PDFs are too large together for one email.', 'size');
  return { test: !!site.test, to: to, cc: cc, subject: p.subject.trim(), html: p.html, text: typeof p.text === 'string' ? p.text.slice(0, 100000) : '', files: files };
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
function mime_(to, cc, subject, p) {
  var id = 'iss' + Utilities.getUuid().replace(/-/g, ''), mix = id + 'm', alt = id + 'a', L = [];
  L.push('To: ' + to.join(', ')); if (cc.length) L.push('Cc: ' + cc.join(', '));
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

// ---------- The page in the new tab ----------
function page_(title, lines, facts, link) {
  var html = '<!DOCTYPE html><html lang="en-GB"><head><base target="_top"><meta charset="utf-8"><style>body{margin:0;background:#faf7f5;color:#262626;font:400 15px/24px Montserrat,"Segoe UI",Arial,sans-serif}main{max-width:600px;margin:48px auto;background:#fff;border:1px solid #e9e2e5;border-radius:16px;padding:32px}h1{margin:0 0 12px;font-size:24px;line-height:32px;color:#8B1B3F}p{margin:0 0 12px}dl{margin:20px 0;display:grid;grid-template-columns:88px 1fr;gap:8px 16px}dt{color:#6b6b6b}dd{margin:0;white-space:pre-line;overflow-wrap:anywhere}a{display:inline-block;margin-top:8px;background:#8B1B3F;color:#fff;font-weight:600;text-decoration:none;border-radius:999px;padding:11px 22px}</style></head><body><main><h1>' + esc_(title) + '</h1>'
    + lines.map(function (l) { return '<p>' + esc_(l) + '</p>'; }).join('')
    + (facts.length ? '<dl>' + facts.map(function (f) { return '<dt>' + esc_(f[0]) + '</dt><dd>' + esc_(f[1]) + '</dd>'; }).join('') + '</dl>' : '')
    + (link ? '<a href="' + esc_(link) + '" target="_blank" rel="noopener">Open the draft in Gmail</a>' : '') + '</main></body></html>';
  return HtmlService.createHtmlOutput(html).setTitle(title);
}
