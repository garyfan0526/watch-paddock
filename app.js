// Watch Paddock — 前端主程式
// 資料：有後端網址＝Apps Script（Google 試算表）；沒有＝本機模式（存在這台裝置的瀏覽器）
// 網址加 ?demo=1 ＝示範資料（不連後端，看畫面用）
const APP_V = 35;
const DEFAULT_API_URL = 'https://script.google.com/macros/s/AKfycbzMxqboi9dYmYYPY-ju9KJyyRjxLI1CrC65yZD5EvWJ03PCdKflC2SoSTJUI9Bg1HLE/exec';   // 部署 Apps Script 後把 /exec 網址填在這裡
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const Q = new URLSearchParams(location.search), DEMO = Q.has('demo');
const LS_SET = 'wp.settings', LS_DATA = DEMO ? 'wp.demo' : 'wp.data', LS_VIEW = 'wp.view';

const S = {
  settings: Object.assign({ apiUrl: DEFAULT_API_URL, pass: '' }, JSON.parse(localStorage.getItem(LS_SET) || '{}')),
  watches: [], events: [], view: 1, cur: null,
};
if (!S.settings.apiUrl && DEFAULT_API_URL) S.settings.apiUrl = DEFAULT_API_URL;
const online = () => !DEMO && !!S.settings.apiUrl;

const I = {
  sync: '<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 13V9M10 2h4M12 2v3M19 6l1.5-1.5"/></svg>',
  wind: '<svg class="i" viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-3-6.2"/><path d="M17 2v4h4"/></svg>',
  wear: '<svg class="i" viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" rx="3"/><path d="M9 7l1-5h4l1 5M9 17l1 5h4l1-5"/></svg>',
  set: '<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  add: '<svg class="i" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  cam: '<svg class="i" viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="12" cy="13.5" r="3.5"/><path d="M8 7l1.5-3h5L16 7"/></svg>',
  x: '<svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};
const ACTS = [['sync', '對時'], ['wind', '上鍊'], ['wear', '配戴'], ['set', '調時間']];
const TYPE_NAME = Object.fromEntries(ACTS);

/* ───────── 資料 ───────── */
const Api = {
  async post(action, payload = {}) {
    const res = await fetch(S.settings.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, pass: S.settings.pass || '', ...payload }) });
    const j = await res.json();
    if (!j.ok) throw new Error(j.error || '後端錯誤');
    return j;
  },
  persist() { localStorage.setItem(LS_DATA, JSON.stringify({ watches: S.watches, events: S.events })); },
  async load() {
    if (online()) {
      await syncQ.catch(() => {});
      const j = await this.post('list');
      S.watches = j.watches || []; S.events = j.events || [];
    } else {
      const d = JSON.parse(localStorage.getItem(LS_DATA) || 'null') || (DEMO ? demoData() : { watches: seedWatches(), events: [] });
      S.watches = d.watches; S.events = d.events; this.persist();
    }
  },
  async saveEvent(ev) {
    if (online()) await this.post('saveEvent', { event: ev });
    const i = S.events.findIndex(x => x.id === ev.id);
    if (i < 0) S.events.push(ev); else S.events[i] = ev;
    if (!online()) this.persist();
  },
  async deleteEvent(id) {
    if (online()) await this.post('deleteEvent', { id });
    S.events = S.events.filter(x => x.id !== id);
    if (!online()) this.persist();
  },
  async saveWatch(w, img) {
    if (online()) {
      const j = await this.post('saveWatch', { watch: w, data: img ? img.split(',')[1] : undefined, mime: 'image/png' });
      w = j.watch;
    } else if (img) w.img = img;
    const i = S.watches.findIndex(x => x.id === w.id);
    if (i < 0) S.watches.push(w); else S.watches[i] = w;
    if (!online()) this.persist();
    return w;
  },
};

function seedWatches() {
  const now = new Date().toISOString();
  return [
    { id: 'spb381', brand: 'SEIKO', model: 'SPB381', series: 'Prospex GMT', caliber: '6R54', ref: 'SPB381J1', pr: 72, specPlus: 25, specMinus: 15, img: 'assets/spb381.png', cx: 511.5, cy: 512, R: 227, style: 'spb', hands: 1, gmtTz: 'America/New_York' },
    { id: 'prx', brand: 'TISSOT', model: 'PRX', series: 'Classic', caliber: 'Powermatic 80', ref: 'T137.407.11.351.01', pr: 80, specPlus: 8, specMinus: 2, img: 'assets/prx.png', cx: 507, cy: 512.5, R: 241, style: 'prx', hands: 1 },
    { id: 'expedition', brand: 'HAMILTON', model: 'EXPEDITION', series: 'Khaki Field', caliber: 'H-10', ref: 'H70315931', pr: 80, img: 'assets/expedition.png', cx: 496.5, cy: 511.5, R: 300, style: 'ham', hands: 1 },
    { id: 'srpd53', brand: 'SEIKO', model: '5 SRPD53', series: '5 Sports', caliber: '4R36', ref: 'SRPD53K1', pr: 41, specPlus: 45, specMinus: 35, img: 'assets/srpd53.png', cx: 509.5, cy: 514, R: 234, style: 'srpd', hands: 1 },
  ].map(w => Object.assign({ name: w.brand + ' ' + w.model, createdAt: now, retired: '' }, w));
}
function demoData() {
  const D = 864e5, H = 36e5, now = Date.now(), ev = [];
  const plan = { spb381: 3.4, prx: 6.8, expedition: -2.1, srpd53: 18.5 };
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  Object.entries(plan).forEach(([id, r], k) => {
    const t0 = now - (12 - k) * D;
    ev.push({ id: uid(), watchId: id, type: 'set', at: new Date(t0).toISOString() });
    for (let d = 1; d <= 11 - k; d++) {
      const t = t0 + d * D + (rnd() - 0.5) * 4 * H;
      ev.push({ id: uid(), watchId: id, type: 'sync', at: new Date(t).toISOString(), offset: (r * (t - t0) / D + (rnd() - 0.5) * 0.8).toFixed(1) });
    }
  });
  const pushW = (id, type, hAgo, extra) => ev.push(Object.assign({ id: uid(), watchId: id, type, at: new Date(now - hAgo * H).toISOString() }, extra));
  pushW('spb381', 'wind', 21); pushW('prx', 'wind', 58); pushW('expedition', 'wear', 26, { hours: 10 }); pushW('srpd53', 'wear', 40, { hours: 8 });
  pushW('expedition', 'wear', 3, { hours: 3 });
  const rot = ['spb381', 'expedition', 'srpd53', 'spb381', 'expedition'];
  [3, 6, 9].forEach(d => { const t = new Date(now - d * D); t.setHours(19, 0, 0, 0); ev.push({ id: uid(), watchId: d === 6 ? 'srpd53' : 'prx', type: 'wear', at: t.toISOString(), hours: '3' }); });
  for (let d = 2; d <= 34; d++) if (rnd() > 0.2) { const id = d > 13 && rnd() < 0.3 ? 'prx' : rot[Math.floor(rnd() * rot.length)]; const t = new Date(now - d * D); t.setHours(8, 30, 0, 0); ev.push({ id: uid(), watchId: id, type: 'wear', at: t.toISOString(), hours: '8' }); }
  return { watches: seedWatches(), events: ev };
}

/* ───────── 計算 ───────── */
const live = () => S.watches.filter(w => !(+w.retired));
// 機芯類型（12/11）：空白＝自動上鍊（舊資料）、manual 手上鍊、quartz 石英、smart 智慧錶
const MV_NAME = { auto: '自動上鍊', manual: '手上鍊', quartz: '石英', smart: '智慧錶' };
const isQ = w => w.mv === 'quartz', isSm = w => w.mv === 'smart', isMech = w => !isQ(w) && !isSm(w);
const mvGrp = w => isSm(w) ? 2 : isQ(w) ? 1 : 0;
// 石英錶日差太小，改用 s/月 顯示
const rateOf = (w, r = w.stats.rate) => r == null ? null : isQ(w) ? r * 30 : r;
const unitOf = w => isQ(w) ? 's/月' : 's/d';
const evOf = id => S.events.filter(e => e.watchId === id);
function withStats(w) { w.stats = Stats.watchStats(evOf(w.id), Date.now(), +w.pr); return w; }
const sorted = () => live().map(withStats).sort((a, b) => {
  if (mvGrp(a) !== mvGrp(b)) return mvGrp(a) - mvGrp(b);   // 機械錶在前、石英其次、智慧錶最後
  const ra = rateOf(a), rb = rateOf(b);
  if (ra == null && rb == null) return 0; if (ra == null) return 1; if (rb == null) return -1;
  return Math.abs(ra) - Math.abs(rb);
});
const watchOf = id => S.watches.find(w => w.id === id);
const modelLine = w => [w.series, w.caliber].filter(Boolean).join(' · ');
const shortName = w => w.model || w.name;
// 內建錶圖換過要加版本號，手機才不會拿到快取的舊圖（12/18 GM-2100 改灰面）
const IMG_V = 6;
const imgSrc = w => !w.img ? '' : /^assets\//.test(w.img) ? w.img.replace(/\?.*$/, '') + '?v=' + IMG_V : w.img;
function bar(w, st = '') {
  const l = w.stats.left; if (l == null || !+w.pr) return '';
  const f = l / +w.pr;
  return `<span class="bar" style="${st}"><i class="${f < 0.3 ? 'low' : ''}" style="width:${Math.round(f * 100)}%"></i></span>`;
}
const hrs = l => l == null ? '—' : Math.round(l) + 'h';

/* ───────── 畫面 ───────── */

// 一頁 4 支，超過往右滑（12/11）：總覽、單錶選錶列、配戴統計都一樣；下面小圓點是第幾頁
const PER = 4;
function pages(box, els, cls, dots, key) {
  box.innerHTML = '';
  for (let p = 0; p < els.length; p += PER) { const pg = document.createElement('div'); pg.className = cls; els.slice(p, p + PER).forEach(e => pg.appendChild(e)); box.appendChild(pg); }
  const n = Math.ceil(els.length / PER);
  dots.innerHTML = n > 1 ? Array.from({ length: n }, () => '<i></i>').join('') : '';
  const mark = () => { const i = box.clientWidth ? Math.round(box.scrollLeft / box.clientWidth) : (key && S[key]) || 0; if (key && box.clientWidth) S[key] = i; [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i)); };
  box.onscroll = mark;
  if (key && S[key]) { box.scrollLeft = S[key] * box.clientWidth; }
  mark();
}
// 手機總覽：錶名只有 1 行的，機芯那行往上補到第 2 行、空行移到下面（同一排提醒標示、日差仍對齊）
function fitNames() {
  const cs = [...document.querySelectorAll('#G .card')].filter(cd => cd.offsetParent);
  cs.forEach(cd => { cd.classList.remove('one'); cd.querySelector('.model').style.paddingBottom = ''; });
  if (!cs.length || innerWidth > 700) return;
  const nh = cd => cd.querySelector('.name').getBoundingClientRect().height;
  const full = Math.max(...cs.map(nh));   // 2 行錶名的高度
  cs.forEach(cd => {
    const r = document.createRange(); r.selectNodeContents(cd.querySelector('.name > span'));
    if (new Set([...r.getClientRects()].map(x => Math.round(x.top))).size > 1) return;
    cd.classList.add('one');
    cd.querySelector('.model').style.paddingBottom = Math.max(0, full - nh(cd)) + 'px';
  });
}
addEventListener('resize', fitNames);
const goPage = (box, i) => { if (box.clientWidth) box.scrollLeft = i * box.clientWidth; };

/* ───────── 提醒標示（Gary 12/10：錶名第一排右側、虛線外框）：已停＞快停＞日差異常＞該對時＞該保養，只顯示最急的一個 ───────── */
// 保養（洗油）間隔：Seiko 官方建議 3～4 年、Tissot 4～5 年（取下限提早提醒）；Hamilton 官方說無固定間隔，其他品牌一律 5 年
const SERVICE_YEARS = { SEIKO: 3, TISSOT: 4 };
const SYNC_DAYS = 3, SYNC_DAYS_Q = 30;
// 石英錶換電池：CASIO 官方電池壽命約 3 年；其他品牌先一律 3 年
const BATTERY_YEARS = { CASIO: 3 };
// 調時間也算對過時（Gary 12/16：剛調準又叫他對時是重複）
const lastSync = id => Math.max(0, ...S.events.filter(e => e.watchId === id && (e.type === 'sync' || e.type === 'set')).map(e => Date.parse(e.at)));
function syncDue(w) {
  const ls = lastSync(w.id), worn = S.events.some(e => e.watchId === w.id && e.type === 'wear' && Date.parse(e.at) > ls);
  if (!ls) return { days: null };
  const days = Math.floor((Date.now() - ls) / DAYMS);
  return days >= (isQ(w) ? SYNC_DAYS_Q : SYNC_DAYS) && worn ? { days } : null;
}
function reminder(w) {
  if (isSm(w)) return null;   // 智慧錶自己對時、每天充電，不提醒
  const st = w.stats, pr = +w.pr;
  if (isMech(w) && st.left != null && pr) {
    if (st.left <= 0) return { cls: 'stop', t: '已停' };
    if (st.left / pr < 0.25) return { cls: 'warn', t: '快停', v: Math.round(st.left) + 'h' };
  }
  const seg = st.segs[st.segs.length - 1], pts = seg ? seg.pts.filter(p => !p.set) : [];
  for (let i = pts.length - 1; i > 0; i--) {
    const a = pts[i - 1], b = pts[i];
    if (b.t - a.t < 216e5) continue;
    const r = (b.o - a.o) / ((b.t - a.t) / 864e5), sp = +w.specPlus || 0, sm = +w.specMinus || 0, rk = rateOf(w, r);   // 石英錶的官方精準度是 s/月
    if (((sp || sm) && (rk > sp || rk < -sm)) || (st.rate != null && Math.abs(r - st.rate) >= 10)) return { cls: 'odd', t: '日差異常', v: fmtRate(rk) };
    break;
  }
  // 該對時（12/11）：上次對時超過 3 天、而且之後有戴過；從沒對時過也提醒（算不出日差）
  { const sd = syncDue(w); if (sd) return { cls: 'sync', t: '該對時', v: sd.days != null ? sd.days + '天' : '' }; }
  const base = Date.parse(w.lastService || w.purchase || '');
  if (!isNaN(base)) { const B = String(w.brand || '').toUpperCase(), y = isQ(w) ? BATTERY_YEARS[B] || 3 : SERVICE_YEARS[B] || 5;
    const due = new Date(base); due.setFullYear(due.getFullYear() + y);
    if (Date.now() >= due.getTime()) return { cls: 'svc', t: isQ(w) ? '該換電池' : '該保養' }; }
  return null;
}
const remPill = w => { const r = reminder(w); return r ? `<span class="rb ${r.cls}">${r.t}${r.v ? ` <small>${r.v}</small>` : ''}</span>` : ''; };

function render() {
  const list = sorted();
  const G = $('#G');
  G.innerHTML = '';
  if (!list.length) G.innerHTML = '<div class="empty">—</div>';
  const cards = list.map(w => {
    const c = document.createElement('div'); c.className = 'card pad'; c.dataset.id = w.id;
    c.innerHTML = `<div class="g"></div><div>
      <div class="name"><span>${esc(w.name)}</span>${remPill(w)}</div><div class="model">${esc(modelLine(w))}</div>
      ${isSm(w) ? '' : `<div class="big" style="color:${rateColor(rateOf(w))}">${fmtRate(rateOf(w))}<span class="sd">${unitOf(w)}</span></div>
      <div class="row"><span>目前偏差</span><span class="v">${fmtOffset(w.stats.offsetAt(liveAt(w, Date.now())))}</span></div>`}
      ${isMech(w) ? `<div class="row"><span>剩餘動力</span><span>${bar(w)}<span class="v">${hrs(w.stats.left)}</span></span></div>` : ''}</div>`;
    c.onclick = () => { S.cur = w.id; show(2); };
    mountGauge($('.g', c), w); return c;
  });
  pages(G, cards, 'gp', $('#GD'), 'pg1');
  fitNames();
  if (!list.length) G.innerHTML = '<div class="empty">—</div>';
  $('#V1').classList.toggle('paged', cards.length > PER);
  if (!S.cur || !list.find(w => w.id === S.cur)) S.cur = list[0] && list[0].id;
  const thumbs = list.map(w => {
    const t = document.createElement('div'); t.className = 'th'; t.dataset.id = w.id;
    t.innerHTML = `<div class="g"></div><div class="n">${esc(shortName(w))}</div>`;
    t.onclick = () => { S.cur = w.id; renderOne(); };
    mountGauge($('.g', t), w, { numbers: false, readout: true }); return t;
  });
  pages($('#TR'), thumbs, 'tp', $('#TD'));
  $('#V2').classList.toggle('paged', thumbs.length > PER);
  renderOne();
  renderCal();
}
function renderOne() {
  const w = watchOf(S.cur);
  if (!w) { $('#GM').innerHTML = ''; $('#SL').innerHTML = ''; $('#SR').innerHTML = ''; return; }
  withStats(w);
  const st = w.stats;
  mountGauge($('#GM'), w);
  const nameBox = `<div><div class="wname" id="wname"><span>${esc(w.name)} <span class="chev">›</span></span>${remPill(w)}</div><div class="model">${esc(modelLine(w))}</div></div>`;
  if (isSm(w)) { $('#SL').innerHTML = nameBox + '<div></div><div></div>'; $('#SR').innerHTML = '<div></div><div></div><div></div>'; }
  else {
    $('#SL').innerHTML = nameBox + `
    <div id="rateBtn" class="tapable"><div class="lab">日差 <span class="chev">›</span></div><div class="huge" style="color:${rateColor(rateOf(w))}">${fmtRate(rateOf(w))}<span class="unit">${unitOf(w)}</span></div>
      ${st.rate7 != null && st.rate != null && Math.abs(st.rate7 - st.rate) >= 0.1 ? `<div class="lab" style="margin-top:6px">近 7 天 <span class="num">${fmtRate(rateOf(w, st.rate7))}</span></div>` : ''}</div>
    <div><div class="lab">目前偏差</div><div class="mid num">${fmtOffset(st.offsetAt(liveAt(w, Date.now())))}</div></div>`;
    if (isQ(w)) { const bt = Date.parse(w.lastService || w.purchase || '');   // 石英：電池用了幾年（從上次換電池，沒填就從購入日）
      $('#SR').innerHTML = `<div><div class="lab">電池</div><div class="huge num">${isNaN(bt) ? '—' : ((Date.now() - bt) / (365.25 * DAYMS)).toFixed(1)}<span class="unit">年</span></div></div><div></div><div></div>`; }
    else $('#SR').innerHTML = `<div><div class="lab">剩餘動力</div><div class="huge num">${st.left == null ? '—' : Math.round(st.left)}<span class="unit">h</span></div></div>
    <div>${bar(w, 'width:140px;height:6px')}</div>
    <div><div class="lab">動力儲存</div><div class="mid num">${+w.pr || '—'}<span class="unit">h</span></div></div>`;
    $('#rateBtn').onclick = () => openTrend(w.id);
  }
  $('#wname').onclick = () => openWatch(w.id);
  const ths = [...document.querySelectorAll('#TR .th')]; ths.forEach(t => t.classList.toggle('on', t.dataset.id === S.cur));
  const k = ths.findIndex(t => t.dataset.id === S.cur); if (k >= 0) goPage($('#TR'), Math.floor(k / PER));
}

/* ───────── 配戴日曆（Gary 12/10 選 A）：月曆格放當天戴的錶，點日期選那天戴哪支；下方建議最久沒戴的錶 ───────── */
const DAYMS = 864e5;
const dayStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const wearsOn = t => S.events.filter(e => e.type === 'wear' && dayStart(Date.parse(e.at)) === t);
function face(w, s) {
  if (!w.img) return `<span class="face" style="width:${s}px;height:${s}px"></span>`;
  const R = +w.R || 300, cx = +w.cx || 512, cy = +w.cy || 512, k = 1024 / (2 * R);
  return `<span class="face" style="width:${s}px;height:${s}px;background-image:url('${imgSrc(w)}');background-size:${(k * 100).toFixed(1)}%;background-position:${((cx - R) / (1024 - 2 * R) * 100).toFixed(1)}% ${((cy - R) / (1024 - 2 * R) * 100).toFixed(1)}%"></span>`;
}
// 一天戴兩隻：CAL2 = 'split' 一個錶面左右各半；'pair' 兩個小錶面並排（預覽用 ?c2= 切換）
const CAL2 = Q.get('c2') || 'split';
function dayFaces(ws) {
  if (!ws.length) return '<em></em>';
  if (ws.length === 1) return face(ws[0], 26);
  if (CAL2 === 'pair') return `<span class="pair">${face(ws[0], 20)}${face(ws[1], 20)}</span>`;
  return `<span class="split">${face(ws[0], 26)}${face(ws[1], 26)}</span>`;
}
// 配戴統計（12/11 選 C）：近 30 天每支一列，有戴的那天亮一格，右邊是天數；顏色用主題色照錶盒順序
const STAT_PAL = ['#e3bf7f', '#b4834c', '#8b6b47', '#d8c7a4', '#a5683c', '#a39a86', '#f2dcae'];
function wearStats(today) {
  const N = 30, ws = live(); if (!ws.length) return '';
  const on = {}; S.events.forEach(e => { if (e.type === 'wear') { const t = dayStart(Date.parse(e.at)); if (t > today - N * DAYMS && t <= today) (on[e.watchId] = on[e.watchId] || new Set()).add(t); } });
  const rows = ws.map((w, i) => ({ w, c: STAT_PAL[i % STAT_PAL.length], n: (on[w.id] || new Set()).size })).sort((a, b) => b.n - a.n);
  const html = rows.map(r => {
    let d = ''; for (let i = N - 1; i >= 0; i--) d += `<i${on[r.w.id] && on[r.w.id].has(today - i * DAYMS) ? ` style="background:${r.c}"` : ''}></i>`;
    return `<div class="wst-r">${face(r.w, 26)}<div class="wst-d">${d}</div><b>${r.n}</b></div>`; });
  let pg = ''; for (let p = 0; p < html.length; p += PER) pg += `<div class="wpg">${html.slice(p, p + PER).join('')}</div>`;
  return `<div class="wst"><div class="wst-h"><span>配戴統計</span><small>近 30 天</small></div><div class="wsc" id="WS">${pg}</div><div class="dots" id="WD"></div></div>`;
}
function renderCal() {
  const V = $('#V3'); if (!V) return;
  const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + (S.calM || 0));
  const y = base.getFullYear(), m = base.getMonth(), nd = new Date(y, m + 1, 0).getDate(), lead = new Date(y, m, 1).getDay(), today = dayStart(Date.now());
  const ids = new Set(live().map(w => w.id));
  let g = '';
  for (let i = 0; i < lead; i++) g += '<span></span>';
  for (let d = 1; d <= nd; d++) {
    const t = new Date(y, m, d).getTime(), wr = wearsOn(t).filter(e => ids.has(e.watchId)).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
    const ws2 = [...new Set(wr.map(e => e.watchId))].map(watchOf).filter(Boolean).reverse();   // 先戴的在左
    g += `<button class="c ${t === today ? 'td' : ''}" data-t="${t}" ${t > today ? 'disabled' : ''}><i>${d}</i>${dayFaces(ws2)}</button>`;
  }
  const last = id => Math.max(0, ...S.events.filter(e => e.type === 'wear' && e.watchId === id).map(e => Date.parse(e.at)));
  const off = id => { const l = last(id); return l ? Math.round((today - dayStart(l)) / DAYMS) : null; };
  const pick = live().filter(w => !isSm(w)).sort((a, b) => (off(b.id) ?? 1e9) - (off(a.id) ?? 1e9))[0];
  V.innerHTML = `<div class="cal">
    <div class="cal-h"><button class="arr" id="cp">‹</button><span class="mt">${y} / ${m + 1}</span><button class="arr" id="cn" ${S.calM >= 0 ? 'disabled' : ''}>›</button></div>
    <div class="cal-g wk">${'日一二三四五六'.split('').map(c => `<span>${c}</span>`).join('')}</div>
    <div class="cal-g">${g}</div>
    ${pick ? `<div class="sug">${face(pick, 46)}<div class="st"><div class="l">今天戴</div><div class="n">${esc(pick.name)}</div></div><div class="dd"><b>${off(pick.id) ?? '—'}</b><span>天沒戴</span></div></div>` : ''}${wearStats(today)}</div>`;
  $('#cp').onclick = () => { S.calM = (S.calM || 0) - 1; renderCal(); };
  $('#cn').onclick = () => { S.calM = Math.min(0, (S.calM || 0) + 1); renderCal(); };
  V.querySelectorAll('.c').forEach(b => b.onclick = () => openDay(+b.dataset.t));
  const WS = $('#WS'); if (WS) pages(WS, [...WS.querySelectorAll('.wst-r')], 'wpg', $('#WD'));
}
// 點日期：選那天戴哪支。每支各自切換：點已選的＝取消、點沒選的＝加上（同一天可兩支）；新紀錄記 08:00 起戴 8 小時
let syncQ = Promise.resolve();
function openDay(t) {
  const d = new Date(t), on = new Set(wearsOn(t).map(e => e.watchId));
  openSheet(head(`${d.getMonth() + 1}/${d.getDate()}（${'日一二三四五六'[d.getDay()]}）`) +
    `<div class="pks ${live().length > PER ? 'many' : ''}">${live().map(w => `<button class="pk ${on.has(w.id) ? 'on' : ''}" data-id="${w.id}">${face(w, 84)}<b>${esc(shortName(w))}</b></button>`).join('')}</div>`);
  bindClose();
  document.querySelectorAll('.pk').forEach(b => b.onclick = () => {
    // 先改畫面再背景存檔（後端一來一回要好幾秒，等它會像卡住）；存失敗就提示並重抓雲端資料
    // 每支各自切換：點沒選的＝加上（同一天可以兩支），點已選的＝取消
    const id = b.dataset.id, was = on.has(id);
    const dels = was ? wearsOn(t).filter(e => e.watchId === id) : [];
    const add = was ? null : { id: uid(), watchId: id, type: 'wear', at: new Date(Math.min(t + 8 * 36e5, Date.now() - 6e4)).toISOString(), hours: '8' };
    S.events = S.events.filter(e => !dels.includes(e)); if (add) S.events.push(add);
    if (!online()) Api.persist();
    closeSheet(); render(); toast(was ? '已取消' : '已記錄');
    if (online()) syncQ = syncQ.then(async () => {
      for (const e of dels) await Api.post('deleteEvent', { id: e.id });
      if (add) await Api.post('saveEvent', { event: add });
    }).catch(async err => { toast('沒存到：' + err.message, true); try { await Api.load(); render(); } catch (e) { /* 下次開啟再抓 */ } });
  });
}

function show(v) {
  S.view = v;
  [1, 2, 3].forEach(k => { $('#V' + k).classList.toggle('on', v === k); $('#B' + k).classList.toggle('on', v === k); });
  if (v === 1) { goPage($('#G'), S.pg1 || 0); fitNames(); }
  if (v === 2) renderOne();
  if (v === 3) renderCal();
  localStorage.setItem(LS_VIEW, v);
}
function renderDock() {
  $('#dock').innerHTML = ACTS.map(([k, t], i) => `<button class="${i ? '' : 'pri'}" data-k="${k}">${I[k]}${t}</button>`).join('') +
    `<div class="sep"></div><button data-k="add">${I.add}新增錶</button>`;
  document.querySelectorAll('#dock button').forEach(b => b.onclick = () => b.dataset.k === 'add' ? openEditWatch() : openRecord(b.dataset.k));
}

/* ───────── 視窗 ───────── */
function openSheet(html) { $('#sheet').innerHTML = html; $('#dim').classList.add('show'); $('#sheet').scrollTop = 0; }
function closeSheet() { $('#dim').classList.remove('show'); $('#sheet').innerHTML = ''; }
$('#dim').addEventListener('click', e => { if (e.target.id === 'dim') closeSheet(); });
let toastT;
function toast(msg, err) { const t = $('#toast'); t.textContent = msg; t.classList.toggle('err', !!err); t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), err ? 4000 : 1800); }
const head = (t, en) => `<div class="sh-h"><span class="t ${en ? 'en' : ''}">${esc(t)}</span><button class="x" id="cls">${I.x}</button></div>`;
const bindClose = () => { $('#cls').onclick = closeSheet; };
const pad2 = n => String(n).padStart(2, '0');
const localInput = ms => { const d = new Date(ms); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
function fmtWhen(iso) { const d = new Date(iso); return `${d.getMonth() + 1}/${d.getDate()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; }
function ago(ms) { const h = ms / 36e5; return h < 1 ? Math.max(1, Math.round(h * 60)) + ' 分鐘前' : h < 48 ? Math.round(h) + ' 小時前' : Math.round(h / 24) + ' 天前'; }

// 預先選好的錶：單錶畫面＝正在看的；總覽＝最後一筆配戴的錶，沒有就最近有紀錄的
function defaultWatch() {
  if (S.view === 2 && watchOf(S.cur)) return S.cur;
  const ids = new Set(live().map(w => w.id));
  const evs = S.events.filter(e => ids.has(e.watchId)).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const wear = evs.find(e => e.type === 'wear');
  return (wear || evs[0] || {}).watchId || (sorted()[0] || {}).id;
}

function openRecord(type, wid) {
  if (!live().length) { openEditWatch(); return; }
  let sel = wid || defaultWatch();
  // 上鍊只有機械錶；對時、調時間不含智慧錶；配戴全部
  const fits = w => type === 'wind' ? isMech(w) : type === 'wear' ? true : !isSm(w);
  const draw = () => {
    const list = sorted().filter(fits); if (list.length && !list.find(w => w.id === sel)) sel = list[0].id;
    const chips = `<div class="chips">${list.map(w => `<div class="chip ${w.id === sel ? 'on' : ''}" data-id="${w.id}">${w.img ? `<img src="${esc(imgSrc(w))}" alt="">` : '<div class="ph0"></div>'}<span>${esc(shortName(w))}</span></div>`).join('')}</div>`;
    const tabs = `<div class="tabs">${ACTS.map(([k, t]) => `<button class="${k === type ? 'on' : ''}" data-k="${k}">${t}</button>`).join('')}</div>`;
    openSheet(head('記錄') + chips + tabs + `<div id="body"></div>`);
    bindClose();
    document.querySelectorAll('.chip').forEach(c => c.onclick = () => { sel = c.dataset.id; draw(); });
    document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { type = b.dataset.k; draw(); });
    ({ sync: bodySync, wind: bodyWind, wear: bodyWear, set: bodySet })[type](sel);
  };
  draw();
}

/* ───────── 下滑選數字（滾輪）＋齒輪音效 ───────── */
const WH_H = 52, WH_REP = 7;   // 每格高度；數字重複 7 輪，滑到頭會悄悄跳回中間那輪，看起來可以一直轉
const wheelHTML = (id, n) => `<div class="whb"><div class="wh" id="${id}w"><div class="wsp"></div>${
  Array.from({ length: n * WH_REP }, (_, i) => `<div class="wr">${pad2(i % n)}</div>`).join('')}<div class="wsp"></div></div></div><input type="hidden" id="${id}">`;
let AC, lastTick = 0;
function audioUnlock() {
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { /* 沒有聲音也照常可用 */ }
}
function gearTick() {
  const now = performance.now();
  if (!AC || now - lastTick < 28) return;
  lastTick = now;
  // 低沉雙響齒輪（Gary 12/10 選 C）：兩下很快的喀、喀，經 850Hz 帶通
  const sr = AC.sampleRate, len = Math.floor(sr * 0.035), one = Math.floor(sr * 0.012), off = Math.floor(sr * 0.007);
  const buf = AC.createBuffer(1, len, sr), d = buf.getChannelData(0);
  [[0, 1], [off, 0.55]].forEach(([o, amp]) => { for (let i = 0; i < one && o + i < len; i++) d[o + i] += amp * (Math.random() * 2 - 1) * Math.pow(1 - i / one, 5); });
  const src = AC.createBufferSource(), bp = AC.createBiquadFilter(), g = AC.createGain();
  src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = 850; bp.Q.value = 2.2; g.gain.value = 1.6;
  src.connect(bp).connect(g).connect(AC.destination); src.start(AC.currentTime);
}
function initWheel(id, n, val) {
  const el = $('#' + id + 'w'), inp = $('#' + id), rows = el.querySelectorAll('.wr'), mid = Math.floor(WH_REP / 2) * n;
  let cur = -1, quiet = true, idle;
  const mark = i => { if (rows[cur]) rows[cur].classList.remove('on'); cur = i; rows[cur].classList.add('on'); inp.value = pad2(i % n); };
  el.scrollTop = (mid + val) * WH_H; mark(mid + val);
  requestAnimationFrame(() => { el.scrollTop = (mid + val) * WH_H; quiet = false; });
  el.addEventListener('pointerdown', audioUnlock); el.addEventListener('touchstart', audioUnlock, { passive: true });
  el.addEventListener('scroll', () => {
    const i = Math.max(0, Math.min(rows.length - 1, Math.round(el.scrollTop / WH_H)));
    if (i !== cur) { mark(i); if (!quiet) gearTick(); }
    clearTimeout(idle);
    idle = setTimeout(() => {   // 停下來後若不在中間那輪，跳回中間同一個數字（不出聲）
      const k = cur % n;
      if (Math.abs(cur - (mid + k)) >= n) { quiet = true; el.scrollTop = (mid + k) * WH_H; mark(mid + k); requestAnimationFrame(() => { quiet = false; }); }
    }, 180);
  }, { passive: true });
}

function bodySync(wid) {
  const w = withStats(watchOf(wid));
  // 預填：推算錶上時間的下一個整分（離整分不到 8 秒就再下一分）
  const est = new Date(Date.now() + (w.stats.offsetAt(Date.now()) || 0) * 1000 + 8000);
  est.setSeconds(0, 0); est.setMinutes(est.getMinutes() + 1);
  $('#body').innerHTML = lastLine(wid, 'sync', '對時', e => ` · ${fmtOffset(+e.offset)}`) + `<div class="lbl" style="text-align:center">錶上時間</div>
    <div class="tin">${wheelHTML('hh', 24)}<span class="col">:</span>${wheelHTML('mm', 60)}<span class="col">:</span><div class="box">00</div></div>
    <div class="phone">手機 <span id="phc"></span></div>
    <button class="tap" id="tap">秒針歸0</button>`;
  initWheel('hh', 24, est.getHours()); initWheel('mm', 60, est.getMinutes());
  const pc = $('#phc');
  const tick = () => { if (!document.body.contains(pc)) return; const d = new Date(); pc.textContent = `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}.${Math.floor(d.getMilliseconds() / 100)}`; requestAnimationFrame(tick); };
  tick();
  $('#tap').addEventListener('pointerdown', e => {
    const tapMs = Date.now();
    e.preventDefault();
    const hh = +$('#hh').value, mm = +$('#mm').value;
    if (!($('#hh').value !== '' && hh >= 0 && hh <= 23 && $('#mm').value !== '' && mm >= 0 && mm <= 59)) { toast('時間不對', true); return; }
    if (navigator.vibrate) navigator.vibrate(15);
    showResult(wid, tapMs, `${pad2(hh)}:${pad2(mm)}:00`, Stats.offsetFromTap(tapMs, hh, mm));
  });
}
function showResult(wid, tapMs, watchTime, offset) {
  const w = watchOf(wid), evs = evOf(wid), slip = Stats.minuteSlip(evs, tapMs, offset);
  // 差了將近 1 分鐘：列出最接近推算的那一分和前後各一分，點了才能存（Gary 12/29）
  const [hh, mm] = watchTime.split(':').map(Number);
  const opts = slip ? [-1, 0, 1].map(k => { const d = k - slip, n = (hh * 60 + mm + d + 1440) % 1440; return { t: `${pad2(Math.floor(n / 60))}:${pad2(n % 60)}:00`, o: Math.round((offset + d * 60) * 10) / 10 }; }) : [];
  let reset = false, ok = !slip;
  openSheet(head(w.name, true) + `<div class="res"><div class="k">目前偏差</div><div class="v" id="rv"></div></div>
    ${slip ? `<div class="lbl" style="text-align:center">錶上是幾分？</div><div class="slip">${opts.map((x, i) => `<button data-i="${i}"><b>${x.t.slice(0, 5)}</b><span>${fmtOffset(x.o)}</span></button>`).join('')}</div>` : ''}
    <div id="rk"></div>
    <div class="tog" id="tg"><span>已把錶調準</span><span class="sw" id="sw"></span></div>
    <div class="btns"><button class="btn" id="again">重測</button><button class="btn pri" id="save">儲存</button></div>`);
  bindClose();
  const draw = () => {
    const pv = Stats.previewSync(evs, tapMs, offset), r = ok ? rateOf(w, pv.rate) : null;
    $('#rv').textContent = ok ? fmtOffset(offset) : '—';
    $('#rk').innerHTML = (pv.prev ? `<div class="kv"><span>上次對時</span><b>${ago(tapMs - pv.prev.t)}　${fmtOffset(pv.prev.o)}</b></div>` : '')
      + (pv.rate != null ? `<div class="kv"><span>這段日差</span><b style="color:${rateColor(r)}">${fmtRate(r)} ${unitOf(w)}</b></div>` : '');
    $('#save').disabled = !ok;
  };
  draw();
  document.querySelectorAll('.slip button').forEach(b => b.onclick = () => {
    const x = opts[+b.dataset.i]; offset = x.o; watchTime = x.t; ok = true;
    document.querySelectorAll('.slip button').forEach(k => k.classList.toggle('on', k === b)); draw();
  });
  $('#tg').onclick = () => { reset = !reset; $('#sw').classList.toggle('on', reset); };
  $('#again').onclick = () => openRecord('sync', wid);
  $('#save').onclick = () => save($('#save'), { id: uid(), watchId: wid, type: 'sync', at: new Date(tapMs).toISOString(), watchTime, offset: offset.toFixed(1), reset: reset ? '1' : '' });
}
// replace：先刪掉這些舊紀錄再存（配戴同一天同一支只留一筆）
async function save(btn, ev, replace = []) {
  btn.disabled = true; btn.textContent = '儲存中';
  try { for (const e of replace) await Api.deleteEvent(e.id); await Api.saveEvent(ev); closeSheet(); render(); toast(replace.length ? '已更新' : '已記錄'); }
  catch (e) { btn.disabled = false; btn.textContent = '儲存'; toast(e.message, true); }
}
const timeField = (id, label, ms) => `<div class="f full"><div class="lbl">${label}</div><input type="datetime-local" id="${id}" value="${localInput(ms)}"></div>`;
const readTime = id => { const v = $('#' + id).value; const t = v ? new Date(v).getTime() : NaN; return isNaN(t) ? null : t; };
const windInfo = e => Stats.isBox(e) ? `上鍊盒 ${e.hours}h` : e.turns ? `${e.turns} 圈` : '';
function bodyWind(wid, box) {
  if (box == null) { const e = evOf(wid).filter(x => x.type === 'wind').sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0]; box = !!e && Stats.isBox(e); }   // 預設跟上次一樣
  $('#body').innerHTML = lastLine(wid, 'wind', '上鍊', e => windInfo(e) ? ` · ${windInfo(e)}` : '') + `<div class="wm"><button data-b="0" class="${box ? '' : 'on'}">手動</button><button data-b="1" class="${box ? 'on' : ''}">上鍊盒</button></div>
    <div class="fg">${timeField('t', box ? '開始時間' : '上鍊時間', Date.now())}
    ${box ? '<div class="f full"><div class="lbl">小時</div><input id="bh" inputmode="decimal" value="8"></div>' : '<div class="f full"><div class="lbl">圈數</div><input id="turns" inputmode="numeric" placeholder="40"></div>'}</div>
    <div class="btns"><button class="btn pri" id="save">儲存</button></div>`;
  document.querySelectorAll('.wm button').forEach(b => b.onclick = () => bodyWind(wid, b.dataset.b === '1'));
  $('#save').onclick = () => { const t = readTime('t'); if (t == null) return toast('時間不對', true);
    const h = box ? parseFloat($('#bh').value) : 0;
    if (box && !(h > 0 && h <= 240)) return toast('時數不對', true);
    save($('#save'), Object.assign({ id: uid(), watchId: wid, type: 'wind', at: new Date(t).toISOString() }, box ? { hours: String(h) } : { turns: $('#turns').value.replace(/\D/g, '') })); };
}
// 今天這支錶已記過的配戴／上鍊（Gary 12/11：記完再點進來要看得到，免得忘記）
const todayOf = (wid, type) => S.events.filter(e => e.watchId === wid && e.type === type && dayStart(Date.parse(e.at)) === dayStart(Date.now())).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
const hm = iso => { const d = new Date(iso); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
// 對時／上鍊／調時間（Gary 12/11）：今天記過就列今天的；今天沒記就顯示上一次
function lastLine(wid, type, act, info) {
  const done = todayOf(wid, type);
  if (done.length) return `<div class="kv today"><span>今天已${act}</span><b>${done.map(e => hm(e.at) + info(e)).join('　')}</b></div>`;
  const e = S.events.filter(x => x.watchId === wid && x.type === type).sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];
  if (!e) return '';
  const d = new Date(e.at);
  return `<div class="kv today"><span>上次${act}</span><b>${d.getMonth() + 1}/${d.getDate()} ${hm(e.at)}${info(e)}</b></div>`;
}
function bodyWear(wid) {
  const start = Date.now();   // 開始戴預設當下（Gary 12/23）
  const done = todayOf(wid, 'wear');
  $('#body').innerHTML = (done.length ? `<div class="kv today"><span>今天已記錄</span><b>${done.map(e => `${hm(e.at)} · ${e.hours}h`).join('　')}</b></div>` : '') + `<div class="fg">${timeField('t', '開始戴', start)}
    <div class="f full"><div class="lbl">戴了幾小時</div><input id="hrs" inputmode="decimal" value="8"></div></div>
    <div class="btns"><button class="btn pri" id="save">儲存</button></div>`;
  $('#save').onclick = () => { const t = readTime('t'), h = parseFloat($('#hrs').value);
    if (t == null || !(h > 0 && h <= 72)) return toast('時間或時數不對', true);
    const old = S.events.filter(e => e.watchId === wid && e.type === 'wear' && dayStart(Date.parse(e.at)) === dayStart(t));
    save($('#save'), { id: uid(), watchId: wid, type: 'wear', at: new Date(t).toISOString(), hours: String(h) }, old); };
}
function bodySet(wid) {
  $('#body').innerHTML = lastLine(wid, 'set', '調時間', () => '') + `<div class="fg">${timeField('t', '調準的時間', Date.now())}</div>
    <div class="btns"><button class="btn pri" id="save">儲存</button></div>`;
  $('#save').onclick = () => { const t = readTime('t'); if (t == null) return toast('時間不對', true);
    save($('#save'), { id: uid(), watchId: wid, type: 'set', at: new Date(t).toISOString() }); };
}

// 單錶畫面點錶名：這隻錶的紀錄（可刪）＋編輯
// 日差走勢（Gary 12/28 選 A）：每兩次相鄰對時之間的日差連成折線、每點標數字和日期；刻度固定在左邊，圖可左右滑，打開停在最新
function trendIv(w) {
  const iv = [];
  w.stats.segs.forEach(s => { for (let i = 1; i < s.pts.length; i++) { const a = s.pts[i - 1], b = s.pts[i]; if (b.t - a.t >= 216e5) iv.push({ t: b.t, r: rateOf(w, (b.o - a.o) / ((b.t - a.t) / 864e5)) }); } });
  return iv;
}
function drawTrend(w) {
  const box = $('#trs'), iv = trendIv(w);
  if (!box) return;
  const H = 212, T = 26, B = 44, n = iv.length, W = Math.max(box.clientWidth, n * 50), c = W / n;   // 一點至少 50px，數字才不會擠
  const raw = Math.max(1, ...iv.map(v => v.r)) - Math.min(-1, ...iv.map(v => v.r)), step = [1, 2, 5, 10, 20, 50, 100].find(s => raw / s <= 7) || Math.ceil(raw / 7);
  const hi = Math.ceil(Math.max(1, ...iv.map(v => v.r)) / step) * step, lo = Math.floor(Math.min(-1, ...iv.map(v => v.r)) / step) * step;
  const x = i => c * (i + 0.5), y = r => T + (hi - r) / (hi - lo) * (H - T - B), d = t => { const z = new Date(t); return `${z.getMonth() + 1}/${z.getDate()}`; };
  let ax = '', g = '';
  for (let k = lo; k <= hi; k += step) {
    ax += `<text x="24" y="${y(k) + 4}" text-anchor="end" font-size="11" fill="#a58c6a">${k > 0 ? '+' + k : k < 0 ? '−' + -k : 0}</text>`;
    g += `<line x1="0" x2="${W}" y1="${y(k)}" y2="${y(k)}" stroke="${k ? '#33261a' : '#7a6042'}"/>`;
  }
  g += `<polyline points="${iv.map((v, i) => x(i) + ',' + y(v.r)).join(' ')}" fill="none" stroke="#e3bf7f" stroke-width="1.3" opacity=".45"/>`;
  g += iv.map((v, i) => {   // 高點標上面、低點標下面，避開折線
    const p = iv[i - 1] || iv[i + 1] || v, q = iv[i + 1] || iv[i - 1] || v, up = v.r * 2 >= p.r + q.r;
    return `<circle cx="${x(i)}" cy="${y(v.r)}" r="4.5" fill="${rateColor(v.r)}" stroke="#17110d" stroke-width="1.5"/><text class="tv" x="${x(i)}" y="${y(v.r) + (up ? -10 : 20)}" text-anchor="middle" font-size="14" font-weight="700" fill="#f1dcb0" stroke="#1c1410" stroke-width="3" paint-order="stroke">${fmtRate(v.r)}</text><text x="${x(i)}" y="${H - 4}" text-anchor="middle" font-size="11" fill="#a58c6a">${d(v.t)}</text>`; }).join('');
  $('#tra').innerHTML = `<svg width="30" height="${H}">${ax}</svg>`;
  box.innerHTML = `<svg width="${W}" height="${H}">${g}</svg>`;
  box.scrollLeft = W;
}
function openTrend(wid) {
  const w = withStats(watchOf(wid)), st = w.stats;
  const d = t => { const z = new Date(t); return `${z.getMonth() + 1}/${z.getDate()}`; };
  const segs = st.segs.filter(s => s.pts.some(p => !p.set)).reverse();
  openSheet(head(w.name, true) + `<div class="trend-big"><span class="v" style="color:${rateColor(rateOf(w))}">${fmtRate(rateOf(w))}</span><span class="u">${unitOf(w)}</span></div>
    ${trendIv(w).length ? '<div class="trend"><div id="tra"></div><div id="trs"></div></div>' : ''}
    <div class="hist">${segs.map(s => `<div class="hi"><div><div class="ty">${d(s.pts[0].t)} – ${d(s.pts[s.pts.length - 1].t)}</div><div class="d">${s.pts.filter(p => !p.set).length} 次對時</div></div><b style="color:${rateColor(rateOf(w, s.rate))}">${fmtRate(rateOf(w, s.rate))} ${unitOf(w)}</b></div>`).join('') || '<div class="hi"><span class="d">—</span></div>'}</div>`);
  bindClose();
  drawTrend(w);
}

function openWatch(wid) {
  const w = watchOf(wid);
  const evs = evOf(wid).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const detail = e => e.type === 'sync' ? fmtOffset(+e.offset) + (e.reset === '1' ? ' ↺' : '') : e.type === 'wear' ? e.hours + 'h' : e.type === 'wind' ? windInfo(e) : '';
  openSheet(head(w.name, true) + `<div class="hist">${evs.map(e => `<div class="hi"><div><div class="ty">${TYPE_NAME[e.type] || e.type}</div><div class="d">${fmtWhen(e.at)}</div></div><b>${esc(detail(e))}</b><button class="del" data-id="${e.id}">${I.x}</button></div>`).join('') || '<div class="hi"><span class="d">—</span></div>'}</div>
    <div class="btns"><button class="btn" id="edit">編輯錶款資料</button></div>`);
  bindClose();
  $('#edit').onclick = () => openEditWatch(wid);
  document.querySelectorAll('.hi .del').forEach(b => b.onclick = async () => {
    const e = evs.find(x => x.id === b.dataset.id);
    if (!confirm(`刪除 ${fmtWhen(e.at)} 的${TYPE_NAME[e.type]}紀錄？`)) return;
    try { await Api.deleteEvent(e.id); render(); openWatch(wid); } catch (err) { toast(err.message, true); }
  });
}

// 新增／編輯錶款
function openEditWatch(wid) {
  const w = wid ? Object.assign({}, watchOf(wid)) : { id: uid(), style: 'baton', hands: 1, cx: 512, cy: 512, R: 230 };
  let img = null;
  const f = (id, label, val, ph, cls = '', mode = '') => `<div class="f ${cls}"><div class="lbl">${label}</div><input id="${id}" value="${esc(val || '')}" placeholder="${ph}" ${mode ? `inputmode="${mode}"` : ''}></div>`;
  openSheet(head(wid ? '編輯錶款' : '新增錶') + `
    <label class="photo" id="photo">${w.img ? `<img src="${esc(imgSrc(w))}" alt="">` : I.cam}<input type="file" accept="image/*" id="file"></label>
    <div class="fg">${f('brand', '品牌', w.brand, 'SEIKO')}${f('model', '型號', w.model, 'SPB143')}
      ${f('series', '系列', w.series, 'Prospex')}${f('caliber', '機芯', w.caliber, '6R35')}
      <div class="f"><div class="lbl">機芯類型</div><select id="mv">${Object.entries(MV_NAME).map(([k, t]) => `<option value="${k}" ${(w.mv || 'auto') === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      ${f('pr', '動力儲存（小時）', w.pr, '70', '', 'numeric')}
      <div class="f"><div class="lbl">官方精準度（s/d）</div><div class="pm">+<input id="sp" value="${esc(w.specPlus || '')}" inputmode="numeric" placeholder="25">−<input id="sm" value="${esc(w.specMinus || '')}" inputmode="numeric" placeholder="15"></div></div>
      <div class="f"><div class="lbl">購入日期</div><input type="date" id="pur" value="${esc(w.purchase || '')}"></div><div class="f"><div class="lbl" id="svcL">${isQ(w) ? '上次換電池' : '上次保養'}</div><input type="date" id="svc" value="${esc(w.lastService || '')}"></div></div>
    <div class="tog" id="tg" style="margin-top:14px"><span>畫指針</span><span class="sw ${+w.hands ? 'on' : ''}" id="sw"></span></div>
    <div class="btns">${wid ? '<button class="btn warn" id="ret">移除</button>' : ''}<button class="btn pri" id="save">儲存</button></div>`);
  bindClose();
  $('#sheet #mv').onchange = e => { $('#svcL').textContent = e.target.value === 'quartz' ? '上次換電池' : '上次保養'; };
  $('#tg').onclick = () => { w.hands = +w.hands ? 0 : 1; $('#sw').classList.toggle('on', !!w.hands); };
  const onFile = async e => {
    const file = e.target.files[0]; if (!file) return;
    try { img = await prepImage(file); $('#photo').innerHTML = `<img src="${img}" alt=""><input type="file" accept="image/*" id="file">`; $('#file').onchange = onFile; }
    catch (err) { toast('讀不到這張圖', true); }
  };
  $('#file').onchange = onFile;
  const doSave = async (btn, extra) => {
    const v = id => $('#sheet #' + id).value.trim();   // 只找表單裡的欄位（頁首 logo 也叫 #brand）
    Object.assign(w, { brand: v('brand').toUpperCase(), model: v('model').toUpperCase(), series: v('series'), caliber: v('caliber'),
      pr: v('pr').replace(/\D/g, ''), specPlus: v('sp').replace(/\D/g, ''), specMinus: v('sm').replace(/\D/g, ''), purchase: v('pur'), lastService: v('svc'), mv: v('mv') === 'auto' ? '' : v('mv') }, extra || {});
    w.name = [w.brand, w.model].filter(Boolean).join(' ');
    if (!w.name) return toast('請填品牌或型號', true);
    delete w.stats;
    btn.disabled = true;
    try { const s = await Api.saveWatch(w, img); closeSheet(); if (!wid) { S.cur = s.id; } render(); toast(extra ? '已移除' : '已儲存'); }
    catch (err) { btn.disabled = false; toast(err.message, true); }
  };
  $('#save').onclick = () => doSave($('#save'));
  if (wid) $('#ret').onclick = () => { if (confirm(`把 ${w.name} 從錶盒移除？紀錄會保留。`)) doSave($('#ret'), { retired: '1' }); };
}

// 錶圖：縮成 800 見方 PNG，把照片四周的黑底去掉（從邊緣往內找接近黑色的連續區域）
function prepImage(file) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => {
      const N = 800, c = document.createElement('canvas'); c.width = c.height = N;
      const g = c.getContext('2d'), s = Math.min(im.width, im.height);
      g.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, N, N);
      const d = g.getImageData(0, 0, N, N), p = d.data, seen = new Uint8Array(N * N), stack = [];
      const dark = i => Math.max(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]) < 26;
      for (let i = 0; i < N; i++) [i, (N - 1) * N + i, i * N, i * N + N - 1].forEach(k => { if (dark(k)) { seen[k] = 1; stack.push(k); } });
      if (stack.length > N * 2) {   // 四周大多是黑底才去背
        while (stack.length) {
          const k = stack.pop(), x = k % N, y = (k / N) | 0;
          p[k * 4 + 3] = 0;
          [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].forEach(([a, b]) => { if (a >= 0 && b >= 0 && a < N && b < N) { const j = b * N + a; if (!seen[j] && dark(j)) { seen[j] = 1; stack.push(j); } } });
        }
        g.putImageData(d, 0, 0);
      }
      resolve(c.toDataURL('image/png'));
      URL.revokeObjectURL(im.src);
    };
    im.onerror = reject;
    im.src = URL.createObjectURL(file);
  });
}

// 設定（點標題）：後端網址、通關密碼
function openSettings() {
  openSheet(head('設定') + `<div class="fg">
    <div class="f full"><div class="lbl">後端網址</div><input id="api" value="${esc(S.settings.apiUrl)}" placeholder="https://script.google.com/macros/s/…/exec"></div>
    <div class="f full"><div class="lbl">通關密碼</div><input id="pass" type="password" value="${esc(S.settings.pass)}"></div></div>
    <div class="btns"><button class="btn pri" id="save">儲存</button></div>`);
  bindClose();
  $('#save').onclick = async () => {
    S.settings.apiUrl = $('#api').value.trim(); S.settings.pass = $('#pass').value;
    localStorage.setItem(LS_SET, JSON.stringify(S.settings));
    closeSheet(); await boot();
  };
}

/* ───────── 啟動 ───────── */
async function boot() {
  try { await Api.load(); }
  catch (e) {
    toast(e.message, true);
    if (/密碼/.test(e.message)) openSettings();
  }
  render();
  if (online() && !S.settings.pass) openSettings();
}
$('#B1').onclick = () => show(1);
$('#B2').onclick = () => show(2);
$('#B3').onclick = () => { S.calM = 0; show(3); };
$('#brand').onclick = openSettings;
renderDock();
show(+(Q.get('v') || localStorage.getItem(LS_VIEW) || 1));
boot().then(() => {
  show(S.view);
  const sh = Q.get('sheet');   // 預覽截圖用
  if (sh === 'sync' || sh === 'wind' || sh === 'wear' || sh === 'set') openRecord(sh, Q.get('w') || undefined);
  if (sh === 'add') openEditWatch();
  if (sh === 'watch') openWatch(Q.get('w') || S.cur);
  if (sh === 'trend') openTrend(Q.get('w') || S.cur);
  if (sh === 'day') openDay(dayStart(Date.now()));
});
tickHands(id => S.watches.find(w => w.id === id));
// 回到 App 時更新（每分鐘也重算一次，讓偏差、剩餘動力跟著走）
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('#dim').classList.contains('show')) { if (online()) boot(); else render(); } });
setInterval(() => { if (!$('#dim').classList.contains('show')) render(); }, 60000);
// 自動更新（照鹿角蕨）：主畫面捷徑常拿舊快取，開啟／切回 App 時比對線上 index.html 的 app.js 版本號，有新版就重新載入；正在填記錄時不打斷
const LIVE_V = +((document.querySelector('script[src*="app.js?v="]') || {}).src || '').split('v=')[1] || 0;
async function checkUpdate() {
  if (location.protocol === 'file:' || $('#dim').classList.contains('show')) return;
  try {
    const t = await (await fetch('./?t=' + Date.now(), { cache: 'no-store' })).text();
    const v = +((/app\.js\?v=(\d+)/.exec(t) || [])[1] || 0);
    if (v > LIVE_V) location.reload();
  } catch (e) { /* 離線就算了 */ }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
checkUpdate();
