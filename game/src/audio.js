// audio.js — FROSTHOLD GARDEN sounds (WebAudio, no files, no network).
// One clear job: tiny synth blips for plant / water / harvest / frost.
// Silent until the first interaction (autoplay policy); M toggles mute.
let actx = null;
let muted = false;

export function ensureAudio() {
  if (!actx) {
    try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch { actx = null; }
  }
  if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() { return muted; }

function blip(freq, dur, type = 'sine', vol = 0.12) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t = ac.currentTime;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + dur);
}

export function sfxPlant() { blip(520, 0.12, 'triangle'); setTimeout(() => blip(660, 0.1, 'triangle'), 70); }
export function sfxWater() { blip(880, 0.08, 'sine', 0.08); setTimeout(() => blip(740, 0.08, 'sine', 0.08), 60); setTimeout(() => blip(620, 0.1, 'sine', 0.08), 120); }
export function sfxHarvest() { blip(660, 0.1, 'triangle'); setTimeout(() => blip(880, 0.12, 'triangle'), 80); setTimeout(() => blip(990, 0.14, 'triangle'), 160); }
export function sfxFrost() { blip(220, 0.3, 'sawtooth', 0.05); setTimeout(() => blip(180, 0.35, 'sawtooth', 0.05), 120); }
export function sfxClick() { blip(440, 0.05, 'square', 0.05); }
