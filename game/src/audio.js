// Synthesized sound effects: no audio files, everything is built with the
// Web Audio API at run time. The engine is created lazily on the first user
// gesture (browsers block audio before one) and stays silent until then.

export function createSound() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  /** A short oscillator blip that slides from `from` Hz to `to` Hz. */
  function blip(from, to, dur, type, when = 0, vol = 1) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.6 * vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  /** Filtered noise burst (water, rustling) lasting `dur` seconds. */
  function noise(dur, freq, when = 0, vol = 0.5) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
    src.stop(t0 + dur);
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    plant() { blip(220, 110, 0.12, 'sine'); noise(0.08, 500, 0, 0.35); },
    water() { noise(0.45, 1400, 0, 0.55); blip(700, 300, 0.3, 'sine', 0.05, 0.4); },
    harvest() { blip(523, 523, 0.1, 'triangle'); blip(659, 659, 0.1, 'triangle', 0.08); blip(784, 784, 0.16, 'triangle', 0.16); },
    coin() { blip(988, 988, 0.09, 'sine'); blip(1319, 1319, 0.18, 'sine', 0.07); },
    buy() { blip(440, 660, 0.12, 'triangle'); },
    error() { blip(160, 90, 0.22, 'sawtooth', 0, 0.5); },
    weed() { noise(0.18, 900, 0, 0.5); blip(300, 180, 0.12, 'square', 0, 0.3); },
    pest() { blip(1200, 500, 0.15, 'square', 0, 0.3); },
    dawn() { blip(392, 392, 0.14, 'triangle'); blip(523, 523, 0.14, 'triangle', 0.12); blip(659, 659, 0.22, 'triangle', 0.24); },
    win() { [523, 659, 784, 1047].forEach((f, i) => blip(f, f, 0.22, 'triangle', i * 0.13)); },
  };
}
