/* The 3D stage: one canvas that moves between chapters.
   Needs three.js r128 (window.THREE) and field.js (window.buildField).
   CAD axes everywhere: inches, X forward, Y left, Z up.
   To show the 2027 robot, replace data/robot.json and the JOINTS block below. */
(function () {
  'use strict';
  var T = window.THREE, D2R = Math.PI / 180;

  // ---- JOINTS: what moves on this robot, from its CAD ----
  var PIV_W = [4.5, 0, 24.5], PIV_F = [-13.5, 0, 16], PIV_T = [0, -7.1, 27.5];
  var GROUPS = ['frame', 'stage_a', 'stage_b', 'carriage', 'wrist', 'fork', 'tray'];
  var APART = [[0, 0, 0], [0, 0, 30], [30, 0, 30], [-26, 0, 40], [-34, 0, 2], [0, 40, 0], [0, 0, -14]];
  function m4() { return new T.Matrix4(); }
  function about(p, rot) { return m4().makeTranslation(p[0], p[1], p[2]).multiply(rot).multiply(m4().makeTranslation(-p[0], -p[1], -p[2])); }
  function joints(M, s) {
    M.stage_a.makeTranslation(0, 0, s.c / 3); M.stage_b.makeTranslation(0, 0, 2 * s.c / 3); M.carriage.makeTranslation(0, 0, s.c);
    M.wrist.copy(m4().makeTranslation(0, 0, s.c).multiply(about(PIV_W, m4().makeRotationY((-s.th - 90) * D2R))));
    M.fork.copy(about(PIV_F, m4().makeRotationY((s.psi - 90) * D2R)));
    M.tray.copy(about(PIV_T, m4().makeRotationX(s.tray * D2R)));
  }
  // ---- end JOINTS ----

  window.makeStage = function (canvas, on) {
    on = on || {};
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    var scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 2, 6000);
    scene.add(new T.HemisphereLight(0xffffff, 0x7a746a, 0.9));
    var sun = new T.DirectionalLight(0xffffff, 1.1); sun.position.set(80, 160, 120); scene.add(sun);
    var fill = new T.DirectionalLight(0xffffff, 0.4); fill.position.set(-120, 60, -90); scene.add(fill);

    // CAD axes to three.js axes
    var root = new T.Group(); root.matrixAutoUpdate = false;
    root.matrix.set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1); scene.add(root);
    var robot = new T.Group(); robot.matrixAutoUpdate = false; root.add(robot);

    // soft shadow under the robot
    var sc = document.createElement('canvas'); sc.width = sc.height = 128;
    var sx = sc.getContext('2d'), gr = sx.createRadialGradient(64, 64, 18, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 128, 128);
    var shadow = new T.Mesh(new T.PlaneGeometry(64, 64), new T.MeshBasicMaterial({ map: new T.CanvasTexture(sc), transparent: true, depthWrite: false, fog: false }));
    shadow.position.z = 0.3; root.add(shadow);

    var S = [], GG = [], M = {}, meshes = [], samples = {}, dirty = true, loaded = false;
    var state = { c: 0, th: -90, psi: 90, tray: 0, apart: 0 }, place = { x: 0, y: 0, h: 0, tip: 0, lift: 0 }, side = 0, rise = 0;
    GROUPS.forEach(function (g) { M[g] = new T.Matrix4(); });

    function apply() {
      joints(M, state);
      GG.forEach(function (G) { GROUPS.forEach(function (g) { G[g].matrix.copy(M[g]); G[g].matrixWorldNeedsUpdate = true; }); });
      S.forEach(function (s, i) { s.position.set(APART[i][0] * state.apart, APART[i][1] * state.apart, APART[i][2] * state.apart); });
      if (on.change) on.change(state);
      dirty = true;
    }
    function put() {
      var m = m4().makeTranslation(place.x, place.y, place.lift).multiply(m4().makeRotationZ(place.h));
      if (place.tip) m.multiply(about([0, -11.2, 0], m4().makeRotationX(place.tip * D2R)));   // over the right-hand wheels
      robot.matrix.copy(m); robot.matrixWorldNeedsUpdate = true;
      shadow.position.x = place.x; shadow.position.y = place.y; dirty = true;
    }
    function measure() {
      var top = 0, reach = 0, v = new T.Vector3();
      GROUPS.forEach(function (g) {
        var s = samples[g]; if (!s) return;
        for (var i = 0; i < s.length; i += 3) {
          v.set(s[i], s[i + 1], s[i + 2]).applyMatrix4(M[g]);
          if (v.z > top) top = v.z;
          if (g !== 'frame') reach = Math.max(reach, Math.abs(v.x) - 14, Math.abs(v.y) - 14);
        }
      });
      return { top: top, reach: Math.max(0, reach) };
    }

    // ---- camera ----
    var cam = { az: 40, el: 14, d: 190, x: 0, y: 40, z: 0 }, anim = null, still = window.matchMedia('(prefers-reduced-motion: reduce)');
    function aim() {
      var a = cam.az * D2R, e = cam.el * D2R;
      var cw = canvas.clientWidth, ch = canvas.clientHeight;
      if ((side || rise) && cw) camera.setViewOffset(cw, ch, -cw * side, ch * rise, cw, ch); else if (camera.view) { camera.view = null; if (cw) camera.aspect = cw / ch; camera.updateProjectionMatrix(); }
      var d = cam.d * (camera.aspect < 0.9 ? 0.9 / camera.aspect : 1);   // step back on narrow screens
      camera.position.set(cam.x + d * Math.cos(e) * Math.cos(a), cam.y + d * Math.sin(e), cam.z + d * Math.cos(e) * Math.sin(a));
      camera.lookAt(cam.x, cam.y, cam.z); dirty = true;
    }
    // Where the robot lands on the canvas, in pixels: left, top, right, bottom.
    var cv = new T.Vector3();
    function shadowBox() {
      var b = [1e9, 1e9, -1e9, -1e9], w = canvas.clientWidth, h = canvas.clientHeight; camera.updateMatrixWorld();
      meshes.forEach(function (m) {
        var g = m.geom.boundingBox || (m.geom.computeBoundingBox(), m.geom.boundingBox);
        for (var i = 0; i < 8; i++) {
          cv.set(i & 1 ? g.max.x : g.min.x, i & 2 ? g.max.y : g.min.y, i & 4 ? g.max.z : g.min.z).applyMatrix4(m.mesh.matrixWorld).project(camera);
          var x = (cv.x + 1) / 2 * w, y = (1 - cv.y) / 2 * h; b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)];
        }
      });
      return b;
    }
    // Put the whole robot in the middle of a box on the canvas. k from 0 to 1 is how strictly: 0 leaves the camera as look() set it.
    function fit(box, k) {
      var w = canvas.clientWidth, h = canvas.clientHeight, d0 = cam.d, s0 = side, r0 = rise, b; if (!w || !k) return;
      side = rise = 0; root.updateMatrixWorld(true);
      for (var n = 0; n < 3; n++) { aim(); b = shadowBox(); cam.d *= Math.max((b[2] - b[0]) / (box[2] - box[0]), (b[3] - b[1]) / (box[3] - box[1])); }
      aim(); b = shadowBox();
      var s = ((box[0] + box[2]) - (b[0] + b[2])) / 2 / w, r = ((b[1] + b[3]) - (box[1] + box[3])) / 2 / h;
      cam.d = d0 + (cam.d - d0) * k; side = s0 + (s - s0) * k; rise = r0 + (r - r0) * k; aim();
    }
    function view(to, ms) {
      var from = Object.assign({}, cam), end = Object.assign({ x: 0, z: 0 }, to), t0 = performance.now();
      while (end.az - from.az > 180) end.az -= 360; while (from.az - end.az > 180) end.az += 360;
      ms = still.matches ? 1 : ms === undefined ? 900 : ms || 1;
      anim = function (now) {
        var k = Math.min(1, Math.max(0, (now - t0) / ms)); k = k * k * (3 - 2 * k);
        Object.keys(end).forEach(function (n) { cam[n] = from[n] + (end[n] - from[n]) * k; }); aim(); if (k >= 1) anim = null;
      };
    }
    var ptr = {}, moved = 0, pinch = 0;
    canvas.addEventListener('pointerdown', function (e) { ptr[e.pointerId] = [e.clientX, e.clientY]; moved = 0; pinch = 0; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} });
    canvas.addEventListener('pointermove', function (e) {
      var p = ptr[e.pointerId]; if (!p) return; var ids = Object.keys(ptr), dx = e.clientX - p[0], dy = e.clientY - p[1];
      moved += Math.abs(dx) + Math.abs(dy); ptr[e.pointerId] = [e.clientX, e.clientY]; anim = null;
      if (ids.length === 1) { cam.az += dx * 0.45; if (e.pointerType !== 'touch') cam.el = Math.max(2, Math.min(85, cam.el + dy * 0.35)); }
      else { var a = ptr[ids[0]], b = ptr[ids[1]], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / g); pinch = g; }
      aim();
    });
    function up(e) { if (ptr[e.pointerId] && moved < 6 && e.type === 'pointerup') pick(e); delete ptr[e.pointerId]; pinch = 0; }
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    function zoom(f) { cam.d = Math.max(60, Math.min(900, cam.d * f)); anim = null; aim(); }
    // plain scrolling belongs to the page; hold ctrl (or pinch a trackpad) to zoom
    canvas.addEventListener('wheel', function (e) { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(Math.exp(e.deltaY * 0.004)); }, { passive: false });
    canvas.addEventListener('keydown', function (e) {
      var k = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }[e.key];
      if (k) { e.preventDefault(); anim = null; cam.az += k[0]; cam.el = Math.max(2, Math.min(85, cam.el + k[1])); aim(); }
      if (e.key === '+' || e.key === '=') zoom(0.88); if (e.key === '-') zoom(1.14);
    });

    // ---- picking a part, or an algae on the reef ----
    var ray = new T.Raycaster(), hl = null, hlMat = new T.MeshBasicMaterial({ color: 0x1846b8, transparent: true, opacity: 0.7, depthTest: false });
    function unmark() { if (hl) { hl.parent.remove(hl); hl.geometry.dispose(); hl = null; dirty = true; } }
    function pick(e) {
      var r = canvas.getBoundingClientRect();
      ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera);
      if (mode === 'reef' && F) {
        var b = ray.intersectObjects(F.reefAlgae.filter(function (o) { return o.visible; }))[0];
        if (b && on.algae) on.algae(F.reefAlgae.indexOf(b.object)); return;
      }
      if (!on.pick || !on.pickable || !on.pickable()) return;
      unmark();
      var h = ray.intersectObjects(meshes.filter(function (m) { return S[m.sub].visible && m.mesh.material.opacity > 0.2; }).map(function (m) { return m.mesh; }))[0];
      if (!h) return on.pick(null);
      var me = meshes[h.object.userData.i], p = me.parts.filter(function (q) { return h.faceIndex >= q.t0 && h.faceIndex < q.t0 + q.nt; })[0];
      if (!p) return on.pick(null);
      var g = new T.BufferGeometry(); g.setAttribute('position', me.geom.getAttribute('position'));
      g.setIndex(new T.BufferAttribute(me.geom.index.array.slice(p.t0 * 3, (p.t0 + p.nt) * 3), 1));
      hl = new T.Mesh(g, hlMat); hl.renderOrder = 9; GG[me.sub][me.group].add(hl); dirty = true;
      on.pick({ label: p.l, sub: subs[me.sub] });
    }

    // ---- the field ----
    var F = null, mode = 'robot', held = null, ball = null, ghost = null, scored = [], path = null;
    function field() {
      if (F) return;
      F = window.buildField(T, new T.MeshStandardMaterial({ color: new T.Color('#6d7278').convertSRGBToLinear(), roughness: 1 }));
      root.add(F.group); F.group.visible = false;
    }
    function hold() {
      if (held || !GG[2]) return; field();
      held = F.makeCoral(); held.position.set(PIV_W[0], 0, PIV_W[2] - 11); held.visible = false; GG[2].wrist.add(held);
      ball = F.makeAlgae(); ball.position.set(-8.3, 0, 9.8); ball.visible = false; GG[2].wrist.add(ball);   // gripped by the claw, wrist stowed
    }
    function setMode(m) {
      mode = m; endBuild(); unspot(); if (m !== 'robot') field();
      if (F) { F.group.visible = m !== 'robot'; F.reefAlgae.forEach(function (o) { o.visible = true; }); }
      robot.visible = shadow.visible = m !== 'reef';
      place.x = place.y = place.h = place.tip = place.lift = 0; put(); clearScored(); if (path) { path.parent.remove(path); path = null; }
      if (held) held.visible = ball.visible = false; if (ghost) ghost.visible = false; sight(null); zones([]); cage(null); unmark(); dirty = true;
    }
    function clearScored() { scored.forEach(function (o) { o.parent.remove(o); }); scored = []; }

    // ---- the field coming out of the page's own yellow: 0 hides it, 1 shows all of it, null switches this off ----
    function haze(k) {
      if (k === null) { if (scene.fog) { scene.fog = null; if (F && mode !== 'robot') F.group.visible = true; dirty = true; } return; }
      if (!scene.fog) scene.fog = new T.Fog(getComputedStyle(canvas.parentNode).getPropertyValue('--play') ? tint() : 0xffc917, 1, 2);
      field(); F.group.visible = k > 0; var far = k >= 1 ? 1e6 : 60 + k * k * 1100; scene.fog.near = k >= 1 ? 9e5 : far - 60 - 240 * k; scene.fog.far = far; dirty = true;
    }
    function tint() { var e = document.createElement('i'); e.style.color = 'var(--play)'; canvas.parentNode.append(e); var c = getComputedStyle(e).color; e.remove(); return new T.Color(c); }
    // draw everything once, out of sight, so nothing has to be prepared in the middle of scrolling
    function warm() { size(); haze(.5); held.visible = ball.visible = true; F.group.visible = true; renderer.render(scene, camera); held.visible = ball.visible = false; dirty = true; }

    // ---- the camera's view: a wedge on the field, a line to the tag it reads, and a number over the tag it wants ----
    var eye = null;
    function sign(id) {
      var c = document.createElement('canvas'); c.width = 128; c.height = 128; var g = c.getContext('2d');
      g.fillStyle = '#1846b8'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '700 72px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(id, 64, 69);
      var o = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false, toneMapped: false })); o.scale.set(20, 20, 1); return o;
    }
    function sight(o) {
      if (!o) { if (eye) eye.g.visible = false; return; }
      var A = window.TAGS; field();
      if (!eye) {
        eye = { g: new T.Group(), signs: {} }; root.add(eye.g);
        var R = A.CAM.range / 0.0254, w = A.CAM.hf * D2R, geo = new T.CircleGeometry(R, 40, -w / 2, w);
        eye.wedge = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xffc917, transparent: true, opacity: 0.3, depthWrite: false, side: T.DoubleSide })); eye.g.add(eye.wedge);
        eye.line = new T.Mesh(new T.CylinderGeometry(0.9, 0.9, 1, 8), new T.MeshBasicMaterial({ color: 0xffffff })); eye.g.add(eye.line);
        A.TAGS.forEach(function (t) {
          var c = document.createElement('canvas'); c.width = c.height = 100; var g = c.getContext('2d');
          g.fillStyle = '#fff'; g.fillRect(0, 0, 100, 100); g.fillStyle = '#111'; g.fillRect(10, 10, 80, 80); g.fillStyle = '#fff';
          A.BITS[t.id].forEach(function (r, j) { for (var i = 0; i < r.length; i++) if (r[i] === '1') g.fillRect(10 + i * 10, 20 + j * 10, 10, 10); });
          var m = new T.Mesh(new T.PlaneGeometry(8.125, 8.125), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c) })), f = F.tags[t.id];
          m.quaternion.setFromRotationMatrix(m4().makeBasis(new T.Vector3(0, -1, 0), new T.Vector3(0, 0, 1), new T.Vector3(-1, 0, 0))); m.position.set(-0.45, 0, f.z); f.frame.add(m);
          var s = sign(t.id); s.position.set(t.x / 0.0254 + 16 * Math.cos(t.a), t.y / 0.0254 + 16 * Math.sin(t.a), 30); eye.g.add(s); eye.signs[t.id] = s;
        });
      }
      eye.g.visible = true; var z = A.CAM.z / 0.0254, k = A.CAM.fwd / 0.0254, a = new T.Vector3(o.x + k * Math.cos(o.h), o.y + k * Math.sin(o.h), z);
      eye.wedge.position.set(a.x, a.y, 1); eye.wedge.rotation.z = o.h;
      Object.keys(eye.signs).forEach(function (id) { eye.signs[id].visible = +id === o.want; });
      eye.line.visible = !!o.seen && !!o.want;
      if (eye.line.visible) {
        var t = A.tag(o.seen), b = new T.Vector3(t.x / 0.0254, t.y / 0.0254, F.tags[o.seen].z), d = b.clone().sub(a);
        eye.line.scale.y = d.length(); eye.line.position.copy(a).add(b).multiplyScalar(0.5); eye.line.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
        eye.line.material.color.set(o.used ? 0xffffff : 0xff5a4a);
      }
      dirty = true;
    }

    // ---- for driving: boxes on the carpet, a thrown ball, and a cage that turns with the climber's fork ----
    var boxes = [], tossed = null, turned = null;
    function zones(list) {
      if (!list.length && !boxes.length) return; field();
      list.forEach(function (z, i) {
        var b = boxes[i] || (boxes[i] = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, depthWrite: false }))); if (!b.parent) root.add(b);
        b.visible = true; b.scale.set(z[2], z[3], 1); b.position.set(z[0] + z[2] / 2, z[1] + z[3] / 2, 0.8); b.material.color.set(z[4] ? 0x33d17a : 0x2f62d8); b.material.opacity = z[4] ? 0.85 : 0.5;
      });
      for (var i = list.length; i < boxes.length; i++) boxes[i].visible = false; dirty = true;
    }
    function toss(a, b) { field(); if (tossed) root.remove(tossed.o); tossed = { o: F.makeAlgae(), a: a, b: b, t: performance.now() }; root.add(tossed.o); }
    function fly(now) {
      var k = Math.min(1, (now - tossed.t) / 650), a = tossed.a, b = tossed.b; tossed.o.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k + 70 * k * (1 - k) * (b[2] > 50 ? 1 : 0)); dirty = true;
      if (k >= 1) { root.remove(tossed.o); tossed = null; }
    }
    // y picks the cage, psi is the fork's angle above level. The cage turns about the fork's hinge; its chain follows.
    function cage(y, psi, lift) {
      if (y === null) { if (turned) { turned.g.position.set(345.44, turned.y, 0); turned.g.rotation.y = 0; line(turned, 0); turned = null; dirty = true; } return; }
      field(); turned = F.cages.filter(function (c) { return Math.abs(c.y - y) < 1; })[0]; var a = -psi * D2R, hx = 320.9 + 13.5, x = 345.44 - hx, z = -16;
      turned.g.rotation.y = a; turned.g.position.set(hx + x * Math.cos(a) + z * Math.sin(a), turned.y, 16 + (lift || 0) - x * Math.sin(a) + z * Math.cos(a)); line(turned, a); dirty = true;
    }
    function line(c, a) {   // the chain, from the cage's top to the truss, in the cage's own turned axes
      var dx = 345.44 - c.g.position.x, dz = 62 - c.g.position.z, e = new T.Vector3(dx * Math.cos(a) - dz * Math.sin(a), 0, dx * Math.sin(a) + dz * Math.cos(a)), s = new T.Vector3(0, 0, 27.5), d = e.clone().sub(s);
      c.chain.scale.y = d.length() / 34.5; c.chain.position.copy(s).add(e).multiplyScalar(0.5); c.chain.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    }

    // ---- load the robot, with real progress ----
    var subs = [], partList = [];
    function load(progress) {
      return fetch('data/robot.json').then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        var total = 4.1e6, got = 0, rd = r.body.getReader(), bits = [];
        return (function next() { return rd.read().then(function (x) { if (x.done) return new Blob(bits).text(); bits.push(x.value); got += x.value.length; progress(Math.min(99, got / total * 100)); return next(); }); })();
      }).then(function (t) {
        var J = JSON.parse(t), s = atob(J.gz), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
        return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().then(function (b) { build(J, b); });
      });
    }
    function build(J, buf) {
      subs = J.subs;
      subs.forEach(function () { var s = new T.Group(), G = {}; S.push(s); GG.push(G); robot.add(s); GROUPS.forEach(function (g) { var o = new T.Group(); o.matrixAutoUpdate = false; G[g] = o; s.add(o); }); });
      var P = new Int16Array(buf, 0, J.idx_offset / 2);
      J.meshes.forEach(function (m, i) {
        var pos = new Float32Array(m.nv * 3); for (var k = 0; k < pos.length; k++) pos[k] = P[m.v0 * 3 + k] * J.q;
        var idx = m.w === 2 ? new Uint16Array(buf, J.idx_offset + m.i0, m.ni) : new Uint32Array(buf, J.idx_offset + m.i0, m.ni);
        var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(new T.BufferAttribute(idx, 1)); g.computeVertexNormals();
        var a = m.color[3], clear = a < 0.99;
        var mat = new T.MeshStandardMaterial({ color: new T.Color(m.color[0], m.color[1], m.color[2]).convertSRGBToLinear(), metalness: 0.15, roughness: 0.62, transparent: clear, opacity: clear ? Math.max(0.35, a) : 1, side: clear ? T.DoubleSide : T.FrontSide, depthWrite: !clear, fog: false });
        var mesh = new T.Mesh(g, mat); mesh.userData.i = i; GG[m.sub][m.group].add(mesh);
        meshes.push({ sub: m.sub, group: m.group, geom: g, mesh: mesh, clear: clear, op: mat.opacity, parts: [], all: g.index });
        var q = samples[m.group] || (samples[m.group] = []); for (var n = 0; n < m.nv; n += 7) q.push(pos[n * 3], pos[n * 3 + 1], pos[n * 3 + 2]);
      });
      partList = J.parts; J.parts.forEach(function (p, i) { p.i = i; meshes[p.m].parts.push(p); });
      loaded = true; hold(); apply(); put();
    }

    // Fade everything except one subsystem (by index). null shows the whole robot.
    function focus(i) {
      meshes.forEach(function (m) {
        var off = i !== null && m.sub !== i, mt = m.mesh.material;
        mt.transparent = off || m.clear; mt.opacity = off ? 0.2 : m.op; mt.depthWrite = !off && !m.clear; mt.needsUpdate = true;
      });
      unmark(); dirty = true;
    }

    // ---- show some parts where they sit: want(part) picks them, solo hides everything else, still keeps the camera where it is ----
    var spotted = false;
    function material() { return NEW || (NEW = new T.MeshStandardMaterial({ color: new T.Color('#1846b8').convertSRGBToLinear(), roughness: 0.55, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, side: T.DoubleSide, fog: false })); }
    function unspot() { if (!spotted) return; spotted = false; clearNew(); meshes.forEach(function (m) { m.mesh.visible = true; }); plates.forEach(function (o) { o.visible = true; }); focus(null); }
    function spot(want, o) {
      o = o || {}; endBuild(); unspot(); spotted = true; unmark(); var box = new T.Box3(), v = new T.Vector3(), hits = 0;
      meshes.forEach(function (m) {
        var now = cut(m, function (q) { if (!want({ k: q.k, l: q.l, sub: subs[m.sub] })) return false; hits++; return true; }), mt = m.mesh.material;
        m.mesh.visible = !o.solo; mt.transparent = true; mt.opacity = 0.13; mt.depthWrite = false; mt.needsUpdate = true; if (!now) return;
        for (var i = 0; i < now.count; i += 3) box.expandByPoint(v.fromBufferAttribute(m.geom.getAttribute('position'), now.getX(i)).applyMatrix4(M[m.group]));
        var g = new T.BufferGeometry(); g.setAttribute('position', m.geom.getAttribute('position')); g.setAttribute('normal', m.geom.getAttribute('normal')); g.setIndex(now);
        var x = new T.Mesh(g, material()); GG[m.sub][m.group].add(x); newMesh.push(x);
      });
      plates.forEach(function (p) { p.visible = false; }); shadow.visible = !o.solo; dirty = true; if (!hits || o.still) return hits;
      var c = box.getCenter(new T.Vector3()), r = box.getSize(new T.Vector3()).length() / 2, k = o.solo ? 0 : r < 8 ? 0.1 : 0.35, d = o.solo ? Math.max(5, r * 4.6) : Math.max(r < 8 ? 62 : 100, Math.min(170, r * 4.5));
      view({ az: (c.y > 2 ? -1 : 1) * (c.x < -5 ? 142 : 38), el: 20, d: d, x: c.x * (1 - k), y: c.z * (1 - k) + 20 * k, z: -c.y * (1 - k) }, o.ms); return hits;
    }

    // ---- step-by-step assembly: steps[] and fasteners come from data/assembly.json and data/fasteners.json ----
    var asm = null, newMesh = [], fast = [], NEW = null, FAST = null, FASTNEW = null;
    function endBuild() {
      if (!asm) return; asm = null;
      meshes.forEach(function (m) { m.geom.setIndex(m.all); m.mesh.visible = true; }); plates.forEach(function (o) { o.visible = true; });
      clearNew(); fast.forEach(function (f) { f.parent.remove(f); }); fast = []; dirty = true;
    }
    function clearNew() { newMesh.forEach(function (o) { o.parent.remove(o); o.geometry.dispose(); }); newMesh = []; }
    function build1(set, F) {
      endBuild(); unspot(); asm = { p: {}, f: {}, steps: set.steps };
      material(); if (!FAST) { var c = function (h) { return new T.Color(h).convertSRGBToLinear(); };
        FAST = new T.MeshStandardMaterial({ color: c('#2b2f36'), roughness: 0.5, metalness: 0.4 }); FASTNEW = new T.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, opacity: 0.95 }); }
      set.base.forEach(function (i) { asm.p[i] = -1; }); set.basef.forEach(function (i) { asm.f[i] = -1; });
      set.steps.forEach(function (q, n) { q.p.forEach(function (i) { asm.p[i] = n; }); q.f.forEach(function (i) { asm.f[i] = n; }); });
      var unit = new T.CylinderGeometry(1, 1, 1, 8), up = new T.Vector3(0, 1, 0);
      Object.keys(asm.f).forEach(function (k) {
        var it = F.items[k], h = meshes[partList[it[9][0]].m], len = it[7], q = new T.Mesh(unit, FAST);
        q.position.set(it[1] + it[4] * len / 2, it[2] + it[5] * len / 2, it[3] + it[6] * len / 2); q.quaternion.setFromUnitVectors(up, new T.Vector3(it[4], it[5], it[6]));
        q.userData = { n: asm.f[k], r: Math.max(0.07, it[8] * 0.7), len: len }; GG[h.sub][h.group].add(q); fast.push(q);
      });
    }
    function cut(m, want) {
      var n = 0; m.parts.forEach(function (q) { if (want(q)) n += q.nt * 3; }); if (!n) return null;
      var a = new m.all.array.constructor(n), o = 0; m.parts.forEach(function (q) { if (want(q)) { a.set(m.all.array.subarray(q.t0 * 3, (q.t0 + q.nt) * 3), o); o += q.nt * 3; } }); return new T.BufferAttribute(a, 1);
    }
    function buildStep(n, ms) {
      if (!asm) return; clearNew(); var box = new T.Box3(), all = new T.Box3(), v = new T.Vector3(), p = asm.steps[n].pose || {};
      tw = null; Object.assign(state, { c: p.c || 0, th: p.th === undefined ? -90 : p.th, psi: p.psi === undefined ? 90 : p.psi, tray: p.tray || 0, apart: 0 }); apply();
      meshes.forEach(function (m) {
        var old = cut(m, function (q) { return asm.p[q.i] < n; }), now = cut(m, function (q) { return asm.p[q.i] === n; });
        m.mesh.visible = !!old; if (old) m.geom.setIndex(old);
        [[old, all], [now, box]].forEach(function (b) { if (b[0]) for (var i = 0; i < b[0].count; i += 5) b[1].expandByPoint(v.fromBufferAttribute(m.geom.getAttribute('position'), b[0].getX(i)).applyMatrix4(M[m.group])); });
        if (now) { var g = new T.BufferGeometry(); g.setAttribute('position', m.geom.getAttribute('position')); g.setAttribute('normal', m.geom.getAttribute('normal')); g.setIndex(now); var o = new T.Mesh(g, NEW); GG[m.sub][m.group].add(o); newMesh.push(o); }
      });
      fast.forEach(function (q) { var u = q.userData, is = u.n === n, k = u.r * (is ? 1.7 : 1); q.visible = u.n <= n; q.material = is ? FASTNEW : FAST; q.renderOrder = is ? 20 : 0; q.scale.set(k, u.len + (is ? 0.12 : 0), k); });
      plates.forEach(function (o) { o.visible = meshes.some(function (m) { return m.sub === subs.indexOf('Bumpers') && m.parts.some(function (q) { return asm.p[q.i] <= n; }); }); });
      if (box.isEmpty()) box = all; if (box.isEmpty()) return;
      var c = box.getCenter(v), rad = box.getSize(new T.Vector3()).length() / 2, side = c.y > 2 ? -1 : 1;
      view({ az: side * (c.x < -5 ? 142 : 38), el: 24, d: Math.max(34, Math.min(170, rad * 3.6)), x: c.x, y: c.z, z: -c.y }, ms); dirty = true;
    }

    // ---- the team number on both side bumpers (a transparent picture, or null for none) ----
    var plates = [];
    function number(url, aspect) {
      plates.forEach(function (o) { o.parent.remove(o); }); plates = []; if (!url || !loaded) return;
      var bi = subs.indexOf('Bumpers'), b = new T.Box3(); if (bi < 0) return;
      meshes.forEach(function (m) { if (m.sub === bi) { m.geom.computeBoundingBox(); b.union(m.geom.boundingBox); } });
      var h = (b.max.z - b.min.z) * 0.72, w = h * aspect, mat = new T.MeshBasicMaterial({ map: new T.TextureLoader().load(url, function () { dirty = true; }), transparent: true, polygonOffset: true, polygonOffsetFactor: -2, fog: false });
      [[0, b.min.y - 0.06, 0], [0, b.max.y + 0.06, Math.PI], [b.max.x + 0.06, 0, Math.PI / 2], [b.min.x - 0.06, 0, -Math.PI / 2]].forEach(function (q) {
        var o = new T.Mesh(new T.PlaneGeometry(w, h), mat); o.rotation.order = 'ZXY'; o.rotation.set(Math.PI / 2, 0, q[2]); o.position.set(q[0], q[1], (b.max.z + b.min.z) / 2); GG[bi].frame.add(o); plates.push(o);
      });
    }

    var tw = null;
    function pose(p, ms) {
      var a = Object.assign({}, state), t0 = performance.now(); ms = still.matches ? 1 : ms === undefined ? 900 : ms || 1;
      tw = function (now) {
        var k = Math.min(1, Math.max(0, (now - t0) / ms)); k = k * k * (3 - 2 * k);
        Object.keys(p).forEach(function (n) { state[n] = a[n] + (p[n] - a[n]) * k; }); if (k >= 1) tw = null; apply();
      };
    }

    function size() {
      var w = canvas.clientWidth, h = canvas.clientHeight, r = renderer.getPixelRatio(); if (!w || !h) return;
      if (canvas.width !== Math.floor(w * r) || canvas.height !== Math.floor(h * r)) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); aim(); }
    }
    function frame(now) {
      requestAnimationFrame(frame); size(); if (tw) tw(now); if (anim) anim(now); if (tossed) fly(now); if (on.tick) on.tick(now);
      if (dirty && canvas.clientWidth) { renderer.render(scene, camera); dirty = false; }
    }
    aim(); requestAnimationFrame(frame);

    return {
      // jump the camera without easing, for scrolling
      look: function (o) { anim = null; Object.assign(cam, o); aim(); },
      // slide the picture sideways, as a share of its width, to leave room for words
      side: function (v, up) { side = v; rise = up || 0; aim(); }, fit: fit,
      build: build1, buildStep: buildStep, endBuild: endBuild, number: number,
      load: load, pose: pose, view: view, focus: focus, mode: setMode, measure: measure, state: state,
      ready: function () { return loaded; },
      set: function (o) { tw = null; Object.assign(state, o); apply(); },
      place: function (o) { Object.assign(place, o); put(); },
      follow: function (x, y) { if (!anim) { cam.x = x; cam.z = -y; aim(); } },
      hold: function (v) { hold(); if (held) held.visible = v; dirty = true; },
      ball: function (v) { hold(); if (ball) ball.visible = v; dirty = true; },
      // where the code thinks the robot is: a pale box, or null to hide it
      ghost: function (o) {
        if (!ghost && o) { ghost = new T.Mesh(new T.BoxGeometry(34.5, 34.5, 30), new T.MeshBasicMaterial({ color: 0x9db8ff, transparent: true, opacity: 0.5, depthWrite: false })); root.add(ghost); }
        if (ghost) { ghost.visible = !!o; if (o) { ghost.position.set(o.x, o.y, 15); ghost.rotation.z = o.h; } } dirty = true;
      },
      spot: spot, unspot: function () { unspot(); shadow.visible = true; },
      haze: haze, warm: warm, quality: function (r) { if (renderer.getPixelRatio() > r) renderer.setPixelRatio(r); },
      sight: sight, zones: zones, toss: toss, cage: cage,
      algae: function (list) { field(); F.reefAlgae.forEach(function (o, i) { o.visible = list[i]; }); dirty = true; },
      scored: function (list) { clearScored(); list.forEach(function (e) { var o = F.scoredAt(e.branch, e.level); if (o) scored.push(o); }); dirty = true; },
      path: function (pts) { field(); if (path) path.parent.remove(path); path = new T.Line(new T.BufferGeometry().setFromPoints(pts.map(function (p) { return new T.Vector3(p[0], p[1], 0.6); })), new T.LineBasicMaterial({ color: 0xffc917 })); F.group.add(path); dirty = true; }
    };
  };
})();
