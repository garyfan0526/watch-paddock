const S = require('../stats.js'), assert = require('assert');
const D = S.DAY, H = S.HOUR, t0 = Date.parse('2026-12-01T00:00:00Z');
const at = ms => new Date(ms).toISOString();
let ok = 0; const t = (n, f) => { f(); ok++; console.log('ok', n); };

t('set + syncs → 線性日差', () => {
  const ev = [{ type: 'set', at: at(t0) }];
  for (let i = 1; i <= 5; i++) ev.push({ type: 'sync', at: at(t0 + i * D), offset: 3.4 * i });
  const s = S.watchStats(ev, t0 + 5 * D + H, 72);
  assert(Math.abs(s.rate - 3.4) < 1e-9); assert(Math.abs(s.offsetAt(t0 + 6 * D) - 3.4 * 6) < 1e-9);
});
t('一個點 → 沒有日差', () => {
  const s = S.watchStats([{ type: 'sync', at: at(t0), offset: 5 }], t0 + D);
  assert.strictEqual(s.rate, null); assert.strictEqual(s.offsetAt(t0 + D), 5);
});
t('間隔太短不算', () => {
  const s = S.watchStats([{ type: 'sync', at: at(t0), offset: 0 }, { type: 'sync', at: at(t0 + 2 * H), offset: 1 }], t0 + 3 * H);
  assert.strictEqual(s.rate, null);
});
t('調時間切段，依長短加權', () => {
  const ev = [{ type: 'set', at: at(t0) }, { type: 'sync', at: at(t0 + 3 * D), offset: 30 },   // 10 s/d 共 3 天
    { type: 'set', at: at(t0 + 3 * D + H) }, { type: 'sync', at: at(t0 + 4 * D + H), offset: -2 }]; // -2 s/d 共 1 天
  const s = S.watchStats(ev, t0 + 5 * D);
  assert(Math.abs(s.rate - (10 * 3 + -2 * 1) / 4) < 1e-9);
  assert(Math.abs(s.drift - -2) < 1e-9);
});
t('對時勾已調準 → 開新段', () => {
  const ev = [{ type: 'sync', at: at(t0), offset: 0 }, { type: 'sync', at: at(t0 + 2 * D), offset: 20, reset: '1' }];
  const s = S.watchStats(ev, t0 + 2 * D + H);
  assert(Math.abs(s.rate - 10) < 1e-9); assert.strictEqual(s.offsetAt(t0 + 2 * D), 0);
});
t('12 小時制對時', () => {
  const d = new Date(2026, 11, 10, 13, 42, 0, 0).getTime();          // 手機 13:42:00.000
  assert.strictEqual(S.offsetFromTap(d - 12400, 13, 42), 12.4);       // 錶快 12.4 秒
  assert.strictEqual(S.offsetFromTap(d - 12400, 1, 42), 12.4);        // 輸入 1 點也一樣
  assert.strictEqual(S.offsetFromTap(d + 8100, 13, 42), -8.1);        // 錶慢
  const m = new Date(2026, 11, 10, 23, 59, 58, 0).getTime();          // 跨午夜
  assert.strictEqual(S.offsetFromTap(m, 0, 0), 2);
});
t('剩餘動力', () => {
  const ev = [{ type: 'wind', at: at(t0) }, { type: 'wear', at: at(t0 + 10 * H), hours: 8 }];
  const s = S.watchStats(ev, t0 + 30 * H, 41);
  assert(Math.abs(s.left - (41 - 12)) < 1e-9);
  assert.strictEqual(S.watchStats([], t0, 41).left, null);
  assert.strictEqual(s.stopAt, t0 + 18 * H + 41 * H);   // 配戴結束 + 動力儲存
  assert.strictEqual(S.watchStats([], t0, 41).stopAt, null);
});
t('結果畫面預覽日差', () => {
  const ev = [{ type: 'set', at: at(t0) }, { type: 'sync', at: at(t0 + 3 * D), offset: 2.2 }];
  const p = S.previewSync(ev, t0 + 6 * D, 12.4);
  assert(Math.abs(p.rate - 3.4) < 1e-9); assert.strictEqual(p.prev.o, 2.2);
});
t('動力按小時累加', () => {
  const r = (ev, h, pr = 80) => S.reserve(ev.map(e => Object.assign({}, e, { at: at(t0 + e.h * H) })), t0 + h * H, pr), near = (a, b) => assert(Math.abs(a - b) < 1e-6, a + ' ≠ ' + b);
  near(r([{ type: 'wind', h: 0 }], 30).left, 50);                          // 沒填圈數＝滿
  near(r([{ type: 'wind', h: 0, turns: '20' }], 0).left, 40);              // 一半圈數＝一半
  near(r([{ type: 'wind', h: 0, hours: '8' }], 8).left, 32);               // 上鍊盒 8 小時不會滿
  near(r([{ type: 'wind', h: 0, hours: '8' }], 4).left, 16);               // 還在轉
  near(r([{ type: 'wear', h: 0, hours: '1' }], 1).left, 6);                // 只戴 1 小時不再當成滿鍊
  near(r([{ type: 'wind', h: 0 }, { type: 'wind', h: 10, hours: '20' }], 30).left, 80);   // 補到滿為止
  const st = r([{ type: 'wind', h: 0, hours: '8' }], 100); near(st.left, 0); near(st.stopAt, t0 + 40 * H);   // 停在用完那一刻
  near(r([{ type: 'wind', h: 0, hours: '8' }, { type: 'sync', h: 100, offset: 3 }], 104).left, 8);           // 對時代表還在走
});
t('選錯分鐘', () => {   // Hamilton 12/16–12/28 的實際數字
  const T = s => Date.parse('2026-12-' + s + ':00+08:00');
  const ev = [{ type: 'set', at: at(T('16T08:02')) }, { type: 'sync', at: at(T('21T12:38')), offset: 13.3 }];
  assert.strictEqual(S.minuteSlip(ev, T('28T17:32'), 102.4), 1);
  assert.strictEqual(S.minuteSlip(ev, T('28T17:32'), 42.4), 0);
  assert.strictEqual(S.minuteSlip(ev, T('28T17:32'), -17.6), -1);
  assert.strictEqual(S.minuteSlip(ev, T('28T17:32'), 600), 0);
  assert.strictEqual(S.minuteSlip(ev, T('16T08:02') + 40 * D, 160), 0);
  assert.strictEqual(S.minuteSlip([], T('28T17:32'), 60), 0);
});
console.log(ok + ' passed');
