// Watch Paddock — 日差計算（純計算，不碰畫面；node 也能跑測試）
// 對時（sync）＝一個量測點；調時間（set）＝開新的一段，起點偏差 0；對時時勾「已把錶調準」＝量完後也開新的一段
(function (root) {
  const DAY = 864e5, HOUR = 36e5, MIN_SPAN = 6 * HOUR;   // 兩點至少隔 6 小時才算日差
  const isOn = v => v === true || v === 1 || v === '1' || v === 'true';

  function segments(evs) {
    const segs = [];
    let cur = null;
    evs.filter(e => e.type === 'sync' || e.type === 'set')
      .map(e => Object.assign({}, e, { t: Date.parse(e.at) }))
      .sort((a, b) => a.t - b.t)
      .forEach(e => {
        if (e.type === 'set') { cur = { pts: [{ t: e.t, o: 0, set: true }] }; segs.push(cur); return; }
        if (!cur) { cur = { pts: [] }; segs.push(cur); }
        cur.pts.push({ t: e.t, o: +e.offset, id: e.id });
        if (isOn(e.reset)) { cur = { pts: [{ t: e.t, o: 0, set: true }] }; segs.push(cur); }
      });
    return segs;
  }

  // 最小平方法斜率（秒／天）；點太少或時間太短回 null
  function slope(pts) {
    if (pts.length < 2) return null;
    const span = pts[pts.length - 1].t - pts[0].t;
    if (span < MIN_SPAN) return null;
    const xs = pts.map(p => (p.t - pts[0].t) / DAY), ys = pts.map(p => p.o);
    const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
    let num = 0, den = 0;
    xs.forEach((x, i) => { num += (x - mx) * (ys[i] - my); den += (x - mx) * (x - mx); });
    return den ? num / den : null;
  }
  const spanOf = pts => pts.length ? pts[pts.length - 1].t - pts[0].t : 0;

  // 剩餘動力（12/29 改）：平放每小時扣 1 小時，配戴／上鍊盒按時數補、最多補到滿；手動上鍊 40 圈（或沒填圈數）算滿，不到按比例
  // WEAR 6：SPB381 12/8–12/28 沒停過，反推每小時至少要補這麼多；BOX 4：還沒實測的暫定值；對時／調時間代表錶還在走，至少留 ALIVE 小時
  const WEAR = 6, BOX = 4, FULL_TURNS = 40, ALIVE = 12;
  const isBox = e => e.type === 'wind' && +e.hours > 0;
  function reserve(evs, now, pr) {
    if (!pr) return { left: null, stopAt: null };
    const list = evs.map(e => Object.assign({}, e, { t: Date.parse(e.at) })).filter(e => e.t <= now);
    const charges = list.filter(e => e.type === 'wear' || isBox(e)).map(e => ({ a: e.t, b: Math.min(now, e.t + (+e.hours || 0) * HOUR), g: isBox(e) ? BOX : WEAR }));
    const winds = list.filter(e => e.type === 'wind' && !isBox(e));
    if (!charges.length && !winds.length) return { left: null, stopAt: null };
    const times = [...new Set([...list.map(e => e.t), ...charges.map(c => c.b), now])].sort((a, b) => a - b);
    let L = 0, zero = times[0];
    times.forEach((t, i) => {
      if (i) {
        const p = times[i - 1], h = (t - p) / HOUR, g = Math.max(0, ...charges.filter(c => c.a <= p && c.b >= t).map(c => c.g));
        if (g) L = Math.min(pr, L + g * h);
        else { if (L > 0 && L <= h) zero = p + L * HOUR; L = Math.max(0, L - h); }
      }
      list.filter(e => e.t === t).forEach(e => {
        if (e.type === 'wind' && !isBox(e)) L = Math.min(pr, L + (+e.turns > 0 ? pr * e.turns / FULL_TURNS : pr));
        if (e.type === 'sync' || e.type === 'set') L = Math.max(L, Math.min(pr, ALIVE));
      });
    });
    return { left: L, stopAt: L > 0 ? now + L * HOUR : zero };
  }

  function watchStats(evs, now, pr) {
    now = now || Date.now();
    const segs = segments(evs);
    let wsum = 0, rsum = 0;
    segs.forEach(s => { s.rate = slope(s.pts); if (s.rate != null) { const d = spanOf(s.pts); wsum += d; rsum += s.rate * d; } });
    const rate = wsum ? rsum / wsum : null;                       // 全部紀錄，依每段時間長短加權
    const cur = segs[segs.length - 1] || null;
    const recent = cur ? cur.pts.filter(p => p.t >= now - 7 * DAY) : [];
    const rate7 = slope(recent);                                  // 目前這段的最近 7 天
    const drift = cur && cur.rate != null ? cur.rate : rate;      // 推算目前偏差用
    const last = cur && cur.pts.length ? cur.pts[cur.pts.length - 1] : null;
    const offsetAt = t => last ? last.o + (drift || 0) * (t - last.t) / DAY : null;

    const { left, stopAt } = reserve(evs, now, +pr);

    const syncs = evs.filter(e => e.type === 'sync').sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
    return { rate, rate7, drift, last, offsetAt, left, stopAt, segs, lastSync: syncs[0] || null, count: syncs.length };
  }

  // 錶上 hh:mm:00 對上手機時間 tapMs → 偏差秒數（錶盤 12 小時制，取最接近的那一圈）
  function offsetFromTap(tapMs, hh, mm) {
    const d = new Date(tapMs);
    const phone = ((d.getHours() * 60 + d.getMinutes()) * 60 + d.getSeconds() + d.getMilliseconds() / 1000) % 43200;
    let diff = ((hh % 12) * 60 + mm) * 60 - phone;
    diff = ((diff + 21600) % 43200 + 43200) % 43200 - 21600;
    return Math.round(diff * 10) / 10;
  }

  // 新一筆對時跟同一段上一個點比的日差（結果畫面用）
  function previewSync(evs, tapMs, offset) {
    const segs = segments(evs);
    const cur = segs[segs.length - 1];
    const prev = cur && cur.pts.length ? cur.pts.filter(p => p.t < tapMs).pop() : null;
    if (!prev) return { prev: null, rate: null };
    const dt = tapMs - prev.t;
    return { prev, rate: dt >= HOUR ? (offset - prev.o) / (dt / DAY) : null };
  }

  // 選錯分鐘：跟推算的偏差差了將近 60 秒（±20），少一分／多一分就對得上 → 回 1（多選一分）或 -1（少選一分），否則 0
  // 隔超過 14 天推算不準，不判斷
  function minuteSlip(evs, tapMs, offset) {
    const st = watchStats(evs, tapMs);
    if (!st.last || st.last.t >= tapMs || tapMs - st.last.t > 14 * DAY) return 0;
    const r = offset - st.offsetAt(tapMs);
    return Math.abs(Math.abs(r) - 60) <= 20 ? Math.sign(r) : 0;
  }

  const api = { segments, slope, watchStats, offsetFromTap, previewSync, minuteSlip, reserve, isBox, DAY, HOUR };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Stats = api;
})(this);
