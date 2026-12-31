(function () {
  const K = window.IDEA_KIT, F = window.IDEA_FIELD, { C } = K;
  const T = 12.6, KEY = [[0, 227, 158], [4.6, 612, 250], [5.6, 612, 250], [10.2, 227, 158], [12.6, 227, 158]];
  F.push({
    id: '2025-steal', name: 'Take their coral', title: 'An idea that sounds clever and loses on the clock',
    call: 'Skip it. Time the trip before falling for an idea.',
    text: 'Coral piles up in front of the other alliance\'s station. Taking it helps us and starves them. It is also about 33 ft away.',
    how: 'The drive alone is about 4 s each way, so one stolen coral takes around 13 s against 8 s from our own station. Even with nobody in the way, that is under 5 a minute.',
    legal: 'Yes, in teleop. Coral on the carpet belongs to nobody. Taking coral off their reef is a major foul (G410).',
    needs: 'A floor pickup, and a match where our own side has run out. That does not happen, because about 60 coral wait behind our two stations.',
    sources: [{ label: 'Seen before: in 2022, robots moved the other alliance\'s balls somewhere slow', url: 'https://www.chiefdelphi.com/t/399190/174' }],
    seconds: 25, still: 5.2,
    draw(svg, t) {
      const [x, y] = K.track(t % T, KEY), p = t % T, has = p > 5.2 && p < 12.2, theft = Math.floor(t / T) + (p > 12.2 ? 1 : 0), own = Math.floor((t + .3) / 7.7);
      const o = K.track(t % 7.7, [[0, 44, 40], [1.5, 44, 40], [3.3, 152, 115], [5.8, 152, 115], [7.7, 44, 40]]);
      svg.innerHTML = F.bg + K.field(10, 40, .898, F.full + K.path([[227, 158], [612, 250]], { w: 3 }) + [[640, 238], [628, 262], [648, 256]].map((q, i) => K.pipe(q[0], q[1], i * 50)).join('') + K.robot(x, y, 14) + (has ? K.pipe(x, y, 14) : '') + K.robot(o[0], o[1], 36, { fill: '#fff' })) +
        K.text(10, 28, 'Our side', { size: 24, weight: 700, fill: C.us }) + K.text(630, 28, 'Their side', { size: 24, weight: 700, fill: C.bad, anchor: 'end' }) +
        K.text(10, 353, `Own station (white): ${own}`, { size: 24, weight: 700 }) + K.text(630, 353, `Stealing (blue): ${theft}`, { size: 24, weight: 700, anchor: 'end' });
    },
  });
})();
