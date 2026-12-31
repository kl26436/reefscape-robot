/* The robot's camera and the AprilTags on the blue reef.
   The rules are the robot code's own: CameraModel.java (what the camera reports), SingleTagFix.java (tag to position)
   and Vision.java (use it or not). Meters, degrees and field axes, as in the code.
   A new game needs new TAGS, BITS and camera numbers. */
(function () {
  'use strict';
  const D = Math.PI / 180, IN = 0.0254, P = 12 * D;
  const CAM = { fwd: (13 + .64 * Math.cos(P)) * IN, z: (9.45 + .64 * Math.sin(P)) * IN, up: 12, hf: 82, vf: 56.2, px: 800, range: 4, min: 8, jump: 1 };
  // one tag per reef face, face 0 toward the blue wall, then counterclockwise
  const IDS = [18, 17, 22, 21, 20, 19], C = [4.4895, 4.0259], AP = 32.75 * IN, TZ = 12.13 * IN, HALF = 3.25 * IN;
  const TAGS = IDS.map((id, f) => { const a = Math.PI + f * Math.PI / 3; return { id, f, a, x: C[0] + AP * Math.cos(a), y: C[1] + AP * Math.sin(a), on: 'ABCDEFGHIJKL'.slice(2 * f, 2 * f + 2) }; });
  const BITS = { 17: ['0011010', '0000011', '0101110', '0110110', '0110001', '0001100'], 18: ['0011010', '0111110', '0010010', '0100111', '0001000', '0010001'], 19: ['0011111', '0100011', '0000101', '0011000', '0111011', '0101010'], 20: ['0100000', '0011101', '0101001', '0001001', '0010010', '0101111'], 21: ['0100001', '0011000', '0001100', '0111001', '0101001', '0110100'], 22: ['0100011', '0001101', '0010100', '0011010', '0010111', '0111110'] };
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), tag = id => TAGS.find(t => t.id === id);
  const lens = (x, y, h) => [x + CAM.fwd * Math.cos(h * D), y + CAM.fwd * Math.sin(h * D)];
  // every tag the camera can read from here, biggest first: the camera reports only the first
  function see(x, y, h) {
    const [cx, cy] = lens(x, y, h), side = (px, py) => -wrap(Math.atan2(py - cy, px - cx) - h * D) / D;
    return TAGS.map(t => {
      const r = Math.hypot(t.x - cx, t.y - cy), tx = side(t.x, t.y);
      if ((cx - t.x) * Math.cos(t.a) + (cy - t.y) * Math.sin(t.a) <= 0 || Math.hypot(r, TZ - CAM.z) > CAM.range || Math.abs(tx) > CAM.hf / 2) return null;
      const hi = Math.atan2(TZ + HALF - CAM.z, r) / D, lo = Math.atan2(TZ - HALF - CAM.z, r) / D, ex = -Math.sin(t.a) * HALF, ey = Math.cos(t.a) * HALF;
      const s = [side(t.x + ex, t.y + ey), side(t.x - ex, t.y - ey)].sort((a, b) => a - b);
      return { id: t.id, tx, px: (hi - lo) * CAM.px / CAM.vf, hi, lo, l: s[0], r: s[1], d: r };
    }).filter(Boolean).sort((a, b) => b.px - a.px);
  }
  // SingleTagFix.java: how tall the tag looks gives the distance, the angle to it and the gyro give the direction
  function fix(s, gyro) {
    const t = tag(s.id), k = Math.tan(s.px * CAM.vf / CAM.px * D), T = 2 * HALF, h = TZ - HALF - CAM.z;
    const d = (T + Math.sqrt(Math.max(0, T * T - 4 * k * k * h * (h + T)))) / (2 * k), b = (gyro - s.tx) * D;
    return { d, x: t.x - d * Math.cos(b) - CAM.fwd * Math.cos(gyro * D), y: t.y - d * Math.sin(b) - CAM.fwd * Math.sin(gyro * D) };
  }
  const nearest = (x, y) => TAGS.reduce((a, t) => Math.hypot(t.x - x, t.y - y) < Math.hypot(a.x - x, a.y - y) ? t : a).id;
  const forBranch = b => TAGS['ABCDEFGHIJKL'.indexOf(b) >> 1].id;
  window.TAGS = { CAM, TAGS, BITS, see, fix, nearest, forBranch, lens, tag };
})();
