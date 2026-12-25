// 경성 독립투사 — Web Audio 합성 효과음 엔진 (외부 오디오 파일 없음)

function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
    this.muted = false;
    this.engineNodes = null;
    this.engineLevel = 0;
    this.lastStepAt = 0;
    this.tramAt = 0;
    this.rainNodes = null;
  }

  init() {
    if (this.ctx) { this.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.55;
      const comp = this.ctx.createDynamicsCompressor ? this.ctx.createDynamicsCompressor() : null;
      if (comp) {
        comp.threshold.value = -18; comp.knee.value = 20; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.18;
        this.master.connect(comp); comp.connect(this.ctx.destination);
      } else {
        this.master.connect(this.ctx.destination);
      }
      // 1초 화이트노이즈 버퍼
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { this.ctx = null; }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') { try { this.ctx.resume(); } catch (e) {} }
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      try { this.master.gain.setTargetAtTime(this.muted ? 0 : 0.55, this.ctx.currentTime, 0.02); } catch (e) {}
    }
  }

  _now() { return this.ctx ? this.ctx.currentTime : 0; }

  tone(opt) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this._now() + (opt.delay || 0);
      const dur = opt.dur || 0.15;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = opt.type || 'sine';
      osc.frequency.setValueAtTime(opt.freq || 440, t0);
      if (opt.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opt.to), t0 + dur);
      if (opt.vibrato) {
        const lfo = this.ctx.createOscillator(); const lg = this.ctx.createGain();
        lfo.frequency.value = opt.vibrato; lg.gain.value = opt.vibratoDepth || 60;
        lfo.connect(lg); lg.connect(osc.frequency); lfo.start(t0); lfo.stop(t0 + dur + 0.05);
      }
      const vol = opt.vol == null ? 0.2 : opt.vol;
      const atk = opt.attack == null ? 0.006 : opt.attack;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      if (opt.lowpass) {
        const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opt.lowpass;
        osc.connect(f); f.connect(g);
      } else osc.connect(g);
      g.connect(this.master);
      osc.start(t0); osc.stop(t0 + dur + 0.03);
    } catch (e) {}
  }

  noise(opt) {
    if (!this.ctx || this.muted || !this.noiseBuf) return;
    try {
      const t0 = this._now() + (opt.delay || 0);
      const dur = opt.dur || 0.12;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      const f = this.ctx.createBiquadFilter();
      f.type = opt.filter || 'bandpass';
      f.frequency.setValueAtTime(opt.freq || 1200, t0);
      if (opt.to) f.frequency.exponentialRampToValueAtTime(Math.max(40, opt.to), t0 + dur);
      f.Q.value = opt.q == null ? 0.8 : opt.q;
      const g = this.ctx.createGain();
      const vol = opt.vol == null ? 0.2 : opt.vol;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + (opt.attack == null ? 0.004 : opt.attack));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t0); src.stop(t0 + dur + 0.03);
    } catch (e) {}
  }

  // ── 게임 효과음 ──
  click() { this.tone({ freq: 660, to: 880, dur: 0.07, vol: 0.12, type: 'triangle' }); }

  step(running) {
    const now = performance.now();
    const gap = running ? 240 : 360;
    if (now - this.lastStepAt < gap) return;
    this.lastStepAt = now;
    this.noise({ freq: running ? 900 : 620, q: 1.2, dur: 0.055, vol: running ? 0.11 : 0.07, filter: 'bandpass' });
    this.tone({ freq: running ? 92 : 74, to: 50, dur: 0.05, vol: 0.04, type: 'sine' });
  }

  roll() {
    this.noise({ freq: 1500, to: 380, q: 0.7, dur: 0.24, vol: 0.2, filter: 'bandpass' });
    this.tone({ freq: 220, to: 90, dur: 0.18, vol: 0.08, type: 'triangle' });
  }

  gun() {
    this.noise({ freq: 2200, to: 300, q: 0.5, dur: 0.16, vol: 0.5, filter: 'lowpass' });
    this.tone({ freq: 180, to: 48, dur: 0.14, vol: 0.32, type: 'square', lowpass: 900 });
    this.noise({ freq: 3200, q: 1.2, dur: 0.05, vol: 0.25, filter: 'highpass', delay: 0.01 });
  }

  dryFire() { this.tone({ freq: 1300, dur: 0.03, vol: 0.1, type: 'square' }); }

  smoke() {
    this.noise({ freq: 2600, to: 500, q: 0.6, dur: 0.5, vol: 0.26, filter: 'lowpass', attack: 0.02 });
    this.tone({ freq: 300, to: 110, dur: 0.3, vol: 0.1, type: 'sine' });
  }

  hit() {
    this.noise({ freq: 340, q: 0.7, dur: 0.12, vol: 0.34, filter: 'lowpass' });
    this.tone({ freq: 130, to: 55, dur: 0.16, vol: 0.22, type: 'triangle' });
  }

  crash() {
    this.noise({ freq: 700, to: 120, q: 0.4, dur: 0.34, vol: 0.5, filter: 'lowpass' });
    this.tone({ freq: 90, to: 36, dur: 0.3, vol: 0.3, type: 'sawtooth', lowpass: 500 });
    this.noise({ freq: 2400, q: 2, dur: 0.12, vol: 0.14, filter: 'bandpass', delay: 0.02 });
  }

  whistle(urgent) {
    // 순사 호각: 날카로운 두 음
    const f = urgent ? 2350 : 2100;
    this.tone({ freq: f, to: f * 1.08, dur: urgent ? 0.34 : 0.22, vol: 0.26, type: 'triangle', vibrato: 38, vibratoDepth: 150 });
    if (urgent) this.tone({ freq: f * 0.94, to: f * 1.04, dur: 0.3, vol: 0.22, type: 'triangle', vibrato: 40, vibratoDepth: 150, delay: 0.2 });
    this.noise({ freq: 2800, q: 8, dur: 0.2, vol: 0.07, filter: 'bandpass' });
  }

  alert() {
    // 지령 갱신·목표 달성 알림 (전보풍 2음)
    this.tone({ freq: 988, dur: 0.09, vol: 0.16, type: 'triangle' });
    this.tone({ freq: 1319, dur: 0.16, vol: 0.16, type: 'triangle', delay: 0.1 });
  }

  pickup() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone({ freq: f, dur: 0.16, vol: 0.16, type: 'triangle', delay: i * 0.055 }));
  }

  leaflet() {
    this.noise({ freq: 3200, to: 1400, q: 0.9, dur: 0.34, vol: 0.2, filter: 'bandpass', attack: 0.03 });
    this.noise({ freq: 2200, to: 800, q: 0.9, dur: 0.28, vol: 0.14, filter: 'bandpass', delay: 0.12 });
  }

  bell() {
    // 전차 종소리 "딸랑 딸랑"
    const play = (delay, vol) => {
      this.tone({ freq: 1480, dur: 0.3, vol: vol, type: 'triangle', delay: delay, vibrato: 20, vibratoDepth: 30 });
      this.tone({ freq: 2217, dur: 0.18, vol: vol * 0.45, type: 'sine', delay: delay });
      this.noise({ freq: 5000, q: 4, dur: 0.05, vol: vol * 0.25, filter: 'bandpass', delay: delay });
    };
    play(0, 0.16); play(0.22, 0.13);
  }

  evaded() {
    this.tone({ freq: 392, dur: 0.2, vol: 0.14, type: 'sine' });
    this.tone({ freq: 523, dur: 0.32, vol: 0.14, type: 'sine', delay: 0.14 });
  }

  success() {
    // 미션 완료 팡파레(단조→장조)
    const seq = [[392, 0], [523.25, 0.11], [659.25, 0.22], [783.99, 0.33], [1046.5, 0.5], [783.99, 0.68], [1046.5, 0.8]];
    seq.forEach((p, i) => {
      this.tone({ freq: p[0], dur: i === seq.length - 1 ? 0.7 : 0.2, vol: 0.2, type: 'triangle', delay: p[1] });
      this.tone({ freq: p[0] / 2, dur: 0.18, vol: 0.12, type: 'sawtooth', delay: p[1], lowpass: 1400 });
    });
    this.noise({ freq: 6000, q: 2, dur: 0.5, vol: 0.06, filter: 'highpass', delay: 0.5 });
  }

  fail() {
    [[330, 0], [294, 0.16], [247, 0.32], [196, 0.5]].forEach((p, i) => {
      this.tone({ freq: p[0], dur: i === 3 ? 0.8 : 0.26, vol: 0.2, type: 'sawtooth', delay: p[1], lowpass: 900 });
    });
    this.tone({ freq: 98, dur: 0.9, vol: 0.2, type: 'sine', delay: 0.5 });
  }

  // ── 자동차 엔진 (지속음) ──
  startEngine() {
    if (!this.ctx || this.engineNodes) return;
    try {
      const t = this._now();
      const o1 = this.ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 46;
      const o2 = this.ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = 23;
      const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 340; f.Q.value = 2.2;
      const g = this.ctx.createGain(); g.gain.value = 0.0001;
      o1.connect(f); o2.connect(f); f.connect(g); g.connect(this.master);
      o1.start(t); o2.start(t);
      this.engineNodes = { o1, o2, f, g };
      g.gain.setTargetAtTime(this.muted ? 0 : 0.05, t, 0.08);
    } catch (e) { this.engineNodes = null; }
  }

  updateEngine(ratio, throttle) {
    if (!this.ctx || !this.engineNodes) return;
    try {
      const t = this._now();
      const r = clamp(ratio, 0, 1.3);
      const base = 42 + r * 78;
      this.engineNodes.o1.frequency.setTargetAtTime(base, t, 0.06);
      this.engineNodes.o2.frequency.setTargetAtTime(base * 0.5, t, 0.06);
      this.engineNodes.f.frequency.setTargetAtTime(240 + r * 700 + (throttle ? 160 : 0), t, 0.08);
      const vol = this.muted ? 0 : (0.036 + r * 0.05 + (throttle ? 0.018 : 0));
      this.engineNodes.g.gain.setTargetAtTime(vol, t, 0.09);
    } catch (e) {}
  }

  stopEngine() {
    if (!this.ctx || !this.engineNodes) return;
    try {
      const n = this.engineNodes; this.engineNodes = null;
      const t = this._now();
      n.g.gain.setTargetAtTime(0.0001, t, 0.07);
      setTimeout(() => { try { n.o1.stop(); n.o2.stop(); } catch (e) {} }, 420);
    } catch (e) {}
  }

  skid() {
    this.noise({ freq: 1700, to: 900, q: 5, dur: 0.25, vol: 0.1, filter: 'bandpass' });
  }

  // ── 3D 리뉴얼 추가 효과음 ──
  // 밤비 앰비언스 (루프)
  startRain() {
    if (!this.ctx || this.rainNodes || !this.noiseBuf) return;
    try {
      const t = this._now();
      const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
      const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.Q.value = 0.4;
      const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 320;
      const g = this.ctx.createGain(); g.gain.value = 0.0001;
      src.connect(lp); lp.connect(hp); hp.connect(g); g.connect(this.master);
      src.start(t);
      g.gain.setTargetAtTime(0.05, t, 1.4);
      this.rainNodes = { src: src, g: g };
    } catch (e) { this.rainNodes = null; }
  }

  // 금속성 베기 휘두름 (1·2콤보 가볍게, 3콤보 묵직하게)
  slash(combo) {
    this.noise({ freq: combo === 3 ? 2400 : 3100, to: 600, q: 1.5, dur: combo === 3 ? 0.3 : 0.2, vol: 0.36, filter: 'bandpass', attack: 0.03 });
    this.tone({ freq: combo === 3 ? 330 : 540, to: combo === 3 ? 110 : 240, dur: 0.18, vol: 0.14, type: combo === 3 ? 'sawtooth' : 'triangle', lowpass: 2400, delay: 0.02 });
    this.noise({ freq: 6200, q: 3, dur: 0.07, vol: 0.12, filter: 'highpass', delay: 0.04 });
    if (combo === 3) this.tone({ freq: 120, to: 46, dur: 0.28, vol: 0.32, type: 'square', lowpass: 700, delay: 0.08 });
  }

  // 묵직한 타격 (보스 철퇴·착지)
  thud() {
    this.noise({ freq: 260, to: 60, q: 0.6, dur: 0.26, vol: 0.5, filter: 'lowpass' });
    this.tone({ freq: 92, to: 34, dur: 0.3, vol: 0.36, type: 'triangle' });
    this.noise({ freq: 2200, to: 800, q: 1.2, dur: 0.1, vol: 0.16, filter: 'bandpass', delay: 0.01 });
  }

  // 나무상자 부서짐 (파편)
  crateBreak() {
    this.noise({ freq: 950, to: 180, q: 0.8, dur: 0.3, vol: 0.44, filter: 'lowpass' });
    this.noise({ freq: 3200, to: 1200, q: 1.6, dur: 0.18, vol: 0.22, filter: 'bandpass', delay: 0.02 });
    this.tone({ freq: 240, to: 68, dur: 0.2, vol: 0.16, type: 'square', lowpass: 800 });
  }

  // 보스 철퇴 예고 (낮게 고조되는 윙윙)
  bossWindup() {
    this.tone({ freq: 70, to: 150, dur: 0.85, vol: 0.2, type: 'sawtooth', lowpass: 420, attack: 0.35 });
    this.noise({ freq: 300, to: 1100, q: 2, dur: 0.85, vol: 0.12, filter: 'bandpass', attack: 0.5 });
  }
}

export { clamp };
