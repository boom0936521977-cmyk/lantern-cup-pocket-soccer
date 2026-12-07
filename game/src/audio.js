// Tiny WebAudio sound kit: every sound is synthesized, no audio files.
// Created lazily on the first user gesture so browsers allow it.

export class SoundKit {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (this.ctx !== null) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (AC === undefined) return;
    this.ctx = new AC();
  }

  tone(freq, dur, type = 'sine', gain = 0.16, slide = 0) {
    if (this.ctx === null || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur, gain = 0.2, freq = 900) {
    if (this.ctx === null || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(amp).connect(this.ctx.destination);
    src.start(t);
  }

  kick(power = 1) {
    this.tone(110, 0.09, 'sine', 0.22 * power, -60);
    this.noise(0.05, 0.08 * power, 500);
  }

  bounce() {
    this.tone(180, 0.05, 'triangle', 0.08, -70);
  }

  whistle(times = 1) {
    for (let i = 0; i < times; i += 1) {
      setTimeout(() => { this.tone(2350, 0.16, 'square', 0.05, 120); this.noise(0.14, 0.03, 2600); }, i * 220);
    }
  }

  goal() {
    this.noise(0.9, 0.26, 1100);
    const notes = [523, 659, 784, 1046];
    notes.forEach((f, i) => setTimeout(() => this.tone(f, 0.28, 'triangle', 0.14), i * 110));
  }

  click() {
    this.tone(660, 0.06, 'triangle', 0.1, 120);
  }
}
