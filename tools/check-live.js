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
let tagged;
try { tagged = execFileSync('git', ['show', tag + ':' + LIVE], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] }); }
catch (e) { console.error('check-live: FAIL no tag ' + tag + ' for the live file: it was changed without tools/promote.js'); process.exit(1); }
if (!Buffer.from(tagged).equals(text)) { console.error('check-live: FAIL ' + LIVE + ' differs from ' + tag + ': it was changed without tools/promote.js'); process.exit(1); }
console.log('check-live: OK ' + LIVE + ' is ' + tag);
