// ==UserScript==
// @name         ISS AIMS restyle (test site)
// @namespace    iss-iris
// @version      1.0.2
// @homepageURL  https://github.com/liangyinh-iss/iss-aims-userscript
// @updateURL    https://raw.githubusercontent.com/liangyinh-iss/iss-aims-userscript/main/iss-aims-restyle.user.js
// @downloadURL  https://raw.githubusercontent.com/liangyinh-iss/iss-aims-userscript/main/iss-aims-restyle.user.js
// @description  Shows the AIMS test site in the ISS Design System, arranged around the next step (decision D84). Restyles and rearranges only: every button clicks AIMS's own control.
// @match        https://isstest.aimsapp.com/aimsweb/*
// @grant        none
// @run-at       document-end
// @noframes
// ==/UserScript==
/* Rules (D84, proposals/aims-userscript.md):
   - Never change a form value, submit a form, call the network or move an AIMS element.
   - Added buttons click the AIMS control they stand for, found fresh at click time.
   - Delete, Archive and contract revert-to-Pending need a second click.
   - If AIMS's page is not as expected, leave it as AIMS drew it and warn once. */
(function () {
  'use strict';
  if (location.hostname !== 'isstest.aimsapp.com' || !/^\/aimsweb\//i.test(location.pathname)) return;
  const root = document.documentElement;
  if (root.hasAttribute('data-iss-restyle')) return; // already running on this page
  root.setAttribute('data-iss-restyle', '1');

  const PAGE = /frmAppSearch\.aspx$/i.test(location.pathname) ? 'list'
    : /frmAppACA\.aspx$/i.test(location.pathname) ? 'app'
    : /frmStudContractApprMgt\.aspx$/i.test(location.pathname) ? 'contractApproval' : 'other';

  // ---------- helpers ----------
  const $ = (sel, el) => (el || document).querySelector(sel);
  const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));
  const txt = (el) => (el ? (el.innerText !== undefined ? el.innerText : el.textContent) || '' : '').replace(/\s+/g, ' ').trim();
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
    const b = h('button', { type: 'button', class: 'iris-btn ' + (o.primary ? 'iris-pri' : 'iris-sec'), disabled: !target || isOff(target) ? true : null,
      title: !target ? 'Not available on this page in AIMS' : (isOff(target) ? 'AIMS has this switched off at this step' : null) }, label);
    b.addEventListener('click', () => { const t = find(); if (t && !isOff(t)) t.click(); });
    return b;
  }
  function link(label, onclick) { return h('button', { type: 'button', class: 'iris-link', onclick }, label); }
  // A LinkButton that ASP.NET switched off is an <a disabled="disabled">, which has no .disabled property
  const isOff = (el) => !!el && (el.disabled === true || el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true');
  let warned = false;
  function warn(missing) { if (warned) return; warned = true; console.warn('ISS AIMS restyle: page layout not recognised (missing ' + missing + '), so AIMS is shown as it is.'); }

  // ---------- skin (every AIMS page) ----------
  const SKIN = `
:root{--iss-maroon:#700830;--iss-maroon-deep:#570625;--iss-navy:#182830;--iss-orange:#fa6308;--iss-charcoal:#262626;--tint-maroon:#f7edf1;--tint-orange:#fef0e5;--tint-navy:#eef1f2;--tint-warm:#faf7f5;--text-muted:#6b6b6b;--border-subtle:#e9e2e5;--border-strong:#cdbfc6;--iss-font:'Montserrat','Segoe UI',system-ui,sans-serif}
body{font-family:var(--iss-font)!important;color:var(--iss-charcoal);background:var(--tint-warm)}
body,body td,body th,body input,body select,body textarea,body a,body span,body div{font-family:var(--iss-font)}
.main-header{background:#fff;border-bottom:1px solid var(--border-subtle)}
.desktop-menu-panel,.desktop-menu-panel .dxm-main{background:var(--iss-maroon)!important;border-color:var(--iss-maroon)!important}
.desktop-menu-panel .dxm-item.dxm-hovered,.desktop-menu-panel .dxm-item:hover{background:var(--iss-maroon-deep)!important}
.desktop-menu-panel a{color:#fff!important}
input[type=text],input[type=password],input[type=search],select,textarea{border:1px solid var(--border-strong);border-radius:8px;padding:4px 8px;background:#fff;color:var(--iss-charcoal)}
input[type=submit],input[type=button]{border:1.5px solid var(--iss-maroon);border-radius:999px;background:#fff;color:var(--iss-maroon);font-weight:700;padding:5px 14px;cursor:pointer;margin:2px}
input[type=submit]:hover:not([disabled]),input[type=button]:hover:not([disabled]){background:var(--tint-maroon)}
input[type=submit][disabled],input[type=button][disabled]{border-color:var(--border-subtle);color:var(--text-muted);cursor:not-allowed}
a.clsRecordCmdLabel{color:var(--iss-maroon);font-weight:600}
td.clsFormHeaderTable{background:var(--iss-maroon)!important;color:#fff!important;font-weight:600}
td.clsFormControlTD,td.clsFormMsgTD{background:var(--tint-warm)!important}
.dxgvHeader,.dxgvHeader td{background:var(--tint-navy)!important;color:var(--iss-navy)!important;border-color:var(--border-subtle)!important}
.dxgvDataRow td,.dxgvDataRow_Aqua td{border-color:var(--border-subtle)!important}
.dxtc-tab,.dxtc-activeTab{border-radius:999px 999px 0 0}
.dxtc-activeTab{background:var(--tint-maroon)!important}
.dxtc-activeTab,.dxtc-activeTab span,.dxtc-activeTab a{color:var(--iss-maroon)!important;font-weight:600}
:focus-visible{outline:2px solid var(--iss-maroon);outline-offset:2px}
.iris-armed{background:var(--tint-orange)!important;border-color:var(--iss-orange)!important;color:var(--iss-charcoal)!important}
.iris-armed-note{margin-left:6px;font-weight:700;color:var(--iss-charcoal);background:var(--tint-orange);border-radius:999px;padding:2px 8px;font-size:13px}
/* added panel */
.iris-panel{font-family:var(--iss-font);color:var(--iss-charcoal);background:#fff;border-radius:20px;box-shadow:0 2px 14px rgba(112,8,48,.08);padding:24px;margin:12px 0 16px;max-width:1280px;text-align:left}
.iris-panel h1{color:var(--iss-maroon);font-size:32px;line-height:1.15;font-weight:600;margin:0 0 4px;letter-spacing:-.01em}
.iris-panel h2{color:var(--iss-maroon);font-size:24px;line-height:1.15;font-weight:600;margin:0 0 8px}
.iris-panel h3{color:var(--iss-navy);font-size:16px;font-weight:600;margin:16px 0 8px}
.iris-panel p{margin:4px 0;line-height:1.6;font-size:14px}
.iris-muted{color:var(--text-muted);font-size:13px}
.iris-meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center;color:var(--iss-navy);font-size:14px}
.iris-badge{display:inline-flex;align-items:center;border-radius:999px;padding:2px 10px;font-size:13px;font-weight:600;background:var(--tint-navy);color:var(--iss-navy)}
.iris-badge.iris-orange{background:var(--tint-orange);color:var(--iss-charcoal)}
.iris-btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 20px;border-radius:999px;font:700 14px var(--iss-font);cursor:pointer;margin:0;box-sizing:border-box}
.iris-pri{background:var(--iss-maroon);color:#fff;border:1.5px solid var(--iss-maroon)}
.iris-pri:hover:not([disabled]){background:#5c0627}
.iris-sec{background:#fff;color:var(--iss-maroon);border:1.5px solid var(--iss-maroon)}
.iris-sec:hover:not([disabled]){background:var(--tint-maroon)}
.iris-btn[disabled]{background:#fff;color:var(--text-muted);border-color:var(--border-subtle);cursor:not-allowed}
.iris-link{background:none;border:0;padding:4px 0;color:var(--iss-maroon);font:600 14px var(--iss-font);text-decoration:underline;cursor:pointer;text-align:left}
.iris-btn:focus-visible,.iris-link:focus-visible,.iris-tile:focus-visible,.iris-step:focus-visible{outline:2px solid var(--iss-maroon);outline-offset:2px}
.iris-row{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:12px}
.iris-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:16px 0}
.iris-tile{min-height:100px;text-align:left;display:flex;flex-direction:column;gap:4px;padding:16px;border-radius:12px;cursor:pointer;font-family:var(--iss-font);background:#fff;color:var(--iss-navy);border:1.5px solid var(--border-subtle)}
.iris-tile[aria-pressed=true]{background:var(--iss-maroon);color:#fff;border-color:var(--iss-maroon);box-shadow:0 6px 24px rgba(112,8,48,.12)}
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
    if (!el || (el.closest && el.closest('.iris-panel'))) return null;
    const id = el.id || ''; const label = (el.tagName === 'INPUT' ? el.value : txt(el)) || '';
    if (/chkArchiveStatus$/i.test(id)) return 'archive';
    if (el.tagName === 'INPUT' && !/^(submit|button|image)$/i.test(el.type)) return null; // never a field someone types in
    if (/Delete/i.test(id) || /^delete\b/i.test(label)) return 'delete';
    if (/lBnArchive/i.test(id) || /^archive$/i.test(label)) return 'archive';
    if (PAGE === 'contractApproval' && /^pending$/i.test(label)) return 'pending';
    return null;
  }
  const ARMED_LABEL = { delete: 'Click again to delete', archive: 'Click again to archive', pending: 'Click again to set to pending' };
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

  if (PAGE !== 'list' && PAGE !== 'app') return;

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
    const cols = {}; Array.from(hdrRow.cells).forEach((c, i) => { const t = txt(c); if (t && !(t in cols)) cols[t] = i; });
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
      panel.append(h('h1', {}, 'Applications'), h('p', { class: 'iris-muted' }, 'Grouped by the next step AIMS expects, from Approval, Confirmation and App Status.'));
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
          h('td', {}, link(r.name || r.appId, open(r)), h('div', { class: 'iris-muted' }, r.appId)),
          h('td', {}, r.intake, ' ', r.cond ? h('span', { class: 'iris-badge iris-orange' }, 'Conditional') : null),
          h('td', {}, r.mode),
          h('td', {}, niceDate(r.date)),
          h('td', {}, cur.id === 'unsorted' ? h('div', { class: 'iris-muted' }, [r.appr, r.conf, r.status].filter(Boolean).join(' · ')) : null,
            h('button', { type: 'button', class: 'iris-btn iris-sec', onclick: open(r) }, cur.verb)))));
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
td.legacy-grid-mobile-host > table#Table1{display:none}`;

  // ---------- application record ----------
  const PATH = [
    { id: 'received', label: 'Received' }, { id: 'decide', label: 'Decide' }, { id: 'letter', label: 'Offer letter' },
    { id: 'answer', label: 'Family’s answer' }, { id: 'contract', label: 'Contract' }, { id: 'fees', label: 'Fees' }, { id: 'enrol', label: 'Enrol' }];
  const A = (suffix) => () => $('[id$="_CtrlAppACA1_' + suffix + '"]');
  const T = (suffix) => () => $('[id$="_ASPxPageTabMain_' + suffix + '"]');
  const PROXIED = [A('BnSubmitApproval'), A('BnApproveApp'), A('BnRejectApp'), A('BnConfirmOK'), A('BnConfirmReject'), A('BnConvertEnrolT'), A('BnPrintAppForm'), A('BtnOnlineApp'),
    T('BnGetLOONo'), T('BnSavePrintConfLetter'), T('BnEMailConfLetter'), T('CtrlAppStudContract1_lBnNewStudContractTop')];
  const HIDE_IDS = ['BnSubmitApproval', 'BnApproveApp', 'BnRejectApp', 'BnConfirmOK', 'BnConfirmReject', 'BnConvertEnrolT', 'BnPrintAppForm', 'BtnOnlineApp'];

  function readApp() {
    const need = { 'App ID': A('txtAppID')(), 'Full Name': A('txtFullname')(), 'Approval Status': T('cboApprStatus')(), 'Confirmation Status': T('cboConfirmStatus_I')(),
      'Application Status': T('cboAppStatus')(), 'tab control': $('[id$="_CtrlAppACA1_ASPxPageTabMain"]'), 'Save button': A('BnSaveT')() };
    const lack = Object.keys(need).filter(k => !need[k]); if (lack.length) return { missing: lack.join(', ') };
    const tc = need['tab control'];
    const tabs = {}; for (let i = 0; i < 40; i++) { const t = document.getElementById(tc.id + '_T' + i + 'T') || document.getElementById(tc.id + '_AT' + i); if (t) { const n = txt(t) || t.textContent.trim(); if (n) tabs[n.replace(/\s+/g, ' ')] = i; } }
    const ctr = (() => {
      const hdr = $('[id*="CtrlAppStudContract1"][id*="DXHeadersRow0"]'); const cols = {};
      if (hdr) Array.from(hdr.cells).forEach((c, i) => { const t = txt(c); if (t && !(t in cols)) cols[t] = i; });
      return $$('tr[id*="CtrlAppStudContract1"][id*="DXDataRow"]').map(tr => { const g = (n) => cols[n] !== undefined ? txt(tr.cells[cols[n]]) : '';
        return { no: g('Contract No.'), appr: g('Approval Status'), signed: g('Signed Date'), void: /^y/i.test(g('Void?')) }; });
    })();
    const docs = $$('tr[id*="GVResultAppFolder_DXDataRow"]').map(tr => ({ subject: txt(tr.cells[3]), category: txt(tr.cells[4]), linkId: (tr.querySelector('a[id$="LinkButton1"]') || {}).id || '' }));
    const tpl = selText(T('cboConfLetterDocTemplate')());
    return {
      tcId: tc.id, tabs, appId: val(need['App ID']), name: val(need['Full Name']), appr: selText(need['Approval Status']), conf: val(need['Confirmation Status']),
      status: selText(need['Application Status']), intake: txt(T('lblIntakeID')()), appDate: val(A('ASPxDateEdAppDate_I')()),
      loo: val(T('txtConfLetterRefNo')()), replyDue: val(T('ASPxDateEdOfferReplyDueDate_I')()), issue: val(T('ASPxDateEdConfLetterDate_I')()), template: tpl,
      cond: !!(T('chkIsCondOffer')() || {}).checked, condText: val(T('txtOfferCond')()), mode: selText(T('cboAppFrmRecMode')()),
      parent: selText(A('cboPURID')()), email: val(A('txtEMail')()), mobile: val(A('txtMobile')()), heard: selText(A('cboMktgMedia')()),
      agent: val(A('txtAffURID')()), sales: selText(A('cboSalesBy')()), contracts: ctr, docs,
      off: PROXIED.map(f => { const t = f(); return !t ? 'x' : (isOff(t) ? '1' : '0'); }).join('') };
  }
  function currentStep(m) {
    const a = m.appr.toLowerCase(), c = m.conf.toLowerCase(), s = m.status.toLowerCase();
    if (/^(all )?enrolled$/.test(s)) return { id: 'enrol', allDone: true };
    const stop = /cancel/.test(s) ? 'Cancelled' : (/reject/.test(s) ? 'Rejected' : null); // closed by App Status
    const step = currentByApproval(a, c, m);
    return stop ? { id: step.id, bad: true, badLabel: stop } : step;
  }
  function currentByApproval(a, c, m) {
    if (a === 'pending submission') return { id: 'received' };
    if (a.includes('reject')) return { id: 'decide', bad: true };
    if (a === 'pending approval') return { id: 'decide' };
    if (c.includes('reject')) return { id: 'answer', bad: true };
    if (c === 'confirmed') return { id: m.contracts.some(k => /^approved$/i.test(k.appr) && !k.void) ? 'enrol' : 'contract' };
    if (a === 'approved') return { id: m.loo ? 'answer' : 'letter' };
    return { id: 'received', bad: true, badLabel: 'Status not recognised' };
  }
  let shownStep = null, lastCurrent = null;
  function openTab(m, name) {
    const i = m.tabs[name]; if (i === undefined) return;
    const li = document.getElementById(m.tcId + '_T' + i), a = document.getElementById(m.tcId + '_T' + i + 'T');
    if (li && a && getComputedStyle(li).display !== 'none') a.click();
    const tc = document.getElementById(m.tcId); if (tc && tc.scrollIntoView) tc.scrollIntoView({ block: 'start' });
  }
  const fact = (k, v) => h('div', { class: 'iris-fact' }, h('span', { class: 'iris-k' }, k), h('span', { class: 'iris-v' }, v || 'Not set'));

  function card(m, step, cur) {
    const tabLink = (name) => m.tabs[name] !== undefined ? link('Open ' + name + ' tab', () => openTab(m, name)) : null;
    const c = h('div', { class: 'iris-card', role: 'region', 'aria-label': 'Step: ' + PATH.find(p => p.id === step).label });
    const row = (...k) => h('div', { class: 'iris-row' }, ...k);
    if (step === 'received') c.append(h('h2', {}, 'Application received'), h('p', {}, 'The form is in AIMS. Send it for approval when it is complete.'),
      h('div', { class: 'iris-facts' }, fact('Came in by', m.mode), fact('App date', niceDate(m.appDate))),
      row(proxy(A('BnSubmitApproval'), 'Submit for Approval', { primary: true }), proxy(A('BnPrintAppForm'), 'Print Application Form'), proxy(A('BtnOnlineApp'), 'Online Application Form')));
    if (step === 'decide') {
      c.append(h('h2', {}, 'Decide on this application'), h('p', {}, cur.bad && cur.id === 'decide' ? 'AIMS shows this application as ' + (cur.badLabel || 'rejected').toLowerCase() + '.' : 'Read the documents, set any conditional offer, then approve or reject.'));
      const docs = h('ul', { class: 'iris-docs' }); m.docs.forEach(d => docs.append(h('li', {}, h('span', {}, h('strong', {}, d.subject || 'Document'), ' ', d.category && d.category !== d.subject ? h('span', { class: 'iris-muted' }, d.category) : null),
        h('button', { type: 'button', class: 'iris-link', 'aria-label': 'Open ' + (d.subject || 'document'), onclick: () => { const a = document.getElementById(d.linkId); if (a) a.click(); } }, 'Open'))));
      c.append(h('h3', {}, 'Documents in the folder (' + m.docs.length + ')'), m.docs.length ? docs : h('p', { class: 'iris-muted' }, 'The folder is empty.'),
        h('p', { class: 'iris-muted' }, 'AIMS keeps a plain folder, not a checklist.'),
        h('div', { class: 'iris-facts' }, fact('Conditional offer', m.cond ? 'Yes' : 'No'), m.cond ? fact('Conditions', m.condText) : null),
        row(proxy(A('BnApproveApp'), 'Approve Application', { primary: true }), proxy(A('BnRejectApp'), 'Reject Application'), tabLink('General')));
    }
    if (step === 'letter') c.append(h('h2', {}, 'Letter of offer'), h('p', {}, 'Get a reference number, set the reply due date and template in the Letter tab, save and print, then e-mail the family.'),
      h('div', { class: 'iris-facts' }, fact('Reference', m.loo), fact('Reply due', niceDate(m.replyDue)), fact('Issue date', niceDate(m.issue)), fact('Template', m.template)),
      row(proxy(T('BnGetLOONo'), 'Get Reference No.', { primary: !m.loo }), proxy(T('BnSavePrintConfLetter'), 'Save and Print'), proxy(T('BnEMailConfLetter'), 'Send Notification E-Mail'), tabLink('Letter')));
    if (step === 'answer') c.append(h('h2', {}, 'Family’s answer'), h('p', {}, 'Record the family’s reply. The reply due date on the letter is the deadline.'),
      h('div', { class: 'iris-facts' }, fact('Confirmation status', m.conf), fact('Reply due', niceDate(m.replyDue))),
      row(proxy(A('BnConfirmOK'), 'Student Accept Offer', { primary: true }), proxy(A('BnConfirmReject'), 'Student Reject Offer')));
    if (step === 'contract') {
      c.append(h('h2', {}, 'Student contract'), h('p', {}, 'Create the contract, have it approved, and record the signed date. For many at once, use Batch Generation in AIMS.'));
      if (m.contracts.length) { const t = h('tbody'); m.contracts.forEach(k => t.append(h('tr', {}, h('td', {}, k.no), h('td', {}, k.appr), h('td', {}, k.signed ? niceDate(k.signed) : 'Not signed'), h('td', {}, k.void ? 'Void' : '')))); c.append(h('table', { class: 'iris-table' }, h('thead', {}, h('tr', {}, h('th', {}, 'Contract no.'), h('th', {}, 'Approval'), h('th', {}, 'Signed'), h('th', {}, 'Void'))), t)); }
      else c.append(h('p', { class: 'iris-muted' }, 'No contract yet.'));
      c.append(row(proxy(T('CtrlAppStudContract1_lBnNewStudContractTop'), 'New contract', { primary: !m.contracts.length }), tabLink('Student Contract')));
    }
    if (step === 'fees') c.append(h('h2', {}, 'Fees'), h('p', {}, 'Payables and payment records are read here; they are raised and paid in finance.'), row(tabLink('Payables'), tabLink('Payment Records')));
    if (step === 'enrol') c.append(h('h2', {}, 'Enrol'), h('p', {}, cur.allDone ? 'This application is enrolled. Finish set-up on the enrolment: student ID, Student’s Pass, orientation, subjects and class.' : 'Convert the accepted application to an enrolment, then finish set-up on the enrolment.'),
      row(proxy(A('BnConvertEnrolT'), 'Convert to Enrolment', { primary: true })));
    return c;
  }
  function buildApp(m) {
    const cur = currentStep(m); const ci = PATH.findIndex(p => p.id === cur.id);
    if (!shownStep || cur.id !== lastCurrent) shownStep = cur.id;
    lastCurrent = cur.id;
    const panel = h('section', { class: 'iris-panel', id: 'iris-app-panel', 'aria-label': 'Application ' + m.appId });
    const draw = () => {
      panel.replaceChildren();
      panel.append(h('h1', {}, m.name || m.appId), h('div', { class: 'iris-meta' }, h('span', {}, m.appId), m.intake ? h('span', {}, '· ' + m.intake) : null,
        h('span', { class: 'iris-badge' }, m.appr || 'No approval status'), m.cond ? h('span', { class: 'iris-badge iris-orange' }, 'Conditional') : null));
      const ol = h('ol');
      PATH.forEach((p, i) => {
        const done = cur.allDone || i < ci; const now = !cur.allDone && i === ci;
        const state = done ? 'Done' : now ? (cur.bad ? (cur.badLabel || 'Rejected') : 'Now') : 'Not yet';
        ol.append(h('li', {}, h('button', { type: 'button', class: 'iris-step' + (done ? ' iris-done' : '') + (now ? ' iris-now' : '') + (now && cur.bad ? ' iris-bad' : ''),
          'aria-current': p.id === shownStep ? 'step' : null, onclick: () => { shownStep = p.id; draw(); const b = $('.iris-step[aria-current=step]', panel); if (b) b.focus(); } },
        h('span', { class: 'iris-sname' }, (done ? '✓ ' : (i + 1) + '. ') + p.label), h('span', { class: 'iris-sstate' }, state))));
      });
      panel.append(h('nav', { class: 'iris-path', 'aria-label': 'Application steps' }, ol));
      const side = h('div', { class: 'iris-card' }, h('h3', { style: 'margin-top:0' }, 'Contact'),
        h('div', { class: 'iris-facts' }, fact('Parent on this application', m.parent), fact('E-mail', m.email), fact('Mobile', m.mobile)),
        h('h3', {}, 'Where they came from'), h('div', { class: 'iris-facts' }, fact('How they heard', m.heard), fact('Agent', m.agent), fact('Sales consultant', m.sales)),
        m.tabs['App Details'] !== undefined ? h('div', { class: 'iris-row' }, link('Other applications: open App Details tab', () => openTab(m, 'App Details'))) : null);
      panel.append(h('div', { class: 'iris-grid' }, card(m, shownStep, cur), side));
      panel.append(h('h2', { class: 'iris-else' }, 'Everything else on this record'), h('p', { class: 'iris-muted' }, 'All of AIMS’s fields and tabs, below. Save, Cancel, Clear, Back and Refresh are at the top.'));
    };
    draw();
    return panel;
  }

  // ---------- build, and rebuild after AIMS's partial updates ----------
  let lastSig = null, panelEl = null, hideEl = null;
  function render() {
    const m = PAGE === 'list' ? readList() : readApp();
    if (m.missing) { warn(m.missing); dropPanel(); return; }
    const sig = JSON.stringify(m);
    const attached = panelEl && panelEl.isConnected;
    if (attached && sig === lastSig) return;
    if (sig !== lastSig && PAGE === 'list') listSel = null;
    lastSig = sig;
    {
      $$('#iris-list-panel,#iris-app-panel,.iris-slot').forEach(e => e.remove()); // never two panels
      if (PAGE === 'list') {
        const host = $('td.legacy-grid-mobile-host') || $('table[id$="_CtrlAppSearch1_GVResult"]').parentElement;
        panelEl = buildList(m); host.insertBefore(panelEl, host.firstChild);
      } else {
        // a new table row right after AIMS's Save/Cancel/Clear/Back/Refresh row; AIMS's own rows stay where they are
        const save = A('BnSaveT')(); const tr = save.closest('tr'); panelEl = buildApp(m);
        if (tr && tr.parentElement) { const slot = h('tr', { class: 'iris-slot' }, h('td', { colspan: '20' }, panelEl)); tr.after(slot); }
        else save.parentElement.insertBefore(panelEl, save.nextSibling);
      }
      if (!hideEl || !hideEl.isConnected) {
        // the row that held only the workflow buttons collapses too (it sits after the panel's own row)
        hideEl = h('style', { id: 'iris-hide', text: PAGE === 'list' ? LIST_HIDE : HIDE_IDS.map(s => '[id$="_CtrlAppACA1_' + s + '"]').join(',') + ',tr.iris-slot ~ tr:has([id$="_CtrlAppACA1_BnSubmitApproval"]):not(:has(input[type=text],select,textarea,[id$="_CtrlAppACA1_BnSaveT"])){display:none!important}' });
        document.head.append(hideEl);
      }
    }
  }
  function dropPanel() { $$('#iris-list-panel,#iris-app-panel,.iris-slot').forEach(e => e.remove()); if (hideEl) hideEl.remove(); panelEl = hideEl = null; }
  // Any failure falls back to AIMS as AIMS drew it.
  function safeRender() { try { render(); } catch (err) { warn('a part the panel needs: ' + (err && err.message)); dropPanel(); } }
  let timer = null;
  const form = document.forms[0] || document.body;
  new MutationObserver((muts) => {
    if (muts.every(mu => mu.target.closest && mu.target.closest('.iris-panel,.iris-armed-note'))) return;
    clearTimeout(timer); timer = setTimeout(safeRender, 120);
  }).observe(form, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });
  // Rebuilds follow AIMS's own updates (postbacks, a control switched on), not typing: the path shows what AIMS shows.
  safeRender();
})();
