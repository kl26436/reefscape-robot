/* The Pit chapter: the between-match list, the system check, practice with faults, and the dashboard warnings.
   Every item can point at parts on the 3D robot: see is matched against part names and marks in data/robot.json, pose moves the robot.
   Warnings are copied from the Alert texts in the robot code. */
window.PIT = (() => {
  'use strict';
  const $ = i => document.getElementById(i), all = (s, r = document) => [...r.querySelectorAll(s)];
  const STOW = { c: 0, th: -90, psi: 90, tray: 0, apart: 0 };
  const LISTS = [
    ['As soon as it is back', 'Pit boss', [
      ['Ask the driver what felt wrong, and write it down.', 'The driver notices things no list will.'],
      ['Turn the main breaker off, then change the battery and pull the strap tight.', 'The breaker button is on top of the right rail.', /^EL-BAT|^B-104|^EL-BRK/],
      ['If it climbed, reset the climber.', 'With the robot disabled, push the fork all the way up, latch the funnel tray, then press "Climber/Pit reset" on the dashboard. The robot stays locked in its climb pose until someone does this.', /^CL-201|^CL-202|^F-201|^F-113/],
    ]],
    ['Look and wiggle', 'Mechanical', [
      ['Spin each wheel by hand and look for worn tread and carpet strings.', 'All four should feel the same.', /^MK4i swerve/],
      ['Slide the elevator up by hand and let it down slowly.', 'It should move smoothly and land on its rubber pads. A rough spot means a bearing, a rope or a chain.', /^E-[234]0[12]|rest pad/],
      ['Look along all four elevator ropes, end to end.', 'No fuzz or cuts, and each one sits in its pulley. One broken rope drops the carriage on that side.', /^WCP-0096|^WCP-0298|^Eye bolt 1\/4-20|rope angle/],
      ['Press on both elevator chains and the wrist chain.', 'The two elevator chains should have the same slack.', /#25 (plate )?sprocket|chain clamp/],
      ['Look at the belts and the green wheels on the wrist and claw.', 'No missing teeth, no torn wheels, nothing wrapped around a shaft.', /HTD 5 mm belt|flex wheel|^Claw roller/],
      ['Tug the funnel tray. It has to stay latched.', 'If it opens in a match it stays open, and the robot cannot pick up from the station again.', /^F-113|^F-115|^F-116|^F-201/],
      ['Check that both climber ropes sit in their tracks and both pawls sit in their ratchet wheels.', 'The pawls are what hold the robot up after the power goes off.', /^WCP-0405|^CL-204|^WCP-0166/],
    ]],
    ['Tighten', 'Mechanical', [
      ['24 long screws through the frame into the swerve modules', '#10-32 x 2.50, socket head. These take every hit.', /^D-10[12]|^MK4i swerve/],
      ['8 bumper bolts', '1/4-20, down into the frame rails. A loose bumper can fail inspection.', /^BU-103/],
      ['20 screws in the ends of the shafts', '1/4-20 with a washer: 6 in the elevator, 12 in the wrist and claw, 2 in the climber. They stop a shaft from walking out.', /^Shaft end screw/],
      ['The nuts on the 4 rope eye bolts', 'Two nuts on each, locked against each other. They also set how tight the ropes are, so do not turn the bolts.', /^Eye bolt 1\/4-20/],
      ['The 2 elevator chain clamps', 'Two #10 bolts each. They join the chain to the first stage.', /^E-205/],
      ['The big wrist sprocket and the 4 clamping collars', 'Any play here shows up as a wobbly wrist.', /^W-104|^W-209|clamping collar/],
      ['The 2 camera tower screws', 'If the camera tips one degree, the robot thinks it is somewhere else.', /^CAM/],
    ]],
    ['Wires', 'Electrical', [
      ['Tug the battery plug and every wire at the power hub, one at a time.', 'Nothing should move.', /^EL-SB50|^EL-PDH|^EL-BRK/],
      ['Look at the cable chain with the elevator up and down.', 'This is the wire most likely to break. Everything on the wrist and claw goes through it.', /[Cc]able chain|^W-304|^W-212/],
      ['Wipe the camera lens and check that its cable is in.', 'The dashboard does not warn you if it falls out.', /^CAM/],
      ['Check that the radio is held down and its lights are on.', '', /^EL-RAD/],
    ]],
    ['Before it leaves the pit', 'Pit boss', [
      ['Run the system check.', 'It is the next tab.'],
      ['Bumpers are on, in the right color for this match.', '', /^BU-/],
      ['The fork is all the way up and the tray is latched.', 'No sensor measures the fork. The code counts from "all the way up" when it starts.', /^CL-20[12]|^F-201/],
      ['One coral is loaded in the wrist.', '', /^W-20[123]/],
      ['On the field: pick the auto, set the robot on its spot, then press "Set pose to auto start".', 'Check that PoseSet says true. If the auto or the alliance changes, press it again.'],
    ]],
  ];
  const STEPS = [
    ['Turn it on', 'Put the robot on blocks with all four wheels off the ground. Everyone wears safety glasses and stands back. Push the main breaker in.', 'On the Driver Station laptop, the lights for Communications, Robot Code and Joysticks all turn green.', 'Communications is red: look at the radio lights and its cable. Robot Code is red: restart the robot code. Joysticks is red: plug the controller back in.', STOW, /^EL-BRK|^EL-RAD(?!-P)|^EL-RIO(?!-P)/],
    ['Read the warnings', 'Look at the alerts on the dashboard before anything moves.', 'No alerts at all.', '"Not answering" names the exact motor or sensor. Turn the robot off, find its wire, then turn it on again.', STOW],
    ['Look through the camera', 'Open the camera picture on the laptop.', 'A live, sharp picture that moves when someone waves in front of it.', 'Check the camera cable and wipe the lens. This one never shows a warning.', STOW, /^CAM/],
    ['Enable it', 'Choose Teleoperated and an alliance color. Say "Enabling!" out loud, wait for an answer, then press Enable. Keep one finger by the Enter key, which turns the robot off.', 'The elevator settles at the bottom and stays there. Nothing else moves.', '"Elevator home switch not seen": check the magnet switch at the bottom of the mast.', STOW, /^REV-31-1462|^E-109|^Magnet with/],
    ['Wiggle the sticks', 'Push the left stick gently forward, then sideways. Then push the right stick sideways.', 'Left stick: all four wheels point the same way and roll the same way. Right stick: the wheels turn to make a circle.', 'One wheel is different: turn the robot off and check that corner\'s wires. Do not play with one bad corner.', STOW, /^MK4i/],
    ['D-pad down', 'Tap down on the D-pad, once.', 'The wrist tips up a little, the claw rollers spin for a moment, and it folds away by itself.', 'The wrist does not move: look for the "Wrist encoder not trusted" warning. The rollers do not spin: check the two claw motors.', { c: 1.25, th: 15 }, /^Claw roller|^C-10/],
    ['D-pad up', 'Check above you first. The robot is almost 9 feet tall at the top, plus the blocks. Then tap up on the D-pad, once.', 'The elevator goes all the way up without a jerk, the claw spins, and it comes all the way back down.', 'It stops partway, tilts or grinds: press Enter. Look at the ropes and chains before you try again.', { c: 66, th: 75 }, /^E-[234]0[12]|^Claw roller/],
    ['Hold RB and feed it a coral', 'Keep hands off the wheels, because they will spin: the robot is trying to drive to the station. Hold RB and slide a coral in from the back.', 'The rollers pull the coral in, then everything stops and folds away by itself. Leave the coral in for the match.', 'The rollers never stop: let go of RB and look for "Coral sensor offline". Its wire runs through the cable chain.', { c: 1.25, th: -35 }, /flex wheel|^CTRE CANrange coral|^W-202/],
  ];
  const DONT = 'Do not press right on the D-pad. In the pit the climb works at any time, and it throws the funnel open. Leave the triggers and LB alone too, because they drive the wheels.';
  const ALERTS = [
    ['Not answering: (a motor or sensor)', 'That device did not reply when the code started.', 'Turn the robot off, check that device\'s wire, turn it on again.', 'stop'],
    ['Elevator home switch not seen', 'The elevator found the bottom by bumping it, not with its switch.', 'Check the magnet and the switch at the bottom of the mast.', 'fix'],
    ['Elevator lost its position: lower it by hand, then restart the robot code', 'An elevator motor lost power for a moment.', 'Do what it says. Then find the loose power wire.', 'stop'],
    ['Wrist encoder not trusted', 'The angle sensor on the wrist is giving readings that cannot be right.', 'Check the sensor\'s wire on the left side of the wrist.', 'stop'],
    ['Coral sensor offline', 'The robot cannot tell when it has a coral.', 'Check its wire through the cable chain.', 'fix'],
    ['Algae sensor offline', 'The robot cannot tell when it has a ball.', 'Check the last wire on the claw.', 'fix'],
    ['Climb already begun: stow the fork, latch the tray, then press Climber/Pit reset', 'It climbed last match and nobody reset it.', 'Do what it says, with the robot disabled.', 'stop'],
    ['Climber does not know where its fork is: winch stopped, needs the pit reset', 'The fork was not all the way up when the code started, or a climber motor lost power.', 'Push the fork all the way up, latch the tray, press the reset.', 'stop'],
    ['Climber winch stalled', 'The winch pulled and nothing moved.', 'Look for a rope off its track or something caught in the fork.', 'stop'],
    ['Climber motor not answering', 'One of the two winch motors is not talking.', 'Check the wires at the back of the robot.', 'stop'],
    ['Fork is loaded: it will not be lowered', 'The robot is hanging on the fork, or something is pulling on it.', 'Take the weight off first.', 'fix'],
    ['No alliance: auto not run', 'The code did not know if you were red or blue.', 'In the pit, choose a color on the Driver Station.', 'fix'],
    ['Auto started without its start pose set', 'Nobody pressed "Set pose to auto start". The code set it by itself.', 'Press it next time, so a robot in the wrong spot gets noticed.', 'fix'],
  ];
  // practice: what you see, the pose, the choices (the right one first), and why
  const FAULTS = [
    ['You turn it on. The dashboard says "Not answering: Front-left steer motor".', STOW, /^MK4i.*\[FL\]/, ['Turn it off, check that corner\'s wires, turn it on again', 'Enable it and see if the wheel turns', 'Clear the alert and carry on'], 'The code only counts motors when it starts. Fix the wire, then restart to count again.'],
    ['You tap up on the D-pad. The elevator goes halfway and stops.', { c: 31, th: 40 }, /^E-[234]0[12]/, ['Press Enter, then look at the ropes and chains', 'Tap up again', 'Push it up by hand while it is on'], 'Disable first, always. Then nobody has a hand near a mechanism that might move.'],
    ['No alerts. You are about to send it to the field, and it looks like this.', { c: 0, th: -90, psi: 55 }, /^CL-20[12]/, ['Push the fork all the way up and press the pit reset', 'Send it, because there are no alerts', 'Hold right on the D-pad to put it away'], 'Nothing measures the fork, so there is no alert. The code would count from the wrong place.'],
    ['You hold RB and push a coral in. It is all the way in, but the rollers keep spinning.', { c: 1.25, th: -35 }, /^CTRE CANrange coral|^W-213/, ['Let go of RB and check the coral sensor', 'Hold RB for longer', 'Pull the coral out while it spins'], 'The robot stops when the sensor sees the coral. If it never stops, the sensor or its wire is the problem.'],
    ['You do all eight steps. Every one does what the list says, and there are no alerts.', STOW, null, ['Send it to the field', 'Take the wrist apart to be sure', 'Run the climb too'], 'That is a pass. Checking more does not make it safer, and opening the funnel means a reset.'],
    ['It just came back from a climb. You tap down on the D-pad and nothing happens.', { c: 1.25, th: 0, psi: 88, tray: 90 }, /^CL-20|^F-20/, ['Disable it, stow the fork, latch the tray, press the pit reset', 'Restart the robot code', 'Change the battery'], 'After a climb the code locks the arm in its climb pose, and it remembers that even after a restart.'],
    ['The robot looks ready, with no alerts. The camera picture is black.', STOW, /^CAM/, ['Fix it before the match. Check the cable and the lens', 'Ignore it, because there is no alert', 'Turn off the dashboard'], 'The camera is how the robot lines up on the reef. The code does not warn you when it is gone.'],
    ['You push the left stick forward. Three wheels roll one way and one rolls the other way.', STOW, /^MK4i.*\[RR\]/, ['Turn it off and get a programmer or fix that corner', 'It will sort itself out on the carpet', 'Drive slowly in the match'], 'One corner fighting the others pulls the robot off line and can burn up a motor.'],
  ];
  const mem = { get(k) { try { return JSON.parse(localStorage.getItem('pit-' + k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('pit-' + k, JSON.stringify(v)); } catch (e) {} } };
  let st = null, tab = 'between', done = new Set(mem.get('done') || []), step = 0, order = [], at = 0, right = 0, answered = false, sel = '', timer = 0;
  const total = LISTS.reduce((a, l) => a + l[2].length, 0);

  function show3d(re, pose, say) {
    $('pitshow').textContent = say || ''; if (!st || !st.ready()) return; clearTimeout(timer); const P = { ...STOW, ...pose }, tall = P.c > 25;
    if (re) st.set(STOW); const n = re ? st.spot(p => re.test(p.l), { still: !!pose && tall }) : (st.unspot(), 0);
    if (!n || tall) st.view(tall ? { az: 48, el: 8, d: 250, x: 0, y: 56, z: 0 } : { az: P.psi < 80 || P.tray ? 140 : 40, el: 15, d: 135, x: 0, y: 21, z: 0 });
    if (pose) st.pose(P, 1100);
  }
  const num = () => { $('pitcount').textContent = `${done.size} of ${total} done`; };
  function between() {
    $('pitleft').innerHTML = `<p class="pitcount" id="pitcount" role="status"></p>` + LISTS.map((l, i) => `<div class="plist"><h2>${l[0]} <small>${l[1]}</small></h2><ul>${l[2].map((t, j) => `<li><label class="ck"><input type="checkbox" data-c="${i}-${j}"${done.has(i + '-' + j) ? ' checked' : ''}><span><b>${t[0]}</b>${t[1] ? `<span>${t[1]}</span>` : ''}</span></label>${t[2] ? `<button type="button" data-see="${i}-${j}" aria-label="Show me on the robot: ${t[0]}">Show me</button>` : ''}</li>`).join('')}</ul></div>`).join(''); num();
    show3d(null, null, 'Pick "Show me" to see where something is on the robot.');
  }
  function system() {
    const s = STEPS[step]; $('pitleft').innerHTML = `<div class="pstep"><p class="pnum">Step ${step + 1} of ${STEPS.length}</p><h2>${s[0]}</h2><h3>Do this</h3><p>${s[1]}</p><h3>You should see</h3><p class="see">${s[2]}</p><h3>If you don't</h3><p>${s[3]}</p>${step >= 3 ? `<p class="dont"><strong>Careful.</strong> ${DONT}</p>` : ''}<div class="deck"><button type="button" class="go" data-n="1">${step === STEPS.length - 1 ? 'Passed. Disable it' : 'I saw that. Next'}</button>${step ? '<button type="button" data-n="-1">Back</button>' : ''}${s[4] !== STOW ? '<button type="button" data-again>Show it again</button>' : ''}</div></div>`; play();
  }
  function play() { const s = STEPS[step], moves = s[4] !== STOW; show3d(s[5] || null, moves ? s[4] : null, moves ? 'The robot here is doing what the real one should do.' : s[5] ? 'The parts in blue are the ones to watch.' : ''); if (moves && st && st.ready()) timer = setTimeout(() => { if (tab === 'system') st.pose(STOW, 1100); }, 3000); }
  function passed() { $('pitleft').innerHTML = `<div class="pstep"><h2>Ready to play</h2><p>Press Enter to disable it. Turn the main breaker off if there is a wait before the match.</p><p>Go back to "Between matches" for the last list before it leaves the pit.</p><div class="deck"><button type="button" class="go" data-first>Run it again</button></div></div>`; show3d(null, STOW); }
  function learn(restart) {
    if (restart || !order.length) { order = FAULTS.map((_, i) => i).sort(() => Math.random() - .5); at = right = 0; } answered = false;
    if (at >= order.length) { const good = right === order.length; $('pitleft').innerHTML = `<div class="pstep"><h2>${right} of ${order.length} right</h2><p>${good ? 'You are ready to run the system check. Do it once on the real robot with someone who knows it.' : 'Go through the system check once more, then try again. A pass is all of them.'}</p><div class="deck"><button type="button" class="go" data-restart>Try again</button></div></div>`; show3d(null, STOW); order = []; return; }
    const f = FAULTS[order[at]], opts = f[3].map((t, i) => [t, i]).sort(() => Math.random() - .5);
    $('pitleft').innerHTML = `<div class="pstep"><p class="pnum">Problem ${at + 1} of ${order.length}</p><h2>What do you do?</h2><p class="see">${f[0]}</p><div class="answers">${opts.map(o => `<button type="button" data-ans="${o[1]}">${o[0]}</button>`).join('')}</div><p id="why" role="status"></p><div class="deck"><button type="button" class="go" data-more hidden>Next</button></div></div>`; show3d(f[2], f[1]);
  }
  const TABS = { between, system, learn: () => learn() };
  function open(k) { tab = k; clearTimeout(timer); all('button', $('pittabs')).forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); $('pitreset').hidden = k !== 'between'; TABS[k](); }
  $('pittabs').onclick = e => { const b = e.target.closest('button'); if (b) open(b.dataset.k); };
  $('pitleft').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.see) { const [i, j] = d.see.split('-'), t = LISTS[i][2][j]; all('[data-see]').forEach(x => x.classList.toggle('on', x === b)); show3d(t[2], null, t[0]); const r = $('pitshow').getBoundingClientRect(); if (innerWidth < 1000 && (r.top < 0 || r.bottom > innerHeight)) document.querySelector('.pit3d').scrollIntoView({ block: 'nearest' }); }
    if (d.n) { step += +d.n; if (step >= STEPS.length) { step = 0; passed(); } else system(); const p = $('pitleft').firstElementChild, y = p.getBoundingClientRect().top; if (y < (innerWidth < 1000 ? innerHeight * .45 : 80)) $('pitleft').scrollIntoView({ block: 'start' }); } if ('first' in d) system(); if ('again' in d) play();
    if (d.ans) { if (answered) return; answered = true; const ok = d.ans === '0', f = FAULTS[order[at]]; if (ok) right++; all('[data-ans]').forEach(x => { x.disabled = true; x.classList.toggle('right', x.dataset.ans === '0'); x.classList.toggle('wrong', x === b && !ok); }); $('why').innerHTML = `<strong>${ok ? 'Right.' : 'Not that one.'}</strong> ${f[4]}`; const m = document.querySelector('[data-more]'); m.hidden = false; m.focus({ preventScroll: true }); }
    if ('more' in d) { at++; learn(); } if ('restart' in d) learn(true);
  };
  $('pitleft').onchange = e => { const c = e.target.dataset.c; if (!c) return; e.target.checked ? done.add(c) : done.delete(c); mem.set('done', [...done]); num(); };
  $('pitreset').onclick = () => { done.clear(); mem.set('done', []); between(); $('pitleft').scrollIntoView({ block: 'start' }); };
  $('alerts').innerHTML = `<thead><tr><th>It says</th><th>What it means</th><th>What to do</th><th>Play like this?</th></tr></thead><tbody>${ALERTS.map(a => `<tr><td><strong>${a[0]}</strong></td><td>${a[1]}</td><td>${a[2]}</td><td>${a[3] === 'stop' ? '<b class="bad">No, fix it first</b>' : 'Only if you are out of time'}</td></tr>`).join('')}</tbody>`;
  $('pitprint').onclick = () => {
    const head = t => `<header><div><h1>${t}</h1><p>Match <i class="line"></i> Pit boss <i class="line"></i></p></div><figure>${window.SHEET.qr('pit')}<figcaption>Scan to see each part on the robot</figcaption></figure></header>`;
    window.SHEET.print([head('Between matches') + '<div class="two2 even">' + LISTS.map(l => `<div><h2>${l[0]} <small>${l[1]}</small></h2><ul class="box">${l[2].map(t => `<li><b>${t[0]}</b>${l[0] === 'Tighten' || /climbed/.test(t[0]) ? ' ' + t[1] : ''}</li>`).join('')}</ul></div>`).join('') + '</div>',
      head('System check') + `<table><thead><tr><th></th><th>Do this</th><th>You should see</th><th>If you don't</th></tr></thead><tbody>${STEPS.map((s, i) => `<tr><td><b>${i + 1}</b></td><td><b>${s[0]}.</b> ${s[1]}</td><td>${s[2]}</td><td>${s[3]}</td></tr>`).join('')}</tbody></table><p class="dont"><b>Careful.</b> ${DONT}</p>`], 'pitjob');
  };
  return { enter(s) { st = s; open(tab); }, leave() { clearTimeout(timer); }, STEPS, LISTS };
})();
