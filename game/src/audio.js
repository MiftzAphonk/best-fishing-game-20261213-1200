// WebAudio synth: every sound is generated, no assets. M toggles mute.
let ctx = null, master = null, muted = false, ambient = null;
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
    startAmbient();
  } catch { ctx = null; }
}
export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.5; }
export const isMuted = () => muted;
function tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(master); osc.start(t0); osc.stop(t0 + dur + 0.05);
}
function noise(dur, gain = 0.15, freq = 800, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter); filter.connect(g); g.connect(master); src.start(t0);
}
function startAmbient() {
  if (!ctx || ambient) return;
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; data[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain); lfoGain.connect(g.gain);
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(); lfo.start(); ambient = src;
}
export const sfx = {
  cast() { noise(0.35, 0.12, 1400); tone(660, 0.3, 'sine', 0.05, 220); },
  splash(big = false) { noise(big ? 0.5 : 0.28, big ? 0.3 : 0.16, 650); tone(180, 0.25, 'sine', 0.1, 70); },
  nibble() { tone(880, 0.09, 'sine', 0.1, 660); },
  bite() { tone(1180, 0.16, 'triangle', 0.22, 760); noise(0.2, 0.14, 900); },
  hook(perfect) { tone(perfect ? 1560 : 980, 0.22, 'triangle', 0.24, perfect ? 2100 : 1300); if (perfect) tone(2340, 0.3, 'sine', 0.14, null, 0.08); },
  reelClick() { noise(0.03, 0.05, 2600); },
  fray() { noise(0.12, 0.1, 3200); tone(240, 0.15, 'sawtooth', 0.05, 180); },
  snap() { noise(0.3, 0.3, 2000); tone(1400, 0.4, 'sawtooth', 0.12, 120); },
  escape() { tone(520, 0.5, 'sine', 0.14, 180); noise(0.4, 0.12, 500, 0.05); },
  catchJingle(rarity = 0) {
    const base = 523 * Math.pow(1.12, rarity);
    [0, 4, 7, 12].forEach((semi, i) => tone(base * Math.pow(2, semi / 12), 0.34, 'triangle', 0.18, null, i * 0.09));
    if (rarity >= 3) [16, 19, 24].forEach((semi, i) => tone(base * Math.pow(2, semi / 12), 0.5, 'sine', 0.14, null, 0.36 + i * 0.1));
  },
  coin() { tone(1560, 0.12, 'square', 0.06); tone(2090, 0.22, 'square', 0.06, null, 0.07); },
  ui() { tone(740, 0.07, 'sine', 0.08, 880); },
  quest() { [660, 880, 1320].forEach((f, i) => tone(f, 0.25, 'triangle', 0.14, null, i * 0.08)); },
  bank() { tone(1040, 0.1, 'sine', 0.05, 1560); },
};
