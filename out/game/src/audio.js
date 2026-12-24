// audio.js — procedural WebAudio: birdsong-ish plucks, chimes, cart rumble. No files.
let ctx = null, master = null, muted = false;
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  } catch { ctx = null; }
}
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }
function tone(freq, dur, type = 'sine', vol = 0.16, slide = 0, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
export const sfx = {
  pickup() { tone(880, 0.18, 'sine', 0.14); tone(1318, 0.28, 'sine', 0.12, 0, 0.07); },
  feather() { tone(1174, 0.16, 'triangle', 0.13, 300); tone(1568, 0.3, 'triangle', 0.1, 0, 0.08); },
  talk() { tone(523, 0.12, 'triangle', 0.1); tone(659, 0.14, 'triangle', 0.1, 0, 0.09); },
  beacon() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.7, 'sine', 0.14, 0, i * 0.13)); },
  quest() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, 'triangle', 0.13, 0, i * 0.1)); },
  discover() { tone(659, 0.4, 'sine', 0.12); tone(987, 0.6, 'sine', 0.1, 0, 0.16); },
  cart() { tone(90, 0.3, 'sawtooth', 0.05, 60); },
  step() { tone(140 + Math.random() * 60, 0.07, 'triangle', 0.025); },
};
let nextPluck = 0;
export function ambience(now, night) {
  if (!ctx || muted || now < nextPluck) return;
  nextPluck = now + 2.2 + Math.random() * 3.5;
  const scale = night ? [440, 523, 659] : [523, 587, 659, 784, 880];
  tone(scale[Math.floor(Math.random() * scale.length)], 0.5, 'sine', 0.035);
}
