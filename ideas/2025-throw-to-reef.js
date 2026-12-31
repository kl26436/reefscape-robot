(function () {
  const K = window.IDEA_KIT, { C } = K, S = 0.915;
  const reef = [176.75, 158.5], R = 32.75 / Math.cos(Math.PI / 6);
  const hex = [30, 90, 150, 210, 270, 330].map(d => [reef[0] + R * Math.cos(d * Math.PI / 180), reef[1] + R * Math.sin(d * Math.PI / 180)]);
  const SCORE = [151.4, 202.5], DOCK = [47, 273], HP = [13, 303];
  const LAND = [[108, 232], [122, 250], [94, 226], [130, 240]];
  const T1 = 3.6, T2 = 2.0;
  const arena = `<rect x="0" y="0" width="300" height="317" fill="#fff6d6" stroke="${C.on}" stroke-width="2.5"/>` +
    K.poly([[0, 0], [66, 0], [0, 50]], '#fff') + K.poly([[0, 317], [66, 317], [0, 267]], '#fff') +
    K.poly(hex, '#fff') + hex.map((p, i) => { const q = hex[(i + 1) % 6]; return [.3, .7].map(u => K.ball(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, 3, C.us)).join(''); }).join('') +
    K.text(reef[0], reef[1] + 6, 'REEF', { anchor: 'middle', size: 17 });
  function station(t) {
    const n = Math.floor(t / T1), p = t - n * T1;
    const pos = K.track(p, [[0, ...DOCK], [.5, ...DOCK], [1.8, ...SCORE], [2.3, ...SCORE], [3.6, ...DOCK]]);
    const has = p > .35 && p < 2.05;
    let s = K.path([DOCK, SCORE]) + K.robot(pos[0], pos[1], 128);
    if (p <= .35) { const c = K.track(p, [[0, 26, 300], [.35, 44, 277]]); s += K.pipe(c[0], c[1], -52); }
    if (has) s += K.pipe(pos[0], pos[1], -52);
    return { s, count: n + (p >= 2.05 ? 1 : 0) };
  }
  function floor(t) {
    const n = Math.floor(t / T2), p = t - n * T2, L = i => LAND[((i % 4) + 4) % 4];
    // robot center sits one half-robot reef-side of the coral when it picks up
    const at = i => { const l = L(i), d = Math.hypot(l[0] - SCORE[0], l[1] - SCORE[1]); return [l[0] + (SCORE[0] - l[0]) / d * 14, l[1] + (SCORE[1] - l[1]) / d * 14]; };
    const pos = K.track(p, [[0, ...at(n)], [.24, ...at(n)], [.77, ...SCORE], [1.27, ...SCORE], [2, ...at(n + 1)]]);
    let s = '';
    // throws: coral for pickup i leaves the station 1.5 s before pickup time i*T2 and slides to a stop
    for (let i = n; i <= n + 2; i++) {
      const u = (t - (i * T2 - 1.5)) / 1.1; if (u < 0) continue; if (i === n && p > .12) continue;
      const v = 1 - Math.pow(1 - K.clamp(u, 0, 1), 2.2), l = L(i);
      const x = 30 + (l[0] - 30) * v, y = 296 + (l[1] - 296) * v;
      if (u < 1) s += K.path([[30, 296], [x, y]], { w: 2.5, dash: '3 5' });
      s += K.pipe(x, y, -40 + 200 * v + i * 35);
    }
    s += K.robot(pos[0], pos[1], 128);
    if (p > .12 && p < 1.02) s += K.pipe(pos[0], pos[1], -52);
    return { s, count: n + (p >= 1.02 ? 1 : 0) };
  }
  (window.IDEAS = window.IDEAS || []).push({
    id: '2025-throw-to-reef', year: 2025, game: 'REEFSCAPE', name: 'Throw it to the reef', call: 'Test it in week one, before choosing the robot. If it works, a floor pickup moves from last place to a must.',
    title: 'Let the coral make the long trip',
    text: 'The human player slides coral out of the station toward the reef. The robot picks it up a few feet from where it scores and never drives back.',
    how: 'Place each coral at an angle with some backspin, so it slides and stops near the reef instead of rolling past. The robot needs rollers that reach the floor and an indexer that turns the coral end-on.',
    needs: 'A floor pickup. A funnel on its own cannot do this. It also takes a person who practices, and carpet like the real field. How far a coral slides is the whole question, so throw 20 and measure.',
    legal: 'Yes. G433 says coral must enter through the station and does not limit where it goes after that. G431 only says not to reach into the chute. G412 limits launching by robots, not people. It is unusual enough to ask in the official Q&A before building around it.',
    sources: [
      { label: 'Seen before: in 2024, Team 254 passed rings up the field', url: 'https://media.team254.com/2024/10/8f2607a0-2024-Tech-Binder.pdf' }],
    seconds: 14.4, still: 9.1,
    draw(svg, t) {
      t = Math.min(t, 14.39); const a = station(t), b = floor(t);
      const pane = (x, r, title, sub) => K.text(x, 23, title, { size: 22, weight: 700 }) +
        K.field(x, 32, S, arena + K.person(...HP, -50) + r.s) + K.text(x, 350, r.count + ' scored', { size: 26, weight: 800 }) + K.text(x + 270, 350, sub, { size: 22, anchor: 'end' });
      svg.innerHTML = `<rect width="640" height="360" fill="${C.bg}"/>` +
        pane(25, a, 'Drive to the station', '11 ft trips') + pane(345, b, 'Throw it to the reef', '2 to 4 ft trips');
    }
  });
})();
