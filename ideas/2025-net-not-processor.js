(function () {
  const K = window.IDEA_KIT, F = window.IDEA_FIELD, { C } = K;
  F.push({
    id: '2025-net-not-processor', name: 'Net, not processor', title: 'The 6 point ball can be worth less than the 4 point one',
    call: 'Two in the processor if both alliances agree to cooperate. The rest go in the net.',
    text: 'A ball in our processor pays 6, then rolls out to the other alliance\'s human player. If that person lands the throw in their own net, they get 4 back.',
    how: 'Watch the other alliance\'s thrower in earlier matches. If they make more than half their throws, our net is the better place. At exactly half, 6 minus 2 on average is the same 4.',
    legal: 'Yes, both ways. Section 6.5.1 scores the ball for the processor\'s alliance, and human players may throw balls once auto is over (G404).',
    needs: 'A robot that can reach the net, about 7.4 ft up. Ours was designed to. That is why the claw sits on the elevator and not on an arm of its own.',
    seconds: 9, still: 7.6,
    draw(svg, t) {
      const pane = (x, title, us, them) => K.text(x, 32, title, { size: 24, weight: 700 }) + K.text(x, 322, `Us +${us}`, { size: 26, weight: 800, fill: C.us }) + K.text(x + 120, 322, `Them +${them}`, { size: 26, weight: 800, fill: C.bad });
      const net = (x, c) => `<path d="M${x} 84h84l-22 40h-40z" fill="none" stroke="${C.on}" stroke-width="4"/><path d="M${x + 8} 96h68M${x + 15} 110h54" stroke="${C.on}" stroke-width="1.5"/><path d="M${x + 42} 124V270" stroke="${c}" stroke-width="7"/>`;
      const a = K.track(t, [[0, 60, 226], [1, 60, 226], [2.2, 150, 232], [3.2, 212, 248], [4, 212, 214], [4.6, 236, 118], [5.4, 268, 78], [6, 268, 100]]);
      const b = K.track(t, [[0, 390, 226], [1, 390, 226], [1.8, 440, 80], [2.6, 498, 56], [3.2, 522, 100]]);
      const floor = x => `<path d="M${x} 272h270" stroke="${C.on}" stroke-width="4"/>`;
      const bot = (x, up) => `<rect x="${x}" y="246" width="54" height="20" rx="4" fill="${C.us}" stroke="${C.on}" stroke-width="2"/><path d="M${x + 24} 246V${up}" stroke="${C.on}" stroke-width="6"/>`;
      svg.innerHTML = F.bg + pane(26, 'Processor', t > 2.6 ? 6 : 0, t > 5.8 ? 4 : 0) + pane(356, 'Net', t > 3.1 ? 4 : 0, 0) + `<path d="M322 20V340" stroke="${C.on}" stroke-width="2"/>` +
        floor(26) + bot(30, 218) + `<rect x="128" y="212" width="46" height="60" fill="${C.us}" stroke="${C.on}" stroke-width="3"/>` + net(226, C.bad) + K.person(212, 250, -90) + F.algae(a[0], a[1], 14) +
        floor(356) + bot(364, t > .8 ? 120 : 200) + net(480, C.us) + F.algae(b[0], b[1], 14);
    },
  });
})();
