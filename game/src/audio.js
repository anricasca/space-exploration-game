// Voidfarer v2 — all sound is synthesised with WebAudio: no audio files, no
// network. A tiny helper builds short blips, sweeps and chimes on demand.
// Nothing here runs until the player first interacts (browser policy), and
// every call is guarded so a headless run never throws.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let thrustNode = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      return ctx;
    } catch {
      return null;
    }
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const t = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch { /* sound is decoration; never break the game */ }
  }

  return {
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    unlock() { ensure(); },
    click() { tone(660, 0.06, 'square', 0.05); },
    scanTick() { tone(1180, 0.09, 'sine', 0.06, 1560); },
    discovery() { tone(523, 0.14, 'sine', 0.09); setTimeout(() => tone(784, 0.2, 'sine', 0.09), 110); setTimeout(() => tone(1046, 0.26, 'sine', 0.08), 230); },
    mine() { tone(190, 0.1, 'triangle', 0.1, 120); },
    dock() { tone(392, 0.12, 'sine', 0.08); setTimeout(() => tone(587, 0.18, 'sine', 0.08), 100); },
    coin() { tone(988, 0.08, 'sine', 0.07); setTimeout(() => tone(1319, 0.14, 'sine', 0.06), 70); },
    alarm() { tone(220, 0.22, 'sawtooth', 0.07, 180); },
    shot() { tone(880, 0.07, 'square', 0.04, 320); },
    jump() { tone(180, 0.5, 'sine', 0.08, 720); },
    rankUp() { tone(392, 0.12, 'sine', 0.09); setTimeout(() => tone(523, 0.14, 'sine', 0.09), 120); setTimeout(() => tone(659, 0.22, 'sine', 0.09), 240); },
    wormhole() { tone(1200, 0.6, 'sine', 0.07, 120); },
    thrust(on) {
      if (muted) on = false;
      const c = ensure();
      if (!c) return;
      try {
        if (on && !thrustNode) {
          const src = c.createBufferSource();
          const buf = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate);
          const data = buf.getChannelData(0);
          for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
          src.buffer = buf;
          src.loop = true;
          const filter = c.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 320;
          const g = c.createGain();
          g.gain.value = 0.035;
          src.connect(filter).connect(g).connect(c.destination);
          src.start();
          thrustNode = { src, g };
        } else if (!on && thrustNode) {
          thrustNode.src.stop();
          thrustNode = null;
        }
      } catch { /* ignore */ }
    },
  };
}
