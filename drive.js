/* The Drive chapter: controller, keyboard and on-screen controller, the map of buttons, the match clock and the score.
   The robot itself is in drive-sim.js. To change what a button does by default, edit ACTS. */
window.DRIVER = (() => {
  'use strict';
  const $ = i => document.getElementById(i), IN = 39.3701, D = Math.PI / 180, V = window.DRIVE, all = (s, r = document) => [...r.querySelectorAll(s)], fmt = (x, d = 0) => x.toFixed(d).replace('-', '−');
  const PAD = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'Left stick click', 'Right stick click', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right'];
  // action, what it does, controller button, key, hold it down?, which side of the map
  const ACTS = [['left', 'Score on the left branch', 6, 'KeyQ', 1, 0], ['algae', 'Take the ball off this face', 4, 'KeyR', 1, 0], ['net', 'Ball to the net', 12, 'KeyN', 0, 0], ['processor', 'Ball to the processor', 13, 'KeyP', 0, 0], ['climb', 'Climb', 15, 'KeyC', 1, 0], ['stow', 'Stow and cancel', 8, 'KeyX', 0, 0],
    ['right', 'Score on the right branch', 7, 'KeyE', 1, 1], ['station', 'Pick up at the station', 5, 'KeyF', 1, 1], ['L4', 'Aim for L4', 3, 'Digit4', 0, 1], ['L3', 'Aim for L3', 2, 'Digit3', 0, 1], ['L2', 'Aim for L2', 1, 'Digit2', 0, 1], ['L1', 'Aim for L1', 0, 'Digit1', 0, 1], ['pause', 'Start and pause', 9, 'Escape', 0, 1]];
  const store = { get(k) { try { return JSON.parse(localStorage.getItem('drive-' + k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('drive-' + k, JSON.stringify(v)); } catch (e) {} } };
  const fresh = () => Object.fromEntries(ACTS.map(a => [a[0], { pad: a[2], key: a[3] }])); let bind = Object.assign(fresh(), store.get('map') || {}), swap = !!store.get('swap');
  const keyName = c => c.replace(/^Key|^Digit/, '').replace('Escape', 'Esc').replace('Space', 'Space bar').replace(/^Arrow/, 'Arrow ');
  let st = null, runs = null, m = null, mode = '', auto = null, autoT = 0, playing = false, last = 0, acc = 0, view = 'driver', kind = 'practice', learn = null, seen = 0, msgT = 0, was = {}, padOn = false, drawn = '', result = false;
  const keys = {}, vb = {}, vs = { l: [0, 0], r: [0, 0] };

  // ---- reading the controller ----
  function pad() { try { return [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(g => g && g.connected && g.buttons.length > 9) || null; } catch (e) { return null; } }
  function read() {
    const g = pad(), raw = {}, big = (a, b) => Math.abs(b) > Math.abs(a) ? b : a; if (!!g !== padOn) { padOn = !!g; status(g); }
    for (let i = 0; i < 16; i++) raw[i] = !!vb[i] || !!(g && g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > .4));
    let L = [vs.l[0], vs.l[1]], R = [vs.r[0], vs.r[1]]; if (g) { L = [big(L[0], g.axes[0] || 0), big(L[1], g.axes[1] || 0)]; R = [big(R[0], g.axes[2] || 0), big(R[1], g.axes[3] || 0)]; }
    const k = (a, b) => (keys[a] ? 1 : 0) - (keys[b] ? 1 : 0), dr = swap ? R : L, tu = swap ? L : R, b = {}; ACTS.forEach(a => b[a[0]] = raw[bind[a[0]].pad] || !!keys[bind[a[0]].key]);
    return { raw, L, R, b, x: big(-dr[1], k('KeyW', 'KeyS')), y: big(-dr[0], k('KeyA', 'KeyD')), turn: big(-tu[0], k('KeyJ', 'KeyL')) };
  }
  function status(g) { $('padsay').innerHTML = g ? '<strong>Controller connected.</strong> Press Start on it to begin.' : 'Plug in an Xbox controller and press any button on it. No controller? Use the keyboard, or the one drawn below.'; }
  const buzz = (ms, k) => { const g = pad(); if (g && g.vibrationActuator && g.vibrationActuator.playEffect) g.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: k, weakMagnitude: k }).catch(() => {}); };

  // ---- the map: a drawn controller you can press, and what every button does ----
  function padArt(mid = '') {
    const btn = (i, x, y, r, t, c) => `<g class="pb" data-i="${i}" role="img" aria-label="${PAD[i]}"><circle cx="${x}" cy="${y}" r="${r}" fill="${c || '#2b2f36'}"/><text x="${x}" y="${y + 10}" text-anchor="middle" font-size="28" font-weight="700" fill="#fff">${t}</text></g>`;
    const bar = (i, x, y, w, h, t) => `<g class="pb" data-i="${i}" role="img" aria-label="${PAD[i]}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="#2b2f36"/><text x="${x + w / 2}" y="${y + h / 2 + 10}" text-anchor="middle" font-size="28" font-weight="700" fill="#fff">${t}</text></g>`;
    const dp = (i, x, y) => `<g class="pb" data-i="${i}" role="img" aria-label="${PAD[i]}"><rect x="${x}" y="${y}" width="46" height="46" rx="7" fill="#2b2f36"/><path d="${{ 12: 'M23 13l11 18H12z', 13: 'M23 33l11-18H12z', 14: 'M13 23l18-11v22z', 15: 'M33 23L15 12v22z' }[i]}" transform="translate(${x} ${y})" fill="#fff"/></g>`;
    const stick = (k, x, y) => `<g class="stick" data-s="${k}" data-x="${x}" data-y="${y}" role="img" aria-label="${k === 'l' ? 'Left' : 'Right'} stick"><circle cx="${x}" cy="${y}" r="62" fill="#2b2f36"/><circle class="knob" cx="${x}" cy="${y}" r="38" fill="#5b616b" stroke="#fff" stroke-width="3"/></g>`;
    return `<path d="M190 122H570C680 122 700 210 728 330C748 420 716 474 668 468C610 460 590 392 520 392H240C170 392 150 460 92 468C44 474 12 420 32 330C60 210 80 122 190 122Z" fill="#111"/>${mid}${bar(6, 90, 4, 150, 54, 'LT')}${bar(7, 520, 4, 150, 54, 'RT')}${bar(4, 84, 64, 180, 48, 'LB')}${bar(5, 496, 64, 180, 48, 'RB')}
      ${stick('l', 180, 210)}${stick('r', 480, 318)}${dp(12, 257, 252)}${dp(13, 257, 344)}${dp(14, 211, 298)}${dp(15, 303, 298)}${bar(8, 292, 178, 78, 44, 'Back').replace('font-size="28"', 'font-size="23"')}${bar(9, 390, 178, 78, 44, 'Start').replace('font-size="28"', 'font-size="23"')}
      ${btn(3, 590, 154, 28, 'Y', '#8a6a00')}${btn(2, 536, 208, 28, 'X', '#1846b8')}${btn(1, 644, 208, 28, 'B', '#b3180c')}${btn(0, 590, 262, 28, 'A', '#1d7a35')}`;
  }
  // ---- the big picture: every button with a line to what it does ----
  const HOW = { left: 'Hold. Drives to the left branch, lines up and scores', right: 'Hold. Drives to the right branch, lines up and scores', algae: 'Hold. Pulls the ball off the nearest face', station: 'Hold. Backs up to the nearest station and loads', net: 'Tap. Goes up and lobs the ball into the net', processor: 'Tap. Rolls the ball out low', climb: 'Hold. Opens up, then hold again on the cage to lift', stow: 'Tap. Folds up and stops what it is doing', L4: 'Tap. The top of the reef', L3: 'Tap. The upper middle', L2: 'Tap. The lower middle', L1: 'Tap. The trough at the bottom', pause: 'Tap. Starts and pauses this page' };
  const TINT = { left: 0, right: 0, L1: 0, L2: 0, L3: 0, L4: 0, station: 1, algae: 2, net: 2, processor: 2, climb: 3, drive: 4, stow: 4, pause: 4 }, KIND = [['Score coral', '#ffc917'], ['Pick up', '#7db0ff'], ['Balls', '#4fd6b4'], ['Climb', '#ff9b8f'], ['Drive and stop', '#fff']];
  const SPOT = { 6: [165, 31], 4: [174, 88], l: [180, 210], 8: [331, 200], 12: [280, 275], 14: [234, 321], 15: [326, 321], 13: [280, 367], 7: [595, 31], 5: [586, 88], 9: [429, 200], 3: [590, 154], 2: [536, 208], 1: [644, 208], 0: [590, 262], r: [480, 318] };
  function poster(box, real) {
    const map = real ? fresh() : bind, sw = real ? false : swap, on = {}; ACTS.forEach(a => on[map[a[0]].pad] = [a[1], HOW[a[0]], TINT[a[0]], a[0]]); const mv = ['Drive', 'Push where you want it to go, as you see the field', 4, 'drive'], tn = ['Turn', 'Push sideways to spin left or right', 4, 'drive']; on.l = sw ? tn : mv; on.r = sw ? mv : tn;
    if (real) { on[9] = ['Reset "forward"', 'Tap, with the robot facing away from the driver', 4, '']; on[14] = ['Lower the fork', 'Hold. For another try after missing the cage', 3, '']; }
    const name = k => k === 'l' ? 'Left stick' : k === 'r' ? 'Right stick' : PAD[k].replace('D-pad ', 'D-pad '), L = [6, 4, 8, 'l', 12, 14, 13, 15].filter(k => on[k]), WAY = { 8: [[660, 245]], 9: [[850, 236]], 2: [[1060, 428], [960, 328]], 15: [[696, 540]] }, Q = [7, 5, 9, 3, 1, 2, 0, 'r'].filter(k => on[k]), X = 370, Y = 120; let lines = '', text = '';
    [[L, 0], [Q, 1]].forEach(([K, side]) => K.forEach((k, i) => {
      const y = 44 + i * (640 / (K.length - 1 || 1)), [a, h, t, id] = on[k], x = side ? 1130 : 370, sx = SPOT[k][0] + X, sy = SPOT[k][1] + Y, c = KIND[t][1], bend = side ? 1100 - (i % 4) * 9 : 400 + (i % 4) * 9, tx = side ? 1140 : 360, an = side ? 'start' : 'end';
      lines += `<path d="M${x} ${y}H${bend}${(WAY[k] || []).map(w => `L${w[0]} ${w[1]}`).join('')}L${sx} ${sy}" fill="none" stroke="${c}" stroke-width="3" class="wire"/>`;
      const w = 22 + name(k).length * 11.5, bx = side ? tx : tx - w; text += `<g data-k="${k}"${id ? ` data-act="${id}"` : ''}><rect x="${bx}" y="${y - 32}" width="${w}" height="30" rx="6" fill="${c}"/><text x="${bx + w / 2}" y="${y - 10}" text-anchor="middle" font-size="20" font-weight="700" fill="#111">${name(k)}</text><text x="${side ? bx + w + 12 : bx - 12}" y="${y - 8}" text-anchor="${an}" font-size="27" font-weight="800" class="big">${a.replace(' and cancel', '')}</text><text x="${tx}" y="${y + 20}" text-anchor="${an}" font-size="17.5" class="how">${h}</text></g>`;
    }));
    box.innerHTML = `<svg viewBox="-90 0 1680 715" role="img" aria-label="Xbox controller with what every button does"><g transform="translate(${X} ${Y})">${padArt(`<g transform="translate(${-X} ${-Y})">${lines}</g>`)}</g>${text}</svg><div class="small"><svg viewBox="0 0 760 480" aria-hidden="true">${padArt()}</svg>${KIND.map((q, n) => { const K = [...L, ...Q].filter(k => on[k][2] === n); return K.length ? `<h3 style="color:${q[1]}">${q[0]}</h3><ul>${K.map(k => `<li><b style="background:${q[1]}">${name(k)}</b><span><strong>${on[k][0]}</strong>${on[k][1]}</span></li>`).join('')}</ul>` : ''; }).join('')}</div><p class="key" aria-hidden="true">${KIND.map(q => `<span><i style="background:${q[1]}"></i>${q[0]}</span>`).join('')}</p>`;
  }
  function posters() { poster($('poster')); poster($('codemap'), true); }
  function drawMap() {
    [0, 1].forEach(s => $('map' + s).innerHTML = `<li class="fixed"><b class="cap">${!!s === swap ? 'Left stick' : 'Right stick'}</b><span>${s ? 'Turn' : 'Drive'}</span><kbd>${s ? 'J L' : 'W A S D'}</kbd></li>`
      + ACTS.filter(a => a[5] === s).map(a => `<li><button type="button" data-a="${a[0]}" aria-label="${a[1]}: ${PAD[bind[a[0]].pad]} or ${keyName(bind[a[0]].key)}. Change it."><b class="cap">${PAD[bind[a[0]].pad].replace('D-pad ', 'Pad ')}</b><span>${a[1]}${a[4] ? '<small>Hold</small>' : ''}</span><kbd>${keyName(bind[a[0]].key)}</kbd></button></li>`).join(''));
    $('swap').checked = swap; posters();
  }
  function teach(a) { learn = learn === a ? null : a; if (learn && playing) pause(); all('#padmap [data-a]').forEach(b => b.classList.toggle('learn', b.dataset.a === learn)); $('mapsay').textContent = learn ? `Press the controller button or key you want for "${ACTS.find(q => q[0] === a)[1]}".` : 'Pick a line to change its button.'; }
  function taught(f, v) { const old = bind[learn][f], o = ACTS.find(a => bind[a[0]][f] === v); if (o) bind[o[0]] = { ...bind[o[0]], [f]: old }; bind[learn] = { ...bind[learn], [f]: v }; store.set('map', bind); const a = learn; learn = null; drawMap(); $('mapsay').textContent = `"${ACTS.find(q => q[0] === a)[1]}" is now on ${f === 'pad' ? PAD[v] : 'the ' + keyName(v) + ' key'}.` + (o && o[0] !== a ? ` "${o[1]}" took its old place.` : ''); }
  function lights(i) {
    all('#padsvg .pb,#poster .pb').forEach(e => e.classList.toggle('down', i.raw[e.dataset.i])); all('#padmap [data-a]').forEach(e => e.classList.toggle('down', i.b[e.dataset.a])); all('#poster [data-act]').forEach(e => e.classList.toggle('down', !!i.b[e.dataset.act]));
    [['l', i.L], ['r', i.R]].forEach(([k, a]) => { const g = document.querySelector(`#padsvg [data-s=${k}]`), h = document.querySelector(`#poster>svg [data-s=${k}]`); if (h) h.lastElementChild.setAttribute('transform', `translate(${a[0] * 26} ${a[1] * 26})`); if (g) g.lastElementChild.setAttribute('transform', `translate(${a[0] * 26} ${a[1] * 26})`); });
  }

  // ---- playing ----
  const SAY = { nocoral: 'It has no coral. Pick one up at a station first.', hascoral: 'It already has a coral.', ballfirst: 'The wrist has to stay up while it holds a ball. Get rid of the ball first.', hasball: 'It already has a ball.', noball: 'The ball on this face is gone already.', needball: 'It has no ball. Take one off the reef first.', early: 'The climb only unlocks for the last 30 seconds.', pickup: 'Coral in. Pick a level and a branch.', ball: 'Got the ball. Take it to the net or the processor.', missed: 'Missed. Line up in the blue box, then press it.', net: 'In the net. 4 points.', processor: 'Through the processor. 6 points.', climbed: 'Climbed. 12 points.' };
  const tell = (t, s = 3) => { if ($('drivesay').textContent !== t) $('drivesay').textContent = t; msgT = s; };
  function start() {
    result = false; seen = 0; drawn = ''; auto = null; $('result').hidden = true;
    const sel = runs && runs.find(r => r.id === $('autopick').value);
    if (kind === 'match' && sel) { auto = sel; autoT = 0; m = null; tell('Auto. Hands off for 15 seconds.', 9); } else { m = V.make(kind === 'match' ? { left: 135 } : {}); tell(kind === 'match' ? 'Go.' : 'No clock and no pressure. Hold a trigger to score the coral it is holding.', 6); }
    mode = 'on'; cam(0); resume();
  }
  function afterAuto() {
    const e = auto.samples[auto.samples.length - 1], ev = auto.events.filter(x => x.what === 'coral'), s = { x: e[1], y: e[2], h: e[3], c: e[4], w: e[5], coral: !!e[6], algae: !!e[7], left: 135, points: 3 + 7 * ev.length + 4 * auto.events.filter(x => x.what === 'net').length };
    s.scored = ev.map(x => ({ b: 'ABCDEFGHIJKL'.indexOf(x.branch), branch: x.branch, level: x.level })); s.balls = [1, 1, 1, auto.samples.some(q => q[7]) ? 0 : 1, 1, 1]; s.autoPoints = s.points; s.autoPieces = s.scored.length; m = V.make(s); auto = null; drawn = ''; tell('Your turn. 2 minutes 15 seconds.', 4); buzz(250, .6);
  }
  function resume() { playing = true; last = 0; acc = 0; $('dgo').textContent = 'Pause'; $('dgo').blur(); $('arena').parentNode.classList.add('live'); const b = $('arena').getBoundingClientRect(), top = document.querySelector('.bar').getBoundingClientRect().bottom; if (b.top < top - 4 || b.bottom > innerHeight || innerWidth < 1000) scrollBy({ top: b.top - Math.max(0, top) - 8 }); }
  function pause() { playing = false; for (const k in keys) keys[k] = false; $('dgo').textContent = mode && !result ? 'Keep driving' : 'Drive'; $('arena').parentNode.classList.remove('live'); }
  function finish() {
    const s = m.s, c = Math.cos(s.h * D), park = !s.climbed && (s.x + V.HALF * (Math.abs(c) + Math.abs(Math.sin(s.h * D)))) * IN > 322.4 && s.y * IN > 158.5 && s.y * IN < 305; if (park) s.points += 2;
    result = true; pause(); mode = ''; buzz(500, .8); const n = s.scored.length - (s.autoPieces || 0) + s.net + s.proc, avg = s.cycles.length ? s.cycles.reduce((a, b) => a + b, 0) / s.cycles.length : 0, best = Math.max(store.get('best') || 0, s.points), rec = s.points > (store.get('best') || 0); store.set('best', best);
    $('result').innerHTML = `<h2>${s.points} points</h2><p>${s.autoPoints ? `${s.autoPoints} in auto and ${s.points - s.autoPoints} from you.` : ''} ${s.climbed ? 'It climbed.' : park ? 'It parked for 2.' : 'It did not climb, which is worth 12.'} ${rec ? 'That is your best yet.' : `Your best is ${best}.`}</p><p><strong>You scored ${n} piece${n === 1 ? '' : 's'}${avg ? `, one every ${fmt(avg, 1)} s` : ''}.</strong> ${n >= 17 ? 'That beats our target of 17.' : 'Our target from the Game chapter is 17, one every 6.8 s.'}${s.lost ? ` ${s.lost} went to waste.` : ''}</p>`; $('result').hidden = false; tell('Time.', 99);
  }
  function events() {
    const s = m.s; for (; seen < s.events.length; seen++) { const e = s.events[seen], where = e.b != null ? `branch ${'ABCDEFGHIJKL'[e.b]}, ${e.level}` : '';
      tell(e.what === 'coral' ? `Coral on ${where}. ${e.p} points.` : e.what === 'blocked' ? `The ball was in the way of ${where}. That coral is lost.` : e.what === 'full' ? `There is already a coral on ${where}. That one is lost.` : SAY[e.what], 4); if (/coral|pickup|^ball$|net|processor|climbed/.test(e.what) && !/^no|^has|need/.test(e.what)) buzz(120, .5);
      if (e.what === 'net' || e.what === 'processor') { const f = [s.x * IN + 14 * Math.cos(s.h * D), s.y * IN + 14 * Math.sin(s.h * D), e.what === 'net' ? 98 : 26]; if (st) st.toss(f, e.what === 'net' ? [345, f[1], 82] : [f[0], -10, 17]); } }
    if (s.hit) { if (s.hit > 1.5) buzz(80, .9); s.hit = 0; }
  }
  function hint() {
    const s = m.s, k = s.cmd; if (k) return k.kind === 'score' ? 'The robot is driving. Keep holding.' : k.kind === 'station' ? 'Backing up to the station. Keep holding.' : k.kind === 'climb' ? (s.psi < 5 ? 'Backing onto the cage. Keep holding.' : 'Climbing. Keep holding.') : k.kind === 'algae' ? 'Going for the ball. Keep holding.' : 'Raising up. Hold still.';
    if (s.climbed) return 'Climbed. The ratchets hold it.'; if (s.algae) return m.lob() ? 'In the net box. Send it.' : m.roll() ? 'At the processor. Send it.' : 'Drive the ball to the net or the processor. Face the wall squarely.'; if (s.left != null && s.left < 25 && s.left > 0) return 'Think about the climb. It takes about 8 seconds.';
    if (!s.coral) return 'Hold the station button to fetch a coral.'; const f = V.near(s.x, s.y), b = [2 * f, 2 * f + 1]; if (b.every(q => m.taken(q, s.level))) return `Both ${s.level} branches here are full. Try another face or level.`; if (m.blocked(b[0], s.level)) return `The ball on this face blocks ${s.level}. Take it off, or aim for another level.`; return `Ready for ${s.level} on ${'ABCDEFGHIJKL'[b[0]]} or ${'ABCDEFGHIJKL'[b[1]]}.`;
  }
  function draw() {
    const live = st && st.ready(); let s;
    if (auto) { const S = auto.samples, q = autoT / auto.dt, i = Math.min(S.length - 1, Math.floor(q)), a = S[i], b = S[Math.min(S.length - 1, i + 1)], k = q - i, mx = n => a[n] + (b[n] - a[n]) * k; s = { x: mx(1), y: mx(2), h: a[3] + ((b[3] - a[3] + 540) % 360 - 180) * k, c: mx(4), w: mx(5), psi: 90, tray: 0, lift: 0, coral: a[6], algae: a[7], level: 'L4', scored: auto.events.filter(e => e.t <= autoT && e.what === 'coral'), balls: [1, 1, 1, S.some(z => z[0] <= autoT && z[7]) ? 0 : 1, 1, 1] }; s.points = (S.some(z => z[0] <= autoT && z[1] * IN < 280.25) ? 3 : 0) + 7 * s.scored.length + (auto.events.some(e => e.t <= autoT && e.what === 'net') ? 4 : 0); }
    else s = m.s;
    const left = auto ? 15 - autoT : s.left; $('dclock').textContent = left == null ? 'Practice' : `${Math.floor(Math.ceil(left) / 60)}:${String(Math.ceil(left) % 60).padStart(2, '0')}`; $('dpts').textContent = s.points; all('#dlevel b').forEach(b => b.classList.toggle('on', b.textContent === s.level)); $('dhold').textContent = s.coral && s.algae ? 'Coral and ball' : s.coral ? 'Coral' : s.algae ? 'Ball' : 'Empty';
    if (!live) return; const px = s.x * IN, py = s.y * IN, h = s.h * D; st.set({ c: s.c, th: s.w, psi: s.psi, tray: s.tray, apart: 0 }); st.place({ x: px, y: py, h, tip: 0, lift: s.lift }); st.hold(!!s.coral); st.ball(!!s.algae);
    const key = s.scored.length + '|' + s.balls.join(''); if (key !== drawn) { drawn = key; st.scored(s.scored); st.algae(s.balls); }
    const k = s.cmd, aim = k && (k.kind === 'score' ? k.b >> 1 : k.kind === 'algae' ? k.f : -1); if (k && aim >= 0) { const want = TAGS.TAGS[aim].id, see = TAGS.see(s.x, s.y, s.h)[0]; st.sight({ x: px, y: py, h, want, seen: see ? see.id : 0, used: see && see.id === want }); } else st.sight(null);
    st.zones(!s.algae || !m ? [] : [[8.25 * IN - 12, 6.18 * IN - 71, 24, 142, m.lob()], [235.7 - 16, 0, 32, 38, m.roll()]]);
    if (!auto && s.cage && (s.psi < 89 && s.tray > 80)) st.cage(s.cage.y * IN, s.lift > 0 || s.climbed ? s.psi : 0, s.lift); else st.cage(null);
    if (view === 'follow') st.follow(px + 25, py); else if (view === 'driver') st.follow(185 + (px - 185) * .35, 158.5 + (py - 158.5) * .45);
  }
  const CAM = { driver: { az: 180, el: 27, d: 400, x: 185, y: 18, z: -158.5 }, follow: { az: 180, el: 26, d: 235, x: 100, y: 28, z: -100 }, top: { az: 180, el: 84, d: 560, x: 180, y: 0, z: -158.5 } };
  function cam(ms) { all('#dcam button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === view)); if (st) st.view({ ...CAM[view] }, ms); }
  function tick(now) {
    const i = read(); lights(i); if (learn) { const n = Object.keys(i.raw).find(k => i.raw[k] && !was[k]); was = { ...i.raw }; if (n) { taught('pad', +n); was.pause = true; } return; }
    was = { ...was, ...i.raw }; const p = i.b.pause; if (p && !was.pause) { if (playing) pause(); else if (mode && !result) resume(); else start(); } was.pause = p;
    if (!m && !auto) { m = V.make({}); draw(); } if (!playing) { if (st && st.ready() && drawn === '') draw(); return; }
    const dt = last ? Math.min(.1, (now - last) / 1000) : 0; last = now; msgT -= dt;
    if (auto) { autoT += dt; if (autoT >= auto.end) afterAuto(); draw(); return; }
    acc += dt; while (acc >= .01) { m.step(.01, { ...i, b: { ...i.b } }); acc -= .01; } events(); if (msgT <= 0) tell(hint(), 0); draw(); if (m.s.left === 0) finish();
  }

  // ---- wiring it up ----
  $('padsvg').innerHTML = padArt(); drawMap();
  document.addEventListener('click', e => { const b = e.target.closest('[data-print]'); if (!b) return; const real = b.dataset.print === 'code', d = document.createElement('div'); poster(d, real); window.SHEET.print([`<header><div><h1>What every button does</h1></div><figure>${window.SHEET.qr('drive')}<figcaption>Scan to try it</figcaption></figure></header><div class="poster">${d.innerHTML}</div>`], 'wide'); }); status(null); teach(null);
  const svg = $('padsvg'), ptr = {}, local = e => { const b = svg.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 760, (e.clientY - b.top) / b.height * 480]; };
  svg.addEventListener('pointerdown', e => { const b = e.target.closest('.pb'), s = e.target.closest('.stick'); if (!b && !s) return; e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch (x) {} ptr[e.pointerId] = b ? { b: +b.dataset.i } : { s: s.dataset.s, x: +s.dataset.x, y: +s.dataset.y }; if (b) vb[b.dataset.i] = true; else move(e); });
  svg.addEventListener('touchstart', e => { if (e.target.closest('.pb,.stick')) e.preventDefault(); }, { passive: false });
  function move(e) { const p = ptr[e.pointerId]; if (!p || !p.s) return; const q = local(e), x = (q[0] - p.x) / 55, y = (q[1] - p.y) / 55, n = Math.max(1, Math.hypot(x, y)); vs[p.s] = [x / n, y / n]; }
  svg.addEventListener('pointermove', move); ['pointerup', 'pointercancel'].forEach(n => svg.addEventListener(n, e => { const p = ptr[e.pointerId]; if (!p) return; delete ptr[e.pointerId]; if (p.s) vs[p.s] = [0, 0]; else vb[p.b] = false; }));
  const mine = c => ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyJ', 'KeyL'].includes(c), here = () => !document.querySelector('[data-view=drive]').hidden;
  addEventListener('keydown', e => {
    if (!here() || e.ctrlKey || e.metaKey || e.altKey) return; if (learn) { if (e.code === 'Tab') return; e.preventDefault(); if (e.code === 'Escape' && learn !== 'pause') return teach(null); if (mine(e.code)) { $('mapsay').textContent = 'That key drives the robot. Pick another one.'; return; } return taught('key', e.code); }
    if (/^(SELECT|INPUT)$/.test(e.target.tagName) && !playing) return; const known = mine(e.code) || ACTS.some(a => bind[a[0]].key === e.code); if (!known || (!playing && e.code !== bind.pause.key) || (!playing && !mode)) return; e.preventDefault(); keys[e.code] = true;
  });
  addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; }); document.addEventListener('visibilitychange', () => { if (document.hidden && playing) pause(); });
  $('dgo').onclick = () => { if (playing) pause(); else if (mode && !result) resume(); else start(); }; $('dagain').onclick = start;
  $('dkind').onclick = e => { const b = e.target.closest('button'); if (!b) return; kind = b.dataset.k; all('#dkind button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('autobox').hidden = kind !== 'match'; pause(); mode = ''; result = false; auto = null; m = null; drawn = ''; $('dgo').textContent = 'Drive'; $('result').hidden = true; tell(kind === 'match' ? '15 seconds of auto, then 2:15 for you.' : 'Take as long as you like.', 99); };
  $('dcam').onclick = e => { const b = e.target.closest('button'); if (b) { view = b.dataset.k; cam(); b.blur(); } };
  $('padmap').onclick = e => { const b = e.target.closest('[data-a]'); if (b) teach(b.dataset.a); }; $('mapreset').onclick = () => { bind = fresh(); swap = false; store.set('map', bind); store.set('swap', false); learn = null; drawMap(); teach(null); $('mapsay').textContent = 'Back to the robot\'s own buttons.'; };
  $('swap').onchange = e => { swap = e.target.checked; store.set('swap', swap); drawMap(); };
  const full = $('dfull'); if (!document.fullscreenEnabled) full.hidden = true; full.onclick = () => { document.fullscreenElement ? document.exitFullscreen() : $('arena').requestFullscreen().catch(() => {}); full.blur(); };
  document.addEventListener('fullscreenchange', () => { full.textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen'; });
  return { enter(s) { st = s; drawn = ''; cam(0); if (!playing && m) draw(); }, leave() { if (playing) pause(); st && st.zones && st.zones([]); st && st.cage && st.cage(null); }, tick, runs(r) { runs = r; $('autopick').innerHTML = r.filter(q => !q.kind).map(q => `<option value="${q.id}">${q.label}</option>`).join('') + '<option value="">No auto</option>'; }, _: () => ({ m, auto, playing }) };
})();
