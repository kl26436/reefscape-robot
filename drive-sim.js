/* The robot you can drive, without any drawing. It follows the robot code: RobotContainer (buttons), ScoreCommands
   (what each one does), SwerveSubsystem and DriveToPoint (driving), Setpoints, KeepOut and SuperstructurePlanner (the arm),
   Reef.route (around the reef) and ScoreJudge (does it count). Meters, degrees and seconds; carriage in inches.
   Not from the code: bumping into things, the processor check and lining up on the cage. */
(function () {
  'use strict';
  const IN = 0.0254, D = Math.PI / 180, G = 9.80665, HALF = 17.25 * IN, C = [4.4895, 4.0259], AP = 32.75 * IN;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => ((a + 180) % 360 + 360) % 360 - 180, hyp = Math.hypot;
  const VMAX = 4.67, ALIGN = 3, OMEGA = 540, OMEGA_ALIGN = 360, RAISE = 48 * IN;
  const POSE = { stow: [0, -90], station: [1.25, -35], L1: [5, -35], L2: [17.5, -35], L3: [33.3, -35], L4: [65.25, -52], low: [8.8, 46], high: [24.6, 46], carry: [1.25, 45], net: [65.25, 75], processor: [1.25, 15], climb: [1.25, 0] };
  const VALUE = { auto: { L1: 3, L2: 4, L3: 6, L4: 7 }, teleop: { L1: 2, L2: 3, L3: 4, L4: 5 } };

  // ---- where things are ----
  const face = f => { const a = Math.PI + f * Math.PI / 3; return { a, x: C[0] + AP * Math.cos(a), y: C[1] + AP * Math.sin(a) }; };
  const near = (x, y) => { let b = 0, d = 1e9; for (let f = 0; f < 6; f++) { const t = face(f), e = hyp(t.x - x, t.y - y); if (e < d) { d = e; b = f; } } return b; };
  const at = (f, out, left) => { const t = face(f), h = t.a + Math.PI; return { x: t.x + Math.cos(t.a) * out * IN - Math.sin(h) * left * IN, y: t.y + Math.sin(t.a) * out * IN + Math.cos(h) * left * IN, h: wrap(h / D) }; };
  const scorePose = b => at(b >> 1, 17.25, b % 2 ? -6.47 : 6.47), algaePose = f => at(f, 17.75, 0);
  const STATION = [[33.5, 25.8, Math.atan2(64.6, 47)], [33.5, 291.2, Math.atan2(-64.6, 47)]].map(s => ({ x: s[0] * IN + Math.cos(s[2]) * HALF, y: s[1] * IN + Math.sin(s[2]) * HALF, h: s[2] / D }));
  const CAGES = [200, 242.9, 285.9].map(y => ({ x: 320.9 * IN, y: y * IN, h: 180 }));
  const NET = { x: 8.25, y: 6.18, w: 1.8 }, PROC = { x: 235.7 * IN };
  const clear = (x, y, t) => { const dx = t.x - x, dy = t.y - y, l = dx * dx + dy * dy; if (!l) return true; const k = ((C[0] - x) * dx + (C[1] - y) * dy) / l; return k <= 0 || k >= 1 || hyp(x + k * dx - C[0], y + k * dy - C[1]) >= 1.69; };
  function route(x, y, to) {
    if (clear(x, y, to) || near(x, y) === near(to.x, to.y)) return [to];
    const bear = (px, py) => Math.atan2(py - C[1], px - C[0]) / D, m = v => ((v % 360) + 360) % 360, a = bear(x, y), b = bear(to.x, to.y), ccw = m(b - a), dir = ccw <= 180 ? 1 : -1, span = dir > 0 ? ccw : 360 - ccw;
    const via = d => ({ x: C[0] + 2 * Math.cos(d * D), y: C[1] + 2 * Math.sin(d * D), h: to.h }), k = [30, 90, 150, 210, 270, 330].map(c => m(dir * (c - a))).filter(v => v <= span + 1e-6).sort((p, q) => p - q);
    if (!k.length) return [to]; const out = [], first = via(a + dir * k[0]);
    if (!clear(x, y, first)) out.push(via(a)); k.forEach(v => out.push(via(a + dir * v))); const l = out[out.length - 1]; if (!clear(l.x, l.y, to)) out.push(via(b)); out.push(to); return out;
  }

  // ---- the arm: KeepOut and SuperstructurePlanner ----
  const Z = [[0, .75, -90, -90], [.75, 2, -90, 75], [2, 7, -75, 75], [7, 9, -60, 75], [9, 15, -45, 75], [15, 23, -40, 75], [23, 65.25, -90, 75]], EA = .55 * 386.09, WA = 1600;
  const zi = h => { for (let i = 0; i < 6; i++) if (h < Z[i][1]) return i; return 6; }, ok = (z, w) => Z[z][2] === Z[z][3] ? Math.abs(w + 90) <= 3 : w >= Z[z][2] - 1e-6 && w <= Z[z][3] + 1e-6;
  const rng = i => { const lo = Z[i][2] > -90 ? Z[i][2] + 3 : Z[i][2]; return [lo, Math.max(lo, Z[i][3])]; };
  const stop = (p, v, a) => p + v * .02 + v * Math.abs(v) / (2 * a);
  function span(h, w) {
    let i = zi(h), lo = h, hi = h; if (ok(i, w)) { let a = i, b = i; while (a > 0 && ok(a - 1, w)) a--; while (b < 6 && ok(b + 1, w)) b++; lo = Z[a][0]; hi = Z[b][1]; }
    return [lo > 0 ? lo + .5 : lo, hi === 2 ? 1.25 : hi < 65.25 ? hi - .5 : hi];
  }
  function plan(c, cv, wr, wv, goal, algae) {
    const h = clamp(c, 0, 65.25), w = clamp(wr, -90, 75); let gw = algae ? Math.max(goal[1], 10) : goal[1];
    if (zi(h) === 0 && w > -80) return [1.25, w >= -40 ? Math.max(gw, -40) : w];
    const zone = zi(h), gz = zi(goal[0]); let r = rng(zone);
    for (let z = zone; z !== gz;) { z += gz > z ? 1 : -1; const n = rng(z), lo = Math.max(r[0], n[0]), hi = Math.min(r[1], n[1]); if (lo > hi || !(!algae || r[1] < 10 || hi >= 10) || !(z !== 0 || zone === 1)) break; r = [lo, hi]; }
    const vs = Math.abs(cv) < 1 ? cv : cv + Math.sign(cv) * EA * .02, hs = clamp(stop(h, vs, EA), 0, 65.25); let low = Math.max(0, Math.min(h, hs) - .25);
    if (w > -87 || Math.min(h, hs) >= .75) low = Math.max(low, Math.min(h, .75));
    let a = -90, b = 75; for (let z = zi(low); z <= zi(Math.min(65.25, Math.max(h, hs) + .25)); z++) { const n = rng(z); a = Math.max(a, n[0]); b = Math.min(b, n[1]); }
    if (a <= b) { const lo = Math.max(r[0], a), hi = Math.min(r[1], b); r = lo <= hi ? [lo, hi] : [a, b]; }
    let wt = clamp(gw, r[0], r[1]); if (algae && r[1] >= 10) wt = Math.max(wt, 10);
    const ws = clamp(stop(w, wv, WA), -90, 75), s = [span(h, Math.max(-90, Math.min(w, ws) - 1)), span(h, Math.min(75, Math.max(w, ws) + 1)), span(h, wt)], lo = Math.max(...s.map(q => q[0])), hi = Math.min(...s.map(q => q[1]));
    return [lo > hi ? h : clamp(goal[0], lo, hi), wt];
  }
  const axis = (p, v, to, vm, a, dt) => { const d = to - p, want = Math.sign(d) * Math.min(vm, Math.sqrt(2 * a * Math.abs(d))); v += clamp(want - v, -a * dt, a * dt); const n = p + v * dt; return (d > 0 && n >= to) || (d < 0 && n <= to) || (Math.abs(d) < 1e-3 && Math.abs(v) < a * dt) ? [to, 0] : [n, v]; };
  const tipG = c => c <= 0 ? 1.06 : c <= 33 ? 1.06 - .35 * c / 33 : Math.max(.5, .71 - .21 * (c - 33) / 33);

  // ---- bumping into things ----
  function corners(s) { const c = Math.cos(s.h * D) * HALF, n = Math.sin(s.h * D) * HALF; return [[c - n, n + c], [-c - n, -n + c], [-c + n, -n - c], [c + n, n - c]].map(p => [s.x + p[0], s.y + p[1]]); }
  const X1 = 338.7 * IN, W = 317 * IN, SN = [[47, 64.6, 33.5, 25.8], [47, -64.6, 33.5, 291.2]].map(q => { const l = hyp(q[0], q[1]); return [q[0] / l, q[1] / l, (q[0] * q[2] + q[1] * q[3]) / l * IN]; });
  const WALLS = [[1, 0, 0], [-1, 0, -X1], [0, 1, 0], [0, -1, -W], ...SN];   // inside is where n·p > d
  function bump(s) {
    let hit = 0; const push = (nx, ny, d) => { s.x += nx * d; s.y += ny * d; const v = s.vx * nx + s.vy * ny; if (v < 0) { hit = Math.max(hit, -v); s.vx -= v * nx; s.vy -= v * ny; } };
    WALLS.forEach(w => { let m = 0; corners(s).forEach(p => m = Math.max(m, w[2] - p[0] * w[0] - p[1] * w[1])); if (m > 0) push(w[0], w[1], m); });
    const cs = corners(s), R = AP / Math.cos(Math.PI / 6), hex = [0, 1, 2, 3, 4, 5].map(i => [C[0] + R * Math.cos((30 + 60 * i) * D), C[1] + R * Math.sin((30 + 60 * i) * D)]);
    let best = 1e9, bn = null; const ax = [0, 60, 120, 180, 240, 300].map(a => a * D).concat([0, 90, 180, 270].map(a => (a + s.h) * D));
    for (const a of ax) { const nx = Math.cos(a), ny = Math.sin(a), hi = Math.max(...hex.map(p => p[0] * nx + p[1] * ny)), lo = Math.min(...cs.map(p => p[0] * nx + p[1] * ny)), o = hi - lo; if (o <= 0) { bn = null; best = 0; break; } if (o < best) { best = o; bn = [nx, ny]; } }
    if (bn && best < 1e8 && best > 1e-4) push(bn[0], bn[1], best); return hit;
  }

  function make(o = {}) {
    const s = { x: 2.2, y: 2, h: 60, vx: 0, vy: 0, om: 0, c: 0, cv: 0, w: -90, wv: 0, psi: 90, tray: 0, lift: 0, coral: true, algae: false, level: 'L4', balls: [1, 1, 1, 1, 1, 1], scored: [], net: 0, proc: 0, lost: 0, points: 0, t: 0, left: null, cmd: null, climbed: false, cage: null, events: [], cycles: [], lastScore: null, ...o };
    let want = 'stow', wait = 0, eject = 0, held = {}, climbT = 0;
    const say = (what, more) => s.events.push({ t: s.t, what, ...more });
    const goal = () => want === 'stow' ? (s.algae ? POSE.carry : POSE.stow) : POSE[want], there = () => { const g = goal(); return Math.abs(s.c - g[0]) <= .5 && Math.abs(s.w - g[1]) <= 1.5; };
    const taken = (b, l) => l !== 'L1' && s.scored.some(q => q.b === b && q.level === l);
    // an algae on the face covers L3; a low one covers L2 as well
    const blocked = (b, l) => { const f = b >> 1; return !!s.balls[f] && (l === 'L3' || l === 'L2' && f % 2 === 1); };
    function begin(kind, target, more) { s.cmd = { kind, target, way: route(s.x, s.y, target), leg: 0, rel: 0, out: false, ...more }; eject = wait = 0; }
    function end() { s.cmd = null; want = 'stow'; eject = wait = 0; }
    const dist = t => hyp(t.x - s.x, t.y - s.y);
    function press(a) {
      if (climbT > 1.2 && a !== 'climb') return;
      if (/^L[1-4]$/.test(a)) { s.level = a; return; }
      if (a === 'left' || a === 'right') { if (!s.coral) return say('nocoral'); if (s.algae) return say('ballfirst'); const b = 2 * near(s.x, s.y) + (a === 'left' ? 0 : 1); begin('score', scorePose(b), { b, level: s.level, hold: a }); }
      if (a === 'station') { if (s.coral) return say('hascoral'); if (s.algae) return say('ballfirst'); const k = hyp(STATION[0].x - s.x, STATION[0].y - s.y) <= hyp(STATION[1].x - s.x, STATION[1].y - s.y) ? 0 : 1; begin('station', STATION[k], { hold: a }); want = 'station'; }
      if (a === 'algae') { if (s.algae) return say('hasball'); const f = near(s.x, s.y); if (!s.balls[f]) return say('noball'); begin('algae', algaePose(f), { f, hold: a }); }
      if (a === 'net' || a === 'processor') { if (!s.algae) say('needball'); s.cmd = { kind: a, rel: 0 }; want = a; eject = 0; }
      if (a === 'climb') { if (s.left != null && s.left > 30) return say('early'); if (s.climbed) return; s.cage = CAGES.reduce((a2, q) => Math.abs(q.y - s.y) < Math.abs(a2.y - s.y) ? q : a2); begin('climb', { ...s.cage, x: s.cage.x - 26 * IN }, { hold: a }); want = 'climb'; }
      if (a === 'stow') end();
    }
    const LOB = () => Math.abs(wrap(s.h)) <= 10 && Math.abs(s.x + Math.cos(s.h * D) * HALF - NET.x) <= .3 && Math.abs(s.y + Math.sin(s.h * D) * HALF - NET.y) <= NET.w;
    const ROLL = () => Math.abs(wrap(s.h + 90)) <= 12 && Math.abs(s.x - PROC.x) <= 9 * IN && s.y - HALF <= 14 * IN;
    function mechanism(dt) {
      const k = s.cmd; if (k && (k.kind === 'climb')) return climb(dt, k);
      if (!k) return; const last = !k.way || k.leg === k.way.length - 1, on = k.target && last && dist(k.target) <= .03 && Math.abs(wrap(k.target.h - s.h)) <= 2;
      if (k.kind === 'score') {
        if (!k.out && dist(k.target) <= RAISE) want = k.level;
        if (!k.out && on && there()) { eject += dt; if (eject >= .1) { k.out = true; k.rel = s.t; s.coral = false; const why = taken(k.b, k.level) ? 'full' : blocked(k.b, k.level) ? 'blocked' : ''; if (why) { s.lost++; say(why, { b: k.b, level: k.level }); } else { const p = VALUE[s.auto ? 'auto' : 'teleop'][k.level]; s.points += p; s.scored.push({ b: k.b, branch: 'ABCDEFGHIJKL'[k.b], level: k.level }); piece(); say('coral', { b: k.b, level: k.level, p }); } } }
        if (k.out && s.t - k.rel >= .25) end();
      } else if (k.kind === 'station') {
        const p = k.target; if (dist(p) <= .15 && Math.abs(wrap(p.h - s.h)) <= 5) { wait += dt; if (wait >= .7) { s.coral = true; say('pickup'); end(); } } else wait = 0;
      } else if (k.kind === 'algae') {
        if (dist(k.target) <= RAISE) want = k.f % 2 ? 'low' : 'high';
        if (dist(k.target) <= 2 * IN && there() && s.balls[k.f]) { s.balls[k.f] = 0; s.algae = true; say('ball'); end(); }
      } else if (there()) {
        eject += dt; if (!k.out && eject >= .1 && !s.algae) { k.out = true; k.rel = s.t; } if (!k.out && eject >= .1) { k.out = true; k.rel = s.t; s.algae = false; const good = k.kind === 'net' ? LOB() : ROLL(); if (good) { const p = k.kind === 'net' ? 4 : 6; s.points += p; s[k.kind === 'net' ? 'net' : 'proc']++; piece(); say(k.kind, { p }); } else { s.lost++; say('missed', { kind: k.kind }); } }
        if (k.out && s.t - k.rel >= .25) end();
      }
    }
    function piece() { if (s.lastScore != null) s.cycles.push(s.t - s.lastScore); s.lastScore = s.t; }
    // Holding the button walks the climb forward; letting go stops it where it is. Times are from the recorded climb.
    const CL = [[0, 90, 0], [.5, 90, 0], [1.2, 90, 0], [2, 90, 90], [3, 91.5, 90], [4.6, 0, 90], [4.7, 0, 90], [6.3, 87, 90]];
    function climb(dt, k) {
      const deployed = climbT >= 4.6, seated = dist(s.cage) <= 1.2 * IN && Math.abs(wrap(180 - s.h)) <= 2;
      if (deployed && k.target.x !== s.cage.x) { k.target = s.cage; k.way = [s.cage]; k.leg = 0; }
      if (climbT < 1.2 || (climbT < 4.6 && dist(k.target) < .1 && Math.abs(wrap(180 - s.h)) < 3) || (deployed && seated)) climbT = Math.min(6.3, climbT + dt);
      let i = 0; while (i < CL.length - 2 && climbT > CL[i + 1][0]) i++; const a = CL[i], b = CL[i + 1], q = clamp((climbT - a[0]) / (b[0] - a[0]), 0, 1); s.psi = a[1] + (b[1] - a[1]) * q; s.tray = a[2] + (b[2] - a[2]) * q;
      s.lift = climbT > 4.7 ? Math.max(0, s.psi - 25) / 63 * 5 : 0; if (climbT >= 6.3 && !s.climbed) { s.climbed = true; s.points += 12; s.cmd = null; say('climbed', { p: 12 }); }
    }
    function step(dt, inp) {
      s.t += dt; if (s.left != null) s.left = Math.max(0, s.left - dt);
      if (s.climbed) { s.vx = s.vy = s.om = 0; return; }
      for (const a in inp.b) { if (inp.b[a] && !held[a]) press(a); held[a] = inp.b[a]; }
      if (s.cmd && s.cmd.hold && !inp.b[s.cmd.hold]) { if (s.cmd.kind === 'climb' && climbT > 1.2) s.cmd = null; else { if (s.cmd.kind === 'climb') climbT = 0; end(); } }
      if (climbT > 1.2 && !s.cmd && inp.b.climb) { begin('climb', climbT >= 4.6 ? s.cage : { ...s.cage, x: s.cage.x - 26 * IN }, { hold: 'climb' }); }
      const k = s.cmd, lim = .8 * tipG(s.c) * G * dt; let vx, vy, om;
      if (k && k.way) {
        let g = k.way[k.leg]; if (k.leg < k.way.length - 1 && dist(g) <= .25) g = k.way[++k.leg]; const d = dist(g), top = k.kind === 'algae' || k.kind === 'climb' ? 2 : ALIGN, v = d < .01 ? 0 : Math.min(3.6 * d + .02 * VMAX, top);
        vx = d ? (g.x - s.x) / d * v : 0; vy = d ? (g.y - s.y) / d * v : 0; om = clamp(7 * wrap(g.h - s.h), -OMEGA_ALIGN, OMEGA_ALIGN);
      } else { const q = v => { const a = Math.abs(v) < .1 ? 0 : (Math.abs(v) - .1) / .9; return Math.sign(v) * a * a; }; vx = q(inp.x) * VMAX; vy = q(inp.y) * VMAX; om = q(inp.turn) * OMEGA; }
      const dx = vx - s.vx, dy = vy - s.vy, n = hyp(dx, dy), f = n > lim ? lim / n : 1; s.vx += dx * f; s.vy += dy * f; s.om += clamp(om - s.om, -2400 * dt, 2400 * dt);
      s.x += s.vx * dt; s.y += s.vy * dt; s.h = wrap(s.h + s.om * dt); const hit = bump(s); if (hit > 1) s.hit = hit;
      mechanism(dt); const g = plan(s.c, s.cv, s.w, s.wv, goal(), s.algae);[s.c, s.cv] = axis(s.c, s.cv, g[0], 110, EA, dt);[s.w, s.wv] = axis(s.w, s.wv, g[1], 400, WA, dt); if (s.w < -90) { s.w = -90; s.wv = 0; }
    }
    return { s, step, press, blocked, taken, lob: LOB, roll: ROLL };
  }
  window.DRIVE = { make, near, scorePose, STATION, NET, PROC, CAGES, HALF, ok: (c, w) => ok(zi(c), w) };
})();
