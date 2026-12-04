// ===== 演員系統＋動作特效（全部是時間 t 的純函數）=====
const ACT = {}, FX = {};
let ACTMETA = {}, FXMETA = {};
async function loadActorMeta() {
  ACTMETA = await (await fetch('/assets/web/actor/meta.json')).json();
  for (const [k, v] of Object.entries(ACTMETA)) ACT[k] = { width: v.w, height: v.h, ph: true };
  FXMETA = await (await fetch('/assets/web/fx.json')).json();
  for (const [k, n] of Object.entries(FXMETA)) FX[k] = { n, frames: null };
}
const AUSES = [], FUSES = [];
const useAct = (n, t0, t1) => { if (!ACT[n]) throw new Error('missing actor ' + n); AUSES.push({ name: n, t0, t1 }); };
const useFx = (n, t0, t1) => { if (!FX[n]) throw new Error('missing fx ' + n); FUSES.push({ name: n, t0, t1 }); };
async function loadActorsFor(ranges) {
  const hit = u => ranges.some(([a, b]) => u.t1 >= a && u.t0 <= b);
  const na = new Set(AUSES.filter(hit).map(u => u.name)), nf = new Set(FUSES.filter(hit).map(u => u.name));
  for (const k in ACT) if (!ACT[k].ph && !na.has(k)) { const im = ACT[k]; BAKED.delete(im); ACT[k] = { width: im.width, height: im.height, ph: true }; }
  for (const k in FX) if (FX[k].frames && !nf.has(k)) FX[k].frames = null;
  await Promise.all([...na].map(async n => { if (ACT[n].ph) ACT[n] = await loadImg('/assets/web/actor/' + n + '.png'); }));
  await Promise.all([...nf].map(async n => { if (!FX[n].frames) {
    const fr = []; for (let i = 1; i <= FX[n].n; i++) fr.push(loadImg(`/assets/web/fx/${n}/${String(i).padStart(3, '0')}.jpg`));
    FX[n].frames = await Promise.all(fr); } }));
  return na.size + nf.size;
}

// ---------- 演員 ----------
// 腳底中心 (x,y)，身高 h px。o: flip, r, alpha, sx/sy（擠壓）, pop（換姿勢白閃 0..1）, shadow
function actorDraw(g, name, x, y, h, o = {}) {
  const im = ACT[name]; if (!im || im.ph) return;
  const sc = h / im.height, w = im.width * sc;
  if (o.shadow !== false) { g.save(); g.globalAlpha = .38 * (o.alpha ?? 1) * (o.shadowA ?? 1); g.fillStyle = '#000';
    g.beginPath(); g.ellipse(x + (o.sdx || 0), y - h * .01, w * .42 * (o.shadowW || 1), h * .045, 0, 0, 7); g.fill(); g.restore(); }
  g.save(); g.translate(x, y - (o.lift || 0)); if (o.r) g.rotate(o.r);
  g.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1);
  if (o.alpha != null) g.globalAlpha = o.alpha;
  g.drawImage(bake(im, o.filter), -w / 2, -h, w, h);
  if (o.pop > 0) { g.globalAlpha = (o.alpha ?? 1) * o.pop; g.drawImage(bake(im, 'brightness(0) invert(1)'), -w / 2, -h, w, h); }
  g.restore();
}
// 時間軸演員：keys = [{at, pose, x, y, h, flip, mv:'cut'|'slide'|'hop'|'dash'|'drop', d, arc, vx, vy, r, filter}]
// 每個 key 從 at 開始；位置從上一 key 位置用 mv 方式移到這 key；停住時繼續 vx/vy 漂移＋拍點呼吸
// 循環姿勢：pose 給陣列＝逐格播放（像素動畫式），fpb＝每拍幾格（預設 2）；高度依原圖人物身高 sh 換算，騰空格自動抬高
const AIR = new Set(['A_run_3', 'B_run_3', 'C_run_2', 'D_leap']);
function cycFrame(k, t) {
  if (!Array.isArray(k.pose)) return { name: k.pose, hs: 1, lift: 0 };
  const n = k.pose.length, fi = Math.floor(Math.max(0, t - (k.cyc0 ?? k.at)) / (BEATLEN() / (k.fpb || 2)));
  const name = k.pose[((fi % n) + n) % n], m0 = ACTMETA[k.pose[0]], m = ACTMETA[name];
  const hs = AIR.has(name) && m0 && m && m0.sh && m.sh ? m.sh / m0.sh : 1;   // 只有騰空／蹲低格按原圖身高縮；其餘格等高（AI 每張畫的大小不一，不能照比例）
  return { name, hs, lift: AIR.has(name) ? .07 : 0 };
}
function Actor(t0, t1, keys, o = {}) {
  keys.forEach(k => [].concat(k.pose).forEach(n => useAct(n, t0, t1))); scanUses(o.after, t0, t1);
  const z = o.z ?? 30;
  add(t0, t1, (g, t) => {
    let i = -1; for (let j = 0; j < keys.length; j++) if (t >= keys[j].at) i = j;
    if (i < 0) return;
    const k = keys[i], pv = keys[i - 1] || k;
    const pos = kk => [kk.x + (kk.vx || 0) * ((kk.end ?? t) - kk.at), kk.y + (kk.vy || 0) * ((kk.end ?? t) - kk.at)];
    const pend = i > 0 ? [pv.x + (pv.vx || 0) * (k.at - pv.at), pv.y + (pv.vy || 0) * (k.at - pv.at)] : [k.x, k.y];
    const d = k.d ?? .18, mv = k.mv || 'cut';
    const p = mv === 'cut' ? 1 : prog(t, k.at, k.at + d, mv === 'hop' ? E.sine : (k.ease || E.expo));
    const tgt = [k.x + (k.vx || 0) * (t - k.at), k.y + (k.vy || 0) * (t - k.at)];
    let x = lerp(pend[0], tgt[0], p), y = lerp(pend[1], tgt[1], p), lift = 0, sx = 1, sy = 1;
    const cf = cycFrame(k, t), h0 = lerp(i > 0 && mv !== 'cut' ? pv.h : k.h, k.h, p), h = h0 * cf.hs;
    if (mv === 'hop' && p < 1) lift = Math.sin(p * Math.PI) * (k.arc ?? h * .35);
    if (mv === 'drop' && p < 1) lift = (1 - p) * (k.arc ?? H);
    // 落地擠壓（hop / drop 結束後 0.12s）
    const land = (mv === 'hop' || mv === 'drop') ? prog(t, k.at + d, k.at + d + .14) : 1;
    if (land > 0 && land < 1) { const q = Math.sin(land * Math.PI) * .07; sy = 1 - q; sx = 1 + q; }
    // 起跳前蹲（hop 開始 0.06s）
    if (mv === 'hop' && t < k.at + .06) { sy = .93; sx = 1.05; }
    // 呼吸＋拍點小跳（停住時）
    if (o.breath !== false && p >= 1) { const bp = ((t - BT(0)) / BEATLEN()) % 1, bb = Math.pow(1 - bp, 4);
      sy *= 1 + .012 * Math.sin(t * 3.1) + .012 * bb; lift += (o.bounce ?? 0) * bb; }
    lift += cf.lift * h0;
    const pop = o.pop === false || k.pop === false || (i > 0 && Array.isArray(k.pose) && Array.isArray(pv.pose)) ? 0 : 1 - prog(t, k.at, k.at + .1);
    // 衝刺殘影
    if ((mv === 'dash' || k.ghost) && p < 1) for (let gk = 4; gk >= 1; gk--) {
      const pq = prog(t - gk * .035, k.at, k.at + d, k.ease || E.expo);
      actorDraw(g, cf.name, lerp(pend[0], tgt[0], pq), lerp(pend[1], tgt[1], pq), h, { flip: k.flip, alpha: .16 * (5 - gk) / 4, shadow: false, filter: o.ghostFilter || 'brightness(1.6) saturate(.4)' });
    }
    actorDraw(g, cf.name, x, y, h, { flip: k.flip, r: typeof k.r === 'function' ? k.r(t - k.at) : k.r, sx, sy, lift, pop: pop * .85,
      filter: k.filter || o.filter, shadow: k.shadow ?? o.shadow, shadowA: 1 - clamp(lift / 300) * .7, alpha: k.alpha });
    if (o.after) o.after(g, t, x, y - lift, h, k, i);
  }, z);
}

// ---------- 特效序列（Mixkit 黑底，15fps，screen 疊）----------
// o: x,y,w,h（預設全幅）、loop、alpha、rate、once
function fxSeq(g, name, t, t0, o = {}) {
  const f = FX[name]; if (!f || !f.frames) return;
  let i = Math.floor((t - t0) * 15 * (o.rate || 1)) + (o.off || 0);
  if (o.once) { if (i >= f.n) return; i = clamp(i, 0, f.n - 1); } else i = ((i % f.n) + f.n) % f.n;
  g.save(); g.globalCompositeOperation = o.mode || 'screen'; g.globalAlpha = o.alpha ?? 1;
  const w = o.w || W, h = o.h || H;
  if (o.flip) { g.translate((o.x ?? 0) + w, o.y ?? 0); g.scale(-1, 1); g.drawImage(f.frames[i], 0, 0, w, h); }
  else g.drawImage(f.frames[i], o.x ?? 0, o.y ?? 0, w, h);
  g.restore();
}

// ---------- 刀光：頭粗尾細的弧，白芯＋色緣 ----------
// cx,cy 圓心，r 半徑，a0→a1 掃過角度；p 0..1 揮出、之後 0.15s 收尾消失
function slashArc(g, cx, cy, r, a0, a1, t, t0, o = {}) {
  const dur = o.dur ?? .09, tail = o.tail ?? .55;
  if (t < t0 || t > t0 + dur + .2) return;
  const p = prog(t, t0, t0 + dur, E.out), fade = 1 - prog(t, t0 + dur, t0 + dur + .2);
  const head = lerp(a0, a1, p), back = lerp(a0, a1, Math.max(0, p - tail * (1 + (1 - fade))));
  const th = o.w || 70, n = 40;
  const shape = (wid) => { g.beginPath();
    for (let k = 0; k <= n; k++) { const a = lerp(back, head, k / n), ww = wid * Math.pow(k / n, 1.6); g.lineTo(cx + Math.cos(a) * (r + ww * .5), cy + Math.sin(a) * (r + ww * .5)); }
    for (let k = n; k >= 0; k--) { const a = lerp(back, head, k / n), ww = wid * Math.pow(k / n, 1.6); g.lineTo(cx + Math.cos(a) * (r - ww * .5), cy + Math.sin(a) * (r - ww * .5)); }
    g.closePath(); };
  g.save(); g.globalAlpha = fade;
  shape(th * 1.5); g.fillStyle = o.edge || PAL.blood; g.globalAlpha = fade * .85; g.fill();
  shape(th); g.fillStyle = o.core || PAL.white; g.globalAlpha = fade; g.fill();
  g.restore();
}
// 直線刀痕（斬擊線）：從 a 到 b 一瞬間劃過，白芯黑邊
function slashLine(g, a, b, t, t0, o = {}) {
  const dur = o.dur ?? .07; if (t < t0 || t > t0 + dur + .25) return;
  const p = prog(t, t0, t0 + dur, E.out), fade = 1 - prog(t, t0 + dur + .05, t0 + dur + .25);
  const x = lerp(a[0], b[0], p), y = lerp(a[1], b[1], p), ang = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.hypot(x - a[0], y - a[1]);
  g.save(); g.translate(a[0], a[1]); g.rotate(ang); g.globalAlpha = fade;
  const w = o.w || 26;
  g.fillStyle = o.edge || PAL.black; g.beginPath(); g.moveTo(0, 0); g.lineTo(L, -w * .9); g.lineTo(L + w * 3, 0); g.lineTo(L, w * .9); g.closePath(); g.fill();
  g.fillStyle = o.core || PAL.white; g.beginPath(); g.moveTo(0, 0); g.lineTo(L, -w * .45); g.lineTo(L + w * 2.4, 0); g.lineTo(L, w * .45); g.closePath(); g.fill();
  g.restore();
}
// 衝擊幀：t0 起 n 幀黑白反相（第一幀反相、第二幀高反差剪影）
function impactFrames(g, t, t0, n = 3) {
  const f = Math.floor((t - t0) * 30); if (f < 0 || f >= n) return;
  if (f % 2 === 0) { invert(g); grade(g, '#000', 'saturation', 1); }
  else { grade(g, '#000', 'saturation', 1); g.save(); g.globalCompositeOperation = 'hard-light'; g.globalAlpha = .9; g.fillStyle = '#7a7a7a'; g.fillRect(0, 0, W, H); g.restore(); }
}
// 碎片：從 (x,y) 噴出多邊形，有重力和旋轉
function debris(g, x, y, t, t0, o = {}) {
  const life = o.life ?? 1.1; if (t < t0 || t > t0 + life) return;
  const dt = t - t0, n = o.n || 26, cols = o.colors || [PAL.cream, PAL.blood, PAL.black, PAL.gold];
  g.save();
  for (let i = 0; i < n; i++) {
    const a = (o.a0 ?? 0) + (o.spread ?? Math.PI * 2) * (hash(i * 3.1 + (o.seed || 0)) - .5) + (o.dir ?? 0), sp = (o.speed || 900) * (.35 + hash(i * 7.7) * .9);
    const px = x + Math.cos(a) * sp * dt, py = y + Math.sin(a) * sp * dt + .5 * (o.grav ?? 1800) * dt * dt;
    const s = (o.size || 22) * (.4 + hash(i * 1.3) * 1.2), rot = dt * (6 + hash(i) * 14) * (i % 2 ? 1 : -1);
    g.globalAlpha = 1 - prog(t, t0 + life * .6, t0 + life);
    g.fillStyle = cols[i % cols.length];
    g.save(); g.translate(px, py); g.rotate(rot); g.beginPath(); g.moveTo(-s, -s * .3); g.lineTo(s * .7, -s * .6); g.lineTo(s * .4, s * .7); g.closePath(); g.fill(); g.restore();
  }
  g.restore();
}
// 衝擊環
function shockRing(g, x, y, t, t0, o = {}) {
  const dur = o.dur ?? .35; if (t < t0 || t > t0 + dur) return;
  const p = prog(t, t0, t0 + dur, E.out);
  g.save(); g.strokeStyle = o.color || PAL.cream; g.globalAlpha = 1 - p; g.lineWidth = (o.w || 14) * (1 - p) + 1;
  g.beginPath(); g.ellipse(x, y, (o.r || 260) * p, (o.r || 260) * p * (o.flat ?? 1), 0, 0, 7); g.stroke(); g.restore();
}
// 揚塵（腳下橫向噴開的小圈）
function dustPuff(g, x, y, t, t0, o = {}) {
  const life = .5; if (t < t0 || t > t0 + life) return;
  const p = prog(t, t0, t0 + life, E.out);
  g.save(); g.fillStyle = o.color || PAL.cream;
  for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, d = (60 + hash(i) * 140) * p * (o.scale || 1);
    g.globalAlpha = (1 - p) * .55; g.beginPath(); g.arc(x + s * d, y - hash(i * 3) * 30 * p, (10 + hash(i * 5) * 22) * (1 - p * .5) * (o.scale || 1), 0, 7); g.fill(); }
  g.restore();
}
// 擬聲字：齊伋體，米白字＋硬黑投影（不用描邊光暈），彈出後抖一下
function sfx(g, s, x, y, t, t0, o = {}) {
  const life = o.life ?? .6; if (t < t0 || t > t0 + life) return;
  const p = prog(t, t0, t0 + .1, E.out), out = prog(t, t0 + life - .12, t0 + life);
  const sc = lerp(1.8, 1, p) * (1 + out * .2), size = o.size || 150;
  g.save(); g.translate(x, y); g.rotate(o.r ?? -.12); g.scale(sc, sc); g.globalAlpha = 1 - out;
  g.font = `${size}px Qiji`; const [ix, iy] = inkPos(g, s, 0, 0);
  g.fillStyle = PAL.black; g.fillText(s, ix + size * .06, iy + size * .07);
  g.fillStyle = o.color || PAL.cream; g.fillText(s, ix, iy);
  g.restore();
}
// 圖片沿直線切成兩半錯開（斬斷）：draw 畫原畫面；線過 (x,y) 角度 ang；分開距離 sep
function sliceSplit(g, draw, x, y, ang, sep) {
  const nx = -Math.sin(ang), ny = Math.cos(ang), L = 4000, dx = Math.cos(ang) * L, dy = Math.sin(ang) * L;
  for (const s of [-1, 1]) {
    g.save(); g.beginPath(); g.moveTo(x - dx, y - dy); g.lineTo(x + dx, y + dy);
    g.lineTo(x + dx + nx * L * s, y + dy + ny * L * s); g.lineTo(x - dx + nx * L * s, y - dy + ny * L * s); g.closePath(); g.clip();
    g.translate(nx * s * sep * .5 + Math.cos(ang) * s * sep * .6, ny * s * sep * .5 + Math.sin(ang) * s * sep * .6); draw(g); g.restore();
  }
}
// 方塊馬賽克轉場：p 0→.5 方塊蓋滿，.5→1 方塊掀開（下一場在下面）
function blockWipe(g, p, o = {}) {
  if (p <= 0 || p >= 1) return;
  const cols = o.cols || 16, rows = Math.ceil(cols * H / W), sw = W / cols, sh = H / rows, C = o.colors || [PAL.crimson, PAL.black, PAL.cream];
  g.save();
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const d = (o.dir === 'r' ? 1 - i / cols : i / cols) * .5 + hash(i * 31 + j * 7) * .25;
    const a = clamp((p * 1.75 - d) * 3), b = clamp(((p - .5) * 1.75 - d * .5) * 3);
    const s = (a - b); if (s <= 0) continue;
    g.fillStyle = C[(i * 7 + j * 3 + Math.floor(hash(i + j * 50) * 3)) % C.length];
    g.fillRect(i * sw + sw * (1 - s) / 2, j * sh + sh * (1 - s) / 2, sw * s + 1, sh * s + 1);
  }
  g.restore();
}
// 圓形展開（換裝）：clip 圓內畫 draw，外圈金環
function circleReveal(g, x, y, p, draw, o = {}) {
  if (p <= 0) return; const R = Math.hypot(W, H) * p;
  g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip(); draw(g); g.restore();
  if (p < 1) { g.save(); g.strokeStyle = o.ring || PAL.goldL; g.lineWidth = 18; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke();
    g.strokeStyle = PAL.cream; g.lineWidth = 5; g.beginPath(); g.arc(x, y, R + 22, 0, 7); g.stroke(); g.restore(); }
}
// 前景模糊棋子剪影（視差）：kind 'pawn'|'king'|'knight'，x 隨 t 移動
function fgPiece(g, kind, x, y, h, o = {}) {
  const im = CUT[kind]; if (!im) return;
  part(g, im, x, y, h, { filter: o.filter || 'brightness(0) blur(10px)', alpha: o.alpha ?? .92, ay: 1 });
}
// 色卡底（反應格用）：純色＋網點＋放射線
function reactCard(g, color, t, o = {}) {
  card(g, color); halftone(g, o.ht ?? .35);
  if (o.lines !== false) speedLines(g, t, { color: o.lineColor || PAL.black, alpha: o.la ?? .25, inner: .32, cx: o.cx, cy: o.cy });
}
// 甩鏡模糊：畫 draw 多次水平位移
function whip(g, draw, amt, n = 6) {
  for (let k = 0; k < n; k++) { g.save(); g.globalAlpha = k ? .5 / n : 1; g.translate((k / n - .5) * amt, 0); draw(g); g.restore(); }
}
