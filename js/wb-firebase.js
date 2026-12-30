/* Firebase Realtime Database transport for the whiteboard sessions.
   Same interface as the MQTT client so wb-live.js does not change:
   connect / subscribe / publish / close, plus onMessage(topic, payload, retained).
   Uses the RTDB REST API with server-sent events, so no SDK and no CDN. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.WBFB = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var NS = "fan-wb/v2/";

  function Client(opts) {
    opts = opts || {};
    this.base = (opts.url || "").replace(/\/+$/, "");
    this.ns = opts.ns || NS;
    this.onMessage = opts.onMessage || function () {};
    this.onWrite = opts.onWrite || function () {};
    this.onStatus = opts.onStatus || function () {};
    this.es = null;
    this.code = null;
    this.topic = null;
    this.ready = false;
  }
  Client.prototype.connect = function () {
    var self = this;
    self.onStatus("connecting");
    if (!self.base) { self.onStatus("error"); return; }
    setTimeout(function () {
      self.ready = true;
      self.onStatus("open");
      self.startStream();
    }, 0);
  };
  Client.prototype.subscribe = function (topic) {
    this.topic = topic;
    this.startStream();
  };
  Client.prototype.startStream = function () {
    var self = this;
    if (!self.ready || !self.topic) return;
    var code = this.topic.split("/")[2];
    if (!code) return;
    if (self.es && self.code === code) return;
    self.code = code;
    if (self.es) { try { self.es.close(); } catch (e) {} }
    var url = self.base + "/sessions/" + code + ".json";
    var es;
    try { es = new EventSource(url); } catch (e) { self.onStatus("error"); return; }
    self.es = es;
    es.onopen = function () { self.fails = 0; self.onStatus("open"); };
    es.onerror = function () {
      self.fails = (self.fails || 0) + 1;
      self.onStatus(self.fails >= 3 ? "error" : "connecting");
    };
    es.onmessage = function (ev) { self.handle(ev); };
    es.addEventListener("put", function (ev) { self.handle(ev); });
    es.addEventListener("patch", function (ev) { self.handle(ev); });
  };
  Client.prototype.handle = function (ev) {
    var self = this, parsed;
    try { parsed = JSON.parse(ev.data); } catch (e) { return; }
    if (!parsed) return;
    var code = self.code;
    if (!code) return;
    var path = parsed.path || "/", value = parsed.data;
    var m;
    if (path === "/" && value && typeof value === "object") {
      if (value.m) Object.keys(value.m).forEach(function (k) { self.deliver("m", JSON.stringify(value.m[k]), false); });
      if (value.hw) self.deliver("hw", JSON.stringify(value.hw), true);
      if (value.sheet) self.deliver("sheet", JSON.stringify(value.sheet), true);
      if (value.sheetview) self.deliver("sheetview", JSON.stringify(value.sheetview), true);
      if (value.subs) Object.keys(value.subs).forEach(function (sid) { self.deliver("sub/" + sid, JSON.stringify(value.subs[sid]), true); });
      if (value.grades) Object.keys(value.grades).forEach(function (sid) { self.deliver("grade/" + sid, JSON.stringify(value.grades[sid]), true); });
      return;
    }
    if ((m = /^\/m\/([^/]+)$/.exec(path))) { if (value) self.deliver("m", JSON.stringify(value), false); return; }
    if (path === "/m" && value && typeof value === "object") {
      Object.keys(value).forEach(function (k) { self.deliver("m", JSON.stringify(value[k]), false); });
      return;
    }
    if (path === "/hw") { if (value) self.deliver("hw", JSON.stringify(value), true); return; }
    if (path === "/sheet") { if (value) self.deliver("sheet", JSON.stringify(value), true); return; }
    if (path === "/sheetview") { if (value) self.deliver("sheetview", JSON.stringify(value), true); return; }
    if ((m = /^\/subs\/([^/]+)$/.exec(path))) { if (value) self.deliver("sub/" + m[1], JSON.stringify(value), true); return; }
    if ((m = /^\/grades\/([^/]+)$/.exec(path))) { if (value) self.deliver("grade/" + m[1], JSON.stringify(value), true); return; }
  };
  Client.prototype.deliver = function (rest, payload, retained) {
    try { this.onMessage(this.ns + this.code + "/" + rest, payload, !!retained); } catch (e) {}
  };
  Client.prototype.publish = function (topic, payload, retain) {
    var self = this;
    if (!self.base) return false;
    var parts = String(topic).split("/");
    var code = parts[2];
    var rest = parts.slice(3).join("/");
    if (!code || !rest) return false;
    var path, method = "PUT";
    if (rest === "m") { path = "sessions/" + code + "/m"; method = "POST"; }
    else if (rest === "hw") path = "sessions/" + code + "/hw";
    else if (rest === "sheet") path = "sessions/" + code + "/sheet";
    else if (rest === "sheetview") path = "sessions/" + code + "/sheetview";
    else if (rest.indexOf("sub/") === 0) path = "sessions/" + code + "/subs/" + rest.slice(4);
    else if (rest.indexOf("grade/") === 0) path = "sessions/" + code + "/grades/" + rest.slice(6);
    else if (rest.indexOf("photo/") === 0) path = "photos/" + code + "/" + rest.slice(6);
    else return false;
    var body;
    if (payload == null) body = "null";
    else if (typeof payload === "string") body = payload;
    else if (payload.length === 0) body = "null";
    else body = new TextDecoder().decode(payload);
    /* a write that does not land is retried, then reported: the page shows it */
    var tries = 0;
    function attempt() {
      tries++;
      fetch(self.base + "/" + path + ".json", {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: body
      }).then(function (r) {
        if (r.ok) { self.onWrite(path, true); return; }
        throw new Error("status " + r.status);
      }).catch(function (e) {
        if (tries < 4) {
          setTimeout(attempt, [400, 1200, 3000][tries - 1] || 3000);
          return;
        }
        if (window.console) console.warn("[wb] write failed", path, e && e.message);
        self.onWrite(path, false);
      });
    }
    attempt();
    return true;
  };
  Client.prototype.getPhoto = function (code, sid) {
    var self = this;
    return fetch(self.base + "/photos/" + code + "/" + sid + ".json").then(function (r) {
      if (!r.ok) return null;
      return r.json();
    });
  };
  Client.prototype.close = function () {
    this.ready = false;
    if (this.es) { try { this.es.close(); } catch (e) {} this.es = null; }
    this.onStatus("closed");
  };
  return { Client: Client, connected: function (c) { return !!(c && c.ready); } };
});
