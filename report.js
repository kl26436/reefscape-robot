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
// One shot from start to finish: the robot comes together on its starting line, the field appears around it, and film.js plays the match.
// len is the scroll length in screens. to is the moment of the film where the beat ends (null while the robot is being built).
const BEATS = [
  { len: .8, sec: 1 },
  { len: 1.5, sec: 2.8, h: 'It starts as 130 made parts', t: 'Seven mechanisms, worked out in CAD down to every hole.' },
  { len: 1.4, sec: 2.6, h: 'It folds under 42 inches', t: 'Then the wrist rides 66 inches up to the top of the reef.' },
  { len: 1.3, sec: 2.6, to: 'coral+', h: 'The match starts', t: 'No driver yet. The first coral is on the top level in 1.9 seconds.' },
  { len: 1.5, sec: 2.8, to: 'teleop', h: 'It clears the ball', t: 'That opens two more branches, and the ball is worth 4 in the net.' },
  { len: 2.3, sec: 4.2, to: 'climb', h: 'Then trip after trip', t: 'The driver holds one button and the robot lines itself up. Sped up here.' },
  { len: 2, sec: 3.6, to: 'done', h: 'And it leaves the floor', t: 'Two winches lift the whole robot. 12 points, held after the power goes off.' },
  { len: .5, sec: .6 },
];
BEATS[7].h = BEATS[6].h; BEATS[7].t = BEATS[6].t;
const EDGE = BEATS.reduce((a, b) => [...a, a[a.length - 1] + b.len], [0]), LEN = EDGE[BEATS.length];
// a smooth line through points, which never overshoots them
function curve(X, Y) {
  const n = X.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
  for (let i = 0; i < n; i++) m.push(!i || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return x => { if (x <= X[0]) return Y[0]; if (x >= X[n - 1]) return Y[n - 1]; let i = 0; while (x > X[i + 1]) i++; const h = X[i + 1] - X[i], t = (x - X[i]) / h, a = t * t, b = a * t; return (2 * b - 3 * a + 1) * Y[i] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * Y[i + 1] + (b - a) * h * m[i + 1]; };
}
// the camera: place on the scroll, angle round, angle up, distance, height it looks at, how closely it follows the robot
const CAM = [[0, 202, 16, 285, 46, 1], [.8, 220, 15, 270, 44, 1], [2.1, 300, 12, 135, 23, 1], [3.1, 252, 9, 235, 50, 1], [3.7, 246, 13, 270, 46, 1], [4.6, 262, 17, 300, 40, .75], [5.6, 250, 16, 310, 44, .8], [6.7, 292, 25, 320, 34, .75], [8.2, 298, 26, 320, 34, .75], [9.3, 236, 12, 225, 34, 1], [10.8, 216, 4, 180, 30, 1]];
const camAt = [1, 2, 3, 4, 5].map(n => curve(CAM.map(c => c[0]), CAM.map(c => c[n])));
let film = null, clock = null, pos = -1, lastT = 0, drawn = '', auto = false, slow = 0, run = 0;
$('story').style.setProperty('--len', LEN * .8 + 1);   // how many screens tall the scroll is
// "Play it for me" goes by the clock, so a slow phone drops frames and still finishes on time
const PACE = 1.5, SECS = BEATS.reduce((a, b) => [...a, a[a.length - 1] + b.sec * PACE], [0]), reel = curve(SECS, EDGE), unreel = q => { let a = 0, b = SECS[BEATS.length]; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; reel(m) < q ? a = m : b = m; } return a; };
$('beats').insertAdjacentHTML('beforeend', BEATS.slice(1, 7).map((b, i) => `<div class="beat run"><h2>${b.h}</h2><p>${b.t}</p></div>`).join(''));
const beatEls = all('.beat', $('beats'));
function makeFilm() {
  film = window.FILM.make(runs.find(r => r.id === 'centre_h_algae')); const T = { ...film.mark, 'coral+': film.mark.coral + .8, done: film.end };
  const X = [EDGE[3]], Y = [0]; BEATS.forEach((b, i) => { if (b.to) { X.push(EDGE[i + 1]); Y.push(T[b.to]); } }); clock = curve(X, Y);
}
const part01 = (q, a, b) => ease(Math.max(0, Math.min(1, (q - a) / (b - a))));
function shoot(q) {   // draws the moment q, in screens of scrolling
  const f = film.at(clock(q)), up = q < EDGE[3] ? part01(q, 2.25, 3.05) - part01(q, 3.2, 3.68) : 0, x = f.x * IN, y = f.y * IN;
  st.set({ c: Math.max(f.c, 66 * up), th: up ? mix(-90, -52.8, Math.min(1, up * 1.6)) : f.w, psi: f.psi, tray: f.tray, apart: 1 - .15 * part01(q, 0, .8) - .85 * part01(q, .8, 2.15) });
  st.place({ x, y, h: f.h * Math.PI / 180, tip: 0, lift: f.lift }); st.haze(part01(q, 2.9, 3.75)); st.hold(q > 3 && f.coral); st.ball(f.algae);
  const key = f.scored.length + f.balls.join(''); if (key !== drawn) { drawn = key; st.scored(f.scored); st.algae(f.balls); }
  st.cage(f.cage && f.psi < 89 && f.tray > 80 ? f.cage.y * IN : null, f.lift > 0 ? f.psi : 0, f.lift);
  const c = camAt.map(g => g(q)), thin = innerWidth < 700, o = { az: c[0], el: c[1], d: c[2], y: c[3], x: mix(176.75, f.lx * IN, c[4]), z: -mix(158.5, f.ly * IN, c[4]) };
  if (thin && q > 3.1) { const k = .6 * part01(q, 3.1, 3.75); o.x = mix(o.x, x, k); o.z = mix(o.z, -y, k); } const pin = $('beats').offsetHeight; st.side(thin ? 0 : .15, thin ? 75 / pin : 0); st.look(o);
  if (thin && q < 3.75) {   // on a phone the robot is centered in the space the words leave free
    const title = beatEls[0], t = part01(q, EDGE[1] * .55, EDGE[1]), low = beatEls[1].offsetTop - 14; st.fit([18, mix(title.offsetTop + title.offsetHeight + 12, 18, t), innerWidth - 18, mix($('watch').offsetTop - 14, low, t)], 1 - part01(q, 3.1, 3.75));
  }
}
// The picture glides toward where the page is, so a click of the mouse wheel is a glide and not a jump.
function story(now, force) {
  const r = $('story').getBoundingClientRect(), pin = $('story').firstElementChild.offsetHeight, room = r.height - pin, dt = Math.min(400, now - lastT || 16); lastT = now;
  if (auto) { run += dt / 1000; scrollTo(0, scrollY + r.top - 60 + room * reel(run) / LEN); if (run >= SECS[BEATS.length]) playStory(false); }
  const goal = Math.max(0, Math.min(1, (60 - $('story').getBoundingClientRect().top) / room)) * LEN, was = pos;
  pos = force || calm.matches || pos < 0 ? goal : Math.abs(goal - pos) < .0006 ? goal : pos + (goal - pos) * (1 - Math.exp(-dt / 90)); if (pos === was && !force) return;
  $('meter').style.width = pos / LEN * 100 + '%'; let i = 0; while (i < BEATS.length - 1 && pos > EDGE[i + 1]) i++; i = Math.min(i, 6); beatEls.forEach((e, n) => e.classList.toggle('on', n === i && !(i === 0 && innerWidth < 700 && pos > EDGE[1] * .5)));   // on a phone the title leaves first, so the robot can rise into its place
  if (!st || !st.ready() || !film || (r.bottom < 0 && !force)) return; shoot(pos);
  if (!force && dt > 30) { if (++slow === 25) st.quality(1); } else if (slow > 0 && slow < 25) slow -= .5;   // a slow computer gets a softer picture and keeps moving
}
function playStory(go) { auto = go; if (go) run = pos >= LEN - .3 ? 0 : unreel(Math.max(0, pos)); $('watch').textContent = go ? 'Stop' : 'Play it for me'; $('watch').classList.toggle('going', go); }
$('watch').hidden = calm.matches; $('watch').onclick = () => playStory(!auto);
['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(n => addEventListener(n, e => { if (auto && !(e.target.closest && e.target.closest('#watch'))) playStory(false); }, { passive: true }));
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
const GUESS = [['Drivebase and electronics', 52, 39.8], ['Elevator', 19, 31.2], ['Climber', 13, 12.9], ['Wrist and claw', 11, 12.9], ['Cameras, wiring, fasteners', 6, 10.2], ['Funnel', 5, 6.7]];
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
function parts() { if (P) return; P = []; get('parts.json').then(r => { P = r; machines(); pickMachine('CNC router', 'W-103'); if (wantPart) R.part(wantPart); }, () => { P = null; $('machines').textContent = 'The parts did not load. Reload the page to try again.'; }); }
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
  $('partpage').innerHTML = `<h3>${p.mark}: ${p.name}</h3><p class="small">${p.sub}. Make ${p.qty || 'as needed'}${p.stock ? ` from ${esc(p.stock)}${p.size ? `, ${esc(p.size)}` : ''}` : ''}.</p><div class="partdo"><div class="dls"><button type="button" data-do="place" aria-pressed="false">Show me on the robot</button><button type="button" data-do="solo" aria-pressed="false">Show it by itself</button><button type="button" data-do="print">Print the job sheet</button>${partFiles(p)}</div><figure class="qr">${window.SHEET.qr('part-' + p.mark)}<figcaption>Open this part on a phone</figcaption></figure></div>${p.svg ? `<div class="draw">${p.svg}</div>` : ''}` +
    (p.holes.length ? `<div class="scroll"><table><thead><tr><th>Hole</th><th>Size</th><th>Drill</th><th>For</th></tr></thead><tbody>${p.holes.map((h, i) => `<tr><td>${L(i)}, ${h.n} of them</td><td>${h.dia} in</td><td>${h.drill || ''}</td><td>${h.use || ''}</td></tr>`).join('')}</tbody></table></div>` : '') +
    `<div class="cols"><div><h3>How it is made</h3><ol>${p.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div><div><h3>How we know it is right</h3><ul>${p.checks.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div></div>`;
}
on('machines', k => { pickMachine(k); inPlace(); }); on('partlist', k => { page(k); inPlace(); });

// ---------- a part on the robot, and its job sheet ----------
// The one 3D view moves down beside the part when asked, and back up to the assembly steps when those are on screen again.
let how = '';
const markNow = () => { const b = $('partlist').querySelector('[aria-pressed=true]'); return b && b.dataset.k; };
function inPlace(next = how) {
  how = next; all('[data-do]', $('partpage')).forEach(b => b.dataset.do !== 'print' && b.setAttribute('aria-pressed', b.dataset.do === how)); $('pslot').hidden = $('pbar').hidden = !how; if (!how || !st || !st.ready()) return;
  const k = markNow(), p = P.find(q => q.mark === k); stopBuild(); if ($('stage').parentNode !== $('pslot')) $('pslot').append($('stage')); st.set({ c: 0, th: -90, psi: 90, tray: 0, apart: 0 });
  const n = st.spot(q => q.k === k, { solo: how === 'solo' }); $('psay').textContent = !n ? `${k} is not in the 3D model. Its drawing is below.` : how === 'solo' ? `${k} by itself. Drag to turn it.` : `${k} is in blue, on the ${p.sub.toLowerCase()}. Drag to look around.`;
}
function backToSteps() { const s = document.querySelector('[data-slot=build]'); if ($('stage').parentNode === s) return; s.append($('stage')); inPlace(''); if (st && st.ready()) { st.unspot(); if (A) { st.build(A[set], F); show(step); } } }
if (window.IntersectionObserver) new IntersectionObserver(e => { if (view === 'build' && e[e.length - 1].isIntersecting) backToSteps(); }, { threshold: .15 }).observe(document.querySelector('[data-slot=build]'));
$('pclose').onclick = () => inPlace('');
$('partpage').addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b) return; if (b.dataset.do === 'print') return window.SHEET.print([job(P.find(q => q.mark === markNow()))]); inPlace(how === b.dataset.do ? '' : b.dataset.do); if (how) $('pslot').scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); });
$('printall').onclick = () => window.SHEET.print(P.filter(p => p.machine === mach).map(job));
function job(p) {
  const L = i => String.fromCharCode(65 + i), fact = (a, b) => b ? `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>` : '';
  return `<header><div><h1>${p.mark}: ${p.name}</h1><dl>${fact('Make', p.qty || 'As needed')}${fact('Made on', p.machine)}${fact('For', p.sub)}${fact('From', p.stock)}${fact('Size', p.size)}</dl></div><figure>${window.SHEET.qr('part-' + p.mark)}<figcaption>Scan for the 3D view and files</figcaption></figure></header>` +
    (p.svg ? `<div class="draw">${p.svg}</div>` : '') + (p.holes.length ? `<table><thead><tr><th>Hole</th><th>How many</th><th>Size</th><th>Drill</th><th>For</th></tr></thead><tbody>${p.holes.map((h, i) => `<tr><td><b>${L(i)}</b></td><td>${h.n}</td><td>${h.dia} in</td><td>${h.drill || ''}</td><td>${h.use || ''}</td></tr>`).join('')}</tbody></table>` : '') +
    `<div class="two2"><div><h2>How to make it</h2><ol>${p.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div><div><h2>Check it</h2><ul class="box">${p.checks.map(s => `<li>${esc(s)}</li>`).join('')}<li>Write ${p.mark} on the part.</li></ul><p class="sign">Made by <i></i></p><p class="sign">Checked by <i></i></p></div></div><footer>Proposed steps, worked out from the drawing. Check them with a mentor before cutting.</footer>`;
}
let wantPart = '';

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

const R = {
  part(k) { wantPart = k; if (!P || !P.length) return; const p = P.find(q => q.mark.toLowerCase() === k.toLowerCase()); wantPart = ''; if (!p) return; openPart(p.mark); setTimeout(() => $('partpage').scrollIntoView({ block: 'start' }), 60); },
  enter(v, s) {
    st = s; const was = view; view = v; if (was !== v) { stopShow(); stopBuild(); }
    if (!st) return; if (v !== 'home') st.side(0); if (st.ready() && plate) st.number(plate.url, plate.aspect);
    if (v === 'home') { drawn = ''; if (st.ready()) st.warm(); story(performance.now(), true); } else { st.haze(null); playStory(false); }
    if (v === 'build') { build(); }
  },
  open(v) { how = ''; $('pslot').hidden = $('pbar').hidden = true; if (v === 'concept') concept(); if (v === 'build') { parts(); hub(); } if (v === 'cad') { if (!$('sheets').children.length) sheets(0); } },
  runs(r, f) { runs = r; sample = f; makeFilm(); if (view === 'home') story(performance.now(), true); },
  tick(now) {
    if (view === 'home') story(now);
    if (view === 'concept' && showAt >= 0 && now > showNext) { const L = SHOW[which]; if (showAt >= L.length) stopShow(); else { setPose(L[showAt++]); showNext = now + (L[showAt - 1] === 'climb' ? 5200 : 3400); } }
    if (view === 'build' && playing && A && now > nextAt) { if (step >= A[set].steps.length - 1) stopBuild(); else { show(step + 1); nextAt = now + 2600; } }
  },
};
return R;
})();
