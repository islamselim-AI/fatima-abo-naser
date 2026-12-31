/* =========================================================================
   Doly 3D: a real three.js scene for the games tab.
   The child picks the Arabic letter a word starts with; Doly reacts, stars
   collect, and the round ends with a small celebration.
   Everything is local: three.js is vendored in js/vendor/three.min.js and
   the poses are the small WebP copies in images/doly-game/.
   ========================================================================= */
(function () {
  "use strict";
  if (window.__doly3dLoaded) return;
  window.__doly3dLoaded = true;

  var AR = {
    tag: "لعبة ثلاثية الأبعاد",
    cardTitle: "لعبة دولي: الحرف الأول",
    cardBody: "دولي بيطلع من وسط البحر في عالم ثلاثي الأبعاد ومستني الطالب يختار الحرف اللي تبدأ بيه الكلمة. النجمة بتتحسب للإجابة الصح من أول محاولة.",
    play: "العب مع دولي",
    title: "لعبة دولي",
    ask: "اختَر الحرف اللي تبدأ بيه الكلمة",
    correct: "أحسنت! إجابة صحيحة",
    wrong: "مش دي، شوف الحروف كويس",
    answer: "الإجابة الصح:",
    stars: "نجوم",
    starOne: "نجمة",
    again: "العب تاني",
    close: "إغلاق",
    doneTitle: "خلصت اللعبة!",
    doneBody: "جمعت {n} من {m} نجوم",
    tapHint: "اضغط على الكارت اللي فيه الحرف",
    no3dTitle: "المتصفح ده مش بيدعم العرض الثلاثي الأبعاد",
    no3dBody: "اللعبة محتاجة متصفح حديث. جرّب من كروم أو سفاري على جهاز تاني."
  };
  var EN = {
    tag: "3D game",
    cardTitle: "Doly's game: the first letter",
    cardBody: "Doly rises out of the sea in a 3D world and waits for the child to pick the letter a word begins with. A star counts only for a right answer on the first try.",
    play: "Play with Doly",
    title: "Doly's game",
    ask: "Pick the letter this word starts with",
    correct: "Well done! That is right",
    wrong: "Not that one, look at the letters",
    answer: "The right answer is:",
    stars: "stars",
    starOne: "star",
    again: "Play again",
    close: "Close",
    doneTitle: "You finished!",
    doneBody: "You collected {n} of {m} stars",
    tapHint: "Tap the card with the letter",
    no3dTitle: "This browser cannot show the 3D scene",
    no3dBody: "The game needs a modern browser. Try Chrome or Safari on another device."
  };

  /* the words come from the letters the site teaches first */
  var WORDS = [
    { w: "بَاب", l: "ب" },
    { w: "تُفَّاحَة", l: "ت" },
    { w: "جَمَل", l: "ج" },
    { w: "حِصَان", l: "ح" },
    { w: "خُبْز", l: "خ" },
    { w: "دِيك", l: "د" },
    { w: "سَمَك", l: "س" },
    { w: "شَمْس", l: "ش" },
    { w: "قَمَر", l: "ق" },
    { w: "كِتَاب", l: "ك" },
    { w: "مَوْز", l: "م" },
    { w: "نَجْم", l: "ن" },
    { w: "يَد", l: "ي" }
  ];
  var LETTERS = ["ب", "ت", "ج", "ح", "خ", "د", "ذ", "ر", "ز", "س", "ش", "ص", "ض", "ط", "ظ", "ع", "غ", "ف", "ق", "ك", "ل", "م", "ن", "هـ", "و", "ي"];
  var BEAT = 1500;
  var POSES = ["front", "wave", "point", "point-hand", "point-hand-2", "point-2", "present", "cheer-1", "cheer-2", "cheer-3", "write", "write-2", "swim"];
  var ROUNDS = 6;

  function T(k) {
    var ar = document.documentElement.getAttribute("lang") === "ar";
    var t = ar ? AR : EN;
    return t[k] !== undefined ? t[k] : k;
  }
  function fmt(s, n, m) { return String(s).replace("{n}", n).replace("{m}", m); }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html !== undefined) n.innerHTML = html;
    return n;
  }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = rnd(i + 1);
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ---------- the 3D world ---------- */
  var THREE, renderer, scene, camera, clock, raf = null;
  var doly, dolyMat, cards = [], confetti = null, confettiData = [];
  var water, waterBase, foam = null, ripples = [];
  var poseTextures = {}, cardTextures = {}, cardURLs = {};
  var S = { stars: 0, round: 0, busy: false, hits: 0, missed: false, marks: [] };
  var root, canvas, open = false;

  function skyTexture() {
    var c = document.createElement("canvas");
    c.width = 16; c.height = 256;
    var g = c.getContext("2d");
    var grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, "#BFE6FF");
    grad.addColorStop(0.55, "#E8F6FF");
    grad.addColorStop(1, "#FDF2F8");
    g.fillStyle = grad;
    g.fillRect(0, 0, 16, 256);
    var t = new THREE.CanvasTexture(c);
    t.needsUpdate = true;
    return t;
  }

  /* ---------- the sea Doly comes out of ---------- */
  function buildSea() {
    var geo = new THREE.PlaneGeometry(60, 60, 64, 64);
    geo.rotateX(-Math.PI / 2);
    water = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: 0x2492d4, roughness: 0.22, metalness: 0.28 })
    );
    water.position.y = 0;
    scene.add(water);
    waterBase = Float32Array.from(geo.getAttribute("position").array);

    /* a paler band further out so the sea meets the sky instead of a hard edge */
    var far = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 70),
      new THREE.MeshBasicMaterial({ color: 0x9BDCF7, transparent: true, opacity: 0.9 })
    );
    far.rotation.x = -Math.PI / 2;
    far.position.set(0, 0.012, -42);
    scene.add(far);

    /* foam and rings where he breaks the surface */
    foam = new THREE.Mesh(
      new THREE.CircleGeometry(1.2, 40),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.62, depthWrite: false })
    );
    foam.rotation.x = -Math.PI / 2;
    foam.position.y = 0.05;
    foam.scale.set(1, 0.45, 1);
    scene.add(foam);

    for (var i = 0; i < 2; i++) {
      var r = new THREE.Mesh(
        new THREE.RingGeometry(0.6, 0.76, 48),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })
      );
      r.rotation.x = -Math.PI / 2;
      r.position.y = 0.045;
      r.userData.t = i * 0.5;
      scene.add(r);
      ripples.push(r);
    }
  }

  function stepWater(time) {
    if (!water) return;
    var pos = water.geometry.getAttribute("position");
    var arr = pos.array;
    for (var i = 0; i < arr.length; i += 3) {
      var x = waterBase[i], z = waterBase[i + 2];
      arr[i + 1] = Math.sin(x * 0.55 + time * 1.1) * 0.055 + Math.sin(z * 0.72 - time * 0.85) * 0.045;
    }
    pos.needsUpdate = true;
    water.geometry.computeVertexNormals();
  }

  function stepRipples(dt) {
    var x = doly ? doly.position.x : 0;
    var z = doly ? doly.position.z : 0;
    if (foam) { foam.position.x = x; foam.position.z = z; }
    for (var i = 0; i < ripples.length; i++) {
      var r = ripples[i];
      r.userData.t = (r.userData.t + dt * 0.5) % 1;
      var k = 0.85 + r.userData.t * 2.2;
      r.scale.set(k, k, 1);
      r.material.opacity = 0.5 * (1 - r.userData.t);
      r.position.x = x;
      r.position.z = z;
    }
  }

  function buildWorld() {
    scene = new THREE.Scene();
    scene.background = skyTexture();

    camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);

    var hemi = new THREE.HemisphereLight(0xdff1ff, 0xd6efdd, 0.8);
    scene.add(hemi);
    var key = new THREE.DirectionalLight(0xfff6e6, 0.95);
    key.position.set(5, 9, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -9;
    key.shadow.camera.right = 9;
    key.shadow.camera.top = 9;
    key.shadow.camera.bottom = -9;
    key.shadow.camera.far = 30;
    scene.add(key);
    var rim = new THREE.DirectionalLight(0xbfe6ff, 0.45);
    rim.position.set(-6, 4, -5);
    scene.add(rim);

    buildSea();

    /* a few clouds for depth */
    for (var i = 0; i < 5; i++) {
      var g = new THREE.Group();
      var n = 2 + rnd(3);
      for (var j = 0; j < n; j++) {
        var puff = new THREE.Mesh(
          new THREE.SphereGeometry(0.45 + Math.random() * 0.4, 14, 12),
          new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.95 })
        );
        puff.position.set(j * 0.7 - n * 0.35, Math.random() * 0.2, Math.random() * 0.4);
        g.add(puff);
      }
      g.position.set(-8.4 + i * 4.2, 2.5 + Math.random() * 1.5, -7.5 - Math.random() * 2.5);
      g.scale.setScalar(0.62 + Math.random() * 0.34);
      g.userData.drift = 0.12 + Math.random() * 0.12;
      scene.add(g);
      clouds.push(g);
    }

    /* confetti particles, hidden until a right answer */
    var geo = new THREE.BufferGeometry();
    var count = 160;
    var pos = new Float32Array(count * 3);
    var col = new Float32Array(count * 3);
    for (var k = 0; k < count; k++) {
      pos[k * 3] = 0; pos[k * 3 + 1] = -20; pos[k * 3 + 2] = 0;
      var c = new THREE.Color([0xEC4899, 0x0EA5E9, 0xF59E0B, 0x10B981, 0x7C3AED][k % 5]);
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    confetti = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.24, vertexColors: true, transparent: true, opacity: 0 }));
    confetti.frustumCulled = false; /* the cloud of points moves; its cached bounds would cull it */
    scene.add(confetti);
    confettiData = [];
    for (var q = 0; q < count; q++) {
      confettiData.push({ x: 0, y: -20, z: 0, vx: 0, vy: 0, vz: 0, life: 0 });
    }
  }
  var clouds = [];

  /* ---------- Doly ---------- */
  function poseTexture(name) {
    if (poseTextures[name]) return poseTextures[name];
    var t = new THREE.TextureLoader().load("images/doly-game/" + name + ".webp?v=3");
    t.anisotropy = 4;
    poseTextures[name] = t;
    return t;
  }

  function buildDoly() {
    var mat = new THREE.MeshBasicMaterial({
      map: poseTexture("front"),
      transparent: true,
      alphaTest: 0.04,
      depthWrite: false
    });
    dolyMat = mat;
    doly = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), mat);
    doly.position.set(-2.75, 0.5, 0.9);
    doly.renderOrder = 2;
    scene.add(doly);
    doly.userData.baseY = 0.5;
  }

  function setPose(name, pop) {
    if (!dolyMat) return;
    var t = poseTexture(name);
    dolyMat.map = t;
    dolyMat.needsUpdate = true;
    if (pop !== false) {
      doly.userData.pop = 0.16;
    }
  }

  /* ---------- the letter cards ---------- */
  function drawCard(letter) {
    var c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    var g = c.getContext("2d");
    var r = 54;
    g.clearRect(0, 0, 512, 512);
    var grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, "#FFFFFF");
    grad.addColorStop(1, "#EAF4FF");
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(r, 0);
    g.arcTo(512, 0, 512, 512, r);
    g.arcTo(512, 512, 0, 512, r);
    g.arcTo(0, 512, 0, 0, r);
    g.arcTo(0, 0, 512, 0, r);
    g.closePath();
    g.fill();
    g.lineWidth = 16;
    g.strokeStyle = "#B9D8F0";
    g.stroke();
    g.fillStyle = "#16233B";
    g.font = "800 330px Cairo, 'Segoe UI', Tahoma, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(letter, 256, 276);
    return c;
  }

  function cardTexture(letter) {
    if (cardTextures[letter]) return cardTextures[letter];
    var t = new THREE.CanvasTexture(drawCard(letter));
    t.anisotropy = 4;
    cardTextures[letter] = t;
    return t;
  }

  /* the very same card art, as a flat picture for the answer line */
  function cardImageURL(letter) {
    if (cardURLs[letter]) return cardURLs[letter];
    cardURLs[letter] = drawCard(letter).toDataURL("image/png");
    return cardURLs[letter];
  }

  function softShadowTexture() {
    if (softShadow) return softShadow;
    var c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    var g = c.getContext("2d");
    var rad = g.createRadialGradient(64, 64, 6, 64, 64, 62);
    rad.addColorStop(0, "rgba(22,35,59,0.55)");
    rad.addColorStop(0.55, "rgba(22,35,59,0.22)");
    rad.addColorStop(1, "rgba(22,35,59,0)");
    g.fillStyle = rad;
    g.fillRect(0, 0, 128, 128);
    softShadow = new THREE.CanvasTexture(c);
    return softShadow;
  }

  function buildCards() {
    for (var i = 0; i < 3; i++) {
      var mat = new THREE.MeshBasicMaterial({
        map: cardTexture("ب"),
        transparent: true,
        alphaTest: 0.02,
        depthWrite: false
      });
      var m = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.55), mat);
      m.position.set(0, 1.55, 1.1);
      m.renderOrder = 2;
      m.userData = { letter: "ب", baseY: 1.55, phase: i * 1.1, home: new THREE.Vector3(), chosen: false, wrong: 0 };
      scene.add(m);
      cards.push(m);


    }
  }

  function placeCards() {
    var narrow = camera.aspect < 0.95;
    var xs = narrow ? [-1.45, 0, 1.45] : [-0.55, 1.15, 2.85];
    var y = narrow ? 2.95 : 1.6;
    var z = narrow ? 1.0 : 1.1;
    for (var i = 0; i < cards.length; i++) {
      var m = cards[i];
      m.userData.home.set(xs[i], y, z);
      m.position.copy(m.userData.home);
      m.userData.baseY = y;
      m.scale.setScalar(narrow ? 0.86 : 1);
    }
    if (doly) {
      if (narrow) {
        doly.position.set(-1.25, 0.12, -0.2);
        doly.scale.setScalar(0.95);
      } else {
        doly.position.set(-2.75, 0.5, 0.9);
        doly.scale.setScalar(1);
      }
      doly.userData.baseY = doly.position.y;
    }
  }

  function fitCamera() {
    var w = root.clientWidth || window.innerWidth;
    var h = root.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    var narrow = camera.aspect < 0.95;
    var needW = narrow ? 4.6 : 7.4;
    var needH = narrow ? 5.6 : 4.4;
    var fov = camera.fov * Math.PI / 180;
    var distW = (needW / 2) / (Math.tan(fov / 2) * camera.aspect);
    var distH = (needH / 2) / Math.tan(fov / 2);
    var z = Math.max(distW, distH) + 1.0;
    var cx = narrow ? 0 : 0.35; /* on a phone the three cards sit centred */
    camera.position.set(cx, 2.9, z);
    camera.lookAt(cx, narrow ? 2.0 : 1.35, 0);
    camera.updateProjectionMatrix();
    placeCards();
  }

  /* ---------- confetti ---------- */
  function burst() {
    if (!confetti) return;
    var pos = confetti.geometry.getAttribute("position");
    for (var i = 0; i < confettiData.length; i++) {
      var d = confettiData[i];
      d.x = 1.15 + (Math.random() - 0.5) * 2.0;
      d.y = 2.35 + Math.random() * 0.7;
      d.z = 1.6 + (Math.random() - 0.5) * 0.6;
      d.vx = (Math.random() - 0.5) * 3.4;
      d.vy = 1.4 + Math.random() * 2.4;
      d.vz = (Math.random() - 0.5) * 1.0;
      d.life = 1.4 + Math.random() * 0.8;
      pos.setXYZ(i, d.x, d.y, d.z);
    }
    pos.needsUpdate = true;
    confetti.material.opacity = 1;
  }

  function stepConfetti(dt) {
    if (!confetti || confetti.material.opacity <= 0.01) return;
    var pos = confetti.geometry.getAttribute("position");
    var alive = false;
    for (var i = 0; i < confettiData.length; i++) {
      var d = confettiData[i];
      if (d.life <= 0) { pos.setXYZ(i, 0, -20, 0); continue; }
      alive = true;
      d.life -= dt;
      d.vy -= 4.2 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      pos.setXYZ(i, d.x, d.y, d.z);
    }
    pos.needsUpdate = true;
    if (!alive) confetti.material.opacity = 0;
  }

  /* ---------- the loop ---------- */
  var t0 = 0;
  function animate(now) {
    raf = requestAnimationFrame(animate);
    if (!t0) t0 = now;
    var dt = Math.min(0.05, (now - t0) / 1000);
    t0 = now;
    var time = now / 1000;

    for (var i = 0; i < cards.length; i++) {
      var m = cards[i];
      var u = m.userData;
      var lift = Math.sin(time * 1.6 + u.phase) * 0.09;
      m.position.y = u.baseY + lift;
      var target = u.wrong > 0 ? Math.sin(time * 40) * 0.06 : 0;
      m.position.x = u.home.x + target;
      m.rotation.z = Math.sin(time * 1.1 + u.phase) * 0.03;
      if (u.wrong > 0) u.wrong -= dt;
      var s = (camera.aspect < 0.95 ? 0.86 : 1) * (u.chosen ? 1.12 : 1);
      m.scale.setScalar(s);
      m.material.opacity = u.dim ? 0.45 : 1;
    }

    if (doly) {
      var pop = doly.userData.pop || 0;
      if (pop > 0) {
        doly.userData.pop = Math.max(0, pop - dt);
        var k = 1 + Math.sin((0.16 - doly.userData.pop) / 0.16 * Math.PI) * 0.09;
        var base = camera.aspect < 0.95 ? 0.95 : 1;
        doly.scale.setScalar(base * k);
      }
      doly.position.y = (doly.userData.baseY || 0.5) + Math.sin(time * 1.5) * 0.05;
    }

    for (var c = 0; c < clouds.length; c++) {
      clouds[c].position.x += clouds[c].userData.drift * dt;
      if (clouds[c].position.x > 9) clouds[c].position.x = -9;
    }

    stepWater(time);
    stepRipples(dt);
    stepConfetti(dt);
    renderer.render(scene, camera);
  }

  /* ---------- the overlay and its HUD ---------- */
  var hudStars, hudStarsLabel, hudDots, askWord, askSaid, ansBox, ansImg, endBox, endStars, endRow;

  function buildOverlay() {
    root = el("div", "d3d");
    root.hidden = true;
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");

    var stage = el("div", "d3d-stage");
    root.appendChild(stage);

    var hud = el("div", "d3d-hud");
    var left = el("div", "d3d-pill");
    left.innerHTML = '<span data-d3d-title>' + T("title") + "</span>";
    var stars = el("div", "d3d-pill d3d-stars");
    stars.innerHTML = '<span aria-hidden="true">\u2b50</span><b data-d3d-stars>0</b><span data-d3d-starslabel>' + T("stars") + "</span>";
    var dots = el("div", "d3d-dots");
    var close = el("button", "d3d-close");
    close.type = "button";
    close.setAttribute("aria-label", T("close"));
    close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
    close.addEventListener("click", closeGame);
    hud.appendChild(left);
    hud.appendChild(stars);
    hud.appendChild(dots);
    hud.appendChild(close);
    root.appendChild(hud);
    hudStars = stars.querySelector("[data-d3d-stars]");
    hudStarsLabel = stars.querySelector("[data-d3d-starslabel]");
    hudDots = dots;

    var bottom = el("div", "d3d-bottom");
    var ask = el("div", "d3d-ask");
    ask.innerHTML =
      '<p class="d3d-q">' + T("ask") + "</p>" +
      '<div class="d3d-word" data-d3d-word></div>' +
      '<p class="d3d-said" data-d3d-said></p>' +
      '<div class="d3d-ans" data-d3d-ans hidden>' +
      '<span class="d3d-ans-l">' + T("answer") + "</span>" +
      '<img class="d3d-ans-img" data-d3d-ansimg alt="">' +
      "</div>";
    bottom.appendChild(ask);
    root.appendChild(bottom);
    askWord = ask.querySelector("[data-d3d-word]");
    askSaid = ask.querySelector("[data-d3d-said]");
    ansBox = ask.querySelector("[data-d3d-ans]");
    ansImg = ask.querySelector("[data-d3d-ansimg]");

    endBox = el("div", "d3d-end");
    endBox.hidden = true;
    var card = el("div", "d3d-end-card");
    card.innerHTML =
      '<img src="images/doly-game/cheer-1.webp?v=3" alt="">' +
      "<h3>" + T("doneTitle") + "</h3>" +
      '<p data-d3d-endp></p>' +
      '<div class="d3d-end-row" data-d3d-endrow aria-hidden="true"></div>' +
      '<div class="d3d-end-actions">' +
      '<button type="button" class="d3d-btn primary" data-d3d-again>' + T("again") + "</button>" +
      '<button type="button" class="d3d-btn" data-d3d-close>' + T("close") + "</button>" +
      "</div>";
    endBox.appendChild(card);
    root.appendChild(endBox);
    endStars = card.querySelector("[data-d3d-endp]");
    endRow = card.querySelector("[data-d3d-endrow]");
    card.querySelector("[data-d3d-again]").addEventListener("click", function () {
      endBox.hidden = true;
      S.stars = 0; S.round = 0; S.hits = 0; S.missed = false; S.marks = [];
      paintHud();
      startRound();
    });
    card.querySelector("[data-d3d-close]").addEventListener("click", closeGame);

    document.body.appendChild(root);
  }

  function paintHud() {
    if (hudStars) hudStars.textContent = String(S.stars);
    if (hudStarsLabel) hudStarsLabel.textContent = S.stars === 1 ? T("starOne") : T("stars");
    if (!hudDots) return;
    hudDots.innerHTML = "";
    for (var i = 0; i < ROUNDS; i++) {
      var mark = S.marks[i];
      hudDots.appendChild(el("span", "d3d-dot" + (mark === "on" ? " is-on" : mark === "miss" ? " is-miss" : "")));
    }
  }

  /* ---------- rounds ---------- */
  function askWordMarkup(word) {
    /* one intact run: splitting off the first letter breaks Arabic joining
       and would also show the answer */
    return word.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function showAnswer(letter) {
    if (!ansBox || !ansImg) return;
    if (!letter) { hideAnswer(); return; }
    askSaid.textContent = "";
    ansImg.src = cardImageURL(letter);
    ansImg.alt = letter;
    ansBox.hidden = false;
  }

  function hideAnswer() {
    if (!ansBox) return;
    ansBox.hidden = true;
    if (ansImg) ansImg.removeAttribute("src");
  }

  function startRound() {
    if (S.round >= ROUNDS) { finish(); return; }
    S.busy = false;
    var pick = WORDS[rnd(WORDS.length)];
    var right = pick.l;
    var pool = shuffle(LETTERS.filter(function (x) { return x !== right; }));
    var options = shuffle([right, pool[0], pool[1]]);

    askWord.innerHTML = askWordMarkup(pick.w);
    askSaid.textContent = "";
    hideAnswer();
    S.missed = false;
    setPose("front", false);

    for (var i = 0; i < cards.length; i++) {
      var m = cards[i];
      var u = m.userData;
      u.letter = options[i];
      u.right = options[i] === right;
      u.chosen = false;
      u.dim = false;
      u.wrong = 0;
      m.material.map = cardTexture(options[i]);
      m.material.needsUpdate = true;
      m.position.copy(u.home);
      m.scale.setScalar(camera.aspect < 0.95 ? 0.86 : 1);
    }
    paintHud();
  }

  function onPick(mesh) {
    if (S.busy || !mesh) return;
    var u = mesh.userData;
    if (u.right) {
      S.busy = true;
      u.chosen = true;
      setPose(["cheer-1", "cheer-2", "cheer-3"][rnd(3)]);
      askSaid.textContent = T("correct");
      if (!S.missed) {
        S.stars++;                       /* a star only for the first try */
        S.marks[S.round] = "on";
        paintHud();
        burst();
      } else {
        S.marks[S.round] = "miss";
        paintHud();
      }
      S.round++;
      paintHud();
      setTimeout(function () {
        if (!open) return;
        startRound();
      }, BEAT);
    } else {
      /* one miss costs the star, but he still sees the right letter */
      S.missed = true;
      S.busy = true;
      u.wrong = 0.45;
      u.dim = true;
      setPose("present");
      askSaid.textContent = T("wrong");
      setTimeout(function () { if (u) u.dim = false; }, 700);
      setTimeout(function () {
        if (!open) return;
        var rightCard = null;
        for (var i = 0; i < cards.length; i++) if (cards[i].userData.right) rightCard = cards[i];
        if (rightCard) rightCard.userData.chosen = true;
        showAnswer(rightCard ? rightCard.userData.letter : "");
        setTimeout(function () {
          if (!open) return;
          S.busy = false;
          S.marks[S.round] = "miss";
          S.round++;
          paintHud();
          startRound();
        }, S.advanceDelay || 1500);
      }, S.revealDelay || 900);
    }
  }

  function finish() {
    setPose("present");
    endStars.textContent = fmt(T("doneBody"), S.stars, ROUNDS);
    if (endRow) {
      endRow.innerHTML = "";
      for (var i = 0; i < ROUNDS; i++) {
        var sp = el("span", i < S.stars ? "is-on" : "");
        sp.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4 6.2 20.5l1.1-6.5L2.6 9.4l6.5-.9z"/></svg>';
        endRow.appendChild(sp);
      }
    }
    endBox.hidden = false;
  }

  /* ---------- open and close ---------- */
  function initThree() {
    if (renderer) return true;
    THREE = window.THREE;
    if (!THREE) return false;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch (e) {
      renderer = null;
      return false;
    }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    root.querySelector(".d3d-stage").appendChild(renderer.domElement);
    canvas = renderer.domElement;
    renderer.setSize(root.clientWidth || window.innerWidth, root.clientHeight || window.innerHeight, false);

    buildWorld();
    buildDoly();
    buildCards();
    fitCamera();

    canvas.addEventListener("pointerdown", function (ev) {
      var r = canvas.getBoundingClientRect();
      var p = new THREE.Vector2(
        ((ev.clientX - r.left) / r.width) * 2 - 1,
        -((ev.clientY - r.top) / r.height) * 2 + 1
      );
      var ray = new THREE.Raycaster();
      ray.setFromCamera(p, camera);
      var hits = ray.intersectObjects(cards, false);
      if (hits && hits.length) onPick(hits[0].object);
    });
    return true;
  }

  function openGame() {
    if (!root) buildOverlay();
    root.hidden = false;
    open = true;
    document.documentElement.classList.add("d3d-open");
    if (!initThree()) {
      /* no WebGL on this device: say so instead of leaving a blank screen */
      if (!root.querySelector(".d3d-no3d")) {
        var note = el("div", "d3d-end d3d-no3d");
        var box = el("div", "d3d-end-card");
        box.innerHTML =
          '<img src="images/doly-game/present.webp?v=3" alt="">' +
          "<h3>" + T("no3dTitle") + "</h3>" +
          "<p>" + T("no3dBody") + "</p>" +
          '<div class="d3d-end-actions"><button type="button" class="d3d-btn primary" data-d3d-close>' + T("close") + "</button></div>";
        box.querySelector("[data-d3d-close]").addEventListener("click", closeGame);
        note.appendChild(box);
        root.appendChild(note);
      }
      return;
    }
    S.stars = 0; S.round = 0; S.hits = 0; S.missed = false; S.marks = [];
    endBox.hidden = true;
    renderer.setSize(root.clientWidth || window.innerWidth, root.clientHeight || window.innerHeight, false);
    fitCamera();
    startRound();
    paintHud();
    t0 = 0;
    if (!raf) raf = requestAnimationFrame(animate);
  }

  function closeGame() {
    open = false;
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    if (root) root.hidden = true;
    document.documentElement.classList.remove("d3d-open");
  }

  window.addEventListener("resize", function () {
    if (!open || !renderer) return;
    renderer.setSize(root.clientWidth, root.clientHeight, false);
    fitCamera();
  });

  /* ---------- the card on the games page ---------- */
  function buildCard() {
    var host = document.querySelector('.page[data-page="games"] .game-cards');
    if (!host || host.querySelector(".d3d-card")) return;
    var card = el("div", "feature d3d-card");
    card.innerHTML =
      '<div class="d3d-card-copy">' +
      '<span class="d3d-card-tag">' + T("tag") + "</span>" +
      "<h3>" + T("cardTitle") + "</h3>" +
      "<p>" + T("cardBody") + "</p>" +
      '<button type="button" class="d3d-play">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>' +
      "<span>" + T("play") + "</span></button>" +
      "</div>" +
      '<div class="d3d-card-art" aria-hidden="true">' +
      '<img src="images/doly-game/cheer-1.webp?v=3" alt="">' +
      "</div>";
    card.querySelector(".d3d-play").addEventListener("click", openGame);
    host.insertBefore(card, host.firstChild);
  }

  var tries = 0;
  var boot = setInterval(function () {
    tries++;
    if (document.querySelector('.page[data-page="games"] .game-cards')) {
      clearInterval(boot);
      buildCard();
    } else if (tries > 100) {
      clearInterval(boot);
    }
  }, 200);

  /* small hooks so the page can be checked from the outside */
  window.__doly3d = {
    open: openGame,
    close: closeGame,
    setBeat: function (ms) { BEAT = ms; },
    setPace: function (reveal, advance) { S.revealDelay = reveal; S.advanceDelay = advance; },
    burstTest: function () {
      burst();
      for (var i = 0; i < confettiData.length; i++) confettiData[i].life = 999;
      var pos = confetti.geometry.getAttribute("position");
      return { opacity: confetti.material.opacity, visible: confetti.visible, n: pos.count, first: [pos.getX(0), pos.getY(0), pos.getZ(0)], cam: camera.position.toArray(), inScene: !!confetti.parent };
    },
    debug: function () {
      var rect = renderer.domElement.getBoundingClientRect();
      return {
        word: askWord ? askWord.textContent : "",
        stars: S.stars,
        round: S.round,
        dots: hudDots ? hudDots.children.length : -1,
        cards: cards.map(function (m) {
          var v = m.position.clone().project(camera);
          return {
            letter: m.userData.letter,
            right: !!m.userData.right,
            x: Math.round(rect.left + (v.x + 1) / 2 * rect.width),
            y: Math.round(rect.top + (1 - v.y) / 2 * rect.height)
          };
        })
      };
    },
    posOf: function (letter) {
      var d = window.__doly3d.debug();
      for (var i = 0; i < d.cards.length; i++) if (d.cards[i].letter === letter) return d.cards[i];
      return null;
    }
  };
})();
