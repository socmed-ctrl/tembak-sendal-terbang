// Sepuluh level: suasana, tantangan, dan jalur terbang.
//   lama    detik untuk menyeberang layar        bareng  jumlah sandal sekaligus
//   bantu   kelonggaran bidikan                  redup   terang adegan di luar cahaya senter (1 = siang)
//   senter  jari-jari cahaya, satuan setengah tinggi layar (0 = mati)
export const LEVEL = [
  { nama: 'Fajar', latar: 'fajar_27', total: 8, lolos: 5, lama: 7.0, bareng: 1, bantu: 0.05, pola: ['lurus'], warna: 0xffd2a8, kuat: 2.2, env: 0.55, redup: 1, senter: 0, tantangan: 'Pemanasan. Satu sandal terbang pelan.' },
  { nama: 'Pagi', latar: 'pagi_27', total: 9, lolos: 6, lama: 6.0, bareng: 2, bantu: 0.05, pola: ['lurus'], warna: 0xfff3dc, kuat: 3.0, env: 0.55, redup: 1, senter: 0, tantangan: 'Dua sandal terbang bersamaan.' },
  { nama: 'Senja', latar: 'senja_27', total: 10, lolos: 7, lama: 5.0, bareng: 2, bantu: 0.045, pola: ['lurus'], warna: 0xffa873, kuat: 2.0, env: 0.5, redup: 1, senter: 0, tantangan: 'Sandal terbang lebih cepat.' },
  { nama: 'Magrib', latar: 'magrib', total: 10, lolos: 7, lama: 5.4, bareng: 2, bantu: 0.045, pola: ['zigzag'], warna: 0x9db4ff, kuat: 1.0, env: 0.3, redup: 0.8, senter: 0.42, ambien: 'malam', kunang: true, tantangan: 'Senter menyala. Sandal terbang zigzag.' },
  { nama: 'Bulan purnama', latar: 'malam', total: 10, lolos: 7, lama: 3.3, bareng: 2, bantu: 0.045, pola: ['lompat'], warna: 0x9db4ff, kuat: 0.8, env: 0.22, redup: 0.62, senter: 0.4, ambien: 'malam', kunang: true, tantangan: 'Sandal melompat dari dalam air. Ikuti cipratannya.' },
  { nama: 'Kabut malam', latar: 'kabut', total: 11, lolos: 7, lama: 5.0, bareng: 2, bantu: 0.045, pola: ['lurus', 'zigzag'], warna: 0xa9c4d8, kuat: 0.7, env: 0.2, redup: 0.55, senter: 0.38, ambien: 'malam', kabut: true, tantangan: 'Kabut menutupi sandal. Tebak arah keluarnya.' },
  { nama: 'Hujan angin', latar: 'badai', total: 11, lolos: 8, lama: 4.4, bareng: 2, bantu: 0.04, pola: ['angin'], warna: 0x8fa6c8, kuat: 0.6, env: 0.17, redup: 0.55, senter: 0.36, ambien: 'hujan', hujan: true, tantangan: 'Angin membuat sandal tertahan, lalu melesat.' },
  { nama: 'Badai petir', latar: 'badai', total: 12, lolos: 8, lama: 5.3, bareng: 3, bantu: 0.04, pola: ['lurus', 'zigzag'], warna: 0x8fa6c8, kuat: 0.3, env: 0.09, redup: 0.26, senter: 0.34, ambien: 'hujan', hujan: true, petir: true, tantangan: 'Tiga sandal, nyaris gelap. Petir menunjukkan posisinya.' },
  { nama: 'Sandal jebakan', latar: 'tengah', total: 12, lolos: 8, lama: 4.6, bareng: 3, bantu: 0.038, pola: ['lurus', 'lompat', 'angin'], warna: 0x8b96d8, kuat: 0.35, env: 0.1, redup: 0.45, senter: 0.33, ambien: 'malam', kunang: true, umpan: 6, tantangan: 'Jangan tembak sandal hitam bertali merah.' },
  { nama: 'Raja Sandal', latar: 'tengah', total: 0, lolos: 0, lama: 4.3, bareng: 2, bantu: 0.036, pola: ['zigzag', 'angin', 'lompat'], warna: 0x8b96d8, kuat: 0.25, env: 0.08, redup: 0.3, senter: 0.32, ambien: 'malam', kedip: true, raja: { nyawa: 12, waktu: 60 }, tantangan: 'Tumbangkan Raja dalam 60 detik. Sandal yang lolos memulihkan tenaganya.' },
];

const segitiga = (x) => 1 - 4 * Math.abs(((x % 1) + 1) % 1 - 0.5);

// Titik sandal o pada detik t. lebar = setengah lebar layar pada jarak 1.
export function letak(o, t, lebar, out) {
  const s = t / o.lama;
  if (o.pola === 'lompat') return out.set((o.x0 + o.hanyut * s) * o.d * lebar, -0.4 + (2 + o.d * o.tinggi) * 4 * s * (1 - s), -o.d);
  let maju = s;
  let y = Math.sin(t * 2.2 + o.fase) * o.ayun;
  if (o.pola === 'zigzag') y = segitiga(t * 0.85 + o.fase) * 0.075;
  if (o.pola === 'angin') { maju = s + 0.066 * Math.sin(s * Math.PI * 4 + o.fase); y += Math.sin(s * Math.PI * 4 + o.fase) * 0.05; }
  const naik = 1 - Math.pow(1 - Math.min(1, Math.max(0, s / 0.4)), 2);
  return out.set((maju * 2.6 - 1.3) * o.arah * o.d * lebar, 1.6 + o.d * (0.02 + (o.tinggi - 0.02) * naik + y), -o.d);
}
