// Stream Companion smoke tests — no dependencies, `node tests/test.js`.
// Static checks over the staged files: version stamps, follower-count
// spots, clip-library shape, and every audit fix from the Dec 6 refresh.
// (Live-render checks — serve + open in a browser — are manual; see README.)
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const VERSION = '2.2.0';
let pass = 0, fail = 0;
function check(name, ok, detail) {
  if (ok) { pass++; console.log('  ok  ' + name); }
  else { fail++; console.log('  FAIL  ' + name + (detail ? ' — ' + detail : '')); }
}
function read(f) { return fs.readFileSync(path.join(ROOT, f), 'utf8'); }
function json(f) { return JSON.parse(read(f)); }

console.log('Stream Companion smoke tests (v' + VERSION + ')');

// ---- F1: version stamps unified on v2.2.0 ----
const html = read('index.html');
const sw = read('sw.js');
const pkg = json('package.json');
check('F1 header version is v2.2.0', html.includes('<span class="ver">v2.2.0</span>'));
check('F1 footer version is v2.2.0', html.includes('Stream Companion v2.2.0'));
check('F1 sw.js CACHE is stream-companion-v2.2.0', sw.includes("CACHE = 'stream-companion-v2.2.0'"));
check('F1 sw.js comment is v2.2.0', sw.includes('service worker — v2.2.0'));
check('F1 package.json version is 2.2.0', pkg.version === VERSION);
check('F1 no stale v2.0.0/v2.1.0 stamps remain', !/v2\.[01]\.0/.test(html) && !/v2\.[01]\.0/.test(sw),
  'stale stamp found in index.html or sw.js');

// ---- F2: follower count 62 (never 60, never 64) ----
check('F2 no "real 60 followers" anywhere', !/real 60 followers/.test(html) && !/verified 60/.test(read('app.js')));
check('F2 dashboard warn card says real 62 followers', html.includes('it contradicts your real 62 followers.'));
check('F2 growth card says real 62 followers', html.includes('it contradicts your real 62 followers and confuses'));
check('F2 app.js affiliate default is 62', /followers: 62/.test(read('app.js')) && /verified 62/.test(read('app.js')));
check('F2 session goal inputs default to 62', (html.match(/value="62"/g) || []).length >= 2);
check('F2 no "64 followers" anywhere (stale local-build number)',
  !/64 followers/.test(html) && !/64 followers/.test(read('app.js')) && !/followers: 64/.test(read('app.js')));
check('F2 twitch-stats.json says 62 followers, offline', json('twitch-stats.json').followers === 62 && json('twitch-stats.json').is_live === false);

// ---- F3: DONE TikTok to-do item removed ----
check('F3 TikTok header-link to-do removed', !/Add TikTok to your header Social Links/.test(html));
check('F3 header still links TikTok (so the item really is done)', html.includes('tiktok.com/@burry2006'));

// ---- F4: clip library actually rendered ----
const clips = json('clips.json');
check('F4 clips.json parses, 11 clips', Array.isArray(clips.clips) && clips.clips.length === 11,
  'got ' + (clips.clips && clips.clips.length));
check('F4 every clip has title/caption/vod_id/stream_ts/duration',
  clips.clips.every(c => c.title && c.caption && c.vod_id && c.stream_ts && c.duration != null));
check('F4 clips.json version field is 2.2.0 (clip-data namespace)', clips.version === '2.2.0');
check('F4 index.html has the finished-clip list', html.includes('id="finishedClipList"'));
const feat = read('features.js');
check('F4 features.js fetches clips.json with no-store', /fetch\('clips\.json', \{ cache: 'no-store' \}\)/.test(feat));
check('F4 features.js links each clip to its VOD timestamp', feat.includes('twitch.tv/videos/') && feat.includes('?t='));
check('F4 sw.js never caches clips.json', sw.includes("indexOf('clips.json')"));

// ---- F5: publish rows wrap on phones ----
const css = read('styles.css');
check('F5 .row has flex-wrap: wrap', /\.row\{[^}]*flex-wrap:\s*wrap/.test(css));
check('F5 html/body overflow-x clip (belt-and-braces)', /overflow-x:\s*clip/.test(css));

// ---- F6: .mini publish-log buttons styled ----
check('F6 .mini rule exists (red text, pill border)', /\.mini\{[^}]*color:#ff7a7a/.test(css) && /\.mini\{[^}]*border-radius:999px/.test(css));

// ---- F7: stream log escapes user input ----
const app = read('app.js');
check('F7 app.js has an esc() helper', /function esc\(s\)/.test(app));
check('F7 renderLog escapes date/game/title/notes',
  /esc\(e\.date\)/.test(app) && /esc\(e\.game\)/.test(app) && /esc\(e\.title\)/.test(app) && /esc\(e\.notes\)/.test(app));
check('F7 no unescaped e.title/e.notes interpolation left in renderLog',
  !/\+ e\.title \+/.test(app) && !/\+ e\.notes/.test(app));

// ---- F8: reduced-motion support ----
check('F8 CSS reduced-motion media query disables transitions/animations',
  /@media \(prefers-reduced-motion: reduce\)/.test(css) && /transition:none !important/.test(css));
check('F8 JS gates smooth scroll on reduced motion', /prefers-reduced-motion: reduce/.test(feat) && /reduceMotion \? 'auto' : 'smooth'/.test(feat));

// ---- F9: chart labels sized to container ----
check('F9 drawBars sizes canvas from clientWidth x devicePixelRatio',
  /canvas\.clientWidth/.test(feat) && /devicePixelRatio/.test(feat) && /setTransform\(dpr/.test(feat));
check('F9 charts re-render on resize', /addEventListener\('resize'/.test(feat));

// ---- F10: sync history sorted by timestamp ----
const sync = read('sync.js');
check('F10 sync.js sorts history by date before slicing',
  /\.sort\(function \(a, b\) \{ return new Date\(a\.at\) - new Date\(b\.at\); \}\)/.test(sync));
const hist = json('twitch-stats.json').history;
const sorted = hist.slice().sort((a, b) => new Date(a.at) - new Date(b.at));
check('F10 the UTC-mixed 2026-11-23 entry sorts between 01:00 and 13:00 (not after 01:00 in file order)',
  sorted.findIndex(p => p.at === '2026-11-23T15:53:43+00:00') ===
  sorted.findIndex(p => p.at === '2026-11-23T01:01:18-05:00') + 1);

// ---- F11: README is real ----
const readme = read('README.md');
check('F11 README is non-empty and documents the app', readme.length > 500 && /Twitch sync/.test(readme) && /localStorage/.test(readme) && /v2\.2\.0/.test(readme));

// ---- F12: JS syntax + every cached file exists ----
['app.js', 'features.js', 'sync.js', 'publish.js', 'sw.js'].forEach(f => {
  try { execFileSync('node', ['--check', path.join(ROOT, f)], { stdio: 'pipe' }); check('F12 node --check ' + f, true); }
  catch (e) { check('F12 node --check ' + f, false, String(e.stderr || e.message).split('\n')[0]); }
});
const files = sw.match(/var FILES = \[([\s\S]*?)\];/)[1].split(',').map(s => s.trim().replace(/['"]/g, ''));
files.forEach(f => {
  const p = f === './' ? 'index.html' : f;
  check('F12 sw.js cached file exists: ' + p, fs.existsSync(path.join(ROOT, p)));
});
check('F12 manifest icons exist', fs.existsSync(path.join(ROOT, 'icon-192.png')) && fs.existsSync(path.join(ROOT, 'icon-512.png')));
check('F12 clips.json + twitch-stats.json exist', fs.existsSync(path.join(ROOT, 'clips.json')) && fs.existsSync(path.join(ROOT, 'twitch-stats.json')));
check('F12 all 15 tabs present', (html.match(/class="tab(?: active)?"/g) || []).length === 15,
  'got ' + (html.match(/class="tab(?: active)?"/g) || []).length);

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
