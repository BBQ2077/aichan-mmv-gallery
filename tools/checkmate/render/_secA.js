  // ---------- 主歌一：偽裝的女僕（端盤、鞠躬、藏刀、斜眼）----------
  cuts([
    ['i02_candle_silver', 7, 0, { cx: .43, cy: .47, z: 2.3 }, { cx: .43, cy: .45, z: 2.45 }, { flicker: true }],
    ['i02_candle_silver', 7, 2, { cx: .22, cy: .42, z: 1.9 }, { cx: .32, cy: .5, z: 1.95 }, { flicker: true, after: (g, t) => sweep(g, prog(t, T(7, 2), T(8), E.io), -.45, 140, .5) }],
  ], T(8));
  // 8：端著銀盤走進大廳 → 托盤特寫一閃
  S('s_hall', T(8), T(8, 2.5), { cx: .45, cy: .62, z: 1.3 }, { cx: .55, cy: .6, z: 1.38 }, { filter: 'brightness(.8)', flicker: true });
  Actor(T(8), T(8, 2.5), [{ at: T(8), pose: 'A_tray_walk', x: W * .18, y: H * .97, h: 700, vx: 190 }], { bounce: 10 });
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
    tag(g, 'SERVANT · NO. 0', x + 90, y - h - 120, t, T(10, 2), { to: [x + 30, y - h * .7] }); } });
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
    tag(g, 'UNRANKED · NO NAME', x + 260, y - h - 140, t, T(13, 2), { to: [x + 120, y - h * .8] }); } });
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
  S('r2_rulebook', r(1), rb(1, 1.5), { cx: .33, cy: .6, z: 1.9 }, { cx: .33, cy: .62, z: 2.0 }, { paper: true, after: (g, t) => {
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
  add(rb(4, 2), rb(4, 2.6), (g, t) => { slashArc(g, W * .5, H * .55, 460, -2.6, .2, t, rb(4, 2), { w: 64 }); sfx(g, '唰', W * .78, H * .3, t, rb(4, 2), { size: 200 }); }, 50);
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
  reactPanel(rb(6, 2.5), r(7), 'A_tea_smile', { color: PAL.black, lineColor: PAL.cream, split: .44, h: 1150, after: (g, t) => {
    txt(g, '1 : 999', W * .72, H * .18, { font: 'Georgia', size: 70, color: PAL.cream, alpha: .9 }); } });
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
    rapLyric(4 + k, k + 1, k < 7 ? 'ATTACK' : 'MOVE', red);
    if (w) { add(r(k) + BL * .9, (k < 7 ? r(k + 1) : T(23)), (g, t) => {
      stamp(g, w, W - 300, 190, t, r(k) + BL * .9, { size: 84, seed: k * 37, r: -.1 + hash(k) * .12, plate: true });
      if (t > r(k) + BL * 1.1) txt(g, en, W - 300, 300, { font: 'Georgia', size: 24, ls: 8, color: PAL.cream, alpha: .9 });
    }, 72); shake(r(k) + BL * .9, 12, .18); }
  });

  // ---------- 副歌一：一拍一格往前跳 ----------
  const BY = H * .8;   // 側面棋盤地板線（在字幕棋格列上方）
  S('s_board_side', T(23), T(24), { cx: .4, cy: .55, z: 1.15 }, { cx: .6, cy: .55, z: 1.2 }, { ease: E.lin, after: (g, t) => particles(g, t, 'gold', { n: 60 }) });
  { const ks = [0, 1, 2, 3].map(b => ({ at: T(23, b), pose: b % 2 ? 'A_jump' : 'A_run', x: W * (.2 + b * .18), y: BY, h: 520, mv: b ? 'hop' : 'cut', d: .3, arc: 170 }));
    Actor(T(23), T(24), ks, { pop: false, after: (g, t, x, y) => { for (let b = 1; b < 4; b++) dustPuff(g, W * (.2 + b * .18), BY, t, T(23, b) + .3); } }); }
  S('c2_corridor', T(24), T(24, 2), { cx: .5, cy: .5, z: 1.0 }, { cx: .5, cy: .52, z: 1.35 }, { ease: E.expo, after: (g, t) => speedLines(g, t, { color: PAL.cream, alpha: .35, inner: .42 }) });
  add(T(24, 2), T(25), (g, t) => { reactCard(g, PAL.crimson, t, { lineColor: PAL.black, la: .3 }); streaks(g, t, { color: PAL.cream, alpha: .5 }); }, 0);
  Actor(T(24, 2), T(25), [{ at: T(24, 2), pose: 'A_run', x: -300, y: H * 1.06, h: 1000 },
    { at: T(24, 2) + .01, pose: 'A_run', x: W * .55, y: H * 1.06, h: 1000, mv: 'dash', d: .25, vx: 160 }], { pop: false });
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
    ['c3_pawn_pile', 27, 0, { cx: .25, cy: .8, z: 1.9 }, { cx: .3, cy: .8, z: 1.95 }],
    ['c3_pawn_pile', 27, 1, { cx: .75, cy: .78, z: 1.9 }, { cx: .7, cy: .78, z: 1.95 }],
    ['c3_pawn_pile', 27, 2, { cx: .5, cy: .38, z: 1.8 }, { cx: .5, cy: .38, z: 1.9 }],
    ['c3_pawn_pile', 28, 0, { cx: .5, cy: .5, z: 1.2 }, { cx: .5, cy: .5, z: 1.02 }, { ease: E.expo, after: (g, t) => particles(g, t, 'ember', { n: 50 }) }],
  ], T(28, 2));
  Actor(T(28), T(28, 2), [{ at: T(28), pose: 'A_jump', x: W * .5, y: H * .9, h: 520 },
    { at: T(28) + .02, pose: 'A_jump', x: W * .5, y: H * .55, h: 620, mv: 'hop', d: .5, arc: 120, ease: E.out }], { pop: false });
  add(T(28, 2), T(29), (g, t) => {
    koText(g, '封侯', W / 2, H / 2 - 40, 560, PAL.crimson, g2 => drawCam(g2, IMG.c3_pawn_pile, { cx: .5, cy: .4, z: 1.3 + .1 * prog(t, T(28, 2), T(29)) }));
  }, 0);
  shake(T(28, 2), 18, .3);
  S('c4a_promote', T(29), T(30), { cx: .5, cy: .55, z: 1.0 }, { cx: .5, cy: .5, z: 1.35 }, { ease: E.in, filter: 'brightness(.75)', after: (g, t) => {
    particles(g, t, 'gold', { n: 120, up: true }); speedLines(g, t, { color: PAL.goldL, alpha: prog(t, T(29, 2), T(30)) * .5, inner: .3 }); } });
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
    const f = Math.floor((t - T(32)) / .07) % 2, sp = prog(t, T(32), chg);
    actorDraw(g, 'A_twirl', W * .5, H * .98, 760 + 60 * sp, { flip: !!f, sx: lerp(1, .82, Math.abs(Math.sin(t * 40))) });
    particles(g, t, 'gold', { n: 60, alpha: sp });
  }, 30);
  add(chg, T(33), (g, t) => circleReveal(g, W * .5, H * .55, prog(t, chg, chg + .35, E.expo), g2 => {
    drawCam(g2, IMG.s_cellar, { cx: .5, cy: .55, z: 1.3 }, { filter: 'brightness(.45) saturate(.3)' });
    actorDraw(g2, 'B_arms_crossed', W * .5, H * 1.02, 880, { pop: 1 - prog(t, chg, chg + .12) }); }), 31);
  add(chg, chg + .35, (g, t) => flash(g, t, chg, .3, '#dfe8ff', .8), 90);
  // 33：東邊敬酒（舉杯朝左）／西邊逢迎（朝右鞠躬）—— 左右對切
  S('v2_toast', T(33), T(33, 2), { cx: .3, cy: .3, z: 1.6 }, { cx: .28, cy: .3, z: 1.7 }, { filter: cold });
  reactPanel(T(33), T(33, 2), 'B_toast', { side: 'r', color: PAL.crimson, split: .55, h: 1000, after: (g, t) => tag(g, 'EAST', W * .62, H * .12, t, T(33, .3), { bg: PAL.cream, color: PAL.black, size: 34 }) });
  S('v2_toast', T(33, 2), T(34), { cx: .72, cy: .3, z: 1.6 }, { cx: .74, cy: .3, z: 1.7 }, { filter: cold });
  reactPanel(T(33, 2), T(34), 'B_bow_right', { side: 'l', color: PAL.cream, lineColor: PAL.black, split: .45, h: 1000, after: (g, t) => tag(g, 'WEST', W * .08, H * .12, t, T(33, 2.3), { bg: PAL.crimson, color: PAL.cream, size: 34 }) });
  S('v2_toast', T(34), T(34, 2), { cx: .5, cy: .5, z: 1.05 }, { cx: .5, cy: .5, z: 1.12 }, { filter: cold });
  // 34.2：巨手互挖 → 從裂縫裡穿過來（由遠到近）
  S('s_crack', T(34, 2), T(36, 2), { cx: .5, cy: .45, z: 1.05 }, { cx: .5, cy: .5, z: 1.3 }, { ease: E.io, filter: cold, after: (g, t) => {
    growLine(g, zigzag(W * .5, 0, W * .5, H, 16, 18, 5), prog(t, T(34, 2), T(35), E.io), { color: PAL.cream, w: 4 });
    [0, 2, 4, 6].forEach(b => debris(g, b % 4 ? W * .22 : W * .8, H * .82, t, T(34, 2) + b * BL, { n: 12, colors: ['#3a3440', PAL.cream], speed: 500, dir: -Math.PI / 2, spread: 1.6, seed: b, size: 14, life: .7 })); } });
  Actor(T(35, 2), T(36, 2), [{ at: T(35, 2), pose: 'B_sneak', x: W * .5, y: H * .62, h: 260, vy: 0 },
    { at: T(35, 2) + .02, pose: 'B_sneak', x: W * .5, y: H * 1.02, h: 760, mv: 'slide', d: T(36, 2) - T(35, 2) - .1, ease: E.in }], { pop: false });
  add(T(34, 2), T(36, 2), (g, t) => { sfx(g, '挖', W * .2, H * .25, t, T(34, 2), { size: 140, r: -.1 }); sfx(g, '挖', W * .8, H * .25, t, T(34, 3), { size: 140, r: .12 }); }, 46);
  // 36.2：一瞥 → 37 天平傾斜 → 38 捏著白兵 → 38.2 銳眼
  closeUp(T(36, 2), T(37), 'B_look_back', { x: W * .45, h: 2300, flip: true, color: PAL.ink, vx: 50 });
  S('v2_scale', T(37), T(38), { cx: .5, cy: .5, z: 1.18, r: .06 }, { cx: .5, cy: .5, z: 1.15, r: -.03 }, { ease: E.io, filter: cold });
  closeUp(T(38), T(38, 2), 'B_pawn', { x: W * .5, h: 2300, color: PAL.ink, vx: -30, after: (g, t) => glint(g, W * .5 + (.32 - .5) * 2300 * .66, 2300 * .45 - 80, 260 * prog(t, T(38, .5), T(38, .7), E.out), 1 - prog(t, T(38, 1), T(38, 2))) });
  S('v1_eye_sharp', T(38, 2), T(39), { cx: .5, cy: .52, z: 1.3 }, { cx: .5, cy: .52, z: 1.15 }, { filter: cold });
  add(T(38, 2), T(38, 2) + .3, (g, t) => flash(g, t, T(38, 2), .25), 90);
  { const u = LYR[16].units[0], s0 = T(30, 2.5); if (u.start < s0) { u.start = s0; LYR[16].start = s0; } }
  [16, 17, 18, 19].forEach(i => verseLyric(i, false));

