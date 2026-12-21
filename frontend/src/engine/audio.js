// Sintetizador simple con WebAudio: no necesita archivos de sonido.
let ctx = null;
let master = null;
let volume = 0.8;

export function audioUnlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
}

export function setVolume(pct) {
  volume = Math.max(0, Math.min(1, pct / 100));
  if (master) master.gain.value = volume;
}

function tone({ type = 'square', from, to = from, dur = 0.15, gain = 0.25, delay = 0 }) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise({ dur = 0.3, gain = 0.4, delay = 0, lowpass = 1200 }) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = lowpass;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

const SOUNDS = {
  pop: () => tone({ type: 'sine', from: 900, to: 300, dur: 0.08, gain: 0.4 }),
  moneda: () => { tone({ type: 'square', from: 988, dur: 0.08, gain: 0.15 }); tone({ type: 'square', from: 1319, dur: 0.25, gain: 0.15, delay: 0.08 }); },
  salto: () => tone({ type: 'square', from: 220, to: 660, dur: 0.18, gain: 0.15 }),
  laser: () => tone({ type: 'sawtooth', from: 1800, to: 120, dur: 0.22, gain: 0.15 }),
  explosion: () => { noise({ dur: 0.6, gain: 0.6, lowpass: 900 }); tone({ type: 'sine', from: 120, to: 30, dur: 0.5, gain: 0.4 }); },
  ganar: () => [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'square', from: f, dur: 0.18, gain: 0.15, delay: i * 0.12 })),
  perder: () => [392, 330, 262, 196].forEach((f, i) => tone({ type: 'triangle', from: f, dur: 0.25, gain: 0.3, delay: i * 0.18 })),
  campana: () => { tone({ type: 'sine', from: 1568, dur: 1.2, gain: 0.3 }); tone({ type: 'sine', from: 3136, dur: 0.6, gain: 0.1 }); },
  tambor: () => { tone({ type: 'sine', from: 160, to: 50, dur: 0.25, gain: 0.7 }); noise({ dur: 0.08, gain: 0.2, lowpass: 3000 }); },
  // la puerta del próximo nivel (no aparecen en el bloque "tocar sonido")
  puerta_abre: () => { tone({ type: 'sawtooth', from: 110, to: 190, dur: 0.35, gain: 0.06 }); tone({ type: 'triangle', from: 660, to: 990, dur: 0.3, gain: 0.08, delay: 0.1 }); },
  puerta_cierra: () => { tone({ type: 'sine', from: 140, to: 60, dur: 0.18, gain: 0.6 }); noise({ dur: 0.07, gain: 0.25, lowpass: 1800 }); },
  pasar: () => [660, 880, 1175].forEach((f, i) => tone({ type: 'triangle', from: f, dur: 0.14, gain: 0.14, delay: i * 0.07 })),
};

export function playSound(name) {
  audioUnlock();
  SOUNDS[name]?.();
}

export function playNote(midi, secs, type = 'triangle') {
  audioUnlock();
  const f = 440 * Math.pow(2, (midi - 69) / 12);
  tone({ type, from: f, to: f, dur: Math.max(0.05, Math.min(secs, 4)), gain: 0.3 });
}

export function speak(text) {
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(String(text).slice(0, 200));
  u.lang = 'es-ES';
  u.volume = volume;
  window.speechSynthesis.speak(u);
}

export function stopSpeech() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}
