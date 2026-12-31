/* Field drawings shared by the 2025 ideas. Blue is on the left. Field inches, y down the page. */
(function () {
  const K = window.IDEA_KIT, { C } = K, R = 32.75 / Math.cos(Math.PI / 6);
  const reef = (x, y, fill) => { const h = [30, 90, 150, 210, 270, 330].map(d => [x + R * Math.cos(d * Math.PI / 180), y + R * Math.sin(d * Math.PI / 180)]);
    return K.poly(h, '#fff') + h.map((p, i) => { const q = h[(i + 1) % 6]; return [.3, .7].map(u => K.ball(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, 3.4, fill)).join(''); }).join(''); };
  const half = `<rect width="368" height="317" fill="#fff6d6" stroke="${C.on}" stroke-width="2.5"/>` + K.poly([[0, 0], [66, 0], [0, 50]], '#fff') + K.poly([[0, 317], [66, 317], [0, 267]], '#fff') +
    `<path d="M297.5 0V317" stroke="${C.on}" stroke-width="1.5" stroke-dasharray="6 5" opacity=".6"/><rect x="222" y="-5" width="28" height="10" fill="${C.on}"/>` + reef(176.75, 158.5, C.us);
  const full = `<rect width="690" height="317" fill="#fff6d6" stroke="${C.on}" stroke-width="3"/>` + [[[0, 0], [66, 0], [0, 50]], [[0, 317], [66, 317], [0, 267]], [[690, 0], [624, 0], [690, 50]], [[690, 317], [624, 317], [690, 267]]].map(p => K.poly(p, '#fff')).join('') +
    `<path d="M345 0V317" stroke="${C.on}" stroke-width="5"/><rect x="222" y="-6" width="28" height="12" fill="${C.us}"/><rect x="440" y="311" width="28" height="12" fill="${C.bad}"/>` + reef(176.75, 158.5, C.us) + reef(513.25, 158.5, C.bad);
  const algae = (x, y, r = 8.5) => K.ball(x, y, r, '#1fa390');
  const bg = `<rect width="640" height="360" fill="${C.bg}"/>`;
  const push = o => (window.IDEAS = window.IDEAS || []).push(Object.assign({ year: 2025, game: 'REEFSCAPE' }, o));
  window.IDEA_FIELD = { half, full, reef, algae, bg, push };
})();
