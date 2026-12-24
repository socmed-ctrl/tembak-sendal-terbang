// Model 3D: sandal jepit, senapan, dan katak yang menertawakan.
import * as THREE from 'three';

const BLUE = 0x1f7fe0;
const STRAP = 0x1238a8;
const RED = '#e3202b';

const canvas = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
};

// Pola garis-garis pendek berselang pada alas kaki.
function treadTexture() {
  const t = canvas(256, 256, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#777'; g.lineWidth = 5;
    const rh = 32, cw = 64;
    for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) {
      g.beginPath();
      g.roundRect(c * cw + (r % 2) * 32 + 4, r * rh + 5, cw - 8, rh - 10, 9);
      g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(9, 9);
  return t;
}

function strapTexture(emblem, withText) {
  const t = canvas(1024, 192, (g, w, h) => {
    g.fillStyle = '#1238a8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#0c2878'; g.lineWidth = 3;
    for (let x = 0; x < w; x += 12) {
      g.beginPath(); g.moveTo(x, 8); g.lineTo(x, 34); g.moveTo(x, h - 34); g.lineTo(x, h - 8); g.stroke();
    }
    if (withText) {
      const s = 104;
      const e = document.createElement('canvas'); e.width = e.height = s;
      const q = e.getContext('2d');
      q.drawImage(emblem, 0, 0, s, s);
      q.globalCompositeOperation = 'source-in'; q.fillStyle = RED; q.fillRect(0, 0, s, s);
      g.drawImage(e, 205, 44);
      g.fillStyle = RED; g.font = '900 108px "Arial Black", Arial, sans-serif'; g.textBaseline = 'middle';
      g.fillText('SWALLOW', 318, h / 2 + 5, 520);
    } else {
      g.strokeStyle = '#2b57cf'; g.lineWidth = 9; g.beginPath();
      for (let x = 0; x <= w; x += 6) g.lineTo(x, h / 2 + Math.sin(x / 34) * 26);
      g.stroke();
    }
  });
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Pita tali: dari kiri ke kanan supaya tulisan tidak terbalik.
function ribbon(curve, widthAt, thick) {
  const N = 28, pos = [], uv = [], idx = [];
  const T = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = curve.getPoint(t);
    curve.getTangent(t, T);
    S.crossVectors(Z, T).normalize();
    U.crossVectors(T, S).normalize();
    const w = widthAt(t) / 2;
    for (const [a, b, v] of [[-1, 0, 0], [-0.7, 1, 0.08], [0.7, 1, 0.92], [1, 0, 1], [0, -0.4, 0.5]]) {
      pos.push(p.x + S.x * w * a + U.x * thick * b, p.y + S.y * w * a + U.y * thick * b, p.z + S.z * w * a + U.z * thick * b);
      uv.push(t, v);
    }
    if (i < N) for (let k = 0; k < 5; k++) {
      const a = i * 5 + k, b = i * 5 + ((k + 1) % 5);
      idx.push(a, a + 5, b, b, a + 5, b + 5);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function outline(m, inset = 0) {
  // Koordinat telapak: ujung jari di +y, sisi dalam di +x (m = 1) atau -x (m = -1).
  const pts = [[0, -0.5], [0.13, -0.47], [0.165, -0.34], [0.145, -0.12], [0.165, 0.1], [0.2, 0.3], [0.13, 0.46], [0.01, 0.5],
    [-0.13, 0.43], [-0.21, 0.26], [-0.2, 0.06], [-0.165, -0.14], [-0.165, -0.34], [-0.13, -0.47]];
  const k = 1 - inset;
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x * m * k, y * k, 0)), true);
  const s = c.getPoints(72).slice(0, -1).map((p) => new THREE.Vector2(p.x, p.y));
  return new THREE.Shape(s);
}

// Tanpa warna: sandal putih-biru asli. Dengan warna {alas, sisi, tali}: sandal jebakan atau Raja Sandal.
export function sandalFactory(emblem, warna) {
  const tread = treadTexture();
  const polos = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.4, side: THREE.DoubleSide });
  const mats = warna ? {
    top: new THREE.MeshStandardMaterial({ color: warna.alas, roughness: 0.75, bumpMap: tread, bumpScale: 2.5 }),
    side: polos(warna.sisi), post: polos(warna.tali), text: polos(warna.tali), wave: polos(warna.tali),
  } : {
    top: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, bumpMap: tread, bumpScale: 2.5, map: null }),
    side: new THREE.MeshStandardMaterial({ color: BLUE, roughness: 0.6 }),
    post: new THREE.MeshStandardMaterial({ color: STRAP, roughness: 0.45, side: THREE.DoubleSide }),
    text: new THREE.MeshStandardMaterial({ map: strapTexture(emblem, true), roughness: 0.45, side: THREE.DoubleSide }),
    wave: new THREE.MeshStandardMaterial({ map: strapTexture(emblem, false), roughness: 0.45, side: THREE.DoubleSide }),
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const width = (toeAtEnd) => (t) => {
    const k = toeAtEnd ? t : 1 - t;
    return 0.055 + 0.065 * Math.sin(Math.PI * Math.min(1, k * 0.95 + 0.05));
  };
  const parts = {};
  for (const m of [1, -1]) {
    const base = new THREE.ExtrudeGeometry(outline(m), { depth: 0.06, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 });
    const top = new THREE.ExtrudeGeometry(outline(m, 0.012), { depth: 0.016, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 });
    top.translate(0, 0, 0.062);
    const toe = V(0.02 * m, 0.27, 0.17);
    const left = new THREE.CubicBezierCurve3(V(-0.17, -0.14, 0.075), V(-0.2, 0.0, 0.2), V(-0.11, 0.16, 0.24), toe);
    const right = new THREE.CubicBezierCurve3(toe, V(0.11, 0.16, 0.24), V(0.2, 0.0, 0.2), V(0.17, -0.14, 0.075));
    const post = new THREE.CylinderGeometry(0.018, 0.022, 0.12, 12);
    post.rotateX(Math.PI / 2); post.translate(toe.x, toe.y + 0.005, 0.12);
    parts[m] = { base, top, left: ribbon(left, width(true), 0.018), right: ribbon(right, width(false), 0.018), post };
  }
  return function sandal(m) {
    const p = parts[m], g = new THREE.Group();
    g.add(new THREE.Mesh(p.base, mats.side), new THREE.Mesh(p.top, mats.top), new THREE.Mesh(p.post, mats.post),
      new THREE.Mesh(p.left, m > 0 ? mats.text : mats.wave), new THREE.Mesh(p.right, m > 0 ? mats.wave : mats.text));
    return g;
  };
}

// Sepasang sandal yang mengepak. Poros kepak ada di antara keduanya.
export function makePair(sandal) {
  const pair = new THREE.Group();
  const wings = [1, -1].map((side) => {
    const hinge = new THREE.Group();
    const s = sandal(-side);
    s.position.x = side * 0.27;
    s.rotation.z = -side * 0.1;
    hinge.add(s);
    pair.add(hinge);
    return { hinge, side, shoe: s };
  });
  pair.userData.flap = (a) => { for (const w of wings) w.hinge.rotation.y = -w.side * a; };
  pair.userData.wings = wings;
  return pair;
}

export function makeGun() {
  const metal = new THREE.MeshStandardMaterial({ color: 0x2b2f36, metalness: 0.9, roughness: 0.32 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x8b8f96, metalness: 0.9, roughness: 0.35 });
  const wood = new THREE.MeshStandardMaterial({
    roughness: 0.5,
    map: canvas(256, 64, (g, w, h) => {
      g.fillStyle = '#6b3d1e'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) {
        g.strokeStyle = `rgba(${i % 2 ? '35,16,5' : '150,92,50'},.28)`; g.lineWidth = 1 + Math.random() * 2;
        const y = Math.random() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + 9, 170, y - 9, w, y + 4); g.stroke();
      }
    }),
  });
  wood.map.colorSpace = THREE.SRGBColorSpace;
  const gun = new THREE.Group(), barrels = new THREE.Group();
  for (const s of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.015, 0.68, 24, 1, true), metal);
    b.material.side = THREE.DoubleSide;
    b.rotation.x = Math.PI / 2; b.position.set(s * 0.0145, 0, 0.34);
    barrels.add(b);
  }
  const rib = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.006, 0.68), metal); rib.position.set(0, 0.013, 0.34);
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.004, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffc24a, emissive: 0x8a5a00 }));
  bead.position.set(0, 0.019, 0.67);
  const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.023, 0.2, 6, 18), wood);
  fore.rotation.x = Math.PI / 2; fore.scale.set(1.15, 1, 0.8); fore.position.set(0, -0.027, 0.19);
  barrels.add(rib, bead, fore);
  const shells = [-1, 1].map((s) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.012, 18), new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.8, roughness: 0.3 }));
    m.rotation.x = Math.PI / 2; m.position.set(s * 0.0145, 0, -0.002);
    barrels.add(m);
    return m;
  });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.07, 6, 18), steel);
  body.rotation.x = Math.PI / 2; body.position.set(0, -0.012, -0.045);
  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.008, 0.045), metal); lever.position.set(0, 0.018, -0.06);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.003, 8, 20), metal);
  guard.rotation.y = Math.PI / 2; guard.position.set(0, -0.048, -0.06);
  const curve = new THREE.CatmullRomCurve3([[0, -0.012, -0.08], [0, -0.028, -0.15], [0, -0.05, -0.24], [0, -0.075, -0.4]].map((p) => new THREE.Vector3(...p)));
  const stock = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.026, 18), wood);
  gun.add(barrels, body, lever, guard, stock);

  // Senter di atas laras beserta berkas cahayanya.
  const senter = new THREE.Group();
  const tabung = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.13, 24), metal);
  const kepala = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.0135, 0.04, 24), metal);
  const lensa = new THREE.Mesh(new THREE.CircleGeometry(0.017, 24), new THREE.MeshBasicMaterial({ color: 0xfff4d6 }));
  const cincin = new THREE.Mesh(new THREE.TorusGeometry(0.0135, 0.0025, 8, 24), new THREE.MeshStandardMaterial({ color: 0xe3202b, roughness: 0.4 }));
  const dudukan = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.016, 0.06), steel);
  tabung.rotation.x = kepala.rotation.x = Math.PI / 2;
  kepala.position.z = 0.08; lensa.position.z = 0.101; cincin.position.z = -0.045; dudukan.position.y = -0.016;
  const berkas = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.004, 1, 48, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { kuat: { value: 0 } },
    vertexShader: 'varying float l; varying vec3 n, p; void main(){ l = position.z; n = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.); p = normalize(m.xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: 'uniform float kuat; varying float l; varying vec3 n, p; void main(){ float t = pow(abs(dot(normalize(n), p)), 1.5); gl_FragColor = vec4(vec3(1., .93, .76), kuat * t * pow(1. - l, 2.) * smoothstep(0., .02, l)); }',
  }));
  berkas.position.z = 0.1;
  berkas.frustumCulled = false;
  senter.add(tabung, kepala, lensa, cincin, dudukan, berkas);
  senter.position.set(0, 0.037, 0.2);
  barrels.add(senter);
  gun.userData = { barrels, shells, senter, berkas };
  return gun;
}

export function makeMahkota() {
  const emas = new THREE.MeshStandardMaterial({ color: 0xffc233, metalness: 0.7, roughness: 0.25, side: THREE.DoubleSide, emissive: 0x7a4a00, emissiveIntensity: 0.5 });
  const g = new THREE.Group();
  const pita = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.08, 32, 1, true), emas);
  pita.rotation.x = Math.PI / 2;
  g.add(pita);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const k = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.11, 4), emas);
    k.rotation.x = Math.PI / 2; k.position.set(Math.cos(a) * 0.125, Math.sin(a) * 0.125, 0.09);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 8), new THREE.MeshStandardMaterial({ color: 0xe3202b, roughness: 0.2 }));
    b.position.set(Math.cos(a) * 0.125, Math.sin(a) * 0.125, 0.15);
    g.add(k, b);
  }
  return g;
}

export function makeFrog() {
  const skin = new THREE.MeshStandardMaterial({ color: 0x4f9e2f, roughness: 0.35 });
  const belly = new THREE.MeshStandardMaterial({ color: 0xd8e6a0, roughness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x14120f, roughness: 0.1 });
  const mouth = new THREE.MeshStandardMaterial({ color: 0x8c1f2f, roughness: 0.6 });
  const ball = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), mat);
    m.position.set(x, y, z); m.scale.set(sx, sy, sz);
    return m;
  };
  const frog = new THREE.Group(), jaw = new THREE.Group(), head = new THREE.Group();
  frog.add(ball(0.42, skin, 0, 0, 0, 1.1, 0.95, 0.9), ball(0.36, belly, 0, -0.06, 0.13, 1, 0.9, 0.8));
  head.add(ball(0.36, skin, 0, 0.06, 0, 1.25, 0.6, 1));
  for (const s of [-1, 1]) head.add(ball(0.13, skin, s * 0.24, 0.26, 0.1), ball(0.1, new THREE.MeshStandardMaterial({ color: 0xf4d13a, roughness: 0.2 }), s * 0.25, 0.28, 0.16), ball(0.055, dark, s * 0.25, 0.28, 0.235, 1.4, 0.8, 0.6));
  jaw.add(ball(0.34, belly, 0, -0.04, 0.04, 1.2, 0.34, 1), ball(0.3, mouth, 0, 0.0, 0.05, 1.2, 0.3, 1));
  head.position.y = 0.42; jaw.position.y = 0.38;
  frog.add(head, jaw);
  frog.userData.laugh = (t, on) => {
    const k = on ? Math.abs(Math.sin(t * 13)) : 0;
    head.rotation.x = -0.45 * k; jaw.rotation.x = 0.2 * k; head.position.y = 0.42 + 0.06 * k;
  };
  return frog;
}
