// 3D model maskota: kreslený český lev Václav podle Adamovy předlohy (oranžová kulatá hříva, žlutá tvář s dlouhým
// čumákem, růžový nos, bílá brada, koruna, dva ocasy s oranžovými střapci) a jeho 10 podob podle úrovně hráče.
// Celý se skládá z jednoduchých těles (koule, kapsle, rotační plochy) s tmavým obrysem, ať vypadá jako kresba.
// Souřadnice: nohy na y = 0, lev hledí do +z, jeho levá ruka (na obrázku vpravo) je na +x. Poloměr hřívy = 1.
// Živý pohyb a scénu dělá src/lib/maskot.ts.
import * as THREE from 'three';

type V3 = [number, number, number];
const v = (p: V3) => new THREE.Vector3(...p);

// ---------- textury ----------
function platno(w: number, h: number, kresli: (c: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  kresli(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
// hříva: oranžová s tmavšími tahy štětce; koule je natočená pólem dopředu, svislé tahy jsou paprsky od obličeje
function texturaHrivy() {
  return platno(1024, 512, (c) => {
    c.fillStyle = '#F2902A'; c.fillRect(0, 0, 1024, 512);
    let s = 3;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 520; i++) {
      const x = r() * 1024, y0 = r() * 140, d = 120 + r() * 360;
      c.strokeStyle = r() < 0.75 ? `rgba(196,82,16,${0.35 + r() * 0.35})` : `rgba(255,190,110,${0.35 + r() * 0.3})`;
      c.lineWidth = 1.5 + r() * 2.5;
      c.beginPath(); c.moveTo(x, y0); c.bezierCurveTo(x + (r() - 0.5) * 30, y0 + d * 0.4, x + (r() - 0.5) * 40, y0 + d * 0.7, x + (r() - 0.5) * 30, y0 + d); c.stroke();
    }
  });
}
function pruhy(a: string, b: string, n: number, svisle = false) {
  return platno(256, 256, (c) => {
    c.fillStyle = a; c.fillRect(0, 0, 256, 256);
    c.fillStyle = b;
    for (let i = 0; i < n; i++) svisle ? c.fillRect((i * 256) / n, 0, 128 / n, 256) : c.fillRect(0, (i * 256) / n, 256, 128 / n);
  });
}
function pletenina(a: string, b: string) {
  return platno(256, 256, (c) => {
    c.fillStyle = a; c.fillRect(0, 0, 256, 256);
    c.fillStyle = b;
    for (let i = 0; i < 6; i++) c.fillRect(0, i * 44 + 10, 256, 12);
    c.fillStyle = 'rgba(0,0,0,0.12)';
    for (let y = 0; y < 256; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < 256; x += 8) c.fillRect(x, y, 3, 5);
  });
}
function vzorek(podklad: string, kresli: (c: CanvasRenderingContext2D) => void) {
  return platno(256, 256, (c) => { c.fillStyle = podklad; c.fillRect(0, 0, 256, 256); kresli(c); });
}
const kosticky = () => vzorek('#3F5C9E', (c) => {
  c.fillStyle = '#C9D6F0';
  for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 ? 16 : 0; x < 256; x += 32) { c.beginPath(); c.moveTo(x, y - 7); c.lineTo(x + 6, y); c.lineTo(x, y + 7); c.lineTo(x - 6, y); c.fill(); }
  c.fillStyle = '#D9534F';
  for (let y = 16; y < 256; y += 32) for (let x = (y / 32) % 2 ? 0 : 16; x < 256; x += 32) c.fillRect(x - 2, y - 2, 4, 4);
});
const hvezdy = (podklad: string) => vzorek(podklad, (c) => {
  c.fillStyle = '#F2C14E';
  for (let y = 20; y < 256; y += 64) for (let x = (y / 64) % 2 ? 52 : 20; x < 256; x += 64) {
    c.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 5 : 13, a = (i / 10) * Math.PI * 2 - Math.PI / 2; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    c.fill();
  }
});
const hermelin = () => vzorek('#FBF7EE', (c) => {
  c.fillStyle = '#1E1E1E';
  for (let y = 16; y < 256; y += 42) for (let x = (y / 42) % 2 ? 36 : 10; x < 256; x += 52) { c.beginPath(); c.moveTo(x, y - 9); c.lineTo(x + 4, y + 6); c.lineTo(x - 4, y + 6); c.fill(); }
});
const vlajka = () => platno(300, 200, (c) => {
  c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, 300, 100);
  c.fillStyle = '#D7141A'; c.fillRect(0, 100, 300, 100);
  c.fillStyle = '#11457E'; c.beginPath(); c.moveTo(0, 0); c.lineTo(150, 100); c.lineTo(0, 200); c.fill();
});
const srdicko = () => platno(128, 128, (c) => {
  c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, 128, 128);
  c.fillStyle = '#F07A8A'; c.beginPath(); c.moveTo(64, 96); c.bezierCurveTo(10, 60, 30, 20, 64, 44); c.bezierCurveTo(98, 20, 118, 60, 64, 96); c.fill();
});

// ---------- materiály ----------
export function materialy() {
  const m = (barva: number | string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: barva, roughness: 0.62, metalness: 0, ...o });
  const tex = (t: THREE.Texture, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.78, ...o });
  const obrys = new THREE.ShaderMaterial({
    uniforms: { tl: { value: 0.022 }, barva: { value: new THREE.Color(0x2a1a10) } },
    vertexShader: 'uniform float tl; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); p.xyz += n * tl; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform vec3 barva; void main(){ gl_FragColor = vec4(barva, 1.0); }',
    side: THREE.BackSide,
  });
  return {
    obrys,
    srst: m(0xf6c235, { roughness: 0.7 }),
    hriva: tex(texturaHrivy(), { roughness: 0.85 }),
    hrivaTmava: m(0xe0741c, { roughness: 0.85 }),
    bila: m(0xfbf8f1, { roughness: 0.7 }),
    nos: m(0xee8f98, { roughness: 0.35 }),
    tlama: m(0x8e2a2c, { roughness: 0.6 }),
    jazyk: m(0xe8606a, { roughness: 0.45 }),
    oko: m(0xffffff, { roughness: 0.2 }),
    cerna: m(0x1c1612, { roughness: 0.3 }),
    zlato: m(0xf0b638, { metalness: 0.85, roughness: 0.3 }),
    rubin: m(0xd0263a, { roughness: 0.15 }),
    safir: m(0x2a5bc0, { roughness: 0.15 }),
    usiVnitrek: m(0xf3a05a),
    // oblečení a věci
    plena: m(0xf5f5f2, { roughness: 0.85 }), bryndak: tex(srdicko()), chrastitko: m(0xf18aa0, { roughness: 0.35 }), modra: m(0x6fa8dc, { roughness: 0.4 }),
    triko: tex(pruhy('#FFFFFF', '#D8433B', 7)), laclace: m(0x4d7cb8, { roughness: 0.85 }), knoflik: m(0xf2c14e, { metalness: 0.6, roughness: 0.35 }),
    kosileModra: m(0xbfd8ee, { roughness: 0.8 }), vestaPruhy: tex(pletenina('#8B6A4A', '#C9A57E')), kalhotySede: m(0x7b7b80, { roughness: 0.85 }), botyHnede: m(0x6b4a2e, { roughness: 0.55 }), batoh: m(0x8a5c34, { roughness: 0.75 }), tuzka: m(0xf2c230), guma: m(0xf08aa0),
    trikoBile: m(0xffffff, { roughness: 0.85 }), bunda: m(0xa47a55, { roughness: 0.8 }), dziny: m(0x4d6ea0, { roughness: 0.85 }), tenisky: m(0xd9423b, { roughness: 0.5 }), podrazka: m(0xffffff, { roughness: 0.6 }), sluchatka: m(0x3a3a3e, { roughness: 0.35 }), vlajka: tex(vlajka(), { side: THREE.DoubleSide, roughness: 0.7 }), tyc: m(0x6b4a2e),
    vestaSvetr: tex(pletenina('#B39573', '#9C7E5D')), kalhotyTmave: m(0x545b6b, { roughness: 0.85 }), brasna: m(0x7a5231, { roughness: 0.6 }), knihaCervena: m(0xc8403b), knihaModra: m(0x3d6db3), knihaZelena: m(0x4f9a5c), papir: m(0xfbf8f0, { roughness: 0.9 }),
    sle: m(0x5a4535, { roughness: 0.6 }), motylek: m(0xd3383a, { roughness: 0.5 }), deska: m(0x9a6a3c, { roughness: 0.6 }), tablet: m(0x3b4048, { roughness: 0.3 }), displej: m(0x7fb3e0, { roughness: 0.15 }),
    kosileSvetle: m(0x9ccbe8, { roughness: 0.8 }), vestaVzor: tex(kosticky()), botyCerne: m(0x24201e, { roughness: 0.35 }),
    uniforma: m(0x1f2a4a, { roughness: 0.7 }), suma: m(0xc8302e, { roughness: 0.6 }),
    tunika: tex(hvezdy('#B8282B')), plast: m(0xa51f24, { roughness: 0.7, side: THREE.DoubleSide }), hermelin: tex(hermelin(), { roughness: 0.9 }), opasek: m(0x5a3a22, { roughness: 0.5 }), samet: m(0xb3202a, { roughness: 0.8 }), pecet: m(0xc0272d, { roughness: 0.4 }),
  };
}
export type Materialy = ReturnType<typeof materialy>;

// ---------- tělesa ----------
const KOULE = new THREE.SphereGeometry(1, 40, 28);
const KOULE_MALA = new THREE.SphereGeometry(1, 16, 12);
function obrysuj(mesh: THREE.Mesh, M: Materialy) {
  const o = new THREE.Mesh(mesh.geometry, M.obrys);
  o.raycast = () => {};
  mesh.add(o);
  return mesh;
}
function teleso(g: THREE.BufferGeometry, mat: THREE.Material, M: Materialy, obrys = true) {
  const x = new THREE.Mesh(g, mat);
  return obrys ? obrysuj(x, M) : x;
}
/** Elipsoid se středem c a poloosami r, volitelně natočený (Euler v radiánech). */
function elipsoid(M: Materialy, mat: THREE.Material, c: V3, r: V3, rot: V3 = [0, 0, 0], obrys = true, mala = false) {
  const x = teleso(mala ? KOULE_MALA : KOULE, mat, M, obrys);
  x.position.set(...c); x.scale.set(...r); x.rotation.set(...rot);
  return x;
}
/** Kapsle mezi body a a b o poloměru r. */
function kapsle(M: Materialy, mat: THREE.Material, a: V3, b: V3, r: number, obrys = true) {
  const A = v(a), B = v(b), d = B.clone().sub(A);
  const x = teleso(new THREE.CapsuleGeometry(r, Math.max(0.001, d.length()), 6, 18), mat, M, obrys);
  x.position.copy(A).add(B).multiplyScalar(0.5);
  x.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return x;
}
/** Rotační plocha (profil [poloměr, výška]) zploštělá do hloubky koeficientem z. */
function rotacni(M: Materialy, mat: THREE.Material, profil: [number, number][], z = 0.72, obrys = true, phi: [number, number] = [0, Math.PI * 2]) {
  // profil musí jít zdola nahoru, jinak by plocha byla naruby
  const body = profil[0][1] > profil[profil.length - 1][1] ? [...profil].reverse() : profil;
  const g = new THREE.LatheGeometry(body.map(([r, y]) => new THREE.Vector2(r, y)), 48, phi[0], phi[1]);
  g.scale(1, 1, z);
  g.computeVertexNormals();
  return teleso(g, mat, M, obrys);
}
function trubka(M: Materialy, mat: THREE.Material, body: V3[], r: number, obrys = true) {
  return teleso(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(body.map(v)), 48, r, 12, false), mat, M, obrys);
}
function kvadr(M: Materialy, mat: THREE.Material, c: V3, s: V3, rot: V3 = [0, 0, 0], obrys = true) {
  const g = new THREE.BoxGeometry(...s, 2, 2, 2);
  const x = teleso(g, mat, M, obrys);
  x.position.set(...c); x.rotation.set(...rot);
  return x;
}

// ---------- hlava ----------
export type Hlava = { skupina: THREE.Group; oci: THREE.Group[]; usi: THREE.Group[]; koruna: THREE.Group };
/** Hlava s hřívou; počátek je střed hřívy. Typ koruny: 1 obyčejná, 2 s drahokamy, 3 královská uzavřená. */
function hlava(M: Materialy, koruna: 1 | 2 | 3, usmev: 'otevreny' | 'zavreny'): Hlava {
  const g = new THREE.Group();
  // hříva: zploštělá koule, pól dopředu, okraj trochu rozčepýřený
  const hg = new THREE.SphereGeometry(1, 96, 48);
  hg.rotateX(Math.PI / 2);
  const p = hg.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x);
    const okraj = 1 - Math.abs(z);
    const k = 1 + okraj * (0.035 * Math.sin(a * 23) + 0.025 * Math.sin(a * 41 + 1.3));
    p.setXYZ(i, x * k, y * k, z);
  }
  hg.computeVertexNormals();
  const hriva = teleso(hg, M.hriva, M);
  hriva.scale.set(1, 1, 0.5); hriva.position.set(0, 0, -0.2);
  g.add(hriva);
  // uši na horním okraji hřívy
  const usi: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const u = new THREE.Group();
    u.position.set(0.6 * s, 0.78, 0.05);
    u.add(elipsoid(M, M.srst, [0, 0, 0], [0.17, 0.17, 0.09]));
    u.add(elipsoid(M, M.usiVnitrek, [0, -0.01, 0.06], [0.1, 0.1, 0.04], [0, 0, 0], false));
    g.add(u); usi.push(u);
  }
  // tvář
  g.add(elipsoid(M, M.srst, [0, -0.12, 0.28], [0.5, 0.58, 0.42]));
  for (const s of [-1, 1]) g.add(elipsoid(M, M.srst, [0.36 * s, -0.22, 0.48], [0.2, 0.19, 0.17]));
  // dlouhý čumák a nos
  g.add(kapsle(M, M.srst, [0, 0.12, 0.52], [0, -0.22, 1.02], 0.21));
  g.add(elipsoid(M, M.bila, [0, -0.36, 0.95], [0.29, 0.16, 0.23], [0.25, 0, 0]));
  g.add(elipsoid(M, M.nos, [0, -0.1, 1.2], [0.16, 0.1, 0.1], [-0.5, 0, 0]));
  // tlama a brada
  if (usmev === 'otevreny') {
    g.add(elipsoid(M, M.tlama, [0, -0.53, 0.82], [0.3, 0.15, 0.2], [0.2, 0, 0]));
    g.add(elipsoid(M, M.jazyk, [0, -0.6, 0.86], [0.17, 0.07, 0.15], [0.2, 0, 0], false));
    g.add(elipsoid(M, M.bila, [0, -0.45, 0.95], [0.24, 0.045, 0.12], [0.2, 0, 0], false));
  }
  const brada = new THREE.Group();
  brada.add(elipsoid(M, M.bila, [0, usmev === 'otevreny' ? -0.7 : -0.6, 0.66], [0.3, 0.15, 0.26]));
  const kozi = teleso(new THREE.ConeGeometry(0.2, 0.5, 24), M.bila, M);
  kozi.rotation.x = Math.PI + 0.25; kozi.position.set(0, usmev === 'otevreny' ? -0.95 : -0.85, 0.55);
  brada.add(kozi);
  g.add(brada);
  if (usmev === 'zavreny') {
    const pusa = trubka(M, M.cerna, [[-0.22, -0.42, 0.95], [-0.1, -0.5, 1.03], [0.1, -0.5, 1.03], [0.22, -0.42, 0.95]], 0.012, false);
    g.add(pusa);
  }
  // oči: bílé ovály, černé zornice, lesk, obočí
  const oci: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const o = new THREE.Group();
    o.position.set(0.17 * s, 0.26, 0.62);
    o.rotation.set(0, 0.28 * s, 0);
    o.add(elipsoid(M, M.oko, [0, 0, 0], [0.13, 0.18, 0.08]));
    o.add(elipsoid(M, M.cerna, [-0.025 * s, -0.02, 0.07], [0.065, 0.075, 0.03], [0, 0, 0], false, true));
    o.add(elipsoid(M, M.oko, [-0.005 * s, 0.015, 0.095], [0.018, 0.018, 0.01], [0, 0, 0], false, true));
    g.add(o); oci.push(o);
    g.add(kapsle(M, M.cerna, [0.07 * s, 0.54, 0.66], [0.26 * s, 0.51, 0.6], 0.022, false));
  }
  // koruna
  const k = new THREE.Group();
  if (koruna === 3) {
    k.add(rotacni(M, M.samet, [[0, 0.32], [0.16, 0.3], [0.3, 0.18], [0.34, 0.02], [0.33, 0]], 1));
    k.add(rotacni(M, M.zlato, [[0.36, -0.02], [0.37, 0.06], [0.36, 0.14], [0.33, 0.14], [0.33, -0.02]], 1));
    for (const a of [0, Math.PI / 2]) {
      const t = new THREE.TorusGeometry(0.33, 0.025, 10, 40, Math.PI);
      const o = teleso(t, M.zlato, M); o.rotation.y = a; o.position.y = 0.08; k.add(o);
    }
    k.add(elipsoid(M, M.zlato, [0, 0.46, 0], [0.06, 0.06, 0.06]));
    k.add(kvadr(M, M.zlato, [0, 0.58, 0], [0.04, 0.18, 0.04]));
    k.add(kvadr(M, M.zlato, [0, 0.6, 0], [0.12, 0.04, 0.04]));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; k.add(elipsoid(M, i % 2 ? M.safir : M.rubin, [Math.sin(a) * 0.365, 0.06, Math.cos(a) * 0.365], [0.04, 0.04, 0.025], [0, a, 0], false, true)); }
    k.position.set(-0.05, 0.9, -0.05); k.rotation.z = 0.12; k.scale.setScalar(1.15);
  } else {
    k.add(rotacni(M, M.zlato, [[0.3, 0], [0.31, 0.06], [0.33, 0.14], [0.3, 0.14], [0.28, 0]], 1));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      const hrot = teleso(new THREE.ConeGeometry(0.07, 0.2, 4), M.zlato, M);
      hrot.position.set(Math.sin(a) * 0.3, 0.23, Math.cos(a) * 0.3); hrot.rotation.y = a;
      k.add(hrot);
      k.add(elipsoid(M, M.zlato, [Math.sin(a) * 0.3, 0.35, Math.cos(a) * 0.3], [0.04, 0.04, 0.04], [0, 0, 0], true, true));
      if (koruna === 2 || i % 2 === 0) k.add(elipsoid(M, i % 2 ? M.safir : M.rubin, [Math.sin(a) * 0.325, 0.07, Math.cos(a) * 0.325], [0.035, 0.035, 0.02], [0, a, 0], false, true));
    }
    k.position.set(-0.08, 0.9, -0.05); k.rotation.z = 0.15; k.scale.setScalar(koruna === 2 ? 1.12 : 1);
  }
  g.add(k);
  return { skupina: g, oci, usi, koruna: k };
}

// ---------- ruce ----------
type TvarRuky = 'pest' | 'otevrena' | 'palec';
/** Ruka (rukavice se 4 prsty); počátek v zápěstí, dlaň míří po ose -y. */
function dlan(M: Materialy, tvar: TvarRuky) {
  const g = new THREE.Group();
  g.add(elipsoid(M, M.srst, [0, -0.11, 0], [0.105, 0.12, 0.075]));
  if (tvar === 'otevrena') {
    for (let i = 0; i < 3; i++) g.add(kapsle(M, M.srst, [(-0.05 + i * 0.05), -0.2, 0], [(-0.08 + i * 0.08), -0.3, 0.01], 0.032));
    g.add(kapsle(M, M.srst, [0.08, -0.1, 0.02], [0.15, -0.16, 0.04], 0.032));
  } else {
    for (let i = 0; i < 3; i++) g.add(elipsoid(M, M.srst, [(-0.055 + i * 0.055), -0.2, 0.04], [0.04, 0.045, 0.045]));
    if (tvar === 'palec') g.add(kapsle(M, M.srst, [0.06, -0.12, 0.06], [0.07, 0.02, 0.09], 0.034));
    else g.add(elipsoid(M, M.srst, [0.08, -0.13, 0.06], [0.04, 0.05, 0.04]));
  }
  return g;
}
export type Ruka = { skupina: THREE.Group; ruka: THREE.Group };
/** Paže z ramene S přes loket E k zápěstí W; rukáv (materiál nebo null = srst). Vrací skupinu s kloubem v rameni. */
function paze(M: Materialy, S: V3, E: V3, W: V3, rukav: THREE.Material | null, tvar: TvarRuky, r = 0.075, rukavDlouhy = true): Ruka {
  const g = new THREE.Group();
  g.position.set(...S);
  const rel = (p: V3): V3 => [p[0] - S[0], p[1] - S[1], p[2] - S[2]];
  const e = rel(E), w = rel(W);
  g.add(kapsle(M, rukav ?? M.srst, [0, 0, 0], e, rukav ? r * 1.25 : r));
  g.add(kapsle(M, rukavDlouhy && rukav ? rukav : M.srst, e, w, rukavDlouhy && rukav ? r * 1.2 : r));
  const ruka = new THREE.Group();
  ruka.position.set(...w);
  const smer = v(w).sub(v(e)).normalize();
  ruka.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), smer);
  ruka.add(dlan(M, tvar));
  g.add(ruka);
  return { skupina: g, ruka };
}

// ---------- podoby ----------
export type Lev = {
  koren: THREE.Group; telo: THREE.Group; trup: THREE.Group; hlava: Hlava; hlavaKloub: THREE.Group;
  pravaRuka: Ruka; levaRuka: Ruka; ocasy: THREE.Group; vyskaHlavy: number;
};
// Profil trupu dospělého (poloměr, výška) od pasu k ramenům
const TRUP: [number, number][] = [[0, 1.02], [0.3, 1.04], [0.36, 1.12], [0.34, 1.3], [0.36, 1.5], [0.42, 1.68], [0.42, 1.78], [0.3, 1.88], [0.14, 1.94], [0, 1.95]];
const vetsi = (p: [number, number][], k: number, od = 0, doo = 9): [number, number][] => p.slice(od, doo + 1).map(([r, y]) => [r * k, y]);

/** Postaví lva v podobě n (1–10). */
export function postavLva(M: Materialy, n: number): Lev {
  const koren = new THREE.Group();
  const telo = new THREE.Group();
  koren.add(telo);
  const trup = new THREE.Group();
  telo.add(trup);
  const sedi = n === 1;
  // měřítko těla a hlavy podle věku (miminko a batole mají menší tělo a větší hlavu)
  const [mt, mh] = [[0.56, 0.8], [0.7, 0.84], [0.84, 0.9], [0.95, 0.96], [1, 1], [1, 1], [1, 1], [1, 1], [1, 1], [1, 1]][n - 1];

  // --- nohy, kalhoty, boty
  const kalhoty = ({ 2: M.laclace, 3: M.kalhotySede, 4: M.dziny, 5: M.kalhotyTmave, 6: M.kalhotySede, 7: M.kalhotySede, 8: M.uniforma } as Record<number, THREE.Material>)[n] ?? M.srst;
  const boty = ({ 3: M.botyHnede, 4: M.tenisky, 5: M.botyHnede, 6: M.botyHnede, 7: M.botyCerne, 8: M.botyCerne, 9: M.botyHnede, 10: M.botyHnede } as Record<number, THREE.Material>)[n];
  if (sedi) {
    for (const s of [-1, 1]) {
      trup.add(kapsle(M, M.srst, [0.17 * s, 0.32, 0.05], [0.24 * s, 0.2, 0.55], 0.14));
      trup.add(elipsoid(M, M.srst, [0.26 * s, 0.22, 0.68], [0.13, 0.12, 0.16]));
    }
    trup.add(elipsoid(M, M.plena, [0, 0.33, -0.02], [0.42, 0.28, 0.36]));
  } else {
    for (const s of [-1, 1]) {
      const kyc: V3 = [0.16 * s, 1.02, 0], kotnik: V3 = [0.18 * s, 0.16, 0.02];
      trup.add(kapsle(M, kalhoty, kyc, kotnik, kalhoty === M.srst ? 0.08 : 0.12));
      if (n === 8) trup.add(kapsle(M, M.suma, [0.3 * s * 0.96, 0.95, 0.02], [0.29 * s, 0.2, 0.03], 0.018, false));
      if (boty) {
        trup.add(elipsoid(M, boty, [0.2 * s, 0.1, 0.1], [0.14, 0.1, 0.25]));
        if (boty === M.tenisky) trup.add(elipsoid(M, M.podrazka, [0.2 * s, 0.03, 0.1], [0.15, 0.04, 0.26], [0, 0, 0], false));
      } else {
        trup.add(elipsoid(M, M.srst, [0.2 * s, 0.08, 0.1], [0.12, 0.08, 0.2]));
      }
    }
    trup.add(rotacni(M, kalhoty, [[0, 0.88], [0.3, 0.9], [0.36, 1.0], [0.36, 1.12], [0, 1.14]], 0.75));
  }

  // --- trup a oblečení
  const trupProfil: [number, number][] = sedi ? TRUP.map(([r, y]) => [r * 1.08, (y - 1.02) * 0.9 + 0.32]) : TRUP;
  const hlavniLatka = ({ 1: M.srst, 2: M.triko, 3: M.kosileModra, 4: M.trikoBile, 5: M.trikoBile, 6: M.trikoBile, 7: M.kosileSvetle, 8: M.uniforma, 9: M.tunika, 10: M.tunika } as Record<number, THREE.Material>)[n];
  trup.add(rotacni(M, hlavniLatka, trupProfil));
  const krk = sedi ? 0.32 + 0.93 * 0.9 : 1.95;
  // pomocník: bod na přední ploše trupu ve výšce y a vodorovně x
  const predek = (x: number, y: number): V3 => {
    let r = 0.3;
    for (let i = 0; i < trupProfil.length - 1; i++) if (y >= trupProfil[i][1] && y <= trupProfil[i + 1][1]) { const t = (y - trupProfil[i][1]) / (trupProfil[i + 1][1] - trupProfil[i][1]); r = trupProfil[i][0] + (trupProfil[i + 1][0] - trupProfil[i][0]) * t; }
    return [x, y, Math.sqrt(Math.max(0.001, r * r - x * x)) * 0.72 + 0.012];
  };
  if (n === 1) {
    const b = teleso(new THREE.CircleGeometry(0.26, 40), M.bryndak, M);
    b.position.set(...predek(0, 0.95)); b.rotation.x = -0.25;
    trup.add(b);
  }
  if (n === 2) {
    trup.add(rotacni(M, M.laclace, vetsi(TRUP, 1.03, 0, 4), 0.74));
    for (const s of [-1, 1]) {
      trup.add(trubka(M, M.laclace, [predek(0.17 * s, 1.45), predek(0.19 * s, 1.7), [0.2 * s, 1.92, 0.05], [0.18 * s, 1.75, -0.3], [0.15 * s, 1.3, -0.27]], 0.035));
      trup.add(elipsoid(M, M.knoflik, predek(0.17 * s, 1.47), [0.035, 0.035, 0.02], [0, 0, 0], true, true));
    }
  }
  if (n === 3 || n === 5) {
    trup.add(rotacni(M, n === 3 ? M.vestaPruhy : M.vestaSvetr, vetsi(TRUP, 1.04, 0, 7), 0.74));
    for (const s of [-1, 1]) trup.add(elipsoid(M, n === 3 ? M.kosileModra : M.trikoBile, [0.08 * s, 1.88, 0.18], [0.1, 0.05, 0.03], [0.3, 0, -0.5 * s]));
  }
  if (n === 4) {
    for (const s of [-1, 1]) trup.add(rotacni(M, M.bunda, vetsi(TRUP, 1.05, 0, 8), 0.75, false, s > 0 ? [0.35, Math.PI - 0.35] : [Math.PI, Math.PI - 0.35]));
    const obl = teleso(new THREE.TorusGeometry(0.2, 0.04, 12, 32), M.sluchatka, M);
    obl.position.set(0, 1.9, 0.05); obl.rotation.x = Math.PI / 2 - 0.3;
    trup.add(obl);
    for (const s of [-1, 1]) trup.add(elipsoid(M, M.sluchatka, [0.2 * s, 1.85, 0.12], [0.08, 0.09, 0.06]));
  }
  if (n === 6) {
    for (const s of [-1, 1]) trup.add(trubka(M, M.sle, [predek(0.15 * s, 1.08), predek(0.16 * s, 1.5), predek(0.18 * s, 1.75), [0.19 * s, 1.93, 0.02], [0.15 * s, 1.6, -0.3], [0.1 * s, 1.1, -0.27]], 0.025));
  }
  if (n === 7) {
    trup.add(rotacni(M, M.vestaVzor, vetsi(TRUP, 1.04, 0, 7), 0.74));
    for (const k of [0, 1, 2]) trup.add(elipsoid(M, M.knoflik, predek(0, 1.25 + k * 0.14), [0.025, 0.025, 0.015], [0, 0, 0], false, true));
  }
  if (n === 6 || n === 7) {
    const m = new THREE.Group();
    m.add(elipsoid(M, M.motylek, [0, 0, 0], [0.04, 0.04, 0.03]));
    for (const s of [-1, 1]) { const c = teleso(new THREE.ConeGeometry(0.07, 0.15, 16), M.motylek, M); c.rotation.z = (Math.PI / 2) * s; c.position.x = -0.07 * s; c.scale.z = 0.5; m.add(c); }
    m.position.set(0, 1.86, 0.25);
    trup.add(m);
  }
  if (n === 8) {
    for (const s of [-1, 1]) {
      trup.add(elipsoid(M, M.zlato, [0.38 * s, 1.82, 0], [0.14, 0.04, 0.12]));
      for (let i = 0; i < 5; i++) trup.add(kapsle(M, M.zlato, [(0.3 + i * 0.04) * s, 1.8, 0.08], [(0.3 + i * 0.04) * s, 1.72, 0.09], 0.012, false));
    }
    trup.add(trubka(M, M.suma, [predek(0.3, 1.78), predek(0.12, 1.55), predek(-0.1, 1.3), predek(-0.3, 1.05)], 0.06));
    for (let i = 0; i < 4; i++) { trup.add(elipsoid(M, M.zlato, predek(0.04, 1.2 + i * 0.13), [0.025, 0.025, 0.015], [0, 0, 0], false, true)); }
    for (const i of [0, 1]) trup.add(elipsoid(M, i ? M.zlato : M.rubin, predek(-0.16 + i * 0.07, 1.62), [0.035, 0.035, 0.015]));
  }
  if (n >= 9) {
    // tunika do sukně, opasek, plášť s hermelínem
    trup.add(rotacni(M, M.tunika, [[0, 1.12], [0.38, 1.1], [0.46, 0.8], [0.5, 0.45], [0, 0.45]], 0.78));
    const opasek = teleso(new THREE.TorusGeometry(0.37, 0.04, 10, 40), M.opasek, M);
    opasek.rotation.x = Math.PI / 2; opasek.position.set(0, 1.1, 0); opasek.scale.set(1, 0.78, 1);
    trup.add(opasek);
    trup.add(elipsoid(M, M.zlato, predek(0, 1.1), [0.06, 0.05, 0.02]));
    for (let i = 0; i < 3; i++) trup.add(elipsoid(M, M.zlato, predek(0, 1.3 + i * 0.16), [0.03, 0.03, 0.015], [0, 0, 0], false, true));
    trup.add(rotacni(M, M.plast, [[0.3, 1.92], [0.46, 1.8], [0.6, 1.3], [0.78, 0.6], [0.9, 0.05], [0.88, 0.02]], 0.85, false, [Math.PI * 0.32, Math.PI * 1.36]));
    const lim = teleso(new THREE.TorusGeometry(0.38, 0.1, 14, 40), M.hermelin, M);
    lim.rotation.x = Math.PI / 2; lim.position.set(0, 1.86, 0); lim.scale.set(1, 0.8, 1);
    trup.add(lim);
    for (const s of [-1, 1]) {
      const a = Math.PI * 0.32 * (s > 0 ? 1 : -1);
      trup.add(trubka(M, M.hermelin, [[Math.sin(a) * 0.46, 1.8, Math.cos(a) * 0.46 * 0.85], [Math.sin(a) * 0.62, 1.2, Math.cos(a) * 0.62 * 0.85], [Math.sin(a) * 0.9, 0.05, Math.cos(a) * 0.9 * 0.85]], 0.06));
    }
    trup.add(rotacni(M, M.hermelin, [[0.9, 0.0], [0.93, 0.05], [0.92, 0.14], [0.89, 0.15]], 0.85, false, [Math.PI * 0.32, Math.PI * 1.36]));
  }
  if (n === 3) {
    // batoh na zádech s popruhy
    trup.add(kvadr(M, M.batoh, [0, 1.42, -0.42], [0.6, 0.62, 0.26]));
    trup.add(kvadr(M, M.batoh, [0, 1.3, -0.57], [0.44, 0.3, 0.08]));
    for (const s of [-1, 1]) trup.add(trubka(M, M.batoh, [[0.2 * s, 1.15, -0.3], predek(0.24 * s, 1.35), predek(0.24 * s, 1.75), [0.22 * s, 1.93, 0.0], [0.2 * s, 1.72, -0.32]], 0.03));
  }
  if (n === 5) {
    // brašna přes rameno
    trup.add(trubka(M, M.brasna, [[-0.3, 1.9, -0.1], predek(-0.16, 1.7), predek(0.1, 1.4), predek(0.33, 1.12)], 0.028));
    trup.add(kvadr(M, M.brasna, [0.44, 1.02, 0.08], [0.12, 0.34, 0.42], [0, 0.2, 0]));
  }

  // --- paže (pravá = na obrázku vpravo, +x) a co drží
  const rukav = ({ 2: M.triko, 3: M.kosileModra, 4: M.bunda, 5: M.trikoBile, 6: M.trikoBile, 7: M.kosileSvetle, 8: M.uniforma, 9: M.tunika, 10: M.tunika } as Record<number, THREE.Material>)[n] ?? null;
  const kratky = n === 2;
  const ramenoY = sedi ? 0.32 + 0.76 * 0.9 : 1.8;
  let prava: Ruka, leva: Ruka;
  if (sedi) {
    prava = paze(M, [0.38, ramenoY, 0], [0.5, ramenoY - 0.15, 0.25], [0.5, ramenoY + 0.05, 0.45], null, 'pest', 0.07);
    leva = paze(M, [-0.38, ramenoY, 0], [-0.52, ramenoY - 0.25, 0.15], [-0.5, ramenoY - 0.45, 0.35], null, 'otevrena', 0.07);
  } else if (n === 7) {
    prava = paze(M, [0.4, ramenoY, 0], [0.68, 2.05, 0.05], [0.78, 2.4, 0.1], rukav, 'otevrena');
    leva = paze(M, [-0.4, ramenoY, 0], [-0.62, 1.42, -0.05], [-0.38, 1.12, 0.12], rukav, 'pest');
  } else if (n === 8) {
    prava = paze(M, [0.4, ramenoY, 0], [0.62, 1.52, 0.18], [0.68, 1.86, 0.36], rukav, 'pest');
    leva = paze(M, [-0.4, ramenoY, 0], [-0.62, 1.42, -0.05], [-0.38, 1.12, 0.12], rukav, 'pest');
  } else if (n === 10) {
    prava = paze(M, [0.4, ramenoY, 0], [0.62, 1.55, 0.2], [0.7, 1.86, 0.34], rukav, 'palec');
    leva = paze(M, [-0.4, ramenoY, 0], [-0.58, 1.45, 0.15], [-0.56, 1.25, 0.42], rukav, 'pest');
  } else {
    prava = paze(M, [0.4, ramenoY, 0], [0.6, 1.45, 0.12], [0.58, 1.3, 0.42], rukav, 'pest', 0.075, !kratky);
    leva = paze(M, [-0.4, ramenoY, 0], [-0.56, 1.4, 0.05], [-0.5, 1.15, 0.3], rukav, n === 2 ? 'otevrena' : 'pest', 0.075, !kratky);
  }
  telo.add(prava.skupina, leva.skupina);
  // věci v rukou (souřadnice ruky: dlaň dolů po -y, prsty dopředu +z)
  const doRuky = (r: Ruka, o: THREE.Object3D, p: V3, rot: V3 = [0, 0, 0]) => { o.position.set(...p); o.rotation.set(...rot); r.ruka.add(o); };
  const g = () => new THREE.Group();
  if (n === 1) {
    const ch = g();
    ch.add(kapsle(M, M.modra, [0, 0, 0], [0, 0.3, 0], 0.025));
    ch.add(elipsoid(M, M.chrastitko, [0, 0.4, 0], [0.1, 0.1, 0.1]));
    ch.add(teleso(new THREE.TorusGeometry(0.06, 0.02, 8, 20), M.modra, M));
    doRuky(prava, ch, [0, -0.15, 0.05], [Math.PI, 0, 0]);
  }
  if (n === 3) {
    const t = g();
    t.add(kapsle(M, M.tuzka, [0, -0.25, 0], [0, 0.25, 0], 0.035));
    t.add(elipsoid(M, M.guma, [0, 0.29, 0], [0.036, 0.04, 0.036]));
    const hrot = teleso(new THREE.ConeGeometry(0.035, 0.09, 12), M.cerna, M); hrot.rotation.x = Math.PI; hrot.position.y = -0.31; t.add(hrot);
    doRuky(prava, t, [0, -0.18, 0.06], [0.3, 0, 0.1]);
  }
  if (n === 4) {
    const f = g();
    f.add(kapsle(M, M.tyc, [0, -0.2, 0], [0, 0.75, 0], 0.018));
    const pl = new THREE.PlaneGeometry(0.5, 0.33, 12, 4);
    const pp = pl.getAttribute('position');
    for (let i = 0; i < pp.count; i++) pp.setZ(i, Math.sin((pp.getX(i) + 0.25) * 6) * 0.04);
    pl.computeVertexNormals();
    const fl = teleso(pl, M.vlajka, M);
    fl.position.set(0.26, 0.58, 0);
    f.add(fl);
    doRuky(prava, f, [0, -0.18, 0.05], [0.3, -0.5, -0.2]);
  }
  if (n === 4 || n === 5) {
    const k = g();
    [[M.knihaCervena, 0], [M.knihaModra, 0.09], [M.knihaZelena, 0.18]].forEach(([m, y]) => k.add(kvadr(M, m as THREE.Material, [0, y as number, 0], [0.42, 0.08, 0.3])));
    doRuky(leva, k, [0.05, -0.2, 0.1], [Math.PI / 2, 0, 0.1]);
  }
  if (n === 6) {
    const d = g();
    d.add(kvadr(M, M.deska, [0, 0, 0], [0.34, 0.46, 0.03]));
    d.add(kvadr(M, M.papir, [0, -0.02, 0.02], [0.28, 0.36, 0.01], [0, 0, 0], false));
    d.add(kvadr(M, M.zlato, [0, 0.22, 0.03], [0.12, 0.06, 0.03]));
    doRuky(prava, d, [0, -0.25, 0.12], [0.3, 0.3, 0]);
    const t = g();
    t.add(kvadr(M, M.tablet, [0, 0, 0], [0.4, 0.3, 0.03]));
    t.add(kvadr(M, M.displej, [0, 0, 0.018], [0.34, 0.24, 0.01], [0, 0, 0], false));
    doRuky(leva, t, [0, -0.22, 0.12], [0.2, -0.6, 0]);
  }
  if (n === 8) {
    const p = g();
    p.add(rotacni(M, M.zlato, [[0, 0], [0.12, 0], [0.12, 0.05], [0.04, 0.08], [0.04, 0.22], [0.1, 0.27], [0.2, 0.42], [0.22, 0.56], [0.2, 0.56], [0.0, 0.32]], 1));
    for (const s of [-1, 1]) { const u = teleso(new THREE.TorusGeometry(0.08, 0.018, 8, 20, Math.PI), M.zlato, M); u.position.set(0.21 * s, 0.45, 0); u.rotation.z = -Math.PI / 2 * s; p.add(u); }
    doRuky(prava, p, [0, -0.16, 0.08], [Math.PI, 0, 0]);
  }
  if (n === 9) {
    const s = g();
    s.add(kvadr(M, M.papir, [0.05, -0.15, 0], [0.34, 0.44, 0.01], [0, 0, 0.06]));
    s.add(kapsle(M, M.papir, [-0.13, 0.08, 0], [0.24, 0.1, 0], 0.035));
    s.add(elipsoid(M, M.pecet, [0.05, -0.32, 0.02], [0.05, 0.05, 0.015]));
    doRuky(prava, s, [0, -0.28, 0.1], [0.3, 0.3, 0]);
  }
  if (n === 10) {
    const z = g();
    z.add(kapsle(M, M.zlato, [0, -0.6, 0], [0, 0.85, 0], 0.035));
    z.add(elipsoid(M, M.rubin, [0, 0.98, 0], [0.1, 0.1, 0.1]));
    const ob = teleso(new THREE.TorusGeometry(0.1, 0.02, 8, 24), M.zlato, M);
    ob.position.set(0, 0.98, 0); z.add(ob);
    z.add(kvadr(M, M.zlato, [0, 1.16, 0], [0.03, 0.14, 0.03]));
    z.add(kvadr(M, M.zlato, [0, 1.18, 0], [0.1, 0.03, 0.03]));
    doRuky(leva, z, [0, -0.15, 0.06], [0.15, 0, 0]);
  }

  // --- dva ocasy s oranžovými střapci (vycházejí zezadu, stáčejí se doleva)
  const ocasy = new THREE.Group();
  const zaklad: V3 = sedi ? [-0.1, 0.25, -0.3] : [-0.12, 1.08, -0.28];
  ocasy.position.set(...zaklad);
  const cesty: V3[][] = sedi
    ? [[[0, 0, 0], [-0.4, -0.05, -0.2], [-0.75, 0.1, -0.1], [-0.85, 0.4, 0]], [[0, 0, 0], [-0.35, -0.15, -0.1], [-0.6, -0.15, 0.1], [-0.8, 0.0, 0.2]]]
    : [[[0, 0, 0], [-0.45, -0.2, -0.1], [-0.8, -0.02, -0.05], [-0.92, 0.35, 0.02]], [[0, 0, 0], [-0.4, -0.5, -0.05], [-0.8, -0.55, 0.0], [-0.98, -0.28, 0.08]]];
  for (const c of cesty) {
    ocasy.add(trubka(M, M.srst, c, 0.035));
    const konec = v(c[c.length - 1]), smer = konec.clone().sub(v(c[c.length - 2])).normalize();
    const strapec = new THREE.Group();
    strapec.position.copy(konec);
    strapec.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), smer);
    for (const a of [-0.55, 0, 0.55]) {
      const p = elipsoid(M, M.hriva, [Math.sin(a) * 0.1, Math.cos(a) * 0.1 + 0.04, 0], [0.045, 0.12, 0.045], [0, 0, -a]);
      strapec.add(p);
    }
    ocasy.add(strapec);
  }
  telo.add(ocasy);

  // --- hlava na krku
  const H = hlava(M, n >= 10 ? 3 : n >= 9 ? 2 : 1, n === 1 ? 'zavreny' : 'otevreny');
  const hlavaKloub = new THREE.Group();
  hlavaKloub.position.set(0, krk, 0.05);
  H.skupina.position.set(0, 0.92 * (mh / mt), 0.02);
  H.skupina.scale.setScalar(mh / mt);
  hlavaKloub.add(H.skupina);
  telo.add(hlavaKloub);
  telo.scale.setScalar(mt);
  return { koren, telo, trup, hlava: H, hlavaKloub, pravaRuka: prava, levaRuka: leva, ocasy, vyskaHlavy: (krk + 0.92 * (mh / mt)) * mt };
}
