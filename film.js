/* The home page match as one unbroken run: the recorded auto, then the robot from drive-sim.js makes two trips and climbs.
   FILM.make(run) returns { end, mark, at(t) }. mark holds the times the captions line up with. */
window.FILM = (() => {
  'use strict';
  const V = window.DRIVE, DT = .02, LET = 'ABCDEFGHIJKL';
  function make(run) {
    const F = [], mark = {}, S = run.samples, shot = run.events.find(e => e.what === 'coral'), net = run.events.find(e => e.what === 'net'); let balls = [1, 1, 1, 1, 1, 1], scored = [];
    // the recorded auto, until the elevator is back down after the net
    let cut = S.findIndex(q => q[0] > net.t && q[4] < .3 && q[5] < -88); if (cut < 0) cut = S.length - 1;
    for (let t = 0; t < S[cut][0]; t += DT) {
      const q = t / run.dt, i = Math.min(S.length - 2, Math.floor(q)), a = S[i], b = S[i + 1], k = q - i, m = n => a[n] + (b[n] - a[n]) * k;
      if (a[7]) balls = [1, 1, 1, 0, 1, 1]; if (t >= shot.t && !scored.length) scored = [{ b: LET.indexOf(shot.branch), branch: shot.branch, level: shot.level }];
      F.push({ x: m(1), y: m(2), h: a[3] + ((b[3] - a[3] + 540) % 360 - 180) * k, c: m(4), w: m(5), psi: 90, tray: 0, lift: 0, coral: !!a[6], algae: !!a[7], balls, scored, cage: null });
    }
    mark.coral = shot.t; mark.net = net.t; mark.teleop = F.length * DT;
    const e = F[F.length - 1], m = V.make({ x: e.x, y: e.y, h: e.h, c: 0, w: -90, coral: false, algae: false, balls: [...balls], scored: [...scored] }), s = m.s;
    // hold a button until its job is done
    const hold = (b, done, max = 14) => { m.step(.01, { x: 0, y: 0, turn: 0, b: { station: 0, left: 0, right: 0, climb: 0 } }); for (let n = 0; n < max / .01 && !done(); n++) { m.step(.01, { x: 0, y: 0, turn: 0, b: { [b]: 1 } }); if (n % 2) F.push({ x: s.x, y: s.y, h: s.h, c: s.c, w: s.w, psi: s.psi, tray: s.tray, lift: s.lift, coral: s.coral, algae: s.algae, balls, scored: [...s.scored], cage: s.cage }); } };
    const trip = b => { const n = s.scored.length; hold('station', () => s.coral); hold(b, () => s.scored.length > n && !s.cmd); };
    trip('left'); mark.trip = F.length * DT; trip('right'); mark.climb = F.length * DT; hold('climb', () => s.climbed, 25); mark.done = s.climbed ? F.length * DT : 0;
    // where the camera looks: the robot's path with the corners taken off
    const W = 45, P = [0], Q = [0]; F.forEach((f, i) => { P.push(P[i] + f.x); Q.push(Q[i] + f.y); });
    F.forEach((f, i) => { const a = Math.max(0, i - W), b = Math.min(F.length, i + W + 1); f.lx = (P[b] - P[a]) / (b - a); f.ly = (Q[b] - Q[a]) / (b - a); });
    const NUM = ['x', 'y', 'c', 'w', 'psi', 'tray', 'lift', 'lx', 'ly'], end = (F.length - 1) * DT;
    return { end, mark, frames: F, at(t) { const q = Math.max(0, Math.min(end, t)) / DT, i = Math.min(F.length - 2, Math.floor(q)), a = F[i], b = F[i + 1], k = q - i, o = { ...a }; NUM.forEach(n => o[n] = a[n] + (b[n] - a[n]) * k); o.h = a.h + ((b.h - a.h + 540) % 360 - 180) * k; return o; } };
  }
  return { make };
})();
