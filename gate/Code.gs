/**
 * nbadfs.com subscriber gate (12/14 paywall). Apps Script web app, owned by
 * nascardataguy2@gmail.com, bound to the "nbadfs subscribers" Sheet.
 * Deploy: Execute as Me, Who has access: Anyone.
 *
 * Script Properties: MASTER (same as the GitHub secret NBADFS_MASTER),
 * SESSION (session signing secret), CLIENT_ID (Google sign-in OAuth client ID).
 *
 * Sheet tab "Subscribers": Email | Ends | Paid | Note  (Ends = last day of access).
 *
 * The site posts {a:'login', cred:<Google ID token>} or {a:'keys', s:<session>} as text/plain.
 * Answer: {ok:true, email, ends, s, keys:{'YYYY-MM': hex}} or {ok:false, why}.
 */
var DAY = 86400000;

function doPost(e) {
  var req = {};
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out({ok: false, why: 'bad request'}); }
  try {
    if (req.a === 'login') return out(login(req.cred));
    if (req.a === 'keys') return out(refresh(req.s));
  } catch (err) {
    return out({ok: false, why: 'error'});
  }
  return out({ok: false, why: 'bad request'});
}

function doGet() { return out({ok: true, gate: 'nbadfs'}); }

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function prop(k) { return PropertiesService.getScriptProperties().getProperty(k); }

function login(cred) {
  if (!cred) return {ok: false, why: 'no sign-in'};
  var r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(cred), {muteHttpExceptions: true});
  if (r.getResponseCode() !== 200) return {ok: false, why: 'sign-in failed'};
  var t = JSON.parse(r.getContentText());
  if (t.aud !== prop('CLIENT_ID') || String(t.email_verified) !== 'true' || !t.email) return {ok: false, why: 'sign-in failed'};
  var email = String(t.email).toLowerCase();
  var ends = subEnds(email);
  if (!ends) return {ok: false, why: 'not a subscriber', email: email};
  var exp = Date.now() + 30 * DAY;
  return {ok: true, email: email, ends: ymd(ends), s: sign(email + '|' + exp), keys: monthKeys()};
}

function refresh(s) {
  var p = unsign(s);
  if (!p) return {ok: false, why: 'signed out'};
  var email = p[0], exp = +p[1];
  if (!(exp > Date.now())) return {ok: false, why: 'signed out', email: email};
  var ends = subEnds(email);
  if (!ends) return {ok: false, why: 'not a subscriber', email: email};
  return {ok: true, email: email, ends: ymd(ends), s: s, keys: monthKeys()};
}

// Shared buyer list for all of Pearce's sites (12/15): "All sites ($200)" buyers unlock nbadfs too.
// Tab Buyers: B Email, D Plan, F Paid on, G Ends on, H Status. Read only; never written.
var BUYERS_ID = '1UtbuP62_sZkynT-JuVO4zoJZ32WpiKe45VwT637gNY0';

function buyerEnds(email) {
  // Read-only Sheets API (advanced service); SpreadsheetApp.openById would need full edit access.
  var rows = (Sheets.Spreadsheets.Values.get(BUYERS_ID, 'Buyers!A:H', {dateTimeRenderOption: 'FORMATTED_STRING'}).values) || [], best = null, today = ymd(new Date());
  for (var i = 1; i < rows.length; i++) {
    var r = rows[i];
    if (String(r[1]).trim().toLowerCase() !== email) continue;
    if (!/all sites/i.test(String(r[3]))) continue;
    if (/cancel|refund|remov|revok/i.test(String(r[7]))) continue;
    var end = r[6] instanceof Date ? r[6] : (r[6] ? new Date(r[6]) : null);
    if (!end || isNaN(end)) {
      var paid = r[5] instanceof Date ? r[5] : (r[5] ? new Date(r[5]) : null);
      if (!paid || isNaN(paid)) continue;
      end = new Date(paid.getTime()); end.setFullYear(end.getFullYear() + 1);
    }
    if (ymd(end) >= today && (!best || end > best)) best = end;
  }
  return best;
}

// Last day of access for this email (nbadfs list or an All sites buyer), or null.
function subEnds(email) {
  var own = nbadfsEnds(email), shared = null;
  try { shared = buyerEnds(email); } catch (err) { shared = null; }
  if (own && shared) return own > shared ? own : shared;
  return own || shared;
}

function nbadfsEnds(email) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Subscribers');
  var rows = sh.getDataRange().getValues(), best = null;
  var today = ymd(new Date());
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim().toLowerCase() !== email) continue;
    var end = rows[i][1] instanceof Date ? rows[i][1] : new Date(rows[i][1]);
    if (isNaN(end)) continue;
    if (ymd(end) >= today && (!best || end > best)) best = end;
  }
  return best;
}

function ymd(d) { return Utilities.formatDate(d, 'America/New_York', 'yyyy-MM-dd'); }

// This month's and last month's site keys (the data is re-locked at each new month).
function monthKeys() {
  var now = new Date(), keys = {};
  var cur = Utilities.formatDate(now, 'America/New_York', 'yyyy-MM');
  var y = +cur.slice(0, 4), m = +cur.slice(5, 7) - 1;
  if (m === 0) { y -= 1; m = 12; }
  var prev = y + '-' + (m < 10 ? '0' : '') + m;
  [prev, cur].forEach(function (mo) { keys[mo] = hex(Utilities.computeHmacSha256Signature('nbadfs-site-' + mo, prop('MASTER'))); });
  return keys;
}

function hex(bytes) {
  return bytes.map(function (b) { var v = (b < 0 ? b + 256 : b).toString(16); return v.length === 1 ? '0' + v : v; }).join('');
}

function sign(payload) {
  var body = Utilities.base64EncodeWebSafe(payload, Utilities.Charset.UTF_8);
  return body + '.' + hex(Utilities.computeHmacSha256Signature(body, prop('SESSION')));
}

function unsign(s) {
  if (!s || String(s).indexOf('.') < 0) return null;
  var parts = String(s).split('.');
  if (hex(Utilities.computeHmacSha256Signature(parts[0], prop('SESSION'))) !== parts[1]) return null;
  return Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString().split('|');
}

// Run once from the editor to check the keys match scripts/vault.py.
function testKeys() { Logger.log(JSON.stringify(monthKeys())); }

// Run once: header row and Pearce's own accounts.
function setupSheet() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Subscribers');
  if (sh.getRange('A1').getValue()) return;
  sh.getRange(1, 1, 4, 4).setValues([
    ['Email', 'Ends', 'Paid', 'Note'],
    ['nascardataguy2@gmail.com', '2099-12-31', 'comp', 'Owner'],
    ['race4theprize06@gmail.com', '2099-12-31', 'comp', 'Owner'],
    ['pgdietrich@gmail.com', '2099-12-31', 'comp', 'Owner']
  ]);
  sh.setFrozenRows(1);
  sh.getRange('A1:D1').setFontWeight('bold');
  sh.setColumnWidth(1, 260);
}

// Run once from the editor: checks both lists can be read.
function testBuyers() { Logger.log(JSON.stringify({own: !!nbadfsEnds('nascardataguy2@gmail.com'), shared: buyerEnds('nobody@example.com')})); }
