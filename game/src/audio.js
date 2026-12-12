// audio.js — every sound synthesised with WebAudio. Zero audio files:
// card whoosh, burn crackle, forge anvil ring, hit thuds, poison drip,
// victory sting and a low volcanic rumble under everything.

let ctx = null;
let master = null;
let muted = false;
let rumbleNodes = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startRumble();
  } catch { ctx = null; }
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function startRumble() {
  if (!ctx || rumbleNodes) return;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = 42;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 9;
  lfo.connect(lfoGain); lfoGain.connect(osc.frequency);
  const gain = ctx.createGain();
  gain.gain.value = 0.035;
  osc.connect(gain); gain.connect(master);
  osc.start(); lfo.start();
  rumbleNodes = { osc, lfo, gain };
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(dur, vol = 0.2, filterFreq = 1200, delay = 0, type = 'bandpass') {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(t);
}

export const sfx = {
  cardPlay() { noise(0.16, 0.16, 2400); tone(520, 0.12, 'triangle', 0.06, 880); },
  burn() { noise(0.35, 0.2, 700, 0, 'lowpass'); noise(0.2, 0.12, 3200, 0.05); },
  forge() {
    tone(1560, 0.5, 'sine', 0.22); tone(2340, 0.42, 'sine', 0.14); tone(780, 0.6, 'triangle', 0.16);
    noise(0.3, 0.14, 4200);
  },
  hit(big = false) { tone(big ? 90 : 140, big ? 0.32 : 0.18, 'sine', big ? 0.42 : 0.26, 45); noise(0.12, 0.16, 500, 0, 'lowpass'); },
  block() { tone(300, 0.14, 'square', 0.07, 210); noise(0.08, 0.08, 1800); },
  poison() { tone(900, 0.22, 'sine', 0.1, 320); tone(620, 0.2, 'sine', 0.08, 240, 0.12); },
  draw() { noise(0.1, 0.1, 3000); },
  gold() { tone(1320, 0.12, 'sine', 0.12); tone(1760, 0.18, 'sine', 0.12, null, 0.08); },
  heal() { tone(523, 0.3, 'sine', 0.12); tone(784, 0.36, 'sine', 0.12, null, 0.12); },
  click() { tone(700, 0.06, 'triangle', 0.08); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.42, 'triangle', 0.16, null, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'sawtooth', 0.07, null, i * 0.18)); },
  enrage() { tone(110, 0.5, 'sawtooth', 0.16, 220); noise(0.4, 0.14, 400, 0, 'lowpass'); },
};
