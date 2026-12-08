/* ===== Sonido sintetizado (Web Audio) ===== */
const Snd = {
  ctx: null, master: null, nb: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = P.settings.vol; this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate, buf = this.ctx.createBuffer(1, len, len), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.nb = buf;
    } catch (e) { this.ctx = null; }
  },
  vol(v) { if (this.master) this.master.gain.value = v; },
  out(pan) {
    if (pan && this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); p.connect(this.master); return p; }
    return this.master;
  },
  noise(dur, f0, f1, gain, pan, type = 'lowpass') {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.nb; s.loop = true;
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(this.out(pan)); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  },
  tone(f0, f1, dur, gain, type = 'sine', pan, delay = 0) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.out(pan)); o.start(t); o.stop(t + dur + 0.02);
  },
  shot(cls, dist = 0, pan = 0) {
    if (!this.ctx) return; const a = 1 / (1 + dist * dist / 180); if (a < 0.02) return;
    const p = { ar: [0.16, 3200, 0.5, 150], smg: [0.11, 4200, 0.42, 190], sg: [0.32, 1800, 0.8, 90], lmg: [0.2, 2600, 0.55, 120], mr: [0.26, 2400, 0.65, 110], sr: [0.5, 1700, 0.9, 70], pi: [0.13, 3600, 0.45, 170] }[cls] || [0.15, 3000, 0.5, 150];
    this.noise(p[0], p[1], 300, p[2] * a, pan);
    this.tone(p[3], 40, p[0] * 0.8, p[2] * 0.9 * a, 'triangle', pan);
  },
  hit() { this.tone(1500, 1100, 0.045, 0.22, 'square'); },
  kill() { this.tone(880, 880, 0.07, 0.22, 'triangle'); this.tone(1320, 1320, 0.14, 0.22, 'triangle', 0, 0.07); },
  head() { this.tone(2100, 1500, 0.09, 0.2, 'square'); },
  hurt() { this.noise(0.12, 700, 200, 0.35); },
  empty() { this.tone(900, 700, 0.03, 0.12, 'square'); },
  reload() { this.tone(500, 320, 0.05, 0.15, 'square'); this.tone(720, 500, 0.05, 0.15, 'square', 0, 0.22); },
  reloadEnd() { this.tone(1000, 600, 0.04, 0.16, 'square'); },
  step() { this.noise(0.07, 420, 120, 0.1); },
  stepAt(d, pan) { const a = 1 / (1 + d * d / 40); if (a < 0.03) return; this.noise(0.08, 520, 140, 0.26 * a, pan * 0.9); },
  jump() { this.noise(0.1, 600, 200, 0.08); },
  slide() { this.noise(0.5, 1400, 300, 0.14, 0, 'bandpass'); },
  boom(dist = 0) { const a = 1 / (1 + dist * dist / 500); this.noise(0.9, 900, 60, 0.9 * a); this.tone(90, 30, 0.7, 0.8 * a, 'sine'); },
  land() { this.noise(0.14, 500, 90, 0.22); this.tone(110, 50, 0.12, 0.2, 'sine'); },
  stun(dist = 0) { const a = 1 / (1 + dist * dist / 400); this.noise(0.35, 6000, 1500, 0.6 * a, 0, 'highpass'); this.tone(3200, 3000, 1.6, 0.12 * a, 'sine'); },
  zgrowl(dist = 0, pan = 0) { const a = 1 / (1 + dist * dist / 60); if (a < 0.03) return; this.tone(rnd(70, 110), rnd(40, 60), 0.6, 0.25 * a, 'sawtooth', pan); this.noise(0.5, 500, 150, 0.12 * a, pan, 'bandpass'); },
  buy() { this.tone(880, 880, 0.06, 0.16, 'triangle'); this.tone(1320, 1320, 0.1, 0.16, 'triangle', 0, 0.06); this.tone(1760, 1760, 0.16, 0.14, 'triangle', 0, 0.12); },
  wave() { [220, 196, 174, 147].forEach((f, i) => this.tone(f, f * 0.98, 0.5, 0.22, 'sawtooth', 0, i * 0.22)); },
  pickup() { this.tone(1200, 1800, 0.08, 0.16, 'triangle'); },
  hov() { this.tone(1200, 1300, 0.025, 0.025, 'sine'); },
  ui() { this.tone(660, 880, 0.05, 0.1, 'triangle'); },
  ok() { this.tone(520, 520, 0.07, 0.14, 'triangle'); this.tone(780, 780, 0.12, 0.14, 'triangle', 0, 0.07); },
  deny() { this.tone(220, 160, 0.14, 0.14, 'sawtooth'); },
  streak() { [660, 880, 1100].forEach((f, i) => this.tone(f, f, 0.12, 0.16, 'triangle', 0, i * 0.08)); },
  levelup() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.22, 0.18, 'triangle', 0, i * 0.11)); },
  cap() { this.tone(440, 660, 0.25, 0.16, 'triangle'); },
  tick() { this.tone(980, 980, 0.06, 0.14, 'square'); },
  go() { this.tone(660, 1320, 0.3, 0.2, 'sawtooth'); },
};
