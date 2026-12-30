/* Whiteboard live sessions: student join by code or QR, per-student board with
   write/view permission, teacher screen with a live mini-board per student,
   and homework by photo with a star rating.
   Talks over a public MQTT relay (WSS) so a static GitHub Pages site can run a
   real cross-device session. Homework and grades are kept as retained messages. */
(function () {
  "use strict";
  if (window.__FANWB) return;
  window.__FANWB = true;

  var RELAY = "wss://broker.emqx.io:8084/mqtt";
  var SITE = "https://islamselim-ai.github.io/fatima-abo-naser/";
  var NS = "fan-wb/v2/";
  var MAX_IMG = 2600000;
  var MAX_THUMB = 90000;

  var T = {
    ar: {
      openSession: "جلسة الطلاب",
      openNote: "افتحي جلسة فيدخل الطلاب من أجهزتهم بكود أو رمز QR، ويكتب كل واحد على سبورته وأنتِ شايفة الكل.",
      dialogTitle: "جلسة الطلاب",
      dialogLead: "افتحي الجلسة فيدخل الطلاب على السبورة من أجهزتهم، ويكتب كل واحد في مساحته، وتحددين لكل طالب صلاحية عرض أو كتابة.",
      inSession: "الطلاب في الجلسة",
      joinedOf: "من {n} دخلوا",
      noStudents: "لسه مفيش طالب دخل. افتحي الجلسة وابعتيلهم الكود أو الرمز.",
      codeLabel: "كود الدخول",
      codeHint: "اكتبيه للطلاب، أو أرسلي الرابط في مجموعة الحصة",
      qrHint: "أو امسحي الرمز",
      copy: "نسخ",
      copied: "اتنسخ",
      start: "بدء الجلسة",
      close: "إغلاق",
      end: "إنهاء الجلسة",
      write: "كتابة",
      view: "عرض",
      present: "الحاضرون",
      duration: "مدة الحصة",
      needsHelp: "تلميذة تحتاج مساعدة",
      lock: "قفل السبورة",
      unlock: "فتح السبورة",
      teacherScreen: "شاشة المعلم",
      backToBoard: "رجوع إلى السبورة",
      teacherScreenTitle: "شاشة المعلم",
      teacherScreenLead: "كل الطلاب في شاشة واحدة: من دخل، ومن يكتب الآن، ومن يحتاج مساعدة.",
      noOneYet: "لا أحد دخل بعد",
      emptySeat: "مقعد فاضي",
      join: "دخول",
      joinTitle: "دخول الجلسة",
      joinLead: "اكتبي اسمك، وبعدها تكتبين على سبورتك والأستاذة تشوفك.",
      namePlaceholder: "اسمك",
      joined: "دخلت الآن",
      typing: "تكتب الآن",
      online: "متصل",
      notJoined: "لم تدخل",
      left: "خرجت",
      done: "انتهت",
      viewOnly: "العرض فقط — الأستاذة تشوف سبورتك",
      locked: "السبورة مقفولة مؤقتًا",
      askHelp: "أحتاج مساعدة",
      lessonNext: "الحصة الجاية: {when} بتوقيتك",
      helpOn: "الأستاذة تعرف إنك محتاج مساعدة",
      imDone: "خلصت",
      leave: "خروج",
      sessionOver: "انتهت الجلسة",
      sessionOverNote: "تقدر تكمل الكتابة على سبورتك، والواجب والتقييم لسه في آخر الصفحة.",
      hw: "واجب اليوم",
      hwSend: "أرسلي صورة الحل",
      hwTake: "صوّري الورقة",
      hwRetake: "إعادة التصوير",
      hwNew: "أرسلي صورة جديدة",
      hwSent: "وصلت للأستاذة",
      hwSending: "بترسل...",
      hwDue: "آخر ميعاد",
      hwNone: "لا يوجد واجب اليوم",
      hwTeacher: "واجب اليوم للطلاب",
      hwTitle: "عنوان الواجب",
      hwTitlePh: "مثال: سورة الإخلاص · كتابة الآية",
      hwNote: "ملاحظة للطلاب",
      hwNotePh: "اكتبي المطلوب باختصار",
      hwPublish: "أرسل الواجب للطلاب",
      hwPublished: "الواجب متاح للطلاب الآن",
      hwSubs: "صور وصلت",
      hwNoSubs: "لسه مفيش صور وصلت",
      grade: "تقييم المعلمة",
      gradeSave: "حفظ التقييم",
      gradeSaved: "التقييم اتحفظ ووصل للطالب",
      yourGrade: "تقييم المعلمة",
      noGradeYet: "لسه في انتظار التقييم",
      openBoard: "اكبّري السبورة",
      clearStudent: "مسح سبورة الطالب",
      connecting: "بيتصل...",
      connected: "الجلسة متصلة",
      offline: "لا يوجد اتصال",
      stars: "النجوم",
      notNow: "بعدين",
      stamp: "ملصق",
      pen: "قلم",
      eraser: "ممحاة",
      back: "رجوع",
      submit: "إرسال",
      noSessionCode: "كود الجلسة غير صحيح",
      rejoin: "الجلسة اتفتحت تاني، ادخلي بالكود",
      clear: "مسح",
      zoom: "تكبير",
      sessionLabel: "الجلسة",
      nameLabel: "الاسم",
      pending: "بانتظار الواجب",
      liveLead: "جلسة مباشرة: تكتبين على سبورتك والأستاذة تشوفك وأنتِ بتكتبي.",
      sheetLabel: "خلفية السبورة",
      book: "كتاب",
      bookTitle: "افتح كتاب",
      bookLead: "اختار الكتاب ورقم الصفحة، والصفحة تظهر للطلاب في الحصة، وتقدر تحركها وتكبّرها.",
      bookPick: "الكتاب",
      openBook: "افتح الصفحة",
      mushaf: "صفحة مصحف",
      insertImage: "صورة",
      insertPdf: "ملف PDF",
      removeSheet: "إزالة الخلفية",
      prevPage: "الصفحة السابقة",
      nextPage: "الصفحة التالية",
      pageOf: "صفحة {n} من {total}",
      pageN: "صفحة {n}",
      mushafTitle: "صفحة من المصحف",
      mushafLead: "اختاري السورة أو اكتبي رقم الصفحة، وتظهر خلف السبورة وتكتبين عليها.",
      pageNumber: "رقم الصفحة",
      go: "افتحي",
      imageFailed: "الصورة دي مش بتتفتح، جرّبي صورة تانية.",
      pdfFailed: "الملف مش بيتفتح، جرّبي ملف تاني.",
      pdfMissing: "قارئ PDF مش محمّل.",
      sheetShared: "الخلفية دي بتوصل للطلاب معاكي.",
      panMode: "تحريك",
      fullscreen: "ملء الشاشة",
      notSaved: "مش متحفظ — بنعيد المحاولة",
      fullscreenExit: "خروج من ملء الشاشة",
      zoomIn: "تكبير",
      zoomOut: "تصغير",
      zoomReset: "الحجم الأصلي",
      panHint: "اسحب الصفحة بإيدك، والطلاب شايفين نفس الحركة.",
    },
    en: {
      openSession: "Student session",
      openNote: "Open a session and students join from their own devices with a code or a QR, each writing on their own board while you watch all of them.",
      dialogTitle: "Student session",
      dialogLead: "Open the session and students join the whiteboard from their devices. Each one writes in their own space, and you set each student to write or view only.",
      inSession: "Students in the session",
      joinedOf: "{n} joined",
      noStudents: "Nobody has joined yet. Open the session and send them the code or the QR.",
      codeLabel: "Join code",
      codeHint: "Read it out, or send the link to the class group",
      qrHint: "or scan the code",
      copy: "Copy",
      copied: "Copied",
      start: "Start the session",
      close: "Close",
      end: "End the session",
      write: "Write",
      view: "View",
      present: "Present",
      duration: "Lesson time",
      needsHelp: "A student needs help",
      lock: "Lock the board",
      unlock: "Unlock the board",
      teacherScreen: "Teacher screen",
      backToBoard: "Back to the board",
      teacherScreenTitle: "Teacher screen",
      teacherScreenLead: "Every student on one screen: who joined, who is writing now, and who needs help.",
      noOneYet: "Nobody has joined yet",
      emptySeat: "Empty seat",
      join: "Join",
      joinTitle: "Join the session",
      joinLead: "Type your name, then write on your board while your teacher watches.",
      namePlaceholder: "Your name",
      joined: "Joined now",
      typing: "Writing now",
      online: "Online",
      notJoined: "Not joined",
      left: "Left",
      done: "Finished",
      viewOnly: "View only - your teacher is watching",
      locked: "The board is locked for now",
      askHelp: "I need help",
      lessonNext: "Next lesson: {when} your time",
      helpOn: "Your teacher knows you need help",
      imDone: "I am done",
      leave: "Leave",
      sessionOver: "The session ended",
      sessionOverNote: "You can keep writing on your board. Your homework and grade stay at the bottom of the page.",
      hw: "Today's homework",
      hwSend: "Send a photo of your work",
      hwTake: "Photograph the page",
      hwRetake: "Take it again",
      hwNew: "Send a new photo",
      hwSent: "Sent to your teacher",
      hwSending: "Sending...",
      hwDue: "Due",
      hwNone: "No homework today",
      hwTeacher: "Today's homework",
      hwTitle: "Homework title",
      hwTitlePh: "e.g. Surat Al-Ikhlas - write the verse",
      hwNote: "Note for students",
      hwNotePh: "Say what is needed, briefly",
      hwPublish: "Send it to the students",
      hwPublished: "The students can see it now",
      hwSubs: "Photos received",
      hwNoSubs: "No photos yet",
      grade: "Teacher rating",
      gradeSave: "Save the rating",
      gradeSaved: "Saved and sent to the student",
      yourGrade: "Teacher rating",
      noGradeYet: "Waiting for the rating",
      openBoard: "Open the board",
      clearStudent: "Clear the student's board",
      connecting: "Connecting...",
      connected: "Session connected",
      offline: "No connection",
      stars: "Stars",
      notNow: "Later",
      stamp: "Sticker",
      pen: "Pen",
      eraser: "Eraser",
      back: "Back",
      submit: "Send",
      noSessionCode: "That join code is not right",
      rejoin: "The session opened again, join with the code",
      clear: "Clear",
      zoom: "Bigger",
      sessionLabel: "Session",
      nameLabel: "Name",
      pending: "Waiting for homework",
      liveLead: "A live session: you write on your own board and your teacher sees it as you write.",
      sheetLabel: "Board background",
      book: "Book",
      bookTitle: "Open a book",
      bookLead: "Pick the book and the page; it appears for your students in the session, and you can move and zoom it.",
      bookPick: "Book",
      openBook: "Open the page",
      mushaf: "Mushaf page",
      insertImage: "Image",
      insertPdf: "PDF",
      removeSheet: "Remove background",
      prevPage: "Previous page",
      nextPage: "Next page",
      pageOf: "Page {n} of {total}",
      pageN: "Page {n}",
      mushafTitle: "A page from the mushaf",
      mushafLead: "Pick a surah or type a page number; the page shows behind the board and you write on it.",
      pageNumber: "Page number",
      go: "Open",
      imageFailed: "That image will not open. Try another one.",
      pdfFailed: "That file will not open. Try another one.",
      pdfMissing: "The PDF reader is not loaded.",
      sheetShared: "This background goes to your students too.",
      panMode: "Move",
      fullscreen: "Fullscreen",
      notSaved: "Not saved, retrying",
      fullscreenExit: "Exit fullscreen",
      zoomIn: "Zoom in",
      zoomOut: "Zoom out",
      zoomReset: "Original size",
      panHint: "Drag the page; your students see the same movement.",
    }
  };
  function L(k, vars) {
    var lang = (document.documentElement.getAttribute("lang") === "ar") ? "ar" : "en";
    var s = (T[lang] && T[lang][k]) || T.en[k] || k;
    if (vars) Object.keys(vars).forEach(function (n) { s = s.split("{" + n + "}").join(String(vars[n])); });
    return s;
  }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function rid(n) {
    var s = "", a = "abcdefghjkmnpqrstuvwxyz23456789";
    for (var i = 0; i < n; i++) s += a.charAt(Math.floor(Math.random() * a.length));
    return s;
  }
  function sixDigit() {
    var n = "";
    for (var i = 0; i < 6; i++) n += Math.floor(Math.random() * 10);
    return n;
  }
  function store(k, v) {
    try {
      if (v === undefined) { var raw = localStorage.getItem(k); return raw ? JSON.parse(raw) : null; }
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) { return null; }
  }
  function nowMs() { return Date.now(); }

  var S = {
    role: null,
    code: null,
    sid: null,
    name: "",
    perm: "write",
    locked: false,
    status: "online",
    help: false,
    ended: false,
    students: {},
    ops: [],
    client: null,
    startedAt: 0,
    hw: null,
    subs: {},
    grades: {},
    fullPhotos: {},
    connected: false,
    active: false
  };

  window.__FANSW = S;
  function topicOf(code, tail) { return NS + code + (tail ? "/" + tail : ""); }
  var outbox = [];
  function sendMsg(obj) {
    obj.from = S.role;
    obj.sid = S.sid;
    obj.ts = nowMs();
    var payload = JSON.stringify(obj);
    if (!S.client || !S.connected) {
      outbox.push(payload);
      if (outbox.length > 240) outbox.shift();
      return;
    }
    S.client.publish(topicOf(S.code, "m"), payload, false);
  }
  function flushOutbox() {
    if (!S.client || !S.connected || !S.code) return;
    var q = outbox.slice();
    outbox = [];
    q.forEach(function (payload) { S.client.publish(topicOf(S.code, "m"), payload, false); });
  }
  function publishRetained(tail, obj) {
    if (!S.client) return false;
    return S.client.publish(topicOf(S.code, tail), JSON.stringify(obj), true);
  }

  /* ---------------- relay ---------------- */
  function connect() {
    if (S.client) return;
    var cfg = window.FAN_FB_CONFIG;
    var opts = {
      onWrite: function (path, ok) {
        S.writeFailed = !ok;
        paintConn();
      },
      onStatus: function (st) {
        S.connected = st === "open";
        S.connState = st;
        paintConn();
        if (st === "open") onOpen();
      },
      onMessage: onMessage
    };
    if (cfg && cfg.databaseURL && window.WBFB) {
      opts.url = cfg.databaseURL;
      S.client = new WBFB.Client(opts);
    } else if (window.WBMQTT) {
      opts.url = RELAY;
      S.client = new WBMQTT.Client(opts);
    } else {
      return;
    }
    S.client.connect();
  }
  function onOpen() {
    if (!S.code) return;
    S.client.subscribe(topicOf(S.code, "m"));
    S.client.subscribe(topicOf(S.code, "hw"));
    /* the page behind the board, and where the teacher has moved it to */
    S.client.subscribe(topicOf(S.code, "sheet"));
    S.client.subscribe(topicOf(S.code, "sheetview"));
    if (S.role === "teacher") {
      S.client.subscribe(topicOf(S.code, "sub/+"));
      S.client.subscribe(topicOf(S.code, "grade/+"));
      flushOutbox();
      publishRoster();
      renderBar();
    } else {
      S.client.subscribe(topicOf(S.code, "grade/" + S.sid));
      S.client.subscribe(topicOf(S.code, "sub/" + S.sid));
      flushOutbox();
      announce();
      renderStudentBar();
      renderStudentHw();
    }
  }
  function announce() {
    if (!S.sid) return;
    sendMsg({ t: "join", name: S.name });
    sendMsg({ t: "sync", ops: S.ops.slice(-1200) });
    sendMsg({ t: "status", status: S.status });
  }
  function publishRoster() {
    var list = Object.keys(S.students).map(function (k) {
      var s = S.students[k];
      return { sid: s.sid, name: s.name, perm: s.perm, status: s.status, help: s.help, seen: s.seen };
    });
    sendMsg({ t: "roster", students: list, locked: S.locked, startedAt: S.startedAt });
  }
  function onMessage(topic, text) {
    var m;
    try { m = JSON.parse(text); } catch (e) { return; }
    if (!m) return;
    var base = topicOf(S.code, "");
    if (topic === base + "/sheet") {
      if (S.role === "student" && m.kind) applySheet(m, false);
      return;
    }
    if (topic === base + "/sheetview") {
      if (S.role === "student") setSheetView(m, false);
      return;
    }
    if (!m.t) return;
    if (topic === base + "/hw") { S.hw = m; renderHwAll(); return; }
    if (topic.indexOf(base + "/sub/") === 0) { S.subs[m.sid] = m; renderTeacherHw(); renderCards(); return; }
    if (topic.indexOf(base + "/grade/") === 0) { S.grades[m.sid] = m; renderStudentHw(); renderTeacherHw(); return; }
    if (topic !== base + "/m") return;
    if (S.role === "teacher") onTeacherMsg(m); else onStudentMsg(m);
  }
  function ensureStudent(m) {
    var s = S.students[m.sid];
    if (!s) {
      s = S.students[m.sid] = { sid: m.sid, name: m.name || "?", perm: "write", status: "online", help: false, ops: [], seen: nowMs(), canvas: null, ctx: null };
    }
    if (m.name) s.name = m.name;
    s.seen = nowMs();
    return s;
  }
  function onTeacherMsg(m) {
    var s;
    if (m.t === "join") {
      s = ensureStudent(m);
      s.status = "online";
      publishRoster();
      renderBar(); renderCards();
      if (m.sid && S.students[m.sid]) sendPerm(m.sid);
    } else if (m.t === "hi") {
      s = ensureStudent(m);
      if (s.status === "left") { s.status = "online"; publishRoster(); renderCards(); }
      renderBar();
    } else if (m.t === "sync") {
      s = ensureStudent(m);
      s.ops = (m.ops || []).slice();
      redrawCard(s.sid);
    } else if (m.t === "ops") {
      s = ensureStudent(m);
      (m.ops || []).forEach(function (op) { s.ops.push(op); drawOpOnCard(s.sid, op); });
      if (s.ops.length > 4000) s.ops = s.ops.slice(-3000);
    } else if (m.t === "status") {
      s = ensureStudent(m);
      s.status = m.status;
      renderCards(); renderBar();
    } else if (m.t === "help") {
      s = ensureStudent(m);
      s.help = !!m.on;
      renderCards(); renderBar();
    } else if (m.t === "bye") {
      s = S.students[m.sid];
      if (s) { s.status = "left"; renderCards(); renderBar(); }
    }
  }
  function onStudentMsg(m) {
    if (m.t === "roster") {
      var mine = null;
      (m.students || []).forEach(function (x) {
        if (x.sid === S.sid) mine = x;
        var prev = S.students[x.sid];
        S.students[x.sid] = x;
        if (prev && prev.ops && !x.ops) x.ops = prev.ops;
      });
      if (mine) {
        S.perm = mine.perm || "write";
        S.status = mine.status || S.status;
      }
      S.locked = !!m.locked;
      if (m.startedAt) S.startedAt = m.startedAt;
      paintStudentLock();
      return;
    }
    if (m.t === "ops" && m.to === S.sid) {
      (m.ops || []).forEach(function (op) { drawOpOnOwn(op); });
      return;
    }
    if (m.t === "perm" && m.target === S.sid) { S.perm = m.perm || "write"; paintStudentLock(); return; }
    if (m.t === "lock") { S.locked = !!m.on; paintStudentLock(); return; }
    if (m.t === "end") {
      S.ended = true;
      paintStudentLock();
      renderStudentBar();
      return;
    }
    if (m.t === "clear" && m.to === S.sid) { clearOwnBoard(); return; }
  }
  function sendPerm(sid) {
    var s = S.students[sid];
    if (!s) return;
    sendMsg({ t: "perm", target: sid, perm: s.perm });
    publishRoster();
  }

  /* ---------------- op renderer ---------------- */
  function inkOf(c, op) {
    c.globalAlpha = op.tool === "highlighter" ? 0.32 : 1;
    c.globalCompositeOperation = op.tool === "eraser" ? "destination-out" : "source-over";
    c.strokeStyle = op.color || "#0A1F3C";
    c.fillStyle = op.color || "#0A1F3C";
    c.lineCap = op.tool === "highlighter" ? "butt" : "round";
    c.lineJoin = "round";
  }
  function strokeW(op, w) {
    var base = (op.sw || 0.006) * w;
    if (op.tool === "highlighter") return base * 3.2;
    if (op.tool === "eraser") return base * 3.4;
    return base;
  }
  function drawOp(c, op, w, h) {
    if (!c || !op) return;
    c.save();
    if (op.k === "c") {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, w, h);
      c.restore();
      return;
    }
    if (op.k === "s") {
      inkOf(c, op);
      c.lineWidth = strokeW(op, w);
      var pts = op.pts || [];
      if (!pts.length) { c.restore(); return; }
      if (pts.length === 1) {
        c.beginPath();
        c.arc(pts[0][0] * w, pts[0][1] * h, c.lineWidth / 2, 0, Math.PI * 2);
        c.fill();
      } else {
        c.beginPath();
        c.moveTo(pts[0][0] * w, pts[0][1] * h);
        for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0] * w, pts[i][1] * h);
        c.stroke();
      }
      c.restore();
      return;
    }
    if (op.k === "sh") {
      inkOf(c, op);
      c.lineWidth = strokeW(op, w);
      var a = { x: op.a[0] * w, y: op.a[1] * h }, b = { x: op.b[0] * w, y: op.b[1] * h };
      c.beginPath();
      if (op.tool === "line") { c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); }
      else if (op.tool === "rect") c.rect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
      else if (op.tool === "ellipse") c.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, Math.abs(b.x - a.x) / 2, Math.abs(b.y - a.y) / 2, 0, 0, Math.PI * 2);
      else if (op.tool === "arrow") {
        c.moveTo(a.x, a.y); c.lineTo(b.x, b.y);
        var ang = Math.atan2(b.y - a.y, b.x - a.x), head = Math.max(12 * (w / 1000), c.lineWidth * 3);
        c.moveTo(b.x, b.y); c.lineTo(b.x - head * Math.cos(ang - 0.42), b.y - head * Math.sin(ang - 0.42));
        c.moveTo(b.x, b.y); c.lineTo(b.x - head * Math.cos(ang + 0.42), b.y - head * Math.sin(ang + 0.42));
      }
      c.stroke();
      c.restore();
      return;
    }
    if (op.k === "g") {
      inkOf(c, op);
      c.globalCompositeOperation = "source-over";
      c.font = "700 " + Math.round((op.f || 0.04) * w) + 'px "Cairo", "Segoe UI", Tahoma, sans-serif';
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(op.text, op.p[0] * w, op.p[1] * h);
      c.restore();
      return;
    }
    if (op.k === "st") {
      drawStickerOp(c, op, w, h);
      c.restore();
      return;
    }
    c.restore();
  }
  function drawStickerOp(c, op, w, h) {
    var x = op.p[0] * w, y = op.p[1] * h, size = (op.sw || 0.05) * 9 * w;
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
    c.textAlign = "center";
    c.textBaseline = "middle";
    var grad = c.createLinearGradient(x - size * 0.6, y - size * 0.6, x + size * 0.6, y + size * 0.6);
    grad.addColorStop(0, "#0EA5E9");
    grad.addColorStop(0.55, "#38BDF8");
    grad.addColorStop(1, "#EC4899");
    if (op.id === "star" || op.id === "sparkle") {
      var spikes = op.id === "star" ? 10 : 8;
      c.beginPath();
      for (var i = 0; i < spikes; i++) {
        var r = i % 2 === 0 ? size * 0.62 : size * 0.26;
        var ang = -Math.PI / 2 + i * Math.PI / (spikes / 2);
        var px = x + r * Math.cos(ang), py = y + r * Math.sin(ang);
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath();
      c.fillStyle = grad;
      c.fill();
      return;
    }
    if (op.id === "heart") {
      c.beginPath();
      c.moveTo(x, y + size * 0.55);
      c.bezierCurveTo(x - size * 0.9, y - size * 0.15, x - size * 0.35, y - size * 0.75, x, y - size * 0.22);
      c.bezierCurveTo(x + size * 0.35, y - size * 0.75, x + size * 0.9, y - size * 0.15, x, y + size * 0.55);
      c.fillStyle = "#EC4899";
      c.fill();
      return;
    }
    if (op.id === "smile") {
      c.beginPath();
      c.arc(x, y, size * 0.62, 0, Math.PI * 2);
      c.fillStyle = "#FDE047";
      c.fill();
      c.fillStyle = "#16233B";
      c.beginPath(); c.arc(x - size * 0.2, y - size * 0.16, size * 0.075, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(x + size * 0.2, y - size * 0.16, size * 0.075, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(x, y + size * 0.05, size * 0.34, 0.25 * Math.PI, 0.75 * Math.PI); c.strokeStyle = "#16233B"; c.lineWidth = Math.max(2, size * 0.09); c.stroke();
      return;
    }
    if (op.id === "clap" || op.id === "thumbs" || op.id === "flower") {
      var glyph = op.id === "clap" ? "\uD83D\uDC4F" : op.id === "thumbs" ? "\uD83D\uDC4D" : "\uD83C\uDF38";
      c.font = Math.round(size * 1.25) + 'px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
      c.fillStyle = "#16233B";
      c.fillText(glyph, x, y);
      return;
    }
    var label = op.id === "mumtaz" ? "\u0645\u0645\u062A\u0627\u0632" : op.id === "barak" ? "\u0628\u0627\u0631\u0643 \u0627\u0644\u0644\u0647 \u0641\u064A\u0643" : "\u0623\u062D\u0633\u0646\u062A";
    c.font = "800 " + Math.round(size * 0.52) + 'px "Cairo", "Segoe UI", Tahoma, sans-serif';
    var tw = c.measureText(label).width, bw = tw + size * 1.1, bh = size * 1.15, rr = bh / 2;
    c.beginPath();
    c.moveTo(x - bw / 2 + rr, y - bh / 2);
    c.lineTo(x + bw / 2 - rr, y - bh / 2);
    c.arc(x + bw / 2 - rr, y, rr, -Math.PI / 2, Math.PI / 2);
    c.lineTo(x - bw / 2 + rr, y + bh / 2);
    c.arc(x - bw / 2 + rr, y, rr, Math.PI / 2, -Math.PI / 2);
    c.closePath();
    c.fillStyle = grad;
    c.fill();
    c.fillStyle = "#fff";
    c.fillText(label, x, y + size * 0.03);
  }

  /* ---------------- shared bits ---------------- */
  function q(sel, root) { return (root || document).querySelector(sel); }
  function qa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function setText(key, val) {
    qa('[data-wbs="' + key + '"]').forEach(function (n) { n.textContent = val; });
  }
  function relabel() {
    qa("[data-wbs-key]").forEach(function (n) { n.textContent = L(n.getAttribute("data-wbs-key")); });
    qa("[data-wbs-key-ph]").forEach(function (n) { n.setAttribute("placeholder", L(n.getAttribute("data-wbs-key-ph"))); });
    if (S.role === "teacher") { renderBar(); renderDialog(); renderCards(); renderTeacherHw(); }
    if (S.role === "student") { renderStudentBar(); renderStudentHw(); }
  }
  function linkFor(code) { return SITE + "#/whiteboard?session=" + code; }
  function drawQR(cv, text) {
    if (!cv || !window.FANQR) return;
    var m = FANQR.matrix(text, "M");
    if (!m) return;
    var n = m.length, quiet = 3, box = Math.floor(cv.width / (n + quiet * 2));
    var c = cv.getContext("2d");
    c.fillStyle = "#fff";
    c.fillRect(0, 0, cv.width, cv.height);
    c.fillStyle = "#16233B";
    var off = Math.round((cv.width - box * n) / 2);
    for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) {
      if (m[r][k]) c.fillRect(off + k * box, off + r * box, box, box);
    }
  }
  function paintConn() {
    var txt = S.writeFailed ? L("notSaved") : (S.connected ? L("connected") : (S.connState === "error" ? L("offline") : L("connecting")));
    qa("[data-wbs='conn']").forEach(function (n) {
      n.textContent = txt;
      n.classList.toggle("is-off", !S.connected || !!S.writeFailed);
    });
  }
  function fmtTime(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    var m = Math.floor(s / 60);
    return (m < 10 ? "0" : "") + m + ":" + ((s % 60) < 10 ? "0" : "") + (s % 60);
  }
  function statusLabel(st) {
    return st === "typing" ? L("typing") : st === "done" ? L("done") : st === "left" ? L("left") : st === "joined" ? L("joined") : L("online");
  }
  function initial(name) { return (name || "?").trim().charAt(0); }

  /* ---------------- teacher UI ---------------- */
  var timerId = null;
  function buildTeacher() {
    var page = q('.page[data-page="whiteboard"] .wrap');
    if (!page || q("#wbsLaunch")) return;
    var head = q(".page-head", page);
    var launch = el("div", "wbs-launch");
    launch.id = "wbsLaunch";
    launch.innerHTML =
      '<button type="button" class="wbs-open" id="wbsOpen">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M16 7h4M18 5v4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>' +
      '<span data-wbs-key="openSession">' + L("openSession") + "</span></button>" +
      '<p class="wbs-open-note" data-wbs-key="openNote">' + L("openNote") + "</p>";
    head.insertAdjacentElement("afterend", launch);

    var bar = el("div", "wbs-bar");
    bar.id = "wbsBar";
    bar.hidden = true;
    bar.innerHTML =
      '<span class="wbs-chip wbs-chip-code"><b class="wbs-dot-live"></b><span data-wbs-key="sessionLabel">' + L("sessionLabel") + '</span> <b data-wbs="code"></b></span>' +
      '<span class="wbs-chip"><span data-wbs-key="present">' + L("present") + '</span> <b data-wbs="present">0</b></span>' +
      '<span class="wbs-chip"><span data-wbs-key="duration">' + L("duration") + '</span> <b data-wbs="timer">00:00</b></span>' +
      '<span class="wbs-chip wbs-chip-help" data-wbs="helpchip" hidden><span data-wbs-key="needsHelp">' + L("needsHelp") + "</span></span>" +
      '<span class="wbs-grow"></span>' +
      '<span class="wbs-conn" data-wbs="conn">' + L("connecting") + "</span>" +
      '<button type="button" class="wbs-btn ghost" id="wbsLockBtn" data-wbs-key="lock">' + L("lock") + "</button>" +
      '<button type="button" class="wbs-btn ghost" id="wbsScreenBtn" data-wbs-key="teacherScreen">' + L("teacherScreen") + "</button>" +
      '<button type="button" class="wbs-btn primary" id="wbsEndBtn" data-wbs-key="end">' + L("end") + "</button>";
    launch.insertAdjacentElement("afterend", bar);

    var screen = el("section", "wbs-screen");
    screen.id = "wbsScreenWrap";
    screen.hidden = true;
    screen.innerHTML =
      '<div class="wbs-screen-head"><div>' +
      '<p class="wbs-eyebrow" data-wbs-key="teacherScreen">' + L("teacherScreen") + "</p>" +
      '<h2 data-wbs-key="teacherScreenTitle">' + L("teacherScreenTitle") + "</h2>" +
      '<p class="wbs-lead" data-wbs-key="teacherScreenLead">' + L("teacherScreenLead") + "</p></div>" +
      '<button type="button" class="wbs-btn ghost" id="wbsBackBtn" data-wbs-key="backToBoard">' + L("backToBoard") + "</button></div>" +
      '<div class="wbs-statusbar">' +
      '<span class="wbs-chip wbs-chip-code"><b class="wbs-dot-live"></b><span data-wbs-key="sessionLabel">' + L("sessionLabel") + '</span> <b data-wbs="code"></b></span>' +
      '<span class="wbs-chip"><span data-wbs-key="present">' + L("present") + '</span> <b data-wbs="present">0</b></span>' +
      '<span class="wbs-chip"><span data-wbs-key="duration">' + L("duration") + '</span> <b data-wbs="timer">00:00</b></span>' +
      '<span class="wbs-chip wbs-chip-help" data-wbs="helpchip" hidden><span data-wbs-key="needsHelp">' + L("needsHelp") + "</span></span>" +
      '<span class="wbs-grow"></span>' +
      '<button type="button" class="wbs-btn ghost" id="wbsLockBtn2" data-wbs-key="lock">' + L("lock") + "</button>" +
      '<button type="button" class="wbs-btn primary" id="wbsEndBtn2" data-wbs-key="end">' + L("end") + "</button></div>" +
      '<div class="wbs-grid" id="wbsGrid"></div>' +
      '<div class="wbs-hwteacher" id="wbsHwTeacher"></div>';
    bar.insertAdjacentElement("afterend", screen);

    var dlg = el("div", "wbs-modal");
    dlg.id = "wbsDlg";
    dlg.hidden = true;
    dlg.innerHTML =
      '<div class="wbs-dlg" role="dialog" aria-modal="true">' +
      '<button type="button" class="wbs-x" id="wbsDlgClose" aria-label="' + L("close") + '">&times;</button>' +
      '<h2 data-wbs-key="dialogTitle">' + L("dialogTitle") + "</h2>" +
      '<p class="wbs-lead" data-wbs-key="dialogLead">' + L("dialogLead") + "</p>" +
      '<div class="wbs-dlg-grid">' +
      '<div class="wbs-roster"><p class="wbs-roster-head"><span data-wbs-key="inSession">' + L("inSession") + '</span> <b data-wbs="joined">0</b> <span data-wbs-key="joinedOf">' + L("joinedOf", { n: 0 }) + "</span></p>" +
      '<ul class="wbs-list" id="wbsList"></ul>' +
      '<p class="wbs-empty" id="wbsEmpty" data-wbs-key="noStudents">' + L("noStudents") + "</p></div>" +
      '<div class="wbs-joinbox">' +
      '<div class="wbs-qr"><canvas id="wbsQR" width="360" height="360"></canvas><span data-wbs-key="qrHint">' + L("qrHint") + "</span></div>" +
      '<div class="wbs-codeblock"><span data-wbs-key="codeLabel">' + L("codeLabel") + '</span><strong id="wbsCode">— — — — — —</strong><span data-wbs-key="codeHint">' + L("codeHint") + "</span></div>" +
      '<div class="wbs-linkrow"><code id="wbsLink"></code><button type="button" class="wbs-btn ghost" id="wbsCopy" data-wbs-key="copy">' + L("copy") + "</button></div>" +
      "</div></div>" +
      '<div class="wbs-dlg-actions"><button type="button" class="wbs-btn ghost" id="wbsDlgClose2" data-wbs-key="close">' + L("close") + "</button>" +
      '<button type="button" class="wbs-btn primary" id="wbsStart" data-wbs-key="start">' + L("start") + "</button></div></div>";
    document.body.appendChild(dlg);

    q("#wbsOpen").addEventListener("click", openDialog);
    q("#wbsDlgClose").addEventListener("click", closeDialog);
    q("#wbsDlgClose2").addEventListener("click", closeDialog);
    q("#wbsStart").addEventListener("click", startSession);
    q("#wbsEndBtn").addEventListener("click", endSession);
    q("#wbsEndBtn2").addEventListener("click", endSession);
    q("#wbsLockBtn").addEventListener("click", toggleLock);
    q("#wbsLockBtn2").addEventListener("click", toggleLock);
    q("#wbsScreenBtn").addEventListener("click", function () { showTeacherScreen(true); });
    q("#wbsBackBtn").addEventListener("click", function () { showTeacherScreen(false); });
    q("#wbsCopy").addEventListener("click", function () {
      var url = linkFor(S.code || "000000");
      var done = function () { var b = q("#wbsCopy"); if (b) { b.textContent = L("copied"); setTimeout(function () { b.textContent = L("copy"); }, 1600); } };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, done);
      else done();
    });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) closeDialog(); });
  }
  function openDialog() {
    var d = q("#wbsDlg");
    if (!d) return;
    if (!S.code) S.code = sixDigit();
    d.hidden = false;
    document.documentElement.classList.add("wbs-modal-open");
    renderDialog();
  }
  function closeDialog() {
    var d = q("#wbsDlg");
    if (d) d.hidden = true;
    if (!S.active) S.code = null;
    document.documentElement.classList.remove("wbs-modal-open");
  }
  function startSession() {
    if (!S.code) S.code = sixDigit();
    if (!S.startedAt) S.startedAt = nowMs();
    S.role = "teacher";
    S.active = true;
    S.ended = false;
    S.locked = false;
    S.sid = "teacher";
    connect();
    if (SHEET && SHEET.kind) publishRetained("sheet", SHEET);
    closeDialog();
    var tlead = q('.page[data-page="whiteboard"] .page-head p:not(.eyebrow)');
    if (tlead && !tlead.getAttribute("data-wbs-orig")) {
      tlead.setAttribute("data-wbs-orig", tlead.textContent);
      tlead.setAttribute("data-wbs-key", "liveLead");
      tlead.textContent = L("liveLead");
    }
    var bar = q("#wbsBar");
    if (bar) bar.hidden = false;
    renderBar();
    store("fan.wbs.last", { code: S.code, startedAt: S.startedAt });
    if (timerId) clearInterval(timerId);
    timerId = setInterval(renderBar, 1000);
  }
  function endSession() {
    if (!S.code) return;
    sendMsg({ t: "end" });
    publishRetained("hw", S.hw ? S.hw : { t: "hw", title: "", note: "", ts: 0 });
    if (S.client) S.client.close();
    S.client = null;
    S.connected = false;
    S.ended = true;
    S.role = null;
    S.code = null;
    S.active = false;
    S.students = {};
    S.startedAt = 0;
    if (timerId) { clearInterval(timerId); timerId = null; }
    store("fan.wbs.last", null);
    var bar = q("#wbsBar");
    if (bar) bar.hidden = true;
    var tlead = q('.page[data-page="whiteboard"] .page-head p:not(.eyebrow)');
    if (tlead && tlead.getAttribute("data-wbs-orig")) {
      tlead.textContent = tlead.getAttribute("data-wbs-orig");
      tlead.removeAttribute("data-wbs-orig");
      tlead.removeAttribute("data-wbs-key");
    }
    showTeacherScreen(false);
    renderDialog();
  }
  function toggleLock() {
    S.locked = !S.locked;
    sendMsg({ t: "lock", on: S.locked });
    publishRoster();
    renderBar();
  }
  function showTeacherScreen(on) {
    var screen = q("#wbsScreenWrap");
    var bar = q("#wbsBar");
    var wb = q('.page[data-page="whiteboard"] .wb');
    var launch = q("#wbsLaunch");
    if (screen) screen.hidden = !on;
    if (wb) wb.hidden = on;
    if (launch) launch.hidden = on || !!(S.code);
    if (bar) bar.hidden = on || !S.code;
    if (on) { renderCards(); renderTeacherHw(); }
    if (!on && wb) setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 40);
  }
  function renderBar() {
    var list = Object.keys(S.students);
    var present = list.filter(function (k) { return S.students[k].status !== "left"; }).length;
    var help = list.some(function (k) { return S.students[k].help; });
    setText("code", S.code ? S.code.replace(/(\d{3})(\d{3})/, "$1 $2") : "");
    setText("present", present);
    setText("timer", fmtTime(S.startedAt ? nowMs() - S.startedAt : 0));
    qa('[data-wbs="helpchip"]').forEach(function (n) { n.hidden = !help; });
    qa("#wbsLockBtn, #wbsLockBtn2").forEach(function (b) { b.textContent = S.locked ? L("unlock") : L("lock"); });
    paintConn();
  }
  function renderDialog() {
    var code = q("#wbsCode"), link = q("#wbsLink");
    if (code) code.textContent = S.code ? S.code.replace(/(\d{3})(\d{3})/, "$1 $2") : "— — — — — —";
    if (link) link.textContent = linkFor(S.code || "000000");
    drawQR(q("#wbsQR"), linkFor(S.code || "000000"));
    var startBtn = q("#wbsStart");
    if (startBtn) {
      if (S.active) {
        startBtn.textContent = L("teacherScreen");
        startBtn.onclick = function () { closeDialog(); showTeacherScreen(true); };
      } else {
        startBtn.textContent = L("start");
        startBtn.onclick = startSession;
      }
    }
    var list = q("#wbsList");
    if (!list) return;
    var sids = Object.keys(S.students);
    var joined = sids.filter(function (k) { return S.students[k].status !== "left"; }).length;
    setText("joined", joined);
    qa('[data-wbs-key="joinedOf"]').forEach(function (n) { n.textContent = L("joinedOf", { n: sids.length || 0 }); });
    list.innerHTML = "";
    sids.forEach(function (sid) {
      var s = S.students[sid];
      var li = el("li", "wbs-row" + (s.help ? " needs-help" : ""));
      li.innerHTML =
        '<span class="wbs-ava">' + esc(initial(s.name)) + "</span>" +
        '<span class="wbs-name"><b>' + esc(s.name) + '</b><i class="wbs-state" data-st="' + esc(s.status) + '"><span class="wbs-dot"></span>' + esc(statusLabel(s.status)) + "</i></span>" +
        '<span class="wbs-perm" role="group"><button type="button" data-perm="write" class="' + (s.perm !== "view" ? "is-on" : "") + '">' + L("write") + "</button>" +
        '<button type="button" data-perm="view" class="' + (s.perm === "view" ? "is-on" : "") + '">' + L("view") + "</button></span>";
      li.querySelectorAll("[data-perm]").forEach(function (b) {
        b.addEventListener("click", function () {
          s.perm = b.getAttribute("data-perm");
          sendMsg({ t: "perm", target: sid, perm: s.perm });
          publishRoster();
          renderDialog();
        });
      });
      list.appendChild(li);
    });
    var empty = q("#wbsEmpty");
    if (empty) empty.hidden = sids.length > 0;
  }

  /* ---------------- teacher: student grid ---------------- */
  function cardRatio() { return Math.min(window.devicePixelRatio || 1, 2); }
  function cardCanvasOf(sid) {
    var card = q('.wbs-card[data-sid="' + sid + '"]');
    if (!card) return null;
    return card.querySelector("canvas");
  }
  function sizeCard(sid) {
    var cv = cardCanvasOf(sid);
    if (!cv) return;
    var box = cv.parentNode.getBoundingClientRect();
    var r = cardRatio();
    var w = Math.max(1, Math.round(box.width * r)), h = Math.max(1, Math.round(box.height * r));
    var s = S.students[sid];
    if (cv.width !== w || cv.height !== h) {
      cv.width = w; cv.height = h;
      if (s) s.ctx = cv.getContext("2d");
      redrawCard(sid);
    } else if (s && !s.ctx) {
      s.ctx = cv.getContext("2d");
      redrawCard(sid);
    }
  }
  function redrawCard(sid) {
    var s = S.students[sid], cv = cardCanvasOf(sid);
    if (!s || !cv) return;
    var ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, cv.width, cv.height);
    (s.ops || []).forEach(function (op) { drawOp(ctx, op, cv.width, cv.height); });
  }
  function drawOpOnCard(sid, op) {
    var cv = cardCanvasOf(sid);
    if (!cv) return;
    drawOp(cv.getContext("2d"), op, cv.width, cv.height);
  }
  function renderCards() {
    var grid = q("#wbsGrid");
    if (!grid) return;
    qa(".wbs-card", grid).forEach(function (c) {
      if (!S.students[c.getAttribute("data-sid")]) c.parentNode.removeChild(c);
    });
    Object.keys(S.students).forEach(function (sid) {
      var s = S.students[sid];
      var card = q('.wbs-card[data-sid="' + sid + '"]', grid);
      if (!card) {
        card = el("article", "wbs-card");
        card.setAttribute("data-sid", sid);
        card.innerHTML =
          '<div class="wbs-card-canvas"><canvas></canvas><span class="wbs-help-flag">' + L("needsHelp") + "</span></div>" +
          '<footer class="wbs-card-foot"><span class="wbs-ava">' + esc(initial(s.name)) + "</span>" +
          '<b class="wbs-card-name"></b><i class="wbs-state" data-st="online"><span class="wbs-dot"></span></i></footer>';
        card.addEventListener("click", function () { openStudentBoard(sid); });
        grid.appendChild(card);
      }
      card.classList.toggle("needs-help", !!s.help);
      card.classList.toggle("is-view", s.perm === "view");
      card.classList.toggle("is-left", s.status === "left");
      q(".wbs-card-name", card).textContent = s.name;
      var st = q(".wbs-state", card);
      st.setAttribute("data-st", s.status || "online");
      st.innerHTML = '<span class="wbs-dot"></span>' + esc(statusLabel(s.status || "online"));
      q(".wbs-help-flag", card).textContent = L("needsHelp");
      sizeCard(sid);
    });
    var empty = q("#wbsGridEmpty");
    if (!empty && !Object.keys(S.students).length) {
      empty = el("p", "wbs-empty");
      empty.id = "wbsGridEmpty";
      empty.setAttribute("data-wbs-key", "noStudents");
      empty.textContent = L("noStudents");
      grid.appendChild(empty);
    } else if (empty && Object.keys(S.students).length) {
      empty.parentNode.removeChild(empty);
    }
  }
  var big = null;
  function openStudentBoard(sid) {
    var s = S.students[sid];
    if (!s) return;
    if (big) big.remove();
    var wrap = el("div", "wbs-modal");
    wrap.id = "wbsBig";
    wrap.innerHTML =
      '<div class="wbs-big" role="dialog" aria-modal="true">' +
      '<header class="wbs-big-head"><span class="wbs-ava">' + esc(initial(s.name)) + "</span><b>" + esc(s.name) + "</b>" +
      '<i class="wbs-state" data-st="' + esc(s.status || "online") + '"><span class="wbs-dot"></span>' + esc(statusLabel(s.status || "online")) + "</i>" +
      '<span class="wbs-grow"></span>' +
      '<button type="button" class="wbs-tool is-on" data-tool="pen">' + L("pen") + "</button>" +
      '<button type="button" class="wbs-tool" data-tool="eraser">' + L("eraser") + "</button>" +
      '<button type="button" class="wbs-tool" id="wbsBigClear">' + L("clear") + "</button>" +
      '<button type="button" class="wbs-btn ghost" id="wbsBigClose">' + L("close") + "</button></header>" +
      '<div class="wbs-big-canvas"><canvas id="wbsBigCanvas"></canvas></div></div>';
    document.body.appendChild(wrap);
    big = wrap;
    var cv = q("#wbsBigCanvas", wrap);
    var box = q(".wbs-big-canvas", wrap).getBoundingClientRect();
    var r = cardRatio();
    cv.width = Math.round(box.width * r);
    cv.height = Math.round(box.height * r);
    var ctx = cv.getContext("2d");
    (s.ops || []).forEach(function (op) { drawOp(ctx, op, cv.width, cv.height); });
    var tool = "pen", cur = null;
    function norm(ev) {
      var b = cv.getBoundingClientRect();
      return [(ev.clientX - b.left) / b.width, (ev.clientY - b.top) / b.height];
    }
    wrap.querySelectorAll("[data-tool]").forEach(function (b) {
      b.addEventListener("click", function () {
        tool = b.getAttribute("data-tool");
        wrap.querySelectorAll("[data-tool]").forEach(function (x) { x.classList.toggle("is-on", x === b); });
      });
    });
    q("#wbsBigClear", wrap).addEventListener("click", function () {
      ctx.clearRect(0, 0, cv.width, cv.height);
      s.ops = [];
      sendMsg({ t: "clear", to: sid });
    });
    q("#wbsBigClose", wrap).addEventListener("click", closeBig);
    wrap.addEventListener("click", function (e) { if (e.target === wrap) closeBig(); });
    cv.addEventListener("pointerdown", function (ev) {
      ev.preventDefault();
      var p = norm(ev);
      cur = { k: "s", tool: tool, color: tool === "eraser" ? "#000000" : "#16233B", sw: 6 / cv.getBoundingClientRect().width, pts: [p] };
    });
    cv.addEventListener("pointermove", function (ev) {
      if (!cur) return;
      cur.pts.push(norm(ev));
    });
    function end() {
      if (!cur) return;
      var op = cur;
      cur = null;
      drawOp(ctx, op, cv.width, cv.height);
      s.ops.push(op);
      sendMsg({ t: "ops", to: sid, ops: [op] });
    }
    cv.addEventListener("pointerup", end);
    cv.addEventListener("pointercancel", end);
    cv.addEventListener("pointerleave", end);
  }
  function closeBig() {
    if (big) { big.parentNode.removeChild(big); big = null; }
  }

  /* ---------------- homework ---------------- */
  function renderHwAll() {
    renderTeacherHw();
    renderStudentHw();
  }
  function starsHtml(n) {
    var out = "";
    for (var i = 1; i <= 5; i++) out += '<span class="wbs-star' + (i <= n ? " is-on" : "") + '">\u2605</span>';
    return out;
  }
  function renderTeacherHw() {
    var box = q("#wbsHwTeacher");
    if (!box) return;
    box.innerHTML =
      '<div class="wbs-hw-head"><h3 data-wbs-key="hwTeacher">' + L("hwTeacher") + "</h3>" +
      '<p class="wbs-lead" data-wbs-key="hwNote">' + L("hwNote") + "</p></div>" +
      '<div class="wbs-hw-form">' +
      '<label><span data-wbs-key="hwTitle">' + L("hwTitle") + '</span><input id="wbsHwT" type="text" value="' + esc(S.hw && S.hw.title || "") + '" placeholder="' + esc(L("hwTitlePh")) + '"></label>' +
      '<label><span data-wbs-key="hwDue">' + L("hwDue") + '</span><input id="wbsHwD" type="text" value="' + esc(S.hw && S.hw.due || "") + '"></label>' +
      '<label class="wbs-wide"><span data-wbs-key="hwNote">' + L("hwNote") + '</span><input id="wbsHwN" type="text" value="' + esc(S.hw && S.hw.note || "") + '" placeholder="' + esc(L("hwNotePh")) + '"></label>' +
      '<button type="button" class="wbs-btn primary" id="wbsHwPublish" data-wbs-key="hwPublish">' + L("hwPublish") + "</button></div>" +
      '<p class="wbs-hint" id="wbsHwOk" hidden>' + L("hwPublished") + "</p>" +
      '<h4 class="wbs-subhead"><span data-wbs-key="hwSubs">' + L("hwSubs") + "</span> <b>" + Object.keys(S.subs).length + "</b></h4>" +
      '<div class="wbs-subs" id="wbsSubs"></div>';
    q("#wbsHwPublish").addEventListener("click", function () {
      var title = (q("#wbsHwT").value || "").trim();
      if (!title) { q("#wbsHwT").focus(); return; }
      S.hw = { t: "hw", title: title, due: (q("#wbsHwD").value || "").trim(), note: (q("#wbsHwN").value || "").trim(), ts: nowMs() };
      publishRetained("hw", S.hw);
      var ok = q("#wbsHwOk");
      if (ok) { ok.hidden = false; setTimeout(function () { ok.hidden = true; }, 2600); }
      renderStudentHw();
    });
    var subs = q("#wbsSubs");
    var sids = Object.keys(S.subs);
    if (!sids.length) {
      subs.innerHTML = '<p class="wbs-empty" data-wbs-key="hwNoSubs">' + L("hwNoSubs") + "</p>";
      return;
    }
    sids.forEach(function (sid) {
      var sub = S.subs[sid], g = S.grades[sid] || { stars: 0, note: "" };
      var card = el("article", "wbs-sub");
      card.innerHTML =
        '<img src="' + esc(sub.img) + '" alt="">' +
        '<div class="wbs-sub-body"><b>' + esc(sub.name || "?") + "</b>" +
        '<div class="wbs-stars" data-sid="' + esc(sid) + '">' + starsHtml(g.stars || 0) + "</div>" +
        '<input type="text" class="wbs-note" value="' + esc(g.note || "") + '" placeholder="' + esc(L("hwNotePh")) + '">' +
        '<button type="button" class="wbs-btn primary" data-save="' + esc(sid) + '">' + L("gradeSave") + "</button></div>";
      subs.appendChild(card);
      q("img", card).addEventListener("click", function () {
        if (S.client && S.client.getPhoto) {
          S.client.getPhoto(S.code, sid).then(function (full) { openPhoto(full || sub.img); }, function () { openPhoto(sub.img); });
        } else {
          openPhoto(sub.img);
        }
      });
      var stars = 0;
      card.querySelectorAll(".wbs-star").forEach(function (sEl, i) {
        sEl.addEventListener("click", function () {
          stars = i + 1;
          card.querySelectorAll(".wbs-star").forEach(function (x, j) { x.classList.toggle("is-on", j < stars); });
        });
      });
      q("[data-save]", card).addEventListener("click", function () {
        var note = q(".wbs-note", card).value.trim();
        var chosen = card.querySelectorAll(".wbs-star.is-on").length;
        S.grades[sid] = { t: "grade", sid: sid, stars: chosen, note: note, ts: nowMs() };
        publishRetained("grade/" + sid, S.grades[sid]);
        var btn = q("[data-save]", card);
        btn.textContent = L("gradeSaved");
        setTimeout(function () { btn.textContent = L("gradeSave"); }, 2200);
      });
    });
  }

  /* ---------------- the next lesson, in the student's own time ---------------- */
  var LESSON_P = null;
  function lessonSlots() {
    if (!LESSON_P) {
      LESSON_P = fetch("content.json?v=" + Date.now(), { cache: "no-store" }).then(function (r) {
        return r.ok ? r.json() : null;
      }).then(function (d) {
        var list = d && d.lesson && Array.isArray(d.lesson.slots) ? d.lesson.slots : [];
        return list.filter(function (x) {
          return x && x.dow >= 0 && x.dow <= 6 && /^([01]\d|2[0-3]):[0-5]\d$/.test(String(x.time || ""));
        });
      }).catch(function () { return []; });
    }
    return LESSON_P;
  }
  function cairoOff(ms) {
    var p = {};
    new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Cairo", hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(ms)).forEach(function (x) { p[x.type] = x.value; });
    return Date.UTC(+p.year, +p.month - 1, +p.day, parseInt(p.hour, 10) % 24, +p.minute, +p.second) - ms;
  }
  function cairoDay(ms) {
    var p = {};
    new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(ms)).forEach(function (x) { p[x.type] = x.value; });
    return { y: +p.year, m: +p.month, d: +p.day };
  }
  function nextLessonAt(slots) {
    if (!slots || !slots.length) return null;
    var now = Date.now();
    var base = cairoDay(now);
    var best = null;
    for (var i = 0; i <= 8; i++) {
      var day = new Date(Date.UTC(base.y, base.m - 1, base.d + i));
      for (var j = 0; j < slots.length; j++) {
        if (slots[j].dow !== day.getUTCDay()) continue;
        var hm = String(slots[j].time).split(":");
        var guess = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), +hm[0], +hm[1]);
        var off = cairoOff(guess);
        var at = guess - off;
        var off2 = cairoOff(at);
        if (off2 !== off) at = guess - off2;
        if (at > now && (best === null || at < best)) best = at;
      }
    }
    return best;
  }
  /* the student's own clock, and nothing else */
  function localWhen(ms) {
    var loc = document.documentElement.getAttribute("lang") === "ar" ? "ar-EG-u-nu-latn" : "en-GB";
    try {
      var d = new Intl.DateTimeFormat(loc, { weekday: "long", day: "numeric", month: "long" }).format(new Date(ms));
      var h = new Intl.DateTimeFormat(loc, { hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(ms));
      return d + " \u00B7 " + h;
    } catch (e) { return ""; }
  }
  function showNextLesson() {
    var chip = q("#wbsStuLesson");
    if (!chip) return;
    lessonSlots().then(function (slots) {
      var at = nextLessonAt(slots);
      if (at === null) { chip.hidden = true; return; }
      chip.textContent = L("lessonNext", { when: localWhen(at) });
      chip.hidden = false;
    });
  }

  /* ---------------- student UI ---------------- */
  function buildStudent(code) {
    S.role = "student";
    S.code = code;
    S.sid = store("fan.wbs.sid." + code) || (function () { var v = rid(8); store("fan.wbs.sid." + code, v); return v; })();
    S.name = store("fan.wbs.name") || "";
    var page = q('.page[data-page="whiteboard"] .wrap');
    if (!page) return;
    var head = q(".page-head", page);
    var wb = q(".wb", page);

    var bar = el("div", "wbs-bar wbs-stu");
    bar.id = "wbsStu";
    bar.innerHTML =
      '<span class="wbs-chip wbs-chip-code"><b class="wbs-dot-live"></b><span data-wbs-key="sessionLabel">' + L("sessionLabel") + '</span> <b>' + esc(code.replace(/(\d{3})(\d{3})/, "$1 $2")) + "</b></span>" +
      '<span class="wbs-chip"><b id="wbsStuName">' + esc(S.name) + "</b></span>" +
      '<span class="wbs-chip wbs-chip-state" id="wbsStuState">' + L("online") + "</span>" +
      '<span class="wbs-chip wbs-lesson" id="wbsStuLesson" hidden></span>' +
      '<span class="wbs-conn" data-wbs="conn">' + L("connecting") + "</span>" +
      '<span class="wbs-grow"></span>' +
      '<button type="button" class="wbs-btn ghost" id="wbsHelpBtn" data-wbs-key="askHelp">' + L("askHelp") + "</button>" +
      '<button type="button" class="wbs-btn ghost" id="wbsDoneBtn" data-wbs-key="imDone">' + L("imDone") + "</button>";
    head.insertAdjacentElement("afterend", bar);

    var lock = el("div", "wbs-lock");
    lock.id = "wbsLockOv";
    lock.hidden = true;
    lock.innerHTML = '<span id="wbsLockTxt"></span>';
    var boardBox = q(".wb-board", page);
    if (boardBox) boardBox.appendChild(lock);

    var hw = el("section", "wbs-hw");
    hw.id = "wbsStuHw";
    hw.hidden = true;
    var fileInput = el("input");
    fileInput.type = "file";
    fileInput.accept = "image/*";
    fileInput.setAttribute("capture", "environment");
    fileInput.id = "wbsHwFile";
    fileInput.hidden = true;
    document.body.appendChild(fileInput);
    if (wb && wb.parentNode) wb.parentNode.insertBefore(hw, wb.nextSibling);

    q("#wbsHelpBtn").addEventListener("click", function () {
      S.help = !S.help;
      sendMsg({ t: "help", on: S.help });
      q("#wbsHelpBtn").classList.toggle("is-on", S.help);
    });
    q("#wbsDoneBtn").addEventListener("click", function () {
      S.status = "done";
      sendMsg({ t: "status", status: "done" });
      renderStudentBar();
    });
    fileInput.addEventListener("change", function (ev) {
      var f = ev.target.files && ev.target.files[0];
      if (!f) return;
      var card = q("#wbsStuHw");
      var note = q("#wbsHwStatus");
      if (note) note.textContent = L("hwSending");
      shrink(f, function (full) {
        if (!full) return;
        makeThumb(full, function (thumb) {
          var sub = { t: "sub", sid: S.sid, name: S.name || "?", ts: nowMs(), img: thumb };
          S.subs[S.sid] = sub;
          S.fullPhotos[S.sid] = full;
          publishRetained("sub/" + S.sid, sub);
          publishRetained("photo/" + S.sid, full);
          store("fan.wbs.sub." + code, { ts: sub.ts });
          renderStudentHw();
        });
      });
    });

    var lead = q(".page-head p:not(.eyebrow)", page);
    if (lead) { lead.setAttribute("data-wbs-key", "liveLead"); lead.textContent = L("liveLead"); }
    var join = el("div", "wbs-modal");
    join.id = "wbsJoin";
    join.innerHTML =
      '<div class="wbs-join" role="dialog" aria-modal="true">' +
      '<h2 data-wbs-key="joinTitle">' + L("joinTitle") + "</h2>" +
      '<p class="wbs-lead" data-wbs-key="joinLead">' + L("joinLead") + "</p>" +
      '<input id="wbsJoinName" type="text" autocomplete="name" value="' + esc(S.name) + '" placeholder="' + esc(L("namePlaceholder")) + '">' +
      '<button type="button" class="wbs-btn primary" id="wbsJoinGo" data-wbs-key="join">' + L("join") + "</button></div>";
    document.body.appendChild(join);
    if (!S.name) {
      join.hidden = false;
      setTimeout(function () { var i = q("#wbsJoinName"); if (i) i.focus(); }, 120);
    } else {
      join.hidden = true;
    }
    function doJoin() {
      var v = (q("#wbsJoinName").value || "").trim();
      if (!v) { q("#wbsJoinName").focus(); return; }
      S.name = v;
      store("fan.wbs.name", v);
      var nm = q("#wbsStuName");
      if (nm) nm.textContent = v;
      join.hidden = true;
      if (!S.client) connect(); else announce();
      renderStudentHw();
    }
    q("#wbsJoinGo").addEventListener("click", doJoin);
    q("#wbsJoinName").addEventListener("keydown", function (e) { if (e.key === "Enter") doJoin(); });

    connect();
    renderStudentBar();
    renderStudentHw();
    showNextLesson();
    var langBtn = document.getElementById("langBtn");
    if (langBtn) langBtn.addEventListener("click", function () { setTimeout(showNextLesson, 80); });
  }
  function renderStudentBar() {
    var st = q("#wbsStuState");
    if (st) st.textContent = S.ended ? L("sessionOver") : statusLabel(S.status);
    var hb = q("#wbsHelpBtn");
    if (hb) hb.classList.toggle("is-on", !!S.help);
    paintConn();
  }
  function paintStudentLock() {
    var ov = q("#wbsLockOv");
    if (!ov) return;
    var msg = "";
    if (S.ended) msg = L("sessionOver");
    else if (S.locked) msg = L("locked");
    else if (S.perm === "view") msg = L("viewOnly");
    ov.hidden = !msg;
    var tx = q("#wbsLockTxt");
    if (tx) tx.textContent = msg;
    ov.classList.toggle("is-view", S.perm === "view" && !S.locked && !S.ended);
    var hb = q("#wbsHelpBtn");
    if (hb) hb.hidden = S.ended;
  }
  function drawOpOnOwn(op) {
    var cv = document.getElementById("wbCanvas");
    if (!cv) return;
    drawOp(cv.getContext("2d"), op, cv.width, cv.height);
    var b = document.getElementById("wbBoard");
    if (b) b.classList.add("has-ink");
  }
  function clearOwnBoard() {
    var cv = document.getElementById("wbCanvas");
    if (!cv) return;
    var c = cv.getContext("2d");
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cv.width, cv.height);
    c.restore();
    var b = document.getElementById("wbBoard");
    if (b) b.classList.remove("has-ink");
  }
  function shrink(file, cb) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var w = img.width, h = img.height, max = 1600;
        if (w > max) { h = Math.round(h * max / w); w = max; }
        function attempt(width, height, q) {
          var cv = document.createElement("canvas");
          cv.width = width; cv.height = height;
          cv.getContext("2d").drawImage(img, 0, 0, width, height);
          var data = cv.toDataURL("image/jpeg", q);
          if (data.length > MAX_IMG && q > 0.5) return attempt(width, height, q - 0.08);
          if (data.length > MAX_IMG) return attempt(Math.round(width * 0.78), Math.round(height * 0.78), 0.8);
          return data;
        }
        cb(attempt(w, h, 0.86));
      };
      img.onerror = function () { cb(null); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }
  function makeThumb(full, cb) {
    var img = new Image();
    img.onload = function () {
      var w = img.width, h = img.height, max = 720;
      if (w > max) { h = Math.round(h * max / w); w = max; }
      function attempt(width, height, q) {
        var cv = document.createElement("canvas");
        cv.width = width; cv.height = height;
        cv.getContext("2d").drawImage(img, 0, 0, width, height);
        var data = cv.toDataURL("image/jpeg", q);
        if (data.length > MAX_THUMB && q > 0.34) return attempt(width, height, q - 0.1);
        return data;
      }
      cb(attempt(w, h, 0.62));
    };
    img.onerror = function () { cb(full); };
    img.src = full;
  }
  function openPhoto(src) {
    if (!src) return;
    var m = el("div", "wbs-modal");
    m.id = "wbsPhoto";
    m.innerHTML = '<div class="wbs-photo"><img alt=""><button type="button" class="wbs-x" aria-label="' + esc(L("close")) + '">&times;</button></div>';
    var im = m.querySelector("img");
    im.src = src;
    m.addEventListener("click", function (e) { if (e.target === m || e.target.className === "wbs-x") m.parentNode.removeChild(m); });
    document.body.appendChild(m);
  }
  function renderStudentHw() {
    var box = q("#wbsStuHw");
    if (!box) return;
    if (!S.hw || !S.hw.title) { box.hidden = true; return; }
    box.hidden = false;
    var sub = S.subs[S.sid];
    var g = S.grades[S.sid];
    box.innerHTML =
      '<div class="wbs-hw-head"><p class="wbs-eyebrow" data-wbs-key="hw">' + L("hw") + "</p>" +
      "<h2>" + esc(S.hw.title) + "</h2>" +
      (S.hw.note ? '<p class="wbs-lead">' + esc(S.hw.note) + "</p>" : "") +
      '<p class="wbs-hw-meta">' + (S.hw.due ? '<span class="wbs-tag">' + L("hwDue") + ": " + esc(S.hw.due) + "</span>" : "") +
      (sub ? '<span class="wbs-tag ok">' + L("hwSent") + "</span>" : "") + "</p></div>" +
      '<div class="wbs-hw-photo">' + (sub ? '<img src="' + esc(sub.img) + '" alt="">' : '<div class="wbs-hw-empty"><span>' + L("hwTake") + "</span></div>") + "</div>" +
      '<p class="wbs-hint" id="wbsHwStatus"></p>' +
      '<div class="wbs-hw-actions"><button type="button" class="wbs-btn primary" id="wbsHwBtn">' +
      (sub ? L("hwNew") : L("hwSend")) + "</button></div>" +
      '<div class="wbs-grade' + (g ? " has-grade" : "") + '">' +
      '<b data-wbs-key="yourGrade">' + L("yourGrade") + "</b>" +
      (g ? '<div class="wbs-stars is-static">' + starsHtml(g.stars || 0) + "</div>" +
        (g.note ? '<p class="wbs-grade-note">' + esc(g.note) + "</p>" : "") : '<p class="wbs-hint">' + L("noGradeYet") + "</p>") +
      "</div>";
    var btn = q("#wbsHwBtn");
    if (btn) btn.addEventListener("click", function () { var f = q("#wbsHwFile"); if (f) f.click(); });
    var shot = q("#wbsStuHw .wbs-hw-photo img");
    if (shot) shot.addEventListener("click", function () { openPhoto(S.fullPhotos[S.sid] || (S.subs[S.sid] && S.subs[S.sid].img)); });

  }

  /* ---------------- stroke recorder on the shared canvas ---------------- */
  function attachRecorder() {
    var cv = document.getElementById("wbCanvas");
    if (!cv || cv.__wbsRec) return;
    cv.__wbsRec = true;
    var cur = null, idleTimer = null, sent = false;
    function toolNow() { var b = q("#wbTools .wb-tool.is-on"); return b ? b.getAttribute("data-tool") : "pen"; }
    function colorNow() {
      var s = q("#wbColors .swatch.is-on");
      if (s) return s.getAttribute("data-color");
      var c = q("#wbColor");
      return c ? c.value : "#0A1F3C";
    }
    function sizeNow() { var s = q("#wbSizes .size.is-on"); return s ? (parseInt(s.getAttribute("data-size"), 10) || 6) : 6; }
    function letterNow() { var b = q("#wbLetterGrid .wb-letter.is-on"); return b ? b.textContent : "\u0628"; }
    function stickerNow() { var b = q("#wbStickerGrid .wb-sticker.is-on"); return b ? b.getAttribute("data-sticker") : "star"; }
    function norm(ev) {
      var r = cv.getBoundingClientRect();
      return [Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height))];
    }
    function emit(op) {
      if (S.role !== "student" || !S.code) return;
      S.ops.push(op);
      if (S.ops.length > 2500) S.ops = S.ops.slice(-1800);
      sendMsg({ t: "ops", ops: [op] });
    }
    function setTyping() {
      if (S.role !== "student") return;
      if (S.status !== "typing") { S.status = "typing"; sendMsg({ t: "status", status: "typing" }); renderStudentBar(); }
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(function () {
        if (S.status === "typing") { S.status = "online"; sendMsg({ t: "status", status: "online" }); renderStudentBar(); }
      }, 4000);
    }
    cv.addEventListener("pointerdown", function (ev) {
      if (!S.role || S.perm === "view" || S.locked) return;
      var tool = toolNow();
      if (tool === "text") { watchText(); return; }
      var p = norm(ev), r = cv.getBoundingClientRect(), sw = sizeNow() / r.width;
      if (tool === "letter") { emit({ k: "g", text: letterNow(), color: colorNow(), f: (sizeNow() * 8) / r.width, p: p }); setTyping(); return; }
      if (tool === "sticker") { emit({ k: "st", id: stickerNow(), color: colorNow(), sw: sw, p: p }); setTyping(); return; }
      setTyping();
      if (tool === "line" || tool === "rect" || tool === "ellipse" || tool === "arrow") {
        cur = { kind: "sh", tool: tool, color: colorNow(), sw: sw, a: p, b: p };
        return;
      }
      cur = { kind: "s", tool: tool, color: colorNow(), sw: sw, pts: [p] };
    }, true);
    cv.addEventListener("pointermove", function (ev) {
      if (!cur) return;
      var p = norm(ev);
      if (cur.kind === "sh") { cur.b = p; return; }
      var last = cur.pts[cur.pts.length - 1];
      if (Math.abs(p[0] - last[0]) * cv.width < 2 && Math.abs(p[1] - last[1]) * cv.height < 2) return;
      cur.pts.push(p);
      setTyping();
    }, true);
    function finish() {
      if (!cur) return;
      var c = cur;
      cur = null;
      if (c.kind === "sh") emit({ k: "sh", tool: c.tool, color: c.color, sw: c.sw, a: c.a, b: c.b });
      else emit({ k: "s", tool: c.tool, color: c.color, sw: c.sw, pts: c.pts });
    }
    cv.addEventListener("pointerup", finish, true);
    cv.addEventListener("pointercancel", finish, true);
    cv.addEventListener("pointerleave", finish, true);
    function watchText() {
      var boardEl = document.getElementById("wbBoard");
      if (!boardEl) return;
      var obs = new MutationObserver(function (muts) {
        muts.forEach(function (mu) {
          Array.prototype.forEach.call(mu.addedNodes, function (n) {
            if (!n || n.nodeType !== 1 || !n.classList || !n.classList.contains("wb-textbox")) return;
            var input = n.querySelector("input");
            if (!input) return;
            sent = false;
            function commit() {
              if (sent) return;
              sent = true;
              var v = (input.value || "").trim();
              if (!v) return;
              var r = boardEl.getBoundingClientRect();
              var left = parseFloat(n.style.insetInlineStart) || 0, top = parseFloat(n.style.top) || 0;
              emit({ k: "g", text: v, color: colorNow(), f: (sizeNow() * 6) / r.width, p: [left / r.width, top / r.height] });
            }
            input.addEventListener("blur", commit);
            input.addEventListener("keydown", function (e) { if (e.key === "Enter") commit(); });
          });
        });
      });
      obs.observe(boardEl, { childList: true });
    }
  }


  /* ---------------- sheet behind the board: mushaf, image, PDF ---------------- */
  var SHEET = { kind: null, page: 0, total: 0, src: null, label: "" };
  var pdfDoc = null, pdfName = "";
  var MUSHAF_TOTAL = 604;

  var CREDIT_HTML = '\u0645\u0635\u062d\u0641 \u0627\u0644\u0645\u062f\u064a\u0646\u0629 \u00b7 ' +
    '<a href="https://qurancomplex.gov.sa/mushaf-printing" target="_blank" rel="noopener">\u0645\u062c\u0645\u0639 \u0627\u0644\u0645\u0644\u0643 \u0641\u0647\u062f</a>';
  var MUSHAF_PAGES = [
    { page: 1, ar: "\u0627\u0644\u0641\u0627\u062a\u062d\u0629", en: "Al-Fatihah" },
    { page: 601, ar: "\u0627\u0644\u0639\u0635\u0631", en: "Al-'Asr" },
    { page: 602, ar: "\u0627\u0644\u0643\u0648\u062b\u0631", en: "Al-Kawthar" },
    { page: 603, ar: "\u0627\u0644\u0643\u0627\u0641\u0631\u0648\u0646", en: "Al-Kafirun" },
    { page: 604, ar: "\u0627\u0644\u0625\u062e\u0644\u0627\u0635 \u0648\u0627\u0644\u0645\u0639\u0648\u0630\u062a\u0627\u0646", en: "Al-Ikhlas, Al-Falaq, An-Nas" }
  ];
  function isAr() { return document.documentElement.getAttribute("lang") === "ar"; }
  /* every page of the mushaf ships at the same size: 1080 x 1722, the King Fahd
     Complex edition the publisher allows us to host */
  function mushafLocal(n) {
    return "images/mushaf/page-" + n + ".webp";
  }
  /* ---------------- the board on the whole screen ---------------- */
  var FULL = false;
  function paintFullscreen() {
    document.body.classList.toggle("wb-full", FULL);
    /* on a phone the tools panel would push the board off the screen */
    var wbBox = q(".wb");
    if (FULL && wbBox && window.innerWidth <= 760 && !wbBox.classList.contains("wbt-rail-closed")) {
      var tgl = q("#wbRailToggle");
      if (tgl) tgl.click();
    }
    var exitBtn = q("#wbsFullExit");
    if (exitBtn) exitBtn.hidden = !FULL;
    var btn = q("#wbsFull");
    if (btn) {
      btn.innerHTML = FULL
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
      var label = L(FULL ? "fullscreenExit" : "fullscreen");
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
      btn.classList.toggle("is-on", FULL);
    }
  }
  function toggleFullscreen() {
    FULL = !FULL;
    paintFullscreen();
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && FULL) { FULL = false; paintFullscreen(); }
  });

  /* the three readers, opened into the session as a page behind the board */
  var BOOKS_SHEET = [
    { id: "noor", ar: "نور البيان", en: "Nour al-Bayan", archive: "20200405_20200405_0911", pages: 98 },
    { id: "fath", ar: "فتح الرحمن", en: "Fath ar-Rahman", archive: "1-compressed_202607", pages: 93 },
    { id: "baghdadiya", ar: "القاعدة البغدادية", en: "Al-Qaida al-Baghdadiyya", archive: "216-pdf_202105", pages: 74 }
  ];
  function bookById(id) {
    for (var i = 0; i < BOOKS_SHEET.length; i++) if (BOOKS_SHEET[i].id === id) return BOOKS_SHEET[i];
    return null;
  }
  /* The three readers are copied into the repository, one webp per page, so a lesson does not
     depend on archive.org being reachable while the student is watching. If a page is missing
     from the local copy the sheet falls back to the archive.org image for that page. */
  function bookPageNum(n) {
    var t = String(Math.max(1, n));
    while (t.length < 3) t = "0" + t;
    return t;
  }
  function bookPageUrl(b, n) {
    return "images/books/" + b.id + "/" + bookPageNum(n) + ".webp";
  }
  function bookArchiveUrl(b, n) {
    return "https://archive.org/download/" + b.archive + "/page/n" + (Math.max(1, n) - 1) + "_w800.jpg";
  }
  function showBookPage(id, n) {
    var b = bookById(id);
    if (!b) return;
    n = Math.max(1, Math.min(b.pages, parseInt(n, 10) || 1));
    setSheet({ t: "sheet", kind: "book", book: id, page: n, total: b.pages, src: bookPageUrl(b, n), label: isAr() ? b.ar : b.en }, true);
  }
  function openBookPicker() {
    if (q("#wbsBookDlg")) return;
    var m = el("div", "wbs-modal");
    m.id = "wbsBookDlg";
    var opts = BOOKS_SHEET.map(function (b) {
      return '<option value="' + b.id + '">' + esc(isAr() ? b.ar : b.en) + " — " + b.pages + " " + (isAr() ? "صفحة" : "pages") + "</option>";
    }).join("");
    m.innerHTML =
      '<div class="wbs-dlg wbs-dlg-sm" role="dialog" aria-modal="true">' +
      '<button type="button" class="wbs-x" id="wbsBookClose" aria-label="' + esc(L("close")) + '">&times;</button>' +
      '<h2>' + L("bookTitle") + "</h2>" +
      '<p class="wbs-lead">' + L("bookLead") + "</p>" +
      '<label class="wbs-field"><span>' + L("bookPick") + '</span><select id="wbsBookSel">' + opts + "</select></label>" +
      '<div class="wbs-mushaf-go"><input id="wbsBookPage" type="number" min="1" max="604" inputmode="numeric" placeholder="' + esc(L("pageNumber")) + '">' +
      '<button type="button" class="wbs-btn primary" id="wbsBookGo">' + L("openBook") + "</button></div>" +
      "</div>";
    document.body.appendChild(m);
    function close() { if (m.parentNode) m.parentNode.removeChild(m); }
    q("#wbsBookClose", m).addEventListener("click", close);
    m.addEventListener("click", function (e) { if (e.target === m) close(); });
    q("#wbsBookGo", m).addEventListener("click", function () {
      var v = parseInt(q("#wbsBookPage", m).value, 10) || 1;
      showBookPage(q("#wbsBookSel", m).value, v);
      close();
    });
    q("#wbsBookPage", m).addEventListener("keydown", function (e) {
      if (e.key === "Enter") { showBookPage(q("#wbsBookSel", m).value, parseInt(this.value, 10) || 1); close(); }
    });
  }

  function buildSheetUI() {
    var wb = q('.page[data-page="whiteboard"] .wb');
    var board = q("#wbBoard");
    if (!wb || !board || q("#wbsSheetBar")) return;
    var bar = el("div", "wbs-sheet-bar");
    bar.id = "wbsSheetBar";
    bar.innerHTML =
      '<span class="wbs-sheet-label" data-wbs-key="sheetLabel">' + L("sheetLabel") + "</span>" +
      '<button type="button" class="wbs-tool" id="wbsMushaf" data-wbs-key="mushaf">' + L("mushaf") + "</button>" +
      '<button type="button" class="wbs-tool" id="wbsBook" data-wbs-key="book">' + L("book") + "</button>" +
      '<button type="button" class="wbs-tool" id="wbsImage" data-wbs-key="insertImage">' + L("insertImage") + "</button>" +
      '<button type="button" class="wbs-tool" id="wbsPdf" data-wbs-key="insertPdf">' + L("insertPdf") + "</button>" +
      '<span class="wbs-sheet-nav" id="wbsSheetNav" hidden>' +
      '<button type="button" class="wbs-tool" id="wbsSheetPrev" aria-label="' + esc(L("prevPage")) + '">&#8249;</button>' +
      '<span class="wbs-sheet-page" id="wbsSheetPage"></span>' +
      '<button type="button" class="wbs-tool" id="wbsSheetNext" aria-label="' + esc(L("nextPage")) + '">&#8250;</button>' +
      "</span>" +
      (S.role !== "student" ?
        '<span class="wbs-sheet-zoom" id="wbsZoomBox">' +
          '<button type="button" class="wbs-tool wbs-zoom-btn" id="wbsZoomOut" aria-label="' + esc(L("zoomOut")) + '" title="' + esc(L("zoomOut")) + '">\u2212</button>' +
          '<button type="button" class="wbs-tool wbs-zoom-btn" id="wbsZoomReset" aria-label="' + esc(L("zoomReset")) + '" title="' + esc(L("zoomReset")) + '">100%</button>' +
          '<button type="button" class="wbs-tool wbs-zoom-btn" id="wbsZoomIn" aria-label="' + esc(L("zoomIn")) + '" title="' + esc(L("zoomIn")) + '">+</button>' +
          '<button type="button" class="wbs-tool wbs-zoom-btn" id="wbsPan" aria-label="' + esc(L("panMode")) + '" title="' + esc(L("panMode")) + '">\u2725</button>' +
        "</span>" : "") +
      '<span class="wbs-grow"></span>' +
      '<button type="button" class="wbs-tool" id="wbsSheetClear" data-wbs-key="removeSheet" hidden>' + L("removeSheet") + "</button>" +
      '<button type="button" class="wbs-tool wbs-full-btn" id="wbsFull" aria-label="' + esc(L("fullscreen")) + '" title="' + esc(L("fullscreen")) + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>';
    wb.insertBefore(bar, board);
    var credit = el("div", "wbs-sheet-credit");
    credit.id = "wbsCredit";
    credit.hidden = true;
    credit.innerHTML = CREDIT_HTML;
    wb.insertBefore(credit, board);
    var layer = el("div", "wb-sheet");
    layer.id = "wbSheet";
    layer.hidden = true;
    layer.innerHTML = '<img id="wbSheetImg" alt="">';
    board.insertBefore(layer, board.firstChild);
    var imgInput = el("input");
    imgInput.type = "file"; imgInput.accept = "image/*"; imgInput.id = "wbsSheetFile"; imgInput.hidden = true;
    document.body.appendChild(imgInput);
    var pdfInput = el("input");
    pdfInput.type = "file"; pdfInput.accept = "application/pdf"; pdfInput.id = "wbsPdfFile"; pdfInput.hidden = true;
    document.body.appendChild(pdfInput);
    q("#wbsMushaf").addEventListener("click", openMushafPicker);
    var bookBtn = q("#wbsBook");
    if (bookBtn) bookBtn.addEventListener("click", openBookPicker);
    q("#wbsImage").addEventListener("click", function () { imgInput.click(); });
    q("#wbsPdf").addEventListener("click", function () { pdfInput.click(); });
    q("#wbsSheetPrev").addEventListener("click", function () { sheetStep(-1); });
    q("#wbsSheetNext").addEventListener("click", function () { sheetStep(1); });
    q("#wbsSheetClear").addEventListener("click", function () { setSheet(null, true); });
    var fullBtn = q("#wbsFull");
    if (fullBtn) fullBtn.addEventListener("click", function () { toggleFullscreen(); });
    if (!q("#wbsFullExit")) {
      var exitBtn = el("button", "wbs-full-exit");
      exitBtn.type = "button";
      exitBtn.id = "wbsFullExit";
      exitBtn.hidden = true;
      exitBtn.textContent = "\u2715";
      exitBtn.setAttribute("aria-label", L("fullscreenExit"));
      exitBtn.setAttribute("title", L("fullscreenExit"));
      exitBtn.addEventListener("click", function () { if (FULL) toggleFullscreen(); });
      document.body.appendChild(exitBtn);
    }
    if (S.role !== "student") {
      var zin = q("#wbsZoomIn"), zout = q("#wbsZoomOut"), zreset = q("#wbsZoomReset"), panBtn = q("#wbsPan");
      if (zin) zin.addEventListener("click", function () { setSheetView({ s: SHEETVIEW.s * 1.25, x: SHEETVIEW.x, y: SHEETVIEW.y }, true); });
      if (zout) zout.addEventListener("click", function () { setSheetView({ s: SHEETVIEW.s / 1.25, x: SHEETVIEW.x, y: SHEETVIEW.y }, true); });
      if (zreset) zreset.addEventListener("click", function () { setSheetView({ s: 1, x: 0, y: 0 }, true); });
      if (panBtn) panBtn.addEventListener("click", function () { setPanMode(!panMode); });
      var dragFrom = null;
      layer.addEventListener("pointerdown", function (e) {
        if (!panMode) return;
        dragFrom = { x: e.clientX, y: e.clientY, vx: SHEETVIEW.x, vy: SHEETVIEW.y };
        layer.setPointerCapture && layer.setPointerCapture(e.pointerId);
        e.preventDefault();
      });
      layer.addEventListener("pointermove", function (e) {
        if (!dragFrom) return;
        var r = board.getBoundingClientRect();
        var dx = (e.clientX - dragFrom.x) / Math.max(1, r.width) * 100;
        var dy = (e.clientY - dragFrom.y) / Math.max(1, r.height) * 100;
        setSheetView({ s: SHEETVIEW.s, x: dragFrom.vx + dx, y: dragFrom.vy + dy }, true);
      });
      var endDrag = function () { dragFrom = null; };
      layer.addEventListener("pointerup", endDrag);
      layer.addEventListener("pointercancel", endDrag);
      board.addEventListener("wheel", function (e) {
        if (!panMode || SHEET.kind === null) return;
        e.preventDefault();
        var step = e.deltaY < 0 ? 1.12 : 1 / 1.12;
        setSheetView({ s: SHEETVIEW.s * step, x: SHEETVIEW.x, y: SHEETVIEW.y }, true);
      }, { passive: false });
    }
    imgInput.addEventListener("change", function (ev) {
      var f = ev.target.files && ev.target.files[0];
      ev.target.value = "";
      if (f) insertSheetImage(f);
    });
    pdfInput.addEventListener("change", function (ev) {
      var f = ev.target.files && ev.target.files[0];
      ev.target.value = "";
      if (f) openPdf(f);
    });
    if (S.sheet && S.sheet.kind) applySheet(S.sheet, false);
  }
  /* ---- moving and zooming the page: the teacher drives, the student follows ---- */
  var SHEETVIEW = { s: 1, x: 0, y: 0 };
  var viewSentAt = 0, viewTimer = null, panMode = false;
  function clampView(v) {
    return {
      s: Math.max(1, Math.min(5, +v.s || 1)),
      x: Math.max(-90, Math.min(90, +v.x || 0)),
      y: Math.max(-90, Math.min(90, +v.y || 0))
    };
  }
  function paintSheetView() {
    var img = q("#wbSheetImg");
    if (!img) return;
    img.style.transform = "translate(" + SHEETVIEW.x + "%, " + SHEETVIEW.y + "%) scale(" + SHEETVIEW.s + ")";
    var lbl = q("#wbsZoomReset");
    if (lbl) lbl.textContent = Math.round(SHEETVIEW.s * 100) + "%";
  }
  function setSheetView(v, share) {
    SHEETVIEW = clampView(v);
    paintSheetView();
    if (!share || S.role === "student" || !S.code || !S.client) return;
    var send = function () {
      viewSentAt = nowMs();
      publishRetained("sheetview", SHEETVIEW);
    };
    if (nowMs() - viewSentAt > 90) send();
    else {
      if (viewTimer) clearTimeout(viewTimer);
      viewTimer = setTimeout(send, 110);
    }
  }
  function setPanMode(on) {
    panMode = !!on && S.role !== "student";
    var board = q("#wbBoard");
    if (board) board.classList.toggle("is-pan", panMode);
    var btn = q("#wbsPan");
    if (btn) btn.classList.toggle("is-on", panMode);
    if (panMode) setSheetView(SHEETVIEW, true);
  }
  function applySheet(s, share) {
    SHEET = s && s.kind ? s : { kind: null, page: 0, total: 0, src: null, label: "" };
    S.sheet = SHEET.kind ? SHEET : null;
    var layer = q("#wbSheet"), img = q("#wbSheetImg"), nav = q("#wbsSheetNav"), clearBtn = q("#wbsSheetClear");
    if (!layer || !img) return;
    img.onerror = null;
    if (!SHEET.kind) { layer.hidden = true; img.removeAttribute("src"); }
    else {
      img.src = SHEET.src; layer.hidden = false;
      var bk = SHEET.kind === "book" ? bookById(SHEET.book) : null;
      if (bk) {
        img.onerror = function () {
          img.onerror = null;
          if (String(img.src).indexOf("archive.org") < 0) img.src = bookArchiveUrl(bk, SHEET.page);
        };
      }
    }
    if (nav) nav.hidden = !(SHEET.kind === "mushaf" || SHEET.kind === "pdf" || SHEET.kind === "book");
    var lbl = q("#wbsSheetPage");
    if (lbl) lbl.textContent = (SHEET.kind === "mushaf" || SHEET.kind === "pdf" || SHEET.kind === "book") ? L("pageOf", { n: SHEET.page, total: SHEET.total }) : "";
    if (clearBtn) clearBtn.hidden = !SHEET.kind;
    var credit = q("#wbsCredit");
    if (credit) {
      if (SHEET.kind === "mushaf") { credit.hidden = false; credit.innerHTML = CREDIT_HTML; }
      else if (SHEET.kind === "book") { credit.hidden = false; credit.textContent = SHEET.label || ""; }
      else { credit.hidden = true; }
    }
    SHEETVIEW = { s: 1, x: 0, y: 0 };
    paintSheetView();
    if (share && S.code && S.client) {
      publishRetained("sheet", SHEET);
      publishRetained("sheetview", SHEETVIEW);
    }
  }
  function setSheet(s, share) { applySheet(s, share); }
  function sheetStep(d) {
    if (SHEET.kind === "mushaf") showMushafPage(SHEET.page + d);
    else if (SHEET.kind === "book") showBookPage(SHEET.book || (BOOKS_SHEET[0] && BOOKS_SHEET[0].id), SHEET.page + d);
    else if (SHEET.kind === "pdf") renderPdfPage(SHEET.page + d);
  }
  function showMushafPage(n) {
    n = Math.max(1, Math.min(MUSHAF_TOTAL, parseInt(n, 10) || 1));
    setSheet({ t: "sheet", kind: "mushaf", page: n, total: MUSHAF_TOTAL, src: mushafLocal(n), label: "" }, true);
    var probe = new Image();
    probe.onerror = function () {
      setSheet({ t: "sheet", kind: "mushaf", page: n, total: MUSHAF_TOTAL, src: "images/mushaf/page-" + n + ".webp", label: "" }, true);
    };
    probe.src = mushafLocal(n);
  }
  function openMushafPicker() {
    if (q("#wbsMushafDlg")) return;
    var m = el("div", "wbs-modal");
    m.id = "wbsMushafDlg";
    var picks = MUSHAF_PAGES.map(function (p) {
      return '<button type="button" class="wbs-mushaf-btn" data-page="' + p.page + '"><b>' +
        esc(isAr() ? p.ar : p.en) + "</b><span>" + L("pageN", { n: p.page }) + "</span></button>";
    }).join("");
    m.innerHTML =
      '<div class="wbs-dlg wbs-dlg-sm" role="dialog" aria-modal="true">' +
      '<button type="button" class="wbs-x" id="wbsMushafClose" aria-label="' + esc(L("close")) + '">&times;</button>' +
      '<h2 data-wbs-key="mushafTitle">' + L("mushafTitle") + "</h2>" +
      '<p class="wbs-lead" data-wbs-key="mushafLead">' + L("mushafLead") + "</p>" +
      '<div class="wbs-mushaf-grid">' + picks + "</div>" +
      '<div class="wbs-mushaf-go"><input id="wbsMushafPage" type="number" min="1" max="' + MUSHAF_TOTAL +
      '" inputmode="numeric" placeholder="' + esc(L("pageNumber")) + '"><button type="button" class="wbs-btn primary" id="wbsMushafGo">' + L("go") + "</button></div>" +
      "</div>";
    document.body.appendChild(m);
    function close() { if (m.parentNode) m.parentNode.removeChild(m); }
    q("#wbsMushafClose", m).addEventListener("click", close);
    m.addEventListener("click", function (e) { if (e.target === m) close(); });
    m.querySelectorAll("[data-page]").forEach(function (b) {
      b.addEventListener("click", function () { showMushafPage(b.getAttribute("data-page")); close(); });
    });
    q("#wbsMushafGo", m).addEventListener("click", function () {
      var v = parseInt(q("#wbsMushafPage", m).value, 10);
      if (v) { showMushafPage(v); close(); }
    });
    q("#wbsMushafPage", m).addEventListener("keydown", function (e) {
      if (e.key === "Enter") { var v = parseInt(this.value, 10); if (v) { showMushafPage(v); close(); } }
    });
  }
  function insertSheetImage(file) {
    var r = new FileReader();
    r.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = 1600, w = img.width, h = img.height;
        if (w > max) { h = Math.round(h * max / w); w = max; }
        var cv = document.createElement("canvas");
        cv.width = w; cv.height = h;
        cv.getContext("2d").drawImage(img, 0, 0, w, h);
        var q2 = 0.85, data = cv.toDataURL("image/jpeg", q2);
        while (data.length > 700000 && q2 > 0.4) { q2 -= 0.1; data = cv.toDataURL("image/jpeg", q2); }
        setSheet({ t: "sheet", kind: "image", page: 1, total: 1, src: data, label: file.name }, true);
      };
      img.onerror = function () { alert(L("imageFailed")); };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  }
  function openPdf(file) {
    if (!window.pdfjsLib) { alert(L("pdfMissing")); return; }
    try { pdfjsLib.GlobalWorkerOptions.workerSrc = "js/vendor/pdf.worker.min.js"; } catch (e) {}
    var r = new FileReader();
    r.onload = function () {
      pdfjsLib.getDocument({ data: new Uint8Array(r.result) }).promise.then(function (doc) {
        pdfDoc = doc;
        pdfName = file.name;
        renderPdfPage(1);
      }, function () { alert(L("pdfFailed")); });
    };
    r.readAsArrayBuffer(file);
  }
  function renderPdfPage(n) {
    if (!pdfDoc) return;
    n = Math.max(1, Math.min(pdfDoc.numPages, parseInt(n, 10) || 1));
    pdfDoc.getPage(n).then(function (page) {
      var base = page.getViewport({ scale: 1 });
      var scale = Math.min(2.2, 1600 / base.width);
      var v = page.getViewport({ scale: scale });
      var cv = document.createElement("canvas");
      cv.width = Math.round(v.width);
      cv.height = Math.round(v.height);
      page.render({ canvasContext: cv.getContext("2d"), viewport: v }).promise.then(function () {
        var data = cv.toDataURL("image/jpeg", 0.8);
        setSheet({ t: "sheet", kind: "pdf", page: n, total: pdfDoc.numPages, src: data, label: pdfName }, true);
      });
    });
  }

  /* ---------------- init ---------------- */
  function resumeTeacher() {
    var last = store("fan.wbs.last");
    if (!last || !last.code) return;
    if (nowMs() - (last.startedAt || 0) > 12 * 3600 * 1000) { store("fan.wbs.last", null); return; }
    S.role = "teacher";
    S.sid = "teacher";
    S.code = last.code;
    S.startedAt = last.startedAt || nowMs();
    S.active = true;
    S.ended = false;
    connect();
    if (SHEET && SHEET.kind) publishRetained("sheet", SHEET);
    var bar = q("#wbsBar");
    if (bar) bar.hidden = false;
    var launch = q("#wbsLaunch");
    if (launch) launch.hidden = true;
    renderBar();
    if (timerId) clearInterval(timerId);
    timerId = setInterval(renderBar, 1000);
  }
  function pruneLeft() {
    var changed = false;
    Object.keys(S.students).forEach(function (k) {
      var s = S.students[k];
      if (s.status !== "left" && s.seen && nowMs() - s.seen > 32000) { s.status = "left"; changed = true; }
    });
    if (changed) { renderCards(); renderBar(); renderDialog(); }
  }
  function init() {
    var hash = location.hash || "";
    var m = /[?&]session=(\d{6})/.exec(hash);
    var nm = /[?&]name=([^&]+)/.exec(hash);
    if (m) {
      buildStudent(m[1]);
      if (nm) {
        S.name = decodeURIComponent(nm[1]);
        store("fan.wbs.name", S.name);
        var join = q("#wbsJoin");
        if (join) join.hidden = true;
        var nn = q("#wbsStuName");
        if (nn) nn.textContent = S.name;
        announce();
      }
    } else {
      buildTeacher();
      resumeTeacher();
    }
    /* the board page may finish drawing after this runs: keep trying until the bar is in */
    var wantedBook = /[?&]book=([a-z]+)/.exec(hash);
    var wantedPage = /[?&]page=(\d+)/.exec(hash);
    (function buildWhenReady(n) {
      buildSheetUI();
      if (q("#wbsSheetBar")) {
        if (wantedBook && S.role !== "student") {
          var bk = bookById(wantedBook[1]);
          if (bk) showBookPage(bk.id, wantedPage ? parseInt(wantedPage[1], 10) : 1);
          wantedBook = null;
        }
        return;
      }
      if (n <= 0) return;
      setTimeout(function () { buildWhenReady(n - 1); }, 400);
    })(40);
    attachRecorder();
    window.addEventListener("hashchange", function () {
      buildSheetUI();
      var m2 = /[?&]session=(\d{6})/.exec(location.hash || "");
      if (m2 && S.role !== "student") location.reload();
      if (!m2 && S.role === "student") location.reload();
    });
    try {
      new MutationObserver(function () { relabel(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    } catch (e) {}
    setInterval(function () {
      if (S.role === "student" && S.connected && S.name) sendMsg({ t: "hi" });
    }, 8000);
    setInterval(function () {
      if (S.role === "teacher") { pruneLeft(); renderBar(); }
    }, 5000);
    window.addEventListener("resize", function () {
      Object.keys(S.students).forEach(function (sid) { sizeCard(sid); });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
