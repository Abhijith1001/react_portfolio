/**
 * Tiny synthesised sound engine (Web Audio). No audio files are shipped:
 * every effect is generated. Sound is on by default (visitors can switch it
 * off), but browsers only allow audio after the visitor's first click, tap or
 * key press, so the engine stays silent until then.
 */
const MASTER_GAIN = 0.55;

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = false;
    this.hum = null;
    // Ambience level asked for while audio was still locked; started on unlock.
    this.humWanted = null;
    this.lastPlayed = {};
    this.listeners = new Set();
    this.unlockedAt = -Infinity;
    // Paused intro: the audio clock is frozen and new effects are dropped.
    this.paused = false;
    this.suspendTimer = 0;
  }

  /** True once audio can actually be heard (the context exists). */
  get ready() {
    return !!this.ctx;
  }

  /** Notified once, when audio becomes available after the first gesture. */
  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** True once the page has had a user gesture, or autoplay is allowed anyway. */
  canStart() {
    if (typeof navigator === 'undefined') return false;
    if (navigator.getAutoplayPolicy?.('audiocontext') === 'allowed') return true;
    const ua = navigator.userActivation;
    return !ua || ua.hasBeenActive;
  }

  ensure() {
    if (typeof window === 'undefined') return false;
    if (!this.ctx) {
      // Creating the context before a gesture only yields a suspended one
      // (and a console warning); effects played into it would all burst out
      // later at once. Wait for the first gesture instead.
      if (!this.canStart()) return false;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.paused ? 0 : MASTER_GAIN;
      this.master.connect(this.ctx.destination);
      this.unlockedAt = performance.now();
      if (this.paused) this.ctx.suspend().catch(() => {});
      this.listeners.forEach((fn) => fn());
    }
    if (this.ctx.state === 'suspended' && !this.paused) this.ctx.resume().catch(() => {});
    return true;
  }

  /**
   * Freeze all audio where it is (the ambience, level ramps and effects that
   * are still ringing) until resume(). Effects asked for meanwhile are dropped.
   */
  pause() {
    if (this.paused) return;
    this.paused = true;
    if (!this.ctx) return;
    // Fade out before freezing the clock, so the hum does not stop with a click.
    this.rampMaster(0, 0.12);
    clearTimeout(this.suspendTimer);
    this.suspendTimer = setTimeout(() => {
      if (this.paused) this.ctx?.suspend().catch(() => {});
    }, 160);
  }

  /** Continue exactly where pause() stopped. */
  resume() {
    if (!this.paused) return;
    this.paused = false;
    clearTimeout(this.suspendTimer);
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    this.rampMaster(MASTER_GAIN, 0.2);
  }

  rampMaster(value, seconds) {
    const t = this.ctx.currentTime;
    const g = this.master.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(value, t + seconds);
  }

  setEnabled(value) {
    this.enabled = value;
    if (value) this.unlock();
    else this.stopHum();
  }

  /** Call from a user gesture: starts audio and any ambience that was waiting. */
  unlock() {
    if (!this.enabled || !this.ensure()) return false;
    if (this.humWanted != null && !this.hum) this.startHum(this.humWanted);
    return true;
  }

  tone({ freq = 440, type = 'sine', duration = 0.12, gain = 0.12, attack = 0.004, slideTo = null, delay = 0 }) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  noise({ duration = 0.2, gain = 0.08, freq = 1800, q = 0.8, type = 'bandpass', delay = 0 }) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t0);
  }

  play(name) {
    if (!this.enabled || this.paused || !this.ensure()) return;
    const now = performance.now();
    // Avoid machine-gunning the same sound.
    if (this.lastPlayed[name] && now - this.lastPlayed[name] < 40) return;
    this.lastPlayed[name] = now;

    switch (name) {
      case 'type':
        this.noise({ duration: 0.03, gain: 0.05, freq: 3200, q: 2 });
        break;
      case 'click':
        this.tone({ freq: 1250, type: 'triangle', duration: 0.05, gain: 0.07 });
        break;
      case 'hover':
        this.tone({ freq: 1800, type: 'sine', duration: 0.03, gain: 0.025 });
        break;
      case 'open':
        this.tone({ freq: 520, type: 'sine', duration: 0.16, gain: 0.08, slideTo: 880 });
        this.noise({ duration: 0.12, gain: 0.025, freq: 2400 });
        break;
      case 'close':
        this.tone({ freq: 720, type: 'sine', duration: 0.14, gain: 0.07, slideTo: 380 });
        break;
      case 'minimize':
        this.tone({ freq: 640, type: 'sine', duration: 0.2, gain: 0.06, slideTo: 260 });
        break;
      case 'error':
        this.tone({ freq: 220, type: 'square', duration: 0.12, gain: 0.04 });
        this.tone({ freq: 180, type: 'square', duration: 0.14, gain: 0.04, delay: 0.1 });
        break;
      case 'success':
        this.tone({ freq: 660, type: 'sine', duration: 0.12, gain: 0.07 });
        this.tone({ freq: 990, type: 'sine', duration: 0.2, gain: 0.07, delay: 0.1 });
        break;
      case 'boot':
        this.tone({ freq: 196, type: 'sine', duration: 0.9, gain: 0.08, slideTo: 392 });
        this.tone({ freq: 587, type: 'sine', duration: 0.6, gain: 0.04, delay: 0.35 });
        break;
      case 'power':
        this.noise({ duration: 0.5, gain: 0.05, freq: 300, q: 0.6, type: 'lowpass' });
        this.tone({ freq: 90, type: 'sawtooth', duration: 0.45, gain: 0.03, slideTo: 140 });
        break;
      case 'chime':
        this.tone({ freq: 784, type: 'sine', duration: 0.5, gain: 0.06 });
        this.tone({ freq: 1175, type: 'sine', duration: 0.7, gain: 0.04, delay: 0.12 });
        break;
      case 'breaker':
        // Main breaker: a heavy clunk followed by contactors pulling in.
        this.noise({ duration: 0.18, gain: 0.16, freq: 140, q: 0.7, type: 'lowpass' });
        this.tone({ freq: 70, type: 'sine', duration: 0.28, gain: 0.12, slideTo: 42 });
        this.noise({ duration: 0.04, gain: 0.08, freq: 2600, q: 3, delay: 0.32 });
        this.noise({ duration: 0.04, gain: 0.06, freq: 2200, q: 3, delay: 0.5 });
        this.noise({ duration: 0.04, gain: 0.05, freq: 2400, q: 3, delay: 0.66 });
        break;
      case 'doors':
        // Pneumatic sliding door.
        this.noise({ duration: 0.9, gain: 0.05, freq: 900, q: 0.6 });
        this.tone({ freq: 180, type: 'sine', duration: 0.7, gain: 0.025, slideTo: 120 });
        break;
      case 'sled':
        // Server sliding on its rails.
        this.noise({ duration: 0.45, gain: 0.05, freq: 1500, q: 1.2 });
        this.tone({ freq: 2200, type: 'triangle', duration: 0.04, gain: 0.04, delay: 0.42 });
        break;
      case 'beep':
        this.tone({ freq: 1320, type: 'square', duration: 0.07, gain: 0.025 });
        break;
      default:
        break;
    }
  }

  /**
   * Data-hall ambience: broadband fan wash (filtered noise), mains hum and a
   * faint fan whine. `level` 0 is the quiet standby room, 1 is fully powered.
   */
  startHum(level = 1) {
    if (!this.enabled) return;
    this.humWanted = level;
    if (this.hum || !this.ensure()) return;
    const ctx = this.ctx;
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 2.6 + white * 0.04;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    const mains = ctx.createOscillator();
    mains.frequency.value = 100;
    const mg = ctx.createGain();
    mg.gain.value = 0.01;
    const whine = ctx.createOscillator();
    whine.type = 'triangle';
    whine.frequency.value = 340;
    const wg = ctx.createGain();
    wg.gain.value = 0.0001;
    src.connect(lp).connect(g).connect(this.master);
    mains.connect(mg).connect(g);
    whine.connect(wg).connect(this.master);
    src.start();
    mains.start();
    whine.start();
    this.hum = { src, mains, whine, g, wg, lp };
    this.setHumLevel(level, 0.8);
  }

  setHumLevel(level, seconds = 1.5) {
    if (this.humWanted != null) this.humWanted = level;
    if (!this.hum || !this.ctx) return;
    const { g, wg, lp, whine } = this.hum;
    const t = this.ctx.currentTime;
    const ramp = (param, value) => {
      param.cancelScheduledValues(t);
      param.setValueAtTime(Math.max(param.value, 0.0001), t);
      param.exponentialRampToValueAtTime(Math.max(value, 0.0001), t + seconds);
    };
    // Standby is a low rumble; powered is a full fan wash that laptop speakers can carry.
    ramp(g.gain, 0.03 + 0.08 * level);
    ramp(lp.frequency, 380 + 1100 * level);
    ramp(wg.gain, 0.0001 + 0.008 * level);
    ramp(whine.frequency, 200 + 160 * level);
  }

  stopHum() {
    this.humWanted = null;
    if (!this.hum || !this.ctx) return;
    const { src, mains, whine, g, wg } = this.hum;
    const t = this.ctx.currentTime;
    [g.gain, wg.gain].forEach((p) => {
      p.cancelScheduledValues(t);
      p.setValueAtTime(Math.max(p.value, 0.0001), t);
      p.exponentialRampToValueAtTime(0.0001, t + 0.6);
    });
    src.stop(t + 0.7);
    mains.stop(t + 0.7);
    whine.stop(t + 0.7);
    this.hum = null;
  }
}

export const sound = typeof window !== 'undefined' ? new SoundEngine() : null;
