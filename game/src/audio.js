// Synthesised WebAudio sounds — the game ships no audio files. Soft plucks
// for planting, a splash for watering, chimes for harvest and coins, a dawn
// arpeggio when a new day begins. Everything is created lazily on the first
// user gesture, as browsers require.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx || muted) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    } catch { ctx = null; }
    return ctx;
  }
  function tone(freq, dur, type, gain, slideTo) {
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(gain || 0.08, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(g).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }
  function noise(dur, gain, freq) {
    const ac = ensure();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq || 900;
    const g = ac.createGain();
    g.gain.value = gain || 0.06;
    src.connect(filter).connect(g).connect(ac.destination);
    src.start();
  }

  return {
    unlock() { const ac = ensure(); if (ac && ac.state === 'suspended') ac.resume(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    plant() { tone(320, 0.12, 'triangle', 0.09, 520); },
    water() { noise(0.35, 0.07, 1400); tone(500, 0.2, 'sine', 0.03, 300); },
    harvest() { tone(660, 0.1, 'triangle', 0.08); setTimeout(() => tone(880, 0.14, 'triangle', 0.08), 70); },
    coin() { tone(990, 0.08, 'square', 0.04); setTimeout(() => tone(1320, 0.12, 'square', 0.04), 60); },
    spray() { noise(0.2, 0.05, 2600); },
    hoe() { noise(0.12, 0.08, 500); },
    denied() { tone(160, 0.15, 'sawtooth', 0.05, 110); },
    dawn() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.07), i * 90)); },
    season() { [392, 523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.08), i * 110)); },
    order() { tone(784, 0.12, 'triangle', 0.08); setTimeout(() => tone(1046, 0.2, 'triangle', 0.08), 90); },
    pest() { tone(220, 0.18, 'sawtooth', 0.04, 180); },
  };
}
