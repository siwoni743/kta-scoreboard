// ────────────────────────────────────────────────────────────────
// Web Audio 합성 사운드 (외부 오디오 파일 없음, iOS 언락 안전 처리)
// ────────────────────────────────────────────────────────────────
export class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
    this.enabled = true;
    this.lastBall = 0;
    this.lastCushion = 0;
  }

  // 반드시 사용자 제스처(pointerdown/keydown/touchstart) 안에서 호출
  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.75;
        this.master.connect(this.ctx.destination);
        // 화이트노이즈 버퍼 (1초)
        const len = Math.floor(this.ctx.sampleRate * 1.0);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        this.noiseBuf = buf;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch (e) { /* 오디오 지원 불가 환경 무시 */ }
  }

  get ok() { return this.enabled && this.ctx && this.ctx.state === 'running'; }

  tone({ freq = 440, endFreq = null, dur = 0.15, gain = 0.3, type = 'sine', delay = 0 }) {
    if (!this.ok) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  noise({ dur = 0.04, gain = 0.2, filterFreq = 3000, q = 0.8, delay = 0 }) {
    if (!this.ok || !this.noiseBuf) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass'; flt.frequency.value = filterFreq; flt.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt).connect(g).connect(this.master);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  cueHit(power) {
    const p = Math.max(0.15, Math.min(1, power));
    this.noise({ dur: 0.03, gain: 0.12 + p * 0.32, filterFreq: 1800 + p * 1800, q: 0.9 });
    this.tone({ freq: 150 + p * 40, endFreq: 70, dur: 0.09, gain: 0.25 + p * 0.35, type: 'triangle' });
  }

  ballHit(speed) {
    // 너무 잦은 타격음 제한
    const now = performance.now();
    if (now - this.lastBall < 22) return;
    this.lastBall = now;
    const v = Math.max(0.12, Math.min(1, speed / 4.5));
    const f = 1150 + Math.min(900, speed * 210);
    this.tone({ freq: f, endFreq: f * 0.72, dur: 0.055 + v * 0.03, gain: 0.10 + v * 0.42, type: 'sine' });
    this.noise({ dur: 0.02, gain: 0.05 + v * 0.2, filterFreq: 4200, q: 1.2 });
  }

  cushion(speed) {
    const now = performance.now();
    if (now - this.lastCushion < 35) return;
    this.lastCushion = now;
    const v = Math.max(0.1, Math.min(1, speed / 4));
    this.tone({ freq: 115, endFreq: 55, dur: 0.11, gain: 0.12 + v * 0.3, type: 'sine' });
    this.noise({ dur: 0.045, gain: 0.03 + v * 0.1, filterFreq: 500, q: 0.6 });
  }

  pocket() {
    this.tone({ freq: 170, endFreq: 55, dur: 0.22, gain: 0.35, type: 'sine' });
    this.noise({ dur: 0.16, gain: 0.14, filterFreq: 420, q: 0.5, delay: 0.02 });
    this.tone({ freq: 95, duration: 0.1, dur: 0.25, gain: 0.2, type: 'triangle', delay: 0.08 });
  }

  score() {
    this.tone({ freq: 880, dur: 0.16, gain: 0.22, type: 'sine' });
    this.tone({ freq: 1318.5, dur: 0.26, gain: 0.22, type: 'sine', delay: 0.09 });
  }

  foul() {
    this.tone({ freq: 220, endFreq: 150, dur: 0.26, gain: 0.24, type: 'sawtooth' });
  }

  levelUp() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      this.tone({ freq: f, dur: 0.22, gain: 0.24, type: 'triangle', delay: i * 0.09 }));
  }

  click() { this.tone({ freq: 720, endFreq: 620, dur: 0.05, gain: 0.12, type: 'sine' }); }
  unlockSfx() {
    this.tone({ freq: 660, dur: 0.12, gain: 0.2, type: 'triangle' });
    this.tone({ freq: 990, dur: 0.22, gain: 0.2, type: 'triangle', delay: 0.08 });
  }
}
