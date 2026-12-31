// Весь звук синтезируется в браузере, файлов нет.
export class Sound {
  constructor() { this.ctx = null; this.muted = false; }
  start() {
    if (!this.ctx) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      this.build(new A());
    }
    this.ctx.resume?.();
  }
  build(ctx) {
    this.ctx = ctx; const c = ctx;
    this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : 0.85;
    const cmp = c.createDynamicsCompressor(); cmp.threshold.value = -14; cmp.ratio.value = 5; cmp.attack.value = 0.004; cmp.release.value = 0.2; this.out.connect(cmp).connect(c.destination);
    const n = c.sampleRate * 2, b = this.noise = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const len = Math.floor(c.sampleRate * 2.4), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < len; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8); }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.42; this.rev.connect(rg).connect(this.out);
  }
  mute(m) { this.muted = m; if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : 0.85, this.ctx.currentTime, 0.03); }
  env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a + 0.01, dur)); }
  send(node, rev, pan = 0) { let o = node; if (pan && this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = pan; o = node.connect(p); } o.connect(this.out); if (rev) { const r = this.ctx.createGain(); r.gain.value = rev; o.connect(r).connect(this.rev); } }
  hiss({ at = 0, dur = 0.3, type = 'bandpass', f0 = 1000, f1 = f0, q = 1, g = 0.3, a = 0.005, rev = 0.2, pan = 0 }) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain();
    s.buffer = this.noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); this.env(v, t, a, g, dur);
    s.connect(f).connect(v); this.send(v, rev, pan); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  tone({ at = 0, dur = 0.5, type = 'sine', f0 = 440, f1 = f0, g = 0.2, a = 0.005, rev = 0.25, lp = 0, pan = 0 }) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8); this.env(v, t, a, g, dur);
    let n = o; if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(lp * 0.4, t); f.frequency.linearRampToValueAtTime(lp, t + a * 1.5); f.frequency.exponentialRampToValueAtTime(lp * 0.35, t + dur); n = o.connect(f); }
    n.connect(v); this.send(v, rev, pan); o.start(t); o.stop(t + dur + 0.05);
  }
  // музыкальная шкатулка: «В лесу родилась ёлочка», мелодия Л. К. Бекмана
  bell(f, at, g = 0.09, dur = 1.5, pan = 0) { this.tone({ at, f0: f, dur, a: 0.002, g, rev: 0.55, pan }); this.tone({ at, f0: f * 3.01, dur: dur * 0.35, a: 0.001, g: g * 0.28, rev: 0.5, pan }); this.tone({ at, f0: f * 5.4, dur: 0.09, a: 0.001, g: g * 0.16, rev: 0.4, pan }); }
  tune(T = 0.31) {
    const N = { G: 392, A: 440, C: 523.25, D: 587.33, E: 659.25, F: 698.46, S: 783.99 }, line = 'GEEDECGG GEEFDS-- GAAFFEDC GEEDEC--'.replace(/ /g, ''), low = [130.8, 98, 130.8, 98, 87.3, 98, 130.8, 130.8];
    [...line].forEach((n, i) => { if (N[n]) this.bell(N[n] * 2, 0.5 + i * T, 0.15, n === 'S' || i > 28 ? 2.6 : 1.3, Math.sin(i) * 0.3); }); low.forEach((f, i) => { this.tone({ at: 0.5 + (i * 4 + 1) * T, f0: f, dur: 4 * T, a: 0.06, type: 'triangle', g: 0.14, rev: 0.4 }); this.bell(f * 4, 0.5 + (i * 4 + 3) * T, 0.045, 0.8, -0.3); });
  }
  drum(g = 0.7, at = 0) { this.tone({ at, f0: 105, f1: 44, dur: 0.75, g, rev: 0.35 }); this.hiss({ at, type: 'lowpass', f0: 900, f1: 160, dur: 0.16, g: g * 0.35, rev: 0.3 }); }
  play(name) {
    if (!this.ctx) return; const s = this;
    ({
      intro() { s.hiss({ f0: 300, f1: 900, dur: 1.6, a: 0.7, g: 0.1, q: 0.8, rev: 0.4 }); s.tune(); },
      sweep() { s.hiss({ f0: 420, f1: 1500, dur: 1.5, a: 0.7, g: 0.22, q: 0.9, rev: 0.4 }); },
      doll() { [0, 0.36, 0.74, 1.13, 1.52].forEach((at, i) => { s.bell(1318.5, at, 0.2 * Math.pow(0.72, i), 0.7, 0.4); s.bell(1760, at + 0.03, 0.1 * Math.pow(0.72, i), 0.6, 0.4); }); },
      glint() { for (let i = 0; i < 9; i++) s.bell([1568, 1760, 2093, 2349, 2637][(i * 3) % 5], i * 0.09, 0.055, 0.9, Math.sin(i * 2) * 0.6); },
      hop() { s.tone({ f0: 170, f1: 70, dur: 0.13, type: 'triangle', g: 1.5, rev: 0.12 }); s.hiss({ type: 'lowpass', f0: 1500, f1: 300, dur: 0.07, a: 0.001, g: 1.3, rev: 0.12 }); },
      untie() { s.hiss({ type: 'highpass', f0: 2600, f1: 5200, dur: 0.5, a: 0.12, g: 0.17 }); s.hiss({ at: 0.35, type: 'highpass', f0: 3400, f1: 2200, dur: 0.6, a: 0.12, g: 0.12 }); },
      lid() { s.tone({ f0: 240, f1: 520, dur: 0.12, type: 'triangle', g: 1.3 }); s.hiss({ f0: 700, f1: 3400, dur: 0.5, a: 0.05, g: 0.9, q: 0.8, rev: 0.5 }); },
      thud() { s.tone({ f0: 210, f1: 90, dur: 0.1, type: 'triangle', g: 1.6, rev: 0.2 }); s.hiss({ type: 'lowpass', f0: 1900, f1: 400, dur: 0.06, a: 0.001, g: 1.5 }); s.hiss({ at: 0.13, type: 'lowpass', f0: 1500, f1: 400, dur: 0.04, a: 0.001, g: 0.8 }); },
      page() { s.hiss({ type: 'highpass', f0: 1800, f1: 4200, dur: 0.34, a: 0.12, g: 0.2, rev: 0.12 }); s.hiss({ at: 0.3, f0: 900, f1: 2400, dur: 0.16, a: 0.02, g: 0.16, q: 0.8, rev: 0.12 }); },
      light() { [293.7, 370, 440, 587.3, 740, 880].forEach((f, i) => { s.tone({ at: i * 0.14, f0: f, dur: 4.2, a: 0.9, g: 0.05, rev: 0.9, pan: (i % 2 ? 1 : -1) * 0.4 }); s.tone({ at: 0.3 + i * 0.13, f0: f * 2, dur: 1.4, a: 0.004, g: 0.045, rev: 0.9 }); }); s.tone({ f0: 73.4, dur: 4, a: 1.2, g: 0.16, type: 'sawtooth', lp: 380, rev: 0.4 }); },
      slide() { s.hiss({ type: 'highpass', f0: 3000, f1: 5600, dur: 0.8, a: 0.25, g: 0.11 }); s.hiss({ at: 0.5, f0: 500, f1: 2600, dur: 0.9, a: 0.55, g: 0.3, q: 0.9, rev: 0.5 }); },
      fanfare() {
        const br = (f, at, dur, g = 0.12) => { for (const d of [-3, 3]) s.tone({ at, f0: f * (1 + d / 1200), dur, a: 0.035, type: 'sawtooth', lp: 2400, g: g * 0.36, rev: 0.4, pan: d / 8 }); };
        [[220, 0, 0.2], [293.7, 0.16, 0.2], [370, 0.32, 0.2], [440, 0.48, 0.42], [370, 0.8, 0.2]].forEach(n => br(...n)); [146.8, 220, 293.7, 370, 440, 587.3].forEach(f => br(f, 0.98, 2.8, 0.075)); s.drum(0.5, 0.98); s.drum(0.3, 0.48); [0, 0.12, 0.24].forEach(a => s.drum(0.35, 0.7 + a));
      },
      pop() { const p = Math.random() * 1.4 - 0.7; s.tone({ f0: 620, f1: 90, dur: 0.11, g: 1.92, pan: p }); s.hiss({ f0: 1900, f1: 500, dur: 0.13, a: 0.001, g: 2.56, q: 0.6, rev: 0.45, pan: p }); s.hiss({ at: 0.05, type: 'highpass', f0: 3500, dur: 0.7, g: 0.224, pan: p }); },
      bang() { const p = Math.random() * 1.4 - 0.7; s.tone({ f0: 210, f1: 40, dur: 0.3, a: 0.001, g: 1.5, pan: p }); s.hiss({ type: 'lowpass', f0: 6500, f1: 300, dur: 0.24, a: 0.001, g: 1.6, rev: 0.6, pan: p }); for (let i = 0; i < 12; i++) s.hiss({ at: 0.12 + Math.random() * 0.7, f0: 3000 + Math.random() * 3000, dur: 0.018, a: 0.001, g: 0.4, q: 1, pan: p }); },
      fuse() { s.hiss({ type: 'highpass', f0: 4200, dur: 0.7, a: 0.03, g: 0.055 }); },
    })[name]?.();
  }
}
