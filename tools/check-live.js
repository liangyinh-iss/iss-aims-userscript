#!/usr/bin/env node
// D104: the live file changes only through tools/promote.js. Passes when there is no live file yet, or when the live file is
// exactly the file at its own tag live-v<@version>. Fails when a commit edited it without a promotion (run in every iris-qa gate).
'use strict';
const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..'); const LIVE = 'iss-aims-restyle.live.user.js';
const p = path.join(ROOT, LIVE);
if (!fs.existsSync(p)) { console.log('check-live: no live file yet'); process.exit(0); }
const text = fs.readFileSync(p);
const v = /^\/\/ @version\s+(\d+\.\d+\.\d+)\s*$/m.exec(text.toString('utf8'));
if (!v) { console.error('check-live: FAIL ' + LIVE + ' has no @version'); process.exit(1); }
const tag = 'live-v' + v[1];
// the promotion's own commit: its tag, or (where tags can't be pushed, as from Claude's cloud sessions) the last commit that
// touched the live file, when its subject is the promote script's "Promote live-v<version> to live AIMS"
const git = (...a) => execFileSync('git', a, { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
let tagged, via = tag;
try { tagged = git('show', tag + ':' + LIVE); }
catch (e) {
  let last = ''; try { last = git('log', '-1', '--format=%H %s', '--', LIVE).toString().trim(); } catch (x) { /* no history */ }
  const sp = last.indexOf(' '), sha = last.slice(0, sp), subj = last.slice(sp + 1);
  if (!sha || subj.indexOf('Promote ' + tag + ' to live AIMS') !== 0) { console.error('check-live: FAIL no tag ' + tag + ' and the last change to the live file is not its promotion: it was changed without tools/promote.js'); process.exit(1); }
  tagged = git('show', sha + ':' + LIVE); via = 'promotion commit ' + sha.slice(0, 7);
}
if (!Buffer.from(tagged).equals(text)) { console.error('check-live: FAIL ' + LIVE + ' differs from ' + via + ': it was changed without tools/promote.js'); process.exit(1); }
console.log('check-live: OK ' + LIVE + ' is ' + tag + ' (' + via + ')');
