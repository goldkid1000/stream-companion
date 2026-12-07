# Stream Companion — EL_BURRY2006

A single-page PWA that runs a Twitch stream: affiliate tracker, go-live
checklist, settings library, title studio, stream log, analytics, schedule,
clip studio, engagement tools, session tools, VOD pipeline, growth playbook,
empty-chat prompts, data backup/restore, and a publish studio.

Live: https://goldkid1000.github.io/stream-companion/
Channel: EL_BURRY2006 (Warframe + variety) — road to 100 followers.

## Tabs (15)

Dashboard, Go-Live Checklist, Settings Library, Title Studio, Stream Log,
Analytics, Schedule, Clip Studio, Engagement, Session Tools, VOD Pipeline,
Growth Playbook, Empty-Chat Prompts, Data, Publish — plus a global search
over settings, playbook cards and prompts.

## Twitch sync (automatic, no login)

`twitch-stats.json` is written every 6 hours by a scheduled check of the
public channel page — no Twitch login involved. The Dashboard reads it
(read-only) for the current follower count, follower history and recent
streams. The one-tap "Use auto follower count in tracker" button is the
only write, and it only writes when tapped. Broadcast minutes and average
viewers are not on the public page, so they stay manual.

The service worker never caches `twitch-stats.json` or `clips.json`, so a
re-pushed sync file or clip library is never served stale.

## Data — localStorage only

Everything the app stores lives in this browser under `sc_*` keys
(affiliate numbers, checklist, log, schedule, clips, shoutouts, VOD tasks,
handles, publish log). Nothing is sent anywhere. The Data tab exports one
JSON backup and imports it back; "Erase all app data" wipes every `sc_*`
key. The affiliate tracker stays manual: followers, minutes, days and
average viewers are typed in (or filled from the sync button), with goals
100 followers / 500 minutes / 7 days / 3 avg viewers.

## Clip library

`clips.json` ships the finished-clip library (11 clips at v2.2.0 — title,
caption, stream date, duration, VOD id + timestamp, file name). The Clip
Studio tab fetches it with `cache: 'no-store'` and renders each clip with
a Copy-caption button and a link to its moment in the Twitch VOD. The
`.mp4` files named in `clips.json` are **not** in this repo, so the app
lists and links clips — it does not play video.

## Run locally

```sh
python3 -m http.server 8123
# open http://localhost:8123
```

No build step, no dependencies. The service worker only registers on
`http(s)://`, so `file://` works for viewing but not for install/offline.

## Tests

```sh
npm test        # node --check on the JS files + static smoke checks
```

`tests/test.js` (no dependencies) checks version stamps, follower-count
spots, the clip library shape, the audit fixes (flex-wrap, `.mini`,
escaping, reduced-motion, canvas sizing, sync-history ordering) and that
every file the service worker caches exists.

## Version / cache rule

The version is stamped in **four places that must move together** on every
release: `index.html` header `<span class="ver">`, `index.html` footer,
`sw.js` comment, and `sw.js` `CACHE` name — plus `package.json` version.
The browser only installs a new service worker when `sw.js` is
byte-different; a stale cache name means the Update button reloads the old
cached shell in a loop and the new version never installs.

Current version: **v2.2.0**.

## Files

| File | What it is |
| --- | --- |
| `index.html` | All 15 tabs, static content |
| `styles.css` | Navy/gold/teal theme, mobile-first |
| `app.js` | Tabs, affiliate tracker, checklist, title studio, stream log |
| `features.js` | Analytics, schedule, clips, engagement, session tools, VOD, search, data, PWA |
| `sync.js` | Twitch sync reader (`twitch-stats.json`) |
| `publish.js` | Publish studio (prefilled posts / copy + open) |
| `sw.js` | Service worker (offline cache) |
| `twitch-stats.json` | Auto sync data (followers, history, streams) |
| `clips.json` | Finished-clip library |
| `manifest.json`, `icon-192.png`, `icon-512.png` | PWA install |
