// Synthesised sound: every effect is WebAudio, no audio files.
let ctx = null;

export function ensureAudio() {
  if (!ctx && typeof window !== 'undefined' && window.AudioContext) {
    ctx = new window.AudioContext();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0, delay = 0) {
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  select: () => tone(660, 0.08, 'triangle', 0.08),
  move: () => tone(330, 0.12, 'sine', 0.07, 120),
  hit: () => { tone(180, 0.16, 'square', 0.10, -90); tone(90, 0.22, 'sine', 0.14, -40); },
  miss: () => tone(880, 0.14, 'sine', 0.06, -420),
  heal: () => { tone(523, 0.16, 'sine', 0.09); tone(784, 0.22, 'sine', 0.09, 0, 0.1); },
  ability: () => { tone(440, 0.14, 'triangle', 0.1); tone(660, 0.14, 'triangle', 0.1, 0, 0.09); tone(880, 0.2, 'triangle', 0.1, 0, 0.18); },
  death: () => tone(220, 0.45, 'sawtooth', 0.08, -160),
  turn: () => tone(494, 0.1, 'triangle', 0.07),
  victory: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.12, 0, i * 0.14)),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, 0, i * 0.17)),
};
