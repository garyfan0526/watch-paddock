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

    // 剩餘動力：最後一次上鍊（當作上滿）或配戴結束（自動上鍊，當作上滿）起算
    let full = null;
    evs.forEach(e => {
      const t = Date.parse(e.at);
      let f = null;
      if (e.type === 'wind') f = t;
      if (e.type === 'wear') f = Math.min(now, t + (+e.hours || 0) * HOUR);
      if (f != null && f <= now && (full == null || f > full)) full = f;
    });
    const left = full != null && pr ? Math.max(0, pr - (now - full) / HOUR) : null;
    const stopAt = full != null && pr ? full + pr * HOUR : null;  // 推算停錶的時間（指針停在這裡）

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

  const api = { segments, slope, watchStats, offsetFromTap, previewSync, minuteSlip, DAY, HOUR };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Stats = api;
})(this);
