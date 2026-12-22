// 독립군 머지: 거사 — Web Audio 합성 효과음 (외부 오디오 파일 0)
export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this._noiseBuf = null;
    this._lastShot = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.55;
        this.master.connect(this.ctx.destination);
      } catch (e) {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
  }

  _tone(o) {
    if (!this.ctx || this.muted) return;
    const { freq = 440, freq2 = null, type = 'sine', dur = 0.15, vol = 0.2, delay = 0, attack = 0.006 } = o;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, freq), t0);
    if (freq2 != null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freq2), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.04);
  }

  _noise(o) {
    if (!this.ctx || this.muted) return;
    const { dur = 0.2, vol = 0.15, delay = 0, type = 'lowpass', freq = 800, freq2 = null, q = 0.8 } = o;
    const t0 = this.ctx.currentTime + delay;
    if (!this._noiseBuf) {
      const len = Math.floor(this.ctx.sampleRate * 1.0);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this._noiseBuf = buf;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuf;
    src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (freq2 != null) f.frequency.exponentialRampToValueAtTime(Math.max(20, freq2), t0 + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.06);
  }

  click() {
    this._tone({ freq: 640, freq2: 500, type: 'triangle', dur: 0.06, vol: 0.07 });
  }
  deny() {
    this._tone({ freq: 190, freq2: 120, type: 'square', dur: 0.13, vol: 0.05 });
  }
  recruit() {
    this._tone({ freq: 520, freq2: 780, type: 'triangle', dur: 0.09, vol: 0.12 });
    this._tone({ freq: 1040, type: 'sine', dur: 0.14, vol: 0.08, delay: 0.07 });
    this._noise({ dur: 0.09, vol: 0.06, type: 'highpass', freq: 2400 });
  }
  gold() {
    this._tone({ freq: 1180, type: 'sine', dur: 0.05, vol: 0.05 });
    this._tone({ freq: 1560, type: 'sine', dur: 0.07, vol: 0.045, delay: 0.045 });
  }
  // 합성 상승 화음 — 등급이 높을수록 길고 웅장하게
  merge(star = 1) {
    const seqMap = {
      2: [523.25, 659.25],
      3: [523.25, 659.25, 783.99],
      4: [523.25, 659.25, 783.99, 1046.5],
      5: [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98],
    };
    const seq = seqMap[Math.min(5, Math.max(2, star))];
    seq.forEach((f, i) => {
      this._tone({ freq: f, type: 'triangle', dur: 0.22 + i * 0.03, vol: 0.12, delay: i * 0.055 });
      this._tone({ freq: f * 2, type: 'sine', dur: 0.18, vol: 0.04, delay: i * 0.055 });
    });
    this._noise({ dur: 0.08, vol: 0.1, type: 'bandpass', freq: 1200, q: 0.7 });
    this._tone({ freq: 140, freq2: 60, type: 'sine', dur: 0.18, vol: 0.16 });
    if (star >= 4) {
      this._tone({ freq: 2093, type: 'sine', dur: 0.5, vol: 0.05, delay: 0.22 });
      this._tone({ freq: 2637, type: 'sine', dur: 0.45, vol: 0.04, delay: 0.28 });
    }
    if (star >= 5) {
      this._tone({ freq: 98, freq2: 49, type: 'sine', dur: 0.65, vol: 0.24 });
      [1046.5, 1318.51, 1567.98, 2093].forEach((f, i) => {
        this._tone({ freq: f, type: 'sine', dur: 0.7, vol: 0.04, delay: 0.3 + i * 0.05 });
      });
    }
  }
  shoot(star = 1, pitch = 1) {
    const now = this.ctx ? this.ctx.currentTime : 0;
    if (now - this._lastShot < 0.045) return;
    this._lastShot = now;
    this._noise({ dur: 0.06, vol: 0.1, type: 'bandpass', freq: 1700 * pitch, q: 1.2 });
    this._tone({ freq: 190 * pitch, freq2: 70, type: 'square', dur: 0.07, vol: 0.06 });
    if (star >= 3) {
      this._noise({ dur: 0.05, vol: 0.07, type: 'highpass', freq: 3200 });
      this._tone({ freq: 1300, freq2: 600, type: 'sawtooth', dur: 0.09, vol: 0.03 });
    }
  }
  newspaper() {
    this._noise({ dur: 0.2, vol: 0.09, type: 'bandpass', freq: 900, freq2: 2200, q: 0.9 });
    this._tone({ freq: 300, freq2: 520, type: 'sine', dur: 0.12, vol: 0.06 });
  }
  scan() {
    this._tone({ freq: 1320, freq2: 1760, type: 'sine', dur: 0.06, vol: 0.05 });
    this._tone({ freq: 1760, type: 'sine', dur: 0.05, vol: 0.04, delay: 0.06 });
  }
  stunBell() {
    this._tone({ freq: 1567.98, type: 'sine', dur: 0.45, vol: 0.1 });
    this._tone({ freq: 2349.32, type: 'sine', dur: 0.3, vol: 0.05 });
    this._tone({ freq: 3135.96, type: 'sine', dur: 0.2, vol: 0.025, delay: 0.01 });
  }
  crit() {
    this._tone({ freq: 1100, freq2: 1900, type: 'triangle', dur: 0.07, vol: 0.05 });
  }
  homeHit() {
    this._noise({ dur: 0.22, vol: 0.22, type: 'lowpass', freq: 300 });
    this._tone({ freq: 110, freq2: 60, type: 'sine', dur: 0.25, vol: 0.2 });
  }
  synergy() {
    this._tone({ freq: 783.99, type: 'triangle', dur: 0.1, vol: 0.08 });
    this._tone({ freq: 1046.5, type: 'triangle', dur: 0.16, vol: 0.09, delay: 0.08 });
  }
  synergyBig() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this._tone({ freq: f, type: 'triangle', dur: 0.22, vol: 0.1, delay: i * 0.07 });
    });
    this._noise({ dur: 0.35, vol: 0.08, type: 'bandpass', freq: 600, freq2: 2400 });
  }
  bossAlert() {
    for (let i = 0; i < 2; i++) {
      this._tone({ freq: 466, type: 'square', dur: 0.2, vol: 0.07, delay: i * 0.46 });
      this._tone({ freq: 349, type: 'square', dur: 0.2, vol: 0.07, delay: i * 0.46 + 0.22 });
    }
    this._noise({ dur: 0.5, vol: 0.08, type: 'lowpass', freq: 220 });
  }
  bossDown() {
    this._noise({ dur: 1.0, vol: 0.38, type: 'lowpass', freq: 500, freq2: 60 });
    this._tone({ freq: 80, freq2: 34, type: 'sine', dur: 0.9, vol: 0.32 });
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this._tone({ freq: f, type: 'triangle', dur: 0.5, vol: 0.11, delay: 0.25 + i * 0.09 });
      this._tone({ freq: f * 2, type: 'sine', dur: 0.4, vol: 0.04, delay: 0.25 + i * 0.09 });
    });
    this._tone({ freq: 1567.98, type: 'sine', dur: 0.9, vol: 0.05, delay: 0.8 });
  }
  waveClear() {
    this._tone({ freq: 659.25, type: 'triangle', dur: 0.1, vol: 0.09 });
    this._tone({ freq: 880, type: 'triangle', dur: 0.16, vol: 0.09, delay: 0.09 });
  }
  cardPick() {
    this._tone({ freq: 660, type: 'triangle', dur: 0.07, vol: 0.08 });
    this._tone({ freq: 990, type: 'triangle', dur: 0.14, vol: 0.09, delay: 0.06 });
    this._noise({ dur: 0.12, vol: 0.05, type: 'highpass', freq: 2500 });
  }
  skill() {
    this._tone({ freq: 180, freq2: 1400, type: 'sawtooth', dur: 0.45, vol: 0.11 });
    this._noise({ dur: 0.7, vol: 0.3, type: 'lowpass', freq: 900, freq2: 90 });
    this._tone({ freq: 65, freq2: 36, type: 'sine', dur: 0.7, vol: 0.3, delay: 0.12 });
    [523.25, 783.99, 1046.5].forEach((f, i) => {
      this._tone({ freq: f, type: 'triangle', dur: 0.35, vol: 0.08, delay: 0.16 + i * 0.06 });
    });
  }
  victory() {
    const mel = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.51];
    mel.forEach((f, i) => {
      this._tone({ freq: f, type: 'triangle', dur: 0.3, vol: 0.12, delay: i * 0.14 });
      this._tone({ freq: f / 2, type: 'sine', dur: 0.3, vol: 0.07, delay: i * 0.14 });
    });
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this._tone({ freq: f, type: 'triangle', dur: 1.1, vol: 0.08, delay: 1.0 + i * 0.02 });
    });
  }
  defeat() {
    [392, 349.23, 293.66, 220].forEach((f, i) => {
      this._tone({ freq: f, type: 'sawtooth', dur: 0.4, vol: 0.07, delay: i * 0.22 });
      this._tone({ freq: f / 2, type: 'sine', dur: 0.45, vol: 0.1, delay: i * 0.22 });
    });
    this._noise({ dur: 0.8, vol: 0.12, type: 'lowpass', freq: 200 });
  }

  /* ── v2 추가: 필살기 · 영웅 사운드 ── */
  magic() {
    this._tone({ freq: 880, freq2: 1320, type: 'sine', dur: 0.11, vol: 0.05 });
    this._tone({ freq: 1760, type: 'sine', dur: 0.08, vol: 0.025, delay: 0.04 });
  }
  slash() {
    this._noise({ dur: 0.09, vol: 0.09, type: 'bandpass', freq: 1400, freq2: 500, q: 1.2 });
  }
  ultShot(pitch = 1) {
    this._noise({ dur: 0.055, vol: 0.11, type: 'bandpass', freq: 2100 * pitch, q: 1.4 });
    this._tone({ freq: 210 * pitch, freq2: 80, type: 'square', dur: 0.055, vol: 0.055 });
    this._noise({ dur: 0.04, vol: 0.05, type: 'highpass', freq: 3600, delay: 0.01 });
  }
  ultVolley() {
    for (let i = 0; i < 3; i++) {
      this._noise({ dur: 0.05, vol: 0.085, type: 'bandpass', freq: 1700 + i * 300, q: 1.2, delay: i * 0.028 });
      this._tone({ freq: 200 - i * 30, freq2: 80, type: 'square', dur: 0.05, vol: 0.045, delay: i * 0.028 });
    }
  }
  ultBlast() {
    this._noise({ dur: 0.95, vol: 0.42, type: 'lowpass', freq: 1500, freq2: 55 });
    this._tone({ freq: 95, freq2: 26, type: 'sine', dur: 0.85, vol: 0.36 });
    this._noise({ dur: 0.25, vol: 0.2, type: 'highpass', freq: 1800 });
    this._tone({ freq: 220, freq2: 60, type: 'sawtooth', dur: 0.3, vol: 0.08, delay: 0.03 });
  }
  ultSnipe() {
    this._noise({ dur: 0.07, vol: 0.36, type: 'highpass', freq: 2800 });
    this._tone({ freq: 240, freq2: 40, type: 'sawtooth', dur: 0.14, vol: 0.16 });
    this._tone({ freq: 70, freq2: 30, type: 'sine', dur: 0.9, vol: 0.34, delay: 0.04 });
    this._noise({ dur: 0.9, vol: 0.16, type: 'lowpass', freq: 500, freq2: 80, delay: 0.04 });
    this._tone({ freq: 2093, type: 'sine', dur: 0.5, vol: 0.03, delay: 0.1 });
  }
  ultReady() {
    this._tone({ freq: 1318.51, type: 'triangle', dur: 0.12, vol: 0.07 });
    this._tone({ freq: 1760, type: 'triangle', dur: 0.18, vol: 0.075, delay: 0.07 });
    this._tone({ freq: 2637, type: 'sine', dur: 0.16, vol: 0.03, delay: 0.07 });
  }
  heroJoin() {
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this._tone({ freq: f, type: 'triangle', dur: 0.4, vol: 0.11, delay: i * 0.07 });
      this._tone({ freq: f * 2, type: 'sine', dur: 0.34, vol: 0.035, delay: i * 0.07 });
    });
    this._noise({ dur: 0.6, vol: 0.12, type: 'bandpass', freq: 500, freq2: 3200 });
    this._tone({ freq: 98, freq2: 49, type: 'sine', dur: 0.7, vol: 0.26 });
  }
  ult(heroId) {
    switch (heroId) {
      case 'kimsangok':
        for (let i = 0; i < 6; i++) this._tone({ freq: 210 - i * 12, freq2: 80, type: 'square', dur: 0.05, vol: 0.055, delay: i * 0.055 });
        this._noise({ dur: 0.6, vol: 0.2, type: 'bandpass', freq: 1900, freq2: 900, q: 1.1 });
        this._tone({ freq: 120, freq2: 50, type: 'sawtooth', dur: 0.5, vol: 0.12 });
        [523.25, 659.25, 783.99].forEach((f, i) => this._tone({ freq: f, type: 'triangle', dur: 0.3, vol: 0.07, delay: 0.1 + i * 0.06 }));
        break;
      case 'yoonbonggil':
        this._noise({ dur: 0.3, vol: 0.08, type: 'highpass', freq: 2500, freq2: 6000 });
        this.ultBlast();
        break;
      case 'ahnjunggeun':
        this._tone({ freq: 62, type: 'sawtooth', dur: 0.55, vol: 0.07 });
        this._tone({ freq: 1240, freq2: 880, type: 'sine', dur: 0.5, vol: 0.03 });
        this.ultSnipe();
        break;
      case 'hongbeomdo':
        for (let i = 0; i < 3; i++) {
          this._noise({ dur: 0.08, vol: 0.28, type: 'bandpass', freq: 2100 + i * 350, q: 1.2, delay: i * 0.15 });
          this._tone({ freq: 300, freq2: 1300, type: 'sawtooth', dur: 0.14, vol: 0.05, delay: i * 0.15 + 0.02 });
          this._tone({ freq: 130, freq2: 60, type: 'square', dur: 0.09, vol: 0.07, delay: i * 0.15 });
        }
        break;
      case 'namjahyeon':
        [110, 165, 220].forEach((f) => this._tone({ freq: f, freq2: f * 0.92, type: 'sine', dur: 1.25, vol: 0.1 }));
        this._noise({ dur: 1.0, vol: 0.1, type: 'lowpass', freq: 380, freq2: 120 });
        this._tone({ freq: 55, freq2: 45, type: 'sine', dur: 1.1, vol: 0.2 });
        break;
      case 'jeongjeonghwa':
        this._noise({ dur: 0.7, vol: 0.13, type: 'bandpass', freq: 600, freq2: 2400, q: 0.8 });
        [1046.5, 1318.51, 1567.98].forEach((f, i) => this._tone({ freq: f, type: 'sine', dur: 0.3, vol: 0.07, delay: 0.1 + i * 0.08 }));
        this._tone({ freq: 1975.53, type: 'sine', dur: 0.14, vol: 0.05, delay: 0.34 });
        this._tone({ freq: 2637.02, type: 'sine', dur: 0.2, vol: 0.045, delay: 0.4 });
        break;
      case 'kimgu':
        [261.63, 329.63, 392, 523.25].forEach((f, i) => {
          this._tone({ freq: f, type: 'sawtooth', dur: 0.85, vol: 0.055, delay: i * 0.05 });
          this._tone({ freq: f * 2, type: 'triangle', dur: 0.7, vol: 0.05, delay: i * 0.05 });
        });
        this._tone({ freq: 98, freq2: 49, type: 'sine', dur: 0.7, vol: 0.3 });
        this._tone({ freq: 2093, type: 'sine', dur: 0.8, vol: 0.04, delay: 0.3 });
        break;
      case 'songkijeong':
        [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093].forEach((f, i) => {
          this._tone({ freq: f, type: 'triangle', dur: 0.16, vol: 0.085, delay: i * 0.045 });
        });
        this._noise({ dur: 0.8, vol: 0.15, type: 'bandpass', freq: 500, freq2: 3200, q: 0.7 });
        this._tone({ freq: 130.81, freq2: 196, type: 'sine', dur: 0.5, vol: 0.14 });
        break;
      case 'yugwansun':
        [349.23, 440, 523.25, 698.46].forEach((f, i) => {
          this._tone({ freq: f, type: 'sawtooth', dur: 0.7, vol: 0.06, delay: i * 0.03 });
          this._tone({ freq: f * 2, type: 'triangle', dur: 0.55, vol: 0.06, delay: i * 0.03 });
        });
        this._noise({ dur: 1.4, vol: 0.1, type: 'bandpass', freq: 900, freq2: 1700, q: 0.6 });
        this._tone({ freq: 261.63, freq2: 523.25, type: 'sine', dur: 0.9, vol: 0.09, delay: 0.15 });
        break;
      case 'kimjwajin':
        this._tone({ freq: 98, freq2: 196, type: 'sawtooth', dur: 0.5, vol: 0.1 });
        this._tone({ freq: 147, freq2: 294, type: 'sawtooth', dur: 0.5, vol: 0.09, delay: 0.32 });
        this._noise({ dur: 0.4, vol: 0.12, type: 'bandpass', freq: 700, q: 0.8 });
        this.ultVolley();
        break;
      default:
        this.skill();
    }
  }
}
