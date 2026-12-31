/* =========================================================================
   Doly (دولي) — the 3D dolphin guide for the games tab.
   Stage one: a real WebGL dolphin, a water-islands scene, sound feedback,
   reward reactions and an end-of-game celebration. Game content and rules
   are untouched: this file only watches the game stage and reacts to it.
   ========================================================================= */
(function () {
  "use strict";
  if (window.__dolyLoaded) return;
  window.__dolyLoaded = true;

  var AR = true, T = null;
  var ART = {
    hello: "أنا دولي! هساعدك",
    right: ["أحسنت!", "برافو!", "صح كده!", "إيه الشطارة دي!"],
    wrong: ["جرّب تاني", "قربت خالص", "فكّر شوية"],
    done: "خلصنا! جبت {n} من {m}",
    again: "العب تاني",
    close: "إغلاق",
    bubble: "دولي Doly",
    pathTitle: "مسار التعلّم",
    pathNow: "إحنا هنا",
    soon: "قريبًا",
    sections: [
      { t: "تأسيس نور البيان", sub: ["المستوى الأول: أسماء الحروف", "المستوى الثاني: صوت الحرف بالفتح"], now: true },
      { t: "لغة عربية متقدمة" },
      { t: "النحو والصرف" },
      { t: "التجويد" },
      { t: "دراسات إسلامية" }
    ]
  };
  var ENT = {
    hello: "I'm Doly! I'll help you",
    right: ["Nice!", "Well done!", "That's right!", "Great!"],
    wrong: ["Try again", "So close", "Think again"],
    done: "All done! {n} of {m}",
    again: "Play again",
    close: "Close",
    bubble: "Doly",
    pathTitle: "Learning path",
    pathNow: "You are here",
    soon: "Coming soon",
    sections: [
      { t: "Nour al-Bayan foundation", sub: ["Level 1: letter names", "Level 2: letter sound with fatha"], now: true },
      { t: "Advanced Arabic" },
      { t: "Grammar and morphology" },
      { t: "Tajweed" },
      { t: "Islamic studies" }
    ]
  };
  function pickLang() {
    AR = (document.documentElement.lang || "ar").indexOf("ar") === 0;
    T = AR ? ART : ENT;
  }

  // Doly's static face: the no-WebGL fallback and the in-game badge.
  // Same character as the 3D one: blue-grey back, cream belly, beak, one bright eye.
  var svgSeq = 0;
  function dolySVG() {
    var id = "dolyclip" + (++svgSeq);
    var BODY = "M10 36C10 22 22 12 36 12C45 12 51 16 56 23L69 31C71 32.2 71 35 69 36.2L57 41C52 52 41 58 30 57C18 56 10 47 10 36Z";
    return '<svg viewBox="0 0 72 72" aria-hidden="true" focusable="false">' +
      '<defs><clipPath id="' + id + '"><path d="' + BODY + '"/></clipPath></defs>' +
      '<path d="M26 14C28 6 35 3 39 4.5C35 8.5 32 12 31 16Z" fill="#17649F"/>' +
      '<path d="' + BODY + '" fill="#2080D0"/>' +
      '<g clip-path="url(#' + id + ')">' +
        '<ellipse cx="33" cy="53" rx="25" ry="12" fill="#FBF3E3"/>' +
        '<ellipse cx="33" cy="51" rx="21" ry="9" fill="#FEF9EF"/>' +
      '</g>' +
      '<path d="M33 49C39 51 44 56 43 60C38 58 33 55 31 51Z" fill="#17649F"/>' +
      '<circle cx="37" cy="28" r="6.4" fill="#0B2A45"/>' +
      '<circle cx="34.6" cy="25.6" r="2.0" fill="#fff"/>' +
      '<path d="M69 34.6C62 37 55 38 49 37.4" stroke="#1D4E6E" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '</svg>';
  }

  /* ---------------- tiny mat4 helpers ---------------- */
  function mul(a, b) {
    var o = new Float32Array(16);
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) {
      var s = 0;
      for (var k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k];
      o[i * 4 + j] = s;
    }
    return o;
  }
  function ident() {
    return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
  }
  function perspective(fovy, aspect, near, far) {
    var f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    return new Float32Array([
      f / aspect,0,0,0,
      0,f,0,0,
      0,0,(far + near) * nf,-1,
      0,0,2 * far * near * nf,0
    ]);
  }
  function translate(x, y, z) {
    var m = ident(); m[12] = x; m[13] = y; m[14] = z; return m;
  }
  function rotX(a) { var c = Math.cos(a), s = Math.sin(a), m = ident(); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; }
  function rotY(a) { var c = Math.cos(a), s = Math.sin(a), m = ident(); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; }
  function rotZ(a) { var c = Math.cos(a), s = Math.sin(a), m = ident(); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; }
  function scale(x, y, z) { var m = ident(); m[0] = x; m[5] = y; m[10] = z; return m; }

  /* ---------------- geometry builders ---------------- */
  // surface of revolution around Z: profile = [[z, radius], ...]
  function loft(profile, segs) {
    var pos = [], nrm = [], idx = [];
    for (var i = 0; i < profile.length; i++) {
      var z = profile[i][0], r = profile[i][1];
      var zPrev = profile[Math.max(0, i - 1)][0], rPrev = profile[Math.max(0, i - 1)][1];
      var zNext = profile[Math.min(profile.length - 1, i + 1)][0], rNext = profile[Math.min(profile.length - 1, i + 1)][1];
      var drdz = (rNext - rPrev) / ((zNext - zPrev) || 1e-5);
      for (var j = 0; j <= segs; j++) {
        var th = (j / segs) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
        pos.push(r * c, r * s, z);
        var nx = c, ny = s, nz = -drdz;
        var len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        nrm.push(nx / len, ny / len, nz / len);
      }
    }
    var ring = segs + 1;
    for (var a = 0; a < profile.length - 1; a++) {
      for (var b = 0; b < segs; b++) {
        var p0 = a * ring + b, p1 = p0 + 1, p2 = p0 + ring, p3 = p2 + 1;
        idx.push(p0, p2, p1, p1, p2, p3);
      }
    }
    return { pos: pos, nrm: nrm, idx: idx };
  }
  function ellipsoid(rx, ry, rz, segs, rings) {
    var pos = [], nrm = [], idx = [];
    for (var i = 0; i <= rings; i++) {
      var v = i / rings * Math.PI, sv = Math.sin(v), cv = Math.cos(v);
      for (var j = 0; j <= segs; j++) {
        var u = j / segs * Math.PI * 2, su = Math.sin(u), cu = Math.cos(u);
        var x = sv * cu, y = cv, z = sv * su;
        pos.push(rx * x, ry * y, rz * z);
        var nx = x / rx, ny = y / ry, nz = z / rz;
        var l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        nrm.push(nx / l, ny / l, nz / l);
      }
    }
    var ring = segs + 1;
    for (var a = 0; a < rings; a++) for (var b = 0; b < segs; b++) {
      var p0 = a * ring + b, p1 = p0 + 1, p2 = p0 + ring, p3 = p2 + 1;
      idx.push(p0, p2, p1, p1, p2, p3);
    }
    return { pos: pos, nrm: nrm, idx: idx };
  }

  // flat blade extruded along one axis, from a 2D polygon: gives fins real edges
  function prismX(polyZY, h) {   // polygon in (z, y), thickness along x
    var pos = [], nrm = [], idx = [];
    function tri(a, b, c) {
      var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      var vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      var l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      var base = pos.length / 3;
      [a, b, c].forEach(function (q) { pos.push(q[0], q[1], q[2]); nrm.push(nx / l, ny / l, nz / l); });
      idx.push(base, base + 1, base + 2);
    }
    var left = polyZY.map(function (p) { return [-h, p[1], p[0]]; });
    var right = polyZY.map(function (p) { return [h, p[1], p[0]]; });
    for (var i = 1; i < left.length - 1; i++) {
      tri(left[0], left[i + 1], left[i]);
      tri(right[0], right[i], right[i + 1]);
    }
    for (var j = 0; j < left.length; j++) {
      var k = (j + 1) % left.length;
      tri(left[j], right[j], left[k]);
      tri(left[k], right[j], right[k]);
    }
    return { pos: pos, nrm: nrm, idx: idx };
  }
  function prismY(polyXZ, h) {   // polygon in (x, z), thickness along y
    var pos = [], nrm = [], idx = [];
    function tri(a, b, c) {
      var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      var vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      var l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      var base = pos.length / 3;
      [a, b, c].forEach(function (q) { pos.push(q[0], q[1], q[2]); nrm.push(nx / l, ny / l, nz / l); });
      idx.push(base, base + 1, base + 2);
    }
    var top = polyXZ.map(function (p) { return [p[0], h, p[1]]; });
    var bot = polyXZ.map(function (p) { return [p[0], -h, p[1]]; });
    for (var i = 1; i < top.length - 1; i++) {
      tri(top[0], top[i], top[i + 1]);
      tri(bot[0], bot[i + 1], bot[i]);
    }
    for (var j = 0; j < top.length; j++) {
      var k = (j + 1) % top.length;
      tri(top[j], top[k], bot[j]);
      tri(top[k], bot[k], bot[j]);
    }
    return { pos: pos, nrm: nrm, idx: idx };
  }
  function transformGeo(g, m) {
    var pos = g.pos.slice(), nrm = g.nrm.slice();
    for (var i = 0; i < pos.length; i += 3) {
      var x = pos[i], y = pos[i + 1], z = pos[i + 2];
      pos[i] = m[0] * x + m[4] * y + m[8] * z + m[12];
      pos[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
      pos[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      var nx = nrm[i], ny = nrm[i + 1], nz = nrm[i + 2];
      nrm[i] = m[0] * nx + m[4] * ny + m[8] * nz;
      nrm[i + 1] = m[1] * nx + m[5] * ny + m[9] * nz;
      nrm[i + 2] = m[2] * nx + m[6] * ny + m[10] * nz;
    }
    return { pos: pos, nrm: nrm, idx: g.idx };
  }
  function merge(list) {
    var pos = [], nrm = [], idx = [], off = 0;
    for (var i = 0; i < list.length; i++) {
      var g = list[i];
      for (var k = 0; k < g.pos.length; k++) pos.push(g.pos[k]);
      for (k = 0; k < g.nrm.length; k++) nrm.push(g.nrm[k]);
      for (k = 0; k < g.idx.length; k++) idx.push(g.idx[k] + off);
      off += g.pos.length / 3;
    }
    return { pos: pos, nrm: nrm, idx: idx };
  }

  /* ---------------- Doly the mascot ---------------- */
  // smooth tube along a path — for the smile
  function tube(pts, r, segs) {
    var pos = [], nrm = [], idx = [];
    for (var i = 0; i < pts.length; i++) {
      var ri = (pts[i].length > 3) ? pts[i][3] : r;
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      var tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2];
      var l = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1; tx /= l; ty /= l; tz /= l;
      var ux = 0, uy = 1, uz = 0;
      if (Math.abs(ty) > 0.9) { ux = 1; uy = 0; uz = 0; }
      var n1x = ty * uz - tz * uy, n1y = tz * ux - tx * uz, n1z = tx * uy - ty * ux;
      var l1 = Math.sqrt(n1x * n1x + n1y * n1y + n1z * n1z) || 1; n1x /= l1; n1y /= l1; n1z /= l1;
      var n2x = ty * n1z - tz * n1y, n2y = tz * n1x - tx * n1z, n2z = tx * n1y - ty * n1x;
      for (var j = 0; j <= segs; j++) {
        var th = (j / segs) * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th);
        var nx = n1x * c + n2x * sn, ny = n1y * c + n2y * sn, nz = n1z * c + n2z * sn;
        pos.push(pts[i][0] + nx * ri, pts[i][1] + ny * ri, pts[i][2] + nz * ri);
        nrm.push(nx, ny, nz);
      }
    }
    var ring = segs + 1;
    for (var a2 = 0; a2 < pts.length - 1; a2++) for (var b2 = 0; b2 < segs; b2++) {
      var p0 = a2 * ring + b2, p1 = p0 + 1, p2 = p0 + ring, p3 = p2 + 1;
      idx.push(p0, p2, p1, p1, p2, p3);
    }
    return { pos: pos, nrm: nrm, idx: idx };
  }

  // elliptical cross-sections along z: rings = [z, ry, rx, cy]
  function loftEll(rings, segs) {
    var pos = [], nrm = [], idx = [];
    for (var i = 0; i < rings.length; i++) {
      var z = rings[i][0], ry = rings[i][1], rx = rings[i][2], cy = rings[i][3] || 0;
      var pv = rings[Math.max(0, i - 1)], nq = rings[Math.min(rings.length - 1, i + 1)];
      var dz = (nq[0] - pv[0]) || 1e-5;
      var dry = (nq[1] - pv[1]) / dz, drx = (nq[2] - pv[2]) / dz;
      for (var j = 0; j <= segs; j++) {
        var th = (j / segs) * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th);
        pos.push(rx * c, cy + ry * sn, z);
        var Nx = ry * c, Ny = rx * sn;
        var Nz = -(rx * dry * sn * sn + ry * drx * c * c);
        var l = Math.sqrt(Nx * Nx + Ny * Ny + Nz * Nz) || 1;
        nrm.push(Nx / l, Ny / l, Nz / l);
      }
    }
    var ring = segs + 1;
    for (var a = 0; a < rings.length - 1; a++) for (var b = 0; b < segs; b++) {
      var p0 = a * ring + b, p1 = p0 + 1, p2 = p0 + ring, p3 = p2 + 1;
      idx.push(p0, p2, p1, p1, p2, p3);
    }
    return { pos: pos, nrm: nrm, idx: idx };
  }

  function dolphinGeometry() {
    // ---- body: long streamlined teardrop, thickest behind the head, tapering to a narrow tail stock
    var BODY = [
      [-1.06, 0.018, 0.015, 0.000],
      [-0.99, 0.036, 0.029, 0.000],
      [-0.90, 0.058, 0.047, 0.004],
      [-0.80, 0.082, 0.068, 0.008],
      [-0.68, 0.112, 0.092, 0.012],
      [-0.54, 0.150, 0.124, 0.018],
      [-0.38, 0.196, 0.162, 0.022],
      [-0.20, 0.248, 0.204, 0.026],
      [-0.02, 0.296, 0.240, 0.026],
      [ 0.14, 0.330, 0.262, 0.020],
      [ 0.28, 0.344, 0.270, 0.010],
      [ 0.42, 0.338, 0.258, 0.000],
      [ 0.54, 0.316, 0.236, -0.008],
      [ 0.64, 0.286, 0.208, -0.014],
      [ 0.73, 0.242, 0.172, -0.022],
      [ 0.80, 0.190, 0.130, -0.030],
      [ 0.85, 0.146, 0.094, -0.038]
    ];
    var body = loftEll(BODY, 36);

    // ---- rostrum: the narrow dolphin beak, set slightly down
    var ROST = [
      [0.80, 0.150, 0.099, -0.030],
      [0.86, 0.122, 0.078, -0.044],
      [0.93, 0.100, 0.062, -0.056],
      [1.00, 0.082, 0.050, -0.066],
      [1.06, 0.062, 0.038, -0.074],
      [1.11, 0.034, 0.021, -0.080],
      [1.14, 0.012, 0.008, -0.084]
    ];
    var beak = loftEll(ROST, 26);

    function profAt(tab, z) {   // [ry, rx, cy] at a z along a profile
      for (var i = 0; i < tab.length - 1; i++) {
        var a = tab[i], b = tab[i + 1];
        if (z <= b[0]) {
          var u = (z - a[0]) / ((b[0] - a[0]) || 1e-5);
          u = Math.max(0, Math.min(1, u));
          return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u];
        }
      }
      var l = tab[tab.length - 1];
      return [l[1], l[2], l[3]];
    }

    // ---- mouth line: runs back from the beak tip along the side and lifts at the corner
    function mouthSide(sx) {
      var pts = [];
      for (var i = 0; i <= 8; i++) {
        var u = i / 8;
        var z = 1.10 - u * 0.32;
        var q = profAt(ROST, z);
        var th = -0.66 + 0.56 * Math.pow(u, 1.5);
        pts.push([sx * Math.cos(th) * q[1] * 1.02, q[2] + Math.sin(th) * q[0] * 1.02, z]);
      }
      var hq = profAt(BODY, 0.78);
      pts.push([sx * hq[1] * 0.96, hq[2] - hq[0] * 0.06, 0.78]);
      return tube(pts, 0.0125, 8);
    }
    var mouth = merge([mouthSide(-1), mouthSide(1)]);

    // ---- dorsal fin: curved, swept back
    var dorsal = prismX([
      [0.46, 0.22], [0.36, 0.43], [0.24, 0.555], [0.10, 0.625],
      [0.01, 0.585], [0.03, 0.40], [0.13, 0.24]
    ], 0.030);

    // ---- pectoral flippers: angled down and back
    // smooth flattened blades, so they light from any angle
    var flipR = transformGeo(ellipsoid(0.052, 0.205, 0.115, 16, 12),
      mul(translate(0.235, -0.10, 0.13), mul(rotZ(-0.86), rotY(0.30))));
    var flipL = transformGeo(ellipsoid(0.052, 0.205, 0.115, 16, 12),
      mul(translate(-0.235, -0.10, 0.13), mul(rotZ(0.86), rotY(-0.30))));

    // ---- tail fluke: horizontal, two pointed lobes with a notch between them
    var lobeShape = [
      [-0.02, 0.07], [-0.34, -0.04], [-0.50, -0.20], [-0.30, -0.31], [-0.05, -0.01]
    ];
    var lobeL = transformGeo(prismY(lobeShape, 0.024), rotZ(0.26));
    var lobeR = transformGeo(prismY(lobeShape.map(function (q) { return [-q[0], q[1]]; }), 0.024), rotZ(-0.26));

    // ---- eyes: big and friendly, just behind and above the beak
    var eB = profAt(BODY, 0.61), eTH = 0.44;
    var eX = Math.cos(eTH) * eB[1] * 0.88, eY = eB[2] + Math.sin(eTH) * eB[0] * 0.88;
    var LOOK = (function () {
      var a = 1.02, v = [Math.sin(a), 0.10, Math.cos(a)];
      var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
      return [v[0] / l, v[1] / l, v[2] / l];
    })();
    function eyeAt(sx) {
      var w = [sx * eX, eY, 0.61];
      var pu = [w[0] + LOOK[0] * 0.060, w[1] + LOOK[1] * 0.060, w[2] + LOOK[2] * 0.060];
      var gl = [pu[0] + LOOK[0] * 0.024 - 0.028, pu[1] + 0.040, pu[2] + LOOK[2] * 0.024];
      return {
        white: transformGeo(ellipsoid(0.100, 0.104, 0.094, 20, 16), translate(w[0], w[1], w[2])),
        pupil: transformGeo(ellipsoid(0.074, 0.078, 0.070, 16, 12), translate(pu[0], pu[1], pu[2])),
        glint: transformGeo(ellipsoid(0.027, 0.027, 0.027, 10, 8), translate(gl[0], gl[1], gl[2]))
      };
    }
    var eL = eyeAt(-1), eR = eyeAt(1);

    return {
      body: merge([body, beak, dorsal, flipL, flipR]),
      tail: merge([lobeL, lobeR]),
      white: merge([eL.white, eR.white]),
      dark: merge([eL.pupil, eR.pupil]),
      mouth: mouth,
      glint: merge([eL.glint, eR.glint])
    };
  }

  /* ===================================================================
     DOLY CHARACTER - the one place Doly's look and motion are defined.
     To swap in a licensed 3D model (glTF plus swim clips), replace only
     build(), pose() and parts() here. The games, the page, and the public
     Doly interface (cheer / oops / encourage / think / celebrate /
     setVisible / resize / destroy) do not change.
       build()                  -> { partName: {pos, nrm, idx}, ... }
       pose(t, dir, mood, jump) -> { bob, yaw, pitch, roll }
       parts(t, dir, model)     -> [ { name, model, color, belly, spec } ]
     =================================================================== */
  var DOLY_CHARACTER = {
    id: "handbuilt-dolphin-v2",
    build: function () { return dolphinGeometry(); },
    pose: function (t, dir, mood, jump) {
      var bob = Math.sin(t * 1.5) * 0.05;
      var yaw = Math.sin(t * 0.85) * 0.22;
      var pitch = Math.sin(t * 1.25) * 0.06;
      var roll = Math.sin(t * 0.65) * 0.10;
      if (mood === "think") {
        bob *= 0.55; yaw = -0.12 + Math.sin(t * 0.45) * 0.07;
        pitch = 0.11 + Math.sin(t * 0.9) * 0.03; roll = -0.07;
      } else if (mood === "encourage") {
        bob = Math.sin(t * 2.4) * 0.075; yaw = Math.sin(t * 1.1) * 0.15;
        pitch = -0.09 + Math.sin(t * 2.4) * 0.05; roll = 0.05;
      } else if (mood === "happy") {
        bob = Math.sin(t * 2.6) * 0.06; yaw = Math.sin(t * 1.6) * 0.26;
        pitch = -0.05 + Math.sin(t * 2.2) * 0.06; roll = Math.sin(t * 1.9) * 0.12;
      }
      return { bob: bob + (jump || 0), yaw: yaw, pitch: pitch, roll: roll };
    },
    parts: function (t, dir, model) {
      var TOP = [0.31, 0.58, 0.85], CREAM = [1.0, 0.96, 0.87];
      var tail = mul(model, mul(translate(0, 0.015, -0.98), rotX(Math.sin(t * 2.1) * 0.34)));
      return [
        { name: "body", model: model, color: TOP, belly: CREAM, spec: 0.85 },
        { name: "tail", model: tail, color: [0.29, 0.55, 0.82], belly: CREAM, spec: 0.85 },
        { name: "white", model: model, color: [1, 1, 1], belly: [1, 1, 1], spec: 0.45 },
        { name: "dark", model: model, color: [0.05, 0.09, 0.16], belly: [0.05, 0.09, 0.16], spec: 0.30 },
        { name: "mouth", model: model, color: [0.15, 0.34, 0.53], belly: [0.15, 0.34, 0.53], spec: 0.18 },
        { name: "glint", model: model, color: [1.9, 1.9, 1.9], belly: [1.9, 1.9, 1.9], spec: 0.0 }
      ];
    }
  };

  var VS = [
    "attribute vec3 aPos; attribute vec3 aNrm;",
    "uniform mat4 uMVP; uniform mat4 uModel;",
    "varying vec3 vN; varying vec3 vP;",
    "void main(){",
    "  vN = mat3(uModel) * aNrm;",
    "  vec4 p = uModel * vec4(aPos, 1.0);",
    "  vP = p.xyz;",
    "  gl_Position = uMVP * vec4(aPos, 1.0);",
    "}"
  ].join("\n");

  var FS = [
    "precision mediump float;",
    "varying vec3 vN; varying vec3 vP;",
    "uniform vec3 uColor; uniform vec3 uBelly; uniform float uSpec;",
    "void main(){",
    "  vec3 N = normalize(vN);",
    "  vec3 L = normalize(vec3(0.35, 0.90, 0.55));",
    "  vec3 V = normalize(vec3(0.0, 0.20, 1.0));",
    "  float diff = max(dot(N, L), 0.0);",
    "  float wrap = 0.5 + 0.5 * dot(N, L);",
    "  vec3 H = normalize(L + V);",
    "  float nh = max(dot(N, H), 0.0);",
    "  float broad = pow(nh, 14.0);",
    "  float tight = pow(nh, 90.0);",
    "  float belly = smoothstep(0.16, -0.26, N.y);",
    "  float wet = smoothstep(-0.25, 0.70, N.y);",
    "  vec3 base = mix(uColor, uBelly, belly);",
    "  vec3 col = base * (0.46 + 0.58 * wrap + 0.18 * diff);",
    "  col *= 0.94 + 0.06 * clamp(N.y + 0.6, 0.0, 1.0);",
    "  col += vec3(1.0) * (broad * 0.34 + tight * 0.90) * uSpec * (0.26 + 0.74 * wet);",
    "  col += vec3(1.0, 0.96, 0.86) * pow(1.0 - max(dot(N, V), 0.0), 2.2) * 0.38;",
    "  gl_FragColor = vec4(col, 1.0);",
    "}"
  ].join("\n");

  function Doly(canvas, opts) {
    opts = opts || {};
    var gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: false })
          || canvas.getContext("experimental-webgl", { alpha: true, antialias: true });
    if (!gl) return null;
    function sh(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
      return s;
    }
    var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return null;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    var geo = DOLY_CHARACTER.build();
    function buffer(g) {
      var p = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, p);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.pos), gl.STATIC_DRAW);
      var n = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, n);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.nrm), gl.STATIC_DRAW);
      var i = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(g.idx), gl.STATIC_DRAW);
      return { p: p, n: n, i: i, count: g.idx.length };
    }
    var bufs = {};
    Object.keys(geo).forEach(function (k) { bufs[k] = buffer(geo[k]); });
    var aPos = gl.getAttribLocation(prog, "aPos"), aNrm = gl.getAttribLocation(prog, "aNrm");
    var uMVP = gl.getUniformLocation(prog, "uMVP"), uModel = gl.getUniformLocation(prog, "uModel");
    var uColor = gl.getUniformLocation(prog, "uColor"), uBelly = gl.getUniformLocation(prog, "uBelly");
    var uSpec = gl.getUniformLocation(prog, "uSpec");
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);

    var state = { spin: 0, shake: 0, jump: 0, t: 0, mood: "idle", moodT: 0 };
    function mood(name, secs) { state.mood = name; state.moodT = secs; }
    function draw(part, model, mvp, color, belly, spec) {
      gl.bindBuffer(gl.ARRAY_BUFFER, part.p);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, part.n);
      gl.enableVertexAttribArray(aNrm);
      gl.vertexAttribPointer(aNrm, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, part.i);
      gl.uniformMatrix4fv(uModel, false, model);
      gl.uniformMatrix4fv(uMVP, false, mvp);
      gl.uniform3fv(uColor, color);
      gl.uniform3fv(uBelly, belly);
      gl.uniform1f(uSpec, spec);
      gl.drawElements(gl.TRIANGLES, part.count, gl.UNSIGNED_SHORT, 0);
    }

    var D2R = Math.PI / 180;
    function frame(dt) {
      state.t += dt;
      var t = state.t;
      var w = canvas.width, h = canvas.height;
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var aspect = w / h;
      var proj = perspective(38 * D2R, aspect, 0.1, 40);
      var dir = opts.mirror ? -1 : 1;
      var P = DOLY_CHARACTER.pose(t, dir, state.mood, state.jump);
      var base = mul(translate(0, 0.02 + P.bob, -3.25),
                     mul(scale(1.02, 1.02, 1.02), rotX(-0.05 + P.pitch)));
      var shake = Math.sin(state.shake * 9) * state.shake * 0.25;
      var model = mul(base, mul(rotZ((P.roll + shake * 0.5) * dir),
                                mul(rotX(shake), rotY(dir * 0.84 + P.yaw + state.spin))));
      var parts = DOLY_CHARACTER.parts(t, dir, model);
      for (var pi = 0; pi < parts.length; pi++) {
        var pt = parts[pi], bf = bufs[pt.name];
        if (bf) draw(bf, pt.model, mul(proj, pt.model), pt.color, pt.belly, pt.spec);
      }
      if (state.moodT > 0) {
        state.moodT -= dt;
        if (state.moodT <= 0) state.mood = "idle";
      }
      state.spin *= 0.94;
      state.shake *= 0.90;
      state.jump *= 0.90;
    }
    var last = 0, raf = 0, visible = true;
    function loop(ts) {
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      var dt = last ? Math.min((ts - last) / 1000, 0.05) : 0.016;
      last = ts;
      frame(dt);
    }
    raf = requestAnimationFrame(loop);
    return {
      cheer: function () { state.spin += 4.2; state.jump = 0.32; mood("happy", 1.6); },
      oops: function () { state.shake = 1.0; mood("oops", 0.9); },
      encourage: function () { mood("encourage", 2.6); },
      think: function () { mood("think", 2.8); },
      celebrate: function () { state.spin += 9.0; state.jump = 0.6; mood("happy", 4.0); },
      setVisible: function (v) { visible = v; },
      resize: function () {
        var r = canvas.getBoundingClientRect();
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(1, Math.round(r.width * dpr));
        canvas.height = Math.max(1, Math.round(r.height * dpr));
      },
      destroy: function () { cancelAnimationFrame(raf); }
    };
  }

  /* ---------------- sound (WebAudio, no files) ---------------- */
  var AC = null, unlocked = false;
  function audio() {
    if (AC) return AC;
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; }
    return AC;
  }
  function unlock() {
    var a = audio();
    if (a && a.state === "suspended") a.resume();
    unlocked = true;
  }
  document.addEventListener("pointerdown", unlock, { once: true });
  document.addEventListener("keydown", unlock, { once: true });

  function tone(freq, start, dur, type, gain) {
    var a = audio();
    if (!a || !unlocked) return;
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || "sine";
    o.frequency.value = freq;
    var t0 = a.currentTime + (start || 0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.14, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + (dur || 0.18));
    o.connect(g); g.connect(a.destination);
    o.start(t0); o.stop(t0 + (dur || 0.18) + 0.03);
  }
  function sndRight() { tone(660, 0, 0.14, "sine", 0.13); tone(880, 0.08, 0.18, "sine", 0.11); }
  function sndWrong() { tone(300, 0, 0.16, "triangle", 0.10); tone(240, 0.10, 0.20, "triangle", 0.08); }
  function sndWin() {
    [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.11, 0.26, "sine", 0.12); });
    tone(1319, 0.46, 0.42, "sine", 0.10);
  }
  function sndPop() { tone(520, 0, 0.08, "square", 0.05); }

  /* ---------------- DOM wiring ---------------- */
  var hero = null, stage = null;
  var lastRight = -1, lastWrong = -1;

  function buildHeroScene() {
    var scene = document.querySelector(".play-scene");
    if (!scene || scene.__doly) return;
    scene.__doly = true;
    scene.classList.add("doly-scene");
    scene.innerHTML =
      '<span class="doly-sky"></span>' +
      '<span class="doly-sun"></span>' +
      '<span class="doly-ray r1"></span><span class="doly-ray r2"></span><span class="doly-ray r3"></span>' +
      '<span class="doly-ray r4"></span><span class="doly-ray r5"></span>' +
      '<img class="doly-hero-img" src="images/doly-game/hero.webp?v=04075df8" alt="" width="1000" height="505" decoding="async">' +
      '<span class="doly-water"></span>' +
      '<span class="doly-surface s1"></span><span class="doly-surface s2"></span>' +
      '<span class="doly-bubbles">' +
        '<i style="--x:9%;--d:0s;--t:9s;--s:8px"></i><i style="--x:21%;--d:1.4s;--t:13s;--s:5px"></i>' +
        '<i style="--x:33%;--d:2.6s;--t:7s;--s:11px"></i><i style="--x:47%;--d:.8s;--t:11s;--s:6px"></i>' +
        '<i style="--x:58%;--d:3.4s;--t:15s;--s:9px"></i><i style="--x:69%;--d:2.1s;--t:8s;--s:5px"></i>' +
        '<i style="--x:80%;--d:4.2s;--t:12s;--s:10px"></i><i style="--x:91%;--d:1.1s;--t:10s;--s:7px"></i>' +
      '</span>' +
      '<span class="doly-fallback" hidden>' + dolySVG() + '</span>' +
      '<span class="doly-name">' + T.bubble + '</span>';
    /* Doly is the mascot picture itself, drawn over a CSS sky and water scene:
       the waterline runs across the middle of the dolphin, so half of him is in
       the air and half is under the surface. The small SVG stays as the fallback
       if the picture cannot load. */
    var himg = scene.querySelector(".doly-hero-img");
    if (himg) {
      himg.addEventListener("error", function () {
        himg.hidden = true;
        scene.classList.add("is-fallback");
      });
    }

  }

  function buildPathStrip() {
    var scene = document.querySelector(".doly-scene");
    if (!scene || document.querySelector(".doly-path")) return;
    var wrap = document.createElement("div");
    wrap.className = "doly-path";
    var html = '<span class="doly-path-title">' + T.pathTitle + '</span><ol class="doly-path-list">';
    T.sections.forEach(function (sec, i) {
      html += '<li class="doly-path-item' + (sec.now ? " is-now" : "") + '">' +
        '<span class="doly-path-n">' + (i + 1) + '</span>' +
        '<span class="doly-path-body"><span class="doly-path-t">' + sec.t + '</span>';
      if (sec.sub) {
        html += '<span class="doly-path-subs">' +
          sec.sub.map(function (x) { return '<span class="doly-path-sub">' + x + '</span>'; }).join("") +
          '</span>';
      } else {
        html += '<span class="doly-path-soon">' + T.soon + '</span>';
      }
      html += '</span></li>';
    });
    html += '</ol>';
    wrap.innerHTML = html;
    scene.parentNode.insertBefore(wrap, scene.nextSibling);
  }

  function buildStageChip() {
    var head = document.querySelector(".stage-head");
    if (!head || head.querySelector(".doly-chip")) return;
    var chip = document.createElement("div");
    chip.className = "doly-chip";
    chip.innerHTML =
      '<span class="doly-chip-face">' + dolySVG() + '</span>' +
      '<span class="doly-say">' + T.hello + '</span>';
    head.insertBefore(chip, head.firstChild);
    if (hero) hero.think();
    var face = chip.querySelector(".doly-chip-face");
    var pulse = 0;
    function state(cls, ms) {
      face.classList.add(cls);
      clearTimeout(pulse);
      pulse = setTimeout(function () { face.classList.remove(cls); }, ms || 1200);
    }
    stage = {
      cheer: function () { state("is-happy", 1100); },
      oops: function () { state("is-oops", 900); },
      encourage: function () { state("is-encourage", 1600); },
      think: function () { state("is-think", 1600); },
      celebrate: function () { state("is-happy", 4000); }
    };
  }

  var sayTimer = 0;
  function say(text, ms) {
    var el = document.querySelector(".doly-chip .doly-say");
    if (!el) return;
    el.textContent = text;
    el.classList.add("is-on");
    clearTimeout(sayTimer);
    sayTimer = setTimeout(function () { el.classList.remove("is-on"); }, ms || 1600);
  }

  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  function celebrate(n, m) {
    var host = document.querySelector(".game-stage");
    if (!host) return;
    var old = host.querySelector(".doly-party");
    if (old) old.remove();
    var party = document.createElement("div");
    party.className = "doly-party";
    var stars = "";
    var total = Math.min(5, Math.max(1, Math.round((n / Math.max(1, m)) * 5)));
    for (var i = 0; i < 5; i++) stars += '<span class="doly-star' + (i < total ? " on" : "") + '">★</span>';
    party.innerHTML =
      '<div class="doly-party-in">' +
        '<div class="doly-party-bubbles">' +
          new Array(14).join('<i></i>') +
        '</div>' +
        '<div class="doly-party-stars">' + stars + '</div>' +
        '<p class="doly-party-text">' + T.done.replace("{n}", n).replace("{m}", m) + '</p>' +
        '<div class="doly-party-actions">' +
          '<button type="button" class="doly-again">' + T.again + '</button>' +
          '<button type="button" class="doly-close">' + T.close + '</button>' +
        '</div>' +
      '</div>';
    host.appendChild(party);
    if (stage) stage.celebrate(); else if (hero) hero.celebrate();
    sndWin();
    party.querySelector(".doly-again").addEventListener("click", function () {
      party.remove();
      var r = document.getElementById("gameReset");
      if (r) r.click();
    });
    party.querySelector(".doly-close").addEventListener("click", function () {
      party.remove();
      var c = document.getElementById("gameClose");
      if (c) c.click();
    });
  }

  function readDone(text) {
    if (!text) return null;
    var t = text.replace(/\s+/g, " ").trim();
    var ar = /انتهت الجولة|تمّت كل الأزواج|تمت كل الأزواج/.test(t);
    var en = /Round finished|All pairs found/i.test(t);
    if (!ar && !en) return null;
    var nums = t.match(/\d+/g) || [];
    return { n: parseInt(nums[0] || "0", 10), m: parseInt(nums[1] || nums[0] || "0", 10) };
  }

  function watchStage() {
    var noteEl = document.getElementById("gameNote");
    if (!noteEl || noteEl.__dolyWatched) return;
    noteEl.__dolyWatched = true;
    var mo = new MutationObserver(function () {
      var done = readDone(noteEl.textContent);
      if (done) celebrate(done.n, done.m);
    });
    mo.observe(noteEl, { childList: true, characterData: true, subtree: true });

    var body = document.getElementById("gameBody");
    if (body) {
      var mo2 = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var t = muts[i].target;
          if (!t || !t.classList) continue;
          if (t.classList.contains("is-right")) {
            if (stage) { stage.cheer(); }
            if (hero) { hero.cheer(); }
            say(pick(T.right), 1400);
            sndRight();
            t.classList.add("doly-hit");
          } else if (t.classList.contains("is-wrong")) {
            if (stage) { stage.oops(); }
            if (hero) {
              if (hero) hero.oops();
              setTimeout(function () { if (hero) hero.encourage(); }, 820);
            }
            say(pick(T.wrong), 1400);
            sndWrong();
          }
        }
      });
      mo2.observe(body, { subtree: true, attributes: true, attributeFilter: ["class"] });
    }
  }

  function rebuild() {
    // language changed: throw the scene away and build it again in the new language
    if (hero) { try { hero.destroy(); } catch (e) {} hero = null; }
    stage = null;
    var scene = document.querySelector(".play-scene");
    if (scene) {
      scene.__doly = false;
      scene.classList.remove("doly-scene", "doly-no-gl");
      scene.innerHTML = "";
    }
    var strip = document.querySelector(".doly-path");
    if (strip) strip.remove();
    var chip = document.querySelector(".doly-chip");
    if (chip) chip.remove();
    boot();
  }

  var langWatched = false;
  function watchLang() {
    if (langWatched || !window.MutationObserver) return;
    langWatched = true;
    new MutationObserver(function () {
      var nowAr = (document.documentElement.lang || "ar").indexOf("ar") === 0;
      if (nowAr !== AR) rebuild();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }

  function boot() {
    pickLang();
    buildHeroScene();
    buildPathStrip();
    buildStageChip();
    watchStage();
    watchLang();
    // stage may be re-rendered when a game starts
    var host = document.querySelector(".game-stage");
    if (host) {
      new MutationObserver(function () {
        buildStageChip();
        watchStage();
      }).observe(host, { childList: true, subtree: false });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  window.addEventListener("hashchange", function () { setTimeout(boot, 120); });
})();
