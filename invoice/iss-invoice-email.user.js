// ==UserScript==
// @name         ISS invoice email (test site)
// @namespace    https://github.com/liangyinh-iss/iss-aims-userscript
// @version      0.1.0
// @description  Reads SAP's invoice PDFs on an AIMS application and drafts the ISS fee email in Gmail. Never sends, saves nothing in AIMS.
// @match        https://isstest.aimsapp.com/aimsweb/*
// @match        https://isstest.aimsapp.com/AIMSWEB/*
// @require      https://raw.githubusercontent.com/liangyinh-iss/iss-aims-userscript/main/invoice/vendor/pdfjs.iife.js
// @updateURL    https://raw.githubusercontent.com/liangyinh-iss/iss-aims-userscript/main/invoice/iss-invoice-email.user.js
// @downloadURL  https://raw.githubusercontent.com/liangyinh-iss/iss-aims-userscript/main/invoice/iss-invoice-email.user.js
// @grant        none
// @noframes
// @run-at       document-idle
// ==/UserScript==
/* Decision D160. The PDFs are read in this browser and go only to the ISS web app (apps-script/Code.gs), which puts one draft in the
   mailbox of whoever is signed in to Google. Kept in this browser: the sender's own name, email, phone and usual Cc, nothing about families.
   Any doubt about an amount or a student stops the email; it never guesses an address. */
(function () {
  'use strict';
  const WEB_APP_URL = 'https://script.google.com/a/macros/iss.edu.sg/s/AKfycby-dQjb3-6rVwcmD4F14yD-Pk1eWanLYtqxyPX_DPLwxhDCfarirttKOw7WzwNDMFsWkQ/exec';
  const HOSTS = { 'isstest.aimsapp.com': true }; // live waits for Liang's say
  const PROFILE = '/AIMSWEB/admin/userdatabase/applicantV12/frmApplicantProfile.aspx?strID=';
  const MAX_BYTES = 8 * 1024 * 1024;

  // ---------- Small helpers ----------
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const clean = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cents = (s) => Math.round(parseFloat(String(s).replace(/,/g, '')) * 100); // money is whole cents throughout
  const money = (c) => (c < 0 ? '-' : '') + 'S$' + (Math.abs(c) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const iso = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : ''; };
  const dayMonth = (i) => Number(i.slice(8)) + ' ' + MONTHS[Number(i.slice(5, 7)) - 1];
  const longDate = (i) => dayMonth(i) + ' ' + i.slice(0, 4);
  const shortDate = (i) => Number(i.slice(8)) + ' ' + MONTHS[Number(i.slice(5, 7)) - 1].slice(0, 3) + ' ' + i.slice(0, 4);
  const calendar = (i) => i.replace(/-/g, '') + '/' + new Date(Date.parse(i) + 864e5).toISOString().slice(0, 10).replace(/-/g, '');
  const today = () => window.__issInvoiceToday || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Singapore' }).format(new Date());
  const joinAnd = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const isMail = (s) => /^[^\s@<>"',;:()\\]+@[^\s@<>"',;:()\\]+\.[^\s@<>"',;:()\\]+$/.test(s);
  const mails = (s) => String(s || '').split(/[,;\s]+/).filter(Boolean);
  const words = (s) => clean(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/['’`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').sort().join(' ');
  const sameStudent = (a, b) => !!words(a) && words(a) === words(b);
  const noSuffix = (s) => clean(s).replace(/\s*-\s*\d+\s*(?:ST|ND|RD|TH)\s+C(?:HILD)?\.?$/i, '');
  const titleCase = (s) => clean(s).toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());

  // ---------- Reading one SAP PDF ----------
  async function pdfText(bytes) {
    const task = window.IssPdfjs.getDocument({ data: bytes, verbosity: 0, isEvalSupported: false, disableFontFace: true, useSystemFonts: false });
    try {
      const doc = await task.promise; const out = [];
      for (let p = 1; p <= doc.numPages; p++) {
        const items = (await (await doc.getPage(p)).getTextContent()).items.filter(i => i.str && i.str.trim());
        items.sort((a, b) => b.transform[5] - a.transform[5]);
        const rows = []; // SAP prints labels and values up to 2 points apart, so a row is anything within 4 points
        for (const i of items) { const r = rows[rows.length - 1]; if (r && r.y - i.transform[5] < 4) r.i.push(i); else rows.push({ y: i.transform[5], i: [i] }); }
        for (const r of rows) out.push(clean(r.i.sort((a, b) => a.transform[4] - b.transform[4]).map(i => i.str).join(' ')));
      }
      return out;
    } finally { task.destroy(); }
  }
  const ITEM = /^(\d{1,2} |\d{4,8}-\d{3} ?)(.+?) SGD ?(-?[\d,]+\.\d\d) SGD ?(-?[\d,]+\.\d\d) SGD ?(-?[\d,]+\.\d\d)$/;
  // Returns the invoice, or throws an Error whose message says what is wrong
  function parseInvoice(rows) {
    const all = rows.join('\n'), flat = clean(all);
    const no = /\b(IN|CN) ?(\d{9})\b/.exec(all), due = /DUE DATE ?: ?(\d\d)\.(\d\d)\.(\d{4})/.exec(all);
    const adm = /ADMISSION NO\. ?: ?(.+)/.exec(all), stu = /STUDENT NAME ?: ?(.+)/.exec(all);
    const totals = rows.filter(r => /GST\/TOTAL/.test(r)).map(r => /(-?[\d,]+\.\d\d)$/.exec(r)).filter(Boolean);
    const dueIso = due ? iso(Number(due[3]), Number(due[2]), Number(due[1])) : '';
    const missing = [!no && 'invoice number', !dueIso && 'due date', !adm && 'admission number', !stu && 'student name', !totals.length && 'total'].filter(Boolean);
    if (missing.length) throw new Error('no ' + missing.join(', no ') + ' found');
    const sign = no[1] === 'CN' ? -1 : 1, items = []; let on = false;
    for (const r of rows) {
      if (/\bDESCRIPTION\b/.test(r) && /\bAMOUNT\b/.test(r)) { on = true; continue; }
      if (/GST\/TOTAL|^ISS INTERNATIONAL SCHOOL|^This is a computer|^\d\) |^\d\. /.test(r)) { on = false; continue; }
      const m = ITEM.exec(r); if (m) on = true; else if (!on) continue; // page 2 of a long invoice starts with no column headings
      if (m) items.push({ text: m[2], amt: sign * cents(m[5]) }); else if (/SGD ?-?[\d,]+\.\d\d/.test(r)) throw new Error('a line can’t be read'); else if (items.length) items[items.length - 1].text += ' ' + r;
    }
    const total = sign * cents(totals[totals.length - 1][1]);
    if (!items.length) throw new Error('no fee lines found');
    if (sign < 0 ? total >= 0 : total < 0) throw new Error(sign < 0 ? 'this credit note doesn’t take anything off' : 'this invoice’s total is below zero');
    if (items.reduce((a, i) => a + i.amt, 0) !== total) throw new Error('its lines don’t add up to its total');
    let eb = null;
    if (/early bird/i.test(flat)) {
      const e = /pay by (\d{1,2}) ([A-Za-z]{3})[a-z]* (\d{4}) to enjoy an early bird discount of (\d+(?:\.\d+)?) ?%.{0,60}?\(S\$ ?([\d,]+\.\d\d)/i.exec(flat);
      const mi = e ? MONTHS.findIndex(m => m.slice(0, 3).toLowerCase() === e[2].toLowerCase()) : -1; const by = mi >= 0 ? iso(Number(e[3]), mi + 1, Number(e[1])) : '';
      if (!by) throw new Error('its early-bird discount can’t be read');
      eb = { by, pct: e[4], off: cents(e[5]) };
      if (!(eb.off > 0 && eb.off < total) || eb.by > dueIso) throw new Error('its early-bird discount doesn’t make sense');
    }
    return { no: no[1] + ' ' + no[2], cn: no[1] === 'CN', adm: clean(adm[1]).toUpperCase(), student: noSuffix(stu[1]), due: dueIso, items, total, eb };
  }

  // ---------- Plain fee names (long for the fee lines, short for the invoice list) ----------
  // A name is used only when, without year, grade and instalment, nothing is left of SAP's text but that fee. Order = order in the email.
  const FEES = [
    [/^PLACEMENT TEST( FEE)?$/, 'Placement test', 'placement test'],
    [/^ENROLL?MENT FEE$/, 'Enrolment fee (one time only)', 'enrolment fee'],
    [/^(T F|TUITION( FEES?)?)$/, 'Tuition', 'tuition'],
    [/^(DEVT|DEVELOPMENT) FEE$/, 'Development fee', 'development fee'],
    [/^(FPS|FEE PROTECTION SCHEME)( FEE)?$/, 'Fee Protection Scheme (compulsory)', 'FPS'],
    [/^(ENGLISH AS AN ADDITIONAL LANGUAGE( EAL)?|EAL)( FEE| SUPPORT)?$/, 'English as an Additional Language (EAL) support', 'EAL'],
    [/^TECHNOLOGY( FEE)?$/, 'Technology', 'technology'],
    [/^(SALE OF )?YEARBOOK( FEE)?$/, 'Yearbook', 'yearbook'],
    [/^(PTA|PARENT TEACHER ASSOCIATION)( MEMBERSHIP)?( ANNUAL)?( SUBSCRIPTION)?( FEE)?( PER STUDENT)?$/, 'Parent Teacher Association membership', 'PTA']];
  const DATE = /\b\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}\b/g, YEAR = /(?<![\d\/])(?:20)?(\d\d)\/(?:20)?(\d\d)(?![\d\/])/g;
  const bareFee = (t) => clean(t.toUpperCase().replace(DATE, ' DATE ').replace(YEAR, ' ').replace(/NON-REFUNDABLE/g, ' ').replace(/\b[GK] ?\d{1,2}\b/g, ' ')
    .replace(/\b(1ST|2ND) INSTALMENT\b/g, ' ').replace(/\(?\bTERM \d\b\)?/g, ' ').replace(/\bACAD\.? YEAR\b|\bAY\b|\bYR\b/g, ' ').replace(/[^A-Z0-9%]+/g, ' '));
  function feeName(item, cn) {
    const raw = () => ({ long: clean(item.text), short: clean(item.text), rank: 90, known: false });
    const find = (x) => FEES.findIndex(f => f[0].test(clean(x)));
    let t = bareFee(item.text), i;
    if (cn || /\bREBATE\b/.test(t)) { // "ENROLMENT FEE REBATE (IN35809-126004) - …": what follows REBATE is SAP's own note
      const m = /^(.+?) REBATE\b/.exec(t); i = m ? find(m[1]) : -1; if (i < 0 || item.amt > 0) return raw();
      const n = FEES[i][2] + ' credit'; return { long: n[0].toUpperCase() + n.slice(1), short: n, rank: 80 + i, known: true };
    }
    const family = /\bFAMILY SCHEME\b/.test(t); t = clean(t.replace(/\bFAMILY SCHEME\b/, ' '));
    const cut = /^(\d+)% (?:(DISC|SCHOLARSHIP) )?(.+)$/.exec(t);
    if (cut) { i = find(cut[3]); if (i < 0 || item.amt > 0 || (!cut[2] && !family)) return raw(); const n = cut[1] + '% ' + (cut[2] === 'SCHOLARSHIP' ? 'scholarship' : family ? 'sibling discount' : 'discount') + ' on ' + FEES[i][2]; return { long: n, short: n, rank: i + 0.5, known: true }; }
    const w = /^WAIVER OF (.+?)( SCHOLARSHIP)?$/.exec(t) || /^(.+) WAIVED$/.exec(t);
    if (w) { i = find(w[1]); if (i < 0 || item.amt > 0) return raw(); return { long: FEES[i][1].replace(/ \(.*\)$/, '') + ' waived', short: FEES[i][2] + ' waived', rank: i + 0.6, known: true }; }
    i = find(t); if (i < 0 || family || item.amt < 0) return raw();
    return { long: FEES[i][1], short: FEES[i][2], rank: i, known: true };
  }

  // ---------- From invoices to payments: what stops the email, what to check ----------
  // docs: [{file, inv | error}]; opts: {student, intake, accepted:{no:true}, paid:{amt, due}, today}
  function makePlan(docs, opts) {
    const stop = [], check = [], waiting = []; opts = opts || {};
    docs.filter(d => d.error).forEach(d => stop.push(d.file + ' can’t be used: ' + d.error + '. Remove it, or export it again from SAP.'));
    const invs = docs.filter(d => d.inv).map(d => d.inv);
    if (!invs.length) return { stop, check, waiting, empty: true };
    const seen = {}; invs.forEach(i => { if (seen[i.no] === 1) stop.push(i.no + ' is here twice. Remove one.'); seen[i.no] = (seen[i.no] || 0) + 1; });
    const isWait = (i) => /^WAITING/.test(i.adm); const real = invs.filter(i => !isWait(i)); const main = real[0] || invs[0];
    const other = (real.length ? real : invs).find(i => i.adm !== main.adm || !sameStudent(i.student, main.student));
    if (other) stop.push('These invoices are for two students: ' + main.student + ' (' + main.adm + ') and ' + other.student + ' (' + other.adm + '). Make one email for each.');
    if (real.length) invs.filter(isWait).forEach(i => { waiting.push(i); if (!(opts.accepted || {})[i.no]) stop.push(i.no + ' is under “' + i.adm + '” (' + i.student + '), not ' + main.adm + '. Tick it below if it belongs to this student, or remove it.'); });
    if (opts.student && !sameStudent(main.student, opts.student)) stop.push('The invoices are for ' + main.student + ', but this AIMS page is ' + opts.student + '. Open the right student, or remove these PDFs.');
    if (!opts.student) check.push('This student wasn’t checked against AIMS. Check the name and the address yourself.');
    // Fee lines
    const unknown = []; invs.forEach(i => i.items.forEach(x => { x.fee = feeName(x, i.cn); if (!x.fee.known && !unknown.includes(x.fee.long)) unknown.push(x.fee.long); }));
    unknown.forEach(u => check.push('“' + u + '” is shown in SAP’s words, because this tool doesn’t know that fee.'));
    // Year and grade, taken from the charges (a credit note may name last year)
    const count = (re, from) => { const n = {}; let m; const s = from.map(i => i.items.map(x => x.text).join(' ')).join(' '); while ((m = re.exec(s))) { const k = m[1].toUpperCase() + (m[2] ? '/' + m[2] : ''); n[k] = (n[k] || 0) + 1; } return Object.keys(n).sort((a, b) => n[b] - n[a]); };
    const charges = invs.some(i => !i.cn) ? invs.filter(i => !i.cn) : invs;
    const years = count(YEAR, charges.map(i => ({ items: i.items.map(x => ({ text: x.text.replace(DATE, ' ') })) }))).filter(y => (Number(y.slice(0, 2)) + 1) % 100 === Number(y.slice(3))), grades = count(/\((G ?\d{1,2}|K ?\d)\)/gi, charges).map(g => g.replace(' ', ''));
    const ay = years[0] ? '20' + years[0] : '', grade = grades[0] || '';
    if (years.length > 1) check.push('The invoices name more than one school year (' + years.map(y => '20' + y).join(', ') + '). The email says ' + ay + '.');
    if (grades.length > 1) check.push('The invoices name more than one grade (' + grades.join(', ') + '). The email says ' + grade + '.');
    if (!ay || !grade) check.push('The invoices don’t say the ' + (!ay && !grade ? 'school year or grade' : !ay ? 'school year' : 'grade') + ', so the email leaves it out.');
    const ig = /-(G\d{1,2}|K\d)\b/i.exec(opts.intake || ''), iy = /AY(\d\d)-(\d\d)/i.exec(opts.intake || '');
    if (ig && grade && ig[1].toUpperCase() !== grade) check.push('The invoices say ' + grade + ', but AIMS says ' + ig[1].toUpperCase() + '.');
    if (iy && ay && ay !== '20' + iy[1] + '/' + iy[2]) check.push('The invoices are for ' + ay + ', but AIMS says 20' + iy[1] + '/' + iy[2] + '.');
    // One payment per due date
    const now = opts.today || today(); const pays = [];
    [...new Set(invs.map(i => i.due))].sort().forEach(due => {
      const g = invs.filter(i => i.due === due); const lines = [];
      g.forEach(i => i.items.forEach(x => { const l = lines.find(y => y.name === x.fee.long); if (l) l.amt += x.amt; else lines.push({ name: x.fee.long, amt: x.amt, rank: x.fee.rank }); }));
      const ebs = g.filter(i => i.eb).map(i => i.eb); let eb = null;
      if (ebs.length > 1 && ebs.some(e => e.by !== ebs[0].by || e.pct !== ebs[0].pct)) stop.push('The payment due ' + longDate(due) + ' has two different early-bird offers. Send this one by hand.');
      else if (ebs.length) { eb = { by: ebs[0].by, pct: ebs[0].pct, off: ebs.reduce((a, e) => a + e.off, 0) }; if (eb.by < now) { check.push('The early-bird date (' + longDate(eb.by) + ') has passed, so the email leaves the discount out.'); eb = null; } }
      const p = { due, total: g.reduce((a, i) => a + i.total, 0), lines: lines.sort((a, b) => a.rank - b.rank), eb, credit: g.filter(i => i.cn).reduce((a, i) => a + i.total, 0) };
      const paid = opts.paid && opts.paid.amt > 0 && opts.paid.due === due ? opts.paid.amt : 0;
      if (paid) { p.paid = paid; check.push(money(paid) + ' already paid is taken off the payment due ' + longDate(due) + '.'); p.lines.push({ name: 'Already paid', amt: -paid, rank: 99 }); p.total -= paid; if (p.total <= 0) stop.push('“Already paid” is as much as the whole payment due ' + longDate(due) + '.'); }
      if (p.total < 0 && !paid) stop.push('The payment due ' + longDate(due) + ' comes to ' + money(p.total) + '. A credit can’t be bigger than its payment here, so send this one by hand.');
      if (p.eb && p.total - p.eb.off <= 0 && p.total > 0) stop.push('The early-bird discount is as much as the payment due ' + longDate(due) + '.');
      if (p.total !== 0 || paid) { if (due < now) check.push('The payment due ' + longDate(due) + ' is already past its date.'); pays.push(p); }
      else if (p.credit) check.push('The credit note cancels everything due ' + longDate(due) + ', so that isn’t shown as a payment.');
    });
    if (!pays.length) stop.push('These invoices come to zero, so there is nothing to ask the family to pay.');
    const half = (n) => invs.filter(i => !i.cn).flatMap(i => i.items).filter(x => x.amt > 0 && x.fee.short === 'tuition' && x.fee.known && new RegExp(n + ' INSTALMENT', 'i').test(x.text)).map(x => { YEAR.lastIndex = 0; const m = YEAR.exec(x.text); return m ? m[1] : ''; });
    const fullYear = half('1ST').some(y => half('2ND').includes(y));
    const nonRef = []; invs.forEach(i => { if (!i.cn) i.items.forEach(x => { if (/NON-REFUNDABLE/i.test(x.text) && x.amt > 0 && !nonRef.some(n => n.s === x.fee.short)) nonRef.push({ s: x.fee.short, r: x.fee.rank }); }); });
    return { stop, check, waiting, ay, grade, pays, invs: invs.slice().sort((a, b) => (a.cn - b.cn) || (a.no < b.no ? -1 : 1)), student: main.student, adm: main.adm,
      nonRef: nonRef.sort((a, b) => a.r - b.r).map(n => n.s), fullYear, paid: pays.some(p => p.paid) };
  }

  // ---------- The approved email ----------
  const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const gradeWords = (g) => g ? (g[0] === 'K' ? 'Kindergarten ' : 'Grade ') + g.slice(1) : '';
  const GAP = '<tr><td height="14" style="height:14px;font-size:0;line-height:0">&nbsp;</td></tr>';
  const CARD = '<tr><td bgcolor="#ffffff" style="background-color:#ffffff;border:1px solid #ead9e0;border-radius:20px;padding:24px 22px">';
  const H2 = (t) => '<p style="margin:0 0 16px 0;font-size:19px;line-height:1.2;font-weight:700;color:#700830">' + t + '</p>';
  const cal = (label, name, date) => '<a href="https://calendar.google.com/calendar/render?action=TEMPLATE&amp;text=' + encodeURIComponent('ISS school fees: ' + name) + '&amp;dates=' + calendar(date) + '" style="color:#700830;font-weight:600" target="_blank">' + label + '</a>';
  const subjectOf = (plan, f) => { const p = plan.pays[0]; return f.child + '’s fees' + (plan.ay ? ' for ' + plan.ay : '') + ': ' + money(p.total) + ' due ' + dayMonth(p.due); };
  function step(n, last, title, body) {
    return '<table width="100%" cellpadding="0" cellspacing="0" border="0"><tbody><tr><td width="42" valign="top" style="padding-top:1px"><table cellpadding="0" cellspacing="0" border="0"><tbody><tr><td width="28" height="28" align="center" valign="middle" bgcolor="#700830" style="background-color:#700830;width:28px;height:28px;border-radius:14px;color:#ffffff;font-size:14px;font-weight:700;line-height:28px;text-align:center">' + n + '</td></tr></tbody></table></td>'
      + '<td valign="top" style="padding-bottom:' + (last ? '0' : '22px') + '"><p style="margin:3px 0 6px 0;font-size:16px;font-weight:700;color:#262626">' + title + '</p>' + body + '</td></tr></tbody></table>';
  }
  function payCard(p, i, cls) {
    return '<td ' + cls + '><p style="margin:0 0 6px 0;font-size:13px;color:#6b6b6b">Payment ' + (i + 1) + (i ? '' : '&nbsp; <span style="background-color:#700830;color:#ffffff;font-size:10px;font-weight:700;letter-spacing:0.1em;padding:2px 7px;border-radius:999px">NEXT</span>') + '</p>'
      + '<p style="margin:0;font-size:24px;line-height:1.15;font-weight:700;color:' + (i ? '#262626' : '#700830') + '">' + money(p.total) + '</p><p style="margin:4px 0 0 0;font-size:14px;color:#182830">due <b>' + longDate(p.due) + '</b></p>'
      + (p.eb ? '<p style="margin:8px 0 0 0;font-size:13px;line-height:1.5;color:#a33f00;font-weight:700">or ' + money(p.total - p.eb.off) + ' if paid by ' + dayMonth(p.eb.by) + ', saving ' + money(p.eb.off) + '</p>' : '') + '</td>';
  }
  // f: {greeting, child, returning, name, email, phone}
  function render(plan, f) {
    const P = plan.pays, n = P.length, steps = NUM[n + 1] || String(n + 1), g = gradeWords(plan.grade), child = esc(f.child);
    const full = P.reduce((a, p) => a + p.total, 0), off = P.reduce((a, p) => a + (p.eb ? p.eb.off : 0), 0);
    let cards = '';
    for (let i = 0; i < n; i += 2) {
      const line = i ? 'border-top:1px solid #ead9e0;' : '';
      cards += '<tr>' + (i + 1 < n ? payCard(P[i], i, 'width="50%" valign="top" style="' + line + 'padding:14px 10px 14px 0"') + payCard(P[i + 1], i + 1, 'width="50%" valign="top" style="' + line + 'padding:14px 0 14px 10px;border-left:1px solid #ead9e0"')
        : payCard(P[i], i, 'colspan="2" valign="top" style="' + line + 'padding:14px 0"')) + '</tr>';
    }
    const list = P.map((p, i) => step(i + 2, i === n - 1, 'Pay ' + money(p.total) + ' by ' + dayMonth(p.due),
      (p.eb ? '<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 12px 0"><tbody><tr><td bgcolor="#ffffff" style="background-color:#ffffff;border:2px solid #fa6308;border-radius:12px;padding:12px 14px"><p style="margin:0 0 2px 0;font-size:12px;letter-spacing:0.1em;font-weight:700;color:#a33f00">EARLY-BIRD DISCOUNT</p><p style="margin:0;font-size:15px;line-height:1.5;color:#262626"><b>Pay ' + money(p.total - p.eb.off) + ' by ' + dayMonth(p.eb.by) + ' and save ' + money(p.eb.off) + '</b>, ' + esc(p.eb.pct) + '% off tuition.</p><p style="margin:6px 0 0 0;font-size:13px">' + cal('Add the early-bird date to my calendar', 'payment ' + (i + 1) + ' (early-bird)', p.eb.by) + '</p></td></tr></tbody></table>' : '')
      + '<p style="margin:0;font-size:13px;line-height:1.8;color:#555555">' + p.lines.map(l => esc(l.name) + ': ' + (l.amt === 0 ? 'S$0.00' : money(l.amt))).join('<br>') + '</p>'
      + '<p style="margin:8px 0 0 0;font-size:13px">' + cal('Add to my calendar', 'payment ' + (i + 1), p.due) + '</p>')).join('');
    const note = (t) => '<p style="margin:0 0 10px 0;font-size:14px;line-height:1.6;color:#262626">' + t + '</p>';
    const credits = P.map((p, i) => p.credit < 0 ? note('<b>Credit note.</b> Your credit of ' + money(-p.credit) + ' is already taken off Payment ' + (i + 1) + '. It can only be used for that payment and can’t be refunded.') : '').join('');
    const later = P.map((p, i) => p.eb ? 'Payment ' + (i + 1) + ' is ' + money(p.total - p.eb.off) + ' until ' + dayMonth(p.eb.by) + ', and ' + money(p.total) + ' after that.' : (i ? 'Payment ' + (i + 1) + ' is ' + money(p.total) + '.' : '')).filter(Boolean).join(' ');
    const invs = plan.invs.map(v => { const s = [...new Set(v.items.map(x => x.fee.short))].join(', '); return '<b style="color:#262626">' + v.no + '</b>&nbsp; ' + esc(s.charAt(0).toUpperCase() + s.slice(1)) + ', ' + money(v.total); }).join('<br>');
    const box = (a, b) => '<table width="100%" cellpadding="0" cellspacing="0" border="0"><tbody><tr><td bgcolor="#ffffff" style="background-color:#ffffff;border:' + a + '">' + b + '</td></tr></tbody></table>';
    const space = '<table width="100%" cellpadding="0" cellspacing="0" border="0"><tbody><tr><td height="12" style="height:12px;font-size:0;line-height:0">&nbsp;</td></tr></tbody></table>';
    const LAB = 'width="170" valign="top" style="width:170px;box-sizing:border-box;padding:14px 20px 14px 0;', LAB2 = 'font-size:11px;letter-spacing:0.08em;font-weight:700;color:#6b6b6b;line-height:22px"';
    return '<div dir="ltr"><table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#faf7f5" style="background-color:#faf7f5"><tbody><tr><td align="center" style="padding:20px 8px"><table width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;font-family:Montserrat,Arial,Helvetica,sans-serif;color:#262626"><tbody>'
      + '<tr><td style="padding:4px 8px 16px 8px"><img src="https://www.iss.edu.sg/wp-content/uploads/2024/07/iss-logo.png" width="170" height="80" alt="ISS International School, Singapore Campus" style="display:block;width:170px;height:80px;border:0"></td></tr>'
      + CARD + '<p style="margin:0 0 10px 0;font-size:12px;letter-spacing:0.1em;font-weight:600;color:#6b6b6b">' + (plan.ay ? 'AY' + plan.ay + ' ' : '') + 'SCHOOL FEES' + (g ? '&nbsp; |&nbsp; ' + g.toUpperCase() : '') + '</p>'
      + '<p style="margin:0 0 12px 0;font-size:24px;line-height:1.25;font-weight:700;color:#700830">' + child + '’s fees' + (plan.ay ? ' for ' + plan.ay : '') + ', in ' + steps + ' simple steps</p>'
      + '<p style="margin:0 0 20px 0;font-size:15px;line-height:1.6;color:#262626">Dear ' + esc(f.greeting) + ', we are delighted that ' + child + (f.returning ? ' is continuing with us' : ' is joining us') + (g ? ' in ' + g : '') + (plan.ay ? ' for the ' + plan.ay + ' academic year' : '') + '.</p>'
      + '<table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:2px solid #700830"><tbody>' + cards + '</tbody></table>'
      + ('<p style="margin:16px 0 0 0;font-size:13px;color:#6b6b6b">' + (plan.paid ? 'Still to pay' : plan.fullYear ? 'Total for the year' : 'Total of these invoices') + ': ' + money(full) + (off ? '&nbsp; (or ' + money(full - off) + ' with the early-bird saving)' : '') + '</p>') + '</td></tr>' + GAP
      + CARD + H2(steps.charAt(0).toUpperCase() + steps.slice(1) + ' steps')
      + step(1, false, 'Sign your e-contract', '<p style="margin:0;font-size:14px;line-height:1.6">We can only accept fees once it is signed. Did not receive it? <a href="mailto:admissions@iss.edu.sg?subject=E-contract%20request" style="color:#700830;font-weight:600" target="_blank">Ask our Admissions Team</a>.</p>')
      + list + '<p style="margin:16px 0 0 0;font-size:12px;color:#6b6b6b">All amounts include 9% GST where it applies.</p></td></tr>' + GAP
      + CARD + H2('Please note before you pay') + note('<b>Fees are payable for the full year.</b> The year’s fees are due in full on enrolment, even if a student leaves during the year.')
      + (plan.nonRef.length ? note('<b>Some fees are non-refundable:</b> ' + esc(joinAnd(plan.nonRef)) + '.') : '') + credits
      + note('<b>Late payment.</b> Interest of 8% per month applies to payments received after the due date, as set out on the invoices.')
      + '<p style="margin:0;font-size:14px;line-height:1.6;color:#262626"><b>Already paid?</b> Thank you. You only need to complete the steps still outstanding.</p></td></tr>' + GAP
      + CARD + H2('How to pay') + '<p style="margin:0 0 10px 0;font-size:14px;line-height:1.6">Please quote this reference with every payment:</p>'
      + '<table cellpadding="0" cellspacing="0" border="0" style="margin:0 0 18px 0"><tbody><tr><td bgcolor="#ffffff" style="background-color:#ffffff;border:1px dashed #c9a3b2;border-radius:10px;padding:10px 16px;font-family:&#39;Courier New&#39;,Courier,monospace;font-size:17px;font-weight:700;letter-spacing:0.04em;color:#182830">' + esc(plan.adm + ' ' + plan.student.toUpperCase()) + '</td></tr></tbody></table>'
      + box('2px solid #700830;border-radius:14px;padding:16px', '<p style="margin:0 0 2px 0;font-size:11px;letter-spacing:0.1em;font-weight:700;color:#700830">RECOMMENDED&nbsp; |&nbsp; INSTANT, FROM A SINGAPORE BANK</p><p style="margin:0 0 14px 0;font-size:17px;font-weight:700;color:#262626">PayNow</p><p style="margin:0;font-size:13px;line-height:1.6">In your banking app, choose PayNow, then UEN. Pay to UEN <b>201316975E</b> and enter the reference above.' + (later ? ' ' + later : '') + '</p>') + space
      + box('1px solid #ead9e0;border-radius:14px;padding:14px 16px', '<p style="margin:0 0 4px 0;font-size:15px;font-weight:700;color:#262626">Credit card</p><p style="margin:0 0 10px 0;font-size:13px;line-height:1.6;color:#555555">Through our partner CardUp. Any CardUp fee is shown before you confirm.</p><table cellpadding="0" cellspacing="0" border="0"><tbody><tr><td style="border:2px solid #700830;border-radius:999px"><a href="https://www.cardup.co/personal/discover/make/iss" style="display:inline-block;padding:8px 18px;font-size:13px;font-weight:700;color:#700830;text-decoration:none" target="_blank">Pay by card with CardUp</a></td></tr></tbody></table>') + space
      + box('1px solid #ead9e0;border-radius:14px;padding:14px 16px', '<p style="margin:0 0 8px 0;font-size:15px;font-weight:700;color:#262626">Bank transfer, including from overseas</p><p style="margin:0;font-size:13px;line-height:1.8;color:#555555">Account name: <span style="color:#262626">ISS International School Pte. Ltd.</span><br>Bank: <span style="color:#262626">DBS Bank</span><br>Account number: <span style="color:#262626">003-922508-3</span><br>Bank code: <span style="color:#262626">7171</span>&nbsp; |&nbsp; Branch code: <span style="color:#262626">003</span><br>SWIFT: <span style="color:#262626">DBSSSGSG</span></p>') + '</td></tr>' + GAP
      + '<tr><td bgcolor="#ffffff" style="background-color:#ffffff;border:1px solid #ead9e0;border-radius:20px;padding:20px 22px"><p style="margin:0 0 10px 0;font-size:11px;letter-spacing:0.1em;font-weight:700;color:#6b6b6b">YOUR INVOICES (ATTACHED)</p><p style="margin:0;font-size:13px;line-height:1.9;color:#555555">' + invs + '</p>'
      + '<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:20px;border-top:2px solid #700830"><tbody><tr><td style="padding:16px 0 4px 0"><p style="margin:0;font-size:17px;font-weight:700;color:#700830">Questions?</p><p style="margin:2px 0 0 0;font-size:14px;line-height:1.6;color:#555555">Reply to this email, or contact the right team directly.</p></td></tr></tbody></table>'
      + '<table width="100%" cellpadding="0" cellspacing="0" border="0"><tbody>' + (f.name || f.email || f.phone ? '<tr><td ' + LAB + 'border-bottom:1px solid #ead9e0;' + LAB2 + '>FEES AND PAYMENTS</td><td valign="top" style="padding:14px 0;border-bottom:1px solid #ead9e0;font-size:14px;line-height:22px;color:#262626">'
        + [f.name ? '<b>Finance, ' + esc(f.name) + '</b>' : '<b>Finance</b>', f.email ? '<a href="mailto:' + esc(f.email) + '" style="color:#700830;text-decoration:none;font-weight:600" target="_blank">' + esc(f.email) + '</a>' : '', f.phone ? '<span style="color:#700830;font-weight:600">' + esc(f.phone) + '</span>' : ''].filter(Boolean).join('<br>') + '</td></tr>' : '')
      + '<tr><td ' + LAB + LAB2 + '>E-CONTRACT AND JOINING ISS</td><td valign="top" style="padding:14px 0;font-size:14px;line-height:22px;color:#262626"><b>Admissions Team</b><br><a href="mailto:admissions@iss.edu.sg" style="color:#700830;text-decoration:none;font-weight:600" target="_blank">admissions@iss.edu.sg</a></td></tr></tbody></table></td></tr>' + GAP
      + '<tr><td style="padding:4px 12px 8px 12px;font-size:11px;line-height:1.6;color:#6b6b6b"><p style="margin:0 0 2px 0;font-weight:700;font-style:italic;color:#700830">Educating to Make a Difference</p><p style="margin:0">ISS International School, 21 Preston Road, Singapore 109355&nbsp; |&nbsp; <a href="tel:+6564754188" style="color:#6b6b6b" target="_blank">+65 6475 4188</a></p></td></tr></tbody></table></td></tr></tbody></table></div>';
  }
  function plainText(html) {
    const d = new DOMParser().parseFromString(html.replace(/<br>/g, '\n').replace(/<\/(p|tr|table)>/g, '\n</$1>'), 'text/html');
    return (d.body.textContent || '').replace(/\u00a0/g, ' ').split('\n').map(clean).filter((l, i, a) => l || a[i - 1]).join('\n').trim();
  }
  if (typeof module === 'object' && module && module.exports) { module.exports = { parseInvoice, makePlan, render, subjectOf, sameStudent, money }; return; }

  // ---------- The page ----------
  if (!HOSTS[location.hostname] || document.getElementById('iss-invoice')) return;
  const q = (s) => document.querySelector(s), field = (id) => q('[id$="_CtrlAppACA1_' + id + '"]'), valOf = (e) => e ? clean(e.value) : '';
  const isApp = /\/frmAppACA\.aspx$/i.test(location.pathname) && !!field('txtFullname');
  const isHome = /\/AdminHome(V\d+)?\.aspx$/i.test(location.pathname);
  if (!isApp && !isHome) return;

  const h = (tag, at, ...kids) => { const e = document.createElement(tag); Object.keys(at || {}).forEach(k => { const v = at[k]; if (v == null || v === false) return; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); }); e.append(...kids.flat().filter(x => x != null && x !== false)); return e; };
  const ME = 'iss-invoice-sender'; let me = {}; try { me = JSON.parse(localStorage.getItem(ME) || '{}') || {}; } catch (e) { me = {}; }
  const st = { docs: [], accepted: {}, busy: 0, plan: null, html: '', family: 'none', preferred: '', paidDue: '', drafted: '', adm: '', aims: {} };
  const host = h('div', { id: 'iss-invoice' }); const root = host.attachShadow({ mode: 'open' });
  const CSS = ':host{all:initial}*{box-sizing:border-box}button,input,select{font:inherit;color:inherit}.open{position:fixed;right:24px;bottom:24px;z-index:2147483000;background:#8B1B3F;color:#fff;border:0;border-radius:999px;padding:12px 22px;font:600 14px/20px Montserrat,"Segoe UI",sans-serif;box-shadow:0 4px 14px rgba(35,55,70,.28);cursor:pointer}.open:hover,.go:hover:enabled{background:#721634}'
    + 'dialog{width:min(1240px,calc(100vw - 48px));height:min(900px,calc(100vh - 48px));max-width:none;max-height:none;padding:0;border:0;border-radius:16px;background:#fff;color:#262626;font:400 14px/20px Montserrat,"Segoe UI",sans-serif;overflow:hidden}dialog[open]{display:grid;grid-template:auto minmax(0,1fr) auto/minmax(380px,440px) minmax(0,1fr)}dialog::backdrop{background:rgba(35,55,70,.45)}'
    + 'header{grid-column:1/-1;display:flex;align-items:center;gap:16px;padding:16px 24px;border-bottom:1px solid #e9e2e5}h2{margin:0;font-size:20px;line-height:28px;color:#8B1B3F}header p{margin:0;color:#6b6b6b;flex:1}.form{overflow:auto;padding:20px 24px;border-right:1px solid #e9e2e5}.view{background:#faf7f5;overflow:hidden;display:grid}iframe{width:100%;height:100%;border:0}.none{align-self:center;justify-self:center;max-width:320px;text-align:center;color:#6b6b6b;padding:24px}'
    + 'footer{grid-column:1/-1;display:flex;align-items:center;justify-content:flex-end;gap:20px;padding:14px 24px;border-top:1px solid #e9e2e5}footer p{margin:0;flex:1;color:#233746}h3{margin:24px 0 10px;font-size:15px;line-height:22px;color:#233746}h3:first-child{margin-top:0}.drop{display:block;border:1.5px dashed #cdbfc6;border-radius:12px;padding:18px;text-align:center;cursor:pointer;background:#faf7f5}.drop.over,.drop:focus-within{border-color:#8B1B3F;background:#f7edf1}.drop b{color:#8B1B3F;text-decoration:underline}.drop input{position:absolute;width:1px;height:1px;opacity:0}.drop span{display:block;color:#6b6b6b;font-size:13px}'
    + 'ul{list-style:none;margin:10px 0 0;padding:0}.docs li{display:flex;gap:10px;align-items:baseline;padding:7px 0;border-bottom:1px solid #f0eaec;font-variant-numeric:tabular-nums}.docs .n{font-weight:600}.docs .d{flex:1;color:#6b6b6b;font-size:13px}.link{border:0;background:none;padding:4px 0;color:#8B1B3F;font-weight:600;text-decoration:underline;cursor:pointer}.link:disabled{color:#a39ba0;text-decoration:none;cursor:default}'
    + '.box{border-radius:10px;padding:12px 14px;margin-top:14px}.box p,.box li{margin:0;padding:3px 0}.box ul{margin:4px 0 0}.stop{background:#fdecec;color:#8a1c1c}.look{background:#fef0e5;color:#7a3e00}.box b{font-weight:700}label.f{display:block;margin-top:12px;font-weight:600;font-size:13px;color:#233746}label.f input,label.f select{display:block;width:100%;height:40px;margin-top:4px;padding:0 12px;border:1px solid #cdbfc6;border-radius:8px;background:#fff;font-weight:400;font-size:14px;color:#262626}.two{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}.tick{display:flex;gap:8px;align-items:flex-start;margin-top:8px}.tick input{width:16px;height:16px;margin:2px 0 0;accent-color:#8B1B3F}'
    + '.go{border:0;border-radius:999px;background:#8B1B3F;color:#fff;font-weight:600;padding:11px 22px;cursor:pointer}.go:disabled{background:#e9e2e5;color:#6b6b6b;cursor:default}:focus-visible{outline:2px solid #233746;outline-offset:2px}[hidden]{display:none!important}@media(max-width:900px){dialog[open]{grid-template:auto auto minmax(300px,1fr) auto/1fr;overflow:auto}.form{border:0}}';
  const inp = (label, at) => { const i = h('input', Object.assign({ type: 'text', autocomplete: 'off', oninput: () => { i.dataset.own = '1'; refresh(); } }, at)); return { el: h('label', { class: 'f' }, label, i), i }; };
  const F = { to: inp('To'), cc: inp('Cc'), subject: inp('Subject'), greeting: inp('Greeting', { value: 'Parent(s)/Guardian' }), child: inp('Child’s name in the email'), paid: inp('Already paid (S$)', { inputmode: 'decimal', placeholder: '0.00' }),
    name: inp('Your name', { value: me.name || '' }), email: inp('Your email', { value: me.email || '', type: 'email' }), phone: inp('Your phone', { value: me.phone || '' }), team: inp('Colleagues to copy every time', { value: me.team || '' }) };
  const isNew = h('select', { onchange: () => refresh() }, h('option', { value: 'new' }, 'New to ISS'), h('option', { value: 'old' }, 'Returning'));
  const takeOff = h('select', { onchange: () => { if (takeOff.value) st.paidDue = takeOff.value; refresh(); } });
  const file = h('input', { type: 'file', accept: 'application/pdf,.pdf', multiple: true, 'aria-label': 'Invoice PDFs', onchange: () => { const l = Array.from(file.files); file.value = ''; add(l); } });
  const drop = h('label', { class: 'drop' }, file, h('b', {}, 'Choose the invoice PDFs'), ' or drop them here', h('span', {}, 'All of this student’s invoices and credit notes'));
  const docs = h('ul', { class: 'docs' }), count = h('p', { style: 'margin:8px 0 0;color:#6b6b6b' }), stop = h('div', { class: 'box stop', role: 'alert', hidden: true }), waits = h('div', {}), look = h('div', { class: 'box look', hidden: true }), cc = h('div', {}), signer = h('p', { style: 'margin:4px 0 0;color:#6b6b6b', hidden: true });
  const view = h('div', { class: 'view' }), note = h('p', { role: 'status' }), who = h('p', {});
  const go = h('button', { type: 'button', class: 'go', disabled: true, onclick: draft }, 'Make the draft'), copy = h('button', { type: 'button', class: 'link', disabled: true, onclick: copyMail }, 'Copy email'), goTo = h('button', { type: 'button', class: 'link', hidden: true, onclick: () => { if (st.missing) { st.missing.scrollIntoView({ block: 'center' }); st.missing.focus(); } } }, 'Go to it');
  const dlg = h('dialog', { 'aria-label': 'Invoice email' }, h('header', {}, h('h2', {}, 'Invoice email'), who, h('button', { type: 'button', class: 'link', onclick: () => dlg.close() }, 'Close')),
    h('div', { class: 'form' }, h('h3', {}, 'Invoices from SAP'), drop, docs, count, stop, waits, look, h('h3', {}, 'Who it goes to'), F.to.el, signer, cc, F.cc.el, F.team.el,
      h('h3', {}, 'What it says'), F.subject.el, F.greeting.el, h('div', { class: 'two' }, F.child.el, h('label', { class: 'f' }, 'Student is', isNew), F.paid.el, h('label', { class: 'f' }, 'Take it off', takeOff)),
      h('h3', {}, 'Your details, for the family’s questions'), F.name.el, h('div', { class: 'two' }, F.email.el, F.phone.el), h('p', { style: 'margin:8px 0 0;color:#6b6b6b' }, 'Remembered in this browser, with the colleagues you copy.')),
    view, h('footer', {}, note, goTo, copy, go));
  root.append(h('style', {}, CSS), h('button', { type: 'button', class: 'open', onclick: openPanel }, 'Invoice email'), dlg); document.body.append(host);
  ['dragover', 'dragenter'].forEach(n => dlg.addEventListener(n, e => { e.preventDefault(); drop.classList.add('over'); }));
  dlg.addEventListener('dragleave', e => { if (!e.relatedTarget) drop.classList.remove('over'); });
  dlg.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); add(Array.from(e.dataTransfer.files || [])); });
  ['name', 'email', 'phone', 'team'].forEach(k => F[k].i.addEventListener('change', () => { try { localStorage.setItem(ME, JSON.stringify({ name: clean(F.name.i.value), email: clean(F.email.i.value), phone: clean(F.phone.i.value), team: clean(F.team.i.value) })); } catch (e) { /* private window: typed again next time */ } }));

  // ---------- What AIMS knows ----------
  function readAims() {
    if (!isApp) return {};
    const s = field('cboPURID'), o = s && s.selectedIndex >= 0 ? s.options[s.selectedIndex] : null, intake = q('[id$="_ASPxPageTabMain_lblIntakeID"]');
    return { student: valOf(field('txtFullname')), app: valOf(field('txtAppID')), urid: valOf(field('txtURID')), intake: intake ? clean(intake.textContent) : '', signerId: o && /^URID?\d+$/i.test(o.value) ? o.value : '', signer: o && o.value && !/^-/.test(o.text) ? clean(o.text) : '' };
  }
  async function readFamily(a) {
    if (!/^URID?\d+$/i.test(a.urid)) return null;
    const r = await fetch(PROFILE + encodeURIComponent(a.urid), { credentials: 'same-origin', signal: AbortSignal.timeout(15000) }); if (!r.ok) return null;
    const d = new DOMParser().parseFromString(await r.text(), 'text/html'), t = d.querySelector('table[id$="GVResultUserFamLnk_DXMainTable"]'), hd = d.querySelector('tr[id*="GVResultUserFamLnk_DXHeadersRow"]');
    const pref = d.querySelector('[id$="_txtPrefName"]'); const out = { preferred: pref ? clean(pref.getAttribute('value')) : '', rows: null };
    if (!t || !hd) return out;
    const cols = Array.from(hd.cells).map(c => clean(c.textContent)), at = (re) => cols.findIndex(c => re.test(c));
    const ix = { id: at(/^ID$/i), name: at(/^Full Name$/i), rel: at(/^Relationship$/i), mail: at(/^E-?Mail$/i) }; if (ix.name < 0 || ix.mail < 0) return out;
    out.rows = Array.from(t.querySelectorAll('tr[id*="DXDataRow"]')).map(tr => { const g = (k) => ix[k] >= 0 && tr.cells[ix[k]] ? clean(tr.cells[ix[k]].textContent) : ''; return { id: g('id'), name: g('name'), rel: g('rel'), mail: g('mail') }; }).filter(x => x.name);
    return out;
  }
  // Everything that belongs to one family's email. Called whenever the AIMS student, the signer or the invoices' student changes.
  function startAfresh() {
    [F.to, F.cc, F.subject, F.child, F.paid, F.greeting].forEach(x => { x.i.value = ''; delete x.i.dataset.own; delete x.i.dataset.aims; });
    F.greeting.i.value = 'Parent(s)/Guardian'; isNew.value = 'new'; st.accepted = {}; st.paidDue = ''; st.drafted = ''; note.textContent = '';
    if (st.family === 'ok') F.to.i.value = st.signer.mail;
    if (st.preferred) { F.child.i.value = st.preferred; F.child.i.dataset.aims = '1'; }
  }
  const syncTicks = () => { const l = mails(F.cc.i.value).map(m => m.toLowerCase()); cc.querySelectorAll('input').forEach(b => { b.checked = l.includes(b.dataset.mail); }); };
  async function openPanel() {
    const a = readAims(); dlg.showModal();
    if (JSON.stringify(a) === JSON.stringify(st.aims) && st.family !== 'none' && st.family !== 'unread') return refresh();
    const again = JSON.stringify(a) === JSON.stringify(st.aims); // the list couldn't be read last time: try again, keep what was typed
    st.aims = a; who.textContent = a.student ? a.student + (a.app ? ' · ' + a.app : '') : 'No AIMS student open'; st.family = a.student ? 'reading' : 'home'; st.signer = null; st.preferred = ''; cc.replaceChildren();
    if (!again) startAfresh(); refresh();
    if (!a.student) return;
    let f = null; try { f = await readFamily(a); } catch (e) { f = null; }
    if (st.aims !== a) return;
    const rows = f && f.rows, s = rows && (a.signerId ? rows.find(r => r.id.toUpperCase() === a.signerId.toUpperCase()) : rows.filter(r => a.signer && sameStudent(r.name, a.signer)).length === 1 ? rows.find(r => sameStudent(r.name, a.signer)) : null);
    st.family = !rows || !rows.length ? 'unread' : !s ? 'nosigner' : isMail(s.mail) ? 'ok' : 'nomail'; st.signer = s; st.preferred = f && f.preferred || '';
    if (st.family === 'ok' && !F.to.i.dataset.own) F.to.i.value = s.mail;
    if (st.preferred && !F.child.i.dataset.own) { F.child.i.value = st.preferred; F.child.i.dataset.aims = '1'; }
    cc.replaceChildren(...(rows || []).filter(r => r !== s && isMail(r.mail) && (!r.rel || /mother|father|parent|guardian/i.test(r.rel))).map(r => {
      const b = h('input', { type: 'checkbox', 'data-mail': r.mail.toLowerCase(), onchange: () => { const l = mails(F.cc.i.value).filter(m => m.toLowerCase() !== r.mail.toLowerCase()); if (b.checked) l.push(r.mail); F.cc.i.value = l.join(', '); refresh(); } });
      return h('label', { class: 'tick' }, b, h('span', {}, 'Add ' + r.name + (r.rel ? ' (' + r.rel + ')' : '') + ' to Cc')); }));
    refresh();
  }

  // ---------- The PDFs ----------
  async function add(files) {
    st.busy++; note.textContent = ''; refresh();
    for (const f of files) {
      const d = { file: f.name };
      try {
        if (f.size > MAX_BYTES) throw new Error('it is too large');
        const b = new Uint8Array(await f.arrayBuffer()); d.b64 = b64(b); d.size = b.length;
        let rows; try { rows = await pdfText(b); } catch (e) { throw new Error('it can’t be read as a PDF'); }
        d.inv = parseInvoice(rows);
      } catch (e) { d.error = e && e.message || 'it can’t be read'; }
      st.docs.push(d);
    }
    st.busy--; refresh();
  }
  function b64(u) { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }

  // ---------- Keeping the panel true to its inputs ----------
  const allCc = () => mails(F.cc.i.value).concat(mails(F.team.i.value)).filter((m, i, a) => a.findIndex(x => x.toLowerCase() === m.toLowerCase()) === i);
  const setOnce = (f, v) => { if (!f.i.dataset.own) f.i.value = v; };
  function refresh() {
    const paidRaw = clean(F.paid.i.value).replace(/^S?\$ ?/i, ''), paidOk = !paidRaw || /^\d[\d,]*(\.\d{1,2})?$/.test(paidRaw), paid = paidRaw && paidOk ? cents(paidRaw) : 0;
    const real = st.docs.filter(d => d.inv && !/^WAITING/.test(d.inv.adm)), adms = [...new Set(real.map(d => d.inv.adm))];
    if (!st.busy && ((st.adm && !st.docs.length) || (adms.length === 1 && st.adm && adms[0] !== st.adm))) { st.adm = ''; startAfresh(); return refresh(); }
    if (adms.length === 1) st.adm = adms[0];
    syncTicks(); signer.textContent = st.family === 'ok' && F.to.i.value.trim().toLowerCase() === st.signer.mail.toLowerCase() ? st.signer.name + ', who signs the contract in AIMS' : ''; signer.hidden = !signer.textContent;
    const base = { student: st.aims.student, intake: st.aims.intake, accepted: st.accepted }; let plan = makePlan(st.docs, base);
    const pays = plan.pays || []; if (!paid) st.paidDue = ''; else if (!st.paidDue && pays.length) st.paidDue = pays[0].due;
    const lost = !!paid && !!pays.length && !pays.some(p => p.due === st.paidDue);
    takeOff.replaceChildren(...(lost ? [h('option', { value: '' }, 'Choose')] : []), ...pays.map((p, i) => h('option', { value: p.due }, 'Payment ' + (i + 1) + ', due ' + dayMonth(p.due)))); takeOff.value = lost ? '' : st.paidDue || (pays[0] ? pays[0].due : '');
    if (paid && !lost) plan = makePlan(st.docs, Object.assign({ paid: { amt: paid, due: st.paidDue } }, base));
    const stops = plan.stop.slice(), checks = plan.check.slice();
    if (lost) stops.push('The payment that “Already paid” came off isn’t here any more. Choose where to take it off.');
    if (!paidOk) stops.push('“Already paid” needs an amount like 500.00.');
    if (st.docs.reduce((a, d) => a + (d.size || 0), 0) > MAX_BYTES) stops.push('These PDFs are too large together for one email.');
    const toList = mails(F.to.i.value), ccList = allCc(), badMail = toList.concat(ccList).filter(m => !isMail(m));
    if (st.family === 'unread') checks.push('AIMS’s family list couldn’t be read, so type the address yourself.');
    if (st.family === 'nosigner') checks.push('AIMS doesn’t show which parent signs the contract, so type the address yourself.');
    if (st.family === 'nomail') checks.push('AIMS has no email for ' + st.signer.name + ', who signs the contract. Type the address yourself.');
    if (st.family === 'ok' && !toList.some(m => m.toLowerCase() === st.signer.mail.toLowerCase())) checks.push('“To” isn’t the contract signer’s address in AIMS.');
    const ready = !plan.empty && !stops.length && !st.busy;
    if (plan.student) setOnce({ i: F.child.i.dataset.aims ? { dataset: { own: 1 } } : F.child.i }, titleCase(plan.student));
    const f = { greeting: clean(F.greeting.i.value) || 'Parent(s)/Guardian', child: clean(F.child.i.value) || titleCase(plan.student || ''), returning: isNew.value === 'old', name: clean(F.name.i.value), email: clean(F.email.i.value), phone: clean(F.phone.i.value) };
    if (ready) setOnce(F.subject, subjectOf(plan, f)); else if (!F.subject.i.dataset.own) F.subject.i.value = '';
    if (ready && F.subject.i.dataset.own && !(F.subject.i.value.includes(money(plan.pays[0].total)) && F.subject.i.value.includes(dayMonth(plan.pays[0].due)))) checks.push('You typed the subject yourself. Check its amount and date.');
    if (st.drafted) checks.push('You already made a draft for this student at ' + st.drafted + '. If you make another, delete the old one in Gmail.');
    const html = ready ? render(plan, f) : ''; st.plan = plan;
    if (html !== st.html || !view.firstChild) { st.html = html; view.replaceChildren(html ? h('iframe', { title: 'Email preview', sandbox: '', srcdoc: '<!DOCTYPE html><meta charset="utf-8"><body style="margin:0">' + html }) : h('p', { class: 'none' }, st.busy ? 'Reading the PDFs…' : plan.empty && !stops.length ? 'The email appears here once you add the invoices.' : 'The email appears here once the points in red are sorted.')); }
    docs.replaceChildren(...st.docs.map(d => h('li', {}, h('span', { class: 'n' }, d.inv ? d.inv.no : d.file), h('span', { class: 'd' }, d.inv ? 'due ' + shortDate(d.inv.due) + ', ' + d.inv.student : 'not used'), d.inv ? h('span', {}, money(d.inv.total)) : null,
      h('button', { type: 'button', class: 'link', 'aria-label': 'Remove ' + (d.inv ? d.inv.no : d.file), onclick: () => { st.docs = st.docs.filter(x => x !== d); if (d.inv) delete st.accepted[d.inv.no]; refresh(); } }, 'Remove'))));
    const ok = st.docs.filter(d => d.inv).length; count.textContent = st.busy ? 'Reading the PDFs…' : ok ? ok + (ok === 1 ? ' PDF' : ' PDFs') + ' read, ' + money(st.docs.reduce((a, d) => a + (d.inv ? d.inv.total : 0), 0)) + ' in total. Is that every invoice and credit note?' : ''; count.hidden = !count.textContent;
    const fill = (el, head, list) => { const t = list.join('\n'); if (el.dataset.t === t) return; el.dataset.t = t; el.hidden = !list.length; el.replaceChildren(...(list.length ? [h('b', {}, head), h('ul', {}, list.map(x => h('li', {}, x)))] : [])); };
    fill(stop, 'Sort this out first', stops); fill(look, 'Please check', plan.empty ? checks.filter(c => !/wasn’t checked/.test(c)) : checks);
    waits.replaceChildren(...plan.waiting.map(i => { const b = h('input', { type: 'checkbox', onchange: () => { st.accepted[i.no] = b.checked; refresh(); } }); b.checked = !!st.accepted[i.no]; return h('label', { class: 'tick' }, b, h('span', {}, i.no + ' (' + money(i.total) + ') belongs to this student')); }));
    const need = [!toList.length && 'a To address', badMail.length && 'a valid address instead of ' + badMail[0], !f.name && 'your name', !isMail(f.email) && 'your email', !f.phone && 'your phone'].filter(Boolean), offline = /DEPLOYMENT_ID/.test(WEB_APP_URL) && !window.__issInvoiceToday;
    st.missing = !toList.length || badMail.length ? F.to.i : !f.name ? F.name.i : !isMail(f.email) ? F.email.i : !f.phone ? F.phone.i : null; goTo.hidden = !ready || !st.missing;
    copy.disabled = !ready; go.disabled = !ready || !!need.length || st.family === 'reading' || offline;
    if (ready) note.textContent = st.done && st.done === st.html + F.to.i.value ? note.textContent : st.family === 'reading' ? 'Reading the family list in AIMS…' : offline ? 'Drafts aren’t connected yet. Use “Copy email” for now.' : need.length ? 'Still needed: ' + joinAnd(need) + '.' : 'Makes a draft in your Gmail with the PDFs attached. You check it and send it.'; else if (!plan.empty || stops.length) note.textContent = '';
  }

  // ---------- Handing over ----------
  function draft() {
    if (go.disabled) return;
    const name = 'iss-invoice-' + Date.now(), tab = window.open('about:blank', name);
    if (!tab) { note.textContent = 'Chrome blocked the new tab. Allow pop-ups for AIMS, then press again.'; return; }
    const payload = { v: 1, aims: location.hostname, app: st.aims.app || '', to: mails(F.to.i.value), cc: allCc(), subject: clean(F.subject.i.value), html: st.html, text: plainText(st.html), files: st.docs.filter(d => d.inv).map(d => ({ name: d.file, b64: d.b64 })) };
    const form = h('form', { method: 'post', action: WEB_APP_URL, target: name, 'accept-charset': 'UTF-8', hidden: true }, h('input', { type: 'hidden', name: 'payload', value: JSON.stringify(payload) }));
    document.body.append(form); form.submit(); form.remove();
    st.drafted = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); st.done = st.html + F.to.i.value; refresh(); note.textContent = 'Opened in a new tab. Check there that the draft was made, then send it from Gmail.';
  }
  async function copyMail() {
    const t = plainText(st.html);
    try { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([st.html], { type: 'text/html' }), 'text/plain': new Blob([t], { type: 'text/plain' }) })]); st.done = st.html + F.to.i.value; note.textContent = 'Copied. Paste it into a new Gmail message, then add the address, the subject and the PDFs.'; }
    catch (e) { note.textContent = 'Copy didn’t work. Click in this window and try again.'; }
  }
})();
