/* The report's pages and controls. Text lives in index.html, the 3D in stage.js, numbers in the blocks below. */
{
const $ = i => document.getElementById(i), all = (s, r = document) => [...r.querySelectorAll(s)];
const fmt = (x, d = 0) => x.toFixed(d).replace('-', '−'), deg = x => fmt(x) + '°';
const CH = [['game', 'The top level is always open, so the trip sets the score'], ['type', 'One layout covers every job we ranked as a must'], ['concept', 'Coral goes in the back and out the front'], ['design', 'The layout held up. Seven details did not'],
  ['cad', 'The design is finished, and it is 1.3 lb under the limit'], ['math', 'With the elevator up, half a g is enough to tip it over'], ['build', '131 parts, and an order that cannot be shuffled'], ['code', 'It puts three coral on the top level by itself'], ['drive', 'Hold one trigger and it lines itself up. Try to beat 17 pieces'], ['pit', 'Eight steps say whether it is ready to play']];
const bar = (name, val, w, o = {}) => `<div class="b ${o.cls || ''}"><span>${name}</span><b>${val}</b><div class="t"><i style="width:${Math.max(0, Math.min(100, w))}%"></i>${o.mark ? `<u style="left:${o.mark}%"></u>` : ''}</div>${o.note ? `<span class="lim">${o.note}</span>` : ''}</div>`;
const press = (box, b) => all('button', box).forEach(x => x.setAttribute('aria-pressed', x === b));

// ---------- the 3D stage ----------
let st = null, view = 'home', robotFailed = false;
const POSES = {
  stow: { t: 'Stowed', p: { c: 0, th: -90, psi: 90, tray: 0 }, v: { az: 42, el: 14, d: 112, y: 21 } },
  station: { t: 'Station', p: { c: 1.25, th: -35, psi: 90, tray: 0 }, v: { az: 75, el: 12, d: 114, y: 22 } },
  l2: { t: 'L2', p: { c: 17.5, th: -35, psi: 90, tray: 0 }, v: { az: 58, el: 12, d: 142, y: 29 } },
  l3: { t: 'L3', p: { c: 33.3, th: -35, psi: 90, tray: 0 }, v: { az: 58, el: 10, d: 166, y: 38 } },
  l4: { t: 'L4', p: { c: 66, th: -52.8, psi: 90, tray: 0 }, v: { az: 58, el: 8, d: 218, y: 53 } },
  algae: { t: 'High algae', p: { c: 24.6, th: 46, psi: 90, tray: 0 }, v: { az: 58, el: 10, d: 162, y: 34 } },
  net: { t: 'Net', p: { c: 66, th: 75, psi: 90, tray: 0 }, v: { az: 58, el: 8, d: 248, y: 60 } },
  ready: { t: 'Ready to climb', p: { c: 1.25, th: 0, psi: -2, tray: 90 }, v: { az: 140, el: 14, d: 146, y: 20 } },
  climbed: { t: 'Climbed', p: { c: 1.25, th: 0, psi: 88, tray: 90 }, v: { az: 140, el: 14, d: 150, y: 22 } },
};
const go = (k, ms) => { if (st) { st.pose({ ...POSES[k].p, apart: 0 }, ms); st.view(POSES[k].v, ms); } };

// ---------- game: the reef ----------
let on = [1, 1, 1, 1, 1, 1], lastBall = 1;                 // faces 0, 2, 4 start with a high ball, 1, 3, 5 with a low one
const high = i => i % 2 === 0;
$('balls').innerHTML = [1, 3, 5, 0, 2, 4].map((f, n) => `<button type="button" data-f="${f}">${high(f) ? 'High' : 'Low'} ball ${n % 3 + 1}</button>`).join('');
const ballTap = f => { on[f] = on[f] ? 0 : 1; lastBall = f; reef(); };
$('balls').onclick = e => { const b = e.target.closest('button'); if (b) ballTap(+b.dataset.f); };
$('cheap').onclick = () => { on = [1, 0, 1, 0, 1, 0]; lastBall = 1; reef(); };
$('resetreef').onclick = () => { on = [1, 1, 1, 1, 1, 1]; reef(); };
function reefSide(isHigh, there) {
  const ok = 'stroke="#1846b8" fill="#fff"', no = 'stroke="#b3180c" fill="none" stroke-dasharray="4 3"', l3 = !there, l2 = !there || isHigh, y = isHigh ? 119.9 : 175.4;
  const lab = (t, yy, open) => `<text x="222" y="${yy}" font-size="13" font-weight="600" fill="${open ? 'var(--link)' : 'light-dark(#b3180c,#ff9b90)'}">${t} ${open ? 'open' : 'blocked'}</text>`;
  $('reefside').innerHTML = `<svg viewBox="70 30 240 285" role="img" aria-label="Side view of a reef face. L2 is ${l2 ? 'open' : 'blocked'}, L3 is ${l3 ? 'open' : 'blocked'}, L4 is open." style="font-family:var(--body)">
  <path d="M75 300H215" stroke="var(--ink)" stroke-width="2"/><rect x="89.5" y="276.4" width="45.5" height="17" rx="2" fill="#1846b8"/><text x="112" y="312" font-size="11" text-anchor="middle" fill="var(--soft)">bumper</text>
  <path d="M135 300V237.4h2.1l31.5 18.5v-35.7h24.2V300z" fill="#55585c"/>
  <g fill="none" stroke="#7a3ea3" stroke-width="5.8" stroke-linecap="round" stroke-linejoin="round"><path d="M179.9 220V111.7L139.1 83.1V48.5M179.9 217.1L140.6 189M179.9 161.6L140.6 133.4"/></g>
  <g stroke-width="2"><rect x="139.4" y="195.3" width="41.6" height="15.8" rx="1.5" transform="rotate(35 160.2 203.2)" ${l2 ? ok : no}/><rect x="139.4" y="139.8" width="41.6" height="15.8" rx="1.5" transform="rotate(35 160.2 147.7)" ${l3 ? ok : no}/><rect x="118.3" y="59.7" width="41.6" height="15.8" rx="1.5" transform="rotate(90 139.1 67.6)" ${ok}/></g>
  ${there ? `<circle cx="158.3" cy="${y}" r="28.4" fill="#1fa390" fill-opacity=".9"/><text x="158.3" y="${y + 4}" font-size="11" font-weight="700" text-anchor="middle" fill="#fff">Algae</text>` : ''}
  ${lab('L4', 72, true)}${lab('L3', 152, l3)}${lab('L2', 208, l2)}</svg>`;
}
function reef() {
  const l3 = 2 * on.filter(x => !x).length, l2 = 6 + 2 * [1, 3, 5].filter(f => !on[f]).length, off = on.filter(x => !x).length;
  all('button', $('balls')).forEach(b => b.setAttribute('aria-pressed', !!on[+b.dataset.f]));
  $('levels').innerHTML = [['L4', 12], ['L3', l3], ['L2', l2]].map(([n, k]) => `<div class="lv"><span>${n}</span><span class="pips">${Array.from({ length: 12 }, (_, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join('')}</span><span>${k} open</span></div>`).join('');
  $('reefsay').textContent = `${12 + l3 + l2} of 36 branches open. ` + (off === 0 ? 'Nothing can score on L3 yet.' : l3 >= 5 ? 'That is enough for 5 coral on every level.' : `L3 needs 5 for the ranking point, so ${3 - off === 1 ? 'one more ball' : 'two more balls'} must come off.`);
  reefSide(high(lastBall), !!on[lastBall]); if (st && view === 'game') st.algae(on);
}
function worth() {
  const v = +$('speed').value, h = +$('hand').value, thr = $('thrower').checked;
  $('o-speed').textContent = fmt(v, 1) + ' ft/s'; $('o-hand').textContent = fmt(h, 2) + ' s';
  const trip = d => 2 * d / v + h, J = [['Deep climb', 12, 5], ['Coral on L4', 5, trip(11.5)], ['Coral on L3', 4, trip(11.5)], ['Coral on L2', 3, trip(11.5)], ['Coral on L1', 2, trip(11.5)], ['Algae in the net', 4, trip(8)], [thr ? 'Algae in the processor, less 4' : 'Algae in the processor', thr ? 2 : 6, trip(9.5)]];
  $('worth').innerHTML = J.map(j => [...j, j[1] / j[2]]).sort((a, b) => b[3] - a[3]).map(j => bar(`${j[0]} <span class="small">${fmt(j[1])} points in ${fmt(j[2], 1)} s</span>`, fmt(j[3], 2) + ' a second', j[3] / 2.4 * 100, { cls: j[0] === 'Coral on L4' ? 'hi' : '' })).join('');
}
['speed', 'hand', 'thrower'].forEach(i => $(i).oninput = worth);

// ---------- ideas that are easy to miss (files in ideas/) ----------
const IDEAS = window.IDEAS || []; let idea = null, ideaT = 0, ideaOn = false, ideaLast = 0;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function drawIdea() { idea.draw($('ideadraw'), ideaT); $('ideat').value = ideaT / idea.seconds * 1000; }
function playIdea(v) { ideaOn = v; ideaLast = 0; $('ideaplay').textContent = v ? 'Pause' : 'Play'; if (v) requestAnimationFrame(ideaFrame); }
function ideaFrame(now) { if (!ideaOn) return; if (view !== 'game') return playIdea(false); if (ideaLast) ideaT = (ideaT + (now - ideaLast) / 1000) % idea.seconds; ideaLast = now; drawIdea(); requestAnimationFrame(ideaFrame); }
function pickIdea(i) {
  idea = IDEAS[i]; press($('ideapick'), $('ideapick').children[i]); playIdea(false); $('ideadraw').textContent = '';
  const film = !!idea.draw; $('film').classList.toggle('empty', !film); $('nofilm').hidden = film; $('ideadraw').style.display = film ? '' : 'none'; $('filmbar').hidden = !film;
  $('ideadraw').setAttribute('aria-label', `Animation: ${idea.title}`);
  $('idea').innerHTML = `<h3>${idea.title}</h3><p>${idea.text}</p><dl>${idea.call ? `<div class="call"><dt>Our call</dt><dd>${idea.call}</dd></div>` : ''}${idea.how ? `<div><dt>How it works</dt><dd>${idea.how}</dd></div>` : ''}<div><dt>Is it legal?</dt><dd>${idea.legal || 'The rule still has to be looked up.'}</dd></div>${idea.needs ? `<div><dt>What it takes</dt><dd>${idea.needs}</dd></div>` : ''}${idea.sources ? `<div><dt>Where this comes from</dt><dd>${idea.sources.map(s => `<a href="${s.url}" target="_blank" rel="noopener">${s.label}</a>`).join('<br>')}</dd></div>` : ''}</dl>`;
  if (film) { ideaT = idea.still || 0; drawIdea(); }
}
$('ideapick').innerHTML = IDEAS.map((d, i) => `<button type="button" data-i="${i}">${d.name || d.title}</button>`).join('');
$('ideapick').onclick = e => { const b = e.target.closest('button'); if (b) { pickIdea(+b.dataset.i); if (idea.draw && !calm.matches) { ideaT = 0; playIdea(true); } } };
$('ideaplay').onclick = () => playIdea(!ideaOn);
$('ideat').oninput = () => { playIdea(false); ideaT = $('ideat').value / 1000 * idea.seconds * .9999; idea.draw($('ideadraw'), ideaT); };
if (IDEAS.length) pickIdea(0); else $('ideas').parentNode.hidden = true;

// ---------- robot type ----------
// how well each type does each job: 1 yes, 0.5 partly, 0 no
const JOBS = [['Drive well, never break', 3], ['Score L4 from the station', 3], ['Climb the deep cage', 3], ['Score one coral in auto', 3], ['Pull algae off the reef', 2], ['Score L2 and L3', 2], ['Put algae in the net', 1], ['Pick coral up off the floor', 1]];
const base = '<rect x="20" y="172" width="120" height="16" rx="3" fill="#1846b8"/><circle cx="42" cy="192" r="9" fill="#111"/><circle cx="118" cy="192" r="9" fill="#111"/>';
const mast = '<path d="M92 172V34M102 172V34" stroke="#111" stroke-width="5"/><path d="M97 60V22" stroke="#111" stroke-width="4"/>', funnel = '<path d="M34 172V84M28 78L86 106" stroke="#111" stroke-width="5" fill="none"/>', wrist = '<path d="M90 22l38 22-8 14-38-22z" fill="#111"/><rect x="112" y="42" width="30" height="13" rx="2" transform="rotate(30 127 48)" fill="#fff" stroke="#111" stroke-width="2"/>', fork = '<path d="M30 172V136H8" stroke="#1846b8" stroke-width="6" fill="none"/>';
const TYPES = [
  { n: 'Elevator, claw under the wrist', s: [1, 1, 1, 1, 1, 1, 1, 0], m: 5, tag: 'What we picked', list: 'elevator, wrist, claw, funnel, climber', art: base + funnel + mast + wrist + fork + '<path d="M96 40l-4 34" stroke="#111" stroke-width="5"/><circle cx="112" cy="78" r="17" fill="#1fa390"/>' },
  { n: 'Elevator, separate algae arm', s: [1, 1, 1, 1, 1, 1, 1, 0], m: 6, tag: 'Considered', list: 'elevator, wrist, funnel, climber, second arm, claw', art: base + funnel + mast + wrist + fork + '<path d="M112 172V132L142 112" stroke="#111" stroke-width="5" fill="none"/><circle cx="160" cy="104" r="17" fill="#1fa390"/>' },
  { n: 'Elevator with a floor pickup', s: [1, 1, 1, 1, 1, 1, 1, 1], m: 6, tag: 'Waits for the throw test', list: 'elevator, wrist, claw, floor pickup, indexer, climber', art: base + mast + wrist + fork + '<path d="M96 40l-4 34" stroke="#111" stroke-width="5"/><circle cx="112" cy="78" r="17" fill="#1fa390"/><path d="M112 168L160 150L172 182" stroke="#111" stroke-width="5" fill="none"/><circle cx="160" cy="152" r="6" fill="#111"/><circle cx="172" cy="184" r="6" fill="#111"/><path d="M150 160L60 160" stroke="#1846b8" stroke-width="4" stroke-dasharray="7 5"/><rect x="58" y="146" width="30" height="13" rx="2" fill="#fff" stroke="#111" stroke-width="2"/>' },
  { n: 'Low robot, trough only', s: [1, 0, 1, 1, .5, 0, 0, 0], m: 3, tag: 'Invented for comparison', list: 'chute, algae poker, climber', art: base + fork + '<path d="M44 150V118L120 146V172" stroke="#111" stroke-width="5" fill="none"/><path d="M96 172L134 106" stroke="#111" stroke-width="5"/><rect x="62" y="108" width="34" height="13" rx="2" transform="rotate(20 79 114)" fill="#fff" stroke="#111" stroke-width="2"/>' },
];
const RANK = [['must', 3], ['should', 2], ['could', 1]], rank = JOBS.map(j => j[1]);
$('jobs').innerHTML = JOBS.map((j, i) => `<div class="jb"><span id="jl${i}">${j[0]}</span><div role="group" aria-labeledby="jl${i}">${RANK.map(r => `<button type="button" data-j="${i}" data-r="${r[1]}">${r[0]}</button>`).join('')}</div></div>`).join('');
$('jobs').onclick = e => { const b = e.target.closest('button'); if (b) { rank[b.dataset.j] = +b.dataset.r; types(); } };
$('cap').oninput = () => types();
function types() {
  const cap = +$('cap').value, sum = rank.reduce((a, b) => a + b, 0); $('o-cap').textContent = cap;
  all('button', $('jobs')).forEach(b => b.setAttribute('aria-pressed', rank[b.dataset.j] === +b.dataset.r));
  const R = TYPES.map(t => ({ ...t, v: t.s.reduce((a, x, i) => a + x * rank[i], 0) / sum * 100, ok: t.m <= cap }));
  const best = R.filter(r => r.ok).sort((a, b) => b.v - a.v || a.m - b.m)[0];
  $('types').innerHTML = R.map(r => `<div class="ty ${r.ok ? '' : 'no'}"><svg viewBox="0 0 185 205" aria-hidden="true">${r.art}</svg><h2>${r.n}</h2><p class="small">${r.tag}</p>${bar('Does the jobs', fmt(r.v) + '%', r.v, { cls: r === best ? 'hi' : '' })}<p><strong>${r.m} mechanisms:</strong> ${r.list}</p>${r.ok ? '' : `<p class="bad"><strong>More than we can build.</strong></p>`}</div>`).join('');
  $('typesay').textContent = !best ? 'None of these fit. With two mechanisms, build a great drivebase and a climber.' : best.n === TYPES[0].n ? (rank[7] > 1 ? 'Still our design, because the floor pickup needs a sixth mechanism. Can the team build six?' : 'Build the elevator with the claw under the wrist. It does as much as the two-arm robot with one less thing to break. That is what we picked.') : best.n === TYPES[2].n ? 'Build the floor pickup. Once the team can finish six mechanisms, nothing else does every job.' : `Build the low robot. It does ${fmt(best.v)}% of what we want, and a finished simple robot beats half of a complicated one.`;
}

// ---------- design changes ----------
const CHANGES = [
  ['Climber', 4, 'ready', 'A fork on the left rail. Drive sideways into the cage and rotate it.', 'A fork across the back of the robot, wound up by two ropes.', 'The left-rail fork could not do the deep climb. Checking it in CAD showed that before anything was cut.'],
  ['Funnel', 3, 'ready', 'Hinged at the back and dropped out of the way.', 'Swings up and over to the right.', 'The new climber needs the space at the back. The funnel still gives coral a 30.5° slide into the wrist.'],
  ['Elevator position', 1, 'l2', 'Further forward on the frame.', 'Moved back, to 4.5 in ahead of center.', 'The front swerve modules were in the way. Real parts take up room a sketch does not show.'],
  ['Cameras', 5, 'stow', 'Three cameras: two on the mast and one high at the back.', 'One camera, low in the nose.', 'The reef tags are only 12.1 in off the carpet, so one low camera sees them at scoring distance. That is fewer boxes, wires and pounds.', { az: 12, el: 8, d: 110, y: 16 }],
  ['Sensors', 2, 'station', 'Light beams that a coral breaks as it passes.', 'Distance sensors on the robot\'s data network.', 'No extra wires have to run up a moving elevator.'],
  ['L4 pose', 2, 'l4', 'Wrist at −50°, 87 in up.', 'Wrist at −53°, 90.5 in up.', 'Worked out again from the real travel of the elevator. It uses every inch, so it is the first pose to test on a real reef.'],
  ['Weight', null, 'stow', '106 lb, estimated.', '113.7 lb, modeled.', 'Fasteners were counted, bought parts were weighed, and stops, brackets and springs were added.'],
];
$('changes').innerHTML = CHANGES.map((c, i) => `<button type="button" data-i="${i}">${c[0]}</button>`).join('');
const MECH = [
  ['Drivebase', 0, 'stow', 'Carries everything and moves in any direction without turning first.', 'Four swerve modules in a 28 in square frame, 34.5 in over the bumpers.', 'A reef face is 37.8 in wide and the cages hang 42.9 in apart. At this size, a partner fits beside us at both.', 'The frame rails are the heaviest aluminum on the robot, and the first place to look for the 1.5 lb it is over.'],
  ['Elevator', 1, 'l4', 'Lifts the wrist from 24.5 in to 90.5 in off the floor.', 'Three stages that slide inside each other, two motors, 12 to 1.', 'The robot starts under 42 in tall and L4 is 72 in up. One drive moves all three stages: chain lifts the first, rope lifts the other two, so the wrist goes 3 in for every inch of chain.', 'Nothing pulls it down but gravity. Any extra friction shows up as a slow drop.'],
  ['Wrist', 2, 'station', 'Takes a coral in the back and pushes it out the front.', 'Rollers on a pivot made of two short axles, one each side, so nothing crosses the middle.', 'The coral is never handed from one mechanism to another. Each handoff is a place to drop it. The angle sensor is on the pivot itself, so slack in the chain does not matter.', 'L4 uses all the travel and tips the wrist 53° down. Test that pose first.'],
  ['Claw', 2, 'algae', 'Pulls balls off the reef, then feeds the processor or throws into the net.', 'Two rollers 13 in apart under the wrist, each with its own motor.', 'It reuses the elevator and the wrist. Spinning both rollers the same way throws the ball, so scoring in the net needs no extra parts.', 'It has never touched a real ball.'],
  ['Funnel', 3, 'station', 'Catches coral from the station and turns it end-on.', 'A smooth tray at 30.5°, 18 in wide at the back and 6 in at the front, with no motors.', 'A slope with no motors has nothing to stall or jam. The station drops coral at 35° from 37.4 in up, and the lip sits at 34.2 in to catch it.', 'Whether a crooked coral straightens. Build it in cardboard and drop real coral in.'],
  ['Climber', 4, 'climbed', 'Hooks the deep cage and swings the robot off the floor.', 'A fork across the back, pulled up by two ropes, held by a bought ratchet on each side.', 'When the match ends the motors switch off, so something else has to hold the robot. Each ratchet tooth takes about 400 lb.', 'The cage is held by friction alone. This is the part that most needs a real one.'],
  ['Electronics', 5, 'stow', 'Power, control and one camera.', 'Boxes on the belly pan, battery at the back, camera low in the nose.', 'Driving is on one data network and everything that moves is on another. A broken wire in the elevator cannot stop the robot driving.', 'The cable chain is tight, and may need the next size up.', { az: 25, el: 28, d: 104, y: 14 }],
];
$('mechs').innerHTML = MECH.map((c, i) => `<button type="button" data-i="${i}">${c[0]}</button>`).join('');
let cur = 0, mech = 1;
function part(i) {
  mech = i; const c = MECH[i]; press($('mechs'), $('mechs').children[i]); press($('changes'), null);
  $('change').innerHTML = `<h3>${c[3]}</h3><dl><div><dt>What we picked</dt><dd>${c[4]}</dd></div><div><dt>Why</dt><dd>${c[5]}</dd></div><div><dt>Not proven yet</dt><dd>${c[6]}</dd></div></dl>`;
  if (st && view === 'design') { go(c[2]); if (c[7]) st.view(c[7]); st.focus(c[1]); }
}
$('mechs').onclick = e => { const b = e.target.closest('button'); if (b) part(+b.dataset.i); };
function change(i) {
  mech = -1; press($('mechs'), null); cur = i; const c = CHANGES[i]; press($('changes'), $('changes').children[i]);
  $('change').innerHTML = `<dl><div><dt>On kickoff day</dt><dd>${c[3]}</dd></div><div><dt>Now</dt><dd>${c[4]}</dd></div></dl><p class="why"><strong>Why it changed.</strong> ${c[5]}</p>`;
  if (st && view === 'design') { go(c[2]); if (c[6]) st.view(c[6]); st.focus(c[1]); }
}
$('changes').onclick = e => { const b = e.target.closest('button'); if (b) change(+b.dataset.i); };
const wipe = all('input', $('wipe'))[0]; wipe.oninput = () => $('wipe').style.setProperty('--x', wipe.value + '%');

// ---------- CAD ----------
// lowest wrist angle the code allows from each carriage height, inches (highest is always 75)
const ZONES = [[0.75, -90, -90], [2, -90, 75], [7, -75, 75], [9, -60, 75], [15, -45, 75], [23, -40, 75], [99, -90, 75]];
$('poses').innerHTML = Object.entries(POSES).map(([k, p]) => `<button type="button" data-k="${k}">${p.t}</button>`).join('');
$('poses').onclick = e => { const b = e.target.closest('button'); if (b) { press($('poses'), b); go(b.dataset.k); } };
$('subs').innerHTML = ['Whole robot', 'Drivebase', 'Elevator', 'Wrist and claw', 'Funnel', 'Climber', 'Electronics', 'Bumpers'].map((s, i) => `<button type="button" data-i="${i - 1}" aria-pressed="${!i}">${s}</button>`).join('');
$('subs').onclick = e => { const b = e.target.closest('button'); if (b) { press($('subs'), b); if (st) st.focus(+b.dataset.i < 0 ? null : +b.dataset.i); } };
['c', 'th', 'psi', 'tray', 'apart'].forEach(k => $(k).oninput = () => { if (st) st.set({ [k]: +$(k).value }); if (k !== 'apart') press($('poses'), null); else if (st) st.view({ az: 42, el: 14, d: 112 + 173 * $(k).value, y: 21 + 25 * $(k).value }, 1); });
function joints(s) {
  if (view !== 'cad') return;
  $('c').value = s.c; $('th').value = s.th; $('psi').value = s.psi; $('tray').value = s.tray; $('o-psi').textContent = s.psi > 85 ? 'stowed' : s.psi < 3 ? 'ready for the cage' : deg(s.psi); $('o-tray').textContent = s.tray < 1 ? 'shut' : s.tray > 89 ? 'open' : deg(s.tray); $('apart').value = s.apart;
  $('o-c').textContent = fmt(s.c, 1) + ' in'; $('o-th').textContent = deg(s.th); $('o-apart').textContent = fmt(s.apart * 100) + '%';
  const z = ZONES.find(q => s.c < q[0]), bad = s.th < z[1] - .5 || s.th > z[2] + .5;
  $('clash').textContent = s.apart > .01 ? 'Pulled apart. Slide it back to check clearances.' : bad ? 'Too close. The code will not allow this wrist angle at this height, because the wrist could hit the robot.' : 'Clear. The wrist can sit here safely.';
  $('clash').classList.toggle('bad', bad && s.apart <= .01); const dot = $('kdot'); if (dot) { dot.setAttribute('cx', KX(s.c)); dot.setAttribute('cy', KY(s.th)); dot.setAttribute('fill', bad ? '#b3180c' : '#1846b8'); }
  const m = st && s.apart < .01 ? st.measure() : null;
  $('read').innerHTML = m ? `<span><b>${fmt(m.top, 1)} in</b>tallest point</span><span class="${m.reach > 18 ? 'bad' : ''}"><b>${fmt(m.reach, 1)} in</b>past the frame, 18 allowed</span>` : '';
}
const KX = c => 50 + c * 5, KY = th => 20 + (75 - th) * 1.4;
function keep() {
  let a = 0; const shut = ZONES.map(([top, lo, hi]) => { const x = a, w = Math.min(66, top) - a; a = top; const r = (p, q) => p > q ? `<rect x="${KX(x)}" y="${KY(p)}" width="${w * 5}" height="${KY(q) - KY(p)}" fill="#b3180c" fill-opacity=".72"/>` : ''; return r(lo, -90) + r(75, hi); }).join('');
  const P = Object.values(POSES).filter(p => p.p.psi > 80 && p.p.tray === 0);
  $('keep').innerHTML = `<rect x="50" y="20" width="330" height="231" fill="#fff"/>${shut}<rect x="50" y="20" width="330" height="231" fill="none" stroke="#111" stroke-width="2"/>` + [0, 22, 44, 66].map(c => `<text x="${KX(c)}" y="268" font-size="13" text-anchor="middle">${c}</text>`).join('') + [75, 0, -90].map(d => `<text x="44" y="${KY(d) + 4}" font-size="13" text-anchor="end">${deg(d)}</text>`).join('') +
    `<text x="215" y="288" font-size="14" font-weight="600" text-anchor="middle">Elevator height, in</text><text x="372" y="40" font-size="14" font-weight="600" text-anchor="end">Wrist angle</text>` + P.map(p => `<circle cx="${KX(p.p.c)}" cy="${KY(p.p.th)}" r="4" fill="#111"/>`).join('') + '<circle id="kdot" r="11" stroke="#fff" stroke-width="3" fill="#1846b8"/>';
  const d = $('kdot'); d.setAttribute('cx', KX(0)); d.setAttribute('cy', KY(-90));
}
let kd = false;
const kpt = e => { const q = new DOMPoint(e.clientX, e.clientY).matrixTransform($('keep').getScreenCTM().inverse()); if (st) { st.set({ c: Math.max(0, Math.min(66, (q.x - 50) / 5)), th: Math.max(-90, Math.min(75, 75 - (q.y - 20) / 1.4)), psi: 90, tray: 0, apart: 0 }); press($('poses'), null); } };
$('keep').onpointerdown = e => { kd = true; $('keep').setPointerCapture(e.pointerId); kpt(e); }; $('keep').onpointermove = e => { if (kd) kpt(e); }; $('keep').onpointerup = $('keep').onpointercancel = () => kd = false;
const W = [['Drivebase', 35.88], ['Elevator', 31.26], ['Wrist and claw', 12.93], ['Climber', 12.88], ['Funnel', 6.65], ['Fasteners', 6.18], ['Wiring', 4], ['Electronics', 3.95]];
function weight() {
  const thin = $('thin').checked, w = W.map(([n, x], i) => [n, x - (thin && !i ? 1.7 : 0)]), t = w.reduce((a, x) => a + x[1], 0);
  $('weight').innerHTML = w.map(([n, x]) => bar(n, fmt(x, 1) + ' lb', x / 40 * 100)).join('') + bar('<strong>Whole robot</strong>', fmt(t, 1) + ' lb', t / 125 * 100, { cls: t > 115 ? 'over' : 'hi', mark: 92, note: 'The line is the 115 lb limit. This bar has its own scale.' });
  $('weightsay').textContent = t > 115 ? `${fmt(t - 115, 1)} lb over. It would not pass inspection.` : `${fmt(115 - t, 1)} lb under the limit.`; $('weightsay').classList.toggle('bad', t > 115);
}
$('thin').oninput = weight;

// ---------- math ----------
const lerp = (h, a) => h <= 33 ? a[0] + (a[1] - a[0]) * h / 33 : a[1] + (a[2] - a[1]) * (h - 33) / 33;
let tipNow = 0, tipGoal = 0;
function tip() {
  const h = +$('tiph').value, g = +$('tipg').value, lim = lerp(h, [1.07, .71, .52]), over = g > lim;
  $('o-th2').textContent = fmt(h) + ' in'; $('o-tg').textContent = fmt(g, 2) + ' g';
  const G = $('gauge'); G.classList.toggle('over', over); G.children[0].style.width = g / 1.2 * 100 + '%'; G.children[1].style.left = lim / 1.2 * 100 + '%';
  $('tipsay').textContent = over ? `Over it goes. The limit at this height is ${fmt(lim, 2)} g, the blue line.` : `Stays down. The limit at this height is ${fmt(lim, 2)} g, the blue line.`; $('tipsay').classList.toggle('bad', over);
  tipGoal = over ? 62 : g / lim * 1.5; if (st && view === 'math') st.set({ c: h, th: 0, psi: 90, tray: 0, apart: 0 });
}
['tiph', 'tipg'].forEach(i => $(i).oninput = tip);
const KT = 7.09 / 366, NM = 8.851;
function elev() {
  const r = +$('ratio').value, w = +$('lift').value, sp = 6000 / r / 60 * 5.5 * 3 * .8, t = 66 / sp, a = (5.71 + 2 * 4.68 + 3 * w) * 5.5 / (2 * Math.PI) / NM / r / 2 / .85 / KT;
  $('o-ratio').textContent = fmt(r, 1) + ' to 1'; $('o-lift').textContent = fmt(w, 1) + ' lb';
  $('elev').innerHTML = bar('Time to the top at full speed', fmt(t, 2) + ' s', t / 2 * 100, { cls: t > 1 ? 'over' : '', mark: 50, note: 'We wanted it under 1 second.' }) + bar('Current each motor needs just to hold it up', fmt(a) + ' A', a / 80 * 100, { cls: a > 60 ? 'over' : '', mark: 75, note: 'Each motor is limited to 60 A.' });
  $('elevsay').textContent = a > 60 ? 'It cannot hold itself up. Gear it lower.' : t > 1 ? 'Strong, but slower than we wanted.' : a > 30 ? 'It works, but over half the current goes to holding still. Little is left for speeding up.' : 'Fast enough, with most of the current left for speeding up.'; $('elevsay').classList.toggle('bad', a > 60 || t > 1);
}
['ratio', 'lift'].forEach(i => $(i).oninput = elev);
function climb() {
  const w = +$('rw').value, g = +$('cg').value, rope = w * 14.6 / 2 / 3.5, a = rope * .5625 / NM / g / .85 / KT, all2 = 3.5 / .5625 * g, sec = 88 / (6000 / all2 * 6);
  $('o-rw').textContent = fmt(w) + ' lb'; $('o-cg').textContent = fmt(g) + ' to 1';
  $('climb').innerHTML = bar('Current in each motor while lifting', fmt(a) + ' A', a / 120 * 100, { cls: a > 60 ? 'over' : '', mark: 50, note: 'Each motor is limited to 60 A.' }) + bar('Time to lift, if there were no load', fmt(sec, 2) + ' s', sec / 1.5 * 100, { note: 'The real climb is slower. The simulated one takes about 1.6 seconds.' });
  $('climbsay').textContent = a > 60 ? 'Too heavy for this gearbox. It would stall.' : `It lifts, with each rope pulling ${fmt(rope)} lb.`; $('climbsay').classList.toggle('bad', a > 60);
}
['rw', 'cg'].forEach(i => $(i).oninput = climb);
// the mast: how far each upright leans, inches per g, from the hand math (carriage at the top)
let braces = 2;
const SWAY = [[1.1, 1.1], [1.1, .29], [.29, .29]];
function brace() {
  const g = +$('bg').value, [l, r] = SWAY[braces].map(v => v * g); $('o-bg').textContent = fmt(g, 1) + ' g';
  all('button', $('bracen')).forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === braces));
  const k = 9, up = (x, s) => `<path d="M${x} 300 Q ${x} 180 ${x + s * k} 40" fill="none" stroke="#111" stroke-width="9"/>`, dia = x => `<path d="M${x} 205L${x - 46} 300" stroke="#1846b8" stroke-width="7"/>`;
  $('mast').innerHTML = `<path d="M10 304H330" stroke="#111" stroke-width="8"/><path d="M100 40V300M230 40V300" stroke="#111" stroke-width="2" stroke-dasharray="4 6" opacity=".5"/>` + up(100, l) + up(230, r) + `<path d="M${100 + l * k} 46L${230 + r * k} 46" stroke="${braces === 1 ? '#b3180c' : '#111'}" stroke-width="16"/>` + (braces ? dia(230) : '') + (braces > 1 ? dia(100) : '');
  $('bracesay').textContent = braces === 0 ? `Strong enough, but the carriage swings ${fmt(l, 1)} in, about 3 times a second. The camera and the coral swing with it.` : braces === 1 ? `The braced side leans ${fmt(r, 1)} in and the other ${fmt(l, 1)} in. The mast twists ${fmt(1.9 * g, 1)}°, and the stages bind.` : `Both sides lean ${fmt(l, 1)} in together. A quarter of the sway, for 0.85 lb.`;
  $('bracesay').classList.toggle('bad', braces === 1);
}
$('bg').oninput = brace; $('bracen').onclick = e => { const b = e.target.closest('button'); if (b) { braces = +b.dataset.n; brace(); } };
function slide() {
  const a = +$('sa').value, m = +$('sm').value, lim = Math.tan(a * Math.PI / 180), ok = m < lim; $('o-sa').textContent = fmt(a, 1) + '°'; $('o-sm').textContent = fmt(m, 2);
  const r = a * Math.PI / 180, L = 250, x = 30, y = 60, X2 = x + L * Math.cos(r), Y2 = y + L * Math.sin(r), k = ok ? .72 : .2;
  $('traydraw').innerHTML = `<path d="M${x} ${y}L${X2} ${Y2}" stroke="#111" stroke-width="7"/><path d="M${x} ${y}V230M${X2} ${Y2}V230M10 232H320" stroke="#111" stroke-width="4"/><g transform="translate(${x + L * k * Math.cos(r)} ${y + L * k * Math.sin(r)}) rotate(${a})"><rect x="-34" y="-28" width="68" height="24" rx="5" fill="#fff" stroke="#111" stroke-width="3"/>${ok ? '<path d="M42 -16h26m-9 -8l9 8l-9 8" fill="none" stroke="#1846b8" stroke-width="5"/>' : ''}</g>`;
  $('slidesay').textContent = ok ? `It slides. This slope works for any friction below ${fmt(lim, 2)}.` : `It sticks. This slope only works for friction below ${fmt(lim, 2)}.`; $('slidesay').classList.toggle('bad', !ok);
}
['sa', 'sm'].forEach(i => $(i).oninput = slide);

// ---------- code: recorded runs ----------
let runs = [], run = null, t = 0, playing = false, lastNow = 0, shown = -1;
const IN = 39.3701;
const at2 = (x, R) => { const r = R || run, S = r.samples, q = x / r.dt, i = Math.min(S.length - 1, Math.floor(q + 1e-6)), a = S[i], b = S[Math.min(S.length - 1, i + 1)], k = Math.max(0, Math.min(1, q - i)); return a.map((v, n) => { if (r.kind !== 'climb' && (n === 6 || n === 7 || n === 10)) return v; let d = b[n] - v; if (n === 3 && r.kind !== 'climb') d = (d + 540) % 360 - 180; return v + d * k; }); };
const LINE = 297.5 - 17.25;                                 // robot center when its bumpers are clear of the starting line
const CLIMB = { STOWED: 'Stowed.', PREPARING: 'The wrist moves out of the way.', OPENING: 'The funnel swings open.', TENSIONING: 'The winch takes the load off the ratchets.', LIFTING: 'Two servos lift the ratchet pawls.', PAYING_OUT: 'The fork comes down.', DEPLOYED: 'Ready. The driver backs onto the cage.', WINDING: 'Winding up. The robot leaves the floor.', CLIMBED: 'Climbed. The ratchets hold it, even with the power off.' };
const SEEN = ['Not looking for a tag yet.', 'No tag in view.', 'That is the wrong tag.', 'Tag seen and used.', 'Tag seen, but too far from where the robot thinks it is. Not trusted yet.', 'Bad reading.'];
function show() {
  if (!run) return; const s = at2(t), kind = run.kind || 'auto', done = run.events.filter(e => e.t <= t), ev = done[done.length - 1];
  $('clock').textContent = fmt(t, 1); $('ofend').textContent = 's of ' + (run.end % 1 ? fmt(run.end, 1) : run.end); $('scrub').value = Math.round(t / run.end * 1000); $('ptsbox').hidden = kind !== 'auto';
  const ph = $('head'); if (ph) ph.setAttribute('transform', `translate(${t / run.end * $('chart').clientWidth} 0)`);
  const live = st && st.ready() && view === 'code';
  $('cambox').hidden = kind === 'climb'; if (kind === 'climb') { if (st) st.sight(null);
    $('now').textContent = CLIMB[ev.what]; if (live) st.set({ c: s[1], th: s[2], psi: s[3], tray: s[4], apart: 0 }); return;
  }
  const nextC = run.events.find(e => e.t >= t && e.branch), took = run.id === 'centre_h_algae' && !s[6] && !s[7] && ev && ev.branch && t - ev.t > .3;
  const want = kind === 'drive' ? (s[10] ? TAGS.forBranch(run.events[0].branch) : 0) : s[6] && nextC ? TAGS.forBranch(nextC.branch) : took ? TAGS.forBranch('H') : 0;
  const eye = TAGVIEW.run(s[1], s[2], s[3], want, kind === 'drive' ? s[10] : null, kind === 'drive');
  const px = s[1] * IN, py = s[2] * IN, coral = done.filter(e => e.what === 'coral'), netted = done.some(e => e.what === 'net'), had = run.samples.some(q => q[0] <= t && q[7]);
  if (kind === 'auto') {
    const left = run.samples.some(q => q[0] <= t && q[1] * IN < LINE), pts = (left ? 3 : 0) + 7 * coral.length + (netted ? 4 : 0);
    $('pts').textContent = pts;
    $('now').textContent = t >= 15 ? `Auto is over: ${coral.length === 1 ? 'one coral' : coral.length + ' coral'} on L4${netted ? ', a ball in the net' : ''} and ${pts} points.` : ev && t - ev.t < 1 ? (ev.what === 'net' ? 'Ball in the net. 4 points.' : `Coral on branch ${ev.branch}, L4. 7 points.`) : s[7] ? 'Carrying the ball to the net.' : s[6] ? (s[4] > 2 ? 'Raising the elevator while it lines up.' : 'Driving to the reef with a coral.') : px < 90 ? 'Waiting for a coral at the station.' : run.events.length > done.length ? (run.id === 'centre_h_algae' ? 'Taking the ball off the same face.' : 'Heading back for another coral.') : 'Done scoring.';
  } else $('now').textContent = ev && t - ev.t < .9 ? `Coral on branch ${ev.branch}, L4.` : run.id === 'teleop_cycle' ? (s[6] ? (s[4] > 2 ? 'The elevator is already going up.' : 'Driver holds the trigger. The robot does the rest.') : t < 3 ? 'Backing up to the station.' : 'Stowed, ready for the next trip.') : ev ? 'Scored, on the right branch.' : SEEN[s[10]];
  if (live) {
    st.set({ c: s[4], th: s[5], psi: 90, tray: 0, apart: 0 }); st.place({ x: px, y: py, h: s[3] * Math.PI / 180, tip: 0 });
    kind === 'auto' ? st.follow(130 + (px - 130) * .45, 158 + (py - 158) * .45) : st.follow(px * .6 + 60, py * .6 + 40);
    st.hold(!!s[6]); st.ball(!!s[7]); st.ghost(run.id.startsWith('vision') ? { x: s[8] * IN, y: s[9] * IN, h: s[3] * Math.PI / 180 } : null);
    st.sight({ x: px, y: py, h: s[3] * Math.PI / 180, want: want, seen: eye.seen, used: eye.used });
    const key = coral.length + (had ? 10 : 0); if (shown !== key) { shown = key; st.scored(coral); st.algae([1, 1, 1, had ? 0 : 1, 1, 1]); }
  }
}
function chart() {
  const g = $('chart'), w = g.clientWidth, h = 110; if (!run || !w) return; const X = q => q / run.end * w, up = run.kind === 'climb' ? 3 : 4, Y = c => h - 4 - c / (up === 3 ? 92 : 66) * 78;
  g.setAttribute('viewBox', `0 0 ${w} ${h}`);
  g.innerHTML = `<path d="M0 ${h}${run.samples.map(s => `L${X(s[0]).toFixed(1)} ${Y(s[up]).toFixed(1)}`).join('')}L${w} ${h}z" fill="#111"/>` + run.events.filter(e => e.branch || e.what === 'net').map(e => `<text x="${X(e.t)}" y="16" text-anchor="middle" font-size="15" font-weight="700" fill="#111">${e.branch || 'Net'}</text>`).join('') + `<g id="head"><path d="M0 0V${h}" stroke="#1846b8" stroke-width="4"/></g>`;
  $('shape').textContent = up === 3 ? 'The shape is the angle of the climber\'s fork, from upright to flat and back.' : 'The shape is the elevator\'s height. It starts up while the robot is still driving.' + (run.kind ? '' : ' That is how three coral fit in 15 seconds.'); show();
}
const setRun = () => { st.mode(run.kind === 'climb' ? 'robot' : 'run'); shown = -1; if (run.kind !== 'climb') st.path(run.samples.map(s => [s[1] * IN, s[2] * IN])); };
const play = v => { playing = v; lastNow = 0; $('playrun').textContent = v ? 'Pause' : run && t >= run.end ? 'Play again' : 'Play'; };
const ABOUT = {
  three_right_ecd: 'Our best auto. It uses the coral it starts with and two from the station.', three_left_jlk: 'The same auto from the other side of the field, so a partner can have either.',
  one_centre: 'The boring one. The auto ranking point needs every robot to leave the line, so it depends on the least reliable robot.', centre_h_algae: 'One coral, then the ball from the same face goes into the net.',
  teleop_cycle: 'One button for the station, one for the reef. The driver does no lining up.', vision_fix: 'The robot thinks it is where the pale box is, as after a hard bump. The first tag it sees puts that right.',
  vision_rejected: 'A bigger error. One reading that disagrees by over a meter could be a glint, so the code ignores it until it has said the same thing for 0.3 s.',
  climb: 'The one move that cannot be taken back in a match, so each step waits for the one before.' };
function pickRun(i) { run = runs[i]; t = 0; shown = -1; press($('runs'), $('runs').children[i]); play(false); $('runsay').textContent = ABOUT[run.id] || ''; if (st && view === 'code') { setRun(); fieldCam(); } chart(); }
const fieldCam = ms => { if (run.kind === 'climb') return st.view({ az: 140, el: 14, d: 150, y: 24 }, ms); if (run.kind) return st.view({ az: 50, el: 34, d: 300, x: 130, y: 25, z: -95 }, ms); const L = run && run.id.includes('left'); st.view({ az: L ? -52 : 52, el: 40, d: 420, x: 200, y: 25, z: L ? -200 : -115 }, ms); };
$('playrun').onclick = () => { if (!run) return; if (t >= run.end) { t = 0; shown = -1; } play(!playing); };
$('scrub').oninput = () => { play(false); t = +$('scrub').value / 1000 * run.end; show(); play(false); };
$('runs').onclick = e => { const b = e.target.closest('button'); if (b) { pickRun(+b.dataset.i); play(true); } };
const chartSize = new ResizeObserver(() => chart()); chartSize.observe($('chart'));
fetch('data/runs.json').then(r => r.json()).then(r => { runs = r; window.REPORT.runs(r, at2); window.DRIVER.runs(r); $('runs').innerHTML = runs.map((q, i) => `<button type="button" data-i="${i}">${q.label}</button>`).join(''); pickRun(0); }).catch(() => { $('now').textContent = 'The recordings did not load. Reload the page to try again.'; });
$('copy').onclick = () => navigator.clipboard.writeText($('src').textContent).then(() => $('copy').textContent = 'Copied', () => $('copy').textContent = 'Select the text to copy it');

// ---------- moving between chapters ----------
function enter() {
  if (!st) return; const slot = document.querySelector(`[data-slot="${view}"]`);
  $('stage').hidden = !slot; if (slot) slot.append($('stage'));
  $('load').hidden = view === 'game' || st.ready(); if (robotFailed) $('load').hidden = view === 'game';
  st.focus(null); st.mode(view === 'game' ? 'reef' : view === 'code' || view === 'drive' || view === 'home' ? 'run' : 'robot'); press($('subs'), $('subs').children[0]);
  if (view === 'game') { st.algae(on); st.view({ az: 118, el: 18, d: 265, x: 176.75, y: 33, z: -158.5 }, 0); }
  if (view === 'design') mech < 0 ? change(cur) : part(mech);
  if (view === 'cad') { press($('poses'), $('poses').children[0]); go('stow'); }
  if (window.REPORT) window.REPORT.enter(view, st);
  if (view === 'math') { tipNow = 0; st.view({ az: 8, el: 7, d: 290, y: 46 }); tip(); }
  if (view === 'code' && run) { setRun(); fieldCam(0); show(); }
  if (view === 'drive') window.DRIVER.enter(st); else window.DRIVER.leave();
  if (view === 'pit') window.PIT.enter(st); else window.PIT.leave();
}
function route(first) {
  const h = location.hash.slice(1), k = /^part-/.test(h) ? 'build' : h, n = CH.findIndex(c => c[0] === k); view = n < 0 ? 'home' : k; play(false);
  all('[data-view]').forEach(a => a.hidden = a.dataset.view !== view);
  all('#nav a').forEach(a => { const on = a.hash === '#' + view; on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); if (on) a.parentNode.scrollLeft = a.offsetLeft - a.parentNode.offsetLeft - 60; });
  const nx = CH[n + 1]; $('next').hidden = n < 0; $('next').innerHTML = n < 0 ? '' : nx ? `<a href="#${nx[0]}">Next<b>${nx[1]}</b></a>` : '<a href="#home">That is the whole robot<b>Back to the start</b></a>';
  window.REPORT.open(view); enter(); chart(); if (first !== true) scrollTo(0, 0); if (h !== k) window.REPORT.part(h.slice(5));
}
try {
  st = window.makeStage($('view'), {
    change: joints, algae: ballTap, pickable: () => view === 'cad',
    pick: p => $('part').textContent = p ? `${p.label} (${p.sub.toLowerCase()})` : 'Tap a part to name it.',
    tick: now => {
      window.REPORT.tick(now); if (view === 'drive') window.DRIVER.tick(now);
      if (view === 'math' && Math.abs(tipGoal - tipNow) > .05) { tipNow += (tipGoal - tipNow) * .09; st.place({ tip: tipNow }); }
      if (playing) { if (lastNow) t = Math.min(run.end, t + (now - lastNow) / 1000); lastNow = now; show(); if (t >= run.end) play(false); }
    },
  });
  let zoomKey = k => $('view').dispatchEvent(new KeyboardEvent('keydown', { key: k })); $('zin').onclick = () => zoomKey('+'); $('zout').onclick = () => zoomKey('-');
  $('stage').hidden = false;
  st.load(p => $('load').textContent = `Loading the robot, ${fmt(p)}%`).then(() => { $('load').hidden = true; enter(); })
    .catch(() => { robotFailed = true; $('load').textContent = 'The 3D robot did not load. Reload the page to try again.'; $('load').hidden = view === 'game'; });
} catch (e) { st = null; $('stage').hidden = true; all('.slot').forEach(s => { s.style.height = 'auto'; s.innerHTML = '<p><strong>This browser cannot show the 3D view.</strong> Everything else on the page still works.</p>'; }); }
reef(); worth(); types(); part(0); brace(); slide(); keep(); weight(); tip(); elev(); climb();
addEventListener('hashchange', () => { if (location.hash !== '#chapters') route(); }); route(true);
}
