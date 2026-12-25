// Penghitung pemain DST Studio. Yang dikirim hanya: nama game, level tertinggi, tamat atau tidak, lama main, dan jenis perangkat (HP, PC, stik HP).
// Tidak mengirim nama pemain, lokasi, atau pengenal perangkat. Kode sesi acak dan hilang saat halaman ditutup. Sumber: hitung-game/hitung.js
(() => {
  window.hitung = () => {};
  if (navigator.webdriver && !window.__ujiHitung) return; // uji otomatis tidak dihitung
  const game = document.currentScript?.dataset.game, KUNCI = 'hitungDST', RELAY = window.__ujiRelay || 'wss://pongo.tail43bc0a.ts.net:10000', LOKAL = window.__ujiLokal || 'http://localhost:3026';
  if (!game) return;
  const acak = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => (x % 36).toString(36)).join('');
  const baca = () => { try { return JSON.parse(localStorage.getItem(KUNCI)) || {}; } catch { return {}; } };
  const tulis = (o) => { try { localStorage.setItem(KUNCI, JSON.stringify(o)); } catch { /* penyimpanan dimatikan */ } };
  const lokal = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const awal = baca(), kenal = awal.kenal || {}, hari = new Date().toLocaleDateString('sv-SE');
  const r = { s: acak(12), g: game, n: 0, u: 0, b: kenal[game] ? 0 : 1, h: kenal[game] === hari ? 0 : 1, m: 0, l: 0, t: 0, d: 0, k: 0, p: matchMedia('(pointer: coarse)').matches ? 1 : 0 };
  const mulai0 = Date.now(); let tunggu = (awal.tunggu || []).slice(-9), jalan = false, ubah = true, gerak = Date.now(), gagal = 0;
  tulis({ kenal: { ...kenal, [game]: hari }, tunggu });
  const simpan = () => tulis({ ...baca(), tunggu: [...tunggu.filter((x) => x.s !== r.s), r].slice(-10) });
  const terima = (a) => { const k = new Map(a); tunggu = tunggu.filter((x) => !(k.get(x.s) >= x.n)); gagal = 0; const o = baca(); tulis({ ...o, tunggu: (o.tunggu || []).filter((x) => !(k.get(x.s) >= x.n)) }); };
  async function kirim() {
    if (jalan || (!ubah && !tunggu.length)) return; jalan = true; ubah = false; r.n++; r.u = Math.round((Date.now() - mulai0) / 1000); simpan();
    const antre = [...tunggu.filter((x) => x.s !== r.s), r].slice(-4), isi = JSON.stringify({ hitung: antre });
    try {
      if (lokal) terima((await (await fetch(LOKAL + '/hitung', { method: 'POST', body: isi, signal: AbortSignal.timeout(4000) })).json()).ok);
      else await new Promise((ok, no) => { // titipan lewat ruang pencatat di relay stik HP
        const w = new WebSocket(`${RELAY}/?role=pad&r=hitungdst${Math.floor(Math.random() * 8)}`), j = setTimeout(() => w.close(), 6000); let beres = false;
        w.onopen = () => w.send(isi); w.onmessage = (e) => { try { const o = JSON.parse(e.data); if (o.ok?.some(([s]) => s === r.s)) { terima(o.ok); beres = true; w.close(); } } catch { /* pesan lain */ } };
        w.onclose = () => { clearTimeout(j); beres ? ok() : no(new Error('relay')); };
      });
    } catch { ubah = true; gagal++; } finally { jalan = false; }
  }
  let jadwal = 0, pad = ''; const segera = () => { clearTimeout(jadwal); jadwal = setTimeout(kirim, 1500); };
  window.hitung = (apa, n) => {
    if (apa === 'level') { if (!r.m) r.m = 1; r.l = Math.max(r.l, Math.min(999, n | 0)); } else if (apa === 'tamat') r.t = 1;
    else if (apa === 'gerak') { if (n !== pad) { pad = n; gerak = Date.now(); if (!r.k && r.m) { r.k = 1; ubah = true; } } return; } else return;
    gerak = Date.now(); ubah = true; segera();
  };
  // Waktu main hanya bertambah selama halaman terlihat dan pemain masih menekan sesuatu dalam 90 detik terakhir.
  for (const e of ['pointerdown', 'pointermove', 'keydown', 'touchstart']) addEventListener(e, () => { gerak = Date.now(); }, { passive: true, capture: true });
  let detik = 0; setInterval(() => {
    if (document.hidden || !r.m || Date.now() - gerak > 90000) return;
    r.d += 5; ubah = true; if ((detik += 5) >= 30 * Math.min(8, 1 + gagal)) { detik = 0; kirim(); }
  }, 5000);
  addEventListener('pagehide', () => { if (ubah) { r.n++; simpan(); if (lokal) navigator.sendBeacon?.(LOKAL + '/hitung', JSON.stringify({ hitung: [r] })); } });
  segera();
})();
