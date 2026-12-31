// Small drawing kit for strategy animations. Load before the idea files.
// Every idea is a pure function of time: draw(svg, t). Units inside a field() are field inches.
(function () {
  const C = { on: 'var(--on,#111)', bg: 'var(--play,#ffc917)', us: 'var(--blue,#1846b8)', bad: 'var(--bad,#b3180c)' };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = u => u * u * (3 - 2 * u);
  // track(t, [[time, x, y, (angle)], ...]) -> interpolated [x, y, angle]
  function track(t, k) {
    if (t <= k[0][0]) return k[0].slice(1);
    for (let i = 1; i < k.length; i++) if (t <= k[i][0]) {
      const a = k[i - 1], b = k[i], u = ease((t - a[0]) / (b[0] - a[0] || 1));
      return a.slice(1).map((v, j) => v + (b[j + 1] - v) * u);
    }
    return k[k.length - 1].slice(1);
  }
  const g = (tf, s) => `<g transform="${tf}">${s}</g>`;
  // field(x, y, scale, content): places field inches on the 640x360 frame
  const field = (x, y, s, c) => g(`translate(${x} ${y}) scale(${s})`, c);
  const text = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.size || 16}" font-weight="${o.weight || 600}" text-anchor="${o.anchor || 'start'}" fill="${o.fill || C.on}" font-family="inherit">${s}</text>`;
  // Robot: angle 0 has the intake edge (thick bar) facing right
  const robot = (x, y, a, o = {}) => { const h = (o.size || 34) / 2;
    return g(`translate(${x} ${y}) rotate(${a || 0})`,
      `<rect x="${-h}" y="${-h}" width="${2 * h}" height="${2 * h}" rx="4" fill="${o.fill || C.us}" stroke="${C.on}" stroke-width="2"/><rect x="${h - 5}" y="${-h + 3}" width="6" height="${2 * h - 6}" fill="#fff" stroke="${C.on}" stroke-width="1.5"/>`); };
  const person = (x, y, a) => g(`translate(${x} ${y}) rotate(${a || 0})`,
    `<path d="M4 -9 L17 -6 M4 9 L17 6" stroke="${C.on}" stroke-width="5" stroke-linecap="round"/><ellipse rx="8" ry="14" fill="${C.on}"/><circle r="7" fill="#fff" stroke="${C.on}" stroke-width="2"/>`);
  const ball = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${C.on}" stroke-width="1.5"/>`;
  const pipe = (x, y, a, fill = '#fff') => g(`translate(${x} ${y}) rotate(${a})`, `<rect x="-9" y="-4" width="18" height="8" rx="2" fill="${fill}" stroke="${C.on}" stroke-width="1.5"/>`);
  const path = (pts, o = {}) => `<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="${o.stroke || C.on}" stroke-width="${o.w || 2}" stroke-dasharray="${o.dash || '5 6'}" opacity="${o.op || .55}"/>`;
  const poly = (pts, fill, sw = 2.5) => `<polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="${fill}" stroke="${C.on}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  window.IDEA_KIT = { C, clamp, ease, track, field, text, robot, person, ball, pipe, path, poly, g };
})();
