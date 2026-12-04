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
    { at: q(0), pose: 'B_run', flip: true, x: -260, y: FY, h: 720 },
    { at: q(0) + .02, pose: 'B_run', flip: true, x: 560, y: FY, h: 720, mv: 'dash', d: .3, vx: 120 },
    { at: qb(0, 2), pose: 'B_run', flip: true, x: 1320, y: FY, h: 700, mv: 'hop', d: .32, arc: 300, vx: 60 },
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
    const fx = x + (.12 - .5) * h * .67, fy = y - h * .88; glint(g, fx, fy, 170 + 30 * Math.sin(t * 20), .85); } });
  S('s_dawn', dawnT, q(3), { cx: .5, cy: .5, z: 1.25 }, { cx: .5, cy: .45, z: 1.05 }, { ease: E.expo, after: (g, t) => {
    fxSeq(g, 'lava', t, dawnT, { alpha: .8 }); } });
  Actor(dawnT, q(3), [{ at: dawnT, pose: 'B_back', x: W * .5, y: FY + 10, h: 560, filter: 'brightness(.6) sepia(.4)' }], { pop: false });
  add(dawnT, dawnT + .4, (g, t) => flash(g, t, dawnT, .35, '#ffd9a0'), 90);

  // 3 最後一招：殘譜特寫 → 反應格舉著那一頁
  const k3 = qb(3, 2.5);
  S('x4_lastpage', q(3), k3, { cx: .66, cy: .48, z: 1.6 }, { cx: .64, cy: .48, z: 1.75 }, { after: (g, t, p, cam, im) => {
    arrow(g, [imgPt(im, cam, .62, .45), imgPt(im, cam, .7, .36)], prog(t, qb(3, .5), qb(3, 1.5), E.out), { color: PAL.blood, w: 8, head: 30 });
    tag(g, 'MISSING · LAST MOVE', 140, 150, t, qb(3, 1.2), { bg: PAL.crimson, color: PAL.cream }); } });
  add(k3, q(4), (g, t) => {
    const p = prog(t, k3, k3 + .22, E.expo);
    panels(g, [{ poly: [[W * .38 + 300 * (1 - p), 0], [W, 0], [W, H], [W * .26 + 300 * (1 - p), H]], draw: g2 => reactCard(g2, PAL.crimson, t, { cx: W * .7, cy: H * .45 }) },
               { poly: [[0, 0], [W * .38 + 300 * (1 - p), 0], [W * .26 + 300 * (1 - p), H], [0, H]], draw: g2 => drawCam(g2, IMG.x4_lastpage, { cx: .3, cy: .45, z: 1.7 }) }]);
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
  S('s_cage', q(5), cut5, { cx: .5, cy: .5, z: 1.15 }, { cx: .5, cy: .5, z: 1.25 }, { after: (g, t) => {
    stamp(g, '改規', W * .62, H * .3, t, q(5) + .1, { size: 80, seed: 5, r: .08, alpha: .85 }); } });
  add(cut5, q(6), (g, t) => {
    const sep = 160 * prog(t, cut5 + .12, q(6), E.out);
    sliceSplit(g, g2 => { drawCam(g2, IMG.s_cage, { cx: .5, cy: .5, z: 1.25 });
      stamp(g2, '改規', W * .62, H * .3, t, -1, { size: 80, seed: 5, r: .08, alpha: .85 }); }, W * .55, H * .5, -.55, sep);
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

  // 6 巨人低頭 → 彈出棋子打中眼睛 → 眨眼笑
  const fl = qb(6, 1), hit6 = qb(6, 1.6), k6 = qb(6, 2);
  S('x7_giant_eye', q(6), k6, { cx: .5, cy: .6, z: 2.6 }, { cx: .5, cy: .55, z: 1.05 }, { ease: E.expo });
  Actor(fl - .1, k6, [{ at: fl - .1, pose: 'B_flick', x: 300, y: H + 40, h: 640, flip: true }]);
  add(fl, k6, (g, t) => {
    partPath(g, CUT.pawn, t, fl, hit6, [[300 + .42 * 640 * .67, H + 40 - 640 * .62], [W * .35, H * .05], [W * .52, H * .45]], 110, { ease: E.lin, blur: 5, r: p => p * 12 });
    shockRing(g, W * .52, H * .45, t, hit6, { r: 420, color: PAL.cream, w: 22 });
    debris(g, W * .52, H * .45, t, hit6, { n: 28, speed: 1000, size: 18 });
    sfx(g, '啪', W * .7, H * .3, t, hit6, { size: 230, r: .14 });
  }, 45);
  add(hit6, hit6 + .08, (g, t) => impactFrames(g, t, hit6, 2), 55);
  hold(hit6, .07); shake(hit6 + .07, 18, .25);
  add(k6, q(7), (g, t) => { reactCard(g, PAL.black, t, { lineColor: PAL.cream, la: .18 }); }, 0);
  Actor(k6, q(7), [{ at: k6, pose: 'B_flick', x: W * .55, y: H * 1.95, h: 2300, vx: -40 }], { pop: true });
  add(k6, q(7), (g, t) => slam(g, '笑', W * .2, H * .5, t, k6 + .1, { font: 'Qiji', size: 330, color: PAL.blood, ghost: PAL.cream }), 46);

  // 7 踏上最後一格：一拍一階 → 王冠落下 → 換裝女王
  const st0 = q(7), crownT = T(46, 2), qn = T(46, 3);
  S('s_stairs', st0, qn, { cx: .5, cy: .7, z: 1.15 }, { cx: .5, cy: .35, z: 1.3 }, { ease: E.io, after: (g, t) => particles(g, t, 'gold', { n: 90, up: true }) });
  { const ks = [], n = Math.max(2, Math.round((crownT - st0) / BL));
    for (let k = 0; k < n; k++) { const f = k / (n - 1);
      ks.push({ at: st0 + k * BL, pose: 'B_step_up', x: W * (.42 + .06 * (k % 2)), y: lerp(H * .98, H * .7, f), h: lerp(640, 420, f), mv: k ? 'hop' : 'cut', d: .2, arc: 60 }); }
    Actor(st0, qn, ks, { pop: false, after: (g, t, x, y, h) => {
      if (t > crownT - .3) part(g, CUT.crown, x - 10, lerp(-200, y - h * .98, prog(t, crownT - .3, crownT, E.in)), 110);
      shockRing(g, x, y - h, t, crownT, { r: 240, color: PAL.goldL }); } }); }
  add(qn, T(47), (g, t) => {
    const p = prog(t, qn, qn + .3, E.expo);
    drawCam(g, IMG.s_stairs, { cx: .5, cy: .35, z: 1.3 });
    circleReveal(g, W * .5, H * .4, p, g2 => { reactCard(g2, PAL.crimson, t, { la: .3 }); particles(g2, t, 'gold', { n: 120, up: true }); });
  }, 0);
  Actor(qn, T(47), [{ at: qn, pose: 'C_crowned', x: W * .5, y: H * 1.12, h: 1250 }], { z: 35 });
  add(qn, qn + .35, (g, t) => flash(g, t, qn, .3, '#ffe9b0'), 90);

  R2.forEach(([w, red], k) => {
    rapLyric(20 + k, k + 1, 'MOVE', red);
    if (w) add(q(k) + BL * .9, q(k + 1), (g, t) => {
      stamp(g, w, W - 300, 190, t, q(k) + BL * .9, { size: 84, seed: k * 53 + 7, r: -.1 + hash(k + 9) * .12, color: k % 2 ? PAL.goldL : PAL.blood, plate: true }); }, 72);
  });

