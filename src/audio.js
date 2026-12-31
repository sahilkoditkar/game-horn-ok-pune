// All sound is synthesised with Web Audio: engines, tyres, wind, crashes, menu blips and music.
import { clamp, clamp01, lerp } from './util.js';
import { save } from './save.js';

class Audio {
  constructor() { this.ctx = null; this.engines = new Set(); }

  /** Browsers only allow sound after a tap or key press. */
  unlock() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      this.ctx = new C({ latencyHint: 'interactive' });
      const c = this.ctx;
      this.master = c.createGain();
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 5;
      this.master.connect(comp).connect(c.destination);
      this.sfx = c.createGain(); this.sfx.connect(this.master);
      this.musicBus = c.createGain(); this.musicBus.connect(this.master);
      const len = c.sampleRate * 2, b = (this.noise = c.createBuffer(1, len, c.sampleRate)), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const curve = new Float32Array(257);
      for (let i = 0; i < 257; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 2.4); }
      this.curve = curve;
      this.volumes();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  volumes() {
    if (!this.ctx) return;
    const s = save.settings, t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.muted ? 0 : s.master, t, 0.05);
    this.sfx.gain.setTargetAtTime(s.sfx, t, 0.05);
    this.musicBus.gain.setTargetAtTime(s.music * 0.5, t, 0.1);
  }
  mute(on) { this.muted = on; this.volumes(); }

  _noise(loop = true) { const n = this.ctx.createBufferSource(); n.buffer = this.noise; n.loop = loop; return n; }

  tone(freq, dur, { type = 'square', vol = 0.2, to = null, at = 0, bus = this.sfx } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g).connect(bus);
    o.start(t); o.stop(t + dur + 0.03);
  }
  burst(dur, freq, { vol = 0.4, q = 0.8, type = 'lowpass', to = null, at = 0, bus = this.sfx } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + at, n = this._noise(false), f = c.createBiquadFilter(), g = c.createGain();
    f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    n.connect(f).connect(g).connect(bus);
    n.start(t, Math.random()); n.stop(t + dur + 0.02);
  }

  ui(kind = 'move') {
    if (kind === 'move') this.tone(520, 0.05, { type: 'triangle', vol: 0.12 });
    else if (kind === 'ok') { this.tone(520, 0.07, { type: 'triangle', vol: 0.18 }); this.tone(780, 0.11, { type: 'triangle', vol: 0.18, at: 0.05 }); }
    else if (kind === 'back') this.tone(420, 0.1, { type: 'triangle', vol: 0.15, to: 280 });
    else if (kind === 'no') { this.tone(170, 0.12, { type: 'square', vol: 0.12 }); this.tone(140, 0.16, { type: 'square', vol: 0.12, at: 0.1 }); }
    else if (kind === 'buy') [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.16, { type: 'triangle', vol: 0.2, at: i * 0.06 }));
  }
  chime(big = false) { (big ? [523, 659, 784, 1046, 1318] : [784, 1046]).forEach((f, i) => { this.tone(f, big ? 0.4 : 0.22, { type: 'triangle', vol: 0.22, at: i * 0.08 }); }); }
  crash(p) { this.burst(0.18 + p * 0.35, 900 + p * 1800, { vol: 0.25 + p * 0.6, to: 120 }); this.tone(90, 0.2, { type: 'sine', vol: 0.4 * p, to: 40 }); if (p > 0.35) this.burst(0.3, 4200, { type: 'bandpass', q: 3, vol: 0.12 * p, at: 0.02 }); }
  smash() { this.burst(0.3, 2600, { vol: 0.5, to: 300 }); this.tone(260, 0.12, { type: 'square', vol: 0.12, to: 90 }); }
  shift(p) { this.burst(0.07, 1500, { type: 'bandpass', q: 1.5, vol: 0.1 + 0.1 * p, to: 500 }); this.tone(120, 0.08, { type: 'triangle', vol: 0.14 * p, to: 70 }); }
  land(p) { this.burst(0.2, 300, { vol: 0.5 * p, to: 80 }); }
  whoosh() { this.burst(0.35, 700, { type: 'bandpass', q: 1.2, vol: 0.3, to: 2400 }); }

  /** The taxi's beep-beep, or the truck's musical horn. */
  honk(truck) {
    if (truck) [392, 494, 587, 494, 392].forEach((f, i) => { for (const k of [1, 1.26]) this.tone(f * k, i === 4 ? 0.34 : 0.13, { type: 'sawtooth', vol: 0.085, at: i * 0.115 }); });
    else for (const at of [0, 0.17]) for (const f of [440, 554]) this.tone(f, 0.12, { type: 'square', vol: 0.07, at });
  }
  boom() { this.burst(1.6, 1600, { vol: 1, to: 60 }); this.burst(0.35, 5200, { vol: 0.6, to: 500 }); this.tone(78, 1.1, { type: 'sine', vol: 0.8, to: 26 }); }
  pop() { this.burst(0.4, 2400 + Math.random() * 1800, { vol: 0.35, to: 200 }); for (let i = 0; i < 5; i++) this.burst(0.04, 6000, { type: 'highpass', vol: 0.12, at: 0.12 + Math.random() * 0.4 }); }
  fuse(heat) { this.burst(0.3, 6500, { type: 'highpass', vol: 0.05 + 0.13 * heat }); }
  // --- the street ---
  /** Somewhere to play a sound from: `side` is -1 (left) to 1. */
  _pan(side) {
    if (!this.ctx?.createStereoPanner) return this.sfx;
    const p = this.ctx.createStereoPanner();
    p.pan.value = side; p.connect(this.sfx);
    setTimeout(() => p.disconnect(), 2500);
    return p;
  }
  /** One sixteenth of a procession's music. `vol` falls with distance. */
  band(kind, i, vol, side) {
    if (!this.ctx || this.ctx.state !== 'running' || vol < 0.03) return;
    const k = i % 16, bus = this._pan(side), low = (v) => { this.tone(98, 0.24, { type: 'sine', vol: v * vol, to: 58, bus }); this.burst(0.05, 420, { vol: v * 0.5 * vol, bus }); }, tak = (v, f = 2900) => this.burst(0.05, f, { type: 'bandpass', q: 2.6, vol: v * vol, bus }), hz = (n) => 440 * 2 ** ((n - 69) / 12);
    if (kind === 'dhol') {
      if ([0, 3, 6, 8, 10, 12].includes(k)) low(k % 8 ? 0.4 : 0.62);
      if ([2, 4, 5, 7, 11, 13, 14, 15].includes(k)) tak(k % 4 ? 0.2 : 0.34);
      if (i % 32 > 23) tak(0.16, 4200); // the tasha rolls at the end of every other bar
      if (k === 0) this.burst(0.5, 6200, { type: 'highpass', vol: 0.09 * vol, bus });
    } else if (kind === 'baraat') {
      // Brass, not quite in tune, and very pleased with itself.
      const tune = [67, 0, 67, 69, 71, 0, 74, 0, 72, 71, 69, 0, 71, 0, 67, 0, 74, 0, 74, 76, 78, 0, 74, 0, 72, 71, 69, 72, 71, 0, 67, 0], n = tune[i % 32];
      if (n) for (const d of [0, 0.12, -11.93]) this.tone(hz(n + d), 0.24, { type: 'sawtooth', vol: 0.07 * vol, bus });
      if (k % 4 === 0) low(k ? 0.34 : 0.5);
      if (k % 4 === 2) tak(0.26);
    } else {
      // Hand cymbals and a mridang.
      if (k % 4 === 0 || k === 14) for (const f of [2637, 3951]) this.tone(f, 0.34, { type: 'triangle', vol: 0.05 * vol, bus });
      if ([0, 6, 10].includes(k)) low(0.3);
      if ([4, 7, 12, 15].includes(k)) tak(0.15, 1500);
    }
  }
  /** The murmur of a busy street, or birds and insects out in the country. */
  street(busy, wild) {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    if (!this.murmur) {
      const n = this._noise(), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
      f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = 1.1; g.gain.value = 0;
      l.frequency.value = 3.1; lg.gain.value = 190; l.connect(lg).connect(f.frequency); l.start();
      n.connect(f).connect(g).connect(this.sfx); n.start();
      this.murmur = g;
    }
    this.murmur.gain.setTargetAtTime(busy * 0.05, c.currentTime, 0.6);
    if (wild > 0.5 && Math.random() < 0.07) { const f = 2600 + Math.random() * 1700, bus = this._pan(Math.random() * 1.6 - 0.8); for (let i = 0; i < 3 + Math.random() * 3; i++) this.tone(f, 0.07, { type: 'sine', vol: 0.028, to: f * (i % 2 ? 1.25 : 0.82), at: i * 0.11, bus }); }
  }
  /** Somebody else's horn. */
  toot(kind, vol, side) {
    const bus = this._pan(side), v = vol * vol * 0.05;
    if (kind === 'big') for (const f of [233, 294]) this.tone(f, 0.5, { type: 'sawtooth', vol: v * 1.4, bus });
    else if (kind === 'scooter') for (const at of [0, 0.13]) this.tone(740, 0.08, { type: 'square', vol: v * 0.8, at, bus });
    else for (const at of Math.random() < 0.5 ? [0, 0.16] : [0, 0.12, 0.24, 0.4]) this.tone(520, 0.1, { type: 'square', vol: v, at, bus });
  }
  bark(vol) { for (const at of [0, 0.17]) { this.tone(430, 0.1, { type: 'sawtooth', vol: 0.13 * vol, to: 210, at }); this.burst(0.08, 1100, { type: 'bandpass', q: 1.5, vol: 0.2 * vol, at }); } }
  flutter() { for (let i = 0; i < 14; i++) this.burst(0.05, 1300 + Math.random() * 900, { type: 'bandpass', q: 1.2, vol: 0.13 * (1 - i / 16), at: i * 0.055 + Math.random() * 0.02 }); }
  bleat() { const f = 330 + Math.random() * 150; for (let i = 0; i < 7; i++) this.tone(f * (i % 2 ? 1.07 : 0.96), 0.075, { type: 'sawtooth', vol: 0.075 * (1 - i / 9), at: i * 0.062 }); }
  cluck(vol = 1) { for (const [at, f] of [[0, 520], [0.11, 480], [0.22, 760]]) this.tone(f, 0.09, { type: 'sawtooth', vol: 0.06 * vol, to: f * 0.7, at }); }
  bell(vol = 1) { for (const at of [0, 0.09, 0.18, 0.27]) this.tone(2350, 0.16, { type: 'sine', vol: 0.05 * vol, to: 2300, at }); }
  clink() { for (let i = 0; i < 2; i++) this.tone(1500 + Math.random() * 1500, 0.09, { type: 'triangle', vol: 0.1, at: i * 0.05 }); }
  /** A little burst of cartoon talk. */
  chirp() { for (let i = 0; i < 4; i++) this.tone(230 + Math.random() * 190, 0.06, { type: 'triangle', vol: 0.12, at: i * 0.075 }); }

  /** A continuous engine with tyre and wind noise. Returns {update(car, dist, pan), stop()}. */
  engine(voice = 1, own = true) {
    if (!this.ctx) return null;
    const c = this.ctx, out = c.createGain(), pan = c.createStereoPanner ? c.createStereoPanner() : null, shape = c.createWaveShaper(), lp = c.createBiquadFilter();
    out.gain.value = 0; shape.curve = this.curve; lp.type = 'lowpass'; lp.Q.value = 1.2;
    const oscs = [['sawtooth', 1, 0.42], ['square', 0.5, 0.34], ...(own ? [['sawtooth', 1.502, 0.16], ['triangle', 2.01, 0.2]] : [])].map(([type, mul, vol]) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; g.gain.value = vol;
      o.connect(g).connect(shape); o.start();
      return { o, mul };
    });
    shape.connect(lp).connect(out);
    let skid, wind, air;
    const noises = [];
    if (own) {
      const mk = (type, f, q) => { const n = this._noise(), b = c.createBiquadFilter(), g = c.createGain(); b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; n.connect(b).connect(g).connect(this.sfx); n.start(); noises.push(n, g); return { b, g }; };
      skid = mk('bandpass', 1050, 5); wind = mk('lowpass', 500, 0.4); air = mk('bandpass', 260, 0.8);
    }
    (pan ? out.connect(pan) : out).connect(this.sfx);
    let load = 0;
    const e = {
      update: (car, dist = 0, side = 0) => {
        const t = c.currentTime, thr = car.input.throttle, f = (38 + car.rpm * 150) * voice;
        load = lerp(load, thr, 0.2);
        for (const { o, mul } of oscs) o.frequency.setTargetAtTime(f * mul, t, 0.025);
        lp.frequency.setTargetAtTime(280 + car.rpm * 1500 + load * 1900, t, 0.04);
        const fall = own ? 1 : clamp01(1 - dist / 90) ** 2;
        out.gain.setTargetAtTime((own ? 0.2 : 0.17) * (0.42 + load * 0.4 + car.rpm * 0.3) * fall, t, 0.05);
        pan?.pan.setTargetAtTime(clamp(side, -0.9, 0.9), t, 0.05);
        if (!own) return;
        const v = car.speed, ground = car.gap < 0.12, loose = car.surface !== 'asphalt' && car.surface !== 'kerb' && car.surface !== 'cobble';
        const slip = ground && !loose ? clamp01(Math.max((Math.abs(car.slip) - 0.1) * 3, car.under * 0.55, car.input.brake > 0.95 && v > 14 ? 0.25 : 0)) * clamp01(v / 9) : 0;
        skid.g.gain.setTargetAtTime(slip * 0.34, t, 0.05); skid.b.frequency.setTargetAtTime(880 + v * 7 + slip * 260, t, 0.05);
        wind.g.gain.setTargetAtTime(clamp01(v / 85) ** 2 * 0.3, t, 0.1); wind.b.frequency.setTargetAtTime(300 + v * 14, t, 0.1);
        const rumble = ground ? (loose ? clamp01(v / 28) * 0.5 : car.surface === 'kerb' ? 0.55 : car.surface === 'cobble' ? clamp01(v / 14) * 0.38 : clamp01(v / 70) * 0.1) : 0;
        air.g.gain.setTargetAtTime(rumble, t, 0.04); air.b.frequency.setTargetAtTime(car.surface === 'kerb' || car.surface === 'cobble' ? 90 + v * 1.6 : 200 + v * 5, t, 0.05);
      },
      quiet: () => { const t = c.currentTime; out.gain.setTargetAtTime(0, t, 0.05); for (const n of noises) if (n.gain) n.gain.setTargetAtTime(0, t, 0.05); },
      stop: () => { const t = c.currentTime + 0.15; e.quiet(); for (const { o } of oscs) o.stop(t); for (const n of noises) n.stop?.(t); this.engines.delete(e); setTimeout(() => { out.disconnect(); pan?.disconnect(); }, 400); },
    };
    this.engines.add(e);
    return e;
  }
  quiet() { for (const e of this.engines) e.quiet(); this.murmur?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05); }

  // --- music: a small sequencer with two moods ---
  music(mood) {
    if (this.mood === mood) return;
    this.mood = mood;
    clearInterval(this.timer);
    if (!mood) return;
    const S = {
      menu: { bpm: 98, prog: [[0, 7, 10, 14], [-4, 3, 8, 12], [-2, 5, 10, 14], [-5, 2, 7, 10]], root: 57, drums: 0.5 },
      hire: { bpm: 104, prog: [[0, 7, 12, 16], [0, 5, 9, 12], [-2, 5, 10, 14], [0, 7, 12, 19]], root: 55, drums: 0.35, dhol: true },
    }[mood];
    let step = 0, next = 0;
    const hz = (n) => 440 * Math.pow(2, (n - 69) / 12), arp = [0, 2, 1, 3, 2, 1, 3, 2];
    this.timer = setInterval(() => {
      const c = this.ctx;
      if (!c || c.state !== 'running' || !save.settings.music || this.muted) { next = 0; return; }
      const d = 60 / S.bpm / 4;
      if (next < c.currentTime) next = c.currentTime + 0.05;
      while (next < c.currentTime + 0.25) {
        const at = next - c.currentTime, bar = Math.floor(step / 16), i = step % 16, ch = S.prog[bar % 4], sec = Math.floor(bar / 8) % 2, B = this.musicBus;
        if (i % 4 === 0) this.tone(hz(S.root + ch[0] - 12), d * 1.7, { type: 'sawtooth', vol: 0.16, at, bus: B });
        if (i % 2 === 0 || sec) this.tone(hz(S.root + ch[arp[i % 8]] + 12), d * 1.5, { type: 'triangle', vol: 0.12, at, bus: B });
        if (i === 0) for (const n of ch) this.tone(hz(S.root + n), d * 15, { type: 'triangle', vol: 0.05, at, bus: B });
        if (sec && [0, 3, 6, 10, 12].includes(i)) this.tone(hz(S.root + ch[(i + bar) % 4] + 24), d * 2.4, { type: 'square', vol: 0.035, at, bus: B });
        if (i % 8 === 0) this.tone(130, 0.16, { type: 'sine', vol: 0.5 * S.drums, to: 42, at, bus: B });
        if (i % 8 === 4) this.burst(0.13, 1900, { type: 'bandpass', q: 0.7, vol: 0.28 * S.drums, at, bus: B });
        if (i % 2 === 0) this.burst(0.03, 7500, { type: 'highpass', vol: 0.09 * S.drums, at, bus: B });
        // Dhol: low hits on one skin, sharp ones on the other.
        if (S.dhol && [0, 3, 6, 8, 11, 14].includes(i)) this.tone(105, 0.2, { type: 'sine', vol: i % 8 ? 0.26 : 0.42, to: 62, at, bus: B });
        if (S.dhol && [2, 5, 7, 10, 13, 15].includes(i)) this.burst(0.05, 2700, { type: 'bandpass', q: 2.4, vol: i % 5 ? 0.13 : 0.24, at, bus: B });
        step++;
        next += d;
      }
    }, 80);
  }
}
export const audio = new Audio();
