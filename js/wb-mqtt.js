/* Minimal MQTT 3.1.1 client over WebSocket for the whiteboard session relay.
   No dependency: CONNECT / SUBSCRIBE / PUBLISH (QoS 0) / PING. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.WBMQTT = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var TE = typeof TextEncoder !== "undefined" ? new TextEncoder() : null;
  function enc(s) { return TE.encode(s); }
  function u16(n) { return [(n >> 8) & 255, n & 255]; }
  function strBytes(s) {
    var b = enc(s), o = new Uint8Array(2 + b.length);
    o[0] = (b.length >> 8) & 255; o[1] = b.length & 255; o.set(b, 2); return o;
  }
  function pack(type, parts) {
    var len = 0, i;
    for (i = 0; i < parts.length; i++) len += parts[i].length;
    var rl = [], n = len;
    do { var d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; rl.push(d); } while (n > 0);
    var out = new Uint8Array(1 + rl.length + len);
    out[0] = type; out.set(rl, 1);
    var at = 1 + rl.length;
    for (i = 0; i < parts.length; i++) { out.set(parts[i], at); at += parts[i].length; }
    return out;
  }
  function Client(opts) {
    opts = opts || {};
    this.url = opts.url;
    this.clientId = opts.clientId || ("fanwb" + Math.random().toString(36).slice(2, 10));
    this.onMessage = opts.onMessage || function () {};
    this.onStatus = opts.onStatus || function () {};
    this.keepalive = opts.keepalive || 50;
    this.wantOpen = false;
    this.ws = null;
    this.pid = 1;
    this.buf = new Uint8Array(0);
    this.pendingSubs = [];
    this.retry = 0;
    this.timer = null;
    this.pingTimer = null;
  }
  Client.prototype.connect = function () {
    var self = this;
    self.wantOpen = true;
    if (self.ws && (self.ws.readyState === 0 || self.ws.readyState === 1)) return;
    self.onStatus("connecting");
    var ws;
    try { ws = new WebSocket(self.url, "mqtt"); } catch (e) { self.onStatus("error"); self.scheduleRetry(); return; }
    ws.binaryType = "arraybuffer";
    self.ws = ws;
    ws.onopen = function () {
      var body = [strBytes("MQTT"), new Uint8Array([4, 2]), new Uint8Array(u16(self.keepalive)), strBytes(self.clientId)];
      ws.send(pack(0x10, body));
    };
    ws.onmessage = function (ev) {
      var chunk = new Uint8Array(ev.data);
      var merged = new Uint8Array(self.buf.length + chunk.length);
      merged.set(self.buf); merged.set(chunk, self.buf.length);
      self.buf = merged;
      self.drain();
    };
    ws.onclose = function () {
      self.onStatus("closed");
      if (self.ws === ws) self.ws = null;
      if (self.pingTimer) { clearInterval(self.pingTimer); self.pingTimer = null; }
      self.scheduleRetry();
    };
    ws.onerror = function () { self.onStatus("error"); };
  };
  Client.prototype.scheduleRetry = function () {
    var self = this;
    if (!self.wantOpen || self.timer) return;
    self.retry = Math.min(self.retry + 1, 6);
    var wait = Math.min(1000 * Math.pow(2, self.retry), 20000);
    self.timer = setTimeout(function () { self.timer = null; if (self.wantOpen) self.connect(); }, wait);
  };
  Client.prototype.close = function () {
    this.wantOpen = false;
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    if (this.pingTimer) { clearInterval(this.pingTimer); this.pingTimer = null; }
    if (this.ws) { try { this.ws.send(pack(0xE0, [])); } catch (e) {} try { this.ws.close(); } catch (e) {} }
    this.ws = null;
  };
  Client.prototype.drain = function () {
    var self = this;
    while (self.buf.length > 1) {
      var mult = 1, len = 0, i = 1, b;
      do {
        if (i >= self.buf.length) return;
        b = self.buf[i++]; len += (b & 127) * mult; mult *= 128;
      } while (b & 128);
      if (self.buf.length < i + len) return;
      var type = self.buf[0], body = self.buf.subarray(i, i + len);
      self.buf = self.buf.subarray(i + len);
      self.handle(type, body);
    }
  };
  Client.prototype.handle = function (type, body) {
    var self = this, kind = type & 0xF0;
    if (kind === 0x20) {
      if (body[1] !== 0) { self.onStatus("refused"); self.wantOpen = false; return; }
      self.retry = 0;
      self.onStatus("open");
      var subs = self.pendingSubs.slice();
      self.pendingSubs = [];
      subs.forEach(function (topic) { self.subscribe(topic); });
      if (self.pingTimer) clearInterval(self.pingTimer);
      self.pingTimer = setInterval(function () {
        try { if (self.ws && self.ws.readyState === 1) self.ws.send(pack(0xC0, [])); } catch (e) {}
      }, self.keepalive * 1000 * 0.9);
    } else if (kind === 0x30) {
      var tlen = (body[0] << 8) | body[1];
      var topic = new TextDecoder().decode(body.subarray(2, 2 + tlen));
      var at = 2 + tlen;
      var qos = (type >> 1) & 3;
      if (qos > 0) at += 2;
      var payload = body.subarray(at);
      var text = new TextDecoder().decode(payload);
      try { self.onMessage(topic, text, !!(type & 1)); } catch (e) {}
    }
  };
  Client.prototype.subscribe = function (topic) {
    if (!this.ws || this.ws.readyState !== 1) { this.pendingSubs.push(topic); return; }
    var id = this.pid++ & 0xFFFF;
    this.ws.send(pack(0x82, [new Uint8Array(u16(id)), strBytes(topic), new Uint8Array([0])]));
  };
  Client.prototype.publish = function (topic, payload, retain) {
    if (!this.ws || this.ws.readyState !== 1) return false;
    var bytes = typeof payload === "string" ? enc(payload) : payload;
    this.ws.send(pack(retain ? 0x31 : 0x30, [strBytes(topic), bytes]));
    return true;
  };
  return { Client: Client, connected: function (c) { return !!(c && c.ws && c.ws.readyState === 1); } };
});
