// Everything you hear is filtered noise.
export class Sound {
  start() {
    if (this.c) { this.c.resume(); return; }
    const c = (this.c = new AudioContext()), len = c.sampleRate * 4, buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); let b = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = (b + 0.05 * w) / 1.05; d[i] = w * 0.35 + b * 2.4; } }
    this.buf = buf; this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 18000; this.out = c.createGain(); this.out.gain.value = 0.55; this.lp.connect(this.out).connect(c.destination);
    const loop = (type, freq, q, rate) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(this.lp); s.start(0, Math.random() * 3); return { g: g.gain, f: f.frequency }; };
    this.jet = loop('bandpass', 2600, 0.5, 1); this.hose = loop('bandpass', 4200, 0.7, 1.2); this.rush = loop('lowpass', 520, 0.6, 0.8); this.slosh = loop('bandpass', 420, 0.8, 0.5); this.drain = loop('bandpass', 260, 4, 0.7);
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
  splash(p) {
    if (!this.c || this.c.currentTime - (this.t || 0) < 0.05) return; const c = this.c, t = (this.t = c.currentTime);
    const s = c.createBufferSource(); s.buffer = this.buf; s.playbackRate.value = 0.7 + Math.random() * 0.5; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.6; f.frequency.setValueAtTime(2200, t); f.frequency.exponentialRampToValueAtTime(380, t + 0.4);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.9, 0.28 * p), t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35 + 0.2 * p); s.connect(f).connect(g).connect(this.lp); s.start(t, Math.random() * 3, 1.4);
  }
}
