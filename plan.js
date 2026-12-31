/* The Game chapter's field map and match planner, and the race in the Robot type chapter.
   Field inches, blue half, x toward the red side, y up the page. Numbers come from the 2025 field drawings. */
{
const $ = i => document.getElementById(i), fmt = (x, d = 0) => x.toFixed(d);
const REEF = [176.75, 158.5], A = 32.75, ST = [33.5, 291.2], DOCK = [43.6, 277.3], IN = '#111';
// Driving: 14 ft/s² up to 9 ft/s. Picked so that the station trip comes out near the 8 s we planned on.
const ACC = 14, TOP = 9, drive = ft => ft < TOP * TOP / ACC ? 2 * Math.sqrt(ft / ACC) : ft / TOP + TOP / ACC;
const rad = d => d * Math.PI / 180, hyp = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const FACES = [0, 60, 120, 180, 240, 300].map(a => ({ a, p: [REEF[0] + 50 * Math.cos(rad(a)), REEF[1] + 50 * Math.sin(rad(a))] }));
const P = p => `${p[0].toFixed(1)},${(317 - p[1]).toFixed(1)}`, X = p => p[0], Y = p => 317 - p[1];
const hexagon = r => [30, 90, 150, 210, 270, 330].map(d => P([REEF[0] + r * Math.cos(rad(d)), REEF[1] + r * Math.sin(rad(d))])).join(' ');
const R0 = A / Math.cos(rad(30));
const branches = FACES.map(f => [-6.47, 6.47].map(o => { const c = Math.cos(rad(f.a)), s = Math.sin(rad(f.a)), r = A - 5; return `<circle cx="${(REEF[0] + r * c - o * s).toFixed(1)}" cy="${(317 - REEF[1] - r * s - o * c).toFixed(1)}" r="3.2" fill="#7a3ea3"/>`; }).join('')).join('');
const bot = (p, deg, o = '') => `<g transform="translate(${X(p).toFixed(1)} ${Y(p).toFixed(1)}) rotate(${-deg})" ${o}><rect x="-17" y="-17" width="34" height="34" rx="4" fill="var(--blue)" stroke="${IN}" stroke-width="2"/><rect x="11" y="-13" width="6" height="26" fill="#fff" stroke="${IN}" stroke-width="1.5"/></g>`;
const pipe = (p, d = 35) => `<rect x="-6" y="-2.6" width="12" height="5.2" rx="1.4" transform="translate(${X(p).toFixed(1)} ${Y(p).toFixed(1)}) rotate(${d})" fill="#fff" stroke="${IN}" stroke-width="1.4"/>`;
const lab = (x, y, s, o = '') => `<text x="${x}" y="${y}" font-size="13" font-weight="700" fill="${IN}" ${o}>${s}</text>`;
const ground = (names = true) => `<rect x="0" y="0" width="368" height="317" fill="#fff6d6" stroke="${IN}" stroke-width="2.5"/>
  <polygon points="0,0 66,0 0,50" fill="#fff" stroke="${IN}" stroke-width="2"/><polygon points="0,317 66,317 0,267" fill="#fff" stroke="${IN}" stroke-width="2"/>
  <path d="M297.5 0V317" stroke="${IN}" stroke-width="1.5" stroke-dasharray="6 5" opacity=".6"/>
  <rect x="222" y="-5" width="28" height="10" fill="${IN}"/><polygon points="${hexagon(R0)}" fill="#fff" stroke="${IN}" stroke-width="2.5"/>${branches}
  <rect x="337" y="8" width="16" height="150" fill="none" stroke="${IN}" stroke-width="1.5"/>` +
  (names ? lab(REEF[0], 163, 'REEF', 'text-anchor="middle"') + lab(236, 20, 'Processor', 'text-anchor="middle"') + lab(332, 40, 'Net', 'text-anchor="end"') + lab(291, 306, 'Start line', 'text-anchor="end"') : '');
const nearest = q => FACES.map(f => ({ ...f, d: hyp(f.p, q) })).sort((a, b) => a.d - b.d)[0];
// the robot stops with its bumper at the coral, never closer than 2 ft to where it scores (it has to back off to reach the floor)
const trip = q => { const n = nearest(q); return { n, ft: Math.max(24, n.d - (hyp(q, ST) < 6 ? 17.25 : 20)) / 12 }; };

// ---------- the map ----------
const map = $('map'); let at = [...ST], layer = 'trip', drag = false;
const PRE = { station: ST, half: [92, 246], reef: [122, 233] };
function draw() {
  const { n, ft } = trip(at), hand = $('moving').checked ? 3 : 4, one = 2 * drive(ft) + hand, base = 2 * drive(trip(ST).ft) + 4, fit = (t, d) => Math.floor((115.4 + d) / t), c = fit(one, drive(ft)), c0 = fit(base, drive(trip(ST).ft));   // the last trip does not need the drive back
  const back = Math.atan2(at[1] - n.p[1], at[0] - n.p[0]) * 180 / Math.PI;
  let s = ground();
  if (layer === 'safe') s += `<polygon points="${hexagon(46.75 / Math.cos(rad(30)))}" fill="var(--blue)" fill-opacity=".28" stroke="var(--blue)" stroke-width="3"/><rect x="322" y="0" width="46" height="158" fill="var(--blue)" fill-opacity=".28" stroke="var(--blue)" stroke-width="3"/><circle cx="36" cy="30" r="40" fill="none" stroke="#b3180c" stroke-width="4" stroke-dasharray="8 5"/><circle cx="36" cy="287" r="40" fill="none" stroke="#b3180c" stroke-width="4" stroke-dasharray="8 5"/>`;
  if (layer === 'floor') s += [86.5, 158.5, 230.5].map(y => `<circle cx="48" cy="${317 - y}" r="13" fill="#1fa390" stroke="${IN}" stroke-width="2"/>${pipe([48, y], 0)}`).join('');
  if (layer === 'trip') {
    s += `<path d="M${P(n.p)}L${P(at)}" stroke="var(--blue)" stroke-width="5" stroke-dasharray="9 6"/>` + bot(n.p, n.a + 180) + (hyp(at, ST) > 8 ? `<path d="M${P([20, 303])}L${P(at)}" stroke="${IN}" stroke-width="2.5" stroke-dasharray="3 5"/>` : '') +
      `<circle cx="${X(at)}" cy="${Y(at)}" r="17" fill="#ffc917" stroke="${IN}" stroke-width="2.5"/>${pipe(at)}`;
  }
  map.innerHTML = s;
  $('mapsay').innerHTML = layer === 'trip'
    ? `<div class="bars">${[['One way', fmt(ft, 0) + ' ft', ft / 26 * 100], ['Time for one coral', fmt(one, 1) + ' s', one / 14 * 100], ['Coral in a match', c, c / 30 * 100]].map((b, i) => `<div class="b ${i === 2 ? 'hi' : ''}"><span>${b[0]}</span><b>${b[1]}</b><div class="t"><i style="width:${Math.min(100, b[2])}%"></i>${i === 2 ? `<u style="left:${c0 / 30 * 100}%"></u>` : ''}</div>${i === 2 ? '<span class="lim">The line is the robot that drives to the station.</span>' : ''}</div>`).join('')}</div>
       <p class="verdict">${c <= c0 ? 'This is the trip we planned the whole robot around.' : `${c - c0} more coral for the same robot. That is ${(c - c0) * 3} points even on L2, the cheapest branch.`}</p>`
    : layer === 'safe' ? '<p class="verdict">Blue areas are protected. Red circles are not.</p><p>Bumping a robot that is touching its own reef or barge zone is a major foul, worth 6 (G427). A coral station has no such protection, so that is where a defender will wait. A robot that never goes there cannot be stopped there.</p>'
    : '<p class="verdict">Three coral are already on the carpet.</p><p>Each one stands on end with a ball on top. A robot that can pick up off the floor needs no human player to score four in auto. Ours cannot reach them.</p>';
  $('mapdrag').value = Math.round(100 * (1 - Math.max(0, Math.min(1, hyp(at, PRE.reef) / hyp(ST, PRE.reef)))));
}
const point = e => { const m = map.getScreenCTM().inverse(), q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); let p = [Math.max(14, Math.min(280, q.x)), Math.max(14, Math.min(303, 317 - q.y))]; const d = hyp(p, REEF); if (d < 58) p = [REEF[0] + (p[0] - REEF[0]) / d * 58, REEF[1] + (p[1] - REEF[1]) / d * 58]; return hyp(p, ST) < 24 ? [...ST] : p; };
map.addEventListener('pointerdown', e => { if (layer !== 'trip') return; const q = point(e); if (e.pointerType === 'touch' && hyp(q, at) > 40) { at = q; return draw(); } drag = true; map.setPointerCapture(e.pointerId); at = q; draw(); });
map.addEventListener('pointermove', e => { if (drag) { at = point(e); draw(); } });
['pointerup', 'pointercancel'].forEach(k => map.addEventListener(k, () => drag = false));
map.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });
$('mapdrag').oninput = () => { const k = $('mapdrag').value / 100; at = ST.map((v, i) => v + (PRE.reef[i] - v) * k); draw(); $('mapdrag').value = k * 100; };
$('moving').onchange = draw;
$('layers').onclick = e => { const b = e.target.closest('button'); if (!b) return; layer = b.dataset.l; [...$('layers').children].forEach(x => x.setAttribute('aria-pressed', x === b)); $('tripctl').hidden = layer !== 'trip'; draw(); };
draw();

// ---------- how fast is fast enough ----------
$('want').oninput = budget;
function budget() {
  const n = +$('want').value, one = 115 / n; $('o-want').textContent = n;
  const row = (name, ft) => { const d = 2 * drive(ft), h = one - d, w = Math.min(100, d / one * 100);
    return { h, s: `<div class="bud"><strong>${name}</strong><div class="budget"><span class="d" style="width:${w}%">Driving<b>${fmt(d, 1)} s</b></span>${h > 0 ? `<span class="h ${h < 2 ? 'no' : ''}" style="flex:1">Handling<b>${fmt(h, 1)} s</b></span>` : ''}</div></div>` }; };
  const a = row('From the station', trip(ST).ft), b = row('Off the floor, near the reef', trip(PRE.reef).ft);
  $('budget').innerHTML = a.s + b.s;
  const T = `One every ${fmt(one, 1)} s. `;
  $('wantsay').textContent = T + (a.h >= 4 ? 'Our first plan does this from the station.' : a.h > 2 ? `From the station, pickup and scoring have to fit in ${fmt(a.h, 1)} s. We planned on 4. ${b.h >= 4 ? 'Off the floor, there is time.' : `Off the floor there is ${fmt(b.h, 1)} s.`}` : b.h > 2 ? `From the station there is no time left to handle it. Near the reef, everything but the drive has to fit in ${fmt(b.h, 1)} s.` : 'No robot we know how to build does this alone.');
}
budget();

// ---------- the match planner ----------
const ROLE = [['top', 'Score coral'], ['clear', 'Clear balls, then score'], ['net', 'Balls to the net'], ['l1', 'Fill the trough'], ['def', 'Defend']];
const team = ['top', 'top', 'clear'];
$('robots').innerHTML = team.map((_, i) => `<div class="rb"><b>Robot ${i + 1}</b><div class="picks" role="group" aria-label="Job for robot ${i + 1}">${ROLE.map(r => `<button type="button" data-r="${i}" data-j="${r[0]}">${r[1]}</button>`).join('')}</div></div>`).join('');
$('robots').onclick = e => { const b = e.target.closest('button'); if (b) { team[b.dataset.r] = b.dataset.j; plan(); } };
$('cyc').oninput = $('coop').onchange = () => plan();
function plan() {
  const T = +$('cyc').value, n = Math.floor(115 / T), co = $('coop').checked; $('o-cyc').textContent = fmt(T, 1) + ' s';
  let off = 0, proc = 0, net = 0, pool = 0, l1 = 0;
  team.forEach(j => { if (j === 'clear') { const k = Math.min(3, n, 6 - off); off += k; proc += k; pool += n - k; } });
  team.forEach(j => { if (j === 'net') { const k = Math.min(n, 6 - off); off += k; net += k; pool += n - k; } if (j === 'top') pool += n; if (j === 'l1') l1 += n; });
  const low = Math.min(3, off), cap = [12, 2 * off, 6 + 2 * low, 99], got = [0, 0, 0, l1], pts = [5, 4, 3, 2];
  // first 5 on every level if there is enough coral to do it, then the most valuable open branches
  const want = co ? [0, 2, 3] : [0, 1, 2, 3], need = want.reduce((a, i) => a + Math.max(0, 5 - got[i]), 0), can = want.every(i => cap[i] >= 5);
  if (can && pool >= need) want.forEach(i => { const k = Math.max(0, 5 - got[i]); got[i] += k; pool -= k; });
  [0, 1, 2, 3].forEach(i => { const k = Math.min(pool, Math.max(0, cap[i] - got[i])); got[i] += k; pool -= k; });
  const levels = got.filter(g => g >= 5).length, rp = levels >= (co && proc + net * 0 >= 2 ? 3 : 4), total = got.reduce((a, g, i) => a + g * pts[i], 0) + proc * 6 + net * 4 + 16;
  [...$('robots').querySelectorAll('button')].forEach(b => b.setAttribute('aria-pressed', team[b.dataset.r] === b.dataset.j));
  $('levels2').innerHTML = ['L4', 'L3', 'L2', 'L1'].map((l, i) => `<div class="b ${got[i] >= 5 ? 'hi' : ''}"><span>${l}${i === 1 && !off ? ' <span class="small">blocked by balls</span>' : ''}</span><b>${got[i]}</b><div class="t"><i style="width:${Math.min(100, got[i] / 24 * 100)}%"></i><u style="left:${5 / 24 * 100}%"></u></div></div>`).join('') + '<span class="lim">The line is 5, what the ranking point needs on a level.</span>';
  $('plansay').innerHTML = `${total} points after auto. ` + (rp ? 'It also earns the coral ranking point.' : co && proc < 2 ? 'No coral ranking point. Cooperating needs a robot that puts 2 balls in the processor.' : !off && !co ? 'No coral ranking point, because nobody took a ball off and L3 stayed shut.' : 'No coral ranking point. There is not enough coral to put 5 on every level.');
}
plan();

// ---------- the race ----------
const race = $('race'), LANES = [['Drives to the station', trip(ST).ft, 4, ST], ['Picks up off the floor', trip([122, 246]).ft, 4, [122, 246]]];
let rt = 0, going = false, last = 0;
function lane(l, x, y) {
  const [name, ft, hand, q] = l, d = drive(ft), one = 2 * d + hand, n = Math.floor(rt / one), p = rt - n * one, f = FACES[2];
  const pick = 1.5, score = 2.5, near = hyp(q, ST) < 6 ? DOCK : [f.p[0] + (q[0] - f.p[0]) * .55, f.p[1] + (q[1] - f.p[1]) * .55], go = (a, b, u) => { u = Math.max(0, Math.min(1, u)); u = u * u * (3 - 2 * u); return a.map((v, i) => v + (b[i] - v) * u); };
  const pos = p < pick ? near : p < pick + d ? go(near, f.p, (p - pick) / d) : p < pick + d + score ? f.p : go(f.p, near, (p - pick - d - score) / d), has = p > pick * .7 && p < pick + d + score * .85;
  const count = n + (p >= pick + d + score * .85 ? 1 : 0);
  return `<g transform="translate(0 ${y})"><g transform="translate(${x} 34)"><svg width="300" height="255" viewBox="0 0 300 255" overflow="hidden">${ground(false)}${!has && p < pick ? pipe(q) : ''}${bot(pos, 128 + 180)}${has ? pipe(pos) : ''}</svg></g><text x="${x}" y="22" font-size="20" font-weight="700" fill="#111">${name}</text><text x="${x}" y="326" font-size="34" font-weight="800" fill="#111">${count}<tspan font-size="20" font-weight="600"> coral, ${fmt(one, 1)} s each</tspan></text></g>`;
}
const raceDraw = () => { const tall = innerWidth < 700; race.setAttribute('viewBox', tall ? '0 0 302 700' : '0 0 630 334'); race.innerHTML = lane(LANES[0], 0, 0) + lane(LANES[1], tall ? 0 : 330, tall ? 360 : 0); $('raceclock').textContent = `${Math.floor(rt)} of 115 seconds`; };
function raceTick(now) { if (!going || document.querySelector('[data-view=type]').hidden) { going = false; $('racego').textContent = rt >= 115 ? 'Race again' : 'Race'; return; } if (last) rt = Math.min(115, rt + (now - last) / 1000 * 6); last = now; raceDraw(); if (rt >= 115) going = false; requestAnimationFrame(raceTick); }
$('racego').onclick = () => { if (rt >= 115) rt = 0; going = !going; last = 0; $('racego').textContent = going ? 'Pause' : 'Race'; if (going) requestAnimationFrame(raceTick); };
raceDraw(); addEventListener('resize', raceDraw);
window.PLAN = { trip, drive, ST };
// on a phone each table row stacks, so every cell needs its column's name
document.querySelectorAll('.tw').forEach(t => { const h = [...t.querySelectorAll('thead th')].map(x => x.textContent); t.querySelectorAll('tbody tr').forEach(q => [...q.children].forEach((c, i) => { if (c.tagName === 'TD' && h[i]) c.dataset.l = h[i]; })); });
}
