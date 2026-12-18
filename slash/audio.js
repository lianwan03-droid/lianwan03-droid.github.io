// One minute of original synth music: 32 bars in 4/4 at 128 BPM.
const step = 60 / 128 / 4;
const hz = note => 440 * 2 ** ((note - 69) / 12);
const chords = [
  [38, 57, 62, 65, 69], [34, 58, 62, 65, 69],
  [41, 57, 60, 65, 69], [36, 55, 60, 64, 67]
];
const scale = [74, 77, 79, 81, 84, 86, 89, 91];

export class Sound {
  constructor() {
    this.enabled = true;
    this.playing = false;
    this.index = 0;
  }

  unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio || !this.enabled) return;
    if (!this.ctx) {
      try { this.ctx = new Audio({ latencyHint: 'interactive' }); }
      catch { return; }
      const ctx = this.ctx;
      this.out = ctx.createGain();
      this.out.gain.value = 0.65;
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -12;
      limiter.knee.value = 8;
      limiter.ratio.value = 6;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.14;
      this.out.connect(limiter).connect(ctx.destination);
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    this.sync();
  }

  enable(on) {
    this.enabled = !!on;
    if (this.out) this.out.gain.setTargetAtTime(on ? 0.65 : 0, this.ctx.currentTime, 0.008);
    if (on) this.unlock();
    else this.sync();
  }

  music(on) {
    this.playing = !!on;
    if (!on) this.index = 0;
    this.sync();
  }

  sync() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (!this.playing || !this.enabled) {
      if (this.bus) {
        clearInterval(this.timer);
        this.bus.gain.setTargetAtTime(0, now, 0.012);
        this.bus = null;
      }
    } else if (!this.bus) {
      this.bus = this.ctx.createGain();
      this.bus.gain.value = 0.7;
      this.bus.connect(this.out);
      this.next = now + 0.02;
      const schedule = () => {
        const t = this.ctx.currentTime;
        if (this.next < t) this.next = t + 0.01;
        while (this.bus && this.next < t + 0.14) {
          this.beat(this.index++ % 512, this.next);
          this.next += step;
        }
      };
      schedule();
      this.timer = setInterval(schedule, 46);
    }
  }

  // Noise sweeps and pitched voices use the same short, click-free envelope.
  voice(bus, type, t, duration, volume, from, to = from, attack = 0.004) {
    const c = this.ctx, gain = c.createGain();
    const noise = type === 'noise';
    const source = noise ? c.createBufferSource() : c.createOscillator();
    let node = source;
    if (noise) {
      source.buffer = this.noise;
      node = c.createBiquadFilter();
      node.type = 'bandpass';
      node.Q.value = 0.75;
      source.connect(node);
    } else source.type = type;
    node.frequency.setValueAtTime(from, t);
    if (to !== from) node.frequency.exponentialRampToValueAtTime(to, t + duration * 0.78);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    node.connect(gain).connect(bus);
    source.start(t);
    source.stop(t + duration + 0.01);
  }

  beat(i, t) {
    const bar = i >> 4, n = i % 16;
    const chord = chords[bar % 4];
    const synth = (...args) => this.voice(this.bus, ...args);
    const drop = bar === 15 || bar === 23;
    if (n % 4 === 0 && (!drop || n === 0))
      synth('sine', t, 0.24, 0.32, 155, 43);
    if (n === 4 || n === 12) {
      synth('noise', t, 0.15, 0.126, 2400, 1000);
      synth('triangle', t, 0.105, 0.09, 216, 126);
    }
    if (n % 4 === 2 || (bar % 8 >= 4 && n % 4 === 3))
      synth('noise', t, n % 2 ? 0.037 : 0.076, n % 2 ? 0.022 : 0.05, 7400, 4800);
    if (!drop && [0, 2, 6, 8, 10, 13].includes(n)) {
      const bass = hz(chord[0] + (n === 13 ? 12 : 0));
      synth('triangle', t, 0.26, 0.195, bass, bass, n % 4 ? 0.014 : 0.045);
    }
    if (n === 0 || n === 10)
      for (const pitch of chord.slice(1, 4)) synth('sine', t, 0.95, 0.042, hz(pitch), hz(pitch), 0.11);
    if ([3, 7, 14].includes(n) || (bar >= 8 && n === 9) || (drop && n % 2 === 0)) {
      const tone = hz(chord[1 + ((bar + (n >> 1)) % 4)] + (bar >= 24 ? 12 : 0));
      synth('triangle', t, 0.26, 0.054, tone);
      synth('sine', t + step * 3, 0.23, 0.016, tone);
    }
  }

  play(name, combo = 0) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime + 0.003;
    const fx = (...args) => this.voice(this.out, ...args);
    const chime = (notes, spacing, length, volume = 0.155) => {
      notes.forEach((note, i) => {
        const at = t + i * spacing, f = hz(note);
        fx('sine', at, length, volume, f);
        fx('triangle', at, length * 0.48, volume * 0.21, f * 2);
      });
    };
    switch (name) {
      case 'hit': {
        const pitch = scale[Math.max(0, combo - 1) % scale.length];
        fx('noise', t, 0.135, 0.21, 4600, 520, 0.009);
        fx('sine', t, 0.092, 0.17, 232, 72);
        chime([pitch, pitch + 7], 0.035, 0.22, 0.123);
        break;
      }
      case 'bomb':
        fx('noise', t, 0.52, 0.47, 1500, 85);
        fx('triangle', t, 0.54, 0.34, 184, 35);
        break;
      case 'boost':
        fx('noise', t, 0.45, 0.14, 440, 5800, 0.12);
        chime([69, 74, 77, 81, 86], 0.058, 0.48);
        break;
      case 'miss': fx('sine', t, 0.145, 0.071, 294, 161); break;
      case 'select': chime([74, 81], 0.041, 0.14, 0.105); break;
      case 'tick': chime([69], 0, 0.175); break;
      case 'go': chime([74, 81, 86], 0.043, 0.51); break;
      case 'pause': chime([76, 69], 0.056, 0.21, 0.096); break;
      case 'end': chime([81, 77, 76, 74, 62], 0.13, 0.73); break;
      case 'record': chime([62, 69, 74, 77, 81, 86], 0.095, 0.8); break;
    }
  }
}
