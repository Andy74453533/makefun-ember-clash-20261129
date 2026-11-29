// Ember Clash — audio.js
// One clear job: every sound the game makes, synthesised live with Web Audio.
// No audio files, no network: oscillators and filtered noise, so the game
// stays silent-free offline and the dossier holds no binary assets.

let context = null;
let musicTimer = null;
let musicOn = false;
let muted = false;

/** Create (or reuse) the audio context. Call from a user gesture first. */
export function ensureAudio() {
  if (context) {
    if (context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  } catch {
    context = null;
  }
  return context;
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (muted) stopMusic();
  else if (context) startMusic();
  return muted;
}

function tone({ frequency, endFrequency, duration, type = 'sine', volume = 0.2, delay = 0 }) {
  if (!context || muted) return;
  try {
    const t0 = context.currentTime + delay;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, t0);
    if (endFrequency && endFrequency !== frequency) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), t0 + duration);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain).connect(context.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  } catch {
    // Audio is decoration; a failure never stops the fight.
  }
}

function noise({ duration, volume = 0.2, filterFrequency = 1200, delay = 0 }) {
  if (!context || muted) return;
  try {
    const t0 = context.currentTime + delay;
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFrequency;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    source.connect(filter).connect(gain).connect(context.destination);
    source.start(t0);
  } catch {
    // Audio is decoration; a failure never stops the fight.
  }
}

/** A light hit: short thock. */
export function playHit(light) {
  if (light) {
    tone({ frequency: 220, endFrequency: 90, duration: 0.09, type: 'triangle', volume: 0.28 });
    noise({ duration: 0.06, volume: 0.16, filterFrequency: 2400 });
  } else {
    tone({ frequency: 140, endFrequency: 45, duration: 0.16, type: 'sawtooth', volume: 0.3 });
    noise({ duration: 0.14, volume: 0.26, filterFrequency: 900 });
  }
}

/** A blocked hit: metallic clink, no damage sting. */
export function playBlock() {
  tone({ frequency: 920, endFrequency: 620, duration: 0.08, type: 'square', volume: 0.1 });
  noise({ duration: 0.05, volume: 0.12, filterFrequency: 4200 });
}

/** A whiffed swing: air whoosh. */
export function playSwing() {
  noise({ duration: 0.12, volume: 0.1, filterFrequency: 1800 });
}

/** A jump: rising blip. */
export function playJump() {
  tone({ frequency: 280, endFrequency: 560, duration: 0.1, type: 'sine', volume: 0.1 });
}

/** A projectile leaving the hand: fire whoosh. */
export function playFireball() {
  noise({ duration: 0.25, volume: 0.18, filterFrequency: 1600 });
  tone({ frequency: 320, endFrequency: 90, duration: 0.22, type: 'sawtooth', volume: 0.1 });
}

/** A round ending: deep drum + bright chime. */
export function playKo() {
  tone({ frequency: 70, endFrequency: 32, duration: 0.5, type: 'sine', volume: 0.42 });
  noise({ duration: 0.4, volume: 0.24, filterFrequency: 700 });
  tone({ frequency: 660, endFrequency: 660, duration: 0.3, type: 'triangle', volume: 0.14, delay: 0.08 });
  tone({ frequency: 990, endFrequency: 990, duration: 0.4, type: 'triangle', volume: 0.12, delay: 0.18 });
}

/** Round start bell. */
export function playBell() {
  tone({ frequency: 1180, endFrequency: 1180, duration: 0.5, type: 'triangle', volume: 0.2 });
  tone({ frequency: 1760, endFrequency: 1760, duration: 0.4, type: 'sine', volume: 0.1, delay: 0.02 });
}

// A tiny festival groove: a low drum pulse and a pentatonic pluck, looped on
// a timer. It only runs after a gesture created the context.
const BASS_LINE = [110, 0, 110, 0, 130.8, 0, 98, 0, 110, 0, 146.8, 0, 130.8, 0, 98, 0];
const PLUCK_LINE = [440, 0, 523.25, 587.33, 0, 523.25, 440, 0, 392, 440, 523.25, 0, 587.33, 523.25, 440, 0];

export function startMusic() {
  if (!context || muted || musicTimer !== null) return;
  musicOn = true;
  let step = 0;
  musicTimer = setInterval(() => {
    if (!musicOn || muted || !context) return;
    const bass = BASS_LINE[step % BASS_LINE.length];
    if (bass) tone({ frequency: bass, duration: 0.22, type: 'triangle', volume: 0.12 });
    const pluck = PLUCK_LINE[step % PLUCK_LINE.length];
    if (pluck && step % 2 === 0) tone({ frequency: pluck, duration: 0.16, type: 'sine', volume: 0.06 });
    step += 1;
  }, 210);
}

export function stopMusic() {
  musicOn = false;
  if (musicTimer !== null) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}
