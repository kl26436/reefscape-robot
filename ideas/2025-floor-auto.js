(function () {
  const K = window.IDEA_KIT, F = window.IDEA_FIELD;
  // start, score the preload, then three coral that begin the match on the carpet
  const S1 = [152, 115], S2 = [127, 158], S3 = [152, 202], C = [[48, 86.5], [48, 158.5], [48, 230.5]];
  const near = c => [c[0] + 20, c[1]];
  const KEY = [[0, 280, 70], [1.8, ...S1], [2.4, ...S1], [3.6, ...near(C[0])], [3.8, ...near(C[0])], [5.0, ...S1], [5.6, ...S1], [6.8, ...near(C[1])], [7, ...near(C[1])], [8, ...S2], [8.6, ...S2], [9.8, ...near(C[2])], [10, ...near(C[2])], [11.2, ...S3], [12, ...S3]];
  const SCORE = [2.2, 5.4, 8.4, 11.6], PICK = [3.7, 6.9, 9.9];
  F.push({
    id: '2025-floor-auto', name: 'Auto off the carpet', title: 'Score four in auto without a human player',
    call: 'Do it, once the robot has a floor pickup.',
    text: 'Three coral start the match standing on the carpet on our side, each with a ball on top. Our first autos drive past them to wait at the station.',
    how: 'Score the coral the robot starts with, then take the three off the floor one at a time. There is no person to wait for, and one robot can use all three.',
    legal: 'Yes. Nothing in the rules sets them aside, and they start on our side of the field. G409 allows one coral and one ball at a time, so the ball can be carried or knocked away.',
    needs: 'A floor pickup that takes a coral standing on end, and a robot that knows where it is far from the reef. Our recorded auto spends 0.7 s at each station stop waiting for a coral.',
    seconds: 13, still: 7.5,
    draw(svg, t) {
      const [x, y] = K.track(t, KEY), n = SCORE.filter(q => t >= q).length, has = n < 4 && (n === 0 || t >= PICK[n - 1]);
      const s = C.map((c, i) => t < PICK[i] ? K.pipe(c[0], c[1], 90) + F.algae(c[0], c[1] - 9) : F.algae(c[0] - 22, c[1] - 14)).join('') + K.path(KEY.filter(k => k[0] <= t).map(k => [k[1], k[2]]).concat([[x, y]])) + K.robot(x, y, 180) + (has ? K.pipe(x, y, 0) : '');
      svg.innerHTML = F.bg + K.field(14, 16, 1.03, F.half + s) + K.text(414, 60, 'Coral scored', { size: 24 }) + K.text(414, 140, n, { size: 84, weight: 800 }) + K.text(414, 200, 'All from the', { size: 24 }) + K.text(414, 230, 'carpet, except', { size: 24 }) + K.text(414, 260, 'the first one', { size: 24 });
    },
  });
})();
