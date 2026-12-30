/* =========================================================================
   Board tools: full screen, zoom and pan, several pages in one board,
   saving the board as an image or a PDF, and keyboard shortcuts.

   This file only adds controls and uses window.__WBAPI (exposed by main.js)
   for the canvas, its snapshots and its undo stacks. It does not change how
   the pen draws.
   ========================================================================= */
(function () {
  "use strict";
  if (window.__wbToolsLoaded) return;
  window.__wbToolsLoaded = true;

  var AR = {
    save: "حفظ صورة",
    pdf: "PDF",
    fullscreen: "ملء الشاشة",
    exitFull: "خروج من ملء الشاشة",
    zoomIn: "تكبير",
    zoomOut: "تصغير",
    zoomReset: "إعادة الحجم",
    pan: "تحريك",
    pageAdd: "صفحة جديدة",
    pageDup: "نسخ الصفحة",
    pageDel: "حذف الصفحة",
    pageOf: "صفحة {n} من {m}",
    lesson: "الحصة",
    timer: "المؤقت",
    start: "تشغيل",
    pause: "إيقاف",
    reset: "تصفير",
    stars: "النجوم",
    student1: "الطالب",
    student2: "الطالب ٢",
    tools: "الأدوات",
    hideTools: "إخفاء الأدوات",
    saved: "تم حفظ الصورة",
    savedPdf: "تم حفظ الملف"
  };
  var EN = {
    save: "Save image",
    pdf: "PDF",
    fullscreen: "Full screen",
    exitFull: "Exit full screen",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    zoomReset: "Reset zoom",
    pan: "Move the board",
    pageAdd: "New page",
    pageDup: "Copy page",
    pageDel: "Delete page",
    pageOf: "Page {n} of {m}",
    lesson: "Lesson",
    timer: "Timer",
    start: "Start",
    pause: "Pause",
    reset: "Reset",
    stars: "Stars",
    student1: "Student",
    student2: "Student 2",
    tools: "Tools",
    hideTools: "Hide tools",
    saved: "Image saved",
    savedPdf: "File saved"
  };
  function isAr() {
    var l = (document.documentElement.getAttribute("lang") || "").toLowerCase();
    if (l.indexOf("ar") === 0) return true;
    try {
      return (localStorage.getItem("fan.lang") || "ar") === "ar";
    } catch (e) {
      return true;
    }
  }
  function T(k, vars) {
    var s = (isAr() ? AR : EN)[k] || k;
    if (vars) {
      Object.keys(vars).forEach(function (n) {
        s = s.replace("{" + n + "}", vars[n]);
      });
    }
    return s;
  }

  var API = null,
    board = null,
    stage = null,
    bar = null,
    chips = null,
    zoomLabel = null;
  var pages = [{ img: null, undo: [], redo: [] }];
  var current = 0;
  var zoom = 1,
    panX = 0,
    panY = 0,
    panMode = false;
  var fsEl = null;

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  /* ---------------- pages ---------------- */

  function storeCurrent() {
    if (!API) return;
    var p = pages[current];
    if (!p) return;
    p.img = API.snapshot();
    p.undo = API.WB.undo.slice();
    p.redo = API.WB.redo.slice();
  }
  function loadPage(i) {
    if (!API || i < 0 || i >= pages.length) return;
    var p = pages[i];
    current = i;
    API.WB.undo.length = 0;
    API.WB.redo.length = 0;
    (p.undo || []).forEach(function (s) {
      API.WB.undo.push(s);
    });
    (p.redo || []).forEach(function (s) {
      API.WB.redo.push(s);
    });
    var c = API.canvas,
      ctx = API.ctx;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.restore();
    if (p.img) API.paintSnapshot(p.img);
    board.classList.toggle("has-ink", !!p.img);
    renderChips();
  }
  function addPage(copy) {
    storeCurrent();
    var img = copy ? API.snapshot() : null;
    pages.push({ img: img, undo: copy ? API.WB.undo.slice() : [], redo: [] });
    loadPage(pages.length - 1);
  }
  function delPage() {
    if (pages.length < 2) return;
    pages.splice(current, 1);
    if (current >= pages.length) current = pages.length - 1;
    loadPage(current);
  }

  function renderChips() {
    if (!chips) return;
    chips.innerHTML = "";
    chips.hidden = pages.length < 2;
    if (pages.length < 2) return;
    pages.forEach(function (p, i) {
      var b = el("button", "wbt-page-chip" + (i === current ? " is-on" : ""), String(i + 1));
      b.type = "button";
      b.setAttribute("aria-label", T("pageOf", { n: i + 1, m: pages.length }));
      b.addEventListener("click", function () {
        if (i === current) return;
        storeCurrent();
        loadPage(i);
      });
      chips.appendChild(b);
    });
  }

  /* ---------------- zoom and pan ---------------- */

  function applyZoom() {
    if (!board) return;
    board.style.transformOrigin = "50% 50%";
    board.style.transform =
      "translate(" + panX + "px," + panY + "px) scale(" + zoom + ")";
    if (zoomLabel) zoomLabel.textContent = Math.round(zoom * 100) + "%";
    if (bar) bar.classList.toggle("is-zoomed", Math.abs(zoom - 1) > 0.001);
  }
  function setZoom(v, cx, cy) {
    var next = Math.min(3, Math.max(1, Math.round(v * 100) / 100));
    if (Math.abs(next - zoom) < 0.001) return;
    zoom = next;
    if (zoom === 1) {
      panX = 0;
      panY = 0;
    }
    applyZoom();
  }
  function resetZoom() {
    zoom = 1;
    panX = 0;
    panY = 0;
    applyZoom();
  }

  /* ---------------- export ---------------- */

  function sheetImg() {
    var img = document.getElementById("wbSheetImg");
    if (!img || !img.src || !img.complete || !img.naturalWidth) return null;
    var layer = document.getElementById("wbSheet");
    if (layer && layer.hidden) return null;
    return img;
  }
  function bgKind() {
    var bg = document.getElementById("wbBg");
    return (bg && bg.getAttribute("data-bg")) || "plain";
  }
  function compose() {
    var rect = board.getBoundingClientRect();
    var k = Math.min(3, Math.max(2, (window.devicePixelRatio || 1) * 1.5));
    var w = Math.round(rect.width * k),
      h = Math.round(rect.height * k);
    var out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    var c = out.getContext("2d");
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, w, h);
    /* paper pattern, matching what the board shows behind the ink */
    var kind = bgKind();
    if (kind === "grid" || kind === "lines" || kind === "dots") {
      c.save();
      c.strokeStyle = kind === "dots" ? "#c9d6e6" : "#dbe4ee";
      c.fillStyle = "#c9d6e6";
      c.lineWidth = Math.max(1, k * 0.7);
      var step = 34 * k;
      if (kind === "grid") {
        for (var x = step; x < w; x += step) {
          c.beginPath();
          c.moveTo(x, 0);
          c.lineTo(x, h);
          c.stroke();
        }
        for (var y = step; y < h; y += step) {
          c.beginPath();
          c.moveTo(0, y);
          c.lineTo(w, y);
          c.stroke();
        }
      } else if (kind === "lines") {
        for (var y2 = step; y2 < h; y2 += step) {
          c.beginPath();
          c.moveTo(0, y2);
          c.lineTo(w, y2);
          c.stroke();
        }
      } else {
        for (var gx = step / 2; gx < w; gx += step) {
          for (var gy = step / 2; gy < h; gy += step) {
            c.beginPath();
            c.arc(gx, gy, Math.max(1, k), 0, Math.PI * 2);
            c.fill();
          }
        }
      }
      c.restore();
    }
    /* the sheet behind the board (a Qur'an page, an image or a PDF page) */
    var sheet = sheetImg();
    if (sheet) {
      var nw = sheet.naturalWidth,
        nh = sheet.naturalHeight;
      var s = Math.min(w / nw, h / nh);
      var dw = nw * s,
        dh = nh * s;
      c.drawImage(sheet, (w - dw) / 2, (h - dh) / 2, dw, dh);
    }
    /* the ink */
    var cv = API.canvas;
    c.drawImage(cv, 0, 0, w, h);
    return out;
  }
  function stamp() {
    var d = new Date();
    function p(n) {
      return (n < 10 ? "0" : "") + n;
    }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes());
  }
  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1500);
  }
  function saveImage() {
    var out = compose();
    out.toBlob(function (blob) {
      if (blob) download(blob, "saboora-" + stamp() + ".png");
    }, "image/png");
  }
  function savePdf() {
    var out = compose();
    var data = out.toDataURL("image/jpeg", 0.92);
    var bin = atob(data.split(",")[1]);
    var jpg = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) jpg[i] = bin.charCodeAt(i);
    var pw = 842,
      ph = Math.round((out.height / out.width) * 842);
    var pdf = buildPdf(jpg, out.width, out.height, pw, ph);
    download(new Blob([pdf], { type: "application/pdf" }), "saboora-" + stamp() + ".pdf");
  }

  /* a one-page PDF holding one JPEG, written by hand: no library needed */
  function buildPdf(jpg, iw, ih, pw, ph) {
    var enc = new TextEncoder();
    var chunks = [];
    var offsets = [];
    var len = 0;
    function push(u8) {
      chunks.push(u8);
      len += u8.length;
    }
    function pushStr(s) {
      push(enc.encode(s));
    }
    pushStr("%PDF-1.4\n");
    var objects = [];
    function obj(n, body) {
      offsets[n] = len;
      pushStr(n + " 0 obj\n" + body + "\nendobj\n");
    }
    obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
    obj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
    obj(
      3,
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + pw + " " + ph +
        "] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>"
    );
    offsets[4] = len;
    pushStr(
      "4 0 obj\n<< /Type /XObject /Subtype /Image /Width " + iw + " /Height " + ih +
        " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + jpg.length + " >>\nstream\n"
    );
    push(jpg);
    pushStr("\nendstream\nendobj\n");
    var content = "q\n" + pw + " 0 0 " + ph + " 0 0 cm\n/Im0 Do\nQ\n";
    obj(5, "<< /Length " + content.length + " >>\nstream\n" + content + "endstream");
    var xref = len;
    var n = 6;
    var lines = "xref\n0 " + n + "\n0000000000 65535 f \n";
    for (var i = 1; i < n; i++) {
      var o = String(offsets[i] || 0);
      while (o.length < 10) o = "0" + o;
      lines += o + " 00000 n \n";
    }
    pushStr(lines);
    pushStr("trailer\n<< /Size " + n + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n");
    var total = new Uint8Array(len);
    var at = 0;
    chunks.forEach(function (c) {
      total.set(c, at);
      at += c.length;
    });
    return total;
  }

  /* ---------------- full screen ---------------- */

  function container() {
    return board.closest(".wb-card") || board.closest(".wb") || board.parentNode;
  }
  function toggleFull() {
    var host = container();
    if (!document.fullscreenElement) {
      if (host.requestFullscreen) {
        host.requestFullscreen().catch(function () {});
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(function () {});
    }
  }
  function onFsChange() {
    var host = container();
    var on = document.fullscreenElement === host;
    host.classList.toggle("wbt-full", on);
    if (fsBtn) {
      fsBtn.setAttribute("aria-pressed", on ? "true" : "false");
      fsBtn.title = on ? T("exitFull") : T("fullscreen");
      var lbl = fsBtn.querySelector("[data-wb-label]");
      if (lbl) lbl.textContent = on ? T("exitFull") : T("fullscreen");
    }
    if (!on) {
      resetZoom();
      /* leaving full screen: bring the page back to the top so the sheet bar
         never sits half hidden under the sticky header */
      try {
        window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      } catch (e) {
        window.scrollTo(0, 0);
      }
    }
    if (on) applyZoom();
  }

  /* ---------------- keyboard ---------------- */

  function onKey(e) {
    var t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    if (document.querySelector("#wbTextInput")) return;
    var hash = location.hash || "";
    if (hash.indexOf("whiteboard") === -1) return;
    var k = e.key;
    if ((e.ctrlKey || e.metaKey) && (k === "z" || k === "Z")) {
      e.preventDefault();
      clickById(e.shiftKey ? "wbRedo" : "wbUndo");
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === "f" || k === "F") {
      e.preventDefault();
      toggleFull();
    } else if (k === "+" || k === "=") {
      e.preventDefault();
      setZoom(zoom + 0.25);
    } else if (k === "-" || k === "_") {
      e.preventDefault();
      setZoom(zoom - 0.25);
    } else if (k === "0") {
      e.preventDefault();
      resetZoom();
    } else if (k === "ArrowLeft" || k === "ArrowRight") {
      if (pages.length < 2) return;
      e.preventDefault();
      storeCurrent();
      var next = k === "ArrowLeft" ? current + 1 : current - 1;
      if (next >= 0 && next < pages.length) loadPage(next);
    } else if (k === "b" || k === "B") {
      clickTool("pen");
    } else if (k === "h" || k === "H") {
      clickTool("highlighter");
    } else if (k === "e" || k === "E") {
      clickTool("eraser");
    }
  }
  function clickById(id) {
    var n = document.getElementById(id);
    if (n) n.click();
  }
  function clickTool(name) {
    var n = document.querySelector('.wb-tool[data-tool="' + name + '"]');
    if (n) n.click();
  }

  /* ---------------- build the controls ---------------- */

  var fsBtn = null,
    panel = null;

  function mkButton(id, label, title, onClick, cls) {
    var b = el("button", "tool wbt-add" + (cls ? " " + cls : ""), "");
    b.type = "button";
    b.id = id;
    b.title = title;
    b.setAttribute("aria-label", title);
    var span = el("span", null, label);
    span.setAttribute("data-wb-label", "");
    b.appendChild(span);
    b.addEventListener("click", onClick);
    return b;
  }

  function build() {
    API = window.__WBAPI;
    board = document.getElementById("wbBoard");
    if (!API || !board) return;

    /* stage: keeps a zoomed board inside its own box */
    stage = el("div", "wbt-stage");
    board.parentNode.insertBefore(stage, board);
    stage.appendChild(board);

    /* save and PDF sit in the sheet bar, where the board and its sheet are handled */
    var sheetBar = document.getElementById("wbsSheetBar");
    var row = document.querySelector(".wb-group-end");
    var save = mkButton("wbSave", T("save"), T("save"), saveImage, "wbs-tool");
    var pdf = mkButton("wbPdf", T("pdf"), T("pdf"), savePdf, "wbs-tool");
    if (sheetBar) {
      var grow = sheetBar.querySelector(".wbs-grow");
      sheetBar.insertBefore(pdf, grow);
      sheetBar.insertBefore(save, pdf);
    } else if (row) {
      row.appendChild(save);
      row.appendChild(pdf);
    }
    /* full screen sits with the board controls */
    fsBtn = mkButton("wbFull", T("fullscreen"), T("fullscreen"), toggleFull, "wbt-bar-btn");

    /* the slim bar under the board: pages, zoom, pan */
    bar = el("div", "wbt-bar");
    bar.id = "wbBar";
    chips = el("div", "wbt-page-chips");
    chips.id = "wbPageChips";
    chips.hidden = true;
    var pageTools = el("div", "wbt-bar-group");
    pageTools.appendChild(mkButton("wbPageAdd", "+", T("pageAdd"), function () {
      addPage(false);
    }, "wbt-bar-btn"));
    pageTools.appendChild(mkButton("wbPageDup", "⧉", T("pageDup"), function () {
      addPage(true);
    }, "wbt-bar-btn"));
    pageTools.appendChild(mkButton("wbPageDel", "🗑", T("pageDel"), delPage, "wbt-bar-btn"));
    var zoomTools = el("div", "wbt-bar-group wbt-bar-end");
    zoomTools.appendChild(mkButton("wbZoomOut", "−", T("zoomOut"), function () {
      setZoom(zoom - 0.25);
    }, "wbt-bar-btn"));
    zoomLabel = el("button", "wbt-zoom-label", "100%");
    zoomLabel.type = "button";
    zoomLabel.title = T("zoomReset");
    zoomLabel.addEventListener("click", resetZoom);
    zoomTools.appendChild(zoomLabel);
    zoomTools.appendChild(mkButton("wbZoomIn", "+", T("zoomIn"), function () {
      setZoom(zoom + 0.25);
    }, "wbt-bar-btn"));
    var panBtn = mkButton("wbPan", T("pan"), T("pan"), function () {
      panMode = !panMode;
      panBtn.classList.toggle("is-on", panMode);
      bar.classList.toggle("is-pan", panMode);
    }, "wbt-bar-btn wbt-pan-btn");
    panBtn.setAttribute("aria-pressed", "false");
    zoomTools.appendChild(panBtn);
    zoomTools.appendChild(fsBtn);

    bar.appendChild(chips);
    bar.appendChild(pageTools);
    bar.appendChild(zoomTools);
    stage.parentNode.insertBefore(bar, stage);

    /* pan: capture the drag before the pen sees it */
    board.addEventListener(
      "pointerdown",
      function (e) {
        if (!panMode) return;
        e.stopPropagation();
        e.preventDefault();
        var sx = e.clientX,
          sy = e.clientY,
          ox = panX,
          oy = panY;
        board.setPointerCapture(e.pointerId);
        function move(ev) {
          panX = ox + (ev.clientX - sx);
          panY = oy + (ev.clientY - sy);
          applyZoom();
        }
        function up() {
          board.removeEventListener("pointermove", move);
          board.removeEventListener("pointerup", up);
          board.removeEventListener("pointercancel", up);
        }
        board.addEventListener("pointermove", move);
        board.addEventListener("pointerup", up);
        board.addEventListener("pointercancel", up);
      },
      true
    );

    /* wheel zoom with ctrl, like every other zoomable canvas */
    board.addEventListener(
      "wheel",
      function (e) {
        if (!e.ctrlKey) return;
        e.preventDefault();
        setZoom(zoom + (e.deltaY < 0 ? 0.15 : -0.15));
      },
      { passive: false }
    );

    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("keydown", onKey);
    buildLesson();
    renderChips();
    applyZoom();
  }

  /* ---------------- lesson strip: timer and stars ---------------- */

  var LESSON = { secs: 0, running: false, tick: null, stars: [0, 0] };

  function fmt(sec) {
    var m = Math.floor(sec / 60),
      r = sec % 60;
    return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r;
  }
  function paintTimer() {
    var out = document.getElementById("wbTimerOut");
    if (out) out.textContent = fmt(LESSON.secs);
    var b = document.getElementById("wbTimerGo");
    if (b) {
      var lbl = b.querySelector("[data-wb-label]");
      if (lbl) lbl.textContent = LESSON.running ? T("pause") : T("start");
      b.classList.toggle("is-on", LESSON.running);
    }
  }
  function stopTimer() {
    LESSON.running = false;
    if (LESSON.tick) {
      clearInterval(LESSON.tick);
      LESSON.tick = null;
    }
    paintTimer();
  }
  function toggleTimer() {
    if (LESSON.running) {
      stopTimer();
      return;
    }
    if (LESSON.secs <= 0) LESSON.secs = 60;
    LESSON.running = true;
    LESSON.tick = setInterval(function () {
      LESSON.secs -= 1;
      if (LESSON.secs <= 0) {
        LESSON.secs = 0;
        stopTimer();
        try {
          if (window.AudioContext || window.webkitAudioContext) {
            var C = window.AudioContext || window.webkitAudioContext;
            var ac = new C();
            var o = ac.createOscillator();
            var g = ac.createGain();
            o.connect(g);
            g.connect(ac.destination);
            o.frequency.value = 880;
            g.gain.value = 0.08;
            o.start();
            setTimeout(function () {
              o.stop();
              ac.close();
            }, 500);
          }
        } catch (e) {}
        return;
      }
      paintTimer();
    }, 1000);
    paintTimer();
  }
  function setMinutes(m) {
    stopTimer();
    LESSON.secs = m * 60;
    paintTimer();
  }
  function paintStars() {
    [0, 1].forEach(function (i) {
      var n = document.getElementById("wbStars" + i);
      if (n) n.textContent = String(LESSON.stars[i]);
    });
  }
  function addStar(i, d) {
    LESSON.stars[i] = Math.max(0, Math.min(99, LESSON.stars[i] + d));
    paintStars();
  }

  function buildLesson() {
    var host = stage.parentNode;
    var toggle = mkButton("wbLessonBtn", "\u2606 " + T("lesson"), T("lesson"), function () {
      panel.hidden = !panel.hidden;
      toggle.classList.toggle("is-on", !panel.hidden);
    }, "wbt-lesson-btn");
    if (bar) bar.insertBefore(toggle, bar.firstChild);

    panel = el("div", "wbt-lesson");
    panel.id = "wbLesson";
    panel.hidden = true;
    var timer = el("div", "wbt-lesson-group");
    var out = el("span", "wbt-timer-out", "01:00");
    out.id = "wbTimerOut";
    timer.appendChild(out);
    [1, 3, 5, 10].forEach(function (m) {
      var b = el("button", "wbt-min", String(m));
      b.type = "button";
      b.title = m + " " + T("timer");
      b.addEventListener("click", function () {
        setMinutes(m);
      });
      timer.appendChild(b);
    });
    var go = el("button", "tool wbt-bar-btn", '<span data-wb-label>' + T("start") + "</span>");
    go.type = "button";
    go.id = "wbTimerGo";
    go.addEventListener("click", toggleTimer);
    timer.appendChild(go);
    var rst = el("button", "tool wbt-bar-btn", '<span data-wb-label>' + T("reset") + "</span>");
    rst.type = "button";
    rst.addEventListener("click", function () {
      stopTimer();
      LESSON.secs = 0;
      paintTimer();
    });
    timer.appendChild(rst);

    var stars = el("div", "wbt-lesson-group wbt-lesson-end");
    [0, 1].forEach(function (i) {
      var box = el("div", "wbt-star-box");
      var name = el("span", "wbt-star-name", i === 0 ? T("student1") : T("student2"));
      var val = el("span", "wbt-star-val", "0");
      val.id = "wbStars" + i;
      var plus = el("button", "wbt-star-btn", "\u2605");
      plus.type = "button";
      plus.setAttribute("aria-label", "+");
      plus.addEventListener("click", function () {
        addStar(i, 1);
      });
      var minus = el("button", "wbt-star-btn wbt-star-minus", "\u2212");
      minus.type = "button";
      minus.setAttribute("aria-label", "-");
      minus.addEventListener("click", function () {
        addStar(i, -1);
      });
      box.appendChild(name);
      box.appendChild(val);
      box.appendChild(plus);
      box.appendChild(minus);
      stars.appendChild(box);
    });
    panel.appendChild(timer);
    panel.appendChild(stars);
    if (bar) bar.appendChild(panel);
    paintTimer();
    paintStars();
    railUp();
    watchRail();
    setTimeout(railUp, 400);
    setTimeout(railUp, 1500);
  }

  /* ---------------- the rail ----------------
     The board is portrait and the screen is landscape, so the controls move
     into a column beside the board instead of stacked rows above it. In RTL
     the column sits on the right, in LTR on the left: it is the first child
     of .wb, and .wb runs in the page direction. */

  function railUp() {
    var wb = document.querySelector('.page[data-page="whiteboard"] .wb');
    if (!wb || !board) return;
    var rail = wb.querySelector('.wbt-rail');
    if (!rail) {
      rail = el("div", "wbt-rail");
      rail.setAttribute("role", "group");
      wb.insertBefore(rail, wb.firstChild);
    }
    /* on a phone the rail starts closed, behind one clear toggle */
    if (!wb.querySelector(".wbt-rail-togglebar")) {
      var tbar = el("div", "wbt-rail-togglebar");
      var tgl = mkButton("wbRailToggle", "\u2630 " + T("tools"), T("tools"), function () {
        var closed = wb.classList.toggle("wbt-rail-closed");
        tgl.setAttribute("aria-expanded", closed ? "false" : "true");
        var lbl = tgl.querySelector("[data-wb-label]");
        if (lbl) lbl.textContent = closed ? T("tools") : T("hideTools");
      }, "wbt-rail-toggle");
      tgl.setAttribute("aria-expanded", "false");
      tbar.appendChild(tgl);
      wb.insertBefore(tbar, rail);
      if (window.matchMedia && window.matchMedia("(max-width: 860px)").matches) {
        wb.classList.add("wbt-rail-closed");
      }
    }
    var sheetBar = wb.querySelector("#wbsSheetBar");
    var credit = wb.querySelector("#wbsCredit");
    [
      wb.querySelector(".wb-bar"),
      wb.querySelector("#wbBar"),
      sheetBar,
      credit
    ].forEach(function (n) {
      if (n && n.parentNode !== rail) rail.appendChild(n);
    });
    /* the sheet row goes to the top of the rail: it is the first thing a teacher
       reaches for, and at the bottom it sat below the fold on a phone */
    if (sheetBar && sheetBar.parentNode === rail && rail.firstChild !== sheetBar) {
      rail.insertBefore(sheetBar, rail.firstChild);
    }
    if (credit && credit.parentNode === rail) {
      rail.insertBefore(credit, sheetBar && sheetBar.parentNode === rail ? sheetBar.nextSibling : rail.firstChild);
    }
    wb.classList.add("wbt-railed");
  }

  function watchRail() {
    var wb = document.querySelector('.page[data-page="whiteboard"] .wb');
    if (!wb || wb.__wbtRailWatch) return;
    wb.__wbtRailWatch = true;
    if (window.MutationObserver) {
      var mo = new MutationObserver(function () {
        railUp();
      });
      mo.observe(wb, { childList: true });
    }
  }

  /* the board markup is injected by main.js, so wait for it */
  var tries = 0;
  var timer = setInterval(function () {
    tries++;
    if (document.getElementById("wbBoard") && window.__WBAPI) {
      clearInterval(timer);
      build();
    } else if (tries > 200) {
      clearInterval(timer);
    }
  }, 100);
})();
