// ===== 分鏡時間軸：T(bar, beat) 以下拍為骨架 =====
const LAYERS = [];
const SHAKES = [];
const ERRS = new Set();
function add(t0, t1, draw, z = 0) {
  LAYERS.push({ t0, t1, draw, z });
  scanUses(draw, t0, t1);
}
function scanUses(fn, t0, t1) {
  if (!fn) return; const src = fn.toString();
  for (const m of src.matchAll(/IMG\.(\w+)/g)) useImg(m[1], t0, t1);
  for (const m of src.matchAll(/fxSeq\(\w+, '(\w+)'/g)) useFx(m[1], t0, t1);
  for (const m of src.matchAll(/actorDraw\(\w+, '(\w+)'/g)) useAct(m[1], t0, t1);
}
function shake(t0, amp = 14, dur = .25) { SHAKES.push({ t0, amp, dur }); }
const HOLDS = [];   // 停格（hitstop）：場景時間停在 t0，字幕照走
function hold(t0, dur) { HOLDS.push({ t0, dur }); }
function warp(t) { for (const h of HOLDS) if (t >= h.t0 && t < h.t0 + h.dur) return h.t0; return t; }
function shakeAt(t) {
  let x = 0, y = 0;
  for (const s of SHAKES) if (t >= s.t0 && t < s.t0 + s.dur) {
    const k = s.amp * Math.pow(1 - (t - s.t0) / s.dur, 2), st = Math.floor(t * 30);
    x += (hash(st) - .5) * 2 * k; y += (hash(st + 77) - .5) * 2 * k; }
  return [x, y];
}
const T = (bar, beat = 0) => BT(bar, beat);

// 圖上座標 → 畫面座標
function imgPt(im, cam, u, v) {
  const s = Math.max(W / im.width, H / im.height) * (cam.z ?? 1);
  const dx = (u - (cam.cx ?? .5)) * im.width * s, dy = (v - (cam.cy ?? .5)) * im.height * s, r = cam.r || 0;
  return [W / 2 + (cam.x || 0) + dx * Math.cos(r) - dy * Math.sin(r), H / 2 + (cam.y || 0) + dx * Math.sin(r) + dy * Math.cos(r)];
}
// 一個鏡頭：底圖慢推（預設 6%）＋ after 疊層
function S(name, t0, t1, a, b = null, o = {}) {
  if (!IMG[name]) throw new Error('missing img ' + name);
  useImg(name, t0, t1); scanUses(o.after, t0, t1);
  b = b || { ...a, z: (a.z ?? 1) * 1.06 };
  add(t0, t1, (g, t) => {
    const im = IMG[name];
    const tt = o.step ? step(t, o.step) : t;
    const p = prog(tt, o.p0 ?? t0, o.p1 ?? t1, o.ease || E.sine);
    const cam = camLerp(a, b, p);
    if (!cam.r && !o.free) {   // 不露黑邊：把中心夾在可視範圍內
      const s = Math.max(W / im.width, H / im.height) * cam.z, hu = W / (2 * s * im.width), hv = H / (2 * s * im.height);
      const ou = (cam.x || 0) / (s * im.width), ov = (cam.y || 0) / (s * im.height);
      if (hu <= .5) cam.cx = clamp(cam.cx, hu + ou, 1 - hu + ou);
      if (hv <= .5) cam.cy = clamp(cam.cy, hv + ov, 1 - hv + ov);
    }
    drawCam(g, im, cam, { filter: o.filter, flip: o.flip });
    if (o.flicker) { const k = noise1(t * 9, 3); grade(g, k < 0 ? '#000' : '#ffd9a0', k < 0 ? 'source-over' : 'soft-light', Math.abs(k) * .12); }
    if (o.inv) invert(g);
    if (o.paper) grade(g, PAL.paper, 'multiply', 1);
    if (o.after) o.after(g, t, p, cam, im);
  }, o.z || 0);
}
// 連切：[[name, bar, beat, camA, camB?, opts?], ...]，每刀到下一刀
function cuts(list, tEnd, common = {}) {
  list.forEach((c, i) => {
    const t0 = T(c[1], c[2]);
    const t1 = i + 1 < list.length ? T(list[i + 1][1], list[i + 1][2]) : tEnd;
    S(c[0], t0, t1, c[3], c[4] || null, { ...common, ...(c[5] || {}) });
  });
}
function glint(g, x, y, s, a = 1) {
  g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'screen'; g.fillStyle = '#fff';
  for (const [w, h] of [[s, s * .06], [s * .06, s], [s * .5, s * .04], [s * .04, s * .5]]) {
    g.beginPath(); g.ellipse(x, y, w, h, w === h ? 0 : (w > h && w < s ? .78 : (h > w && h < s ? .78 : 0)), 0, 7); g.fill(); }
  const r = g.createRadialGradient(x, y, 0, x, y, s * .35); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.beginPath(); g.arc(x, y, s * .35, 0, 7); g.fill(); g.restore();
}
function sweep(g, p, ang = -.5, w = 160, a = .5) {   // 光帶掃過
  g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = a; g.translate(lerp(-300, W + 300, p), H / 2); g.rotate(ang);
  const gr = g.createLinearGradient(-w, 0, w, 0); gr.addColorStop(0, 'rgba(255,240,210,0)'); gr.addColorStop(.5, 'rgba(255,240,210,1)'); gr.addColorStop(1, 'rgba(255,240,210,0)');
  g.fillStyle = gr; g.fillRect(-w, -H * 1.5, w * 2, H * 3); g.restore();
}
function scrimBottom(g, h = 320, a = .75) { const gr = g.createLinearGradient(0, H - h, 0, H); gr.addColorStop(0, 'rgba(8,6,8,0)'); gr.addColorStop(1, `rgba(8,6,8,${a})`); g.fillStyle = gr; g.fillRect(0, H - h, W, h); }
function scrimSide(g, right, w = 420, a = .7) { const x0 = right ? W - w : 0; const gr = g.createLinearGradient(x0, 0, x0 + w, 0);
  gr.addColorStop(right ? 0 : 1, 'rgba(8,6,8,0)'); gr.addColorStop(right ? 1 : 0, `rgba(8,6,8,${a})`); g.fillStyle = gr; g.fillRect(x0, 0, w, H); }


// 反應格：斜切色卡滑入＋演員（另一側保留下層畫面）
function reactPanel(t0, t1, pose, o = {}) {
  const color = o.color || PAL.crimson, R = (o.side || 'r') === 'r', sp = o.split ?? .4;
  add(t0, t1, (g, t) => {
    const p = prog(t, t0, t0 + .2, E.expo), off = 900 * (1 - p) * (R ? 1 : -1);
    const a = R ? W * sp : W * (1 - sp), ax = R ? W * (sp + (1 - sp) / 2) : W * (1 - sp) / 2;
    const poly = R ? [[a + 160 + off, 0], [W, 0], [W, H], [a - 160 + off, H]] : [[0, 0], [a + 160 + off, 0], [a - 160 + off, H], [0, H]];
    panels(g, [{ poly, draw: g2 => { reactCard(g2, color, t, { lineColor: o.lineColor || PAL.black, la: .22, cx: ax, cy: H * .45 });
      actorDraw(g2, pose, ax + off + (o.vx || 0) * (t - t0), o.y ?? (o.h ?? 1150) * .96, o.h ?? 1150, { shadow: false, flip: o.flip, pop: 1 - prog(t, t0, t0 + .1) });
      if (o.after) o.after(g2, t); } }], { inner: o.inner || PAL.cream });
  }, o.z ?? 48);
  useAct(pose, t0, t1); scanUses(o.after, t0, t1);
}
// 特寫：全幅色卡（或 bg）＋巨大演員（頭頂貼近畫面上緣）
function closeUp(t0, t1, pose, o = {}) {
  const h = o.h ?? 2300;
  add(t0, t1, (g, t) => {
    if (o.bg) o.bg(g, t); else reactCard(g, o.color || PAL.black, t, { lineColor: o.lineColor || PAL.cream, la: .16 });
    actorDraw(g, pose, (o.x ?? W * .5) + (o.vx || 0) * (t - t0), (o.y ?? h - 80) + (o.vy || 0) * (t - t0), h, { shadow: false, flip: o.flip, pop: 1 - prog(t, t0, t0 + .08) });
    if (o.after) o.after(g, t);
  }, o.z ?? 20);
  useAct(pose, t0, t1); scanUses(o.bg, t0, t1); scanUses(o.after, t0, t1);
}

// 逐格循環（像素動畫式）：接觸→交錯→另一腳接觸→交錯
const CY = {
  A_walk: ['A_tray_walk_c1', 'A_tray_walk_p2', 'A_tray_walk_c2', 'A_tray_walk_p1'],
  A_run: ['A_run_c1', 'A_run_3', 'A_run_c2', 'A_run_3'],
  B_sneak: ['B_sneak', 'B_sneak_3', 'B_sneak_2', 'B_sneak_3'],
  B_run: ['B_run_c1', 'B_run_3', 'B_run_c2', 'B_run_3'],
  C_walk: ['C_walk', 'C_walk_p', 'C_walk_c2', 'C_walk_3'],
  C_back: ['C_walk_back', 'C_walk_back_2'],
  C_run: ['C_run_c1', 'C_run_2', 'C_run_c2', 'C_run_2'],
};
// ---------- 字幕系統 ----------
function charTimes(text, t0, t1) {   // 依字數平均（空白不佔時間）
  const cs = [...text], n = cs.filter(c => c !== ' ').length; let k = 0;
  return cs.map(c => c === ' ' ? null : t0 + (t1 - t0) * (k++) / Math.max(1, n));
}
function verseLyric(i, right = true) {
  const L = LYR[i], nxt = LYR[i + 1];
  const t0 = L.start - .05, t1 = Math.min(L.end + .6, nxt ? nxt.start - .02 : L.end + .6);
  const units = L.units && L.units.length ? L.units : [{ text: L.line, start: L.start, end: L.end }];
  add(t0, t1, (g, t) => {
    const fade = 1 - prog(t, t1 - .22, t1);
    g.save(); g.globalAlpha = fade; scrimSide(g, right, 380, .55); g.restore();
    units.forEach((u, k) => {
      const x = right ? W - 120 - k * 92 : 120 + k * 92, y = 120 + k * 70;
      const tm = charTimes(u.text, u.start, u.start + (u.end - u.start) * .7);
      typeV(g, u.text.replace(/ /g, ''), x, y, t, tm.filter(v => v !== null), { size: 58, color: PAL.cream, alpha: fade, font: 'GenWan' });
    });
  }, 70);
}
function rapLyric(i, k, label, word) {
  const L = LYR[i], nxt = LYR[i + 1];
  const t0 = L.start - .03, t1 = nxt && nxt.start - L.start < 3 ? nxt.start - .01 : L.end + .25;
  add(t0, t1, (g, t) => {
    const p = prog(t, t0, t0 + .12, E.expo);
    const s = L.line; g.save(); g.font = '54px GenWan'; const w = g.measureText(s).width + 90; g.restore();
    g.save(); g.fillStyle = 'rgba(8,6,8,.86)'; g.fillRect(90, H - 170, w * p, 92); g.fillStyle = PAL.blood; g.fillRect(90, H - 170, 10, 92); g.restore();
    { const cn = `${label[0]} · 第${'〇一二三四五六七八九'[k]}${label[1]}`; g.save(); g.font = '30px GenWan'; g.letterSpacing = '6px'; const cw = g.measureText(cn).width; g.restore();
      txt(g, cn, 92, H - 198, { font: 'GenWan', size: 30, align: 'left', ls: 6, color: PAL.cream, alpha: .92 });
      txt(g, `${label[2]} ${String(k).padStart(2, '0')}`, 92 + cw + 18, H - 196, { font: 'Georgia', size: 17, align: 'left', ls: 5, color: PAL.cream, alpha: .6 }); }
    const tm = charTimes(s, L.start, L.start + (Math.min(L.end, t1) - L.start) * .78);
    const red = []; if (word) { const at = s.indexOf(word); for (let j = 0; j < word.length; j++) red.push(at + j); }
    typeH(g, s, 140, H - 124, t, tm.map((v, j) => v ?? tm[j - 1] ?? L.start), { size: 54, align: 'left', red, gap: 2 });
  }, 70);
}
// 副歌：底部 8 格棋盤列，一拍一格，小兵跳格；最後一格升變
function chorusRow(i, beats, o = {}) {
  const L = LYR[i], ls = T(o.bar, 0), chars = [...L.line.replace(/ /g, '')];
  const times = beats.map(b => ls + b * BEATLEN());
  const t1 = o.t1 ?? (ls + 8 * BEATLEN() + .05);
  const n = chars.length, sq = o.sq || 118, x0 = W / 2 - n * sq / 2, y0 = H - sq - 64;
  add(times[0] - .08, t1, (g, t) => {
    scrimBottom(g, 300, .7);
    let cur = -1;
    chars.forEach((c, k) => {
      if (t < times[k]) return; cur = k;
      const p = prog(t, times[k], times[k] + .13, E.out), dark = (k % 2 === 0) !== !!o.flip;
      const x = x0 + k * sq, sc = lerp(1.25, 1, p);
      g.save(); g.translate(x + sq / 2, y0 + sq / 2); g.scale(sc, sc);
      const red = o.red && o.red.includes(k);
      g.fillStyle = red ? PAL.crimson : (dark ? PAL.black : PAL.cream); g.globalAlpha = clamp(p * 2); g.fillRect(-sq / 2, -sq / 2, sq, sq);
      g.strokeStyle = o.gold ? PAL.gold : PAL.cream; g.lineWidth = 3; g.strokeRect(-sq / 2, -sq / 2, sq, sq);
      txt(g, c, 0, 0, { font: 'Qiji', size: sq * .78, color: red ? PAL.cream : (dark ? PAL.cream : PAL.black) });
      g.restore();
    });
    if (cur >= 0) {   // 小兵：在格子上方跳
      const tp = times[cur], hp = prog(t, tp, tp + .16, E.out);
      const xa = x0 + (Math.max(0, cur - 1)) * sq + sq / 2, xb = x0 + cur * sq + sq / 2;
      const x = cur === 0 ? xb : lerp(xa, xb, hp), y = y0 - 52 - Math.sin(hp * Math.PI) * 40;
      const promoted = o.promote && cur === n - 1;
      if (promoted) { glint(g, xb, y0 - 60, 160 * prog(t, tp, tp + .3, E.out), 1 - prog(t, tp + .3, tp + .9));
        part(g, CUT.crown, xb, y0 - 58, 84 * lerp(1.6, 1, prog(t, tp, tp + .2, E.out))); }
      else part(g, CUT.pawn, x, y, 92, { shadow: 'rgba(0,0,0,.6)', shadowBlur: 12 });
    }
    const fade = 1 - prog(t, t1 - .18, t1); if (fade < 1) { g.save(); g.globalAlpha = 1 - fade; g.restore(); }
  }, 70);
}

// ======================================================================
function buildTimeline() {
  const END = BEATS.duration, BL = BEATLEN();
  const LS = i => LYR[i].start;

  // ---------- 前奏 ----------
  add(0, T(0), (g, t) => {
    const p = prog(t, .25, T(0), E.io);
    gridGrow(g, W / 2 - 300, H / 2 - 300, 600, 8, p, { color: PAL.cream, w: 1.5 });
    particles(g, t, 'dust', { n: 40, alpha: .6 });
  }, 5);
  S('i01_pawn', T(0), T(2), { cx: .45, cy: .58, z: 1.3 }, { cx: .36, cy: .62, z: 1.5 }, {
    after: (g, t, p, cam, im) => {
      const [x, y] = imgPt(im, cam, .314, .66);
      ringMark(g, x, y, 260, prog(t, T(1), T(1, 2), E.out), { color: PAL.blood, w: 5, ax: .9, ay: 1.35 });
      tag(g, '卒 · 只進不退', x + 300, y - 330, t, T(1, 1), { to: [x + 150, y - 200], size: 34, sub: 'PAWN · VALUE 1' });
      particles(g, t, 'dust', { n: 50 });
    } });
  add(T(0), T(0) + .15, (g, t) => flash(g, t, T(0), .15, '#fff', .7), 90);
  cuts([
    ['i02_candle_silver', 2, 0, { cx: .45, cy: .6, z: 2.1 }, { cx: .47, cy: .6, z: 2.25 }, { flicker: true }],
    ['i02_candle_silver', 2, 2, { cx: .3, cy: .28, z: 1.9 }, { cx: .36, cy: .3, z: 1.95 }, { flicker: true, after: (g, t) => sweep(g, prog(t, T(2, 2), T(3), E.io), -.45, 120, .45) }],
    ['i02_candle_silver', 3, 0, { cx: .5, cy: .5, z: 1.02 }, { cx: .5, cy: .5, z: 1.1 }, { flicker: true }],
  ], T(3, 2));
  S('s_hall', T(3, 2), T(5, 2), { cx: .5, cy: .5, z: 1.0 }, { cx: .52, cy: .56, z: 1.14 }, { ease: E.io, flicker: true, after: (g, t) => particles(g, t, 'dust', { n: 60 }) });
  Actor(T(3, 2), T(5, 2), [{ at: T(3, 2), pose: CY.A_walk, fpb: 2, x: W * .22, y: H * .86, h: 330, vx: 120 }], { bounce: 5, after: (g, t, x, y, h) => {
    ringMark(g, x, y - h * .5, 230, prog(t, T(4, 2), T(5), E.out), { color: PAL.blood, w: 5 });
    tag(g, '局外之人', x + 260, y - h - 140, t, T(4, 3), { to: [x + 90, y - h * .8], size: 34, sub: 'NOT A PLAYER' }); } });
  add(T(3, 2), T(5, 2), (g, t) => fgPiece(g, 'pawn', lerp(W * 1.1, W * .8, prog(t, T(3, 2), T(5, 2))), H + 180, 900), 40);
  // 標題卡：8 格一列，小兵每拍一格，第 7 格被擋
  add(T(5, 2), T(7), (g, t) => {
    card(g, PAL.black);
    const sq = 92, x0 = W / 2 - 4 * sq, y0 = H / 2 + 150;
    for (let k = 0; k < 8; k++) { const tk = T(5, 2) + k * BL * .5;
      g.save(); g.globalAlpha = prog(t, tk, tk + .1); g.fillStyle = k % 2 ? PAL.cream : PAL.ink; g.fillRect(x0 + k * sq, y0, sq, sq);
      g.strokeStyle = PAL.cream; g.lineWidth = 2; g.strokeRect(x0 + k * sq, y0, sq, sq); g.restore(); }
    const hop = Math.min(6, Math.floor((t - T(6)) / BL));
    if (t >= T(6)) { const hp = prog(t, T(6) + hop * BL, T(6) + hop * BL + .15, E.out), xa = x0 + Math.max(0, hop - 1) * sq + sq / 2, xb = x0 + hop * sq + sq / 2;
      part(g, CUT.pawn, hop ? lerp(xa, xb, hp) : xb, y0 + sq / 2 - Math.sin(hp * Math.PI) * 30, 80); }
    slam(g, '將 軍', W / 2, H / 2 - 70, t, T(5, 2), { font: 'Qiji', size: 250, color: PAL.cream });
    if (t > T(6)) txt(g, 'C H E C K M A T E', W / 2, H / 2 + 90, { font: 'Georgia', size: 34, ls: 10, color: PAL.cream, alpha: prog(t, T(6), T(6, 2)) });
    const bx = x0 + 7 * sq;   // 第 8 格：紅線封住
    growLine(g, [[bx + 10, y0 + 10], [bx + sq - 10, y0 + sq - 10]], prog(t, T(6, 2), T(6, 3), E.out), { color: PAL.blood, w: 8 });
    growLine(g, [[bx + sq - 10, y0 + 10], [bx + 10, y0 + sq - 10]], prog(t, T(6, 3), T(6, 3.5), E.out), { color: PAL.blood, w: 8 });
  }, 10);

  // ---------- 主歌一：偽裝的女僕（端盤、鞠躬、藏刀、斜眼）----------
  cuts([
    ['i02_candle_silver', 7, 0, { cx: .78, cy: .42, z: 2.3 }, { cx: .78, cy: .4, z: 2.4 }, { flicker: true }],
    ['i02_candle_silver', 7, 2, { cx: .3, cy: .3, z: 1.9 }, { cx: .36, cy: .38, z: 1.95 }, { flicker: true, after: (g, t) => sweep(g, prog(t, T(7, 2), T(8), E.io), -.45, 140, .5) }],
  ], T(8));
  // 8：端著銀盤走進大廳 → 托盤特寫一閃
  S('s_hall', T(8), T(8, 2.5), { cx: .45, cy: .62, z: 1.3 }, { cx: .55, cy: .6, z: 1.38 }, { filter: 'brightness(.8)', flicker: true });
  Actor(T(8), T(8, 2.5), [{ at: T(8), pose: CY.A_walk, fpb: 2, x: W * .18, y: H * .97, h: 700, vx: 190 }], { bounce: 10 });
  add(T(8), T(8, 2.5), (g, t) => fgPiece(g, 'pawn', lerp(W + 300, W * .55, prog(t, T(8), T(8, 2.5))), H + 150, 980), 40);
  closeUp(T(8, 2.5), T(9), 'A_tray_walk', { x: W * .36, h: 2600, vx: -70, after: (g, t) => glint(g, W * .74, H * .82, 300 * prog(t, T(8, 2.6), T(8, 2.6) + .15, E.out), 1 - prog(t, T(8, 3), T(9))),
    bg: (g, t) => { drawCam(g, IMG.s_hall, { cx: .5, cy: .5, z: 1.6 }, { filter: 'blur(6px) brightness(.55)' }); } });
  // 9：巨人笑（局部連切＋哈）→ 10：全景，小女僕鞠躬
  cuts([
    ['v1_giants_laugh', 9, 0, { cx: .18, cy: .32, z: 2.2 }, { cx: .18, cy: .3, z: 2.3 }],
    ['v1_giants_laugh', 9, 1, { cx: .82, cy: .32, z: 2.2 }, { cx: .82, cy: .3, z: 2.3 }],
    ['v1_giants_laugh', 9, 2, { cx: .5, cy: .3, z: 2.0 }, { cx: .5, cy: .3, z: 2.15 }],
  ], T(10));
  add(T(9), T(10), (g, t) => { sfx(g, '哈', W * .72, H * .3, t, T(9), { size: 170, r: .12 }); sfx(g, '哈', W * .26, H * .34, t, T(9, 1), { size: 190, r: -.14 });
    sfx(g, '哈哈', W * .5, H * .7, t, T(9, 2), { size: 210, r: .05, life: .9 }); }, 46);
  S('s_giants', T(10), T(11), { cx: .5, cy: .4, z: 1.35 }, { cx: .5, cy: .5, z: 1.02 }, { ease: E.expo });
  Actor(T(10), T(11), [{ at: T(10), pose: 'A_bow', x: W * .5, y: H * .97, h: 330 }], { after: (g, t, x, y, h) => {
    tag(g, '侍者 · 零號', x + 90, y - h - 140, t, T(10, 2), { to: [x + 30, y - h * .7], size: 34, sub: 'SERVANT · NO. 0' }); } });
  add(T(10), T(11), (g, t) => { const p = prog(t, T(10), T(11), E.out);
    part(g, CUT.giant1, lerp(-120, 110, p), H * .62, H * 1.25, { alpha: .92, filter: 'brightness(.35)' });
    part(g, CUT.giant5, lerp(W + 120, W - 110, p), H * .62, H * 1.25, { alpha: .92, filter: 'brightness(.35)' }); }, 35);
  // 11：托盤底下 —— 背手藏托盤，低頭營業笑；12：刀光；12.3：睜眼
  S('s_hall', T(11), T(12), { cx: .5, cy: .55, z: 1.5 }, { cx: .5, cy: .55, z: 1.6 }, { filter: 'blur(5px) brightness(.6)' });
  Actor(T(11), T(12), [{ at: T(11), pose: 'A_tray_hide', x: W * .5, y: H * 1.02, h: 820 },
    { at: T(11, 2), pose: 'A_side_glance', x: W * .56, y: H * 1.02, h: 860, mv: 'slide', d: .2 }]);
  add(T(11, 2), T(12), (g, t) => glint(g, W * .5, H * .66, 200 * prog(t, T(11, 2.2), T(11, 2.4), E.out), 1 - prog(t, T(11, 2.6), T(12))), 40);
  cuts([
    ['v1_tray_blade', 12, 0, { cx: .5, cy: .42, z: 1.3 }, { cx: .5, cy: .4, z: 1.5 }, { after: (g, t, p, cam, im) => {
      const [x, y] = imgPt(im, cam, .62, .36); glint(g, x, y, 260 * prog(t, T(12, 2), T(12, 2) + .2, E.out), 1 - prog(t, T(12, 2) + .2, T(12, 3)));
      slashLine(g, [W * .1, H * .7], [W * .9, H * .25], t, T(12, 2), { w: 14 }); } }],
    ['m02b_gaze', 12, 3, { cx: .5, cy: .44, z: 2.1 }, { cx: .5, cy: .45, z: 1.95 }],
  ], T(13));
  add(T(12, 3), T(13), (g, t) => flash(g, t, T(12, 3), .25), 90);
  // 13：角落的小兵 —— 聚光燈下抱著白兵縮在角落；14：噓；14.2：銳眼
  S('s_spot', T(13), T(14), { cx: .5, cy: .6, z: 1.2 }, { cx: .45, cy: .65, z: 1.35 }, {});
  Actor(T(13), T(14), [{ at: T(13), pose: 'A_corner_sit', x: W * .36, y: H * .93, h: 520 }], { after: (g, t, x, y, h) => {
    ringMark(g, x, y - h * .5, 190, prog(t, T(13, 1), T(13, 2.5), E.out), { color: PAL.blood });
    tag(g, '無名 · 無位', x + 260, y - h - 160, t, T(13, 2), { to: [x + 120, y - h * .8], size: 34, sub: 'UNRANKED' }); } });
  closeUp(T(14), T(14, 2), 'A_shh', { x: W * .58, h: 2400, vx: -40, color: PAL.ink, after: (g, t) => sfx(g, '噓', W * .22, H * .4, t, T(14, .3), { size: 200, r: -.1, life: 1.2 }) });
  S('v1_eye_sharp', T(14, 2), T(15), { cx: .62, cy: .52, z: 2.0 }, { cx: .62, cy: .52, z: 2.2 });
  add(T(14, 2), T(14, 2.3), (g, t) => flash(g, t, T(14, 2), .22), 90);
  [0, 1, 2, 3].forEach(i => verseLyric(i, true));

  // ---------- 饒舌一：攻擊檔案（左＝攻擊畫面，右＝女僕反應格）----------
  const R1 = [
    ['封鎖', 'EMBARGO', '剪了船纜'], ['改規', 'LAWFARE', '宣判'], ['竊取', 'THEFT', '棋譜'], ['入侵', 'BREACH', '黑白'],
    ['背叛', 'DEFECTION', '背叛'], ['黑手', 'FOUL PLAY', '毒'], ['必敗', 'ODDS 1:999', '撐不過'], [null, null, '翻盤']];
  const r = k => LS(4 + k), rb = (k, beats) => r(k) + beats * BL;
  // 1 封鎖：剪纜（刀痕）→ 嚇一跳
  S('r1_scissors_rope', r(0), rb(0, 2), { cx: .45, cy: .35, z: 1.9 }, { cx: .42, cy: .38, z: 2.05 }, { after: (g, t) => {
    slashLine(g, [W * .05, H * .82], [W * .62, H * .5], t, rb(0, 1), { w: 18, edge: PAL.blood }); sfx(g, '喀嚓', W * .3, H * .3, t, rb(0, 1), { size: 150, r: -.15 }); } });
  S('r1_scissors_rope', rb(0, 2), r(1), { cx: .5, cy: .5, z: 1.15 }, { cx: .5, cy: .5, z: 1.05 }, {});
  reactPanel(rb(0, 2), r(1), 'A_startled', { color: PAL.cream, lineColor: PAL.black, after: (g, t) => sfx(g, '!?', W * .55, H * .25, t, rb(0, 2.1), { size: 150, color: PAL.blood, r: .1 }) });
  // 2 改規：規則書 → 被判倒地，紙頁飛散
  S('r2_rulebook', r(1), rb(1, 1.5), { cx: .74, cy: .55, z: 1.9 }, { cx: .72, cy: .58, z: 2.0 }, { paper: true, after: (g, t) => {
    for (let k = 0; k < 4; k++) growLine(g, [[W * .25, H * (.32 + k * .1)], [W * .8, H * (.33 + k * .1)]], prog(t, r(1) + .1 + k * .07, r(1) + .22 + k * .07), { color: PAL.blood, w: 8 }); } });
  add(rb(1, 1.5), r(2), (g, t) => {
    reactCard(g, PAL.crimson, t, { cx: W * .5, cy: H * .7 });
    actorDraw(g, 'A_fallen', W * .5, H * 1.02, 860, { shadow: false, pop: 1 - prog(t, rb(1, 1.5), rb(1, 1.5) + .1) });
    for (let k = 0; k < 7; k++) { const t0 = rb(1, 1.5) + k * .04, nm = k % 2 ? 'page' : 'pages';
      const p = prog(t, t0, t0 + 1.2, E.out); if (p <= 0) continue;
      const a = -Math.PI / 2 + (hash(k * 5) - .5) * 2.6, d = 300 + hash(k) * 500;
      actorDraw(g, nm, W * .5 + Math.cos(a) * d * p, H * .55 + Math.sin(a) * d * p + p * p * 260, 210, { shadow: false, r: (hash(k * 3) - .5) * 6 * p }); }
    stamp(g, '有罪', W * .2, H * .3, t, rb(1, 2), { size: 110, seed: 4, r: -.2, color: PAL.cream });
  }, 20);
  shake(rb(1, 2), 12, .2);
  // 3 竊取：烏鴉叼走卷軸和算盤 → 伸手去抓
  S('r3_crows', r(2), rb(2, 2.5), { cx: .55, cy: .45, z: 1.15 }, { cx: .55, cy: .42, z: 1.25 }, { after: (g, t) => {
    [['crow1', 0, 200, 'scroll'], ['crow3', .12, 520, null], ['crow5', .24, 360, 'abacus'], ['crow2', .36, 760, null]].forEach(([n, d, y, prop], k) => {
      const path = [[W + 200, y + 300], [W * .5, y - 100], [-300, y - 50]], t0 = r(2) + d;
      partPath(g, CUT[n], t, t0, t0 + .8, path, 230 + k * 40, { ease: E.lin, blur: 4 });
      if (prop) { const pp = prog(t, t0, t0 + .8); if (pp > 0 && pp < 1) { const [x, y2] = pathPt(path, pp); actorDraw(g, prop, x + 20, y2 + 170, 150, { shadow: false, r: .3 }); } } }); } });
  add(rb(2, 2.5), r(3), (g, t) => {
    reactCard(g, PAL.black, t, { lineColor: PAL.cream, la: .15 });
    const p = prog(t, rb(2, 2.5), r(3));
    partPath(g, CUT.crow4, t, rb(2, 2.5), r(3), [[W * .55, H * .45], [W * .25, H * .05]], 260, { ease: E.in, blur: 4 });
    actorDraw(g, 'scroll', lerp(W * .55, W * .25, E.in(p)) + 10, lerp(H * .45, H * .05, E.in(p)) + 140, 140, { shadow: false, r: .4 });
    actorDraw(g, 'A_reach_up', W * .62, H * 1.08, 1050, { shadow: false, pop: 1 - prog(t, rb(2, 2.5), rb(2, 2.5) + .1) });
  }, 20);
  // 4 入侵：鎖匠＋黑白對換 → 回頭
  S('r4_locksmith', r(3), rb(3, 1.5), { cx: .6, cy: .58, z: 1.9 }, { cx: .62, cy: .58, z: 2.0 }, {});
  S('r4_locksmith', rb(3, 1.5), r(4), { cx: .5, cy: .5, z: 1.05 }, { cx: .55, cy: .5, z: 1.12 }, { after: (g, t) => {
    const n = Math.floor(prog(t, rb(3, 1.5), r(4)) * 40), sq = 90, x0 = W * .52, y0 = H * .12;
    g.save(); g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff';
    for (let k = 0; k < n; k++) { const c = Math.floor(hash(k * 3.3) * 64); g.fillRect(x0 + (c % 8) * sq, y0 + Math.floor(c / 8) * sq * .95, sq, sq * .95); }
    g.restore(); } });
  reactPanel(rb(3, 2.5), r(4), 'A_look_back', { side: 'l', color: PAL.cream, split: .36, h: 1100 });
  // 5 背叛：教劍 → 背刺（刀痕＋衝擊幀）
  S('r5a_knight_teach', r(4), rb(4, 2), { cx: .45, cy: .5, z: 1.1 }, { cx: .45, cy: .5, z: 1.2 }, {});
  S('r5b_knight_betray', rb(4, 2), rb(4, 3), { cx: .42, cy: .38, z: 1.8 }, { cx: .42, cy: .38, z: 1.9 }, {});
  S('r5b_knight_betray', rb(4, 3), r(5), { cx: .5, cy: .5, z: 1.05 }, { cx: .5, cy: .5, z: 1.1 }, {});
  add(rb(4, 2), rb(4, 2.6), (g, t) => { slashArc(g, W * .5, H * .55, 460, -2.6, .2, t, rb(4, 2), { w: 64 }); sfx(g, '唰', W * .3, H * .32, t, rb(4, 2), { size: 200 }); }, 50);
  add(rb(4, 2), rb(4, 2) + .1, (g, t) => impactFrames(g, t, rb(4, 2), 2), 55);
  hold(rb(4, 2), .07);
  // 6 黑手：毒落茶碗（漣漪）→ 照樣喝下
  S('r6_poison', r(5), rb(5, 1.5), { cx: .46, cy: .3, z: 2.0 }, { cx: .47, cy: .38, z: 2.1 }, { after: (g, t) => {
    for (let k = 0; k < 3; k++) { const p = prog(t, r(5) + .3 + k * .15, r(5) + .3 + k * .15 + .9, E.out);
      if (p > 0) { g.save(); g.strokeStyle = PAL.blood; g.globalAlpha = 1 - p; g.lineWidth = 4; g.beginPath(); g.ellipse(W * .5, H * .62, 60 + p * 420, 18 + p * 120, 0, 0, 7); g.stroke(); g.restore(); } } } });
  S('r6_poison', rb(5, 1.5), r(6), { cx: .6, cy: .66, z: 1.35 }, { cx: .6, cy: .68, z: 1.45 }, { filter: 'blur(4px) brightness(.55)' });
  Actor(rb(5, 1.5), r(6), [{ at: rb(5, 1.5), pose: 'A_tea_drink', x: W * .5, y: H * 1.04, h: 900 }]);
  // 7 必敗：金幣雨＋賠率 → 端著茶微笑
  S('r7_bets', r(6), rb(6, 2), { cx: .5, cy: .5, z: 1.05 }, { cx: .5, cy: .55, z: 1.15 }, { after: (g, t) => {
    for (let k = 0; k < 14; k++) partPath(g, CUT.coin, t, r(6) + k * .05, r(6) + k * .05 + .7, [[hash(k) * W, -100], [hash(k) * W + 60, H + 120]], 70 + hash(k * 3) * 50, { ease: E.in, blur: 3, r: p => p * 9 + k });
    const n = Math.floor(lerp(2, 999, prog(t, r(6), rb(6, 2), E.expo)));
    txt(g, `1 : ${n}`, W * .24, H * .2, { font: 'Georgia', size: 110, color: PAL.cream, stroke: 8 }); } });
  S('r7_bets', rb(6, 2), r(7), { cx: .5, cy: .6, z: 2.0 }, { cx: .5, cy: .62, z: 2.1 }, {});
  reactPanel(rb(6, 2.5), r(7), 'A_tea_smile', { color: PAL.black, lineColor: PAL.cream, split: .44, h: 1150});
  // 8 擦掉血、笑了 → 翻盤（整格旋轉 180° ＋反白）
  const flipT = T(22, 3);
  add(r(7), rb(7, 1.5), (g, t) => { reactCard(g, PAL.ink, t, { lineColor: PAL.blood, la: .25 }); }, 0);
  Actor(r(7), rb(7, 1.5), [{ at: r(7), pose: 'A_kneel', x: W * .5, y: H * .98, h: 700 },
    { at: rb(7, .75), pose: 'A_wipe_smirk', x: W * .5, y: H * 1.02, h: 800, mv: 'slide', d: .15 }]);
  const flipDraw = (g, t) => { reactCard(g, PAL.ink, t, { lineColor: PAL.blood, la: .3 }); actorDraw(g, 'A_wipe_smirk', W * .5, H * 1.9, 2200, { shadow: false }); };
  add(rb(7, 1.5), flipT, (g, t) => { flipDraw(g, t); if (t < rb(7, 1.5) + .1) flash(g, t, rb(7, 1.5), .1, '#fff', .6); }, 0);
  add(flipT, T(23), (g, t) => {
    const p = prog(t, flipT, T(23), E.in);
    g.save(); g.translate(W / 2, H / 2); g.rotate(Math.PI * p); g.scale(lerp(1, .8, Math.sin(p * Math.PI)), lerp(1, .8, Math.sin(p * Math.PI))); g.translate(-W / 2, -H / 2); flipDraw(g, t); g.restore();
    if (p > .5) invert(g);
  }, 0);
  add(flipT, T(23) + .2, (g, t) => slam(g, '翻盤', W / 2, H / 2, t, flipT, { font: 'Qiji', size: 300, color: PAL.cream, stroke: 0 }), 75);
  R1.forEach(([w, en, red], k) => {
    rapLyric(4 + k, k + 1, k < 7 ? ['敵', '招', 'ATTACK'] : ['我', '手', 'COUNTER'], red);
    if (w) { add(r(k) + BL * .9, (k < 7 ? r(k + 1) : T(23)), (g, t) => {
      stamp(g, w, W - 300, 190, t, r(k) + BL * .9, { size: 84, seed: k * 37, r: -.1 + hash(k) * .12, plate: true });
      if (t > r(k) + BL * 1.1) txt(g, en, W - 300, 300, { font: 'Georgia', size: 24, ls: 8, color: PAL.cream, alpha: .9 });
    }, 72); shake(r(k) + BL * .9, 12, .18); }
  });

  // ---------- 副歌一：一拍一格往前跳 ----------
  const BY = H * .8;   // 側面棋盤地板線（在字幕棋格列上方）
  S('s_board_side', T(23), T(24), { cx: .4, cy: .55, z: 1.15 }, { cx: .6, cy: .55, z: 1.2 }, { ease: E.lin, after: (g, t) => particles(g, t, 'gold', { n: 60 }) });
  { const ks = [0, 1, 2, 3].map(b => ({ at: T(23, b), pose: CY.A_run, fpb: 4, cyc0: T(23), x: W * (.2 + b * .18), y: BY, h: 520, mv: b ? 'hop' : 'cut', d: .3, arc: 120 }));
    Actor(T(23), T(24), ks, { pop: false, after: (g, t, x, y) => { for (let b = 1; b < 4; b++) dustPuff(g, W * (.2 + b * .18), BY, t, T(23, b) + .3); } }); }
  S('c2_corridor', T(24), T(24, 2), { cx: .5, cy: .5, z: 1.0 }, { cx: .5, cy: .52, z: 1.35 }, { ease: E.expo, after: (g, t) => speedLines(g, t, { color: PAL.cream, alpha: .35, inner: .42 }) });
  add(T(24, 2), T(25), (g, t) => { reactCard(g, PAL.crimson, t, { lineColor: PAL.black, la: .3 }); streaks(g, t, { color: PAL.cream, alpha: .5 }); }, 0);
  Actor(T(24, 2), T(25), [{ at: T(24, 2), pose: CY.A_run, fpb: 4, x: -300, y: H * 1.06, h: 1000 },
    { at: T(24, 2) + .01, pose: CY.A_run, fpb: 4, cyc0: T(24, 2), x: W * .55, y: H * 1.06, h: 1000, mv: 'dash', d: .25, vx: 160 }], { pop: false });
  cuts([
    ['c2_corridor', 25, 0, { cx: .5, cy: .5, z: 1.1 }, { cx: .5, cy: .5, z: 1.15 }],
    ['c2_corridor', 25, 1, { cx: .5, cy: .5, z: 1.25 }, { cx: .5, cy: .5, z: 1.3 }, { inv: true }],
    ['c2_corridor', 25, 2, { cx: .5, cy: .55, z: 1.45 }, { cx: .5, cy: .55, z: 1.5 }],
    ['c2_corridor', 25, 3, { cx: .5, cy: .58, z: 1.7 }, { cx: .5, cy: .58, z: 1.75 }, { inv: true }],
  ], T(26));
  add(T(26), T(26, 2), (g, t) => {
    const p = prog(t, T(26), T(26) + .25, E.expo);
    panels(g, [
      { poly: [[0, 0], [W * .58 - 200 * (1 - p), 0], [W * .42 - 200 * (1 - p), H], [0, H]], draw: g2 => drawCam(g2, IMG.c2_corridor, { cx: .5, cy: .55, z: 1.2 - .05 * p, x: -300 }) },
      { poly: [[W * .58 + 400 * (1 - p), 0], [W, 0], [W, H], [W * .42 + 400 * (1 - p), H]], draw: g2 => drawCam(g2, IMG.c2b_corridor_turn, { cx: .5, cy: .42, z: 2.1, x: 340 }) },
    ]);
  }, 0);
  cuts([
    ['c2b_corridor_turn', 26, 2, { cx: .5, cy: .5, z: 1.05 }, { cx: .5, cy: .5, z: 1.2 }],
    ['c3_pawn_pile', 27, 0, { cx: .22, cy: .8, z: 2.5 }, { cx: .26, cy: .8, z: 2.55 }],
    ['c3_pawn_pile', 27, 1, { cx: .78, cy: .8, z: 2.5 }, { cx: .74, cy: .8, z: 2.55 }],
    ['c3_pawn_pile', 27, 2, { cx: .5, cy: .38, z: 1.8 }, { cx: .5, cy: .38, z: 1.9 }],
    ['c3_pawn_pile', 28, 0, { cx: .5, cy: .5, z: 1.2 }, { cx: .5, cy: .5, z: 1.02 }, { ease: E.expo, after: (g, t) => particles(g, t, 'ember', { n: 50 }) }],
  ], T(28, 2));
  Actor(T(28), T(28, 2), [{ at: T(28), pose: 'A_jump', x: W * .5, y: H * .9, h: 520 },
    { at: T(28) + .02, pose: 'A_jump', x: W * .5, y: H * .55, h: 620, mv: 'hop', d: .5, arc: 120, ease: E.out }], { pop: false });
  add(T(28, 2), T(29), (g, t) => {
    koText(g, '封侯', W / 2, H / 2 - 40, 560, PAL.crimson, g2 => drawCam(g2, IMG.c3_pawn_pile, { cx: .5, cy: .4, z: 1.3 + .1 * prog(t, T(28, 2), T(29)) }));
  }, 0);
  shake(T(28, 2), 18, .3);
  S('s_spot', T(29), T(30), { cx: .5, cy: .55, z: 1.0 }, { cx: .5, cy: .5, z: 1.35 }, { ease: E.in, after: (g, t) => {
    fxSeq(g, 'gold', t, T(29), { alpha: .8 }); particles(g, t, 'gold', { n: 120, up: true }); speedLines(g, t, { color: PAL.goldL, alpha: prog(t, T(29, 2), T(30)) * .5, inner: .3 }); } });
  Actor(T(29), T(30), [{ at: T(29), pose: 'A_reach_crown', x: W * .5, y: H * .98, h: 640 },
    { at: T(29, 2), pose: 'A_reach_crown', x: W * .5, y: H * 1.25, h: 1150, mv: 'slide', d: .5, ease: E.io }], { after: (g, t, x, y, h) => {
    part(g, CUT.crown, x, lerp(-150, y - h * 1.02, prog(t, T(29), T(30), E.out)), h * .2); } });
  S('c4b_queen', T(30), T(30, 2.5), { cx: .5, cy: .45, z: 1.25 }, { cx: .5, cy: .45, z: 1.05 }, { ease: E.expo, after: (g, t) => {
    particles(g, t, 'gold', { n: 140 }); slam(g, '后', W * .8, H * .45, t, T(30), { font: 'Qiji', size: 420, color: PAL.goldL, ghost: PAL.cream }); } });
  add(T(30), T(30) + .4, (g, t) => flash(g, t, T(30), .35), 90);
  shake(T(30), 22, .35);
  chorusRow(12, [0, 1, 2, 3, 4, 5, 6, 7], { bar: 23, red: [6, 7] });
  chorusRow(13, [0, 1, 2, 3, 4, 5, 6, 7], { bar: 25, flip: true });
  chorusRow(14, [0, 1, 2, 3, 4, 5, 6, 7], { bar: 27, red: [6, 7] });
  chorusRow(15, [0, .5, 1, 1.5, 2, 3, 3.5, 4], { bar: 29, promote: true, gold: true, t1: T(30, 2.4) });

  // ---------- 主歌二：冷色；嚥下苦膽 → 旋身換裝黑衣 → 兩面逢迎 → 裂縫穿行 → 天平 ----------
  const cold = 'saturate(.75) brightness(.92) contrast(1.05)';
  cuts([
    ['v2_bitter', 30, 2.5, { cx: .4, cy: .35, z: 1.9 }, { cx: .4, cy: .35, z: 2.0 }],
    ['v2_bitter', 31, 2, { cx: .45, cy: .5, z: 1.05 }, { cx: .4, cy: .5, z: 1.15 }],
  ], T(32), { filter: cold });
  // 32：轉圈（快速左右翻）→ 圓形展開換成黑衣抱臂
  const chg = T(32, 2);
  S('s_cellar', T(32), T(33), { cx: .5, cy: .55, z: 1.2 }, { cx: .5, cy: .55, z: 1.32 }, { filter: 'brightness(.55) saturate(.6)' });
  add(T(32), chg, (g, t) => {
    // 紙片翻轉式旋身：寬度隨 cos 收放，背面時左右翻；越轉越快，第 2 拍剛好轉回正面
    const sp = prog(t, T(32), chg), c = Math.cos(Math.PI * 5 * sp * sp);
    actorDraw(g, 'A_twirl', W * .5, H * .98, 760 + 60 * sp, { flip: c < 0, sx: Math.max(.12, Math.abs(c)) });
    particles(g, t, 'gold', { n: 60, alpha: sp });
  }, 30);
  add(chg, T(33), (g, t) => circleReveal(g, W * .5, H * .55, prog(t, chg, chg + .35, E.expo), g2 => {
    drawCam(g2, IMG.s_cellar, { cx: .5, cy: .55, z: 1.3 }, { filter: 'brightness(.45) saturate(.3)' });
    actorDraw(g2, 'B_arms_crossed', W * .5, H * 1.02, 880, { pop: 1 - prog(t, chg, chg + .12) }); }), 31);
  add(chg, chg + .35, (g, t) => flash(g, t, chg, .3, '#dfe8ff', .8), 90);
  // 33：東邊敬酒（舉杯朝左）／西邊逢迎（朝右鞠躬）—— 左右對切
  S('v2_toast', T(33), T(33, 2), { cx: .3, cy: .3, z: 1.6 }, { cx: .28, cy: .3, z: 1.7 }, { filter: cold });
  reactPanel(T(33), T(33, 2), 'B_toast', { side: 'r', color: PAL.crimson, split: .55, h: 1000, after: (g, t) => tag(g, '東 · 敬酒', W * .62, H * .12, t, T(33, .3), { bg: PAL.cream, color: PAL.black, size: 40, sub: 'EAST' }) });
  S('v2_toast', T(33, 2), T(34), { cx: .72, cy: .3, z: 1.6 }, { cx: .74, cy: .3, z: 1.7 }, { filter: cold });
  reactPanel(T(33, 2), T(34), 'B_bow_right', { side: 'l', color: PAL.cream, lineColor: PAL.black, split: .45, h: 1000, after: (g, t) => tag(g, '西 · 逢迎', W * .08, H * .12, t, T(33, 2.3), { bg: PAL.crimson, color: PAL.cream, size: 40, sub: 'WEST' }) });
  S('v2_toast', T(34), T(34, 2), { cx: .5, cy: .5, z: 1.05 }, { cx: .5, cy: .5, z: 1.12 }, { filter: cold });
  // 34.2：巨手互挖 → 從裂縫裡穿過來（由遠到近）
  S('s_crack', T(34, 2), T(36, 2), { cx: .5, cy: .45, z: 1.05 }, { cx: .5, cy: .5, z: 1.3 }, { ease: E.io, filter: cold, after: (g, t) => {
    growLine(g, zigzag(W * .5, 0, W * .5, H, 16, 18, 5), prog(t, T(34, 2), T(35), E.io), { color: PAL.cream, w: 4 });
    [0, 2, 4, 6].forEach(b => debris(g, b % 4 ? W * .22 : W * .8, H * .82, t, T(34, 2) + b * BL, { n: 12, colors: ['#3a3440', PAL.cream], speed: 500, dir: -Math.PI / 2, spread: 1.6, seed: b, size: 14, life: .7 })); } });
  Actor(T(35, 2), T(36, 2), [{ at: T(35, 2), pose: CY.B_sneak, fpb: 2, x: W * .5, y: H * .62, h: 260, vy: 0 },
    { at: T(35, 2) + .02, pose: CY.B_sneak, fpb: 2, cyc0: T(35, 2), x: W * .5, y: H * 1.02, h: 760, mv: 'slide', d: T(36, 2) - T(35, 2) - .1, ease: E.in }], { pop: false });
  add(T(34, 2), T(36, 2), (g, t) => { sfx(g, '挖', W * .2, H * .25, t, T(34, 2), { size: 140, r: -.1 }); sfx(g, '挖', W * .8, H * .25, t, T(34, 3), { size: 140, r: .12 }); }, 46);
  // 36.2：一瞥 → 37 天平傾斜 → 38 捏著白兵 → 38.2 銳眼
  closeUp(T(36, 2), T(37), 'B_look_back', { x: W * .45, h: 2300, flip: true, color: PAL.ink, vx: 50 });
  S('v2_scale', T(37), T(38), { cx: .5, cy: .5, z: 1.18, r: .06 }, { cx: .5, cy: .5, z: 1.15, r: -.03 }, { ease: E.io, filter: cold });
  closeUp(T(38), T(38, 2), 'B_pawn', { x: W * .5, h: 2300, color: PAL.ink, vx: -30, after: (g, t) => glint(g, W * .5 + (.32 - .5) * 2300 * .66, 2300 * .45 - 80, 260 * prog(t, T(38, .5), T(38, .7), E.out), 1 - prog(t, T(38, 1), T(38, 2))) });
  S('v1_eye_sharp', T(38, 2), T(39), { cx: .5, cy: .52, z: 1.3 }, { cx: .5, cy: .52, z: 1.15 }, { filter: cold });
  add(T(38, 2), T(38, 2) + .3, (g, t) => flash(g, t, T(38, 2), .25), 90);
  { const u = LYR[16].units[0], s0 = T(30, 2.5); if (u.start < s0) { u.start = s0; LYR[16].start = s0; } }
  [16, 17, 18, 19].forEach(i => verseLyric(i, false));

  // ---------- 饒舌二：反擊（MOVE 計數）——女僕親自出手 ----------
  const R2 = [['過河', '做了過河卒子'], ['鑿道', '鑿成地道'], ['燎原', '破曉'], ['殘局', '最後一招'], ['求饒', '求饒'], ['自縛', '你們的牢'], ['仰視', '在笑'], [null, '王冠']];
  const q = k => LS(20 + k), qb = (k, beats) => q(k) + beats * BL;
  const FY = H * .95;   // 地板線
  // 0 過河：衝進畫面 → 跳過河 → 落地揚塵；鏡頭跟著往右
  S('x0_river', q(0), q(1), { cx: .3, cy: .62, z: 1.35 }, { cx: .66, cy: .6, z: 1.45 }, { ease: E.io, after: (g, t) => {
    streaks(g, t, { color: PAL.cream, alpha: .35, n: 26 });
    dustPuff(g, 1320, FY, t, qb(0, 2) + .32, { scale: 1.3 });
  } });
  Actor(q(0), q(1), [
    { at: q(0), pose: CY.B_run, fpb: 4, flip: true, x: -260, y: FY, h: 720 },
    { at: q(0) + .02, pose: CY.B_run, fpb: 4, cyc0: q(0), flip: true, x: 560, y: FY, h: 720, mv: 'dash', d: .3, vx: 120 },
    { at: qb(0, 2), pose: CY.B_run, fpb: 4, cyc0: q(0), flip: true, x: 1320, y: FY, h: 700, mv: 'hop', d: .32, arc: 300, vx: 60 },
  ], { pop: false });
  add(q(0), q(1), (g, t) => { const x = lerp(W + 400, -500, prog(t, q(0), q(1))); fgPiece(g, 'pawn', x, H + 80, 760); fgPiece(g, 'pawn', x + 1500, H + 120, 900); }, 40);

  // 1 鑿道：三拍三鎬，碎石＋鏘
  S('s_tunnel', q(1), q(2), { cx: .55, cy: .55, z: 1.15 }, { cx: .62, cy: .55, z: 1.25 }, { filter: 'brightness(.85)', after: (g, t) => {
    growLine(g, [[W * .05, H * .9], [W * .3, H * .86], [W * .6, H * .9], [W * .95, H * .82]], prog(t, q(1), q(2)), { color: PAL.goldL, w: 6, dash: [18, 14] });
  } });
  { const hits = [0, 1, 2].map(b => qb(1, b + .25));
    Actor(q(1), q(2), [{ at: q(1), pose: 'B_pickaxe', x: 760, y: FY, h: 800, r: dt => {
      let r = -.1; for (const h of hits) { const a = prog(q(1) + dt, h - .14, h, E.in), b = prog(q(1) + dt, h, h + .16, E.out); if (a > 0 && b < 1) r = lerp(-.1, .16, a) - (.26 * b); } return r; } }], { pop: false });
    add(q(1), q(2), (g, t) => { hits.forEach((h, k) => { debris(g, 560, FY - 40, t, h, { n: 18, colors: ['#6b5240', PAL.cream, '#3a2a20', PAL.gold], speed: 700, dir: -Math.PI / 2, spread: 2.2, seed: k * 9, size: 16, life: .8 });
      shockRing(g, 560, FY - 20, t, h, { r: 200, flat: .3, color: PAL.goldL, w: 10 }); });
      sfx(g, '鏘', 420, 330, t, hits[1], { size: 190, r: -.18 }); sfx(g, '鏘', 1080, 260, t, hits[2], { size: 150, r: .1, color: PAL.goldL }); }, 45);
    hits.forEach(h => shake(h, 9, .14)); }

  // 2 火種 → 破曉
  const dawnT = qb(2, 2);
  S('s_cellar', q(2), dawnT, { cx: .5, cy: .55, z: 1.25 }, { cx: .5, cy: .52, z: 1.4 }, { filter: 'brightness(.55) saturate(.8)', after: (g, t) => {
    fxSeq(g, 'fire', t, qb(2, .8), { y: H * .25, h: H * .9, alpha: prog(t, qb(2, .8), dawnT) * .95, rate: 1.2 });
  } });
  Actor(q(2), dawnT, [{ at: q(2), pose: 'B_torch', x: W * .5, y: FY, h: 780 }], { after: (g, t, x, y, h) => {
    const fx = x + (.12 - .5) * h * .67, fy = y - h * .88; glint(g, fx, fy, 170 + 30 * Math.sin(t * 20), .85);
    fxSeq(g, 'fire', t, qb(2, 1.2), { y: H * .55, h: H * .6, alpha: prog(t, qb(2, 1.2), dawnT) * .8, rate: 1.3, flip: true }); } });
  S('s_dawn', dawnT, q(3), { cx: .5, cy: .5, z: 1.25 }, { cx: .5, cy: .45, z: 1.05 }, { ease: E.expo, after: (g, t) => {
    fxSeq(g, 'lava', t, dawnT, { alpha: .8 }); } });
  Actor(dawnT, q(3), [{ at: dawnT, pose: 'B_back', x: W * .5, y: FY + 10, h: 560, filter: 'brightness(.6) sepia(.4)' }], { pop: false });
  add(dawnT, dawnT + .4, (g, t) => flash(g, t, dawnT, .35, '#ffd9a0'), 90);

  // 3 最後一招：殘譜特寫 → 反應格舉著那一頁
  const k3 = qb(3, 1.5);
  S('x4_lastpage', q(3), k3, { cx: .66, cy: .48, z: 1.6 }, { cx: .64, cy: .48, z: 1.75 }, { after: (g, t, p, cam, im) => {
    arrow(g, [imgPt(im, cam, .62, .45), imgPt(im, cam, .7, .36)], prog(t, qb(3, .5), qb(3, 1.5), E.out), { color: PAL.blood, w: 8, head: 30 });
    tag(g, '缺 · 最後一手', 140, 150, t, qb(3, 1.2), { bg: PAL.crimson, color: PAL.cream, size: 34, sub: 'MISSING · LAST MOVE' }); } });
  add(k3, q(4), (g, t) => {
    const p = prog(t, k3, k3 + .22, E.expo);
    panels(g, [{ poly: [[W * .38 + 300 * (1 - p), 0], [W, 0], [W, H], [W * .26 + 300 * (1 - p), H]], draw: g2 => reactCard(g2, PAL.crimson, t, { cx: W * .7, cy: H * .45 }) },
               { poly: [[0, 0], [W * .38 + 300 * (1 - p), 0], [W * .26 + 300 * (1 - p), H], [0, H]], draw: g2 => drawCam(g2, IMG.x4_lastpage, { cx: .58, cy: .45, z: 1.5, x: -380 }) }]);
  }, 0);
  Actor(k3, q(4), [{ at: k3, pose: 'B_page', x: W * .7, y: H + 120, h: 1150 }], { z: 35, after: (g, t, x, y, h) => {
    ringMark(g, x + (.12 - .5) * h * .7, y - h * .55, 130, prog(t, k3 + .15, k3 + .5, E.out), { color: PAL.cream, w: 6 }); } });

  // 4 騎士跪雨中 → 背影 → 回頭冷眼
  const k4a = qb(4, 1.5), k4b = qb(4, 2.3);
  S('x5_knight_beg', q(4), k4a, { cx: .45, cy: .68, z: 1.5 }, { cx: .45, cy: .7, z: 1.6 }, { after: (g, t) => particles(g, t, 'rain', { n: 130 }) });
  S('s_rain', k4a, q(5), { cx: .5, cy: .6, z: 1.2 }, { cx: .5, cy: .6, z: 1.3 }, { after: (g, t) => particles(g, t, 'rain', { n: 150 }) });
  Actor(k4a, q(5), [
    { at: k4a, pose: 'B_back', x: W * .5, y: FY, h: 760 },
    { at: k4b, pose: 'B_look_back', x: W * .52, y: H * 1.75, h: 2000, flip: true },
  ], { after: (g, t) => particles(g, t, 'rain', { n: 60, seed: 3 }) });
  add(k4b - .05, k4b + .08, (g, t) => { const im = IMG.s_rain; whip(g, g2 => drawCam(g2, im, { cx: .5, cy: .6, z: 1.3 }), 260 * (1 - prog(t, k4b - .05, k4b + .08))); }, 33);

  // 5 棋規成牢：居合 → 白閃 → 斬 → 籠子被劈開
  const cut5 = qb(5, 2);
  S('s_cage', q(5), cut5, { cx: .5, cy: .5, z: 1.15 }, { cx: .5, cy: .5, z: 1.25 }, {});
  add(cut5, q(6), (g, t) => {
    const sep = 320 * prog(t, cut5 + .1, q(6), E.expo);
    sliceSplit(g, g2 => drawCam(g2, IMG.s_cage, { cx: .5, cy: .5, z: 1.25 }), W * .55, H * .515, -.52, sep);
  }, 0);
  Actor(q(5), q(6), [
    { at: q(5), pose: 'B_iaido', x: W * .3, y: FY, h: 700 },
    { at: cut5, pose: 'B_slash', x: W * .36, y: FY, h: 760, mv: 'dash', d: .1 },
  ], { pop: false });
  add(cut5 - .1, cut5 + .5, (g, t) => {
    flash(g, t, cut5 - .1, .1, '#fff', .9);
    slashLine(g, [W * .12, H * .95], [W * .98, H * .08], t, cut5, { w: 30 });
    slashArc(g, W * .38, H * .62, 420, -2.2, .4, t, cut5 + .02, { w: 60 });
    debris(g, W * .55, H * .5, t, cut5 + .05, { n: 30, colors: [PAL.goldL, PAL.gold, PAL.cream], speed: 1100, size: 20 });
    sfx(g, '斬', W * .78, H * .7, t, cut5 + .05, { size: 260, r: .1, life: .55 });
  }, 50);
  add(cut5, cut5 + .12, (g, t) => impactFrames(g, t, cut5 + .02, 3), 55);
  hold(cut5 + .02, .1); shake(cut5 + .12, 22, .3);

  // 6 巨人低頭（嚇到）→ 彈出棋子 → 正中巨眼 → 眨眼笑
  const fl = qb(6, 1), hit6 = qb(6, 1.6), k6 = qb(6, 2.25);
  S('s_giants_down', q(6), hit6, { cx: .5, cy: .25, z: 1.9 }, { cx: .5, cy: .5, z: 1.02 }, { ease: E.expo });
  Actor(q(6), hit6, [{ at: q(6), pose: 'B_flick', x: W * .3, y: H * 1.02, h: 520, flip: true }], { pop: false });
  add(fl, hit6, (g, t) => {
    partPath(g, CUT.pawn, t, fl, hit6, [[W * .3 + .42 * 520 * .67, H * 1.02 - 520 * .62], [W * .42, H * .02], [W * .5, H * .24]], 130, { ease: E.lin, blur: 5, r: p => p * 12 });
  }, 45);
  S('s_giant_eye', hit6, k6, { cx: .51, cy: .55, z: 1.6 }, { cx: .51, cy: .55, z: 1.75 }, { after: (g, t, p, cam, im) => {
    const [x, y] = imgPt(im, cam, .51, .55);
    shockRing(g, x, y, t, hit6, { r: 520, color: PAL.cream, w: 26 });
    for (let k = 0; k < 6; k++) { const a = k * 1.05 + .3; growLine(g, zigzag(x, y, x + Math.cos(a) * 520, y + Math.sin(a) * 420, 7, 26, k + 3), prog(t, hit6, hit6 + .12, E.out), { color: PAL.cream, w: 5 }); }
    debris(g, x, y, t, hit6, { n: 30, speed: 1200, size: 20 });
    sfx(g, '啪', W * .78, H * .3, t, hit6, { size: 240, r: .14 });
  } });
  add(hit6, hit6 + .08, (g, t) => impactFrames(g, t, hit6, 2), 55);
  hold(hit6, .07); shake(hit6 + .07, 20, .28);
  add(k6, q(7), (g, t) => { reactCard(g, PAL.black, t, { lineColor: PAL.cream, la: .18 }); }, 0);
  Actor(k6, q(7), [{ at: k6, pose: 'B_flick', x: W * .58, y: H * 1.95, h: 2300, vx: -40 }]);
  add(k6, q(7), (g, t) => slam(g, '笑', W * .2, H * .48, t, k6 + .05, { font: 'Qiji', size: 330, color: PAL.blood, ghost: PAL.cream }), 46);

  // 7 踏上最後一格：一拍一階 → 王冠落下 → 換裝女王
  const st0 = q(7), crownT = T(46, 2), qn = T(46, 3), ins0 = st0 + BL * 1.5, ins1 = st0 + BL * 2.5;
  S('s_stairs', st0, qn, { cx: .5, cy: .7, z: 1.15 }, { cx: .5, cy: .35, z: 1.3 }, { ease: E.io, after: (g, t) => particles(g, t, 'gold', { n: 90, up: true }) });
  { const ks = [], n = Math.max(2, Math.round((crownT - st0) / BL));
    for (let k = 0; k < n; k++) { const f = k / (n - 1);
      ks.push({ at: st0 + k * BL, pose: k % 2 ? 'B_step_up_2' : 'B_step_up', x: W * (.42 + .06 * (k % 2)), y: lerp(H * .98, H * .7, f), h: lerp(640, 420, f), mv: k ? 'hop' : 'cut', d: .2, arc: 60 }); }
    Actor(st0, qn, ks, { pop: false, after: (g, t, x, y, h) => {
      if (t > crownT - .3) part(g, CUT.crown, x + h * .075, lerp(-200, y - h * .94, prog(t, crownT - .3, crownT, E.in)), h * .22);   // 頭部中心在腳底右方 .075h（朝右側身）
      shockRing(g, x, y - h, t, crownT, { r: 240, color: PAL.goldL }); } }); }
  // 插一拍臉部特寫：斜切格滑入
  add(ins0, ins1, (g, t) => {
    const p = prog(t, ins0, ins0 + .18, E.expo);
    panels(g, [{ poly: [[W * .45 + 900 * (1 - p), 0], [W, 0], [W, H], [W * .3 + 900 * (1 - p), H]], draw: g2 => { reactCard(g2, PAL.black, t, { lineColor: PAL.goldL, la: .25 });
      actorDraw(g2, 'B_step_up', W * .74 + 900 * (1 - p) - (t - ins0) * 60, H * 2.05, 2400, { shadow: false }); } }], { inner: PAL.gold });
  }, 48);
  add(qn, T(47), (g, t) => {
    const p = prog(t, qn, qn + .3, E.expo);
    drawCam(g, IMG.s_stairs, { cx: .5, cy: .35, z: 1.3 });
    circleReveal(g, W * .5, H * .4, p, g2 => { reactCard(g2, PAL.crimson, t, { la: .3 }); particles(g2, t, 'gold', { n: 120, up: true }); });
  }, 0);
  Actor(qn, T(47), [{ at: qn, pose: 'C_crowned', x: W * .5, y: H * 1.12, h: 1250 }], { z: 35 });
  add(qn, qn + .35, (g, t) => flash(g, t, qn, .3, '#ffe9b0'), 90);

  R2.forEach(([w, red], k) => {
    rapLyric(20 + k, k + 1, ['我', '手', 'MOVE'], red);
    if (w) add(q(k) + BL * .9, q(k + 1), (g, t) => {
      stamp(g, w, W - 300, 190, t, q(k) + BL * .9, { size: 84, seed: k * 53 + 7, r: -.1 + hash(k + 9) * .12, color: k % 2 ? PAL.goldL : PAL.blood, plate: true }); }, 72);
  });
  // ---------- 副歌二：女王（走棋格 → 背影走遠 → 王座 → 將軍）----------
  S('s_board_side', T(47), T(48), { cx: .35, cy: .55, z: 1.15 }, { cx: .6, cy: .55, z: 1.2 }, { ease: E.lin, filter: 'sepia(.25) brightness(1.05)', after: (g, t) => fxSeq(g, 'gold', t, T(47), { alpha: .7 }) });
  { const ks = [0, 1, 2, 3].map(b => ({ at: T(47, b), pose: CY.C_walk, fpb: 2, cyc0: T(47), x: W * (.22 + b * .17), y: BY, h: 560, mv: b ? 'slide' : 'cut', d: .28, ease: E.io }));
    Actor(T(47), T(48), ks, { pop: false, bounce: 8 }); }
  S('s_throne', T(48), T(49), { cx: .5, cy: .6, z: 1.1 }, { cx: .5, cy: .5, z: 1.3 }, { ease: E.io, after: (g, t) => particles(g, t, 'gold', { n: 80 }) });
  Actor(T(48), T(49), [{ at: T(48), pose: CY.C_back, fpb: 1, x: W * .5, y: H * 1.05, h: 820 },
    { at: T(48) + .02, pose: CY.C_back, fpb: 1, cyc0: T(48), x: W * .5, y: H * .72, h: 380, mv: 'slide', d: T(49) - T(48) - .05, ease: E.lin }], { pop: false, bounce: 6 });
  add(T(49), T(50), (g, t) => {
    const ps = [0, 1, 2].map(k => prog(t, T(49, k), T(49, k) + .2, E.expo));
    const cell = (k, pose, col, x, fl) => g2 => { reactCard(g2, col, t, { lineColor: k === 1 ? PAL.black : PAL.goldL, la: .22, cx: x }); if (ps[k] <= 0) return;
      actorDraw(g2, pose, x, H * 1.12 + (1 - ps[k]) * (k % 2 ? -H : H) * .6, 1150, { shadow: false, flip: fl }); };
    panels(g, [
      { poly: [[0, 0], [W * .36, 0], [W * .28, H], [0, H]], draw: cell(0, 'C_cape_swirl', PAL.ink, W * .16) },
      { poly: [[W * .36, 0], [W * .7, 0], [W * .62, H], [W * .28, H]], draw: cell(1, 'C_crowned', PAL.crimson, W * .49) },
      { poly: [[W * .7, 0], [W, 0], [W, H], [W * .62, H]], draw: cell(2, 'C_raise', PAL.ink, W * .83) },
    ], { inner: PAL.gold });
  }, 0);
  useAct('C_cape_swirl', T(49), T(50)); useAct('C_crowned', T(49), T(50)); useAct('C_raise', T(49), T(50));
  add(T(50), T(50, 2), (g, t) => { reactCard(g, PAL.crimson, t, { lineColor: PAL.black, la: .3 }); streaks(g, t, { color: PAL.cream, alpha: .55 }); }, 0);
  Actor(T(50), T(50, 2), [{ at: T(50), pose: CY.C_run, fpb: 2, x: -400, y: H * 1.08, h: 1050 },
    { at: T(50) + .01, pose: CY.C_run, fpb: 2, cyc0: T(50), x: W * .5, y: H * 1.08, h: 1050, mv: 'dash', d: .25, vx: 120 }], { pop: false });
  S('s_dawn', T(50, 2), T(51), { cx: .5, cy: .5, z: 1.25 }, { cx: .5, cy: .45, z: 1.1 }, { ease: E.expo, after: (g, t) => fxSeq(g, 'lava', t, T(50, 2), { alpha: .6 }) });
  Actor(T(50, 2), T(51), [{ at: T(50, 2), pose: 'C_raise', x: W * .5, y: H * .97, h: 780 }], { after: (g, t) => { if (t < T(50, 2) + .12) flash(g, t, T(50, 2), .12, '#fff', .5); } });
  // 51：王座局部三刀（皇冠、手、臉）→ 52 全景＋蕾絲＋封侯
  add(T(51), T(52), (g, t) => {
    drawCam(g, IMG.s_throne, { cx: .5, cy: .45, z: 1.6 }, { filter: 'blur(5px) brightness(.5)' });
    const b = Math.floor((t - T(51)) / BL), sh = [[W * .5, 3820, 3600], [1560, 1740, 3000], [W * .5, 2490, 2650]][Math.min(2, b)];
    actorDraw(g, 'C_throne', sh[0], sh[1], sh[2], { shadow: false, pop: 1 - prog(t, T(51, b), T(51, b) + .08) });
    particles(g, t, 'gold', { n: 60 });
  }, 0);
  S('s_throne', T(52), T(53), { cx: .5, cy: .5, z: 1.25 }, { cx: .5, cy: .5, z: 1.05 }, { ease: E.expo, after: (g, t) => {
    particles(g, t, 'gold', { n: 130 });
    g.save(); g.globalAlpha = .5 * prog(t, T(52), T(52, 1)); g.drawImage(bake(CUT.lace, 'invert(1) sepia(1) saturate(2) brightness(.9)'), 0, 0, W, H); g.restore(); } });
  Actor(T(52), T(53), [{ at: T(52), pose: 'C_throne', x: W * .5, y: H * .97, h: 760 }], { after: (g, t) => slam(g, '封侯', W * .82, H * .5, t, T(52, 2), { font: 'Qiji', size: 220, color: PAL.goldL, ghost: PAL.cream }) });
  shake(T(52, 2), 18, .3);
  // 將軍：紅卡大字 → 女王指令（衝擊幀）→ 倒下的王
  add(T(53), T(53, 2), (g, t) => {
    card(g, PAL.crimson); halftone(g, .6); speedLines(g, t, { color: PAL.black, alpha: .5, inner: .3 });
    slam(g, '將軍', W / 2, H / 2 - 20, t, T(53), { font: 'Qiji', size: 430, color: PAL.cream, ghost: PAL.black, from: 1.6 });
    if (t > T(53, .5)) txt(g, 'C H E C K', W / 2, H - 170, { font: 'Georgia', size: 34, ls: 14, color: PAL.cream, alpha: prog(t, T(53, .5), T(53, 1)) });
  }, 0);
  shake(T(53), 30, .45);
  add(T(53), T(53) + .3, (g, t) => flash(g, t, T(53), .2), 90);
  add(T(53, 2), T(54), (g, t) => { card(g, PAL.cream); speedLines(g, t, { color: PAL.black, alpha: .55, cx: W * .5, cy: H * .2, inner: .25 }); }, 0);
  Actor(T(53, 2), T(54), [{ at: T(53, 2), pose: 'C_point', x: W * .5, y: H * 1.35, h: 1500 },
    { at: T(53, 2) + .01, pose: 'C_point', x: W * .5, y: H * 1.12, h: 1250, mv: 'slide', d: .25 }], { pop: false });
  add(T(53, 2), T(53, 2) + .1, (g, t) => impactFrames(g, t, T(53, 2), 3), 55);
  hold(T(53, 2) + .1, .08);
  S('f3_king_fallen', T(54), T(55), { cx: .45, cy: .5, z: 1.3 }, { cx: .45, cy: .5, z: 1.1 }, { ease: E.out, after: (g, t, p, cam, im) => {
    growLine(g, zigzag(...imgPt(im, cam, .36, .3), ...imgPt(im, cam, .5, .72), 9, 14, 11), prog(t, T(54), T(54) + .4, E.out), { color: PAL.cream, w: 4 });
    debris(g, ...imgPt(im, cam, .45, .5), t, T(54), { n: 24, colors: [PAL.black, PAL.cream, PAL.gold], speed: 800 }); } });
  shake(T(54), 16, .3);
  chorusRow(28, [0, 1, 2, 3, 4, 5, 6, 7], { bar: 47, gold: true, red: [6, 7] });
  chorusRow(29, [0, 1, 2, 3, 4, 5, 6, 7], { bar: 49, flip: true, gold: true });
  chorusRow(30, [0, 1, 2, 3, 4, 5, 6, 7], { bar: 51, gold: true, red: [6, 7] });
  chorusRow(31, [0, .5, 1, 1.5, 2, 4, 5, 6, 8], { bar: 53, gold: true, red: [0, 1], promote: false, sq: 104, t1: T(55, 2) });

  // ---------- 尾奏：作廢回放 → 王座 → 黎明 → 標題 ----------
  const replay = ['r1_scissors_rope', 'r2_rulebook', 'r3_crows', 'r4_locksmith', 'r5b_knight_betray', 'r6_poison', 'r7_bets', 's_giants'];
  replay.forEach((n, k) => {
    const t0 = T(55 + k * .5), t1 = T(55 + (k + 1) * .5);
    const rc = n === 'r2_rulebook' ? .69 : .5, rz = n === 'r2_rulebook' ? .5 : 0;
    S(n, t0, t1, { cx: rc, cy: .5, z: 1.2 + rz }, { cx: rc, cy: .5, z: 1.1 + rz }, { filter: 'grayscale(1) contrast(1.2) brightness(.75)', paper: n === 'r2_rulebook', after: (g, t) => {
      growLine(g, [[W * .22, H * .18], [W * .78, H * .82]], prog(t, t0 + .06, t0 + .2), { color: PAL.blood, w: 9 });
      growLine(g, [[W * .78, H * .18], [W * .22, H * .82]], prog(t, t0 + .2, t0 + .34), { color: PAL.blood, w: 9 });
      stamp(g, k === 7 ? '反將' : '作廢', W / 2, H / 2, t, t0 + .34, { size: 140, seed: k * 11, r: -.12 + hash(k) * .2, plate: 'rgba(239,230,210,.92)' });
      txt(g, k === 7 ? '攻守易位' : `第${'一二三四五六七'[k]}招 · ${R1[k][0]}`, W / 2, H - 165, { font: 'GenWan', size: 40, ls: 8, color: PAL.cream });
      txt(g, k === 7 ? 'THE TABLES TURN' : R1[k][1], W / 2, H - 115, { font: 'Georgia', size: 20, ls: 8, color: PAL.cream, alpha: .7 });
    } });
    shake(t0 + .34, 12, .2);
  });
  // 59：鎖鏈崩斷 → 最後一步 → 瞳孔裡的王冠
  S('o5_chains', T(59), T(59, 2), { cx: .5, cy: .45, z: 1.5 }, { cx: .5, cy: .45, z: 1.15 }, { ease: E.expo, after: (g, t) => {
    particles(g, t, 'ember', { n: 120 }); speedLines(g, t, { color: PAL.black, alpha: .45, inner: .4 }); } });
  add(T(59), T(59) + .3, (g, t) => flash(g, t, T(59), .25, '#ffe2a8'), 90); shake(T(59), 26, .4);
  S('o1_last_move', T(59, 2), T(60), { cx: .38, cy: .55, z: 2.1 }, { cx: .38, cy: .6, z: 2.25 }, { after: (g, t, p, cam, im) => {
    const [x, y] = imgPt(im, cam, .37, .68); glint(g, x, y, 300 * prog(t, T(59, 3), T(59, 3) + .2, E.out), 1 - prog(t, T(59, 3) + .2, T(60))); } });
  S('o1_last_move', T(60), T(60, 2), { cx: .5, cy: .5, z: 1.02 }, { cx: .52, cy: .5, z: 1.12 }, { after: (g, t, p, cam, im) => {
    const [x, y] = imgPt(im, cam, .6, .5); ringMark(g, x, y, 190, prog(t, T(60, .5), T(60, 1.6), E.out), { color: PAL.blood, w: 6 });
    tag(g, '王 · 無路可走', x + 120, y - 300, t, T(60, 1), { to: [x + 60, y - 120], bg: PAL.crimson, color: PAL.cream, size: 34, sub: 'NO LEGAL MOVES' }); } });
  S('o6_eye_crown', T(60, 2), T(61), { cx: .45, cy: .62, z: 2.0 }, { cx: .45, cy: .66, z: 1.7 }, { ease: E.expo });
  add(T(60, 2), T(60, 2) + .3, (g, t) => flash(g, t, T(60, 2), .22), 90);
  // 61：加冕下樓梯；62：版圖插滿金旗
  closeUp(T(61), T(61, 1), 'C_crowned', { h: 3400, y: 3300, after: (g, t) => particles(g, t, 'gold', { n: 80 }), bg: (g, t) => drawCam(g, IMG.s_stairs, { cx: .5, cy: .4, z: 1.6 }, { filter: 'blur(6px) brightness(.5)' }) });
  closeUp(T(61, 1), T(61, 2), 'C_cape_swirl', { h: 2600, y: 1500, vx: -90, flip: true, bg: (g, t) => drawCam(g, IMG.s_stairs, { cx: .5, cy: .6, z: 1.6 }, { filter: 'blur(6px) brightness(.5)' }) });
  S('s_stairs', T(61, 2), T(62), { cx: .5, cy: .45, z: 1.35 }, { cx: .5, cy: .45, z: 1.05 }, { ease: E.expo, after: (g, t) => particles(g, t, 'gold', { n: 140 }) });
  Actor(T(61, 2), T(62), [{ at: T(61, 2), pose: 'C_raise', x: W * .5, y: H * .95, h: 720 }], { after: (g, t) => { if (t < T(61, 2) + .12) flash(g, t, T(61, 2), .12, '#fff', .5); } });
  shake(T(61, 2), 16, .3);
  // 62～67：女王之舞（逐拍換舞姿；旋轉用正面／背面／翻面四格交替＝像素動畫式轉圈）
  const DB = b => T(62, b), DY = H * .95;
  const goldArc = (g, x, y, r, a0, t, t0) => slashArc(g, x, y, r, a0, a0 + 4.2, t, t0, { w: 26, dur: .16, edge: PAL.gold, core: PAL.goldL });
  // 第 1 小節：聚光舞台，屈膝禮 → 邀舞 → 華爾滋左右
  S('s_spot', DB(0), DB(4), { cx: .5, cy: .55, z: 1.05 }, { cx: .5, cy: .52, z: 1.2 }, { ease: E.io, after: (g, t) => {
    fxSeq(g, 'gold', t, DB(0), { alpha: .55 }); particles(g, t, 'petal', { n: 70 }); particles(g, t, 'gold', { n: 60 }); } });
  Actor(DB(0), DB(4), [
    { at: DB(0), pose: 'D_curtsy', x: W * .5, y: DY, h: 600 },
    { at: DB(1), pose: 'D_invite', x: W * .4, y: DY, h: 610, mv: 'slide', d: .18 },
    { at: DB(2), pose: 'D_waltz', x: W * .6, y: DY, h: 610, mv: 'slide', d: .2 },
    { at: DB(3), pose: 'D_waltz', flip: true, x: W * .48, y: DY, h: 610, mv: 'hop', d: .26, arc: 70 },
  ], { pop: false, bounce: 10, after: (g, t, x, y, h, k, i) => { if (i === 0) glint(g, x + h * .25, y - h * .9, 200 * prog(t, DB(0), DB(0) + .2, E.out), 1 - prog(t, DB(0) + .2, DB(1))); } });
  // 第 2 小節：半拍一格轉圈，金色弧光繞身，最後一拍展開披風
  S('s_spot', DB(4), DB(8), { cx: .5, cy: .55, z: 1.25 }, { cx: .5, cy: .55, z: 1.45 }, { ease: E.lin, after: (g, t) => {
    speedLines(g, t, { color: PAL.goldL, alpha: .18, inner: .45 }); particles(g, t, 'petal', { n: 90, speed: 1.6 }); } });
  { const spin = ['D_spin', 'D_spin_back', 'D_spin', 'D_spin_back', 'D_whirl', 'D_spin_back', 'D_spin'], ks = spin.map((n, k) => ({ at: DB(4 + k * .5), pose: n, flip: k % 4 >= 2, x: W * .5, y: DY, h: 700, pop: false }));
    ks.push({ at: DB(7.5), pose: 'D_cape_spread', x: W * .5, y: DY + 20, h: 820 });
    Actor(DB(4), DB(8), ks, { pop: false, after: (g, t, x, y, h) => {
      for (let k = 0; k < 7; k++) goldArc(g, x, y - h * .45, h * (.42 + .05 * (k % 2)), k * 1.7, t, DB(4 + k * .5));
      if (t >= DB(7.5)) { shockRing(g, x, y - h * .5, t, DB(7.5), { color: PAL.goldL, r: 700, w: 18 }); fxSeq(g, 'sparks', t, DB(7.5), { alpha: .8, once: true }); } } }); }
  add(DB(7.5), DB(7.5) + .2, (g, t) => flash(g, t, DB(7.5), .18, '#fff3d0', .8), 90); shake(DB(7.5), 14, .25);
  // 第 3 小節：巨王們俯身看她跳：阿拉貝斯克滑步 → 甩髮 → 甩裙左右
  S('s_giants_down', DB(8), DB(12), { cx: .5, cy: .5, z: 1.05 }, { cx: .5, cy: .55, z: 1.18 }, { ease: E.io, flicker: true, after: (g, t) => {
    fxSeq(g, 'leak', t, DB(8), { alpha: .45 }); particles(g, t, 'gold', { n: 90 }); particles(g, t, 'petal', { n: 50 }); } });
  Actor(DB(8), DB(12), [
    { at: DB(8), pose: 'D_arabesque', x: W * .25, y: DY, h: 600 },
    { at: DB(8) + .02, pose: 'D_arabesque', x: W * .45, y: DY, h: 600, mv: 'dash', d: .35, ease: E.out },
    { at: DB(9), pose: 'D_hair_flip', x: W * .5, y: DY, h: 600, mv: 'slide', d: .15 },
    { at: DB(10), pose: 'D_skirt_swish', x: W * .64, y: DY, h: 600, mv: 'slide', d: .22 },
    { at: DB(11), pose: 'D_skirt_swish', flip: true, x: W * .38, y: DY, h: 600, mv: 'slide', d: .22 },
  ], { pop: false, bounce: 10, ghostFilter: 'brightness(1.4) sepia(1) saturate(3)' });
  // 第 4 小節：大跳越過金色棋盤 → 落地定格（衝擊＋停格）→ 旋身
  S('s_board_side', DB(12), DB(16), { cx: .35, cy: .55, z: 1.15 }, { cx: .6, cy: .55, z: 1.22 }, { ease: E.lin, filter: 'sepia(.25) brightness(1.05)', after: (g, t) => {
    fxSeq(g, 'gold', t, DB(12), { alpha: .7 }); particles(g, t, 'petal', { n: 60 }); if (t < DB(14)) streaks(g, t, { color: PAL.goldL, alpha: .3 }); } });
  Actor(DB(12), DB(16), [
    { at: DB(12), pose: 'D_whirl', x: W * .14, y: BY, h: 520 },
    { at: DB(12.5), pose: 'D_leap', x: W * .72, y: BY, h: 560, mv: 'hop', d: .75, arc: 330, ghost: true, ease: E.lin },
    { at: DB(14), pose: 'D_finale', x: W * .72, y: BY, h: 600 },
    { at: DB(15), pose: 'D_whirl', flip: true, x: W * .55, y: BY, h: 580, mv: 'slide', d: .25 },
  ], { pop: false, bounce: 8, ghostFilter: 'brightness(1.5) sepia(1) saturate(3)', after: (g, t, x, y, h) => {
    if (t >= DB(14)) { dustPuff(g, W * .72, BY, t, DB(14), { color: PAL.goldL }); shockRing(g, W * .72, BY - h * .5, t, DB(14), { color: PAL.goldL, w: 16 }); } } });
  add(DB(14), DB(14) + .1, (g, t) => impactFrames(g, t, DB(14), 2), 55);
  add(DB(14), DB(14) + .2, (g, t) => flash(g, t, DB(14), .15, '#fff3d0', .7), 90);
  hold(DB(14), .08); shake(DB(14), 18, .3);
  // 第 5 小節：三面鏡（左右翻面＋中間展披風）→ 全景定格 → 謝幕跪禮
  add(DB(16), DB(18), (g, t) => {
    const ps = [0, 1, 2].map(k => prog(t, DB(16 + k * .5), DB(16 + k * .5) + .2, E.expo));
    const cell = (k, pose, col, x, fl) => g2 => { reactCard(g2, col, t, { lineColor: PAL.goldL, la: .22, cx: x }); particles(g2, t, 'gold', { n: 40 });
      if (ps[k] > 0) actorDraw(g2, pose, x, H * 1.08 + (1 - ps[k]) * (k === 1 ? -H : H) * .6, 1100, { shadow: false, flip: fl }); };
    panels(g, [
      { poly: [[0, 0], [W * .36, 0], [W * .28, H], [0, H]], draw: cell(0, 'D_spin', PAL.crimson, W * .17) },
      { poly: [[W * .36, 0], [W * .7, 0], [W * .62, H], [W * .28, H]], draw: cell(1, 'D_cape_spread', PAL.ink, W * .49) },
      { poly: [[W * .7, 0], [W, 0], [W, H], [W * .62, H]], draw: cell(2, 'D_spin', PAL.crimson, W * .82, true) },
    ], { inner: PAL.gold });
  }, 0);
  useAct('D_spin', DB(16), DB(18)); useAct('D_cape_spread', DB(16), DB(18));
  S('s_throne', DB(18), DB(20), { cx: .5, cy: .5, z: 1.3 }, { cx: .5, cy: .48, z: 1.1 }, { ease: E.expo, filter: 'blur(3px) brightness(.7)', after: (g, t) => {
    fxSeq(g, 'sparks', t, DB(18), { alpha: .7 }); particles(g, t, 'petal', { n: 120, speed: 1.3 }); particles(g, t, 'gold', { n: 120 }); } });
  Actor(DB(18), DB(20), [
    { at: DB(18), pose: 'D_finale', x: W * .5, y: H * 1.02, h: 900 },
    { at: DB(19), pose: 'D_kneel_end', x: W * .5, y: H * 1.0, h: 760 },
  ], { after: (g, t, x, y, h) => { if (t < DB(19)) glint(g, x - h * .28, y - h * .98, 260 * prog(t, DB(18), DB(18) + .2, E.out), 1 - prog(t, DB(18) + .3, DB(19))); } });
  add(DB(18), DB(18) + .25, (g, t) => flash(g, t, DB(18), .2, '#fff', .8), 90); shake(DB(18), 16, .3);
  S('s_throne', T(67), T(68), { cx: .5, cy: .5, z: 1.02 }, { cx: .5, cy: .4, z: 1.25 }, { ease: E.io, after: (g, t) => {
    particles(g, t, 'gold', { n: 120 });
    g.save(); g.globalAlpha = .6 * prog(t, T(67), T(67, 2)); g.drawImage(bake(CUT.lace, 'invert(1) sepia(1) saturate(2.5) brightness(.85)'), 0, 0, W, H); g.restore(); } });
  Actor(T(67), T(68), [{ at: T(67), pose: 'C_smug', x: W * .5, y: H * 1.0, h: 820 }], { after: (g, t, x, y, h) => glint(g, x + h * .02, y - h * .93, 180 * prog(t, T(67, .2), T(67, .45), E.out), 1 - prog(t, T(67, .6), T(68))) });
  S('o7_tower', T(68), T(69), { cx: .7, cy: .5, z: 1.9 }, { cx: .73, cy: .47, z: 1.9 }, { ease: E.io, after: (g, t) => particles(g, t, 'gold', { n: 70 }) });
  S('s_dawn', T(69), T(72), { cx: .5, cy: .55, z: 1.25 }, { cx: .5, cy: .5, z: 1.02 }, { ease: E.io, after: (g, t) => {
    fxSeq(g, 'leak', t, T(69), { alpha: .5 }); particles(g, t, 'gold', { n: 100 }); tag(g, '卒 · 升變為后', 140, 140, t, T(70), { size: 34, sub: 'PROMOTED' }); } });
  Actor(T(69), T(72), [{ at: T(69), pose: CY.C_back, fpb: 1, x: W * .5, y: H * 1.1, h: 900 },
    { at: T(69) + .02, pose: CY.C_back, fpb: 1, cyc0: T(69), x: W * .5, y: H * .74, h: 260, mv: 'slide', d: T(72) - T(69) - .1, ease: E.out }], { pop: false, bounce: 5 });
  add(T(72), END + 1, (g, t) => {
    card(g, PAL.black);
    gridGrow(g, W / 2 - 280, H / 2 - 330, 560, 8, prog(t, T(72), T(72, 3), E.io), { color: '#8a7a66', w: 1.5 });
    const gx = W / 2 - 280, gy = H / 2 - 330, cs = 70;   // 8×8 格，每格 70：字各佔 3×3 格（列 2～4），英文在第 6 列
    slam(g, '將', gx + cs * 2.5, gy + cs * 3.5, t, T(72, 2), { font: 'Qiji', size: cs * 2.8, color: PAL.cream });
    slam(g, '軍', gx + cs * 5.5, gy + cs * 3.5, t, T(72, 2) + .08, { font: 'Qiji', size: cs * 2.8, color: PAL.cream });
    if (t > T(73)) txt(g, 'C H E C K M A T E', W / 2, gy + cs * 6.5, { font: 'Georgia', size: 34, ls: 10, color: PAL.cream, alpha: prog(t, T(73), T(73, 2)) });
    if (t > T(73, 2)) { part(g, CUT.crown, W / 2, gy + cs * 7.5, 58 * prog(t, T(73, 2), T(73, 2) + .25, E.out)); }
    particles(g, t, 'gold', { n: 60, alpha: .7 });
    g.save(); g.globalAlpha = prog(t, END - 2.2, END - .2); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.restore();
  }, 0);
  add(T(72, 2), T(72, 2) + .3, (g, t) => flash(g, t, T(72, 2), .25), 90);

  LAYERS.sort((a, b) => a.z - b.z);
}

function renderFrame(g, t) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none'; g.globalCompositeOperation = 'source-over';
  card(g, PAL.black);
  const [sx, sy] = shakeAt(t);
  const run = (l) => { try { g.save(); l.draw(g, t); } catch (e) { const k = String(e); if (!ERRS.has(k)) { ERRS.add(k); post('/log', 'LAYER ERR t=' + t.toFixed(2) + ' ' + e.stack); } } finally { g.restore(); } };
  g.save(); g.translate(sx, sy); g.scale(1 + Math.abs(sx) / 900, 1 + Math.abs(sx) / 900);
  const tw = warp(t), runAt = (l, tt) => { try { g.save(); l.draw(g, tt); } catch (e) { const k = String(e); if (!ERRS.has(k)) { ERRS.add(k); post('/log', 'LAYER ERR t=' + t.toFixed(2) + ' ' + e.stack); } } finally { g.restore(); } };
  for (const l of LAYERS) if (l.z < 60 && tw >= l.t0 && tw < l.t1) runAt(l, tw);
  g.restore();
  finish(g, t);
  for (const l of LAYERS) if (l.z >= 60 && t >= l.t0 && t < l.t1) run(l);
}
