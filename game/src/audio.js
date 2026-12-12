// WebAudio synth: every sound is generated, no assets, no network.
// A slow minor-key drone + plucked notes under combat; short blips for UI.

let ctx = null, master = null, muted = false, musicTimer = null, step = 0;
const SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25];

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
  } catch { ctx = null; }
}
export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.5; }
export const isMuted = () => muted;

function tone(freq, dur = 0.15, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur = 0.2, vol = 0.15, freq = 800) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}

export const sfx = {
  click: () => tone(660, 0.06, 'triangle', 0.12),
  card: () => { noise(0.12, 0.08, 2400); tone(520, 0.1, 'triangle', 0.1, 780); },
  attack: () => { noise(0.18, 0.2, 1200); tone(180, 0.18, 'sawtooth', 0.12, 60); },
  block: () => tone(240, 0.14, 'square', 0.08, 180),
  hurt: () => tone(140, 0.25, 'sawtooth', 0.16, 70),
  heal: () => { tone(523, 0.2, 'sine', 0.14); tone(784, 0.3, 'sine', 0.12, null, 0.1); },
  gold: () => { tone(1180, 0.08, 'square', 0.07); tone(1560, 0.14, 'square', 0.07, null, 0.07); },
  relic: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, 'triangle', 0.14, null, i * 0.09)),
  death: () => tone(320, 0.6, 'sawtooth', 0.14, 40),
  victory: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, 'triangle', 0.16, null, i * 0.13)),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.55, 'triangle', 0.15, null, i * 0.18)),
  ember: () => noise(0.3, 0.1, 600),
  turn: () => tone(440, 0.09, 'triangle', 0.1, 554),
};

export function startMusic() {
  if (!ctx || musicTimer) return;
  const tick = () => {
    if (!muted) {
      const root = SCALE[[0, 0, 3, 2][Math.floor(step / 4) % 4]];
      if (step % 4 === 0) tone(root / 2, 1.6, 'sine', 0.1);
      if (step % 2 === 0) tone(root * (step % 8 === 6 ? 1.5 : 1), 0.7, 'triangle', 0.045);
      if (step % 7 === 3) tone(SCALE[(step * 3) % SCALE.length] * 2, 0.5, 'sine', 0.03);
    }
    step++;
  };
  tick();
  musicTimer = setInterval(tick, 460);
}
