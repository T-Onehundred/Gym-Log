/* Plays the sounds the app asked for while it was filmed into sound.wav, each on its own frame.   node tools/tutorial/sound.cjs <folder> */
const fs = require("node:fs"), path = require("node:path"), {chromium} = require("playwright");
const dir = path.resolve(process.argv[2] || "film"), F = JSON.parse(fs.readFileSync(dir + "/film.json"));
/* App time to film time. What was asked for off camera is left out. */
const place = at => { const f = F.when.findIndex(([a, b]) => at >= a && at <= b); return f < 0 ? null : (f + (at - F.when[f][0]) / Math.max(1, F.when[f][1] - F.when[f][0])) / F.fps; };
(async () => {
  const b = await chromium.launch({executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--disable-background-networking"]}), p = await b.newPage();
  const nodes = F.snd.map(n => ({...n, film: place(n.at)})), wav = await p.evaluate(async ([nodes, len]) => {
    const R = 48000, c = new OfflineAudioContext(1, Math.ceil(len * R), R), noise = c.createBuffer(1, R, R), d = noise.getChannelData(0); for (let i = 0; i < R; i++) d[i] = Math.random() * 2 - 1;
    const made = nodes.map(n => { if (n.film === null) return null; const o = c["create" + n.kind](), by = n.film - n.at / 1000; for (const [k, v] of Object.entries(n.props)) try { o[k] = v; } catch (e) {} if (n.kind === "BufferSource") o.buffer = noise;
      for (const [k, ev] of Object.entries(n.params)) for (const [f, v, t, x] of ev) try { o[k][f](v, Math.max(0, t + by), ...(x === undefined ? [] : [x])); } catch (e) {} return {o, by}; });
    let count = 0; nodes.forEach((n, i) => { if (!made[i]) return; for (const t of n.to) if (t === -1) made[i].o.connect(c.destination); else if (made[t]) made[i].o.connect(made[t].o);
      for (const [f, t, off] of n.on) try { f === "start" ? (n.kind === "BufferSource" ? made[i].o.start(Math.max(0, t + made[i].by), off || 0) : made[i].o.start(Math.max(0, t + made[i].by)), count++) : made[i].o.stop(Math.max(0, t + made[i].by)); } catch (e) {} });
    const x = (await c.startRendering()).getChannelData(0); let top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); const g = top ? .7 / top : 0, q = new Int16Array(x.length); for (let i = 0; i < x.length; i++) q[i] = x[i] * g * 32767;
    let s = ""; const u = new Uint8Array(q.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return {data: btoa(s), count, top};
  }, [nodes, F.frames / F.fps]);
  const pcm = Buffer.from(wav.data, "base64"), h = Buffer.alloc(44); h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVEfmt ", 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(48000, 24); h.writeUInt32LE(96000, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(dir + "/sound.wav", Buffer.concat([h, pcm])); console.log(`${wav.count} sounds, loudest ${wav.top.toFixed(2)}`); await b.close();
})();
