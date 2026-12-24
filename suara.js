// Semua suara disintesis, tanpa berkas audio.
let ctx, out, noise, mati = false;

export function mulai() {
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain(); out.gain.value = mati ? 0 : 0.6; out.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
}
export function bisu() { mati = !mati; if (out) out.gain.value = mati ? 0 : 0.6; }

function amplop(vol, at, dur) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + dur);
  g.connect(out);
  return g;
}
function desis(vol, dur, type, f0, f1, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  s.buffer = noise; f.type = type;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  s.connect(f).connect(amplop(vol, t, dur)); s.start(t); s.stop(t + dur);
}
function nada(vol, dur, type, f0, f1, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  o.connect(amplop(vol, t, dur)); o.start(t); o.stop(t + dur);
}
export const dor = () => { desis(1, 0.55, 'lowpass', 5200, 180); nada(0.9, 0.3, 'sine', 150, 38); };
export const klik = () => desis(0.3, 0.04, 'highpass', 2500, 2500);
export const kena = () => { nada(0.35, 0.14, 'square', 420, 130); desis(0.4, 0.08, 'bandpass', 900, 500); };
export const splash = () => desis(0.45, 0.5, 'bandpass', 1500, 350);
export const kepak = () => { for (let i = 0; i < 4; i++) desis(0.13, 0.07, 'bandpass', 520, 260, i * 0.12); };
export const isiUlang = (d) => { desis(0.35, 0.05, 'highpass', 1800, 1200, 0.25); desis(0.45, 0.06, 'highpass', 2600, 1500, d - 0.12); };
export const tawa = () => { for (let i = 0; i < 7; i++) nada(0.16, 0.15, 'sawtooth', 330 - i * 14, 190 - i * 8, 0.1 + i * 0.19); };
export const menang = () => [523, 659, 784, 1047].forEach((f, i) => nada(0.22, 0.35, 'triangle', f, f, i * 0.13));
export const hantam = () => { nada(0.5, 0.22, 'square', 190, 70); desis(0.4, 0.12, 'bandpass', 700, 300); };
export const umpan = () => { nada(0.3, 0.4, 'sawtooth', 220, 90); nada(0.25, 0.4, 'sawtooth', 233, 95); };
export const petir = () => { desis(0.7, 0.25, 'lowpass', 3500, 600, 0.25); desis(0.8, 1.9, 'lowpass', 420, 60, 0.35); };

// Suasana latar: loop pendek, volumenya berpindah halus antar level.
const suasana = {};
function buatLoop(detik, isi) {
  const b = ctx.createBuffer(1, ctx.sampleRate * detik, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = isi(i / ctx.sampleRate);
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = b; s.loop = true; g.gain.value = 0;
  s.connect(g).connect(out); s.start();
  return g;
}
export function ambien(jenis) {
  if (!ctx) return;
  if (!suasana.malam) {
    const kerik = (t, f, jeda, geser) => {
      const p = (t + geser) % jeda, q = p % 0.045;
      return p < 0.18 && q < 0.032 ? Math.sin(2 * Math.PI * f * t) * Math.sin((Math.PI * q) / 0.032) : 0;
    };
    suasana.malam = buatLoop(6, (t) => kerik(t, 4300, 0.75, 0) * 0.6 + kerik(t, 3700, 1.2, 0.4) * 0.4 + kerik(t, 4850, 2, 1.1) * 0.35);
    let l = 0;
    suasana.hujan = buatLoop(5, () => (l += (Math.random() * 2 - 1 - l) * 0.35));
  }
  const vol = { malam: { malam: 0.09, hujan: 0 }, hujan: { malam: 0, hujan: 0.22 } }[jenis] || { malam: 0, hujan: 0 };
  for (const k in vol) suasana[k].gain.setTargetAtTime(vol[k], ctx.currentTime, 0.6);
}
