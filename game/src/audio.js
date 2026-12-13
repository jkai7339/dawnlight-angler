// Dawnlight Angler — every sound is synthesised with WebAudio: water,
// birdsong at first light, the plop of the bobber, reel clicks under
// tension and the little chime when a fish lands. No audio files.

let ctx = null;
let master = null;
let muted = false;
let ambientTimer = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startAmbient();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, filterFreq, gain = 0.2, delay = 0, type = 'lowpass') {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// Gentle looping water: filtered noise breathing in and out, plus an
// occasional dawn bird. Started once, after the first user gesture.
function startAmbient() {
  if (!ctx || ambientTimer) return;
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04; // brown-ish wash
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const g = ctx.createGain();
  g.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start();
  lfo.start();
  ambientTimer = setInterval(() => {
    if (muted || Math.random() > 0.55) return;
    const base = 2200 + Math.random() * 1400;
    tone(base, 0.14, 'sine', 0.035, base * 1.25);
    tone(base * 1.1, 0.11, 'sine', 0.03, base * 0.9, 0.16);
  }, 4200);
}

export const sfx = {
  castCharge() { tone(300, 0.25, 'triangle', 0.05, 520); },
  castWhoosh() { noiseBurst(0.35, 1600, 0.12, 0, 'bandpass'); },
  plop() { tone(420, 0.16, 'sine', 0.22, 110); noiseBurst(0.12, 900, 0.1); },
  nibble() { tone(880, 0.07, 'sine', 0.08); },
  bite() { tone(1175, 0.12, 'square', 0.1); tone(1568, 0.18, 'square', 0.1, null, 0.09); },
  hook() { noiseBurst(0.2, 2200, 0.16, 0, 'bandpass'); tone(660, 0.15, 'triangle', 0.14, 990); },
  reelClick() { noiseBurst(0.03, 3200, 0.06, 0, 'highpass'); },
  splash(big = false) { noiseBurst(big ? 0.55 : 0.3, 1100, big ? 0.28 : 0.16); },
  run() { tone(196, 0.3, 'sawtooth', 0.06, 147); },
  snap() { noiseBurst(0.08, 4000, 0.25, 0, 'highpass'); tone(1400, 0.25, 'sawtooth', 0.08, 200); },
  caught(rarity = 1) {
    const notes = [523, 659, 784, 1047, 1319];
    notes.slice(0, 2 + rarity).forEach((n, i) => tone(n, 0.35, 'triangle', 0.16, null, i * 0.09));
    noiseBurst(0.4, 900, 0.12);
  },
  coin() { tone(1568, 0.12, 'square', 0.07); tone(2093, 0.22, 'square', 0.07, null, 0.07); },
  buy() { sfx.coin(); tone(784, 0.2, 'triangle', 0.12, null, 0.05); },
  denied() { tone(220, 0.18, 'square', 0.07, 185); },
  quest() { [784, 988, 1175].forEach((n, i) => tone(n, 0.3, 'triangle', 0.14, null, i * 0.1)); },
  ui() { tone(740, 0.06, 'sine', 0.06); },
};
