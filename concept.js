/* The kickoff-day concept robot, copied from the FRC-Playbook concept viewer. opts.concept 'B' is the floor pickup study. Units are inches. X forward (toward the reef), Y up, Z to the robot's right. */
(function () {
  'use strict';
  var D2R = Math.PI / 180;

  function buildViewer(canvas, opts) {
    opts = opts || {};
    var CONCEPT_B = opts.concept === 'B';
    var T = window.THREE;
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, preserveDrawingBuffer: !!opts.preserve });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(30, 1, 2, 3000);

    var hemi = new T.HemisphereLight(0xffffff, 0x6f757c, 0.78);
    scene.add(hemi);
    var sun = new T.DirectionalLight(0xffffff, 1.25);
    sun.position.set(70, 190, 110);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -90; sun.shadow.camera.right = 90;
    sun.shadow.camera.top = 150; sun.shadow.camera.bottom = -40;
    sun.shadow.camera.near = 10; sun.shadow.camera.far = 500;
    sun.shadow.bias = -0.0015;
    scene.add(sun);
    var fill = new T.DirectionalLight(0xdfe8ff, 0.35);
    fill.position.set(-120, 60, -80);
    scene.add(fill);

    /* ---------- materials ---------- */
    function mk(name, color, o) {
      var m = new T.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.6, metalness: 0.1 }, o || {}));
      m.name = name;
      return m;
    }
    var M = {
      alu: mk('alu', 0xc6cbd0, { metalness: 0.75, roughness: 0.42 }),
      aluDark: mk('alu_black', 0x24282d, { metalness: 0.55, roughness: 0.48 }),
      steel: mk('steel', 0x9aa1a8, { metalness: 0.85, roughness: 0.32 }),
      pan: mk('belly_pan', 0x30353a, { metalness: 0.3, roughness: 0.6 }),
      poly: mk('polycarbonate', 0xcfe2ec, { transparent: true, opacity: 0.38, roughness: 0.12, metalness: 0.0, side: T.DoubleSide }),
      bumper: mk('bumper_blue', new T.Color(0x1846b8).convertSRGBToLinear(), { roughness: 0.92, metalness: 0 }),
      rubber: mk('rubber', 0x17181a, { roughness: 0.95, metalness: 0 }),
      motor: mk('motor', 0x1b1c1f, { metalness: 0.5, roughness: 0.42 }),
      rollO: mk('roller_orange', 0xe2702a, { roughness: 0.85 }),
      rollG: mk('roller_green', 0x38a84f, { roughness: 0.85 }),
      vec: mk('vector_wheel', 0x59626c, { roughness: 0.55, metalness: 0.1 }),
      pvc: mk('pvc_white', 0xf1f0ea, { roughness: 0.55, side: T.DoubleSide }),
      algae: mk('algae_ball', 0x2bb5a2, { roughness: 0.5 }),
      violet: mk('reef_violet', 0x7a3ea3, { metalness: 0.35, roughness: 0.42 }),
      hdpe: mk('hdpe_black', 0x1d1e21, { roughness: 0.75 }),
      battery: mk('battery', 0x2b2c2f, { roughness: 0.6 }),
      red: mk('electronics_red', 0xb5322e, { roughness: 0.55 }),
      rio: mk('electronics_grey', 0xd2d6da, { roughness: 0.5, metalness: 0.2 }),
      cam: mk('camera', 0x121315, { roughness: 0.5 }),
      lens: mk('lens', 0x2d7fd0, { roughness: 0.2, metalness: 0.4 }),
      carpet: mk('carpet', 0x596069, { roughness: 1 }),
      cage: mk('cage_blue', 0x2957c8, { metalness: 0.4, roughness: 0.45 }),
      zinc: mk('zinc', 0xb9bdc2, { metalness: 0.8, roughness: 0.4 }),
      wall: mk('field_wall', 0xdde2e6, { transparent: true, opacity: 0.32, roughness: 0.15, side: T.DoubleSide }),
      diamond: mk('diamond_plate', 0xb5babf, { metalness: 0.8, roughness: 0.38 }),
      net: mk('net', 0x2957c8, { transparent: true, opacity: 0.28, roughness: 0.9, side: T.DoubleSide }),
      tagW: mk('tag_panel', 0xf4f4f4, { roughness: 0.7 })
    };
    var EDGE = new T.LineBasicMaterial({ color: 0x0b1620, transparent: true, opacity: 0.32 });

    var meshes = [];   // every mesh with a subsystem tag
    function add(parent, geo, material, sub, pos, edges) {
      var m = new T.Mesh(geo, material.clone());
      m.material.name = material.name;
      m.castShadow = true; m.receiveShadow = true;
      if (pos) m.position.set(pos[0], pos[1], pos[2]);
      m.userData.sub = sub;
      m.userData.baseOpacity = material.opacity;
      m.userData.baseTransparent = material.transparent;
      if (edges !== false) {
        var e = new T.LineSegments(new T.EdgesGeometry(geo, 28), EDGE.clone());
        e.userData.edge = true;
        m.add(e);
      }
      parent.add(m);
      meshes.push(m);
      return m;
    }
    function box(p, sub, mat, w, h, d, x, y, z) {
      return add(p, new T.BoxGeometry(w, h, d), mat, sub, [x, y, z]);
    }
    function cyl(p, sub, mat, r, len, axis, x, y, z, edges) {
      var g = new T.CylinderGeometry(r, r, len, 28);
      if (axis === 'x') g.rotateZ(Math.PI / 2);
      if (axis === 'z') g.rotateX(Math.PI / 2);
      return add(p, g, mat, sub, [x, y, z], edges === true);
    }
    function tube(p, sub, mat, a, b, r) {
      var va = new T.Vector3(a[0], a[1], a[2]), vb = new T.Vector3(b[0], b[1], b[2]);
      var g = new T.CylinderGeometry(r, r, va.distanceTo(vb), 18);
      var m = add(p, g, mat, sub, null, false);
      m.position.copy(va).add(vb).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
      return m;
    }
    function plate(p, sub, mat, pts, thick, z) {
      var s = new T.Shape();
      pts.forEach(function (q, i) { if (i) s.lineTo(q[0], q[1]); else s.moveTo(q[0], q[1]); });
      s.closePath();
      var g = new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false });
      g.translate(0, 0, -thick / 2);
      return add(p, g, mat, sub, [0, 0, z]);
    }
    function group(parent, x, y, z) {
      var g = new T.Group();
      g.position.set(x || 0, y || 0, z || 0);
      parent.add(g);
      return g;
    }

    /* ---------- ground ---------- */
    var ground = new T.Mesh(new T.PlaneGeometry(900, 900), M.carpet.clone());
    ground.material.name = 'carpet';
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    ground.userData.ground = true;
    scene.add(ground);
    var grid = new T.GridHelper(240, 20, 0x8f98a1, 0x737c85);
    grid.position.y = 0.03;
    grid.material.transparent = true; grid.material.opacity = 0.35;
    grid.userData.helper = true;
    scene.add(grid);

    /* ---------- robot ---------- */
    var robot = group(scene);
    var gDrive = group(robot), gElev = group(robot), gFunnel = group(robot), gClimb = group(robot), gVision = group(robot);

    // frame: 28 x 28 in, 2 x 1 tube
    box(gDrive, 'drive', M.alu, 1, 2, 28, 13.5, 2.75, 0);
    box(gDrive, 'drive', M.alu, 1, 2, 28, -13.5, 2.75, 0);
    box(gDrive, 'drive', M.alu, 26, 2, 1, 0, 2.75, 13.5);
    box(gDrive, 'drive', M.alu, 26, 2, 1, 0, 2.75, -13.5);
    box(gDrive, 'drive', M.pan, 27.6, 0.12, 27.6, 0, 1.72, 0);

    function swerve(sx, sz) {
      var g = group(gDrive, sx * 11.25, 0, sz * 11.25);
      box(g, 'drive', M.aluDark, 5.6, 0.3, 5.6, 0, 3.95, 0);
      cyl(g, 'drive', M.rubber, 2, 1.5, 'z', 0, 2, 0);
      cyl(g, 'drive', M.alu, 1.15, 1.58, 'z', 0, 2, 0);
      box(g, 'drive', M.aluDark, 3.4, 2.6, 0.25, 0, 2.5, 0.98);
      box(g, 'drive', M.aluDark, 3.4, 2.6, 0.25, 0, 2.5, -0.98);
      cyl(g, 'drive', M.motor, 1.18, 3.4, 'y', -sx * 1.35, 5.8, -sz * 1.35);
      cyl(g, 'drive', M.motor, 1.18, 3.4, 'y', sx * 1.3, 5.8, -sz * 1.4);
      cyl(g, 'drive', M.steel, 0.6, 0.9, 'y', -sx * 1.4, 4.55, sz * 1.55);
    }
    swerve(1, 1); swerve(1, -1); swerve(-1, 1); swerve(-1, -1);

    // bumpers: 3.25 in thick, 2.0 to 6.75 in off the carpet
    box(gDrive, 'drive', M.bumper, 3.25, 4.75, 34.5, 15.625, 4.375, 0);
    box(gDrive, 'drive', M.bumper, 3.25, 4.75, 34.5, -15.625, 4.375, 0);
    box(gDrive, 'drive', M.bumper, 28, 4.75, 3.25, 0, 4.375, 15.625);
    box(gDrive, 'drive', M.bumper, 28, 4.75, 3.25, 0, 4.375, -15.625);
    var numTex = null;
    if (opts.numberTexture) {
      numTex = new T.TextureLoader().load(opts.numberTexture, function () { requestRender(); });
      numTex.encoding = T.sRGBEncoding;
      numTex.anisotropy = 4;
      var nh = 3.7, nw = nh * (opts.numberAspect || 4);
      var nm = new T.MeshStandardMaterial({ map: numTex, transparent: true, roughness: 0.85, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 });
      nm.name = 'bumper_number';
      [[17.27, 0, Math.PI / 2], [-17.27, 0, -Math.PI / 2], [0, 17.27, 0], [0, -17.27, Math.PI]].forEach(function (c) {
        var pm = new T.Mesh(new T.PlaneGeometry(nw, nh), nm);
        pm.position.set(c[0], 4.375, c[1]);
        pm.rotation.y = c[2];
        pm.userData.sub = 'drive'; pm.userData.decal = true;
        gDrive.add(pm);
      });
    }

    // electronics on the belly pan
    if (CONCEPT_B) box(gDrive, 'drive', M.battery, 7.1, 3.0, 6.6, -7.5, 3.3, 5.6);
    else box(gDrive, 'drive', M.battery, 7.1, 6.6, 3.0, -7.5, 5.1, 6.5);
    box(gDrive, 'drive', M.red, 7.6, 1.6, 4.7, 0.5, 2.6, 5.4);
    box(gDrive, 'drive', M.rio, 5.7, 1.3, 5.6, -6.6, 2.45, -4.4);
    box(gDrive, 'drive', M.red, 2, 1.8, 1.6, -3.0, 2.7, 10.6);
    box(gDrive, 'drive', M.rio, 4.5, 1.2, 4.5, 1.5, 2.4, -4.6);

    /* elevator: three-stage continuous, rails centered at x = 6 */
    var EX = 6;
    box(gElev, 'elev', M.alu, 2, 2, 26, EX, 2.75, 0);
    box(gElev, 'elev', M.alu, 2, 34, 1, EX, 21, 11.5);
    box(gElev, 'elev', M.alu, 2, 34, 1, EX, 21, -11.5);
    tube(gElev, 'elev', M.alu, [5, 30, 11.5], [-8, 3.75, 13.2], 0.5);
    box(gElev, 'elev', M.aluDark, 3, 3.6, 2.2, 3.4, 6, 11.4);
    cyl(gElev, 'elev', M.motor, 1.18, 3.4, 'x', 0.3, 5.3, 11.3);
    cyl(gElev, 'elev', M.motor, 1.18, 3.4, 'x', 0.3, 7.9, 11.3);
    var st1 = group(gElev), st2 = group(gElev), carriage = group(gElev, EX, 24.5, 0);
    box(st1, 'elev', M.alu, 1.5, 34, 0.9, EX, 21.75, 10.45);
    box(st1, 'elev', M.alu, 1.5, 34, 0.9, EX, 21.75, -10.45);
    box(st1, 'elev', M.alu, 1, 1.5, 20, EX, 5.5, 0);
    box(st2, 'elev', M.alu, 1.25, 34, 0.9, EX, 22.5, 9.45);
    box(st2, 'elev', M.alu, 1.25, 34, 0.9, EX, 22.5, -9.45);
    box(st2, 'elev', M.alu, 1, 1.5, 18, EX, 7.25, 0);
    var carPts = [[-1.6, -18], [1.6, -18], [1.6, -8], [2.2, -2.2], [2.2, 2.2], [-2.2, 2.2], [-2.2, -2.2], [-1.6, -8]];
    plate(carriage, 'elev', M.aluDark, carPts, 0.25, 8.2);
    plate(carriage, 'elev', M.aluDark, carPts, 0.25, -8.2);
    box(carriage, 'elev', M.steel, 2, 2, 0.7, 0, -17, 8.75);
    box(carriage, 'elev', M.steel, 2, 2, 0.7, 0, -17, -8.75);
    box(carriage, 'elev', M.steel, 2, 2, 0.7, 0, -9, 8.75);
    box(carriage, 'elev', M.steel, 2, 2, 0.7, 0, -9, -8.75);
    cyl(carriage, 'coral', M.motor, 1.18, 3.2, 'z', 0, -12, 6.4);

    /* wrist: pass-through coral box with the algae claw on top */
    var wrist = group(carriage);
    var wPts = [[-1.7, -1.7], [4, -3.5], [16, -3.5], [16, 3.5], [4, 3.5], [-1.7, 1.7]];
    plate(wrist, 'coral', M.aluDark, wPts, 0.2, 4.7);
    plate(wrist, 'coral', M.aluDark, wPts, 0.2, -4.7);
    cyl(wrist, 'coral', M.steel, 0.55, 3.3, 'z', 0, 0, 6.45);
    cyl(wrist, 'coral', M.steel, 0.55, 3.3, 'z', 0, 0, -6.45);
    [[7, 2.9], [13, 2.9], [7, -2.9], [13, -2.9]].forEach(function (q) {
      cyl(wrist, 'coral', M.rollO, 0.65, 8.8, 'z', q[0], q[1], 0);
    });
    cyl(wrist, 'coral', M.motor, 1.18, 3.2, 'z', 6.2, 0.2, 6.5);
    var sPts = [[7.6, -3.5], [8.0, -13.4], [10.2, -13.4], [12.8, -5.4], [12.8, -3.5]];
    plate(wrist, 'algae', M.aluDark, sPts, 0.2, 4.95);
    plate(wrist, 'algae', M.aluDark, sPts, 0.2, -4.95);
    cyl(wrist, 'algae', M.rollG, 0.9, 12, 'z', 11.55, -4.5, 0);
    cyl(wrist, 'algae', M.rollG, 0.9, 12, 'z', 9.05, -12.5, 0);
    cyl(wrist, 'algae', M.motor, 1.18, 3.2, 'z', 9.6, -8.6, -6.7);
    box(wrist, 'vision', M.lens, 0.9, 0.8, 0.6, 5.2, 3.95, 0);
    box(wrist, 'vision', M.lens, 1.1, 0.7, 0.9, 15.2, 3.9, 0);

    function coralPiece(parent) {
      var g = group(parent);
      var c = add(g, new T.CylinderGeometry(2.25, 2.25, 11.875, 36, 1, true), M.pvc, 'piece', null, false);
      c.geometry.rotateZ(Math.PI / 2);
      var inner = add(g, new T.CylinderGeometry(2.0, 2.0, 11.875, 36, 1, true), M.pvc, 'piece', null, false);
      inner.geometry.rotateZ(Math.PI / 2);
      [-5.9375, 5.9375].forEach(function (x) {
        var r = add(g, new T.RingGeometry(2.0, 2.25, 36), M.pvc, 'piece', [x, 0, 0], false);
        r.rotation.y = Math.PI / 2;
      });
      return g;
    }
    function algaePiece(parent) {
      return add(parent, new T.SphereGeometry(8.125, 40, 28), M.algae, 'piece', null, false);
    }
    var heldCoral = coralPiece(wrist); heldCoral.position.set(10, 0, 0);
    var heldAlgae = algaePiece(wrist); heldAlgae.position.set(17.9, -10.87, 0);

    /* station funnel */
    if (CONCEPT_B) {
      tube(gFunnel, 'funnel', M.alu, [-13.5, 4.1, 12.7], [-13.5, 35.75, 12.7], 0.5);
      tube(gFunnel, 'funnel', M.alu, [-13.5, 4.1, -12.7], [-13.5, 35.75, -12.7], 0.5);
    } else {
      tube(gFunnel, 'funnel', M.alu, [-13.5, 3.75, 7.9], [-13.5, 35.75, 12.6], 0.5);
      tube(gFunnel, 'funnel', M.alu, [-13.5, 3.75, -7.9], [-13.5, 35.75, -12.6], 0.5);
    }
    cyl(gFunnel, 'funnel', M.steel, 0.4, 26, 'z', -13.5, 35.75, 0);
    cyl(gFunnel, 'funnel', M.steel, 0.35, 23, 'z', 3.2, 25.6, 0);
    box(gFunnel, 'funnel', M.aluDark, 2.4, 0.8, 0.25, 4.2, 25.6, 11.9);
    box(gFunnel, 'funnel', M.aluDark, 2.4, 0.8, 0.25, 4.2, 25.6, -11.9);
    var hopper = group(gFunnel, -13.5, 35.75, 0);
    (function () {
      var s = new T.Shape();
      s.moveTo(0, -12.5); s.lineTo(20.55, -3.5); s.lineTo(20.55, 3.5); s.lineTo(0, 12.5); s.closePath();
      var g = new T.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false });
      g.rotateX(Math.PI / 2);
      add(hopper, g, M.poly, 'funnel', [0, 0, 0]);
      var a = Math.atan2(9, 20.55), len = Math.sqrt(20.55 * 20.55 + 81);
      var w1 = box(hopper, 'funnel', M.poly, len, 4.5, 0.14, 10.275, 2.25, 8.0); w1.rotation.y = a;
      var w2 = box(hopper, 'funnel', M.poly, len, 4.5, 0.14, 10.275, 2.25, -8.0); w2.rotation.y = -a;
    })();
    var funnelCoral = coralPiece(hopper); funnelCoral.position.set(9.5, 2.45, 0.6); funnelCoral.rotation.y = 0.12;


    /* concept B: rear floor feeder. Split vectoring roller, kick ramp, 30 degree run into the wrist nose */
    var intk = null, rampCoral = null, floorProps = null;
    var PV = [-12.8, 10.2];
    if (CONCEPT_B) {
      var gIntake = group(robot);
      box(gIntake, 'intake', M.aluDark, 2.6, 7.3, 0.25, -12.7, 7.75, 11.75);
      box(gIntake, 'intake', M.aluDark, 2.6, 7.3, 0.25, -12.7, 7.75, -11.75);
      cyl(gIntake, 'intake', M.motor, 1.18, 3.0, 'z', PV[0], PV[1] + 0.1, -9.9);
      intk = group(gIntake, PV[0], PV[1], 0);
      var L = function (x, y) { return [x - PV[0], y - PV[1]]; };
      cyl(intk, 'intake', M.steel, 0.4, 23.9, 'z', 0, 0, 0);
      var aPts = [L(-11.6, 11.6), L(-15.4, 16.6), L(-21.8, 13.3), L(-30.0, 6.5), L(-30.3, 4.3), L(-28.2, 1.2), L(-21.0, 5.3), L(-12.4, 8.9)];
      plate(intk, 'intake', M.aluDark, aPts, 0.2, 11.2);
      plate(intk, 'intake', M.aluDark, aPts, 0.2, -11.2);
      // fence: a sideways coral stops here, on the carpet, under the split roller
      box(intk, 'intake', M.aluDark, 0.15, 3.3, 7.3, -27.4 - PV[0], 1.95 - PV[1], 7.4);
      box(intk, 'intake', M.aluDark, 0.15, 3.3, 7.3, -27.4 - PV[0], 1.95 - PV[1], -7.4);
      // throat: 7.5 in wide kick ramp from the lip (-27.5, 0.15) to the knee (-21, 6.3), then a 30 degree run
      var k1 = box(intk, 'intake', M.poly, 8.95, 0.12, 7.5, -24.25 - PV[0], 3.225 - PV[1], 0); k1.rotation.z = 43.4 * D2R;
      [3.8, -3.8].forEach(function (z) { var w = box(intk, 'intake', M.poly, 8.95, 3.0, 0.12, -25.28 - PV[0], 4.31 - PV[1], z); w.rotation.z = 43.4 * D2R; });
      var run = group(intk, -21 - PV[0], 6.3 - PV[1], 0); run.rotation.z = 30 * D2R;
      box(run, 'intake', M.poly, 12.12, 0.12, 7.5, 6.06, -0.06, 0);
      box(run, 'intake', M.poly, 12.12, 3.2, 0.12, 6.06, 1.6, 3.8);
      box(run, 'intake', M.poly, 12.12, 3.2, 0.12, 6.06, 1.6, -3.8);
      // R1: split roller of 2 in vectored wheels, one motor per half
      var r1 = L(-29.3, 5.1);
      [-1, 1].forEach(function (sd) {
        cyl(intk, 'intake', M.steel, 0.25, 10.1, 'z', r1[0], r1[1], sd * 5.75);
        [1.6, 3.7, 5.8, 7.9, 10.0].forEach(function (z) { cyl(intk, 'intake', M.vec, 1.0, 0.875, 'z', r1[0], r1[1], sd * z); });
        cyl(intk, 'intake', M.motor, 0.87, 2.4, 'z', -27.0 - PV[0], 7.3 - PV[1], sd * 9.7);
      });
      // R2 over the knee and R3 at the top of the run: flex wheels across the throat
      var r2 = L(-21.3, 11.9), r3 = L(-15.4, 15.3);
      cyl(intk, 'intake', M.steel, 0.25, 22.2, 'z', r2[0], r2[1], 0);
      [-2.2, 0, 2.2].forEach(function (z) { cyl(intk, 'intake', M.rollG, 1.0, 1.0, 'z', r2[0], r2[1], z); });
      cyl(intk, 'intake', M.steel, 0.25, 22.2, 'z', r3[0], r3[1], 0);
      [-2.2, 0, 2.2].forEach(function (z) { cyl(intk, 'intake', M.rollO, 1.0, 1.0, 'z', r3[0], r3[1], z); });
      cyl(intk, 'intake', M.motor, 0.87, 2.4, 'z', -18.4 - PV[0], 13.7 - PV[1], 9.7);
      box(intk, 'vision', M.lens, 0.7, 0.7, 0.9, -21.6 - PV[0], 8.1 - PV[1], 7);
      box(intk, 'vision', M.lens, 0.7, 0.7, 0.9, -21.6 - PV[0], 8.1 - PV[1], -7);
      rampCoral = coralPiece(intk); rampCoral.rotation.z = 30 * D2R;
      // coral lying on the carpet: sideways under the roller, end-on further out, and one upright
      floorProps = group(scene);
      var f1 = coralPiece(floorProps); f1.position.set(-29.9, 2.27, 0.8); f1.rotation.y = Math.PI / 2 + 0.16;
      var f2 = coralPiece(floorProps); f2.position.set(-47, 2.27, -11); f2.rotation.y = 0.45;
      var f3 = coralPiece(floorProps); f3.position.set(-52, 5.94, 13); f3.rotation.z = Math.PI / 2;
    }

    /* deep-cage climber on the left rail */
    var CX = -1.5, CZ = -12.4, CY = 16, ARM = 9.2;
    box(gClimb, 'climb', M.aluDark, 0.25, 13.75, 3.2, CX + 5.9, 10.625, CZ);
    box(gClimb, 'climb', M.aluDark, 0.25, 13.75, 3.2, CX - 5.9, 10.625, CZ);
    cyl(gClimb, 'climb', M.steel, 0.5, 12.6, 'x', CX, CY, CZ);
    box(gClimb, 'climb', M.aluDark, 2.4, 4.6, 3, CX - 7.3, CY, CZ + 0.3);
    cyl(gClimb, 'climb', M.motor, 1.18, 3.2, 'x', CX - 10.1, CY + 1.25, CZ + 0.3);
    cyl(gClimb, 'climb', M.motor, 1.18, 3.2, 'x', CX - 10.1, CY - 1.25, CZ + 0.3);
    var arm = group(gClimb, CX, CY, CZ);
    box(arm, 'climb', M.alu, 0.25, 2.6, 14.6, 4.5, 0, -6.3);
    box(arm, 'climb', M.alu, 0.25, 2.6, 14.6, -4.5, 0, -6.3);
    cyl(arm, 'climb', M.steel, 0.4, 9, 'x', 0, 0, -5.1);
    box(arm, 'climb', M.rollO, 1.1, 1.8, 0.6, 3.75, 0, -13.25);
    box(arm, 'climb', M.rollO, 1.1, 1.8, 0.6, -3.75, 0, -13.25);
    box(arm, 'climb', M.alu, 9, 1, 0.25, 0, -0.8, 0.6);
    function cageProp(parent) {
      var g = group(parent);
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) {
        cyl(g, 'prop', M.cage, 0.66, 24, 'y', q[0] * 3.03, 12, q[1] * 3.03);
      });
      box(g, 'prop', M.cage, 6.75, 0.14, 6.75, 0, 0.07, 0);
      box(g, 'prop', M.cage, 6.75, 0.14, 6.75, 0, 23.93, 0);
      cyl(g, 'prop', M.zinc, 0.3, 1.6, 'y', 0, 24.8, 0);
      var ring = add(g, new T.TorusGeometry(0.6, 0.16, 10, 24), M.zinc, 'prop', [0, 26.1, 0], false);
      ring.rotation.y = Math.PI / 2;
      return g;
    }
    var armCage = cageProp(arm); armCage.position.set(0, 3.1 - CY, -ARM);

    /* vision and sensors */
    function camera3(parent, x, y, z, yaw, pitch) {
      var g = group(parent, x, y, z);
      g.rotation.order = 'YXZ';
      g.rotation.y = yaw; g.rotation.z = pitch;
      box(g, 'vision', M.cam, 1.2, 1.5, 1.7, 0, 0, 0);
      cyl(g, 'vision', M.lens, 0.42, 0.5, 'x', 0.8, 0, 0);
      var cone = new T.Mesh(new T.ConeGeometry(15, 30, 4, 1, true), new T.MeshBasicMaterial({ color: 0x2d7fd0, transparent: true, opacity: 0.13, side: T.DoubleSide, depthWrite: false }));
      cone.geometry.rotateY(Math.PI / 4);
      cone.geometry.rotateZ(Math.PI / 2);
      cone.position.x = 15.8;
      cone.userData.cone = true; cone.visible = false;
      g.add(cone);
      return g;
    }
    var cones = [];
    [camera3(gVision, 7.7, 9.6, 11.5, 18 * D2R, 12 * D2R), camera3(gVision, 7.7, 9.6, -11.5, -18 * D2R, 12 * D2R),
     camera3(gVision, -13.0, 31.5, 11.9, Math.PI, 22 * D2R)].forEach(function (g) {
      g.traverse(function (o) { if (o.userData.cone) cones.push(o); });
    });

    /* ---------- field props ---------- */
    var props = {};
    function tagTexture() {
      var c = document.createElement('canvas'); c.width = c.height = 160;
      var x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, 160, 160);
      x.fillStyle = '#111'; x.fillRect(16, 16, 128, 128);
      x.fillStyle = '#fff';
      var cells = ['011010', '100110', '010011', '110100', '001101', '101010'];
      cells.forEach(function (row, r) { row.split('').forEach(function (v, k) { if (v === '1') x.fillRect(32 + k * 16, 32 + r * 16, 16, 16); }); });
      var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.magFilter = T.NearestFilter;
      return t;
    }
    var tagTex = tagTexture();
    function aprilTag(parent, x, y, z, rotY) {
      var g = group(parent, x, y, z); g.rotation.y = rotY;
      box(g, 'prop', M.tagW, 10.5, 10.5, 0.25, 0, 0, 0);
      var m = new T.Mesh(new T.PlaneGeometry(8.125, 8.125), new T.MeshStandardMaterial({ map: tagTex, roughness: 0.8 }));
      m.material.name = 'apriltag';
      m.position.z = 0.14; m.userData.sub = 'prop'; g.add(m);
      return g;
    }

    // one reef face, the robot's bumper touching it at x = 17.25
    (function () {
      var g = props.reef = group(scene);
      var XF = 17.25, XM = XF + 12.84;
      box(g, 'prop', M.hdpe, 0.5, 17.88, 37.8, XF + 0.25, 8.94, 0);
      box(g, 'prop', M.hdpe, 16, 0.5, 37.8, XF + 8.5, 0.6, 0);
      var floor = box(g, 'prop', M.hdpe, 9.6, 0.25, 37.8, XF + 5.0, 14.6, 0); floor.rotation.z = -0.34;
      box(g, 'prop', M.hdpe, 0.25, 10, 37.8, XF + 9.6, 17.9, 0);
      box(g, 'prop', M.hdpe, 7, 0.25, 37.8, XF + 13.1, 22.8, 0);
      box(g, 'prop', M.hdpe, 9.2, 11.6, 37.8, XF + 5.1, 6.4, 0);
      box(g, 'prop', M.hdpe, 7, 21.9, 37.8, XF + 13.1, 11.55, 0);
      aprilTag(g, XF - 0.14, 12.13, 0, -Math.PI / 2);
      [6.47, -6.47].forEach(function (z) {
        tube(g, 'prop', M.violet, [XM, 0.63, z], [XM, 53.8, z], 0.83);
        tube(g, 'prop', M.violet, [XM, 23.7, z], [XF + 1.61, 31.72, z], 0.83);
        tube(g, 'prop', M.violet, [XM, 39.55, z], [XF + 1.61, 47.59, z], 0.83);
        tube(g, 'prop', M.violet, [XM, 53.8, z], [XF + 1.18, 61.96, z], 0.83);
        tube(g, 'prop', M.violet, [XF + 1.18, 61.96, z], [XF + 1.18, 71.87, z], 0.83);
        add(g, new T.SphereGeometry(0.83, 16, 12), M.violet, 'prop', [XM, 53.8, z], false);
        add(g, new T.SphereGeometry(0.83, 16, 12), M.violet, 'prop', [XF + 1.18, 61.96, z], false);
      });
      props.reefLow = algaePiece(g); props.reefLow.position.set(XF + 6.65, 35.6, 0); props.reefLow.userData.sub = 'prop';
      props.reefHigh = algaePiece(g); props.reefHigh.position.set(XF + 6.65, 51.45, 0); props.reefHigh.userData.sub = 'prop';
      // a coral already scored on the far L4 branch, for scale
      var sc = coralPiece(g); sc.rotation.z = Math.PI / 2; sc.position.set(XF + 1.18, 66.4, -6.47);
      props.reefScored = sc;
    })();

    // coral station behind the robot, rear bumper at x = -17.25
    (function () {
      var g = props.station = group(scene);
      var XS = -17.5;
      box(g, 'prop', M.diamond, 0.5, 37.5, 76, XS, 18.75, 0);
      var up = box(g, 'prop', M.wall, 0.3, 31, 76, XS, 60, 0);
      up.userData.keepOpacity = true;
      var ramp = box(g, 'prop', M.hdpe, 16.5, 0.5, 76, XS - 4.73, 44.26, 0); ramp.rotation.z = -55 * D2R;
      aprilTag(g, XS + 0.35, 58.5, 0, Math.PI / 2);
      var c = coralPiece(g); c.rotation.z = -55 * D2R; c.position.set(XS - 4.6, 48.6, 4);
      props.stationCoral = c;
    })();

    // processor wall in front of the robot
    (function () {
      var g = props.processor = group(scene);
      var XP = 22.6;
      box(g, 'prop', M.hdpe, 0.5, 7, 46, XP, 3.5, 0);
      box(g, 'prop', M.hdpe, 0.5, 20, 9, XP, 17, 18.5);
      box(g, 'prop', M.hdpe, 0.5, 20, 9, XP, 17, -18.5);
      box(g, 'prop', M.hdpe, 0.5, 2.5, 46, XP, 28.25, 0);
      var up = box(g, 'prop', M.wall, 0.3, 24, 46, XP, 41.5, 0); up.userData.keepOpacity = true;
      var r = box(g, 'prop', M.hdpe, 18, 0.4, 28, XP + 9, 5.5, 0); r.rotation.z = -0.08;
      aprilTag(g, XP - 0.4, 51.1, 0, -Math.PI / 2);
    })();

    // barge net: lowest point 76 in, rim near 88 in on the field drawing
    (function () {
      var g = props.net = group(scene);
      var XN = 18.5;
      tube(g, 'prop', M.zinc, [XN, 88.5, -40], [XN, 88.5, 40], 0.6);
      tube(g, 'prop', M.zinc, [XN + 48, 88.5, -40], [XN + 48, 88.5, 40], 0.6);
      var geo = new T.PlaneGeometry(48, 80, 12, 1);
      var pos = geo.attributes.position;
      for (var i = 0; i < pos.count; i++) { var px = pos.getX(i) / 24; pos.setZ(i, -12.5 * (1 - px * px)); }
      geo.computeVertexNormals();
      var n = add(g, geo, M.net, 'prop', [XN + 24, 88.5, 0], false);
      n.rotation.x = -Math.PI / 2; n.castShadow = false;
      n.userData.keepOpacity = true;
      box(g, 'prop', M.alu, 12, 12, 80, XN + 24, 68, 0).userData.keepOpacity = true;
    })();

    // truss, chain and the hanging cage for the climb
    (function () {
      var g = props.truss = group(scene);
      props.trussBeam = box(g, 'prop', M.alu, 70, 12, 12, CX, 68, 0);
      props.chain = tube(g, 'prop', M.zinc, [0, 0, 0], [0, 1, 0], 0.28);
      props.freeCage = cageProp(g);
    })();

    // rule envelopes
    var envelope = group(scene);
    (function () {
      function wire(w, h, d, y, color) {
        var l = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(w, h, d)), new T.LineBasicMaterial({ color: color, transparent: true, opacity: 0.9 }));
        l.position.y = y; l.userData.helper = true; envelope.add(l); return l;
      }
      wire(28, 42, 28, 21, 0xe0a100);
      wire(64, 118, 64, 59, 0xd2452f);
    })();
    envelope.visible = false;

    /* ---------- kinematics ---------- */
    var state = { yp: 24.5, th: 90, hop: -30, eject: 0, climb: 0, coral: 1, algae: 0, fcoral: 0, explode: 0, ink: 130, rc: 0, fl: 0, rcv: 0 };
    var CG = new T.Vector3(0, 10, 0);
    var Tloc = new T.Vector3(), tmpV = new T.Vector3();
    var EXPL = { elev: [0, 16, 0], wrist: [15, 3, 0], funnel: [-17, 13, 0], climb: [0, 3, -17], vision: [0, 0, 0], drive: [0, 0, 0] };

    function applyState() {
      var s = state, t = s.yp - 24.5;
      var c = Math.min(t, 22), s2 = Math.min(Math.max(t - 22, 0), 22), s1 = Math.max(t - 44, 0);
      var e = s.explode;
      st1.position.y = s1; st2.position.y = s1 + s2;
      carriage.position.set(EX, s.yp, 0);
      gElev.position.set(EXPL.elev[0] * e, EXPL.elev[1] * e, 0);
      wrist.position.set(EXPL.wrist[0] * e, EXPL.wrist[1] * e, 0);
      wrist.rotation.z = s.th * D2R;
      gFunnel.position.set(EXPL.funnel[0] * e, EXPL.funnel[1] * e, 0);
      gClimb.position.set(0, EXPL.climb[1] * e, EXPL.climb[2] * e);
      hopper.rotation.z = s.hop * D2R;
      heldCoral.position.x = 10 + s.eject;
      heldCoral.visible = s.coral > 0.5;
      heldAlgae.visible = s.algae > 0.5;
      funnelCoral.visible = s.fcoral > 0.5;
      if (intk) {
        intk.rotation.z = -s.ink * D2R;
        var cx0 = -18 + (-10.6 + 18) * s.rc, cy0 = 24.5 + 0.5774 * (cx0 - 6);
        rampCoral.position.set(cx0 - PV[0], cy0 - PV[1], 0);
        rampCoral.visible = s.rcv > 0.5;
        floorProps.visible = s.fl > 0.5;
      }

      // climb: phase A deploys the fork and strafes in, phase B rotates the cage and lifts
      var k = s.climb, alpha = 90, zr = 0, yr = 0, roll = 0, latched = false;
      var ZA = 1.0;                       // chain line, world z
      if (k > 0) {
        if (k < 0.12) {
          zr = (ZA + ARM - CZ + 10) * (k / 0.12);
        } else if (k < 0.35) {
          var a = (k - 0.12) / 0.23;
          alpha = 90 * (1 - a);
          zr = (ZA + ARM - CZ) + 10 * (1 - a);
        } else {
          var b = (k - 0.35) / 0.65;
          alpha = 108 * b; latched = true;
          var ar = alpha * D2R;
          var ty = CY + 11.1 * Math.cos(ar) + ARM * Math.sin(ar);
          var tz = CZ + 11.1 * Math.sin(ar) - ARM * Math.cos(ar);
          Tloc.set(CX, ty, tz);
          yr = Math.max(0, 27.1 - ty);
          if (yr > 0) roll = Math.atan(-(CG.z - tz) / (CG.y - ty)) * Math.min(1, yr / 3);
          robot.rotation.x = roll;
          tmpV.copy(Tloc).applyEuler(robot.rotation);
          zr = ZA - tmpV.z;
          if (yr > 0) yr = 27.1 - tmpV.y;
        }
      }
      robot.rotation.x = roll;
      robot.position.set(0, yr, zr);
      cam.tz = zr;
      arm.rotation.x = alpha * D2R;
      armCage.visible = latched;
      props.truss.visible = k > 0.02;
      if (k > 0.02) {
        props.trussBeam.position.set(CX, 68, ZA);
        props.freeCage.visible = !latched;
        props.freeCage.position.set(CX, 3.1, ZA);
        var top = new T.Vector3(CX, 27.1 + 1.9, ZA);
        if (latched) { robot.updateMatrixWorld(true); top.set(0, 26.2, 0); armCage.localToWorld(top); }
        var anchor = new T.Vector3(CX, 62, ZA);
        props.chain.position.copy(top).add(anchor).multiplyScalar(0.5);
        props.chain.scale.set(1, top.distanceTo(anchor), 1);
        props.chain.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), anchor.clone().sub(top).normalize());
      }
    }

    /* ---------- poses ---------- */
    var POSES = {
      start:     { yp: 24.5, th: -90, hop: -30, eject: 0, climb: 0, coral: 1, algae: 0, fcoral: 0, prop: null, view: [38, 70, 150, 19] },
      station:   { yp: 24.5, th: -30, hop: -30, eject: 0, climb: 0, coral: 1, algae: 0, fcoral: 1, prop: 'station', view: [68, 66, 215, 30] },
      l2:        { yp: 40.73, th: -35, hop: -30, eject: 2, climb: 0, coral: 1, algae: 0, fcoral: 0, prop: 'reef', reef: 'high', reefZ: -6.47, view: [58, 72, 190, 32] },
      l3:        { yp: 56.6, th: -35, hop: -30, eject: 2, climb: 0, coral: 1, algae: 0, fcoral: 0, prop: 'reef', reef: 'none', reefZ: -6.47, view: [58, 72, 200, 36] },
      l4:        { yp: 87, th: -50, hop: -30, eject: 4, climb: 0, coral: 1, algae: 0, fcoral: 0, prop: 'reef', reef: 'low', reefZ: -6.47, view: [60, 76, 245, 46] },
      algae:     { yp: 62.32, th: 0, hop: -30, eject: 0, climb: 0, coral: 0, algae: 1, fcoral: 0, prop: 'reef', reef: 'none', reefZ: 0, view: [58, 72, 205, 38] },
      processor: { yp: 27.5, th: 0, hop: -30, eject: 0, climb: 0, coral: 0, algae: 1, fcoral: 0, prop: 'processor', view: [50, 68, 185, 24] },
      net:       { yp: 90, th: 75, hop: -30, eject: 0, climb: 0, coral: 0, algae: 1, fcoral: 0, prop: 'net', view: [62, 78, 310, 56] },
      climb:     { yp: 24.5, th: -20, hop: -90, eject: 0, climb: 1, coral: 0, algae: 0, fcoral: 0, prop: 'truss', view: [-52, 72, 225, 36] },
      bstow:     { yp: 24.5, th: -75, hop: -30, eject: 0, climb: 0, coral: 1, algae: 0, fcoral: 0, prop: null, ink: 130, view: [146, 70, 165, 18] },
      floor:     { yp: 24.5, th: -150, hop: -30, eject: 0, climb: 0, coral: 0, algae: 0, fcoral: 0, prop: null, ink: 0, rc: 0, fl: 1, rcv: 0, view: [140, 72, 185, 13] },
      handoff:   { yp: 24.5, th: -150, hop: -30, eject: 0, climb: 0, coral: 0, algae: 0, fcoral: 0, prop: null, ink: 0, rc: 1, fl: 0, rcv: 1, view: [104, 80, 150, 15] },
      bl4:       { yp: 87, th: -50, hop: -30, eject: 4, climb: 0, coral: 1, algae: 0, fcoral: 0, prop: 'reef', reef: 'low', reefZ: -6.47, ink: 130, view: [60, 76, 245, 46] }
    };
    var currentPose = CONCEPT_B ? 'bstow' : 'start';

    var cam = { az: 38 * D2R, pol: 68 * D2R, r: 150, ty: 22, tx: 2, tz: 0 };
    function placeCamera() {
      var sp = Math.sin(cam.pol), cp = Math.cos(cam.pol);
      camera.position.set(cam.tx + cam.r * sp * Math.cos(cam.az), cam.ty + cam.r * cp, cam.tz + cam.r * sp * Math.sin(cam.az));
      camera.lookAt(cam.tx, cam.ty, cam.tz);
    }

    function setProps(p) {
      props.reef.visible = p.prop === 'reef';
      props.station.visible = p.prop === 'station';
      props.processor.visible = p.prop === 'processor';
      props.net.visible = p.prop === 'net';
      props.reefLow.visible = p.reef === 'low';
      props.reefHigh.visible = p.reef === 'high';
      props.reef.position.z = p.reefZ || 0;
      if (!showField) { props.reef.visible = props.station.visible = props.processor.visible = props.net.visible = false; }
    }

    var tween = null, dirty = true, showField = true;
    function requestRender() { dirty = true; }
    function setPose(name, instant) {
      var p = POSES[name]; if (!p) return;
      currentPose = name;
      var keys = ['yp', 'th', 'hop', 'eject', 'climb', 'ink', 'rc'];
      var from = {}, camFrom = { az: cam.az, pol: cam.pol, r: cam.r, ty: cam.ty };
      keys.forEach(function (k) { from[k] = state[k]; });
      var camTo = { az: p.view[0] * D2R, pol: p.view[1] * D2R, r: p.view[2], ty: p.view[3] };
      // keep the turn short
      while (camTo.az - camFrom.az > Math.PI) camTo.az -= 2 * Math.PI;
      while (camTo.az - camFrom.az < -Math.PI) camTo.az += 2 * Math.PI;
      state.coral = p.coral; state.algae = p.algae; state.fcoral = p.fcoral;
      state.fl = p.fl || 0; state.rcv = p.rcv || 0;
      setProps(p);
      var dur = instant ? 0 : (name === 'climb' || from.climb > 0 ? 2600 : 900);
      var t0 = performance.now();
      tween = function (now) {
        var u = dur ? Math.min(1, (now - t0) / dur) : 1;
        var e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        keys.forEach(function (k) { var to = p[k] !== undefined ? p[k] : (k === 'ink' ? 130 : 0); state[k] = from[k] + (to - from[k]) * e; });
        ['az', 'pol', 'r', 'ty'].forEach(function (k) { cam[k] = camFrom[k] + (camTo[k] - camFrom[k]) * e; });
        applyState(); placeCamera(); dirty = true;
        if (u >= 1) { tween = null; if (opts.onPose) opts.onPose(name, measure()); }
      };
      if (instant) tween(t0);
    }

    function measure() {
      // tallest point and reach past the 28 in frame, mechanism only
      scene.updateMatrixWorld(true);
      var b = new T.Box3(), bb = new T.Box3(), any = false;
      meshes.forEach(function (m) {
        var s = m.userData.sub;
        if (s === 'prop' || s === 'piece' || !m.geometry || m.material.name === 'bumper_blue') return;
        if (CONCEPT_B) {
          // exact vertex bounds, since the stowed intake is a rotated outline
          var pa = m.geometry.attributes.position, vv = new T.Vector3();
          for (var i = 0; i < pa.count; i++) { vv.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); if (any) b.expandByPoint(vv); else { b.set(vv.clone(), vv.clone()); any = true; } }
          return;
        }
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        bb.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
        if (any) b.union(bb); else { b.copy(bb); any = true; }
      });
      var rz = robot.position.z, ry = robot.position.y;
      var reach = Math.max(b.max.x - 14, -b.min.x - 14, b.max.z - rz - 14, -(b.min.z - rz) - 14, 0);
      if (reach < 0.3) reach = 0;   // tilted tubes inflate their boxes slightly
      return { height: b.max.y - ry, reach: reach, pivot: state.yp, lift: ry, wrist: state.th };
    }

    /* subsystem isolate */
    var focus = null;
    function setFocus(sub) {
      focus = sub || null;
      meshes.forEach(function (m) {
        var s = m.userData.sub;
        if (s === 'prop' || s === 'piece') return;
        var on = !focus || s === focus;
        m.material.transparent = on ? m.userData.baseTransparent : true;
        m.material.opacity = on ? m.userData.baseOpacity : 0.07;
        m.material.depthWrite = on;
        m.castShadow = on;
        m.children.forEach(function (c) { if (c.userData.edge) c.material.opacity = on ? 0.32 : 0.05; });
      });
      gDrive.children.forEach(function (c) { if (c.userData.decal) c.visible = !focus || focus === 'drive'; });
      cones.forEach(function (c) { c.visible = focus === 'vision'; });
      dirty = true;
    }
    function setExplode(on) {
      var from = state.explode, to = on ? 1 : 0, t0 = performance.now();
      var prev = tween;
      tween = function (now) {
        var u = Math.min(1, (now - t0) / 700);
        state.explode = from + (to - from) * (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
        applyState(); dirty = true;
        if (u >= 1) tween = null;
      };
      if (prev) prev(performance.now() + 1e6);
    }
    function setEnvelope(on) { envelope.visible = !!on; dirty = true; }
    function setField(on) { showField = !!on; setProps(POSES[currentPose]); dirty = true; }
    function setView(az, pol) { cam.az = az * D2R; cam.pol = pol * D2R; placeCamera(); dirty = true; }

    function setTheme(bg, floor) {
      scene.background = new T.Color(bg);
      ground.material.color.set(floor);
      dirty = true;
    }

    /* ---------- orbit ---------- */
    var ptrs = {}, pinch = 0;
    canvas.addEventListener('pointerdown', function (e) { ptrs[e.pointerId] = [e.clientX, e.clientY]; try { canvas.setPointerCapture(e.pointerId); } catch (err) {} });
    canvas.addEventListener('pointermove', function (e) {
      var p = ptrs[e.pointerId]; if (!p) return;
      var ids = Object.keys(ptrs);
      if (ids.length === 1) {
        cam.az += (e.clientX - p[0]) * 0.0085;
        cam.pol = Math.min(1.54, Math.max(0.12, cam.pol - (e.clientY - p[1]) * 0.0065));
      } else if (ids.length === 2) {
        ptrs[e.pointerId] = [e.clientX, e.clientY];
        var a = ptrs[ids[0]], b = ptrs[ids[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) cam.r = Math.min(520, Math.max(60, cam.r * pinch / d));
        pinch = d;
      }
      ptrs[e.pointerId] = [e.clientX, e.clientY];
      placeCamera(); dirty = true;
    });
    function up(e) { delete ptrs[e.pointerId]; pinch = 0; }
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    // plain scrolling belongs to the page
    canvas.addEventListener('wheel', function (e) {
      if (!e.ctrlKey && !e.metaKey) return; e.preventDefault();
      cam.r = Math.min(520, Math.max(60, cam.r * (1 + Math.sign(e.deltaY) * 0.08)));
      placeCamera(); dirty = true;
    }, { passive: false });

    function resize() {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      dirty = true;
    }
    if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas); else window.addEventListener('resize', resize);

    function frame(now) {
      if (tween) tween(now);
      if (dirty && canvas.clientWidth) { renderer.render(scene, camera); dirty = false; }
      requestAnimationFrame(frame);
    }

    setTheme(opts.bg || '#e9eef1', opts.floor || '#596069');
    applyState(); setPose(CONCEPT_B ? 'bstow' : 'start', true); resize();
    requestAnimationFrame(frame);

    return {
      setPose: setPose, setFocus: setFocus, setExplode: setExplode, setEnvelope: setEnvelope, setField: setField,
      setView: setView, setTheme: setTheme, measure: measure, poses: POSES,
      three: { scene: scene, camera: camera, renderer: renderer, robot: robot, grid: grid, envelope: envelope, cones: cones, cam: cam, placeCamera: placeCamera,
        render: function () { renderer.render(scene, camera); } }
    };
  }

  window.KBViewer = { build: buildViewer };
})();

