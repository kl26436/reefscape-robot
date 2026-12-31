/* Draws what the camera sees and says what the code does with it. Used by the recorded runs and by the
   "put the robot anywhere" map in the Code chapter. The rules are in tags.js. */
(function () {
  'use strict';
  const V = window.TAGS, $ = i => document.getElementById(i), D = Math.PI / 180, IN = 0.0254, CX = 1280 / V.CAM.hf, CY = 800 / V.CAM.vf;
  const inch = m => Math.round(m / IN), f1 = v => v.toFixed(1), faces = t => t.on[0] + ' and ' + t.on[1];
  function picture(svg, x, y, h, want, state) {
    const [cx, cy] = V.lens(x, y, h), seen = V.see(x, y, h);
    const at = (px, py, z) => { const a = Math.atan2(py - cy, px - cx) - h * D; return [640 - Math.atan2(Math.sin(a), Math.cos(a)) / D * CX, 400 - (Math.atan2(z - V.CAM.z, Math.hypot(px - cx, py - cy)) / D - V.CAM.up) * CY]; };
    const poly = (p, fill, more) => `<path d="M${p.map(q => f1(q[0]) + ' ' + f1(q[1])).join('L')}z" fill="${fill}" ${more || ''}/>`;
    const horizon = 400 + V.CAM.up * CY, front = V.TAGS.filter(t => (cx - t.x) * Math.cos(t.a) + (cy - t.y) * Math.sin(t.a) > 0).sort((a, b) => Math.hypot(b.x - cx, b.y - cy) - Math.hypot(a.x - cx, a.y - cy));
    let o = `<rect width="1280" height="800" fill="#c9ccd1"/><rect y="${horizon}" width="1280" height="${800 - horizon}" fill="#6d7278"/>`;
    front.forEach(t => {
      const s = [-Math.sin(t.a), Math.cos(t.a)], p = (u, z, b) => at(t.x + s[0] * u * IN - Math.cos(t.a) * (b || 0) * IN, t.y + s[1] * u * IN - Math.sin(t.a) * (b || 0) * IN, z * IN);
      o += poly([p(-18.9, 0), p(18.9, 0), p(18.9, 17.9), p(-18.9, 17.9)], '#26292e', 'stroke="#4a4f57" stroke-width="3"');
      [-6.47, 6.47].forEach(u => { const a = [p(u, 17.9, 6), p(u, 31.7, 1.6), p(u, 23.7, 12), p(u, 47.6, 1.6)]; o += `<path d="M${a[2]}L${a[1]}M${a[2]}L${p(u, 39.5, 12)}L${a[3]}" fill="none" stroke="#7a3ea3" stroke-width="${f1(1.66 * IN / Math.max(.15, Math.hypot(t.x - cx, t.y - cy)) / D * CX)}" stroke-linejoin="round"/>`; });
      // the tag: a white card, a black square 6.5 in wide, then its own six by six pattern (the sixth row and column are kept)
      const q = (i, j) => p(-4.0625 + i * .8125, 12.13 + 4.0625 - j * .8125), cell = (i, j, w, k, c) => poly([q(i, j), q(i + w, j), q(i + w, j + k), q(i, j + k)], c);
      // seen from the front, the pattern's left is the side with the smaller tx
      const flip = q(0, 0)[0] > q(10, 0)[0], X = (i, w) => flip ? 10 - i - w : i;
      o += cell(0, 0, 10, 10, '#fff') + cell(1, 1, 8, 8, '#111');
      V.BITS[t.id].forEach((r, j) => [...r].forEach((b, i) => { if (b === '1') o += cell(X(i + 1, 1), j + 2, 1, 1, '#fff'); }));
    });
    seen.forEach((s, n) => {
      const l = 640 + s.l * CX - s.px * .2, w = (s.r - s.l) * CX + s.px * .4, t = 400 - (s.hi - V.CAM.up) * CY - s.px * .2, b = s.px * 1.4, ok = s.id === want, c = n ? '#fff' : ok ? '#9db8ff' : want ? '#ff9b90' : '#ffc917';
      o += `<rect x="${f1(l)}" y="${f1(t)}" width="${f1(w)}" height="${f1(b)}" fill="none" stroke="${c}" stroke-width="${n ? 4 : 9}" ${n ? 'stroke-dasharray="12 10"' : ''}/>`;
      const lx = Math.max(60, Math.min(1220, l + w / 2)), ly = Math.max(6, t - 74);
      o += `<rect x="${f1(lx - 48)}" y="${f1(ly)}" width="96" height="64" rx="8" fill="${n ? '#26292e' : c}"/><text x="${f1(lx)}" y="${f1(ly + 49)}" text-anchor="middle" font-size="50" font-weight="700" fill="${n ? '#fff' : '#111'}">${s.id}</text>`;
    });
    if (!seen.length) o += '<rect x="330" y="50" width="620" height="92" rx="10" fill="#111"/><text x="640" y="114" text-anchor="middle" font-size="50" font-weight="700" fill="#fff">No tag it can read</text>';
    svg.innerHTML = o; return seen;
  }
  const say = (id, rows) => { const e = $(id), h = rows.map(r => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join(''); if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } };
  const fits = s => s.l > -41 && s.r < 41 && s.hi < V.CAM.up + V.CAM.vf / 2 && s.lo > V.CAM.up - V.CAM.vf / 2;
  const looks = s => !fits(s) ? `Tag ${s.id}, but part of it is outside the picture. The simulator still counts it. A real camera could not read it.` : `Tag ${s.id}, ${Math.round(s.px)} pixels tall and ${Math.abs(Math.round(s.tx))}° to the ${s.tx < 0 ? 'left' : 'right'}.`;

  // ---- beside a recorded run ----
  // state is an index into the code's own list: no target, no tag, wrong tag, used, too far, bad reading
  window.TAGVIEW = {
    run(x, y, h, want, state, recorded) {
      const seen = picture($('cam'), x, y, h, want), s = seen[0], t = want && V.tag(want), f = s && V.fix(s, h);
      if (state == null) state = !want ? 0 : !s ? 1 : s.id !== want ? 2 : 3;
      say('camsay', [
        ['Looking for', t ? `Tag ${want}, on the face with branches ${faces(t)}. That is the face it is driving to.` : 'Nothing. It only uses tags while it is lining up on the reef.'],
        ['Sees', s ? looks(s) : 'No tag it can read.'],
        ['Works out', want && s && s.id === want ? `The tag is ${inch(f.d)} in away, so the robot is ${inch(f.x)} in out from the blue wall and ${inch(f.y)} in up from the right side.` : 'Nothing new.'],
        ['Does with it', ['Ignores the camera. The wheels and gyro keep track.', 'Carries on with the wheels and gyro.', `Ignores it. That is not tag ${want}.`, 'Puts the robot at that spot on its map.', 'Does not believe it yet. It is over a meter from where the robot thinks it is.', 'Throws the reading away.'][state]]]);
      $('camsrc').textContent = recorded ? 'What the code decided is from the recording.' : 'The recording has the robot\'s path. The camera\'s view of it is calculated here, using the same rules as the code.';
      return { seen: s ? s.id : 0, used: state === 3 };
    }
  };

  // ---- put the robot anywhere ----
  const map = $('tagmap'); if (!map) return;
  const R = { x: 1.6, y: 1.5, h: 50, g: 0 }, S = 100, W = 760, H = 805, X = v => v * S, Y = v => H - v * S;
  const hex = V.TAGS.map(t => { const a = t.a + Math.PI / 6, r = 32.75 * IN / Math.cos(Math.PI / 6); return X(4.4895 + r * Math.cos(a)) + ' ' + Y(4.0259 + r * Math.sin(a)); }).join('L');
  const bot = (x, y, h, c) => `<g transform="translate(${f1(X(x))} ${f1(Y(y))}) rotate(${f1(-h)})">${c}</g>`;
  function draw() {
    const want = V.nearest(R.x, R.y), seen = picture($('cam2'), R.x, R.y, R.h, want), s = seen[0], [cx, cy] = V.lens(R.x, R.y, R.h), good = s && s.id === want, f = good && V.fix(s, R.h + R.g), t = V.tag(want);
    const far = V.CAM.range, ray = a => X(cx + far * Math.cos((R.h + a) * D)) + ' ' + Y(cy + far * Math.sin((R.h + a) * D)), half = V.CAM.hf / 2, off = f ? Math.hypot(f.x - R.x, f.y - R.y) : 0;
    let o = `<path d="M0 ${H - 125}V125L167 0H${W}V${H}H167z" fill="#6d7278"/><path d="M${X(cx)} ${Y(cy)}L${ray(half)}A${far * S} ${far * S} 0 0 1 ${ray(-half)}z" fill="#ffc917" opacity=".45"/><path d="M${hex}z" fill="#26292e"/>`;
    if (s) o += `<path d="M${X(cx)} ${Y(cy)}L${X(V.tag(s.id).x)} ${Y(V.tag(s.id).y)}" stroke="${good ? '#fff' : '#ff9b90'}" stroke-width="6" ${good ? '' : 'stroke-dasharray="14 10"'}/>`;
    V.TAGS.forEach(q => { const w = q.id === want, x = X(q.x - Math.cos(q.a) * .26), y = Y(q.y - Math.sin(q.a) * .26); o += `<path d="M${X(q.x - Math.sin(q.a) * .1)} ${Y(q.y + Math.cos(q.a) * .1)}L${X(q.x + Math.sin(q.a) * .1)} ${Y(q.y - Math.cos(q.a) * .1)}" stroke="#fff" stroke-width="9"/>${w ? `<circle cx="${x}" cy="${y}" r="25" fill="#1846b8"/>` : ''}<text x="${x}" y="${y + 11}" text-anchor="middle" font-size="31" font-weight="700" fill="#fff">${q.id}</text>`; });
    if (f && off > .02) o += bot(f.x, f.y, R.h + R.g, '<rect x="-44" y="-44" width="88" height="88" rx="8" fill="#9db8ff" opacity=".75"/>');
    o += bot(R.x, R.y, R.h, '<rect x="-44" y="-44" width="88" height="88" rx="8" fill="#111" stroke="#fff" stroke-width="4"/><path d="M14 -20L36 0L14 20z" fill="#ffc917"/>');
    map.innerHTML = o; $('turnv').textContent = (R.h + 360) % 360 + '°'; $('gyrov').textContent = R.g + '°';
    say('tagsay', [
      ['Which tag', `The nearest face has branches ${faces(t)}, so it wants tag ${want}.`],
      ['How far', !s ? 'No tag it can read from here. It has to be in the yellow wedge, facing the robot and within 13 ft.' : s && !fits(s) ? 'Part of the tag is outside the picture. The simulator still counts it, but a real camera could not read it.' : good ? `Tag ${want} is ${Math.round(s.px)} pixels tall. A 6.5 in tag looks that tall from ${inch(f.d)} in away.` : `The biggest tag in view is ${s.id}. That is not the one it wants, so it does not measure.`],
      ['Which way', good ? `The tag is ${Math.abs(Math.round(s.tx))}° to the ${s.tx < 0 ? 'left' : 'right'}, and the gyro says the robot faces ${(R.h + R.g + 360) % 360}°.` : 'Not needed.'],
      ['So the robot is', !good ? 'Wherever the wheels and gyro say. The camera changes nothing.' : off > 1 ? 'Over a meter from where it thought. It waits for 0.3 s of the same answer before it believes that.' : `${inch(f.x)} in out from the blue wall and ${inch(f.y)} in up from the right side. ${off > .02 ? `That is ${f1(off / IN)} in off, because the gyro is wrong.` : 'That is right where it is.'}`]]);
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function put(x, y) { // keep the robot on the carpet and out of the reef
    x = clamp(x, .5, 7.1); y = clamp(y, .5, 7.55); if (x + y * 167 / 125 < 2.3) { const k = 2.3 - x - y * 167 / 125; x += k * .5; y += k * .4; } if (x + (8.05 - y) * 167 / 125 < 2.3) { const k = 2.3 - x - (8.05 - y) * 167 / 125; x += k * .5; y -= k * .4; }
    const dx = x - 4.4895, dy = y - 4.0259, d = Math.hypot(dx, dy) || 1, m = 1.29; if (d < m) { x = 4.4895 + dx / d * m; y = 4.0259 + dy / d * m; } R.x = x; R.y = y; draw();
  }
  const face = () => { R.h = Math.round(Math.atan2(4.0259 - R.y, 4.4895 - R.x) / D); $('turn').value = R.h; draw(); };
  let drag = null; const pt = e => { const b = map.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W / S, (H - (e.clientY - b.top) / b.height * H) / S]; };
  map.onpointerdown = e => { const p = pt(e); if (Math.hypot(p[0] - R.x, p[1] - R.y) > .95) return; drag = [R.x - p[0], R.y - p[1]]; map.setPointerCapture(e.pointerId); e.preventDefault(); };
  map.onpointermove = e => { if (drag) { const p = pt(e); put(p[0] + drag[0], p[1] + drag[1]); if ($('aim').checked) face(); } };
  map.onpointerup = map.onpointercancel = () => drag = null;
  map.addEventListener('touchstart', e => { const c = e.touches[0], p = pt(c); if (Math.hypot(p[0] - R.x, p[1] - R.y) <= .95) e.preventDefault(); }, { passive: false });
  map.onkeydown = e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (k) { e.preventDefault(); put(R.x + k[0] * .1, R.y + k[1] * .1); if ($('aim').checked) face(); } };
  $('turn').oninput = e => { $('aim').checked = false; R.h = +e.target.value; draw(); }; $('gyro').oninput = e => { R.g = +e.target.value; draw(); };
  $('aim').onchange = e => { if (e.target.checked) face(); };
  $('tagspots').onclick = e => { const b = e.target.closest('button'); if (!b) return; const [x, y, h] = b.dataset.p.split(',').map(Number); $('aim').checked = false; $('turn').value = R.h = h; put(x, y); };
  draw();
})();
