// ==UserScript==
// @name         ISS AIMS restyle (test site)
// @namespace    iss-iris
// @version      1.38.1
// @homepageURL  https://github.com/liangyinh-iss/iss-aims-userscript
// @updateURL    https://raw.githubusercontent.com/liangyinh-iss/iss-aims-userscript/main/iss-aims-restyle.user.js
// @downloadURL  https://raw.githubusercontent.com/liangyinh-iss/iss-aims-userscript/main/iss-aims-restyle.user.js
// @description  Shows the AIMS test site in the ISS Design System, arranged around the next step (decisions D84, D88), with a side menu built from AIMS's own menu. Restyles and rearranges only: every button clicks AIMS's own control.
// @match        https://isstest.aimsapp.com/aimsweb/*
// @match        https://isstest.aimsapp.com/AIMSWEB/*
// @require      https://raw.githubusercontent.com/liangyinh-iss/iss-aims-userscript/main/invoice/vendor/pdfjs.lazy.js
// @grant        none
// @run-at       document-start
// ==/UserScript==
/* Google Drive is a trademark of Google LLC.
   Rules (D84, proposals/aims-userscript.md):
   - Never change a form value, submit a form, call the network or move an AIMS element.
     Exception 1 (D99): the Google Drive row's "Generate" posts the application's App ID, Applicant ID, name, date of birth and
     intake to DRIVE_APP_URL in a new tab, on Liang's click only, by a form the script makes (never AIMS's form).
     Exception 2 (D101): the row's "Paste link" fills Other 1 from the clipboard on Liang's click only; nothing is saved until
     Liang presses Save. "Open" only opens the address held in Other 1 in a new tab.
     Exception 3 (D103, Liang 8 Dec 2026): when the web app page that a Generate click opened sends back the folder and ARC links
     (checked: origin, one-time ref, App ID, link shapes), the script fills empty Other 1 and Other 2 and, only if the application
     had no other unsaved changes, presses AIMS's own Save; it then reads both fields back.
     Exception 4 (D108, Liang 8 Dec 2026): on a host with file on, "Open" with new Folder-grid uploads reads each new row's
     Download link (same-origin GET, AIMS's own session), posts the files to DRIVE_APP_URL into the tab the click opened, and keeps
     the row IDs the web app reports filed in localStorage (ids only). It never clicks a grid link, saves or posts AIMS's form.
   Exception 6 (D123, Liang 11 Dec 2026): on a fresh open of Application Management (referrer not that page) with "Online Application Submitted?" not ALL,
     the script ticks ALL and presses AIMS's own Search once, so applications not submitted online are listed. Nothing is saved or sent.
   Exception 5 (D119, Liang 10 Dec 2026): on a saved application, three tick boxes (School Transfer Form, EAL, Credit Recovery) rewrite the General tab's Conditions text
     (the ticked lines, then "Payment of all applicable fees") and tick Conditional Offer?; "No extra conditions" writes the fees line. Never saves: Liang presses Save.
     Save and Print and Print only stop with a message while Conditions is empty (the letter would print an empty numbered line).
   - D119: while AIMS's intake window (frmAppProgExt.aspx) is open, the record's Save, Submit, Approve, Reject and Apply for Programme
     wait. Closed by its Close button, AIMS's own refresh runs (never stopped by the "Leave site?" question). Closed any other way, the
     record is loaded fresh from its own address (a GET, never a re-post); with unsaved edits Liang chooses to reload. Nothing is written.
   - D124 (Liang 13 Dec 2026): presses that wait on AIMS show a pressed state, a top bar after 0.4 s, a skeleton or veil for page changes and a
     wait notice past 10 s. A second press of the same control while its request is open is dropped (it made duplicates); a field's own
     AutoPostBack no longer raises the record's "Leave site?" question (the edits stay marked unsaved). Nothing else AIMS sends changes.
   - D140 (Liang 16 Dec 2026): every DevExpress grid keeps its header table at AIMS's fixed column widths, so headings sit over their columns;
     a column whose heading word or unbroken value is cut is widened (inline width of AIMS's sizing rows, both tables, never narrower, at most 360 px).
   - D141 (Liang 16 Dec 2026): the student profile (frmCustProfile.aspx?strID=) gets the application record's frame: band, profile and On this
     page panel, Enrolments and applications panel. Every button clicks AIMS's own; Back, Clear, Delete and Save and create new enrolment ask first.
     v1.32.1: AIMS writes two-word grid headings with a line break ("Enrol<br>Status"); column names now also match without spaces, so the
     status reads "In-Progress" instead of the row's one-letter Status code.
   - D143 (Liang 21 Dec 2026): the enrolment record (frmEnrolACA.aspx?strID=, not in a pop-up) gets the same frame: band with the After
     enrolment counts and Open application, profile and On this page panel (Actions: Refresh, Clear, and the enrolment changes AIMS has on,
     each asked first), After enrolment panel with B22's lines. A pop-up enrolment keeps the B21 to B23 layout.
   - D117: AIMS's own "Record Saved!" alert shows as a toast (bottom right, 60 s, close cross; D125: also from AIMS's same-origin pop-up frames such as the Folder's New dialog, so this script now runs in frames and does only that there); every other alert, confirm and prompt is AIMS's own.
   - D122 (Liang 11 Dec 2026): Approve and Reject ask once in Iris's dialog; that press alone answers AIMS's own "Confirm to Approve/Reject
     Application?" yes (exact text, for that click only). The script starts at document-start only to swallow AIMS's printed
     "Application Approved." after such a press; the toast comes from the reloaded Approval Status. Everything else waits for the page.
     Exception 5 (D120, Liang 10 Dec 2026): on a host with toddle on (the test site only), the enrolment record's "Send to Toddle" posts
     that enrolment's IDs, name, date of birth, gender, nationality, intake, start date, Parent/Guardian and e-mail to DRIVE_APP_URL in a
     new tab, on Liang's click only. The web app shows what it will send and sends nothing before its own press. AIMS is not changed.
     Exception 6 (D128, Liang 14 Dec 2026): on a host with contract on (both sites since Liang's card, 14 Dec 2026), an Approved application's
     "Request Contract & Invoice" reads the applicant profile's family list (a same-origin GET) and posts the application's facts and
     that list to DRIVE_APP_URL in a new tab, on Liang's click only. The web app shows the Student ID it will use and writes the
     enrolment Sheet row and a Gmail draft (never sent) only on its own press. AIMS is not changed.
     Exception 7 (D131, Liang 14 Dec 2026): the same block's "Save rebates" writes the chosen rebates into the application's Other 3
     ("Rebates") and, when nothing else on the page is unsaved, presses AIMS's own Save, on Liang's click only. The post gains them.
     Exception 8 (D133, Liang 15 Dec 2026): in an applicant's Folder dialog, "Upload files" (Liang's press, then a file pick) presses AIMS's
     own Save before Uploading, posts each picked file to AIMS's own upload page (same-origin GET of its form, then that form with the file),
     and calls AIMS's ReloadUpload() and Close. Nothing runs without the press.
     Exception 9 (D160, Liang 22 Dec 2026; live 23 Dec 2026): "Invoice email" reads the SAP invoice PDFs the person drops in, reads AIMS's own family
     list and application (same-origin GETs), and posts the finished email to the "ISS invoice email" web app on their press only. Nothing in AIMS changes.
   - Added buttons click the AIMS control they stand for, found fresh at click time.
   - Delete, Archive and contract revert-to-Pending need a second click.
   - If AIMS's page is not as expected, leave it as AIMS drew it and warn once. */
/* ==== INVOICE EMAIL (D160), start. Independent of the restyle below; tests/invoice cuts this part out by these two lines. ==== */
/* Decision D160. The PDFs are read in this browser and go only to the ISS web app (apps-script/Code.gs), which sends one
   email, or puts it in Gmail's drafts, for whoever is signed in to Google. The person sees that address before anything can be pressed,
   the web app refuses any other account, and it never sends the same invoices twice unless asked to. Kept in this browser: the sender's
   own name, email, phone and Google account, nothing about families. Any doubt about an amount or a student stops the email; it never
   guesses an address. */
(function () {
  'use strict';
  const WEB_APP_URL = 'https://script.google.com/a/macros/iss.edu.sg/s/AKfycby-dQjb3-6rVwcmD4F14yD-Pk1eWanLYtqxyPX_DPLwxhDCfarirttKOw7WzwNDMFsWkQ/exec';
  const INVOICE_HOSTS = { 'isstest.aimsapp.com': true, 'iss.aimsapp.com': true }; // live since 23 Dec 2026 (Liang). Code.gs has its own list, SITES: both must name a host
  const PROFILE = '/AIMSWEB/admin/userdatabase/applicantV12/frmApplicantProfile.aspx?strID=', APPLICATION = '/AIMSWEB/admin/custom/ISS/app/frmAppACA.aspx?strID=';
  const MAX_BYTES = 8 * 1024 * 1024, WAIT_MS = 90000, GOOGLE = /^https:\/\/(script\.google\.com|[a-z0-9-]+(\.[a-z0-9-]+)*\.googleusercontent\.com)$/, TITLE = 'Generate Invoicing Email';
  const GMAIL = '<svg viewBox="3 8 42 32" aria-hidden="true" focusable="false"><path d="M45 16.2l-5 2.75-5 4.75L35 40h7c1.657 0 3-1.343 3-3z" fill="#4caf50"/><path d="M3 16.2l3.614 1.71L13 23.7V40H6c-1.657 0-3-1.343-3-3z" fill="#1e88e5"/><path d="M35 11.2L24 19.45 13 11.2 12 17l1 6.7 11 8.25 11-8.25L36 17z" fill="#e53935"/><path d="M3 12.298V16.2l10 7.5V11.2L9.876 8.859A4.3 4.3 0 0 0 7.298 8C4.924 8 3 9.924 3 12.298z" fill="#c62828"/><path d="M45 12.298V16.2l-10 7.5V11.2l3.124-2.341A4.3 4.3 0 0 1 40.702 8C43.076 8 45 9.924 45 12.298z" fill="#fbc02d"/></svg>'; // Google's Gmail logo, unaltered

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
  // SAP's "BILL TO": the name has its own row, which also holds SAP's right-hand labels. A credit note prints no "BILL TO", only the name beside its date.
  function billName(rows) {
    const bare = (x) => clean(x.replace(/(?:^|\s)(?:DATE|DUE DATE|INVOICE NO\.?|CREDIT NOTE NO\.?|ADMISSION NO\.?|STUDENT NAME) ?:.*$/, '').replace(/^(?:(?:MR|MRS|MS|MDM|MISS|DR)\b\.? ?)+/i, ''));
    const i = rows.findIndex(x => /^BILL TO ?:/.test(x)); if (i >= 0) return bare(rows[i + 1] || '');
    const c = rows.findIndex(x => x === 'CREDIT NOTE'); return c >= 0 && /\sDATE ?:/.test(rows[c + 1] || '') ? bare(rows[c + 1]) : '';
  }
  // The one person in AIMS's family list whom SAP's name fits: the same words, or all the words of the shorter name. Never a near miss, never one of two.
  function billedRow(name, rows) {
    const same = rows.filter(x => sameStudent(x.name, name)); if (same.length) return same.length === 1 ? same[0] : null;
    const a = words(name).split(' '), part = rows.filter(x => { const b = words(x.name).split(' '), short = a.length < b.length ? a : b, long = (short === a ? b : a).slice(); return short.length > 1 && short.every(w => { const i = long.indexOf(w); if (i >= 0) long.splice(i, 1); return i >= 0; }); }); // each word counts once: LI LI isn't LI WEI
    return part.length === 1 ? part[0] : null;
  }
  const noSuffix = (s) => clean(s).replace(/\s*-\s*\d+\s*(?:ST|ND|RD|TH)\s+C(?:HILD)?\.?$/i, '');
  const titleCase = (s) => clean(s).toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());

  // ---------- Reading one SAP PDF ----------
  async function pdfText(bytes) {
    if (!window.IssPdfjs) window.IssPdfjsLoad(); // invoice/vendor/pdfjs.lazy.js: parsed only when a PDF is dropped in
    // SAP prints a long student name past the page's right edge, and pdf.js leaves out text that is off the page: read a copy whose page is wider
    const wide = bytes.slice(), head = Array.from('/MediaBox', c => c.charCodeAt(0));
    for (let i = wide.indexOf(47); i >= 0; i = wide.indexOf(47, i + 1)) if (head.every((c, k) => wide[i + k] === c)) { const m = /^\/MediaBox\s*\[\s*0 0 (?=\d{3}\b)/.exec(String.fromCharCode(...wide.subarray(i, i + 40))); if (m) wide[i + m[0].length] = 57; }
    const task = window.IssPdfjs.getDocument({ data: wide, verbosity: 0, isEvalSupported: false, disableFontFace: true, useSystemFonts: false });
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
    return { no: no[1] + ' ' + no[2], cn: no[1] === 'CN', bill: billName(rows), adm: clean(adm[1]).toUpperCase(), student: noSuffix(stu[1]), due: dueIso, items, total, eb };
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
  const MISC = ['EAL', 'technology', 'yearbook', 'PTA'];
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

  // SAP waives a fee one instalment at a time. “Tuition waived” would then read as all of it, so a waiver smaller than its fee is named “Part of”.
  function namePartWaivers(items) {
    const fee = (x) => Math.floor(x.fee.rank), part = (x) => x.fee.known && x.fee.rank < 80 && / waived$/.test(x.fee.short) && items.filter(y => y.fee.known && fee(y) === fee(x)).reduce((a, y) => a + y.amt, 0) !== 0;
    items.filter(part).forEach(x => { const l = x.fee.long; x.fee = Object.assign({}, x.fee, { long: 'Part of ' + (/^(English|Fee P|Parent)/.test(l) ? l : l[0].toLowerCase() + l.slice(1)), short: 'part of ' + x.fee.short }); });
  }

  // ---------- From invoices to payments: what stops the email, what to check ----------
  // docs: [{file, inv | error}]; opts: {student, intake, accepted:{no:true}, paid:{amt, due}, today}
  function makePlan(docs, opts) {
    const stop = [], check = [], waiting = []; opts = opts || {};
    docs.filter(d => d.error).forEach(d => stop.push(d.file + ' can’t be used: ' + d.error + (/^the PDF reader/.test(d.error) ? '.' : '. Remove it, or export it again from SAP.')));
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
    namePartWaivers(invs.flatMap(i => i.items));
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
      if (p.total !== 0 || paid) { if (due < now) check.push('The payment due ' + longDate(due) + ' is already past its date.'); else if (due === now) check.push('The payment due ' + longDate(due) + ' is due today. If the family should have longer, change the date in SAP and export it again.'); pays.push(p); }
      else if (p.credit) check.push('The credit note cancels everything due ' + longDate(due) + ', so that isn’t shown as a payment.');
    });
    if (!pays.length) stop.push('These invoices come to zero, so there is nothing to ask the family to pay.');
    const half = (n) => invs.filter(i => !i.cn).flatMap(i => i.items).filter(x => x.amt > 0 && x.fee.short === 'tuition' && x.fee.known && new RegExp(n + ' INSTALMENT', 'i').test(x.text)).map(x => { YEAR.lastIndex = 0; const m = YEAR.exec(x.text); return m ? m[1] : ''; });
    const fullYear = half('1ST').some(y => half('2ND').includes(y));
    // Never refunded: what SAP marks so, the Fee Protection Scheme, and the miscellaneous fees of the student contract's Schedule C (Liang, 28 Dec 2026)
    const billed = invs.filter(i => !i.cn).flatMap(i => i.items), left = (x) => !x.fee.known || billed.filter(y => y.fee.known && Math.floor(y.fee.rank) === Math.floor(x.fee.rank)).reduce((a, y) => a + y.amt, 0) > 0; // a fee waived in full isn't charged
    const charged = billed.filter(x => x.amt > 0 && left(x)).sort((a, b) => a.fee.rank - b.fee.rank), named = (l) => [...new Set(l.map(x => x.fee.short))], isFps = (x) => x.fee.short === 'FPS', isMisc = (x) => x.fee.known && MISC.includes(x.fee.short);
    const nonRef = named(charged.filter(x => /NON-REFUNDABLE/i.test(x.text) && !isFps(x) && !isMisc(x))), misc = named(charged.filter(isMisc));
    if (charged.some(isFps)) nonRef.push('Fee Protection Scheme'); if (misc.length) nonRef.push('miscellaneous fees (' + joinAnd(misc) + ')');
    return { stop, check, waiting, ay, grade, pays, invs: invs.slice().sort((a, b) => (a.cn - b.cn) || (a.no < b.no ? -1 : 1)), student: main.student, adm: main.adm,
      nonRef, fullYear, paid: pays.some(p => p.paid) };
  }

  // ---------- The approved email ----------
  const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const gradeWords = (g) => g ? (g[0] === 'K' ? 'Kindergarten ' : 'Grade ') + g.slice(1) : '';
  const GAP = '<tr><td height="14" style="height:14px;font-size:0;line-height:0">&nbsp;</td></tr>';
  const CARD = '<tr><td bgcolor="#ffffff" style="background-color:#ffffff;border:1px solid #ead9e0;border-radius:20px;padding:24px 22px">';
  const H2 = (t) => '<p style="margin:0 0 16px 0;font-size:19px;line-height:1.2;font-weight:700;color:#700830">' + t + '</p>';
  const cal = (label, name, date) => '<a href="https://calendar.google.com/calendar/render?action=TEMPLATE&amp;text=' + encodeURIComponent('ISS school fees: ' + name) + '&amp;dates=' + calendar(date) + '" style="color:#700830;font-weight:600" target="_blank">' + label + '</a>';
  // The words that tell this email from others come first; a phone shows about 40 characters. No amounts, because a subject shows on a locked phone (Liang, 28 Dec 2026).
  const subjectOf = (plan, f) => 'School fees' + (plan.ay ? ' AY' + plan.ay : '') + ': ' + f.child + (plan.grade ? ', ' + gradeWords(plan.grade) : '') + (/^\d+$/.test(plan.adm) ? ' (ID ' + plan.adm + ')' : '');
  function step(n, last, title, body) {
    return '<table width="100%" cellpadding="0" cellspacing="0" border="0"><tbody><tr><td width="42" valign="top" style="padding-top:1px"><table cellpadding="0" cellspacing="0" border="0"><tbody><tr><td width="28" height="28" align="center" valign="middle" bgcolor="#700830" style="background-color:#700830;width:28px;height:28px;border-radius:14px;color:#ffffff;font-size:14px;font-weight:700;line-height:28px;text-align:center">' + n + '</td></tr></tbody></table></td>'
      + '<td valign="top" style="padding-bottom:' + (last ? '0' : '22px') + '"><p style="margin:3px 0 6px 0;font-size:16px;font-weight:700;color:#262626">' + title + '</p>' + body + '</td></tr></tbody></table>';
  }
  function payCard(p, i, cls) {
    return '<td ' + cls + '><p style="margin:0 0 6px 0;font-size:13px;color:#6b6b6b">Payment ' + (i + 1) + (i ? '' : '&nbsp; <span style="background-color:#700830;color:#ffffff;font-size:10px;font-weight:700;letter-spacing:0.1em;padding:2px 7px;border-radius:999px">NEXT</span>') + '</p>'
      + '<p style="margin:0;font-size:24px;line-height:1.15;font-weight:700;color:' + (i ? '#262626' : '#700830') + '">' + money(p.total) + '</p><p style="margin:4px 0 0 0;font-size:14px;color:#182830">due <b>' + longDate(p.due) + '</b></p>'
      + (p.eb ? '<p style="margin:8px 0 0 0;font-size:13px;line-height:1.5;color:#a33f00;font-weight:700">or ' + money(p.total - p.eb.off) + ' if paid by ' + dayMonth(p.eb.by) + ', saving ' + money(p.eb.off) + '</p>' : '') + '</td>';
  }
  // The closing contacts, the same whoever sends it. Finance's is Phek Ling's address, as in the approved template (Liang, 28 Dec 2026).
  const TEAMS = [['E-CONTRACT AND JOINING ISS', 'Admissions Team', 'admissions@iss.edu.sg'], ['FEES AND PAYMENTS', 'Finance', 'yapphekling@iss.edu.sg'], ['STUDENT RECORDS AND STUDENT’S PASS', 'Registrar’s Office', 'registrar@iss.edu.sg']];
  // f: {greeting, child, returning}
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
      + CARD + (plan.ay || g ? '<p style="margin:0 0 10px 0;font-size:12px;letter-spacing:0.1em;font-weight:600;color:#6b6b6b">' + [plan.ay && 'AY' + plan.ay, g.toUpperCase()].filter(Boolean).join('&nbsp; |&nbsp; ') + '</p>' : '')
      + '<p style="margin:0 0 12px 0;font-size:24px;line-height:1.25;font-weight:700;color:#700830">' + child + '’s school fees</p>'
      + '<p style="margin:0 0 20px 0;font-size:15px;line-height:1.6;color:#262626">Dear ' + esc(f.greeting) + ', we are delighted that ' + child + (f.returning ? ' is continuing with us' : ' is joining us') + (g ? ' in ' + g : '') + (plan.ay ? ' for the ' + plan.ay + ' academic year' : '') + '.</p>'
      + '<table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:2px solid #700830"><tbody>' + cards + '</tbody></table>'
      + ('<p style="margin:16px 0 0 0;font-size:13px;color:#6b6b6b">' + (plan.paid ? 'Still to pay' : plan.fullYear ? 'Total for the year' : 'Total of these invoices') + ': ' + money(full) + (off ? '&nbsp; (or ' + money(full - off) + ' with the early-bird saving)' : '') + '</p>') + '</td></tr>' + GAP
      + CARD + H2(steps.charAt(0).toUpperCase() + steps.slice(1) + ' steps')
      + step(1, false, 'Sign your e-contract', '<p style="margin:0;font-size:14px;line-height:1.6">We can only accept fees once it is signed. Did not receive it? <a href="mailto:admissions@iss.edu.sg?subject=E-contract%20request" style="color:#700830;font-weight:600" target="_blank">Ask our Admissions Team</a>.</p>')
      + list + '<p style="margin:16px 0 0 0;font-size:12px;color:#6b6b6b">All amounts include 9% GST where it applies.</p></td></tr>' + GAP
      + CARD + H2('Please note before you pay') + note('<b>Fees are payable for the full year.</b> The year’s fees are due in full on enrolment, even if a student leaves during the year.')
      + (plan.nonRef.length ? note('<b>Some fees are non-refundable:</b> ' + esc(joinAnd(plan.nonRef)) + '.') : '') + credits
      + note('<b>Late payment.</b> Interest applies to late payments, as set out on the invoices.')
      + '<p style="margin:0;font-size:14px;line-height:1.6;color:#262626"><b>Already paid?</b> Thank you. You only need to complete the steps still outstanding.</p></td></tr>' + GAP
      + CARD + H2('How to pay') + '<p style="margin:0 0 10px 0;font-size:14px;line-height:1.6">Please quote this reference with every payment:</p>'
      + '<table cellpadding="0" cellspacing="0" border="0" style="margin:0 0 18px 0"><tbody><tr><td bgcolor="#ffffff" style="background-color:#ffffff;border:1px dashed #c9a3b2;border-radius:10px;padding:10px 16px;font-family:&#39;Courier New&#39;,Courier,monospace;font-size:17px;font-weight:700;letter-spacing:0.04em;color:#182830">' + esc(plan.adm + ' ' + plan.student.toUpperCase()) + '</td></tr></tbody></table>'
      + box('2px solid #700830;border-radius:14px;padding:16px', '<p style="margin:0 0 2px 0;font-size:11px;letter-spacing:0.1em;font-weight:700;color:#700830">RECOMMENDED&nbsp; |&nbsp; INSTANT, FROM A SINGAPORE BANK</p><p style="margin:0 0 14px 0;font-size:17px;font-weight:700;color:#262626">PayNow</p><p style="margin:0;font-size:13px;line-height:1.6">In your banking app, choose PayNow, then UEN. Pay to UEN <b>201316975E</b> and enter the reference above.' + (later ? ' ' + later : '') + '</p>') + space
      + box('1px solid #ead9e0;border-radius:14px;padding:14px 16px', '<p style="margin:0 0 4px 0;font-size:15px;font-weight:700;color:#262626">Credit card</p><p style="margin:0 0 10px 0;font-size:13px;line-height:1.6;color:#555555">Through our partner CardUp. Any CardUp fee is shown before you confirm.</p><table cellpadding="0" cellspacing="0" border="0"><tbody><tr><td style="border:2px solid #700830;border-radius:999px"><a href="https://www.cardup.co/personal/discover/make/iss" style="display:inline-block;padding:8px 18px;font-size:13px;font-weight:700;color:#700830;text-decoration:none" target="_blank">Pay by card with CardUp</a></td></tr></tbody></table>') + space
      + box('1px solid #ead9e0;border-radius:14px;padding:14px 16px', '<p style="margin:0 0 8px 0;font-size:15px;font-weight:700;color:#262626">Bank transfer, including from overseas</p><p style="margin:0;font-size:13px;line-height:1.8;color:#555555">Account name: <span style="color:#262626">ISS International School Pte. Ltd.</span><br>Bank: <span style="color:#262626">DBS Bank Ltd</span><br>Account number: <span style="color:#262626">003-922508-3</span><br>Bank code: <span style="color:#262626">7171</span>&nbsp; |&nbsp; Branch code: <span style="color:#262626">003</span><br>SWIFT: <span style="color:#262626">DBSSSGSG</span></p>') + '</td></tr>' + GAP
      + '<tr><td bgcolor="#ffffff" style="background-color:#ffffff;border:1px solid #ead9e0;border-radius:20px;padding:20px 22px"><p style="margin:0 0 10px 0;font-size:11px;letter-spacing:0.1em;font-weight:700;color:#6b6b6b">YOUR INVOICES (ATTACHED)</p><p style="margin:0;font-size:13px;line-height:1.9;color:#555555">' + invs + '</p>'
      + '<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:20px;border-top:2px solid #700830"><tbody><tr><td style="padding:16px 0 4px 0"><p style="margin:0;font-size:17px;font-weight:700;color:#700830">Questions?</p><p style="margin:2px 0 0 0;font-size:14px;line-height:1.6;color:#555555">Reply to this email, or contact the right team directly.</p></td></tr></tbody></table>'
      + '<table width="100%" cellpadding="0" cellspacing="0" border="0"><tbody>' + TEAMS.map(([what, who, mail], i) => { const line = i < TEAMS.length - 1 ? 'border-bottom:1px solid #ead9e0;' : ''; return '<tr><td ' + LAB + line + LAB2 + '><p style="margin:0">' + what + '</p></td><td valign="top" style="padding:14px 0;' + line + 'font-size:14px;line-height:22px;color:#262626"><b>' + who + '</b><br><a href="mailto:' + mail + '" style="color:#700830;text-decoration:none;font-weight:600" target="_blank">' + mail + '</a></td></tr>'; }).join('') + '</tbody></table></td></tr>' + GAP
      + '<tr><td style="padding:4px 12px 8px 12px;font-size:11px;line-height:1.6;color:#6b6b6b"><p style="margin:0 0 2px 0;font-weight:700;font-style:italic;color:#700830">Educating to Make a Difference</p><p style="margin:0">ISS International School, 21 Preston Road, Singapore 109355&nbsp; |&nbsp; <a href="tel:+6564754188" style="color:#6b6b6b" target="_blank">+65 6475 4188</a></p></td></tr></tbody></table></td></tr></tbody></table></div>';
  }
  function plainText(html) {
    const d = new DOMParser().parseFromString(html.replace(/<br>/g, '\n').replace(/<\/(p|tr|table)>/g, '\n</$1>'), 'text/html');
    return (d.body.textContent || '').replace(/\u00a0/g, ' ').split('\n').map(clean).filter((l, i, a) => l || a[i - 1]).join('\n').trim();
  }
  if (typeof module === 'object' && module && module.exports) { module.exports = { parseInvoice, billedRow, makePlan, render, subjectOf, sameStudent, money }; return; }

  // ---------- The page: an application record or a student profile, on a host switched on above ----------
  const IS_APP = /\/frmAppACA\.aspx$/i.test(location.pathname), IS_STU = /\/frmCustProfile\.aspx$/i.test(location.pathname);
  if (!Object.prototype.hasOwnProperty.call(INVOICE_HOSTS, location.hostname) || !INVOICE_HOSTS[location.hostname] || !/^\/aimsweb\//i.test(location.pathname) || window.top !== window.self || !(IS_APP || IS_STU)) return;
  const begin = () => { try { invoicePage(); } catch (e) { console.warn('ISS invoice email: could not start', e); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', begin, { once: true }); else begin();

  function invoicePage() {
  if (document.getElementById('iss-invoice')) return;
  const q = (s) => document.querySelector(s), field = (id) => q('[id$="' + (IS_APP ? '_CtrlAppACA1_' : '_ContentPlaceHolder1_') + id + '"]'), valOf = (e) => e ? clean(e.value) : '';
  if (!field('txtFullname')) return;

  const h = (tag, at, ...kids) => { const e = document.createElement(tag); Object.keys(at || {}).forEach(k => { const v = at[k]; if (v == null || v === false) return; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); }); e.append(...kids.flat().filter(x => x != null && x !== false)); return e; };
  const ME = 'iss-invoice-sender', TEST = location.hostname === 'isstest.aimsapp.com'; let me = {};
  const st = { docs: [], accepted: {}, busy: 0, plan: null, html: '', family: 'none', preferred: '', paidDue: '', adm: '', aims: {}, wait: null, result: null, went: null, again: false, wrong: null, draft: '', last: {} };
  const host = h('div', { id: 'iss-invoice' }); const root = host.attachShadow({ mode: 'open' });
  const CSS = ':host{all:initial}*{box-sizing:border-box}button,input,select{font:inherit;color:inherit}.open{display:var(--iss-inv-open,block);position:fixed;right:24px;bottom:24px;z-index:2147483000;background:#8B1B3F;color:#fff;border:0;border-radius:999px;padding:12px 22px;font:600 14px/20px Montserrat,"Segoe UI",sans-serif;box-shadow:0 4px 14px rgba(35,55,70,.28);cursor:pointer}.open:hover,.go:hover:enabled{background:#721634}'
    + 'dialog{overscroll-behavior:contain;width:min(1240px,calc(100vw - 48px));height:min(900px,calc(100vh - 48px));max-width:none;max-height:none;padding:0;border:0;border-radius:16px;background:#fff;color:#262626;font:400 14px/20px Montserrat,"Segoe UI",sans-serif;overflow:hidden}dialog[open]{display:grid;grid-template:auto minmax(0,1fr) auto/minmax(380px,440px) minmax(0,1fr)}dialog::backdrop{background:rgba(35,55,70,.45)}'
    + 'header{grid-column:1/-1;display:flex;align-items:center;gap:16px;padding:16px 24px;border-bottom:1px solid #e9e2e5}h2{margin:0;font-size:20px;line-height:28px;color:#8B1B3F}header p{margin:0;color:#6b6b6b;flex:1}.form{overflow:auto;padding:20px 24px;border-right:1px solid #e9e2e5}.view{background:#faf7f5;overflow:hidden;display:grid}iframe{width:100%;height:100%;border:0}.none{align-self:center;justify-self:center;max-width:320px;text-align:center;color:#6b6b6b;padding:24px}'
    + 'footer{grid-column:1/-1;display:flex;align-items:center;justify-content:flex-end;gap:20px;padding:14px 24px;border-top:1px solid #e9e2e5}footer p{margin:0;flex:1;color:#233746}h3{margin:24px 0 10px;font-size:15px;line-height:22px;color:#233746}h3:first-child,[hidden]+h3:nth-child(2){margin-top:0}.drop{display:block;border:1.5px dashed #cdbfc6;border-radius:12px;padding:18px;text-align:center;cursor:pointer;background:#faf7f5}.drop.over,.drop:focus-within{border-color:#8B1B3F;background:#f7edf1}.drop b{color:#8B1B3F;text-decoration:underline}.drop input{position:absolute;width:1px;height:1px;opacity:0}.drop span{display:block;color:#6b6b6b;font-size:13px}'
    + 'ul{list-style:none;margin:10px 0 0;padding:0}.docs li{display:flex;gap:10px;align-items:baseline;padding:7px 0;border-bottom:1px solid #f0eaec;font-variant-numeric:tabular-nums}.docs .n{font-weight:600}.docs .d{flex:1;color:#6b6b6b;font-size:13px}.link{border:0;background:none;padding:4px 0;color:#8B1B3F;font-weight:600;text-decoration:underline;cursor:pointer}.link:disabled{color:#a39ba0;text-decoration:none;cursor:default}'
    + '.box{border-radius:10px;padding:12px 14px;margin-top:14px}.box p,.box li{margin:0;padding:3px 0}.box ul{margin:4px 0 0}.stop{background:#fdecec;color:#8a1c1c}.look{background:#fef0e5;color:#7a3e00}.box b{font-weight:700}label.f{display:block;margin-top:12px;font-weight:600;font-size:13px;color:#233746}label.f input,label.f select{display:block;width:100%;height:40px;margin-top:4px;padding:0 12px;border:1px solid #cdbfc6;border-radius:8px;background:#fff;font-weight:400;font-size:14px;color:#262626}.two{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}.tick{display:flex;gap:8px;align-items:flex-start;margin-top:8px}.tick input{width:16px;height:16px;margin:2px 0 0;accent-color:#8B1B3F}'
    + '.tick small{display:block;color:#6b6b6b;font-size:13px}.bill{margin-top:12px;padding:12px 14px;border:1px solid #fef0e5;border-radius:10px;background:#fef0e5;color:#7a3e00}.bill p{margin:0;overflow-wrap:anywhere}.bill .tick{color:#262626;margin-top:10px}.bill .link{display:block;margin:6px 0 0 24px;text-align:left}.bill.ok{background:#faf7f5;border-color:#e9e2e5;color:#262626}.look .link{padding:0}'
    + '.gm{display:inline-flex;margin-right:8px;padding:3px;background:#fff;border-radius:4px;vertical-align:middle}.gm svg{width:18px;height:14px}'
    + '.second{border:1.5px solid #8B1B3F;border-radius:999px;background:#fff;color:#8B1B3F;font-weight:600;padding:9.5px 20px;cursor:pointer;white-space:nowrap}.second:hover:enabled{background:#f7edf1}.second:disabled{border-color:#e9e2e5;background:#faf7f5;color:#6b6b6b;cursor:default}.from{margin:0;padding:12px 14px;border:1px solid #e9e2e5;border-radius:10px;background:#faf7f5}.from .l{display:block;font-weight:600;font-size:13px;color:#233746}.from .row{display:flex;align-items:center;gap:12px;margin-top:4px}.from .a{flex:1;overflow-wrap:anywhere}.from p{margin:8px 0 0}.done{margin-top:0}.done:not(.stop){background:#e9f4ec;color:#1d4d2b}.done a{color:inherit;font-weight:600}'
    + '.end{grid-column:1/-1;grid-row:2/-1;position:relative;overflow:auto;display:grid;place-items:center;padding:24px;background:#faf7f5}.end .card{position:relative;width:min(520px,100%);background:#fff;border:1px solid #e9e2e5;border-radius:16px;padding:32px;text-align:center}.end h3{margin:16px 0 4px;font-size:24px;line-height:32px;color:#233746}.end h3:focus{outline:0}.end p{margin:0}.end .t{margin-top:12px;padding:10px 14px;border-radius:10px;background:#fef0e5;color:#7a3e00}.end .m{width:56px;height:56px;display:block;margin:0 auto}'
    + '.end dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px 16px;margin:20px 0 0;padding-top:20px;border-top:1px solid #e9e2e5;text-align:left}.end dt{color:#6b6b6b}.end dd{margin:0;overflow-wrap:anywhere}.end .acts{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:28px}.end a.go{text-decoration:none}.end a.go:hover{background:#721634}'
    + '.confetti{position:absolute;inset:0;overflow:hidden;pointer-events:none}.confetti i{position:absolute;top:-16px;width:8px;height:14px;border-radius:2px;opacity:0;animation:fall var(--d) var(--w) cubic-bezier(.25,.6,.6,1) 1}@keyframes fall{0%{opacity:1;transform:translate(0,0) rotate(0)}80%{opacity:1}100%{opacity:0;transform:translate(var(--x),min(860px,90vh)) rotate(var(--r))}}@media(prefers-reduced-motion:reduce){.confetti{display:none}}'
    + '.ask{width:min(440px,calc(100vw - 48px));height:fit-content;padding:24px}.ask[open]{display:block}.ask h2{color:#233746}.ask p{margin:8px 0 20px}.ask div{display:flex;justify-content:flex-end;gap:12px}'
    + '.go{white-space:nowrap;border:0;border-radius:999px;background:#8B1B3F;color:#fff;font-weight:600;padding:11px 22px;cursor:pointer}.go:disabled{background:#e9e2e5;color:#6b6b6b;cursor:default}:focus-visible{outline:2px solid #233746;outline-offset:2px}[hidden]{display:none!important}@media(max-width:900px){dialog[open]{grid-template:auto auto minmax(300px,1fr) auto/1fr;overflow:auto}.form{border:0}}';
  const CC = 'meiso@iss.edu.sg, admissions@iss.edu.sg'; // Liang, 22 Dec 2026: in every new email; Finance can remove them
  const inp = (label, at) => { const i = h('input', Object.assign({ type: 'text', autocomplete: 'off', oninput: () => { i.dataset.own = '1'; refresh(); } }, at)); return { el: h('label', { class: 'f' }, label, i), i }; };
  const F = { to: inp('To'), cc: inp('Cc', { value: CC }), subject: inp('Subject'), greeting: inp('Greeting', { value: 'Parent(s)/Guardian' }), child: inp('Child’s name in the email'), paid: inp('Already paid (S$)', { inputmode: 'decimal', placeholder: '0.00' }) };
  const isNew = h('select', { onchange: () => refresh() }, h('option', { value: 'new' }, 'New to ISS'), h('option', { value: 'old' }, 'Returning'));
  const takeOff = h('select', { onchange: () => { if (takeOff.value) st.paidDue = takeOff.value; refresh(); } });
  const file = h('input', { type: 'file', accept: 'application/pdf,.pdf', multiple: true, 'aria-label': 'Invoice PDFs', onchange: () => { const l = Array.from(file.files); file.value = ''; add(l); } });
  const drop = h('label', { class: 'drop' }, file, h('b', {}, 'Choose the invoice PDFs'), ' or drop them here', h('span', {}, 'All of this student’s invoices and credit notes'));
  const docs = h('ul', { class: 'docs' }), count = h('p', { style: 'margin:8px 0 0;color:#6b6b6b' }), stop = h('div', { class: 'box stop', role: 'alert', hidden: true }), waits = h('div', {}), look = h('div', { class: 'box look', hidden: true }), billed = h('div', { class: 'bill', role: 'group', 'aria-label': 'Who is billed', hidden: true }), swap = h('button', { type: 'button', class: 'link', onclick: swapTo }), cc = h('div', {}), signer = h('p', { style: 'margin:4px 0 0;color:#6b6b6b', hidden: true });
  // AIMS's own rules block pictures from other sites, so the preview borrows the same logo from AIMS's header. The email keeps the web one.
  const forPreview = (html) => { const l = document.querySelector('img[id$="ImgSystemLogoV4"]'); return l && l.src ? html.replace(/(<img src=")[^"]*("[^>]*style=")/, (m, a, b) => a + esc(l.src) + b + 'object-fit:contain;object-position:left;') : html; };
  const view = h('div', { class: 'view' }), note = h('p', { role: 'status' }), who = h('p', {});
  const go = h('button', { type: 'button', class: 'go', disabled: true, onclick: () => submit('send') }, 'Send & Issue Invoice'), save = h('button', { type: 'button', class: 'second', disabled: true, onclick: () => submit('draft') }, 'Generate Draft in Gmail'), goTo = h('button', { type: 'button', class: 'link', hidden: true, onclick: () => { if (st.missing) { st.missing.scrollIntoView({ block: 'center' }); st.missing.focus(); } } }, 'Go to it');
  const fromA = h('span', { class: 'a' }), check = h('button', { type: 'button', class: 'second', onclick: checkAccount }), fromMore = h('div', {}), from = h('div', { class: 'from', role: 'group', 'aria-label': 'From' }, h('span', { class: 'l', 'aria-hidden': 'true' }, 'From'), h('div', { class: 'row' }, fromA, check), fromMore);
  const done = h('div', { class: 'box done', hidden: true });
  const end = h('div', { class: 'end', hidden: true });
  const form = h('div', { class: 'form' }, done, h('h3', {}, 'Invoices from SAP'), drop, docs, count, stop, waits, look, h('h3', {}, 'Who it goes to'), from, F.to.el, signer, billed, cc, F.cc.el,
    h('h3', {}, 'What it says'), F.subject.el, F.greeting.el, h('div', { class: 'two' }, F.child.el, h('label', { class: 'f' }, 'Student is', isNew), F.paid.el, h('label', { class: 'f' }, 'Take it off', takeOff)));
  const dlg = h('dialog', { 'aria-label': TITLE }, h('header', {}, h('h2', {}, TITLE), who, h('button', { type: 'button', class: 'link', onclick: askClose }, 'Close')),
    form,
    view, h('footer', {}, note, goTo, save, go), end);
  const mail = h('span', { class: 'gm', 'aria-hidden': 'true' }); mail.innerHTML = GMAIL;
  const askText = h('p', { id: 'ask-t' }), keep = h('button', { type: 'button', class: 'second', autofocus: true, onclick: () => ask.close() }, 'Keep working');
  const ask = h('dialog', { class: 'ask', role: 'alertdialog', 'aria-labelledby': 'ask-h', 'aria-describedby': 'ask-t' }, h('h2', { id: 'ask-h' }, 'Close and clear everything?'), askText, h('div', {}, keep, h('button', { type: 'button', class: 'go', onclick: clearAndClose }, 'Clear and close')));
  root.append(h('style', {}, CSS), h('button', { type: 'button', class: 'open', onclick: openPanel }, mail, TITLE), dlg, ask); document.body.append(host);
  window.__issInvoiceOpen = openPanel; // the restyle's button calls it

  // ---------- Closing clears everything about this email, after asking ----------
  let leaving = false;
  const typed = () => st.docs.length > 0 || st.busy > 0 || !!st.wait || isNew.value !== 'new' || F.cc.i.value !== CC || [F.to, F.cc, F.subject, F.greeting, F.child, F.paid].some(x => x.i.dataset.own);
  const isSent = () => !!st.sent && st.sent === invoices().join(); // these invoices went: nothing more to send here
  const ended = () => !end.hidden; // sent, or the draft is in Gmail: nothing left to lose
  function askClose() {
    if (!typed() || ended()) return clearAndClose();
    const n = st.docs.length;
    askText.textContent = (st.wait && st.wait.kind !== 'check' ? 'Google is still working on this email, and closing doesn’t stop it. ' : st.went ? (st.went.sure ? 'The email you sent stays sent. ' : 'The email may have been sent, so look in your Sent folder. ') + (st.draft ? 'The draft stays in Gmail. ' : '') : st.draft ? 'The draft stays in Gmail. Nothing has been sent. ' : 'Nothing has been sent. ')
      + (n ? 'The ' + (n === 1 ? 'invoice' : n + ' invoices') + ' you added and everything' : 'Everything') + ' you typed for this email will be cleared.';
    if (!ask.open) ask.showModal(); keep.focus();
  }
  function clearAndClose() {
    leaving = true; ask.close(); dlg.close(); leaving = false;
    if (st.wait) { clearInterval(st.wait.timer); st.wait = null; }
    st.run = {}; st.refs = {}; st.busy = 0; st.docs = []; st.adm = ''; st.had = false; st.aims = {}; st.family = 'none'; st.signer = null; st.rows = null; ticks.clear(); st.preferred = ''; st.wrong = null; startAfresh(); refresh();
  }
  // Chrome closes a dialog on a second Escape whatever a page says, so the key is taken here; if it is closed some other way, it asks all the same
  dlg.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); askClose(); } });
  ask.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ask.close(); } });
  dlg.addEventListener('cancel', e => { if (e.target === dlg) { e.preventDefault(); askClose(); } });
  dlg.addEventListener('close', e => { if (e.target === dlg && !leaving && !dlg.open) { dlg.showModal(); askClose(); } });
  window.addEventListener('beforeunload', e => { if (dlg.open && typed() && !ended()) { e.preventDefault(); e.returnValue = ''; } });
  ['dragover', 'dragenter'].forEach(n => dlg.addEventListener(n, e => { e.preventDefault(); drop.classList.add('over'); }));
  dlg.addEventListener('dragleave', e => { if (!e.relatedTarget) drop.classList.remove('over'); });
  dlg.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); add(Array.from(e.dataTransfer.files || [])); });
  function remember() { try { localStorage.setItem(ME, JSON.stringify(me)); } catch (e) { /* private window: checked again next time */ } }
  // Read at each opening, so an account checked in another AIMS tab counts here too. Only these two are kept: older versions also stored a name, an e-mail and a phone.
  function recall() { let s = null; try { s = JSON.parse(localStorage.getItem(ME)); } catch (e) { /* unreadable or blocked */ } if (s && isMail(s.from || '') && s.key) me = { from: s.from, key: s.key }; remember(); }

  // ---------- What AIMS knows ----------
  function readAims() {
    if (IS_STU) return { student: valOf(field('txtFullname')), app: '', urid: valOf(field('txtURID')), intake: '', signerId: '', signer: '' };
    const s = field('cboPURID'), o = s && s.selectedIndex >= 0 ? s.options[s.selectedIndex] : null, intake = q('[id$="_ASPxPageTabMain_lblIntakeID"]');
    return { student: valOf(field('txtFullname')), app: valOf(field('txtAppID')), urid: valOf(field('txtURID')), intake: intake ? clean(intake.textContent) : '', signerId: o && /^URID?\d+$/i.test(o.value) ? o.value : '', signer: o && o.value && !/^-/.test(o.text) ? clean(o.text) : '' };
  }
  async function getPage(url) {
    const r = await fetch(url, { credentials: 'same-origin', signal: AbortSignal.timeout(15000) }); if (!r.ok) return null;
    return new DOMParser().parseFromString(await r.text(), 'text/html');
  }
  // The student profile doesn't say who signs: its newest application that isn't cancelled does. Read only.
  async function readSigner() {
    const g = q('table[id$="GVResultApp_DXMainTable"]'), hd = q('tr[id*="GVResultApp_DXHeadersRow"]'); if (!g || !hd) return null;
    const cols = Array.from(hd.cells).map(c => clean(c.textContent)), at = (n) => cols.findIndex(c => c.toLowerCase() === n); const id = at('app id'), dt = at('app date'), stt = at('appstatus'), apr = at('approvalstatus'); if (id < 0 || dt < 0) return null;
    const key = (t) => { const m = /(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/.exec(t); return m ? m[3] + m[2].padStart(2, '0') + m[1].padStart(2, '0') : ''; };
    const app = Array.from(g.querySelectorAll('tr[id*="DXDataRow"]')).map(tr => ({ id: clean(tr.cells[id].textContent), key: key(tr.cells[dt].textContent), off: [stt, apr].some(k => k >= 0 && /cancel|reject|withdr|closed/i.test(tr.cells[k].textContent)) }))
      .filter(x => /^APP\d+$/i.test(x.id) && !x.off).sort((x, y) => y.key.localeCompare(x.key) || y.id.localeCompare(x.id))[0];
    if (!app) return null;
    const d = await getPage(APPLICATION + encodeURIComponent(app.id)), s = d && d.querySelector('[id$="_CtrlAppACA1_cboPURID"]'), o = s && s.options[s.selectedIndex];
    const it = d && d.querySelector('[id$="_ASPxPageTabMain_lblIntakeID"]');
    return { app: app.id, intake: it ? clean(it.textContent) : '', signerId: o && /^URID?\d+$/i.test(o.value) ? o.value : '', signer: o && o.value && !/^-/.test(o.text) ? clean(o.text) : '' };
  }
  async function readFamily(a) {
    if (!/^URID?\d+$/i.test(a.urid)) return null;
    const d = IS_STU ? document : await getPage(PROFILE + encodeURIComponent(a.urid)); if (!d) return null;
    const t = d.querySelector('table[id$="GVResultUserFamLnk_DXMainTable"]'), hd = d.querySelector('tr[id*="GVResultUserFamLnk_DXHeadersRow"]');
    const pref = d.querySelector('[id$="_txtPrefName"]'); const out = { preferred: pref ? clean(pref.value) : '', rows: null };
    if (!t || !hd) return out;
    const cols = Array.from(hd.cells).map(c => clean(c.textContent)), at = (re) => cols.findIndex(c => re.test(c));
    const ix = { id: at(/^ID$/i), name: at(/^Full Name$/i), rel: at(/^Relationship$/i), mail: at(/^E-?Mail$/i) }; if (ix.name < 0 || ix.mail < 0) return out;
    out.rows = Array.from(t.querySelectorAll('tr[id*="DXDataRow"]')).map(tr => { const g = (k) => ix[k] >= 0 && tr.cells[ix[k]] ? clean(tr.cells[ix[k]].textContent) : ''; return { id: g('id'), name: g('name'), rel: g('rel'), mail: g('mail') }; }).filter(x => x.name);
    return out;
  }
  // Everything that belongs to one family's email. Called whenever the AIMS student, the signer or the invoices' student changes.
  function startAfresh() {
    [F.to, F.cc, F.subject, F.child, F.paid, F.greeting].forEach(x => { x.i.value = ''; delete x.i.dataset.own; delete x.i.dataset.aims; });
    F.cc.i.value = CC; F.greeting.i.value = 'Parent(s)/Guardian'; isNew.value = 'new'; st.accepted = {}; st.paidDue = ''; st.result = null; st.again = false; st.draft = ''; st.sent = ''; st.went = null; st.wasCc = true;
    if (st.family === 'ok') F.to.i.value = st.signer.mail;
    if (st.preferred) { F.child.i.value = st.preferred; F.child.i.dataset.aims = '1'; }
  }
  async function openPanel() {
    if (dlg.open) return;
    const a = readAims(); recall(); dlg.showModal(); // closing cleared everything, so each opening reads AIMS afresh
    st.aims = a; who.textContent = a.student + (a.app || a.urid ? ' · ' + (a.app || a.urid) : ''); st.family = 'reading'; st.rows = null; ticks.clear(); startAfresh(); refresh();
    let f = null, sg = null; try { f = await readFamily(a); } catch (e) { f = null; }
    if (IS_STU) try { sg = await readSigner(); } catch (e) { sg = null; }
    if (st.aims !== a) return;
    const by = sg || (IS_STU ? { signerId: '', signer: '', app: '' } : a); st.app = by.app;
    // by ID; the student profile's own list may show another kind of ID, so then by name, if exactly one person has it
    const rows = f && f.rows, named = rows ? rows.filter(r => by.signer && sameStudent(r.name, by.signer)) : [], s = rows && (by.signerId && rows.find(r => r.id.toUpperCase() === by.signerId.toUpperCase()) || (rows.some(r => /^URID/i.test(r.id)) && by.signerId ? null : named.length === 1 ? named[0] : null)) || null;
    st.family = !rows || !rows.length ? 'unread' : !s ? 'nosigner' : isMail(s.mail) ? 'ok' : 'nomail'; st.signer = s; st.rows = rows && rows.length ? rows.filter((r, i) => r === s || !rows.some((x, j) => (x === s || j < i) && x !== r && sameStudent(x.name, r.name) && x.mail.toLowerCase() === r.mail.toLowerCase())) : null; /* AIMS can list one person twice: the signer's own row stays, else the first */ st.preferred = f && f.preferred || ''; st.intake = sg ? sg.intake : a.intake;
    if (st.family === 'ok' && !F.to.i.dataset.own) F.to.i.value = s.mail;
    if (st.preferred && !F.child.i.dataset.own) { F.child.i.value = st.preferred; F.child.i.dataset.aims = '1'; }
    refresh();
  }

  // ---------- Who is billed, and who gets it. To starts as the contract signer; only Finance ticks or swaps ----------
  const nameOf = (r) => r.name + (r.rel ? ' (' + r.rel + ')' : ''), has = (list, m) => !!m && list.some(x => x.toLowerCase() === m.toLowerCase()), without = (list, ...ms) => list.filter(x => !has(ms, x));
  const ticks = new Map(); // one per address, kept so that the focus stays on it
  function tickOf(r) {
    const k = r.mail.toLowerCase(), was = ticks.get(k); if (was) { was.r = r; was.name.textContent = 'Add ' + nameOf(r) + ' to Cc'; return was; } // two people can share an address: it names the one it stands for now
    const id = 'cc-' + ticks.size, box = h('input', { type: 'checkbox', 'aria-labelledby': id, 'aria-describedby': id + '-d', onchange: () => { const l = without(mails(F.cc.i.value), r.mail); F.cc.i.value = (box.checked ? [r.mail].concat(l) : l).join(', '); refresh(); } });
    const sub = h('small', { id: id + '-d' }), name = h('span', { id }, 'Add ' + nameOf(r) + ' to Cc'), t = { r, box, name, sub, el: h('label', { class: 'tick' }, box, h('span', {}, name, sub)) }; ticks.set(k, t); return t;
  }
  // null until AIMS and the invoices are read. people: whom SAP bills; late: those of them who aren't on the email yet
  function readBilled(to, ccl) {
    if (st.family === 'reading') return null;
    const people = [], rows = st.rows || [], on = to.concat(ccl), known = rows.map(r => r.mail).filter(isMail), s = st.signer;
    st.docs.filter(d => d.inv && d.inv.bill).forEach(d => {
      const row = billedRow(d.inv.bill, rows), key = row || words(d.inv.bill); let g = people.find(x => x.key === key);
      if (!g) people.push(g = { key, row, mail: row && isMail(row.mail) ? row.mail : '', name: row ? nameOf(row) : d.inv.bill, nos: [] }); g.nos.push(d.inv.no);
    });
    if (!people.length) return null;
    // someone without an address in AIMS counts as on the email once an address stands for them: each address for one person, none that belongs to someone else billed, or to ISS
    const spare = [...new Set(without(on, s ? s.mail : '', ...people.map(g => g.mail)).filter(m => isMail(m) && !/@iss\.edu\.sg$/i.test(m)).map(m => m.toLowerCase()))], take = (ok) => { const i = spare.findIndex(ok); if (i >= 0) spare.splice(i, 1); return i >= 0; };
    people.filter(g => g.row && !g.mail).concat(people.filter(g => !g.row)).forEach(g => { g.on = take(m => !has(known, m)) || (!g.row && take(() => true)); }); people.forEach(g => { if (g.mail) g.on = has(on, g.mail); });
    const others = people.filter(g => !g.row || g.row !== s || (g.mail && !g.on)), late = st.rows ? others.filter(g => !g.on) : []; // the signer counts only when missing; without an address, the check on “To” says so
    return { people, others, late, known, only: people.length === 1 ? people[0] : null };
  }
  const billedLate = (B) => joinAnd(B.late.map(g => g.name)) + (B.late.length > 1 ? ', who are billed, aren’t' : B.late[0].row ? ', who is billed, isn’t' : ', the name SAP bills, isn’t') + ' on this email.';
  function swapTo() {
    const g = st.billed.only, s = st.signer && isMail(st.signer.mail) ? st.signer.mail : '', to = mails(F.to.i.value), l = without(mails(F.cc.i.value), g.mail, s), rest = without(to, g.mail, s), back = has(to, g.mail);
    F.to.i.value = [back ? s : g.mail].concat(rest).join(', ');
    if (!back) st.wasCc = has(mails(F.cc.i.value), g.mail);
    F.cc.i.value = (back ? (st.wasCc ? [g.mail] : []) : s ? [s] : []).concat(l).join(', '); if (back) st.wasCc = true;
    F.to.i.dataset.own = F.cc.i.dataset.own = '1'; refresh(); if (!swap.isConnected) F.to.i.focus();
  }
  function showBilled(B, to, ccl) {
    const s = st.signer, sMail = s && isMail(s.mail) ? s.mail : '', one = st.docs.filter(d => d.inv).length === 1, are = one ? 'The invoice is billed to ' : 'The invoices are billed to ', on = one ? 'on the invoice' : 'on the invoices', rows = st.rows || [], g = B && B.only;
    // the line under To says who that address is
    const at = to.length === 1 && isMail(to[0]) ? to[0] : '', r = at && (has([sMail], at) ? s : B && (B.people.find(x => has([x.mail], at)) || {}).row || rows.find(x => has([x.mail], at)));
    signer.textContent = !at || !st.rows ? '' : !r ? 'Not an address in AIMS’s family list' : r === s ? nameOf(s) + ', who signs the contract in AIMS' + (g && g.row === s ? ' and is billed ' + on : '') : B && B.people.some(x => x.row === r) ? nameOf(r) + ', billed ' + on : nameOf(r) + ', in AIMS’s family list'; signer.hidden = !signer.textContent;
    const inTo = !!g && has(to, g.mail), both = inTo && has(to, sMail) && !has([sMail], g.mail), canSwap = !!g && !!g.mail && !has([sMail], g.mail) && !both, note = !!B && B.others.length > 0 && !(inTo && (!sMail || both)), quiet = note && !B.late.length;
    const inBox = !note ? [] : inTo ? (canSwap ? [s] : []) : B.people.filter(x => x.mail && !has(to, x.mail)).map(x => x.row), mine = inBox.filter((x, i, l) => l.findIndex(y => has([y.mail], x.mail)) === i).map(tickOf);
    const rest = rows.filter(x => isMail(x.mail) && !has(to.concat(mine.map(t => t.r.mail)), x.mail) && (x === s || !x.rel || /mother|father|parent|guardian/i.test(x.rel))).filter((x, i, l) => l.findIndex(y => has([y.mail], x.mail)) === i).map(tickOf);
    ticks.forEach(t => { t.box.checked = has(ccl, t.r.mail); t.sub.replaceChildren(...(mine.includes(t) && !quiet && !t.box.checked && !inTo ? [h('b', {}, 'Suggested,'), ' so the person billed gets the invoices', h('br')] : []), t.r.mail); });
    const had = root.activeElement, put = (el, kids) => { if (kids.length !== el.childNodes.length || kids.some((k, i) => k !== el.childNodes[i])) el.replaceChildren(...kids); };
    let kids = [];
    if (note) {
      const typeIt = ' so type their address in Cc.', notTo = to.some(m => has(B.known, m)) ? ', not to the parent in To.' : '.'; let bold = are + (g ? g.name : { 2: 'two', 3: 'three' }[B.people.length] || B.people.length) + (g ? '' : ' people:'), text;
      if (g && inTo && canSwap) { bold = ''; text = nameOf(s) + ' signs the contract in AIMS.'; }
      else if (g) text = quiet ? '.' : !g.row ? ', a name we can’t match to a parent in AIMS.' + (rest.length ? ' If it is a parent below, tick them. If not, type the right address in Cc.' : ' Type their address in Cc.') : notTo + (g.mail ? '' : ' AIMS has no email for them,' + typeIt);
      else text = ' ' + B.people.map((x, i) => (i && i === B.people.length - 1 ? 'and ' : '') + x.name + ' on ' + joinAnd(x.nos)).join(', ') + '.' + B.late.filter(x => !x.mail).map(x => (x.row ? ' AIMS has no email for ' + x.name + ',' : ' We can’t match ' + x.name + ' to a parent in AIMS,') + typeIt).join('');
      const rel = (x, y) => x.rel && !(y && y.rel === x.rel) && (!y || y.rel) ? x.rel : x.name;
      if (canSwap) swap.textContent = inTo ? 'Put ' + rel(s, g.row) + ' back in To' : sMail ? 'Swap: ' + rel(g.row, s) + ' in To, ' + rel(s, g.row) + ' in Cc' : 'Put ' + g.row[g.row.rel ? 'rel' : 'name'] + ' in To';
      const k = bold + '|' + text + quiet, p = billed.dataset.k === k && billed.firstChild ? billed.firstChild : h('p', {}, quiet || !bold ? bold : h('b', {}, bold), text); billed.dataset.k = k;
      kids = [p].concat(mine.map(t => t.el), canSwap ? [swap] : []);
    }
    billed.hidden = !note; billed.className = quiet ? 'bill ok' : 'bill'; put(billed, kids); put(cc, rest.map(t => t.el));
    if (had && had.isConnected && root.activeElement !== had) had.focus({ preventScroll: true }); // moving a tick box drops the focus
  }

  // ---------- The PDFs ----------
  async function add(files) {
    const run = st.run = st.run || {}; st.busy++; refresh();
    for (const f of files) {
      const d = { file: f.name };
      try {
        if (f.size > MAX_BYTES) throw new Error('it is too large');
        const b = new Uint8Array(await f.arrayBuffer()); d.b64 = b64(b); d.size = b.length;
        if (!window.IssPdfjs && !window.IssPdfjsLoad) throw new Error('the PDF reader didn’t load with AIMS. Reload the page and add it again'); let rows; try { rows = await pdfText(b); } catch (e) { throw new Error('it can’t be read as a PDF'); }
        d.inv = parseInvoice(rows);
      } catch (e) { d.error = e && e.message || 'it can’t be read'; }
      if (st.run !== run) return; // closed and cleared meanwhile
      st.docs.push(d);
    }
    st.busy--; refresh();
  }
  function b64(u) { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }

  // ---------- Keeping the panel true to its inputs ----------
  const allCc = () => mails(F.cc.i.value).filter((m, i, a) => a.findIndex(x => x.toLowerCase() === m.toLowerCase()) === i);
  const setOnce = (f, v) => { if (!f.i.dataset.own) f.i.value = v; };
  function refresh() {
    const paidRaw = clean(F.paid.i.value).replace(/^S?\$ ?/i, ''), paidOk = !paidRaw || /^\d[\d,]*(\.\d{1,2})?$/.test(paidRaw), paid = paidRaw && paidOk ? cents(paidRaw) : 0;
    const real = st.docs.filter(d => d.inv && !/^WAITING/.test(d.inv.adm)), adms = [...new Set(real.map(d => d.inv.adm))];
    if (!st.busy && (((st.adm || st.had) && !st.docs.length) || (adms.length === 1 && st.adm && adms[0] !== st.adm))) { st.adm = ''; st.had = false; startAfresh(); return refresh(); }
    if (st.docs.some(d => d.inv)) st.had = true; // a credit note under WAITING gives no admission number
    if (adms.length === 1) st.adm = adms[0];
    const base = { student: st.aims.student, intake: st.intake, accepted: st.accepted }; let plan = makePlan(st.docs, base);
    const pays = plan.pays || []; if (!paid) st.paidDue = ''; else if (!st.paidDue && pays.length) st.paidDue = pays[0].due;
    const lost = !!paid && !!pays.length && !pays.some(p => p.due === st.paidDue);
    takeOff.replaceChildren(...(lost ? [h('option', { value: '' }, 'Choose')] : []), ...pays.map((p, i) => h('option', { value: p.due }, 'Payment ' + (i + 1) + ', due ' + dayMonth(p.due)))); takeOff.value = lost ? '' : st.paidDue || (pays[0] ? pays[0].due : '');
    if (paid && !lost) plan = makePlan(st.docs, Object.assign({ paid: { amt: paid, due: st.paidDue } }, base));
    const stops = plan.stop.slice(), checks = plan.check.slice();
    if (lost) stops.push('The payment that “Already paid” came off isn’t here any more. Choose where to take it off.');
    if (!paidOk) stops.push('“Already paid” needs an amount like 500.00.');
    if (st.docs.reduce((a, d) => a + (d.size || 0), 0) > MAX_BYTES) stops.push('These PDFs are too large together for one email.');
    const toList = mails(F.to.i.value), ccList = allCc(), badMail = toList.concat(ccList).filter(m => !isMail(m));
    const B = st.billed = st.docs.every(d => !d.inv || !st.aims.student || sameStudent(d.inv.student, noSuffix(st.aims.student))) ? readBilled(toList, ccList) : null; showBilled(B, toList, ccList);
    if (B && B.late.length) checks.unshift({ t: billedLate(B), act: 'Choose who gets it', go: () => { const x = billed.querySelector('input') || F.cc.i; x.scrollIntoView({ block: 'center' }); x.focus(); } });
    if (!plan.empty && st.docs.some(d => d.inv && !d.inv.bill)) checks.push('SAP’s “Bill to” name couldn’t be read, so check who is billed.');
    if (st.family === 'unread') checks.push('AIMS’s family list couldn’t be read, so type the address yourself.');
    if (st.family === 'nosigner') checks.push('AIMS doesn’t show which parent signs the contract, so type the address yourself.');
    if (st.family === 'nomail') checks.push('AIMS has no email for ' + st.signer.name + ', who signs the contract' + (B && B.people.some(g => g.row === st.signer) ? ' and is billed' : '') + '. Type the address yourself.');
    if (st.family === 'ok' && !toList.some(m => m.toLowerCase() === st.signer.mail.toLowerCase()) && !(B && has(ccList, st.signer.mail) && B.others.some(g => has(toList, g.mail)))) checks.push('“To” isn’t the contract signer’s address in AIMS.');
    const ready = !plan.empty && !stops.length && !st.busy;
    if (plan.student) setOnce({ i: F.child.i.dataset.aims ? { dataset: { own: 1 } } : F.child.i }, titleCase(plan.student));
    const f = { greeting: clean(F.greeting.i.value) || 'Parent(s)/Guardian', child: clean(F.child.i.value) || titleCase(plan.student || ''), returning: isNew.value === 'old' };
    if (ready) setOnce(F.subject, subjectOf(plan, f)); else if (!F.subject.i.dataset.own) F.subject.i.value = '';
    const sj = F.subject.i.value, first = ready && plan.pays[0], money1 = (x) => cents(/\./.test(x) ? x : x + '.00') === first.total, date1 = (d) => { const w = dayMonth(first.due).split(' '), m = d.split(/\s+/); return Number(m[0]) === Number(w[0]) && m[1].slice(0, 3).toLowerCase() === w[1].slice(0, 3).toLowerCase(); };
    if (ready && F.subject.i.dataset.own && ((sj.match(/\$ ?[\d,]*\d(\.\d\d)?/g) || []).some(x => !money1(x.replace(/[$ ]/g, ''))) || (sj.match(/\b\d{1,2}\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/gi) || []).some(d => !date1(d)))) checks.push('You typed the subject yourself. Check its amount and date.');
    if (st.draft) checks.push('You made a draft at ' + st.draft + '. If you send from here, delete that draft in Gmail.');
    const html = ready ? render(plan, f) : ''; st.plan = plan;
    const none = html ? '' : st.busy ? 'Reading the PDFs…' : plan.empty && !stops.length ? 'The email appears here once you add the invoices.' : 'The email appears here once the points in red are sorted.';
    if (html !== st.html || none !== st.none || !view.firstChild) { st.html = html; st.none = none; view.replaceChildren(html ? h('iframe', { title: 'Email preview', sandbox: '', srcdoc: '<!DOCTYPE html><meta charset="utf-8"><body style="margin:0">' + forPreview(html) }) : h('p', { class: 'none' }, none)); }
    docs.replaceChildren(...st.docs.map(d => h('li', {}, h('span', { class: 'n' }, d.inv ? d.inv.no : d.file), h('span', { class: 'd' }, d.inv ? 'due ' + shortDate(d.inv.due) : 'not used'), d.inv ? h('span', {}, money(d.inv.total)) : null,
      h('button', { type: 'button', class: 'link', 'aria-label': 'Remove ' + (d.inv ? d.inv.no : d.file), onclick: () => { st.docs = st.docs.filter(x => x !== d); if (d.inv) delete st.accepted[d.inv.no]; refresh(); } }, 'Remove'))));
    const ok = st.docs.filter(d => d.inv).length; count.textContent = st.busy ? 'Reading the PDFs…' : ok ? ok + (ok === 1 ? ' PDF' : ' PDFs') + ' read, ' + money(st.docs.reduce((a, d) => a + (d.inv ? d.inv.total : 0), 0)) + ' in total. Is that every invoice and credit note?' : ''; count.hidden = !count.textContent;
    const fill = (el, head, list) => { const t = list.map(x => x.t || x).join('\n'); if (el.dataset.t === t) return; el.dataset.t = t; el.hidden = !list.length; el.replaceChildren(...(list.length ? [h('b', {}, head), h('ul', {}, list.map(x => x.t ? h('li', {}, x.t + ' ', h('button', { type: 'button', class: 'link', onclick: x.go }, x.act)) : h('li', {}, x)))] : [])); };
    fill(stop, 'Sort this out first', stops); fill(look, 'Please check', plan.empty ? checks.filter(c => c.t || !/wasn’t checked/.test(c)) : checks);
    waits.replaceChildren(...plan.waiting.map(i => { const b = h('input', { type: 'checkbox', onchange: () => { st.accepted[i.no] = b.checked; refresh(); } }); b.checked = !!st.accepted[i.no]; return h('label', { class: 'tick' }, b, h('span', {}, i.no + ' (' + money(i.total) + ') belongs to this student')); }));
    if (ready && st.result && /^(already|unsure|silent)$/.test(st.result.state) && st.result.at && st.result.inv !== invoices().join()) { st.result = null; st.again = false; } // other invoices: the web app is asked again
    const need = [!me.from && 'your Google account', !toList.length && 'a To address', badMail.length && 'a valid address instead of ' + badMail[0]].filter(Boolean);
    st.missing = !me.from ? check : !toList.length || badMail.length ? (toList.some(m => !isMail(m)) || !toList.length ? F.to.i : F.cc.i) : null; goTo.hidden = !ready || !st.missing || !!st.wait;
    const can = ready && !need.length && st.family !== 'reading' && !st.wait, R = st.result, held = (otherBox() || !!R && !!R.at && /^(already|unsure)$/.test(R.state)) && !st.again;
    save.disabled = !can; go.disabled = !can || isSent() || held;
    form.inert = !!st.wait && st.wait.kind !== 'check'; // what is on its way can't be changed meanwhile
    showFrom(); showResult(); showEnd();
    note.textContent = st.wait ? (st.wait.kind === 'check' ? 'Checking your Google account in the small window…' : st.wait.kind === 'send' ? 'Sending in the small window…' : 'Making the draft in the small window…')
      : st.blocked ? 'Chrome blocked the small Google window. Allow pop-ups for AIMS, then press again.' : R ? resultLine(R) : !ready ? '' : st.family === 'reading' ? 'Reading the family list in AIMS…' : (need.length ? 'Still needed: ' + joinAnd(need) + '.'
      : TEST ? 'Test site: goes only to ' + me.from + ', not to the family.' : 'Goes to ' + joinAnd(toList) + (ccList.length ? ', with ' + ccList.length + ' in Cc' : '') + ', from ' + me.from + '.') + (B && B.late.length ? ' ' + billedLate(B) : '');
  }

  // ---------- Google: which account, sending, drafts. Everything goes through a small window that answers with a message ----------
  const timeOf = (ms) => { const d = new Date(ms), t = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); return (d.toDateString() === new Date().toDateString() ? 'at ' : 'on ' + d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ' at ') + t; };
  const invoices = () => st.docs.filter(d => d.inv).map(d => d.inv.no.replace(' ', '')).sort();
  // Google keeps its record per account: after a sending that went, or may have, another account needs the tick as well
  const otherBox = () => !!st.went && me.from !== st.went.from;
  function resultLine(R) {
    if (R.state === 'other') return (st.went.sure ? 'These invoices were already sent from ' : 'An earlier try may have been sent from ') + st.went.from + '. Look in its Sent folder first.';
    if (R.state === 'sent') return '';
    if (R.state === 'drafted') return 'The draft is in the Gmail drafts of ' + R.from + '. ' + (!st.went ? 'Nothing was sent.' : st.went.sure ? 'You already sent these invoices, so this would be a second copy.' : 'Your earlier try to send may have gone. Look in your Sent folder before you use this draft.');
    if (R.state === 'already') return 'Nothing was sent now. These invoices were already sent ' + timeOf(R.at) + '.';
    if (R.state === 'unsure') return 'It may have been sent ' + timeOf(R.at) + '. Look in your Sent folder in Gmail first.';
    if (R.state === 'silent') return R.kind === 'check' ? 'Google didn’t answer. Press “Check my Google account” again.' : R.kind === 'draft' ? 'No answer came from Google. Look in your Gmail drafts, then press again if it isn’t there.' : 'No answer came from Google. Your Sent folder shows whether it went. Pressing again won’t send it twice.';
    if (R.state === 'wrongfrom') return 'Nothing was sent. Google is signed in as ' + R.from + ', not ' + R.wanted + '.';
    if (R.state === 'badkey') return 'Nothing was sent. Google checked your account again, so please press once more.';
    return (R.busy ? '' : 'Nothing was sent. ') + R.why;
  }
  function showFrom() {
    fromA.textContent = me.from || 'Not checked yet'; check.textContent = me.from ? 'Check again' : 'Check my Google account'; check.className = me.from ? 'link' : 'second'; check.disabled = !!st.wait;
    const w = st.wrong, key = w ? w.from + me.from : ''; if (fromMore.dataset.k === key) return; fromMore.dataset.k = key;
    fromMore.replaceChildren(...(w ? [h('p', {}, 'Google in this Chrome is signed in as ' + w.from + ', not ' + me.from + '. To send from ' + me.from + ', sign out of the other account in Google first.'),
      h('button', { type: 'button', class: 'link', onclick: () => { setFrom(w.from, w.key); st.wrong = null; st.result = null; refresh(); check.focus(); } }, 'Use ' + w.from + ' instead')] : []));
  }
  function setFrom(from, key) { me = { from, key }; remember(); }
  function showResult() {
    const R = st.result || (otherBox() ? { state: 'other' } : null), on = !!R && (/^(drafted|already|unsure)$/.test(R.state) || otherBox()) && !st.wait, k = on ? R.state + R.at + otherBox() : ''; done.hidden = !on; if (done.dataset.k === k) return; done.dataset.k = k;
    if (!on) { done.replaceChildren(); return; }
    done.className = 'box done' + (otherBox() || /^(already|unsure)$/.test(R.state) ? ' stop' : ''); const mailbox = 'https://mail.google.com/mail/?authuser=' + encodeURIComponent(R.from || me.from), a = (href, t) => h('p', {}, h('a', { href, target: '_blank', rel: 'noopener' }, t));
    const tick = h('input', { type: 'checkbox', onchange: () => { st.again = tick.checked; refresh(); } }); tick.checked = st.again;
    done.replaceChildren(h('b', {}, { drafted: 'The draft is ready', already: 'Already sent', unsure: 'It may have been sent', other: 'Another account' }[R.state] || 'Another account'), h('p', {}, resultLine(R)), otherBox() && R.state !== 'other' ? h('p', {}, resultLine({ state: 'other' })) : '',
      R.state === 'drafted' ? (R.link ? a(R.link, 'Open the draft in Gmail') : '') : a(mailbox + '#sent', 'Open Sent in Gmail'), otherBox() || /^(already|unsure)$/.test(R.state) ? h('label', { class: 'tick' }, tick, h('span', {}, 'Send it again anyway')) : '');
    done.scrollIntoView({ block: 'nearest' });
  }
  // Sent, or saved as a draft: the form gives way to a screen that says so. Only a draft can go back to the form.
  function showEnd() {
    const R = st.result, on = !!R && !st.wait && (R.state === 'sent' || (R.state === 'drafted' && !st.back)), k = on ? R.state + R.at + (R.state === 'sent' ? st.draft : '') : ''; if (end.dataset.k === k) return; end.dataset.k = k;
    end.hidden = !on; Array.from(dlg.children).forEach(e => { if (e !== end && e.tagName !== 'HEADER') e.hidden = on; }); if (!on) { end.replaceChildren(); return; }
    const sent = R.state === 'sent', d = R.mail, n = d.files, head = h('h3', { tabindex: '-1' }, sent ? 'Invoice sent' : 'The draft is ready'), mark = h('span', { class: 'm', 'aria-hidden': 'true' });
    mark.innerHTML = '<svg viewBox="0 0 56 56"><circle cx="28" cy="28" r="28" fill="' + (sent ? '#2e7d46' : '#233746') + '"/><path d="' + (sent ? 'M17 29l8 8 15-17' : 'M16 20h24v17H16zM16 21l12 9 12-9') + '" fill="none" stroke="#fff" stroke-width="' + (sent ? 4 : 2.5) + '" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const link = R.link || 'https://mail.google.com/mail/?authuser=' + encodeURIComponent(R.from) + (sent ? '#sent' : '#drafts');
    end.replaceChildren(sent ? confetti() : '', h('div', { class: 'card' }, mark, h('div', { role: 'status' }, head, h('p', {}, sent ? 'Sent ' + timeOf(R.at) + ' from ' + R.from + '.' : resultLine(R)), sent && st.draft ? h('p', {}, 'A draft of it is also in Gmail. Delete that one.') : '',
      TEST ? h('p', { class: 't' }, sent ? 'Test site: it went only to ' + R.from + ', not to the family.' : 'Test site: the draft is addressed only to ' + R.from + ', not to the family.') : ''),
      h('dl', {}, h('dt', {}, 'Student'), h('dd', {}, d.child), h('dt', {}, 'To'), h('dd', {}, (TEST ? [R.from] : R.to).join(', ')), !TEST && d.cc.length ? [h('dt', {}, 'Cc'), h('dd', {}, d.cc.join(', '))] : null, h('dt', {}, 'Subject'), h('dd', {}, (TEST ? '[TEST] ' : '') + d.subject), h('dt', {}, 'Attached'), h('dd', {}, n + (n === 1 ? ' PDF' : ' PDFs'))),
      h('div', { class: 'acts' }, sent ? null : h('button', { type: 'button', class: 'link', onclick: () => { st.back = true; refresh(); save.focus(); } }, 'Back to the email'), h('button', { type: 'button', class: 'second', onclick: clearAndClose }, 'Done'), h('a', { class: 'go', href: link, target: '_blank', rel: 'noopener' }, sent ? 'Open the email in Gmail' : 'Open the draft in Gmail'))));
    if (ask.open) ask.close(); // its question is out of date
    head.focus();
  }
  function confetti() {
    const c = ['#8B1B3F', '#FD8204', '#233746', '#2e7d46', '#e8b4c4'], rnd = (a, b) => a + Math.random() * (b - a);
    return h('div', { class: 'confetti', 'aria-hidden': 'true' }, Array.from({ length: 90 }, (x, i) => h('i', { style: 'left:' + rnd(0, 100).toFixed(1) + '%;background:' + c[i % c.length] + ';--d:' + rnd(1.8, 3.2).toFixed(2) + 's;--w:' + rnd(0, 0.6).toFixed(2) + 's;--x:' + rnd(-90, 90).toFixed(0) + 'px;--r:' + rnd(-720, 720).toFixed(0) + 'deg' })));
  }
  const newRef = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  // The window opens within the press itself, or Chrome blocks it
  function start(kind, extra, open) {
    if (st.wait) return;
    const ref = newRef(), name = 'iss-invoice-' + ref, w = Object.assign({ kind, ref, t: Date.now() }, extra), size = 'popup,width=560,height=620,left=' + Math.max(0, Math.round(screenX + (outerWidth - 560) / 2)) + ',top=' + Math.max(0, Math.round(screenY + 80));
    st.blocked = false; st.back = false; st.result = null; st.wrong = null; w.tab = open(ref, name, size); if (!w.tab) { st.blocked = true; refresh(); return; }
    st.refs = st.refs || {}; st.refs[ref] = w; st.wait = w; // a late answer still counts, until everything is cleared
    let shut = 0; w.timer = setInterval(() => { let gone = false; try { gone = w.tab.closed; } catch (e) { gone = false; } shut = gone ? shut + 1 : 0; if (shut < 3 && Date.now() - w.t < WAIT_MS) return; if (st.wait === w) { stopWait(w); if (kind === 'send') wentMaybe(w); st.result = { state: 'silent', kind }; refresh(); } }, 500);
    refresh();
  }
  function wentMaybe(w) { w.silent = !st.went; if (!st.went || !st.went.sure) st.went = { sure: false, from: w.wanted }; }
  function stopWait(w) { clearInterval(w.timer); if (st.wait === w) st.wait = null; }
  function checkAccount() { start('check', {}, (ref, name, size) => window.open(WEB_APP_URL + '?check=1&ref=' + ref + '&aims=' + encodeURIComponent(location.hostname), name, size)); }
  function submit(mode) {
    if ((mode === 'send' ? go : save).disabled || st.wait) return;
    const again = mode === 'send' && st.again && st.result && st.result.at ? st.result.at : 0, to = mails(F.to.i.value);
    start(mode, { mail: { child: clean(F.child.i.value) || st.aims.student, cc: allCc(), subject: clean(F.subject.i.value), files: st.docs.filter(d => d.inv).length }, to, inv: invoices().join(), wanted: me.from }, (ref, name, size) => {
      const tab = window.open('about:blank', name, size); if (!tab) return null;
      const payload = { v: 2, mode, ref, key: me.key, from: me.from, again, aims: location.hostname, app: st.app || '', to, cc: allCc(), subject: clean(F.subject.i.value), html: st.html, text: plainText(st.html), invoices: invoices(), files: st.docs.filter(d => d.inv).map(d => ({ name: d.file, b64: d.b64 })) };
      const form = h('form', { method: 'post', action: WEB_APP_URL, target: name, 'accept-charset': 'UTF-8', hidden: true }, h('input', { type: 'hidden', name: 'payload', value: JSON.stringify(payload) }));
      document.body.append(form); form.submit(); form.remove(); return tab;
    });
  }
  window.addEventListener('message', (e) => {
    const d = e.data; if (!d || typeof d !== 'object' || d.type !== 'iss-invoice' || !GOOGLE.test(e.origin || '') || typeof d.ref !== 'string' || !st.refs || !Object.prototype.hasOwnProperty.call(st.refs, d.ref)) return;
    const w = st.refs[d.ref], at = Number(d.at) > 0 ? Number(d.at) : 0, from = typeof d.from === 'string' ? d.from.toLowerCase() : '', key = typeof d.key === 'string' && /^[A-Za-z0-9_-]{8,200}$/.test(d.key) ? d.key : '';
    if (!(w.kind === 'check' ? /^(ready|refused)$/ : /^(sent|drafted|already|unsure|wrongfrom|badkey|refused)$/).test(d.state)) return;
    if (/^(ready|wrongfrom|badkey)$/.test(d.state) && (!isMail(from) || !key)) return;
    if (/^(already|unsure)$/.test(d.state) && !at) return;
    delete st.refs[d.ref];
    const busy = d.state === 'refused' && d.busy === true;
    if (d.state === 'sent') { st.sent = w.inv; st.went = { sure: true, from }; } else if (d.state === 'already') st.went = { sure: true, from: w.wanted }; else if (d.state === 'unsure' || (busy && w.kind === 'send')) wentMaybe(w);
    else if (w.kind === 'send' && st.went && !st.went.sure && w.silent && /^(refused|wrongfrom|badkey)$/.test(d.state) && !busy) st.went = null; // the late answer to the try that went quiet: it didn't go
    const over = !!st.result && st.result.state === 'sent';
    if (over && d.state !== 'sent') { if (d.state === 'drafted') st.draft = timeOf(at || Date.now()).slice(3); stopWait(w); try { w.tab.close(); } catch (x) { /* already closed */ } refresh(); return; } // the sent screen stays, whatever answers late
    if (st.wait && st.wait !== w) { if (d.state !== 'sent') { refresh(); return; } stopWait(st.wait); } // something newer is under way, but a sending that went is said at once
    stopWait(w); try { w.tab.close(); } catch (x) { /* already closed */ }
    st.again = false; st.wrong = null;
    if (d.state === 'ready') { setFrom(from, key); st.result = null; refresh(); return; }
    const R = { state: d.state, kind: w.kind, at: at || Date.now(), from, mail: w.mail, to: w.to, inv: w.inv, wanted: w.wanted, busy, why: clean(d.why).slice(0, 300) || 'Try again in a minute.', link: /^https:\/\/mail\.google\.com\/mail\/[^\s"<>]*$/.test(d.link || '') ? d.link : '' };
    if (d.state === 'badkey') setFrom(from, key);
    if (d.state === 'wrongfrom') st.wrong = { from, key };
    if (d.state === 'drafted') st.draft = new Date(R.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    st.result = R; refresh();
  });
  } // invoicePage
})();
/* ==== INVOICE EMAIL, end ==== */
(function () {
  'use strict';
  // D99: the Apps Script web app that makes an applicant's Drive folder and ARC (apps-script/drive-arc.gs). Set once, after Liang deploys it.
  const DRIVE_APP_URL = 'https://script.google.com/a/macros/iss.edu.sg/s/AKfycbzX533VvqcgqifH08l8CT5G5204KAzHVGoDalRv_BSYXFuiIo6qFl-ITfjBXiRIo8mD/exec';
  // D104: one body for the beta (test site) and live installs; each AIMS host it may run on, and whether Generate (a Drive write) is on there.
  // The live host is added when Liang gives its address, with generate: false until AG Poly confirms Other 1 and Other 2 on live.
  // tools/promote.js reads the live host from the entry whose site is 'live'. Any other host: the script does nothing.
  // D119: loo: true shows the Letter of Offer condition tick boxes and the empty-Conditions guard; off where the template still holds the fees line (it would print twice); live was switched on 11 Dec 2026 with the live template upload.
  // D108: file: false keeps Open a plain link on that host (no AIMS document is read or sent); absent means on wherever Generate is on.
  const HOSTS = { 'isstest.aimsapp.com': { site: 'test', generate: true, file: true, toddle: true, loo: true, contract: true }, 'iss.aimsapp.com': { site: 'live', generate: true, file: true, toddle: false, loo: true, contract: true } }; // D111: filing on live, Liang 9 Dec 2026; D120: Send to Toddle on the test site only (Liang, 10 Dec 2026); D119: loo (Letter of Offer conditions) on both once the rebuilt live LOO template was uploaded (11 Dec 2026); D128: contract (Request Contract & Invoice) on both, live writing the real Sheet (Liang's card, 14 Dec 2026)
  // D108 size limit for one Open's post (R8), from the 8 Dec 2026 sandbox measurement: the web app took a 48 MB form post and refused
  // 52 MB; files travel as base64 in a urlencoded form (about 1.42 bytes per file byte), so 20 MB of files is about 28 MB on the wire.
  const FILE_POST_LIMIT = 20971520;
  const FILE_POST_MAX_FILES = 40;
  const SITE = Object.prototype.hasOwnProperty.call(HOSTS, location.hostname) ? HOSTS[location.hostname] : null;
  if (!SITE || !/^\/aimsweb\//i.test(location.pathname)) return;
  // D125: AIMS's pop-up dialogs (the Folder's New, for one) are same-origin frames. In a frame this script does one thing: AIMS's
  // "Record Saved!" alert asks the top window's toast (D117) to show instead; anything else, or a top window that is another origin or
  // does not run this script, leaves the browser's own alert. No restyle, no observers, no storage in a frame.
  // ---------- D133: one-step upload in AIMS's Folder dialog (frame admin/app/V12/frmAppFolderExt.aspx; proposals/aims-upload.md) ----------
  // Restyles the dialog and adds one "Upload files": on Liang's press the file chooser opens; once files are picked, AIMS's own
  // "Save before Uploading" is pressed, each file is posted to AIMS's own upload page (frmMediaUpload.aspx: a GET for its form, then
  // that form posted with the file, as AIMS's window does), the file list is refreshed by AIMS's ReloadUpload() and AIMS's Close
  // refreshes the Folder grid. One toast in the top window. AIMS's own fields are kept; its buttons are pressed, never copied.
  // Any control missing: the dialog stays AIMS's own (only the D125 toast hook runs).
  function folderUpload() {
    const P = 'ctl00_ContentPlaceHolder1_', $ = (id) => document.getElementById(id);
    const NEED = [P + 'BnSaveCont', P + 'LBnUpload', P + 'cboUserFolderCat', 'SpanDoc', P + 'txtUserFolderID'];
    const one = (...ids) => { for (const id of ids) { const e = $(P + id); if (e) return e; } return null; };
    const typ = (new URLSearchParams(location.search).get('strType') || ($('HFType') || {}).value || '').trim();
    if (!/^APP$/i.test(typ) || NEED.some(id => !$(id)) || !one('BnBackT', 'BnBack') || typeof window.ReloadUpload !== 'function' || typeof window.DeleteMediaFile !== 'function') return;
    const OUT = 'AIMS signed you out. Sign in again, then reopen this dialog.';
    const listed = () => [...document.querySelectorAll('#SpanDoc a[href]')].map(a => a.textContent.trim());
    // h() of the page code is out of reach here (declared in a block the frame branch never enters), so a local one
    const h = (tag, attrs, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs || {})) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); } e.append(...kids.filter(k => k != null)); return e; };
    const BAD_NAME = /[$&+,/:;=?@<>#%{}|\\^~[\]`']/g;
    const st = { busy: false, phase: '', err: null, pending: [], total: 0, done: [], renamed: false, confirm: null, catErr: false };
    const css = `html.iris-fu body{margin:0!important;padding:0!important;background:#fff;font:14px/1.45 'Montserrat','Segoe UI',system-ui,sans-serif;color:#262626}
html.iris-fu .iris-fu-hide,html.iris-fu td.clsFormHeaderTable,html.iris-fu table:has(> tbody > tr > td.clsFormControlTD){display:none!important}
html.iris-fu.iris-fu-busy select,html.iris-fu.iris-fu-busy input[type=text],html.iris-fu.iris-fu-busy textarea{pointer-events:none;opacity:.6}
html.iris-fu #table1,html.iris-fu table.clsTableDefault{width:100%!important;border-collapse:separate;border-spacing:0}
html.iris-fu #aspnetForm>div[style*="text-align"]{text-align:left!important}
html.iris-fu td[class*=clsFormLabel]{width:130px;padding:16px 16px 0 24px!important;vertical-align:top!important;font:600 14px/1.45 'Montserrat','Segoe UI',sans-serif!important;color:#233746!important;background:none!important;border:0!important;white-space:normal}
html.iris-fu td.clsFormUITD,html.iris-fu td[class*=clsFormLabel]+td{padding:6px 24px 6px 0!important;vertical-align:top;background:none!important;border:0!important}
html.iris-fu td.clsFormMsgTD{background:none!important;border:0!important;padding:4px 24px!important;color:#A85602!important;font:600 13px 'Montserrat','Segoe UI',sans-serif!important}
html.iris-fu td.clsFormSubHeader{padding:14px 24px 4px!important;background:none!important;color:#6b6b6b!important;font:600 12px 'Montserrat','Segoe UI',sans-serif;text-transform:uppercase;letter-spacing:.04em;border:0!important;border-top:1px solid #e9e2e5!important}
html.iris-fu select,html.iris-fu input[type=text],html.iris-fu textarea{box-sizing:border-box;width:100%!important;max-width:460px;border:1px solid #cdbfc6;border-radius:8px;font:14px 'Montserrat','Segoe UI',sans-serif;color:#262626;background:#fff}
html.iris-fu select,html.iris-fu input[type=text]{height:40px;padding:0 10px}
html.iris-fu textarea{height:64px!important;padding:8px 10px;resize:vertical}
html.iris-fu select:focus-visible,html.iris-fu input:focus-visible,html.iris-fu textarea:focus-visible{outline:2px solid #8B1B3F;outline-offset:1px}
html.iris-fu select[aria-invalid=true]{border-color:#FD8204;box-shadow:0 0 0 3px #fef0e5}
.iris-fu-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:20px 24px 8px}
.iris-fu-head h1{margin:0;font:700 20px 'Montserrat','Segoe UI',sans-serif;color:#233746}
.iris-fu-id{font:500 13px 'Montserrat','Segoe UI',sans-serif;color:#6b6b6b;font-variant-numeric:tabular-nums}
.iris-fu-hint{margin:4px 0 0;font-size:12px;color:#6b6b6b}
.iris-fu-msg{margin:4px 0 0;font-size:13px;font-weight:600;color:#A85602}
.iris-fu-up{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin-top:2px}
.iris-fu-files{list-style:none;margin:0 0 8px;padding:0}
#SpanDoc>div{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;padding:6px 0;border-bottom:1px solid #e9e2e5}
#SpanDoc>div>a{color:#233746;overflow-wrap:anywhere}
#SpanDoc>div>span[style*="red"]{display:none!important}
.iris-fu-btn{display:inline-flex;align-items:center;justify-content:center;height:40px;padding:0 18px;border-radius:999px;font:600 15px/1 'Montserrat','Segoe UI',sans-serif;border:1.5px solid transparent;cursor:pointer;white-space:nowrap;box-sizing:border-box;margin:0;background:#fff;color:#8B1B3F}
.iris-fu-btn.pri{background:#8B1B3F;color:#fff;border-color:#8B1B3F}.iris-fu-btn.pri:hover:not([disabled]){background:#721634;border-color:#721634}
.iris-fu-btn.sec{border-color:#8B1B3F}.iris-fu-btn.sec:hover:not([disabled]){box-shadow:0 0 0 3px #f7edf1}
.iris-fu-btn.ghost:hover:not([disabled]){background:#f7edf1}
.iris-fu-btn.danger{color:#A85602;padding:0 10px}.iris-fu-btn.danger:hover:not([disabled]){background:#fef0e5}
.iris-fu-btn.sm{height:30px;padding:0 12px;font-size:13px}
.iris-fu-btn[disabled]{background:#fff!important;color:#6b6b6b!important;border-color:#e9e2e5!important;cursor:not-allowed}
.iris-fu-btn:focus-visible{outline:2px solid #8B1B3F;outline-offset:2px}
.iris-fu-confirm{display:inline-flex;flex-wrap:wrap;gap:6px 8px;align-items:center;background:#fef0e5;border-radius:8px;padding:4px 8px;font-size:13px}
.iris-fu-err{margin-top:10px;max-width:560px;border:1px solid #FD8204;background:#fef0e5;border-radius:8px;padding:10px 12px;font-size:13px}
.iris-fu-err p{margin:0 0 6px}.iris-fu-err .iris-fu-up{margin:0}
.iris-fu-foot{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:14px 24px;margin-top:12px;border-top:1px solid #e9e2e5;background:#faf7f5}
.iris-fu-foot .iris-fu-sp{flex:1}
.iris-fu-last{margin:0;padding:0 24px 14px;background:#faf7f5;font-size:12px;color:#6b6b6b}
@media (prefers-reduced-motion:no-preference){.iris-fu-btn{transition:background .12s,box-shadow .12s}}`;
    const panel = () => $(P + 'UpdatePanel1') || $(P + 'cboUserFolderCat').closest('table') || document.forms[0];
    const saved = () => { const a = $(P + 'LBnUpload'); return !!a && !a.hasAttribute('disabled') && /LBnUpload/.test(a.getAttribute('href') || ''); };
    const catText = () => { const s = $(P + 'cboUserFolderCat'); const o = s && s.options[s.selectedIndex]; return o && s.value ? o.text.trim() : ''; };
    const hideRow = (e) => { if (!e) return; const tr = e.closest('tr'); const keep = [P + 'cboUserFolderCat', 'SpanDoc', P + 'txtUserFolder', P + 'txtContent', P + 'txtRemarks'].map($).filter(Boolean);
      if (tr && !keep.some(k => tr.contains(k))) tr.classList.add('iris-fu-hide'); else e.classList.add('iris-fu-hide'); };
    const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const lastSaved = () => { const by = ($(P + 'txtChangedBy') || {}).value || '', at = ($(P + 'txtChangedDate') || {}).value || '';
      const m = /^(\d{4})-(\d{2})-(\d{2})\s+(\d{1,2}):(\d{2})(?::\d{2})?\s*([AP]M)?/i.exec(at.trim()); if (!m) return '';
      let hr = +m[4]; if (m[6]) { const pm = /p/i.test(m[6]); if (hr === 12) hr = pm ? 12 : 0; else if (pm) hr += 12; }
      return 'Last saved ' + (+m[3]) + ' ' + MON[+m[2] - 1] + ' ' + m[1] + ', ' + String(hr).padStart(2, '0') + ':' + m[5] + (by.trim() ? ' by ' + by.trim() : ''); };
    const press = (...ids) => { const b = one(...ids); if (b) b.click(); };
    // AIMS's partial postbacks (UpdatePanel): wait for the request that a press starts to end
    let reqs = 0, ended = 0; const waiters = [];
    const prm = () => { try { return window.Sys && Sys.WebForms && Sys.WebForms.PageRequestManager ? Sys.WebForms.PageRequestManager.getInstance() : null; } catch (e) { return null; } };
    { const m = prm(); if (m) { m.add_beginRequest(() => { reqs++; }); m.add_endRequest(() => { ended++; waiters.splice(0).forEach(f => f()); }); } }
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));
    // press an AIMS control and wait for its postback to end (or the timeout); alerts in that time are read, not shown
    // (tap false: AIMS's alerts reach Liang as usual). A press that starts no request within 1.5 s (a validator stopped it) ends there.
    // AIMS's functions are called from a timer: its _doPostBack walks arguments.callee.caller looking for an event, which throws on our code
    async function aimsPress(fire, ms, tap) {
      const heard = [], before = ended, began = reqs; if (tap !== false) window.__issAlertTap = (m) => { heard.push(String(m)); return true; };
      try {
        fire(); const t0 = Date.now();
        while (Date.now() - t0 < ms) { if (ended > before) break; if (Date.now() - t0 > 1500 && reqs === began) { heard.nostart = true; break; } await new Promise(r => { const t = setTimeout(r, 200); waiters.push(() => { clearTimeout(t); r(); }); }); }
        await sleep(300); return heard;
      } finally { if (tap !== false) window.__issAlertTap = null; waiters.length = 0; }
    }
    async function aimsSave() {
      const heard = await aimsPress(() => press('BnSaveCont'), 60000);
      if (heard.some(m => /^\s*record saved[!.]?\s*$/i.test(m)) && $(P + 'txtUserFolderID') && $(P + 'txtUserFolderID').value.trim()) return { ok: true };
      if (!heard.length && await sessionGone()) return { ok: false, out: true };
      return { ok: false, msg: heard.length ? heard.join(' ').replace(/\s+/g, ' ').trim() : heard.nostart ? 'check the fields AIMS marks, then try again.' : "AIMS didn't answer. Check the fields, then try again." };
    }
    const signedOut = (r, text) => (r.redirected && /login/i.test(r.url)) || /<input[^>]+type\s*=\s*["']?password/i.test(text) || /frmLogin\.aspx/i.test(r.url);
    const getT = (url, opt, ms) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); return fetch(url, Object.assign({ credentials: 'same-origin', cache: 'no-store', signal: c.signal }, opt)).then(async r => { const text = await r.text(); clearTimeout(t); return { r, text }; }, e => { clearTimeout(t); throw e; }); };
    const base = () => (/^\/aimsweb\//i.exec(location.pathname) || ['/AIMSWEB/'])[0];
    async function sessionGone() { try { const { r, text } = await getT(location.origin + base() + 'admin/General/frmMediaUpload.aspx?strModeID=M', {}, 20000); return signedOut(r, text); } catch (e) { return false; } }
    async function postFile(id, file, name) {
      const q = 'strModeID=M&strPostbackFunc=ReloadUpload()&strField=SpanDoc&strFieldLabel=&strMediaID=APP-' + encodeURIComponent(id) + '&strRefID=' + encodeURIComponent(id)
        + '&strRefTypeID=UserFolder&strMediaTypeID=&strUseID=F&strSizeID=F&strFolder=/aimsweb/Upload/ApplicantFolder/&strFolderURL=/aimsweb/Upload/ApplicantFolder/&strFilename=' + encodeURIComponent(id);
      const url = location.origin + base() + 'admin/General/frmMediaUpload.aspx?' + q;
      let { r, text } = await getT(url, {}, 30000);
      if (signedOut(r, text)) return { out: true };
      const doc = new DOMParser().parseFromString(text, 'text/html'), form = doc.querySelector('form'), fileIn = form && form.querySelector('input[type=file]'), go = doc.getElementById(P + 'BnSave');
      if (!r.ok || !fileIn || !go) return { ok: false };
      const fd = new FormData();
      form.querySelectorAll('input[name],select[name],textarea[name]').forEach(f => { const t = (f.type || '').toLowerCase();
        if (t === 'file' || t === 'submit' || t === 'button' || t === 'image' || t === 'reset' || ((t === 'checkbox' || t === 'radio') && !f.checked)) return;
        if (f.tagName === 'SELECT') { [...f.options].filter(o => o.selected).forEach(o => fd.append(f.name, o.value)); return; } fd.append(f.name, f.value); });
      fd.append(fileIn.name, file, name); fd.append(go.name, go.value || 'Upload');
      ({ r, text } = await getT(new URL(form.getAttribute('action') || url, url).href, { method: 'POST', body: fd }, 180000));
      if (signedOut(r, text)) return { out: true };
      return { ok: r.ok && /File Uploaded/i.test(text) };
    }
    async function run(files, again) {
      if (st.busy || !files.length) return;
      st.busy = true; st.err = null; st.confirm = null;
      if (!again) { st.done = []; st.renamed = false; st.total = files.length; st.before = listed(); }
      let closing = false;
      try {
        if (!again) { st.phase = 'Saving…'; draw(); const s = await aimsSave(); if (s.out) { st.err = { t: OUT }; return; } if (!s.ok) { st.err = { t: "AIMS didn't save the entry: " + s.msg }; return; } }
        const id = $(P + 'txtUserFolderID').value.trim();
        st.pending = files.slice();
        for (let i = 0; i < files.length; i++) {
          st.pending = files.slice(i);
          const f = files[i], name = f.name.replace(BAD_NAME, '-');
          if (again && listed().some(t => !st.before.includes(t) && t.endsWith('-' + name))) { if (name !== f.name) st.renamed = true; st.done.push(name); continue; } // AIMS kept it before saying so
          st.phase = 'Uploading ' + (st.done.length + 1) + ' of ' + st.total + '…'; draw();
          let r; try { r = await postFile(id, f, name); } catch (e) { r = { ok: false }; }
          if (r.out) { st.pending = []; st.err = { t: OUT }; return; }
          if (!r.ok) { st.pending = files.slice(i); st.err = { t: 'Upload of ' + name + " failed: AIMS didn't confirm it. " + st.done.length + ' of ' + st.total + ' uploaded.', retry: true };
            await aimsPress(() => setTimeout(window.ReloadUpload, 0), 30000); return; }
          if (name !== f.name) st.renamed = true; st.done.push(name);
        }
        st.pending = []; st.phase = 'Finishing…'; draw();
        await aimsPress(() => setTimeout(window.ReloadUpload, 0), 30000);
        const cat = catText() || 'this entry', n = st.done.length;
        const msg = { t: 'Uploaded ' + (n === 1 ? st.done[0] : n + ' files') + ' to ' + cat, s: (n === 1 ? '' : st.done.join(', ') + '. ') + (st.renamed ? 'Renamed: AIMS refuses some characters in file names.' : 'AIMS saved the entry and its files.') };
        try { if (typeof window.top.__issSavedToast === 'function') window.top.__issSavedToast(msg); } catch (e) { /* top window elsewhere: no toast */ }
        closing = true; press('BnBackT', 'BnBack'); setTimeout(() => { st.busy = false; st.phase = ''; draw(); }, 15000); // AIMS's Close hides the dialog
      } catch (e) {
        st.err = { t: 'Something went wrong in the upload: ' + (e && e.message || e) + '. ' + st.done.length + ' of ' + st.total + ' uploaded.', retry: !!st.pending.length };
      } finally { if (!closing) { st.busy = false; st.phase = ''; draw(); focusKey(st.err && st.err.retry ? 'retry' : 'upload'); } }
    }
    const picker = h('input', { type: 'file', multiple: true, class: 'iris-fu-hide', 'aria-hidden': 'true', tabindex: '-1' });
    picker.addEventListener('change', () => { const files = [...picker.files]; picker.value = ''; if (files.length) run(files, false); });
    async function removeFile(id) {
      if (st.busy) return; st.confirm = null; st.busy = true; st.phase = 'Removing…'; draw();
      try { await aimsPress(() => setTimeout(window.DeleteMediaFile, 0, id), 30000, false); } finally { st.busy = false; st.phase = ''; draw(); focusKey('upload'); }
    }
    // while a run or a removal waits on AIMS, the fields take no typing (Enter would post the form through AIMS's hidden Save)
    document.addEventListener('keydown', (e) => { if (st.busy && e.key !== 'Tab' && e.target && e.target.closest && e.target.closest('form') && !e.target.closest('.iris-fu-foot')) { e.preventDefault(); e.stopPropagation(); } }, true);
    function choose() {
      if (st.busy) return;
      if (!$(P + 'cboUserFolderCat').value) { st.catErr = true; draw(); $(P + 'cboUserFolderCat').focus(); return; }
      st.catErr = false; st.err = null; draw(); picker.click();
    }
    const btn = (key, label, cls, on, extra) => h('button', Object.assign({ type: 'button', class: 'iris-fu-btn ' + cls, 'data-k': key, onclick: (e) => { e.preventDefault(); if (!st.busy) on(e); } }, extra || {}), label);
    const focusKey = (k) => { const b = k && document.querySelector('.iris-fu-btn[data-k="' + k + '"]'); if (b && !b.disabled) { try { b.focus({ preventScroll: true }); } catch (e) { /* ok */ } } };
    let mo = null, drawing = false;
    function draw() {
      if (drawing) return; drawing = true;
      const fk = document.activeElement && document.activeElement.matches && document.activeElement.matches('.iris-fu-btn') ? document.activeElement.getAttribute('data-k') : null;
      try {
        if (!$(P + 'LBnUpload') || !$(P + 'cboUserFolderCat') || !$('SpanDoc') || !$(P + 'txtUserFolderID')) return; // AIMS changed the dialog: leave it as AIMS drew it
        document.documentElement.classList.toggle('iris-fu-busy', st.busy);
        const pan = panel(), form = document.forms[0] || document.body, sv = saved();
        // header (outside the UpdatePanel, so a postback never wipes it)
        let head = document.querySelector('.iris-fu-head');
        if (!head) { head = h('div', { class: 'iris-fu-head' }, h('h1', { id: 'iris-fu-title' }), h('span', { class: 'iris-fu-id' })); pan.parentNode.insertBefore(head, pan); }
        head.firstChild.textContent = sv ? 'Document' : 'Add a document'; head.lastChild.textContent = ($(P + 'txtUserFolderID').value || '').trim();
        // AIMS's own buttons, Save before Uploading, the Upload link, the ID and Last Update rows: hidden (pressed by ours)
        ['BnSaveT', 'BnDeleteT', 'BnClearT', 'BnBackT', 'BnPrev', 'BnNext', 'bnSave', 'BnDelete', 'BnClear', 'BnBack', 'BnPrevB', 'BnNextB'].forEach(id => { const b = $(P + id); if (b) b.classList.add('iris-fu-hide'); });
        document.querySelectorAll('input[type=submit][value*="Previous"],input[type=submit][value*="Next"]').forEach(b => b.classList.add('iris-fu-hide'));
        ['BnSaveT', 'bnSave', 'BnSaveCont', 'txtUserFolderID', 'txtChangedBy'].forEach(id => hideRow($(P + id)));
        document.querySelectorAll('td.clsFormMsgTD').forEach(td => { const tr = td.closest('tr'); if (tr) tr.classList.toggle('iris-fu-hide', !td.textContent.trim()); }); // AIMS's message line: shown only when AIMS says something (D115)
        $(P + 'LBnUpload').classList.add('iris-fu-hide'); const br = $(P + 'LBnUpload').previousElementSibling; if (br && br.tagName === 'BR') br.classList.add('iris-fu-hide');
        // labels as Liang reads them
        const cat = $(P + 'cboUserFolderCat'); const lab = (f) => { const td = f && f.closest('td'); const l = td && td.previousElementSibling; return l && l.matches('td') ? l : null; };
        [[cat, 'Category', true], [$(P + 'txtUserFolder'), 'Subject'], [$(P + 'txtContent'), 'Contents'], [$(P + 'txtRemarks'), 'Remarks'], [$('SpanDoc'), document.querySelector('#SpanDoc a[href]') ? 'Files' : 'Document']].forEach(([f, t, req]) => {
          const l = lab(f); if (!l) return; if (f && f.id) { const lb = l.querySelector('label') || h('label', { for: f.id }); if (!lb.isConnected) { l.textContent = ''; l.append(lb); } if (f.id !== 'SpanDoc') lb.setAttribute('for', f.id); else lb.removeAttribute('for'); lb.textContent = t; if (req) lb.append(' ', h('span', { 'aria-hidden': 'true', style: 'color:#8B1B3F' }, '*')); } });
        if (cat) { cat.setAttribute('aria-required', 'true'); cat.setAttribute('aria-invalid', st.catErr ? 'true' : 'false'); let m = document.getElementById('iris-fu-catmsg');
          if (st.catErr) { if (!m) { m = h('p', { id: 'iris-fu-catmsg', class: 'iris-fu-msg', role: 'alert' }, 'Choose a category first.'); cat.after(m); } cat.setAttribute('aria-describedby', 'iris-fu-catmsg'); } else { if (m) m.remove(); cat.removeAttribute('aria-describedby'); }
          if (!cat.__irisFu) { cat.__irisFu = true; cat.addEventListener('change', () => { if (st.catErr && cat.value) { st.catErr = false; draw(); } }); } }
        const subj = $(P + 'txtUserFolder'); if (subj && !document.getElementById('iris-fu-subhint')) subj.after(h('p', { id: 'iris-fu-subhint', class: 'iris-fu-hint' }, 'Left empty, AIMS uses the category name.'));
        // files: Remove asks first (AIMS's own [ Delete ] removes at once)
        document.querySelectorAll('#SpanDoc>div').forEach(row => {
          const del = row.querySelector('a[onclick*="DeleteMediaFile"]'); const id = del && (/DeleteMediaFile\('([^']+)'\)/.exec(del.getAttribute('onclick')) || [])[1]; if (!id) return;
          const name = ((row.querySelector('a[href]') || {}).textContent || 'this file').trim();
          const old = row.querySelector('.iris-fu-rm'); if (old && old.dataset.state === (st.confirm === id ? 'c' : 'n') && old.dataset.busy === String(st.busy)) return; if (old) old.remove();
          const box = st.confirm === id
            ? h('span', { class: 'iris-fu-rm iris-fu-confirm', 'data-state': 'c', role: 'group', 'aria-label': 'Remove ' + name }, 'Remove ' + name + "? It can't be undone. ",
                btn('rmyes', 'Remove', 'sec sm', () => removeFile(id), { disabled: st.busy }), btn('rmno', 'Keep', 'ghost sm', () => { st.confirm = null; draw(); focusKey('upload'); }, { disabled: st.busy }))
            : h('span', { class: 'iris-fu-rm', 'data-state': 'n' }, btn('rm-' + id, 'Remove', 'danger sm', () => { st.confirm = id; draw(); focusKey('rmno'); }, { disabled: st.busy }));
          box.dataset.busy = String(st.busy); row.append(box); });
        // Upload files, under the file list
        let up = document.getElementById('iris-fu-up'); if (!up || !up.isConnected) { up = h('div', { id: 'iris-fu-up' }); $(P + 'LBnUpload').after(up); }
        up.textContent = '';
        up.append(h('div', { class: 'iris-fu-up' }, btn('upload', st.busy ? st.phase : 'Upload files', 'pri', choose, { disabled: st.busy, 'aria-busy': st.busy ? 'true' : null }), st.busy ? null : h('span', { class: 'iris-fu-hint', style: 'margin:0' }, 'Saves this entry first, then asks for the files.')));
        if (st.err && !st.busy) up.append(h('div', { class: 'iris-fu-err', role: 'alert' }, h('p', {}, st.err.t), st.err.retry ? h('div', { class: 'iris-fu-up' },
          btn('retry', 'Try again', 'sec sm', () => run(st.pending, true)), btn('aimswin', "Use AIMS's upload window", 'ghost sm', () => { st.err = null; draw(); const a = $(P + 'LBnUpload'); if (a) a.click(); })) : null));
        // one set of actions, at the bottom (outside the UpdatePanel)
        let foot = document.querySelector('.iris-fu-foot'); if (!foot) { foot = h('div', { class: 'iris-fu-foot' }); pan.parentNode.insertBefore(foot, pan.nextSibling); foot.after(h('p', { class: 'iris-fu-last' })); form.append(picker); }
        foot.textContent = '';
        foot.append(...[sv ? btn('delete', 'Delete entry', 'danger', () => press('BnDeleteT', 'BnDelete'), { disabled: st.busy }) : null, h('span', { class: 'iris-fu-sp' }),
          btn('clear', 'Clear', 'ghost', () => { st.err = null; st.catErr = false; press('BnClearT', 'BnClear'); }, { disabled: st.busy }), btn('save', 'Save', 'sec', () => press('BnSaveT', 'bnSave'), { disabled: st.busy }), btn('close', 'Close', 'sec', () => press('BnBackT', 'BnBack'), { disabled: st.busy })].filter(Boolean));
        const ls = lastSaved(), last = foot.nextElementSibling; if (last && last.classList.contains('iris-fu-last')) { last.textContent = sv ? ls : ''; last.classList.toggle('iris-fu-hide', !(sv && ls)); }
        if (fk && !(document.activeElement && document.activeElement.matches('.iris-fu-btn'))) focusKey(fk);
      } finally { drawing = false; if (mo) mo.takeRecords(); }
    }
    document.documentElement.classList.add('iris-fu');
    (document.head || document.documentElement).append(h('style', { id: 'iris-fu-css' }, css));
    draw();
    mo = new MutationObserver(() => { if (!drawing) draw(); }); mo.observe(document.body, { childList: true, subtree: true });
  }

  if (window.top !== window.self) {
    try { const fa = window.alert; window.alert = function (msg) { if (arguments.length === 1 && typeof window.__issAlertTap === 'function' && window.__issAlertTap(msg)) return undefined; /* D133: an Upload run reads AIMS's answer itself */ if (arguments.length === 1 && typeof msg === 'string' && /^\s*record saved[!.]?\s*$/i.test(msg)) { try { const t = window.top.__issSavedToast; if (typeof t === 'function') { t(); return undefined; } } catch (e) { /* another origin: AIMS's own pop-up */ } } return fa.apply(window, arguments); }; } catch (e) { /* ok */ }
    if (/\/frmAppFolderExt\.aspx$/i.test(location.pathname)) { const go = () => { try { folderUpload(); } catch (e) { /* AIMS's own dialog stays */ } }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true }); else go(); } // D133
    return;
  }
  // already running on this page (at document-start the <html> element may not exist yet, so the window holds the flag too)
  if (window.__issRestyle || (document.documentElement && document.documentElement.hasAttribute('data-iss-restyle'))) return;
  window.__issRestyle = true;

  // ---------- D122: runs at document-start, before AIMS's own page scripts (proposals/aims-approve-toast.md) ----------
  // AIMS prints alert('Application Approved.') inline in the page that answers an Approve, while that page is still loading. Only
  // when Iris's own confirmed press left a fresh marker in this tab is that exact message swallowed: the toast comes from the
  // reloaded Approval Status instead (main, decisionToast). Every other alert reaches the browser. The rest of the script waits
  // for the page (DOMContentLoaded), as it did at document-end.
  const DECIDE_KEY = 'iris-decision', DECIDE_MS = 180000;
  const APPROVED_MSG = /^\s*application approved\.?\s*$/i;
  const freshDecision = () => { try { const d = JSON.parse(sessionStorage.getItem(DECIDE_KEY) || 'null'); const age = d && typeof d.at === 'number' ? Date.now() - d.at : -1; return age >= 0 && age < DECIDE_MS ? d : null; } catch (e) { return null; } };
  { const earlyAlert = window.alert;
    // swallowed only when the page parsed so far already shows this application Approved (the status select and App ID come
    // before AIMS's printed alert), so the toast that follows is certain; otherwise AIMS's own pop-up stays
    const approvedHere = (d) => { try { const st = document.querySelector('select[id$="_cboApprStatus"]'), id = document.querySelector('input[id$="_txtAppID"]');
      const o = st && st.options[st.selectedIndex]; return !!o && /^approved$/i.test(o.text.trim()) && !!id && String(id.value || '').trim() === d.app; } catch (e) { return false; } };
    window.alert = function (msg) { if (arguments.length === 1 && typeof msg === 'string' && APPROVED_MSG.test(msg)) { const d = freshDecision(); if (d && d.verb === 'Approve' && d.app && approvedHere(d)) return undefined; } return earlyAlert.apply(window, arguments); }; }
  // ---------- D124: loading feedback for every press that waits on AIMS (proposals/aims-loading-feedback.md) ----------
  // A press is noted (trusted clicks, Enter, a changed field); only when AIMS is really asked (the page starts to leave, an
  // UpdatePanel request begins, AIMS opens a window) does the pressed control show busy. AIMS's confirms, validators and the
  // "Leave site?" question therefore show nothing. Nothing here changes what AIMS sends, except a second press of the control
  // whose request is still open, which is dropped (E324). Every piece sits outside AIMS's form, so the restyle never rebuilds for it.
  const busyUi = (() => {
    const BAR_MS = 400, CHIP_MS = 10000, GIVEUP_MS = 60000, FILE_MS = 3000, PRESS_MS = 1500, POP_MAX_MS = 15000, NEAR_PX = 120; // NEAR_PX: how far the restyle may move a control it redraws on a press (Save moves 24 px)
    const CTL = 'button,a[href],a[onclick],input[type=button],input[type=submit],input[type=image],[role=menuitem],[role=button],[role=tab],#iris-find';
    const ID = { css: 'iris-busy-css', bar: 'iris-busy-bar', cover: 'iris-busy-cover', chip: 'iris-busy-chip', sp: 'iris-busy-sp', msg: 'iris-busy-msg' };
    let press = null, cur = null, mo = null, raf = 0;
    const el$ = (id) => document.getElementById(id);
    const vis = (e) => { if (!e || !e.isConnected) return false; const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none'; };
    const word = (e) => { if (!e) return ''; if (e.tagName === 'SELECT' || (e.tagName === 'INPUT' && !/^(button|submit|image)$/i.test(e.type))) return '#' + (e.id || e.name || ''); return ((e.getAttribute('aria-label') || (e.tagName === 'INPUT' ? e.value || e.alt : e.textContent) || '').trim().split(/\s+/)[0] || '').toLowerCase(); };
    const centre = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    const near = (e, ref) => { if (!e || e.tagName !== ref.tag || word(e) !== ref.word) return false; const c = centre(e); return Math.abs(c.x + scrollX - ref.x) + Math.abs(c.y + scrollY - ref.y) < NEAR_PX; };
    const same = (e) => !!cur && (e === cur.el || (!cur.el.isConnected && near(e, cur)) || (cur.first !== cur.el && near(e, cur))); // the pressed control or the restyle's redraw of it, never a neighbour
    function trigger(item) { // the control that opened a menu whose item was pressed (the menu closes on the press)
      const m = item.closest('[role=menu]'); if (!m) return null;
      const byId = m.id ? document.querySelector('[aria-controls="' + m.id + '"]') : null; if (byId) return byId;
      const p = m.previousElementSibling; if (p && p.matches('button,[role=button]')) return p;
      return (m.parentElement && m.parentElement.querySelector('button[aria-expanded="true"],button')) || null; }
    function note(e) { if (!e || e.closest('#' + ID.chip + ',#' + ID.msg)) return; const c = centre(e); press = { el: e, t: Date.now(), tag: e.tagName, word: word(e), x: c.x + scrollX, y: c.y + scrollY, alt: e.matches('[role=menuitem]') ? trigger(e) : null };
      // the press's own task ends after any confirm() AIMS asked in it (D117: confirm stays native), so a late answer still counts
      const me = press; setTimeout(() => { me.settled = Date.now(); }, 0); }
    function pressed() { // the visible control the person pressed, or its stand-in after the restyle redrew it
      if (!press || (press.settled !== undefined && Date.now() - press.settled > PRESS_MS)) return null;
      if (vis(press.el)) return press.el;
      const s = Array.from(document.querySelectorAll(press.tag)).find(e => vis(e) && near(e, press)); if (s) return s;
      return press.alt && vis(press.alt) ? press.alt : null; }
    function css() {
      if (el$(ID.css)) return;
      const s = document.createElement('style'); s.id = ID.css;
      s.textContent = '#iris-busy-bar{position:fixed;left:0;right:0;top:0;height:3px;z-index:2147483000;overflow:hidden;background:var(--tint-maroon,#f7edf1);pointer-events:none}'
        + '#iris-busy-bar>i{position:absolute;top:0;bottom:0;left:-35%;width:35%;background:var(--iss-maroon,#8B1B3F);animation:iris-busy-bar 1.2s ease-in-out infinite}'
        + '@keyframes iris-busy-bar{to{left:100%}}@keyframes iris-busy-spin{to{transform:rotate(360deg)}}@keyframes iris-busy-pulse{50%{opacity:.55}}'
        + '#iris-busy-sp{position:fixed;z-index:2147483001;box-sizing:border-box;width:14px;height:14px;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;pointer-events:none;animation:iris-busy-spin .8s linear infinite}'
        + '.iris-busy:is(button,input){cursor:progress!important;filter:brightness(.9)}'
        + '#iris-busy-cover{position:fixed;top:0;right:0;bottom:0;z-index:1999;cursor:progress;background:rgba(250,247,245,.4)}'
        + '#iris-busy-cover.iris-skel{background:var(--tint-warm,#faf7f5);padding:24px 32px;box-sizing:border-box;overflow:hidden}'
        + '#iris-busy-cover .k{background:#ebe7e9;border-radius:8px;margin-bottom:10px;animation:iris-busy-pulse 1.6s ease-in-out infinite}'
        + '#iris-busy-cover .g{display:grid;grid-template-columns:minmax(0,30%) minmax(0,1fr);gap:20px}'
        + '#iris-busy-chip,#iris-busy-msg{position:fixed;top:12px;right:16px;z-index:2147483000;display:flex;align-items:center;gap:10px;max-width:calc(100vw - 32px);box-sizing:border-box;padding:6px 6px 6px 16px;background:#fff;border:1px solid var(--border-subtle,#e9e2e5);border-radius:999px;box-shadow:0 6px 24px rgba(35,55,70,.16);font:500 13px/20px var(--iss-font,"Montserrat","Segoe UI",system-ui,sans-serif);color:var(--iss-navy,#233746)}'
        + '#iris-busy-chip button,#iris-busy-msg button{flex:none;border:0;background:none;padding:6px 10px;border-radius:999px;font:600 13px/20px var(--iss-font,"Montserrat",sans-serif);color:var(--iss-maroon,#8B1B3F);text-decoration:underline;cursor:pointer}'
        + '#iris-busy-chip button:hover,#iris-busy-msg button:hover{background:var(--tint-maroon,#f7edf1)}'
        + '@media (prefers-reduced-motion:reduce){#iris-busy-bar>i{animation:none;left:0;width:100%;opacity:.7}#iris-busy-sp{animation:none}#iris-busy-cover .k{animation:none}}'
        + '@media print{#iris-busy-bar,#iris-busy-sp,#iris-busy-cover,#iris-busy-chip,#iris-busy-msg{display:none!important}}';
      (document.head || document.documentElement).append(s); }
    const add = (e) => { (document.body || document.documentElement).append(e); return e; };
    const drop = (id) => { const e = el$(id); if (e) e.remove(); };
    function place() { // the spinner follows its control (scrolling, the restyle moving it)
      raf = 0; const sp = el$(ID.sp); if (!cur || !sp) return;
      if (!cur.el.isConnected) { const s = Array.from(document.querySelectorAll(cur.tag)).find(e => vis(e) && near(e, cur)); if (s) mark(s); }
      const r = cur.el.getBoundingClientRect(); const link = cur.el.tagName === 'A' || cur.el.matches('.iris-link,.iris-back,[role=menuitem]');
      let x = r.left + 7, y = r.top + r.height / 2 - 7;
      const padL = parseFloat(getComputedStyle(cur.el).paddingLeft) || 0;
      if (link) x = r.width > 150 ? r.right - 24 : r.right + 4; else if (/^(SELECT|INPUT)$/.test(cur.el.tagName) && word(cur.el).charAt(0) === '#') x = r.right - 36; else if (r.width < 56) x = r.left + r.width / 2 - 7; else if (padL >= 22) x = r.left + (padL - 14) / 2; else x = r.right + 6; // never over the label
      sp.style.left = x + 'px'; sp.style.top = y + 'px'; sp.style.display = vis(cur.el) && !(cur.covered && !cur.el.closest('#iris-nav')) ? '' : 'none'; // under the skeleton or veil the bar speaks for it
      raf = requestAnimationFrame(place); }
    function mark(e) {
      if (cur.el && cur.el !== e) { cur.el.removeAttribute('aria-busy'); cur.el.classList.remove('iris-busy'); }
      cur.el = e; if (!cur.first) cur.first = e; const c = centre(e); cur.x = c.x + scrollX; cur.y = c.y + scrollY;
      e.setAttribute('aria-busy', 'true'); e.classList.add('iris-busy');
      let sp = el$(ID.sp); if (!sp) { sp = add(document.createElement('span')); sp.id = ID.sp; sp.setAttribute('aria-hidden', 'true'); }
      sp.style.color = getComputedStyle(e).color; if (!raf) raf = requestAnimationFrame(place); }
    function navRight() { const n = el$('iris-nav'); if (!n || !vis(n)) return 0; const r = n.getBoundingClientRect(); return r.left < 1 && r.right < innerWidth / 2 ? r.right : 0; }
    function cover(goes) {
      const c = document.createElement('div'); c.id = ID.cover; c.style.left = navRight() + 'px';
      if (goes) {
        c.className = 'iris-skel'; c.setAttribute('aria-hidden', 'true');
        const k = (h, w) => '<div class="k" style="height:' + h + 'px' + (w ? ';width:' + w : '') + '"></div>';
        c.innerHTML = goes === 'record'
          ? k(56) + '<div class="g"><div>' + k(300) + k(120) + '</div><div>' + Array(9).fill(k(34)).join('') + '</div></div>'
          : k(30, '260px') + k(40, '72%') + '<div style="height:8px"></div>' + Array(10).fill(k(36)).join('');
      }
      const a = document.activeElement; if (a && a !== document.body && !a.closest('#iris-nav')) try { a.blur(); } catch (x) { /* ok */ }
      add(c); }
    function showBar() {
      if (!cur) return; css();
      if (!el$(ID.bar)) { const b = document.createElement('div'); b.id = ID.bar; b.setAttribute('role', 'progressbar'); b.setAttribute('aria-label', 'AIMS is loading'); b.append(document.createElement('i')); add(b); }
      if (cur.kind === 'A' && !el$(ID.cover)) { cover(cur.goes); cur.covered = true; const f = document.forms[0]; if (f && !f.contains(el$('iris-nav')) && !f.inert) { f.inert = true; cur.inert = f; } } }
    function chip() {
      if (!cur) return; drop(ID.chip);
      const t = document.createElement('span'); const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Stop waiting';
      b.addEventListener('click', () => end());
      const c = document.createElement('div'); c.id = ID.chip; c.setAttribute('role', 'status'); c.append(t, b); add(c);
      const tick = () => { if (cur) t.textContent = 'Still waiting for AIMS · ' + Math.floor((Date.now() - cur.t0) / 1000) + ' s'; };
      tick(); cur.iv = setInterval(tick, 1000); }
    function giveUp() {
      end(); css(); drop(ID.msg);
      const m = document.createElement('div'); m.id = ID.msg; m.setAttribute('role', 'alert');
      const t = document.createElement('span'); t.textContent = 'AIMS didn’t answer. Press again or refresh';
      const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Dismiss'; b.addEventListener('click', () => drop(ID.msg));
      m.append(t, b); add(m); }
    function end() {
      if (!cur) return; const c = cur; cur = null;
      c.timers.forEach(clearTimeout); clearInterval(c.iv); if (raf) cancelAnimationFrame(raf); raf = 0;
      if (c.el) { c.el.removeAttribute('aria-busy'); c.el.classList.remove('iris-busy'); }
      if (c.navWas !== undefined) { const nav = el$('iris-nav'); if (nav) nav.querySelectorAll('[aria-current=page]').forEach(a => a.removeAttribute('aria-current')); if (c.navWas) c.navWas.setAttribute('aria-current', 'page'); }
      if (c.inert) c.inert.inert = false;
      [ID.bar, ID.sp, ID.cover, ID.chip].forEach(drop); }
    function goesFor(e) { // the layout a page change leads to, when it is known (L4)
      if (e.dataset && e.dataset.irisGoes) return e.dataset.irisGoes;
      if (!e.closest('#iris-nav')) return null;
      let a = e.tagName === 'A' ? e : null;
      if (!a && e.id === 'iris-find') a = Array.from(document.querySelectorAll('#iris-nav .iris-find-results a[href], #iris-nav [role=listbox] a[href]')).find(vis) || null;
      if (!a) return e.id === 'iris-find' ? 'find' : null;
      let p = ''; try { p = new URL(a.href, location.href).pathname; } catch (x) { return null; }
      if (/ACA\.aspx$/i.test(p)) return 'record';
      if (/home/i.test(p)) return null;
      return /search|mgt|list/i.test(p) ? 'find' : null; }
    function begin(kind) {
      const e = pressed(); if (!e) return false;
      end(); drop(ID.msg); css();
      cur = { kind, t0: Date.now(), tag: e.tagName, word: word(e), el: null, timers: [], goes: kind === 'A' ? goesFor(e) : null };
      mark(e);
      if (kind === 'A' && e.closest('#iris-nav') && e.tagName === 'A') {
        const nav = el$('iris-nav'); cur.navWas = nav.querySelector('a[aria-current=page]') || null;
        nav.querySelectorAll('[aria-current=page]').forEach(a => a.removeAttribute('aria-current')); e.setAttribute('aria-current', 'page'); }
      if (kind === 'A2') cur.timers.push(setTimeout(end, FILE_MS));
      else if (kind !== 'D') cur.timers.push(setTimeout(showBar, BAR_MS), setTimeout(chip, CHIP_MS), setTimeout(giveUp, GIVEUP_MS));
      return true; }
    const FILE_RE = /\bprint\b|export|download|excel/i; // controls AIMS answers with a file (the page stays): Print only, Save and Print, Print Application Form, exports
    const fileLike = (e) => [e, press && press.el].some(x => x && (FILE_RE.test((x.textContent || x.value || x.getAttribute('aria-label') || '').trim()) || FILE_RE.test(x.id || '')));
    // the repeat lock (L5) and the presses, before any other handler of the page (window, capture)
    window.addEventListener('click', (e) => {
      if (!e.isTrusted) return; const t = e.target && e.target.closest ? e.target.closest(CTL) : null; if (!t) return;
      if (same(t)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      note(t); }, true);
    window.addEventListener('keydown', (e) => {
      if (cur && cur.covered && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(F\d+|Escape|Tab|Shift|Control|Alt|Meta)$/.test(e.key) && !(e.target && e.target.closest && e.target.closest('#' + ID.chip + ',#' + ID.msg + ',#iris-nav'))) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (e.key !== 'Enter' || !e.isTrusted) return; const t = e.target && e.target.closest ? (e.target.closest(CTL) || (/^(INPUT|SELECT)$/.test(e.target.tagName) ? e.target : null)) : null; if (!t) return;
      if (same(t)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      note(t); }, true);
    window.addEventListener('change', (e) => { const t = e.target; if (t && /^(SELECT|INPUT)$/.test(t.tagName)) note(t); }, true); // any change: busy follows only if AIMS then posts
    // AIMS opens a window (D): the opener's control is busy until AIMS's page is drawn there; the blank window says so (L6)
    const nativeOpen = window.open;
    window.open = function (url) {
      const w = nativeOpen.apply(this, arguments);
      try {
        let u = null; try { u = url ? new URL(String(url), location.href) : null; } catch (x) { u = null; }
        if (w && u && u.origin === location.origin && w.location.href === 'about:blank' && begin('D')) {
          const d = w.document, m = d.createElement('div'), sp = d.createElement('span'), st = d.createElement('style');
          st.textContent = '@keyframes s{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){span{animation:none!important}}';
          sp.setAttribute('style', 'width:16px;height:16px;border-radius:50%;border:2px solid #8B1B3F;border-right-color:transparent;animation:s .8s linear infinite');
          m.append(sp, 'Loading from AIMS…'); (d.head || d.documentElement).append(st);
          m.setAttribute('style', 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;gap:10px;font:500 15px Montserrat,"Segoe UI",system-ui,sans-serif;color:#233746;background:#faf7f5');
          (d.body || d.documentElement).append(m);
          const me = cur, t0 = Date.now();
          const poll = () => { if (cur !== me) return; let done = Date.now() - t0 > POP_MAX_MS; try { done = done || w.closed || (w.location.href !== 'about:blank' && w.document.readyState !== 'loading'); } catch (x) { done = true; }
            if (done && Date.now() - t0 >= 300) end(); else me.timers[0] = setTimeout(poll, 100); };
          me.timers = [0]; poll(); }
      } catch (x) { /* the window is not ours to read */ }
      return w; };
    function late() { // after main(): its "Leave site?" handler is registered before this one
      window.addEventListener('beforeunload', (e) => {
        if (e.defaultPrevented || (typeof e.returnValue === 'string' && e.returnValue !== '')) return; // the browser asks "Leave site?" first
        const p = pressed(); if (!p) return; begin(fileLike(p) ? 'A2' : 'A'); });
      window.addEventListener('pageshow', (e) => { if (e.persisted) { end(); drop(ID.msg); } });
      try { if (window.Sys && Sys.WebForms && Sys.WebForms.PageRequestManager) { const prm = Sys.WebForms.PageRequestManager.getInstance();
        prm.add_beginRequest(() => { if (press) press.async = true; begin('B'); }); prm.add_endRequest(() => { if (cur && cur.kind === 'B') end(); }); } } catch (x) { /* no async postbacks */ }
    }
    // D124 (E328): a changed field that AIMS posts at once (AutoPostBack: ID Type, FIN, Passport No.) redraws this same record with
    // every typed value, so the record's "Leave site?" question is not for it
    const fieldPost = () => { if (!press || press.async || Date.now() - press.t >= PRESS_MS || !/^(SELECT|INPUT)$/.test(press.tag) || !/__doPostBack/.test(press.el.getAttribute('onchange') || '')) return false;
      const f = document.forms[0], t = f && f.elements.namedItem('__EVENTTARGET'); return !!t && !!press.el.name && t.value === press.el.name; }; // only that field's own full post
    return { late, fieldPost };
  })();

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', main, { once: true }); else main();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', busyUi.late, { once: true }); else busyUi.late();
  function main() {
  const root = document.documentElement; root.setAttribute('data-iss-restyle', '1');

  const PAGE = /frmAppSearch\.aspx$/i.test(location.pathname) ? 'list'
    : /frmAppACA\.aspx$/i.test(location.pathname) ? 'app'
    : /frmStudContractApprMgt\.aspx$/i.test(location.pathname) ? 'contractApproval' : 'other';

  const IS_POPUP = (!!window.opener || /\/frm\w*search\w*\.aspx$/i.test(location.pathname)) && !document.querySelector('.main-header,#ctl00_divV4,.desktop-menu-panel,#adminMobileMenuPanel');
  if (IS_POPUP) document.body.classList.add('iris-popup');
  // D119: AIMS's intake window tells the application record it is open (every 0.5 s), so the record holds its Save until it closes,
  // even after the record has reloaded and lost the window it opened
  if (IS_POPUP && window.opener && /\/frmAppProgExt\.aspx$/i.test(location.pathname)) {
    const beatApp = new URLSearchParams(location.search).get('strAppID') || '';
    const beat = () => { try { window.opener.postMessage({ type: 'iris-intake-open', app: beatApp }, location.origin); } catch (e) { /* opener gone or elsewhere */ } };
    beat(); setInterval(beat, 500);
  }

  // ---------- helpers ----------
  const $ = (sel, el) => (el || document).querySelector(sel);
  const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));
  const txt = (el) => (el ? (el.innerText !== undefined ? el.innerText : el.textContent) || '' : '').replace(/\s+/g, ' ').trim();
  // a header cell's own text: innerText would come back in capitals now that the headers are drawn in capitals
  const htxt = (el) => (el ? (el.textContent || '') : '').replace(/\s+/g, ' ').trim();
  const selText = (el) => { if (!el) return ''; const o = el.options && el.options[el.selectedIndex]; const t = o ? o.text.trim() : ''; return /^--\s*select\s*--$/i.test(t) ? '' : t; };
  const val = (el) => { const v = el ? String(el.value || '').trim() : ''; return v === '01-01-0100' ? '' : v; };
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function parseDate(s) { const m = /^(\d{1,2})-(\d{1,2})-(\d{4})/.exec(String(s || '').trim()); if (!m || m[3] === '0100') return null; return { y: +m[3], m: +m[2], d: +m[1], key: +m[3] * 10000 + +m[2] * 100 + +m[1] }; }
  function niceDate(s) { const d = parseDate(s); return d ? d.d + ' ' + MONTHS[d.m - 1] + ' ' + d.y : (s || ''); }
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v; else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
    return el;
  }
  // A button that clicks AIMS's own control. The control is looked up again at click time,
  // because AIMS's partial updates replace its elements.
  function proxy(find, label, opts) {
    const o = opts || {}; const target = find();
    const b = h('button', { type: 'button', class: 'iris-btn ' + (o.primary ? 'iris-pri' : (o.cls || 'iris-sec')), disabled: !target || isOff(target) ? true : null,
      title: !target ? 'Not available on this page in AIMS' : (isOff(target) ? 'AIMS has this switched off at this step' : null) }, label);
    b.addEventListener('click', () => { const t = find(); if (t && !isOff(t)) t.click(); });
    return b;
  }
  function link(label, onclick) { return h('button', { type: 'button', class: 'iris-link', onclick }, label); }
  const goRec = (b) => { b.setAttribute('data-iris-goes', 'record'); return b; }; // D124: opens a record (skeleton while AIMS loads it)
  // A LinkButton that ASP.NET switched off is an <a disabled="disabled">, which has no .disabled property
  const isOff = (el) => !!el && (el.disabled === true || el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true');
  let warned = false;
  function warnText(t) { if (warned) return; warned = true; console.warn(t); }
  function warn(missing) { warnText('ISS AIMS restyle: page layout not recognised (missing ' + missing + '), so AIMS is shown as it is.'); }

  // ---------- D117: AIMS's "Record Saved!" as a toast (every AIMS page, pop-ups too; proposals/aims-save-toast.md) ----------
  // Only an alert whose whole text is the save success becomes a toast; every other alert, and confirm/prompt, reach the browser unchanged.
  // Nothing is clicked, saved or changed: alert() returns nothing either way, so AIMS's code after it runs as before.
  const SAVED_MSG = /^\s*record saved[!.]?\s*$/i;
  const isSavedMsg = (m) => typeof m === 'string' && SAVED_MSG.test(m);
  const TOAST_MS = 60000, TOAST_KEY = 'iris-saved-toast', TOAST_CARRY_MS = 10000;
  const toast = { el: null, left: 0, since: 0, timer: null, held: false, shownAt: 0, back: null };
  const TOAST_CSS = '#iris-toast{position:fixed;right:16px;bottom:16px;z-index:2000;box-sizing:border-box;width:min(360px,calc(100vw - 32px));display:flex;gap:12px;align-items:flex-start;padding:14px 12px 14px 16px;background:#fff;border:1px solid var(--border-subtle,#e9e2e5);border-radius:12px;box-shadow:0 8px 28px rgba(35,55,70,.18);font-family:var(--iss-font,"Montserrat","Segoe UI",system-ui,sans-serif);color:var(--iss-navy,#233746);animation:iris-toast-in .18s ease-out}'
    + '#iris-toast .iris-toast-tick{flex:none;width:22px;height:22px;border-radius:50%;background:#1f7a4d;color:#fff;font:700 13px/22px var(--iss-font,"Montserrat",sans-serif);text-align:center}'
    + '#iris-toast .iris-toast-body{flex:1;min-width:0}#iris-toast .iris-toast-t{margin:0;font:600 14px/22px var(--iss-font,"Montserrat",sans-serif)}#iris-toast .iris-toast-s{margin:2px 0 0;font:400 13px/18px var(--iss-font,"Montserrat",sans-serif);color:var(--text-muted,#6b6b6b)}'
    + '#iris-toast .iris-toast-x{flex:none;width:28px;height:28px;margin:-3px 0 0;padding:0;border:0;border-radius:6px;background:transparent;color:#5b5258;font:400 20px/28px system-ui,sans-serif;cursor:pointer}#iris-toast .iris-toast-x:hover{background:var(--tint-navy,#eef1f2)}#iris-toast .iris-toast-x:focus-visible{outline:2px solid var(--iss-navy,#233746);outline-offset:1px}'
    + '@keyframes iris-toast-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){#iris-toast{animation:none}}@media print{#iris-toast{display:none!important}}';
  // bottom right (D125): 16 px from the corner; in the narrow layout 12 px above the bottom bar; the Conditions note sits above the toast
  function placeToast() {
    let b = 16; const bar = document.querySelector('.iris-bar');
    if (bar && bar.offsetHeight > 0 && getComputedStyle(bar).position === 'fixed') b = bar.offsetHeight + 12;
    const t = document.getElementById('iris-toast'), n = document.getElementById('iris-loo-note');
    if (t) t.style.bottom = b + 'px';
    if (n) n.style.bottom = (b + (t ? t.offsetHeight + 8 : 0)) + 'px';
  }
  function closeToast() {
    if (toast.timer) clearTimeout(toast.timer); toast.timer = null;
    const hadFocus = !!toast.el && toast.el.contains(document.activeElement);
    if (toast.poll) clearInterval(toast.poll); toast.poll = null;
    if (toast.el) toast.el.remove(); toast.el = null; toast.held = false;
    if (hadFocus && toast.back && toast.back.isConnected) { try { toast.back.focus({ preventScroll: true }); } catch (e) { /* ok */ } } toast.back = null;
    try { sessionStorage.removeItem(TOAST_KEY); } catch (e) { /* ok */ }
    placeToast();
  }
  const runToast = () => { if (toast.timer) clearTimeout(toast.timer); toast.since = Date.now(); toast.timer = setTimeout(closeToast, Math.max(0, toast.left)); };
  const holdToast = () => { if (toast.held || !toast.el) return; toast.held = true; if (toast.timer) clearTimeout(toast.timer); toast.timer = null; toast.left -= Date.now() - toast.since; };
  const freeToast = () => { if (!toast.held || !toast.el) return; if (toast.el.matches(':hover') || toast.el.contains(document.activeElement)) return; toast.held = false; runToast(); };
  const hhmm = (d) => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  // at: when AIMS said it saved; left: how long the toast still stays
  function showToast(at, left, msg) {
    const t = msg && msg.t ? msg.t : 'Saved successfully', s = msg && msg.s ? msg.s : 'AIMS saved the record at ' + hhmm(new Date(at));
    if (toast.el) { if (toast.timer) clearTimeout(toast.timer); toast.el.remove(); }
    if (!document.getElementById('iris-toast-css')) (document.head || document.documentElement).append(h('style', { id: 'iris-toast-css' }, TOAST_CSS));
    const el = h('div', { id: 'iris-toast', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' },
      h('span', { class: 'iris-toast-tick', 'aria-hidden': 'true' }, '✓'),
      h('div', { class: 'iris-toast-body' }, h('p', { class: 'iris-toast-t' }, t), h('p', { class: 'iris-toast-s' }, s)),
      h('button', { type: 'button', class: 'iris-toast-x', 'aria-label': 'Close', title: 'Close', onclick: closeToast }, '×'));
    el.addEventListener('mouseenter', holdToast); el.addEventListener('focusin', (e) => { if (!toast.back && e.relatedTarget && !el.contains(e.relatedTarget)) toast.back = e.relatedTarget; holdToast(); });
    el.addEventListener('mouseleave', () => setTimeout(freeToast, 0)); el.addEventListener('focusout', () => setTimeout(freeToast, 0));
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeToast(); } });
    toast.el = el; toast.held = false; toast.left = left; toast.shownAt = at;
    document.body.append(el); placeToast(); runToast();
    if (toast.poll) clearInterval(toast.poll); toast.poll = setInterval(placeToast, 400); // the narrow bottom bar is built or resized after a toast that survived a reload
    try { sessionStorage.setItem(TOAST_KEY, JSON.stringify(msg ? { at: at, t: t, s: s } : { at: at })); } catch (e) { /* the toast just won't survive a reload */ }
    if (IS_POPUP && window.opener) { try { if (window.opener.location.origin === location.origin) window.opener.sessionStorage.setItem(TOAST_KEY, JSON.stringify({ at: at })); } catch (e) { /* opener gone or elsewhere */ } }
  }
  const savedToast = () => showToast(Date.now(), TOAST_MS);
  window.__issSavedToast = (m) => { if (m && typeof m.t === 'string') showToast(Date.now(), TOAST_MS, { t: m.t, s: typeof m.s === 'string' && m.s ? m.s : ' ' }); else savedToast(); }; // D125: a same-origin frame (the Folder's New dialog) asks for the toast here; D133: the upload run passes its own text
  window.addEventListener('scroll', placeToast, { passive: true }); window.addEventListener('resize', () => { placeToast(); [120, 400, 1000].forEach(ms => setTimeout(placeToast, ms)); }); // the narrow layout switches a moment after the resize
  // the hook: AIMS calls window.alert, found at call time, so later wrappers (D103's automatic save, runAims) sit on top of this one
  { const nativeAlert = window.alert;
    window.alert = function (msg) { if (arguments.length === 1 && isSavedMsg(msg)) { try { savedToast(); return undefined; } catch (e) { /* the toast failed: AIMS's own pop-up instead */ } } return nativeAlert.apply(window, arguments); }; }
  // T9: a save just before a reload or a move to another AIMS page shows again for the time left
  try { const c = IS_POPUP && history.length <= 1 ? null : JSON.parse(sessionStorage.getItem(TOAST_KEY) || 'null'); const age = c && typeof c.at === 'number' ? Date.now() - c.at : -1;
    if (age >= 0 && age < TOAST_CARRY_MS) showToast(c.at, TOAST_MS - age, typeof c.t === 'string' && typeof c.s === 'string' ? { t: c.t, s: c.s } : null); else sessionStorage.removeItem(TOAST_KEY); } catch (e) { /* ok */ }
  // T10: a pop-up (parent, programme) that saves and closes hands the toast to the window that opened it
  window.addEventListener('message', (e) => { const d = e.data; if (e.origin !== location.origin || !d || d.type !== 'iris-saved-toast' || typeof d.at !== 'number') return;
    const age = Date.now() - d.at; if (age >= 0 && age < TOAST_CARRY_MS) showToast(d.at, TOAST_MS - age); });
  window.addEventListener('pagehide', () => { if (!IS_POPUP || !toast.el || !window.opener || Date.now() - toast.shownAt >= TOAST_CARRY_MS) return;
    try { window.opener.postMessage({ type: 'iris-saved-toast', at: toast.shownAt }, location.origin); } catch (e) { /* opener gone or elsewhere */ } });

  // ---------- skin (every AIMS page) ----------
  const SKIN = `
:root{--iss-maroon:#8B1B3F;--iss-maroon-hover:#721634;--iss-maroon-press:#5C122A;--iss-maroon-deep:#6C1531;--iss-navy:#233746;--iss-orange:#FD8204;--iss-orange-text:#A85602;--iss-charcoal:#262626;--tint-maroon:#f7edf1;--tint-orange:#fef0e5;--tint-navy:#eef1f2;--tint-warm:#faf7f5;--text-muted:#6b6b6b;--border-subtle:#e9e2e5;--border-strong:#cdbfc6;--iss-font:'Montserrat','Segoe UI',system-ui,sans-serif}
body{font-family:var(--iss-font)!important;color:var(--iss-charcoal);background:var(--tint-warm)}
body,body td,body th,body input,body select,body textarea,body a,body span,body div{font-family:var(--iss-font)}
.main-header{background:#fff;border-bottom:1px solid var(--border-subtle)}
.desktop-menu-panel,.desktop-menu-panel .dxm-main{background:var(--iss-maroon)!important;border-color:var(--iss-maroon)!important}
.desktop-menu-panel .dxm-item.dxm-hovered,.desktop-menu-panel .dxm-item:hover{background:var(--iss-maroon-deep)!important}
.desktop-menu-panel a{color:#fff!important}
input[type=search]{border:1px solid var(--field-border);border-radius:8px;padding:4px 8px;background:#fff;color:var(--iss-charcoal)}
:where(input[type=submit],input[type=button]):hover:not([disabled]){background:var(--tint-maroon)}
:where(input[type=submit],input[type=button])[disabled]{border-color:var(--border-subtle);color:var(--text-muted);cursor:not-allowed}
a.clsRecordCmdLabel{color:var(--iss-maroon);font-weight:600}
td.clsFormHeaderTable{background:var(--iss-maroon)!important;color:#fff!important;font-weight:600}
td.clsFormControlTD,td.clsFormMsgTD{background:var(--tint-warm)!important}
:focus-visible{outline:2px solid var(--iss-maroon);outline-offset:2px}
.iris-armed{background:var(--tint-orange)!important;border-color:var(--iss-orange)!important;color:var(--iss-charcoal)!important}
.iris-armed-note{margin-left:6px;font-weight:700;color:var(--iss-charcoal);background:var(--tint-orange);border-radius:999px;padding:2px 8px;font-size:13px}
/* added panel */
.iris-panel{font-family:var(--iss-font);color:var(--iss-charcoal);background:#fff;border-radius:20px;box-shadow:0 2px 14px rgba(139,27,63,.08);padding:24px;margin:12px 0 16px;max-width:1280px;text-align:left}
.iris-panel h1{color:var(--iss-maroon);font-size:32px;line-height:1.15;font-weight:600;margin:0 0 4px;letter-spacing:-.01em}
.iris-panel h2{color:var(--iss-maroon);font-size:24px;line-height:1.15;font-weight:600;margin:0 0 8px}
.iris-panel h3{color:var(--iss-navy);font-size:16px;font-weight:600;margin:16px 0 8px}
.iris-panel p{margin:4px 0;line-height:1.6;font-size:14px}
.iris-muted{color:var(--text-muted);font-size:13px}
.iris-meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center;color:var(--iss-navy);font-size:14px}
.iris-badge{display:inline-flex;align-items:center;border-radius:999px;padding:2px 10px;font-size:13px;font-weight:600;background:var(--tint-navy);color:var(--iss-navy)}
.iris-badge.iris-orange{background:var(--tint-orange);color:var(--iss-charcoal)}
.iris-btn{display:inline-flex;align-items:center;justify-content:center;padding:0 20px;border-radius:999px;font:700 14px var(--iss-font);cursor:pointer;margin:0;box-sizing:border-box}
.iris-pri{background:var(--iss-maroon);color:#fff;border:1.5px solid var(--iss-maroon)}

.iris-sec{background:#fff;color:var(--iss-maroon);border:1.5px solid var(--iss-maroon)}
.iris-btn[disabled]{background:#fff;color:var(--text-muted);border-color:var(--border-subtle);cursor:not-allowed}
.iris-link{background:none;border:0;padding:4px 0;color:var(--iss-maroon);font:600 14px var(--iss-font);text-decoration:underline;cursor:pointer;text-align:left}
.iris-btn:focus-visible,.iris-link:focus-visible,.iris-tile:focus-visible,.iris-step:focus-visible{outline:2px solid var(--iss-maroon);outline-offset:2px}
.iris-row{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:12px}
.iris-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:16px 0}
.iris-tile{min-height:100px;text-align:left;display:flex;flex-direction:column;gap:4px;padding:16px;border-radius:12px;cursor:pointer;font-family:var(--iss-font);background:#fff;color:var(--iss-navy);border:1.5px solid var(--border-subtle)}
.iris-tile[aria-pressed=true]{background:var(--iss-maroon);color:#fff;border-color:var(--iss-maroon);box-shadow:0 6px 24px rgba(139,27,63,.12)}
.iris-tile .iris-count{font-size:28px;font-weight:700;line-height:1}
.iris-tile .iris-label{font-size:15px;font-weight:600}
.iris-tile .iris-mean{font-size:12px;opacity:.85}
.iris-table{width:100%;border-collapse:collapse;margin-top:12px;font-size:14px}
.iris-table th{text-align:left;color:var(--iss-navy);font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.08em;padding:8px;border-bottom:1px solid var(--border-subtle)}
.iris-table td{padding:10px 8px;border-bottom:1px solid var(--border-subtle);vertical-align:middle}
.iris-table .iris-name{font-weight:600}
.iris-empty{background:var(--tint-warm);border-radius:12px;padding:24px;margin-top:12px}
.iris-path ol{list-style:none;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px;padding:0;margin:16px 0}
.iris-step{width:100%;min-height:64px;text-align:left;display:flex;flex-direction:column;gap:2px;padding:10px 12px;border-radius:12px;border:1.5px solid var(--border-subtle);background:#fff;color:var(--iss-navy);cursor:pointer;font-family:var(--iss-font)}
.iris-step .iris-sname{font-weight:600;font-size:14px}
.iris-step .iris-sstate{font-size:12px}
.iris-step.iris-done{background:var(--tint-navy)}
.iris-step.iris-now{border-color:var(--iss-maroon)}
.iris-step.iris-bad .iris-sstate{color:var(--iss-maroon);font-weight:700}
.iris-step[aria-current=step]{background:var(--iss-maroon);color:#fff;border-color:var(--iss-maroon)}
.iris-step[aria-current=step] .iris-sstate{color:#fff}
.iris-grid{display:grid;grid-template-columns:minmax(0,2fr) minmax(240px,1fr);gap:24px}
.iris-card{border:1px solid var(--border-subtle);border-radius:12px;padding:20px}
.iris-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin-top:12px}
.iris-fact{display:flex;flex-direction:column;gap:2px}
.iris-fact .iris-k{font-size:12px;color:var(--text-muted)}
.iris-fact .iris-v{font-size:14px;font-weight:600;color:var(--iss-navy)}
.iris-docs{list-style:none;padding:0;margin:0}
.iris-docs li{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:8px 0;border-bottom:1px solid var(--border-subtle)}
.iris-else{margin-top:24px}
@media (max-width:900px){.iris-grid{grid-template-columns:1fr}.iris-path ol{grid-template-columns:repeat(2,minmax(0,1fr))}}`;
  document.head.append(h('style', { id: 'iris-skin', text: SKIN }));

  // ---------- second-click guard (every AIMS page) ----------
  const GUARD_MS = 5000;
  function guardKind(el) {
    if (!el || (el.closest && el.closest('.iris-panel,.iris-gen,.iris-toolbar,#iris-nav,#iris-topbar,.iris-pf,.iris-rp,.iris-bar,.iris-dlg,.iris-menu,.iris-ar-more'))) return null; // the script's own controls ask in their own words
    const id = el.id || ''; const label = (el.tagName === 'INPUT' ? el.value : txt(el)) || '';
    if (/chkArchiveStatus$/i.test(id)) return 'archive';
    if (el.tagName === 'INPUT' && !/^(submit|button|image)$/i.test(el.type)) return null; // never a field someone types in
    if (/Delete/i.test(id) || /^delete\b/i.test(label)) return 'delete';
    if (/lBnArchive/i.test(id) || /^archive$/i.test(label)) return 'archive';
    if (PAGE === 'contractApproval' && /^pending\b/i.test(label)) return 'pending';
    if (PAGE === 'contractApproval' && /^reject\b/i.test(label)) return 'reject';
    if (/frmEnrolACA\.aspx$/i.test(location.pathname) && /_CtrlEnrolACA1_BnCancel$/i.test(id)) return 'cancel';
    if (/frmBatchGenStudContract\.aspx$/i.test(location.pathname) && /BnGenStudContract$/i.test(id)) return 'generate';
    return null;
  }
  const ARMED_LABEL = { delete: 'Click again to delete', archive: 'Click again to archive', pending: 'Click again to set to pending', cancel: 'Click again to cancel the enrolment', reject: 'Click again to reject', generate: 'Click again to generate' };
  function disarm(el) {
    if (!el.__irisArmed) return; clearTimeout(el.__irisArmed.timer);
    if (el.__irisArmed.note) el.__irisArmed.note.remove();
    else if (el.tagName === 'INPUT') el.value = el.__irisArmed.label; else el.textContent = el.__irisArmed.label;
    el.classList.remove('iris-armed'); el.__irisArmed = null;
  }
  document.addEventListener('click', (e) => {
    const el = e.target && e.target.closest ? e.target.closest('a,input,button') : null;
    const kind = guardKind(el); if (!kind) return;
    if (el.__irisArmed && Date.now() - el.__irisArmed.at < GUARD_MS) { disarm(el); return; } // second click goes through to AIMS
    e.preventDefault(); e.stopImmediatePropagation();
    const armed = { at: Date.now(), label: el.tagName === 'INPUT' ? el.value : el.textContent, note: null };
    if (el.type === 'checkbox') { armed.note = h('span', { class: 'iris-armed-note', role: 'status' }, ARMED_LABEL[kind]); el.after(armed.note); }
    else if (el.tagName === 'INPUT') el.value = ARMED_LABEL[kind]; else el.textContent = ARMED_LABEL[kind];
    el.classList.add('iris-armed'); el.__irisArmed = armed;
    armed.timer = setTimeout(() => disarm(el), GUARD_MS);
  }, true);

  // =====================================================================
  // Release 2 (D88, proposals/aims-whole.md B1 to B24): side menu built from AIMS's own menu tree, and the same
  // layouts on every page (find, record, report, home), plus the Enrolments list and the enrolment record.
  // =====================================================================
  const R2_CSS = `
.iris-vh{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.iris-hide{display:none!important}
.iris-gen [hidden],#iris-nav [hidden]{display:none!important}
body.iris-has-nav table:has(> tbody > tr > td.legacy-grid-mobile-host){width:100%}
body:not(.iris-more) .iris-fold{display:none!important}
body:not(.iris-show-filters) .iris-efilter{display:none!important}
body:not(.iris-show-grid) .iris-egrid{display:none!important}
body.iris-has-nav .desktop-menu-panel,body.iris-has-nav #adminMobileMenuButton,body.iris-has-nav #adminMobileMenuPanel{display:none!important}
#iris-nav{position:fixed;left:0;top:0;bottom:0;width:262px;box-sizing:border-box;z-index:1000;background:#fff;border-right:1px solid var(--border-subtle);color:var(--iss-navy);font-family:var(--iss-font);display:flex;flex-direction:column;padding:14px 10px 10px}
#iris-nav .iris-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;margin:0 -4px;padding:0 4px}
#iris-nav .iris-nav-brand{font-weight:700;font-size:15px;letter-spacing:.02em;margin:0 4px 10px;color:var(--iss-maroon)}
#iris-nav input[type=search]{width:100%;box-sizing:border-box;border:1px solid #8f8389;border-radius:8px;padding:8px 10px;font:500 13px var(--iss-font);color:var(--iss-charcoal);background:#fff}
#iris-nav .iris-find-count{font-size:12px;margin:8px 4px 4px;min-height:0;color:var(--text-muted)}
#iris-nav ul,#iris-nav ol{list-style:none;margin:0;padding:0}
#iris-nav .iris-groups{margin-top:6px}
#iris-nav .iris-ico{flex:none;display:inline-flex;width:18px;height:18px;color:var(--iss-maroon)}
#iris-nav .iris-ico svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#iris-nav a{display:flex;align-items:center;gap:10px;min-height:30px;box-sizing:border-box;color:var(--iss-navy)!important;text-decoration:none;font:500 13px/1.3 var(--iss-font);padding:5px 8px;border-radius:8px}
#iris-nav a:hover{background:var(--tint-navy)}
#iris-nav a[aria-current=page]{background:var(--tint-maroon);color:var(--iss-maroon)!important;font-weight:700}
#iris-nav a.iris-toplink{font-weight:600;min-height:32px}
#iris-nav .iris-label{margin:12px 8px 4px;font:700 11px/1.3 var(--iss-font);letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted)}
#iris-nav .iris-rsec{margin-top:4px}
#iris-nav .iris-cat{display:flex;align-items:center;gap:10px;margin:0;padding:6px 8px 2px;font:700 11px/1.3 var(--iss-font);letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted)}
#iris-nav .iris-rsec>ul{margin-left:18px;padding-left:10px}
#iris-nav .iris-stages>li{position:relative;padding-left:32px;padding-bottom:4px}
#iris-nav .iris-stages>li::before{content:'';position:absolute;left:11px;top:28px;bottom:-2px;width:1px;background:var(--border-strong)}
#iris-nav .iris-stages>li:last-child::before{display:none}
#iris-nav .iris-num{position:absolute;left:0;top:3px;width:22px;height:22px;box-sizing:border-box;border:1.5px solid var(--iss-maroon);border-radius:50%;background:#fff;color:var(--iss-maroon);font:700 11px/19px var(--iss-font);text-align:center}
#iris-nav .iris-stagehead{margin:0;padding:4px 8px;font:700 14px/1.3 var(--iss-font);color:var(--iss-navy)}
#iris-nav .iris-rpath{display:block;font-size:11px;color:var(--text-muted);padding:0 8px 6px}
#iris-nav.iris-filtering .iris-groups{display:none}
#iris-nav .iris-findrow{position:relative;display:flex;gap:6px;align-items:center}
#iris-nav .iris-findrow .iris-pop{left:auto;right:0;min-width:200px}
.iris-sheet [hidden]{display:none!important}
#iris-nav .iris-findrow input{flex:1 1 auto;min-width:0}
#iris-nav .iris-plus{flex:none;width:34px;height:34px;border:1px solid #8f8389;border-radius:8px;background:#fff;color:var(--iss-maroon);font:600 20px/1 var(--iss-font);cursor:pointer}
#iris-nav .iris-plus:hover{background:var(--tint-navy)}
#iris-nav .iris-foot{flex:none;position:relative;border-top:1px solid var(--border-subtle);margin-top:8px;padding-top:6px}
#iris-nav .iris-footbtn{width:100%;display:flex;align-items:center;gap:10px;background:none;border:0;color:var(--iss-navy);font:600 13px var(--iss-font);padding:6px 8px;min-height:34px;box-sizing:border-box;border-radius:8px;cursor:pointer;text-align:left}
#iris-nav .iris-footbtn:hover{background:var(--tint-navy)}
#iris-nav .iris-footbtn[aria-expanded=true]{background:var(--tint-maroon);color:var(--iss-maroon)}
#iris-nav .iris-footbtn[aria-current=page]{background:var(--tint-maroon);color:var(--iss-maroon)}
#iris-nav .iris-footbtn .iris-fgrow{flex:1 1 auto;min-width:0;display:flex;flex-direction:column}
#iris-nav .iris-footbtn small{font:500 11px var(--iss-font);color:var(--text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#iris-nav .iris-avatar{flex:none;width:28px;height:28px;border-radius:50%;background:var(--iss-maroon);color:#fff;display:flex;align-items:center;justify-content:center;font:700 11px var(--iss-font)}
#iris-nav .iris-chev{flex:none;font-size:16px;color:var(--text-muted)}
.iris-sheet .iris-subhead{margin:8px 0 2px;font-size:12px;font-weight:700;letter-spacing:.04em;color:var(--text-muted)}
.iris-pop{position:absolute;z-index:1002;left:0;right:0;background:#fff;color:var(--iss-charcoal);border:1px solid var(--border-subtle);border-radius:10px;box-shadow:0 6px 24px rgba(0,0,0,.18);padding:6px;font-family:var(--iss-font)}
.iris-pop.iris-up{bottom:calc(100% + 6px)}
.iris-pop.iris-down{top:calc(100% + 6px)}
#iris-nav .iris-pop button{display:block;width:100%;text-align:left;background:none;border:0;border-radius:6px;padding:9px 10px;font:500 14px var(--iss-font);color:var(--iss-charcoal);cursor:pointer;min-height:36px}
#iris-nav .iris-pop button:hover,#iris-nav .iris-pop button:focus-visible{background:var(--tint-maroon);outline:none}
#iris-nav .iris-pop hr{border:0;border-top:1px solid var(--border-subtle);margin:4px 2px}
#iris-nav .iris-pop :focus-visible{outline:2px solid var(--iss-maroon)}
#iris-nav .iris-pop .iris-who{padding:6px 10px 8px;font-size:12px;color:var(--text-muted)}
.iris-sheet[hidden],#iris-scrim[hidden],.iris-pop[hidden]{display:none!important}
#iris-scrim{position:fixed;inset:0 0 0 262px;z-index:1001;background:rgba(0,0,0,.12)}
.iris-sheet{position:fixed;z-index:1003;left:262px;top:0;bottom:0;width:min(940px,calc(100vw - 262px));box-sizing:border-box;background:#fff;color:var(--iss-charcoal);font-family:var(--iss-font);display:flex;flex-direction:column;box-shadow:6px 0 28px rgba(0,0,0,.2)}
.iris-sheet .iris-set-head{flex:none;display:flex;gap:12px;align-items:center;padding:16px 68px 16px 20px;border-bottom:1px solid var(--border-subtle)}
.iris-sheet h2{margin:0;font-size:20px;color:var(--iss-maroon);font-weight:600}
.iris-sheet .iris-set-head input{flex:1 1 auto;min-width:0;border:1.5px solid #8f8389;border-radius:8px;padding:9px 10px;font:500 14px var(--iss-font)}
.iris-sheet .iris-set-x{position:absolute;top:16px;right:20px;width:36px;height:36px;border:0;border-radius:8px;background:var(--tint-navy);color:var(--iss-navy);font:600 20px/1 var(--iss-font);cursor:pointer}
.iris-sheet .iris-set-body{flex:1 1 auto;min-height:0;overflow-y:auto;padding:8px 20px 24px}
.iris-sheet .iris-cols{columns:3 240px;column-gap:28px}
.iris-sheet section{break-inside:avoid;margin:12px 0 18px}
.iris-sheet h3{margin:0;font-size:15px;color:var(--iss-maroon);font-weight:700}
.iris-sheet section>p{margin:2px 0 6px;font-size:12px;color:var(--text-muted)}
.iris-sheet ul{list-style:none;margin:0;padding:0}
.iris-sheet li{padding:0}
.iris-sheet li a{display:block;padding:5px 8px;margin:0 -8px;border-radius:6px;font:500 14px/1.35 var(--iss-font);color:var(--iss-navy);text-decoration:none}
.iris-sheet li a:hover{background:var(--tint-maroon)}
.iris-sheet li small{display:block;margin:-2px 0 4px;font-size:12px;color:var(--text-muted)}
.iris-sheet .iris-set-none{padding:16px 0;color:var(--text-muted);font-size:14px}
.iris-sheet :focus-visible{outline:2px solid var(--iss-maroon);outline-offset:1px}
.iris-kicker button{background:none;border:0;padding:0;font:inherit;color:inherit;text-decoration:underline;cursor:pointer}
body.iris-has-account .main-header .user-bar,body.iris-has-account #v4MobileAccountButton,body.iris-has-account #v4MobileAccountPanel{display:none!important}
body.iris-has-plus .main-header .shortcut-menu,body.iris-has-plus #v4MobileQuickButton,body.iris-has-plus #v4MobileQuickPanel{display:none!important}
#iris-nav :focus-visible{outline:2px solid var(--iss-navy);outline-offset:1px}
#iris-topbar{display:none}
@media (min-width:1100px){body.iris-has-nav{padding-left:278px!important}}
@media (max-width:1099.98px){
 body.iris-has-nav #iris-topbar{display:flex;position:sticky;top:0;z-index:1001;align-items:center;gap:12px;background:var(--iss-maroon);color:#fff;padding:8px 12px;height:52px;box-sizing:border-box;font-family:var(--iss-font)}
 #iris-topbar button{background:#fff;color:var(--iss-maroon);border:0;border-radius:999px;font:700 14px var(--iss-font);padding:8px 16px;min-height:36px;cursor:pointer}
 #iris-topbar .iris-here{font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 #iris-nav{display:none;top:52px;width:min(320px,88vw);box-shadow:4px 0 24px rgba(0,0,0,.25)}
 .iris-sheet{left:0;right:0;top:52px;width:auto;box-shadow:none}
 #iris-scrim{inset:0}
 .iris-sheet .iris-set-head{flex-wrap:wrap}
 .iris-sheet .iris-cols{columns:1}
 body.iris-nav-open #iris-nav{display:flex}}
.iris-head{font-family:var(--iss-font);margin:12px 0 12px;max-width:1280px}
.iris-headrow{display:flex;flex-wrap:wrap;align-items:flex-end;gap:12px}
.iris-headrow .iris-headact{margin-left:auto}
.iris-kicker{font-size:13px;font-weight:700;letter-spacing:.02em;color:var(--text-muted);margin:0 0 2px}
.iris-head h1{color:var(--iss-maroon);font-size:28px;line-height:1.15;font-weight:600;margin:0}
.iris-tabs{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 12px;border-bottom:1px solid var(--border-subtle)}
.iris-tabs a{color:var(--iss-navy);text-decoration:none;font:600 14px var(--iss-font);padding:8px 12px;border-radius:8px 8px 0 0}
.iris-tabs a:hover{background:var(--tint-maroon)}
.iris-tabs a[aria-current=page]{color:var(--iss-maroon);box-shadow:inset 0 -3px 0 var(--iss-maroon)}
.iris-filterbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0;font-family:var(--iss-font)}

.iris-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px;margin-top:12px}
.iris-cards a{display:flex;flex-direction:column;gap:4px;padding:16px;border:1.5px solid var(--border-subtle);border-radius:12px;text-decoration:none;color:var(--iss-navy);background:#fff}
.iris-cards a:hover{border-color:var(--iss-maroon)}
.iris-cards strong{color:var(--iss-maroon);font-size:16px}
.iris-lines{list-style:none;padding:0;margin:8px 0 0}
.iris-lines li{display:grid;grid-template-columns:minmax(120px,180px) 100px 1fr auto;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid var(--border-subtle);font-size:14px}
.iris-lines .iris-lname{font-weight:600;color:var(--iss-navy)}
.iris-state{display:inline-flex;justify-content:center;border-radius:999px;padding:2px 10px;font-size:12px;font-weight:700;background:var(--tint-navy);color:var(--iss-navy)}
.iris-state.iris-todo{background:var(--tint-orange);color:var(--iss-charcoal)}
.iris-state.iris-check{background:#fff;border:1.5px solid var(--border-strong)}
.iris-state.iris-done{background:var(--tint-navy)}
.iris-changes{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.iris-onlyno{display:inline-flex;gap:8px;align-items:center;font-size:14px;margin:8px 0}
.iris-places{list-style:none;padding:0;margin:12px 0 0}
.iris-place{display:grid;grid-template-columns:minmax(120px,160px) minmax(140px,1fr) 150px 150px auto;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid var(--border-subtle);font-size:14px;color:var(--iss-charcoal)}
.iris-place-top{display:flex;align-items:center;gap:8px}
.iris-place strong{color:var(--iss-maroon);font-size:15px}
.iris-place .iris-left{font-weight:700;color:var(--iss-navy)}
.iris-place .iris-btn{justify-self:end}
@media (max-width:700px){.iris-place{grid-template-columns:1fr auto}.iris-place .iris-btn{grid-column:1/-1;justify-self:start}}
.iris-state.iris-full{background:var(--iss-maroon);color:#fff}
.iris-summary{font-family:var(--iss-font);margin:8px 0 12px;max-width:1280px}
.iris-summary .iris-sumline{font-size:16px;font-weight:700;color:var(--iss-navy);margin:0 0 4px}
.iris-summary p{margin:0;font-size:14px}
.iris-wrap{overflow-wrap:anywhere}
body.iris-has-nav .iris-panel,body.iris-has-nav .iris-summary{box-sizing:border-box;max-width:min(1280px,calc(100vw - 32px))}
@media (min-width:1100px){body.iris-has-nav .iris-panel,body.iris-has-nav .iris-summary{max-width:min(1280px,calc(100vw - 300px))}}
@media (max-width:700px){body.iris-has-nav .dxgvControl{display:block;max-width:calc(100vw - 24px);overflow-x:auto}.iris-table td[data-label]::before{content:attr(data-label) ': ';font-weight:600;color:var(--iss-navy)}.iris-table thead{display:none}.iris-table tr{display:block;border-bottom:1px solid var(--border-subtle);padding:8px 0}.iris-table td{display:block;border:0;padding:4px 0}
 .iris-lines li{grid-template-columns:1fr auto}.iris-panel{padding:16px}.iris-head h1{font-size:24px}}`;
  document.head.append(h('style', { id: 'iris-skin-r2', text: R2_CSS }));

  const PATHNAME = location.pathname.toLowerCase();
  const STRID = (/[?&]strID=([^&#]*)/i.exec(location.search) || [])[1] || '';
  // D98: the application page with no strID (a new application, or one just saved) gets the record frame too
  const APP_FORM = PAGE === 'app' && !!document.querySelector('[id$="_CtrlAppACA1_txtAppID"]');
  const APP_REC = PAGE === 'app' && !!(STRID || APP_FORM);
  const STU_REC = /\/frmcustprofile\.aspx$/.test(PATHNAME) && !!STRID && !IS_POPUP; // D141: the student profile in the record frame
  const ENR_REC = /\/frmenrolaca\.aspx$/.test(PATHNAME) && !!STRID && !IS_POPUP; // D143: the enrolment record in the same frame
  const pathOf = (href) => { try { return new URL(href, location.href).pathname.toLowerCase(); } catch (e) { return ''; } };
  const notOurs = (el) => !el.closest('.iris-arcnotes,.iris-gen,#iris-nav,#iris-topbar,.iris-panel,.iris-sheet,.iris-ov,.iris-rp,.iris-bar,.iris-trk,.iris-pf,.iris-dlg,.iris-loo');
  const inAimsChrome = (el) => !!el.closest('header,.main-header,.desktop-menu-panel,#adminMobileMenuPanel');

  // ---------- side menu (B1 to B9) ----------
  const GROUPS = ['Home', 'Applications', 'Families', 'Places', 'Contracts', 'Enrolments', 'Agents', 'Messages', 'Reports', 'Other'];
  // D90: Admin's pages are Settings (the 'Settings' group is not in the daily menu). Mapped by AIMS's link label.
  const SETTING_GROUPS = [
    ['People and access', 'Who can sign in and what they can do, and the record of changes', ['User Role', 'Staff Profile', 'Trainer Profile', 'Audit Log']],
    ['Programmes and intakes', 'What ISS teaches and how intakes are set up', ['Programme Category', 'Programme Level', 'Programme Certificate', 'Subject/Module Group', 'Award', 'Faculty', 'Institute', 'Grant Scheme', 'Intake Type']],
    ['Fees and payments', 'Fee schemes, fee parts and payment options', ['Fee Scheme Type', 'Fee Component', 'Bank', 'Credit Card', 'FPS Provider']],
    ['Family and student lists', 'The choices offered on family and student forms', ['Country', 'Nationality', 'Language', 'Dialect', 'Race', 'Religion', 'Relation', 'Resident Status', 'Qualification']],
    ['Campus and calendar', 'Centres, rooms, venues and holidays', ['Centre', 'Room', 'Venue', 'Holiday']],
    ['Folders, notes and marketing', 'Folder, note and marketing categories', ['Customer/Applicant Folder Category', 'Company Folder Category', 'Company Staff Folder Category', 'Staff Folder Category', 'Notes Type', 'Notes Category', 'Marketing Media', 'Marketing Media Category']],
    ['Company and agent lists', 'The choices offered on company and agent records', ['Company Type', 'Industry', 'Company Annual Turnover', 'Company Staff Size']],
    ['System', 'AIMS-wide settings', ['System Configuration']]];
  const OTHER_SETTINGS = 'Other settings', OTHER_REPORTS = 'Other reports';
  const SETTING_NOTE = { reload: 'reloads AIMS’s settings when opened' };
  const settingGroupOf = (labels) => { const n = labels.map(x => x.toLowerCase()); const g = SETTING_GROUPS.find(([, , ls]) => ls.some(l => n.includes(l.toLowerCase()))); return g ? g[0] : OTHER_SETTINGS; };
  const ICONS = { Home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>', Families: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.2c2.6.2 4.5 2 4.5 5.3"/>',
    Places: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', Agents: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
    Messages: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', Other: '<circle cx="12" cy="12" r="9"/><path d="M12 8v4l3 2"/>', Reports: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    Apply: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>', Contract: '<path d="M6 3h9l3 3v15H6z"/><path d="M9 8h5M9 12h6M9 17c1.5-2.5 2.5-2.5 3-1s1.5 1 3-1"/>', Enrol: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5"/>', More: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    Settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>' };
  const icon = (name) => { const s = h('span', { class: 'iris-ico', 'aria-hidden': 'true' }); s.innerHTML = '<svg viewBox="0 0 24 24" focusable="false">' + (ICONS[name] || ICONS.Other) + '</svg>'; return s; };
  // D93: the admissions path as numbered stages (AIMS group behind each), then the other records
  const STAGES = [['Apply', 'Applications'], ['Contract', 'Contracts'], ['Enrol', 'Enrolments']];
  const RECORDS = ['Families', 'Places', 'Agents', 'Messages', 'Other'];
  function readTree() {
    const root = $('#adminMobileMenuPanel ul.mobile-accordion'); if (!root) return [];
    const out = [];
    const walk = (ul, chain) => {
      for (const li of ul.children) {
        if (li.tagName !== 'LI') continue;
        const ent = li.querySelector(':scope > .mobile-entry'); if (!ent) continue;
        const a = ent.querySelector('a.mobile-link'); const s = ent.querySelector('.mobile-label');
        const label = (a || s ? (a || s).textContent : '').replace(/\s+/g, ' ').trim();
        const kids = li.querySelector(':scope > ul.mobile-children');
        if (a && a.getAttribute('href') && label) out.push({ label, href: a.getAttribute('href'), path: pathOf(a.href), chain: chain.slice(), heading: !!kids });
        if (kids) walk(kids, chain.concat(label));
      }
    };
    walk(root, []); return out;
  }
  function groupOf(l) {
    const c = l.chain, top = c[0] || l.label;
    if (top === 'Application') return c.length && /contract/i.test(l.label) ? 'Contracts' : 'Applications';
    if (top === 'Client') return 'Families';
    if (top === 'Intake' || top === 'Programme') return 'Places';
    if (top === 'Enrolment') return 'Enrolments';
    if (top === 'Agent') return 'Agents';
    if (top === 'Tools') return c[1] === 'E-Mail' ? 'Messages' : 'Other';
    if (top === 'Reports') return 'Reports';
    if (top === 'Admin') return c[1] === 'Setup' && /^(E-Mail Template|Document\/ ?Letter)$/i.test(l.label) ? 'Messages' : 'Settings';
    return 'Other';
  }
  function menuItems(tree) {
    const items = []; const seen = new Map();
    tree.forEach((l, i) => {
      // a heading that is also one of its own items (Intake, Enrolment) appears once, as the item
      if (l.heading && tree.some((o, j) => j > i && o.path === l.path && !o.heading)) return;
      if (seen.has(l.path)) { seen.get(l.path).alt.push(l.label); return; }
      const group = groupOf(l);
      const label = group === 'Applications' && !l.chain.length ? 'New non-academic application' : l.label;
      const it = { label, href: l.href, path: l.path, group, subs: group === 'Reports' ? l.chain.slice(1) : [], alt: [l.label] };
      if (group === 'Settings') it.sgroup = settingGroupOf([l.label]);
      seen.set(l.path, it); items.push(it);
    });
    items.forEach(i => { if (i.group === 'Settings') i.sgroup = settingGroupOf(i.alt); });
    const homeA = $('.shortcut-menu a[title="Home"]') || $('.header-left a[href]');
    items.unshift({ label: 'Home', href: homeA ? homeA.getAttribute('href') : '/aimsweb/admin/AdminHomeV4.aspx', path: '', group: 'Home', subs: [], alt: [], home: true });
    return items;
  }
  function currentItem(items) {
    if (/\/adminhome(v4)?\.aspx$/.test(PATHNAME)) return items.find(i => i.home) || null;
    if (!STRID) return items.find(i => !i.home && i.path === PATHNAME) || null;
    // a record page marks its own search page in the same folder, when the menu has one
    const dir = PATHNAME.slice(0, PATHNAME.lastIndexOf('/') + 1); const stem = PATHNAME.slice(dir.length).replace(/\.aspx$/, '');
    const cands = items.filter(i => !i.home && i.path.startsWith(dir) && !i.path.slice(dir.length).includes('/') && /search\.aspx$/.test(i.path));
    return cands.find(i => i.path.slice(dir.length).startsWith(stem)) || (cands.length === 1 ? cands[0] : null);
  }
  // pages that act as soon as they open (System Configuration reloads AIMS's settings) are never a default target
  const actsOnOpen = (i) => /reload/i.test(i.path);
  let MENU = null;
  // AIMS's own account and Quick Access links, found fresh each time (AIMS replaces its elements on postbacks)
  const aimsLink = (id, re) => document.getElementById(id) || $$('.main-header a[href]').find(a => re.test(pathOf(a.href))) || null;
  const aimsLogout = () => aimsLink('ctl00_lnkLogout', /\/frmlogout\.aspx$/);
  const aimsChgPwd = () => aimsLink('ctl00_lnkChangePassword', /\/frmchgpwd[^/]*\.aspx$/);
  const aimsHelp = () => aimsLink('ctl00_lnkHelp', /^\/aimshelp\//);
  const QUICK = [['New Application', /\/frmappaca\.aspx$/], ['New Enrolment', /\/frmenrolaca\.aspx$/]];
  const quickLink = (re) => $$('.main-header a[href]').find(a => re.test(pathOf(a.href))) || null;
  const pluralPages = (n) => n + (n === 1 ? ' page' : ' pages');
  function buildMenu() {
    const tree = readTree(); const items = tree.length ? menuItems(tree) : null;
    if (!items) {
      if ($('#adminMobileMenuPanel') || $('#adminMobileMenuButton')) warnText('ISS AIMS restyle: AIMS’s menu tree is missing or has no links, so AIMS’s own menu is shown.');
      return null;
    }
    const cur = currentItem(items);
    const settings = items.filter(i => i.group === 'Settings');
    const nav = h('nav', { id: 'iris-nav', 'aria-label': 'AIMS pages' });
    const box = h('input', { type: 'search', id: 'iris-find', placeholder: 'Find a page  ( / )', 'aria-label': 'Find a page', autocomplete: 'off', spellcheck: 'false' });
    const count = h('p', { class: 'iris-find-count', 'aria-live': 'polite' });
    const results = h('ul', { class: 'iris-results', 'aria-label': 'Matching pages' });
    const groupsUl = h('ul', { class: 'iris-groups' });
    const reports = items.filter(i => i.group === 'Reports');
    // D93: no toggles. Home, then the admissions stages, then the records and tools; every page is always visible.
    const here = (i) => i === cur ? 'page' : null;
    const pageLi = (i, label) => h('li', {}, h('a', { href: i.href, 'aria-current': here(i) }, label || i.label));
    groupsUl.append(h('li', {}, h('a', { class: 'iris-toplink', href: items.find(i => i.home).href, 'aria-current': here(items.find(i => i.home)) }, icon('Home'), 'Home')));
    const stages = STAGES.map(([name, g]) => [name, items.filter(i => i.group === g)]).filter(([, its]) => its.length);
    if (stages.length) {
      const ol = h('ol', { class: 'iris-stages', 'aria-labelledby': 'iris-stages-label' });
      stages.forEach(([name, its], si) => {
        ol.append(h('li', {}, h('span', { class: 'iris-num', 'aria-hidden': 'true' }, String(si + 1)), h('p', { class: 'iris-stagehead', id: 'iris-stage' + si }, name), h('ul', { 'aria-labelledby': 'iris-stage' + si }, its.map(i => pageLi(i)))));
      });
      groupsUl.append(h('li', {}, h('p', { class: 'iris-label', id: 'iris-stages-label' }, 'Admissions stages'), ol));
    }
    const recs = h('li', {}); let anyRec = false;
    RECORDS.forEach((g, gi) => {
      const its = items.filter(i => i.group === g); if (!its.length) return;
      if (!anyRec) { recs.append(h('p', { class: 'iris-label' }, 'Records and tools')); anyRec = true; }
      if (its.length === 1) { recs.append(h('a', { class: 'iris-toplink', href: its[0].href, 'aria-current': here(its[0]) }, icon(g), g === 'Other' ? its[0].label : g)); return; }
      recs.append(h('div', { class: 'iris-rsec' }, h('p', { class: 'iris-cat', id: 'iris-cat' + gi }, icon(g), g), h('ul', { 'aria-labelledby': 'iris-cat' + gi }, its.map(i => pageLi(i)))));
    });
    if (anyRec) groupsUl.append(recs);
    const hay = (i) => [i.label, ...i.alt, ...i.subs, i.group, i.sgroup || '', i.group === 'Settings' ? 'admin' : ''].join(' | ').toLowerCase();
    const filter = () => {
      const q = box.value.trim().toLowerCase(); results.replaceChildren(); count.textContent = '';
      nav.classList.toggle('iris-filtering', !!q); if (!q) return;
      const hits = items.filter(i => hay(i).includes(q));
      count.textContent = hits.length ? hits.length + (hits.length === 1 ? ' page' : ' pages') : 'No AIMS page matches';
      hits.forEach(i => results.append(h('li', {}, h('a', { href: i.href }, i.label), h('span', { class: 'iris-rpath' }, (i.group === 'Settings' ? ['Settings', i.sgroup] : [i.group, ...i.subs]).join(' › ')))));
    };
    box.addEventListener('input', filter);
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); box.value = ''; filter(); }
      else if (e.key === 'Enter') { const a = $$('a[href]', results).find(x => !/reload/i.test(pathOf(x.href))); e.preventDefault(); if (a) location.assign(a.href); }
    });

    // ---- pop-up menus (account row, +): closed by Escape, a click elsewhere or choosing an item (D90) ----
    const pops = [];
    const closePops = () => pops.forEach(p => p.close(false));
    function makePop(btn, menu) {
      const p = { btn, menu, close(focus) { if (menu.hidden) return; menu.hidden = true; if (focus) btn.focus(); } };
      btn.setAttribute('aria-haspopup', 'menu'); menu.hidden = true;
      btn.addEventListener('click', () => { const was = menu.hidden; closePops(); if (!was) return; closeSheets(false); menu.hidden = false; const bs = $$('button', menu); if (bs.length > 1) bs[0].focus(); else { menu.tabIndex = -1; menu.focus(); } });
      menu.addEventListener('keydown', (e) => {
        const bs = $$('button', menu); const i = bs.indexOf(document.activeElement); let to = -1;
        if (e.key === 'ArrowDown') to = (i + 1) % bs.length; else if (e.key === 'ArrowUp') to = (i - 1 + bs.length) % bs.length; else if (e.key === 'Home') to = 0; else if (e.key === 'End') to = bs.length - 1;
        if (to >= 0) { e.preventDefault(); bs[to].focus(); }
      });
      pops.push(p); return p;
    }
    // an item that clicks AIMS's own link, looked up again at click time
    const proxyItem = (label, find) => h('button', { type: 'button', role: 'menuitem', onclick: () => { closePops(); const t = find(); if (t) t.click(); } }, label);

    // ---- Find a page row, with + for New Application / New Enrolment ----
    const findRow = h('div', { class: 'iris-findrow' }, box);
    const quicks = QUICK.filter(([, re]) => quickLink(re));
    if (quicks.length) {
      const plus = h('button', { type: 'button', class: 'iris-plus', 'aria-label': 'New application or enrolment', title: 'New application or enrolment' }, '+');
      const menu = h('div', { class: 'iris-pop iris-down', role: 'menu', 'aria-label': 'New' }, quicks.map(([t, re]) => proxyItem(t, () => quickLink(re))));
      findRow.append(plus, menu); makePop(plus, menu);
      document.body.classList.add('iris-has-plus');
    }

    // ---- panels beside the menu (Reports and Settings in the footer): one open at a time (D90, D91) ----
    const foot = h('div', { class: 'iris-foot' });
    const sheets = [];
    const scrim = h('div', { id: 'iris-scrim', hidden: true });
    const syncScrim = () => { scrim.hidden = !sheets.some(x => !x.el.hidden); };
    const closeSheets = (focus, except) => sheets.forEach(x => { if (x !== except) x.close(focus); });
    scrim.addEventListener('click', () => closeSheets(false));
    // secs: [{ n, head, groups: [{ head: li or null, lis: [{ i, li }] }], el }]; hay(i) is what a search matches besides the section name
    function makeSheet({ id, title, boxId, boxLabel, closeLabel, noneText, btn, secs, hay }) {
      const sbox = h('input', { type: 'search', id: boxId, placeholder: boxLabel, 'aria-label': boxLabel, autocomplete: 'off', spellcheck: 'false' });
      const x = h('button', { type: 'button', class: 'iris-set-x', 'aria-label': closeLabel }, '×');
      const body = h('div', { class: 'iris-set-body' });
      const none = h('p', { class: 'iris-set-none', hidden: true, role: 'status' }, noneText);
      body.append(h('div', { class: 'iris-cols' }, secs.map(sc => sc.el)), none);
      const flat = secs.flatMap(sc => sc.groups.flatMap(g => g.lis));
      const sfilter = () => {
        const q = sbox.value.trim().toLowerCase(); let any = false;
        secs.forEach(sc => { const gm = !!q && sc.n.toLowerCase().includes(q); let on = false;
          sc.groups.forEach(g => { let gon = false;
            g.lis.forEach(l => { const m = !q || gm || hay(l.i).toLowerCase().includes(q); l.li.hidden = !m; if (m) { on = true; gon = true; } });
            if (g.head) g.head.hidden = !gon; });
          sc.el.hidden = !on; if (on) any = true; });
        none.hidden = any;
      };
      sbox.addEventListener('input', sfilter);
      sbox.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return; e.preventDefault(); if (!sbox.value.trim()) return;
        const a = flat.filter(l => !l.li.hidden && !actsOnOpen(l.i)).map(l => $('a', l.li))[0]; if (a) location.assign(a.href);
      });
      const el = h('div', { id, class: 'iris-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title, hidden: true }, h('div', { class: 'iris-set-head' }, h('h2', {}, title), sbox), x, body);
      let opener = null;
      const sheet = { el, btn,
        close(focus) {
          if (el.hidden) return; el.hidden = true; btn.setAttribute('aria-expanded', 'false'); syncScrim();
          if (focus) { const o = opener && opener.isConnected && opener.getClientRects().length ? opener : btn; o.focus(); }
        },
        open(groupName) {
          opener = document.activeElement; closePops(); closeSheets(false, sheet); el.hidden = false; btn.setAttribute('aria-expanded', 'true'); syncScrim();
          sbox.value = ''; sfilter(); body.scrollTop = 0; sbox.focus({ preventScroll: true });
          const sc = groupName && secs.find(z => z.n === groupName); if (sc) body.scrollTop = Math.max(0, body.scrollTop + sc.head.getBoundingClientRect().top - body.getBoundingClientRect().top - 8);
        } };
      x.addEventListener('click', () => sheet.close(true));
      btn.addEventListener('click', () => { if (el.hidden) sheet.open(); else sheet.close(true); });
      sheets.push(sheet); document.body.append(el); return sheet;
    }
    const mkSec = (n, why, its, note) => {
      const lis = its.map(i => ({ i, li: h('li', {}, h('a', { href: i.href }, i.label), note && actsOnOpen(i) ? h('small', {}, note) : null) }));
      const head = h('h3', {}, n);
      return { n, head, lis, groups: [{ head: null, lis }], el: h('section', {}, head, why ? h('p', {}, why) : null, h('ul', {}, lis.map(l => l.li))) };
    };
    let settingsSheet = null, reportsSheet = null;
    if (settings.length) {
      const onSetting = !!cur && cur.group === 'Settings';
      const setBtn = h('button', { type: 'button', class: 'iris-footbtn', id: 'iris-settings-btn', 'aria-haspopup': 'dialog', 'aria-controls': 'iris-set', 'aria-current': onSetting ? 'page' : null },
        icon('Settings'), h('span', { class: 'iris-fgrow' }, h('span', {}, 'Settings'), h('small', {}, onSetting ? cur.label : pluralPages(settings.length))));
      const secs = [...SETTING_GROUPS.map(([n, why]) => [n, why]), [OTHER_SETTINGS, 'Pages AIMS has that this menu does not name yet']]
        .map(([n, why]) => { const its = settings.filter(i => i.sgroup === n); return its.length ? mkSec(n, why, its, SETTING_NOTE.reload) : null; }).filter(Boolean);
      settingsSheet = makeSheet({ id: 'iris-set', title: 'Settings', boxId: 'iris-set-find', boxLabel: 'Find a setting', closeLabel: 'Close settings', noneText: 'No setting matches', btn: setBtn, secs, hay: i => [i.label, ...i.alt].join(' | ') });
      foot.append(setBtn);
    }
    if (reports.length) {
      // AIMS's own report headings in AIMS order; a deeper heading (Attrition) is a subheading inside its section; a report with no heading is listed under "Other reports"
      const onReport = !!cur && cur.group === 'Reports';
      const repBtn = h('button', { type: 'button', class: 'iris-footbtn', id: 'iris-reports-btn', 'aria-haspopup': 'dialog', 'aria-controls': 'iris-rep', 'aria-current': onReport ? 'page' : null },
        icon('Reports'), h('span', { class: 'iris-fgrow' }, h('span', {}, 'Reports'), h('small', {}, onReport ? cur.label : reports.length + (reports.length === 1 ? ' report' : ' reports'))), h('span', { class: 'iris-chev', 'aria-hidden': 'true' }, '›'));
      const names = []; reports.forEach(i => { const n = i.subs[0] || OTHER_REPORTS; if (!names.includes(n)) names.push(n); });
      if (names.includes(OTHER_REPORTS)) names.push(names.splice(names.indexOf(OTHER_REPORTS), 1)[0]);
      const secs = names.map(n => {
        const its = reports.filter(i => (i.subs[0] || OTHER_REPORTS) === n);
        const plain = its.filter(i => !i.subs[1]); const subNames = []; its.forEach(i => { if (i.subs[1] && !subNames.includes(i.subs[1])) subNames.push(i.subs[1]); });
        const mk = (i) => ({ i, li: h('li', {}, h('a', { href: i.href }, i.label), actsOnOpen(i) ? h('small', {}, SETTING_NOTE.reload) : null) });
        const groups = [{ head: null, lis: plain.map(mk) }, ...subNames.map(sn => ({ head: h('li', { class: 'iris-subhead' }, sn), lis: its.filter(i => i.subs[1] === sn).map(mk) }))];
        const head = h('h3', {}, n);
        return { n, head, groups, el: h('section', {}, head, h('ul', {}, groups.flatMap(g => [g.head, ...g.lis.map(l => l.li)].filter(Boolean)))) };
      });
      reportsSheet = makeSheet({ id: 'iris-rep', title: 'Reports', boxId: 'iris-rep-find', boxLabel: 'Find a report', closeLabel: 'Close reports', noneText: 'No report matches', btn: repBtn, secs, hay: i => [i.label, ...i.alt, ...i.subs].join(' | ') });
      foot.prepend(repBtn);
    }
    if (aimsLogout()) {
      const nameEl = $('.v4-desktop-user-name') || $('.v4-mobile-user-name'); const roleEl = $('.role-section strong');
      const name = (nameEl ? txt(nameEl) : '') || 'Account'; const role = roleEl ? txt(roleEl) : '';
      const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
      const acct = h('button', { type: 'button', class: 'iris-footbtn', id: 'iris-account-btn' }, h('span', { class: 'iris-avatar', 'aria-hidden': 'true' }, initials),
        h('span', { class: 'iris-fgrow' }, h('span', {}, name), role ? h('small', {}, role) : null), h('span', { 'aria-hidden': 'true' }, '⋯'));
      const menu = h('div', { class: 'iris-pop iris-up', role: 'menu', 'aria-label': 'Account' },
        aimsChgPwd() ? proxyItem('Change password', aimsChgPwd) : null, aimsHelp() ? proxyItem('Help', aimsHelp) : null, aimsChgPwd() || aimsHelp() ? h('hr', { role: 'separator' }) : null, proxyItem('Log out', aimsLogout));
      foot.append(acct, menu); makePop(acct, menu);
      document.body.classList.add('iris-has-account');
    } else warnText('ISS AIMS restyle: AIMS’s Logout link was not found, so AIMS’s own account links stay in its header.');

    if (sheets.length) document.body.append(scrim);
    const scroll = h('div', { class: 'iris-scroll' }, results, groupsUl);
    // the current page is in view when the list scrolls (short windows)
    function revealCurrent() {
      const t = $('a[aria-current=page]', groupsUl); if (!t || !scroll.clientHeight) return;
      const d = t.getBoundingClientRect(), s = scroll.getBoundingClientRect();
      if (d.top < s.top) scroll.scrollTop += d.top - s.top - 8; else if (d.bottom > s.bottom) scroll.scrollTop += d.bottom - s.bottom + 8;
    }
    nav.append(h('div', { class: 'iris-nav-brand' }, 'AIMS'), findRow, count, scroll);
    if (foot.children.length) nav.append(foot);
    const menuBtn = h('button', { type: 'button', 'aria-expanded': 'false', 'aria-controls': 'iris-nav' }, 'Menu');
    menuBtn.addEventListener('click', () => { const on = document.body.classList.toggle('iris-nav-open'); menuBtn.setAttribute('aria-expanded', String(on)); if (on) revealCurrent(); });
    const top = h('div', { id: 'iris-topbar' }, menuBtn, h('span', { class: 'iris-here' }, cur ? cur.label : ''));
    document.body.prepend(top, nav);
    document.body.classList.add('iris-has-nav');
    // D96: on the application record, windows under 2,200 px fold the menu to a 72 px rail of labelled icons; "All pages" opens the full menu over it
    if (APP_REC) {
      const pick = (g) => { const its = items.filter(i => i.group === g); return its.find(i => /search\.aspx$/.test(i.path) && !actsOnOpen(i)) || its.find(i => !actsOnOpen(i)) || its[0]; };
      const rows = [['Home', items.find(i => i.home), 'Home'], ['Apply', pick('Applications'), 'Applications'], ['Contract', pick('Contracts'), 'Contracts'], ['Enrol', pick('Enrolments'), 'Enrolments'],
        ['Families', pick('Families'), 'Families'], ['Places', pick('Places'), 'Places'], ['Messages', pick('Messages'), 'Messages']].filter(r => r[1]);
      const more = h('button', { type: 'button', id: 'iris-rail-more', 'aria-expanded': 'false', 'aria-controls': 'iris-nav' }, icon('More'), 'All pages');
      const setOpen = (on) => { document.body.classList.toggle('iris-nav-open', on); more.setAttribute('aria-expanded', String(on)); menuBtn.setAttribute('aria-expanded', String(on)); if (on) { revealCurrent(); box.focus(); } };
      more.addEventListener('click', () => setOpen(!document.body.classList.contains('iris-nav-open')));
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('iris-nav-open') && !pops.some(p => !p.menu.hidden) && !sheets.some(x => !x.el.hidden)) { setOpen(false); more.focus(); } });
      document.addEventListener('click', (e) => { const t = e.target; if (document.body.classList.contains('iris-nav-open') && t && t.closest && !t.closest('#iris-nav,#iris-rail,#iris-topbar,.iris-sheet')) setOpen(false); });
      const rail = h('nav', { id: 'iris-rail', 'aria-label': 'AIMS pages, short list' }, h('ul', {}, rows.map(([label, it, g]) => h('li', {}, h('a', { href: it.href, 'aria-current': cur && cur.group === g ? 'page' : null }, icon(label), label)))), more);
      document.body.prepend(rail); document.body.classList.add('iris-has-rail');
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const op = pops.find(p => !p.menu.hidden); const sh = sheets.find(x => !x.el.hidden);
        if (op) { e.preventDefault(); op.close(true); } else if (sh) { e.preventDefault(); sh.close(true); }
        return;
      }
      if ((e.target && e.target.id === 'iss-invoice') || e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      if (getComputedStyle(nav).display === 'none') { document.body.classList.add('iris-nav-open'); menuBtn.setAttribute('aria-expanded', 'true'); revealCurrent(); }
      box.focus();
    });
    document.addEventListener('click', (e) => {
      const t = e.target; if (!t || !t.closest) return;
      pops.forEach(p => { if (!p.menu.hidden && !p.menu.contains(t) && !p.btn.contains(t)) p.close(false); });
      sheets.forEach(x => { if (!x.el.hidden && nav.contains(t) && !x.btn.contains(t)) x.close(false); });
    });
    revealCurrent();
    return { items, cur, openSettings: settingsSheet && settingsSheet.open, openReports: reportsSheet && reportsSheet.open };
  }
  // B9: links to the other pages of a small group, above the page title
  function siblingTabs() {
    if (!MENU || !MENU.cur || MENU.cur.home) return null;
    if (MENU.cur.group === 'Settings') {
      const its = MENU.items.filter(i => i.group === 'Settings' && i.sgroup === MENU.cur.sgroup); if (its.length < 2) return null;
      return h('nav', { class: 'iris-tabs', 'aria-label': 'Pages in ' + MENU.cur.sgroup }, its.map(i => h('a', { href: i.href, 'aria-current': i === MENU.cur ? 'page' : null }, i.label)));
    }
    const its = MENU.items.filter(i => i.group === MENU.cur.group);
    if (its.length < 2 || its.length > 6 || its.some(i => i.subs.length)) return null;
    return h('nav', { class: 'iris-tabs', 'aria-label': 'Pages in ' + MENU.cur.group }, its.map(i => h('a', { href: i.href, 'aria-current': i === MENU.cur ? 'page' : null }, i.label)));
  }
  // the line above a page title: the menu group, or "Settings › group" with the group reopening the Settings panel there
  function kickerEl() {
    if (!MENU || !MENU.cur || MENU.cur.home) return null;
    if (MENU.cur.group === 'Settings') {
      const g = MENU.cur.sgroup; const o = MENU.openSettings;
      return h('p', { class: 'iris-kicker' }, 'Settings › ', o ? h('button', { type: 'button', onclick: () => o(g) }, g) : g);
    }
    if (MENU.cur.group === 'Reports' && MENU.openReports) { const o = MENU.openReports; return h('p', { class: 'iris-kicker' }, h('button', { type: 'button', onclick: () => o() }, 'Reports')); }
    return h('p', { class: 'iris-kicker' }, MENU.cur.group);
  }

  // ---------- which layout this page gets ----------
  const titleTd = () => $$('td.clsFormHeaderTable').find(notOurs) || null;
  const tabControl = () => $$('[id$="ASPxPageTabMain"]').find(e => /dxtc/.test(e.className) || e.querySelector('[id$="_T0"],[id$="_AT0"]')) || null;
  const saveButtons = () => $$('input[type=submit],input[type=button],button').filter(b => notOurs(b) && !inAimsChrome(b) && (/(BnSaveT|bnSave)$/i.test(b.id) || /^save$/i.test(b.value || '')));
  function detectKind() {
    if (/\/adminhome(v4)?\.aspx$/.test(PATHNAME)) return 'home';
    if (/frmenrolsearch\.aspx$/.test(PATHNAME) && $('table[id$="_CtrlEnrolSearch1_GVResult"]')) return 'enrolList';
    const t = txt(titleTd()); const tabs = tabControl();
    if (/^Report\s*:/i.test(t)) return 'report';
    if (STU_REC) return 'student';
    if (ENR_REC) return 'enrolFrame';
    if (/\/frm(cust|applicant)profile\.aspx$/.test(PATHNAME) && STRID) return 'family';
    if (/\/frmintakesearch\.aspx$/.test(PATHNAME) && titleTd()) return 'intake';
    if (/\/contract\/v13\/frm(studcontractapprmgt|batchgenstudcontract|batchprtstudcontract)\.aspx$/.test(PATHNAME) && titleTd() && !tabs) return 'find';
    if (/frmenrolaca\.aspx$/.test(PATHNAME) && STRID && tabs && $('[id$="_CtrlEnrolACA1_txtFullname"]')) return 'enrolRecord';
    if (tabs && saveButtons().length) return 'record';
    if (titleTd() && $('.dxgvControl') && !tabs && !$('[id$="ReportViewer1"]')) return 'find';
    if (titleTd() && !tabs && !$('[id$="ReportViewer1"]') && saveButtons().length) return 'plainRecord';
    return 'none';
  }

  // ---------- shared pieces ----------
  function headBlock(title, action) {
    return h('div', { class: 'iris-gen iris-head' }, siblingTabs(),
      h('div', { class: 'iris-headrow' }, h('div', {}, kickerEl(), h('h1', {}, title)), action ? h('div', { class: 'iris-headact' }, action) : null));
  }
  // The AIMS title: hide its table when it holds only the title, else only its row
  function hideTitle(td) {
    if (!td) return; const tb = td.closest('table'); const tr = td.closest('tr');
    if (tb && !tb.querySelector('input,select,textarea,a,button')) tb.classList.add('iris-hide'); else if (tr) tr.classList.add('iris-hide');
  }
  const ctlLabel = (el) => (el.tagName === 'INPUT' ? el.value : txt(el)) || '';
  function readTabs(tc) {
    const tabs = {}; if (!tc) return tabs;
    for (let i = 0; i < 40; i++) { const t = document.getElementById(tc.id + '_T' + i + 'T') || document.getElementById(tc.id + '_AT' + i); if (t) { const n = (txt(t) || t.textContent).replace(/\s+/g, ' ').trim(); if (n) tabs[n] = i; } }
    return tabs;
  }
  function openTabByIndex(tcId, i) {
    const li = document.getElementById(tcId + '_T' + i), a = document.getElementById(tcId + '_T' + i + 'T');
    if (li && a && getComputedStyle(li).display !== 'none') a.click();
    const tc = document.getElementById(tcId); if (tc && tc.scrollIntoView) tc.scrollIntoView({ block: 'start' });
  }
  const gridRows = (sel) => $$('tr[id*="DXDataRow"]', $(sel) || document.createElement('i'));
  function gridCols(grid) {
    const cols = {}; const hdr = grid && grid.querySelector('tr[id*="DXHeadersRow"]');
    if (hdr) Array.from(hdr.cells).forEach((c, i) => { const k = c.cloneNode(true); k.querySelectorAll('br').forEach(b => b.replaceWith(' ')); const t = (k.textContent || '').replace(/\s+/g, ' ').trim(); if (!t) return;
      [t, t.replace(/([./])\s+/g, '$1'), t.replace(/\s+/g, '')].forEach(k => { if (!(k in cols)) cols[k] = i; }); });
    return cols;
  }
  function fieldByLabel(name) {
    const td = $$('td.clsFormLabelTD').find(t => notOurs(t) && txt(t).replace(/[*:]/g, '').replace(/\s+required$/i, '').trim().toLowerCase() === name.toLowerCase());
    const cell = td && td.nextElementSibling; const f = cell && cell.querySelector('input[type=text],input:not([type]),textarea,select');
    return f ? (f.tagName === 'SELECT' ? selText(f) : val(f)) : (cell && !cell.querySelector('input,select,textarea') ? txt(cell) : '');
  }

  // ---------- find layout (B10 to B12) ----------
  function readFind() {
    const td = titleTd(); if (!td) return { missing: 'the page title' };
    const titleTable = td.closest('table');
    const ctls = $$('a,input[type=submit],input[type=button],button').filter(e => notOurs(e) && !inAimsChrome(e) && /^New(\s|$)/.test(ctlLabel(e).trim()));
    const newCtl = ctls.find(e => /NewTop/i.test(e.id)) || ctls[0] || null;
    // filter rows: rows with a label cell before the grid (AIMS uses one table per row on some pages, one shared table on others)
    const grid = $('.dxgvControl');
    const rows = $$('tr').filter(tr => notOurs(tr) && tr.querySelector(':scope > td.clsFormLabelTD') && !tr.closest('.dxgvControl') && (tr.closest('table') !== titleTable || (IS_POPUP && tr !== td.closest('tr')))
      && (!grid || (tr.compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_FOLLOWING)));
    const searchRow = rows.find(tr => txt(tr.querySelector(':scope > td.clsFormLabelTD')).replace(/[*:]/g, '').trim() === 'Search') || null;
    const filters = searchRow ? rows.filter(tr => tr !== searchRow) : [];
    const chips = [];
    filters.forEach(tr => { const l = tr.querySelector(':scope > td.clsFormLabelTD'); const label = txt(l).replace(/\s*required$/i, '').replace(/[*:]+$/, '').trim();
      $$('select,input[type=text],input:not([type]),textarea', tr).forEach(f => {
        const v = f.tagName === 'SELECT' ? ((f.options[f.selectedIndex] || {}).text || '').trim() : String(f.value || '').trim();
        if (v && !/^(all|--\s*select\s*--)$/i.test(v)) {
          if (/(^|_)cboRetSize$/.test(f.id) || /^records$/i.test(label)) { if (/^\d+$/.test(v)) chips.push('Up to ' + v + ' records'); }
          else chips.push(label + ': ' + (f.tagName === 'SELECT' ? v.replace(/^[A-Za-z0-9]\s*-\s*/, '') : v));
        }
      }); });
    const twins = newCtl ? ctls.filter(e => ctlLabel(e).trim() === ctlLabel(newCtl).trim()) : [];
    const summary = PAGE === 'contractApproval' ? contractSummary() : null;
    const closeBtns = IS_POPUP ? $$('input[type=submit],input[type=button],button').filter(b => notOurs(b) && /^close$/i.test(ctlLabel(b).trim()) && b.id) : [];
    return { popup: IS_POPUP, closeId: closeBtns.length ? closeBtns[0].id : '', _close: closeBtns, summary, title: txt(td), newId: newCtl ? newCtl.id : '', newLabel: newCtl ? ctlLabel(newCtl).trim() : '', hasSearch: !!searchRow, filters: filters.length, chips,
      _td: td, _new: twins, _search: searchRow, _filters: filters };
  }
  function applyFind(m) {
    hideTitle(m._td);
    m._new.forEach(e => e.classList.add('iris-hide'));
    (m._close || []).forEach(e => e.classList.add('iris-hide'));
    m._filters.forEach(tr => {
      if (!tr.querySelector('input[type=submit],input[type=button],input[type=image],button')) { tr.classList.add('iris-fold'); return; }
      // a row that also holds Search or Clear keeps those buttons; only its label and fields fold
      $$('td.clsFormLabelTD', tr).forEach(l => l.classList.add('iris-fold'));
      $$('select,input[type=text],input:not([type]),textarea,input[type=checkbox],input[type=radio]', tr).forEach(f => f.classList.add('iris-fold'));
    });
  }
  function buildFind(m) {
    const find = () => (m.newId ? document.getElementById(m.newId) : null);
    const closeEl = () => (m.closeId ? document.getElementById(m.closeId) : null);
    const els = [headBlock(m.title, [m.newId ? proxy(find, m.newLabel || 'New', { primary: !m.popup }) : null, m.popup && m.closeId ? proxy(closeEl, 'Close', { cls: 'iris-sec' }) : null].filter(Boolean))];
    m._td.closest('table').before(els[0]);
    if (m._search && m.filters) {
      const on = document.body.classList.contains('iris-more');
      const mk = (c) => h('button', { type: 'button', class: 'iris-chip', onclick: () => { moreBtn.click(); moreBtn.focus(); } }, c);
      const moreBtn = h('button', { type: 'button', class: 'iris-btn iris-ghost iris-sm', 'aria-expanded': String(on), onclick: (e) => { const x = document.body.classList.toggle('iris-more'); e.currentTarget.setAttribute('aria-expanded', String(x)); chipsEl.hidden = x;
          if (!x) { const f = readFind(); chipsEl.replaceChildren(...(f.chips || []).map(mk)); } } }, 'More filters');
      const bar = h('div', { class: 'iris-gen iris-filterbar' }, moreBtn);
      const chipsEl = h('span', { class: 'iris-filterbar', style: 'margin:0', hidden: on ? true : null }, m.chips.map(mk));
      bar.append(chipsEl); const st = m._search.closest('table'); st.after(bar); els.push(bar);
    }
    if (m.summary) {
      const el = h('div', { class: 'iris-gen iris-summary' }, h('p', { class: 'iris-sumline' }, m.summary),
        h('p', { class: 'iris-muted' }, 'Tick contracts in the table, then choose Approve selected item(s). Pending and Reject need a second click.'));
      afterSearch(m, els).after(el); els.push(el);
    }
    return els;
  }

  // ---------- report layout (B15) ----------
  function readReport() {
    const td = titleTd(); if (!td) return { missing: 'the report title' };
    const gen = $$('input[type=submit],input[type=button],button').find(b => notOurs(b) && /^Generate( Report)?$/i.test(ctlLabel(b).trim()))
      || $$('input[type=image]').find(b => notOurs(b) && /^Generate( Report)?$/i.test((b.title || b.alt || '').trim()));
    return { title: txt(td).replace(/^Report\s*:\s*/i, ''), gen: gen ? gen.id : '', _td: td, _gen: gen };
  }
  function applyReport(m) { hideTitle(m._td); if (m._gen) m._gen.classList.add(m._gen.type === 'image' ? 'iris-hide' : 'iris-aims-pri'); }
  function buildReport(m) {
    const el = h('div', { class: 'iris-gen iris-head' }, siblingTabs(), h('p', { class: 'iris-kicker' }, 'Reports'), h('h1', {}, m.title));
    m._td.closest('table').before(el); const els = [el];
    // an image button cannot take the primary style, so a primary button that clicks it stands in its place
    if (m._gen && m._gen.type === 'image') { const b = proxy(() => document.getElementById(m.gen), 'Generate Report', { primary: true }); b.classList.add('iris-gen'); b.style.margin = '0 8px 0 0'; m._gen.before(b); els.push(b); }
    return els;
  }

  // ---------- record layout (B13, B14) ----------
  function readRecord() {
    const td = titleTd(); const tc = tabControl(); if (!tc) return { missing: 'the tab control' };
    return { title: txt(td), name: fieldByLabel('Full Name') || fieldByLabel('Company'), id: decodeURIComponent(STRID), _td: td, _tc: tc };
  }
  function applyRecord(m) { hideTitle(m._td); saveButtons().forEach(b => b.classList.add('iris-aims-pri')); }
  function recordAnchor(m) { return (m._td && m._td.closest('table')) || m._tc; }
  function buildRecord(m) {
    const el = h('section', { class: 'iris-gen iris-panel', 'aria-label': m.title || 'Record' }, siblingTabs(),
      m.title ? h('p', { class: 'iris-kicker' }, m.title) : null, h('h1', {}, m.name || m.title || m.id), m.id ? h('div', { class: 'iris-meta' }, h('span', {}, m.id)) : null);
    recordAnchor(m).before(el); return [el];
  }


  // ---------- record without tabs (K9) ----------
  const PLAIN_BTNS = [['Back', /^back$/i, 'iris-ghost'], ['Clear', /^clear$/i, 'iris-ghost'], ['Delete', /^delete$/i, 'iris-danger'], ['Save', /^save$/i, 'iris-pri']];
  function readPlain() {
    const td = titleTd(); if (!td) return { missing: 'the page title' };
    const title = txt(td); const all = $$('input[type=submit],input[type=button],button').filter(b => notOurs(b) && !inAimsChrome(b));
    const ids = {}; const btns = [];
    const stem = (id) => String(id).replace(/(Top|Bot|Bottom|T|B)$/, '').toLowerCase();
    PLAIN_BTNS.forEach(([k, re]) => { const els = all.filter(b => b.id && re.test(ctlLabel(b).trim())); if (!els.length) return;
      ids[k] = els[0].id; els.filter(e => stem(e.id) === stem(els[0].id)).forEach(e => btns.push(e)); });
    const name = fieldByLabel(title) || fieldByLabel('Name') || fieldByLabel('Full Name') || fieldByLabel('Company') || '';
    let id = decodeURIComponent(STRID);
    if (!id) { const l = $$('td.clsFormLabelTD').find(t => notOurs(t) && /^ID\b/i.test(txt(t))); const f = l && l.nextElementSibling && l.nextElementSibling.querySelector('input'); id = f ? val(f) : ''; }
    const off = PLAIN_BTNS.map(([k]) => { const t = ids[k] && document.getElementById(ids[k]); return !t ? 'x' : isOff(t) ? '1' : '0'; }).join('');
    return { title, name, id, ids, off, _td: td, _btns: btns };
  }
  function applyPlain(m) {
    hideTitle(m._td);
    m._btns.forEach(b => { b.classList.add('iris-hide'); const tr = b.closest('tr');
      if (tr && Array.from(tr.querySelectorAll('input,select,textarea,a,button')).every(c => m._btns.includes(c))) tr.classList.add('iris-hide'); });
  }
  function buildPlain(m) {
    const find = (k) => () => (m.ids[k] ? document.getElementById(m.ids[k]) : null);
    const acts = PLAIN_BTNS.filter(([k]) => m.ids[k]).map(([k, , cls]) => k === 'Delete' ? guardBtn(find(k), 'Delete', 'Click again to delete', cls)
      : proxy(find(k), k, { primary: cls === 'iris-pri', cls }));
    const tabs = siblingTabs(); const els = [];
    if (tabs) { const t = h('div', { class: 'iris-gen iris-head' }, tabs); m._td.closest('table').before(t); els.push(t); }
    const head = h('div', { class: 'iris-gen iris-head iris-rec' }, h('div', { class: 'iris-headrow' }, h('div', {}, kickerEl() || h('p', { class: 'iris-kicker' }, m.title), h('h1', {}, m.name || m.title),
      m.id ? h('div', { class: 'iris-meta' }, h('span', {}, m.id)) : null), acts.length ? h('div', { class: 'iris-headact' }, acts) : null));
    m._td.closest('table').before(head); els.push(head); return els;
  }

  // ---------- home (B16) ----------
  function readHome() { return MENU ? { groups: GROUPS.filter(g => g !== 'Home' && g !== 'Other' && MENU.items.some(i => i.group === g)) } : { missing: 'the menu' }; }
  function buildHome(m) {
    const cards = h('div', { class: 'iris-cards' }, m.groups.map(g => { const its = MENU.items.filter(i => i.group === g); const first = its.find(i => !actsOnOpen(i)) || its[0];
      return h('a', { href: first.href }, h('strong', {}, g === 'Reports' ? 'All reports' : g), h('span', { class: 'iris-muted' }, its.length + (its.length === 1 ? ' page' : ' pages'))); }));
    const el = h('section', { class: 'iris-gen iris-panel', 'aria-label': 'AIMS areas' }, h('h2', {}, 'AIMS areas'), cards);
    const alertA = $$('a').find(a => notOurs(a) && /alert/i.test(txt(a)));
    const after = $('.home-alert') || (alertA && (alertA.closest('div,p,td') || alertA));
    const dash = alertA && alertA.closest('table.clsHomeTable');
    if (dash) dash.after(el); else if (after && after.tagName !== 'TD') after.after(el); else (after || $('td.legacy-grid-mobile-host') || document.forms[0] || document.body).append(el);
    return [el];
  }

  // ---------- Enrolments list (B17 to B20) ----------
  const ESTEPS = [
    { id: 'start', label: 'Starting', mean: 'Pending', empty: 'No enrolment is pending.' },
    { id: 'prog', label: 'In progress', mean: 'In-Progress', empty: 'No enrolment is in progress.' },
    { id: 'chg', label: 'Change submitted', mean: 'In-Progress, change submitted', empty: 'No change is waiting.' },
    { id: 'pause', label: 'Paused', mean: 'Suspended or deferred', empty: 'No enrolment is paused.' },
    { id: 'left', label: 'Left', mean: 'Withdrew, transferred, terminated, cancelled', empty: 'No enrolment has left.' },
    { id: 'fin', label: 'Finished', mean: 'Graduated or completed', empty: 'No enrolment has finished.' },
    { id: 'unsorted', label: 'Not sorted', mean: 'Statuses Iris does not recognise', empty: '' }];
  function estep(s) {
    s = String(s || '').trim();
    if (/^pending$/i.test(s)) return 'start';
    if (/^in-progress$/i.test(s)) return 'prog';
    if (/^in-progress\s*\(.*submitted.*\)$/i.test(s)) return 'chg';
    if (/^(suspended|deferred)\b/i.test(s)) return 'pause';
    if (/^(graduated|auto completed|failed|transferred to next class level)/i.test(s)) return 'fin';
    if (/^(withdr|transferred|terminat|cancel|reject)/i.test(s)) return 'left';
    return 'unsorted';
  }
  function includedSteps(filter) {
    const f = String(filter || '').trim();
    if (/^pending\/\s*in-progress$/i.test(f)) return ['start', 'prog', 'chg', 'unsorted'];
    if (/^completed\/\s*graduated$/i.test(f)) return ['fin', 'unsorted'];
    if (/^(all|all students)$/i.test(f) || !f || /^--\s*select\s*--$/i.test(f)) return ESTEPS.map(s => s.id);
    const one = estep(f); return one === 'unsorted' ? ESTEPS.map(s => s.id) : [one, 'unsorted'];
  }
  function readEnrolList() {
    const grid = $('table[id$="_CtrlEnrolSearch1_GVResult"]'); const main = grid && $('table[id$="_GVResult_DXMainTable"]', grid);
    const status = $('select[id$="_CtrlEnrolSearch1_cboEnrolStatus"]');
    if (!grid || !main) return { missing: 'the enrolments grid' };
    const cols = gridCols(grid); const need = ['Enrol ID', 'Date', 'Full Name', 'Student ID', 'Intake ID', 'Enrol Status'];
    const lack = need.filter(n => !(n in cols)); if (lack.length) return { missing: 'grid columns ' + lack.join(', ') };
    const rows = $$('tr[id*="_GVResult_DXDataRow"]', main).map(tr => {
      const v = (n) => txt(tr.cells[cols[n]]); const a = tr.cells[cols['Enrol ID']] && tr.cells[cols['Enrol ID']].querySelector('a');
      return { id: v('Enrol ID'), linkId: a ? a.id : '', date: v('Date'), name: v('Full Name'), sid: v('Student ID'), intake: v('Intake ID'), status: v('Enrol Status') };
    });
    rows.forEach(r => { r.step = estep(r.status); });
    const ftext = status ? ((status.options[status.selectedIndex] || {}).text || '').trim() : '';
    return { rows, filter: ftext, incl: includedSteps(ftext) };
  }
  let enrolSel = null, enrolOnlyNo = false;
  function buildEnrolList(m) {
    const by = {}; ESTEPS.forEach(s => { by[s.id] = []; }); m.rows.forEach(r => by[r.step].push(r));
    const shown = ESTEPS.filter(s => s.id !== 'unsorted' || by.unsorted.length);
    const inc = (id) => m.incl.includes(id);
    if (!enrolSel || !shown.some(s => s.id === enrolSel)) enrolSel = inc('prog') && by.prog.length ? 'prog' : ((shown.find(s => inc(s.id) && by[s.id].length) || {}).id || 'prog');
    const panel = h('section', { class: 'iris-panel iris-gen', id: 'iris-enrol-panel', 'aria-label': 'Enrolments by state' });
    const noSid = m.rows.filter(r => !r.sid).length;
    const draw = () => {
      panel.replaceChildren();
      panel.append(siblingTabs() || '', h('h1', {}, 'Enrolment Management'), h('p', { class: 'iris-muted' }, 'Grouped by Enrol Status.'));
      const tiles = h('div', { class: 'iris-tiles', role: 'group', 'aria-label': 'Enrolment states' });
      shown.forEach(s => tiles.append(h('button', { type: 'button', class: 'iris-tile', 'aria-pressed': s.id === enrolSel ? 'true' : 'false', onclick: () => { enrolSel = s.id; draw(); const t = $('.iris-tile[aria-pressed=true]', panel); if (t) t.focus(); } },
        h('span', { class: 'iris-count' }, inc(s.id) ? String(by[s.id].length) : '–'), h('span', { class: 'iris-label' }, s.label), h('span', { class: 'iris-mean' }, s.mean))));
      panel.append(tiles);
      const cur = ESTEPS.find(s => s.id === enrolSel);
      panel.append(h('h2', {}, cur.label));
      const cb = h('input', { type: 'checkbox', checked: enrolOnlyNo ? true : null, onchange: (e) => { enrolOnlyNo = e.currentTarget.checked; draw(); const c = $('.iris-onlyno input', panel); if (c) c.focus(); } });
      panel.append(h('label', { class: 'iris-onlyno' }, cb, 'Only those with no Student ID (' + noSid + ')'));
      if (!inc(cur.id)) panel.append(h('div', { class: 'iris-empty' }, h('p', {}, h('strong', {}, 'Not in this search')),
        h('p', { class: 'iris-muted' }, 'AIMS loaded only Enrolment Status: ' + (m.filter || 'not set') + '. To include them, open Search and filters, set Enrolment Status to ALL and search.')));
      else {
        const rows = by[cur.id].filter(r => !enrolOnlyNo || !r.sid);
        if (!rows.length) panel.append(h('div', { class: 'iris-empty' }, h('p', {}, h('strong', {}, 'Nothing here right now')), h('p', { class: 'iris-muted' }, enrolOnlyNo && by[cur.id].length ? 'Every enrolment here has a Student ID.' : cur.empty)));
        else {
          const open = (r) => () => { const a = document.getElementById(r.linkId); if (a) a.click(); };
          const tb = h('tbody');
          rows.forEach(r => tb.append(h('tr', {},
            h('td', {}, goRec(link(r.name || r.id, open(r))), h('div', { class: 'iris-muted' }, r.id)),
            h('td', {}, r.intake),
            h('td', {}, r.sid ? r.sid : h('span', { class: 'iris-badge iris-orange' }, 'Not assigned')),
            h('td', {}, niceDate(r.date)),
            h('td', {}, r.status),
            h('td', {}, h('button', { type: 'button', class: 'iris-btn iris-sec', onclick: open(r) }, 'Open')))));
          panel.append(h('table', { class: 'iris-table' }, h('thead', {}, h('tr', {}, h('th', {}, 'Student'), h('th', {}, 'Intake'), h('th', {}, 'Student ID'), h('th', {}, 'Enrol date'), h('th', {}, 'Enrol Status'), h('th', {}, ''))), tb));
        }
      }
      const n = m.rows.length;
      panel.append(h('p', { class: 'iris-muted', style: 'margin-top:16px' }, 'Showing ' + n + ' enrolment' + (n === 1 ? '' : 's') + ' AIMS loaded with the current search (Enrolment Status: ' + (m.filter || 'not set') + ').'));
      const host = document.body; const fOpen = host.classList.contains('iris-show-filters'), gOpen = host.classList.contains('iris-show-grid');
      panel.append(h('div', { class: 'iris-row' },
        h('button', { type: 'button', class: 'iris-btn iris-sec', 'aria-expanded': String(fOpen), onclick: (e) => { const on = host.classList.toggle('iris-show-filters'); e.currentTarget.setAttribute('aria-expanded', String(on)); } }, 'Search and filters'),
        h('button', { type: 'button', class: 'iris-btn iris-sec', 'aria-expanded': String(gOpen), onclick: (e) => { const on = host.classList.toggle('iris-show-grid'); e.currentTarget.setAttribute('aria-expanded', String(on)); } }, 'Show AIMS table')));
    };
    draw();
    const grid = $('table[id$="_CtrlEnrolSearch1_GVResult"]');
    const host = $('td.legacy-grid-mobile-host') || grid.parentElement; host.insertBefore(panel, host.firstChild);
    return [panel];
  }
  function applyEnrolList() {
    const grid = $('table[id$="_CtrlEnrolSearch1_GVResult"]'); if (grid) grid.classList.add('iris-egrid');
    hideTitle(titleTd());
    $$('table.clsTableSearchDefault').filter(t => notOurs(t) && !t.closest('.dxgvControl') && t.querySelector('td.clsFormLabelTD')).forEach(t => t.classList.add('iris-efilter'));
  }

  // ---------- enrolment record (B21 to B23) ----------
  const EA = (s) => () => $('[id$="_CtrlEnrolACA1_' + s + '"]');
  const ET = (s) => () => $('[id$="_CtrlEnrolACA1_ASPxPageTabMain_' + s + '"]');
  const CHANGES = [['BnCancelT', 'Cancel', 'Click again to cancel the enrolment'], ['BnWD', 'Withdraw', 'Click again to withdraw'], ['BnTN', 'Transfer', 'Click again to transfer'],
    ['BnSP', 'Suspension', 'Click again to suspend'], ['BnTM', 'Termination/ Expulsion', 'Click again to terminate']];
  function readEnrolRecord() {
    const tc = $('[id$="_CtrlEnrolACA1_ASPxPageTabMain"]'); const name = EA('txtFullname')();
    if (!tc || !name) return { missing: !tc ? 'the tab control' : 'Full Name' };
    const appA = $$('a[href*="frmAppACA.aspx?strID="]').find(notOurs);
    let status = '';
    if (appA) { const td = appA.closest('td'); const spans = td ? $$('span', td).filter(s => !s.contains(appA) && !/Application ID/i.test(s.textContent) && s.textContent.trim()) : []; status = spans.length ? spans[spans.length - 1].textContent.trim() : ''; }
    const grid = (s) => $('table[id$="_' + s + '"]');
    const rowsOf = (s) => gridData(grid(s));
    const resident = selText(EA('cboResidentStatus')());
    const pass = rowsOf('GVResultStudPass'), contracts = rowsOf('GVResultStudContract'), subj = rowsOf('GVResultEnrolSubj');
    const oriented = !!(ET('RBLIsOriented_0')() || {}).checked;
    const enrolId = val(EA('txtEnrolID')()) || decodeURIComponent(STRID);
    return { tcId: tc.id, tabs: readTabs(tc), name: val(name), enrolId: enrolId, intake: fieldByLabel('Intake ID'), urid: val(EA('txtURID')()), toddle: SITE.toddle ? toddleState(enrolId) : null,
      app: appA ? txt(appA) : '', appHref: appA ? appA.getAttribute('href') : '', status,
      sid: val(EA('txtStudID')()), resident, pass: pass.map(p => p['IPA Status'] || ''),
      contracts: contracts.map(k => ({ appr: k['Approval Status'] || '', signed: k['Signed Date'] || '', void: /^y/i.test(k['Void?'] || '') })),
      oriented, orientDate: val(ET('ASPxDateEdOrientDate_I')()), subj: subj.map(x => !!(x['Cls ID'] || '').trim()),
      payables: rowsOf('GVResultEnrolPriceSchemePlanComp').length, advices: rowsOf('GVResultPInvoice').length, invoices: rowsOf('GVResultInvoice').length,
      changes: CHANGES.map(([s]) => { const b = EA(s)(); return !b ? 'x' : (isOff(b) ? '1' : '0'); }).join(''), _td: titleTd() };
  }
  function applyEnrolRecord(m) {
    hideTitle(m._td); saveButtons().forEach(b => b.classList.add('iris-aims-pri'));
    CHANGES.forEach(([s]) => { const b = EA(s)(); if (b) b.classList.add('iris-hide'); });
  }
  let changesOpen = false;
  function guarded(find, label, armedLabel) {
    const target = find(); const off = !target || isOff(target);
    const b = h('button', { type: 'button', class: 'iris-btn iris-sec', disabled: off ? true : null, title: !target ? 'Not available on this page in AIMS' : (off ? 'AIMS has this switched off' : null) }, label);
    let timer = null;
    const reset = () => { clearTimeout(timer); timer = null; b.textContent = label; b.classList.remove('iris-armed'); };
    b.addEventListener('click', () => {
      if (timer) { reset(); const t = find(); if (t && !isOff(t)) passThrough(t); return; }
      b.textContent = armedLabel; b.classList.add('iris-armed'); timer = setTimeout(reset, GUARD_MS);
    });
    return b;
  }
  const plural = (n, w, ws) => n + ' ' + (n === 1 ? w : (ws || w + 's'));
  function enrolLines(m) {
    const tab = (name) => { const k = Object.keys(m.tabs).find(t => t.toLowerCase().startsWith(name.toLowerCase())); return k === undefined ? null : link('Open ' + k + ' tab', () => openTabByIndex(m.tcId, m.tabs[k])); };
    const L = [];
    L.push(['Student ID', m.sid ? 'Done' : 'To do', m.sid || 'No Student ID yet.', m.sid ? null : proxy(EA('BnAssignStudID'), 'Assign Student ID', { primary: true })]);
    if (/student['’]?s pass/i.test(m.resident)) L.push(['Student’s Pass', m.pass.length ? 'Done' : 'To do', m.pass.length ? 'IPA Status: ' + (m.pass[0] || 'not set') : 'No pass application recorded.', tab('Student Pass')]);
    else if (m.resident) L.push(['Student’s Pass', 'Not needed', 'Resident Status is ' + m.resident + '.', null]);
    else L.push(['Student’s Pass', 'To check', 'Resident Status is not set.', tab('Student Pass')]);
    const okC = m.contracts.some(k => /^approved$/i.test(k.appr) && !k.void && parseDate(k.signed));
    L.push(['Student contract', okC ? 'Done' : (m.contracts.length ? 'To check' : 'To do'), okC ? 'Approved and signed.' : (m.contracts.length ? plural(m.contracts.length, 'contract') + ', none approved and signed.' : 'No contract yet.'), tab('Student Contract')]);
    L.push(['Orientation', m.oriented ? 'Done' : 'To do', m.oriented ? (m.orientDate ? 'On ' + niceDate(m.orientDate) : 'Completed') : 'Not completed.', tab('Orientation')]);
    const allCls = m.subj.length && m.subj.every(Boolean);
    L.push(['Subjects and class', allCls ? 'Done' : (m.subj.length ? 'To check' : 'To do'), allCls ? plural(m.subj.length, 'subject') + ', each with a class.' : (m.subj.length ? m.subj.filter(x => !x).length + ' of ' + plural(m.subj.length, 'subject') + ' without a class.' : 'No subjects yet.'), tab('Subjects')]);
    L.push(['Fees', 'To check', plural(m.payables, 'payable') + ', ' + plural(m.advices, 'payment advice') + ', ' + plural(m.invoices, 'invoice') + '.', tab('Payables')]);
    if (SITE.toddle) L.push(toddleLine(m));
    return L;
  }
  // ---- D120: Send to Toddle (test site only). The web app shows what it will send; this tab keeps only what it heard back
  // (state, date, Toddle id) per Enrol ID in localStorage, so the line can say Done. Nothing in AIMS changes.
  const TODDLE_KEY = 'iris-toddle';
  const toddleRefs = {};
  function toddleStore() { try { const o = JSON.parse(localStorage.getItem(TODDLE_KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function toddleState(enrolId) { const o = toddleStore(); const r = enrolId && Object.prototype.hasOwnProperty.call(o, enrolId) ? o[enrolId] : null; return r && (r.state === 'sent' || r.state === 'already') ? r : null; }
  function toddleLine(m) {
    const r = m.toddle;
    const act = m.urid ? link(r ? 'Send to Toddle again' : 'Send to Toddle', sendToddle) : null;
    if (!m.urid) return ['Toddle', 'To check', 'AIMS shows no Applicant ID, so it can’t be sent.', null];
    if (r) return ['Toddle', 'Done', (r.state === 'already' ? 'Already in the Toddle sandbox' : 'Sent to the Toddle sandbox') + (r.t ? ' on ' + new Date(r.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '') + '.', act];
    return ['Toddle', 'To do', 'Not sent to the Toddle sandbox yet.', act];
  }
  function enrolGender() {
    const r = $$('input[type=radio][id*="CtrlEnrolACA1_" i]').find(x => x.checked && /_rbn?gender_\d+$/i.test(x.id));
    if (!r) return ''; const l = r.id ? $('label[for="' + r.id + '"]') : null; return (l ? txt(l) : '') || String(r.value || '').trim();
  }
  function sendToddle() {
    if (!SITE.toddle) return;
    const enrolId = val(EA('txtEnrolID')()) || decodeURIComponent(STRID); const urid = val(EA('txtURID')()); const nameEl = EA('txtFullname')();
    if (!enrolId || !urid) { forceRender(); return; }
    const f = { step: 'toddle', aims: location.hostname, enrolId: enrolId, urid: urid, fullName: nameEl ? String(nameEl.value || '').trim() : '',
      dob: isoDate(real(val(EA('ASPxDateEdDOB_I')()))), gender: enrolGender(), nationality: picked(EA('cboNation')()),
      intake: txt(ET('lblIntakeID')()) || fieldByLabel('Intake ID'), startDate: isoDate(real(val(ET('ASPxDateEdSDate_I')()))),
      parentName: picked(EA('cboPURID')()), parentEmail: val(EA('txtPriEMail')()) };
    Object.keys(toddleRefs).forEach(k => { if (Date.now() - toddleRefs[k].t > 15 * 60000) delete toddleRefs[k]; });
    f.ref = newRef(); toddleRefs[f.ref] = { enrolId: enrolId, t: Date.now() };
    const name = 'iris-toddle-' + newRef();
    openIrisTab(name, 'Opening Send to Toddle…', [f.fullName, enrolId, f.intake].filter(Boolean).join(' · '), ['Read the enrolment in AIMS', 'Check Toddle for this student and parent', 'Show what will be sent'], ['done', 'now', ''], 'Usually a few seconds. Keep this tab open.', 'Send to Toddle');
    const form = h('form', { method: 'post', action: DRIVE_APP_URL, target: name, 'accept-charset': 'UTF-8', hidden: true, class: 'iris-drive-post' }, Object.keys(f).map(k => h('input', { type: 'hidden', name: k, value: f[k] })));
    document.body.append(form); form.submit(); setTimeout(() => form.remove(), 0);
  }
  // The web app's answer: only Apps Script's frame, a ref this tab sent in the last 15 minutes, for the enrolment it was sent for.
  function onToddle(e) {
    const d = e.data; if (!d || typeof d !== 'object' || d.type !== 'iris-toddle' || !WEBAPP_ORIGIN.test(e.origin || '')) return;
    const ref = typeof d.ref === 'string' ? d.ref : ''; if (!ref || !Object.prototype.hasOwnProperty.call(toddleRefs, ref)) return;
    const sent = toddleRefs[ref]; delete toddleRefs[ref];
    if (Date.now() - sent.t > 15 * 60000 || d.enrolId !== sent.enrolId || (d.state !== 'sent' && d.state !== 'already')) return;
    const o = toddleStore(); o[sent.enrolId] = { state: d.state, t: Date.now(), id: /^[0-9A-Za-z_-]{1,40}$/.test(String(d.toddleId || '')) ? String(d.toddleId) : '' };
    try { localStorage.setItem(TODDLE_KEY, JSON.stringify(o)); } catch (x) { /* full or blocked: the line stays To do */ }
    forceRender();
  }
  function buildEnrolRecord(m) {
    const panel = h('section', { class: 'iris-gen iris-panel', id: 'iris-enrol-record', 'aria-label': 'Enrolment ' + m.enrolId });
    const L = enrolLines(m);
    const n = (s) => L.filter(l => l[1] === s).length;
    const cls = { 'To do': 'iris-todo', 'To check': 'iris-check', 'Not needed': '', Done: 'iris-done' };
    const ul = h('ul', { class: 'iris-lines' }, L.map(([name, st, note, act]) => h('li', {}, h('span', { class: 'iris-lname' }, name), h('span', { class: 'iris-state ' + cls[st] }, st), h('span', {}, note), act || h('span'))));
    const changes = h('div', { class: 'iris-changes', id: 'iris-changes', hidden: changesOpen ? null : true }, CHANGES.map(([s, label, armed]) => guarded(EA(s), label, armed)));
    const chgBtn = h('button', { type: 'button', class: 'iris-btn iris-sec', 'aria-expanded': String(changesOpen), 'aria-controls': 'iris-changes' }, 'Change enrolment');
    chgBtn.addEventListener('click', () => { const on = chgBtn.getAttribute('aria-expanded') !== 'true'; chgBtn.setAttribute('aria-expanded', String(on)); changes.hidden = !on; changesOpen = on; });
    panel.append(
      h('div', { class: 'iris-headrow' }, h('div', {}, siblingTabs(), h('p', { class: 'iris-kicker' }, 'Enrolment'), h('h1', {}, m.name || m.enrolId),
        h('div', { class: 'iris-meta' }, h('span', {}, m.enrolId), m.intake ? h('span', {}, '· ' + m.intake) : null,
          m.app ? h('span', {}, '· Application ', h('a', { href: m.appHref }, m.app)) : null, m.status ? h('span', { class: 'iris-badge' }, m.status) : null)),
        h('div', { class: 'iris-headact' }, chgBtn)),
      changes,
      h('div', { class: 'iris-card', style: 'margin-top:16px' }, h('h2', {}, 'After enrolment'),
        h('p', { class: 'iris-muted' }, 'To do ' + n('To do') + ' · To check ' + n('To check') + ' · Not needed ' + n('Not needed') + ' · Done ' + n('Done')), ul,
        h('p', { class: 'iris-muted', style: 'margin-top:8px' }, 'Change enrolment holds Cancel, Withdraw, Transfer, Suspension and Termination; each needs a second click. All AIMS fields and tabs are below.')));
    const anchor = (m._td && m._td.closest('table')) || document.getElementById(m.tcId);
    anchor.before(panel); return [panel];
  }

  // =====================================================================
  // Release 3 (D88, proposals/aims-whole.md C1 to C10): the family record, Places on the intake search, and the
  // Contracts pages (approval summary; Batch Generation's second click is in the guard above).
  // =====================================================================
  // Where a panel goes on a find page: after the filter bar, else after the search table, else after the heading
  function afterSearch(m, els) { return els.find(e => e.isConnected && e.classList.contains('iris-filterbar')) || (m._search && m._search.closest('table')) || els[0]; }
  function gridData(grid) {
    if (!grid) return []; const c = gridCols(grid);
    return $$('tr[id*="DXDataRow"]', grid).map((tr, i) => { const o = { _i: i }; for (const k in c) o[k] = tr.cells[c[k]] ? txt(tr.cells[c[k]]) : ''; return o; });
  }
  // The link in row i, column col of an AIMS grid, looked up at click time (partial updates replace the grid)
  function gridLink(gid, i, col) {
    const g = document.getElementById(gid); if (!g) return null; const c = gridCols(g)[col];
    const tr = $$('tr[id*="DXDataRow"]', g)[i]; if (!tr) return null;
    const inCol = c !== undefined && tr.cells[c] ? tr.cells[c].querySelector('a[href]') : null; if (inCol) return inCol;
    const all = $$('a[href]', tr); return all.length === 1 ? all[0] : null;
  }
  function gridButton(gid, i, col, label) {
    if (!gridLink(gid, i, col)) return h('span', { class: 'iris-name' }, label);
    return link(label, () => { const a = gridLink(gid, i, col); if (a) a.click(); });
  }
  // Columns a panel cannot do without; a missing one means no panel and one warning (C10)
  function lacks(grid, cols) { if (!grid) return []; const c = gridCols(grid); return cols.filter(k => !(k in c)); }
  const statusLabel = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : 'No status');

  // ---------- Contracts: approval summary (C7) ----------
  function contractSummary() {
    const g = $('table[id$="_GVResultStudContract"]');
    if (!g) { warnText('ISS AIMS restyle: the contracts table is missing, so the approval summary is left out.'); return null; }
    if (lacks(g, ['Approval Status']).length) { warnText('ISS AIMS restyle: the contracts table has no Approval Status column, so the approval summary is left out.'); return null; }
    const f = $('select[id$="_cboApprStatus"]'); const all = !f || /^(all|--\s*select\s*--|)$/i.test(selText(f) || 'all');
    const n = {}; (all ? ['Pending Approval', 'Approved', 'Rejected'] : [selText(f)]).forEach(k => { n[k] = 0; }); // a filtered search shows only what it loaded
    gridData(g).forEach(r => { const k = (r['Approval Status'] || '').trim(); const known = Object.keys(n).find(x => x.toLowerCase() === k.toLowerCase()); n[known || k] = (n[known || k] || 0) + 1; });
    return Object.keys(n).map(k => statusLabel(k) + ' ' + n[k]).join(' · ');
  }

  // ---------- Places on the intake search (C5, C6) ----------
  function readIntake() {
    const m = readFind(); if (m.missing) return m;
    const g = $('table.dxgvControl[id$="_GVResult"]') || $('table[id$="_GVResult"]');
    if (!g) { warnText('ISS AIMS restyle: the intake table is missing, so the Places panel is left out.'); m.places = null; return m; }
    const gone = lacks(g, ['Intake ID', 'Enrol.Pax', 'Avail.Pax', 'Max.Pax']);
    if (gone.length) { warnText('ISS AIMS restyle: the intake table has no ' + gone.join(', ') + ' column, so the Places panel is left out.'); m.places = null; return m; }
    const num = (v) => (String(v).trim() === '' ? null : Number(String(v).replace(/,/g, '')));
    m.gid = g.id;
    m.places = gridData(g).map(r => ({ i: r._i, id: r['Intake ID'] || '', name: r['Programme/Course'] || '', enrol: num(r['Enrol.Pax'] || ''), avail: num(r['Avail.Pax'] || ''), max: num(r['Max.Pax'] || '') }));
    // D98: opened from a new application, the intakes that fit the child's age (Age Eligibility Chart, September to August) go first
    const re = ageIntakeRe(); if (re) { m.places.forEach(p => { p.age = re.test(p.id); }); m.places = [...m.places.filter(p => p.age), ...m.places.filter(p => !p.age)]; }
    return m;
  }
  // Live intake IDs are {AY}-{programme id}-{grade}, programme id optional: AY26-27-G3, AY26-27-IBMYP-G10, AY26-27-HSD-G11; K1 and K2 end in K1 and K2 (n is -1 or 0)
  const ageIntakeAlt = (y, n) => 'AY' + String(y).slice(2) + '-' + String(y + 1).slice(2) + '-(?:[A-Z][A-Z0-9]*-)*' + (n <= 0 ? 'K' + (n + 2) : 'G' + n);
  function ageIntakeRe() {
    let d = null; try { const o = window.opener && window.opener.document; const e = o && o.querySelector('[id$="_CtrlAppACA1_ASPxDateEdDOB_I"]'); d = e ? real(e.value) : null; } catch (err) { d = null; }
    if (!d) return null;
    const now = new Date(); const ay = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1; const alts = [];
    [ay, ay + 1].forEach(y => { const n = gradeIn(d, y); if (n !== null) alts.push(ageIntakeAlt(y, n)); });
    return alts.length ? new RegExp('^(?:' + alts.join('|') + ')$') : null;
  }
  function placeCard(p, gid) {
    const nolimit = !p.max; const enrol = p.enrol || 0;
    const left = nolimit ? null : (p.avail !== null && !isNaN(p.avail) ? p.avail : p.max - enrol);
    const full = !nolimit && left <= 0;
    return h('li', { class: 'iris-place' },
      h('div', { class: 'iris-place-top' }, h('strong', {}, p.id), p.age ? h('span', { class: 'iris-state iris-todo' }, 'Matches age') : null, full ? h('span', { class: 'iris-state iris-full' }, 'Full') : null),
      h('span', {}, p.name),
      nolimit ? h('span', { class: 'iris-muted' }, 'No limit set') : h('span', { class: 'iris-left' }, full ? '' : plural(left, 'place') + ' left'),
      nolimit ? h('span') : h('span', { class: 'iris-muted' }, enrol + ' enrolled of ' + p.max),
      h('button', { type: 'button', class: 'iris-btn iris-sec', 'aria-label': 'Open ' + p.id, disabled: gridLink(gid, p.i, 'Intake ID') ? null : true, onclick: () => { const a = gridLink(gid, p.i, 'Intake ID'); if (a) a.click(); } }, 'Open'));
  }
  function buildIntake(m) {
    const els = buildFind(m);
    if (!m.places) return els;
    const panel = h('section', { class: 'iris-gen iris-panel', 'aria-label': 'Places' }, h('h2', {}, 'Places'),
      h('p', { class: 'iris-muted' }, 'Showing ' + plural(m.places.length, 'intake') + ' AIMS loaded with the current search.'),
      m.places.length ? h('ul', { class: 'iris-places' }, m.places.map(p => placeCard(p, m.gid))) : null);
    afterSearch(m, els).after(panel); els.push(panel);
    return els;
  }

  // ---------- family record (C1 to C4) ----------
  const yn = (v) => (/^y/i.test(v || '') ? 'Yes' : /^n/i.test(v || '') ? 'No' : '–');
  function readFamily() {
    const nameEl = $$('input[id$="_txtFullname"]').find(notOurs);
    if (!nameEl || !val(nameEl)) return { missing: 'Full Name' };
    const C = nameEl.id.replace(/txtFullname$/, '');
    const uridEl = document.getElementById(C + 'txtURID');
    const fam = $('table[id$="_GVResultUserFamLnk"]'), app = $('table[id$="_GVResultApp"]'), enr = $('table[id$="_GVResultEnrol"]');
    const famGone = fam ? lacks(fam, ['Full Name', 'Relationship', 'EmergencyContact?', 'AuthorizedPickup?', 'Mobile', 'E-Mail']) : [];
    const histGone = lacks(app, ['App ID', 'App Date', 'Intake ID']).concat(lacks(enr, ['Enrol ID', 'Enrol Date', 'Intake ID']));
    if (!fam || famGone.length) warnText('ISS AIMS restyle: the family table ' + (fam ? 'has no ' + famGone.join(', ') + ' column' : 'is missing') + ', so the Family panel is left out.');
    else if (!app || !enr || histGone.length) warnText('ISS AIMS restyle: ' + (histGone.length ? 'the history tables have no ' + histGone.join(', ') + ' column' : 'the ' + (!app && !enr ? 'application and enrolment tables are' : (!app ? 'application' : 'enrolment') + ' table is') + ' missing') + ', so the Applications and enrolments panel ' + (histGone.length || (!app && !enr) ? 'is left out.' : 'shows only what AIMS has.'));
    const okFam = fam && !famGone.length, okHist = (app || enr) && !histGone.length;
    const appRows = gridData(app), enrRows = gridData(enr), famRows = okFam ? gridData(fam) : [];
    const hist = [];
    appRows.forEach(r => hist.push({ kind: 'Application', gid: app.id, i: r._i, col: 'App ID', id: r['App ID'], date: r['App Date'], intake: r['Intake ID'],
      status: [r['ApprovalStatus'], r['ConfirmStatus'], r['AppStatus']].map(x => x || '–').join(' · ') }));
    enrRows.forEach(r => hist.push({ kind: 'Enrolment', gid: enr.id, i: r._i, col: 'Enrol ID', id: r['Enrol ID'], date: r['Enrol Date'], intake: r['Intake ID'], status: r['EnrolStatus'] || '' }));
    const key = (x) => (parseDate(x.date) || { key: 0 }).key;
    hist.sort((a, b) => key(b) - key(a)); // newest first; the sort is stable, so equal dates keep AIMS's order
    return { title: txt(titleTd()), name: val(nameEl), id: (uridEl && val(uridEl)) || decodeURIComponent(STRID),
      apps: appRows.length, enrols: enrRows.length, hasFam: !!okFam, hasHist: !!okHist,
      fam: famRows.map(r => ({ i: r._i, name: r['Full Name'], rel: r['Relationship'], em: yn(r['EmergencyContact?']), pick: yn(r['AuthorizedPickup?']),
        gu: yn(r['Guarrantor?'] || r['Guarantor?']), mob: r['Mobile'], mail: r['E-Mail'] })), famId: fam ? fam.id : '', hist, _td: titleTd(), _name: nameEl };
  }
  function applyFamily(m) { document.body.classList.add('iris-r3-family'); hideTitle(m._td); saveButtons().forEach(b => b.classList.add('iris-aims-pri')); }
  function buildFamily(m) {
    const card = h('section', { class: 'iris-gen iris-panel', 'aria-label': m.title || 'Record' }, siblingTabs(),
      m.title ? h('p', { class: 'iris-kicker' }, m.title) : null, h('h1', {}, m.name),
      h('div', { class: 'iris-meta' }, h('span', {}, m.id), h('span', {}, '· ' + plural(m.apps, 'application') + ' · ' + plural(m.enrols, 'enrolment'))));
    const els = [card];
    const body = h('section', { class: 'iris-gen iris-panel', 'aria-label': 'Family and history' });
    if (m.hasFam) {
      body.append(h('h2', {}, 'Family and emergency contacts'));
      if (!m.fam.length) body.append(h('p', { class: 'iris-muted' }, 'No family members on this record.'));
      else body.append(h('table', { class: 'iris-table' },
        h('thead', {}, h('tr', {}, ['Name', 'Relationship', 'Emergency contact', 'Authorised pickup', 'Guarantor', 'Mobile', 'E-mail'].map(t => h('th', {}, t)))),
        h('tbody', {}, m.fam.map(f => h('tr', {}, h('td', {}, gridButton(m.famId, f.i, 'ID', f.name || '–')), h('td', {}, f.rel || '–'),
          h('td', {}, f.em), h('td', {}, f.pick), h('td', {}, f.gu), h('td', {}, f.mob || '–'), h('td', { class: 'iris-wrap' }, f.mail || '–'))))));
    }
    if (m.hasHist) {
      body.append(h('h2', { style: m.hasFam ? 'margin-top:24px' : null }, 'Applications and enrolments'));
      if (!m.hist.length) body.append(h('p', { class: 'iris-muted' }, 'No applications or enrolments on this record.'));
      else body.append(h('table', { class: 'iris-table' },
        h('thead', {}, h('tr', {}, ['Record', 'Type', 'Date', 'Intake', 'Status'].map(t => h('th', {}, t)))),
        h('tbody', {}, m.hist.map(x => h('tr', {}, h('td', {}, gridButton(x.gid, x.i, x.col, x.id || '–')), h('td', {}, x.kind),
          h('td', {}, x.date ? niceDate(x.date) : '–'), h('td', {}, x.intake || '–'), h('td', {}, x.status || '–'))))));
    }
    $$('table.iris-table', body).forEach(t => { const names = $$('th', t).map(th => th.textContent);
      $$('tbody tr', t).forEach(tr => Array.from(tr.cells).forEach((td, i) => { if (i) td.setAttribute('data-label', names[i]); })); });
    const anchor = (m._td && m._td.closest('table')) || m._name.closest('table');
    anchor.before(card);
    if (body.childNodes.length) { card.after(body); els.push(body); }
    return els;
  }

  const R4_CSS = `
/* ===== Release 4 (D92): one component set for page content ===== */
:where(input[type=submit],input[type=button]){border:1.5px solid var(--iss-maroon);border-radius:999px;background:#fff;color:var(--iss-maroon);font-weight:600;padding:5px 14px;cursor:pointer;margin:2px}
.iris-btn{display:inline-flex;align-items:center;justify-content:center;height:40px;padding:0 18px;border-radius:999px;font:600 15px/1 var(--iss-font);cursor:pointer;margin:0;box-sizing:border-box;white-space:nowrap;border:1.5px solid transparent;text-decoration:none}
input.iris-btn,button.iris-btn{margin:2px 6px 2px 0}
.iris-btn.iris-sm{height:32px;padding:0 14px;font-size:13px}
.iris-btn.iris-pri,input.iris-aims-pri,button.iris-aims-pri{background:var(--iss-maroon)!important;color:#fff!important;border-color:var(--iss-maroon)!important}
.iris-btn.iris-pri:hover:not([disabled]),input.iris-aims-pri:hover:not([disabled]){background:var(--iss-maroon-hover)!important;border-color:var(--iss-maroon-hover)!important}
.iris-btn.iris-pri:active:not([disabled]){background:var(--iss-maroon-press)!important}
.iris-btn.iris-sec{background:#fff;color:var(--iss-maroon);border-color:var(--iss-maroon)}
.iris-btn.iris-sec:hover:not([disabled]){box-shadow:0 0 0 3px var(--tint-maroon)}
.iris-btn.iris-ghost{background:transparent;color:var(--iss-maroon);border-color:transparent}
.iris-btn.iris-ghost:hover:not([disabled]){background:var(--tint-maroon)}
.iris-btn.iris-danger{background:transparent;color:var(--iss-orange-text);border-color:transparent}
.iris-btn.iris-danger:hover:not([disabled]){background:var(--tint-orange)}
.iris-btn[disabled]{background:#fff!important;color:var(--text-muted)!important;border-color:var(--border-subtle)!important;cursor:not-allowed}
.iris-btn.iris-armed,input.iris-armed,a.iris-armed{background:var(--tint-orange)!important;border-color:var(--iss-orange)!important;color:var(--iss-charcoal)!important}
.iris-chip{display:inline-flex;align-items:center;height:32px;box-sizing:border-box;border:1px solid var(--border-strong);border-radius:999px;padding:0 12px;font:500 13px var(--iss-font);background:#fff;color:var(--iss-navy);cursor:pointer}
.iris-chip:hover{background:var(--tint-maroon)}
.iris-badge,.iris-state{font-size:12px;font-weight:600}
.iris-c-hide{display:none!important}
/* forms: K10 K11 */
body input[type=text],body input[type=password],body input[type=email],body input[type=number],body input:not([type]),body select:not([multiple]):not([size]){height:40px;box-sizing:border-box;border:1px solid var(--field-border);border-radius:8px;padding:0 10px;font:400 14px var(--iss-font);color:var(--iss-charcoal);background-color:#fff}
body textarea{box-sizing:border-box;border:1px solid var(--field-border);border-radius:8px;padding:8px 10px;font:400 14px var(--iss-font);color:var(--iss-charcoal);background:#fff}
body select:not([multiple]):not([size]){-webkit-appearance:none;appearance:none;padding-right:32px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%238B1B3F' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center}
body input.dxeEditArea,body input.dxeEditAreaSys{height:auto;border:0!important;border-radius:0;padding:0 10px;box-shadow:none!important;background:transparent}
body input[type=text]:focus,body input[type=password]:focus,body input:not([type]):focus,body select:focus,body textarea:focus{border-color:var(--iss-maroon);box-shadow:0 0 0 3px rgba(139,27,63,.18);outline:none}
body input[readonly]:not(.dxeEditArea),body input.clsReadOnly{border:0;background:transparent;padding-left:0;box-shadow:none}
body input[readonly]:focus-visible{outline:2px solid var(--iss-maroon);outline-offset:2px}
input[type=checkbox],input[type=radio]{width:16px;height:16px;accent-color:var(--iss-maroon);vertical-align:middle;margin:0 6px 0 0}
td.clsFormLabelTD{background:transparent!important;border:0!important;border-bottom:0!important;font:500 13px/1.4 var(--iss-font);color:#4a4a4a;padding:8px 12px 8px 0}
td.clsFormUITD{border:0!important;padding:6px 0}
.clsFormLabelCompCPE{color:#4a4a4a!important;font:500 13px/1.4 var(--iss-font)}
.iris-req{color:var(--iss-maroon);margin-left:3px;font-weight:600}
td.clsFormSubHeader,td.iris-subhead{background:transparent!important;color:var(--iss-navy)!important;font:600 16px/1.3 var(--iss-font)!important;border:0!important;border-top:1px solid var(--border-subtle)!important;padding:20px 0 8px!important;letter-spacing:0;text-transform:none}
/* search row: K5 */
td.iris-search-cell{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:6px 0}
td.iris-search-cell>select{order:-1}
input.iris-search-field{min-width:320px;padding-left:36px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E%3Ccircle cx='7' cy='7' r='5' fill='none' stroke='%236b6b6b' stroke-width='1.6'/%3E%3Cpath d='M11 11l4 4' stroke='%236b6b6b' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:12px center}
body input[type=text].iris-search-field{min-width:320px;padding-left:36px}
.iris-search-btn{margin:0!important}
.iris-lookup{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;padding:0;border:1px solid transparent;border-radius:50%;background:transparent;color:var(--iss-maroon);cursor:pointer;vertical-align:middle;margin-left:6px}
.iris-lookup:hover{background:var(--tint-maroon)}
.iris-lookup svg{width:18px;height:18px}
#btnSearch{background:var(--iss-maroon)!important;color:#fff!important;border:0!important;border-radius:999px!important}
#btnSearch:hover{background:var(--iss-maroon-hover)!important}
/* table: K1 */
.dxgvControl:not(.dxpc-content .dxgvControl):not(.dxpcDropDown .dxgvControl){container-type:inline-size}
.dxgvControl{display:block;overflow-x:auto;max-width:100%;width:100%!important;border-collapse:separate;background:#fff!important;border:1px solid var(--border-subtle)!important;border-radius:12px;font-family:var(--iss-font);font-size:14px;box-sizing:border-box}
.iris-toolbar+.dxgvControl{border-top-left-radius:0;border-top-right-radius:0}
.dxgvCSD,.dxgvControl [id$="_DXCSD"],.dxgvHSDC{width:auto!important;min-width:100%;height:auto!important;max-height:none!important;min-height:0;overflow:visible!important;border:0!important}
/* D140: the header table keeps AIMS's fixed column widths (the same id-less sizing row as the data table), so every heading sits over its column; DevExpress's 1 px clipping wrapper and its 15 px scrollbar gutter go */
.dxgvControl .dxgvHSDC{padding-right:0!important}
.dxgvControl .dxgvHSDC>div,.dxgvControl .dxgvFSDC>div{overflow:visible!important;width:auto!important}
.dxgvControl table[id$="_DXHeaderTable"],.dxgvControl table[id$="_DXFooterTable"]{width:100%!important;table-layout:fixed!important;border:0!important}
.dxgvFSDC:not(:has(tr.dxgvFooter)),.dxgvFCSD{display:none!important}
.dxgvFSDC:has(tr.dxgvFooter){overflow:visible!important;height:auto!important;width:auto!important}
.dxgvPagerTopPanel,.dxgvPagerBottomPanel{position:sticky;left:0;width:100cqw;box-sizing:border-box}
.dxpc-content .dxgvPagerTopPanel,.dxpc-content .dxgvPagerBottomPanel,.dxpcDropDown .dxgvPagerBottomPanel{width:auto}
.dxKBSW{position:absolute;width:1px;height:1px;overflow:hidden;opacity:0}
table.dxgvTable,.dxgvControl table[id$="_DXMainTable"]{border-collapse:separate!important;border-spacing:0;width:100%}
.dxgvControl tr[id*="DXHeadersRow"]>td,.dxgvControl td.dxgvHeader{position:sticky;top:0;z-index:2;background:#fff!important;color:#5a6b78!important;font:600 12px/1.2 var(--iss-font)!important;text-transform:uppercase;letter-spacing:.06em;padding:0 12px!important;height:40px;box-sizing:border-box;border:0!important;border-bottom:1px solid var(--border-subtle)!important;text-align:left;white-space:normal;overflow-wrap:normal;word-break:normal;vertical-align:middle}
.dxgvControl tr[id*="DXHeadersRow"]>td.iris-num,.dxgvControl td.dxgvHeader.iris-num{text-align:right}
.dxgvControl td.dxgvHeader img{vertical-align:middle}
.iris-sortable:hover::after{content:' ↕';opacity:.5}
td.iris-sort-asc::after{content:' ▲';font-size:10px;color:var(--iss-maroon)}
td.iris-sort-desc::after{content:' ▼';font-size:10px;color:var(--iss-maroon)}
.dxgvControl tr[id*="DXHeadersRow"] td td,.dxgvControl tr[id*="DXHeadersRow"] a{color:inherit!important;font:inherit!important}
.dxgvControl tr[id*="DXDataRow"]{background:transparent!important}
.dxgvControl tr.dxgvDataRow>td,.dxgvControl td.dxgv{height:44px;box-sizing:border-box;padding:0 12px!important;border:0!important;border-bottom:1px solid var(--border-subtle)!important;background:transparent!important;color:var(--iss-charcoal);font:400 14px/1.3 var(--iss-font);vertical-align:middle}
.dxgvControl td.dxgvFixedColumn,.dxgvControl td.dxgvHeader.dxgvFixedColumn{background:#fff!important}
.dxgvControl tr.dxgvDataRow:hover>td{background:var(--tint-warm)!important}
.dxgvControl tr.dxgvSelectedRow>td{background:var(--tint-maroon)!important}
.dxgvControl tr.dxgvDataRow td a{color:var(--iss-maroon);font-weight:600;text-decoration:none}
.dxgvControl tr.dxgvDataRow td a:hover,.dxgvControl tr.dxgvDataRow td a:focus-visible{text-decoration:underline}
td.iris-num,.dxgvControl tr.dxgvDataRow>td.iris-num{text-align:right!important;font-variant-numeric:tabular-nums!important}
td.iris-date,.dxgvControl td.iris-date{white-space:nowrap!important}
.dxgvControl td.dxgvCommandColumn{width:40px}
.dxgvControl tr.dxgvFooter,.dxgvControl tr.dxgvFooter>td{background:transparent!important;border:0!important}
.dxgvControl tr.dxgvFooter.iris-empty-foot{display:none}
.dxgvControl [class*="CheckBoxUnchecked"],.dxgvControl [class*="CheckBoxChecked"],.dxgvControl [class*="CheckBoxGrayed"]{display:inline-block;width:16px;height:16px;box-sizing:border-box;border:1.5px solid var(--border-strong);border-radius:4px;background:#fff!important;vertical-align:middle;cursor:pointer;padding:0}
.dxgvControl [class*="CheckBoxChecked"]{background:var(--iss-maroon) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='M2.5 6.2l2.4 2.4 4.6-5' fill='none' stroke='white' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/12px no-repeat!important;border-color:var(--iss-maroon)}
.dxgvControl [class*="CheckBoxGrayed"]{background:var(--iss-maroon) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='M3 6h6' stroke='white' stroke-width='1.8' stroke-linecap='round'/%3E%3C/svg%3E") center/12px no-repeat!important;border-color:var(--iss-maroon)}
.iris-st{display:inline-flex}
.iris-empty-c{padding:32px 16px;text-align:center;font-family:var(--iss-font)}
.iris-empty-c strong{display:block;font:600 16px var(--iss-font);color:var(--iss-navy)}
.iris-empty-c span{display:block;margin-top:4px;font:400 14px var(--iss-font);color:var(--text-muted)}
/* loading: K3 */
.dxgvLoadingPanel,.dxlpLoadingPanel{background:#fff!important;border:1px solid var(--border-subtle)!important;border-radius:12px!important;box-shadow:0 6px 24px rgba(35,55,70,.16);padding:12px 18px!important;font:500 14px var(--iss-font)!important;color:var(--iss-navy)!important}
.dxlpLoadingPanel img,.dxgvLoadingPanel img{display:none!important}
table.dxgvLoadingPanel,table.dxlpLoadingPanel{border-collapse:separate!important}
.dxlpLoadingPanel td:first-child::before,.dxgvLoadingPanel td:first-child::before{content:'';display:block;width:18px;height:18px;box-sizing:border-box;border-radius:50%;border:2.5px solid var(--tint-maroon);border-top-color:var(--iss-maroon);animation:iris-spin .8s linear infinite}
.dxgvLoadingDiv,.dxlpLoadingDiv{background:#fff!important;opacity:.6!important}
@keyframes iris-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.dxlpLoadingPanel td:first-child::before,.dxgvLoadingPanel td:first-child::before{animation:none}}
/* pager: K4 */
.dxgvControl:has(.dxgvPagerBottomPanel) .dxgvPagerTopPanel{display:none!important}
.dxgvPagerBottomPanel{background:transparent!important;border:0!important;border-top:1px solid var(--border-subtle)!important;padding:10px 16px!important}
.dxpLite{display:flex!important;align-items:center;justify-content:flex-end;gap:4px;font:400 14px var(--iss-font);background:transparent!important;padding:0!important}
.dxpLite .dxp-summary{margin-right:auto;font-weight:500;color:var(--text-muted)}
.dxpLite .dxp-num,.dxpLite .dxp-button,.dxpLite .dxp-ellip{display:inline-flex!important;align-items:center;justify-content:center;width:32px;height:32px;box-sizing:border-box;border-radius:8px;color:var(--iss-navy)!important;font:600 14px var(--iss-font);text-decoration:none;padding:0!important;margin:0!important;background:transparent!important;border:0!important}
.dxpLite a.dxp-num:hover,.dxpLite a.dxp-button:hover{background:var(--tint-maroon)!important}
.dxpLite .dxp-current{background:var(--tint-maroon)!important;color:var(--iss-maroon)!important}
.dxpLite .dxp-button img{position:absolute!important;width:1px!important;height:1px!important;clip:rect(0 0 0 0)!important;overflow:hidden}
.dxpLite .dxp-button::after{font-size:18px;line-height:1}
.dxpLite .dxp-button:has(img[class*="Prev"])::after{content:'‹'}
.dxpLite .dxp-button:has(img[class*="Next"])::after{content:'›'}
.dxpLite .dxp-disabledButton{color:#9a9a9a!important;pointer-events:none}
/* bulk toolbar: K7 */
.iris-toolbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;padding:10px 16px;background:#fff;border:1px solid var(--border-subtle);border-bottom:0;border-radius:12px 12px 0 0;font-family:var(--iss-font);margin-top:8px}
.iris-toolbar .iris-tb-text{font-size:14px;color:var(--text-muted)}
.iris-toolbar .iris-tb-text.iris-on{color:var(--iss-navy);font-weight:600}
.iris-toolbar .iris-tb-btns{display:flex;flex-wrap:wrap;gap:8px}
body:not(.iris-show-grid) .iris-toolbar.iris-in-list{display:none!important}
/* record header: K9 */
.iris-head.iris-rec{position:sticky;top:0;z-index:20;background:var(--tint-warm);padding:8px 0}
.iris-head .iris-headact{display:flex;gap:8px;flex-wrap:wrap}
/* tabs: K14 */
li.dxtc-spacer,li.dxtc-leftIndent,li.dxtc-rightIndent{display:none!important}
ul:has(>.dxtc-tab),ul:has(>.dxtc-activeTab),.dxtc-strip{display:flex!important;flex-wrap:wrap;gap:4px;list-style:none;margin:0 0 12px!important;padding:0!important;border-bottom:1px solid var(--border-subtle)!important;background:transparent!important}
.dxtc-tab,.dxtc-activeTab{background:none!important;background-image:none!important;border:0!important;border-bottom:3px solid transparent!important;border-radius:0!important;padding:0!important;margin:0!important}
.dxtc-tab *,.dxtc-link,.dxtc-link *{font:600 14px var(--iss-font)!important;color:var(--iss-navy)!important;text-decoration:none!important}
.dxtc-tab a,.dxtc-activeTab>*{display:block;padding:8px 14px}
.dxtc-tab:hover{background:var(--tint-maroon)!important}
.dxtc-activeTab{border-bottom-color:var(--iss-maroon)!important}
.dxtc-activeTab,.dxtc-activeTab *{font:600 14px var(--iss-font)!important;color:var(--iss-maroon)!important}
/* date edit and calendar: K12 */
table.dxeButtonEdit{height:40px;box-sizing:border-box;border:1px solid var(--field-border)!important;border-radius:8px!important;border-collapse:separate!important;border-spacing:0;background:#fff!important;overflow:hidden}
table.dxeButtonEdit td.dxic{border:0!important;background:transparent!important;padding:0}
table.dxeButtonEdit td.dxeButton{width:38px;cursor:pointer}
table.dxeButtonEdit:focus-within{border-color:var(--iss-maroon)!important;box-shadow:0 0 0 3px rgba(139,27,63,.18)}
table.dxeButtonEdit.iris-date td.dxeButton{background:transparent url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E%3Crect x='2' y='3' width='12' height='11' rx='2' fill='none' stroke='%238B1B3F' stroke-width='1.5'/%3E%3Cpath d='M2 7h12M5 1.5v3M11 1.5v3' stroke='%238B1B3F' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E") no-repeat center!important;border:0!important}
table.dxeButtonEdit.iris-combo td.dxeButton{background:transparent url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%238B1B3F' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") no-repeat center!important;border:0!important}
table.dxeButtonEdit.iris-date td.dxeButton img,table.dxeButtonEdit.iris-combo td.dxeButton img{display:none!important}
.dxpcDropDown{background:#fff!important;border:1px solid var(--border-subtle)!important;border-radius:12px!important;box-shadow:0 8px 28px rgba(35,55,70,.18);padding:8px!important}
.dxpcDropDown .dxpc-mainDiv{background:#fff!important;border:0!important;border-radius:12px!important;box-shadow:none!important}
.dxeCalendarDayHeader,.dxeCalendarWeekNumber{color:var(--text-muted)!important;font-size:12px!important}
.dxeCalendar td.dxeCalendarOtherMonth{color:var(--text-muted,#6b6b6b)!important}
.dxeCalendarHeader{font-weight:600;color:var(--iss-navy)}
.dxeCalendarButton{color:var(--iss-maroon)!important;font-weight:600}
.dxeCalendar{background:#fff!important;border:0!important;border-radius:12px;font:400 13px var(--iss-font);color:var(--iss-charcoal)}
.dxeCalendar td{text-align:center;width:34px;height:34px;box-sizing:border-box;padding:0}
.dxeCalendar td.dxeCalendarSelected{background:var(--iss-maroon)!important;color:#fff!important;border-radius:50%!important}
.dxeCalendar td.dxeCalendarToday{border:1px solid var(--iss-maroon)!important;border-radius:50%!important}
@media (max-width:700px){.iris-btn,.iris-btn.iris-sm{height:44px}.iris-toolbar{padding:10px 12px}}
@media (max-width:1099.98px){.iris-head.iris-rec{top:52px}}`;
  document.head.append(h('style', { id: 'iris-skin-r4', text: R4_CSS }));

  // ---------- release 5 (D94, proposals/aims-layout.md L0 to L12): one layout grid, modern forms, lookups and pop-ups ----------
  const LAB = 'td[class*="clsForm"][class*="Label"]';
  const R5_CSS = `
/* ===== Release 5 (D94): spacing scale 4 8 12 16 24 32 48; label beside the field; 40 px fields in three widths ===== */
body .clsTableDefault td,body .clsTableSearchDefault td{height:auto}
body .clsTableDefault td td,body .clsTableSearchDefault td td,body .clsTableDefault td td td{height:auto}
body table.clsTableDefault:has(${LAB}){max-width:1200px;width:100%}
body ${LAB}:not([colspan]){box-sizing:border-box;width:200px!important;min-width:200px;max-width:200px;background:transparent!important;border:0!important;border-bottom:0!important;padding:14px 0 4px 0!important;vertical-align:top;font:500 13px/20px var(--iss-font)!important;color:#4a4a4a!important;text-align:left}
body ${LAB} :is(span,font,b,i,label,strong,u):not(.iris-req):not(.iris-vh){color:#4a4a4a!important;font:500 13px/20px var(--iss-font)!important;background:transparent!important}
body ${LAB} .iris-req{color:var(--iss-maroon)!important;font-weight:600}
body ${LAB}+td:not([class*="Label"]){padding:4px 0 4px 16px!important;vertical-align:top;border:0!important;width:auto!important}
body td.clsFormUI2ColTD,body td.clsFormUITD{width:auto!important}
body ${LAB}+td.iris-ro,body td.iris-ro{padding:14px 0 4px 16px!important;font:400 13px/20px var(--iss-font);color:var(--text-muted)}
body ${LAB}+td.iris-choice:not([class*="Label"]){padding-top:14px!important}
body td.iris-ro::first-line{font-size:14px;color:var(--iss-charcoal)}
/* fields: three widths from AIMS's own width */
body input.iris-w-s,body select.iris-w-s{width:180px!important}
body input.iris-w-m,body select.iris-w-m{width:320px!important}
body input.iris-w-l,body select.iris-w-l{width:640px!important}
body textarea.iris-w-l,body textarea.iris-w-m,body textarea.iris-w-s{width:640px!important;min-height:96px}
body input.iris-joined{border-top-right-radius:0;border-bottom-right-radius:0;vertical-align:top;margin-right:0}
body input.iris-joined.iris-w-s,body select.iris-joined.iris-w-s{width:142px!important}
body input.iris-joined.iris-w-m,body select.iris-joined.iris-w-m{width:282px!important}
body input.iris-joined.iris-w-l,body select.iris-joined.iris-w-l{width:602px!important}
body input[type=text],body select:not([multiple]):not([size]){vertical-align:top}
body input[type=radio]+label,body input[type=checkbox]+label{margin-right:16px}
/* date edit: 180 x 40, the calendar button keeps its 38 px, the format hint is small and muted */
body table.dxeButtonEdit.iris-date{width:180px!important;table-layout:fixed;border-spacing:0}
body table.dxeButtonEdit td.dxic{width:auto!important;overflow:hidden}
body table.dxeButtonEdit td.dxeButton{width:38px!important;min-width:38px;padding:0}
body table.dxeButtonEdit input.dxeEditArea{width:100%!important;min-width:0;box-sizing:border-box;height:38px;line-height:38px;padding:0 8px 0 12px!important}
body td table:not([class]),body td table[style*="padding"]{border-spacing:0}
body table:has(> tbody > tr > td > table.dxeButtonEdit){border-spacing:0!important;border-collapse:separate!important;width:auto!important}
body table:has(> tbody > tr > td > table.dxeButtonEdit) > tbody > tr > td:not(.iris-fmt):not(.iris-to){padding:0!important;height:auto!important;vertical-align:top}
body table:has(> tbody > tr > td > table.dxeButtonEdit) > tbody > tr > td.iris-fmt{padding:0 0 0 8px!important;vertical-align:top;line-height:40px!important}
body table.dxeButtonEdit.dxeDisabled,body table.dxeButtonEdit.dxeDisabled *{cursor:not-allowed!important}
body table.dxeButtonEdit.dxeDisabled td.dxeButton{background-color:transparent!important;opacity:.5}
td.iris-fmt{font:400 12px/40px var(--iss-font)!important;color:#6b6b6b!important;padding-left:8px!important;white-space:nowrap}
td.iris-to{font-size:0!important;padding:0 8px!important;white-space:nowrap;vertical-align:top;line-height:40px}
td.iris-to::before{content:'to';display:inline-block;vertical-align:top;white-space:nowrap;font:400 13px/40px var(--iss-font);color:#6b6b6b}
/* buttons size to their words */
body .iris-btn{width:auto!important;min-width:0!important;white-space:nowrap}
/* lookups: joined to the field, or a standalone round button */
.iris-lookup{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;box-sizing:border-box;padding:0;border:1px solid var(--field-border);border-radius:50%;background:#fff;color:var(--iss-maroon);cursor:pointer;vertical-align:top;margin:0 0 0 8px}
.iris-lookup:hover{background:var(--tint-maroon)}
.iris-lookup svg{width:18px;height:18px}
.iris-lookup.iris-join{width:38px;height:40px;margin:0;border-left:0;border-radius:0 8px 8px 0}
/* find rows: select as prefix of its field, two boxes joined by "and", then Search */
body td.iris-search-cell{display:flex;flex-wrap:wrap;align-items:center;column-gap:0;row-gap:8px;padding:4px 0!important;font:400 13px/20px var(--iss-font);color:#6b6b6b;height:auto!important}
body td.iris-search-cell.iris-search-cell{padding:4px 0!important}
body td.iris-search-cell>br{display:none}
body td.iris-search-cell>select.iris-sf-sel{order:var(--o);border-radius:8px 0 0 8px;border-right:0;max-width:200px;width:auto!important}
body td.iris-search-cell>input.iris-search-field{order:calc(var(--o) + 1);width:320px!important;min-width:0;margin-right:12px}
body td.iris-search-cell>select.iris-sf-sel+input.iris-search-field,body td.iris-search-cell>input.iris-search-field.iris-has-sel{border-radius:0 8px 8px 0}
body td.iris-search-cell>select.iris-sf-sel.iris-sf-2{margin-left:12px}
body td.iris-search-cell.iris-two>input.iris-search-field{width:260px!important}
.main-header input[type=text],.main-header input[type=search],header input[type=text]{height:36px}
body td.iris-search-cell>.iris-search-btn{order:9}
/* record header, pop-up, page grid */
body.iris-popup{margin:0!important;padding:24px!important;box-sizing:border-box}
body.iris-popup .iris-head{margin-top:0}
/* D131: a pop-up has no AIMS top bar, so the sticky header stays at 0 at every width (the 52 px offset for the mobile bar dropped it over the buttons below) */
body.iris-popup .iris-head.iris-rec{top:0}
body.iris-popup table.clsTableSearchDefault{width:100%}
body.iris-has-nav td.legacy-grid-mobile-host{padding:0 24px 32px 6px}
body td.clsFormHeaderTable.iris-titlebar{background:transparent!important;color:var(--iss-maroon)!important;font:600 24px/1.2 var(--iss-font)!important;padding:12px 0 8px!important;text-align:left}
body td.iris-titlebar *{color:inherit!important}
@media (max-width:700px){
body ${LAB}{display:block;width:100%!important;max-width:none;min-width:0;padding:12px 0 4px!important}
body ${LAB}+td:not([class*="Label"]){display:block;width:100%!important;padding:0 0 4px!important}
body tr:has(> ${LAB}){display:block}
body input.iris-w-s,body input.iris-w-m,body input.iris-w-l,body select.iris-w-s,body select.iris-w-m,body select.iris-w-l,body textarea.iris-w-l{width:100%!important;max-width:100%}
body input.iris-joined.iris-w-s,body input.iris-joined.iris-w-m,body input.iris-joined.iris-w-l{width:calc(100% - 38px)!important}
}`;
  document.head.append(h('style', { id: 'iris-skin-r5', text: R5_CSS }));
  document.head.append(h('style', { id: 'iris-skin-r6', text: `/* ===== Release 6 (D95): application record: frozen overview, joined section cards, Records panel ===== */
.iris-ov{position:sticky;top:var(--iris-top,0px);z-index:30;box-sizing:border-box;width:100%;background:#fff;padding:8px 24px;border-bottom:1px solid var(--border-subtle);border-radius:0 0 12px 12px;box-shadow:0 2px 8px rgba(35,55,70,.06);font-family:var(--iss-font)}
.iris-ov1{display:flex;align-items:center;gap:12px;flex-wrap:wrap;min-height:28px}
.iris-ov h1{font-size:20px;line-height:28px;font-weight:600;margin:0;color:var(--iss-maroon);letter-spacing:0}
.iris-ov-step{margin-left:auto;font-size:13px;font-weight:600;color:var(--iss-navy)}
.iris-ov2{display:flex;flex-wrap:nowrap;list-style:none;margin:0;padding:0;font-size:13px;line-height:20px;color:var(--iss-navy)}
.iris-ov2>li:empty{display:none}
.iris-ov2>li{white-space:nowrap;flex:none}
.iris-ov2>li.iris-shr{flex:0 1 auto;min-width:8ch;overflow:hidden;text-overflow:ellipsis}
.iris-ov2>li+li::before{content:'·';display:inline-block;width:16px;text-align:center;color:var(--text-muted)}
.iris-nset{font-style:italic;color:var(--text-muted)}
.iris-ov-folder.iris-link{padding:0;font-size:13px}
:root:has(.iris-pf){--iss-inv-open:none}
.iris-unsaved{color:var(--iss-charcoal);background:var(--tint-orange);border-radius:8px;padding:6px 10px;font-size:13px}
body .iris-btn.iris-ar-full{width:100%!important}
.iris-tofill{background:var(--tint-orange);color:#7a3d00;border-radius:999px;padding:2px 10px;font-weight:700}
.iris-done-t{color:#2e6b3a}
.iris-none{color:var(--text-muted);font-weight:500}
.iris-bar,.iris-ar-more{display:none}
/* joined cards: each run of AIMS's sibling elements reads as one card; nothing is moved */
body.iris-apprec .iris-cd{box-sizing:border-box!important;width:100%!important;max-width:1200px!important;margin:0!important;background:#fff;border:0 solid var(--border-subtle);border-left-width:1px;border-right-width:1px;padding-left:24px!important;padding-right:24px!important}
body.iris-apprec table.iris-cd{border-collapse:separate!important;border-spacing:0}
body.iris-apprec .iris-cd-first{border-top-width:1px;border-radius:8px 8px 0 0;padding-top:24px!important}
body.iris-apprec .iris-cd-last{border-bottom-width:1px;border-radius:0 0 8px 8px;padding-bottom:24px!important;margin-bottom:24px!important}
body.iris-apprec .iris-cd-first.iris-cd-last{border-radius:8px}
body.iris-apprec :is(.iris-cd,.iris-tab-card) td.clsFormSubHeader{font:600 18px/24px var(--iss-font)!important;color:var(--iss-navy)!important;background:transparent!important;border:0!important;padding:0 0 12px!important}
body.iris-apprec .iris-run-h{display:flex;flex-direction:row-reverse;justify-content:space-between;align-items:baseline;font:600 18px/24px var(--iss-font);color:var(--iss-navy);padding-bottom:12px!important}
body.iris-apprec .iris-card-st{float:right;font-size:13px;line-height:24px;font-weight:600}
body.iris-apprec .iris-card-st.iris-tofill{margin-right:-10px}
body.iris-apprec .iris-run-h .iris-card-st{float:none}
body.iris-apprec .iris-tab-card{box-sizing:border-box;width:100%;max-width:1200px;background:#fff;border:1px solid var(--border-subtle);border-radius:8px;padding:24px;margin:0 0 24px}
body.iris-apprec .iris-tab-card table.clsTableDefault{margin:0}
body.iris-apprec .iris-tab-card td.clsFormSubHeader{border-top:1px solid var(--border-subtle)!important;padding:24px 0 12px!important}
body.iris-apprec .iris-tab-card [id*="_ASPxPageTabMain_C"]>table:first-child tr:first-child td.clsFormSubHeader{border-top:0!important;padding-top:0!important}
body.iris-apprec .iris-blk-h{display:block!important;font:600 18px/24px var(--iss-font);color:var(--iss-navy);padding:0 0 12px}
/* label and field share one centre line, one left edge, 48 px rows */
body.iris-apprec :is(.iris-cd,.iris-tab-card) td[class*="clsForm"][class*="Label"]:not([colspan]){vertical-align:middle;padding:4px 0!important;height:48px}
body.iris-apprec :is(.iris-cd,.iris-tab-card) td[class*="clsForm"][class*="Label"]+td:not([class*="Label"]){vertical-align:middle;padding:4px 0 4px 16px!important}
body.iris-apprec :is(.iris-cd,.iris-tab-card) tr:has(textarea)>td{vertical-align:top}
body.iris-apprec :is(.iris-cd,.iris-tab-card) tr:has(textarea)>td[class*="Label"]{padding-top:14px!important}
body.iris-apprec :is(.iris-cd,.iris-tab-card) tr:has(td[class*="Label"]+td br)>td[class*="Label"]:not([colspan]){vertical-align:top;padding-top:14px!important}
body.iris-apprec :is(.iris-cd,.iris-tab-card) tr:has(td[class*="Label"]+td br)>td[class*="Label"]+td{vertical-align:top;padding-top:4px!important}
body.iris-apprec :is(.iris-cd,.iris-tab-card) td[class*="Label"]+td>table{display:inline-table;vertical-align:middle}
body.iris-apprec :is(.iris-cd,.iris-tab-card) td[class*="Label"]+td input[type=checkbox],body.iris-apprec :is(.iris-cd,.iris-tab-card) td[class*="Label"]+td input[type=checkbox]+label{vertical-align:middle}
body.iris-apprec :is(input,select).iris-w-l{width:min(640px,100%)!important}
body.iris-apprec textarea.iris-w-l,body.iris-apprec textarea.iris-w-m,body.iris-apprec textarea.iris-w-s{width:min(640px,100%)!important}
body input.iris-fill,body select.iris-fill,body textarea.iris-fill,body table.dxeButtonEdit.iris-fill,body td.iris-fill{border-color:var(--iss-orange-text)!important;background-color:var(--tint-orange)!important}
body td.iris-fill{border:1px solid var(--iss-orange-text)!important;border-radius:8px}
/* dialogs and the narrow bar */
.iris-dlg{border:0;border-radius:16px;padding:24px;max-width:min(480px,92vw);font-family:var(--iss-font);color:var(--iss-charcoal)}
.iris-dlg::backdrop{background:rgba(38,38,38,.45)}
.iris-dlg h2{font-size:20px;line-height:1.25;color:var(--iss-maroon);margin:0 0 12px}
.iris-dlg p{font-size:14px;line-height:1.5;margin:4px 0}
.iris-dlg ul{margin:4px 0 4px 20px;padding:0;font-size:14px}
.iris-dlg-btns{justify-content:flex-end}
.iris-sheet-l{width:min(420px,92vw);max-height:80vh;overflow:auto}
/* D97: one treatment for every Records tab pane. The card is the only frame; panes and their inner cells are blocks so grids fill them */
body.iris-apprec .iris-tab-card [id$="_ASPxPageTabMain_CC"]{border:0!important;padding:0!important;margin:0!important;float:none!important;width:100%!important}
body.iris-apprec .iris-tab-card .iris-pane:not([style*="display:none"]):not([style*="display: none"]){width:100%!important;box-sizing:border-box;padding-top:0}
body.iris-apprec .iris-tab-card ul.dxtc-strip,body.iris-apprec .iris-tab-card [id$="_ASPxPageTabMain_TC"]{margin-bottom:13px!important}
body.iris-apprec .iris-tab-card .iris-pane>div:not([style*="display:none"]):not([style*="display: none"]){display:block!important;width:100%;max-width:100%;box-sizing:border-box;min-width:0}
body.iris-apprec .iris-tab-card .iris-pane>div>br:first-child{display:none}
body.iris-apprec .iris-tab-card .iris-pane .dxgvControl td{overflow-wrap:normal;word-break:normal}
@media (min-width:701px){body.iris-apprec .iris-tab-card .iris-btn{height:32px;padding:0 14px;font:600 13px/1 var(--iss-font)}}
body.iris-apprec .iris-tab-card .iris-print-only{margin-left:16px}
body.iris-apprec .iris-tab-card .iris-rt-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 8px}
body.iris-apprec .iris-tab-card .iris-rt-bar.iris-rt-inline{display:inline-flex;vertical-align:middle;margin:0 16px 8px 0}
body.iris-apprec .iris-tab-card .iris-pane .iris-toolbar{border:0;border-radius:0;background:transparent;padding:0;margin:0 0 8px}
body.iris-apprec .iris-tab-card .iris-pane .iris-toolbar+.dxgvControl{border-radius:0}
body.iris-apprec .iris-tab-card .iris-pane td.clsFormHeaderTable,body.iris-apprec .iris-tab-card .iris-pane td.iris-subhead,body.iris-apprec .iris-tab-card .iris-pane td.clsFormSubHeader{font:600 18px/24px var(--iss-font)!important;color:var(--iss-navy)!important;padding:24px 0 12px!important}
body.iris-apprec .iris-tab-card .iris-pane td.iris-first-h{padding-top:0!important;border-top:0!important}
body.iris-apprec .iris-tab-card .iris-pane .iris-empty-c.iris-none{padding:12px 0;text-align:left;font:400 14px/20px var(--iss-font);color:var(--text-muted)}
body.iris-apprec .iris-tab-card .iris-note{color:var(--text-muted)!important;font:400 13px/1.4 var(--iss-font)!important}
body.iris-apprec-narrow td.legacy-grid-mobile-host{grid-template-columns:minmax(0,1fr);padding-bottom:120px}
body.iris-apprec-narrow .iris-rp{display:none}
body.iris-apprec-narrow .iris-ov2>li+li::before{content:none}
body.iris-apprec-narrow .iris-ov2{gap:0 20px;flex-wrap:wrap}
body.iris-apprec-narrow .iris-ov2>li.iris-shr{flex:none;overflow:visible;white-space:normal}
body.iris-apprec-narrow .iris-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;position:fixed;left:0;right:0;bottom:0;z-index:40;box-sizing:border-box;background:#fff;border-top:1px solid var(--border-subtle);padding:12px 16px;box-shadow:0 -4px 16px rgba(35,55,70,.08);font-family:var(--iss-font)}
.iris-bar-count{font-size:13px;font-weight:600;color:var(--iss-navy);margin-right:auto}
.iris-bar .iris-unsaved{flex-basis:100%}
.iris-ar-more{position:fixed;inset:auto 16px 72px auto;margin:0;padding:8px;border:1px solid var(--border-subtle);border-radius:12px;background:#fff;flex-direction:column;gap:8px}
.iris-ar-more:popover-open{display:flex}
/* field borders reach 3:1 against white (WCAG 1.4.11) on every AIMS page */
:root{--field-border:#8a7d84}
body.iris-apprec :is(.iris-cd,.iris-tab-card) td[class*="Label"]:not([colspan]){width:240px!important;min-width:240px;max-width:240px}
body.iris-apprec .iris-ar-hidebar{display:none!important}
@media (min-width:1100px){body.iris-apprec-narrow.iris-has-nav .iris-bar{left:278px}}
/* AIMS fixes the table-cell height, which ends the sticky overview and panel after one screen: let the wrapper tables grow with the grid */
body.iris-apprec table:has(>tbody>tr>td.legacy-grid-mobile-host),body.iris-apprec table:has(>tbody>tr>td.legacy-grid-mobile-host)>tbody,body.iris-apprec table:has(>tbody>tr>td.legacy-grid-mobile-host)>tbody>tr{display:block!important;height:auto!important}
body.iris-apprec td.legacy-grid-mobile-host{height:auto!important}
/* the end-of-page space belongs to the form column, so the sticky panel keeps its place to the very end */
body.iris-apprec:not(.iris-apprec-narrow) td.legacy-grid-mobile-host{padding-bottom:0}
body.iris-apprec:not(.iris-apprec-narrow) .iris-ar-up{margin-bottom:120px}
body.iris-apprec td.iris-hashcell{font-size:0!important;line-height:0}
body.iris-apprec td.iris-hashcell input{font-size:14px;line-height:normal}
body.iris-apprec .iris-cd td>input[type=text]:has(+br),body.iris-apprec .iris-tab-card td>input[type=text]:has(+br){margin-bottom:8px}
body.iris-apprec :is(.iris-cd,.iris-tab-card) tr:has(textarea)>td[class*="Label"]:not([colspan]){vertical-align:top;padding-top:14px!important}
body.iris-apprec :is(.iris-cd,.iris-tab-card) tr:has(textarea)>td[class*="Label"]+td{vertical-align:top}
` }));

  document.head.append(h('style', { id: 'iris-skin-r7', text: `/* ===== Release 7 (D96): application record: stage track on top, profile panel left, next-stage panel right ===== */
body.iris-apprec{--pw:288px;--rw:340px;--trk:65px}
body.iris-apprec-tight{--pw:260px;--rw:320px}
body.iris-apprec td.legacy-grid-mobile-host{display:grid;grid-template-columns:var(--pw) minmax(0,1200px) var(--rw);column-gap:32px;row-gap:12px;justify-content:start;align-items:start;padding-bottom:0}
body.iris-apprec td.legacy-grid-mobile-host>.iris-ov{display:none}
body.iris-apprec td.legacy-grid-mobile-host>.iris-trk{grid-column:1/-1;grid-row:1}
body.iris-apprec td.legacy-grid-mobile-host>.iris-pf{grid-column:1;grid-row:2}
body.iris-apprec td.legacy-grid-mobile-host>.iris-ar-up{grid-column:2;grid-row:2;min-width:0}
body.iris-apprec td.legacy-grid-mobile-host>.iris-rp{grid-column:3;grid-row:2}
.iris-trk{position:sticky;top:var(--iris-top,0px);z-index:30;box-sizing:border-box;height:var(--trk);display:grid;grid-template-columns:var(--pw) minmax(0,1200px) var(--rw);column-gap:32px;align-items:center;background:#fff;border-bottom:1px solid var(--border-subtle);border-radius:0 0 12px 12px;box-shadow:0 2px 8px rgba(35,55,70,.06);font-family:var(--iss-font);color:var(--iss-navy)}
.iris-trk p{margin:0}
.iris-trk-a{padding-left:16px;min-width:0}
.iris-trk-step{font:700 13px/18px var(--iss-font)}
.iris-trk-days{font:500 12px/16px var(--iss-font);color:var(--text-muted)}
.iris-trk-days.iris-bad{color:var(--iss-orange-text);font-weight:700}
.iris-trk-steps{list-style:none;margin:0;padding:0;display:flex;align-items:flex-start;min-width:0}
.iris-trk-steps>li{flex:1 1 0;min-width:0;position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;text-align:center}
.iris-trk-steps>li+li::before{content:'';position:absolute;top:10px;right:50%;width:100%;border-top:2px dashed #8a7d84}
.iris-trk-steps>li.iris-done::before,.iris-trk-steps>li.iris-now::before{border-top:2px solid var(--iss-navy)}
.iris-trk-dot{position:relative;z-index:1;box-sizing:border-box;width:22px;height:22px;border-radius:50%;background:#fff;border:2px solid #8a7d84;color:#5b5258;font:700 11px/18px var(--iss-font);text-align:center}
.iris-done .iris-trk-dot{background:var(--iss-navy);border-color:var(--iss-navy);color:#fff}
.iris-now .iris-trk-dot{border:3px solid var(--iss-navy);color:var(--iss-navy);line-height:16px;box-shadow:0 0 0 4px var(--tint-navy)}
.iris-now.iris-bad .iris-trk-dot{border-color:var(--iss-orange-text);color:var(--iss-orange-text)}
.iris-trk-l{font:600 12px/16px var(--iss-font);color:#5b5258;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.iris-done .iris-trk-l{color:var(--iss-navy)}
.iris-now .iris-trk-l{background:var(--iss-navy);color:#fff;border-radius:999px;padding:0 8px}
.iris-now.iris-bad .iris-trk-l{background:var(--iss-orange-text)}
.iris-trk-next{padding-right:16px;font:600 13px/18px var(--iss-font);color:var(--iss-navy)}
.iris-pf{position:sticky;top:calc(var(--iris-top,0px) + var(--trk) + 12px);box-sizing:border-box;width:var(--pw);max-height:calc(100vh - var(--iris-top,0px) - var(--trk) - 24px);display:flex;flex-direction:column;background:#eef1f4;border:1px solid var(--border-subtle);border-radius:12px;z-index:20;overflow:hidden;font-family:var(--iss-font);color:var(--iss-charcoal)}
.iris-pf-head{flex:none;display:flex;gap:12px;align-items:center;background:var(--iss-navy);color:#fff;padding:14px 16px}
.iris-pf-av{flex:none;width:44px;height:44px;border-radius:12px;background:rgba(255,255,255,.16);color:#fff;font:700 16px/44px var(--iss-font);text-align:center}
.iris-pf-id{min-width:0}
.iris-pf-name{margin:0;font:700 15px/20px var(--iss-font);color:#fff;overflow-wrap:anywhere}
.iris-pf-chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
.iris-pf-chip{display:inline-block;border-radius:999px;padding:1px 10px;font:600 12px/20px var(--iss-font);background:var(--tint-orange);color:#7a3d00}
.iris-pf-chip.iris-pf-st-a{background:#e3f1e6;color:#1f5a2c}
.iris-pf-chip.iris-pf-st-r{background:#f6e3e3;color:#7a1f1f}
.iris-pf-chip.iris-pf-cond{background:#fff;color:var(--iss-navy)}
.iris-pf-body{flex:1 1 auto;min-height:0;overflow:auto;padding:14px 16px}
.iris-pf-facts{display:grid;grid-template-columns:84px minmax(0,1fr);gap:8px;margin:0}
.iris-pf-facts dt{margin:0;font:500 12px/18px var(--iss-font);color:var(--text-muted)}
.iris-pf-facts dd{margin:0;min-width:0;font:600 13px/18px var(--iss-font);color:var(--iss-navy);overflow-wrap:anywhere}
.iris-pf-sub{display:block;font:500 12px/16px var(--iss-font);color:var(--text-muted)}
.iris-pf-ns{color:var(--iss-orange-text);font-style:italic;font-weight:600}
.iris-pf-none{color:var(--text-muted);font-weight:500}
.iris-pf-folder.iris-link{padding:0;font-size:13px;color:var(--iss-navy)}
.iris-apprec td button.iris-arcnotes.iris-link,button.iris-arcnotes.iris-link{padding:0;margin:0 0 0 12px;border:0;border-radius:0;background:none;box-shadow:none;display:inline-flex;align-items:center;height:40px;min-height:0;min-width:0;width:auto;color:var(--iss-maroon);text-decoration:underline;font:600 13px/20px var(--iss-font);vertical-align:top;white-space:nowrap}
.iris-pf-h3{margin:16px 0 6px;font:700 12px/16px var(--iss-font);letter-spacing:.04em;color:var(--iss-navy)}
.iris-toc{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}
.iris-toc-i{display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;min-height:34px;box-sizing:border-box;padding:4px 10px;border:0;border-radius:8px;background:transparent;font:600 13px var(--iss-font);color:var(--iss-navy);cursor:pointer;text-align:left}
.iris-toc-i:hover{background:rgba(35,55,70,.08)}
.iris-toc-i[aria-current=location]{background:var(--iss-navy);color:#fff}
.iris-toc-c{flex:none;min-width:20px;text-align:center;border-radius:999px;padding:0 7px;font:700 12px/20px var(--iss-font);background:var(--tint-orange);color:#7a3d00}
.iris-toc-i[aria-current=location] .iris-toc-c{background:#fff;color:var(--iss-navy)}
.iris-pf-go.iris-link{margin-top:10px;padding:0;font-size:13px;color:var(--iss-navy)}
.iris-pf-foot{flex:none;padding:12px 16px 14px;border-top:1px solid var(--border-strong);background:#eef1f4}
.iris-pf-fh{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:8px}
.iris-pf-foot h3{margin:0;font:700 13px/18px var(--iss-font);color:var(--iss-navy)}
.iris-pf-un{font:700 12px/16px var(--iss-font);color:var(--iss-orange-text)}
.iris-pf-r1{display:flex;gap:8px;align-items:center}
.iris-pf-r1 .iris-btn:first-child{flex:1 1 0}
.iris-pf-r2{display:flex;flex-wrap:wrap;gap:2px;margin-top:6px}
.iris-pf .iris-btn{height:36px;padding:0 14px;font-size:13px}
.iris-pf .iris-btn.iris-quiet{height:32px;padding:0 8px}
.iris-rp{position:sticky;top:calc(var(--iris-top,0px) + var(--trk) + 12px);box-sizing:border-box;width:var(--rw);max-height:calc(100vh - var(--iris-top,0px) - var(--trk) - 24px);display:flex;flex-direction:column;background:#fff;border:1px solid var(--border-subtle);border-radius:12px;z-index:20;overflow:hidden;font-family:var(--iss-font);color:var(--iss-charcoal)}
.iris-rp.iris-rp-two{background:none;border:0;border-radius:0;gap:16px}
/* the application's two cards scroll together in a short window; the student's list scrolls inside its card */
.iris-rp-two:not(.iris-stu-rp){overflow-y:auto;scrollbar-width:thin}
.iris-rp-two:not(.iris-stu-rp)>.iris-rp-card{flex:none}
.iris-rp-card{flex:0 1 auto;min-height:0;display:flex;flex-direction:column;box-sizing:border-box;background:#fff;border:1px solid var(--border-subtle);border-radius:12px;overflow:hidden}
.iris-rp-card.iris-fin{flex:none;padding:16px 20px}
.iris-fin h3{margin:8px 0 4px;font:700 12px/16px var(--iss-font);letter-spacing:.04em;text-transform:uppercase;color:var(--text-muted)}
.iris-fin .iris-btn{margin:8px 0 0}
.iris-rp-top{flex:none;padding:16px 20px 8px}
.iris-rp-h{margin:0 0 4px;font:700 18px/24px var(--iss-font);color:var(--iss-navy)}
.iris-rp-h:focus-visible{outline:2px solid var(--iss-navy);outline-offset:2px}
.iris-rp p{margin:4px 0;font-size:13px;line-height:1.5}
.iris-rp-count.iris-ar-has{color:var(--iss-orange-text);font-weight:700}
.iris-rp-list{flex:1 1 auto;min-height:0;overflow:auto;list-style:none;margin:0;padding:0 12px 8px}
.iris-ef{display:flex;flex-direction:column;align-items:flex-start;width:100%;box-sizing:border-box;padding:5px 8px;border:0;border-radius:8px;background:transparent;font-family:var(--iss-font);text-align:left;cursor:pointer;color:var(--iss-navy)}
.iris-ef:hover{background:var(--tint-navy)}
.iris-ef-n{font:600 13px/18px var(--iss-font)}
.iris-ef-n::after{content:' \\2192'}
.iris-ef-s{font:500 12px/16px var(--iss-font);color:var(--text-muted)}
.iris-ef-more{font:600 13px/18px var(--iss-font);color:var(--iss-navy);text-decoration:underline}
.iris-rp-foot{flex:none;padding:12px 20px 16px;border-top:1px solid var(--border-subtle)}
.iris-ci{flex:none;padding:12px 20px 14px;border-top:1px solid var(--border-subtle)}
.iris-ci h3{margin:0 0 2px;font:700 14px/20px var(--iss-font);color:var(--iss-navy)}
.iris-ci .iris-btn{margin:8px 0 0}
.iris-ci .iris-link{margin-left:0;padding-left:0}
.iris-ci-reb{margin:6px 0 0;font-size:14px;line-height:20px}.iris-ci-reb-l{font-weight:600}.iris-ci .iris-ci-reb-btn{margin:0 0 0 8px;padding:0;display:inline}
.iris-dlg.iris-reb-dlg{width:min(880px,calc(100vw - 32px));max-width:none;max-height:calc(100vh - 32px);padding:0;overflow:hidden;background:#fff;box-sizing:border-box;font:400 14px/20px var(--iss-font);text-align:left}
.iris-dlg.iris-reb-dlg[open]{display:grid;grid-template:auto minmax(0,1fr) auto/minmax(0,1fr) 360px}
.iris-reb-dlg *{box-sizing:border-box;min-width:0}.iris-reb-dlg [hidden]{display:none!important}
.iris-reb-head{grid-column:1/-1;padding:18px 24px 14px;border-bottom:1px solid var(--border-subtle,#e9e2e5)}.iris-reb-dlg .iris-reb-head h2{margin:0;font-family:inherit;font-size:20px;line-height:26px}
.iris-reb-body{display:contents}
.iris-reb-q{overflow:auto;padding:18px 24px}
.iris-reb-a{overflow:auto;padding:18px 24px;background:#faf7f5;border-left:1px solid var(--border-subtle,#e9e2e5)}
.iris-reb-q fieldset{border:0;margin:0 0 20px;padding:0}.iris-reb-q fieldset:last-of-type{margin-bottom:0}
.iris-reb-dlg legend,.iris-reb-dlg .iris-reb-lab,.iris-reb-dlg h3{display:block;float:none;width:auto;margin:0 0 6px;padding:0;font:600 15px/22px var(--iss-font);color:var(--iss-navy);text-align:left}
.iris-reb-dlg select,.iris-reb-dlg input[type=text]{width:100%;height:40px;margin:0;padding:0 12px;border:1px solid var(--field-border,#8a7d84);border-radius:8px;background-color:#fff;color:var(--iss-charcoal);font:400 14px/20px var(--iss-font);text-indent:0}
.iris-reb-dlg select.iris-reb-cat{font-weight:600}
.iris-reb-dlg input[type=radio],.iris-reb-dlg input[type=checkbox]{width:16px;height:16px;margin:0;flex:none;accent-color:var(--iss-maroon)}
.iris-reb-dlg .iris-reb-why{margin:6px 0 0;font-size:13px;color:var(--text-muted,#6b6b6b)}
.iris-reb-dlg .iris-reb-und{margin:6px 0 0;font-size:13px}.iris-reb-dlg .iris-reb-und .iris-link{padding:0;font-size:13px}
.iris-reb-dlg .iris-reb-tog,.iris-reb-dlg .iris-reb-back{display:inline-block;margin:6px 0 0;padding:4px 0}
.iris-reb-fees{margin-top:6px}.iris-reb-fee{display:grid;grid-template-columns:minmax(0,1fr) 176px;gap:12px;align-items:center;padding:3px 0}.iris-reb-dlg .iris-reb-fee select{height:34px;padding:0 8px}
.iris-reb-opts{display:grid;grid-template-columns:1fr 1fr;gap:2px 16px}.iris-reb-opts.iris-reb-three{grid-template-columns:auto auto auto;justify-content:space-between}
.iris-reb-dlg label.iris-reb-opt{display:flex;gap:8px;align-items:center;min-height:28px;margin:0;cursor:pointer;font:400 14px/20px var(--iss-font);text-align:left}
.iris-reb-pair{display:grid;grid-template-columns:1fr 1fr;gap:10px 12px;margin-top:8px;align-items:end}
.iris-reb-dlg label.iris-reb-field{display:grid;gap:3px;margin:0;font:500 13px/18px var(--iss-font);color:var(--iss-navy);text-align:left}
.iris-reb-dlg .iris-reb-err{margin:6px 0 0;font-size:13px;color:#a4262c;font-weight:600}.iris-reb-dlg [aria-invalid=true]{border-color:#a4262c;outline:1px solid #a4262c}
.iris-reb-a dl{margin:0;padding:0}.iris-reb-row{display:grid;grid-template-columns:148px minmax(0,1fr);gap:12px;padding:7px 0;border-bottom:1px solid var(--border-subtle,#e9e2e5);overflow-wrap:anywhere}
.iris-reb-row dt{margin:0;padding:0;font:400 14px/20px var(--iss-font);color:var(--iss-charcoal);text-align:left}.iris-reb-row dd{margin:0;padding:0;font:600 14px/20px var(--iss-font);color:var(--iss-navy)}
.iris-reb-row dd span{display:block;font:400 13px/20px var(--iss-font);color:var(--text-muted,#6b6b6b)}
.iris-reb-row.iris-reb-no dt,.iris-reb-row.iris-reb-no dd{color:var(--text-muted,#6b6b6b);font-weight:400}
.iris-reb-kept{margin:0 0 6px;padding:0 0 10px;border-bottom:1px solid var(--border-subtle,#e9e2e5);overflow-wrap:anywhere}.iris-reb-dlg .iris-reb-kept p{margin:2px 0}
.iris-reb-dlg .iris-reb-note{margin:12px 0 0;font-size:13px;color:var(--text-muted,#6b6b6b)}.iris-reb-dlg .iris-reb-warn{font-size:13px;color:#7a3e00}
.iris-reb-foot,.iris-reb-ask{grid-column:1/-1;grid-row:3;margin:0;padding:12px 24px;border-top:1px solid var(--border-subtle,#e9e2e5)}
.iris-reb-dlg .iris-reb-foot>p,.iris-reb-dlg .iris-reb-ask>p{flex:1;margin:0;font-size:13px;color:var(--text-muted,#6b6b6b)}.iris-reb-dlg .iris-reb-ask>p{color:var(--iss-charcoal);font-weight:600;font-size:14px}
.iris-reb-dlg .iris-reb-foot .iris-btn,.iris-reb-dlg .iris-reb-ask .iris-btn{height:40px;margin:0}
.iris-reb-dlg :focus-visible{outline:2px solid var(--iss-navy);outline-offset:2px}
@media (max-width:760px){.iris-dlg.iris-reb-dlg[open]{grid-template:auto minmax(0,1fr) auto/minmax(0,1fr)}.iris-reb-body{display:block;overflow:auto}.iris-reb-q,.iris-reb-a{overflow:visible}.iris-reb-a{border-left:0;border-top:1px solid var(--border-subtle,#e9e2e5)}.iris-reb-dlg .iris-reb-foot>p,.iris-reb-dlg .iris-reb-ask>p{flex-basis:100%}}
@media (max-width:420px){.iris-reb-opts,.iris-reb-opts.iris-reb-three,.iris-reb-pair{grid-template-columns:1fr;justify-content:stretch}.iris-reb-q,.iris-reb-a,.iris-reb-head,.iris-reb-foot,.iris-reb-ask{padding-left:16px;padding-right:16px}.iris-reb-fee{grid-template-columns:minmax(0,1fr) 150px}.iris-reb-row{grid-template-columns:124px minmax(0,1fr)}}
.iris-rp-foot .iris-unsaved{margin:0 0 10px}
.iris-rp .iris-btn{height:40px}
.iris-neu{background:#fff;color:var(--iss-navy);border-color:var(--field-border,#8a7d84)}
.iris-btn.iris-neu:hover:not([disabled]){background:var(--tint-navy)}
.iris-navy{background:var(--iss-navy);color:#fff;border-color:var(--iss-navy)}
.iris-btn.iris-navy:hover:not([disabled]){background:#1a2b37}
.iris-quiet{background:transparent;color:var(--iss-navy);border-color:transparent}
.iris-btn.iris-quiet:hover:not([disabled]){background:var(--tint-navy);text-decoration:underline}
.iris-dlg .iris-btn.iris-neu{border-color:var(--field-border,#8a7d84)}
/* maroon means decide (D96): AIMS's own buttons in the form are neutral */
body.iris-apprec .iris-ar-up .iris-btn,body.iris-apprec .iris-tab-card .iris-btn{background:#fff!important;color:var(--iss-navy)!important;border-color:var(--field-border,#8a7d84)!important}
body.iris-apprec .iris-ar-up .iris-btn:hover:not([disabled]),body.iris-apprec .iris-tab-card .iris-btn:hover:not([disabled]){background:var(--tint-navy)!important}
/* the Records card never outgrows the form column: its tab strip wraps (DevExpress draws it as a table on one line) */
body.iris-apprec .iris-tab-card{display:block!important;width:100%!important;max-width:1200px!important;min-width:0!important}
body.iris-apprec .iris-tab-card [id$="_ASPxPageTabMain_TC"],body.iris-apprec .iris-tab-card ul.dxtc-strip{display:flex!important;flex-wrap:wrap!important;white-space:normal!important;float:none!important;width:auto!important;max-width:100%}
body.iris-apprec .iris-tab-card [id$="_ASPxPageTabMain_TC"]>li:not([style*="none"]),body.iris-apprec .iris-tab-card ul.dxtc-strip>li:not([style*="none"]){display:inline-flex!important;align-items:center;gap:6px;float:none!important;width:auto!important;min-width:0}
body.iris-apprec .iris-tab-card [id$="_ASPxPageTabMain_CC"]{max-width:100%;min-width:0}
.iris-tab-n{display:inline-block;min-width:18px;border-radius:999px;padding:0 6px;font:700 11px/18px var(--iss-font);text-align:center;background:var(--tint-orange);color:#7a3d00}
body.iris-apprec .iris-run-h{flex-direction:row}
body.iris-apprec .iris-pane{max-width:100%;overflow-x:auto}
/* AIMS lays a tab pane out as display:table, which turns the Course heading into a side column; shown panes are blocks (hidden ones keep AIMS's inline display:none) */
body.iris-apprec .iris-pane:not([style*="display:none"]):not([style*="display: none"]){display:block!important}
body.iris-apprec-narrow td.legacy-grid-mobile-host{grid-template-columns:minmax(0,1fr);row-gap:0;padding-bottom:120px}
body.iris-apprec-narrow td.legacy-grid-mobile-host>.iris-ov{display:block;grid-column:1;grid-row:1}
body.iris-apprec-narrow td.legacy-grid-mobile-host>.iris-ar-up{grid-column:1;grid-row:2}
body.iris-apprec-narrow .iris-trk,body.iris-apprec-narrow .iris-pf,body.iris-apprec-narrow .iris-rp{display:none}
html:has(body.iris-apprec-narrow){scroll-padding-bottom:96px;scroll-padding-top:120px}
body.iris-apprec-narrow .iris-bar-count.iris-link{margin-right:auto;font-size:13px;padding:0}
/* D96: the side menu folds to a 72 px rail of labelled icons on the application record when the window is under 2,200 px */
#iris-rail{display:none}
#iris-rail{position:fixed;left:0;top:0;bottom:0;width:72px;box-sizing:border-box;z-index:1000;flex-direction:column;background:#fff;border-right:1px solid var(--border-subtle);padding:12px 6px;font-family:var(--iss-font);color:var(--iss-navy);overflow-y:auto}
#iris-rail ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px}
#iris-rail a,#iris-rail button{display:flex;flex-direction:column;align-items:center;gap:2px;width:100%;box-sizing:border-box;padding:8px 2px 6px;border:0;border-radius:10px;background:transparent;color:var(--iss-navy)!important;text-decoration:none;font:600 11px/14px var(--iss-font);cursor:pointer}
#iris-rail a:hover,#iris-rail button:hover{background:var(--tint-navy)}
#iris-rail a[aria-current=page]{background:var(--tint-maroon);color:var(--iss-maroon)!important}
#iris-rail #iris-rail-more{margin-top:8px;border-top:1px solid var(--border-subtle);border-radius:0 0 10px 10px;padding-top:12px}
#iris-rail .iris-ico{display:inline-flex;width:22px;height:22px;color:var(--iss-maroon)}
#iris-rail .iris-ico svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#iris-rail :focus-visible{outline:2px solid var(--iss-navy);outline-offset:1px}
@media (min-width:1100px) and (max-width:2199.98px){
 body.iris-has-rail #iris-nav{display:none}
 body.iris-has-rail.iris-nav-open #iris-nav{display:flex;z-index:1005;box-shadow:4px 0 24px rgba(0,0,0,.25)}
 body.iris-has-rail #iris-rail{display:flex}
 body.iris-has-rail.iris-has-nav{padding-left:88px!important}
 body.iris-has-rail.iris-apprec-narrow.iris-has-nav .iris-bar{left:88px}
}
` }));

  document.head.append(h('style', { id: 'iris-skin-r8', text: `/* ===== Release 8 (D98): New Application in the record frame; one footer and Actions menu; Programme card ===== */
.iris-pf-av.iris-pf-plus{background:transparent;border:2px dashed rgba(255,255,255,.75);box-sizing:border-box;line-height:40px;font-size:22px;font-weight:400}
.iris-toc-i.iris-toc-off,.iris-toc-i.iris-toc-off:hover{background:transparent;color:#7a7076;cursor:default}
.iris-toc-i[aria-current=location] .iris-toc-c{background:#fff;color:var(--iss-orange-text)}
body.iris-apprec .iris-tab-card.iris-c-hide{display:none!important}
.iris-pf-r1 .iris-btn{margin:0}
.iris-toc-after{font:500 12px/16px var(--iss-font);color:var(--text-muted)}
.iris-pf-fh{flex-wrap:nowrap}
.iris-act{margin-left:auto;background:transparent;border:0;padding:2px 0;font:700 13px/18px var(--iss-font);color:var(--iss-navy);cursor:pointer}
.iris-act:hover{text-decoration:underline}
.iris-back{flex:none;background:transparent;border:0;padding:0 6px 0 0;height:36px;font:600 13px/20px var(--iss-font);color:var(--iss-navy);cursor:pointer;white-space:nowrap}
.iris-back:hover:not([disabled]){text-decoration:underline}
.iris-back[disabled]{color:var(--text-muted);cursor:not-allowed}
.iris-pf-r1 .iris-btn.iris-save{flex:1 1 0}
.iris-menu{position:fixed;inset:auto;margin:0;padding:6px;min-width:210px;box-sizing:border-box;background:#fff;border:1px solid var(--border-strong);border-radius:10px;box-shadow:0 8px 24px rgba(35,55,70,.22);font-family:var(--iss-font);color:var(--iss-navy)}
.iris-menu:not(:popover-open){display:none}
.iris-mi{display:block;width:100%;box-sizing:border-box;text-align:left;padding:9px 12px;border:0;border-radius:6px;background:transparent;font:600 13px/18px var(--iss-font);color:var(--iss-navy);cursor:pointer}
.iris-mi:hover,.iris-mi:focus-visible{background:var(--tint-navy);outline:none}
.iris-pcard{box-sizing:border-box;width:100%;max-width:1200px;background:#fff;border:1px solid var(--border-subtle);border-radius:8px;padding:24px;margin:0 0 24px;font-family:var(--iss-font);color:var(--iss-charcoal)}
.iris-pc-h{display:flex;justify-content:space-between;align-items:baseline;margin:0 0 12px}
.iris-pc-h h3{margin:0;font:600 18px/24px var(--iss-font);color:var(--iss-navy)}
.iris-pc-row{display:flex;align-items:center;gap:16px;min-height:40px}
.iris-pc-l{flex:none;width:200px;font:500 13px/20px var(--iss-font);color:#4a4a4a}
.iris-pc-v{font:400 14px/20px var(--iss-font);color:var(--iss-charcoal)}
.iris-pc-nc{color:var(--iss-orange-text);font-style:italic;font-weight:600}
.iris-pc-fill{color:var(--text-muted)}
.iris-pc-act{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:12px 0 0 216px}
.iris-pc-note{font:400 13px/1.4 var(--iss-font);color:var(--text-muted)}
.iris-pc-guide{margin:16px 0 0 216px;padding-top:12px;border-top:1px solid var(--border-subtle);font-size:13px;line-height:1.5}
.iris-pc-guide h4{margin:0 0 4px;font:700 13px/18px var(--iss-font);color:var(--iss-navy)}
.iris-pc-guide ul{margin:0 0 4px;padding-left:18px}
.iris-pc-guide p{margin:2px 0}
.iris-rcard{box-sizing:border-box;width:100%;max-width:1200px;border:2px dashed var(--border-strong);border-radius:8px;padding:24px;margin:0 0 24px;font-family:var(--iss-font);color:#5b5258}
.iris-rcard h3{margin:0 0 4px;font:600 18px/24px var(--iss-font);color:#5b5258}
.iris-rcard p{margin:0;font-size:13px;line-height:1.5}
.iris-rp-box{margin:4px 20px 8px;padding:10px 12px;border-radius:8px;background:var(--tint-orange);font:13px/1.5 var(--iss-font);color:var(--iss-charcoal)}
.iris-rp-box p{margin:0 0 4px}.iris-rp-box ul{margin:0 0 4px;padding-left:18px}
.iris-rp-go.iris-link{padding:0;font-size:13px;color:var(--iss-navy)}
.iris-ef-note{display:block;padding:0 8px 4px;font:500 12px/16px var(--iss-font);color:var(--text-muted)}
.iris-bar .iris-rp-box{flex-basis:100%;margin:0}
.iris-pf-un{margin-left:0}
` }));

  // =====================================================================
  // Release 4 (D92, proposals/aims-components.md K0 to K17): one component set for page content. Mostly CSS (R4_CSS); the
  // pieces below add what CSS cannot: status badges, the bulk toolbar, the open search field, lookup buttons, the record
  // header. Nothing is moved and no value is changed; every added control clicks AIMS's own control, found at click time.
  // =====================================================================
  const SVG_SEARCH = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 16 16'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M11 11l4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'; return s; };
  const aimsGrids = () => $$('.dxgvControl').filter(notOurs);
  const gridPrefix = (id) => { const p = String(id || '').replace(/GVResult$/, ''); return p !== id ? p : String(id || '').replace(/[^_]+$/, ''); };
  // a click on a guarded AIMS control that our own button already confirmed goes straight through AIMS's document guard
  function passThrough(t) { t.__irisArmed = { at: Date.now(), note: document.createComment('') }; t.click(); }
  // A second-click button (bulk toolbar, record header): the first click only arms it, the second within 5 s clicks AIMS's control.
  function guardBtn(find, label, armedLabel, cls) {
    const target = find(); const off = !target || isOff(target);
    const b = h('button', { type: 'button', class: 'iris-btn ' + cls, disabled: off ? true : null, title: !target ? 'Not available on this page in AIMS' : (off ? 'AIMS has this switched off at this step' : null) }, label);
    let timer = null;
    const reset = () => { clearTimeout(timer); timer = null; b.textContent = label; b.classList.remove('iris-armed'); };
    b.addEventListener('click', () => {
      if (timer) { reset(); const t = find(); if (t && !isOff(t)) passThrough(t); return; }
      b.textContent = armedLabel; b.classList.add('iris-armed'); timer = setTimeout(reset, GUARD_MS);
    });
    return b;
  }
  const statusMap = () => { const m = {}; $$('select[id$="_cboRStatus"],select[id$="_cboStatus"]').forEach(s => Array.from(s.options).forEach(o => { const x = /^\s*([A-Za-z0-9])\s*-\s*(.+?)\s*$/.exec(o.text); if (x && !(x[1].toUpperCase() in m)) m[x[1].toUpperCase()] = x[2]; })); return m; };
  const NUM_SKIP = /(^|\s)(id|code|tel|phone|nric.*|passport.*|e-?mail)(\s|$)/i;
  function enhanceGrid(g) {
    const cols = gridCols(g); const rows = $$('tr[id*="DXDataRow"]', g); const hdr = g.querySelector('tr[id*="DXHeadersRow"]');
    const cellsAt = (i) => rows.map(r => r.cells[i]).filter(Boolean);
    // S/No is only a row count
    if ('S/No' in cols) { const i = cols['S/No']; if (hdr && hdr.cells[i]) hdr.cells[i].classList.add('iris-c-hide'); cellsAt(i).forEach(c => c.classList.add('iris-c-hide')); }
    // AIMS's fixed-layout tables take column widths from an id-less first row; its S/No cell goes with the hidden column
    if ('S/No' in cols) { const si0 = cols['S/No']; $$('tr:not([id])', g).forEach(r => { if (r.cells.length > si0 + 1 && r.cells[si0].style.width && !(r.textContent || '').trim()) r.cells[si0].classList.add('iris-c-hide'); }); }
    if (hdr) Array.from(hdr.cells).forEach((c, i) => {
      const t = (c.textContent || '').replace(/\s+/g, ' ').trim(); if (!t || t === 'S/No') return;
      const img = c.querySelector('img'); const alt = img ? (img.alt || '') + ' ' + img.className : '';
      if (/ascending|sortup/i.test(alt) && !/descending/i.test(alt)) { c.classList.add('iris-sort-asc'); img.classList.add('iris-c-hide'); }
      else if (/descending|sortdown/i.test(alt)) { c.classList.add('iris-sort-desc'); img.classList.add('iris-c-hide'); }
      else if (!c.querySelector('input,[class*="CheckBox"]')) c.classList.add('iris-sortable');
      const body = cellsAt(i); const vals = body.map(x => (x.textContent || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
      if (vals.length && !NUM_SKIP.test(t) && vals.every(v => /^-?[\d,]+(\.\d+)?$/.test(v))) { c.classList.add('iris-num'); body.forEach(x => x.classList.add('iris-num')); }
      body.forEach(x => { if (/^\d{1,2}-\d{1,2}-\d{4}(\s+\d{1,2}:\d{2}(:\d{2})?(\s*[AP]M)?)?$/i.test((x.textContent || '').trim())) x.classList.add('iris-date'); });
    });
    // one-letter status codes show as a badge with AIMS's own label
    const si = cols.Status;
    if (si !== undefined) { const map = statusMap(); cellsAt(si).forEach(c => {
      if (c.querySelector('.iris-st')) return; const t = (c.textContent || '').replace(/\s+/g, ' ').trim(); if (!/^[A-Za-z]$/.test(t)) return;
      const nodes = Array.from(c.childNodes).filter(n => n.nodeType === 3 && n.nodeValue.trim()); if (nodes.length !== 1 || c.children.length) return;
      nodes[0].nodeValue = ''; c.append(h('span', { class: 'iris-badge iris-st' }, map[t.toUpperCase()] || t)); }); }
    // AIMS sizes some columns for its old look; widen the ones whose badge or date would be cut off (width only, never a value)
    if (hdr) { const need = {}; Array.from(hdr.cells).forEach((c, i) => { const t = htxt(c); if (/^status$/i.test(t)) need[i] = 96; else if (/date|time/i.test(t)) need[i] = 200; else if (/\bby$/i.test(t)) need[i] = 130; });
      $$('tr:not([id])', g).forEach(r => { if (r.cells.length > 4 && r.cells[0].style.width && !(r.textContent || '').trim()) for (const k in need) { const c = r.cells[k]; if (c && parseInt(c.style.width, 10) < need[k]) c.style.width = need[k] + 'px'; } }); }
    $$('tr.dxgvFooter', g).forEach(f => f.classList.toggle('iris-empty-foot', !(f.textContent || '').trim()));
    // empty grid, and the page summary as "Page 1 of 2 · 12 items"
    $$('tr.dxgvEmptyDataRow', g).forEach(tr => { if (tr.querySelector('.iris-empty-c')) return; const td = tr.cells[0]; if (!td) return;
      Array.from(td.children).forEach(c => c.classList.add('iris-c-hide')); td.append((g.closest('.iris-tab-card .iris-pane') && !g.closest('.dxpc-content,.dxpcDropDown')) ? h('div', { class: 'iris-empty-c iris-none' }, 'None yet.') : h('div', { class: 'iris-empty-c' }, h('strong', {}, 'Nothing matches this search.'), h('span', {}, 'Change the search or filters above.'))); });
    $$('.dxpLite .dxp-summary', g).forEach(b => { b.childNodes.forEach(n => { if (n.nodeType === 3) n.nodeValue = n.nodeValue.replace(/\s*\((\d[\d,]*)\s+(items?)\)/, ' · $1 $2'); }); });
  }
  // D140: a column whose heading word or unbroken value (an ID, an e-mail) is cut gets wider, in the header and data tables alike,
  // never narrower than AIMS set it and never past 360 px. Needs layout, so it runs when the grid is shown (its tab opened) and after each redraw.
  const FIT_MAX = 360;
  const fitSeen = new WeakSet();
  const fitRO = window.ResizeObserver ? new ResizeObserver((es) => es.forEach(e => { const g = e.target;
    if (!g.isConnected) { fitRO.unobserve(g); return; } // replaced by an AIMS update
    if (e.contentRect.width > 0) requestAnimationFrame(() => { try { fitCols(g); } catch (x) { /* AIMS's widths stay */ } }); })) : null;
  // the id-less first rows that set the columns: header and data always, the footer too when it exists; any one missing or a different
  // column count and the grid is left as AIMS drew it (widening only some tables would pull them apart)
  function sizingRows(g) {
    const row = (t) => t && t.rows[0] && !t.rows[0].id && !(t.rows[0].textContent || '').trim() ? t.rows[0] : null;
    const [ht, mt, ft] = ['_DXHeaderTable', '_DXMainTable', '_DXFooterTable'].map(x => document.getElementById(g.id + x));
    const rs = [row(ht), row(mt)]; if (ft) rs.push(row(ft));
    if (rs.some(r => !r) || rs.some(r => r.cells.length !== rs[0].cells.length)) return [];
    return rs;
  }
  function fitCols(g) {
    if (!g || !g.id || !g.isConnected || g.offsetWidth === 0) return;
    const hdr = document.getElementById(g.id + '_DXHeadersRow0'); const sz = sizingRows(g); if (!hdr || !sz.length) return;
    const rows = $$('tr[id*="DXDataRow"]', g).filter(r => r.closest('.dxgvControl') === g).slice(0, 60);
    const want = {};
    if (Array.from(hdr.cells).some(c => c.colSpan > 1)) return; // banded headers: cells do not map to columns one to one
    Array.from(hdr.cells).forEach((hc, i) => {
      if (hc.classList.contains('iris-c-hide') || hc.offsetWidth === 0 || hc.classList.contains('dxgvHEC')) return;
      if (sz[0].cells[i] && sz[0].cells[i].hasAttribute('data-iris-fit')) return; // widened once per AIMS drawing: content that never fits cannot ratchet it
      let over = 0; [hc, ...rows.map(r => r.cells[i]).filter(Boolean)].forEach(c => { const d = c.scrollWidth - c.clientWidth; if (d > over) over = d; });
      if (over <= 1) return;
      const cur = Math.max(...sz.map(r => r.cells[i] ? parseFloat(r.cells[i].style.width) || 0 : 0)); if (!cur || cur >= FIT_MAX) return;
      want[i] = Math.min(FIT_MAX, Math.ceil(Math.max(cur, hc.getBoundingClientRect().width) + over + 2));
    });
    Object.keys(want).forEach(i => sz.forEach(r => { const c = r.cells[i]; if (!c) return; c.setAttribute('data-iris-fit', '1'); if ((parseFloat(c.style.width) || 0) < want[i]) c.style.width = want[i] + 'px'; }));
  }
  function watchFit(g) {
    if (!g.id) return; if (fitRO && !fitSeen.has(g)) { fitSeen.add(g); fitRO.observe(g); }
    fitCols(g);
  }
  // ---- bulk toolbar (K7) ----
  const BULK = [['Active', 'Set active', 'iris-sec'], ['Archive', 'Archive', 'iris-sec'], ['Delete', 'Delete', 'iris-danger']];
  // AIMS names the bottom links lBn<Key>Bot, and the bottom Active one lBnActiveTopBot
  const bulkLinks = (pre, key) => $$('a[id^="' + pre + 'lBn' + key + '"]');
  const bulkFind = (pre, key) => () => { const l = bulkLinks(pre, key); return l.find(e => /Top$/.test(e.id) && !isOff(e)) || l.find(e => !isOff(e)) || l[0] || null; };
  function selected(g) {
    const rows = $$('tr[id*="DXDataRow"]', g); let n = 0, known = false;
    rows.forEach(r => { const c0 = r.querySelector('td.dxgvCommandColumn') || r; const cb = c0.querySelector('input[type=checkbox]'); const sp = c0.querySelector('[class*="CheckBoxChecked"],[class*="CheckBoxUnchecked"]');
      if (cb) { known = true; if (cb.checked) n++; } else if (sp) { known = true; if (/CheckBoxChecked/.test(sp.className)) n++; } });
    return known ? n : null;
  }
  function updateCount(tb, g) {
    const n = selected(g); const t = tb.querySelector('.iris-tb-text'); if (!t) return;
    const s = n ? n + ' selected' : 'Tick rows to set them active, archive or delete them';
    if (t.textContent !== s) t.textContent = s; t.classList.toggle('iris-on', !!n);
  }
  function toolbarFor(g) {
    const pre = gridPrefix(g.id); const acts = BULK.filter(([k]) => bulkLinks(pre, k).length);
    const hasBox = selected(g) !== null;
    let tb = g.previousElementSibling && g.previousElementSibling.classList.contains('iris-toolbar') ? g.previousElementSibling : null;
    const sig = acts.map(a => a[0] + (bulkLinks(pre, a[0]).every(isOff) ? 0 : 1)).join(',') + '|' + hasBox;
    if (!acts.length || !hasBox) { if (tb) tb.remove(); BULK.forEach(([k]) => bulkLinks(pre, k).forEach(e => e.classList.remove('iris-c-hide'))); return; }
    // AIMS's own link rows go; the bars between the links go with them
    BULK.forEach(([k]) => bulkLinks(pre, k).forEach(e => { e.classList.add('iris-c-hide');
      [e.previousSibling, e.nextSibling].forEach(n => { if (n && n.nodeType === 3 && /\|/.test(n.nodeValue) && /^[\s|]+$/.test(n.nodeValue)) n.nodeValue = ' '; }); }));
    if (tb && tb.dataset.sig === sig) { updateCount(tb, g); return; }
    if (tb) tb.remove();
    tb = h('div', { class: 'iris-toolbar' + (PAGE === 'list' ? ' iris-in-list' : ''), 'data-sig': sig, role: 'group', 'aria-label': 'Actions for ticked rows' }, h('span', { class: 'iris-tb-text', 'aria-live': 'polite' }, 'Tick rows to set them active, archive or delete them'),
      h('div', { class: 'iris-tb-btns' }, acts.map(([k, label, cls]) => k === 'Active'
        ? h('button', { type: 'button', class: 'iris-btn iris-sm ' + cls, onclick: () => { const t = bulkFind(pre, k)(); if (t && !isOff(t)) t.click(); } }, label)
        : guardBtn(bulkFind(pre, k), label, 'Click again to ' + label.toLowerCase(), 'iris-sm ' + cls))));
    g.before(tb); updateCount(tb, g);
  }
  // ---- open search field (K5, L10): each select and field is one 40 px search box (select as prefix), then Search ----
  function searchRows() {
    $$('input[id$="_txtSearch1"]').filter(f => notOurs(f) && !inAimsChrome(f)).forEach(f => {
      if (f.classList.contains('iris-search-field')) return;
      const pre = f.id.replace(/txtSearch1$/, ''); const img = document.getElementById(pre + 'ImgBnSearch');
      const cell = f.closest('td');
      if (!img || img.type !== 'image') { warnText('ISS AIMS restyle: the Search button was not found, so the search row is shown as AIMS drew it.'); return; }
      const go = () => { const t = document.getElementById(pre + 'ImgBnSearch'); if (t && !isOff(t)) t.click(); };
      [1, 2].forEach(n => {
        const fld = document.getElementById(pre + 'txtSearch' + n); const sel = document.getElementById(pre + 'cboSearchKey' + n); if (!fld) return;
        const names = sel ? Array.from(sel.options).map(o => o.text.trim()).filter(t => t && !/^--/.test(t) && t !== 'NA') : [];
        const ph = !names.length ? 'Search' : 'Search by ' + (names.length === 1 ? names[0] : names.slice(0, -1).join(', ') + ' or ' + names[names.length - 1]);
        fld.placeholder = document.getElementById(pre + 'txtSearch2') ? 'Search' : ph; fld.setAttribute('aria-label', n === 1 ? 'Search' : 'And search'); fld.classList.add('iris-search-field');
        fld.style.setProperty('--o', n === 1 ? '-2' : '1');
        if (sel) { fld.classList.add('iris-has-sel'); sel.classList.add('iris-sf-sel'); if (n === 2) sel.classList.add('iris-sf-2'); sel.style.setProperty('--o', n === 1 ? '-2' : '1'); sel.setAttribute('aria-label', n === 1 ? 'Search in' : 'And search in'); }
        fld.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      });
      if (cell) { cell.classList.add('iris-search-cell'); if (document.getElementById(pre + 'txtSearch2')) cell.classList.add('iris-two'); const lab = cell.previousElementSibling; if (lab && /^Search\s*:?$/.test(txt(lab))) lab.classList.add('iris-c-hide'); }
      img.classList.add('iris-c-hide');
      (cell || f.parentElement).append(h('button', { type: 'button', class: 'iris-btn iris-sec iris-search-btn', onclick: go }, 'Search'));
    });
  }
  // ---- lookup buttons (K16, L7): joined to the field before them, or a standalone round button ----
  const isLabelCell = (td) => !!td && td.tagName === 'TD' && Array.from(td.classList).some(c => /^clsForm/.test(c) && /Label/.test(c));
  function labelOf(el) {
    for (let td = el.closest('td'); td; td = td.parentElement && td.parentElement.closest('td')) {
      const kids = Array.from(td.parentElement.children);
      const lab = kids.slice(0, kids.indexOf(td)).reverse().find(isLabelCell);
      if (lab) return txt(lab).replace(/\s*required$/i, '').replace(/\s*\(.*?\)\s*/g, ' ').replace(/[*:]+\s*$/, '').trim();
    }
    return '';
  }
  const SEARCH_BTN = /ImgBnSearch$/;
  function lookups() {
    $$('input[type=image],img').filter(i => i.id && notOurs(i) && !inAimsChrome(i) && !i.classList.contains('iris-c-hide') && !(i.nextElementSibling && i.nextElementSibling.classList.contains('iris-lookup')) && !SEARCH_BTN.test(i.id) && !i.closest('.dxgvControl') && /find\.gif/i.test(i.getAttribute('src') || '')).forEach(i => {
      const name = labelOf(i); const id = i.id; const sib = $$('.iris-lookup', i.closest('td') || document).length; const label = 'Look up' + (name ? ' ' + name : '') + (sib ? ' (' + (sib + 1) + ')' : '');
      const prev = i.previousElementSibling;
      const joinable = prev && prev.matches('input[type=text],input:not([type])') && !prev.classList.contains('iris-joined') && !prev.classList.contains('iris-search-field');
      const b = h('button', { type: 'button', class: 'iris-lookup' + (joinable ? ' iris-join' : ''), 'aria-label': label, title: label, onclick: (e) => { e.stopPropagation(); const t = id ? document.getElementById(id) : null; if (t && !isOff(t)) t.click(); } }, SVG_SEARCH());
      i.classList.add('iris-c-hide');
      if (joinable) { prev.classList.add('iris-joined'); prev.after(b); } else i.after(b);
    });
  }
  // ---- buttons (K8): AIMS's own buttons get the four variants in two sizes ----
  function aimsButtons() {
    $$('input[type=submit],input[type=button],button').filter(b => notOurs(b) && !inAimsChrome(b) && !b.closest('#iris-nav,.iris-sheet,#iris-topbar,.iris-toolbar') && !b.classList.contains('iris-btn') && !b.classList.contains('iris-lookup') && !b.classList.contains('iris-chip')).forEach(b => {
      const l = ctlLabel(b).trim(); let v = 'iris-sec iris-sm';
      if (/before continuing|^add\s*\//i.test(l)) v = 'iris-sec iris-sm'; else if (/^(save|generate|new\b|approve)/i.test(l)) v = 'iris-pri'; else if (/^(delete|reject)/i.test(l)) v = 'iris-danger'; else if (/^(clear|cancel|refresh|back)/i.test(l)) v = 'iris-ghost';
      b.classList.add('iris-btn'); v.split(' ').forEach(c => b.classList.add(c));
    });
  }
  // ---- required marks and section bars (K10, K11), field sizes and small marks (L2 to L6) ----
  function forms() {
    $$('.clsFormLabelCompCPE,td').filter(l => notOurs(l) && (l.tagName !== 'TD' || isLabelCell(l))).forEach(l => {
      if (l.querySelector('.iris-req') || (l.matches('td') && l.querySelector('.clsFormLabelCompCPE'))) return;
      const w = document.createTreeWalker(l, NodeFilter.SHOW_TEXT); let last = null, n; while ((n = w.nextNode())) if (n.nodeValue.trim() && !(n.parentElement && n.parentElement.closest('[controltovalidate],[evaluationfunction],.clsErrMsg'))) last = n;
      if (!last || !/\*+\s*$/.test(last.nodeValue)) return;
      last.nodeValue = last.nodeValue.replace(/\s*\*+\s*$/, ' ');
      l.append(h('span', { class: 'iris-req', 'aria-hidden': 'true' }, '*'), h('span', { class: 'iris-vh' }, ' required'));
    });
    $$('table.dxeButtonEdit').filter(notOurs).forEach(t => { const btns = t.querySelectorAll('td.dxeButton'); if (btns.length !== 1 || t.classList.contains('iris-date') || t.classList.contains('iris-combo')) return;
      const k = document.getElementById(t.id + '_DDD_C') || /date/i.test(t.id) ? 'iris-date' : (document.getElementById(t.id + '_DDD_L') ? 'iris-combo' : ''); if (k) t.classList.add(k); });
    $$('td.clsFormHeaderTable').filter(notOurs).forEach((td, i) => td.classList.add(i ? 'iris-subhead' : 'iris-titlebar'));
    layoutMarks();
  }
  // L5: a field takes one of three widths from AIMS's own; L4 read-only values; L6 the date hint and "to"
  function inFormRow(f) {
    for (let td = f.closest('td'); td; td = td.parentElement && td.parentElement.closest('td')) { if (Array.from(td.parentElement.children).some(c => c !== td && isLabelCell(c))) return true; }
    return false;
  }
  function layoutMarks() {
    $$('input[type=text],input:not([type]),input[type=email],input[type=tel],input[type=number],input[type=password],select:not([multiple]):not([size]),textarea').filter(f =>
      notOurs(f) && !inAimsChrome(f) && (f.offsetWidth > 0 || /px$/.test(f.style.width)) && !/(^|\s)iris-w-[sml](\s|$)/.test(f.className) && !f.classList.contains('dxeEditArea') && !f.closest('.dxgvControl,.dxeButtonEdit,.iris-toolbar,.iris-filterbar') && !f.classList.contains('iris-search-field') && inFormRow(f)).forEach(f => {
      const sw = parseFloat(f.style.width); const w = isFinite(sw) && /px$/.test(f.style.width) ? sw : (f.getBoundingClientRect().width || 0);
      f.classList.add(f.tagName === 'TEXTAREA' || w > 350 ? 'iris-w-l' : (w > 160 ? 'iris-w-m' : 'iris-w-s'));
    });
    $$('td').filter(td => notOurs(td) && !td.classList.contains('iris-fmt')).forEach(td => {
      if (Array.from(td.childNodes).some(n => n.nodeType === 3 && /^\s*\(dd-mm-yyyy\)\s*$/.test(n.nodeValue)) && !td.querySelector('input,select,table')) td.classList.add('iris-fmt');
    });
    $$('td').filter(td => notOurs(td) && !td.classList.contains('iris-to') && !td.children.length && /^\s*-\s*$/.test(td.textContent)).forEach(td => {
      const p = td.previousElementSibling, n = td.nextElementSibling; if (p && n && p.querySelector('table.dxeButtonEdit') && n.querySelector('table.dxeButtonEdit')) td.classList.add('iris-to');
    });
    $$('td').filter(td => notOurs(td) && !td.classList.contains('iris-choice') && td.querySelector('input[type=radio],input[type=checkbox]') && !td.querySelector('input[type=text],input:not([type]),select,textarea,table')).forEach(td => td.classList.add('iris-choice'));
    $$('td[class*="EnrolProgLabel"]+td').filter(td => notOurs(td) && !td.classList.contains('iris-ro') && !td.querySelector('input,select,textarea,table')).forEach(td => td.classList.add('iris-ro'));
  }

  // ---- Records tab panes (D97): one bar of neutral buttons above each grid, Print only as a button, muted notes ----
  const aimsOff = (a) => a.style.display === 'none' || a.style.visibility === 'hidden' || a.hasAttribute('hidden') || !!a.closest('[hidden],[style*="display:none"],[style*="display: none"]:not(.iris-pane)');
  function recordTabs() {
    const card = $('.iris-tab-card'); if (!card) return;
    $$('.iris-pane', card).forEach(pane => {
      // grids: AIMS's Top command links become one bar above the grid, the Bot copies go
      $$('table.dxgvControl', pane).filter(g => g.id && !g.closest('.dxpc-content,.dxpcDropDown')).forEach(g => {
        const key = g.id.replace(/^.*GVResult/, ''); if (!key || key === g.id) return;
        const pick = (pos) => $$('a.clsRecordCmdLabel', pane).filter(a => new RegExp('lBn[A-Z][a-z]+' + key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + pos + '$').test(a.id));
        const tops = pick('Top'), bots = pick('Bot');
        const prev = g.previousElementSibling; const tb = prev && prev.classList.contains('iris-toolbar') ? prev : null;
        const cmds = tops.filter(a => !aimsOff(a)).map(a => ({ id: a.id, label: (a.textContent || '').replace(/\s+/g, ' ').trim(), verb: (/lBn([A-Z][a-z]+)/.exec(a.id) || [])[1] }))
          .filter(c => c.label && !(tb && c.verb === 'Delete' && bulkLinks(gridPrefix(g.id), 'Delete').some(e => e.id === c.id)));
        cmds.sort((x, y) => (x.verb === 'Refresh') - (y.verb === 'Refresh'));
        const sig = cmds.map(c => c.id + ':' + c.label + ':' + (isOff(document.getElementById(c.id)) ? 0 : 1)).join('|') + (tb ? '|tb' : '');
        const hideLinks = () => { if (!cmds.length && !tb) return; [...tops, ...bots].forEach(a => { a.classList.add('iris-c-hide'); [a.previousSibling, a.nextSibling].forEach(n => { if (n && n.nodeType === 3 && /\|/.test(n.nodeValue) && /^[\s|]+$/.test(n.nodeValue)) n.nodeValue = ' '; }); }); };
        let bar = pane.querySelector('[data-rt-for="' + g.id + '"]');
        if (bar && bar.dataset.rtSig === sig && bar.querySelector('[data-rt]') !== null || (bar && bar.dataset.rtSig === sig && !cmds.length)) { hideLinks(); return; }
        if (bar && bar.classList.contains('iris-rt-bar')) bar.remove();
        pane.querySelectorAll('[data-rt="' + g.id + '"]').forEach(e => e.remove());
        if (!cmds.length) { hideLinks(); return; }
        const btns = cmds.map(c => {
          const find = () => document.getElementById(c.id);
          const b = (c.verb === 'Delete' || /^(delete|remove)\b/i.test(c.label))
            ? guardBtn(find, c.label, 'Click again to ' + (/remove/i.test(c.label) ? 'remove' : 'delete'), 'iris-sm iris-neu')
            : h('button', { type: 'button', class: 'iris-btn iris-sm iris-neu', onclick: () => { const t = find(); if (t && !isOff(t)) t.click(); } }, c.label);
          b.dataset.rt = g.id; return b; });
        if (tb) {
          const box = tb.querySelector('.iris-tb-btns'); if (!box) return;
          hideLinks();
          btns.filter((b, i) => cmds[i].verb !== 'Refresh').reverse().forEach(b => box.prepend(b));
          btns.filter((b, i) => cmds[i].verb === 'Refresh').forEach(b => box.append(b));
          tb.dataset.rtFor = g.id; tb.dataset.rtSig = sig; return;
        }
        bar = h('div', { class: 'iris-gen iris-rt-bar', role: 'group', 'aria-label': 'Actions', 'data-rt-for': g.id, 'data-rt-sig': sig }, btns);
        hideLinks(); const first = tops[0]; (first && first.parentNode ? first : g).before(bar);
        let inline = false;
        for (let n = bar.nextSibling; n && n !== g && !(n.nodeType === 1 && n.contains(g)); n = n.nextSibling) if (n.nodeType === 1 && (n.matches('input[type=checkbox]') || n.querySelector('input[type=checkbox]'))) inline = true;
        bar.classList.toggle('iris-rt-inline', inline);
      });
      // Print.gif is a button like the others
      $$('input[type=image]', pane).filter(i => i.id && /Print\.gif/i.test(i.getAttribute('src') || '') && !aimsOff(i)).forEach(i => {
        i.classList.add('iris-c-hide'); if (i.nextElementSibling && i.nextElementSibling.classList.contains('iris-print-only')) return;
        const id = i.id;
        i.after(h('button', { type: 'button', class: 'iris-btn iris-sm iris-neu iris-print-only', title: 'Prints the letter without saving', onclick: () => { const t = document.getElementById(id); if (t && !isOff(t)) t.click(); } }, 'Print only'));
      });
      // a heading that opens the pane has no rule or space above it (the tab strip already separates)
      $$('.iris-first-h', pane).forEach(e => e.classList.remove('iris-first-h'));
      const heads = $$('td.clsFormSubHeader,td.clsFormHeaderTable', pane).filter(e => !e.closest('.dxgvControl'));
      const live = (e) => !e.closest('.iris-c-hide') && !e.closest(':is([style*="display:none"],[style*="display: none"]):not(.iris-pane)');
      const stuff = $$('input:not([type=hidden]),select,textarea,button,table.dxgvControl,a.clsRecordCmdLabel,.iris-rt-bar', pane).filter(e => live(e) && !e.closest('.dxpc-content,.dxpcDropDown'));
      const h0 = heads[0];
      if (h0 && !stuff.some(e => (e.compareDocumentPosition(h0) & Node.DOCUMENT_POSITION_FOLLOWING) && !e.contains(h0))) h0.classList.add('iris-first-h');
      // AIMS's red notes are notes; red stays for errors
      $$('div,span', pane).filter(e => e.firstChild && e.firstChild.nodeType === 3 && /^\s*Notes?:/.test(e.firstChild.nodeValue) && /red/i.test(e.style.color || '')).forEach(e => e.classList.add('iris-note'));
    });
  }
  function components() {
    aimsGrids().forEach(g => { try { enhanceGrid(g); toolbarFor(g); watchFit(g); } catch (e) { warnText('ISS AIMS restyle: a table could not be restyled (' + (e && e.message) + ').'); } });
    searchRows(); lookups(); aimsButtons(); forms();
    try { recordTabs(); } catch (e) { warnText('ISS AIMS restyle: a Records tab could not be restyled (' + (e && e.message) + ').'); }
  }
  const recount = () => setTimeout(() => $$('.iris-toolbar').forEach(tb => { const g = tb.nextElementSibling; if (g) updateCount(tb, g); }), 40);
  document.addEventListener('click', recount); document.addEventListener('change', recount);

  // ---------- layout render, rebuilt after AIMS's partial updates ----------
  const LAYOUTS = {
    find: [readFind, applyFind, buildFind], report: [readReport, applyReport, buildReport], record: [readRecord, applyRecord, buildRecord],
    home: [readHome, null, buildHome], family: [readFamily, applyFamily, buildFamily], intake: [readIntake, applyFind, buildIntake], enrolList: [readEnrolList, applyEnrolList, buildEnrolList], enrolRecord: [readEnrolRecord, applyEnrolRecord, buildEnrolRecord], plainRecord: [readPlain, applyPlain, buildPlain] };
  let genEls = [], genSig = null;
  function renderLayout(kind) {
    const [read, apply, build] = LAYOUTS[kind];
    const m = read(); if (m.missing) { warn(m.missing); dropLayout(); return; }
    if (apply) apply(m);
    const sig = JSON.stringify(m, (k, v) => (k.startsWith('_') ? undefined : v));
    if (sig === genSig && genEls.length && genEls.every(e => e.isConnected)) return;
    if (kind === 'enrolList' && sig !== genSig) enrolSel = null;
    dropLayout(true); genSig = sig; genEls = build(m);
  }
  function dropLayout(keepClasses) {
    $$('.iris-gen').forEach(e => e.remove()); genEls = []; genSig = null;
    if (!keepClasses) document.body.classList.remove('iris-r3-family');
    if (!keepClasses) $$('.iris-hide,.iris-fold,.iris-efilter,.iris-egrid,.iris-aims-pri').forEach(e => e.classList.remove('iris-hide', 'iris-fold', 'iris-efilter', 'iris-egrid', 'iris-aims-pri'));
  }


  // ---------- steps on the Applications list ----------
  const STEPS = [
    { id: 'submit', label: 'To submit', mean: 'Pending submission', verb: 'Submit for approval', newest: false, empty: 'No application is waiting to be sent for approval.' },
    { id: 'decide', label: 'To decide', mean: 'Pending approval', verb: 'Review and decide', newest: false, empty: 'No application is waiting for a decision.' },
    { id: 'offer', label: 'Offer out', mean: 'Approved, family yet to answer', verb: 'Record answer', newest: false, empty: 'No offer is waiting for the family’s answer.' },
    { id: 'accepted', label: 'Accepted', mean: 'Confirmed by the family', verb: 'Contract and enrol', newest: false, empty: 'No accepted family is waiting for a contract or enrolment.' },
    { id: 'enrolled', label: 'Enrolled', mean: 'Application status Enrolled', verb: 'Open', newest: true, empty: 'No enrolled application in this search. AIMS’s Application Status filter may be set to Pending.' },
    { id: 'closed', label: 'Closed', mean: 'Rejected or cancelled', verb: 'Open', newest: true, empty: 'No rejected or cancelled application in this search.' },
    { id: 'unsorted', label: 'Not sorted', mean: 'Statuses Iris does not recognise', verb: 'Open', newest: false, empty: '' },
  ];
  function stepOf(appr, conf, status) {
    const a = appr.toLowerCase().trim(), c = conf.toLowerCase().trim(), s = status.toLowerCase().trim();
    if (a.includes('reject') || c.includes('reject') || /reject|cancel/.test(s)) return 'closed';
    if (/^(all )?enrolled$/.test(s)) return 'enrolled';
    if (c === 'confirmed') return 'accepted';
    if (a === 'approved' && c === 'pending') return 'offer';
    if (a === 'pending approval') return 'decide';
    if (a === 'pending submission') return 'submit';
    return 'unsorted';
  }

  function readList() {
    const grid = $('table[id$="_CtrlAppSearch1_GVResult"]');
    const hdrRow = $('tr[id$="_CtrlAppSearch1_GVResult_DXHeadersRow0"]');
    const main = $('table[id$="_CtrlAppSearch1_GVResult_DXMainTable"]');
    const appStatus = $('select[id$="_CtrlAppSearch1_cboAppStatus"]');
    if (!grid || !hdrRow || !main || !appStatus) return { missing: !grid || !main ? 'the applications grid' : (!hdrRow ? 'the grid headers' : 'the Application Status filter') };
    const cols = {}; Array.from(hdrRow.cells).forEach((c, i) => { const t = htxt(c); if (t && !(t in cols)) cols[t] = i; });
    const need = ['App ID', 'Date', 'Full Name', 'Intake ID', 'Mode of Application', 'Approval', 'Cond. Offer', 'Confirmation', 'App Status'];
    const lack = need.filter(n => !(n in cols)); if (lack.length) return { missing: 'grid columns ' + lack.join(', ') };
    const rows = $$('tr[id*="_GVResult_DXDataRow"]', main).map((tr) => {
      const cell = (n) => tr.cells[cols[n]]; const v = (n) => txt(cell(n));
      const a = cell('App ID') && cell('App ID').querySelector('a');
      return { appId: v('App ID'), linkId: a ? a.id : '', date: v('Date'), name: v('Full Name'), intake: v('Intake ID'), mode: v('Mode of Application'),
        appr: v('Approval'), cond: /^y/i.test(v('Cond. Offer')), conf: v('Confirmation'), status: v('App Status') };
    });
    rows.forEach(r => { r.step = stepOf(r.appr, r.conf, r.status); });
    return { rows, appStatusText: selText(appStatus) || 'any' };
  }

  let listSel = null;
  function buildList(m) {
    const by = {}; STEPS.forEach(s => { by[s.id] = []; });
    m.rows.forEach(r => by[r.step].push(r));
    // rows with no App Date go last in either order
    const key = (r, s) => { const d = parseDate(r.date); return d ? d.key : (s.newest ? -Infinity : Infinity); };
    STEPS.forEach(s => by[s.id].sort((x, y) => { const a = key(x, s), b = key(y, s); return a === b ? 0 : (s.newest ? (b > a ? 1 : -1) : (a > b ? 1 : -1)); }));
    const shown = STEPS.filter(s => s.id !== 'unsorted' || by.unsorted.length);
    if (!listSel || !shown.some(s => s.id === listSel)) listSel = by.decide.length ? 'decide' : ((shown.find(s => by[s.id].length) || {}).id || 'decide');

    const panel = h('section', { class: 'iris-panel', id: 'iris-list-panel', 'aria-label': 'Applications by next step' });
    const draw = () => {
      panel.replaceChildren();
      panel.append(siblingTabs() || '', h('h1', {}, 'Applications'), h('p', { class: 'iris-muted' }, 'Grouped by the next step AIMS expects, from Approval, Confirmation and App Status.'));
      const tiles = h('div', { class: 'iris-tiles', role: 'group', 'aria-label': 'Steps' });
      shown.forEach(s => tiles.append(h('button', { type: 'button', class: 'iris-tile', 'aria-pressed': s.id === listSel ? 'true' : 'false', onclick: () => { listSel = s.id; draw(); const t = $('.iris-tile[aria-pressed=true]', panel); if (t) t.focus(); } },
        h('span', { class: 'iris-count' }, String(by[s.id].length)), h('span', { class: 'iris-label' }, s.label), h('span', { class: 'iris-mean' }, s.mean))));
      panel.append(tiles);
      const cur = STEPS.find(s => s.id === listSel); const rows = by[cur.id];
      panel.append(h('h2', {}, cur.label));
      if (!rows.length) panel.append(h('div', { class: 'iris-empty' }, h('p', {}, h('strong', {}, 'Nothing here right now')), h('p', { class: 'iris-muted' }, cur.empty)));
      else {
        const open = (r) => () => { const a = document.getElementById(r.linkId); if (a) a.click(); };
        const tb = h('tbody');
        rows.forEach(r => tb.append(h('tr', {},
          h('td', {}, goRec(link(r.name || r.appId, open(r))), h('div', { class: 'iris-muted' }, r.appId)),
          h('td', {}, r.intake, ' ', r.cond ? h('span', { class: 'iris-badge iris-orange' }, 'Conditional') : null),
          h('td', {}, r.mode),
          h('td', {}, niceDate(r.date)),
          h('td', {}, cur.id === 'unsorted' ? h('div', { class: 'iris-muted' }, [r.appr, r.conf, r.status].filter(Boolean).join(' · ')) : null,
            h('button', { type: 'button', class: 'iris-btn iris-sec', 'data-iris-goes': 'record', onclick: open(r) }, cur.verb)))));
        panel.append(h('table', { class: 'iris-table' }, h('thead', {}, h('tr', {}, h('th', {}, 'Applicant'), h('th', {}, 'Intake'), h('th', {}, 'Came in by'), h('th', {}, 'App date'), h('th', {}, 'Next step'))), tb));
      }
      const n = m.rows.length;
      panel.append(h('p', { class: 'iris-muted', style: 'margin-top:16px' }, 'Showing ' + n + ' application' + (n === 1 ? '' : 's') + ' AIMS loaded with the current search (Application Status: ' + m.appStatusText + ').'));
      const host = document.body; const fOpen = host.classList.contains('iris-show-filters'), gOpen = host.classList.contains('iris-show-grid');
      panel.append(h('div', { class: 'iris-row' },
        h('button', { type: 'button', class: 'iris-btn iris-sec', 'aria-expanded': String(fOpen), onclick: (e) => { const on = host.classList.toggle('iris-show-filters'); e.currentTarget.setAttribute('aria-expanded', String(on)); } }, 'Search and filters'),
        h('button', { type: 'button', class: 'iris-btn iris-sec', 'aria-expanded': String(gOpen), onclick: (e) => { const on = host.classList.toggle('iris-show-grid'); e.currentTarget.setAttribute('aria-expanded', String(on)); } }, 'Show AIMS table')));
    };
    draw();
    return panel;
  }
  const LIST_HIDE = `
body:not(.iris-show-filters) td.legacy-grid-mobile-host > table.clsTableSearchDefault:not(#Table1),
body:not(.iris-show-filters) td.legacy-grid-mobile-host > div[id$="_PnProgType"],
body:not(.iris-show-filters) td.legacy-grid-mobile-host > div[id$="_PnCboAppStatus"],
body:not(.iris-show-filters) td.legacy-grid-mobile-host > div[id$="_PnSalesConsultant"],
body:not(.iris-show-grid) table[id$="_CtrlAppSearch1_GVResult"]{display:none!important}
td.legacy-grid-mobile-host > table#Table1{display:none}
body:not(.iris-show-grid) select[id$="_CtrlAppSearch1_cboNewProgTypeTop"],body:not(.iris-show-grid) input[id$="_CtrlAppSearch1_BnNewTop"]{display:none!important}`;

  // ---------- application record (D95): frozen overview, joined cards, Records panel ----------
  const PATH = [
    { id: 'received', label: 'Received' }, { id: 'decide', label: 'Decide' }, { id: 'letter', label: 'Offer letter' },
    { id: 'answer', label: 'Family’s answer' }, { id: 'contract', label: 'Contract' }, { id: 'fees', label: 'Fees' }, { id: 'enrol', label: 'Enrol' }];
  const A = (suffix) => () => $('[id$="_CtrlAppACA1_' + suffix + '"]');
  const T = (suffix) => () => $('[id$="_ASPxPageTabMain_' + suffix + '"]');
  const HIDE_IDS = ['BnSubmitApproval', 'BnApproveApp', 'BnRejectApp', 'BnConfirmOK', 'BnConfirmReject', 'BnConvertEnrolT', 'BnPrintAppForm', 'BtnOnlineApp',
    'BnSaveT', 'BnCancelT', 'BnClearT', 'BnBackT', 'BnRefreshT', 'BnCancel', 'BnClear', 'BnBack', 'BnRefresh', 'bnSave'];
  const UP = () => $('[id$="_CtrlAppACA1_UpdatePanel1"]') || $('[id$="_CtrlAppACA1"]') || (STU_REC ? $('[id$="_ContentPlaceHolder1_UpdatePanel1"]') : null) || (ENR_REC ? $('[id$="_CtrlEnrolACA1_UpdatePanel1"]') : null) || null;
  const REQ_RE = /\*+\s*(required)?\s*$/;
  const isCtl = (e) => e.matches('input,select,textarea') && !/^(hidden|submit|button|image|reset)$/i.test(e.type || '') && !e.closest('.iris-gen,.iris-ov,.iris-rp,.iris-bar,.iris-dlg,.iris-trk,.iris-pf,.iris-loo') && !e.classList.contains('iris-c-hide');
  const labelName = (td) => txt(td).replace(/\s*required$/i, '').replace(/\s*\(.*?\)\s*/g, ' ').replace(/[*:]+\s*$/, '').replace(/\s+/g, ' ').trim();
  const visibleRow = (td, scope) => { for (let n = td; n && n !== scope; n = n.parentElement) { if (n.style && n.style.display === 'none') return false; if (n.hidden) return false; if (n.nodeType === 1 && n !== td && getComputedStyle(n).display === 'none') return false; } return true; };

  // a required field: filled or not, and the control to focus
  function fieldState(labelTd) {
    const cell = labelTd.nextElementSibling; const ctls = cell ? $$('input,select,textarea', cell).filter(isCtl) : [];
    const name = labelName(labelTd);
    if (!ctls.length) return { name, empty: !txt(cell || document.createElement('i')), ctl: null, emptyCtls: [] };
    const seenRadio = new Set(); const emptyCtls = [];
    for (const c of ctls) {
      let filled;
      if (c.type === 'radio') { if (seenRadio.has(c.name)) continue; seenRadio.add(c.name); filled = ctls.some(r => r.type === 'radio' && r.name === c.name && r.checked); }
      else if (c.type === 'checkbox') filled = c.checked;
      else if (c.tagName === 'SELECT') { const o = c.options[c.selectedIndex]; filled = !!o && o.value !== '' && !/^--\s*select\s*--$/i.test(o.text.trim()); }
      else filled = val(c) !== '';
      if (!filled) emptyCtls.push(c);
    }
    return { name, empty: emptyCtls.length > 0, ctl: emptyCtls[0] || null, emptyCtls };
  }
  function requiredIn(scope) {
    return $$(LAB, scope).filter(td => notOurs(td) && REQ_RE.test(td.textContent) && visibleRow(td, scope)).map(td => ({ td, ...fieldState(td) }));
  }
  const heading = (el) => { const td = el.matches && el.matches('td.clsFormSubHeader') ? el : (el.querySelector && el.querySelector('td.clsFormSubHeader')); return td || null; };
  const firstRowHeading = (el) => { const tb = el.tagName === 'TABLE' ? el : el.querySelector('table'); const tr = tb && tb.rows && tb.rows[0]; return tr && tr.cells[0] && tr.cells[0].classList.contains('clsFormSubHeader') ? tr.cells[0] : null; };
  const hdText = (td) => { const c = td.cloneNode(true); c.querySelectorAll('.iris-card-st').forEach(x => x.remove()); return (c.textContent || '').replace(/\s+/g, ' ').trim(); };
  // sections: runs of AIMS's sibling elements between the table that holds the buttons and the tab control
  function readRuns(up) {
    const tc = tabControl(); const kids = Array.from(up.children).filter(e => notOurs(e) && !e.classList.contains('iris-gen') && /^(TABLE|DIV)$/.test(e.tagName) && e !== tc && !e.contains(tc) && !e.closest('.iris-gen'));
    const btnTable = A('BnSaveT')() && A('BnSaveT')().closest('table');
    const cut = tc ? kids.filter(e => !!(e.compareDocumentPosition(tc) & Node.DOCUMENT_POSITION_FOLLOWING)) : kids;
    const runs = []; let cur = null;
    for (const e of cut) {
      if (e === btnTable || e.contains(btnTable)) continue;
      if (e.querySelector('[id$="_CtrlAppACA1_BnAppProg"]') && !e.querySelector('td.clsFormSubHeader') && $$('input,select,textarea', e).every(c => /_BnAppProg$/.test(c.id))) continue; // Apply for Programme is the Programme card now
      if (!e.querySelector('input,select,textarea,td.clsFormSubHeader,td[class*="Label"]') && !firstRowHeading(e)) continue; // spacers, empty panels
      const hd = firstRowHeading(e);
      if (hd || !cur) { cur = { name: hd ? hdText(hd).replace(/\s*\(.*\)\s*$/, '').trim() : 'Student', hd, els: [] }; runs.push(cur); }
      cur.els.push(e);
    }
    runs.forEach(r => { r.scope = r.els; r.req = r.els.flatMap(e => requiredIn(e)); });
    return runs;
  }
  function readPanes(m) {
    const out = {}; Object.keys(m.tabs).forEach(n => { const i = m.tabs[n]; const pane = document.getElementById(m.tcId + '_C' + i); out[n] = { i, pane, req: pane ? requiredIn(pane) : [] }; });
    return out;
  }
  const plur = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const MONTHS_LONG = MONTHS;
  const ageOf = (s) => { const d = parseDate(s); if (!d) return null; const t = new Date(); let a = t.getFullYear() - d.y; if (t.getMonth() + 1 < d.m || (t.getMonth() + 1 === d.m && t.getDate() < d.d)) a--; return a; };
  function byLabel(re) {
    const td = $$(LAB, UP() || document).find(t => notOurs(t) && re.test(labelName(t))); const cell = td && td.nextElementSibling; if (!cell) return '';
    const c = $$('input,select,textarea', cell).filter(isCtl)[0]; if (!c) return txt(cell);
    return c.tagName === 'SELECT' ? selText(c) : (c.type === 'radio' ? (($$('input[type=radio]', cell).find(r => r.checked) || {}).value || '') : val(c));
  }

  function readApp() {
    const need = { 'App ID': A('txtAppID')(), 'Full Name': A('txtFullname')(), 'Approval Status': T('cboApprStatus')(), 'Confirmation Status': T('cboConfirmStatus_I')(),
      'Application Status': T('cboAppStatus')(), 'tab control': $('[id$="_CtrlAppACA1_ASPxPageTabMain"]'), 'Save button': A('BnSaveT')(), 'form area': UP() };
    const isNew = !val(need['App ID']);
    const pend = /^(pending submission)?$/i.test(selText(need['Approval Status'])); // the confirmation status only matters after the offer
    const must = isNew ? ['App ID', 'Full Name', 'tab control', 'Save button', 'form area'] : Object.keys(need).filter(k => !(pend && k === 'Confirmation Status'));
    const lack = must.filter(k => !need[k]); if (lack.length) return { missing: lack.join(', ') };
    const tc = need['tab control'];
    const tabs = {}; for (let i = 0; i < 40; i++) { const t = document.getElementById(tc.id + '_T' + i + 'T') || document.getElementById(tc.id + '_AT' + i); if (t) { const n = txt(t) || t.textContent.trim(); if (n) tabs[n.replace(/\s+/g, ' ')] = i; } }
    const ctr = (() => {
      const hdr = $('[id*="CtrlAppStudContract1"][id*="DXHeadersRow0"]'); const cols = {};
      if (hdr) Array.from(hdr.cells).forEach((c, i) => { const t = htxt(c); if (t && !(t in cols)) cols[t] = i; });
      return $$('tr[id*="CtrlAppStudContract1"][id*="DXDataRow"]').map(tr => { const g = (n) => cols[n] !== undefined ? txt(tr.cells[cols[n]]) : '';
        return { no: g('Contract No.'), appr: g('Approval Status'), signed: g('Signed Date'), void: /^y/i.test(g('Void?')) }; });
    })();
    const docs = $$('tr[id*="GVResultAppFolder_DXDataRow"]').map(tr => ({ subject: txt(tr.cells[3]), category: txt(tr.cells[4]) }));
    const tpl = selText(T('cboConfLetterDocTemplate')());
    const m = {
      isNew, tcId: tc.id, tabs, appId: val(need['App ID']), name: val(need['Full Name']), appr: selText(need['Approval Status']), conf: val(need['Confirmation Status']),
      status: selText(need['Application Status']), intake: txt(T('lblIntakeID')()), appDate: val(A('ASPxDateEdAppDate_I')()),
      loo: val(T('txtConfLetterRefNo')()), replyDue: val(T('ASPxDateEdOfferReplyDueDate_I')()), issue: val(T('ASPxDateEdConfLetterDate_I')()), template: tpl,
      cond: !!(T('chkIsCondOffer')() || {}).checked, condText: val(T('txtOfferCond')()), mode: selText(T('cboAppFrmRecMode')()),
      parent: selText(A('cboPURID')()), email: val(A('txtEMail')()), mobile: val(A('txtMobile')()),
      dob: byLabel(/^Date of Birth$/i), nat: byLabel(/^Nationality$/i), res: byLabel(/^Resident Status$/i),
      contracts: ctr, docs: docs.length, prog: (() => { const e = T('lblProg')() || T('lblProgID')(); return e ? txt(e) : ''; })(),
      off: PROXIED.map(f => { const t = f(); return !t ? 'x' : (isOff(t) ? '1' : '0'); }).join(''),
      hasO1: !!oth1(), o1: val(oth1()), o1Label: oth1Name(), driveGen: driveUi.genApp === val(need['App ID']), driveNote: driveUi.note, driveStat: driveUi.stat && driveUi.stat.app === val(need['App ID']) ? driveUi.stat.kind : '',
      fileNote: driveUi.fileNote && driveUi.fileNote.app === val(need['App ID']) ? driveUi.fileNote.text : '',
      aimsMsg: (() => { const e = A('lblMsg')(); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; })(),
      ci: SITE.contract ? contractState(val(need['App ID'])) : null, reb: SITE.contract ? val(oth3()) : '', ciNote: ciUi.note && ciUi.note.app === val(need['App ID']) ? ciUi.note.text : '' }; // AIMS's red message line sits in its action table, which is hidden
    const up = need['form area']; const runs = readRuns(up); const panes = readPanes(m);
    m._runs = runs; m._panes = panes; m._docs = docs;
    m.hasProg = !!A('BnAppProg')() && (isNew || /^(pending submission)?$/i.test(m.appr));
    m.progGap = (m.hasProg || (!isNew && /^pending submission$/i.test(m.appr) && isOff(A('BnSubmitApproval')()))) && !m.intake; // AIMS can drop its Apply for Programme button (live APP100006): a missing intake still counts
    m._gapList = readGaps(m); m.gaps = m._gapList.map(x => x.label + '|' + x.section + '|' + x.note);
    m.sections = runs.map(r => ({ name: r.name, empty: isNew ? m._gapList.filter(x => x.section === r.name).length : r.req.filter(x => x.empty).length, total: r.req.length }));
    m.records = isNew ? [] : Object.keys(tabs).map(n => ({ name: n, empty: panes[n].req.filter(x => x.empty).length, total: panes[n].req.length }));
    const all = [...runs.flatMap(r => r.req), ...Object.values(panes).flatMap(p => p.req)];
    const el = [];
    runs.forEach(r => r.req.forEach(x => { if (x.empty) el.push({ name: x.name, ctl: x.ctl, section: r.name }); }));
    Object.keys(panes).forEach(n => panes[n].req.forEach(x => { if (x.empty) el.push({ name: x.name, ctl: x.ctl, section: 'Records, ' + n }); }));
    m._emptyList = el; m.empties = el.map(x => x.name); m.emptyIn = el.map(x => x.section); m._emptyCtl = el.map(x => x.ctl);
    m.dirty = isDirty();
    return m;
  }
  const PROXIED = [A('BnSubmitApproval'), A('BnApproveApp'), A('BnRejectApp'), A('BnConfirmOK'), A('BnConfirmReject'), A('BnConvertEnrolT'), A('BnPrintAppForm'), A('BtnOnlineApp'),
    A('BnSaveT'), A('BnCancelT'), A('BnClearT'), A('BnBackT'), A('BnRefreshT'),
    T('BnGetLOONo'), T('BnSavePrintConfLetter'), T('BnEMailConfLetter'), T('CtrlAppStudContract1_lBnNewStudContractTop')];
  function currentStep(m) {
    if (m.isNew) return { id: 'received', isNew: true };
    const a = m.appr.toLowerCase(), c = m.conf.toLowerCase(), s = m.status.toLowerCase();
    if (/^(all )?enrolled$/.test(s)) return { id: 'enrol', allDone: true };
    const stop = /cancel/.test(s) ? 'Cancelled' : (/reject/.test(s) ? 'Rejected' : null);
    const step = currentByApproval(a, c, m);
    return stop ? { id: step.id, bad: true, badLabel: stop } : step;
  }
  const submitClosed = () => { const s = A('BnSubmitApproval')(), y = A('BnApproveApp')(); return isOff(s) && !!y && !isOff(y); };
  function currentByApproval(a, c, m) {
    // D168: AIMS can leave a record at Pending Submission with its own Submit off for good and Approve on (D115, D118). With nothing left
    // to fill, the only way on is AIMS's Approve or Reject, so the record is at Decide; with a gap it stays here and names the gap. Only while the application itself is Pending (never Closed, Rejected...).
    if (a === 'pending submission' && /^(pending)?$/i.test(m.status) && submitClosed() && !todo(m).length) return { id: 'decide', unsent: true };
    if (a === 'pending submission' || (a === '' && c === '')) return { id: 'received' };
    if (a.includes('reject')) return { id: 'decide', bad: true };
    if (a === 'pending approval') return { id: 'decide' };
    if (c.includes('reject')) return { id: 'answer', bad: true };
    if (c === 'confirmed') return { id: m.contracts.some(k => /^approved$/i.test(k.appr) && !k.void) ? 'enrol' : 'contract' };
    if (a === 'approved') return { id: m.loo ? 'answer' : 'letter' };
    return { id: 'received', bad: true, badLabel: 'Status not recognised' };
  }

  // ---- unsaved changes: the values now against the values at load (or at the last Save click) ----
  let baseSnap = null, prevBase = null, prevT = null;
  // a Save or discard makes the current values the saved ones at once; if AIMS's request then fails, the earlier baseline comes back so edits are not shown as saved
  let armAt = 0; // one press arms once: the panel's click and AIMS's own click listener both arm, and the second must not take the edited values as the earlier baseline
  const armBase = () => { if (!(prevBase !== null && Date.now() - armAt < 1000)) prevBase = baseSnap; armAt = Date.now(); baseSnap = snap(); clearTimeout(prevT); prevT = setTimeout(() => { prevBase = null; }, 15000); };
  // live 8 Dec 2026: AIMS's answer to a Save changes its own fields (txtChangedDate, hidden state), so a save that worked takes the values it returns as the saved ones
  const endReq = (sender, args) => { if (prevBase === null) return; if (args && args.get_error && args.get_error()) { baseSnap = prevBase; if (args.set_errorHandled) args.set_errorHandled(false); } else baseSnap = snap(); prevBase = null; setTimeout(forceRender, 0); };
  try { if (window.Sys && Sys.WebForms && Sys.WebForms.PageRequestManager) Sys.WebForms.PageRequestManager.getInstance().add_endRequest(endReq); } catch (e) { /* no async postbacks */ }
  function snapPairs() {
    const up = UP(); if (!up) return [];
    return $$('input,select,textarea', up).filter(isCtl).map(e => [e.id || e.name || '?', String(e.type === 'checkbox' || e.type === 'radio' ? (e.checked ? 1 : 0) : e.value)]);
  }
  const snapOf = (pairs) => pairs.map(p => p[0] + '=' + p[1]).join('\n');
  function snap() { return snapOf(snapPairs()); }
  function isDirty() { if (baseSnap === null) return false; return snap() !== baseSnap; }
  const SAVE_ID = /_(BnSaveT|BnSaveCont2?)$/;

  // ---- D119: AIMS's intake window (frmAppProgExt.aspx) ----
  // Its first intake Save sets Pending Approval in AIMS, but this page keeps the status it was loaded with, and every record Save, Submit,
  // Approve or Reject posts that status back (D118). So while the window is open the record's writes wait. Closed by its Close button,
  // AIMS writes the intake into the record and runs its own refresh (fnReloadIntakeID). Closed any other way (its x), that refresh would
  // re-show the stale page (live 10 Dec 2026), so the record is loaded fresh from its own address instead. Nothing is written by the script.
  const INTAKE_PAGE = /frmAppProgExt\.aspx/i;
  const WRITE_ID = /_(BnSaveT|bnSave|BnSaveCont\d*|BnSubmitApproval|BnApproveApp|BnRejectApp|BnAppProg)$/; // BnAppProg saves the record before opening the window
  const KEPT_KEY = 'iris-intake-unsaved'; // ids and saved values of fields edited before the refresh (AIMS posts the typed values back)
  const intake = { win: null, state: null, poll: null, leaving: false, closeT: null, failT: null };
  // this tab saw an intake window for this App ID and the record has not been refreshed by AIMS's Close or a fresh load since:
  // kept over the record's own postbacks (Refresh, a dropdown, F5), which re-show the stale status (2 h limit)
  const SEEN_KEY = 'iris-intake-seen', FRESH_KEY = 'iris-intake-fresh', SEEN_MS = 7200000;
  const ssGet = (k) => { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const ssSet = (k, v) => { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* only in-page then */ } };
  const myApp = () => { const e = A('txtAppID')(); return e ? val(e) : ''; };
  const sameApp = (a) => { const me = myApp(); return !a || !me || a === me; };
  const guardWhy = () => intake.state === 'open' ? 'Intake window open' : intake.state === 'reloading' ? 'Reloading from AIMS\u2026' : intake.state === 'failed' ? 'Reload from AIMS before you save' : intake.state === 'stale' ? 'This page shows the old Approval Status' : null;
  function setIntake(st) { if (intake.state === st) return; intake.state = st; forceRender(); }
  const isClosed = (w) => { try { return !w || w.closed; } catch (e) { return true; } };
  function watchIntake(w) {
    if (isClosed(w) || intake.leaving) return; wrapRefresh();
    intake.win = w; clearTimeout(intake.closeT); intake.closeT = null; setIntake('open'); ssSet(SEEN_KEY, { app: myApp(), t: Date.now() });
    if (!intake.poll) intake.poll = setInterval(checkIntake, 400);
  }
  function checkIntake() {
    if (!isClosed(intake.win)) return;
    clearInterval(intake.poll); intake.poll = null; intake.win = null;
    if (intake.leaving) return; // AIMS's Close has already asked for the refresh
    if (!freshUrl()) { setIntake(null); return; } // no App ID to load: as AIMS is today
    setIntake('reloading');
    // a Save pressed in the window just before its x may still be landing in AIMS (E285): load a moment later.
    // Edits typed here while the window was open would be lost by a fresh load, so then Liang decides (stale notice).
    intake.closeT = setTimeout(() => { intake.closeT = null; if (intake.leaving || intake.win) return; if (isDirty()) setIntake('stale'); else reloadFresh(); }, 1500);
  }
  // the record's own address, loaded with GET (never a re-post of the page): AIMS renders the status and intake it holds
  const freshUrl = () => { const id = myApp(); if (!id) return null; try { const u = new URL(location.href); u.search = '?strID=' + encodeURIComponent(id); u.hash = ''; return u.href; } catch (e) { return null; } };
  function reloadFresh() {
    const u = freshUrl(); if (!u) { setIntake(null); return; }
    intake.leaving = true; ssSet(KEPT_KEY, null); ssSet(FRESH_KEY, { app: myApp(), t: Date.now() }); setIntake('reloading');
    clearTimeout(intake.failT);
    intake.failT = setTimeout(() => { intake.leaving = false; if (!isClosed(intake.win)) setIntake('open'); else setIntake('failed'); }, 10000);
    location.replace(u);
  }
  const focusIntake = () => { try { if (intake.win) intake.win.focus(); } catch (e) { /* gone */ } };
  function keepUnsaved() {
    try {
      if (!isDirty()) { sessionStorage.removeItem(KEPT_KEY); return; }
      const pairs = snapPairs(); const was = baseValues(pairs);
      const fields = {}; pairs.forEach(([k, v]) => { if (Object.prototype.hasOwnProperty.call(was, k) && was[k] !== v) fields[k] = was[k]; });
      sessionStorage.setItem(KEPT_KEY, JSON.stringify({ app: myApp(), t: Date.now(), fields: fields }));
    } catch (e) { /* the edits stay in their fields; only the unsaved mark is lost */ }
  }
  // the saved value of each control in the baseline text (controls in the same order; a value may hold line breaks, e.g. a textarea)
  function baseValues(pairs) {
    const out = {}; const b = baseSnap || ''; const at = [];
    let pos = 0; for (let i = 0; i < pairs.length; i++) { const k = pairs[i][0]; const j = i === 0 ? (b.startsWith(k + '=') ? 0 : -1) : b.indexOf('\n' + k + '=', pos);
      if (j < 0) return {}; at.push([k, j + (i === 0 ? 0 : 1)]); pos = j + 1; }
    at.forEach(([k, j], i) => { const end = i + 1 < at.length ? at[i + 1][1] - 1 : b.length; out[k] = b.slice(j + k.length + 1, end); });
    return out;
  }
  // the baseline after AIMS's refresh: edited fields keep their earlier saved values, so the edits still show as unsaved (AC5)
  function baseWithKept() {
    let k = null; try { k = JSON.parse(sessionStorage.getItem(KEPT_KEY) || 'null'); sessionStorage.removeItem(KEPT_KEY); } catch (e) { k = null; }
    const pairs = snapPairs();
    if (!k || !k.fields || k.app !== myApp() || Date.now() - k.t > 60000) return snapOf(pairs);
    return snapOf(pairs.map(([n, v]) => [n, Object.prototype.hasOwnProperty.call(k.fields, n) ? k.fields[n] : v]));
  }
  function wrapRefresh() {
    const f = window.fnReloadIntakeID; if (typeof f !== 'function' || f.irisWrapped) return; // wrapped again if AIMS defines it anew
    const w = function () {
      intake.leaving = true; keepUnsaved(); ssSet(SEEN_KEY, null); clearTimeout(intake.closeT); intake.closeT = null; setIntake('reloading');
      clearTimeout(intake.failT);
      intake.failT = setTimeout(() => { // still here: AIMS did not reload the page
        intake.leaving = false; // the kept edits stay (60 s, this App ID): a page that is only slow still shows them as unsaved
        if (!isClosed(intake.win)) setIntake('open'); else setIntake('failed');
      }, 10000);
      return f.apply(this, arguments);
    };
    w.irisWrapped = true; window.fnReloadIntakeID = w;
  }
  function guardEl() {
    const st = intake.state; if (!st) return null;
    if (st === 'open') return h('div', { class: 'iris-rp-box iris-guard', role: 'alert' }, h('p', {}, 'The intake window is still open. Close it (its Close button or the window\u2019s \u00d7) and Iris reloads this application from AIMS before you save, so the new Approval Status is kept.'),
      h('button', { type: 'button', class: 'iris-link', onclick: focusIntake }, 'Go to intake window'));
    if (st === 'reloading') return h('div', { class: 'iris-rp-box iris-guard', role: 'alert' }, h('p', {}, 'Reloading from AIMS\u2026'));
    if (st === 'stale') return h('div', { class: 'iris-rp-box iris-guard', role: 'alert' }, h('p', {}, 'The intake window was closed without its Close button, so this page still shows the old Approval Status. Reload it from AIMS before you save. Your unsaved changes on this page will be lost.'),
      h('button', { type: 'button', class: 'iris-link', onclick: reloadFresh }, 'Reload from AIMS'));
    return h('div', { class: 'iris-rp-box iris-guard', role: 'alert' }, h('p', {}, 'AIMS did not reload this application. Reload it before you save.'),
      h('button', { type: 'button', class: 'iris-link', onclick: reloadFresh }, 'Reload now'));
  }
  // the narrow bar has no right panel, so its line carries the notice's action too
  const guardAct = () => intake.state === 'open' ? h('button', { type: 'button', class: 'iris-link', onclick: focusIntake }, 'Go to intake window')
    : intake.state === 'failed' ? h('button', { type: 'button', class: 'iris-link', onclick: reloadFresh }, 'Reload now')
    : intake.state === 'stale' ? h('button', { type: 'button', class: 'iris-link', onclick: reloadFresh }, 'Reload from AIMS') : null;
  const guardLine = (cls) => !guardWhy() ? null : cls === 'bar' ? h('span', { class: 'iris-unsaved iris-guard-line', role: 'status' }, guardWhy(), ' ', guardAct())
    : h('p', { class: 'iris-pf-un iris-guard-line', role: 'status' }, guardWhy());

  // ---- jumping ----
  // what is frozen at the top: the stage track on wide windows, the overview band on narrow ones
  const topOff = () => { const o = [$('.iris-trk'), $('.iris-ov')].find(e => e && e.offsetHeight > 0); if (!o) return 0; return (parseFloat(getComputedStyle(root).getPropertyValue('--iris-top')) || 0) + o.offsetHeight; }; // where the frozen band ends once it is stuck
  const focusEl = (e) => { if (!e) return; if (!e.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(e.tagName)) e.tabIndex = -1; try { e.focus({ preventScroll: true }); } catch (err) { /* not focusable */ } };
  function reveal(el, tall) {
    const ob = topOff(); const r = el.getBoundingClientRect(); const room = window.innerHeight - ob;
    const y = tall && tall.getBoundingClientRect ? tall.getBoundingClientRect() : null;
    let target;
    if (r.height > room - 32) target = r.top - (ob + 16); // taller than the window: its top just under the track
    else if (y && r.bottom - y.top <= room - 16) target = y.top - (ob + 16); // heading and field both fit: heading at the top
    else {
      target = r.top - (ob + Math.max(24, (room - r.height) / 3)); // the field comfortably on screen
      if (y) { const hTop = y.top - target, hBot = y.bottom - target; // never leave the heading half under the frozen overview
        if (hTop < ob && hBot > 0) { const t2 = y.bottom; if (r.bottom - t2 <= window.innerHeight - 8) target = t2; else target = y.top - (ob + 16); } }
    }
    window.scrollTo({ top: Math.max(0, window.scrollY + target), behavior: 'instant' });
  }
  function jumpToRun(name) {
    const m = readApp(); if (m.missing) return; const run = m._runs.find(r => r.name === name); if (!run) return;
    const first = run.req.find(x => x.empty && x.ctl); const e0 = run.els[0]; const pv = e0 && e0.previousElementSibling; const head = pv && pv.classList.contains('iris-run-h') ? pv : e0;
    reveal(first ? first.ctl : head, head);
    setTimeout(() => { if (head && head.isConnected && (!first || !(function () { const r = first.ctl.getBoundingClientRect(); return r.top >= topOff() && r.bottom <= window.innerHeight; })())) { const d = head.getBoundingClientRect().top - (topOff() + 16); if (Math.abs(d) > 2) window.scrollTo({ top: Math.max(0, window.scrollY + d), behavior: 'instant' }); } }, 120);
    if (first) { try { first.ctl.focus({ preventScroll: true }); } catch (e) { /* not focusable */ } } else focusEl(head);
  }
  function jumpToTab(name) {
    const m = readApp(); if (m.missing) return; const i = m.tabs[name]; if (i === undefined) return;
    const li = document.getElementById(m.tcId + '_T' + i), a = document.getElementById(m.tcId + '_T' + i + 'T');
    if (li && a && getComputedStyle(li).display !== 'none') a.click();
    setTimeout(() => {
      const tcEl = document.getElementById(m.tcId); const mm = readApp(); if (mm.missing) return; const p = mm._panes[name]; const first = p && p.req.find(x => x.empty && x.ctl);
      reveal(first ? first.ctl : tcEl, tcEl);
      if (first) { try { first.ctl.focus({ preventScroll: true }); } catch (e) { /* not focusable */ } }
      else focusEl(tcEl.querySelector('[id*="_ASPxPageTabMain_AT"] a, a[id*="_ASPxPageTabMain_AT"], [id*="_ASPxPageTabMain_AT"]') || tcEl);
    }, 60);
  }
  // Records: the first tab with an empty required field, else the open tab
  function jumpToRecords() { const m = readApp(); if (m.missing) return; const n = Object.keys(m._panes).find(k => m._panes[k].req.some(x => x.empty && x.ctl));
    if (n) { jumpToTab(n); return; } const tcEl = document.getElementById(m.tcId); if (!tcEl) return; reveal(tcEl, tcEl); focusEl(tcEl.querySelector('[id*="_ASPxPageTabMain_AT"] a, a[id*="_ASPxPageTabMain_AT"], [id*="_ASPxPageTabMain_AT"]') || tcEl); }
  function jumpToCtl(c) { const m = readApp(); if (m.missing || !c || !c.isConnected) return;
    const p = Object.values(m._panes).find(x => x.pane && x.pane.contains(c)); const wasShut = p && getComputedStyle(p.pane).display === 'none';
    if (wasShut) { const a = document.getElementById(m.tcId + '_T' + p.i + 'T'); if (a) a.click(); }
    setTimeout(() => { const mm = readApp(); const run = !mm.missing && mm._runs.find(r => r.req.some(x => x.ctl === c)); reveal(c, run ? run.els[0] : null); try { c.focus({ preventScroll: true }); } catch (e) { /* ok */ } }, 60); }
  const jumpToFirstEmpty = () => { const m = readApp(); if (!m.missing && m._emptyList[0]) jumpToCtl(m._emptyList[0].ctl); };
  const openTab = (m, name) => jumpToTab(name);

  // ---- dialogs (native <dialog>; Escape closes) ----
  function dialog(title, body, buttons, cls) {
    $$('.iris-dlg').forEach(d => { try { d.close(); } catch (e) { /* ok */ } d.remove(); });
    const fi = buttons.findIndex(b => b.focus); // D122: a button marked focus starts focused (Cancel, on a status write)
    const d = h('dialog', { class: 'iris-dlg ' + (cls || ''), 'aria-label': title }, h('h2', {}, title), ...body, h('div', { class: 'iris-row iris-dlg-btns' }, buttons.map(b => h('button', { type: 'button', class: 'iris-btn ' + (b.maroon ? 'iris-pri' : b.primary ? 'iris-navy' : 'iris-neu'), onclick: () => { d.close(); d.remove(); if (b.run) b.run(); } }, b.label))));
    d.addEventListener('close', () => d.remove());
    document.body.append(d); d.showModal(); const f = (fi >= 0 && $$('.iris-dlg-btns .iris-btn', d)[fi]) || $$('.iris-btn', d).find(b => /^Keep( editing| application)?$/.test(b.textContent)) || d.querySelector('.iris-btn'); if (f) f.focus(); // a question about losing edits starts on the safe answer
    return d;
  }
  const clickAims = (find) => { const t = find(); if (t && !isOff(t)) { t.click(); return true; } return false; };
  // Save and discard: the values become the saved baseline only if AIMS's own button was really there to click
  const clickArmed = (find) => { const t = find(); if (!t || isOff(t)) return false; armBase(); t.click(); return true; };
  function guardedDiscard(find, verb) { // Cancel, Clear, Back, Refresh: ask first while there are unsaved edits
    return () => {
      if (!isDirty()) { clickAims(find); return; }
      dialog('Discard unsaved changes?', [h('p', {}, 'Your edits on this application have not been saved.')], [
        { label: 'Save changes', primary: true, run: () => doSave(false) },
        { label: 'Discard and ' + verb.toLowerCase(), run: () => { clickArmed(find); forceRender(); } },
        { label: 'Keep editing' }]);
    };
  }
  // D100 (AC7): AIMS's Cancel carries its own confirmation ("Confirm to cancel?", like Approve, Reject and Delete; Back, Clear and Refresh have none),
  // so it is treated as cancelling the application: only in Actions, behind this question, never beside Save.
  function cancelApplication(m) {
    return () => {
      const mm = readApp(); const nm = (mm.missing ? m.name : mm.name) || m.appId; const dirty = isDirty();
      const back = () => { const b = $('.iris-act'); if (b) b.focus(); };
      // clickAims, not clickArmed: if the user answers No to AIMS's own question, nothing was sent and the unsaved baseline must stay
      dialog('Cancel ' + nm + '’s application?', [h('p', { class: 'iris-muted' }, 'This clicks AIMS’s own Cancel button, which cancels the application and asks you to confirm once more.' + (dirty ? ' Your unsaved edits are not kept.' : ''))],
        [...(dirty ? [{ label: 'Save changes', primary: true, run: () => doSave(false) }] : []), { label: 'Cancel application', maroon: true, run: () => { clickAims(A('BnCancelT')); } }, { label: 'Keep application', run: back }]);
    };
  }
  // D122: Approve and Reject ask once, here. The press clicks AIMS's own hidden button and, for that click only, answers AIMS's own
  // question yes when its text is exactly AIMS's Approve/Reject question; any other question in the click reaches the browser.
  // A marker (App ID, verb, name, time) lets the reloaded record show the toast when its Approval Status says the press worked.
  const DECIDE = {
    Approve: { q: /^\s*Confirm to Approve Application\?\s*$/, st: /^approved$/i, done: 'approved', busy: 'Approving…', body: 'AIMS will mark it Approved. Next: Letter of Offer.' },
    Reject: { q: /^\s*Confirm to Reject Application\?\s*$/, st: /^rejected$/i, done: 'rejected', busy: 'Rejecting…', body: 'AIMS will mark it Rejected.' } };
  const DECIDE_BACK_MS = 3000; // no page unload by then: AIMS's validators stopped the postback, so the buttons come back
  const DECIDE_LEFT_MS = 30000; // the page began to unload but is still here (Stop pressed, "Stay", an empty answer): the buttons come back
  let deciding = null;
  // Live 11 Dec 2026 (test APP100008): Approve and Reject sit in AIMS's UpdatePanel1, so AIMS answers in place (an async postback,
  // no page load): the status select changes, then AIMS's "Application Approved." / "Application Rejected." alert, then endRequest.
  // So the press waits for AIMS's endRequest and reads the status there. A full page load (if AIMS ever does one) keeps the marker path.
  const DECIDE_ASYNC_MS = 60000; // AIMS's request still running after this long: the buttons come back (its own message shows when it ends)
  const DECIDED_MSG = { Approve: /^\s*application approved\.?\s*$/i, Reject: /^\s*application rejected\.?\s*$/i };
  let decidedSwallow = null; // the verb whose AIMS success alert is swallowed: only during Iris's own press and 5 s after its answer
  { const oa = window.alert;
    window.alert = function (msg) { if (decidedSwallow && arguments.length === 1 && typeof msg === 'string' && DECIDED_MSG[decidedSwallow].test(msg)) return undefined; return oa.apply(window, arguments); }; }
  const prmOf = () => { try { return window.Sys && Sys.WebForms && Sys.WebForms.PageRequestManager ? Sys.WebForms.PageRequestManager.getInstance() : null; } catch (e) { return null; } };
  function pressDecision(verb, find, nm, app) {
    if (deciding) return; const t = find(); if (!t || isOff(t) || guardWhy() || isDirty()) { forceRender(); return; }
    const D = DECIDE[verb]; deciding = verb; decidedSwallow = verb;
    try { sessionStorage.setItem(DECIDE_KEY, JSON.stringify({ app: app, verb: verb, name: nm, at: Date.now() })); } catch (e) { /* no toast after a full reload then */ }
    forceRender();
    const prm = prmOf(); let leaving = false, done = false;
    const onLeave = () => { leaving = true; };
    const end = () => { done = true; window.removeEventListener('beforeunload', onLeave); if (prm) { try { prm.remove_endRequest(answered); } catch (e) { /* ok */ } }
      deciding = null; try { sessionStorage.removeItem(DECIDE_KEY); } catch (e) { /* ok */ } setTimeout(() => { if (!deciding) decidedSwallow = null; }, 5000); };
    const worked = () => D.st.test(selText(T('cboApprStatus')()));
    const toastIt = () => { try { showToast(Date.now(), TOAST_MS, { t: 'Application ' + D.done, s: 'AIMS ' + D.done + ' ' + (nm || app) + '’s application at ' + hhmm(new Date()) }); } catch (e) { /* no toast */ } };
    function answered(sender, args) { // AIMS's in-place answer
      if (done) return; try { if (prm && prm.get_isInAsyncPostBack()) return; } catch (e) { /* ok */ } // an older request ended; ours is still running
      end(); const err = args && args.get_error && args.get_error();
      if (!err) { baseSnap = snap(); prevBase = null; clearTimeout(prevT); } // AIMS's rewritten fields are the saved ones, however long it took
      if (!err && worked()) toastIt();
      setTimeout(forceRender, 0);
    }
    // no answer reached us: if no request ever ran (validators), the press changed nothing, so the baseline from the press stays and
    // nothing later may count edits as saved; if AIMS did record the decision (our handler missed it), say so
    const back = () => { if (done) return; end(); decidedSwallow = null; let busy = false; try { busy = !!(prm && prm.get_isInAsyncPostBack()); } catch (e) { /* ok */ }
      if (!busy) { prevBase = null; clearTimeout(prevT); if (worked()) toastIt(); } forceRender(); };
    window.addEventListener('beforeunload', onLeave);
    if (prm) { try { prm.add_endRequest(answered); } catch (e) { /* the timers below give the buttons back */ } }
    // set before the click, so a throw cannot leave the buttons stuck
    setTimeout(() => { if (done) return; let busy = false; try { busy = !!(prm && prm.get_isInAsyncPostBack()); } catch (e) { /* ok */ }
      if (busy) setTimeout(back, DECIDE_ASYNC_MS); else if (!leaving) back(); else setTimeout(back, DECIDE_LEFT_MS - DECIDE_BACK_MS); }, DECIDE_BACK_MS);
    armBase(); // AIMS's answer rewrites its own fields: a good answer makes them the saved values (endReq), so nothing shows as unsaved
    const oc = window.confirm;
    window.confirm = function (msg) { return arguments.length === 1 && typeof msg === 'string' && D.q.test(msg) ? true : oc.apply(window, arguments); };
    try { t.click(); } finally { window.confirm = oc; }
  }
  function confirmDecision(m, verb, find) {
    return () => {
      if (deciding) return;
      const mm = readApp(); const nm = (mm.missing ? m.name : mm.name) || m.appId; const app = (mm.missing ? m.appId : mm.appId) || ''; const empt = mm.missing ? [] : mm.empties;
      const body = [h('p', { class: 'iris-muted' }, DECIDE[verb].body)];
      const btns = [{ label: verb + ' application', maroon: true, run: () => pressDecision(verb, find, nm, app) }, { label: 'Cancel', focus: true }];
      if (verb === 'Approve' && empt.length) {
        body.push(h('p', {}, 'Approving leaves ' + plur(empt.length, 'required field') + ' empty:'), h('ul', {}, empt.map(n => h('li', {}, n))));
        btns.unshift({ label: 'Go to the first empty field', run: () => jumpToFirstEmpty() });
      }
      dialog(verb + ' ' + nm + '’s application?', body, btns);
    };
  }
  // the reloaded record: a fresh marker for this application and the status it asked for give the toast; the marker is used once
  function decisionToast() {
    const d = freshDecision(); try { sessionStorage.removeItem(DECIDE_KEY); } catch (e) { /* ok */ } // any record that loads uses it up
    const me = myApp(); if (!d || !me || d.app !== me) return;
    const D = DECIDE[d.verb]; if (!D || !D.st.test(selText(T('cboApprStatus')()))) return;
    try { showToast(Date.now(), TOAST_MS, { t: 'Application ' + D.done, s: 'AIMS ' + D.done + ' ' + (d.name || d.app) + '’s application at ' + hhmm(new Date()) }); } catch (e) { /* no toast */ }
  }

  // ---- the step's actions: used in the panel and in the narrow bar ----
  function stepActions(m, step, cur) {
    const off = (find) => { const t = find(); return !t ? 'Not available on this page in AIMS' : (isOff(t) ? 'AIMS has this switched off at this step' : null); };
    const a = (label, find, o) => ({ label, find, primary: !!(o && o.primary), why: off(find), run: (o && o.run) || (() => clickAims(find)) });
    if (step === 'received') return [a('Submit for Approval', A('BnSubmitApproval'), { primary: true }), a('Print Application Form', A('BnPrintAppForm')), a('Online Application Form', A('BtnOnlineApp'))];
    if (step === 'decide') return cur.bad && cur.id === 'decide' ? [] : [a('Approve Application', A('BnApproveApp'), { primary: true, run: confirmDecision(m, 'Approve', A('BnApproveApp')) }), a('Reject Application', A('BnRejectApp'), { run: confirmDecision(m, 'Reject', A('BnRejectApp')) })];
    if (step === 'letter') return [a('Get Reference No.', T('BnGetLOONo'), { primary: !m.loo }), a('Save and Print', T('BnSavePrintConfLetter')), a('Send Notification E-Mail', T('BnEMailConfLetter'))];
    if (step === 'answer') return [a('Student Accept Offer', A('BnConfirmOK'), { primary: true }), a('Student Reject Offer', A('BnConfirmReject'))];
    if (step === 'contract') return [a('New contract', T('CtrlAppStudContract1_lBnNewStudContractTop'), { primary: !m.contracts.length })];
    if (step === 'enrol') return [a('Convert to Enrolment', A('BnConvertEnrolT'), { primary: true })];
    return [];
  }
  const UNSAVED_NOTE = 'Save them (bottom of the left panel) before you approve or reject';
  const UNSAVED_BAR = 'Unsaved changes. Save them before you approve or reject.';
  const offWhy = (t) => !t ? 'Not available on this page in AIMS' : (isOff(t) ? 'AIMS has this switched off at this step' : null);
  const REJECTS = /^(Reject Application|Student Reject Offer)$/;
  // a stage button: maroon fill for the move forward, maroon outline for the move that stops it (D96: maroon means decide), neutral for the rest
  function actBtn(x, m, full) {
    const cls = 'iris-btn ' + (x.primary ? 'iris-pri' : (REJECTS.test(x.label) ? 'iris-sec' : 'iris-neu')) + (full ? ' iris-ar-full' : '');
    const busy = deciding && /^(Approve|Reject) Application$/.test(x.label); // D122: after the press, until the page reloads
    if (busy) return h('button', { type: 'button', class: cls, disabled: true, 'aria-busy': x.label.startsWith(deciding) ? 'true' : null }, x.label.startsWith(deciding) ? DECIDE[deciding].busy : x.label);
    const blocked = x.why || (/^((Approve|Reject) Application|Submit for Approval)$/.test(x.label) && guardWhy()) || (m.dirty && /^(Approve|Reject) Application$/.test(x.label) ? 'Save your changes first' : null);
    return h('button', { type: 'button', class: cls, disabled: blocked ? true : null, title: blocked, onclick: x.run }, x.label);
  }
  function saveBtn(m) { const why = guardWhy() || offWhy(A('BnSaveT')());
    return h('button', { type: 'button', class: 'iris-btn ' + (m.dirty ? 'iris-navy' : 'iris-neu'), disabled: why ? true : null, title: why, onclick: () => doSave(false) }, m.dirty ? 'Save changes' : 'Save'); }
  // Clear form always asks first, with or without unsaved edits
  function clearForm() {
    return () => { const dirty = isDirty();
      dialog('Clear this form?', [h('p', {}, 'This clears every field on the application.' + (dirty ? ' Your unsaved changes will be lost.' : ''))], [
        { label: 'Clear form', primary: true, run: () => { clickArmed(A('BnClearT')); forceRender(); } }, { label: dirty ? 'Keep editing' : 'Keep' }]); };
  }
  const clearBtn = () => { const why = offWhy(A('BnClearT')()); return h('button', { type: 'button', class: 'iris-btn iris-quiet', disabled: why ? true : null, title: why, onclick: clearForm() }, 'Clear form…'); };
  const quietBtn = (label, id) => { const why = offWhy(A(id)()); return h('button', { type: 'button', class: 'iris-btn iris-quiet', disabled: why ? true : null, title: why, onclick: guardedDiscard(A(id), label) }, label); };
  const countLine = (m) => m.empties.length ? plur(m.empties.length, 'required field') + ' empty' : 'All required fields filled';

  // ---- the stage track (frozen at the top), the profile panel (left) and the next-stage panel (right) ----
  const NEXT_WHEN = { received: 'when you send it for approval', decide: 'when you approve', letter: 'when the letter goes out', answer: 'when the family accepts', contract: 'when the contract is approved', fees: 'when the fees are settled' };
  function trackEl(m, cur, ci) {
    const d = parseDate(m.appDate); const lab = PATH[ci].label; let since = '', days = '';
    if (d && !cur.allDone && !m.isNew) { const t = new Date(); const n = Math.max(0, Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - new Date(d.y, d.m - 1, d.d)) / 86400000));
      since = ', since ' + d.d + ' ' + MONTHS[d.m - 1] + ' ' + d.y; days = n + (n === 1 ? ' day' : ' days') + ' in ' + lab; }
    const bad = cur.bad ? (cur.badLabel || 'Rejected') : '';
    const ol = h('ol', { class: 'iris-trk-steps', 'aria-label': 'Application steps' });
    PATH.forEach((p, i) => { const done = cur.allDone || i < ci; const now = !cur.allDone && i === ci;
      ol.append(h('li', { class: (done ? 'iris-done' : '') + (now ? ' iris-now' : '') + (now && cur.bad ? ' iris-bad' : ''), 'aria-current': now ? 'step' : null },
        h('span', { class: 'iris-trk-dot', 'aria-hidden': 'true' }, done ? '✓' : String(i + 1)), h('span', { class: 'iris-trk-l' }, p.label), done ? h('span', { class: 'iris-vh' }, ' (done)') : null)); });
    const nx = ci < PATH.length - 1 && !cur.allDone ? PATH[ci + 1] : null;
    const next = m.isNew ? 'Next: an App ID, when you save' : cur.allDone ? 'Next: none, this application is enrolled' : bad ? 'Next: none while this is ' + bad.toLowerCase() : nx ? 'Next: ' + (ci + 2) + '. ' + nx.label + ', ' + (NEXT_WHEN[PATH[ci].id] || 'when this step is done') : 'Next: none, this is the last step';
    return h('div', { class: 'iris-trk', role: 'group', 'aria-label': 'Where this application is' },
      h('div', { class: 'iris-trk-a' }, h('p', { class: 'iris-trk-step' }, m.isNew ? 'New application' : 'Step ' + (ci + 1) + ' of 7' + since), m.isNew ? h('p', { class: 'iris-trk-days' }, 'Not saved yet') : days || bad ? h('p', { class: 'iris-trk-days' + (bad ? ' iris-bad' : '') }, [days, bad].filter(Boolean).join(' · ')) : null),
      ol, h('p', { class: 'iris-trk-next' }, next));
  }
  const initialsOf = (n) => { const w = String(n || '').replace(/,/g, ' ').split(/\s+/).filter(Boolean); return ((w[0] || '')[0] || '') + ((w[1] || '')[0] || ''); };
  // D101: the Drive folder row reads Other 1. A link there shows "Open"; empty shows "Generate" (D99's flow). The field is found by its
  // input id, never by its label, because AG Polytronics renames the label; if the vendor ever changes the id, change OTH1_INPUT.
  const OTH1_INPUT = 'txtOth1', OTH1_LABEL = 'lblOth1';
  // live (8 Dec 2026): the Others tab controls carry the _ASPxPageTabMain_ prefix, not _CtrlAppACA1_; both are accepted
  const othField = (suffix) => () => $('[id$="_ASPxPageTabMain_' + suffix + '"]') || $('[id$="_CtrlAppACA1_' + suffix + '"]');
  const oth1 = othField(OTH1_INPUT), oth1Label = othField(OTH1_LABEL);
  const oth1Name = () => { const e = oth1Label(); const t = e ? txt(e).replace(/[*:]+\s*$/, '').trim() : ''; return t || 'Other 1'; };
  // After a Generate click in this visit: Paste link shows beside Generate while Other 1 is empty. note: 'none' | 'blocked' | null
  const driveUi = { genApp: null, note: null, refs: {}, stat: null };
  // D103: Other 2 holds the ARC link (AG Poly relabelled it "ARC"); found by its input id like Other 1
  const oth2 = othField('txtOth2');
  const oth3 = othField('txtOth3'), oth3Label = othField('lblOth3'); // D131: Rebates
  const FOLDER_LINK = /^https:\/\/drive\.google\.com\/drive\/folders\/[A-Za-z0-9_-]+$/, ARC_LINK = /^https:\/\/docs\.google\.com\/spreadsheets\/d\/[A-Za-z0-9_-]+\/edit$/;
  const WEBAPP_ORIGIN = /^https:\/\/[a-z0-9-]+-script\.googleusercontent\.com$/; // the frame Apps Script serves the page from
  const newRef = () => { const b = new Uint8Array(18); crypto.getRandomValues(b); return btoa(String.fromCharCode.apply(null, b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const driveAddress = (t) => /^https?:\/\//i.test(t) ? t : 'https://' + t; // javascript: and data: text can only become https://javascript:...
  // one https address on drive.google.com (no spaces, no user info), else null
  function driveFolderLink(t) {
    const s = String(t == null ? '' : t).trim(); if (!s || /\s/.test(s)) return null; let u; try { u = new URL(s); } catch (e) { return null; }
    return u.protocol === 'https:' && u.hostname === 'drive.google.com' && !u.username && !u.password && !u.port ? s : null;
  }
  // Google's Drive logo, unaltered except for size (Google LLC trademark; see the header)
  const DRIVE_SVG = '<svg viewBox="0 0 87.3 78" aria-hidden="true"><path d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z" fill="#0066da"/><path d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44a9.06 9.06 0 0 0 -1.2 4.5h27.5z" fill="#00ac47"/><path d="m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.502l5.852 11.5z" fill="#ea4335"/><path d="m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z" fill="#00832d"/><path d="m59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z" fill="#2684fc"/><path d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z" fill="#ffba00"/></svg>';
  // Gmail logo (multi-colour M, viewBox cropped to the envelope) on the Request Contract & Invoice button: inline, decorative, no fetch.
  const GMAIL_SVG = '<svg viewBox="3 8 42 32" aria-hidden="true" focusable="false"><path d="M45 16.2l-5 2.75-5 4.75L35 40h7c1.657 0 3-1.343 3-3z" fill="#4caf50"/><path d="M3 16.2l3.614 1.71L13 23.7V40H6c-1.657 0-3-1.343-3-3z" fill="#1e88e5"/><path d="M35 11.2L24 19.45 13 11.2 12 17l1 6.7 11 8.25 11-8.25L36 17z" fill="#e53935"/><path d="M3 12.298V16.2l10 7.5V11.2L9.876 8.859A4.3 4.3 0 0 0 7.298 8C4.924 8 3 9.924 3 12.298z" fill="#c62828"/><path d="M45 12.298V16.2l-10 7.5V11.2l3.124-2.341A4.3 4.3 0 0 1 40.702 8C43.076 8 45 9.924 45 12.298z" fill="#fbc02d"/></svg>';
  function gmailLogo() { const s = h('span', { class: 'iris-ci-logo', 'aria-hidden': 'true' }); s.innerHTML = GMAIL_SVG; return s; }
  function driveLogo() { const s = h('span', { class: 'iris-pf-logo', 'aria-hidden': 'true' }); s.innerHTML = DRIVE_SVG; return s; }
  function driveRow(m) {
    const gen = driveUi.genApp === m.appId && !m.isNew; const none = (t) => h('span', { class: 'iris-pf-none' }, t);
    let kids = []; let note = null;
    if (m.o1) driveUi.note = null;
    const st = m.driveStat;
    if (m.fileNote) note = h('p', { class: 'iris-pf-dnote', role: 'status' }, m.fileNote);
    else if (st) note = h('p', { class: 'iris-pf-dnote', role: 'status' }, st === 'saved' ? 'Links saved' : st === 'saving' ? 'Saving the links…' : st === 'filled' ? 'Links filled. Press Save to keep them with your other changes.' : st === 'kept' ? 'Other 1 and Other 2 already hold something, so Iris left them.' : 'Links not saved. Press Save.');
    if (m.o1) kids = [h('button', { type: 'button', class: 'iris-link iris-pf-folder', title: m.o1, onclick: openOther1 }, 'Open ', h('span', { 'aria-hidden': 'true' }, '↗'), h('span', { class: 'iris-vh' }, ' (opens in a new tab)'))];
    else if (!SITE.generate) kids = [none('Generate is off on this site')]; // D104: live AIMS until AG Poly confirms the fields
    else if (m.isNew) kids = [none('After the first save')];
    else if (!m.intake) kids = [none('Add an intake first')];
    else {
      kids = [h('button', { type: 'button', class: 'iris-link iris-pf-folder', onclick: generateDrive }, 'Generate ', h('span', { 'aria-hidden': 'true' }, '↗'), h('span', { class: 'iris-vh' }, ' (opens in a new tab)'))];
      if (gen && m.hasO1) {
        kids.push(h('button', { type: 'button', class: 'iris-link iris-pf-paste', onclick: pasteLink }, 'Paste link'));
        if (driveUi.note === 'none') note = h('p', { class: 'iris-pf-dnote', role: 'status' }, 'No Drive link on the clipboard. Copy the folder link first.');
        else if (driveUi.note === 'blocked') note = h('p', { class: 'iris-pf-dnote', role: 'status' }, h('button', { type: 'button', class: 'iris-link iris-pf-jump', onclick: jumpToOth1 }, 'Chrome blocked the clipboard. Paste into ' + m.o1Label + ' yourself'));
      }
    }
    return [h('dt', {}, 'Google Drive'), h('dd', { class: 'iris-pf-drive' + (note ? ' iris-pf-has-note' : '') + (kids.length > 1 ? ' iris-pf-has-paste' : '') }, driveLogo(), ...kids, note)];
  }
  // the field's value now, never the one drawn earlier. D108: with new uploads in the Folder grid, Open files them first (fileDocs).
  function openOther1() {
    const t = val(oth1()); if (!t) { forceRender(); return; }
    if (fileUi.busy) return; // still reading the last Open's documents
    const app = val(A('txtAppID')()); driveUi.fileNote = null;
    const fresh = app && FILING ? folderRows().filter(r => knownRows(app).indexOf(r.file) < 0) : [];
    if (!fresh.length) { window.open(driveAddress(t), '_blank', 'noopener'); forceRender(); return; }
    fileDocs(app, t, fresh);
  }
  // ---- D108: Open files new AIMS Folder uploads into the case folder's subfolders (web app step=file), then opens the folder ----
  // The row IDs the web app reported filed or already there are kept per App ID in this site's localStorage (ids only, never names
  // or file data), so the next Open sends only new rows. Other computer or cleared storage: the web app's row-ID check files nothing twice.
  const FILING = !!(SITE.generate && SITE.file !== false);
  const ROW_ID = /^GIDA[0-9A-Za-z]+$/;
  const fileUi = { busy: false, refs: {} };
  const FETCH_WAIT_MS = 60000; // per download
  const memKey = (app) => 'iris-filed:' + app;
  function knownRows(app) {
    try { const v = JSON.parse(localStorage.getItem(memKey(app)) || '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string' && ROW_ID.test(x)) : []; } catch (e) { return []; }
  }
  function addKnown(app, ids) {
    const all = knownRows(app); ids.forEach(x => { if (typeof x === 'string' && ROW_ID.test(x) && all.indexOf(x) < 0) all.push(x); });
    try { localStorage.setItem(memKey(app), JSON.stringify(all)); } catch (e) { /* the next Open re-sends; the web app files nothing twice */ }
  }
  // the application's Folder grid (in the page at load, no tab click needed): one entry per Download link, in grid order, each once.
  // D113: a row can hold several files (a report per term, an IC's front and back), each link with its own id (strRefID). A row
  // with one link keeps the row id as its file id (as filed before D113); a row with several uses each link's strRefID. media is
  // always the link's strRefID, so the web app knows the file again if its row later gains or loses a file.
  function folderRows() {
    const t = $('[id$="_CtrlAppFolderList1_GVResultAppFolder_DXMainTable"]'); if (!t) return [];
    const cell = (c) => (c ? c.textContent || '' : '').replace(/\s+/g, ' ').trim(); const seen = {}; const out = [];
    t.querySelectorAll('tr.dxgvDataRow').forEach(tr => {
      if (tr.closest('table') !== t || tr.cells.length < 6) return;
      const id = cell(tr.cells[2]); if (!ROW_ID.test(id)) return;
      const links = Array.from(tr.cells[5].querySelectorAll('a[href]')).map(a => {
        let u; try { u = new URL(a.getAttribute('href'), location.href); } catch (e) { return null; }
        return u.origin === location.origin && /\/downloadfile\/downloadfile\.aspx$/i.test(u.pathname) ? { a, u } : null;
      }).filter(Boolean);
      links.forEach(({ a, u }, n) => {
        const media = (u.searchParams.get('strRefID') || '').trim(); const file = links.length === 1 ? id : media; if (!ROW_ID.test(file) || seen[file]) return;
        seen[file] = 1; out.push({ row: id, file, media: ROW_ID.test(media) ? media : '', n, subject: cell(tr.cells[3]), category: cell(tr.cells[4]), url: u.href, link: cell(a) });
      });
    });
    return out;
  }
  // AIMS sends "attachment; filename=<name>" unquoted (spaces kept); header bytes arrive as Latin-1, so UTF-8 names are decoded back
  function dispName(cd) {
    let m = /filename\*\s*=\s*[^']*'[^']*'([^;]+)/i.exec(cd || ''); if (m) try { return decodeURIComponent(m[1].trim()); } catch (e) { /* plain name below */ }
    m = /(?:^|;)\s*filename\s*=\s*(.*)$/i.exec(cd || ''); if (!m) return '';
    let n = m[1].trim(); if (/^".*"$/.test(n)) n = n.slice(1, -1);
    if (/[\u0080-ÿ]/.test(n) && !/[^\u0000-ÿ]/.test(n)) try { n = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(n, c => c.charCodeAt(0))); } catch (e) { /* not UTF-8: keep it */ }
    return n;
  }
  const b64 = (buf) => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const drop = (res) => { try { if (res.body) res.body.cancel(); } catch (e) { /* ok */ } };
  // Reads each new row's download (same-origin, AIMS's own session). One sign-in page means AIMS signed out: nothing is posted.
  async function readRows(rows) {
    const docs = []; let total = 0, packed = 0, full = false;
    let timer = 0;
    for (const r of rows) {
      clearTimeout(timer);
      const d = { row: r.row, file: r.file, media: r.media, n: r.n, subject: r.subject, category: r.category, name: r.link, type: '', size: 0, state: 'unreadable' }; docs.push(d);
      let res; const stop = new AbortController(); timer = setTimeout(() => stop.abort(), FETCH_WAIT_MS); // a stalled download is listed, not waited on for ever
      try { res = await fetch(r.url, { credentials: 'same-origin', signal: stop.signal }); } catch (e) { clearTimeout(timer); continue; }
      const ct = res.headers.get('content-type') || '', cd = res.headers.get('content-disposition') || '';
      if (res.redirected && /login/i.test(res.url)) { drop(res); return { signedOut: true }; }
      if (res.status !== 200) { drop(res); continue; }
      if (!/attachment|filename/i.test(cd) && /html/i.test(ct)) {
        let html = ''; try { html = await res.text(); } catch (e) { continue; }
        if (/<input[^>]*type\s*=\s*["']?password/i.test(html)) return { signedOut: true };
        d.state = 'nofile'; d.type = ct; continue;
      }
      d.name = dispName(cd) || r.link; d.type = ct;
      const len = Number(res.headers.get('content-length'));
      const decide = (n) => n > FILE_POST_LIMIT ? 'toolarge' : (full || total + n > FILE_POST_LIMIT || packed >= FILE_POST_MAX_FILES) ? 'left' : 'file';
      if (len > 0 && decide(len) !== 'file') { d.size = len; d.state = decide(len); if (d.state === 'left') full = true; drop(res); continue; }
      let buf; try { buf = await res.arrayBuffer(); } catch (e) { continue; }
      d.size = buf.byteLength; d.state = decide(buf.byteLength);
      if (d.state === 'left') { full = true; continue; } if (d.state !== 'file') continue;
      d.data = b64(buf); total += buf.byteLength; packed++;
    }
    clearTimeout(timer); return { docs };
  }
  // D110 R3: the tab a click opens already shows an Iris page with steps, so it is never blank while AIMS reads or Google answers. The
  // look is the web app's (apps-script/drive-arc.gs, CSS_): Iris lockup, indigo, Geist, a bar and a step list. Ticks here are real.
  const TAB_LOCKUP = '<svg class="lockup" viewBox="0 0 262 100" role="img" aria-label="Iris"><g transform="translate(50,50) scale(0.92) translate(-50,-50)"><g transform="translate(50,50) scale(0.86) translate(-50,-50)"><path d="M50,49 C36,34 44,10 61,5 C55,20 57,37 50,49 Z" fill="#5B5BD6" transform="rotate(0,50,50) translate(0,-8)"/><path d="M50,49 C36,34 44,10 61,5 C55,20 57,37 50,49 Z" fill="#4747C2" transform="rotate(60,50,50) translate(0,-8)"/><path d="M50,49 C36,34 44,10 61,5 C55,20 57,37 50,49 Z" fill="#5B5BD6" transform="rotate(120,50,50) translate(0,-8)"/><path d="M50,49 C36,34 44,10 61,5 C55,20 57,37 50,49 Z" fill="#4747C2" transform="rotate(180,50,50) translate(0,-8)"/><path d="M50,49 C36,34 44,10 61,5 C55,20 57,37 50,49 Z" fill="#5B5BD6" transform="rotate(240,50,50) translate(0,-8)"/><path d="M50,49 C36,34 44,10 61,5 C55,20 57,37 50,49 Z" fill="#4747C2" transform="rotate(300,50,50) translate(0,-8)"/></g></g><path transform="translate(128,28) scale(0.62)" d="M18.94 0 L20.57 0 L21.88 1.31 L21.71 53.06 L22.2 61.71 L22.86 64.33 L24.16 66.29 L25.96 67.1 L30.04 67.1 L30.69 67.43 L30.86 68.57 L25.63 69.88 L9.8 71.51 L4.41 71.67 L3.1 70.69 L3.92 69.55 L8.16 68.24 L9.47 66.78 L9.8 65.63 L9.8 18.94 L9.14 12.24 L8 8.82 L5.88 6.69 L0.49 5.06 L0 3.43 L1.96 2.45 L10.61 1.63 L18.78 0.16 ZM169.63 22.2 L177.31 22.69 L182.86 24.49 L184.65 25.96 L184.65 31.84 L183.18 33.96 L181.88 34.45 L178.94 34.12 L178.12 33.31 L177.63 31.35 L176 28.41 L174.2 26.78 L171.43 25.8 L167.35 25.96 L164.73 27.27 L162.45 30.2 L162.12 33.14 L163.1 35.43 L164.9 37.22 L182.2 46.04 L185.47 48.49 L187.43 50.78 L189.06 54.69 L189.22 59.43 L188.57 62.04 L186.29 65.8 L184.33 67.76 L181.22 69.71 L175.67 71.51 L171.92 72 L165.71 72 L158.53 70.69 L155.76 69.22 L153.31 66.12 L152.65 63.67 L153.31 60.9 L154.61 59.43 L157.39 58.12 L159.67 58.12 L160.82 58.78 L162.94 65.31 L164.57 66.94 L167.35 68.24 L172.08 68.57 L174.2 68.08 L176 67.1 L178.29 64.16 L178.78 60.73 L178.29 58.61 L177.14 56.65 L173.71 53.88 L163.27 48.33 L158.69 45.39 L155.27 41.96 L153.47 38.04 L153.14 34.78 L153.96 31.02 L155.1 28.9 L157.39 26.45 L161.63 24 L165.39 22.86 L169.47 22.37 ZM84.08 21.88 L89.96 22.04 L94.37 23.67 L96.16 25.47 L96.82 26.78 L97.14 30.86 L96.33 32.65 L94.86 34.12 L91.76 35.92 L87.35 37.06 L81.63 36.9 L81.14 36.57 L81.31 35.76 L83.59 35.43 L86.04 33.8 L87.02 32.16 L87.35 30.04 L86.69 27.92 L85.06 26.12 L83.1 25.31 L80.82 25.14 L78.37 25.8 L75.92 27.27 L73.8 29.22 L71.18 32.98 L68.57 39.51 L67.59 44.41 L67.59 59.59 L68.08 63.35 L69.06 65.8 L70.69 67.1 L74.29 67.76 L74.78 68.9 L72.98 69.71 L55.35 71.51 L51.27 71.67 L50.29 71.02 L50.78 69.71 L54.2 68.57 L55.67 66.45 L55.67 40.98 L55.18 35.59 L54.2 32.16 L52.24 30.37 L48.98 30.37 L48.16 30.04 L47.84 29.22 L49.47 27.92 L56.65 25.14 L64.33 22.53 L65.8 22.53 L67.27 24 L67.43 33.8 L70.04 29.22 L73.8 25.47 L78.2 23.18 L83.92 22.04 ZM124.24 23.51 L126.04 23.51 L127.35 24.98 L127.35 60.41 L128 64 L129.8 66.78 L131.27 67.43 L136.16 67.1 L136.82 68.41 L134.04 69.88 L128.49 71.51 L122.12 72 L119.02 70.86 L117.71 69.55 L116.57 66.94 L115.92 61.39 L115.92 41.31 L115.1 33.8 L113.63 31.02 L111.84 30.2 L108.9 30.2 L108.41 29.06 L109.22 28.24 L124.08 23.67 ZM120.49 3.59 L124.73 4.41 L128.16 7.18 L129.14 9.47 L129.31 12.24 L128.82 14.04 L127.51 16 L123.92 18.29 L120.49 18.78 L116.24 17.63 L113.31 14.86 L112.33 11.59 L113.31 7.67 L116.08 4.9 L118.37 3.92 L120.33 3.76 Z" fill="#1B1B4B"/></svg>';
  const TAB_CSS = ':root{--bg-inset:#F0F0F3;--border-hairline:#E8E8EC;--border-default:#D9D9DE;--text-primary:#1C2024;--text-secondary:#60646C;--text-disabled:#8B8D98;--accent-solid:#5B5BD6;--success-text:#2A7E3B;' +
    '--font-sans:"Geist","Geist Sans",-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}*{box-sizing:border-box}body{margin:0;font:14px/1.5 var(--font-sans);color:var(--text-primary);background:#F9F9FB;padding:32px 16px}' +
    '.page{max-width:600px;margin:0 auto;background:#fff;border:1px solid var(--border-default);border-radius:8px;padding:24px 28px}' +
    '.brand{display:flex;align-items:center;gap:10px;margin-bottom:18px;padding-bottom:14px;border-bottom:1px solid var(--border-hairline)}.lockup{width:64px;height:auto;display:block}' +
    '.brand span{font-size:13px;color:var(--text-secondary);padding-left:10px;border-left:1px solid var(--border-default);line-height:18px}' +
    'h1{font-size:18px;line-height:26px;font-weight:600;margin:0 0 4px}.facts{font-size:13px;color:var(--text-secondary);margin:6px 0 14px;font-variant-numeric:tabular-nums}.slow{font-size:13px;color:var(--text-secondary);margin:4px 0 0}' +
    '.steps{list-style:none;margin:16px 0 6px;padding:0}.steps li{display:flex;gap:10px;align-items:flex-start;padding:6px 0;font-size:14px;color:var(--text-secondary)}' +
    '.steps li .ic{flex:none;width:18px;height:18px;margin-top:1px;border-radius:50%;border:1.5px solid var(--text-disabled);display:grid;place-items:center;font-size:11px;line-height:1;color:#fff}' +
    '.steps li.now{color:var(--text-primary);font-weight:500}.steps li.done{color:var(--text-primary)}.steps li.done .ic{background:var(--success-text);border-color:var(--success-text)}.steps li.done .ic::after{content:"✓"}' +
    '@keyframes spin{to{transform:rotate(360deg)}}.steps li.now .ic{border-width:2.5px;border-color:var(--accent-solid);border-right-color:transparent;animation:spin .8s linear infinite}' +
    '.bar{display:block;position:relative;height:6px;border-radius:3px;background:var(--bg-inset);overflow:hidden;margin:14px 0 4px}' +
    '.bar>i{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:3px;background:var(--accent-solid);transition:width .6s ease;overflow:hidden}' +
    '.bar>i::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);transform:translateX(-100%);animation:sweep 1.4s ease-in-out infinite}@keyframes sweep{to{transform:translateX(100%)}}' +
    '@media (prefers-reduced-motion:reduce){.bar>i{transition:none}.bar>i::after{animation:none}.steps li.now .ic{animation:none;border-width:1.5px;border-color:var(--accent-solid);background:radial-gradient(var(--accent-solid) 35%,transparent 40%)}}';
  const tabEsc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const tabFill = (states) => Math.min(99, Math.round(1000 * (states.filter(x => x === 'done').length + 0.5) / states.length) / 10);
  function tabHtml(title, facts, labels, states, slow, brand) {
    return '<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + tabEsc(title) + ' · Iris</title>' +
      '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&display=swap">' +
      '<style>' + TAB_CSS + '</style></head><body><main class="page"><div class="brand">' + TAB_LOCKUP + '<span>' + tabEsc(brand || 'Drive folder and ARC') + '</span></div><h1>' + tabEsc(title) + '</h1><p class="facts">' + tabEsc(facts) + '</p>' +
      '<span class="bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + tabFill(states) + '"><i style="width:' + tabFill(states) + '%"></i></span>' +
      '<ul class="steps" role="list" aria-live="polite">' + labels.map((t, i) => '<li' + (states[i] ? ' class="' + states[i] + '"' : '') + '><span class="ic" aria-hidden="true"></span><span>' + tabEsc(t) + '</span></li>').join('') + '</ul>' +
      '<p class="slow">' + tabEsc(slow) + '</p></main></body></html>';
  }
  // opened here, in the click, so Chrome's pop-up blocker allows it; null when blocked
  function openIrisTab(name, title, facts, labels, states, slow, brand) {
    const tab = window.open('', name); if (!tab) return null;
    try { tab.document.open(); tab.document.write(tabHtml(title, facts, labels, states, slow, brand)); tab.document.close(); } catch (e) { /* a tab of that name from before: the post still goes to it */ }
    return tab;
  }
  function paintIrisTab(tab, states) { // the tab is ours until the post navigates it; a closed or replaced tab just throws
    try { const d = tab.document; const lis = d.querySelectorAll('.steps li'); states.forEach((st, i) => { if (lis[i]) lis[i].className = st; });
      const bar = d.querySelector('.bar'), pct = tabFill(states); if (bar) { bar.setAttribute('aria-valuenow', String(pct)); bar.firstElementChild.style.width = pct + '%'; } } catch (e) { /* gone */ }
  }
  const tabFacts = (name, app) => [name, app, txt(T('lblIntakeID')())].filter(Boolean).join(' · ');
  function fileDocs(app, link, rows) {
    const ref = newRef(); const name = 'iris-file-' + app + '-' + ref.slice(0, 8);
    // opened here, in the click, so Chrome's pop-up blocker allows it; the form posts into it once the files are read
    const nameEl0 = A('txtFullname')(); const nm0 = nameEl0 ? String(nameEl0.value || '').trim() : '';
    const nRows = rows.length, labels = ['Read ' + nRows + ' new document' + (nRows === 1 ? '' : 's') + ' in AIMS', 'File them into the case folder’s subfolders', 'Open the folder'];
    const tab = openIrisTab(name, 'Filing new documents…', tabFacts(nm0, app), labels, ['now', '', ''], 'Usually a few seconds; large scans take up to a minute. Keep this tab open.');
    if (!tab) { driveUi.fileNote = { app: app, text: 'Chrome blocked the new tab. Allow pop-ups for AIMS, then press Open again.' }; forceRender(); return; }
    const nameEl = A('txtFullname')(); const fullName = nameEl ? String(nameEl.value || '').trim() : '';
    fileUi.busy = true; driveUi.fileNote = { app: app, text: 'Reading new documents from AIMS…' }; forceRender();
    const toFolder = () => { try { tab.location.href = driveAddress(link); } catch (e) { /* the tab was closed */ } };
    readRows(rows).then(res => {
      fileUi.busy = false; driveUi.fileNote = null;
      if (res.signedOut) { driveUi.fileNote = { app: app, text: 'AIMS signed you out. Sign in and press Open again.' }; toFolder(); forceRender(); return; }
      if (res.docs.every(d => d.state === 'nofile')) { driveUi.fileNote = { app: app, text: 'AIMS has no file behind these ' + res.docs.length + (res.docs.length === 1 ? ' row.' : ' rows.') }; toFolder(); forceRender(); return; }
      if (tab.closed) { driveUi.fileNote = { app: app, text: 'The Google tab was closed, so nothing was filed. Press Open again.' }; forceRender(); return; }
      Object.keys(fileUi.refs).forEach(k => { if (Date.now() - fileUi.refs[k].t > 15 * 60000) delete fileUi.refs[k]; });
      fileUi.refs[ref] = { app: app, t: Date.now(), tab: tab };
      paintIrisTab(tab, ['done', 'now', '']); // the reading has really ended
      const f = { step: 'file', aims: location.hostname, appId: app, fullName: fullName, ref: ref, link: driveAddress(link), docs: JSON.stringify(res.docs) }; // D111: link = Other 1, used only when Iris made no folder
      const form = h('form', { method: 'post', action: DRIVE_APP_URL, target: name, 'accept-charset': 'UTF-8', hidden: true, class: 'iris-drive-post' }, Object.keys(f).map(k => h('input', { type: 'hidden', name: k, value: f[k] })));
      document.body.append(form); form.submit(); form.remove(); // the data stays in no element of the page
      forceRender();
    }, () => { fileUi.busy = false; driveUi.fileNote = { app: app, text: 'Couldn’t read the documents from AIMS. Press Open again.' }; toFolder(); forceRender(); });
  }
  // The web app's answer: the row IDs it filed or found already there. Accepted only from Apps Script's frame, with a ref this tab
  // posted in the last 15 minutes (used once), for the application on the page now. Only GIDA row-ID strings are kept.
  // "iris-drive-go" then asks this tab to move the web app tab to the case folder (Google's frame can't leave by itself without a click).
  function onFiled(e) {
    const d = e.data; if (!d || typeof d !== 'object' || !WEBAPP_ORIGIN.test(e.origin || '')) return;
    if (d.type !== 'iris-drive-filed' && d.type !== 'iris-drive-go') return;
    const ref = typeof d.ref === 'string' ? d.ref : ''; if (!ref || !Object.prototype.hasOwnProperty.call(fileUi.refs, ref)) return;
    const sent = fileUi.refs[ref]; if (Date.now() - sent.t > 15 * 60000) { delete fileUi.refs[ref]; return; }
    if (d.type === 'iris-drive-go') {
      if (sent.went || typeof d.folder !== 'string' || !FOLDER_LINK.test(d.folder)) return;
      sent.went = true; try { sent.tab.location.href = d.folder; } catch (x) { /* the tab was closed */ } return;
    }
    if (sent.heard || d.appId !== sent.app || d.appId !== val(A('txtAppID')())) return;
    sent.heard = true;
    const ids = [].concat(Array.isArray(d.filed) ? d.filed : [], Array.isArray(d.already) ? d.already : []).filter(x => typeof x === 'string' && ROW_ID.test(x));
    addKnown(sent.app, ids);
  }
  // Read the application fresh at click time (AIMS's partial updates replace its elements), then post it in a new tab.
  // D109 R1: the facts the ARC shows, read from AIMS at the click (AIMS's partial updates replace its elements). What AIMS shows,
  // never its placeholder: "-- Select --", no radio checked or an empty date is ''. agent '' means Direct.
  const isoDate = (d) => d ? d.y + '-' + String(d.m).padStart(2, '0') + '-' + String(d.d).padStart(2, '0') : '';
  const picked = (sel) => {
    if (!sel || sel.selectedIndex < 0) return ''; const o = sel.options[sel.selectedIndex]; const t = o ? String(o.text || '').replace(/\s+/g, ' ').trim() : '';
    return !o || o.value === '' || /^-*\s*select\b/i.test(t) ? '' : t;
  };
  function arcFacts() {
    // Live AIMS ids are RBNGender_0..2 (Male, Female, NA); match any case.
    const r = $$('input[type=radio][id*="CtrlAppACA1_" i]').find(x => x.checked && /_rbn?gender_\d+$/i.test(x.id));
    let gender = ''; if (r) { const l = r.id ? $('label[for="' + r.id + '"]') : null; gender = (l ? txt(l) : '') || String(r.value || '').trim(); }
    const nm = A('lblAffiliate')() || A('lblAffName')(); const box = A('txtAffURID')(); // live AIMS: lblAffiliate
    return { gender: gender, nationality: picked(A('cboNation')()), residentStatus: picked(A('cboResidentStatus')()),
      agent: (nm ? txt(nm) : '') || (val(box) ? 'an agent (name not shown in AIMS)' : ''), startDate: isoDate(real(val(T('ASPxDateEdSDate_I')()))) };
  }
  function generateDrive() {
    if (val(oth1())) { forceRender(); return; } // a link arrived since the row was drawn: show Open instead of making anything
    const d = real(val(A('ASPxDateEdDOB_I')())); const nameEl = A('txtFullname')();
    const f = { step: 'preview', appId: val(A('txtAppID')()), applicantId: val(A('txtURID')()), fullName: nameEl ? String(nameEl.value || '').trim() : '',
      dob: isoDate(d), intake: txt(T('lblIntakeID')()) };
    if (!f.appId || !SITE.generate) return;
    Object.assign(f, arcFacts());
    f.aims = location.hostname; // D104: the web app picks this site's Drive root and sends the links back only to this site
    // D103: a one-time ref, and a named new tab (not noopener) so the web app page can send the links back to this tab
    f.ref = newRef(); driveUi.refs[f.ref] = { app: f.appId, t: Date.now() };
    const name = 'iris-drive-' + newRef();
    const post = () => {
      const form = h('form', { method: 'post', action: DRIVE_APP_URL, target: name, 'accept-charset': 'UTF-8', hidden: true, class: 'iris-drive-post' },
        Object.keys(f).map(k => h('input', { type: 'hidden', name: k, value: f[k] })));
      document.body.append(form); form.submit(); setTimeout(() => form.remove(), 0);
    };
    driveUi.genApp = f.appId; driveUi.note = null;
    // D109 R2a: on a site that files, the family's uploads not yet filed go with Generate, so the notes have documents to read.
    // Live fix 9 Dec 2026 (APP100035): Google won't show a page carrying many MB, so the uploads stay here; the Google tab's
    // Generate press asks for them ("iris-drive-docs-ask") and this tab answers once they are read.
    const known = FILING ? knownRows(f.appId) : []; const rows = FILING ? folderRows().filter(r => known.indexOf(r.file) < 0) : [];
    if (rows.length) {
      f.docsAsk = '1'; f.uploads = String(rows.length);
      Object.keys(genDocs).forEach(k => { if (Date.now() - genDocs[k].t > 15 * 60000) delete genDocs[k]; });
      genDocs[f.ref] = { app: f.appId, t: Date.now(), read: readRows(rows).then(res => res, () => null) };
      Object.keys(fileUi.refs).forEach(k => { if (Date.now() - fileUi.refs[k].t > 15 * 60000) delete fileUi.refs[k]; });
      fileUi.refs[f.ref] = { app: f.appId, t: Date.now(), tab: null }; // the web app's "iris-drive-filed" answer comes with the Generate ref
    }
    // D110 R3: the tab opens here, in the click, already showing the Iris page; the post then loads in it (a blocked pop-up falls back to the post opening it)
    openIrisTab(name, 'Opening Generate…', tabFacts(f.fullName, f.appId), ['Read the application in AIMS', 'Look for the family’s folder in Google Drive', 'Show what Generate will make'], ['done', 'now', ''], 'Usually a few seconds. Keep this tab open.');
    forceRender();
    langNow(f.appId).then(v => { f.lang = v; post(); }); // D121: the language answers, waited for at most 2 seconds
  }
  // The Google tab asks for the uploads when Generate is pressed there: only Apps Script's frame, only a ref this tab sent in the
  // last 15 minutes. The answer goes back to that frame alone.
  const genDocs = {};
  function onDocsAsk(e) {
    const d = e.data; if (!d || typeof d !== 'object' || d.type !== 'iris-drive-docs-ask' || !WEBAPP_ORIGIN.test(e.origin || '')) return;
    const ref = typeof d.ref === 'string' ? d.ref : ''; if (!ref) return;
    const src = e.source, org = e.origin; const none = () => { try { src.postMessage({ type: 'iris-drive-docs', ref: ref, docs: '' }, org); } catch (x) { /* gone */ } };
    // a ref this tab doesn't hold (AIMS was reloaded, or over 15 minutes): answer at once with nothing, so the Google tab doesn't wait
    if (!Object.prototype.hasOwnProperty.call(genDocs, ref)) { none(); return; }
    const g = genDocs[ref]; if (Date.now() - g.t > 15 * 60000) { delete genDocs[ref]; none(); return; }
    g.read.then(res => {
      if (res && res.signedOut) { driveUi.fileNote = { app: g.app, text: 'AIMS signed you out, so the documents weren’t sent. Sign in, then press Open to file them.' }; forceRender(); }
      const docs = res && !res.signedOut && res.docs && res.docs.length ? JSON.stringify(res.docs) : '';
      try { src.postMessage({ type: 'iris-drive-docs', ref: ref, docs: docs }, org); } catch (x) { /* the Google tab has gone */ }
    });
  }
  // ---- D121: the application form's language answers (Part F, questions 1 to 7) for the ARC's English language guess. AIMS shows
  // them to staff only in its "Print Application Form" Word file, so the page reads that file once per App ID in the background
  // (same site, read only), keeps Part F questions 1 to 7 as text and never anything else (Part G holds medical history; Q8 is free
  // text). Any failure (signed out: a login page, not a zip) gives ''. Brief proposals/arc-english-language.md.
  const LANG_MAX = 600, LANG_WAIT_MS = 2000;
  const langCache = {};
  const appFormUrl = (appId) => location.origin + '/aimsweb/admin/custom/ISS/app/onlineapp/frmRptOnlineApplicationForm.aspx?strID=' + encodeURIComponent(appId);
  async function unzipEntry(buf, want) { // the zip's central directory gives each entry's size and place; deflate or stored
    const b = new Uint8Array(buf), dv = new DataView(buf); let e = -1;
    for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) return null;
    let at = dv.getUint32(e + 16, true); const n = dv.getUint16(e + 10, true);
    for (let k = 0; k < n && at + 46 <= b.length && dv.getUint32(at, true) === 0x02014b50; k++) {
      const method = dv.getUint16(at + 10, true), size = dv.getUint32(at + 20, true), nl = dv.getUint16(at + 28, true), xl = dv.getUint16(at + 30, true), cl = dv.getUint16(at + 32, true), off = dv.getUint32(at + 42, true);
      const name = new TextDecoder().decode(b.subarray(at + 46, at + 46 + nl));
      if (name === want) {
        if (off + 30 > b.length || dv.getUint32(off, true) !== 0x04034b50) return null;
        const start = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true);
        if (start + size > b.length || dv.getUint32(at + 24, true) > 5242880) return null; // review: within the file, document.xml at most 5 MB
        const data = b.slice(start, start + size);
        if (method === 0) return new TextDecoder().decode(data);
        if (method !== 8) return null;
        return await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
      }
      at += 46 + nl + xl + cl;
    }
    return null;
  }
  function partFText(xml) {
    const doc = new DOMParser().parseFromString(xml, 'application/xml'); if (doc.getElementsByTagName('parsererror').length) return '';
    const paras = [...doc.getElementsByTagName('w:p')].map(p => [...p.getElementsByTagName('w:t')].map(t => t.textContent).join('').replace(/\s+/g, ' ').trim());
    const from = paras.findIndex(t => /^Part F\b/i.test(t)); if (from < 0) return '';
    let to = paras.findIndex((t, i) => i > from && /^Part\s*[A-Z]\b|Medical/i.test(t)); if (to < 0) to = paras.length;
    // review blocker: collection stops at question 8 (free text, which may itself hold numbered lines) or at any number not above
    // the last one, so nothing after question 7 is ever read
    const qs = []; let cur = null, last = 0, stop = false;
    paras.slice(from + 1, to).forEach(t => {
      if (stop || !t) return; const m = /^(\d{1,2})\.\s*(.+)$/.exec(t);
      if (m) {
        const n = Number(m[1]); if (n >= 8 || n <= last) { stop = true; return; }
        last = n; cur = { n: n, q: m[2].replace(/\s*\*\s*$/, '').trim(), a: [] }; qs.push(cur); return;
      }
      if (cur) cur.a.push(t);
    });
    const answer = (parts) => { // tick boxes ("☑ Yes ☐ No ☐ Not Sure") give the ticked option; none ticked is no answer
      const a = parts.join(' ').replace(/\s+/g, ' ').trim();
      if (!/[☐☑☒]/.test(a)) return a;
      return a.split(/(?=[☐☑☒])/).filter(x => /^[☑☒]/.test(x)).map(x => x.slice(1).trim()).filter(Boolean).join(', ');
    };
    const lines = qs.filter(x => x.n >= 1 && x.n <= 7).map(x => ({ x: x, a: answer(x.a) })).filter(y => y.a).map(y => y.x.n + '. ' + y.x.q + ': ' + y.a);
    return lines.join('\n').slice(0, LANG_MAX).trim();
  }
  function langFor(appId) { // once per App ID per page: a failed read (AIMS signed out) stays '' until the page is reloaded
    if (!appId || !SITE || !SITE.generate) return Promise.resolve('');
    if (!langCache[appId]) langCache[appId] = (async () => {
      try {
        const r = await fetch(appFormUrl(appId), { credentials: 'same-origin' }); if (!r.ok) return '';
        const buf = await r.arrayBuffer(); const b = new Uint8Array(buf, 0, Math.min(2, buf.byteLength));
        if (b.length < 2 || b[0] !== 0x50 || b[1] !== 0x4b) return ''; // "PK": a zip; AIMS's login page is not
        const xml = await unzipEntry(buf, 'word/document.xml'); return xml ? partFText(xml) : '';
      } catch (e) { return ''; }
    })();
    return langCache[appId];
  }
  const langNow = (appId) => Promise.race([langFor(appId), new Promise(r => setTimeout(() => r(''), LANG_WAIT_MS))]).then(v => v || '', () => '');

  // ---- D114: "Rewrite admissions notes" beside Other 2 (the ARC link). The web app shows one confirm, then queues the same notes job
  // Generate queues, so the Drive documents are read again. The ARC id is read from Other 2 at the click; nothing in AIMS changes.
  function arcIdOf(t) {
    const s = String(t == null ? '' : t).trim(); if (!s || /\s/.test(s)) return ''; let u; try { u = new URL(s); } catch (e) { return ''; }
    if (u.protocol !== 'https:' || u.hostname !== 'docs.google.com' || u.username || u.password || u.port) return '';
    const m = /^\/spreadsheets\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]{20,100})(?:\/|$)/.exec(u.pathname); return m ? m[1] : '';
  }
  function arcNotesLink(m) {
    const f = oth2(); const show = !!(f && !m.isNew && SITE.generate && arcIdOf(val(f)));
    const mine = show && f.nextElementSibling && f.nextElementSibling.classList.contains('iris-arcnotes') ? f.nextElementSibling : null;
    $$('.iris-arcnotes').forEach(e => { if (e !== mine) e.remove(); });
    if (!show || mine) return;
    f.after(h('button', { type: 'button', class: 'iris-link iris-arcnotes', onclick: rewriteNotes }, 'Rewrite admissions notes', h('span', { class: 'iris-vh' }, ' (opens in a new tab)')));
  }
  function rewriteNotes() {
    const arcId = arcIdOf(val(oth2())); const appId = val(A('txtAppID')()); if (!arcId || !appId || !SITE.generate) { forceRender(); return; }
    const nameEl = A('txtFullname')();
    const f = Object.assign({ step: 'notes', appId: appId, fullName: nameEl ? String(nameEl.value || '').trim() : '', intake: txt(T('lblIntakeID')()), aims: location.hostname, arcId: arcId }, arcFacts());
    const name = 'iris-notes-' + newRef();
    openIrisTab(name, 'Opening the notes rewrite…', tabFacts(f.fullName, appId), ['Read the application in AIMS', 'Check the ARC and the documents in Google Drive'], ['done', 'now'], 'Usually a few seconds. Keep this tab open.');
    langNow(appId).then(v => { // D121: the language answers, waited for at most 2 seconds
      f.lang = v;
      const form = h('form', { method: 'post', action: DRIVE_APP_URL, target: name, 'accept-charset': 'UTF-8', hidden: true, class: 'iris-drive-post' }, Object.keys(f).map(k => h('input', { type: 'hidden', name: k, value: f[k] })));
      document.body.append(form); form.submit(); setTimeout(() => form.remove(), 0);
    });
  }
  // Q2 (Liang, 8 Dec 2026): Iris pastes, Liang saves. Fills Other 1 from the clipboard only when it holds one drive.google.com address.
  function pasteLink() {
    const fail = (kind) => { driveUi.note = kind; forceRender(); };
    let p; try { p = navigator.clipboard.readText(); } catch (e) { fail('blocked'); return; }
    Promise.resolve(p).then(t => {
      const link = driveFolderLink(t); const f = oth1();
      if (driveUi.genApp !== val(A('txtAppID')())) { forceRender(); return; } // the page moved to another application while the clipboard was read
      if (!f || f.disabled || f.readOnly) { fail('blocked'); return; } if (val(f)) { forceRender(); return; } if (!link) { fail('none'); return; }
      f.value = link; ['input', 'change'].forEach(n => f.dispatchEvent(new Event(n, { bubbles: true }))); driveUi.note = null; forceRender();
      const go = $('.iris-pf-drive .iris-pf-folder'); if (go) try { go.focus({ preventScroll: true }); } catch (e) { /* ok */ }
    }, () => fail('blocked'));
  }
  // D103: the links come back from the web app page. Accepted only from Apps Script's frame, with a ref this tab sent (used once),
  // for the application on the page now, and in the exact shapes Drive and Sheets use. Fills empty fields only; saves only a clean page.
  const SAVE_KEY = 'iris-drive-saving';
  function onDriveLinks(e) {
    const d = e.data; if (!d || typeof d !== 'object' || d.type !== 'iris-drive-links' || !WEBAPP_ORIGIN.test(e.origin || '')) return;
    const ref = typeof d.ref === 'string' ? d.ref : ''; if (!ref || !Object.prototype.hasOwnProperty.call(driveUi.refs, ref)) return;
    const sent = driveUi.refs[ref]; const appNow = val(A('txtAppID')());
    if (Date.now() - sent.t > 15 * 60000) { delete driveUi.refs[ref]; return; } // a ref lasts 15 minutes
    if (sent.app !== d.appId || d.appId !== appNow) return;
    const folder = typeof d.folder === 'string' ? d.folder : '', arc = d.arc === '' || d.arc == null ? '' : typeof d.arc === 'string' ? d.arc : null;
    if (!FOLDER_LINK.test(folder) || arc === null || (arc && !ARC_LINK.test(arc))) return;
    delete driveUi.refs[ref];
    const ack = (saved) => { try { e.source.postMessage({ type: 'iris-drive-ack', ref: ref, saved: saved }, e.origin); } catch (x) { /* the page has gone */ } };
    const f1 = oth1(), f2 = oth2(); const wasDirty = isDirty(); const put = [];
    const fill = (f, v) => { if (!f || !v || f.disabled || f.readOnly || val(f)) return; f.value = v; ['input', 'change'].forEach(n => f.dispatchEvent(new Event(n, { bubbles: true }))); put.push(f); };
    fill(f1, folder); fill(f2, arc);
    const want = { app: appNow, folder: put.indexOf(f1) >= 0 ? folder : '', arc: put.indexOf(f2) >= 0 ? arc : '' };
    driveUi.note = null;
    if (!put.length) { driveUi.stat = { app: appNow, kind: 'kept' }; ack('kept'); forceRender(); return; } // both fields already hold something: left alone
    if (wasDirty || guardWhy()) { driveUi.stat = { app: appNow, kind: 'filled' }; ack(false); forceRender(); return; } // D119: no automatic save over a stale page
    driveUi.stat = { app: appNow, kind: 'saving' }; driveUi.saving = { want: want, ack: ack };
    try { sessionStorage.setItem(SAVE_KEY, JSON.stringify({ want: want, t: Date.now() })); } catch (x) { /* only the in-page check then */ }
    ack('saving');
    // AIMS's own alerts during the save still show; one that is not a success message means the save was refused
    const oa = window.alert; driveUi.saving.alertWas = oa;
    // live 8 Dec 2026: AIMS answers every good save with "Record Saved!"; during this automatic save the row says "Links saved" instead
    window.alert = function (msg) { const t = String(msg); if (driveUi.saving && arguments.length === 1 && isSavedMsg(msg)) return undefined; if (driveUi.saving && !/success|saved/i.test(t)) driveUi.saving.refused = true; return oa.apply(window, arguments); };
    const m = readApp();
    if (!m.missing && canNotice(m)) {
      const lines = runAims(A('BnSaveT'), false, true);
      if (lines === null || lines.length) { driveDone(false); if (lines && lines.length) setNotice({ kind: 'aims', lines: aimsLines(lines) }); return; }
    } else if (!clickArmed(A('BnSaveT'))) { driveDone(false); return; }
    forceRender();
    setTimeout(() => { if (driveUi.saving && driveUi.saving.want === want) driveDone(false); }, 30000); // AIMS never answered: not confirmed
  }
  // the save's result: both links back in their fields after AIMS's round trip
  // the save's request is over: saved only if AIMS reported no error or refusal and the page has no unsaved values left (endReq puts the
  // old baseline back on an error), with both links still in their fields
  const linksIn = (w) => val(A('txtAppID')()) === w.app && (!w.folder || val(oth1()) === w.folder) && (!w.arc || val(oth2()) === w.arc);
  function driveCheck(failed) { const s = driveUi.saving; if (!s) return; driveDone(!failed && !s.refused && !isDirty() && linksIn(s.want)); }
  function driveDone(ok) {
    const s = driveUi.saving; driveUi.saving = null; try { sessionStorage.removeItem(SAVE_KEY); } catch (x) { /* ok */ }
    if (s && s.alertWas) { const oa = s.alertWas; setTimeout(() => { window.alert = oa; }, 0); }
    if (s) { driveUi.stat = { app: s.want.app, kind: ok ? 'saved' : 'notsaved' }; s.ack(ok); }
    forceRender();
  }
  if (SITE.toddle && /frmenrolaca\.aspx$/.test(PATHNAME)) window.addEventListener('message', onToddle); // D120
  if (SITE.contract && APP_REC) window.addEventListener('message', onContract); // D128
  if (APP_REC && SITE.generate) { // D104: with Generate off nothing listens for links, so nothing is filled or saved
    window.addEventListener('message', onDriveLinks);
    if (FILING) window.addEventListener('message', onFiled); // D108
    if (FILING) window.addEventListener('message', onDocsAsk); // D109 live fix: the Google tab asks for the uploads
    try { if (window.Sys && Sys.WebForms && Sys.WebForms.PageRequestManager) Sys.WebForms.PageRequestManager.getInstance().add_endRequest((sender, args) => { if (driveUi.saving) { const failed = !!(args && args.get_error && args.get_error()); setTimeout(() => driveCheck(failed), 0); } }); } catch (x) { /* no async postbacks */ }
    // a full postback reloads the page: read the fields back once here
    try { const r = JSON.parse(sessionStorage.getItem(SAVE_KEY) || 'null'); sessionStorage.removeItem(SAVE_KEY);
      if (r && r.want && Date.now() - r.t < 120000 && val(A('txtAppID')()) === r.want.app) { const w = r.want;
        driveUi.stat = { app: w.app, kind: linksIn(w) ? 'saved' : 'notsaved' }; } } catch (x) { /* ok */ }
    // the note goes at the next change Liang makes
    ['input', 'change'].forEach(n => document.addEventListener(n, (e) => { if (e.target && e.target.id === 'iss-invoice') return; if (e.isTrusted && driveUi.stat && !driveUi.saving && !(e.target && e.target.closest && e.target.closest('.iris-pf,.iris-rp,.iris-bar,.iris-dlg'))) { driveUi.stat = null; forceRender(); } }, true));
  }
  function jumpToOth1() { const f = oth1(); if (f) jumpToCtl(f); }
  // D160: only where the invoice part above is switched on
  const invoiceOn = () => typeof window.__issInvoiceOpen === 'function', INVOICE_NAME = 'Generate Invoicing Email';
  const invoiceBlock = () => invoiceOn() ? h('section', { class: 'iris-rp-card iris-fin', 'aria-label': 'Finance' }, h('h2', { class: 'iris-rp-h' }, 'Finance'), h('h3', {}, 'Invoicing'), h('p', { class: 'iris-muted' }, 'Add SAP’s invoices, check the email, then send it.'),
    h('button', { type: 'button', class: 'iris-btn iris-neu iris-ar-full', onclick: () => window.__issInvoiceOpen() }, gmailLogo(), INVOICE_NAME)) : null;
  // Finance's work stands apart from admissions and registrar work (Liang, 23 Dec 2026): the panel becomes two cards
  const withFinance = (rp, on) => { const f = on && invoiceBlock(); if (f) { const c = h('div', { class: 'iris-rp-card' }); c.append(...rp.childNodes); rp.append(c, f); rp.classList.add('iris-rp-two'); } return rp; };
  const canInvoice = (m) => !m.isNew && /^approved$/i.test(m.appr);
  const invoiceMore = () => invoiceOn() ? h('button', { type: 'button', class: 'iris-btn iris-quiet', onclick: () => window.__issInvoiceOpen() }, INVOICE_NAME) : null;
  function profileEl(m, cur) {
    const age = ageOf(m.dob); const d = parseDate(m.dob);
    const born = d ? d.d + ' ' + MONTHS[d.m - 1] + ' ' + d.y + (age !== null ? ', age ' + age : '') : '';
    const dd = (v, sub, ns) => h('dd', {}, v ? h('span', { class: 'iris-pf-v', title: v.length > 28 ? v : null }, v) : (ns ? h('span', { class: 'iris-pf-ns' }, 'not set') : h('span', { class: 'iris-pf-none' }, '–')), sub ? h('span', { class: 'iris-pf-sub' }, sub) : null);
    const facts = m.isNew ? null : h('dl', { class: 'iris-pf-facts' },
      h('dt', {}, 'App ID'), dd(m.appId), h('dt', {}, 'Intake'), dd(m.intake, m.prog),
      h('dt', {}, 'Born'), dd(born), h('dt', {}, 'Nationality'), dd(m.nat), h('dt', {}, 'Resident'), dd(m.res),
      h('dt', {}, 'Parent'), dd(m.parent), h('dt', {}, 'E-mail'), dd(m.email, '', true), h('dt', {}, 'Mobile'), dd(m.mobile, '', true),
      h('dt', {}, 'Folder'), h('dd', {}, m.tabs.Folder !== undefined ? h('button', { type: 'button', class: 'iris-link iris-pf-folder', onclick: () => jumpToTab('Folder') }, plur(m.docs, 'document')) : h('span', { class: 'iris-pf-none' }, '–')),
      driveRow(m));
    const newFacts = m.isNew ? h('dl', { class: 'iris-pf-facts' }, driveRow(m)) : null;
    const secGo = (s) => () => { const mm = readApp(); const g = !mm.missing && mm.isNew && mm._gapList.find(x => x.section === s.name); if (g) jumpToCtl(g.ctl); else jumpToRun(s.name); };
    const items = [...m.sections.map(s => ({ name: s.name, n: s.empty, go: secGo(s) })), ...(m.hasProg ? [{ name: 'Programme', n: m.progGap ? 1 : 0, go: jumpToProg }] : []),
      { name: 'Records', n: m.records.reduce((a, r) => a + r.empty, 0), go: jumpToRecords, off: m.isNew }];
    const toc = h('ul', { class: 'iris-toc' }, items.map(it => it.off
      ? h('li', {}, h('button', { type: 'button', class: 'iris-toc-i iris-toc-off', 'data-toc': it.name, disabled: true, 'aria-disabled': 'true' }, h('span', { class: 'iris-toc-n' }, it.name), h('span', { class: 'iris-toc-after' }, 'after saving')))
      : h('li', {}, h('button', { type: 'button', class: 'iris-toc-i', 'data-toc': it.name, onclick: it.go },
        h('span', { class: 'iris-toc-n' }, it.name), it.n ? h('span', { class: 'iris-toc-c', title: plur(it.n, it.name === 'Programme' ? 'item' : 'required field') + ' to fill' }, String(it.n)) : null))));
    const stepLab = cur.id === 'received' ? 'Submit' : PATH.find(p => p.id === cur.id).label;
    const ini = m.isNew ? (m.name ? initialsOf(m.name) : '') : initialsOf(m.name || m.appId);
    const head = h('div', { class: 'iris-pf-head' }, h('span', { class: 'iris-pf-av' + (m.isNew && !ini ? ' iris-pf-plus' : ''), 'aria-hidden': 'true' }, ini || '+'),
      h('div', { class: 'iris-pf-id' }, h('h2', { class: 'iris-pf-name' }, m.isNew ? (m.name || 'New application') : (m.name || m.appId)),
        h('div', { class: 'iris-pf-chips' }, m.isNew ? h('span', { class: 'iris-pf-chip' }, 'Not saved') : h('span', { class: 'iris-pf-chip ' + (/reject|cancel/i.test(m.appr) ? 'iris-pf-st-r' : /approv/i.test(m.appr) && !/pending/i.test(m.appr) ? 'iris-pf-st-a' : '') }, m.appr || 'No approval status'), m.cond ? h('span', { class: 'iris-pf-chip iris-pf-cond' }, 'Conditional') : null)));
    return h('aside', { class: 'iris-pf', 'aria-label': 'Application profile' }, topEl(m),
      h('div', { class: 'iris-pf-card' }, head, h('div', { class: 'iris-pf-body' }, facts || newFacts)),
      h('div', { class: 'iris-pf-nav' }, h('h3', { class: 'iris-pf-h3' }, 'On this page'),
        h('div', { class: 'iris-pf-list' }, toc), h('button', { type: 'button', class: 'iris-link iris-pf-go', onclick: () => { const t = $('.iris-rp-h'); if (t) t.focus(); } }, 'Go to ' + stepLab), footEl(m)));
  }
  // ---- D128: Request Contract & Invoice (proposals/aims-contract-invoice.md). An Approved application only. The web app reads the
  // enrolment Sheet, shows the Student ID it will take and writes the row and a Gmail draft on its own press; this tab keeps only what it
  // heard back (Student ID, row, day, the draft's Gmail address) per App ID in localStorage, so the panel can say Requested.
  const CI_KEY = 'iris-contract';
  const ciUi = { refs: {}, note: null, busy: false };
  const DRAFT_LINK = /^https:\/\/mail\.google\.com\/mail\/[^\s"<>]*$/;
  const CI_REF_MS = 2 * 3600000; // the confirm page may sit open a while before Liang presses
  function ciStore() { try { const o = JSON.parse(localStorage.getItem(CI_KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function contractState(app) { const o = ciStore(); const r = app && Object.prototype.hasOwnProperty.call(o, app) ? o[app] : null; return r && /^\d{6,10}$/.test(String(r.sid || '')) ? r : null; }
  function contractBlock(m) {
    const r = m.ci; const why = ciUi.busy ? 'Reading the family from AIMS…' : (m.dirty ? 'Save your changes first' : oth3() && !oth3().disabled && !oth3().readOnly && !String(m.reb || '').trim() ? 'Choose the rebates first' : null); // D131: without the field (AIMS changed it) the press still works and the e-mail says None
    const status = r ? 'Requested ' + new Date(r.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ' · Student ID ' + r.sid + (r.state === 'already' ? ' (already in the Sheet)' : '')
      : 'Adds the student to the enrolment Sheet with a new Student ID and drafts the e-mail to Finance and the Registrar. Nothing is sent.';
    return h('section', { class: 'iris-ci', 'aria-label': 'Contract and invoice' }, h('h3', {}, 'Contract and invoice'),
      h('p', { class: r ? '' : 'iris-muted', role: 'status' }, status),
      rebatesRow(m),
      m.ciNote ? h('p', { class: 'iris-unsaved' }, m.ciNote) : null,
      r && r.draft && DRAFT_LINK.test(r.draft) ? h('a', { class: 'iris-link', href: r.draft, target: '_blank', rel: 'noopener' }, 'Open the draft in Gmail') : null,
      h('button', { type: 'button', class: 'iris-btn iris-neu iris-ar-full', disabled: why ? true : null, title: why, 'aria-busy': ciUi.busy ? 'true' : null, onclick: requestContract }, gmailLogo(), 'Request Contract & Invoice'));
  }
  // ---- D131: approved rebates (proposals/aims-rebates.md). Picked in a dialog, kept in the application's Other 3 ("Rebates" on screen),
  // read by the web app, which turns them into the e-mail's Rebates lines from the pre-approved table (contract.gs REBATE_TABLE_: the
  // category names here must match it). Text Iris does not recognise in Other 3 is kept as written, after Iris's own parts.
  const REB_CATS = ['K1/K2 (Direct)', 'Chinese (Direct)', 'Non-Chinese (Direct)', 'All Agents', 'Japanese', 'Open House', 'Embassy', 'Alumni', 'Educator Grant (Uni & Poly)', 'No table category'];
  // Fee components (fixed order) and the values each takes; each template ticks its own (contract.gs REBATE_TABLE_, change both)
  const REB_FEES = [['Placement Test Fee', ['rebate', 'waived']], ['Enrolment Fee', ['rebate', 'waived']], ['Development Fee', ['20% off']], ['EAL Fee', ['first-year rebate']], ['Tuition Fee', ['6% off', '10% off', '20% off']]];
  const REB_TPL = {
    'K1/K2 (Direct)': { 'Enrolment Fee': 'rebate', 'Tuition Fee': '10% off' }, 'Chinese (Direct)': { 'Enrolment Fee': 'rebate' },
    'Non-Chinese (Direct)': { 'Placement Test Fee': 'rebate', 'Enrolment Fee': 'rebate' }, 'All Agents': { 'Enrolment Fee': 'rebate', 'Tuition Fee': '10% off' },
    'Japanese': { 'Placement Test Fee': 'rebate', 'Enrolment Fee': 'rebate', 'EAL Fee': 'first-year rebate' }, 'Open House': { 'Enrolment Fee': 'rebate' },
    'Embassy': { 'Placement Test Fee': 'waived', 'Enrolment Fee': 'waived', 'Development Fee': '20% off', 'Tuition Fee': '20% off' },
    'Alumni': { 'Enrolment Fee': 'rebate', 'Tuition Fee': '10% off' }, 'Educator Grant (Uni & Poly)': { 'Enrolment Fee': 'rebate', 'Tuition Fee': '6% off' }, 'No table category': {} };
  const rebComps = (list) => { const out = {}; if (/^none$/i.test(list)) return out; let ok = true;
    String(list).split(',').map(x => x.trim()).filter(Boolean).forEach(piece => { const fe = REB_FEES.find(f => piece.toLowerCase().indexOf(f[0].toLowerCase() + ' ') === 0);
      const v = fe ? piece.slice(fe[0].length + 1).trim().toLowerCase() : ''; if (fe && fe[1].indexOf(v) >= 0) out[fe[0]] = v; else ok = false; });
    return ok ? out : null; };
  const rebSame = (a, b) => REB_FEES.every(f => (a[f[0]] || '') === ((b || {})[f[0]] || ''));
  const REB_REFS = [['', 'No'], ['Refer a Friend', 'An ISS family'], ['Alumni Referral', 'An alumnus'], ['ISS Community Referral', 'ISS community member']];
  const REB_FAMS = [['', '1st or only child'], ['2nd child', '2nd child'], ['3rd child onwards', '3rd or later']];
  const rebShow = (v) => v === 'first-year rebate' ? 'Rebate, first year' : v.charAt(0).toUpperCase() + v.slice(1);
  const rebClean = (v) => String(v || '').replace(/[;\r\n]+/g, ',').replace(/\s+/g, ' ').trim().slice(0, 80);
  function rebParse(text) {
    const r = { cat: '', comps: {}, fam: '', ref: '', refName: '', refSid: '', what: '', who: '', kept: [] };
    String(text || '').split(';').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean).forEach(part => {
      let mm; const ci = part.indexOf(':'); const head = ci > 0 ? part.slice(0, ci).trim() : part;
      if (!r.cat && Object.prototype.hasOwnProperty.call(REB_TPL, head)) { const c = ci > 0 ? rebComps(part.slice(ci + 1).trim()) : Object.assign({}, REB_TPL[head]); if (c) { r.cat = head; r.comps = c; return; } }
      if (!r.fam && (mm = /^Family Fee: (2nd child|3rd child onwards)$/i.exec(part))) { r.fam = mm[1].toLowerCase(); return; }
      if (!r.ref && (mm = /^Refer a Friend: (.+?)(?: \((\d{4,10})\))?$/i.exec(part))) { r.ref = 'Refer a Friend'; r.refName = mm[1]; r.refSid = mm[2] || ''; return; }
      if (!r.ref && (mm = /^(Alumni Referral|ISS Community Referral): (.+)$/i.exec(part))) { r.ref = REB_REFS.find(x => x[0].toLowerCase() === mm[1].toLowerCase())[0]; r.refName = mm[2]; return; }
      if (!r.what && (mm = /^Other: (.+) \(approved by (.+)\)$/i.exec(part))) { r.what = mm[1]; r.who = mm[2]; return; }
      r.kept.push(part);
    });
    return r;
  }
  function rebFormat(r) {
    const out = [];
    if (r.cat) { const c = REB_FEES.filter(f => r.comps[f[0]]).map(f => f[0] + ' ' + r.comps[f[0]]); out.push(r.cat + ': ' + (c.length ? c.join(', ') : 'none')); }
    if (r.fam) out.push('Family Fee: ' + r.fam);
    if (r.ref === 'Refer a Friend') out.push('Refer a Friend: ' + r.refName + (r.refSid ? ' (' + r.refSid + ')' : ''));
    else if (r.ref) out.push(r.ref + ': ' + r.refName);
    if (r.what) out.push('Other: ' + r.what + ' (approved by ' + r.who + ')');
    return out.concat(r.kept).join('; ');
  }
  // The suggestion, never saved by itself: an agent first, then Japanese (Liang's pick for Kei NAGAURA, K2), K1/K2, China, the rest.
  function rebPreset() {
    const f = arcFacts(); const nat = String(f.nationality || '').toUpperCase(); const intake = txt(T('lblIntakeID')());
    if (f.agent) return 'All Agents';
    if (/^JAPAN/.test(nat)) return 'Japanese';
    if (/(^|-)K[12]$/i.test(intake.trim())) return 'K1/K2 (Direct)';
    if (/^CHINA\b/.test(nat)) return 'Chinese (Direct)';
    return 'Non-Chinese (Direct)';
  }
  function rebSummary(text) {
    const r = rebParse(text); const bits = [];
    if (r.cat) bits.push(r.cat + (rebSame(r.comps, REB_TPL[r.cat]) ? '' : ' (adjusted)')); if (r.fam) bits.push('Family Fee ' + r.fam); if (r.ref) bits.push(r.ref + (r.refName ? ' (' + r.refName + ')' : ''));
    if (r.what) bits.push(r.what); return bits.concat(r.kept).join(' · ');
  }
  function relabelOth3() { const l = oth3Label(); if (l && /^\s*Other\s*3\s*[*:]?\s*$/i.test(l.textContent || '')) l.textContent = 'Rebates'; }
  function rebatesRow(m) {
    const t = String(m.reb || '').trim(); const f = oth3(); const locked = !f || f.disabled || f.readOnly;
    if (!f) return h('p', { class: 'iris-ci-reb iris-muted' }, 'Rebates: Iris can’t find AIMS’s Other 3 field, so the e-mail will say None.');
    if (locked) return h('p', { class: 'iris-ci-reb' }, h('span', { class: 'iris-ci-reb-l' }, 'Rebates: '), t ? rebSummary(t) : 'none', h('span', { class: 'iris-muted' }, ' (AIMS has locked this field)'));
    return h('p', { class: 'iris-ci-reb' }, h('span', { class: 'iris-ci-reb-l' }, 'Rebates: '), t ? rebSummary(t) : h('span', { class: 'iris-muted' }, 'not chosen yet'),
      locked ? null : h('button', { type: 'button', class: 'iris-link iris-ci-reb-btn', 'aria-haspopup': 'dialog', onclick: () => openRebates(m) }, t ? 'Change' : 'Choose rebates'));
  }
  // Why Iris suggests the group, in the officer's words (D161); follows the order of rebPreset
  function rebWhy(preset) {
    const f = arcFacts(); if (preset === 'All Agents') return 'they applied through ' + f.agent;
    if (preset === 'Japanese') return 'the nationality is Japan';
    if (preset === 'K1/K2 (Direct)') return 'the child is joining ' + txt(T('lblIntakeID')()).trim().slice(-2).toUpperCase();
    const nat = String(f.nationality || '').trim().toLowerCase().replace(/(^|[\s(-])[a-z]/g, c => c.toUpperCase());
    return 'they applied directly' + (nat ? ' and the nationality is ' + nat : '');
  }
  // D161: questions on the left, what the family gets on the right (proposals/aims-rebates-screen.md). Only the screen: the line written
  // to Other 3 and the save are D131's.
  function openRebates(m) {
    const f = oth3(); if (!f || f.disabled || f.readOnly) return;
    const cur = rebParse(val(f)); const preset = rebPreset(); const suggested = cur.cat ? '' : preset; const reason = suggested ? rebWhy(preset) : '';
    const first = cur.cat || preset; const tplOf = (c) => Object.assign({}, REB_TPL[c]);
    const st = { cat: first, comps: Object.assign({}, cur.cat ? cur.comps : REB_TPL[first]), fam: cur.fam, ref: cur.ref, refName: cur.refName, refSid: cur.refSid, oth: !!cur.what, what: cur.what, who: cur.who };
    const snap = () => JSON.stringify([st.cat, REB_FEES.map(x => st.comps[x[0]] || ''), st.fam, st.ref, st.refName, st.refSid, st.oth, st.what, st.who]); const start = snap();
    let open = !rebSame(st.comps, REB_TPL[st.cat]); let walking = false;
    const name = m.name || m.appId;

    // the group
    const opt = (c) => h('option', { value: c }, c === 'No table category' ? 'None of these' : c);
    const catSel = h('select', { name: 'iris-reb-cat', id: 'iris-reb-cat', class: 'iris-reb-cat', 'aria-describedby': 'iris-reb-why' },
      h('optgroup', { label: 'Most families' }, REB_CATS.slice(0, 5).map(opt)), h('optgroup', { label: 'Special groups' }, REB_CATS.slice(5, 9).map(opt)), h('optgroup', { label: 'Neither' }, REB_CATS.slice(9).map(opt)));
    catSel.value = st.cat;
    const why = h('p', { class: 'iris-reb-why', id: 'iris-reb-why' });
    const und = h('p', { class: 'iris-reb-und', role: 'status', hidden: true });
    // Arrowing through a closed list changes it step by step; keep the one Undo for the whole walk
    catSel.addEventListener('keydown', (e) => { if (e.key !== 'Tab' && e.key !== 'Escape') walking = true; });
    ['blur', 'mousedown'].forEach(n => catSel.addEventListener(n, () => { walking = false; }));
    catSel.addEventListener('change', () => {
      const before = { cat: st.cat, comps: st.comps }; const lost = REB_FEES.filter(x => (before.comps[x[0]] || '') !== (REB_TPL[before.cat][x[0]] || '')).map(x => x[0]);
      st.cat = catSel.value; st.comps = tplOf(st.cat);
      if (lost.length) {
        und.hidden = false;
        und.replaceChildren('Your ' + lost.join(' and ') + ' change was removed. ', h('button', { type: 'button', class: 'iris-link', onclick: () => {
          st.cat = catSel.value = before.cat; st.comps = before.comps; und.hidden = true; open = true; draw(); catSel.focus(); } }, 'Undo'));
      } else if (!(walking && !und.hidden)) und.hidden = true;
      draw();
    });

    // single fees
    const feeSels = REB_FEES.map(x => h('select', { name: 'iris-reb-feeval', 'data-fee': x[0], 'aria-label': x[0] }, h('option', { value: '' }, 'No rebate'), x[1].map(v => h('option', { value: v }, rebShow(v)))));
    feeSels.forEach(sel => sel.addEventListener('change', () => { const c = Object.assign({}, st.comps); const k = sel.getAttribute('data-fee'); if (sel.value) c[k] = sel.value; else delete c[k]; st.comps = c; und.hidden = true; draw(); }));
    const back = h('button', { type: 'button', class: 'iris-link iris-reb-back', onclick: () => { st.comps = tplOf(st.cat); und.hidden = true; draw(); tog.focus(); } });
    const fees = h('div', { class: 'iris-reb-fees', id: 'iris-reb-fees', role: 'group', 'aria-label': 'Each fee' }, REB_FEES.map((x, i) => h('div', { class: 'iris-reb-fee' }, h('span', {}, x[0]), feeSels[i])), back);
    const tog = h('button', { type: 'button', class: 'iris-link iris-reb-tog', 'aria-controls': 'iris-reb-fees', onclick: () => { open = !open; draw(); } });

    // sibling, referral, anything else
    const radios = (nm, list, key, after) => list.map(x => { const i = h('input', { type: 'radio', name: nm, value: x[0] }); i.checked = st[key] === x[0];
      i.addEventListener('change', () => { st[key] = x[0]; if (after) after(); draw(); }); return h('label', { class: 'iris-reb-opt' }, i, h('span', {}, x[1])); });
    const unflag = (i) => { const id = i.getAttribute('aria-describedby'); if (!id) return; const msg = d.querySelector('#' + id); if (msg) msg.hidden = true;
      d.querySelectorAll('[aria-describedby="' + id + '"]').forEach(x => { x.removeAttribute('aria-invalid'); x.removeAttribute('aria-describedby'); }); };
    const field = (nm, label, key, more) => { const i = h('input', Object.assign({ type: 'text', name: nm, maxlength: '80', autocomplete: 'off' }, more)); i.value = st[key] || '';
      i.addEventListener('input', () => { st[key] = i.value; unflag(i); answer(); }); return { i: i, el: h('label', { class: 'iris-reb-field' }, h('span', {}, label), i) }; };
    const rn = field('iris-reb-refname', 'Referrer’s name', 'refName'), rs = field('iris-reb-refsid', 'Their Student ID, if you have it', 'refSid', { inputmode: 'numeric' });
    const refPair = h('div', { class: 'iris-reb-pair' }, rn.el, rs.el);
    const refErr = h('p', { class: 'iris-reb-err', id: 'iris-reb-referr', role: 'alert', hidden: true });
    const wh = field('iris-reb-what', 'What is it?', 'what', { placeholder: 'e.g. Term 1 tuition waived' }), by = field('iris-reb-who', 'Who approved it?', 'who');
    const othPair = h('div', { class: 'iris-reb-pair' }, wh.el, by.el);
    const othErr = h('p', { class: 'iris-reb-err', id: 'iris-reb-otherr', role: 'alert', hidden: true });
    const oth = h('input', { type: 'checkbox', name: 'iris-reb-other' }); oth.checked = st.oth;
    oth.addEventListener('change', () => { st.oth = oth.checked; if (!st.oth) { unflag(wh.i); unflag(by.i); } draw(); if (st.oth) wh.i.focus(); });
    const q = h('div', { class: 'iris-reb-q' },
      h('fieldset', {}, h('label', { class: 'iris-reb-lab', for: 'iris-reb-cat' }, 'Which rebate group is this family in?'), catSel, why, und, tog, fees),
      h('fieldset', {}, h('legend', {}, 'Which of the family’s children at ISS is this?'), h('div', { class: 'iris-reb-opts iris-reb-three' }, radios('iris-reb-fam', REB_FAMS, 'fam'))),
      h('fieldset', {}, h('legend', {}, 'Did someone refer them?'), h('div', { class: 'iris-reb-opts' }, radios('iris-reb-ref', REB_REFS, 'ref', () => { unflag(rn.i); unflag(rs.i); })), refPair, refErr),
      h('fieldset', {}, h('legend', {}, 'Was anything else approved?'), h('label', { class: 'iris-reb-opt' }, oth, h('span', {}, 'Yes, add it')), othPair, othErr));

    // the result
    const list = h('dl'); const notes = h('div');
    const kept = cur.kept.length ? h('div', { class: 'iris-reb-kept' }, h('b', {}, 'Already typed in AIMS'), cur.kept.map(k => h('p', {}, '“' + k + '”')), h('p', { class: 'iris-reb-warn' }, 'Kept and sent to Finance too. Check that it agrees with the list below.')) : null;
    const a = h('section', { class: 'iris-reb-a', 'aria-label': 'What this family gets' }, h('h3', {}, 'What this family gets'), kept, list, notes);
    const row = (key, label, parts, none) => h('div', { class: 'iris-reb-row' + (none ? ' iris-reb-no' : ''), 'data-row': key }, h('dt', {}, label), h('dd', {}, parts));
    const line = (v, from) => h('div', {}, v, from ? h('span', {}, from) : null);
    function answer() {
      const tpl = REB_TPL[st.cat]; const twice = []; const values = [];
      const rows = REB_FEES.map(x => {
        const fee = x[0]; const v = st.comps[fee]; const got = []; const changed = st.cat !== 'No table category' && (v || '') !== (tpl[fee] || '');
        const note = changed ? 'changed, ' + st.cat + ' normally gives ' + (tpl[fee] ? rebShow(tpl[fee]).toLowerCase() : 'none') : '';
        if (v) got.push([rebShow(v) + (st.cat === 'All Agents' && fee === 'Tuition Fee' && v === '10% off' ? ' if the year was paid by 31 Aug 2026' : ''), st.cat === 'No table category' ? 'added by you' : note || st.cat]);
        if (st.fam === '2nd child' && fee === 'Tuition Fee') got.push(['10% off', 'Family Fee, 2nd child']);
        if (st.fam === '3rd child onwards' && (fee === 'Tuition Fee' || fee === 'Enrolment Fee')) got.push([fee === 'Tuition Fee' ? '15% off' : 'Rebate', 'Family Fee, 3rd child or later']);
        if (got.length > 1) twice.push(fee); got.forEach(g => values.push(g[0]));
        const parts = got.length ? got.map(g => line(g[0], g[1])) : ['No rebate'];
        if (!v && note) parts.push(h('span', {}, note));
        return row(fee, fee, parts, !got.length);
      });
      rows.push(row('Family Fee Programme', 'Family Fee Programme', [st.fam === '2nd child' ? '2nd child' : st.fam ? '3rd child or later' : 'Not used'], !st.fam));
      const who = String(st.refName || '').trim();
      if (!st.ref) rows.push(row('Referral', 'Referral', ['None'], true));
      else rows.push(row('Referral', st.ref, [line(st.ref === 'ISS Community Referral' ? 'Nothing for this family' : 'S$2,500 credit', st.ref === 'Refer a Friend'
        ? 'and S$2,500 credit to ' + (who ? who + '’s family' : 'the referring family') : 'S$2,500 paid to ' + (who || (st.ref === 'Alumni Referral' ? 'the alumnus' : 'the referrer')) + ' after one semester’s fees')]));
      if (st.oth) rows.push(row('Other', 'Also approved', [line(String(st.what || '').trim() || 'Not filled in yet', String(st.who || '').trim() ? 'approved by ' + String(st.who).trim() : 'who approved it?')]));
      list.replaceChildren(...rows);
      const n = [];
      if (twice.length) n.push(h('p', { class: 'iris-reb-note iris-reb-warn' }, (twice.length > 1 ? twice.join(' and ') + ' each have' : twice[0] + ' has') + ' two rebates. Finance decides whether both apply.'));
      if (values.some(v => /^Rebate/.test(v))) n.push(h('p', { class: 'iris-reb-note' }, 'Rebate: billed now, credited on the next school fees invoice.'));
      if (values.indexOf('Waived') >= 0) n.push(h('p', { class: 'iris-reb-note' }, 'Waived: not billed.'));
      notes.replaceChildren(...n);
    }
    function draw() {
      why.textContent = suggested ? (st.cat === suggested ? 'Suggested because ' + reason + '.' : 'Suggested was ' + suggested + ', because ' + reason + '.') : ''; why.hidden = !suggested;
      fees.hidden = !open; tog.textContent = open ? 'Hide the fees' : 'Change a single fee'; tog.setAttribute('aria-expanded', String(open));
      REB_FEES.forEach((x, i) => { feeSels[i].value = st.comps[x[0]] || ''; });
      back.hidden = rebSame(st.comps, REB_TPL[st.cat]); back.textContent = st.cat === 'No table category' ? 'Clear these fees' : 'Put back the ' + st.cat + ' rebates';
      refPair.hidden = !st.ref; rs.el.hidden = st.ref !== 'Refer a Friend'; othPair.hidden = !st.oth;
      answer();
    }

    // leaving and saving
    const close = () => { document.removeEventListener('keydown', onKey, true); d.close(); d.remove(); };
    const save = () => {
      [rn.i, rs.i, wh.i, by.i].forEach(unflag); let bad = null;
      const flag = (msg, text, i) => { msg.textContent = text; msg.hidden = false; i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', msg.id); bad = bad || i; };
      const r = { cat: st.cat, comps: st.comps, fam: st.fam, ref: st.ref, refName: '', refSid: '', what: '', who: '', kept: cur.kept };
      if (r.ref) { r.refName = rebClean(st.refName); if (r.ref === 'Refer a Friend') r.refSid = rebClean(st.refSid).replace(/\D/g, ''); }
      if (st.oth) { r.what = rebClean(st.what); r.who = rebClean(st.who); }
      if (r.ref && !r.refName) flag(refErr, 'Add the referrer’s name.', rn.i);
      else if (r.refSid && !/^\d{4,10}$/.test(r.refSid)) flag(refErr, 'A Student ID has 4 to 10 digits. Leave it empty if you don’t have it.', rs.i);
      if (st.oth && !r.what) flag(othErr, r.who ? 'Add what was approved.' : 'Add what was approved and who approved it.', wh.i);
      if (st.oth && !r.who) flag(othErr, r.what ? 'Add who approved it.' : 'Add what was approved and who approved it.', by.i);
      if (bad) { bad.focus(); bad.scrollIntoView({ block: 'nearest' }); return; }
      const fNow = oth3(); if (!fNow || fNow.disabled || fNow.readOnly) { close(); return; }
      const wasDirty = isDirty();
      fNow.value = rebFormat(r); ['input', 'change'].forEach(n => fNow.dispatchEvent(new Event(n, { bubbles: true })));
      close();
      if (!wasDirty && !guardWhy()) doSave(false); else forceRender(); // as D102: save only when nothing else of Liang's is unsaved
    };
    const foot = h('div', { class: 'iris-reb-foot iris-row iris-dlg-btns' }, h('p', {}, 'Saved on this application in AIMS, for Finance.'),
      h('button', { type: 'button', class: 'iris-btn iris-neu', onclick: () => close() }, 'Cancel'), h('button', { type: 'button', class: 'iris-btn iris-navy', onclick: save }, 'Save rebates'));
    const keep = () => { ask.hidden = true; foot.hidden = false; catSel.focus(); };
    const stay = h('button', { type: 'button', class: 'iris-btn iris-neu', onclick: keep }, 'Keep editing');
    const ask = h('div', { class: 'iris-reb-ask iris-row iris-dlg-btns', role: 'alert', hidden: true }, h('p', {}, 'Leave without saving your changes?'), stay,
      h('button', { type: 'button', class: 'iris-btn iris-navy', onclick: () => close() }, 'Leave'));
    const d = h('dialog', { class: 'iris-dlg iris-reb-dlg', 'aria-labelledby': 'iris-reb-title' },
      h('div', { class: 'iris-reb-head' }, h('h2', { id: 'iris-reb-title' }, 'Rebates for ' + name)), h('div', { class: 'iris-reb-body' }, q, a), foot, ask);
    // Escape is taken at the key: Chrome closes a dialog on a repeated Escape even when its cancel event is stopped
    function onKey(e) {
      if (!d.isConnected) { document.removeEventListener('keydown', onKey, true); return; }
      if (e.key !== 'Escape') return; e.preventDefault(); e.stopPropagation(); if (e.repeat) return;
      if (!ask.hidden) keep(); else if (snap() === start) close(); else { foot.hidden = true; ask.hidden = false; stay.focus(); }
    }
    d.addEventListener('cancel', (e) => e.preventDefault()); d.addEventListener('close', () => { if (d.isConnected) close(); });
    document.addEventListener('keydown', onKey, true);
    document.body.append(d); draw(); d.showModal(); catSel.focus();
  }
  // The family list on the applicant profile (Applicant ID page), read by header name. Signed out or changed markup: an empty list and why.
  async function readFamilyList(urid) {
    const res = await fetch('/AIMSWEB/admin/userdatabase/applicantV12/frmApplicantProfile.aspx?strID=' + encodeURIComponent(urid), { credentials: 'same-origin' });
    if (!res.ok) return { rows: [], why: 'http' };
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    const tbl = doc.querySelector('table[id$="GVResultUserFamLnk_DXMainTable"]');
    if (!tbl) return { rows: [], why: doc.querySelector('input[type=password]') ? 'signedout' : 'nogrid' };
    const hdr = doc.querySelector('tr[id*="GVResultUserFamLnk_DXHeadersRow"]'); const cols = []; // live: the header row sits outside the main table; its cell positions match the data rows
    if (hdr) Array.from(hdr.cells).forEach((c, i) => { cols[i] = htxt(c); });
    const at = (re) => cols.findIndex(t => re.test(t || ''));
    const ix = { name: at(/^Full Name$/i), rel: at(/^Relationship$/i), mobile: at(/^Mobile$/i), tel: at(/^Tel\s*\(H\)$/i), email: at(/^E-?Mail$/i), email2: at(/^E-?Mail\s*2$/i), guar: at(/^Guar+antor\??$/i) };
    const rows = Array.from(tbl.querySelectorAll('tr[id*="DXDataRow"]')).map(tr => {
      const g = (k) => ix[k] >= 0 && tr.cells[ix[k]] ? htxt(tr.cells[ix[k]]) : '';
      const u = Array.from(tr.cells).map(c => htxt(c)).find(t => /^URID\d+$/i.test(t)) || '';
      return { name: g('name'), rel: g('rel'), mobile: g('mobile'), tel: g('tel'), email: g('email'), email2: g('email2'), urid: u, guar: g('guar') };
    }).filter(x => x.name).slice(0, 8);
    return { rows: rows, why: rows.length ? '' : 'empty' };
  }
  function requestContract() {
    if (!SITE.contract || ciUi.busy) return;
    const app = val(A('txtAppID')()); const urid = val(A('txtURID')()); const nameEl = A('txtFullname')(); const fullName = nameEl ? String(nameEl.value || '').trim() : '';
    if (!app) return;
    const ref = newRef(); const name = 'iris-contract-' + ref.slice(0, 12);
    const labels = ['Read the application and the family in AIMS', 'Check the Sheet for this AIMS ID', 'Show the Student ID and the e-mail'];
    const tab = openIrisTab(name, 'Opening Request Contract & Invoice…', tabFacts(fullName, app), labels, ['now', '', ''], 'Usually a few seconds. Keep this tab open.', 'Contract and invoice');
    if (!tab) { ciUi.note = { app: app, text: 'Chrome blocked the new tab. Allow pop-ups for AIMS, then press again.' }; forceRender(); return; }
    const pid = A('cboPURID')(); const sel = pid && pid.selectedIndex >= 0 ? pid.options[pid.selectedIndex] : null;
    const f = Object.assign({ step: 'contract', aims: location.hostname, appId: app, urid: urid, fullName: fullName, intake: txt(T('lblIntakeID')()),
      dob: isoDate(real(val(A('ASPxDateEdDOB_I')()))), approval: selText(T('cboApprStatus')()), conditions: val(T('txtOfferCond')()), template: selText(T('cboConfLetterDocTemplate')()),
      sponsor: picked(A('cboIsSponsor')()), media: picked(A('cboMktgMedia')()), aimsSid: val(A('txtStudID')()),
      parentUrid: sel && /^URID\d+$/i.test(sel.value || '') ? sel.value : '', parentName: picked(pid), priEmail: val(A('txtPriEMail')()), priTel: val(A('txtPriTel')()), address: val(A('txtPriMAddr')()), rebates: val(oth3()) }, arcFacts());
    ciUi.busy = true; ciUi.note = null; forceRender();
    const post = (fam) => {
      ciUi.busy = false;
      if (tab.closed) { ciUi.note = { app: app, text: 'The Google tab was closed, so nothing was sent. Press again.' }; forceRender(); return; }
      Object.keys(ciUi.refs).forEach(k => { if (Date.now() - ciUi.refs[k].t > CI_REF_MS) delete ciUi.refs[k]; });
      ciUi.refs[ref] = { app: app, t: Date.now() };
      f.family = JSON.stringify(fam.rows); f.ref = ref;
      if (fam.why === 'signedout') ciUi.note = { app: app, text: 'AIMS signed you out while reading the family, so the e-mail lists only the Parent/ Guardian.' };
      paintIrisTab(tab, ['done', 'now', '']);
      const form = h('form', { method: 'post', action: DRIVE_APP_URL, target: name, 'accept-charset': 'UTF-8', hidden: true, class: 'iris-drive-post' }, Object.keys(f).map(k => h('input', { type: 'hidden', name: k, value: f[k] })));
      document.body.append(form); form.submit(); form.remove();
      forceRender();
    };
    (urid ? readFamilyList(urid) : Promise.resolve({ rows: [], why: 'nourid' })).then(post, () => post({ rows: [], why: 'error' }));
  }
  // The web app's answer: only Apps Script's frame, a ref this tab sent in the last 2 hours (used once, or twice after "already"), for the application it was sent for.
  function onContract(e) {
    const d = e.data; if (!d || typeof d !== 'object' || d.type !== 'iris-contract' || !WEBAPP_ORIGIN.test(e.origin || '')) return;
    const ref = typeof d.ref === 'string' ? d.ref : ''; if (!ref || !Object.prototype.hasOwnProperty.call(ciUi.refs, ref)) return;
    const sent = ciUi.refs[ref]; if (d.state !== 'already') delete ciUi.refs[ref]; // after "Already in the Sheet" the same tab may draft again and answer once more
    if (Date.now() - sent.t > CI_REF_MS || d.appId !== sent.app || (d.state !== 'done' && d.state !== 'already') || !/^\d{6,10}$/.test(String(d.sid || ''))) return;
    const o = ciStore(); const old = o[sent.app] || {};
    o[sent.app] = { sid: String(d.sid), row: Number(d.row) > 0 ? Number(d.row) : 0, t: d.state === 'already' && old.t ? old.t : Date.now(), state: d.state,
      draft: typeof d.draft === 'string' && DRAFT_LINK.test(d.draft) ? d.draft : (old.draft || '') };
    try { localStorage.setItem(CI_KEY, JSON.stringify(o)); } catch (x) { /* full or blocked: the block stays Not requested */ }
    forceRender();
  }
  function stageEl(m, step, cur) {
    const idx = PATH.findIndex(p => p.id === step); const lab = PATH[idx].label; const acts = stepActions(m, step, cur);
    const list = (step === 'decide' || step === 'received') ? m._emptyList : []; const CAP = 6;
    const top = h('div', { class: 'iris-rp-top' }, h('h2', { class: 'iris-rp-h', tabindex: '-1' }, lab), h('p', { class: 'iris-rp-count' + (m.empties.length ? ' iris-ar-has' : '') }, countLine(m)));
    if (step === 'decide' && cur.bad) top.append(h('p', {}, 'AIMS shows this application as ' + (cur.badLabel || 'rejected').toLowerCase() + '.'));
    if (cur.unsent) { const nb = noticeEl(m); if (nb) top.append(nb); }
    if (cur.unsent) top.append(h('p', { class: 'iris-muted' }, 'AIMS still shows Pending Submission and has switched its Submit button off. You can approve or reject it from here.'));
    if (step === 'received') top.append(h('p', { class: 'iris-muted' }, 'Send it for approval when the form is complete.'));
    if (step === 'letter') top.append(h('p', { class: 'iris-muted' }, 'Reference ' + (m.loo || 'not set') + (m.issue ? ' · letter dated ' + niceDate(m.issue) : '') + ' · reply due ' + (m.replyDue ? niceDate(m.replyDue) : 'not set') + (m.template ? ' · ' + m.template : '')));
    if (step === 'answer') top.append(h('p', { class: 'iris-muted' }, 'Record the family’s reply. Confirmation: ' + (m.conf || 'not set') + (m.replyDue ? ' · reply due ' + niceDate(m.replyDue) : '') + '.'));
    if (step === 'contract') top.append(h('p', { class: 'iris-muted' }, m.contracts.length ? m.contracts.map(k => (k.no || 'Contract') + ' ' + (k.appr || '') + (k.void ? ' (void)' : '')).join(' · ') : 'No contract yet.'));
    if (step === 'fees') top.append(h('p', { class: 'iris-muted' }, 'Payables and payment records are raised and paid in finance.'), m.tabs.Payables !== undefined ? link('Open Payables tab', () => jumpToTab('Payables')) : null, m.tabs['Payment Records'] !== undefined ? link('Open Payment Records tab', () => jumpToTab('Payment Records')) : null);
    if (step === 'enrol') top.append(h('p', { class: 'iris-muted' }, cur.allDone ? 'This application is enrolled.' : 'Convert the accepted application to an enrolment.'));
    if (showAimsMsg(m)) top.append(aimsMsgEl(m));
    if (step === 'decide' && !cur.bad && m.cond) top.append(h('p', { class: 'iris-muted' }, 'Conditional offer: ' + (m.condText || 'yes')));
    const kids = [top];
    if (list.length) {
      const ul = h('ul', { class: 'iris-rp-list' }, list.slice(0, CAP).map(e => h('li', {}, h('button', { type: 'button', class: 'iris-ef', onclick: () => jumpToCtl(e.ctl) }, h('span', { class: 'iris-ef-n' }, e.name), h('span', { class: 'iris-ef-s' }, e.section)))));
      if (list.length > CAP) ul.append(h('li', {}, h('button', { type: 'button', class: 'iris-ef iris-ef-more', onclick: () => jumpToCtl(list[CAP].ctl) }, 'and ' + (list.length - CAP) + ' more')));
      kids.push(ul);
    }
    if (SITE.contract && !m.isNew && /^approved$/i.test(m.appr)) kids.push(contractBlock(m));
    const foot = h('div', { class: 'iris-rp-foot' });
    if (m.dirty) foot.append(h('p', { class: 'iris-unsaved', role: 'status' }, UNSAVED_NOTE));
    if (acts.length) foot.append(h('div', { class: 'iris-rp-acts' }, acts.map(x => actBtn(x, m, true))));
    if (foot.children.length) kids.push(foot);
    return withFinance(h('aside', { class: 'iris-rp', 'aria-label': 'Next step: ' + lab }, kids), canInvoice(m));
  }

  // =====================================================================
  // D98 (proposals/aims-new-application.md): the New Application form in the record frame. What AIMS will refuse is named before Save,
  // the Programme is a card with a grade-by-age guide, Submit says what is missing, and one footer (Back, wide Save, Actions) serves
  // both application pages. Every button still clicks AIMS's own button; nothing typed is kept anywhere.
  // =====================================================================
  const emptySel = (e) => { if (!e) return false; const o = e.options && e.options[e.selectedIndex]; return !o || o.value === '' || /^--\s*select\s*--$/i.test(o.text.trim()); };
  const real = (d) => { const p = parseDate(d); if (!p || p.y < 1900 || !/^\d{2}-\d{2}-\d{4}$/.test(String(d).trim())) return null; const t = new Date(p.y, p.m - 1, p.d); return t.getFullYear() === p.y && t.getMonth() === p.m - 1 && t.getDate() === p.d ? p : null; };
  // the fields AIMS refuses to save without, in AIMS's own order (its alert names one group at a time)
  function readGaps(m) {
    const g = []; const el = (s) => A(s)(); const inp = (s) => { const e = el(s); return e ? String(e.value || '').trim() : ''; };
    const add = (label, section, ctl, note, key) => { if (ctl) g.push({ label, section, ctl, note: note || '', key }); };
    const idt = el('cboIDType') ? String(el('cboIDType').value || '') : '';
    if (!idt) add('ID Type', 'Student', el('cboIDType'), '', 'idtype');
    const IDS = { 'IDTYPE-NRIC': ['txtSNRIC', 'NRIC No.', 'NRIC'], 'IDTYPE-FIN': ['txtFinNo', 'FIN No.', 'FIN'], 'IDTYPE-PP': ['txtPassportNo', 'Passport No.', 'Passport'] };
    const want = IDS[idt];
    if (want) { if (!inp(want[0])) add(want[1], 'Student', el(want[0]), 'ID Type says ' + want[2] + ' (AIMS calls this Missing ID)', 'id'); }
    else if (!inp('txtSNRIC') && !inp('txtFinNo') && !inp('txtPassportNo')) add('NRIC, FIN or Passport No.', 'Student', el('txtSNRIC'), 'At least one (AIMS calls this Missing ID)', 'id');
    if (!inp('txtFullname')) add('Full Name', 'Student', el('txtFullname'), '', 'name');
    if (el('RBNGender_0') && ![0, 1, 2].some(i => { const r = el('RBNGender_' + i); return r && r.checked; })) add('Gender', 'Student', el('RBNGender_0'), '', 'gender');
    const dobE = el('ASPxDateEdDOB_I'); const dob = dobE ? real(dobE.value) : null;
    if (dobE && (!dob || ageOf(dobE.value) < 0)) add('Date of Birth', 'Student', dobE, 'Day-month-year, for example 14-03-2015', 'dob');
    if (el('cboNation') && emptySel(el('cboNation'))) add('Nationality', 'Student', el('cboNation'), '', 'nation');
    if (el('cboResidentStatus') && emptySel(el('cboResidentStatus'))) add('Resident Status', 'Student', el('cboResidentStatus'), '', 'res');
    if (el('cboHQuali') && emptySel(el('cboHQuali'))) add('Highest Qualification Achieved', 'Student', el('cboHQuali'), '', 'hq');
    if (dob && ageOf(dobE.value) >= 0 && ageOf(dobE.value) < 18 && el('cboPURID') && emptySel(el('cboPURID'))) add('Parent/ Guardian', 'Student', el('cboPURID'), 'AIMS asks only after the rest', 'parent');
    if (el('cboPriTel') && emptySel(el('cboPriTel'))) add('Tel/ Mobile', 'Primary Contact', el('cboPriTel'), 'Pick which number', 'tel');
    if (el('cboPriEMail') && emptySel(el('cboPriEMail'))) add('E-Mail', 'Primary Contact', el('cboPriEMail'), 'Pick which address', 'email');
    return g;
  }
  // what stands between this application and "Submit for Approval": the save fields, then the programme
  const todo = (m) => [...m._gapList.map(x => ({ label: x.label, section: x.section, note: x.note, ctl: x.ctl })), ...(m.progGap ? [{ label: 'Programme', section: 'choose the intake', note: '', prog: true }] : [])];
  const goTo = (x) => { if (x && x.prog) jumpToProg(); else if (x) jumpToCtl(x.ctl); };
  function jumpToProg() { const pc = $('.iris-pcard'); if (!pc) { jumpToTab('General'); return; } reveal(pc, pc); focusEl($('button', pc)); }

  // ---- grade by age (ISS Age Eligibility Charts: born September to August) ----
  const gradeIn = (dob, ay) => { const sb = dob.m >= 9 ? dob.y : dob.y - 1; const n = ay - sb - 6; return n >= -1 && n <= 12 ? n : null; };
  const gradeName = (n) => n === -1 ? 'K1' : n === 0 ? 'K2' : 'Grade ' + n;
  const gradeProg = (n) => n <= 0 ? 'Kindergarten' : n <= 5 ? 'IB PYP' : n <= 10 ? 'IB MYP' : 'IB DP or ISS High School Diploma';
  const ayLabel = (y) => y + '–' + String(y + 1).slice(2);
  function gradeGuide() {
    const dE = A('ASPxDateEdDOB_I')(); const dob = dE ? real(dE.value) : null; if (!dob) return null;
    const now = new Date(); const ay = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1; const chart = Math.min(Math.max(ay, 2024), 2026);
    const age = ageOf(dE.value); if (age < 0) return null;
    const line = (y, when) => { const n = gradeIn(dob, y); if (n === null) return h('li', {}, 'No ISS grade in ' + ayLabel(y));
      const yy = String(y).slice(2) + '-' + String(y + 1).slice(2); const intake = n >= 1 && n <= 10 ? ', intake AY' + yy + '-G' + n : '';
      return h('li', {}, gradeName(n) + ' in ' + ayLabel(y) + ' (' + gradeProg(n) + intake + '), ' + when); };
    return h('div', { class: 'iris-pc-guide' }, h('h4', {}, 'Grade by age'),
      h('ul', {}, line(ay, 'joining this school year'), line(ay + 1, 'joining next August')),
      h('p', { class: 'iris-muted' }, 'Born ' + niceDate(dE.value) + ', age ' + age + '.'),
      h('p', { class: 'iris-muted' }, 'Source: ISS Age Eligibility Chart ' + ayLabel(chart) + ' (born September to August). A guide only: you choose the intake.'));
  }

  // ---- what the panel says after a press: a notice (alert), cleared by the next edit ----
  let notice = null, showMarks = false, pendingSave = null;
  const setNotice = (n) => { notice = n; forceRender(); };
  const clearNotice = () => { if (notice || showMarks) { notice = null; showMarks = false; forceRender(); } };
  const idWord = () => { const t = (A('cboIDType')() || {}).value; return t === 'IDTYPE-NRIC' ? 'NRIC No. (ID Type says NRIC)' : t === 'IDTYPE-FIN' ? 'FIN No. (ID Type says FIN)' : t === 'IDTYPE-PP' ? 'Passport No. (ID Type says Passport)' : 'NRIC, FIN or Passport No.'; };
  function aimsLines(msgs) { return msgs.flatMap(t => String(t).split(/\r?\n/)).map(l => l.replace(/^\s*-\s*/, '').trim()).filter(l => l && !/^Missing information or invalid information/i.test(l)).map(l => /^Missing ID$/i.test(l) ? idWord() : l); }
  // click one of AIMS's buttons, taking AIMS's own alert (its lines are shown in the panel) and, when told to, its "save first" question
  function runAims(find, answerYes, quiet) {
    const t = find(); if (!t || isOff(t)) return null;
    const lines = [], raw = []; const oa = window.alert, oc = window.confirm;
    window.alert = function (msg) { lines.push(String(msg)); raw.push(arguments.length === 1 && isSavedMsg(msg)); };
    window.confirm = (msg) => answerYes && /need to be saved before proceed/i.test(String(msg)) ? true : oc.call(window, msg);
    armBase();
    try { t.click(); } finally { window.alert = oa; window.confirm = oc; }
    // D117 (T6): AIMS's success alone during the click is a save that worked: the toast, not "AIMS refused the save"
    if (raw.length && raw.every(Boolean)) { if (!quiet) { try { savedToast(); } catch (e) { /* ok */ } } return []; }
    if (lines.length) { baseSnap = prevBase === null ? baseSnap : prevBase; prevBase = null; }
    return lines;
  }
  // Save (footer, bar, dialog) and "Save and choose programme": a new form is checked first, so AIMS is not clicked while fields are missing
  const canNotice = (m) => { const c = currentStep(m); return (c.id === 'received' && !c.bad) || !!c.unsent; }; // only the Received panel and bar (and D168's Decide) can show a notice; elsewhere AIMS's own alert is left alone
  function doSave(viaProgramme) {
    if (guardWhy()) { forceRender(); return; } // D119: the intake window is open or the page is being reloaded from AIMS
    const m = readApp(); if (m.missing) return;
    if (!canNotice(m)) { clickArmed(A('BnSaveT')); forceRender(); return; }
    if (m.isNew && m._gapList.length) { showMarks = true; setNotice({ kind: 'gaps' }); jumpToCtl(m._gapList[0].ctl); return; }
    if (m.isNew) pendingSave = { name: !!m.name, dob: !!real(A('ASPxDateEdDOB_I')().value), id: !!(val(A('txtSNRIC')()) || val(A('txtFinNo')()) || val(A('txtPassportNo')())), idLabel: (m._gapList[0] || {}).label };
    const lines = runAims(viaProgramme ? A('BnAppProg') : A('BnSaveT'), !!viaProgramme && m.isNew);
    if (lines && lines.length) { pendingSave = null; showMarks = false; setNotice({ kind: 'aims', lines: aimsLines(lines) }); return; }
    showMarks = false; notice = null; forceRender();
  }
  function chooseProgramme() { if (intake.state === 'open') { focusIntake(); return; } if (guardWhy()) { forceRender(); return; } // D119: AIMS saves the record before it opens the window
    const m = readApp(); if (m.missing) return; if (m.isNew) { doSave(true); return; } if (!canNotice(m)) { clickAims(A('BnAppProg')); return; } const lines = runAims(A('BnAppProg'), false); if (lines && lines.length) setNotice({ kind: 'aims', head: 'AIMS did not open the intake list:', lines: aimsLines(lines) }); }
  function submitClick() {
    if (guardWhy()) { forceRender(); return; }
    const m = readApp(); if (m.missing) return;
    if (m.isNew) { setNotice({ kind: 'unsaved' }); return; }
    if (m.dirty) { setNotice({ kind: 'dirty' }); return; }
    if (todo(m).length) { setNotice({ kind: 'items' }); return; }
    dialog('Submit ' + (m.name || m.appId) + '’s application for approval?', [h('p', { class: 'iris-muted' }, 'This clicks AIMS’s own Submit for Approval button.')], [
      { label: 'Submit for approval', maroon: true, run: () => { notice = null; clickAims(A('BnSubmitApproval')); forceRender(); } }, { label: 'Cancel' }]);
  }
  const noticeEl = (m) => {
    if (!notice) return null;
    const goFirst = () => h('button', { type: 'button', class: 'iris-link iris-rp-go', onclick: () => { const mm = readApp(); if (!mm.missing) goTo(todo(mm)[0]); } }, 'Go to the first');
    if (notice.kind === 'gaps') return h('div', { class: 'iris-rp-box', role: 'alert' }, h('p', {}, 'Not saved. AIMS needs the fields marked below.'), goFirst());
    if (notice.kind === 'aims') return h('div', { class: 'iris-rp-box', role: 'alert' }, h('p', {}, notice.head || 'Not saved. AIMS refused the save:'), h('ul', {}, notice.lines.map(l => h('li', {}, l))), todo(m).length ? goFirst() : null);
    if (notice.kind === 'unsaved') return h('div', { class: 'iris-rp-box', role: 'alert' }, h('p', {}, 'Not submitted. Save the application first (bottom of the left panel).'), todo(m).length ? goFirst() : null);
    if (notice.kind === 'dirty') return h('div', { class: 'iris-rp-box', role: 'alert' }, h('p', {}, 'Not submitted. Save your changes first (bottom of the left panel).'));
    if (notice.kind === 'items') return h('div', { class: 'iris-rp-box', role: 'alert' }, h('p', {}, 'Not submitted. Finish the items below first.'), goFirst());
    if (notice.kind === 'lost') return h('div', { class: 'iris-rp-box', role: 'alert' }, h('p', {}, 'AIMS made ' + notice.app + ' but did not keep: ' + notice.fields.join(', ') + '. Fill them and Save.'));
    return null;
  };
  // the first save: the address gains ?strID=, and fields that AIMS did not keep are named (from memory only, never stored)
  function afterFirstSave(m) {
    if (m.isNew) return;
    if (!STRID) { try { const u = new URL(location.href); if (u.searchParams.get('strID') !== m.appId) { u.searchParams.set('strID', m.appId); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } } catch (e) { /* the address stays */ } }
    if (pendingSave) { baseSnap = snap(); const lost = []; if (pendingSave.name && !m.name) lost.push('Full Name'); if (pendingSave.dob && !real(A('ASPxDateEdDOB_I')().value)) lost.push('Date of Birth');
      if (pendingSave.id && !(val(A('txtSNRIC')()) || val(A('txtFinNo')()) || val(A('txtPassportNo')()))) lost.push(((A('cboIDType')() || {}).value === 'IDTYPE-NRIC') ? 'NRIC No.' : ((A('cboIDType')() || {}).value === 'IDTYPE-FIN') ? 'FIN No.' : 'Passport No.');
      pendingSave = null; if (lost.length) notice = { kind: 'lost', app: m.appId, fields: lost }; }
  }

  // ---- the footer (Back, wide Save, Actions) and the Actions menu ----
  function actionItems(m, withCancel) {
    const out = []; const add = (label, id, run) => { const t = A(id)(); if (t && !isOff(t)) out.push({ label, run }); };
    if (!m.isNew) { add('Refresh', 'BnRefreshT', guardedDiscard(A('BnRefreshT'), 'Refresh')); add('Print Application Form', 'BnPrintAppForm', () => clickAims(A('BnPrintAppForm'))); if (withCancel === true) add('Cancel', 'BnCancelT', guardedDiscard(A('BnCancelT'), 'Cancel')); else if (withCancel === 'panel') add('Cancel application…', 'BnCancelT', cancelApplication(m)); }
    add('Clear form…', 'BnClearT', clearForm());
    return out;
  }
  const actionsEl = (m) => menuEl(actionItems(m, 'panel'));
  function menuEl(items) {
    if (!items.length) return null;
    const menu = h('div', { class: 'iris-menu', role: 'menu', popover: 'manual', 'aria-label': 'Actions' });
    const btn = h('button', { type: 'button', class: 'iris-act', 'aria-haspopup': 'menu', 'aria-expanded': 'false' }, 'Actions ', h('span', { 'aria-hidden': 'true' }, '▾'));
    const close = (back) => { try { menu.hidePopover(); } catch (e) { menu.hidden = true; } btn.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', away, true); if (back) btn.focus(); };
    const away = (e) => { if (!menu.contains(e.target) && !btn.contains(e.target)) close(false); };
    items.forEach(it => menu.append(h('button', { type: 'button', role: 'menuitem', class: 'iris-mi', tabindex: '-1', onclick: () => { close(false); it.run(); } }, it.label)));
    const open = () => {
      try { menu.showPopover(); } catch (e) { menu.hidden = false; }
      const r = btn.getBoundingClientRect(); const mw = menu.offsetWidth, mh = menu.offsetHeight;
      menu.style.left = Math.max(8, r.right - mw) + 'px'; menu.style.top = Math.max(8, Math.min(r.bottom + 4, window.innerHeight - mh - 8)) + 'px';
      btn.setAttribute('aria-expanded', 'true'); document.addEventListener('pointerdown', away, true);
      const f = menu.querySelector('[role=menuitem]'); if (f) f.focus({ preventScroll: true });
      const shut = () => close(false); window.addEventListener('resize', shut, { once: true }); window.addEventListener('scroll', shut, { once: true, passive: true });
    };
    btn.addEventListener('click', () => { if (btn.getAttribute('aria-expanded') === 'true') close(true); else open(); });
    menu.addEventListener('keydown', (e) => { const its = [...menu.querySelectorAll('[role=menuitem]')]; const i = its.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); its[(i + 1) % its.length].focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); its[(i - 1 + its.length) % its.length].focus(); }
      else if (e.key === 'Home') { e.preventDefault(); its[0].focus(); } else if (e.key === 'End') { e.preventDefault(); its[its.length - 1].focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); } else if (e.key === 'Tab') close(false); });
    return [btn, menu];
  }
  // D100: the top line (Back and Actions) sits above the profile card; the footer of the On this page card holds Save alone
  const BACK_LABEL = '\u2039 Back'; // set to '\u2039 Applications' once the live read-only check shows Back lands on the Applications list
  function topEl(m) {
    const backWhy = offWhy(A('BnBackT')()); const acts = actionsEl(m);
    return h('div', { class: 'iris-pf-top' },
      h('button', { type: 'button', class: 'iris-back', 'data-iris-goes': 'find', disabled: backWhy ? true : null, title: backWhy, onclick: guardedDiscard(A('BnBackT'), 'Back') }, BACK_LABEL), acts);
  }
  function footEl(m) {
    const why = guardWhy() || offWhy(A('BnSaveT')());
    return h('div', { class: 'iris-pf-foot', role: 'group', 'aria-label': 'Save this application' },
      m.dirty ? h('p', { class: 'iris-pf-un', role: 'status' }, 'Changes not saved yet') : null, guardLine('pf'),
      h('div', { class: 'iris-pf-r1' },
        h('button', { type: 'button', class: 'iris-btn iris-save ' + (m.dirty ? 'iris-navy' : 'iris-neu'), disabled: why ? true : null, title: why, onclick: () => doSave(false) }, m.dirty ? 'Save changes' : 'Save')));
  }

  // ---- the Programme card (replaces AIMS's lone Apply for Programme button) and the dashed Records card ----
  function progCardEl(m) {
    const label = m.isNew ? 'Save and choose programme' : (m.intake ? 'Change programme' : 'Choose programme');
    const why = offWhy(A('BnAppProg')());
    const row = (l, v) => h('div', { class: 'iris-pc-row' }, h('span', { class: 'iris-pc-l' }, l), h('span', { class: 'iris-pc-v' }, v));
    const guide = gradeGuide();
    return h('section', { class: 'iris-gen iris-pcard', 'aria-labelledby': 'iris-pc-h' },
      h('div', { class: 'iris-pc-h' }, h('h3', { id: 'iris-pc-h' }, 'Programme'), h('span', { class: 'iris-card-st ' + (m.intake ? 'iris-done-t' : 'iris-tofill') }, m.intake ? 'Complete' : '1 to fill')),
      row('Intake', m.intake ? m.intake : h('span', { class: 'iris-pc-nc' }, 'Not chosen')),
      row('Programme', m.prog ? m.prog : h('span', { class: 'iris-pc-fill' }, 'Fills in with the intake')),
      h('div', { class: 'iris-pc-act' }, h('button', { type: 'button', class: 'iris-btn iris-neu', disabled: why || (guardWhy() && intake.state !== 'open') ? true : null, title: why || guardWhy(), onclick: chooseProgramme }, label),
        m.isNew ? h('span', { class: 'iris-pc-note' }, 'AIMS saves the form first, then opens the intake list.') : null),
      guide);
  }
  const recCardEl = () => h('section', { class: 'iris-gen iris-rcard', 'aria-label': 'Records' }, h('h3', {}, 'Records'), h('p', {}, 'Folder, Payables, Contracts and the other Records open after you save this application.'));

  // AIMS's own red message line after a press (e.g. "Missing Intake"); Dismiss hides that text until AIMS says something else
  let aimsMsgGone = '';
  const showAimsMsg = (m) => !!m.aimsMsg && m.aimsMsg !== aimsMsgGone && !/^record saved!?$/i.test(m.aimsMsg);
  // each AIMS round trip may say the same thing again (a second refused press), so a dismissed message comes back after it
  try { if (window.Sys && Sys.WebForms && Sys.WebForms.PageRequestManager) Sys.WebForms.PageRequestManager.getInstance().add_endRequest(() => { if (aimsMsgGone) { aimsMsgGone = ''; setTimeout(forceRender, 0); } }); } catch (e) { /* no async postbacks */ }
  const aimsMsgEl = (m) => h('div', { class: 'iris-rp-box', role: 'alert' }, h('p', {}, 'AIMS says: ' + m.aimsMsg),
    h('button', { type: 'button', class: 'iris-link', onclick: () => { aimsMsgGone = m.aimsMsg; forceRender(); } }, 'Dismiss'));
  // ---- the right panel of the Received step: "Submit for approval" ----
  function submitEl(m) {
    const list = todo(m); const CAP = 6; const n = list.length; const off = offWhy(A('BnSubmitApproval')());
    const top = h('div', { class: 'iris-rp-top' }, h('h2', { class: 'iris-rp-h', tabindex: '-1' }, 'Submit for approval'));
    if (m.isNew) top.append(h('p', { class: 'iris-muted' }, 'Not saved yet. Save is at the bottom of the left panel.'));
    top.append(h('p', { class: 'iris-rp-count' + (n ? ' iris-ar-has' : '') }, n ? plur(n, 'item') + ' before you can submit' : off && !m.isNew ? 'Nothing is missing, but AIMS has switched its Submit button off.' : 'Nothing is missing. This application is ready to submit.'));
    const kids = [top]; const nb = noticeEl(m); if (nb) kids.push(nb); if (showAimsMsg(m)) kids.push(aimsMsgEl(m));
    if (n) {
      const ul = h('ul', { class: 'iris-rp-list' }, list.slice(0, CAP).map(x => h('li', {}, h('button', { type: 'button', class: 'iris-ef', onclick: () => goTo(x) }, h('span', { class: 'iris-ef-n' }, x.label), h('span', { class: 'iris-ef-s' }, x.section)), x.note ? h('span', { class: 'iris-ef-note' }, x.note) : null)));
      if (n > CAP) ul.append(h('li', {}, h('button', { type: 'button', class: 'iris-ef iris-ef-more', onclick: () => goTo(list[CAP]) }, 'and ' + (n - CAP) + ' more')));
      kids.push(ul);
    }
    kids.push(h('div', { class: 'iris-rp-foot' }, h('div', { class: 'iris-rp-acts' }, h('button', { type: 'button', class: 'iris-btn iris-pri iris-ar-full', disabled: (off && !m.isNew) || guardWhy() ? true : null, title: guardWhy() || (m.isNew ? null : off), onclick: submitClick }, 'Submit for Approval'))));
    return h('aside', { class: 'iris-rp', 'aria-label': 'Next step: submit for approval' }, kids);
  }

  let lastCurrent = null;
  function forceRender() { lastSig = null; safeRender(); }
  const ovFact = (v, empty, shr) => v ? h('li', { class: shr ? 'iris-shr' : null, title: shr ? v : null }, v) : h('li', {}, h('span', { class: 'iris-nset' }, empty));
  function buildApp(m) {
    const cur = currentStep(m); const ci = PATH.findIndex(p => p.id === cur.id);
    lastCurrent = cur.id;
    const stepLabel = 'Step ' + (ci + 1) + ' of 7: ' + PATH[ci].label;
    const age = ageOf(m.dob); const d = parseDate(m.dob);
    const born = d ? 'Born ' + d.d + ' ' + MONTHS[d.m - 1] + ' ' + d.y + (age !== null ? ', age ' + age : '') : '';
    // the overview band is for narrow windows only (D95); wide windows have the track and the profile panel
    const ov = h('div', { class: 'iris-ov', role: 'region', 'aria-label': 'Applicant summary' },
      h('div', { class: 'iris-ov1' }, h('h1', {}, m.name || m.appId), h('span', { class: 'iris-badge' }, m.appr || 'No approval status'), m.cond ? h('span', { class: 'iris-badge iris-orange' }, 'Conditional') : null, h('span', { class: 'iris-ov-step' }, stepLabel)),
      h('ul', { class: 'iris-ov2' }, h('li', {}, m.appId), ovFact(m.intake, 'Intake not set'), ovFact(born, 'Date of birth not set'), ovFact(m.nat, 'Nationality not set'), ovFact(m.res, 'Resident status not set'),
        ovFact(m.parent ? 'Parent: ' + m.parent : '', 'Parent not set', true), ovFact(m.email, 'E-mail not set', true), ovFact(m.mobile, 'Mobile not set'),
        h('li', {}, m.tabs.Folder !== undefined ? h('button', { type: 'button', class: 'iris-link iris-ov-folder', onclick: () => jumpToTab('Folder') }, 'Folder: ' + plur(m.docs, 'document')) : null)));
    const received = cur.id === 'received' && !cur.bad;
    const trk = trackEl(m, cur, ci); const pf = profileEl(m, cur); const rp = received ? submitEl(m) : stageEl(m, cur.id, cur);
    const gb = guardEl(); if (gb) { const t0 = rp.querySelector('.iris-rp-top'); if (t0) t0.after(gb); else rp.prepend(gb); }
    // narrow: one bar at the bottom
    const acts = stepActions(m, cur.id, cur);
    const more = h('div', { class: 'iris-ar-more', popover: 'auto', id: 'iris-ar-more-menu' }, (received ? actionItems(m, true).map(it => h('button', { type: 'button', class: 'iris-btn iris-quiet', onclick: () => it.run() }, it.label)) : [quietBtn('Back', 'BnBackT'), quietBtn('Refresh', 'BnRefreshT'), quietBtn('Cancel', 'BnCancelT'), clearBtn(), canInvoice(m) ? invoiceMore() : null].filter(Boolean)).map(b => { b.addEventListener('click', () => { try { more.hidePopover(); } catch (e) { /* ok */ } }); return b; }));
    if (received) {
      const list = todo(m); const first = () => { const mm = readApp(); if (!mm.missing) goTo(todo(mm)[0]); };
      const bar2 = h('div', { class: 'iris-bar', role: 'region', 'aria-label': 'Application actions' }, noticeEl(m),
        list.length ? h('span', { class: 'iris-bar-count' }, list.length + ' before submitting') : h('span', { class: 'iris-bar-count' }, isOff(A('BnSubmitApproval')()) ? 'AIMS has switched Submit off' : 'Ready to submit'),
        m.dirty ? h('span', { class: 'iris-unsaved' }, 'Not saved. Save before you submit.') : null,
        h('button', { type: 'button', class: 'iris-btn iris-quiet', onclick: guardedDiscard(A('BnBackT'), 'Back') }, '\u2039 Back'),
        h('button', { type: 'button', class: 'iris-btn iris-neu', onclick: () => { try { more.showPopover(); } catch (e) { more.hidden = false; } } }, 'More'),
        guardLine('bar'), saveBtn(m), list.length ? h('button', { type: 'button', class: 'iris-btn iris-neu', onclick: first }, 'Go to the first') : null,
        h('button', { type: 'button', class: 'iris-btn iris-pri', disabled: guardWhy() || (!m.isNew && offWhy(A('BnSubmitApproval')())) ? true : null, title: guardWhy() || (m.isNew ? null : offWhy(A('BnSubmitApproval')())), onclick: submitClick }, 'Submit for Approval'), more);
      return { ov, trk, pf, rp, bar: bar2, pc: m.hasProg ? progCardEl(m) : null, rc: m.isNew ? recCardEl() : null };
    }
    const bar = h('div', { class: 'iris-bar', role: 'region', 'aria-label': 'Application actions' }, cur.unsent ? noticeEl(m) : null,
      m.empties.length ? h('button', { type: 'button', class: 'iris-link iris-bar-count', onclick: () => { const mm = readApp(); if (!mm.missing && mm._emptyList[0]) jumpToCtl(mm._emptyList[0].ctl); } }, countLine(m)) : h('span', { class: 'iris-bar-count' }, countLine(m)),
      m.dirty ? h('span', { class: 'iris-unsaved' }, UNSAVED_BAR) : null,
      h('button', { type: 'button', class: 'iris-btn iris-neu', onclick: () => { try { more.showPopover(); } catch (e) { more.hidden = false; } } }, 'More'),
      guardLine('bar'), saveBtn(m), acts.map(x => actBtn(x, m, false)), more);
    return { ov, trk, pf, rp, bar, pc: m.hasProg ? progCardEl(m) : null, rc: m.isNew ? recCardEl() : null };
  }
  // ---- cards, headings, hidden buttons, tints: idempotent, re-run after every AIMS update ----
  let runCache = [];
  const shown = (e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed';
  // DevExpress draws the tab control as a table with its strip on one line, which grows the card past the form column; inline !important beats its id rules
  function tabCard(tc, hidden) {
    tc.classList.add('iris-tab-card'); tc.classList.toggle('iris-c-hide', hidden);
    const imp = (e, o) => Object.keys(o).forEach(k => e.style.setProperty(k, o[k], 'important'));
    imp(tc, { display: hidden ? 'none' : 'block', width: '100%', 'max-width': '1200px', 'min-width': '0' });
    const strip = document.getElementById(tc.id + '_TC') || tc.querySelector('ul.dxtc-strip');
    if (strip) { imp(strip, { display: 'flex', 'flex-wrap': 'wrap', 'white-space': 'normal', float: 'none', width: 'auto', 'max-width': '100%' });
      Array.from(strip.children).forEach(li => { if (li.tagName !== 'LI') return; if (/dxtc-(spacer|leftIndent|rightIndent)/.test(li.className)) { imp(li, { display: 'none' }); return; } if (li.style.display !== 'none') imp(li, { display: 'inline-flex', float: 'none', width: 'auto', 'min-width': '0' }); }); }
  }
  // a tab with empty required fields shows its count (E7); the count sits beside AIMS's tab link, never inside it
  function tabCounts(m) {
    Object.keys(m._panes).forEach(n => [document.getElementById(m.tcId + '_T' + m._panes[n].i), document.getElementById(m.tcId + '_AT' + m._panes[n].i)].forEach(li => { if (!li) return; const k = m._panes[n].req.filter(x => x.empty).length;
      let c = li.querySelector(':scope > .iris-tab-n'); if (!k) { if (c) c.remove(); return; }
      if (!c) { c = h('span', { class: 'iris-gen iris-tab-n' }); li.append(c); } c.textContent = String(k); c.title = plur(k, 'required field') + ' empty'; }));
  }
  function decorateApp(m) {
    document.body.classList.add('iris-apprec');
    arcNotesLink(m); // D114
    if (!m.isNew) langFor(val(A('txtAppID')())); // D121: read the language answers once per App ID, before any press
    const host = $('td.legacy-grid-mobile-host'); const up = UP(); if (up) up.classList.add('iris-ar-up');
    HIDE_IDS.forEach(s => $$('[id$="_CtrlAppACA1_' + s + '"]').forEach(b => b.classList.add('iris-c-hide')));
    $$('[id$="_CtrlAppACA1_BnAppProg"],[id$="_CtrlAppACA1_PnAppProg"]').forEach(b => b.classList.toggle('iris-c-hide', !!m.hasProg));
    [A('BnSaveT')(), A('BnCancel')()].forEach(b => { const tb = b && b.closest('table'); if (!tb) return;
      const live = $$('input,select,textarea,a,button,img', tb).some(e => !e.classList.contains('iris-c-hide') && !e.closest('.iris-c-hide'));
      tb.classList.toggle('iris-ar-hidebar', !live); });
    // a bare "#" typed before Unit No hangs above the box: hide the text, keep the field
    $$('td', up || document).forEach(td => { const f = td.firstChild; if (f && f.nodeType === 3 && f.nodeValue.trim() === '#' && td.querySelector('input')) td.classList.add('iris-hashcell'); });
    // joined cards
    // card classes change only where they differ, so no layout is read with the cards unstyled (the page would shift)
    const prevCd = $$('.iris-cd,.iris-cd-first,.iris-cd-last'); const wantCd = new Map();
    runCache = [];
    m._runs.forEach(run => {
      const st = m.isNew ? m._gapList.filter(x => x.section === run.name).length : run.req.filter(x => x.empty).length, total = m.isNew && st ? 1 : run.req.length;
      const stText = total ? (st ? st + ' to fill' : 'Complete') : '';
      let head = run.hd;
      if (!head) {
        let hd = run.els[0].previousElementSibling; if (!(hd && hd.classList.contains('iris-run-h'))) { hd = h('div', { class: 'iris-gen iris-run-h' }, h('span', { class: 'iris-run-t' }, run.name)); run.els[0].before(hd); }
        run.lead = hd; head = hd;
      }
      let s = head.querySelector(':scope > .iris-card-st');
      if (stText) { if (!s) { s = h('span', { class: 'iris-gen iris-card-st' }); head.append(s); } s.textContent = stText; s.className = 'iris-gen iris-card-st ' + (st ? 'iris-tofill' : 'iris-done-t'); }
      else if (s) s.remove();
      const els = [run.lead, ...run.els].filter(e => e && e.isConnected && shown(e) && e.offsetHeight > 0);
      els.forEach(e => wantCd.set(e, ['iris-cd'])); if (els.length) { wantCd.get(els[0]).push('iris-cd-first'); wantCd.get(els[els.length - 1]).push('iris-cd-last'); runCache.push({ name: run.name, el: els[0] }); }
      if (head && head.isConnected) head.tabIndex = -1;
    });
    prevCd.forEach(e => { if (!wantCd.has(e)) e.classList.remove('iris-cd', 'iris-cd-first', 'iris-cd-last'); });
    wantCd.forEach((cls, e) => ['iris-cd', 'iris-cd-first', 'iris-cd-last'].forEach(c => e.classList.toggle(c, cls.includes(c))));
    // the tab control is one card; General's untitled first block is headed Course
    const tc = $('[id$="_CtrlAppACA1_ASPxPageTabMain"]'); if (tc && !m.isNew) runCache.push({ name: 'Records', el: tc });
    // DevExpress draws the tab control as a table with its strip on one line, which grows the card past the form column; inline !important beats its id rules
    if (tc) tabCard(tc, !!m.isNew);
    // anything in a tab that cannot shrink scrolls inside the card, never under the panels (E2)
    Object.keys(m._panes).forEach(n => { const pn = m._panes[n].pane; if (pn) pn.classList.add('iris-pane'); });
    // a tab with empty required fields shows its count (E7); the count sits beside AIMS's tab link, never inside it
    tabCounts(m);
    const gi = m.tabs.General; const gp = gi !== undefined && document.getElementById(m.tcId + '_C' + gi);
    if (gp) { const f = gp.firstElementChild; if (f && !f.classList.contains('iris-blk-h') && !firstRowHeading(f)) gp.prepend(h('div', { class: 'iris-gen iris-blk-h' }, 'Course')); }
    // empty required fields are tinted; required controls say so to screen readers
    $$('.iris-fill').forEach(e => e.classList.remove('iris-fill'));
    const all = [...m._runs.flatMap(r => r.req), ...Object.values(m._panes).flatMap(p => p.req)];
    all.forEach(x => {
      const cell = x.td.nextElementSibling; if (!cell) return;
      const ctls = $$('input,select,textarea', cell).filter(isCtl); const radios = ctls.filter(c => c.type === 'radio');
      ctls.forEach(c => { if (c.type !== 'radio') c.setAttribute('aria-required', 'true'); });
      if (radios.length) { const g = radios[0].closest('span') && cell.contains(radios[0].closest('span')) ? radios[0].closest('span') : null; if (g) { g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-required', 'true'); } else radios.forEach(r => r.setAttribute('aria-required', 'true')); }
      (x.emptyCtls || []).forEach(c => { if (c.type === 'radio') cell.classList.add('iris-fill'); else { const box = c.closest('table.dxeButtonEdit'); (box || c).classList.add('iris-fill'); } });
    });
    $$('[data-iris-bad]').forEach(e => { e.removeAttribute('data-iris-bad'); e.removeAttribute('aria-invalid'); });
    if (showMarks) m._gapList.forEach(x => { const c = x.ctl; if (!c || !c.isConnected) return; const radio = c.type === 'radio';
      (radio ? $$('input[type=radio]', c.closest('td') || document.createElement('i')) : [c]).forEach(r => { r.setAttribute('aria-invalid', 'true'); r.setAttribute('data-iris-bad', '1'); });
      const box = radio ? c.closest('td') : (c.closest('table.dxeButtonEdit') || c); if (box) { box.classList.add('iris-fill'); box.setAttribute('data-iris-bad', '1'); } });
    if (host) watchWidth(host);
    markInView();
  }
  let widthWatch = false;
  document.head.append(h('style', { id: 'iris-skin-r9', text: `/* ===== Release 9 (D100): top line, two cards, Save at the foot, Google Drive ===== */
.iris-pf{background:transparent;border:0;border-radius:0;overflow:visible;gap:12px}
.iris-pf-top{flex:none;display:flex;align-items:center;justify-content:space-between;min-height:28px}
.iris-pf-top .iris-back{height:28px;padding:0;font:600 13px/20px var(--iss-font)}
.iris-pf-top .iris-act{margin-left:auto;padding:0;height:28px;font:600 13px/20px var(--iss-font)}
.iris-pf-card,.iris-pf-nav{box-sizing:border-box;background:#eef1f4;border:1px solid var(--border-subtle);border-radius:12px;overflow:hidden}
.iris-pf-card{flex:0 1 auto;min-height:0;display:flex;flex-direction:column}
.iris-pf-card .iris-pf-head{flex:none}
.iris-pf-body{flex:0 1 auto;min-height:56px;overflow:auto;padding:8px 16px}
.iris-pf-facts{gap:4px 8px}
.iris-pf-card .iris-pf-head{padding:10px 16px}
.iris-pf-nav{flex:1 100 auto;min-height:264px;display:flex;flex-direction:column}
.iris-pf-nav .iris-pf-h3{flex:none;margin:0;padding:12px 16px;font:700 15px/20px var(--iss-font);letter-spacing:0;color:var(--iss-navy);border-bottom:1px solid var(--border-strong)}
.iris-pf-list{flex:1 10 auto;min-height:108px;overflow:auto;padding:8px 12px}
.iris-pf-nav .iris-pf-go.iris-link{flex:none;align-self:flex-start;margin:0 0 10px 22px}
.iris-pf-facts{grid-template-columns:88px minmax(0,1fr)}
.iris-pf-facts dd.iris-pf-drive{display:flex;flex-wrap:nowrap;align-items:center;gap:0 6px}
.iris-pf-facts dd.iris-pf-drive.iris-pf-has-note{flex-wrap:wrap}
.iris-pf-drive .iris-pf-folder{white-space:nowrap}
.iris-pf-facts{container-type:inline-size}
@container (max-width:240px){.iris-pf-facts dd.iris-pf-drive.iris-pf-has-paste{flex-wrap:wrap}.iris-pf-facts .iris-pf-drive .iris-pf-paste.iris-link{margin-left:22px}}
.iris-pf-dnote{flex:1 0 100%;margin:2px 0 0 22px;font:500 12px/16px var(--iss-font);color:var(--text-muted)}
.iris-pf-dnote .iris-link{font:inherit;color:inherit;text-decoration:underline;text-align:left;height:auto;padding:0}
.iris-pf-paste.iris-link{font:600 13px/20px var(--iss-font);white-space:nowrap;padding:0;margin-left:-2px;height:24px}
.iris-pf-folder span[aria-hidden]{margin-left:3px}
.iris-pf-logo{flex:none;display:inline-flex;width:16px;height:14px}
.iris-ci-logo{flex:none;display:inline-flex;width:18px;height:14px;margin-right:8px}
.iris-ci-logo svg{width:18px;height:14px;display:block}
.iris-btn[disabled] .iris-ci-logo{opacity:.55}
.iris-pf-logo svg{width:16px;height:14px;display:block}
.iris-pf-folder.iris-link{display:inline-flex;align-items:center;min-height:24px;margin:-3px 0}
.iris-toc-i{font-weight:600}
.iris-toc-i:hover:not([aria-current=location]):not(.iris-toc-off){background:rgba(35,55,70,.04);text-decoration:none}
.iris-toc-i[aria-current=location]{background:#d3dbe3;color:var(--iss-navy);font-weight:700;outline:0;box-shadow:none}
.iris-toc-i[aria-current=location] .iris-toc-c{background:var(--tint-orange);color:#7a3d00}
.iris-pf-foot{border-top:1px solid var(--border-strong)}
.iris-pf-un{display:block;margin:0 0 8px;font:700 12px/16px var(--iss-font);color:var(--iss-orange-text)}
.iris-pf-r1 .iris-btn.iris-save{flex:1 1 0}
` }));

  document.head.append(h('style', { id: 'iris-skin-r10', text: `/* ===== D102: the record fits a laptop screen (Liang's MacBook, 1470 x 712) ===== */
/* the left panel is one scrolling column: cards at full height, Save pinned at the panel's foot */
.iris-pf{overflow-y:auto;scrollbar-width:thin;scroll-padding-bottom:76px}
.iris-pf>*{flex:none!important}
.iris-pf .iris-pf-body,.iris-pf .iris-pf-list{overflow:visible}
.iris-pf .iris-pf-nav{overflow:clip}
.iris-pf .iris-pf-foot{position:sticky;bottom:0;z-index:1}
/* fit: the form column is under 840 px (the Student block with AIMS's photo box needs 826 px) */
body.iris-form-fit :is(.iris-cd,.iris-tab-card) td[class*="Label"]:not([colspan]){width:160px!important;min-width:160px;max-width:160px}
body.iris-form-fit .iris-ar-up :is(input,select).iris-w-m{width:min(320px,100%)!important}
body.iris-form-fit .iris-ar-up :is(input,select).iris-w-s{width:min(180px,100%)!important}
body.iris-form-fit .iris-ar-up :is(input,select).iris-joined.iris-w-m{width:min(282px,calc(100% - 38px))!important}
body.iris-form-fit .iris-ar-up :is(input,select).iris-joined.iris-w-s{width:min(142px,calc(100% - 38px))!important}
body.iris-form-fit .iris-ar-up :is(input:not([type=checkbox]):not([type=radio]):not([type=image]),select,textarea,table.dxeButtonEditSys){max-width:100%;box-sizing:border-box}
body.iris-form-fit .iris-ar-up textarea{width:100%!important}
body.iris-form-fit .iris-ar-up :is(.iris-cd,.iris-tab-card) tr:has(>td[class*="Label"]) input:is([type=button],[type=submit]){white-space:normal;height:auto!important;min-height:32px;line-height:18px;padding-top:6px;padding-bottom:6px}
body.iris-form-fit .iris-ar-up table:has(>tbody>tr>td.iris-fmt)>tbody>tr:has(>td.iris-fmt){display:flex;flex-wrap:wrap;align-items:flex-start}
body.iris-form-fit .iris-ar-up td.iris-fmt{flex-basis:100%;line-height:20px!important;padding:2px 0 0!important}
body.iris-form-fit .iris-ar-up table.iris-cd:has(.clsTablePhoto){table-layout:fixed;width:100%!important}
body.iris-form-fit .iris-ar-up table.iris-cd:has(.clsTablePhoto)>tbody>tr:first-child>td:nth-child(3){width:128px!important;padding:6px 0 6px 16px!important}
body.iris-form-fit .iris-ar-up .clsTablePhoto{width:112px!important;height:140px!important}
/* stack: under 600 px, labels sit above their fields */
body.iris-form-stack .iris-ar-up :is(.iris-cd,.iris-tab-card) table:has(>tbody>tr>td[class*="Label"]:not([colspan])),body.iris-form-stack .iris-ar-up :is(.iris-cd,.iris-tab-card) table:has(>tbody>tr>td[class*="Label"]:not([colspan]))>tbody{display:block!important;width:auto!important}
body.iris-form-stack .iris-ar-up table.iris-cd:has(>tbody>tr>td[class*="Label"]:not([colspan])),body.iris-form-stack .iris-ar-up table.iris-cd:has(>tbody>tr>td[class*="Label"]:not([colspan]))>tbody{display:block!important;width:auto!important}
body.iris-form-stack .iris-ar-up :is(.iris-cd,.iris-tab-card) tr:has(>td[class*="Label"]:not([colspan])){display:flex;flex-wrap:wrap;align-items:flex-start}
body.iris-form-stack .iris-ar-up :is(.iris-cd,.iris-tab-card) tr>td[class*="Label"]:not([colspan]){flex:0 0 100%;width:auto!important;min-width:0;max-width:none;height:auto!important;min-height:0!important;padding:8px 0 4px!important}
body.iris-form-stack .iris-ar-up :is(.iris-cd,.iris-tab-card) tr:has(>td[class*="Label"]:not([colspan]))>td:not([class*="Label"]){flex:1 1 60%;min-width:0;padding-left:0!important}
body.iris-form-stack .iris-ar-up :is(.iris-cd,.iris-tab-card) tr:has(>td[class*="Label"]:not([colspan]))>td:has(.clsTablePhoto){flex:0 0 auto;padding-left:16px!important}
body.iris-form-stack .iris-ar-up :is(table.iris-cd,.iris-tab-card table):has(>tbody>tr>td[class*="Label"]:not([colspan]))>tbody>tr:not(:has(>td[class*="Label"]:not([colspan]))){display:flex}
body.iris-form-stack .iris-ar-up :is(table.iris-cd,.iris-tab-card table):has(>tbody>tr>td[class*="Label"]:not([colspan]))>tbody>tr:not(:has(>td[class*="Label"]:not([colspan])))>td{flex:1 1 auto}
body.iris-form-stack .iris-ar-up table.iris-cd:has(.clsTablePhoto){table-layout:auto}
` }));
  // D102: the form adapts to its own column width, so a wide window keeps the layout it had
  function fitForm() { const up = UP(); const on = !!(up && document.body.classList.contains('iris-apprec')); const w = on ? up.getBoundingClientRect().width : 9999;
    document.body.classList.toggle('iris-form-fit', on && w > 0 && w < 840); document.body.classList.toggle('iris-form-stack', on && w > 0 && w < 600); }

  function watchWidth(host) {
    if (widthWatch) return; widthWatch = true; const tb = host.closest('table') || host;
    const set = () => { const cw = tb.getBoundingClientRect().width - 30; document.body.classList.toggle('iris-apprec-narrow', cw < 1100); document.body.classList.toggle('iris-apprec-tight', cw < 1500);
      requestAnimationFrame(fitForm); const t = $('#iris-topbar'); document.documentElement.style.setProperty('--iris-top', (t && getComputedStyle(t).display !== 'none' ? t.offsetHeight : 0) + 'px'); };
    set(); if (window.ResizeObserver) { const ro = new ResizeObserver(set); ro.observe(tb); const up = UP(); if (up) ro.observe(up); } window.addEventListener('resize', () => { set(); onScroll(); }); window.addEventListener('scroll', onScroll, { passive: true });
  }
  // the panel never runs past the window, whether it is stuck below the overview or still at its place in the page
  // D102: the left panel never shrinks so far that the Save footer leaves the screen; its own scroll position is kept
  function fitPanel() { ['.iris-pf', '.iris-rp'].forEach(sel => { const rp = $(sel); if (!rp) return; const st = rp.scrollTop; rp.style.maxHeight = ''; if (getComputedStyle(rp).display === 'none') return; const top = Math.max(rp.getBoundingClientRect().top, 0); const up = UP(); const room = up ? up.getBoundingClientRect().bottom + 100 - Math.max(top, 0) : 1e6;
    let floor = 470; if (sel === '.iris-pf') { const nav = $('.iris-pf-nav', rp), hd = nav && $('.iris-pf-h3', nav), ft = $('.iris-pf-foot', rp); if (nav && ft) floor = Math.max(floor, nav.getBoundingClientRect().top - rp.getBoundingClientRect().top + (hd ? hd.offsetHeight : 0) + ft.offsetHeight + 8); }
    rp.style.maxHeight = Math.max(300, Math.min(window.innerHeight - top - 12, sel === '.iris-pf' ? Math.max(room, floor) : room)) + 'px'; if (st) rp.scrollTop = st; }); }
  let scrollQueued = false;
  function onScroll() { if (scrollQueued) return; scrollQueued = true; requestAnimationFrame(() => { scrollQueued = false; markInView(); fitPanel(); }); }
  function markInView() {
    fitPanel();
    const lists = [$('.iris-pf ul.iris-toc')]; if (!lists[0]) return;
    const ob = topOff(); let cur = runCache[0]; runCache.forEach(r => { if (r.el.isConnected && r.el.getBoundingClientRect().height > 0 && r.el.getBoundingClientRect().top <= ob + 60) cur = r; });
    $$('.iris-toc-i', lists[0]).forEach(b => { if (cur && b.dataset.toc === cur.name) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current'); });
  }

  // ---------- build, and rebuild after AIMS's partial updates ----------
  let lastSig = null, panelEl = null, hideEl = null, appEls = null;
  function render() {
    if (KIND === 'student' || KIND === 'enrolFrame') { renderStu(); return; }
    if (KIND !== 'r1') { renderLayout(KIND); return; }
    if (PAGE === 'app') { renderApp(); return; }
    const m = readList();
    if (m.missing) { warn(m.missing); dropPanel(); return; }
    const sig = JSON.stringify(m);
    const attached = panelEl && panelEl.isConnected;
    if (attached && sig === lastSig) return;
    if (sig !== lastSig) listSel = null;
    lastSig = sig;
    $$('#iris-list-panel').forEach(e => e.remove()); // never two panels
    const host = $('td.legacy-grid-mobile-host') || $('table[id$="_CtrlAppSearch1_GVResult"]').parentElement;
    panelEl = buildList(m); host.insertBefore(panelEl, host.firstChild);
    if (!hideEl || !hideEl.isConnected) { hideEl = h('style', { id: 'iris-hide', text: LIST_HIDE }); document.head.append(hideEl); }
  }
  function renderApp() {
    if (baseSnap === null) baseSnap = snap();
    const m = readApp(); if (m.missing) { warn(m.missing); dropApp(); return; }
    afterFirstSave(m);
    decorateApp(m);
    const sig = JSON.stringify(m, (k, v) => (k[0] === '_' ? undefined : v)) + '#' + JSON.stringify(notice) + (showMarks ? 'm' : '') + '#' + (intake.state || '') + new Date().toDateString();
    if (appEls && appEls.ov.isConnected && appEls.rp.isConnected && appEls.pf.isConnected && appEls.trk.isConnected && (!m.hasProg || (appEls.pc && appEls.pc.isConnected)) && (!m.isNew || (appEls.rc && appEls.rc.isConnected)) && sig === lastSig) return;
    lastSig = sig;
    const fa = document.activeElement; const fkey = fa && fa.closest && fa.closest('.iris-pf,.iris-rp,.iris-bar') ? (fa.closest('.iris-pf') ? 'pf' : fa.closest('.iris-rp') ? 'rp' : 'bar') + '|' + (fa.dataset.toc || fa.textContent.trim()) : null;
    appEls = buildApp(m);
    const host = $('td.legacy-grid-mobile-host') || UP().parentElement; const up = UP();
    // replaced in place, so the page does not jump while the panels are rebuilt
    const put = (sel, el, place) => { const old = $$(sel); if (old.length) { old[0].replaceWith(el); old.slice(1).forEach(e => e.remove()); } else place(); };
    put('.iris-ov', appEls.ov, () => host.insertBefore(appEls.ov, host.firstChild));
    put('.iris-trk', appEls.trk, () => appEls.ov.after(appEls.trk));
    put('.iris-pf', appEls.pf, () => up.before(appEls.pf));
    put('.iris-rp', appEls.rp, () => up.after(appEls.rp));
    put('.iris-bar', appEls.bar, () => host.append(appEls.bar));
    // the Programme card and the dashed Records card sit where AIMS's Apply for Programme and the Records tabs are
    const tcE = $('[id$="_CtrlAppACA1_ASPxPageTabMain"]'); let anchor = tcE; while (anchor && anchor.parentElement && anchor.parentElement !== up) anchor = anchor.parentElement;
    const placeAt = (el) => () => { if (anchor && anchor.parentElement === up) anchor.before(el); else up.append(el); };
    if (appEls.pc) put('.iris-pcard', appEls.pc, placeAt(appEls.pc)); else $$('.iris-pcard').forEach(e => e.remove());
    if (appEls.rc) put('.iris-rcard', appEls.rc, placeAt(appEls.rc)); else $$('.iris-rcard').forEach(e => e.remove());
    fitForm();
    if (fkey) { const [w, k] = fkey.split('|'); const root2 = $(w === 'pf' ? '.iris-pf' : w === 'rp' ? '.iris-rp' : '.iris-bar'); const nf = root2 && $$('button', root2).find(b => !b.disabled && (b.dataset.toc || b.textContent.trim()) === k); if (nf) try { nf.focus({ preventScroll: true }); } catch (e) { /* ok */ } }
    markInView();
  }
  function dropApp() { $$('[data-rt],.iris-print-only').forEach(e => e.remove()); $$('.iris-tab-card a.clsRecordCmdLabel.iris-c-hide,.iris-tab-card input[type=image].iris-c-hide').forEach(e => e.classList.remove('iris-c-hide'));
    ['.iris-ov', '.iris-trk', '.iris-pf', '.iris-rp', '.iris-bar', '.iris-dlg', '.iris-gen', '.iris-tab-n', '.iris-pcard', '.iris-rcard', '.iris-menu'].forEach(s => $$(s).forEach(e => e.remove()));
    $$('[id$="_CtrlAppACA1_BnAppProg"],[id$="_CtrlAppACA1_PnAppProg"]').forEach(e => e.classList.remove('iris-c-hide'));
    $$('[id$="_CtrlAppACA1_ASPxPageTabMain"]').forEach(e => { e.classList.remove('iris-c-hide'); e.style.removeProperty('display'); });
    $$('[data-iris-bad]').forEach(e => { e.removeAttribute('data-iris-bad'); e.removeAttribute('aria-invalid'); });
    $$('.iris-cd,.iris-cd-first,.iris-cd-last,.iris-ar-hidebar').forEach(e => e.classList.remove('iris-cd', 'iris-cd-first', 'iris-cd-last', 'iris-ar-hidebar')); HIDE_IDS.forEach(x => $$('[id$="_CtrlAppACA1_' + x + '"]').forEach(b => b.classList.remove('iris-c-hide'))); document.body.classList.remove('iris-apprec', 'iris-apprec-narrow', 'iris-apprec-tight', 'iris-form-fit', 'iris-form-stack'); appEls = null; }
  function dropPanel() { $$('#iris-list-panel').forEach(e => e.remove()); if (hideEl) hideEl.remove(); panelEl = hideEl = null; if (PAGE === 'app') dropApp(); }
  // ---------- D141: the student profile (Customer/Student, frmCustProfile.aspx?strID=URID…) in the application record's frame ----------
  // proposals/aims-student-profile.md. AIMS's ids sit straight under ContentPlaceHolder1 here (no CtrlAppACA1 part). Nothing is written
  // by the script: every button clicks AIMS's own (hidden) button, and the ones that change or lose data ask first.
  // D143: the enrolment record (frmEnrolACA) uses this frame too; its ids sit under ContentPlaceHolder1_CtrlEnrolACA1_
  const SP_PRE = ENR_REC ? '_ContentPlaceHolder1_CtrlEnrolACA1_' : '_ContentPlaceHolder1_';
  const SP = (suffix) => () => $('[id$="' + SP_PRE + suffix + '"]');
  const STU_HIDE = ENR_REC ? ['BnSaveT', 'BnClearT', 'BnBackT', 'BnRefreshT', 'BnCancelT', 'BnWD', 'BnTN', 'BnSP', 'BnTM', 'bnSave', 'BnClear', 'BnBack', 'BnRefresh', 'BnCancel']
    : ['BnSaveT', 'BnSaveEnrolT', 'BnDeleteT', 'BnClearT', 'BnBackT', 'bnSave', 'BnSaveEnrol', 'BnDelete', 'BnClear', 'BnBack'];
  const STU_CAP = 4;
  // sections: runs of AIMS's sibling tables and divs, each starting at a heading; the tab control is the Records section; PDPA and Others follow it
  function readStuRuns(up, tc) {
    const btnT = [SP('BnSaveT')(), SP('bnSave')()].map(b => b && b.closest('table')).filter(Boolean);
    const runs = []; let cur = null;
    for (const e of Array.from(up.children)) {
      if (!notOurs(e) || e.classList.contains('iris-gen') || !/^(TABLE|DIV)$/.test(e.tagName)) continue;
      if (btnT.some(t => e === t || e.contains(t))) continue;
      if (tc && (e === tc || e.contains(tc))) { runs.push({ name: 'Records', tab: true, els: [tc], req: [] }); cur = null; continue; }
      const hd = firstRowHeading(e);
      if (!hd && (!e.querySelector('input:not([type=hidden]),select,textarea,td[class*="Label"]') || e.offsetHeight === 0)) continue; // spacers, AIMS's loading panel, hidden holders
      if (hd || !cur) { cur = { name: hd ? hdText(hd).replace(/\s*\(.*\)\s*$/, '').trim() : 'Student', hd, els: [] }; runs.push(cur); }
      cur.els.push(e);
    }
    // a tick box is a yes or no answer (International Student, unticked = No), never an empty field
    const answer = (x) => { const c = x.td.nextElementSibling; const k = c ? $$('input,select,textarea', c).filter(isCtl) : []; return k.length > 0 && k.every(e => e.type === 'checkbox'); };
    runs.forEach(r => { if (!r.tab) r.req = r.els.flatMap(e => requiredIn(e)).filter(x => !answer(x)); });
    // D143 (E430): a second block with a heading already used (the enrolment's two "Others") is named by its first field
    const used = new Set();
    runs.forEach(r => { if (used.has(r.name)) { const td = r.els.map(e => $(LAB, e)).find(Boolean); const n = td ? labelName(td) : ''; let k = 2; while (used.has(r.name + ' (' + k + ')')) k++; r.name = n && !used.has(n) ? n : r.name + ' (' + k + ')'; } used.add(r.name); });
    return runs;
  }
  const dmy = (s) => { const d = parseDate(s); return d ? d.d + ' ' + MONTHS[d.m - 1] + ' ' + d.y : (s || ''); };
  function readStu() {
    const up = UP(); const nameEl = SP('txtFullname')(); const tc = tabControl();
    const need = { 'Full Name': nameEl && (val(nameEl) || stuEls) ? nameEl : null, 'Save button': SP('BnSaveT')(), 'tab control': tc, 'form area': up }; // an empty name at load: AIMS's page; emptied while editing: the frame stays
    const lack = Object.keys(need).filter(k => !need[k]); if (lack.length) return { missing: lack.join(', ') };
    const tabs = readTabs(tc);
    const fam = $('table[id$="_GVResultUserFamLnk"]'), app = $('table[id$="_GVResultApp"]'), enr = $('table[id$="_GVResultEnrol"]'), fol = $('table[id$="_GVResultUserFolder"]');
    const key = (x) => (parseDate(x.date) || { key: 0 }).key;
    const newest = (a) => a.map((x, k) => [x, k]).sort((p, q) => key(q[0]) - key(p[0]) || p[1] - q[1]).map(p => p[0]);
    const enrols = enr ? newest(gridData(enr).filter(r => r['Enrol ID']).map(r => ({ gid: enr.id, i: r._i, col: 'Enrol ID', id: r['Enrol ID'], date: r['Enrol Date'], intake: r['Intake ID'], status: r['EnrolStatus'] || r['Status'] || '' }))) : [];
    const apps = app ? newest(gridData(app).filter(r => r['App ID']).map(r => ({ gid: app.id, i: r._i, col: 'App ID', id: r['App ID'], date: r['App Date'], intake: r['Intake ID'], status: r['AppStatus'] || '' }))) : [];
    const famRows = fam ? gridData(fam).filter(r => r['Full Name']) : [];
    const par = famRows.find(r => /mother|father|parent|guardian/i.test(r['Relationship'] || '')) || famRows[0] || {};
    const m = { tcId: tc.id, tabs, name: val(nameEl) || val(SP('txtURID')()) || 'Student', urid: val(SP('txtURID')()) || decodeURIComponent(STRID), sid: val(SP('txtCurStudID')()),
      dob: byLabel(/^Date of Birth$/i), nat: byLabel(/^Nationality$/i), res: byLabel(/^Resident Status$/i),
      parent: par['Full Name'] || '', email: par['E-Mail'] || '', mobile: par['Mobile'] || '', docs: fol ? $$('tr[id*="DXDataRow"]', fol).length : null,
      enrols: enrols.map(x => ({ ...x, date: dmy(x.date) })), apps: apps.map(x => ({ ...x, date: dmy(x.date) })), hasHist: !!(app || enr),
      canDelete: !!SP('BnDeleteT')() && !isOff(SP('BnDeleteT')()), canEnrol: !!SP('BnSaveEnrolT')() && !isOff(SP('BnSaveEnrolT')()), canClear: !!SP('BnClearT')() && !isOff(SP('BnClearT')()) };
    const runs = readStuRuns(up, tc); const panes = readPanes(m);
    m._runs = runs; m._panes = panes;
    const recEmpty = Object.values(panes).reduce((a, p) => a + p.req.filter(x => x.empty).length, 0);
    m.sections = runs.map(r => ({ name: r.name, empty: r.tab ? recEmpty : r.req.filter(x => x.empty).length, total: r.tab ? 0 : r.req.length }));
    m.dirty = isDirty();
    return m;
  }
  function stuTab(name) {
    const tc = tabControl(); if (!tc) return; const tabs = readTabs(tc); const i = tabs[name]; if (i === undefined) return;
    const li = document.getElementById(tc.id + '_T' + i), a = document.getElementById(tc.id + '_T' + i + 'T');
    if (li && a && getComputedStyle(li).display !== 'none') a.click();
    setTimeout(() => { const t = tabControl(); if (!t) return; reveal(t, t); focusEl(t.querySelector('[id*="_ASPxPageTabMain_AT"] a, a[id*="_ASPxPageTabMain_AT"], [id*="_ASPxPageTabMain_AT"]') || t); }, 60);
  }
  function stuJump(name) {
    const m = readRec(); if (m.missing) return; const run = m._runs.find(r => r.name === name); if (!run) return;
    if (run.tab) { const n = Object.keys(m._panes).find(k => m._panes[k].req.some(x => x.empty && x.ctl)); if (n) { stuTab(n); return; } reveal(run.els[0], run.els[0]); focusEl(run.els[0]); return; }
    const first = run.req.find(x => x.empty && x.ctl);
    const head = run.els[0].querySelector('.iris-run-h') || run.hd || run.els[0];
    if (first) { reveal(first.ctl, head); try { first.ctl.focus({ preventScroll: true }); } catch (e) { /* ok */ } } else { reveal(run.els[0], run.els[0]); focusEl(head); }
  }
  const stuSave = () => { clickArmed(SP('BnSaveT')); forceRender(); };
  function stuBack() {
    if (!isDirty()) { clickAims(SP('BnBackT')); return; }
    dialog('Leave without saving?', [h('p', {}, 'Your edits on this ' + (ENR_REC ? 'enrolment' : 'student') + ' have not been saved.')], [
      { label: 'Discard and go back', run: () => { clickArmed(SP('BnBackT')); forceRender(); } }, { label: 'Keep editing' }]);
  }
  function stuClear() {
    const dirty = isDirty();
    dialog('Clear this form?', [h('p', {}, 'This clears every field on the ' + (ENR_REC ? 'enrolment record.' : 'student profile.') + (dirty ? ' Your unsaved changes will be lost.' : ''))], [
      { label: 'Clear form', primary: true, run: () => { clickArmed(SP('BnClearT')); forceRender(); } }, { label: dirty ? 'Keep editing' : 'Keep' }]);
  }
  function stuDelete(m) {
    dialog('Delete ' + m.name + '?', [h('p', { class: 'iris-muted' }, 'This clicks AIMS’s own Delete button, which deletes this student’s profile. AIMS may ask you to confirm once more.')], [
      { label: 'Delete student', maroon: true, run: () => { const t = SP('BnDeleteT')(); if (t && !isOff(t)) { armBase(); passThrough(t); } forceRender(); } } /* asked here, so the page's second-click guard lets it through */, { label: 'Cancel', focus: true }]);
  }
  function stuEnrol(m) {
    const dirty = isDirty();
    dialog('Save and create a new enrolment?', [h('p', { class: 'iris-muted' }, 'This saves ' + m.name + '’s profile' + (dirty ? ' with your changes' : '') + ', then AIMS opens a new enrolment for this student.')], [
      { label: 'Save and create enrolment', primary: true, run: () => { clickArmed(SP('BnSaveEnrolT')); forceRender(); } }, { label: 'Cancel', focus: true }]);
  }
  const stuItems = (m) => [...(m.canClear ? [{ label: 'Clear form…', run: stuClear }] : []), ...(m.canDelete ? [{ label: 'Delete student…', run: () => stuDelete(m) }] : [])];
  const histLine = (x) => h('li', { class: 'iris-stu-i' }, gridButton(x.gid, x.i, x.col, x.id),
    h('span', { class: 'iris-stu-m' }, [x.intake, x.status, x.date].filter(Boolean).join(' · ')));
  function stuChip(m) { const e = m.enrols[0]; if (!e) return h('span', { class: 'iris-pf-chip' }, 'No enrolment');
    return h('span', { class: 'iris-pf-chip ' + (/cancel|withdraw|reject|terminat/i.test(e.status) ? 'iris-pf-st-r' : /progress|enrolled|active|complete/i.test(e.status) ? 'iris-pf-st-a' : '') }, e.status || 'Enrolment'); }
  function buildStu(m) {
    const age = ageOf(m.dob); const d = parseDate(m.dob);
    const born = d ? d.d + ' ' + MONTHS[d.m - 1] + ' ' + d.y + (age !== null ? ', age ' + age : '') : '';
    const dd = (v, ns) => h('dd', {}, v ? h('span', { class: 'iris-pf-v', title: v.length > 28 ? v : null }, v) : (ns ? h('span', { class: 'iris-pf-ns' }, ns) : h('span', { class: 'iris-pf-none' }, '–')));
    const latest = m.enrols[0] || null;
    const openEnrol = latest ? () => { const a = gridLink(latest.gid, latest.i, latest.col); if (a) a.click(); } : null;
    const folder = m.docs !== null && m.tabs['User Folder'] !== undefined ? h('button', { type: 'button', class: 'iris-link iris-pf-folder', onclick: () => stuTab('User Folder') }, plur(m.docs, 'document')) : h('span', { class: 'iris-pf-none' }, '–');
    const facts = h('dl', { class: 'iris-pf-facts' },
      h('dt', {}, 'Student ID'), m.sid ? dd(m.sid) : h('dd', {}, h('span', { class: 'iris-pf-none' }, 'Not given yet')), h('dt', {}, 'ID'), dd(m.urid), h('dt', {}, 'Born'), dd(born),
      h('dt', {}, 'Nationality'), dd(m.nat), h('dt', {}, 'Resident'), dd(m.res), h('dt', {}, 'Parent'), dd(m.parent),
      h('dt', {}, 'E-mail'), dd(m.email, 'not set'), h('dt', {}, 'Mobile'), dd(m.mobile, 'not set'), h('dt', {}, 'Folder'), h('dd', {}, folder));
    const toc = h('ul', { class: 'iris-toc' }, m.sections.map(s => h('li', {}, h('button', { type: 'button', class: 'iris-toc-i', 'data-toc': s.name, onclick: () => stuJump(s.name) },
      h('span', { class: 'iris-toc-n' }, s.name), s.empty ? h('span', { class: 'iris-toc-c', title: plur(s.empty, 'required field') + ' to fill' }, String(s.empty)) : null))));
    const saveWhy = offWhy(SP('BnSaveT')());
    const save = (cls) => h('button', { type: 'button', class: 'iris-btn ' + (m.dirty ? 'iris-navy' : 'iris-neu') + (cls || ''), disabled: saveWhy ? true : null, title: saveWhy, onclick: stuSave }, m.dirty ? 'Save changes' : 'Save');
    const backWhy = offWhy(SP('BnBackT')());
    const pf = h('aside', { class: 'iris-pf', 'aria-label': 'Student profile' },
      h('div', { class: 'iris-pf-top' }, h('button', { type: 'button', class: 'iris-back', disabled: backWhy ? true : null, title: backWhy, onclick: stuBack }, BACK_LABEL), menuEl(stuItems(m))),
      h('div', { class: 'iris-pf-card' }, h('div', { class: 'iris-pf-head' }, h('span', { class: 'iris-pf-av', 'aria-hidden': 'true' }, initialsOf(m.name)),
        h('div', { class: 'iris-pf-id' }, h('h2', { class: 'iris-pf-name' }, m.name), h('div', { class: 'iris-pf-chips' }, stuChip(m)))), h('div', { class: 'iris-pf-body' }, facts)),
      h('div', { class: 'iris-pf-nav' }, h('h3', { class: 'iris-pf-h3' }, 'On this page'), h('div', { class: 'iris-pf-list' }, toc),
        h('div', { class: 'iris-pf-foot', role: 'group', 'aria-label': 'Save this student' }, m.dirty ? h('p', { class: 'iris-pf-un', role: 'status' }, 'Changes not saved yet') : null,
          h('div', { class: 'iris-pf-r1' }, save(' iris-save')))));
    const trk = h('div', { class: 'iris-trk iris-stu-trk', role: 'group', 'aria-label': 'Where this student is' },
      h('div', { class: 'iris-trk-a' }, h('p', { class: 'iris-trk-step' }, 'Student'), h('p', { class: 'iris-trk-days' }, m.sid ? 'Student ID ' + m.sid : 'No Student ID yet')),
      h('p', { class: 'iris-stu-now' }, latest ? 'Enrolment ' + [latest.id, latest.intake, latest.status].filter(Boolean).join(' · ') : 'No enrolment yet'),
      h('div', { class: 'iris-stu-go' }, latest ? h('button', { type: 'button', class: 'iris-link', onclick: openEnrol }, 'Open enrolment ›') : null));
    const group = (title, list) => [h('h3', { class: 'iris-stu-h' }, title), list.length ? h('ul', { class: 'iris-stu-list' }, list.slice(0, STU_CAP).map(histLine)) : h('p', { class: 'iris-none' }, 'None yet.')];
    const histTab = m.tabs['Application/ Enrol History'];
    const more = (m.enrols.length > STU_CAP || m.apps.length > STU_CAP) ? ' (' + (m.enrols.length + m.apps.length) + ')' : '';
    const enrolWhy = offWhy(SP('BnSaveEnrolT')());
    const rp = withFinance(h('aside', { class: 'iris-rp iris-stu-rp', 'aria-label': 'Enrolments and applications' },
      h('div', { class: 'iris-rp-top' }, h('h2', { class: 'iris-rp-h', tabindex: '-1' }, 'Enrolments and applications')),
      h('div', { class: 'iris-stu-body' }, ...group('Enrolments', m.enrols), ...group('Applications', m.apps),
        histTab !== undefined ? h('button', { type: 'button', class: 'iris-link iris-stu-all', onclick: () => stuTab('Application/ Enrol History') }, 'All in Application/ Enrol History' + more) : null),
      h('div', { class: 'iris-rp-foot' }, h('div', { class: 'iris-rp-acts' }, h('button', { type: 'button', class: 'iris-btn iris-neu iris-ar-full', disabled: enrolWhy ? true : null, title: enrolWhy, onclick: () => stuEnrol(m) }, 'Save and create new enrolment')))), true);
    const ov = h('div', { class: 'iris-ov', role: 'region', 'aria-label': 'Student summary' },
      h('div', { class: 'iris-ov1' }, h('h1', {}, m.name), h('span', { class: 'iris-badge' }, latest ? latest.status || 'Enrolment' : 'No enrolment'), h('span', { class: 'iris-ov-step' }, m.sid ? 'Student ID ' + m.sid : 'No Student ID yet')),
      h('ul', { class: 'iris-ov2' }, h('li', {}, m.urid), ovFact(born ? 'Born ' + born : '', 'Date of birth not set'), ovFact(m.nat, 'Nationality not set'), ovFact(m.parent ? 'Parent: ' + m.parent : '', 'Parent not set', true),
        latest ? h('li', {}, h('button', { type: 'button', class: 'iris-link', onclick: openEnrol }, 'Enrolment ' + latest.id)) : null));
    const mm = h('div', { class: 'iris-ar-more', popover: 'auto', id: 'iris-ar-more-menu' },
      [h('button', { type: 'button', class: 'iris-btn iris-quiet', onclick: stuBack }, BACK_LABEL), ...stuItems(m).map(it => h('button', { type: 'button', class: 'iris-btn iris-quiet', onclick: it.run }, it.label)),
        m.canEnrol ? h('button', { type: 'button', class: 'iris-btn iris-quiet', onclick: () => stuEnrol(m) }, 'Save and create new enrolment…') : null, invoiceMore()].filter(Boolean)
        .map(b => { b.addEventListener('click', () => { try { mm.hidePopover(); } catch (e) { /* ok */ } }); return b; }));
    const empty = m.sections.reduce((a, s) => a + s.empty, 0);
    const bar = h('div', { class: 'iris-bar', role: 'region', 'aria-label': 'Student actions' },
      h('span', { class: 'iris-bar-count' }, empty ? plur(empty, 'required field') + ' empty' : 'All required fields filled'),
      m.dirty ? h('span', { class: 'iris-unsaved' }, 'Changes not saved yet') : null,
      h('button', { type: 'button', class: 'iris-btn iris-neu', onclick: () => { try { mm.showPopover(); } catch (e) { mm.hidden = false; } } }, 'More'), save(), mm);
    return { ov, trk, pf, rp, bar };
  }
  function decorateStu(m) {
    document.body.classList.add('iris-apprec', 'iris-sturec'); if (ENR_REC) document.body.classList.add('iris-enrrec');
    const host = $('td.legacy-grid-mobile-host'); const up = UP(); up.classList.add('iris-ar-up');
    STU_HIDE.forEach(s => { const b = SP(s)(); if (b) b.classList.add('iris-c-hide'); });
    [SP('BnSaveT')(), SP('bnSave')()].forEach(b => { const tb = b && b.closest('table'); if (!tb || !up.contains(tb)) return;
      tb.classList.toggle('iris-ar-hidebar', !$$('input,select,textarea,a,button,img', tb).some(e => !e.classList.contains('iris-c-hide') && !e.closest('.iris-c-hide') && (e.type || '') !== 'hidden')); });
    const prevCd = $$('.iris-cd,.iris-cd-first,.iris-cd-last'); const wantCd = new Map();
    runCache = [];
    m._runs.forEach(run => {
      if (run.tab) { runCache.push({ name: run.name, el: run.els[0] }); return; }
      const st = run.req.filter(x => x.empty).length; const stText = run.req.length ? (st ? st + ' to fill' : 'Complete') : '';
      let head = run.hd;
      if (!head) { // the untitled first block: its title goes in a first row of its own table, so the card starts at AIMS's table
        const e0 = run.els[0]; const tb = e0.tagName === 'TABLE' ? e0 : null;
        let row = tb ? $(':scope > tbody > tr.iris-run-hr', tb) : null;
        if (tb && !row) { const n = Math.max(1, ...Array.from(tb.rows).map(r => Array.from(r.cells).reduce((a, c) => a + (c.colSpan || 1), 0)));
          row = h('tr', { class: 'iris-gen iris-run-hr' }, h('td', { colspan: String(n), class: 'iris-run-hc' }, h('div', { class: 'iris-run-h' }, h('span', { class: 'iris-run-t' }, run.name))));
          (tb.tBodies[0] || tb).prepend(row); }
        head = row ? row.querySelector('.iris-run-h') : null;
      }
      if (head) { let s2 = head.querySelector(':scope > .iris-card-st');
        if (stText) { if (!s2) { s2 = h('span', { class: 'iris-gen iris-card-st' }); head.append(s2); } s2.textContent = stText; s2.className = 'iris-gen iris-card-st ' + (st ? 'iris-tofill' : 'iris-done-t'); }
        else if (s2) s2.remove(); head.tabIndex = -1; }
      const els = run.els.filter(e => e && e.isConnected && shown(e) && e.offsetHeight > 0);
      els.forEach(e => wantCd.set(e, ['iris-cd'])); if (els.length) { wantCd.get(els[0]).push('iris-cd-first'); wantCd.get(els[els.length - 1]).push('iris-cd-last'); runCache.push({ name: run.name, el: els[0] }); }
    });
    prevCd.forEach(e => { if (!wantCd.has(e)) e.classList.remove('iris-cd', 'iris-cd-first', 'iris-cd-last'); });
    wantCd.forEach((cls, e) => ['iris-cd', 'iris-cd-first', 'iris-cd-last'].forEach(c => e.classList.toggle(c, cls.includes(c))));
    runCache.sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    const tc = document.getElementById(m.tcId); if (tc) tabCard(tc, false);
    Object.keys(m._panes).forEach(n => { const pn = m._panes[n].pane; if (pn) pn.classList.add('iris-pane'); });
    tabCounts(m);
    $$('.iris-fill').forEach(e => e.classList.remove('iris-fill'));
    [...m._runs.flatMap(r => r.req), ...Object.values(m._panes).flatMap(p => p.req)].forEach(x => { const cell = x.td.nextElementSibling; if (!cell) return;
      $$('input,select,textarea', cell).filter(isCtl).forEach(c => { if (c.type !== 'radio') c.setAttribute('aria-required', 'true'); });
      (x.emptyCtls || []).forEach(c => { if (c.type === 'radio') cell.classList.add('iris-fill'); else { const box = c.closest('table.dxeButtonEdit'); (box || c).classList.add('iris-fill'); } }); });
    if (host) watchWidth(host);
  }


  // ---------- D143: the enrolment record (frmEnrolACA.aspx?strID=EN…) in the same frame; proposals/aims-enrol-record.md ----------
  // The After enrolment lines (enrolLines, B22) move into the right panel; the enrolment changes move into Actions, each asked first.
  let leaveOk = 0; // D143: an enrolment change was asked in Iris's own dialog, so the browser does not ask again when AIMS reloads
  const readRec = () => (KIND === 'enrolFrame' ? readEnr() : readStu());
  const ENR_CHANGES = [['BnCancelT', 'Cancel enrolment', 'cancels this enrolment'], ['BnWD', 'Withdraw', 'withdraws the student'], ['BnTN', 'Transfer', 'starts a transfer'],
    ['BnSP', 'Suspension', 'suspends the student'], ['BnTM', 'Termination/ Expulsion', 'terminates or expels the student']];
  function readEnr() {
    const up = UP(); const nameEl = SP('txtFullname')(); const tc = tabControl();
    const need = { 'Full Name': nameEl && (val(nameEl) || stuEls) ? nameEl : null, 'Save button': SP('BnSaveT')(), 'tab control': tc, 'form area': up };
    const lack = Object.keys(need).filter(k => !need[k]); if (lack.length) return { missing: lack.join(', ') };
    const e = readEnrolRecord(); if (e.missing) return e;
    const L = enrolLines(e);
    const stCell = SP('txtEnrolID')() && SP('txtEnrolID')().closest('td') && SP('txtEnrolID')().closest('td').nextElementSibling; // E432: no application link
    const stSpans = stCell ? $$('span', stCell).filter(x => !x.querySelector('span,a') && !/Application ID/i.test(x.textContent) && x.textContent.trim()) : [];
    const status = e.status || (stSpans.length ? stSpans[stSpans.length - 1].textContent.trim() : '') || selText(ET('cboEnrolStatus')());
    const m = { tcId: tc.id, tabs: readTabs(tc), name: e.name || e.enrolId, enrolId: e.enrolId, status, app: e.app, appHref: e.appHref, sid: e.sid, urid: e.urid,
      intake: txt(ET('lblIntakeID')()) || e.intake, prog: txt(ET('LblProgID')()) || '', aimsMsg: ['lblMsg', 'ValidationSummary1'].map(k => { const x = SP(k)(); return x && (k === 'lblMsg' || getComputedStyle(x).display !== 'none') ? x.textContent.replace(/\s+/g, ' ').trim() : ''; }).filter(Boolean).join(' '), dob: byLabel(/^Date of Birth$/i), res: e.resident, parent: picked(SP('cboPURID')()) || '',
      lines: L.map(l => ({ name: l[0], state: l[1], note: l[2] })), _lines: L, toddle: e.toddle, changes: e.changes,
      canClear: !!SP('BnClearT')() && !isOff(SP('BnClearT')()), canRefresh: !!SP('BnRefreshT')() && !isOff(SP('BnRefreshT')()),
      offer: ENR_CHANGES.filter(([id]) => { const b = SP(id)(); return b && !isOff(b); }).map(c => c[0]) };
    const runs = readStuRuns(up, tc); const panes = readPanes(m);
    m._runs = runs; m._panes = panes;
    const recEmpty = Object.values(panes).reduce((a, p) => a + p.req.filter(x => x.empty).length, 0);
    m.sections = runs.map(r => ({ name: r.name, empty: r.tab ? recEmpty : r.req.filter(x => x.empty).length, total: r.tab ? 0 : r.req.length }));
    m.dirty = isDirty();
    return m;
  }
  function enrChange(m, id, label, does) {
    const dirty = isDirty();
    dialog(label + ' for ' + m.name + '?', [h('p', { class: 'iris-muted' }, 'This clicks AIMS’s own ' + label + ' button, which ' + does + '. AIMS may ask you to confirm once more.' + (dirty ? ' Your unsaved edits are not kept.' : ''))], [
      { label: label, maroon: true, run: () => { const t = SP(id)(); if (t && !isOff(t)) { leaveOk = Date.now(); passThrough(t); } forceRender(); } } /* asked here, so the page's second-click guard lets it through */, { label: 'Keep enrolment', focus: true }]);
  }
  function enrRefresh() {
    if (!isDirty()) { clickAims(SP('BnRefreshT')); return; }
    dialog('Refresh without saving?', [h('p', {}, 'Your edits on this enrolment have not been saved.')], [
      { label: 'Discard and refresh', run: () => { clickArmed(SP('BnRefreshT')); forceRender(); } }, { label: 'Keep editing' }]);
  }
  const enrItems = (m) => [...(m.canRefresh ? [{ label: 'Refresh', run: enrRefresh }] : []), ...(m.canClear ? [{ label: 'Clear form…', run: stuClear }] : []),
    ...ENR_CHANGES.filter(c => m.offer.includes(c[0])).map(([id, label, does]) => ({ label: label + '…', run: () => enrChange(m, id, label, does) }))];
  const ENR_STATE = { 'To do': 'iris-todo', 'To check': 'iris-check', 'Not needed': '', Done: 'iris-done' };
  function enrCounts(m) {
    const n = (st) => m.lines.filter(l => l.state === st).length; const todo = n('To do'), chk = n('To check');
    return !todo && !chk ? 'After enrolment: all done' : 'After enrolment: ' + todo + ' to do · ' + chk + ' to check';
  }
  function buildEnr(m) {
    const age = ageOf(m.dob); const d = parseDate(m.dob);
    const born = d ? d.d + ' ' + MONTHS[d.m - 1] + ' ' + d.y + (age !== null ? ', age ' + age : '') : '';
    const dd = (v) => h('dd', {}, v ? h('span', { class: 'iris-pf-v', title: v.length > 28 ? v : null }, v) : h('span', { class: 'iris-pf-none' }, '–'));
    const appLink = (label, cls) => m.app ? h('a', { href: m.appHref, class: cls || 'iris-link' }, label) : null;
    const facts = h('dl', { class: 'iris-pf-facts' },
      h('dt', {}, 'Enrol ID'), dd(m.enrolId), h('dt', {}, 'Student ID'), m.sid ? dd(m.sid) : h('dd', {}, h('span', { class: 'iris-pf-none' }, 'Not given yet')),
      h('dt', {}, 'Customer ID'), dd(m.urid), h('dt', {}, 'Intake'), dd(m.intake), h('dt', {}, 'Programme'), dd(m.prog), h('dt', {}, 'Born'), dd(born),
      h('dt', {}, 'Resident'), dd(m.res), h('dt', {}, 'Parent'), dd(m.parent), h('dt', {}, 'Application'), h('dd', {}, appLink(m.app) || h('span', { class: 'iris-pf-none' }, '–')));
    const toc = h('ul', { class: 'iris-toc' }, m.sections.map(s => h('li', {}, h('button', { type: 'button', class: 'iris-toc-i', 'data-toc': s.name, onclick: () => stuJump(s.name) },
      h('span', { class: 'iris-toc-n' }, s.name), s.empty ? h('span', { class: 'iris-toc-c', title: plur(s.empty, 'required field') + ' to fill' }, String(s.empty)) : null))));
    const saveWhy = offWhy(SP('BnSaveT')());
    const save = (cls) => h('button', { type: 'button', class: 'iris-btn ' + (m.dirty ? 'iris-navy' : 'iris-neu') + (cls || ''), disabled: saveWhy ? true : null, title: saveWhy, onclick: stuSave }, m.dirty ? 'Save changes' : 'Save');
    const backWhy = offWhy(SP('BnBackT')());
    const chipCls = /cancel|withdraw|reject|terminat|suspen/i.test(m.status) ? 'iris-pf-st-r' : /progress|enrolled|active|complete/i.test(m.status) ? 'iris-pf-st-a' : '';
    const pf = h('aside', { class: 'iris-pf', 'aria-label': 'Enrolment profile' },
      h('div', { class: 'iris-pf-top' }, h('button', { type: 'button', class: 'iris-back', disabled: backWhy ? true : null, title: backWhy, onclick: stuBack }, BACK_LABEL), menuEl(enrItems(m))),
      h('div', { class: 'iris-pf-card' }, h('div', { class: 'iris-pf-head' }, h('span', { class: 'iris-pf-av', 'aria-hidden': 'true' }, initialsOf(m.name)),
        h('div', { class: 'iris-pf-id' }, h('h2', { class: 'iris-pf-name' }, m.name), h('div', { class: 'iris-pf-chips' }, h('span', { class: 'iris-pf-chip ' + chipCls }, m.status || 'Enrolment')))), h('div', { class: 'iris-pf-body' }, facts)),
      h('div', { class: 'iris-pf-nav' }, h('h3', { class: 'iris-pf-h3' }, 'On this page'), h('div', { class: 'iris-pf-list' }, toc),
        h('div', { class: 'iris-pf-foot', role: 'group', 'aria-label': 'Save this enrolment' }, m.dirty ? h('p', { class: 'iris-pf-un', role: 'status' }, 'Changes not saved yet') : null,
          h('div', { class: 'iris-pf-r1' }, save(' iris-save')))));
    const counts = enrCounts(m);
    const trk = h('div', { class: 'iris-trk iris-stu-trk', role: 'group', 'aria-label': 'Where this enrolment is' },
      h('div', { class: 'iris-trk-a' }, h('p', { class: 'iris-trk-step' }, 'Enrolment'), h('p', { class: 'iris-trk-days' }, [m.enrolId, m.status].filter(Boolean).join(' · '))),
      h('p', { class: 'iris-stu-now' }, counts),
      h('div', { class: 'iris-stu-go' }, appLink('Open application ›')));
    const ul = h('ul', { class: 'iris-enr-lines' }, m._lines.map(([name, st, note, act]) => h('li', { class: 'iris-enr-l' },
      h('span', { class: 'iris-enr-n' }, name), h('span', { class: 'iris-state ' + ENR_STATE[st] }, st),
      h('span', { class: 'iris-enr-note' }, note), act ? h('div', { class: 'iris-enr-act' }, act) : null)));
    const rp = h('aside', { class: 'iris-rp iris-stu-rp iris-enr-rp', 'aria-label': 'After enrolment' },
      h('div', { class: 'iris-rp-top' }, h('h2', { class: 'iris-rp-h', tabindex: '-1' }, 'After enrolment')),
      h('div', { class: 'iris-stu-body' }, showAimsMsg(m) ? aimsMsgEl(m) : null, h('p', { class: 'iris-enr-c' }, counts), ul));
    const ov = h('div', { class: 'iris-ov', role: 'region', 'aria-label': 'Enrolment summary' },
      h('div', { class: 'iris-ov1' }, h('h1', {}, m.name), h('span', { class: 'iris-badge' }, m.status || 'Enrolment'), h('span', { class: 'iris-ov-step' }, 'Enrolment ' + m.enrolId)),
      h('ul', { class: 'iris-ov2' }, ovFact(m.sid ? 'Student ID ' + m.sid : '', 'No Student ID yet'), ovFact(m.intake, 'Intake not set'), h('li', {}, counts),
        m.app ? h('li', {}, appLink('Application ' + m.app)) : null), showAimsMsg(m) ? aimsMsgEl(m) : null); // the right panel is hidden on a narrow window
    const mm = h('div', { class: 'iris-ar-more', popover: 'auto', id: 'iris-ar-more-menu' },
      [h('button', { type: 'button', class: 'iris-btn iris-quiet', onclick: stuBack }, BACK_LABEL), ...enrItems(m).map(it => h('button', { type: 'button', class: 'iris-btn iris-quiet', onclick: it.run }, it.label))]
        .map(b => { b.addEventListener('click', () => { try { mm.hidePopover(); } catch (e) { /* ok */ } }); return b; }));
    const empty = m.sections.reduce((a, s) => a + s.empty, 0);
    const bar = h('div', { class: 'iris-bar', role: 'region', 'aria-label': 'Enrolment actions' },
      h('span', { class: 'iris-bar-count' }, empty ? plur(empty, 'required field') + ' empty' : 'All required fields filled'),
      m.dirty ? h('span', { class: 'iris-unsaved' }, 'Changes not saved yet') : null,
      h('button', { type: 'button', class: 'iris-btn iris-neu', onclick: () => { try { mm.showPopover(); } catch (e) { mm.hidden = false; } } }, 'More'), save(), mm);
    return { ov, trk, pf, rp, bar };
  }
  document.head.append(h('style', { id: 'iris-skin-d143', text: `/* ===== D143: the enrolment record in the record frame ===== */
.iris-enr-rp .iris-enr-c{margin:4px 0 8px;font:500 13px/18px var(--iss-font);color:var(--text-muted)}
.iris-enr-lines{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.iris-enr-l{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:2px 8px;padding:8px 0;border-bottom:1px solid var(--border-subtle)}
.iris-enr-l:last-child{border-bottom:0}
.iris-enr-note,.iris-enr-act{grid-column:1 / -1}
.iris-enr-n{font:600 14px/20px var(--iss-font);color:var(--iss-navy)}
.iris-enr-note{font:500 13px/18px var(--iss-font);color:var(--iss-charcoal)}
.iris-enr-act .iris-link{padding:0;font:600 13px/20px var(--iss-font)}
.iris-enr-act .iris-btn{margin-top:4px}
.iris-stu-trk .iris-stu-go a.iris-link{font:600 13px/20px var(--iss-font);color:var(--iss-maroon)}
` }));
  document.head.append(h('style', { id: 'iris-skin-d141', text: `/* ===== D141: the student profile in the record frame ===== */
/* the band: who, the latest enrolment, the way to it */
.iris-stu-trk .iris-stu-now{margin:0;font:600 14px/20px var(--iss-font);color:var(--iss-navy);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.iris-stu-trk .iris-stu-go{padding-right:16px;text-align:right}
.iris-stu-trk .iris-stu-go .iris-link{font:600 13px/20px var(--iss-font);padding:0}
/* the left panel: On this page and Save stay in sight; the facts scroll inside their card when the window is short */
body.iris-sturec .iris-pf{overflow:hidden;scrollbar-width:auto}
body.iris-sturec .iris-pf>.iris-pf-card{flex:0 1 auto!important;min-height:132px;display:flex;flex-direction:column}
body.iris-sturec .iris-pf .iris-pf-body{flex:1 1 auto;min-height:0;overflow:auto;scrollbar-width:thin}
body.iris-sturec .iris-pf>.iris-pf-nav{flex:none!important;min-height:0}
body.iris-sturec .iris-pf .iris-pf-list{overflow:visible;flex:none;min-height:0}
body.iris-sturec .iris-pf .iris-toc-i{min-height:30px}
body.iris-sturec .iris-pf .iris-pf-foot{position:static}
/* the right panel: enrolments, then applications, newest first */
.iris-stu-rp .iris-stu-body{flex:1 1 auto;min-height:0;overflow:auto;padding:0 20px 12px}
.iris-stu-h{margin:12px 0 6px;font:700 12px/16px var(--iss-font);letter-spacing:.04em;text-transform:uppercase;color:var(--text-muted)}
.iris-stu-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}
.iris-stu-i{display:flex;flex-direction:column;gap:1px;padding:6px 0;border-bottom:1px solid var(--border-subtle)}
.iris-stu-i:last-child{border-bottom:0}
.iris-stu-i .iris-link,.iris-stu-i a{align-self:flex-start;padding:0;font:600 14px/20px var(--iss-font);color:var(--iss-maroon)}
.iris-stu-m{font:500 13px/18px var(--iss-font);color:var(--iss-charcoal)}
.iris-stu-rp .iris-none{margin:0;font:500 13px/18px var(--iss-font);color:var(--text-muted)}
.iris-stu-all.iris-link{display:inline-block;margin-top:12px;padding:0;font:600 13px/20px var(--iss-font)}
/* the untitled first block's title row sits inside AIMS's own table */
body.iris-sturec tr.iris-run-hr>td.iris-run-hc{padding:0!important;border:0!important}
` }));
  let stuEls = null;
  function renderStu() {
    if (baseSnap === null) baseSnap = snap();
    const m = KIND === 'enrolFrame' ? readEnr() : readStu(); if (m.missing) { warn(m.missing); dropStu(); return; }
    decorateStu(m);
    const sig = JSON.stringify(m, (k, v) => (k[0] === '_' ? undefined : v)) + '#' + new Date().toDateString();
    if (stuEls && ['ov', 'trk', 'pf', 'rp', 'bar'].every(k => stuEls[k].isConnected) && sig === lastSig) { markInView(); return; }
    lastSig = sig;
    const fa = document.activeElement; const fkey = fa && fa.closest && fa.closest('.iris-pf,.iris-rp,.iris-bar') ? (fa.closest('.iris-pf') ? 'pf' : fa.closest('.iris-rp') ? 'rp' : 'bar') + '|' + (fa.dataset.toc || fa.textContent.trim()) : null;
    stuEls = KIND === 'enrolFrame' ? buildEnr(m) : buildStu(m);
    const host = $('td.legacy-grid-mobile-host') || UP().parentElement; const up = UP();
    const put = (sel, el, place) => { const old = $$(sel); if (old.length) { old[0].replaceWith(el); old.slice(1).forEach(e => e.remove()); } else place(); };
    put('.iris-ov', stuEls.ov, () => host.insertBefore(stuEls.ov, host.firstChild));
    put('.iris-trk', stuEls.trk, () => stuEls.ov.after(stuEls.trk));
    put('.iris-pf', stuEls.pf, () => up.before(stuEls.pf));
    put('.iris-rp', stuEls.rp, () => up.after(stuEls.rp));
    put('.iris-bar', stuEls.bar, () => host.append(stuEls.bar));
    fitForm();
    if (fkey) { const [w, k] = fkey.split('|'); const r2 = $(w === 'pf' ? '.iris-pf' : w === 'rp' ? '.iris-rp' : '.iris-bar'); const nf = r2 && $$('button', r2).find(b => !b.disabled && (b.dataset.toc || b.textContent.trim()) === k); if (nf) try { nf.focus({ preventScroll: true }); } catch (e) { /* ok */ } }
    markInView();
  }
  function dropStu() {
    ['.iris-ov', '.iris-trk', '.iris-pf', '.iris-rp', '.iris-bar', '.iris-dlg', '.iris-gen', '.iris-tab-n', '.iris-menu', '.iris-ar-more'].forEach(s => $$(s).forEach(e => e.remove()));
    $$('.iris-cd,.iris-cd-first,.iris-cd-last,.iris-ar-hidebar').forEach(e => e.classList.remove('iris-cd', 'iris-cd-first', 'iris-cd-last', 'iris-ar-hidebar'));
    STU_HIDE.forEach(s => { const b = SP(s)(); if (b) b.classList.remove('iris-c-hide'); });
    document.body.classList.remove('iris-apprec', 'iris-sturec', 'iris-enrrec', 'iris-apprec-narrow', 'iris-apprec-tight', 'iris-form-fit', 'iris-form-stack'); stuEls = null;
  }
  // Any failure falls back to AIMS as AIMS drew it.
  function safeRender() { try { if (SITE.contract && APP_REC) relabelOth3(); render(); try { components(); } catch (err) { warnText('ISS AIMS restyle: a component could not be restyled (' + (err && err.message) + ').'); } } catch (err) { warn('a part the panel needs: ' + (err && err.message)); if (KIND === 'r1') dropPanel(); else if (KIND === 'student' || KIND === 'enrolFrame') dropStu(); else dropLayout(); } }
  // ---------- start ----------
  try { MENU = buildMenu(); } catch (err) { MENU = null; $$('#iris-nav,#iris-topbar,.iris-sheet,#iris-scrim').forEach(e => e.remove()); document.body.classList.remove('iris-has-nav', 'iris-has-account', 'iris-has-plus'); warnText('ISS AIMS restyle: could not build the side menu (' + (err && err.message) + '), so AIMS’s own menu is shown.'); }
  const KIND = PAGE === 'list' || APP_REC ? 'r1' : detectKind();
  // D123: AIMS opens Application Management with "Online Application Submitted?" = Yes, which hides every application that was never
  // submitted online (Yinuo, APP100006, Pending Submission). On a fresh open of the list (not after a search press: then the referrer is
  // this page and the choice is Liang's) the script ticks ALL and presses AIMS's own Search once. Exception 6 in the header.
  if (PAGE === 'list' && !IS_POPUP) {
    try {
      let refPath = ''; try { refPath = new URL(document.referrer).pathname.toLowerCase(); } catch (e) { /* no referrer */ }
      const all = $('input[type=radio][id$="_CtrlAppSearch1_RBnLIsOnlineAppSubmit_0"]'), search = $('[id$="_CtrlAppSearch1_ImgBnSearch"]');
      if (all && search && !all.checked && !all.disabled && refPath !== location.pathname.toLowerCase()) { all.checked = true; search.click(); }
    } catch (err) { warnText('ISS AIMS restyle: could not set Online Application Submitted? to ALL (' + (err && err.message) + ').'); }
  }
  // ---------- D119: Letter of Offer conditions (proposals/loo-conditions.md) ----------
  // AIMS prints each line of the General tab's Conditions box as its own numbered condition (the box is the template's «OfferCond»).
  // Three tick boxes write the chosen wording into that box; the rebuilt template no longer holds the fees line, so it is the last line here.
  // An empty box would print an empty numbered line, so Save and Print and Print only wait for a line (or "No extra conditions").
  // Wording: Configuration Database, Keys 1 to 3 (a copy here: change both).
  const LOO_REQ = [
    { key: 'stf', label: 'School Transfer Form', line: 'Submission of the School Transfer Form' },
    { key: 'eal', label: 'EAL Programme (additional fees apply)', line: 'Enrolment in the English as an Additional Language (EAL) Programme (additional fees apply; see the attached Fee Structure)' },
    { key: 'cr', label: 'Credit Recovery Agreement', line: 'Acceptance of the Credit Recovery Agreement' }];
  const LOO_FEES = 'Payment of all applicable fees';
  const looKey = (x) => x.toLowerCase().replace(/[.\s]+$/, ''); // a line AIMS or Liang wrote with another full stop or case is still that line
  const looLines = (v) => String(v || '').split(/\r\n|\n|\r/).map(x => x.trim()).filter(Boolean);
  const looBox = () => T('txtOfferCond')();
  if (PAGE === 'app' && SITE.loo === true) {
    const LOO_CSS = '.iris-loo{margin:6px 0 8px;padding:0;border:0;min-width:0}.iris-loo legend{padding:0;font:600 13px/20px var(--iss-font,"Montserrat","Segoe UI",system-ui,sans-serif);color:var(--text-muted,#6b6b6b)}'
      + '.iris-loo label{display:flex;gap:8px;align-items:center;margin:2px 0;font:400 14px/22px var(--iss-font,"Montserrat","Segoe UI",system-ui,sans-serif);cursor:pointer}.iris-loo input{width:16px;height:16px;margin:0}'
      + '#iris-loo-note{position:fixed;right:16px;bottom:16px;z-index:2000;box-sizing:border-box;width:min(520px,calc(100vw - 32px));display:flex;gap:12px;align-items:center;padding:12px 12px 12px 16px;background:#fff;border:1px solid var(--border-subtle,#e9e2e5);border-radius:12px;box-shadow:0 8px 28px rgba(35,55,70,.18);font-family:var(--iss-font,"Montserrat","Segoe UI",system-ui,sans-serif);color:var(--iss-navy,#233746)}'
      + '#iris-loo-note p{flex:1;min-width:0;margin:0;font:600 13px/20px var(--iss-font,"Montserrat",sans-serif)}#iris-loo-note .iris-btn{flex:none}'
      + '#iris-loo-note .iris-loo-x{flex:none;width:28px;height:28px;padding:0;border:0;border-radius:6px;background:transparent;color:#5b5258;font:400 20px/28px system-ui,sans-serif;cursor:pointer}#iris-loo-note .iris-loo-x:hover{background:var(--tint-navy,#eef1f2)}@media print{#iris-loo-note{display:none!important}}';
    (document.head || document.documentElement).append(h('style', { id: 'iris-loo-css' }, LOO_CSS));
    const looLater = () => { clearTimeout(looLater.t); looLater.t = setTimeout(looSync, 100); };
    const looSaved = () => { const id = A('txtAppID')(); return !!(id && String(id.value || '').trim()); };
    const setCondText = (lines) => {
      const ta = looBox(); if (!ta || ta.disabled || ta.readOnly) return; ta.value = lines.join('\n');
      ta.dispatchEvent(new Event('input', { bubbles: true })); // input only: a change event could run AIMS's own onchange handler (a postback)
    };
    const looToggle = (key, on) => {
      const ta = looBox(); if (!ta || ta.disabled || ta.readOnly) return;
      const known = new Set(LOO_REQ.map(r => looKey(r.line)).concat([looKey(LOO_FEES)]));
      const cur = looLines(ta.value); const hand = cur.filter(x => !known.has(looKey(x)));
      const has = new Set(cur.map(looKey)); const me = looKey(LOO_REQ.find(r => r.key === key).line); if (on) has.add(me); else has.delete(me);
      const reqs = LOO_REQ.filter(r => has.has(looKey(r.line))).map(r => r.line);
      setCondText(hand.concat(reqs, [LOO_FEES]));
      if (reqs.length) { const co = T('chkIsCondOffer')(); if (co && !co.checked && !co.disabled) co.checked = true; } // no event: AIMS has no handler on it, and a change event could start a postback
    };
    const looSync = () => {
      const ta = looBox(); const existing = $$('.iris-loo');
      if (!ta || !looSaved()) { existing.forEach(e => e.remove()); return; }
      const have = new Set(looLines(ta.value).map(looKey)); const locked = !!(ta.disabled || ta.readOnly);
      if (existing.length === 1 && existing[0].nextElementSibling === ta) { $$('input', existing[0]).forEach(c => { const r = LOO_REQ.find(q => q.key === c.dataset.key); if (r && c.checked !== have.has(looKey(r.line))) c.checked = have.has(looKey(r.line)); c.disabled = locked; }); return; }
      existing.forEach(e => e.remove());
      const fs = h('fieldset', { class: 'iris-loo' }, h('legend', {}, 'Conditions to include'),
        ...LOO_REQ.map(r => { const c = h('input', { type: 'checkbox', 'data-key': r.key, id: 'iris-loo-' + r.key }); c.checked = have.has(looKey(r.line)); c.disabled = locked; c.addEventListener('change', () => looToggle(r.key, c.checked)); return h('label', { for: c.id }, c, r.label); }));
      ta.before(fs); ta.addEventListener('input', looLater); // hand edits move the tick boxes too
    };
    // what AIMS holds for Conditions: Print only prints this, not what is typed (checked on test 10 Dec 2026: an unsaved line did not print)
    let looSavedText = looBox() ? looBox().value : '', looPend = null;
    document.addEventListener('click', (e) => { const t = e.target; if (t && t.id && /_(BnSaveT|BnSavePrintConfLetter)$/.test(t.id) && looBox()) looPend = looBox().value; }); // bubble phase: a press the guard stopped never gets here
    try { if (window.Sys && Sys.WebForms && Sys.WebForms.PageRequestManager) Sys.WebForms.PageRequestManager.getInstance().add_endRequest((s2, a) => { if (looPend !== null && !(a && a.get_error && a.get_error())) looSavedText = looPend; looPend = null; }); } catch (e) { /* no async postbacks */ }
    const closeNote = () => { const n = document.getElementById('iris-loo-note'); if (n) n.remove(); };
    const showNote = (unsaved) => {
      closeNote();
      const noExtra = unsaved ? null : h('button', { type: 'button', class: 'iris-btn iris-sm iris-sec', onclick: () => { setCondText([LOO_FEES]); closeNote(); } }, 'No extra conditions');
      document.body.append(h('div', { id: 'iris-loo-note', role: 'status' },
        h('p', {}, unsaved ? 'The conditions are not saved yet. Press Save, then print.' : 'Conditions is empty, so the letter would print an empty line.'), noExtra,
        h('button', { type: 'button', class: 'iris-loo-x', 'aria-label': 'Close', title: 'Close', onclick: closeNote }, '×')));
      placeToast();
    };
    // the guard: any click on AIMS's Save and Print or print image (Liang's, a script's, the step card's) stops while Conditions is empty
    document.addEventListener('click', (e) => {
      const t = e.target; if (!t || !t.id || !/_(BnSavePrintConfLetter|ImgBnPrtConfLetter)$/.test(t.id)) return;
      const ta = looBox(); if (!ta || !looSaved()) return;
      const printOnly = /_ImgBnPrtConfLetter$/.test(t.id); // Print only does not save: it prints what AIMS holds
      const unsaved = printOnly && ta.value !== looSavedText && looLines(ta.value).join('\n') !== looLines(looSavedText).join('\n');
      if (!unsaved && looLines(printOnly ? looSavedText : ta.value).length) return;
      e.preventDefault(); e.stopImmediatePropagation(); showNote(unsaved);
    }, true);
    looSync();
    new MutationObserver(looLater).observe(document.forms[0] || document.body, { childList: true, subtree: true });
    try { if (window.Sys && Sys.WebForms && Sys.WebForms.PageRequestManager) Sys.WebForms.PageRequestManager.getInstance().add_endRequest(looLater); } catch (e) { /* no async postbacks */ }
  }

  if (KIND === 'none') { if (MENU) warnText('ISS AIMS restyle: no layout for this page, so it has the menu and colours only.'); return; }
  if (KIND === 'student' || KIND === 'enrolFrame') { // D141, D143: unsaved edits on the student profile and the enrolment record, as on the application record
    let t3 = null, touched3 = false; const later3 = () => { clearTimeout(t3); t3 = setTimeout(safeRender, 80); };
    ['input', 'change', 'click', 'keyup', 'focusout'].forEach(ev => document.addEventListener(ev, (e) => { if (e.target && e.target.id === 'iss-invoice') return; if (ev === 'input' || ev === 'change' || ev === 'keyup') touched3 = true; if (e.target && e.target.closest && e.target.closest('.iris-dlg')) return; later3(); }, true));
    setTimeout(() => { if (!touched3) { baseSnap = baseWithKept(); safeRender(); } else { try { sessionStorage.removeItem(KEPT_KEY); } catch (e) { /* ok */ } } }, 1500); // DevExpress fills some fields after load: those are not edits
    document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('input[type=submit],input[type=button],button'); if (b && /_(BnSaveT|bnSave|BnSaveEnrolT|BnSaveEnrol|BnSaveCont\d*|BnSaveContEntryReq|BnSaveOffer)$/.test(b.id || '') && !b.closest('.iris-ov,.iris-rp,.iris-pf,.iris-bar')) armBase(); }, true);
    window.addEventListener('beforeunload', (e) => { if (!isDirty() || Date.now() - leaveOk < 3000) return; if (busyUi.fieldPost()) { keepUnsaved(); return; } e.preventDefault(); e.returnValue = ''; }); // a field's own postback keeps the edits marked unsaved (as D124)
  }
  // unsaved edits: look again after anything the user does in the form; a Save click makes the current values the saved ones
  if (APP_REC) {
    // D119 first, so a stopped write never reaches the other listeners (registration order)
    document.addEventListener('click', (e) => { if (!guardWhy()) return; const b = e.target && e.target.closest && e.target.closest('input,button');
      if (!b || !WRITE_ID.test(b.id || '') || b.closest('.iris-ov,.iris-rp,.iris-pf,.iris-bar,.iris-dlg')) return;
      e.preventDefault(); e.stopImmediatePropagation(); forceRender(); }, true);
    document.addEventListener('submit', (e) => { if (guardWhy() && e.submitter && WRITE_ID.test(e.submitter.id || '')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    wrapRefresh();
    { // a load after an intake window this tab saw: a fresh load clears the mark; any other load (the record's own postback) is stale
      const me = myApp(), fr = ssGet(FRESH_KEY), seen = ssGet(SEEN_KEY); ssSet(FRESH_KEY, null);
      if (seen && (!me || seen.app !== me || Date.now() - seen.t > SEEN_MS || (fr && fr.app === me && Date.now() - fr.t < 60000))) ssSet(SEEN_KEY, null);
      else if (seen) setTimeout(() => { if (intake.state || intake.win || intake.leaving || !ssGet(SEEN_KEY)) return; // the window is still open: its heartbeat took over
        if (isDirty()) setIntake('stale'); else reloadFresh(); }, 2500);
    }
    try { if (window.Sys && Sys.WebForms && Sys.WebForms.PageRequestManager) Sys.WebForms.PageRequestManager.getInstance().add_endRequest(() => wrapRefresh()); } catch (e) { /* no async postbacks */ }
    const nativeOpen = window.open;
    window.open = function (u) { const w = nativeOpen.apply(this, arguments);
      try { if (w && INTAKE_PAGE.test(String(u))) { const a = new URL(String(u), location.href).searchParams.get('strAppID') || ''; if (sameApp(a)) watchIntake(w); } } catch (err) { /* AIMS's window still opens */ }
      return w; };
    window.addEventListener('message', (e) => { const d = e.data; if (e.origin !== location.origin || !d || d.type !== 'iris-intake-open' || !e.source || typeof d.app !== 'string') return;
      if (intake.win === e.source || !d.app || d.app !== myApp()) return; // a window for another application, or a page with no App ID yet, is not this one
      try { if (!INTAKE_PAGE.test(e.source.location.pathname)) return; } catch (x) { return; }
      watchIntake(e.source); });
    let touched = false, t2 = null; const later = () => { clearTimeout(t2); t2 = setTimeout(safeRender, 80); };
    ['input', 'change', 'click', 'keyup', 'focusout'].forEach(ev => document.addEventListener(ev, (e) => { if (e.target && e.target.id === 'iss-invoice') return; /* D160: typing in the invoice panel is not an AIMS edit */ if (ev !== 'click' && ev !== 'focusout') touched = true; if (e.target && e.target.closest && e.target.closest('.iris-dlg')) return;
      if ((ev === 'input' || ev === 'change') && e.target && e.target.closest && !e.target.closest('.iris-pf,.iris-rp,.iris-bar,.iris-pcard') && notice && notice.kind !== 'lost') notice = null;
      later(); }, true));
    document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('input[type=submit],input[type=button],button'); if (b && SAVE_ID.test(b.id || '') && !b.closest('.iris-ov,.iris-rp,.iris-pf,.iris-bar')) { armBase(); } }, true);
    // D118/D119: never stop AIMS's own refresh of the record (it keeps typed values); only a real move away asks
    window.addEventListener('beforeunload', (e) => { if (!isDirty() || intake.leaving) return; if (busyUi.fieldPost()) { keepUnsaved(); return; } e.preventDefault(); e.returnValue = ''; }); // D124 (E328): a field's own postback (ID Type, FIN) redraws this record with the typed values: no question, and the edits stay marked unsaved (as after AIMS's refresh, D119)
    setTimeout(() => { if (!touched) { baseSnap = baseWithKept(); forceRender(); } else { try { sessionStorage.removeItem(KEPT_KEY); } catch (e) { /* ok */ } } }, 1500);
  }
  let timer = null;
  const form = document.forms[0] || document.body;
  new MutationObserver((muts) => {
    if (muts.every(mu => mu.target.closest && mu.target.closest('.iris-arcnotes,.iris-panel,.iris-gen,.iris-armed-note,.iris-toolbar,.iris-empty-c,.iris-ov,.iris-rp,.iris-bar,.iris-trk,.iris-pf,.iris-dlg,.iris-loo,#iris-loo-note'))) return;
    clearTimeout(timer); timer = setTimeout(safeRender, 120);
  }).observe(form, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });
  // Rebuilds follow AIMS's own updates (postbacks, a control switched on), not typing: the path shows what AIMS shows.
  safeRender();
  if (APP_REC) decisionToast();
  } // main
})();
