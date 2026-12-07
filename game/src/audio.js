// Tiny procedural sound box: every sound is synthesized with the Web Audio
// API, so the game ships no audio files at all. Sounds only start after the
// player's first gesture, which keeps browsers happy.

let audioContext = null;
let muted = false;

/** Create (or reuse) the audio context on the first user gesture. */
export function unlockAudio() {
  if (audioContext) {
    if (audioContext.state === 'suspended') audioContext.resume();
    return;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    audioContext = new Ctor();
  } catch {
    audioContext = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

/** One short oscillator blip: frequency slides from `from` to `to`. */
function blip(from, to, seconds, kind, loudness) {
  if (!audioContext || muted) return;
  try {
    const now = audioContext.currentTime;
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = kind;
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + seconds);
    gain.gain.setValueAtTime(loudness, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain);
    gain.connect(audioContext.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  } catch {
    // Sound is garnish; a failure here must never break the game.
  }
}

/** A little arpeggio: notes played one after another. */
function arpeggio(notes, step, kind, loudness) {
  if (!audioContext || muted) return;
  notes.forEach((freq, index) => {
    setTimeout(() => blip(freq, freq, 0.16, kind, loudness), index * step * 1000);
  });
}

export const sfx = {
  click() { blip(660, 520, 0.06, 'sine', 0.08); },
  step() { blip(190, 150, 0.05, 'triangle', 0.03); },
  pickup() { arpeggio([523, 784], 0.07, 'sine', 0.1); },
  success() { arpeggio([523, 659, 784, 1047], 0.09, 'triangle', 0.12); },
  fail() { blip(220, 140, 0.18, 'sawtooth', 0.05); },
  meow() { blip(520, 880, 0.35, 'sawtooth', 0.05); blip(780, 420, 0.3, 'sine', 0.04); },
  squeak() { blip(1400, 1900, 0.09, 'square', 0.05); blip(1700, 2300, 0.08, 'square', 0.04); },
  fire() { blip(180, 90, 0.4, 'sawtooth', 0.06); },
  bloom() { arpeggio([880, 1175, 1568], 0.12, 'sine', 0.09); },
  win() { arpeggio([523, 659, 784, 1047, 1319, 1568], 0.12, 'triangle', 0.12); },
};
