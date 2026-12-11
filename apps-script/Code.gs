/**
 * Watch Paddock — Google Apps Script 後端
 *
 * 第一次部署：
 *  1. 專案設定 → 指令碼屬性，新增 PASSCODE = 自訂通關密碼（手機第一次開網頁要輸入一樣的）
 *  2. 在編輯器選 setup 執行並授權：建立試算表「Watch Paddock」（錶款／紀錄）、雲端硬碟資料夾「Watch Paddock 錶圖」，並放入目前 4 隻錶
 *  3. 部署 → 新增部署作業 → 網頁應用程式：執行身分「我」、存取權「所有人」→ /exec 網址填進 app.js 的 DEFAULT_API_URL
 */

const SH_WATCH = '錶款', SH_EVENT = '紀錄';
const WATCH_COLS = ['id', 'brand', 'model', 'name', 'series', 'caliber', 'ref', 'pr', 'specPlus', 'specMinus',
  'img', 'imgId', 'cx', 'cy', 'R', 'style', 'hands', 'gmtTz', 'purchase', 'retired', 'createdAt', 'lastService', 'mv'];   // mv：機芯類型（空白＝自動上鍊、manual、quartz、smart）
// type：sync 對時／set 調時間／wind 上鍊／wear 配戴
const EVENT_COLS = ['id', 'watchId', 'type', 'at', 'watchTime', 'offset', 'reset', 'hours', 'turns', 'note', 'createdAt'];

const SEED = [
  { id: 'spb381', brand: 'SEIKO', model: 'SPB381', series: 'Prospex GMT', caliber: '6R54', ref: 'SPB381J1', pr: 72, specPlus: 25, specMinus: 15,
    img: 'assets/spb381.png', cx: 511.5, cy: 512, R: 227, style: 'spb', hands: 1, gmtTz: 'America/New_York' },
  { id: 'prx', brand: 'TISSOT', model: 'PRX', series: 'Classic', caliber: 'Powermatic 80', ref: 'T137.407.11.351.01', pr: 80, specPlus: 8, specMinus: 2,
    img: 'assets/prx.png', cx: 507, cy: 512.5, R: 241, style: 'prx', hands: 1 },
  { id: 'expedition', brand: 'HAMILTON', model: 'EXPEDITION', series: 'Khaki Field', caliber: 'H-10', ref: 'H70315931', pr: 80,
    img: 'assets/expedition.png', cx: 496.5, cy: 511.5, R: 300, style: 'ham', hands: 1 },
  { id: 'srpd53', brand: 'SEIKO', model: '5 SRPD53', series: '5 Sports', caliber: '4R36', ref: 'SRPD53K1', pr: 41, specPlus: 45, specMinus: 35,
    img: 'assets/srpd53.png', cx: 509.5, cy: 514, R: 234, style: 'srpd', hands: 1 },
];

const props = () => PropertiesService.getScriptProperties();

/* ───────── 初始化 ───────── */
function setup() {
  const p = props();
  let ss;
  if (p.getProperty('SHEET_ID')) ss = SpreadsheetApp.openById(p.getProperty('SHEET_ID'));
  else { ss = SpreadsheetApp.create('Watch Paddock'); p.setProperty('SHEET_ID', ss.getId()); }
  ensureSheet_(ss, SH_WATCH, WATCH_COLS);
  ensureSheet_(ss, SH_EVENT, EVENT_COLS);
  const def = ss.getSheetByName('工作表1') || ss.getSheetByName('Sheet1');
  if (def && ss.getSheets().length > 1) ss.deleteSheet(def);
  if (!p.getProperty('FOLDER_ID')) p.setProperty('FOLDER_ID', DriveApp.createFolder('Watch Paddock 錶圖').getId());
  if (!readAll_(SH_WATCH, WATCH_COLS).length) {
    const now = new Date().toISOString();
    SEED.forEach(w => appendRow_(SH_WATCH, WATCH_COLS, Object.assign({ name: w.brand + ' ' + w.model, retired: '', createdAt: now }, w)));
  }
  Logger.log('試算表：' + ss.getUrl());
  if (!p.getProperty('PASSCODE')) Logger.log('還沒設定 PASSCODE');
}
function ensureSheet_(ss, name, cols) {
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) { sh.appendRow(cols); sh.setFrozenRows(1); }
  else {
    const head = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0];
    cols.forEach((c, i) => { if (head[i] !== c) sh.getRange(1, i + 1).setValue(c); });
  }
  return sh;
}
const ss_ = () => SpreadsheetApp.openById(props().getProperty('SHEET_ID'));
const sheet_ = name => ss_().getSheetByName(name);

/* ───────── HTTP 入口 ───────── */
function doGet() { return json_({ ok: true, msg: 'Watch Paddock API' }); }
function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents);
    const pass = props().getProperty('PASSCODE');
    if (!pass || req.pass !== pass) throw new Error('通關密碼錯誤');
    const fn = ACTIONS[req.action];
    if (!fn) throw new Error('未知的動作：' + req.action);
    return json_(Object.assign({ ok: true }, fn(req)));
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}
const json_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

const TYPES = ['sync', 'set', 'wind', 'wear'];
const ACTIONS = {
  list() {
    return { watches: readAll_(SH_WATCH, WATCH_COLS), events: readAll_(SH_EVENT, EVENT_COLS) };
  },
  saveWatch(req) {
    const w = req.watch;
    if (!w || !w.id || !String(w.name || '').trim()) throw new Error('缺少錶款資料');
    if (req.data) {
      const old = w.imgId;
      w.imgId = saveImage_(req.data, req.mime, w.id);
      w.img = 'https://lh3.googleusercontent.com/d/' + w.imgId;
      if (old) { try { DriveApp.getFileById(old).setTrashed(true); } catch (e) { /* 已不存在 */ } }
    }
    if (!w.createdAt) w.createdAt = new Date().toISOString();
    withLock_(() => upsert_(SH_WATCH, WATCH_COLS, w));
    return { watch: w };
  },
  saveEvent(req) {
    const ev = req.event;
    if (!ev || !ev.id || !ev.watchId || !TYPES.includes(ev.type)) throw new Error('紀錄格式不對');
    if (!/^\d{4}-\d\d-\d\dT/.test(ev.at || '')) throw new Error('時間格式不對');
    if (ev.type === 'sync' && !isFinite(+ev.offset)) throw new Error('偏差不對');
    if (!ev.createdAt) ev.createdAt = new Date().toISOString();
    withLock_(() => upsert_(SH_EVENT, EVENT_COLS, ev));
    return { event: ev };
  },
  deleteEvent(req) { withLock_(() => deleteRow_(SH_EVENT, req.id)); return {}; },
};

/* ───────── Drive ───────── */
function saveImage_(b64, mime, wid) {
  const folder = DriveApp.getFolderById(props().getProperty('FOLDER_ID'));
  const name = wid + '-' + Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyyMMdd-HHmmss') + '.png';
  const file = folder.createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime || 'image/png', name));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); // 前端要能直接顯示
  return file.getId();
}

/* ───────── Sheet 工具 ───────── */
function readAll_(name, cols) {
  const sh = sheet_(name), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, cols.length).getDisplayValues()
    .map(row => Object.fromEntries(cols.map((c, i) => [c, row[i]])))
    .filter(o => o.id);
}
function writeRow_(sh, r, cols, obj) {
  sh.getRange(r, 1, 1, cols.length).setNumberFormat('@').setValues([cols.map(c => obj[c] == null ? '' : String(obj[c]))]);
}
function appendRow_(name, cols, obj) { const sh = sheet_(name); writeRow_(sh, sh.getLastRow() + 1, cols, obj); }
function findRow_(name, id) {
  const sh = sheet_(name), n = sh.getLastRow();
  if (n < 2) return -1;
  const i = sh.getRange(2, 1, n - 1, 1).getValues().map(r => String(r[0])).indexOf(String(id));
  return i < 0 ? -1 : i + 2;
}
function upsert_(name, cols, obj) {
  const r = findRow_(name, obj.id);
  if (r < 0) appendRow_(name, cols, obj); else writeRow_(sheet_(name), r, cols, obj);
}
function deleteRow_(name, id) { const r = findRow_(name, id); if (r > 0) sheet_(name).deleteRow(r); }
function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}
