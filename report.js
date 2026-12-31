/* The front-page story, the Concept and Build chapters, drawings and two extra calculators.
   app.js calls REPORT.enter(view, stage) when a chapter opens, REPORT.tick(now) each frame and REPORT.runs() once the recordings load. */
window.REPORT = (() => {
const $ = i => document.getElementById(i), all = (s, r = document) => [...r.querySelectorAll(s)], fmt = (x, d = 0) => x.toFixed(d).replace('-', '−');
const press = (box, b) => all('button', box).forEach(x => x.setAttribute('aria-pressed', x === b));
const btns = (box, list) => $(box).innerHTML = list.map(([k, t], i) => `<button type="button" data-k="${k}" aria-pressed="${!i}">${t}</button>`).join('');
const on = (box, f) => $(box).onclick = e => { const b = e.target.closest('button'); if (b) f(b.dataset.k, b); };
const bar = (n, v, w, o = {}) => `<div class="b ${o.cls || ''}"><span>${n}</span><b>${v}</b><div class="t"><i style="width:${Math.max(0, Math.min(100, w))}%"></i>${o.mark ? `<u style="left:${o.mark}%"></u>` : ''}</div>${o.note ? `<span class="lim">${o.note}</span>` : ''}</div>`;
const mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), IN = 39.3701, calm = matchMedia('(prefers-reduced-motion: reduce)');
let st = null, view = '', runs = null, sample = null;

// ---------- the team number, drawn in the team's own font ----------
let plate = null;
const plateReady = (async () => {
  const b = window.BRAND; if (!b || !b.number) return null;
  const f = `${b.style} ${b.weight} 200px ${b.head}`; try { await document.fonts.load(f, b.number); } catch (e) {}
  const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = f; c.width = Math.ceil(x.measureText(b.number).width) + 60; c.height = 210;
  x.font = f; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(b.number, 24, 112); return plate = { url: c.toDataURL(), aspect: c.width / c.height };
})();

// ---------- home: scroll to build the robot and play a match ----------
// len is the scroll length in screens. go(k) draws the moment k, from 0 to 1. cam gives the camera at both ends.
const field = (id, a, b) => k => { const r = runs.find(q => q.id === id), t = mix(a, b, k), s = sample(t, r), px = s[1] * IN, py = s[2] * IN;
  st.set({ c: s[4], th: s[5], psi: 90, tray: 0, apart: 0 }); st.place({ x: px, y: py, h: s[3] * Math.PI / 180, tip: 0 }); st.hold(!!s[6]); st.ball(!!s[7]);
  const ev = r.events.filter(e => e.t <= t && e.what === 'coral'), had = r.samples.some(q => q[0] <= t && q[7]), key = id + ev.length + had; if (key !== drawn) { drawn = key; st.scored(ev); st.algae([1, 1, 1, had ? 0 : 1, 1, 1]); } return [px, py]; };
let drawn = '', mode = '';
const robotCam = (a, b) => k => ({ x: 0, z: 0, ...Object.fromEntries(Object.keys(a).map(n => [n, mix(a[n], b[n], ease(k))])) });
const chase = (a, b) => (k, p) => { const o = Object.fromEntries(Object.keys(a).map(n => [n, mix(a[n], b[n], ease(k))])); return { az: o.az, el: o.el, d: o.d, y: o.y, x: mix(176, p[0], o.f), z: -mix(158, p[1], o.f) }; };
const BEATS = [
  { len: .9, mode: 'robot', go: k => st.set({ c: 0, th: -90, psi: 90, tray: 0, apart: 1 - ease(k) * .15 }), cam: robotCam({ az: 24, el: 16, d: 285, y: 46 }, { az: 50, el: 15, d: 270, y: 44 }) },
  { len: 1.5, mode: 'robot', h: 'It starts as 130 made parts', t: 'Seven mechanisms, worked out in CAD down to every hole. This is that model.', go: k => st.set({ c: 0, th: -90, psi: 90, tray: 0, apart: .85 * (1 - ease(k)) }), cam: robotCam({ az: 50, el: 15, d: 270, y: 44 }, { az: 150, el: 12, d: 118, y: 21 }) },
  { len: 1.1, mode: 'robot', h: 'It folds under 42 inches', t: 'Then three stages slide out of each other, and the wrist rides 66 inches up to the top level of the reef.', go: k => st.set({ c: 66 * ease(k), th: mix(-90, -52.8, ease(Math.min(1, k * 1.6))), psi: 90, tray: 0, apart: 0 }), cam: robotCam({ az: 150, el: 12, d: 118, y: 21 }, { az: 58, el: 7, d: 225, y: 52 }) },
  { len: 1.6, mode: 'run', h: 'The match starts', t: 'No driver yet. It leaves the line and puts its first coral on the top level in 1.9 seconds. That is 10 points.', go: field('centre_h_algae', 0, 2.7), cam: chase({ az: 112, el: 17, d: 330, y: 36, f: .8 }, { az: 84, el: 11, d: 235, y: 44, f: .6 }) },
  { len: 1.6, mode: 'run', h: 'It clears the ball', t: 'The claw pulls the algae off the same face, which opens two more branches. The ball goes in the net for 4.', go: field('centre_h_algae', 2.7, 7.2), cam: chase({ az: 84, el: 11, d: 235, y: 44, f: .6 }, { az: 122, el: 13, d: 320, y: 50, f: .9 }) },
  { len: 1.8, mode: 'run', h: 'Then trip after trip', t: 'Station, reef, station. The driver holds one trigger, and the robot lines itself up. One trip takes 6.2 seconds in simulation.', go: field('teleop_cycle', 0, 6.2), cam: chase({ az: 215, el: 30, d: 330, y: 26, f: .6 }, { az: 285, el: 20, d: 300, y: 36, f: .6 }) },
  { len: 1.7, mode: 'robot', h: 'And it leaves the floor', t: 'The funnel swings away, the fork drops, and two winches lift the whole robot on the deep cage. 12 points, held by steel after the power goes off.', go: k => { const c = runs.find(r => r.id === 'climb'), s = sample(k * 9.5, c), up = k * 9.5 > c.events.find(e => e.what === 'WINDING').t; st.place({ lift: up ? Math.max(0, s[3] - 25) / 63 * 5 : 0 }); st.set({ c: s[1], th: s[2], psi: s[3], tray: s[4], apart: 0 }); }, cam: robotCam({ az: 150, el: 12, d: 150, y: 24 }, { az: 214, el: 10, d: 160, y: 26 }) },
];
const LEN = BEATS.reduce((a, b) => a + b.len, 0);
$('story').style.setProperty('--len', LEN + 1);
$('beats').insertAdjacentHTML('beforeend', BEATS.slice(1).map(b => `<div class="beat ${b.mode}"><h2>${b.h}</h2><p>${b.t}</p></div>`).join(''));
const beatEls = all('.beat', $('beats')); let lastY = -1;
function story(force) {
  const r = $('story').getBoundingClientRect(), pin = $('story').firstElementChild.offsetHeight, y = Math.max(0, Math.min(1, (60 - r.top) / (r.height - pin)));
  if (y === lastY && !force) return; lastY = y; $('meter').style.width = y * 100 + '%';
  let q = y * LEN, i = 0; while (i < BEATS.length - 1 && q > BEATS[i].len) q -= BEATS[i++].len; const b = BEATS[i], k = Math.min(1, q / b.len);
  beatEls.forEach((e, n) => e.classList.toggle('on', n === i));
  if (!st || !st.ready() || !runs) return;
  if (mode !== b.mode + i) { if (force || mode.replace(/\d+$/, '') !== b.mode) st.mode(b.mode); mode = b.mode + i; drawn = ''; if (b.mode === 'robot') st.place({ x: 0, y: 0, h: 0, tip: 0 }); }
  const p = b.go(k), o = b.cam(k, p), thin = innerWidth < 700; if (thin && i < 2) o.y += 34 * (i ? 1 - ease(k) : 1); if (thin && b.mode === 'run') { o.x = mix(o.x, p[0], .6); o.z = mix(o.z, -p[1], .6); }
  st.side(thin ? 0 : .15); st.look(o);
}
$('skip').onclick = e => { e.preventDefault(); $('chapters').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); $('chapters').focus({ preventScroll: true }); };

// ---------- concept ----------
const NOTE = {
  start: ['Start', 'Everything sits inside the 28 in frame and under 42 in, with the first coral already in the wrist.'],
  station: ['Station', 'The coral leaves the chute 37.5 in up, lands in the funnel just below and slides through the elevator into the wrist.'],
  l2: ['L2', 'The wrist tips 35° down to match the branch. A high ball on this face does not block L2.'],
  l3: ['L3', 'The same wrist angle, 16 in higher. The ball on this face has to come off first.'],
  l4: ['L4', 'The wrist is 87 in up. The open end of the coral goes over the tip and the rollers push it on. The low ball underneath does not matter.'],
  algae: ['Take a ball', 'With the wrist level, the claw rollers pull the ball off the branches.'],
  processor: ['Processor', 'The robot stops about 5 in short of the wall and rolls the ball through the opening.'],
  net: ['Net', 'Full height, wrist tipped up. The claw lobs the ball over a rim about 88 in up. The robot is 106 in tall here, so it has to drive gently.'],
  climb: ['Climb', 'Drive sideways into the cage, latch on, and turn the fork 108°. The wheels end up about 4.5 in off the carpet.'],
  bstow: ['Stowed', 'The floor pickup folds up against the back of the robot, inside the frame.'],
  floor: ['Pick up', 'The rollers swing out over the bumper and pull in a coral lying on the carpet.'],
  handoff: ['Hand it over', 'The pickup swings back and passes the coral up into the wrist. This is the step that has to work every time.'],
  bl4: ['L4', 'From here it scores exactly like the funnel robot.'],
};
const PIECE = { '': ['Whole robot', ''], drive: ['Drivebase', 'Four swerve modules in a 28 in square, with the battery low on the right to balance the climber.'], elev: ['Elevator', 'The carriage moves first, then the inner stage, then the middle one. The wrist travels 65.5 in.'], coral: ['Wrist', 'Coral enters from behind and leaves from the front. Two short axles keep the middle open.'], algae: ['Claw', 'Two wide rollers under the wrist hold the ball clear of the coral.'], funnel: ['Funnel', 'Its lip sits 35.75 in up on a hinge at the back, and it drops out of the way for the climb.'], climb: ['Climber', 'A fork and latches on the left rail, turned 108° by two motors.'], vision: ['Cameras', 'The blue cones show what each camera sees.'] };
const SHOW = { A: ['start', 'l4', 'station', 'l3', 'algae', 'net', 'station', 'l2', 'climb'], B: ['bstow', 'floor', 'handoff', 'bl4'] }, POSE = { A: ['start', 'station', 'l2', 'l3', 'l4', 'algae', 'processor', 'net', 'climb'], B: SHOW.B };
const V = {}; let which = 'A', piece = '', cpose = 'start', showAt = -1, showNext = 0;
const cv = () => V[which];
async function concept() {
  if (!V[which]) {
    await plateReady; const c = $('cview'), use = c.dataset.used ? c.cloneNode() : c; use.id = c.id;
    if (c.dataset.used) { c.removeAttribute('id'); V[which === 'A' ? 'B' : 'A'].canvas = c; $('cslot').append(use); } use.dataset.used = 1;
    try { V[which] = window.KBViewer.build(use, { concept: which, numberTexture: plate && plate.url, numberAspect: plate && plate.aspect, bg: '#e3e5e7', floor: '#8f9398', onPose: (n, m) => read(m) }); V[which].canvas = use; }
    catch (e) { $('cslot').innerHTML = '<p><strong>This browser cannot show the 3D view.</strong> The pictures below show the same robot.</p>'; return; }
  }
  Object.entries(V).forEach(([k, v]) => { v.canvas.hidden = k !== which; }); posesFor(); setPose(cpose);
}
function posesFor() { if (!POSE[which].includes(cpose)) cpose = POSE[which][0]; btns('cposes', POSE[which].map(k => [k, NOTE[k][0]])); $('csubs').parentNode.classList.toggle('isB', which === 'B'); }
function read(m) { $('cread').innerHTML = `<span><b>${fmt(m.height, 1)} in</b>tallest point</span><span class="${m.reach > 18 ? 'bad' : ''}"><b>${fmt(m.reach, 1)} in</b>past the frame, 18 allowed</span>`; }
function setPose(k) { cpose = k; press($('cposes'), all('button', $('cposes')).find(b => b.dataset.k === k)); $('csay').textContent = NOTE[k][1]; if (cv()) cv().setPose(k); }
function stopShow() { showAt = -1; $('cplay').textContent = 'Play a match'; }
on('cposes', k => { stopShow(); setPose(k); });
$('cplay').onclick = () => { if (showAt >= 0) return stopShow(); showAt = 0; showNext = 0; $('cplay').textContent = 'Stop'; };
$('cwhich').onclick = e => { const b = e.target.closest('button'); if (!b || b.dataset.w === which) return; stopShow(); which = b.dataset.w; press($('cwhich'), b); piece = ''; all('#cexp,#cenv').forEach(x => x.checked = false); $('cfld').checked = true; pick(''); concept(); };
btns('csubs', Object.entries(PIECE).map(([k, v]) => [k, v[0]]));
function pick(k) { piece = k; press($('csubs'), all('button', $('csubs')).find(b => b.dataset.k === k)); $('cnote').innerHTML = which === 'B' && !k ? '<p>This is a rough study of the same robot with rollers that pick coral up off the floor. It only gets built if the throw test works.</p>' : k ? `<p>${PIECE[k][1]}</p>` : '<p>Pick a piece to fade the rest.</p>'; if (cv()) cv().setFocus(k); }
on('csubs', k => pick(k)); pick('');
$('cexp').onchange = e => cv() && cv().setExplode(e.target.checked); $('cenv').onchange = e => cv() && cv().setEnvelope(e.target.checked); $('cfld').onchange = e => cv() && cv().setField(e.target.checked);
const GUESS = [['Drivebase and electronics', 52, 41.6], ['Elevator', 19, 32.2], ['Climber', 13, 12.9], ['Wrist and claw', 11, 12.9], ['Cameras, wiring, fasteners', 6, 10.1], ['Funnel', 5, 6.9]];
$('cweight').innerHTML = GUESS.map(g => bar(g[0], g[1] + ' lb', g[1] / 55 * 100)).join('');
$('guess').innerHTML = GUESS.map(g => `<div class="two"><strong>${g[0]}</strong>${bar('Guess', g[1] + ' lb', g[1] / 55 * 100)}${bar('CAD', fmt(g[2], 1) + ' lb', g[2] / 55 * 100, { cls: 'hi' })}</div>`).join('');

// ---------- build: step-by-step assembly ----------
let A = null, F = null, set = 'robot', step = 0, playing = false, nextAt = 0, loading = null;
const SETN = { robot: 'Whole robot', drivebase: 'Drivebase', electronics: 'Electronics', elevator: 'Elevator', 'wrist-and-claw': 'Wrist and claw', funnel: 'Funnel', climber: 'Climber', bumpers: 'Bumpers' };
btns('sets', Object.entries(SETN));
const get = f => fetch('data/' + f).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
function build() {
  loading = loading || Promise.all([get('assembly.json'), get('fasteners.json')]).then(r => { [A, F] = r; });
  loading.then(() => { if (view === 'build') pickSet(set, step); }, () => { loading = null; $('bsay').innerHTML = '<p>The steps did not load. Reload the page to try again.</p>'; });
}
function pickSet(k, n = 0) { set = k; press($('sets'), all('button', $('sets')).find(b => b.dataset.k === k)); $('bstep').max = A[k].steps.length - 1; if (st && st.ready()) st.build(A[k], F); show(n); }
function show(n) {
  const S = A[set].steps, s = S[step = Math.max(0, Math.min(S.length - 1, n))]; $('bstep').value = step; $('bprev').disabled = !step; $('bnext').disabled = step === S.length - 1;
  if (st && st.ready()) st.buildStep(step, calm.matches ? 0 : 700);
  const parts = s.pl.map(p => `<li>${p.n > 1 ? p.n + ' × ' : ''}${p.name}${p.k ? ` <button type="button" class="chip" data-part="${p.k}">${p.k}</button>` : ''}</li>`).join('') + s.fk.map(f => `<li>${f[1]} × ${f[0]}</li>`).join('');
  $('bsay').innerHTML = `<p class="small">Step ${step + 1} of ${S.length}</p><h2>${s.t}</h2>${s.do.length > 1 ? '<ul>' + s.do.map(d => `<li>${d}</li>`).join('') + '</ul>' : `<p>${s.do[0]}</p>`}${s.check ? `<p class="check"><strong>Check.</strong> ${s.check}</p>` : ''}${s.warn ? `<p class="warn"><strong>Watch out.</strong> ${s.warn}</p>` : ''}${parts ? `<details><summary>What you need for this step</summary><ul>${parts}</ul></details>` : ''}`;
}
const stopBuild = () => { playing = false; $('bplay').textContent = 'Build it'; };
on('sets', k => { if (!A) return; stopBuild(); pickSet(k); });
$('bprev').onclick = () => { stopBuild(); if (A) show(step - 1); }; $('bnext').onclick = () => { stopBuild(); if (A) show(step + 1); };
$('bstep').oninput = () => { stopBuild(); if (A) show(+$('bstep').value); };
$('bplay').onclick = () => { if (!A) return; if (playing) return stopBuild(); playing = true; nextAt = 0; if (step === A[set].steps.length - 1) step = -1; $('bplay').textContent = 'Pause'; };
$('bsay').onclick = e => { const b = e.target.closest('[data-part]'); if (b) { openPart(b.dataset.part); $('partpage').scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); } };

// ---------- build: the parts ----------
let P = null, mach = '';
const count = q => q.startsWith('one left') ? 2 : parseInt(q, 10) || 1;
function parts() { if (P) return; P = []; get('parts.json').then(r => { P = r; machines(); pickMachine('CNC router', 'W-103'); }, () => { P = null; $('machines').textContent = 'The parts did not load. Reload the page to try again.'; }); }
function machines() {
  const M = {}; P.forEach(p => { const m = M[p.machine] = M[p.machine] || [0, 0]; m[0]++; m[1] += count(p.qty); }); const L = Object.entries(M).sort((a, b) => b[1][1] - a[1][1]), top = L[0][1][1];
  $('machines').innerHTML = L.map(([n, m]) => `<button type="button" data-k="${n}"><span>${n}</span><i style="width:${m[1] / top * 100}%"></i><b>${m[1]} pieces</b></button>`).join('');
}
function pickMachine(m, want) { mach = m; press($('machines'), all('button', $('machines')).find(b => b.dataset.k === m)); const L = P.filter(p => p.machine === m); $('partlist').innerHTML = L.map(p => `<button type="button" data-k="${p.mark}"><b>${p.mark}</b> ${p.name}</button>`).join(''); page((L.find(p => p.mark === want) || L[0]).mark); }
function openPart(k) { if (!P || !P.length) return; const p = P.find(q => q.mark === k); if (p) pickMachine(p.machine, k); }
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/`([^`]*)`/g, '$1');
function page(k) {
  const p = P.find(q => q.mark === k), b = all('button', $('partlist')).find(x => x.dataset.k === k); press($('partlist'), b); if (b) b.parentNode.scrollTop = b.offsetTop - b.parentNode.offsetTop - 60;
  const L = i => String.fromCharCode(65 + i);
  $('partpage').innerHTML = `<h3>${p.mark}: ${p.name}</h3><p class="small">${p.sub}. Make ${p.qty || 'as needed'}${p.stock ? ` from ${esc(p.stock)}${p.size ? `, ${esc(p.size)}` : ''}` : ''}.</p>${partFiles(p)}${p.svg ? `<div class="draw">${p.svg}</div>` : ''}` +
    (p.holes.length ? `<div class="scroll"><table><thead><tr><th>Hole</th><th>Size</th><th>Drill</th><th>For</th></tr></thead><tbody>${p.holes.map((h, i) => `<tr><td>${L(i)}, ${h.n} of them</td><td>${h.dia} in</td><td>${h.drill || ''}</td><td>${h.use || ''}</td></tr>`).join('')}</tbody></table></div>` : '') +
    `<div class="cols"><div><h3>How it is made</h3><ol>${p.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div><div><h3>How we know it is right</h3><ul>${p.checks.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div></div>`;
}
on('machines', k => pickMachine(k)); on('partlist', k => page(k));

// ---------- build: wiring ----------
let W = null, cutBus = -1, cutAt = -1;
const BUS = [
  { n: 'Drivetrain bus', d: ['CANivore', 'Gyro', 'Back left module', 'Back right module', 'Front right module', 'Front left module', 'End'], lost: q => q <= 1 ? 'The whole drivetrain goes quiet. The robot cannot drive, but the elevator still works.' : q <= 5 ? 'Every module past the break stops, so the robot limps or spins. This wire never leaves the frame, so it is the safest one on the robot.' : 'Nothing is lost at once, but the end is missing. The bus gets noisy, and messages start to drop.' },
  { n: 'Mechanism bus', d: ['roboRIO', 'Power hub', 'Climber right', 'Climber left', 'Lift right', 'Lift left', 'Wrist', 'Coral rollers', 'Coral sensor', 'Claw front', 'Claw rear', 'Algae sensor', 'End'], lost: q => q <= 1 ? 'Every mechanism goes quiet, but the robot still drives, so it can play defense and park.' : q <= 5 ? 'The lift or climber is gone, and so is everything above. The robot can still drive.' : q === 6 ? 'This is the wire in the cable chain, and the one most likely to break. The wrist and claw go quiet. The robot still drives, lifts and climbs.' : q < 12 ? 'Everything past the break goes quiet. The robot still drives, lifts and climbs.' : 'Nothing is lost at once, but the end is missing. The bus gets noisy, and messages start to drop.' }];
function bus() {
  $('bus').innerHTML = BUS.map((b, i) => `<h3>${b.n}</h3><div class="chain">${b.d.map((d, j) => `${j ? `<button type="button" class="wire${cutBus === i && cutAt === j ? ' cut' : ''}" data-b="${i}" data-j="${j}" aria-label="Wire from ${b.d[j - 1]} to ${d}"></button>` : ''}<span class="dev${cutBus === i && j >= cutAt ? ' dead' : ''}${d === 'End' ? ' end' : ''}">${d}</span>`).join('')}</div>`).join('');
  $('bussay').textContent = cutBus < 0 ? 'Everything is talking.' : BUS[cutBus].lost(cutAt); $('mend').hidden = cutBus < 0;
}
$('bus').onclick = e => { const b = e.target.closest('.wire'); if (!b) return; cutBus = +b.dataset.b; cutAt = +b.dataset.j; bus(); const n = $('bus').querySelector('.cut'); if (n) n.focus({ preventScroll: true }); };
$('mend').onclick = () => { cutBus = cutAt = -1; bus(); }; bus();
function hub() {
  if (W) return; W = {}; get('wiring.json').then(w => {
    const C = {}; w.devices.forEach(d => { if (/^\d+$/.test(d.channel)) C[d.channel] = { n: d.does, p: d.protection + ' breaker', id: d.id, dev: d.device }; });
    w.other.forEach(o => { const m = o.channel.match(/^PDH (.*)$/); if (m) m[1].replace(' (switched)', '').split(', ').forEach(c => C[c] = { n: o.load, p: o.protection, spare: /^spare/.test(o.load) }); }); W = C;
    const cell = c => `<button type="button" data-k="${c}" class="${C[c] && C[c].spare ? 'spare' : C[c] && C[c].id ? 'motor' : ''}"><b>${c}</b><span>${C[c] ? C[c].n : ''}</span></button>`;
    $('hub').innerHTML = Array.from({ length: 24 }, (_, i) => cell(i)).join(''); $('hub').querySelector('button').click();
  }, () => { W = null; $('hub').textContent = 'The channel list did not load. Reload the page to try again.'; });
}
on('hub', (k, b) => { press($('hub'), b); const c = W[k]; $('hubsay').textContent = !c || c.spare ? `Channel ${k} is spare.` : c.id ? `Channel ${k} feeds the ${/motor$/.test(c.n) ? c.n : c.n + ' motor'}, a ${c.dev}. It has a ${c.p}, and it is number ${c.id} on the bus.` : `Channel ${k} feeds the ${c.n}, with a ${c.p}.`; });

// ---------- files to download ----------
// On a normal website the links just work. Inside a claude.ai page a download has to go through claude.use('downloads'),
// which does not take .dxf, so there those open the same file on GitHub.
const CLAUDE = !!(window.claude && window.claude.use), DXF = 'https://github.com/kl26436/FRC-Playbook/blob/main/public/files/dxf/';
const dxfDir = n => /^CL-/.test(n) ? 'climber/' : /^D-/.test(n) ? 'drivebase/' : /^EL-/.test(n) ? 'electronics/' : /^F-/.test(n) ? 'funnel/' : /^(E-|W-10)/.test(n) ? 'elevator/' : 'wrist_claw/';
function fileLink(f, t) { const n = f.split('/').pop(); return CLAUDE && /\.dxf$/.test(f) ? `<a href="${DXF + dxfDir(n) + n}">${t}</a>` : `<a class="dl" href="${f}" download>${t}</a>`; }
let toastT; function toast(t) { const e = $('toast'); e.textContent = t; e.hidden = !t; clearTimeout(toastT); if (t) toastT = setTimeout(() => { e.hidden = true; }, 6000); }
const saver = CLAUDE ? window.claude.use('downloads').catch(() => null) : null;
if (CLAUDE) document.addEventListener('click', async e => {
  const a = e.target.closest('a.dl'); if (!a) return; e.preventDefault();
  const url = a.getAttribute('href'), name = url.split('/').pop(); toast(`Getting ${name}`);
  try { const d = await saver; if (!d) return toast('This view cannot save files. Open the page on claude.ai in a browser.');
    const r = await fetch(url); if (!r.ok) throw 0; const b = await r.blob(); toast(''); await d.save({ filename: name, data: b });
  } catch (x) { if (x && x.code === 'declined') toast(''); else toast(`${name} did not download. Try it again.`); }
});
document.addEventListener('click', e => { const a = e.target.closest('[data-to]'); if (a) setTimeout(() => $(a.dataset.to).scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }), 400); });
let PF = {}; get('part-files.json').then(r => { PF = r; const b = $('partlist').querySelector('[aria-pressed=true]'); if (b && P && P.length) page(b.dataset.k); }, () => {});
const partFiles = p => { const L = PF[p.mark] || []; return L.length ? `<p class="dls">${L.map(f => fileLink(f, /dxf$/.test(f) ? 'Flat pattern' + (/-([LR])_/.test(f) ? (/-L_/.test(f) ? ', left' : ', right') : '') + ', DXF' : 'Print file, STL in mm')).join('')}</p>` : ''; };

// ---------- drawings ----------
const SHEETS = [['Layout', 'layout', ['Robot layout', 'Weight, balance and code rules']], ['Drivebase', 'drivebase', ['Frame', 'Drilling and belly pan', 'Holes for other mechanisms']], ['Elevator', 'elevator', ['Assembly', 'Tube drilling', 'Wrist pivot joint', 'Swerve fit check', 'Hardware and rope rigging', 'Finishing details']], ['Wrist and claw', 'wrist-claw', ['Assembly', 'Stow, pickup and coral poses', 'Algae: reef, net, processor', 'Side plate and pivot', 'Claw plate and parts', 'Sensors and wiring']], ['Funnel', 'funnel', ['Assembly', 'Hinge and latch', 'Parts']], ['Climber', 'climber', ['How it climbs', 'Assembly and parts', 'Plates', 'Release, stops and spring', 'Fasteners and small parts']], ['Electronics', 'electronics', ['Layout', 'CAN, power and ports']], ['Bumpers', 'bumpers', ['Bumpers']]];
btns('sheetpick', SHEETS.map((s, i) => [i, s[0]]));
function sheets(i) { const s = SHEETS[i]; $('sheets').innerHTML = s[2].map((t, n) => `<button type="button" data-src="img/sheets/${s[1]}-${n + 1}.jpg" data-t="${s[0]}: ${t}"><img src="img/sheets/${s[1]}-${n + 1}.jpg" alt="" loading="lazy" width="1700" height="1100"><span>${t}</span></button>`).join(''); }
on('sheetpick', (k, b) => { press($('sheetpick'), b); sheets(+k); });
$('sheets').onclick = e => { const b = e.target.closest('button'); if (!b) return; $('sheetname').textContent = b.dataset.t; $('sheetimg').src = b.dataset.src; $('sheetimg').alt = 'Drawing. ' + b.dataset.t; $('sheet').showModal(); };
$('sheetclose').onclick = () => $('sheet').close(); $('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').close(); };

// ---------- math: stopping and the ratchet ----------
const tipG = h => h <= 33 ? mix(1.07, .71, h / 33) : mix(.71, .52, (h - 33) / 33), stopIn = (v, h) => (v * 12) ** 2 / (2 * .8 * tipG(h) * 386.1);
function stopping() {
  const v = +$('sv').value, h = +$('sh').value, a = stopIn(v, 0), b = stopIn(v, h), X = i => 150 + i * 3.1; $('o-sv').textContent = fmt(v, 1) + ' ft/s'; $('o-sh').textContent = fmt(h) + ' in';
  const row = (y, n, d, c) => `<text x="0" y="${y + 27}" font-size="19" font-weight="600">${n}</text><rect x="${X(0)}" y="${y}" width="${Math.min(X(d), 560) - X(0)}" height="42" fill="${c}" rx="4"/><text x="${X(d) - X(0) < 80 ? X(d) + 8 : X(0) + 10}" y="${y + 28}" font-size="20" font-weight="700" fill="${X(d) - X(0) < 80 ? '#111' : '#fff'}">${fmt(d)} in</text>`;
  $('stopdraw').innerHTML = row(12, 'Elevator down', a, '#111') + row(72, `At ${fmt(h)} in`, b, '#1846b8') + `<path d="M${X(48)} 0V140" stroke="#111" stroke-width="3" stroke-dasharray="6 5"/><text x="${X(48)}" y="164" font-size="17" text-anchor="middle">48 in, where the code starts to raise it</text>`;
  $('stopsay').textContent = b > 48 ? `Too fast to be this tall. It needs ${fmt(b)} in, and the elevator only starts up 48 in out.` : `It stops in ${fmt(b)} in, inside the 48 in it has left when the elevator starts up.`; $('stopsay').classList.toggle('bad', b > 48);
}
['sv', 'sh'].forEach(i => $(i).oninput = stopping); stopping();
function tooth() {
  const w = +$('tw').value, r = +$('tr').value, rope = w * 14.6 / 2 / r, push = rope * .563 / .43, flat = push / (.354 * 60000); $('o-tw').textContent = fmt(w) + ' lb'; $('o-tr').textContent = fmt(r, 2) + ' in';
  $('tooth').innerHTML = bar('Pull in each rope', fmt(rope) + ' lb', rope / 8) + bar('Push on one tooth', fmt(push) + ' lb', push / 8, { cls: 'hi' }) + bar('How far the steel squashes', fmt(flat, 3) + ' in', flat / .11 * 100, { note: 'The end of this bar is the depth of a whole tooth, 0.11 in.' });
  $('toothsay').textContent = `One tooth holds ${fmt(push)} lb, about ${fmt(push / w, 1)} times the weight of the robot. A bigger radius on the fork makes that easier, and makes the climb slower.`;
}
['tw', 'tr'].forEach(i => $(i).oninput = tooth); tooth();

return {
  enter(v, s) {
    st = s; const was = view; view = v; if (was !== v) { stopShow(); stopBuild(); }
    if (!st) return; if (v !== 'home') st.side(0); if (st.ready() && plate) st.number(plate.url, plate.aspect);
    if (v === 'home') { mode = ''; story(true); }
    if (v === 'build') { build(); }
  },
  open(v) { if (v === 'concept') concept(); if (v === 'build') { parts(); hub(); } if (v === 'cad') { if (!$('sheets').children.length) sheets(0); } },
  runs(r, f) { runs = r; sample = f; if (view === 'home') story(true); },
  tick(now) {
    if (view === 'home') story();
    if (view === 'concept' && showAt >= 0 && now > showNext) { const L = SHOW[which]; if (showAt >= L.length) stopShow(); else { setPose(L[showAt++]); showNext = now + (L[showAt - 1] === 'climb' ? 5200 : 3400); } }
    if (view === 'build' && playing && A && now > nextAt) { if (step >= A[set].steps.length - 1) stopBuild(); else { show(step + 1); nextAt = now + 2600; } }
  },
};
})();
