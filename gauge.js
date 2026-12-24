// Watch Paddock — 錶盤指針＋日差儀表（胡桃木風）
const RATE_MAX = 30;
const PAL = ['#e3bf7f', '#c08d55', '#a5683c'];                       // ±10 內 黃銅／±20 內 干邑皮／超過 深焦皮（12/11 改主題色）
const rateColor = v => v == null ? '#b59a74' : PAL[Math.abs(v) <= 10 ? 0 : Math.abs(v) <= 20 ? 1 : 2];
const fmtRate = v => v == null ? '—' : (v > 0.05 ? '+' : v < -0.05 ? '−' : '±') + Math.abs(v).toFixed(1);
function fmtOffset(s) {
  if (s == null) return '—';
  const sign = s > 0.05 ? '+' : s < -0.05 ? '−' : '±', a = Math.abs(s);
  if (a >= 3600) { const h = Math.floor(a / 3600), m = Math.floor((a - h * 3600) / 60); return `${sign}${h}h${String(m).padStart(2, '0')}m`; }
  const m = Math.floor(a / 60), sec = a - m * 60;
  return sign + m + ':' + (sec < 10 ? '0' : '') + sec.toFixed(1);
}

function polar(cx, cy, r, deg) { const t = deg * Math.PI / 180; return [cx + r * Math.sin(t), cy - r * Math.cos(t)]; }
function arc(cx, cy, r, a0, a1) {
  if (a1 < a0) [a0, a1] = [a1, a0];
  const [x0, y0] = polar(cx, cy, r, a0), [x1, y1] = polar(cx, cy, r, a1);
  return `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
}
const sword = (w, len, tail, tip = 0.82) => `M ${-w / 2} ${tail} L ${-w / 2} ${-len * tip} L 0 ${-len} L ${w / 2} ${-len * tip} L ${w / 2} ${tail} Z`;
const baton = (w, len, tail) => `M ${-w / 2} ${tail} L ${-w / 2} ${-len + w / 2} Q 0 ${-len - w / 3} ${w / 2} ${-len + w / 2} L ${w / 2} ${tail} Z`;

// 指針外形依官網照片（2026-12-10 查證）：
//  spb  SPB381：時針、分針寬身斜肩尖頭＋寬配重尾；秒針五角夜光塊＋紅點；金色 GMT 針＋夜光三角
//  prx  PRX：粗方形切角棒針、兩面拋光＋白色夜光條、細長秒針
//  ham  Expedition：時針箭頭、分針劍形，米色夜光；秒針白色、米色三角針尖、尾端小圓
//  lghc HydroConquest L3.840.4.56.6（2026-12-11 查 Longines 官網大圖）：時針細桿＋菱形夜光塊＋短尖頭、短方尾；分針細長棒＋長夜光條＋尖頭；
//       秒針細銀針、針尖前段紅色、尾端寬圓匙
//  gsk  G-SHOCK GM-2100-1A（CASIO 官網大圖）：深藍針身＋灰白夜光，往外收尖；兩支都有寬的深藍配重尾；沒有秒針
//  srpd SRPD53：時針寬身斜肩＋細針尖、分針箭頭（SKX 式）；秒針銀色長端＋黑色短尾夜光圓點
const poly = pts => 'M ' + pts.map(p => p.map(v => v.toFixed(2)).join(' ')).join(' L ') + ' Z';
function handPair(outer, inner, steel, lume, edge = '#6f757d') {
  return `<path d="${outer}" fill="${steel}" stroke="${edge}" stroke-width="2"/><path d="${inner}" fill="${lume}"/>`;
}
function handsSVG(w, uid) {
  const R = +w.R || 230, steel = `url(#steel-${uid})`;
  let hour, minute, second, gmt = '';
  if (w.style === 'spb') {
    // 時針、分針都是寬身＋斜肩尖頭（像鑿子），反方向有寬的配重尾
    const LUME = '#e9f1df', r = v => v * R;
    const chisel = (hw, len, sh, thw, tail) => poly([[-thw * 0.55, tail], [-thw, tail - thw * 0.6], [-thw, 0], [-hw, -thw * 0.9], [-hw, -len + sh], [0, -len], [hw, -len + sh], [hw, -thw * 0.9], [thw, 0], [thw, tail - thw * 0.6], [thw * 0.55, tail]].map(p => p.map(r)));
    const lumeTip = (hw, from, len, sh) => poly([[-hw, -from], [-hw, -len + sh], [0, -len], [hw, -len + sh], [hw, -from]].map(p => p.map(r)));
    hour = handPair(chisel(0.088, 0.63, 0.075, 0.06, 0.25), lumeTip(0.058, 0.17, 0.585, 0.05), steel, LUME);
    minute = handPair(chisel(0.052, 0.97, 0.05, 0.045, 0.2), lumeTip(0.03, 0.26, 0.93, 0.03), steel, LUME);
    second = `<rect x="${r(-0.007)}" y="${r(-1.0)}" width="${r(0.014)}" height="${r(1.0)}" fill="#d5d9de"/>
      <path d="${poly([[-0.018, 0.45], [-0.018, 0], [0.018, 0], [0.018, 0.45]].map(p => p.map(r)))}" fill="#c3c8ce"/>
      <path d="${poly([[-0.045, -0.71], [-0.045, -0.88], [0, -0.94], [0.045, -0.88], [0.045, -0.71]].map(p => p.map(r)))}" fill="${LUME}" stroke="#b9bec4" stroke-width="${r(0.012)}" stroke-linejoin="round"/>
      <circle cx="0" cy="${r(-0.765)}" r="${r(0.028)}" fill="#d62d2d"/>`;
    if (w.gmtTz) gmt = `<g class="h-gmt"><rect x="${r(-0.007)}" y="${r(-0.98)}" width="${r(0.014)}" height="${r(0.98)}" fill="#d0a24c"/>
      <path d="M 0 ${r(-0.9)} L ${r(0.095)} ${r(-0.69)} L ${r(-0.095)} ${r(-0.69)} Z" fill="rgba(233,241,223,.9)" stroke="#d6a84f" stroke-width="${r(0.02)}" stroke-linejoin="round"/></g>`;
  } else if (w.style === 'ham') {
    const LUME = '#e6d3a8', EDGE = '#9aa0a7';
    const arrow = (s, hw, aw, tail, neck, len) => poly([[-hw * s, tail], [-hw * s, -neck], [-aw * s, -neck], [0, -len], [aw * s, -neck], [hw * s, -neck], [hw * s, tail]]);
    hour = handPair(arrow(1, 0.046 * R, 0.118 * R, 0.1 * R, 0.37 * R, 0.57 * R), arrow(1, 0.028 * R, 0.085 * R, -0.12 * R, 0.39 * R, 0.53 * R), steel, LUME, EDGE);
    minute = handPair(sword(0.086 * R, 0.88 * R, 0.1 * R, 0.86), sword(0.054 * R, 0.83 * R, -0.14 * R, 0.86), steel, LUME, EDGE);
    second = `<rect x="${-0.0055 * R}" y="${-0.86 * R}" width="${0.011 * R}" height="${1.12 * R}" fill="#eceae4"/>
      <path d="M 0 ${-0.96 * R} L ${0.024 * R} ${-0.85 * R} L ${-0.024 * R} ${-0.85 * R} Z" fill="${LUME}"/>
      <circle cx="0" cy="${0.27 * R}" r="${0.026 * R}" fill="none" stroke="#eceae4" stroke-width="${0.012 * R}"/>`;
  } else if (w.style === 'srpd') {
    const LUME = '#eef2e6';
    const blunt = (hw, tail, sh, len, tw) => poly([[-hw, tail], [-hw, -sh], [-tw, -len], [tw, -len], [hw, -sh], [hw, tail]]);
    // 時針：寬身 → 斜肩收窄 → 前端伸出一根細針尖
    const needle = poly([[-0.086, 0.12], [-0.086, -0.52], [-0.012, -0.565], [-0.007, -0.625], [0.007, -0.625], [0.012, -0.565], [0.086, -0.52], [0.086, 0.12]].map(p => p.map(v => v * R)));
    hour = handPair(needle, blunt(0.058 * R, -0.2 * R, 0.475 * R, 0.535 * R, 0.008 * R), steel, LUME);
    const arrowM = (hw, aw, tail, neck, len) => poly([[-hw, tail], [-hw, -neck], [-aw, -neck], [0, -len], [aw, -neck], [hw, -neck], [hw, tail]]);
    minute = handPair(arrowM(0.04 * R, 0.092 * R, 0.12 * R, 0.7 * R, 0.91 * R), arrowM(0.024 * R, 0.062 * R, -0.14 * R, 0.72 * R, 0.865 * R), steel, LUME);
    second = `<rect x="${-0.006 * R}" y="${-0.92 * R}" width="${0.012 * R}" height="${0.92 * R}" fill="#e3e6ea"/>
      <rect x="${-0.007 * R}" y="0" width="${0.014 * R}" height="${0.3 * R}" fill="#1d1f24"/>
      <circle cx="0" cy="${0.32 * R}" r="${0.042 * R}" fill="${LUME}" stroke="#c9ccd1" stroke-width="${0.012 * R}"/>`;
  } else if (w.style === 'prx') {
    // 粗方形棒針：切角平頭、短寬尾，兩個拋光切面（右半較暗），中間白色夜光條
    const r = v => v * R;
    const bar = (hw, len, tail) => { const c = hw * 0.6; return poly([[-hw + c, tail], [-hw, tail - c], [-hw, -len + c], [-hw + c, -len], [hw - c, -len], [hw, -len + c], [hw, tail - c], [hw - c, tail]].map(p => p.map(r))); };
    const half = (hw, len, tail) => { const c = hw * 0.6; return poly([[0, tail], [0, -len], [hw - c, -len], [hw, -len + c], [hw, tail - c], [hw - c, tail]].map(p => p.map(r))); };
    const strip = (hw, from, len) => `<rect x="${r(-hw)}" y="${r(-len)}" width="${r(2 * hw)}" height="${r(len - from)}" rx="${r(hw * 0.6)}" fill="#f6f8f4"/>`;
    const one = (hw, len, tail, from) => `<path d="${bar(hw, len, tail)}" fill="${steel}" stroke="#7f858d" stroke-width="2"/><path d="${half(hw, len, tail)}" fill="rgba(30,40,55,.22)"/>${strip(hw * 0.4, from, len - hw * 0.9)}`;
    hour = one(0.054, 0.6, 0.14, 0.2);
    minute = one(0.046, 0.9, 0.13, 0.26);
    second = `<rect x="${r(-0.0055)}" y="${r(-0.97)}" width="${r(0.011)}" height="${r(0.97)}" fill="#e4e7ea"/><rect x="${r(-0.013)}" y="0" width="${r(0.026)}" height="${r(0.2)}" fill="#d3d7dc"/>`;
  } else if (w.style === 'lghc') {
    const r = v => v * R, P = pts => poly(pts.map(p => p.map(r))), LUME = '#eef0e8', EDGE = '#7f858d';
    // 時針：桿 → 菱形夜光塊 → 桿 → 斜切尖頭；反方向短方尾
    const hb = 0.034;
    hour = `<path d="${P([[-0.05, 0.19], [-0.05, 0.03], [-hb, 0], [-hb, -0.27], [-0.105, -0.41], [-hb, -0.55], [-hb, -0.6], [0, -0.65], [hb, -0.6], [hb, -0.55], [0.105, -0.41], [hb, -0.27], [hb, 0], [0.05, 0.03], [0.05, 0.19]])}" fill="${steel}" stroke="${EDGE}" stroke-width="2"/>
      <path d="${P([[0, -0.3], [-0.072, -0.41], [0, -0.52], [0.072, -0.41]])}" fill="${LUME}"/>`;
    // 分針：長棒＋長夜光條、尖頭；反方向短寬尾
    minute = `<path d="${P([[-0.046, 0.17], [-0.046, 0.03], [-0.034, 0], [-0.034, -0.83], [0, -0.91], [0.034, -0.83], [0.034, 0], [0.046, 0.03], [0.046, 0.17]])}" fill="${steel}" stroke="${EDGE}" stroke-width="2"/>
      <path d="${P([[-0.018, -0.3], [-0.018, -0.81], [0, -0.855], [0.018, -0.81], [0.018, -0.3]])}" fill="${LUME}"/>`;
    // 秒針：細銀針、前段紅色；尾端寬圓匙
    second = `<rect x="${r(-0.008)}" y="${r(-0.93)}" width="${r(0.016)}" height="${r(0.93)}" fill="#e4e7ea"/>
      <rect x="${r(-0.0085)}" y="${r(-0.93)}" width="${r(0.017)}" height="${r(0.14)}" fill="#c8202a"/>
      <path d="M ${r(-0.016)} 0 L ${r(-0.055)} ${r(0.12)} L ${r(-0.055)} ${r(0.26)} Q 0 ${r(0.32)} ${r(0.055)} ${r(0.26)} L ${r(0.055)} ${r(0.12)} L ${r(0.016)} 0 Z" fill="#dfe2e6" stroke="#8f959c" stroke-width="1.5"/>`;
  } else if (w.style === 'gsk') {
    const r = v => v * R, P = pts => poly(pts.map(p => p.map(r))), NAVY = '#1c2638', LUME = '#c9cec7', EDGE = '#3b4658';
    // 時針：寬身往外收、斜切尖頭；分針：較長、收成尖頭；兩支都有寬的深藍配重尾（照官網大圖）
    hour = `<path d="${P([[-0.09, 0.04], [-0.13, 0.3], [0.13, 0.3], [0.09, 0.04], [0.095, -0.06], [0.07, -0.5], [0, -0.62], [-0.07, -0.5], [-0.095, -0.06]])}" fill="${NAVY}" stroke="${EDGE}" stroke-width="2"/>
      <path d="${P([[-0.062, -0.13], [-0.047, -0.49], [0, -0.57], [0.047, -0.49], [0.062, -0.13]])}" fill="${LUME}"/>`;
    minute = `<path d="${P([[-0.1, 0.04], [-0.14, 0.32], [0.14, 0.32], [0.1, 0.04], [0.075, -0.06], [0.045, -0.78], [0, -0.87], [-0.045, -0.78], [-0.075, -0.06]])}" fill="${NAVY}" stroke="${EDGE}" stroke-width="2"/>
      <path d="${P([[-0.048, -0.16], [-0.029, -0.77], [0, -0.83], [0.029, -0.77], [0.048, -0.16]])}" fill="${LUME}"/>`;
    second = '';
  } else if (w.style === 'baton') {
    hour = `<path d="${baton(0.05 * R, 0.6 * R, 0.1 * R)}" fill="${steel}" stroke="#8d939b" stroke-width="2"/><path d="${baton(0.018 * R, 0.52 * R, -0.1 * R)}" fill="#f3f6ee"/>`;
    minute = `<path d="${baton(0.04 * R, 0.92 * R, 0.1 * R)}" fill="${steel}" stroke="#8d939b" stroke-width="2"/><path d="${baton(0.014 * R, 0.84 * R, -0.12 * R)}" fill="#f3f6ee"/>`;
    second = `<rect x="${-0.006 * R}" y="${-0.97 * R}" width="${0.012 * R}" height="${1.2 * R}" fill="#e4e7ea"/>`;
  } else {   // 新增的錶：通用劍形
    hour = `<path d="${sword(0.08 * R, 0.56 * R, 0.1 * R)}" fill="${steel}" stroke="#7d838b" stroke-width="2"/><path d="${sword(0.048 * R, 0.48 * R, -0.08 * R)}" fill="#eef3e6"/>`;
    minute = `<path d="${sword(0.06 * R, 0.9 * R, 0.1 * R)}" fill="${steel}" stroke="#7d838b" stroke-width="2"/><path d="${sword(0.032 * R, 0.82 * R, -0.08 * R)}" fill="#eef3e6"/>`;
    second = `<rect x="${-0.008 * R}" y="${-0.95 * R}" width="${0.016 * R}" height="${1.18 * R}" fill="#d9dde2"/>`;
  }
  if (w.gmtTz && !gmt) {
    gmt = `<g class="h-gmt"><rect x="${-0.006 * R}" y="${-0.8 * R}" width="${0.012 * R}" height="${0.8 * R}" fill="#c9a55a"/><path d="M 0 ${-1.0 * R} L ${0.05 * R} ${-0.8 * R} L ${-0.05 * R} ${-0.8 * R} Z" fill="#d8b56a" stroke="#8a6a2a" stroke-width="2"/></g>`;
  }
  return `<g transform="translate(${+w.cx || 512} ${+w.cy || 512})" filter="url(#shadow-${uid})">${gmt}
    <g class="h-hour">${hour}</g><g class="h-min">${minute}</g><g class="h-sec">${second}</g>
    <circle r="${0.04 * R}" fill="${steel}" stroke="#6b7078" stroke-width="2"/><circle r="${0.012 * R}" fill="#555a60"/></g>`;
}

// 沒有錶圖時畫一個簡單錶盤
function plainDial() {
  let s = `<circle cx="512" cy="512" r="300" fill="#c9ccd1"/><circle cx="512" cy="512" r="282" fill="#15110e"/>`;
  for (let i = 0; i < 60; i++) {
    const big = i % 5 === 0, [x0, y0] = polar(512, 512, big ? 232 : 258, i * 6), [x1, y1] = polar(512, 512, 272, i * 6);
    s += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${big ? '#e8e2d4' : '#6d655a'}" stroke-width="${big ? 10 : 3}"/>`;
  }
  return s;
}

// 儀表：外圈 −30 ~ +30 s/d；opts.numbers 刻度數字、opts.readout 下方日差數字
// 照實際錶徑縮放錶圖（官網錶殼直徑 mm、照片裡錶殼半徑 px）；以 42.5mm 顯示成半徑 380px 為基準
const CASE = { spb381: [42.0, 350.5], prx: [40, 362], expedition: [41, 403.5], srpd53: [42.5, 372.5],
  longines: [44, 383], gshock: [44.4, 380], applewatch: [44, 469] };   // 浪琴 44mm（賣場規格，官網已下架）、GM-2100 寬 44.4mm（CASIO 官網）、Apple Watch S5 高 44mm（Apple 官網）
const caseScale = w => { const c = CASE[w.id]; return c && w.img ? (c[0] * 380 / 42.5) / c[1] : 1; };
function gaugeSVG(w, uid, opts = {}) {
  const o = Object.assign({ numbers: true, readout: false }, opts);
  // 石英錶刻度環用 s/月（日差太小）；智慧錶照樣畫刻度環，只是沒有日差指針（12/11 Gary）
  const C = 600, Rr = 560, SW = 135, Q = w.mv === 'quartz', rate = !w.stats || w.stats.rate == null ? null : Q ? w.stats.rate * 30 : w.stats.rate;
  const ang = v => Math.max(-1, Math.min(1, v / RATE_MAX)) * SW;
  let ring = `<path d="${arc(C, C, Rr, -SW, SW)}" stroke="#2b211a" stroke-width="12" fill="none"/>`;
  for (let v = -30; v <= 30; v += 2.5) {
    const major = v % 10 === 0, a = ang(v);
    const [x0, y0] = polar(C, C, Rr + 24, a), [x1, y1] = polar(C, C, Rr + (major ? 58 : 40), a);
    ring += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${major ? '#e3bf7f' : '#8a6c47'}" stroke-width="${major ? 5 : 3}"/>`;
    if (major && o.numbers) {
      const [tx, ty] = polar(C, C, Rr + 100, a);
      ring += `<text x="${tx}" y="${ty}" text-anchor="middle" dominant-baseline="central" style="font:500 36px 'Playfair Display';fill:#b59a74">${v > 0 ? '+' + v : v}</text>`;
    }
  }
  if (rate != null && w.mv !== 'smart') {
    const a = ang(rate);
    ring += `<path d="${arc(C, C, Rr, 0, a)}" stroke="#a8834c" stroke-width="12" fill="none"/>`;
    const [tx, ty] = polar(C, C, Rr - 6, a), [lx, ly] = polar(C, C, Rr - 52, a - 3.2), [rx, ry] = polar(C, C, Rr - 52, a + 3.2);
    ring += `<path d="M ${tx} ${ty} L ${lx} ${ly} L ${rx} ${ry} Z" fill="#f5d697"/>`;
  }
  const readout = o.readout && w.mv !== 'smart' ? `<text x="${C}" y="1172" text-anchor="middle" style="font:700 96px 'Playfair Display';fill:${rateColor(rate)}">${fmtRate(rate)}</text>
      <text x="${C}" y="1232" text-anchor="middle" style="font:500 38px 'Playfair Display';fill:#b59a74;letter-spacing:4px">${Q ? 's/月' : 's/d'}</text>` : '';
  const face = w.img ? `<image href="${typeof imgSrc === 'function' ? imgSrc(w) : w.img}" x="0" y="0" width="1024" height="1024" filter="url(#ishadow-${uid})"/>` : plainDial();
  const hands = w.img && !(+w.hands) ? '' : handsSVG(w.img ? w : Object.assign({}, w, { cx: 512, cy: 512, R: 250 }), uid);
  return `<svg class="gauge" viewBox="-150 -100 1500 1360" data-watch="${w.id}">
    <defs>
      <linearGradient id="steel-${uid}" x1="0" x2="1"><stop offset="0" stop-color="#f4f6f8"/><stop offset="0.5" stop-color="#b9bfc6"/><stop offset="1" stop-color="#e6e9ec"/></linearGradient>
      <filter id="shadow-${uid}" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="7" dy="10" stdDeviation="7" flood-opacity="0.55"/></filter>
      <filter id="ishadow-${uid}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="18" stdDeviation="18" flood-opacity="0.35"/></filter>
    </defs>
    ${ring}<g transform="translate(88 88)"><g transform="translate(${+w.cx || 512} ${+w.cy || 512}) scale(${caseScale(w).toFixed(4)}) translate(${-(+w.cx || 512)} ${-(+w.cy || 512)})">${face}<g class="dt"></g>${hands}</g></g>${readout}
  </svg>`;
}

// 日期窗（Gary 12/24）：內建錶圖上的日期是畫死的，蓋掉後照錶上時間重寫；座標是 1024 錶圖的像素
// r＝蓋掉的範圍 [x, y, 寬, 高]、at＝旋轉中心與角度；t＝文字 [x 中心, 基線 y, 字級, 兩位數寬, 一位數寬]。Hamilton 沒有日期
const DATEWIN = {
  spb381: { r: [615.5, 624.5, 43, 27.3], rot: [637, 637.3, 44], bg: '#0d0d12', fg: '#c9cdd8', t: [637, 648.4, 31, 34, 29] },
  prx: { r: [670, 497, 46, 33.5], bg: '#fdfdfd', fg: '#0b0b0b', t: [693, 527.6, 38.5, 41, 24] },
  srpd53: { r: [599, 499.5, 118, 32], bg: '#f3f3f3', fg: '#161616', t: [693, 527.4, 35, 40, 35], day: [633, 527.4, 35, 57] },
  longines: { r: [650.5, 495, 43, 30.5], bg: '#fcfcfc', fg: '#0b0b0b', t: [671.5, 522.8, 36, 38, 0] },
  applewatch: { r: [488.5, 743, 42.5, 62], bg: '#efe7ea', fg: '#2a2a2a', tall: [509.7, 756.3] },
  gshock: { r: [574, 558.5, 92, 38.5], bg: '#212025', fg: '#b4b6a2', lcd: 1 },
};
const DAY3 = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
// GM-2100 液晶上排是 3×5 點陣（照官網大圖的 6.30）：每列 3 格
const DOTROW = ['75557', '13111', '71747', '71717', '55711', '74717', '74757', '71111', '75757', '75717'];   // 由上到下 5 列，每列是 3 位元（4 2 1）
const dot35 = (n, x) => [...DOTROW[n]].map((v, row) => [4, 2, 1].map((b, k) => +v & b ? `<rect x="${(x + k * 5.2 + (4 - row) * 0.45).toFixed(2)}" y="${561 + row * 7}" width="4.4" height="6"/>` : '').join('')).join('');
// Apple Watch 錶面的瘦長粗體數字：筆畫中心線，寬 9、高 46.4（1 較窄）
const TALL = [
  'M0 5Q0 0 4.5 0T9 5V41.4Q9 46.4 4.5 46.4T0 41.4Z', 'M-1.5 5.5Q3 5 3 0V48.7', 'M0 13V5Q0 0 4.5 0T9 5V12Q9 17 5 25L0 38V46.4H11.3', 'M0 10V5Q0 0 4.5 0T9 5V16Q9 22 3.5 22Q9 22 9 28V41.4Q9 46.4 4.5 46.4T0 41.4V36',
  'M7 48.7V0L-0.5 34H11.5', 'M10.5 0H0.5V20Q9 15 9 26V41.4Q9 46.4 4.5 46.4T0 41.4V36', 'M9 10V5Q9 0 4.5 0T0 5V41.4Q0 46.4 4.5 46.4T9 41.4V25Q9 20 4.5 20T0 25', 'M-1.5 0H9.5L3 48.7',
  'M4.5 22Q0 22 0 16V5Q0 0 4.5 0T9 5V16Q9 22 4.5 22T0 28V41.4Q0 46.4 4.5 46.4T9 41.4V28Q9 22 4.5 22', 'M0 36.4V41.4Q0 46.4 4.5 46.4T9 41.4V5Q9 0 4.5 0T0 5V21.4Q0 26.4 4.5 26.4T9 21.4'];
const tall = (v, cx, y, fg) => { const ds = [...String(v)], wd = ds.map(d => d === '1' ? 3 : 9), tot = wd.reduce((a, b) => a + b, 0) + (ds.length - 1) * 7.5; let x = cx - tot / 2;
  return `<g fill="none" stroke="${fg}" stroke-width="4.6" stroke-linejoin="miter">${ds.map((d, i) => { const s = `<path transform="translate(${x} ${y})" d="${TALL[d]}"/>`; x += wd[i] + 7.5; return s; }).join('')}</g>`; };
const dateWin = w => /^assets\//.test(w.img || '') ? DATEWIN[w.id] : null;
function dateHTML(w, t) {
  const c = dateWin(w); if (!c) return '';
  const D = t.getDate(), [x, y, W, H] = c.r;
  let s = `<rect x="${x}" y="${y}" width="${W}" height="${H}" fill="${c.bg}"/>`;
  if (c.lcd) {   // 月.日，小數點佔下面兩格
    const M = t.getMonth() + 1, x0 = 594.5, P = 5.2;
    s += `<g fill="${c.fg}">${M > 9 ? dot35(1, x0 - 4 * P) : ''}${dot35(M % 10, x0)}<rect x="${x0 + 4 * P + 0.45}" y="582" width="4.4" height="6"/><rect x="${x0 + 4 * P}" y="589" width="4.4" height="6"/>${dot35(Math.floor(D / 10), x0 + 6 * P)}${dot35(D % 10, x0 + 10 * P)}</g>`;
  } else if (c.tall) {
    s += tall(D, c.tall[0], c.tall[1], c.fg);
  } else {
    const tx = ([cx, by, fs, len], v, fg) => `<text x="${cx}" y="${by}" text-anchor="middle"${len ? ` textLength="${len}" lengthAdjust="spacingAndGlyphs"` : ''} style="font:500 ${fs}px 'Helvetica Neue',Helvetica,Arial,sans-serif;fill:${fg}">${v}</text>`;
    if (c.day) { const d = t.getDay(); s += tx(d === 5 ? [c.day[0], c.day[1], c.day[2], 46] : c.day, DAY3[d], d === 0 ? '#d3202c' : d === 6 ? '#1f86c9' : c.fg); }   // Seiko 星期盤：週六藍、週日紅
    s += tx([c.t[0], c.t[1], c.t[2], D > 9 ? c.t[3] : c.t[4]], D, c.fg);
  }
  return c.rot ? `<g transform="rotate(${c.rot[2]} ${c.rot[0]} ${c.rot[1]})">${s}</g>` : s;
}

let gaugeSeq = 0;
function mountGauge(el, w, opts) { el.innerHTML = gaugeSVG(w, w.id + '-' + (++gaugeSeq), opts); }

// 指針走時：錶上時間＝手機時間＋推算偏差；秒針每秒 6 跳（21600 vph）
const tzHour = (tz, d) => { try { return +new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hourCycle: 'h23' }).format(d); } catch (e) { return d.getUTCHours(); } };
// 已停（機械錶動力用完）：指針、目前偏差都停在推算停錶那一刻（Gary 12/14）
function liveAt(w, now) {
  const sa = w.stats && w.stats.stopAt, mech = w.mv !== 'quartz' && w.mv !== 'smart';
  return mech && sa != null && sa <= now ? sa : now;
}
function tickHands(watchOf) {
  const now = Date.now();
  document.querySelectorAll('svg.gauge').forEach(svg => {
    const w = watchOf(svg.dataset.watch); if (!w) return;
    const at = liveAt(w, now);
    const off = w.stats && w.stats.offsetAt(at);
    const t = new Date(at + (off || 0) * 1000);
    let s = t.getSeconds() + t.getMilliseconds() / 1000; s = Math.floor(s * 6) / 6;
    // 日期跟著錶上時間走，停錶就停在那一天
    const dt = svg.querySelector('.dt'), dk = t.toDateString();
    if (dt && dt.dataset.d !== dk) { dt.dataset.d = dk; dt.innerHTML = dateHTML(w, t); }
    const m = t.getMinutes() + s / 60, h = (t.getHours() % 12) + m / 60;
    const set = (sel, deg) => { const g = svg.querySelector(sel); if (g) g.setAttribute('transform', `rotate(${deg})`); };
    set('.h-sec', s * 6); set('.h-min', m * 6); set('.h-hour', h * 30);
    if (w.gmtTz) set('.h-gmt', (tzHour(w.gmtTz, t) + m / 60) * 15);
  });
  const clk = document.getElementById('clock');
  if (clk) { const d = new Date(now); clk.textContent = [d.getHours(), d.getMinutes(), d.getSeconds()].map(n => String(n).padStart(2, '0')).join(':'); }
  requestAnimationFrame(() => tickHands(watchOf));
}
