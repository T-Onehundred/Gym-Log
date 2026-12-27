/* Runs before the page. Takes over every clock the app reads, so a film can be taken one frame at a time, however slow the computer is.
   __step(ms) moves time on: timers, animation frames, CSS and script animations and smooth scrolling all follow it. */
(() => {
  const start = window.__T0 || Date.UTC(2027, 0, 4, 18, 10), Real = Date;
  let now = 0, id = 1; const timers = new Map(), frames = new Map(), seen = new WeakSet();
  window.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(start + now); } static now() { return start + now; } };
  performance.now = () => now;
  window.setTimeout = (f, d = 0, ...a) => { timers.set(id, {f: () => typeof f === "function" ? f(...a) : 0, at: now + Math.max(1, +d || 0)}); return id++; };
  window.setInterval = (f, d = 0, ...a) => { const e = Math.max(4, +d || 0); timers.set(id, {f: () => f(...a), at: now + e, e}); return id++; };
  window.clearTimeout = window.clearInterval = n => { timers.delete(n); };
  window.requestAnimationFrame = f => { frames.set(id, f); return id++; };
  window.cancelAnimationFrame = n => { frames.delete(n); };
  window.requestIdleCallback = f => setTimeout(() => f({didTimeout: false, timeRemaining: () => 20}), 1);
  let seed = 7; Math.random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  /* smooth scrolling runs on the browser's own clock, so it is drawn here instead */
  const glide = (el, to) => {
    const from = {left: el.scrollLeft, top: el.scrollTop}, s = now, snap = el.style.scrollSnapType; el.style.scrollSnapType = "none";
    const go = () => { const u = Math.min(1, (now - s) / 420), e = 1 - Math.pow(1 - u, 3); el.scrollLeft = from.left + (to.left - from.left) * e; el.scrollTop = from.top + (to.top - from.top) * e; if (u < 1) requestAnimationFrame(go); else el.style.scrollSnapType = snap; };
    requestAnimationFrame(go); };
  for (const k of ["scrollTo", "scrollBy"]) { const was = Element.prototype[k]; Element.prototype[k] = function (o, y) {
    if (!o || typeof o !== "object" || o.behavior !== "smooth") return was.call(this, ...(typeof o === "object" ? [o] : [o, y]));
    const b = k === "scrollBy"; glide(this, {left: o.left === undefined ? this.scrollLeft : o.left + (b ? this.scrollLeft : 0), top: o.top === undefined ? this.scrollTop : o.top + (b ? this.scrollTop : 0)}); }; }
  window.__glide = glide; window.__now = () => now;
  window.__step = ms => {
    const end = now + ms;
    for (;;) { let n = null; for (const [k, t] of timers) if (t.at <= end && (!n || t.at < n[1].at)) n = [k, t]; if (!n) break; now = Math.max(now, n[1].at); if (n[1].e) n[1].at = now + n[1].e; else timers.delete(n[0]); try { n[1].f(); } catch (e) { console.error(e); } }
    now = end; const f = [...frames.values()]; frames.clear(); for (const g of f) try { g(now); } catch (e) { console.error(e); }
    for (const a of document.getAnimations()) try {
      if (!seen.has(a)) { seen.add(a); a.pause(); a.currentTime = 0; }
      const t = a.effect.getComputedTiming(), to = (a.currentTime || 0) + ms * (a.playbackRate || 1);
      if (to >= t.endTime) a.finish(); else a.currentTime = to;
    } catch (e) {}
  };
  /* The app makes its sounds in code. Nothing plays here: this writes down what it asked for and when, and sound.cjs plays it back into a file. */
  const nodes = window.__audio = []; let ctx;
  const param = v => { const ev = []; const o = {ev, setValueAtTime: (x, t) => (ev.push(["setValueAtTime", x, t]), o), linearRampToValueAtTime: (x, t) => (ev.push(["linearRampToValueAtTime", x, t]), o), exponentialRampToValueAtTime: (x, t) => (ev.push(["exponentialRampToValueAtTime", x, t]), o), setTargetAtTime: (x, t, k) => (ev.push(["setTargetAtTime", x, t, k]), o), cancelScheduledValues: () => o}; Object.defineProperty(o, "value", {get: () => v, set: x => { v = x; ev.push(["setValueAtTime", x, now / 1000]); }}); return o; };
  const node = (kind, params = {}) => { const n = {id: nodes.length, at: now, kind, params: Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.ev])), props: {}, to: [], on: []}; nodes.push(n);
    const o = {__n: n, connect: d => { n.to.push(d?.__n ? d.__n.id : -1); return d; }, disconnect: () => 0, start: (t = 0, off = 0) => n.on.push(["start", Math.max(t, now / 1000), off]), stop: (t = 0) => n.on.push(["stop", Math.max(t, now / 1000)]), addEventListener: () => 0, ...params};
    return new Proxy(o, {set: (t, k, v) => { if (typeof v !== "function" && typeof v !== "object") n.props[k] = v; t[k] = v; return true; }}); };
  window.AudioContext = window.webkitAudioContext = class { constructor() { ctx = this; this.sampleRate = 48000; this.state = "running"; this.destination = {}; } get currentTime() { return now / 1000; } resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); } addEventListener() {}
    createBuffer(c, n, r) { const d = new Float32Array(n); return {length: n, sampleRate: r, duration: n / r, numberOfChannels: c, getChannelData: () => d}; }
    createOscillator() { return node("Oscillator", {frequency: param(440), detune: param(0)}); } createGain() { return node("Gain", {gain: param(1)}); }
    createBiquadFilter() { return node("BiquadFilter", {frequency: param(350), Q: param(1), gain: param(0)}); } createBufferSource() { return node("BufferSource", {playbackRate: param(1)}); } };
})();
