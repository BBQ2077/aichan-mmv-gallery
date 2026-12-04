// ===== 將軍 CHECKMATE：Canvas 逐幀引擎（每幀 = 歌曲時間 t 的純函數）=====
const W = 1920, H = 1080;
const PAL = { black: '#0b0a0c', ink: '#141114', cream: '#efe6d2', paper: '#e9dfc8', crimson: '#9e1b24',
  blood: '#c22a2f', gold: '#c9a24a', goldL: '#e8c873', navy: '#1d2f6b', white: '#fffaf0' };
const IMG = {}, CUT = {};
let BEATS = null, PHASE = 0, LYR = null;

// ---------- 數學 ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, p) => a + (b - a) * p;
const E = {
  lin: p => p,
  out: p => 1 - Math.pow(1 - p, 3),
  in: p => p * p * p,
  io: p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2,
  expo: p => p >= 1 ? 1 : 1 - Math.pow(2, -10 * p),          // 先快後慢
  sine: p => -(Math.cos(Math.PI * p) - 1) / 2,
};
function hash(n) { let x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function noise1(t, seed = 0) { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f);
  return lerp(hash(i + seed * 101.3), hash(i + 1 + seed * 101.3), u) * 2 - 1; }
const prog = (t, t0, t1, e = E.lin) => e(clamp((t - t0) / Math.max(1e-6, t1 - t0)));
const step = (t, fps = 12) => Math.floor(t * fps) / fps;   // 抽幀感（12fps / 8fps）

// ---------- 節拍時間 ----------
function BT(bar, beat = 0) {
  const b = BEATS.beats, mi = (b[b.length - 1] - b[0]) / (b.length - 1);
  const x = PHASE + bar * 4 + beat;
  if (x <= 0) return b[0] + x * mi;
  if (x >= b.length - 1) return b[b.length - 1] + (x - b.length + 1) * mi;
  const i = Math.floor(x), f = x - i;
  return b[i] + (b[i + 1] - b[i]) * f;
}
const BEATLEN = () => (BEATS.beats[BEATS.beats.length - 1] - BEATS.beats[0]) / (BEATS.beats.length - 1);

// ---------- 載入 ----------
async function listDir(path, ext) {
  const html = await (await fetch(path)).text();
  return [...html.matchAll(/href="([^"]+)"/g)].map(m => decodeURIComponent(m[1])).filter(f => f.endsWith(ext));
}
async function loadImg(url) {
  for (let i = 0; ; i++) { try { const im = new Image(); im.src = url; await im.decode(); return im; }
    catch (e) { if (i > 10) throw new Error('load fail ' + url); await new Promise(r => setTimeout(r, 300 * (i + 1))); } } }
async function loadAll() {
  BEATS = await (await fetch('/analysis/beats.json')).json();
  PHASE = BEATS.downbeat_phase || 0;
  LYR = await (await fetch('/analysis/lyrics_timed.json')).json();
  const fonts = [new FontFace('Qiji', 'url(/assets/fonts/qiji-combo.ttf)'),
                 new FontFace('GenWan', 'url(/assets/fonts/genwan/GenWanMin2TW-SB.otf)'),
                 new FontFace('GenWanL', 'url(/assets/fonts/genwan/GenWanMin2TW-L.otf)')];
  for (const f of fonts) { await f.load(); document.fonts.add(f); }
  // 底圖先放尺寸佔位，建完時間軸後只解碼這個 worker 時段會用到的圖（省記憶體，多開不爆）
  const sizes = await (await fetch('/assets/web/img_sizes.json')).json();
  for (const [k, [w, h]] of Object.entries(sizes)) IMG[k] = { width: w, height: h, ph: true };
  const cuts = await listDir('/assets/web/cut/', '.png');
  await Promise.all(cuts.map(async f => CUT[f.replace('.png', '')] = await loadImg('/assets/web/cut/' + f)));
  await loadActorMeta();
  buildTextures();
}
const USES = [];   // {name, t0, t1}
function useImg(name, t0, t1) { USES.push({ name, t0, t1 }); }
async function loadImagesFor(ranges) {   // ranges: [[a,b],...]
  const need = new Set(USES.filter(u => ranges.some(([a, b]) => u.t1 >= a && u.t0 <= b)).map(u => u.name));
  for (const k in IMG) if (!IMG[k].ph && !need.has(k)) { const im = IMG[k]; BAKED.delete(im); IMG[k] = { width: im.width, height: im.height, ph: true }; }
  await Promise.all([...need].map(async n => { if (IMG[n] && IMG[n].ph) IMG[n] = await loadImg('/assets/web/img/' + n + '.jpg'); }));
  return need.size + await loadActorsFor(ranges);
}

// ---------- 紋理 ----------
let GRAIN = [], PAPER = null, VIG = null, HALFTONE = null, INK = null;
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function buildTextures() {
  for (let k = 0; k < 4; k++) {
    const c = mk(512, 512), g = c.getContext('2d'), d = g.createImageData(512, 512);
    for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (hash(i * 0.37 + k * 999) - .5) * 200;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0); GRAIN.push(c);
  }
  // 紙紋：低頻斑駁
  PAPER = mk(W / 4, H / 4); { const g = PAPER.getContext('2d'), d = g.createImageData(W / 4, H / 4);
    for (let y = 0; y < H / 4; y++) for (let x = 0; x < W / 4; x++) { const i = (y * W / 4 + x) * 4;
      const v = 128 + 40 * (noise1(x / 9 + y * 0.31, 3) * .5 + noise1(y / 7 + x * .13, 7) * .5) + (hash(i) - .5) * 30;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0); }
  VIG = mk(W, H); { const g = VIG.getContext('2d');
    const r = g.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * 1.05);
    r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,0.72)'); g.fillStyle = r; g.fillRect(0, 0, W, H); }
  HALFTONE = mk(12, 12); { const g = HALFTONE.getContext('2d'); g.fillStyle = 'rgba(0,0,0,0.22)';
    g.beginPath(); g.arc(6, 6, 2.4, 0, 7); g.fill(); }
  INK = mk(256, 256); { const g = INK.getContext('2d'), d = g.createImageData(256, 256);   // 印章粗糙遮罩
    for (let i = 0; i < d.data.length; i += 4) { const a = hash(i * 1.7) > .78 ? 255 : 0;
      d.data[i + 3] = a; } g.putImageData(d, 0, 0); }
}

// ---------- 畫圖：鏡頭 ----------
// cam: {cx, cy（圖上 0..1 的中心點）, z（1 = cover）, r（旋轉 rad）, x, y（畫面位移 px）}
// ctx.filter 在軟體 canvas 每幀都要逐像素重算（實測一幀 ~1 秒），改成每張圖每種濾鏡只算一次
const BAKED = new WeakMap();
function bake(im, filter) {
  if (!filter) return im;
  let m = BAKED.get(im); if (!m) BAKED.set(im, m = new Map());
  let c = m.get(filter);
  if (!c) { c = mk(im.width, im.height); const q = c.getContext('2d'); q.filter = filter; q.drawImage(im, 0, 0); m.set(filter, c); }
  return c;
}
function drawCam(g, im, cam, opt = {}) {
  if (!im || im.ph) return;
  im = bake(im, opt.filter);
  const s = Math.max(W / im.width, H / im.height) * (cam.z || 1);
  g.save();
  if (opt.alpha != null) g.globalAlpha = opt.alpha;
  g.translate(W / 2 + (cam.x || 0), H / 2 + (cam.y || 0));
  if (cam.r) g.rotate(cam.r);
  if (opt.flip) g.scale(-1, 1);
  g.scale(s, s);
  g.drawImage(im, -im.width * (cam.cx ?? .5), -im.height * (cam.cy ?? .5));
  g.restore();
}
const camLerp = (a, b, p) => ({ cx: lerp(a.cx ?? .5, b.cx ?? .5, p), cy: lerp(a.cy ?? .5, b.cy ?? .5, p),
  z: lerp(a.z ?? 1, b.z ?? 1, p), r: lerp(a.r || 0, b.r || 0, p), x: lerp(a.x || 0, b.x || 0, p), y: lerp(a.y || 0, b.y || 0, p) });

// 貼零件（去背 PNG）：中心 x,y（px），高 h（px），旋轉、透明、描黑邊
function part(g, im, x, y, h, opt = {}) {
  const s = h / im.height, w = im.width * s;
  g.save(); g.translate(x, y); if (opt.r) g.rotate(opt.r); if (opt.flip) g.scale(-1, 1);
  if (opt.alpha != null) g.globalAlpha = opt.alpha;
  if (opt.shadow) { g.shadowColor = opt.shadow; g.shadowBlur = opt.shadowBlur || 30; }
  g.drawImage(bake(im, opt.filter), -w * (opt.ax ?? .5), -h * (opt.ay ?? .5), w, h);
  g.restore();
}
// 沿路徑移動（貝茲 / 折線），多子幀動態模糊
function pathPt(pts, p) {
  if (pts.length === 3) { const [a, b, c] = pts, q = 1 - p;   // 二次貝茲
    return [q * q * a[0] + 2 * q * p * b[0] + p * p * c[0], q * q * a[1] + 2 * q * p * b[1] + p * p * c[1]]; }
  if (pts.length === 4) { const [a, b, c, d] = pts, q = 1 - p;
    return [q * q * q * a[0] + 3 * q * q * p * b[0] + 3 * q * p * p * c[0] + p * p * p * d[0],
            q * q * q * a[1] + 3 * q * q * p * b[1] + 3 * q * p * p * c[1] + p * p * p * d[1]]; }
  return [lerp(pts[0][0], pts[1][0], p), lerp(pts[0][1], pts[1][1], p)];
}
function partPath(g, im, t, t0, t1, pts, h, opt = {}) {
  if (t < t0 - .5 && !opt.hold) return;
  const e = opt.ease || E.out, blur = opt.blur ?? 5, sh = 1 / 30;
  const p = prog(t, t0, t1, e);
  if (p <= 0 && !opt.before) return;
  const n = (p > 0 && p < 1) ? blur : 1;
  for (let k = 0; k < n; k++) {
    const pk = n === 1 ? p : prog(t - sh * k / n, t0, t1, e);
    const [x, y] = pathPt(pts, pk);
    const r = opt.r ? (typeof opt.r === 'function' ? opt.r(pk) : opt.r) : 0;
    part(g, im, x, y, h, { ...opt, r, alpha: (opt.alpha ?? 1) * (n === 1 ? 1 : (k === 0 ? .55 : .45 / (n - 1))) });
  }
}

// ---------- 線條一筆筆長出來 ----------
function polyLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
function growLine(g, pts, p, st = {}) {
  if (p <= 0) return;
  const L = polyLen(pts);
  g.save(); g.strokeStyle = st.color || PAL.crimson; g.lineWidth = st.w || 6; g.lineCap = 'round'; g.lineJoin = 'round';
  if (st.dash) g.setLineDash(st.dash);
  if (st.glow) { g.shadowColor = st.glow; g.shadowBlur = 18; }
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  let acc = 0, target = L * clamp(p), tip = pts[0];
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + seg >= target) { const f = (target - acc) / seg;
      tip = [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]; g.lineTo(tip[0], tip[1]); break; }
    g.lineTo(pts[i][0], pts[i][1]); acc += seg; tip = pts[i];
  }
  g.stroke(); g.restore();
  return tip;
}
function smoothPts(ctrl, n = 60) { const out = []; for (let i = 0; i <= n; i++) out.push(pathPt(ctrl, i / n)); return out; }
function arrow(g, pts, p, st = {}) {
  const tip = growLine(g, pts, p, st);
  if (p >= .98 && tip) { const a = pts[pts.length - 2], b = pts[pts.length - 1], ang = Math.atan2(b[1] - a[1], b[0] - a[0]), s = st.head || 34;
    g.save(); g.fillStyle = st.color || PAL.crimson; g.beginPath(); g.moveTo(b[0] + Math.cos(ang) * s * .4, b[1] + Math.sin(ang) * s * .4);
    g.lineTo(b[0] + Math.cos(ang + 2.6) * s, b[1] + Math.sin(ang + 2.6) * s); g.lineTo(b[0] + Math.cos(ang - 2.6) * s, b[1] + Math.sin(ang - 2.6) * s);
    g.closePath(); g.fill(); g.restore(); }
}
function ringMark(g, x, y, r, p, st = {}) {   // 手繪圈：一圈多一點，略歪
  const pts = []; for (let i = 0; i <= 80; i++) { const a = -2 + i / 80 * Math.PI * 2.25, rr = r * (1 + .06 * Math.sin(i / 7) + i / 80 * .08);
    pts.push([x + Math.cos(a) * rr * (st.ax ?? 1.08), y + Math.sin(a) * rr * (st.ay ?? .92)]); }
  growLine(g, pts, p, { w: 5, ...st });
}
function zigzag(x0, y0, x1, y1, n, amp, seed = 1) {   // 裂縫 / 閃電折線
  const pts = [[x0, y0]];
  for (let i = 1; i < n; i++) { const f = i / n, nx = -(y1 - y0), ny = x1 - x0, L = Math.hypot(nx, ny), o = (hash(i + seed * 17) - .5) * 2 * amp;
    pts.push([lerp(x0, x1, f) + nx / L * o, lerp(y0, y1, f) + ny / L * o]); }
  pts.push([x1, y1]); return pts;
}

// ---------- 文字 ----------
// 以筆畫實際範圍置中畫字（齊伋體等字身寬不對稱的字型）；回傳實際落點
function inkPos(q, s, x, y) {
  q.textAlign = 'left'; q.textBaseline = 'alphabetic'; const m = q.measureText(s);
  return [x - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2];
}
function txt(g, s, x, y, o = {}) {
  g.save(); g.font = `${o.weight || ''} ${o.size || 48}px ${o.font || 'GenWan'}`.trim();
  g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'middle';
  if (o.ls) g.letterSpacing = o.ls + 'px';
  if (o.alpha != null) g.globalAlpha = o.alpha;
  const ink = o.ink ?? ((o.font === 'Qiji') && (o.align || 'center') === 'center' && (o.base || 'middle') === 'middle');
  if (ink) [x, y] = inkPos(g, s, x, y);
  if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = o.shadowBlur || 24; }
  if (o.stroke) { g.lineWidth = o.stroke; g.strokeStyle = o.strokeColor || PAL.black; g.lineJoin = 'round'; g.strokeText(s, x, y); }
  g.fillStyle = o.color || PAL.cream; g.fillText(s, x, y);
  g.restore();
}
// 逐字打出（橫）：chars 依 times 出現；新字有 0.12s 落下
function typeH(g, s, x, y, t, times, o = {}) {
  g.save(); g.font = `${o.size || 46}px ${o.font || 'GenWan'}`;
  const chars = [...s]; const ws = chars.map(c => g.measureText(c).width + (o.gap ?? 4));
  let tot = ws.reduce((a, b) => a + b, 0), cx = o.align === 'left' ? x : x - tot / 2;
  g.restore();
  chars.forEach((c, i) => { const ti = times[i] ?? times[times.length - 1];
    if (t >= ti && c !== ' ') { const p = prog(t, ti, ti + .12, E.out);
      const col = (o.red && o.red.includes(i)) ? PAL.blood : (o.color || PAL.cream);
      txt(g, c, cx + ws[i] / 2, y - (1 - p) * 16, { ...o, align: 'center', color: col, alpha: p * (o.alpha ?? 1) }); }
    cx += ws[i]; });
}
// 直排逐字
function typeV(g, s, x, y, t, times, o = {}) {
  const size = o.size || 50; let cy = y;
  [...s].forEach((c, i) => { const ti = times[i] ?? 0;
    if (c === ' ') { cy += size * .5; return; }
    if (t >= ti) { const p = prog(t, ti, ti + .15, E.out);
      txt(g, c, x, cy + size / 2 - (1 - p) * 14, { ...o, size, alpha: p * (o.alpha ?? 1) }); }
    cy += size * 1.08; });
}
// 單字重擊：放大縮回 + 位移殘影
function slam(g, s, x, y, t, t0, o = {}) {
  if (t < t0) return;
  const p = prog(t, t0, t0 + .14, E.out), sc = lerp(o.from || 1.35, 1, p);
  g.save(); g.translate(x, y); g.scale(sc, sc);
  if (p < 1) txt(g, s, -18 * (1 - p), 0, { ...o, alpha: .35 * (1 - p), color: o.ghost || PAL.blood });
  txt(g, s, 0, 0, { ...o, alpha: (o.alpha ?? 1) * clamp(p * 3) });
  g.restore();
}

// ---------- 印章 / 標籤 / 計數 ----------
function stamp(g, s, x, y, t, t0, o = {}) {
  if (t < t0) return;
  const p = prog(t, t0, t0 + .1, E.out), sc = lerp(1.7, 1, p), size = o.size || 64;
  const c = mk(1, 1).getContext('2d'); c.font = `${size}px ${o.font || 'Qiji'}`;
  const w = c.measureText(s).width + size * .7, h = size * 1.45;
  const off = mk(Math.ceil(w + 20), Math.ceil(h + 20)), q = off.getContext('2d');
  q.strokeStyle = o.color || PAL.blood; q.lineWidth = size * .09; q.strokeRect(10 + size * .06, 10 + size * .06, w - size * .12, h - size * .12);
  q.font = c.font; q.fillStyle = o.color || PAL.blood;
  if (o.ls) q.letterSpacing = o.ls + 'px';
  q.fillText(s, ...inkPos(q, s, 10 + w / 2, 10 + h / 2));
  q.globalCompositeOperation = 'destination-out'; q.globalAlpha = .55;
  q.drawImage(INK, (o.seed || 0) % 200, 0, off.width, off.height, 0, 0, off.width, off.height);
  g.save(); g.translate(x, y); g.rotate(o.r ?? -0.08); g.scale(sc, sc); g.globalAlpha = (o.alpha ?? .92) * clamp(p * 2);
  if (o.plate) { g.fillStyle = o.plate === true ? 'rgba(10,8,10,.78)' : o.plate; g.fillRect(-off.width / 2 - 8, -off.height / 2 - 8, off.width + 16, off.height + 16); }
  g.drawImage(off, -off.width / 2, -off.height / 2); g.restore();
}
function tag(g, s, x, y, t, t0, o = {}) {   // 米白小標籤 + 引線
  if (t < t0) return;
  const p = prog(t, t0, t0 + .18, E.expo), size = o.size || 26;
  const cjk = /[㐀-鿿]/.test(s), sub = o.sub, ss = Math.round(size * .5);
  g.save(); g.font = `${size}px ${o.font || (cjk ? 'GenWan' : 'Georgia')}`; if (o.ls !== 0) g.letterSpacing = (o.ls ?? (cjk ? 6 : 3)) + 'px';
  let tw = g.measureText(s).width;
  if (sub) { g.save(); g.font = `${ss}px Georgia`; g.letterSpacing = '4px'; tw = Math.max(tw, g.measureText(sub).width); g.restore(); }
  const w = tw + size * 1.2, h = size * 1.7 + (sub ? ss * 1.3 : 0);
  if (o.to) { g.strokeStyle = o.line || PAL.cream; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + h / 2);
    g.lineTo(lerp(x, o.to[0], p), lerp(y + h / 2, o.to[1], p)); g.stroke();
    if (p > .95) { g.fillStyle = o.line || PAL.cream; g.beginPath(); g.arc(o.to[0], o.to[1], 6, 0, 7); g.fill(); } }
  g.beginPath(); g.rect(x, y, w * p, h); g.clip();
  g.fillStyle = o.bg || PAL.cream; g.fillRect(x, y, w, h);
  g.fillStyle = o.color || PAL.black; g.textBaseline = 'middle'; g.fillText(s, x + size * .6, y + size * .85 + 1);
  if (sub) { g.font = `${ss}px Georgia`; g.letterSpacing = '4px'; g.globalAlpha = .7; g.fillText(sub, x + size * .6, y + size * 1.7 + ss * .45); }
  g.restore();
}

// ---------- 特效 ----------
function flash(g, t, t0, dur = .25, color = '#fff', peak = 1) {
  if (t < t0 || t > t0 + dur) return;
  g.save(); g.globalAlpha = peak * Math.pow(1 - (t - t0) / dur, 2); g.fillStyle = color; g.fillRect(0, 0, W, H); g.restore();
}
function speedLines(g, t, o = {}) {   // 放射速度線（12fps 跳動）
  const st = Math.floor(t * 12), n = o.n || 110, cx = o.cx ?? W / 2, cy = o.cy ?? H / 2, inner = o.inner ?? .38;
  g.save(); g.fillStyle = o.color || '#000'; g.globalAlpha = o.alpha ?? 1;
  for (let i = 0; i < n; i++) { const a = (i + hash(st * 13 + i) * .8) / n * Math.PI * 2, wv = (.004 + hash(i * 7 + st) * .012);
    const r0 = Math.hypot(W, H) * (inner + hash(i + st * 3) * .18), r1 = Math.hypot(W, H);
    g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    g.lineTo(cx + Math.cos(a - wv) * r1, cy + Math.sin(a - wv) * r1); g.lineTo(cx + Math.cos(a + wv) * r1, cy + Math.sin(a + wv) * r1); g.fill(); }
  g.restore();
}
function streaks(g, t, o = {}) {   // 水平速度線
  const st = Math.floor(t * 12), n = o.n || 40;
  g.save(); g.fillStyle = o.color || PAL.cream; g.globalAlpha = o.alpha ?? .6;
  for (let i = 0; i < n; i++) { const y = hash(i * 3 + st) * H, len = 200 + hash(i + st * 7) * 900, x = (hash(i * 11 + st) * (W + len)) - len;
    g.fillRect(x, y, len, 1.5 + hash(i) * 4); }
  g.restore();
}
function particles(g, t, kind = 'dust', o = {}) {
  const n = o.n || 70;
  g.save();
  for (let i = 0; i < n; i++) {
    const s = hash(i * 9.1 + (o.seed || 0));
    if (kind === 'dust') { const x = (hash(i) * W + t * (8 + s * 20) + noise1(t * .3 + i, i) * 30) % W, y = (hash(i * 2) * H - t * (10 + s * 15) % H + H) % H;
      g.globalAlpha = (.25 + .5 * s) * (o.alpha ?? 1) * (.6 + .4 * Math.sin(t * 2 + i)); g.fillStyle = o.color || PAL.cream;
      g.beginPath(); g.arc(x, y, 1 + s * 2.6, 0, 7); g.fill(); }
    else if (kind === 'ember') { const life = 2.5 + s * 2, ph = ((t + s * 10) % life) / life, x = hash(i * 3) * W + noise1(t + i, 2) * 60, y = H + 20 - ph * (H + 80);
      g.globalAlpha = Math.sin(ph * Math.PI) * (o.alpha ?? 1); g.fillStyle = s > .5 ? PAL.goldL : '#ff7a2a';
      g.beginPath(); g.arc(x, y, 1.5 + s * 3, 0, 7); g.fill(); }
    else if (kind === 'gold') { const ph = (t * (.4 + s * .5) + s) % 1, x = hash(i * 5) * W + Math.sin(t + i) * 20, y = (o.up ? H - ph * H : ph * H);
      const tw = .5 + .5 * Math.sin(t * 9 + i * 3); g.globalAlpha = tw * (o.alpha ?? 1); g.fillStyle = PAL.goldL;
      g.beginPath(); g.arc(x, y, 1.2 + s * 3, 0, 7); g.fill(); }
    else if (kind === 'petal') { const life = 3 + s * 2.5, ph = ((t * (o.speed || 1) + s * 9) % life) / life, x = hash(i * 5) * (W + 200) - 100 + Math.sin(t * 1.3 + i) * 70 + ph * 160, y = -40 + ph * (H + 80);
      g.globalAlpha = (o.alpha ?? 1) * Math.min(1, Math.sin(ph * Math.PI) * 3); g.fillStyle = s < .55 ? PAL.crimson : (s < .8 ? PAL.cream : PAL.goldL);
      g.save(); g.translate(x, y); g.rotate(t * (1 + s * 3) + i); g.scale(1, .45 + .4 * Math.sin(t * 4 + i)); g.beginPath(); g.ellipse(0, 0, 7 + s * 9, 4 + s * 5, 0, 0, 7); g.fill(); g.restore(); }
    else if (kind === 'rain') { const st = Math.floor(t * 24), x = hash(i * 7 + st) * (W + 400) - 200, y = hash(i * 13 + st) * H;
      g.globalAlpha = .35 * (o.alpha ?? 1); g.strokeStyle = PAL.cream; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 40, y + 140); g.stroke(); }
  }
  g.restore();
}
function grade(g, color, mode = 'multiply', alpha = 1) { g.save(); g.globalCompositeOperation = mode; g.globalAlpha = alpha; g.fillStyle = color; g.fillRect(0, 0, W, H); g.restore(); }
function invert(g) { g.save(); g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.restore(); }
function halftone(g, alpha = 1) { g.save(); g.globalAlpha = alpha; g.fillStyle = g.createPattern(HALFTONE, 'repeat'); g.fillRect(0, 0, W, H); g.restore(); }
function finish(g, t, o = {}) {   // 每幀共通：紙紋、顆粒、暗角
  g.save();
  g.globalCompositeOperation = 'overlay'; g.globalAlpha = .16; g.drawImage(PAPER, 0, 0, W, H);
  g.globalAlpha = .07; const gr = GRAIN[Math.floor(t * 12) % 4];
  const ox = Math.floor(hash(Math.floor(t * 12)) * 512), oy = Math.floor(hash(Math.floor(t * 12) + 5) * 512);
  g.fillStyle = g.createPattern(gr, 'repeat'); g.translate(-ox, -oy); g.fillRect(ox, oy, W, H); g.translate(ox, oy);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = o.vig ?? 1; g.drawImage(VIG, 0, 0);
  g.restore();
}

// ---------- 分格 ----------
// panels: [{poly:[[x,y]...], draw:(g)=>{}}]；邊線白 12 + 黑 5
function panels(g, list, o = {}) {
  for (const pn of list) {
    g.save(); g.beginPath(); pn.poly.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip();
    g.fillStyle = PAL.black; g.fillRect(0, 0, W, H); pn.draw(g); g.restore();
  }
  for (const pn of list) {
    const path = () => { g.beginPath(); pn.poly.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
    g.save(); g.lineJoin = 'miter'; path(); g.strokeStyle = o.outer || PAL.black; g.lineWidth = o.w1 || 22; g.stroke();
    path(); g.strokeStyle = o.inner || PAL.cream; g.lineWidth = o.w2 || 10; g.stroke(); g.restore();
  }
}
function card(g, color) { g.save(); g.fillStyle = color; g.fillRect(0, 0, W, H); g.restore(); }
// 字挖空（KO）：色卡上挖出字，字裡透出 drawUnder
function koText(g, s, x, y, size, color, drawUnder, o = {}) {
  const off = mk(W, H), q = off.getContext('2d');
  q.fillStyle = color; q.fillRect(0, 0, W, H);
  q.globalCompositeOperation = 'destination-out'; q.font = `${size}px ${o.font || 'Qiji'}`;
  if (o.ls) q.letterSpacing = o.ls + 'px';
  q.fillText(s, ...inkPos(q, s, x, y));
  drawUnder(g); g.drawImage(off, 0, 0);
}
// 棋盤格線（一條條長出來）
function gridGrow(g, x, y, size, n, p, st = {}) {
  const lines = [];
  for (let i = 0; i <= n; i++) { lines.push([[x, y + i * size / n], [x + size, y + i * size / n]]); lines.push([[x + i * size / n, y], [x + i * size / n, y + size]]); }
  lines.forEach((ln, k) => growLine(g, ln, clamp(p * 1.6 - k / lines.length * .6) , { w: st.w || 2, color: st.color || PAL.cream }));
}
