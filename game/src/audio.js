// Synthesised WebAudio: paper flicks, lantern chimes and soft drum hits.
// No audio files, nothing loaded. The context starts on the first input,
// as browsers require, and M mutes.
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  flick() { tone(900, 0.07, 'triangle', 0.04, 420); },
  play() { tone(520, 0.12, 'triangle', 0.07, 780); tone(1040, 0.16, 'sine', 0.04, null, 0.05); },
  strike() { tone(180, 0.18, 'sawtooth', 0.06, 70); tone(90, 0.22, 'sine', 0.1, 55); },
  guard() { tone(340, 0.2, 'sine', 0.06, 510); },
  mend() { tone(523, 0.25, 'sine', 0.05); tone(659, 0.3, 'sine', 0.05, null, 0.09); },
  resonance() { [660, 880, 1320].forEach((f, i) => tone(f, 0.35, 'sine', 0.05, null, i * 0.07)); },
  turn() { tone(440, 0.14, 'triangle', 0.05, 587); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, 'triangle', 0.07, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.55, 'triangle', 0.07, null, i * 0.16)); },
  denied() { tone(160, 0.12, 'square', 0.03, 120); },
};
