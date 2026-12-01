// Starfall Courier — audio.js
// All sound is synthesized with the Web Audio API: short oscillator blips
// and filtered noise. No audio files, no network. The context is created
// lazily on the first user gesture (browsers block audio before that),
// so calling these before a gesture is a silent no-op.

let ctx = null;
let muted = false;
let unlocked = false; // true only after a user gesture (see unlockAudio)

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function audioContext() {
  if (!unlocked) return null;
  if (ctx !== null) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

export function unlockAudio() {
  unlocked = true;
  const ac = audioContext();
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}

// A single tone: frequency slides from `from` to `to` over `seconds`.
function tone(from, to, seconds, type, volume, when = 0) {
  if (muted) return;
  const ac = audioContext();
  if (!ac) return;
  try {
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  } catch {
    // Audio is decoration; a failure here must never break the game.
  }
}

// A burst of filtered noise, used for impacts.
function noise(seconds, volume, cutoff) {
  if (muted) return;
  const ac = audioContext();
  if (!ac) return;
  try {
    const t0 = ac.currentTime;
    const len = Math.max(1, Math.floor(ac.sampleRate * seconds));
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t0);
  } catch {
    // Ignore audio failures.
  }
}

// The catch chime climbs a semitone with the combo, so a hot streak
// literally sounds higher.
export function playCatch(combo) {
  const step = Math.min(combo, 24);
  const base = 620 * Math.pow(2, step / 24);
  tone(base, base * 1.5, 0.12, 'sine', 0.16);
  tone(base * 2, base * 2.4, 0.09, 'triangle', 0.06, 0.02);
}

export function playComet() {
  tone(880, 1760, 0.28, 'sine', 0.18);
  tone(1320, 2640, 0.22, 'triangle', 0.07, 0.05);
}

export function playHit() {
  noise(0.28, 0.32, 700);
  tone(160, 55, 0.3, 'square', 0.2);
}

export function playShieldBlock() {
  tone(520, 340, 0.16, 'square', 0.14);
  noise(0.12, 0.12, 2400);
}

export function playWaveUp() {
  tone(523, 523, 0.1, 'triangle', 0.14);
  tone(659, 659, 0.1, 'triangle', 0.14, 0.09);
  tone(784, 784, 0.16, 'triangle', 0.14, 0.18);
}

export function playGameOver() {
  tone(392, 392, 0.22, 'triangle', 0.16);
  tone(311, 311, 0.22, 'triangle', 0.16, 0.2);
  tone(233, 175, 0.5, 'triangle', 0.16, 0.4);
}

export function playStart() {
  tone(440, 880, 0.18, 'sine', 0.14);
}
