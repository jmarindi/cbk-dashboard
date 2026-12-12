/**
 * CBK dashboard: data service.
 *
 * The indicator values live in ONE private file in your Google Drive (cbk_series.json). This script runs as you,
 * reads that file, and returns only the series a visitor's current view needs, a few at a time.
 * The Drive folder is never shared; there is no public link to the file and no "give me everything" call.
 *
 * Deploy: Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone.
 * Copy the /exec URL into docs/config.js (CBK_API).
 */
const FOLDER_ID = 'PASTE_PRIVATE_DRIVE_FOLDER_ID';
const FILE_NAME = 'cbk_series.json';

const MAX_IDS_PER_REQUEST = 40;        // a normal view asks for 11 to 25
const MAX_REQUESTS_PER_MINUTE = 120;   // whole service, all visitors together
const CACHE_SECONDS = 3600;            // updated data shows within an hour (or bump CACHE_VERSION)
const CACHE_VERSION = 'v1';
const ID_PATTERN = /^[a-z0-9_]{1,40}$/;

function doGet(e) {
  const ids = String((e && e.parameter && e.parameter.s) || '').split(',')
    .map(function (x) { return x.trim(); }).filter(Boolean);
  if (!ids.length) return reply_({ error: 'No series requested.' });
  if (ids.length > MAX_IDS_PER_REQUEST) return reply_({ error: 'Too many series in one request.' });
  if (!ids.every(function (id) { return ID_PATTERN.test(id); })) return reply_({ error: 'Invalid series name.' });
  if (!withinBudget_()) return reply_({ error: 'The service is busy. Please try again in a minute.' });

  const cache = CacheService.getScriptCache();
  const keys = ids.map(function (id) { return CACHE_VERSION + ':' + id; });
  const hit = cache.getAll(keys);
  const out = {}, miss = [];
  ids.forEach(function (id, i) {
    const c = hit[keys[i]];
    if (c) out[id] = JSON.parse(c); else miss.push(id);
  });

  if (miss.length) {
    const all = readAll_();
    if (!all) return reply_({ error: 'Data not available.' });
    const put = {};
    miss.forEach(function (id) {
      if (all[id]) { out[id] = all[id]; put[CACHE_VERSION + ':' + id] = JSON.stringify(all[id]); }
    });
    try { cache.putAll(put, CACHE_SECONDS); } catch (err) { /* caching is only an optimisation */ }
  }
  if (!Object.keys(out).length) return reply_({ error: 'Unknown series.' });
  return reply_({ series: out });
}

function readAll_() {
  const files = DriveApp.getFolderById(FOLDER_ID).getFilesByName(FILE_NAME);
  if (!files.hasNext()) return null;
  return JSON.parse(files.next().getBlob().getDataAsString());
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Approximate global throttle (CacheService is not atomic, which is fine for a ceiling).
function withinBudget_() {
  const cache = CacheService.getScriptCache();
  const slot = 'rl' + Math.floor(Date.now() / 60000);
  const n = Number(cache.get(slot) || 0);
  if (n >= MAX_REQUESTS_PER_MINUTE) return false;
  cache.put(slot, String(n + 1), 120);
  return true;
}
