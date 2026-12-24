import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { sandalFactory, makePair, makeGun, makeFrog, makeMahkota } from './models.js';
import { LEVEL, letak as jalur } from './level.js';
import * as sfx from './suara.js';

const $ = (id) => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const KESEMPATAN = 3; // kali mengulang di level yang sama; terisi lagi tiap naik level
const ISI_ULANG = 1.1;
const FOV = 50, ZOOM = 1.14;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const CAKRAWALA = -0.13 * ZOOM; // Letak garis air pada gambar latar.
const PITCH0 = Math.atan(-CAKRAWALA * TAN);

// ---------- Adegan ----------
let mutu = 1;
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.05, 200);
camera.position.y = 1.6;
camera.rotation.order = 'YXZ';
scene.add(camera);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;
const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(6, 7, 9);
scene.add(sun);

const loader = new THREE.TextureLoader();
// Tunggu latar pertama saja; sisanya menyusul satu per satu selagi pemain bermain.
const alamatLatar = (n) => `latar/${n}.webp`;
const berkasLatar = new Map([[LEVEL[0].latar, await loader.loadAsync(alamatLatar(LEVEL[0].latar))]]);
const latar = LEVEL.map((l) => berkasLatar.get(l.latar));
async function muatSisa() {
  for (let i = 1; i < LEVEL.length; i++) {
    const n = LEVEL[i].latar;
    for (let coba = 0; coba < 4 && !berkasLatar.has(n); coba++) {
      try { berkasLatar.set(n, await loader.loadAsync(alamatLatar(n))); renderer.initTexture(berkasLatar.get(n)); }
      catch { await new Promise((r) => setTimeout(r, 2000)); }
    }
    latar[i] = berkasLatar.get(n);
    if (state === 'main' && ronde === i && latar[i]) bg.material.uniforms.b.value = latar[i];
  }
}
const emblem = (await loader.loadAsync('emblem.png')).image;

const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, toneMapped: false,
  uniforms: { a: { value: latar[0] }, b: { value: latar[0] }, k: { value: 0 }, t: { value: 0 }, geser: { value: new THREE.Vector2() }, skala: { value: new THREE.Vector2(1, 1) },
    redup: { value: 1 }, senter: { value: 0 }, nyala: { value: 0 }, kilat: { value: 0 }, aspek: { value: 1 }, bidik: { value: new THREE.Vector2() } },
  vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy, 1., 1.); }',
  fragmentShader: `
    uniform sampler2D a, b; uniform float k, t, redup, senter, nyala, kilat, aspek; uniform vec2 geser, skala, bidik; varying vec2 v;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    void main(){
      vec2 u = .5 + .5 * v * skala + geser;
      float air = max(0., .425 - u.y);
      float dekat = air * 2.4;
      u.x += sin(u.y * 260. / (.25 + dekat) + t * 1.7) * .0011 * dekat + (n(vec2(u.x * 14., u.y * 46. - t * .5)) - .5) * .005 * dekat;
      u.y += (n(vec2(u.x * 20. + t * .25, u.y * 70. + t * .6)) - .5) * .008 * dekat;
      vec3 c = mix(texture2D(a, u).rgb, texture2D(b, u).rgb, k);
      float kabut = exp(-pow((u.y - .455) / .035, 2.)) * smoothstep(.3, .9, n(vec2(u.x * 5. - t * .05, u.y * 16. + t * .02)));
      c = mix(c, vec3(.86, .87, .95), kabut * .28 * redup);
      // Di luar cahaya senter adegan meredup; di dalamnya warna terangkat.
      float jarak = length((v - bidik) * vec2(aspek, 1.));
      float sorot = nyala * (1. - smoothstep(senter * .45, senter, jarak));
      vec3 terang = (1. - exp(-(c * 1.9 + .03))) * vec3(.92, .84, .66);
      c = mix(c * redup, terang, sorot) + c * kilat * vec3(1.1, 1.2, 1.5);
      gl_FragColor = vec4(c, 1.);
    }`,
}));
bg.frustumCulled = false;
bg.renderOrder = -1;
scene.add(bg);

const sandal = sandalFactory(emblem);
const sandalUmpan = sandalFactory(emblem, { alas: 0x26262b, sisi: 0x111114, tali: 0xff2a2a });
const sandalRaja = sandalFactory(emblem, { alas: 0xfff1c4, sisi: 0xffb01f, tali: 0xd3202b });
const gun = makeGun();
gun.scale.setScalar(1.15);
camera.add(gun);
const flash = new THREE.PointLight(0xffc070, 0, 6);
const api = new THREE.Mesh(new THREE.IcosahedronGeometry(0.045, 1), new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
flash.position.z = api.position.z = 0.75;
gun.add(flash, api);
const frog = makeFrog();
frog.position.set(-2.6, -2, -6);
frog.rotation.y = 0.35;
scene.add(frog);
// Bagian katak di bawah permukaan air tidak digambar.
renderer.localClippingEnabled = true;
const permukaan = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)];
frog.traverse((m) => { if (m.material) m.material.clippingPlanes = permukaan; });

// Senter: cahaya mengikuti bidikan. Lampu selalu ada supaya shader tidak dikompilasi ulang di tengah permainan.
const sorot = new THREE.SpotLight(0xfff0d2, 0, 0, 0.2, 0.75, 0);
scene.add(sorot, sorot.target);

const teksturLembut = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), a = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  a.addColorStop(0, 'rgba(255,255,255,1)'); a.addColorStop(0.45, 'rgba(255,255,255,.55)'); a.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = a; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
const kabut = Array.from({ length: 7 }, (_, i) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: teksturLembut, color: 0x4d6272, transparent: true, opacity: 0, depthWrite: false }));
  s.scale.set(rand(7, 10), rand(2.6, 3.8), 1);
  s.userData = { x: (i / 7) * 24 - 12, v: rand(0.3, 0.8), a: rand(0.65, 0.9) };
  s.position.set(0, 1.9 + rand(0.2, 3.2), -rand(8, 10));
  scene.add(s);
  return s;
});
const kunang = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: teksturLembut, color: 0xd9ff6a, size: 0.16, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
const titikKunang = Array.from({ length: 36 }, () => [rand(-9, 9), rand(0.3, 2.4), -rand(5, 13), rand(0, 6)]);
kunang.geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(36 * 3), 3));
kunang.frustumCulled = false;
scene.add(kunang);
const N_HUJAN = 420;
const titikHujan = Array.from({ length: N_HUJAN }, () => [rand(-4, 4), rand(0, 5), -rand(1.5, 6), rand(9, 13)]);
const hujan = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xb9cdea, transparent: true, opacity: 0.32 }));
hujan.geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N_HUJAN * 6), 3));
hujan.frustumCulled = false;
camera.add(hujan);

// Serpihan karet dan cipratan air memakai satu kumpulan partikel.
const MAX = 400;
const bits = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.3 }), MAX);
bits.frustumCulled = false;
scene.add(bits);
const parts = Array.from({ length: MAX }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0 }));
let nextPart = 0;
const tmpM = new THREE.Matrix4(), tmpC = new THREE.Color(), tmpV = new THREE.Vector3();
function burst(p, n, colors, speed, up, size) {
  for (let i = 0; i < n; i++) {
    const id = nextPart++ % MAX, q = parts[id];
    q.life = q.max = rand(0.5, 1.1); q.p.copy(p); q.r = size * rand(0.5, 1.3);
    q.v.set(rand(-1, 1), rand(-0.4, 1) + up, rand(-1, 1)).multiplyScalar(speed);
    bits.setColorAt(id, tmpC.set(colors[i % colors.length]));
  }
  bits.instanceColor.needsUpdate = true;
}
const rings = [];
const ringGeo = new THREE.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2);
function splash(p) {
  burst(p, 34, ['#ffffff', '#cfe4ff', '#9fc4f5'], 2.6, 1.3, 0.07);
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xe8f2ff, transparent: true, depthWrite: false }));
    m.position.set(p.x, 0.02, p.z);
    scene.add(m);
    rings.push({ m, t: -i * 0.18 });
  }
  sfx.splash();
}

// ---------- Keadaan game ----------
let state = 'memuat', sebelumJeda = null, ronde = 0, skor = 0, combo = 0, peluru = 2, isi = 0, waktu = 0, tunggu = 0;
let antre = 0, hasil = [], mundur = 0, kick = 0, tawa = 0, tahan = 0;
let nyawa = KESEMPATAN, skorAwal = 0, umpanSisa = 0, tungguUmpan = 0, raja = null, sisaWaktu = 0;
let kilat = 0, tungguPetir = 0, kedip = 0, nyala = 0;
let stat = { tembak: 0, kena: 0, combo: 0 };
// Lima skor terbaik tersimpan di browser ini.
let papan = [];
try { papan = JSON.parse(localStorage.getItem('papanSandal')) || []; } catch { /* data rusak: mulai kosong */ }
const rekorLama = Number(localStorage.getItem('rekorSandal'));
if (!papan.length && rekorLama > 0) papan = [{ skor: rekorLama }];
const aim = { x: 0, y: 0.1, tx: 0, ty: 0.1 };
const flying = [], falling = [];

const IKON = '<svg viewBox="0 0 40 80"><path d="M20 3C32 3 38 14 37 27C36 38 32 44 33 57C34 70 29 77 20 77C11 77 6 70 7 57C8 44 4 38 3 27C2 14 8 3 20 3Z" fill="currentColor" fill-opacity="ISI" stroke="currentColor" stroke-width="4"/><path d="M7 47C8 33 13 26 20 21C27 26 32 33 33 47" fill="none" stroke="TALI" stroke-width="6" stroke-linecap="round"/></svg>';
const angka = (n) => n.toLocaleString('id-ID');
const HATI = (isi) => `<svg viewBox="0 0 24 24"><path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-1.5A5 5 0 0 1 22 8c0 4-3 7-10 13Z" fill="${isi ? '#ff4b5c' : 'rgba(8,16,54,.6)'}" stroke="#fff" stroke-width="1.6"/></svg>`;
function hud() {
  const l = LEVEL[ronde], kena = hasil.filter((h) => h === 1).length;
  $('skor').textContent = angka(skor);
  $('combo').textContent = combo > 1 ? `Beruntun ×${combo}` : '';
  $('waktu').textContent = l.nama;
  $('ronde').textContent = `Level ${ronde + 1}`;
  $('nyawa').innerHTML = Array.from({ length: KESEMPATAN }, (_, i) => HATI(i < nyawa)).join('');
  if (l.raja) {
    $('ikon').innerHTML = `<div id="bar"><b style="width:${((raja?.nyawa ?? l.raja.nyawa) / l.raja.nyawa) * 100}%"></b></div>`;
    $('sisa').textContent = `Sisa ${Math.max(0, Math.ceil(sisaWaktu))} detik`;
  } else {
    const urut = [...hasil].sort((a, b) => b - a);
    $('ikon').innerHTML = Array.from({ length: l.total }, (_, i) =>
      `<i class="${urut[i] === 1 ? 'kena' : urut[i] === 0 ? 'lolos' : ''}${i === l.lolos - 1 ? ' batas' : ''}">${IKON.replace('ISI', urut[i] === 1 ? 1 : 0.15).replace('TALI', urut[i] === 1 ? '#1238a8' : 'currentColor')}</i>`).join('');
    $('sisa').textContent = kena >= l.lolos ? 'Target tercapai' : `${l.lolos - kena} lagi untuk lolos`;
  }
  document.querySelectorAll('#peluru b').forEach((b, i) => b.classList.toggle('kosong', i >= peluru));
  $('isi').textContent = isi > 0 ? 'Mengisi…' : '';
  kirim({ peluru, skor, isi: isi > 0, state });
}
function panel(judul, teks, aksi, qr = false) {
  $('judul').textContent = judul; $('isiPanel').textContent = teks; $('aksi').textContent = aksi;
  $('qr').style.display = qr ? '' : 'none';
  $('panel').classList.add('buka');
  tahan = 0.7;
}
const tutup = () => { for (const id of ['panel', 'akhir', 'bumper', 'gabung']) $(id).classList.remove('buka'); };

function menu() {
  tutup(); bersihkan();
  state = 'menu'; ronde = 0; hasil = []; skor = 0; combo = 0; nyawa = KESEMPATAN; peluru = 2; isi = 0; tawa = 0;
  $('spanduk').classList.remove('buka');
  $('bumper').classList.add('buka');
  tahan = 0.7;
  sfx.ambien();
  hud();
}
// Layar pindai QR sebelum level 1. Dilewati bila HP sudah tersambung, bila server pistol mati,
// dan di HP atau tablet, karena layarnya sendiri sudah bisa diketuk untuk menembak.
let pads = 0, relayMati = false;
function gabung() {
  if (pads || relayMati || matchMedia('(pointer: coarse)').matches) return mulaiBaru();
  state = 'gabung';
  $('gabung').classList.add('buka');
  tahan = 0.7;
  tulisGabung();
}
function tulisGabung() {
  $('gabungStatus').textContent = pads ? (pads > 1 ? `${pads} HP tersambung` : 'HP tersambung') : relayMati ? 'Sambungan HP sedang tidak tersedia' : ws?.readyState === 1 ? 'Menunggu HP…' : 'Menyiapkan sambungan…';
  $('gabungAksi').textContent = pads ? 'Tekan TEMBAK di HP untuk mulai' : 'Klik untuk main pakai mouse';
}
function bersihkan() {
  for (const o of [...flying, ...falling]) scene.remove(o.g);
  flying.length = falling.length = 0;
  raja = null;
}
function mulaiRonde(i) {
  const l = LEVEL[i];
  bersihkan();
  ronde = i; hasil = []; antre = l.total; peluru = 2; isi = 0; mundur = 2.6; tunggu = 0; tawa = 0; combo = 0;
  skorAwal = skor; umpanSisa = l.umpan || 0; tungguUmpan = 2; sisaWaktu = l.raja?.waktu || 0; tungguPetir = 2.5; kilat = 0; kedip = 0;
  const u = bg.material.uniforms;
  u.a.value = u.b.value; u.b.value = latar[i] || u.b.value; u.k.value = 0;
  sun.color.set(l.warna);
  $('spanduk').children[0].textContent = `Level ${i + 1}: ${l.nama}`;
  $('spanduk').children[1].textContent = l.tantangan;
  $('spanduk').classList.add('buka');
  sfx.ambien(l.ambien);
  state = 'main'; tutup(); hud();
}
function mulaiBaru() { skor = 0; nyawa = KESEMPATAN; stat = { tembak: 0, kena: 0, combo: 0 }; mulaiRonde(0); }
function akhirRonde(lulus) {
  const l = LEVEL[ronde], kena = hasil.filter((h) => h === 1).length;
  $('spanduk').classList.remove('buka');
  if (lulus && ronde === LEVEL.length - 1) return akhirGame(true);
  if (lulus) {
    state = 'lanjut';
    const n = LEVEL[ronde + 1];
    panel(`Level ${ronde + 1} lolos!`, `${kena} dari ${l.total} sandal jatuh.\nBerikutnya: ${n.nama}. ${n.tantangan}`, 'Tembak untuk lanjut');
    sfx.menang();
  } else {
    tawa = 2.5; sfx.tawa();
    if (nyawa === 0) return akhirGame(false);
    nyawa--;
    state = 'ulang';
    panel(l.raja ? 'Raja Sandal kabur!' : 'Sandalnya kabur!', `${l.raja ? `Sisa tenaganya ${raja?.nyawa ?? l.raja.nyawa}.` : `${kena} kena, butuh ${l.lolos}.`}\nUlangi level ${ronde + 1}, kesempatan ${KESEMPATAN - nyawa} dari ${KESEMPATAN}.`, 'Tembak untuk coba lagi');
  }
  hud();
}
let tamatGame = false;
function akhirGame(tamat) {
  state = 'selesai'; tamatGame = tamat;
  $('akhirAksi').textContent = tamat ? 'Tembak untuk main lagi' : 'Tembak untuk mulai dari level 1';
  const lama = papan[0]?.skor || 0, ini = { skor, level: ronde + 1 };
  if (skor > 0) papan = [...papan, ini].sort((a, b) => b.skor - a.skor).slice(0, 5);
  localStorage.setItem('papanSandal', JSON.stringify(papan));
  const rekor = skor > lama;
  $('akhirJudul').textContent = tamat ? 'Raja Sandal tumbang!' : 'Permainan selesai';
  $('akhirSkor').textContent = angka(skor);
  $('akhirBest').textContent = rekor ? 'Rekor baru!' : `Skor terbaik: ${angka(lama)}`;
  $('akhirStat').innerHTML = `Sampai level ${ronde + 1} dari ${LEVEL.length}<br>Akurasi ${stat.tembak ? Math.round((stat.kena / stat.tembak) * 100) : 0}%<br>Beruntun terpanjang ${stat.combo}`;
  $('papan').innerHTML = papan.map((p, i) => `<li class="${p === ini ? 'ini' : ''}"><span>${i + 1}</span><span>${angka(p.skor)}</span><span>${p.level ? `Level ${p.level}` : 'Versi lama'}</span></li>`).join('') || '<li style="display:block">Belum ada skor</li>';
  $('akhir').classList.add('buka');
  tahan = 1.5;
  if (tamat || rekor) sfx.menang();
  hud();
}
function jeda() {
  if (state === 'jeda') { state = sebelumJeda; tutup(); } else if (state === 'main') {
    sebelumJeda = state; state = 'jeda'; panel('Jeda', 'Bidikan HP melenceng? Tekan Tengahkan di HP.', 'Tembak untuk lanjut', true);
  }
  hud();
}

function terbangkan(jenis = 'biasa') {
  const l = LEVEL[ronde], arah = Math.random() < 0.5 ? 1 : -1;
  const g = makePair({ biasa: sandal, umpan: sandalUmpan, raja: sandalRaja }[jenis]);
  const o = { g, jenis, arah, t: 0, d: rand(11, 19), lama: l.lama * rand(0.9, 1.1), pola: l.pola[Math.floor(Math.random() * l.pola.length)],
    tinggi: rand(0.17, 0.36), ayun: rand(0.02, 0.06), fase: rand(0, 6), kepak: rand(9, 12), x0: rand(-0.7, 0.7), hanyut: 0, besar: 1 };
  if (o.pola === 'lompat') { o.lama = 2.9 * rand(0.92, 1.1); o.hanyut = clamp(rand(-0.5, 0.5), -0.85 - o.x0, 0.85 - o.x0); }
  if (jenis === 'raja') {
    Object.assign(o, { d: 14, besar: 1.7, kepak: 6, pola: 'lurus', tinggi: 0.22, lama: 6, nyawa: l.raja.nyawa, sakit: 0 });
    const m = makeMahkota(); m.position.set(0, 0.36, 0.2); g.add(m);
    raja = o;
  }
  g.scale.setScalar(2 * o.besar);
  g.position.y = -50;
  scene.add(g);
  flying.push(o);
  if (o.pola === 'lompat') { letak(o, 0, tmpV); tmpV.y = 0; splash(tmpV); } else sfx.kepak();
}
const letak = (o, t, out) => jalur(o, t, TAN * camera.aspect, out);
const biasa = () => flying.filter((o) => o.jenis === 'biasa').length;

// Raja menyeberang berulang kali, makin cepat saat tenaganya berkurang.
function putarRaja(o) {
  const k = o.nyawa / LEVEL[ronde].raja.nyawa;
  Object.assign(o, { t: 0, arah: -o.arah, lama: 2.8 + 2 * k, tinggi: rand(0.14, 0.3), fase: rand(0, 6), pola: k > 0.7 ? 'lurus' : Math.random() < 0.5 ? 'zigzag' : 'angin' });
}

const kuatHadap = new THREE.Quaternion();
const fwd = new THREE.Vector3(), nrm = new THREE.Vector3(), sisi = new THREE.Vector3(), depan = new THREE.Vector3();
function gerak(dt) {
  for (let i = flying.length - 1; i >= 0; i--) {
    const o = flying[i];
    o.t += dt;
    letak(o, o.t, o.g.position);
    letak(o, o.t + 0.05, depan);
    fwd.subVectors(depan, o.g.position).normalize();
    // Alas menghadap penonton supaya tali dan tulisan terlihat.
    nrm.copy(camera.position).sub(o.g.position).normalize().multiplyScalar(0.85); nrm.y += 0.5;
    nrm.addScaledVector(fwd, -nrm.dot(fwd)).normalize();
    sisi.crossVectors(fwd, nrm);
    kuatHadap.setFromRotationMatrix(tmpM.makeBasis(sisi, fwd, nrm));
    o.baru ? o.g.quaternion.slerp(kuatHadap, 1 - Math.exp(-dt * 14)) : o.g.quaternion.copy(kuatHadap);
    o.baru = true;
    if (o.sakit > 0) { o.sakit -= dt; o.g.position.x += Math.sin(waktu * 70) * 0.12; }
    o.g.userData.flap(0.15 + Math.sin(o.t * o.kepak + o.fase) * 0.62);
    if (o.t >= o.lama) {
      if (o === raja) { putarRaja(o); continue; }
      if (o.pola === 'lompat') { tmpV.copy(o.g.position).setY(0); splash(tmpV); }
      scene.remove(o.g); flying.splice(i, 1);
      if (o.jenis === 'umpan') continue;
      const l = LEVEL[ronde];
      if (!l.raja) { hasil.push(0); tertawa(); }
      else if (raja?.nyawa > 0) raja.nyawa = Math.min(l.raja.nyawa, raja.nyawa + 1);
      combo = 0; hud();
    }
  }
  for (let i = falling.length - 1; i >= 0; i--) {
    const o = falling[i];
    o.v.y -= 9 * dt;
    o.g.position.addScaledVector(o.v, dt);
    o.g.rotation.x += o.w.x * dt; o.g.rotation.y += o.w.y * dt; o.g.rotation.z += o.w.z * dt;
    if (o.g.position.y < 0) { splash(o.g.position); scene.remove(o.g); falling.splice(i, 1); }
  }
}
function tertawa() { if (tawa <= 0) { tawa = 1.9; sfx.tawa(); } }

function jatuhkan(o) {
  o.g.updateMatrixWorld(true);
  for (const w of o.g.userData.wings) {
    const s = w.shoe;
    scene.attach(s);
    falling.push({ g: s, v: new THREE.Vector3(w.side * rand(0.8, 2) + o.arah * 1.5, rand(1.5, 3.5), rand(-0.5, 0.5)), w: new THREE.Vector3(rand(-9, 9), rand(-9, 9), rand(-9, 9)) });
  }
  scene.remove(o.g);
  burst(o.g.position, o === raja ? 120 : 22, o.jenis === 'biasa' ? ['#ffffff', '#1f7fe0', '#1238a8', '#e3202b'] : ['#ffc233', '#e3202b', '#26262b'], o === raja ? 6 : 3.2, 0.2, 0.05 * o.besar);
}

function tulisPoin(teks, kecil, buruk) {
  const el = document.createElement('div');
  el.className = buruk ? 'poin buruk' : 'poin';
  el.style.left = `${(tmpV.x + 1) * 50}%`; el.style.top = `${(1 - tmpV.y) * 50}%`;
  el.innerHTML = `${teks}<small>${kecil}</small>`;
  document.body.append(el);
  setTimeout(() => el.remove(), 1100);
}
function tembak() {
  sfx.mulai();
  if (state !== 'main') {
    if (tahan > 0) return;
    if (state === 'menu') gabung();
    else if (state === 'gabung') mulaiBaru();
    else if (state === 'selesai') tamatGame ? menu() : mulaiBaru();
    else if (state === 'lanjut') { nyawa = KESEMPATAN; mulaiRonde(ronde + 1); }
    else if (state === 'ulang') { skor = skorAwal; mulaiRonde(ronde); }
    else if (state === 'jeda') jeda();
    return;
  }
  if (isi > 0 || peluru === 0) { sfx.klik(); return; }
  peluru--; kick = 1; sfx.dor(); stat.tembak++;
  if (peluru === 0) { isi = ISI_ULANG; sfx.isiUlang(ISI_ULANG); }
  const l = LEVEL[ronde];
  let kena = 0, salah = false;
  for (let i = flying.length - 1; i >= 0; i--) {
    const o = flying[i];
    tmpV.copy(o.g.position).project(camera);
    const jarak = Math.hypot((tmpV.x - aim.x) * camera.aspect, tmpV.y - aim.y);
    if (jarak > ((o === raja ? 0.7 : 0.95) * o.besar) / (o.d * TAN) + l.bantu) continue;
    if (o.jenis === 'umpan') {
      salah = true;
      flying.splice(i, 1);
      skor = Math.max(0, skor - 500);
      tulisPoin('-500', 'Jebakan!', true);
      sfx.umpan(); jatuhkan(o);
      continue;
    }
    kena++; combo++;
    const m = Math.round(o.d * 1.6), kali = Math.min(combo, 5);
    const poin = Math.round(((50 + m * 5) * (1 + ronde * 0.1) * kali) / 5) * 5;
    skor += poin;
    tulisPoin(`+${angka(poin)}`, `${m} m ×${kali}`);
    if (o === raja && --o.nyawa > 0) {
      o.sakit = 0.25; sfx.hantam();
      burst(o.g.position, 16, ['#ffc233', '#fff1c4', '#d3202b'], 3.5, 0.2, 0.07);
      continue;
    }
    flying.splice(i, 1);
    if (o === raja) { skor += 5000; tulisPoin('+5.000', 'Raja tumbang'); sfx.petir(); }
    else if (!l.raja) hasil.push(1);
    jatuhkan(o);
  }
  if (kena) { stat.kena++; stat.combo = Math.max(stat.combo, combo); sfx.kena(); kirim({ kena: 1 }); }
  if (salah || !kena) { combo = 0; if (salah || peluru === 0) tertawa(); }
  hud();
}

// ---------- Cuaca dan cahaya ----------
function suasana(dt) {
  const l = LEVEL[ronde], u = bg.material.uniforms, halus = 1 - Math.exp(-dt * 3), main = state === 'main';
  if (l.petir && main && (tungguPetir -= dt) <= 0) { kilat = 1; tungguPetir = rand(3.5, 6); sfx.petir(); }
  kilat = Math.max(0, kilat - dt * 1.3);
  if (l.kedip && main && kedip <= -rand(5, 9)) kedip = 0.35;
  kedip -= dt;
  const target = l.senter ? (kedip > 0 ? 0.25 : 1) : 0;
  nyala += (target - nyala) * (1 - Math.exp(-dt * 20));
  const kil = kilat * kilat;

  u.redup.value += (l.redup - u.redup.value) * halus;
  u.senter.value += ((l.senter || 0.42) - u.senter.value) * halus;
  u.nyala.value = nyala; u.kilat.value = kil * 0.9; u.aspek.value = camera.aspect;
  u.bidik.value.set(aim.x, aim.y);
  sun.intensity += (l.kuat - sun.intensity) * halus;
  scene.environmentIntensity = l.env + kil * 0.7;

  // Titik sorot = arah bidikan pada jarak 14.
  tmpV.set(aim.x, aim.y, 0.5).unproject(camera).sub(camera.position).normalize();
  sorot.position.copy(camera.position);
  sorot.target.position.copy(camera.position).addScaledVector(tmpV, 14);
  sorot.target.updateMatrixWorld();
  sorot.angle = Math.atan(u.senter.value * TAN * 1.05);
  sorot.intensity = nyala * 5;
  const { berkas, senter } = gun.userData;
  senter.visible = l.senter > 0;
  berkas.scale.set(u.senter.value * TAN * 12, u.senter.value * TAN * 12, 12);
  berkas.material.uniforms.kuat.value = isi > 0 ? 0 : nyala * 0.3;

  for (const s of kabut) {
    const q = s.userData;
    q.x += q.v * dt; if (q.x > 12) q.x -= 24;
    s.position.x = q.x;
    s.material.opacity += ((l.kabut ? q.a : 0) - s.material.opacity) * halus;
    s.visible = s.material.opacity > 0.01;
  }
  kunang.visible = !!l.kunang;
  if (kunang.visible) {
    const p = kunang.geometry.attributes.position;
    titikKunang.forEach(([x, y, z, f], i) => p.setXYZ(i, x + Math.sin(waktu * 0.5 + f) * 0.7, y + Math.sin(waktu * 0.8 + f * 2) * 0.3, z));
    p.needsUpdate = true;
    kunang.material.opacity = 0.6 + Math.sin(waktu * 2.4) * 0.3;
  }
  hujan.visible = !!l.hujan;
  if (hujan.visible) {
    const p = hujan.geometry.attributes.position;
    titikHujan.forEach(([x, y, z, v], i) => {
      const yy = 2.5 - ((y + waktu * v) % 5), xx = x + yy * 0.18;
      p.setXYZ(i * 2, xx, yy, z); p.setXYZ(i * 2 + 1, xx + 0.03, yy + 0.17, z);
    });
    p.needsUpdate = true;
  }
}

// ---------- Satu langkah ----------
function langkah(dt) {
  waktu += dt;
  tahan -= dt;
  const u = bg.material.uniforms;
  u.t.value = waktu;
  u.k.value = Math.min(1, u.k.value + dt / 1.2);
  const ikut = 1 - Math.exp(-dt * 40);
  aim.x += (aim.tx - aim.x) * ikut; aim.y += (aim.ty - aim.y) * ikut;

  const yaw = aim.x * 0.045, pitch = aim.y * 0.022;
  camera.rotation.set(PITCH0 + pitch, -yaw, 0);
  u.geser.value.set(Math.tan(yaw) / (TAN * camera.aspect) / 2 * u.skala.value.x, Math.tan(pitch) / TAN / 2 * u.skala.value.y);
  camera.updateMatrixWorld();

  if (state === 'main') {
    if (isi > 0 && (isi -= dt) <= 0) { isi = 0; peluru = 2; hud(); }
    if (mundur > 0) mundur -= dt;
    else {
      const l = LEVEL[ronde];
      $('spanduk').classList.remove('buka');
      tunggu -= dt;
      if (umpanSisa > 0 && (tungguUmpan -= dt) <= 0) { terbangkan('umpan'); umpanSisa--; tungguUmpan = rand(2.5, 4); }
      if (l.raja) {
        const detik = Math.ceil(sisaWaktu);
        if (!raja) terbangkan('raja');
        if (raja.nyawa > 0) {
          sisaWaktu -= dt;
          if (tunggu <= 0 && biasa() < l.bareng) { terbangkan(); tunggu = rand(1.6, 2.8); }
          if (sisaWaktu <= 0) akhirRonde(false);
          else if (Math.ceil(sisaWaktu) !== detik) hud();
        } else if (!falling.length) akhirRonde(true);
      } else {
        if (antre > 0 && tunggu <= 0 && biasa() < l.bareng) { terbangkan(); antre--; tunggu = rand(0.5, 1.3); }
        if (antre === 0 && !biasa() && !falling.length) akhirRonde(hasil.filter((h) => h === 1).length >= l.lolos);
      }
    }
  }
  if (state !== 'jeda') gerak(dt);
  suasana(dt);

  // Senapan mengikuti bidikan, tersentak saat menembak, terbuka saat mengisi.
  kick = Math.max(0, kick - dt * 5);
  const buka = isi > 0 ? Math.sin(Math.PI * clamp(1 - isi / ISI_ULANG, 0, 1)) : 0;
  gun.position.set(0.16 + aim.x * 0.07, -0.2 - buka * 0.03 + kick * 0.012, -0.42 + kick * 0.07);
  tmpV.set(aim.x * TAN * camera.aspect * 14, aim.y * TAN * 14 + kick * 1.1 + buka * 1.5, -14).sub(gun.position).normalize();
  // Laras sepanjang +z lokal, sisi atas senapan tetap di atas.
  sisi.set(0, 1, 0).cross(tmpV).normalize();
  nrm.crossVectors(tmpV, sisi);
  gun.quaternion.setFromRotationMatrix(tmpM.makeBasis(sisi, nrm, tmpV));
  gun.rotateZ(buka * 0.35);
  gun.userData.barrels.rotation.x = buka * 0.42;
  flash.intensity = kick > 0.7 ? 8 : 0;
  api.visible = kick > 0.7; api.scale.setScalar(rand(0.8, 1.5));

  tawa -= dt;
  const naik = clamp(tawa * 4, 0, 1) * (tawa > 0 ? 1 : 0);
  frog.position.y += ((naik ? 0.12 : -1.3) - frog.position.y) * (1 - Math.exp(-dt * 11));
  frog.visible = frog.position.y > -1.2;
  frog.userData.laugh(waktu, tawa > 0);

  for (let i = 0; i < MAX; i++) {
    const q = parts[i];
    if (q.life > 0) { q.life -= dt; q.v.y -= 7 * dt; q.p.addScaledVector(q.v, dt); }
    const s = q.life > 0 ? q.r * Math.min(1, (q.life / q.max) * 2) : 0;
    bits.setMatrixAt(i, tmpM.makeScale(s, s, s).setPosition(q.p));
  }
  bits.instanceMatrix.needsUpdate = true;
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i]; r.t += dt;
    const k = clamp(r.t / 1.4, 0, 1);
    r.m.scale.setScalar(0.1 + k * 2.2); r.m.material.opacity = r.t < 0 ? 0 : (1 - k) * 0.7;
    if (k >= 1) { scene.remove(r.m); r.m.material.dispose(); rings.splice(i, 1); }
  }
  $('bidik').style.transform = `translate(${(aim.x + 1) * innerWidth / 2}px, ${(1 - aim.y) * innerHeight / 2}px) scale(${1 + kick * 0.35})`;
}

function ukuran() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * mutu);
  renderer.setSize(innerWidth, innerHeight, false);
  frog.position.x = -Math.min(2.6, 6 * TAN * camera.aspect * 0.58);
  // Latar selalu menutup layar tanpa gepeng.
  const r = camera.aspect / (1920 / 1088);
  bg.material.uniforms.skala.value.set(Math.min(1, r) / ZOOM, Math.min(1, 1 / r) / ZOOM);
}
addEventListener('resize', ukuran);
ukuran();

// ---------- Kontrol ----------
const arahkan = (x, y) => { aim.tx = clamp(x, -1, 1); aim.ty = clamp(y, -1, 1); };
addEventListener('pointermove', (e) => arahkan((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2));
addEventListener('pointerdown', (e) => {
  arahkan((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
  aim.x = aim.tx; aim.y = aim.ty;
  tembak();
});
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('pointerup', () => sfx.mulai()); // Safari iPhone baru mengizinkan suara saat jari diangkat
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'main') jeda(); });
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'KeyF') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  if (e.code === 'KeyP') jeda();
  if (e.code === 'KeyM') sfx.bisu();
  if (e.code === 'Space') tembak();
});

// Versi GitHub Pages meminjam server di PC untuk pistol HP; game tetap jalan tanpanya.
const RELAY = location.hostname.endsWith('.github.io') ? 'wss://pongo.tail43bc0a.ts.net:10000' : `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`;
let jedaSambung = 1000;
// Kode acak: hanya HP yang memindai QR layar ini yang bisa menembak di sini.
let ruang = sessionStorage.getItem('ruang');
if (!/^[a-z0-9]{10}$/.test(ruang || '')) {
  ruang = [...crypto.getRandomValues(new Uint8Array(10))].map((b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
  sessionStorage.setItem('ruang', ruang);
}
document.querySelectorAll('img.qr').forEach((e) => {
  e.onload = () => { e.hidden = false; };
  e.onerror = () => { e.hidden = true; }; // PC mati: tampilkan keterangannya saja
  e.src = `${RELAY.replace('ws', 'http')}/qr.svg?r=${ruang}`;
});
let ws;
const statusHp = (t) => document.querySelectorAll('.statusHp').forEach((e) => { e.textContent = t; });
function kirim(o) { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); }
function sambung() {
  ws = new WebSocket(`${RELAY}/ws?role=game&r=${ruang}`);
  ws.onopen = () => {
    jedaSambung = 1000; relayMati = false; tulisGabung();
    document.querySelectorAll('img.qr').forEach((e) => { if (!e.naturalWidth) e.src = e.src; });
  };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if ('pads' in m) {
      statusHp(m.pads ? 'Pistol HP tersambung' : 'Scan dengan HP untuk jadi pistol');
      pads = m.pads; tulisGabung();
      if (state !== 'memuat') hud();
    }
    if (m.a) arahkan(m.a[0], m.a[1]);
    if (m.f) { aim.x = aim.tx; aim.y = aim.ty; tembak(); }
    if (m.jeda) jeda();
  };
  ws.onclose = () => { pads = 0; relayMati = true; tulisGabung(); statusHp('Pistol HP belum tersedia, mencoba lagi…'); setTimeout(sambung, jedaSambung); jedaSambung = Math.min(30000, jedaSambung * 2); };
}
sambung();

// Siapkan shader dan tekstur sekarang supaya tidak tersendat saat sandal pertama muncul.
renderer.initTexture(latar[0]);
const contoh = new THREE.Group();
contoh.position.set(0, 2, -15);
contoh.add(makePair(sandal), makePair(sandalUmpan), makePair(sandalRaja), makeMahkota());
scene.add(contoh);
frog.visible = hujan.visible = kunang.visible = true;
renderer.render(scene, camera);
scene.remove(contoh);

$('petunjuk').textContent = 'F layar penuh';
$('bumper').classList.add('siap');
menu();
muatSisa();
// Bila gambar tersendat, turunkan ketajaman sedikit demi sedikit supaya gerak tetap mulus.
let lalu = performance.now(), jumlah = 0, total = 0;
function jagaMulus(ms) {
  if (ms > 120) { jumlah = total = 0; return; } // tab baru kembali aktif
  jumlah++; total += ms;
  if (jumlah < 60) return;
  if (total / jumlah > 20 && mutu > 0.6) { mutu = Math.max(0.6, mutu * 0.85); ukuran(); }
  jumlah = total = 0;
}
renderer.setAnimationLoop((now) => {
  langkah(Math.min(0.05, (now - lalu) / 1000));
  jagaMulus(now - lalu);
  lalu = now;
  renderer.render(scene, camera);
});
if (new URLSearchParams(location.search).has('debug')) {
  window.__g = { renderer, langkah, flying, falling, aim, camera, tembak, mulaiRonde, render: () => renderer.render(scene, camera), jagaMulus, mutu: () => mutu, info: () => ({ state, ronde, skor, combo, peluru, isi, hasil: [...hasil], tawa, nyawa, sisaWaktu, raja: raja?.nyawa, stat }), LEVEL, menu, mulaiBaru, akhirGame,
    layar: (o) => { const v = o.g.position.clone().project(camera); return [v.x, v.y]; } };
}
