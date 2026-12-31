(function () {
  const K = window.IDEA_KIT, F = window.IDEA_FIELD, { C } = K;
  const KEY = [[0, 227, 158], [.6, 227, 158], [3.2, 452, 285], [3.8, 452, 285], [6.4, 227, 158], [7, 227, 158], [9.6, 452, 285], [10.2, 452, 285], [12, 330, 220]];
  F.push({
    id: '2025-force-coop', name: 'Cooperate for them', title: 'Score two balls in the other alliance\'s processor',
    call: 'Only when the ranking point matters more than the score, and only after our own two are in.',
    text: 'With 2 balls in each processor, the coral ranking point needs 5 coral on three levels instead of four. If the other alliance forgets or refuses, our robot can score their two as well.',
    how: 'Send the robot that has run out of open branches. Each trip is about 22 ft each way. The balls come out to our human player, who gets two throws at our net.',
    legal: 'We found no rule against it. The points go to the alliance that owns the processor, so ask in the official Q&A before relying on it. That is 12 points for them, and up to 8 back for us.',
    needs: 'A robot that scores in a processor, and a drive team that has practiced it.',
    seconds: 13, still: 9,
    draw(svg, t) {
      const [x, y] = K.track(t, KEY), n = (t > 3.5) + (t > 9.9), has = (t > .3 && t < 3.5) || (t > 6.7 && t < 9.9);
      const out = [3.5, 9.9].map(q => { const u = t - q; if (u < .3) return ''; const p = K.track(u, [[.3, 454, 330], [1, 420, 332], [2, 372, 210]]); return F.algae(p[0], p[1], 9); }).join('');
      svg.innerHTML = F.bg + K.field(10, 40, .898, F.full + K.path([[227, 158], [452, 285]], { w: 3 }) + K.robot(x, y, 30) + (has ? F.algae(x + 14, y + 8, 9) : '') + out + K.person(420, 336, 180)) +
        K.text(10, 28, 'Our side', { size: 24, weight: 700, fill: C.us }) + K.text(630, 28, 'Their side', { size: 24, weight: 700, fill: C.bad, anchor: 'end' }) +
        K.text(10, 353, `In their processor: ${n} of 2`, { size: 24, weight: 700 }) + (n === 2 ? K.text(630, 353, 'Three levels now', { size: 24, weight: 700, anchor: 'end' }) : '');
    },
  });
})();
