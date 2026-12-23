#!/usr/bin/env node
// D104: give live AIMS what the test site has been running. Copies the beta body (iss-aims-restyle.user.js) under the live header
// into iss-aims-restyle.live.user.js, adds a line to RELEASES.md, commits and tags live-v<version>. Runs only on Liang's card,
// which names the date the beta was checked on the test site. It never pushes: push main and the tag afterwards.
// Usage: node tools/promote.js --checked YYYY-MM-DD --webapp <N> [--from-tag live-vX.Y.Z] [--dry-run]
//   --checked   the date the beta was checked on the test site (Liang's card)
//   --webapp    the Apps Script web app version it was checked with (Deploy > Manage deployments), so a rollback moves both;
//               'none' while the live entry has generate: false (the live install never calls the web app)
//   --from-tag  roll back: re-release the live body of an earlier tag as the next patch version
'use strict';
const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const BETA = 'iss-aims-restyle.user.js', LIVE = 'iss-aims-restyle.live.user.js', LOG = 'RELEASES.md';
const RAW = 'https://raw.githubusercontent.com/liangyinh-iss/iss-aims-userscript/main/' + LIVE;
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const fail = (why) => { console.error('promote: ' + why + '. Nothing changed.'); process.exit(1); };

const args = process.argv.slice(2); const opt = {};
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--dry-run') opt.dry = true;
  else if (a === '--checked' || a === '--webapp' || a === '--from-tag') { opt[a.slice(2)] = args[i + 1]; i++; }
  else fail('unknown argument ' + a);
}
// the check date: a real calendar date, not after today (Singapore, where Liang checks)
const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(opt.checked || '');
if (!m) fail('--checked YYYY-MM-DD is needed: the date the beta was checked on the test site');
const cd = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
if (cd.getUTCFullYear() !== +m[1] || cd.getUTCMonth() !== +m[2] - 1 || cd.getUTCDate() !== +m[3]) fail('--checked ' + opt.checked + ' is not a real date');
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Singapore' }).format(new Date());
if (opt.checked > today) fail('--checked ' + opt.checked + ' is in the future');
if (!/^[1-9]\d*$/.test(opt.webapp || '') && opt.webapp !== 'none') fail('--webapp <N> is needed: the web app version number it was checked with (or none while Generate is off on live)');

const split = (text, name) => { const i = text.indexOf('// ==/UserScript==\n'); if (i < 0 || !text.startsWith('// ==UserScript==')) fail(name + ' has no userscript header'); return { head: text.slice(0, i), body: text.slice(i + '// ==/UserScript==\n'.length) }; };
const verOf = (head) => { const v = /^\/\/ @version\s+(\d+)\.(\d+)\.(\d+)\s*$/m.exec(head); return v ? [+v[1], +v[2], +v[3]] : null; };
// D122: the live header takes @run-at from the file the body comes from (beta, or the tagged live file on a rollback), so a body
// written for document-start never runs at document-end and an older body never runs before the page exists
const runAtOf = (head) => { const r = /^\/\/ @run-at\s+(\S+)\s*$/m.exec(head); if (!r) return 'document-end'; if (!/^document-(start|end)$/.test(r[1])) fail('unexpected @run-at ' + r[1]); return r[1]; };
// D160: libraries the body needs (@require) go live with it, from the same file; only this repo's own raw files are allowed.
// The beta reads them from main; the live header names the commit that last changed them, so live never gets a library that wasn't promoted, and a rollback gets its own
const REQ = 'https://raw.githubusercontent.com/liangyinh-iss/iss-aims-userscript/';
const requiresOf = (head) => [...head.matchAll(/^\/\/ @require\s+(\S+)\s*$/gm)].map(x => {
  const r = /^(main|[0-9a-f]{40})\/([\w./-]+)$/.exec(x[1].startsWith(REQ) ? x[1].slice(REQ.length) : ''); if (!r) fail('unexpected @require ' + x[1]);
  const sha = r[1] === 'main' ? git('log', '-1', '--format=%H', '--', r[2]) : r[1]; if (!sha) fail('@require names a file that is not committed: ' + r[2]);
  return REQ + sha + '/' + r[2];
});
const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

if (git('status', '--porcelain')) fail('the working tree has uncommitted changes; commit or stash them first');
const livePath = path.join(ROOT, LIVE);
const cur = fs.existsSync(livePath) ? verOf(split(fs.readFileSync(livePath, 'utf8'), LIVE).head) : null;

let body, ver, source, runAt, noframes, requires;
if (opt['from-tag']) {
  const tag = opt['from-tag'];
  if (!/^live-v\d+\.\d+\.\d+$/.test(tag)) fail('--from-tag must name a live-vX.Y.Z tag');
  let old; try { old = git('show', tag + ':' + LIVE) + '\n'; } catch (e) { fail('tag ' + tag + ' has no ' + LIVE); }
  const o = split(old, tag); body = o.body; runAt = runAtOf(o.head); requires = requiresOf(o.head); noframes = /^\/\/ @noframes\s*$/m.test(o.head);
  if (!cur) fail('there is no live release to roll back from');
  ver = [cur[0], cur[1], cur[2] + 1]; source = 'rollback to ' + tag;
} else {
  const beta = split(fs.readFileSync(path.join(ROOT, BETA), 'utf8'), BETA);
  ver = verOf(beta.head); if (!ver) fail(BETA + ' has no @version x.y.z');
  body = beta.body; runAt = runAtOf(beta.head); requires = requiresOf(beta.head); noframes = /^\/\/ @noframes\s*$/m.test(beta.head); source = 'beta ' + ver.join('.') + ' at ' + git('rev-parse', '--short', 'HEAD');
}
// the live host: the one HOSTS entry in the body whose site is 'live'
const hosts = /const HOSTS = \{([\s\S]*?)\};/.exec(body);
if (!hosts) fail('the body has no HOSTS table');
const lives = [...hosts[1].matchAll(/'([a-z0-9.-]+)'\s*:\s*\{[^}]*site:\s*'live'/g)].map(x => x[1]);
if (lives.length !== 1) fail(lives.length ? 'the HOSTS table has more than one live host' : 'the HOSTS table has no live host yet (add it with site: \'live\' in the beta first)');
const host = lives[0];
// --webapp none: only while the live entry has Generate off, so the live install never calls the web app
if (opt.webapp === 'none' && !new RegExp("'" + host.replace(/\./g, '\\.') + "'\\s*:\\s*\\{[^}]*generate:\\s*false").test(hosts[1])) fail('--webapp none is only for a live host with generate: false');
if (cur && cmp(ver, cur) <= 0) fail('live is already ' + cur.join('.') + '; the new version ' + ver.join('.') + ' must be higher (bump the beta @version)');
const V = ver.join('.'), TAG = 'live-v' + V;
let tagExists = true; try { git('rev-parse', '-q', '--verify', 'refs/tags/' + TAG); } catch (e) { tagExists = false; }
if (tagExists) fail('tag ' + TAG + ' already exists');

const head = [
  '// ==UserScript==',
  '// @name         ISS AIMS restyle (live)',
  '// @namespace    iss-iris',
  '// @version      ' + V,
  '// @homepageURL  https://github.com/liangyinh-iss/iss-aims-userscript',
  '// @updateURL    ' + RAW,
  '// @downloadURL  ' + RAW,
  '// @description  Shows live AIMS in the ISS Design System, arranged around the next step (decisions D84, D88, D104). Released only by tools/promote.js after the same code ran on the test site.',
  '// @match        https://' + host + '/aimsweb/*',
  '// @match        https://' + host + '/AIMSWEB/*',
  ...requires.map(r => '// @require      ' + r),
  '// @grant        none',
  '// @run-at       ' + runAt,
  ...(noframes ? ['// @noframes'] : []),
  '// ==/UserScript==', ''].join('\n');
const out = head + body;
const line = '- ' + TAG + ', ' + today + ': checked on test ' + opt.checked + ', web app version ' + opt.webapp + ', ' + source + '.';
if (opt.dry) { console.log('promote (dry run): would write ' + LIVE + ' version ' + V + ' for ' + host + ', tag ' + TAG + '\n' + line); process.exit(0); }

const logPath = path.join(ROOT, LOG);
const before = { live: fs.existsSync(livePath) ? fs.readFileSync(livePath) : null, log: fs.existsSync(logPath) ? fs.readFileSync(logPath) : null };
const log = fs.existsSync(logPath) ? fs.readFileSync(logPath, 'utf8') : '# Live releases\n\nOne line per promotion to live AIMS (tools/promote.js, D104). Roll back: `node tools/promote.js --from-tag live-vX.Y.Z ...`, and put the web app back to the version named on that line.\n\n';
fs.writeFileSync(livePath, out);
fs.writeFileSync(logPath, log.replace(/\n*$/, '\n') + line + '\n');
// all or nothing: if the commit or the tag fails, put both files and HEAD back as they were
const headBefore = git('rev-parse', 'HEAD');
try {
  git('add', LIVE, LOG);
  git('commit', '-m', 'Promote ' + TAG + ' to live AIMS (checked on test ' + opt.checked + ', web app version ' + opt.webapp + ')');
  git('tag', '-a', TAG, '-m', TAG + ': checked on test ' + opt.checked + ', web app version ' + opt.webapp + ', ' + source);
} catch (e) {
  console.error(String(e.stderr || e));
  try { git('reset', '-q', '--mixed', headBefore); } catch (x) { /* reported below */ }
  for (const [p, b] of [[livePath, before.live], [logPath, before.log]]) { if (b === null) { try { fs.unlinkSync(p); } catch (x) { /* not there */ } } else fs.writeFileSync(p, b); }
  fail('git commit or tag failed');
}
console.log('promote: ' + LIVE + ' is ' + V + ' for ' + host + ', tagged ' + TAG + '. Push main and the tag: git push origin main ' + TAG);
