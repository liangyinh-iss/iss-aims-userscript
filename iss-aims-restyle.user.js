// ==UserScript==
// @name         ISS AIMS restyle (test site)
// @namespace    iss-iris
// @version      1.3.0
// @homepageURL  https://github.com/liangyinh-iss/iss-aims-userscript
// @updateURL    https://raw.githubusercontent.com/liangyinh-iss/iss-aims-userscript/main/iss-aims-restyle.user.js
// @downloadURL  https://raw.githubusercontent.com/liangyinh-iss/iss-aims-userscript/main/iss-aims-restyle.user.js
// @description  Shows the AIMS test site in the ISS Design System, arranged around the next step (decisions D84, D88), with a side menu built from AIMS's own menu. Restyles and rearranges only: every button clicks AIMS's own control.
// @match        https://isstest.aimsapp.com/aimsweb/*
// @match        https://isstest.aimsapp.com/AIMSWEB/*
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
  function warnText(t) { if (warned) return; warned = true; console.warn(t); }
  function warn(missing) { warnText('ISS AIMS restyle: page layout not recognised (missing ' + missing + '), so AIMS is shown as it is.'); }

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
    if (!el || (el.closest && el.closest('.iris-panel,.iris-gen,#iris-nav,#iris-topbar'))) return null;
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
#iris-nav{position:fixed;left:0;top:0;bottom:0;width:248px;box-sizing:border-box;z-index:1000;background:var(--iss-maroon);color:#fff;font-family:var(--iss-font);display:flex;flex-direction:column;padding:16px 12px 12px}
#iris-nav .iris-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;margin:0 -4px;padding:0 4px}
#iris-nav .iris-nav-brand{font-weight:700;font-size:15px;letter-spacing:.02em;margin:0 4px 12px}
#iris-nav input[type=search]{width:100%;box-sizing:border-box;border:0;border-radius:8px;padding:9px 10px;font:500 14px var(--iss-font);color:var(--iss-charcoal);background:#fff}
#iris-nav .iris-find-count{font-size:12px;margin:8px 4px 4px;min-height:0;color:#fff}
#iris-nav ul{list-style:none;margin:0;padding:0}
#iris-nav .iris-groups{margin-top:8px}
#iris-nav .iris-gbtn{width:100%;display:flex;justify-content:space-between;align-items:center;background:none;border:0;color:#fff;font:600 14px var(--iss-font);padding:9px 8px;border-radius:8px;cursor:pointer;text-align:left}
#iris-nav .iris-gbtn:hover{background:var(--iss-maroon-deep)}
#iris-nav .iris-gbtn::after{content:'▸';font-size:11px;opacity:.8}
#iris-nav .iris-gbtn[aria-expanded=true]::after{content:'▾'}
#iris-nav .iris-glinks{margin:0 0 6px 8px;border-left:1px solid rgba(255,255,255,.25);padding-left:6px}
#iris-nav a{display:block;color:#fff!important;text-decoration:none;font:500 13px/1.35 var(--iss-font);padding:6px 8px;border-radius:6px}
#iris-nav a:hover{background:var(--iss-maroon-deep)}
#iris-nav a[aria-current=page]{background:#fff;color:var(--iss-maroon)!important;font-weight:700}
#iris-nav .iris-sub{font-size:12px;font-weight:700;letter-spacing:.04em;opacity:.8;padding:10px 8px 2px}
#iris-nav .iris-sep{height:1px;background:rgba(255,255,255,.2);margin:8px 8px}
#iris-nav .iris-rpath{display:block;font-size:11px;opacity:.75;padding:0 8px 6px}
#iris-nav.iris-filtering .iris-groups{display:none}
#iris-nav .iris-findrow{position:relative;display:flex;gap:6px;align-items:center}
#iris-nav .iris-findrow .iris-pop{left:auto;right:0;min-width:200px}
#iris-set [hidden]{display:none!important}
#iris-nav .iris-findrow input{flex:1 1 auto;min-width:0}
#iris-nav .iris-plus{flex:none;width:36px;height:36px;border:0;border-radius:8px;background:rgba(255,255,255,.18);color:#fff;font:600 20px/1 var(--iss-font);cursor:pointer}
#iris-nav .iris-plus:hover{background:var(--iss-maroon-deep)}
#iris-nav .iris-foot{flex:none;position:relative;border-top:1px solid rgba(255,255,255,.25);margin-top:8px;padding-top:8px}
#iris-nav .iris-footbtn{width:100%;display:flex;align-items:center;gap:10px;background:none;border:0;color:#fff;font:600 14px var(--iss-font);padding:8px;border-radius:8px;cursor:pointer;text-align:left}
#iris-nav .iris-footbtn:hover,#iris-nav .iris-footbtn[aria-expanded=true]{background:var(--iss-maroon-deep)}
#iris-nav .iris-footbtn[aria-current=page]{background:#fff;color:var(--iss-maroon)}
#iris-nav .iris-footbtn .iris-fgrow{flex:1 1 auto;min-width:0;display:flex;flex-direction:column}
#iris-nav .iris-footbtn small{font:500 12px var(--iss-font);opacity:.85;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#iris-nav .iris-avatar{flex:none;width:30px;height:30px;border-radius:50%;background:#fff;color:var(--iss-maroon);display:flex;align-items:center;justify-content:center;font:700 12px var(--iss-font)}
#iris-nav .iris-gear{flex:none;width:30px;text-align:center;font-size:17px}
.iris-pop{position:absolute;z-index:1002;left:0;right:0;background:#fff;color:var(--iss-charcoal);border-radius:10px;box-shadow:0 6px 24px rgba(0,0,0,.28);padding:6px;font-family:var(--iss-font)}
.iris-pop.iris-up{bottom:calc(100% + 6px)}
.iris-pop.iris-down{top:calc(100% + 6px)}
#iris-nav .iris-pop button{display:block;width:100%;text-align:left;background:none;border:0;border-radius:6px;padding:9px 10px;font:500 14px var(--iss-font);color:var(--iss-charcoal);cursor:pointer;min-height:36px}
#iris-nav .iris-pop button:hover,#iris-nav .iris-pop button:focus-visible{background:var(--tint-maroon);outline:none}
#iris-nav .iris-pop hr{border:0;border-top:1px solid var(--border-subtle);margin:4px 2px}
#iris-nav .iris-pop :focus-visible{outline:2px solid var(--iss-maroon)}
#iris-nav .iris-pop .iris-who{padding:6px 10px 8px;font-size:12px;color:var(--text-muted)}
#iris-set[hidden],#iris-scrim[hidden],.iris-pop[hidden]{display:none!important}
#iris-scrim{position:fixed;inset:0 0 0 248px;z-index:1001;background:rgba(0,0,0,.12)}
#iris-set{position:fixed;z-index:1003;left:248px;top:0;bottom:0;width:min(940px,calc(100vw - 248px));box-sizing:border-box;background:#fff;color:var(--iss-charcoal);font-family:var(--iss-font);display:flex;flex-direction:column;box-shadow:6px 0 28px rgba(0,0,0,.2)}
#iris-set .iris-set-head{flex:none;display:flex;gap:12px;align-items:center;padding:16px 20px;border-bottom:1px solid var(--border-subtle)}
#iris-set h2{margin:0;font-size:20px;color:var(--iss-maroon);font-weight:600}
#iris-set .iris-set-head input{flex:1 1 auto;min-width:0;border:1.5px solid var(--border-strong);border-radius:8px;padding:9px 10px;font:500 14px var(--iss-font)}
#iris-set .iris-set-x{flex:none;width:36px;height:36px;border:0;border-radius:8px;background:var(--tint-navy);color:var(--iss-navy);font:600 20px/1 var(--iss-font);cursor:pointer}
#iris-set .iris-set-body{flex:1 1 auto;min-height:0;overflow-y:auto;padding:8px 20px 24px}
#iris-set .iris-cols{columns:3 240px;column-gap:28px}
#iris-set section{break-inside:avoid;margin:12px 0 18px}
#iris-set h3{margin:0;font-size:15px;color:var(--iss-maroon);font-weight:700}
#iris-set section>p{margin:2px 0 6px;font-size:12px;color:var(--text-muted)}
#iris-set ul{list-style:none;margin:0;padding:0}
#iris-set li{padding:0}
#iris-set li a{display:block;padding:5px 8px;margin:0 -8px;border-radius:6px;font:500 14px/1.35 var(--iss-font);color:var(--iss-navy);text-decoration:none}
#iris-set li a:hover{background:var(--tint-maroon)}
#iris-set li small{display:block;margin:-2px 0 4px;font-size:12px;color:var(--text-muted)}
#iris-set .iris-set-none{padding:16px 0;color:var(--text-muted);font-size:14px}
#iris-set :focus-visible{outline:2px solid var(--iss-maroon);outline-offset:1px}
.iris-kicker button{background:none;border:0;padding:0;font:inherit;color:inherit;text-decoration:underline;cursor:pointer}
body.iris-has-account .main-header .user-bar,body.iris-has-account #v4MobileAccountButton,body.iris-has-account #v4MobileAccountPanel{display:none!important}
body.iris-has-plus .main-header .shortcut-menu,body.iris-has-plus #v4MobileQuickButton,body.iris-has-plus #v4MobileQuickPanel{display:none!important}
#iris-nav :focus-visible{outline:2px solid #fff;outline-offset:1px}
#iris-topbar{display:none}
@media (min-width:1100px){body.iris-has-nav{padding-left:264px!important}}
@media (max-width:1099.98px){
 body.iris-has-nav #iris-topbar{display:flex;position:sticky;top:0;z-index:1001;align-items:center;gap:12px;background:var(--iss-maroon);color:#fff;padding:8px 12px;height:52px;box-sizing:border-box;font-family:var(--iss-font)}
 #iris-topbar button{background:#fff;color:var(--iss-maroon);border:0;border-radius:999px;font:700 14px var(--iss-font);padding:8px 16px;min-height:36px;cursor:pointer}
 #iris-topbar .iris-here{font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 #iris-nav{display:none;top:52px;width:min(320px,88vw);box-shadow:4px 0 24px rgba(0,0,0,.25)}
 #iris-set{left:0;right:0;top:52px;width:auto;box-shadow:none}
 #iris-scrim{inset:0}
 #iris-set .iris-set-head{flex-wrap:wrap}
 #iris-set .iris-cols{columns:1}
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
.iris-chip{display:inline-flex;border-radius:999px;padding:4px 10px;font-size:13px;background:var(--tint-navy);color:var(--iss-navy)}
input.iris-aims-pri,button.iris-aims-pri{background:var(--iss-maroon)!important;color:#fff!important;border-color:var(--iss-maroon)!important}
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
.iris-place .iris-btn{min-height:36px;justify-self:end}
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
  const pathOf = (href) => { try { return new URL(href, location.href).pathname.toLowerCase(); } catch (e) { return ''; } };
  const notOurs = (el) => !el.closest('.iris-gen,#iris-nav,#iris-topbar,.iris-panel');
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
  const OTHER_SETTINGS = 'Other settings';
  const SETTING_NOTE = { reload: 'reloads AIMS’s settings when opened' };
  const settingGroupOf = (labels) => { const n = labels.map(x => x.toLowerCase()); const g = SETTING_GROUPS.find(([, , ls]) => ls.some(l => n.includes(l.toLowerCase()))); return g ? g[0] : OTHER_SETTINGS; };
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
    GROUPS.forEach((g, gi) => {
      const its = items.filter(i => i.group === g); if (!its.length) return;
      const open = !!cur && cur.group === g;
      const ul = h('ul', { class: 'iris-glinks', id: 'iris-g' + gi, hidden: open ? null : true });
      let lastSub = null;
      its.forEach(i => {
        const sub = i.subs.length ? i.subs[i.subs.length - 1] : '';
        if (sub !== lastSub && lastSub !== null || (sub && lastSub === null)) ul.append(sub ? h('li', { class: 'iris-sub' }, sub) : h('li', { class: 'iris-sep', 'aria-hidden': 'true' }));
        lastSub = sub;
        ul.append(h('li', {}, h('a', { href: i.href, 'aria-current': i === cur ? 'page' : null }, i.label)));
      });
      const btn = h('button', { type: 'button', class: 'iris-gbtn', 'aria-expanded': String(open), 'aria-controls': ul.id }, g);
      btn.addEventListener('click', () => { const on = btn.getAttribute('aria-expanded') !== 'true'; btn.setAttribute('aria-expanded', String(on)); ul.hidden = !on; });
      groupsUl.append(h('li', {}, btn, ul));
    });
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
      btn.addEventListener('click', () => { const was = menu.hidden; closePops(); if (!was) return; closeSettings(false); menu.hidden = false; const bs = $$('button', menu); if (bs.length > 1) bs[0].focus(); else { menu.tabIndex = -1; menu.focus(); } });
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

    // ---- footer: Settings and the account row, pinned below the groups ----
    const foot = h('div', { class: 'iris-foot' });
    let setBtn = null, setPanel = null, scrim = null;
    function closeSettings(focus) {
      if (!setPanel || setPanel.hidden) return;
      setPanel.hidden = true; scrim.hidden = true;
      if (focus) { const o = opener && opener.isConnected && opener.getClientRects().length ? opener : setBtn; o.focus(); }
    }
    let openSettings = null, opener = null;
    if (settings.length) {
      const onSetting = !!cur && cur.group === 'Settings';
      setBtn = h('button', { type: 'button', class: 'iris-footbtn', id: 'iris-settings-btn', 'aria-haspopup': 'dialog', 'aria-controls': 'iris-set', 'aria-current': onSetting ? 'page' : null },
        h('span', { class: 'iris-gear', 'aria-hidden': 'true' }, '⚙'), h('span', { class: 'iris-fgrow' }, h('span', {}, 'Settings'), h('small', {}, onSetting ? cur.label : pluralPages(settings.length))));
      const sbox = h('input', { type: 'search', id: 'iris-set-find', placeholder: 'Find a setting', 'aria-label': 'Find a setting', autocomplete: 'off', spellcheck: 'false' });
      const x = h('button', { type: 'button', class: 'iris-set-x', 'aria-label': 'Close settings' }, '×');
      const body = h('div', { class: 'iris-set-body' });
      const none = h('p', { class: 'iris-set-none', hidden: true, role: 'status' }, 'No setting matches');
      const secs = [...SETTING_GROUPS.map(([n, why]) => [n, why]), [OTHER_SETTINGS, 'Pages AIMS has that this menu does not name yet']].map(([n, why]) => {
        const its = settings.filter(i => i.sgroup === n); if (!its.length) return null;
        const lis = its.map(i => ({ i, li: h('li', {}, h('a', { href: i.href }, i.label), actsOnOpen(i) ? h('small', {}, SETTING_NOTE.reload) : null) }));
        const head = h('h3', {}, n);
        return { n, head, lis, el: h('section', {}, head, h('p', {}, why), h('ul', {}, lis.map(l => l.li))) };
      }).filter(Boolean);
      body.append(h('div', { class: 'iris-cols' }, secs.map(sc => sc.el)), none);
      const sfilter = () => {
        const q = sbox.value.trim().toLowerCase(); let any = false;
        secs.forEach(sc => { const gm = !!q && sc.n.toLowerCase().includes(q); let on = false;
          sc.lis.forEach(l => { const m = !q || gm || [l.i.label, ...l.i.alt].join(' | ').toLowerCase().includes(q); l.li.hidden = !m; if (m) on = true; });
          sc.el.hidden = !on; if (on) any = true; });
        none.hidden = any;
      };
      sbox.addEventListener('input', sfilter);
      sbox.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return; e.preventDefault(); if (!sbox.value.trim()) return;
        const a = secs.flatMap(sc => sc.lis).filter(l => !l.li.hidden && !actsOnOpen(l.i)).map(l => $('a', l.li))[0]; if (a) location.assign(a.href);
      });
      setPanel = h('div', { id: 'iris-set', role: 'dialog', 'aria-label': 'Settings', hidden: true }, h('div', { class: 'iris-set-head' }, h('h2', {}, 'Settings'), sbox, x), body);
      scrim = h('div', { id: 'iris-scrim', hidden: true });
      x.addEventListener('click', () => closeSettings(true));
      scrim.addEventListener('click', () => closeSettings(false));
      openSettings = (groupName) => {
        opener = document.activeElement; closePops(); setPanel.hidden = false; scrim.hidden = false;
        sbox.value = ''; sfilter(); body.scrollTop = 0; sbox.focus({ preventScroll: true });
        const sc = groupName && secs.find(z => z.n === groupName); if (sc) body.scrollTop = Math.max(0, body.scrollTop + sc.head.getBoundingClientRect().top - body.getBoundingClientRect().top - 8);
      };
      setBtn.addEventListener('click', () => { if (setPanel.hidden) openSettings(); else closeSettings(true); });
      foot.append(setBtn);
      document.body.append(scrim, setPanel);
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

    const scroll = h('div', { class: 'iris-scroll' }, results, groupsUl);
    nav.append(h('div', { class: 'iris-nav-brand' }, 'AIMS'), findRow, count, scroll);
    if (foot.children.length) nav.append(foot);
    const menuBtn = h('button', { type: 'button', 'aria-expanded': 'false', 'aria-controls': 'iris-nav' }, 'Menu');
    menuBtn.addEventListener('click', () => { const on = document.body.classList.toggle('iris-nav-open'); menuBtn.setAttribute('aria-expanded', String(on)); });
    const top = h('div', { id: 'iris-topbar' }, menuBtn, h('span', { class: 'iris-here' }, cur ? cur.label : ''));
    document.body.prepend(top, nav);
    document.body.classList.add('iris-has-nav');
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const op = pops.find(p => !p.menu.hidden);
        if (op) { e.preventDefault(); op.close(true); } else if (setPanel && !setPanel.hidden) { e.preventDefault(); closeSettings(true); }
        return;
      }
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      if (getComputedStyle(nav).display === 'none') { document.body.classList.add('iris-nav-open'); menuBtn.setAttribute('aria-expanded', 'true'); }
      box.focus();
    });
    document.addEventListener('click', (e) => {
      const t = e.target; if (!t || !t.closest) return;
      pops.forEach(p => { if (!p.menu.hidden && !p.menu.contains(t) && !p.btn.contains(t)) p.close(false); });
      if (setPanel && !setPanel.hidden && nav.contains(t) && !(setBtn && setBtn.contains(t))) closeSettings(false);
    });
    return { items, cur, openSettings };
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
    if (/\/frm(cust|applicant)profile\.aspx$/.test(PATHNAME) && STRID) return 'family';
    if (/\/frmintakesearch\.aspx$/.test(PATHNAME) && titleTd()) return 'intake';
    if (/\/contract\/v13\/frm(studcontractapprmgt|batchgenstudcontract|batchprtstudcontract)\.aspx$/.test(PATHNAME) && titleTd() && !tabs) return 'find';
    if (/frmenrolaca\.aspx$/.test(PATHNAME) && STRID && tabs && $('[id$="_CtrlEnrolACA1_txtFullname"]')) return 'enrolRecord';
    if (tabs && saveButtons().length) return 'record';
    if (titleTd() && $('.dxgvControl') && !tabs && !$('[id$="ReportViewer1"]')) return 'find';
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
    if (hdr) Array.from(hdr.cells).forEach((c, i) => { const t = txt(c) || c.textContent.replace(/\s+/g, ' ').trim(); if (!t) return;
      [t, t.replace(/([./])\s+/g, '$1')].forEach(k => { if (!(k in cols)) cols[k] = i; }); });
    return cols;
  }
  function fieldByLabel(name) {
    const td = $$('td.clsFormLabelTD').find(t => notOurs(t) && txt(t).replace(/[*:]/g, '').trim().toLowerCase() === name.toLowerCase());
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
    const rows = $$('tr').filter(tr => notOurs(tr) && tr.querySelector(':scope > td.clsFormLabelTD') && !tr.closest('.dxgvControl') && tr.closest('table') !== titleTable
      && (!grid || (tr.compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_FOLLOWING)));
    const searchRow = rows.find(tr => txt(tr.querySelector(':scope > td.clsFormLabelTD')).replace(/[*:]/g, '').trim() === 'Search') || null;
    const filters = searchRow ? rows.filter(tr => tr !== searchRow) : [];
    const chips = [];
    filters.forEach(tr => { const l = tr.querySelector(':scope > td.clsFormLabelTD'); const label = txt(l).replace(/[*:]+$/, '').trim();
      $$('select,input[type=text],input:not([type]),textarea', tr).forEach(f => {
        const v = f.tagName === 'SELECT' ? ((f.options[f.selectedIndex] || {}).text || '').trim() : String(f.value || '').trim();
        if (v && !/^(all|--\s*select\s*--)$/i.test(v)) chips.push(label + ': ' + v);
      }); });
    const twins = newCtl ? ctls.filter(e => ctlLabel(e).trim() === ctlLabel(newCtl).trim()) : [];
    const summary = PAGE === 'contractApproval' ? contractSummary() : null;
    return { summary, title: txt(td), newId: newCtl ? newCtl.id : '', newLabel: newCtl ? ctlLabel(newCtl).trim() : '', hasSearch: !!searchRow, filters: filters.length, chips,
      _td: td, _new: twins, _search: searchRow, _filters: filters };
  }
  function applyFind(m) {
    hideTitle(m._td);
    m._new.forEach(e => e.classList.add('iris-hide'));
    m._filters.forEach(tr => {
      if (!tr.querySelector('input[type=submit],input[type=button],input[type=image],button')) { tr.classList.add('iris-fold'); return; }
      // a row that also holds Search or Clear keeps those buttons; only its label and fields fold
      $$('td.clsFormLabelTD', tr).forEach(l => l.classList.add('iris-fold'));
      $$('select,input[type=text],input:not([type]),textarea,input[type=checkbox],input[type=radio]', tr).forEach(f => f.classList.add('iris-fold'));
    });
  }
  function buildFind(m) {
    const find = () => (m.newId ? document.getElementById(m.newId) : null);
    const els = [headBlock(m.title, m.newId ? proxy(find, m.newLabel || 'New', { primary: true }) : null)];
    m._td.closest('table').before(els[0]);
    if (m._search && m.filters) {
      const on = document.body.classList.contains('iris-more');
      const bar = h('div', { class: 'iris-gen iris-filterbar' },
        h('button', { type: 'button', class: 'iris-btn iris-sec', 'aria-expanded': String(on), onclick: (e) => { const x = document.body.classList.toggle('iris-more'); e.currentTarget.setAttribute('aria-expanded', String(x)); chipsEl.hidden = x;
          if (!x) { const f = readFind(); chipsEl.replaceChildren(...(f.chips || []).map(c => h('span', { class: 'iris-chip' }, c))); } } }, 'More filters'));
      const chipsEl = h('span', { class: 'iris-filterbar', style: 'margin:0', hidden: on ? true : null }, m.chips.map(c => h('span', { class: 'iris-chip' }, c)));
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

  // ---------- home (B16) ----------
  function readHome() { return MENU ? { groups: GROUPS.filter(g => g !== 'Home' && g !== 'Other' && MENU.items.some(i => i.group === g)) } : { missing: 'the menu' }; }
  function buildHome(m) {
    const cards = h('div', { class: 'iris-cards' }, m.groups.map(g => { const its = MENU.items.filter(i => i.group === g); const first = its.find(i => !actsOnOpen(i)) || its[0];
      return h('a', { href: first.href }, h('strong', {}, g), h('span', { class: 'iris-muted' }, its.length + (its.length === 1 ? ' page' : ' pages'))); }));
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
            h('td', {}, link(r.name || r.id, open(r)), h('div', { class: 'iris-muted' }, r.id)),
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
    return { tcId: tc.id, tabs: readTabs(tc), name: val(name), enrolId: val(EA('txtEnrolID')()) || decodeURIComponent(STRID), intake: fieldByLabel('Intake ID'),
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
      if (timer) { reset(); const t = find(); if (t && !isOff(t)) t.click(); return; }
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
    return L;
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
    return m;
  }
  function placeCard(p, gid) {
    const nolimit = !p.max; const enrol = p.enrol || 0;
    const left = nolimit ? null : (p.avail !== null && !isNaN(p.avail) ? p.avail : p.max - enrol);
    const full = !nolimit && left <= 0;
    return h('li', { class: 'iris-place' },
      h('div', { class: 'iris-place-top' }, h('strong', {}, p.id), full ? h('span', { class: 'iris-state iris-full' }, 'Full') : null),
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

  // ---------- layout render, rebuilt after AIMS's partial updates ----------
  const LAYOUTS = {
    find: [readFind, applyFind, buildFind], report: [readReport, applyReport, buildReport], record: [readRecord, applyRecord, buildRecord],
    home: [readHome, null, buildHome], family: [readFamily, applyFamily, buildFamily], intake: [readIntake, applyFind, buildIntake], enrolList: [readEnrolList, applyEnrolList, buildEnrolList], enrolRecord: [readEnrolRecord, applyEnrolRecord, buildEnrolRecord] };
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
      panel.append(siblingTabs() || '', h('h1', {}, m.name || m.appId), h('div', { class: 'iris-meta' }, h('span', {}, m.appId), m.intake ? h('span', {}, '· ' + m.intake) : null,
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
    if (KIND !== 'r1') { renderLayout(KIND); return; }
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
  function safeRender() { try { render(); } catch (err) { warn('a part the panel needs: ' + (err && err.message)); if (KIND === 'r1') dropPanel(); else dropLayout(); } }
  // ---------- start ----------
  try { MENU = buildMenu(); } catch (err) { MENU = null; $$('#iris-nav,#iris-topbar,#iris-set,#iris-scrim').forEach(e => e.remove()); document.body.classList.remove('iris-has-nav', 'iris-has-account', 'iris-has-plus'); warnText('ISS AIMS restyle: could not build the side menu (' + (err && err.message) + '), so AIMS’s own menu is shown.'); }
  const KIND = PAGE === 'list' || PAGE === 'app' ? 'r1' : detectKind();
  if (KIND === 'none') { if (MENU) warnText('ISS AIMS restyle: no layout for this page, so it has the menu and colours only.'); return; }
  let timer = null;
  const form = document.forms[0] || document.body;
  new MutationObserver((muts) => {
    if (muts.every(mu => mu.target.closest && mu.target.closest('.iris-panel,.iris-gen,.iris-armed-note'))) return;
    clearTimeout(timer); timer = setTimeout(safeRender, 120);
  }).observe(form, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });
  // Rebuilds follow AIMS's own updates (postbacks, a control switched on), not typing: the path shows what AIMS shows.
  safeRender();
})();
