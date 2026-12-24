// Mengubah orientasi HP menjadi titik bidik -1..1. Yang dibaca: arah ujung atas HP, jadi memutar pergelangan tidak berpengaruh.
const RAD = Math.PI / 180;
const LEBAR = 20, TINGGI = 12; // Derajat dari tengah ke tepi layar pada sensitivitas 1.
const LEBIH = 1.12;            // Lewat batas ini, titik tengah ikut bergeser.

const putar = (d) => ((d + 540) % 360) - 180;

// One Euro filter: halus saat diam, cepat saat bergerak.
function filter(minCut = 1.6, beta = 0.35) {
  let x = null, dx = 0;
  const f = (v, dt) => {
    if (x === null) return (x = v);
    const al = (c) => 1 / (1 + 1 / (2 * Math.PI * c * dt));
    dx += ((v - x) / dt - dx) * al(1);
    x += (v - x) * al(minCut + beta * Math.abs(dx));
    return x;
  };
  f.reset = () => { x = null; dx = 0; };
  return f;
}

export function buatBidikan() {
  const fx = filter(), fy = filter();
  let yaw = 0, pitch = 0, yaw0 = 0, pitch0 = 0, t0 = 0;
  const b = {
    sens: 1,
    nilai: [0, 0],
    tengahkan() { yaw0 = yaw; pitch0 = pitch; fx.reset(); fy.reset(); b.nilai = [0, 0]; },
    baca(alpha, beta, t) {
      const dt = Math.min(0.1, Math.max(0.004, (t - t0) / 1000)); t0 = t;
      const c = Math.cos(beta * RAD);
      yaw = Math.atan2(-c * Math.sin(alpha * RAD), c * Math.cos(alpha * RAD)) / RAD;
      pitch = Math.asin(Math.sin(beta * RAD)) / RAD;
      const L = LEBAR / b.sens, T = TINGGI / b.sens;
      let x = putar(yaw - yaw0) / L, y = (pitch - pitch0) / T;
      if (Math.abs(x) > LEBIH) { const s = Math.sign(x) * LEBIH; yaw0 = yaw - s * L; x = s; }
      if (Math.abs(y) > LEBIH) { const s = Math.sign(y) * LEBIH; pitch0 = pitch - s * T; y = s; }
      const jepit = (v) => Math.round(Math.max(-1, Math.min(1, v)) * 1e4) / 1e4;
      b.nilai = [jepit(fx(x, dt)), jepit(fy(y, dt))];
      return b.nilai;
    },
  };
  return b;
}
