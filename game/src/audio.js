// Procedural WebAudio sound: no audio files, every effect is synthesized.
// A soft plucked-string loop under card whooshes, hits and shield chimes.

let ctx = null;
let muted = false;
let musicTimer = null;
let step = 0;

const SCALE = [220, 261.63, 329.63, 392, 440, 523.25, 659.25];
const PATTERN = [0, 2, 4, 3, 5, 4, 2, 1, 0, 2, 4, 6, 5, 4, 3, 2];

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, { type = "sine", dur = 0.18, gain = 0.12, slide = 0, delay = 0 } = {}) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.16, gain = 0.1, freq = 900, delay = 0 } = {}) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  cardPlay() { noiseBurst({ freq: 1400, dur: 0.12, gain: 0.07 }); tone(520, { type: "triangle", dur: 0.1, gain: 0.05, slide: 240 }); },
  hit(big = false) { noiseBurst({ freq: big ? 300 : 520, dur: big ? 0.3 : 0.18, gain: big ? 0.2 : 0.12 }); tone(big ? 90 : 130, { type: "sine", dur: 0.28, gain: 0.22, slide: -50 }); },
  shield() { tone(880, { type: "sine", dur: 0.3, gain: 0.08 }); tone(1318, { type: "sine", dur: 0.36, gain: 0.05, delay: 0.05 }); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, { type: "triangle", dur: 0.24, gain: 0.07, delay: i * 0.07 })); },
  draw() { noiseBurst({ freq: 2200, dur: 0.08, gain: 0.045 }); },
  chain(n) { tone(440 + n * 110, { type: "square", dur: 0.12, gain: 0.045 }); },
  turn() { tone(392, { type: "triangle", dur: 0.16, gain: 0.07 }); tone(587, { type: "triangle", dur: 0.2, gain: 0.06, delay: 0.09 }); },
  denied() { tone(160, { type: "square", dur: 0.14, gain: 0.06, slide: -40 }); },
  victory() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, { type: "triangle", dur: 0.34, gain: 0.1, delay: i * 0.13 })); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, { type: "triangle", dur: 0.4, gain: 0.1, delay: i * 0.17 })); },
};

export function startMusic() {
  if (musicTimer || muted) return;
  ensureCtx();
  musicTimer = setInterval(() => {
    if (muted) return;
    const note = SCALE[PATTERN[step % PATTERN.length]];
    tone(note, { type: "triangle", dur: 0.55, gain: 0.028 });
    if (step % 8 === 0) tone(note / 2, { type: "sine", dur: 1.4, gain: 0.035 });
    step++;
  }, 420);
}

export function toggleMute() {
  muted = !muted;
  if (!muted) startMusic();
  return muted;
}

export function isMuted() { return muted; }
