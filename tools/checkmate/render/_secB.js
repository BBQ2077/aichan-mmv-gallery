  // ---------- 副歌二：女王（走棋格 → 背影走遠 → 王座 → 將軍）----------
  S('s_board_side', T(47), T(48), { cx: .35, cy: .55, z: 1.15 }, { cx: .6, cy: .55, z: 1.2 }, { ease: E.lin, filter: 'sepia(.25) brightness(1.05)', after: (g, t) => fxSeq(g, 'gold', t, T(47), { alpha: .7 }) });
  { const ks = [0, 1, 2, 3].map(b => ({ at: T(47, b), pose: 'C_walk', x: W * (.22 + b * .17), y: BY, h: 560, mv: b ? 'slide' : 'cut', d: .28, ease: E.io }));
    Actor(T(47), T(48), ks, { pop: false, bounce: 8 }); }
  S('s_throne', T(48), T(49), { cx: .5, cy: .6, z: 1.1 }, { cx: .5, cy: .5, z: 1.3 }, { ease: E.io, after: (g, t) => particles(g, t, 'gold', { n: 80 }) });
  Actor(T(48), T(49), [{ at: T(48), pose: 'C_walk_back', x: W * .5, y: H * 1.05, h: 820 },
    { at: T(48) + .02, pose: 'C_walk_back', x: W * .5, y: H * .72, h: 380, mv: 'slide', d: T(49) - T(48) - .05, ease: E.lin }], { pop: false, bounce: 6 });
  add(T(49), T(50), (g, t) => {
    const ps = [0, 1, 2].map(k => prog(t, T(49, k), T(49, k) + .2, E.expo));
    const cell = (k, pose, col, x, fl) => g2 => { if (ps[k] <= 0) return; reactCard(g2, col, t, { lineColor: k === 1 ? PAL.black : PAL.goldL, la: .22, cx: x });
      actorDraw(g2, pose, x, H * 1.12 + (1 - ps[k]) * (k % 2 ? -H : H) * .6, 1150, { shadow: false, flip: fl }); };
    panels(g, [
      { poly: [[0, 0], [W * .36, 0], [W * .28, H], [0, H]], draw: cell(0, 'C_cape_swirl', PAL.ink, W * .16) },
      { poly: [[W * .36, 0], [W * .7, 0], [W * .62, H], [W * .28, H]], draw: cell(1, 'C_crowned', PAL.crimson, W * .49) },
      { poly: [[W * .7, 0], [W, 0], [W, H], [W * .62, H]], draw: cell(2, 'C_raise', PAL.ink, W * .83) },
    ], { inner: PAL.gold });
  }, 0);
  useAct('C_cape_swirl', T(49), T(50)); useAct('C_crowned', T(49), T(50)); useAct('C_raise', T(49), T(50));
  cuts([
    ['x1_run', 50, 0, { cx: .5, cy: .5, z: 1.1, x: 80 }, { cx: .5, cy: .5, z: 1.15, x: -80 }, { after: (g, t) => streaks(g, t, { color: PAL.cream, alpha: .5 }) }],
    ['x3_dawn', 50, 2, { cx: .45, cy: .5, z: 1.1 }, { cx: .45, cy: .45, z: 1.22 }, { after: (g, t) => fxSeq(g, 'lava', t, T(50, 2), { alpha: .7 }) }],
  ], T(51));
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

