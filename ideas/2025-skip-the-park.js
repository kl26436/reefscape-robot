(function () {
  const K = window.IDEA_KIT, F = window.IDEA_FIELD, { C } = K;
  F.push({
    id: '2025-skip-the-park', name: 'Leave one robot scoring', title: 'Only two robots need to go to the barge',
    call: 'Decide before the match which robot stays out.',
    text: 'The barge ranking point takes 14. One robot on a deep cage is 12 and one parked partner is 2. A third robot that only parks adds 2 more, and one more coral on L4 is worth 5.',
    how: 'Pick the robot with the slowest climb, or none, and let it score until the buzzer. If it can climb deep in five seconds it should still go, because 12 beats a coral.',
    legal: 'Yes. Parking and climbing count for the alliance, not for each robot. 14 is the number in the kickoff rules.',
    needs: 'One climb you can count on. If it fails, two parked robots are only 4 points and the ranking point is gone. A parked robot that could climb is the backup.',
    seconds: 9, still: 7.4,
    draw(svg, t) {
      const up = K.track(t, [[0, 0], [2, 0], [4.4, 46]])[0], in2 = K.track(t, [[0, 250], [1, 250], [2.6, 356]])[0], n = (t > 3) + (t > 6.4), pts = (t > 4.3 ? 12 : 0) + (t > 2.6 ? 2 : 0);
      const cage = x => `<path d="M${x} 66V${176 - up}" stroke="${C.on}" stroke-width="3" stroke-dasharray="5 4"/><rect x="${x - 11}" y="${176 - up}" width="22" height="66" fill="none" stroke="${C.on}" stroke-width="4"/>`;
      const bot = (x, y) => `<rect x="${x - 34}" y="${y}" width="68" height="24" rx="4" fill="${C.us}" stroke="${C.on}" stroke-width="2.5"/><circle cx="${x - 20}" cy="${y + 28}" r="7" fill="${C.on}"/><circle cx="${x + 20}" cy="${y + 28}" r="7" fill="${C.on}"/><path d="M${x} ${y}V${y - 56}" stroke="${C.on}" stroke-width="6"/>`;
      const c = K.track(t % 3.4, [[0, 106, 176], [1.6, 106, 176], [2.6, 106, 112], [3, 76, 108], [3.4, 76, 108]]);
      svg.innerHTML = F.bg + `<path d="M20 272H620" stroke="${C.on}" stroke-width="4"/><path d="M330 62H620V48H330z" fill="${C.on}"/>` + `<path d="M40 272V84M40 120l34 -14M40 170l34 -14" stroke="#7a3ea3" stroke-width="9" fill="none" stroke-linecap="round"/>` +
        cage(560) + bot(520, 236 - up) + bot(in2 + 60, 236) + bot(126, 236) + K.pipe(c[0], c[1], 90) +
        K.text(60, 306, 'Keeps scoring', { size: 24, weight: 700 }) + K.text(60, 338, `+${n * 5} points`, { size: 26, weight: 800 }) + K.text(620, 306, 'Barge ranking point', { size: 24, weight: 700, anchor: 'end' }) + K.text(620, 338, `${pts} of 14`, { size: 26, weight: 800, anchor: 'end' });
    },
  });
})();
