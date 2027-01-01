// Everything you hear is filtered noise, except the bell.
// The tones of a bell by its kind, see bell.js: pitch, loudness, and seconds until it has died away.
const TONES = {
  church: [
    [208, 0.5, 9], [415, 0.55, 5.5], [496, 0.5, 4.5], [622, 0.22, 3], [830, 0.6, 2.6],
    [1245, 0.28, 1.5], [1690, 0.16, 0.9], [2230, 0.1, 0.5],
  ],
  door: [[2093, 0.5, 1.7], [2512, 0.1, 1.1], [4270, 0.34, 0.9], [5610, 0.2, 0.5], [7920, 0.12, 0.25]],
};
export class Sound {
  start() {
    if (this.c) { this.c.resume(); return; }
    const c = (this.c = new AudioContext()), len = c.sampleRate * 4, buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); let b = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = (b + 0.05 * w) / 1.05; d[i] = w * 0.35 + b * 2.4; } }
    this.buf = buf; this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 18000; this.out = c.createGain(); this.out.gain.value = 0.55; this.lp.connect(this.out).connect(c.destination);
    const loop = (type, freq, q, rate, from = Math.random() * 3) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(this.lp); s.start(0, from); return { g: g.gain, f: f.frequency }; };
    this.jet = loop('bandpass', 2600, 0.5, 1); this.hose = loop('bandpass', 4200, 0.7, 1.2); this.pour = loop('bandpass', 1100, 0.65, 0.85); this.rush = loop('lowpass', 520, 0.6, 0.8); this.slosh = loop('bandpass', 420, 0.8, 0.5); this.drain = loop('bandpass', 260, 4, 0.7);
    this.tap = loop('bandpass', 1750, 0.55, 0.95, 1.3);   // draws no lot, or everything after it would go another way
    this.leak = loop('bandpass', 3200, 0.8, 1.1, 2.1);    // nor does this
  }
  pause(off) { if (this.c) off ? this.c.suspend() : this.c.resume(); }
  set(k, v) { if (this.c) this[k].g.setTargetAtTime(v, this.c.currentTime, 0.12); }
  under(u) { if (this.c) this.lp.frequency.setTargetAtTime(u ? 420 : 18000, this.c.currentTime, 0.05); }
  knock(p) {                                      // iron and timber stopping dead
    if (!this.c) return; const c = this.c, t = c.currentTime;
    for (const [type, freq, q, vol, len] of [['lowpass', 150, 3, 1.6, 0.3], ['bandpass', 1150, 22, 1.1, 0.5]]) {
      const s = c.createBufferSource(); s.buffer = this.buf; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = c.createGain(); g.gain.setValueAtTime(Math.min(1, p * 0.4) * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); s.connect(f).connect(g).connect(this.lp); s.start(t, Math.random() * 3, len);
    }
  }
  // power: 0 to 1. wet: how much of it is in the water, which makes it lower, softer and short.
  bell(power, wet = 0, kind = 'church') {
    if (!this.c) return; const c = this.c, t = c.currentTime, dull = Math.min(1, wet * 3);
    for (const [f, loud, last] of TONES[kind]) {
      const long = last * (1 - 0.85 * dull), bright = (f > 1000 ? power : 1) * (1 - 0.5 * dull);
      const g = c.createGain(); g.connect(this.lp);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3 * power * loud * bright, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + long);
      for (const beat of [0, f * 0.0016]) {        // never quite round, so every tone beats
        const o = c.createOscillator(); o.frequency.value = (f + beat) * (1 - 0.2 * dull);
        o.connect(g); o.start(t); o.stop(t + long);
      }
    }
  }
  splash(p) {
    if (!this.c || this.c.currentTime - (this.t || 0) < 0.05) return; const c = this.c, t = (this.t = c.currentTime);
    const s = c.createBufferSource(); s.buffer = this.buf; s.playbackRate.value = 0.7 + Math.random() * 0.5; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.6; f.frequency.setValueAtTime(2200, t); f.frequency.exponentialRampToValueAtTime(380, t + 0.4);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.9, 0.28 * p), t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35 + 0.2 * p); s.connect(f).connect(g).connect(this.lp); s.start(t, Math.random() * 3, 1.4);
  }
}
