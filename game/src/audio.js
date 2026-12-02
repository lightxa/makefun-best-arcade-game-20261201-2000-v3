// All sound is synthesised with WebAudio: no audio files, no network. The
// context is created lazily on the first user gesture, so a silent load never
// throws. M toggles mute.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function context() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    if (muted) return;
    const ac = context();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    unlock() {
      const ac = context();
      if (ac && ac.state === 'suspended') ac.resume();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    flip() {
      tone(420, 0.09, 'sine', 0.16, 0, 760);
    },
    coin(combo) {
      const base = 660 + Math.min(combo, 5) * 60;
      tone(base, 0.08, 'triangle', 0.18);
      tone(base * 1.5, 0.12, 'triangle', 0.14, 0.06);
    },
    daring() {
      tone(880, 0.07, 'square', 0.1);
      tone(1320, 0.14, 'square', 0.1, 0.05);
    },
    nearMiss() {
      tone(520, 0.06, 'sine', 0.12, 0, 980);
    },
    hit() {
      tone(180, 0.25, 'sawtooth', 0.2, 0, 60);
    },
    charm() {
      tone(523, 0.1, 'triangle', 0.16);
      tone(659, 0.1, 'triangle', 0.16, 0.08);
      tone(784, 0.16, 'triangle', 0.16, 0.16);
    },
    district() {
      tone(392, 0.12, 'triangle', 0.16);
      tone(523, 0.12, 'triangle', 0.16, 0.1);
      tone(659, 0.2, 'triangle', 0.16, 0.2);
    },
    over() {
      tone(392, 0.18, 'sawtooth', 0.14, 0, 311);
      tone(311, 0.18, 'sawtooth', 0.14, 0.16, 262);
      tone(262, 0.34, 'sawtooth', 0.14, 0.32, 196);
    },
    victory() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, i * 0.12));
    },
  };
}
