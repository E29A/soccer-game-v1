// Tiny WebAudio synth: whistle, kick thump, post ping and a crowd swell on goals.
let ctx = null;
export function unlockAudio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
function noiseBurst(dur, gain, filterFreq) {
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(ctx.destination); src.start();
}
export function playWhistle(long = false) { tone(2350, long ? 0.7 : 0.28, 'square', 0.045); }
export function playKick(power = 0.5) { tone(120, 0.12, 'sine', 0.10 + power * 0.14, 55); noiseBurst(0.06, 0.05, 900); }
export function playPost() { tone(1180, 0.35, 'triangle', 0.10, 900); }
export function playCrowdGoal() { noiseBurst(1.6, 0.30, 1100); tone(523, 0.5, 'triangle', 0.06); tone(784, 0.7, 'triangle', 0.06); }
export function playTackle() { noiseBurst(0.10, 0.12, 500); }
