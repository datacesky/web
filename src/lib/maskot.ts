// Maskot data.cesky: 3D postavička, která provází hrami (three.js).
// S každou úrovní hráče dostane novou věc do výbavy (VYBAVA). Umí mrkat, dýchat, otáčet hlavu za myší
// a zahrát pár reakcí: mávání, radost, smutek, nová úroveň (akce()).
// Velké plochy (rozcestník her, konec hry) mají živou scénu (vytvorMaskota), malé obrázky (žebříček, výbava,
// úvod webu) jsou předem vyrenderované snímky v public/maskot/ (vyrábí je stránka /ladeni/maskot/ přes snimek()).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { MAX_UROVEN, type Pohled } from './maskot-data';
export { VYBAVA, MAX_UROVEN, obrazekMaskota } from './maskot-data';

export type Akce = 'mavani' | 'radost' | 'smutek' | 'levelup' | 'kyvnuti';
export type Maskot = {
  akce: (a: Akce) => void;
  uroven: (n: number, sOslavou?: boolean) => void;
  znic: () => void;
};

const BARVY = {
  kuze: 0xf0c7a0, vlasy: 0x4a3326, mikina: 0x24375f, mikinaTmava: 0x1b2a4a, kremova: 0xf2ede3,
  kalhoty: 0xc9b38c, bota: 0xf7f3ec, oranzova: 0xf08829, horcice: 0xdfa93a, hneda: 0x7d5236,
  koral: 0xe0664f, oci: 0x161c2c, khaki: 0xd8c39a, zlata: 0xe9b347, more: 0x86b6e0, pusa: 0x7c3a2e,
};

const klidne = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const omez = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const plynule = (t: number) => t * t * (3 - 2 * t);
// Hladký „hrb“ 0 → 1 → 0 během t ∈ 0…1 s náběhem a doběhem
const hrb = (t: number, nabeh = 0.2, dobeh = 0.25) => (t <= 0 || t >= 1 ? 0 : t < nabeh ? plynule(t / nabeh) : t > 1 - dobeh ? plynule((1 - t) / dobeh) : 1);

function platno(w: number, h: number, kresli: (x: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  kresli(c.getContext('2d')!);
  return c;
}
function textura(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const radialni = (barva: string, vnitrni = 0) => textura(platno(128, 128, (x) => {
  const g = x.createRadialGradient(64, 64, vnitrni, 64, 64, 64);
  g.addColorStop(0, barva); g.addColorStop(1, barva.replace(/[\d.]+\)$/, '0)'));
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
}));

// Jemná látková struktura (normálová mapa z šumu), ať mikina a šála nevypadají jako plast
function latkovaNormala(hustota = 6) {
  const N = 128;
  const c = platno(N, N, (x) => {
    const img = x.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) {
      const v = Math.sin((i / N) * Math.PI * 2 * hustota * 4) * 0.5 + Math.sin((y / N) * Math.PI * 2 * hustota * 4) * 0.5;
      const n = (Math.random() - 0.5) * 0.6;
      const k = (y * N + i) * 4;
      img.data[k] = 128 + (v * 0.35 + n) * 40;
      img.data[k + 1] = 128 + (Math.cos((y / N) * Math.PI * 2 * hustota * 4) * 0.35 + n) * 40;
      img.data[k + 2] = 255;
      img.data[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
  });
  const t = textura(c, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  return t;
}

// Pletená šála: proužky a jemné „očka“
function texturaSaly() {
  const t = textura(platno(128, 128, (x) => {
    x.fillStyle = '#E0664F'; x.fillRect(0, 0, 128, 128);
    x.fillStyle = '#F2EDE3'; for (let i = 0; i < 128; i += 32) x.fillRect(0, i + 20, 128, 8);
    x.globalAlpha = 0.18; x.strokeStyle = '#7a2e22'; x.lineWidth = 1.2;
    for (let y = 0; y < 128; y += 6) for (let i = 0; i < 128; i += 6) { x.beginPath(); x.moveTo(i, y); x.lineTo(i + 3, y + 5); x.lineTo(i + 6, y); x.stroke(); }
  }));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Nášivka na kšiltovce: krémový kroužek s malým grafem v barvách webu
function texturaNasivky() {
  return textura(platno(128, 128, (x) => {
    x.fillStyle = '#F2EDE3'; x.beginPath(); x.arc(64, 64, 62, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#1B2A4A'; x.lineWidth = 5; x.beginPath(); x.arc(64, 64, 56, 0, Math.PI * 2); x.stroke();
    x.fillStyle = '#1B2A4A';
    const bar = (px: number, h: number) => { x.beginPath(); x.roundRect(px, 92 - h, 14, h, 4); x.fill(); };
    bar(38, 22); bar(57, 36); bar(76, 50);
    x.fillStyle = '#F08829'; x.beginPath(); x.arc(91, 34, 7, 0, Math.PI * 2); x.fill();
  }));
}

function texturaMapy() {
  return textura(platno(256, 192, (x) => {
    x.fillStyle = '#F4EAD3'; x.fillRect(0, 0, 256, 192);
    x.fillStyle = '#BFD7EC'; x.beginPath(); x.moveTo(0, 120); x.bezierCurveTo(60, 110, 70, 170, 130, 192); x.lineTo(0, 192); x.fill();
    x.fillStyle = '#E3D3AE';
    x.beginPath(); x.ellipse(160, 70, 60, 38, -0.3, 0, Math.PI * 2); x.fill();
    x.strokeStyle = 'rgba(27,42,74,0.25)'; x.lineWidth = 1.5;
    for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo((256 / 4) * i, 0); x.lineTo((256 / 4) * i, 192); x.stroke(); }
    for (let i = 1; i < 3; i++) { x.beginPath(); x.moveTo(0, (192 / 3) * i); x.lineTo(256, (192 / 3) * i); x.stroke(); }
    x.setLineDash([7, 6]); x.strokeStyle = '#F08829'; x.lineWidth = 4;
    x.beginPath(); x.moveTo(30, 40); x.bezierCurveTo(90, 20, 110, 120, 190, 80); x.stroke();
    x.setLineDash([]); x.fillStyle = '#F08829'; x.beginPath(); x.arc(190, 80, 8, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#1B2A4A'; x.beginPath(); x.arc(30, 40, 6, 0, Math.PI * 2); x.fill();
  }));
}

function texturaPasu() {
  return textura(platno(128, 176, (x) => {
    x.fillStyle = '#1F2F55'; x.fillRect(0, 0, 128, 176);
    x.strokeStyle = '#E9B347'; x.fillStyle = '#E9B347'; x.lineWidth = 4;
    x.beginPath(); x.arc(64, 82, 26, 0, Math.PI * 2); x.stroke();
    x.beginPath(); x.ellipse(64, 82, 11, 26, 0, 0, Math.PI * 2); x.stroke();
    x.beginPath(); x.moveTo(38, 82); x.lineTo(90, 82); x.stroke();
    x.font = '900 22px Montserrat, Arial, sans-serif'; x.textAlign = 'center';
    x.fillText('PAS', 64, 140);
    x.font = '700 11px Montserrat, Arial, sans-serif'; x.fillText('DATA.CESKY', 64, 36);
  }));
}

function texturaVlajky(kod: 'cz' | 'jp' | 'br' | 'it') {
  return textura(platno(96, 64, (x) => {
    if (kod === 'cz') {
      x.fillStyle = '#fff'; x.fillRect(0, 0, 96, 32); x.fillStyle = '#D7141A'; x.fillRect(0, 32, 96, 32);
      x.fillStyle = '#11457E'; x.beginPath(); x.moveTo(0, 0); x.lineTo(48, 32); x.lineTo(0, 64); x.fill();
    } else if (kod === 'jp') {
      x.fillStyle = '#fff'; x.fillRect(0, 0, 96, 64); x.fillStyle = '#BC002D'; x.beginPath(); x.arc(48, 32, 18, 0, Math.PI * 2); x.fill();
    } else if (kod === 'br') {
      x.fillStyle = '#009C3B'; x.fillRect(0, 0, 96, 64); x.fillStyle = '#FFDF00'; x.beginPath(); x.moveTo(48, 6); x.lineTo(90, 32); x.lineTo(48, 58); x.lineTo(6, 32); x.fill();
      x.fillStyle = '#002776'; x.beginPath(); x.arc(48, 32, 14, 0, Math.PI * 2); x.fill();
    } else {
      x.fillStyle = '#009246'; x.fillRect(0, 0, 32, 64); x.fillStyle = '#fff'; x.fillRect(32, 0, 32, 64); x.fillStyle = '#CE2B37'; x.fillRect(64, 0, 32, 64);
    }
  }));
}

function texturaHvezdicky() {
  return textura(platno(64, 64, (x) => {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(0.25, 'rgba(240,180,70,0.9)'); g.addColorStop(1, 'rgba(240,136,41,0)');
    x.fillStyle = g;
    x.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = i % 2 ? 9 : 32; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); }
    x.closePath(); x.fill();
  }));
}

// Glóbus v ruce: mapa světa z public/maskot/zeme.png (bílá pevnina na průhledném), dokud se nenačte, je jen modrý
let zemeObr: Promise<HTMLImageElement | null> | null = null;
function nactiZemi() {
  zemeObr ??= new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = '/maskot/zeme.png'; });
  return zemeObr;
}
function texturaGlobu(more: string, zeme: string) {
  const c = platno(512, 256, (x) => { x.fillStyle = more; x.fillRect(0, 0, 512, 256); });
  const t = textura(c);
  nactiZemi().then((img) => {
    if (!img) return;
    const x = c.getContext('2d')!;
    const m = platno(512, 256, (y) => { y.drawImage(img, 0, 0, 512, 256); y.globalCompositeOperation = 'source-in'; y.fillStyle = zeme; y.fillRect(0, 0, 512, 256); });
    x.drawImage(m, 0, 0);
    t.needsUpdate = true;
  });
  return t;
}

type Materialy = ReturnType<typeof materialy>;
function materialy() {
  const latka = latkovaNormala();
  const fyz = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(o);
  return {
    kuze: fyz({ color: BARVY.kuze, roughness: 0.62, sheen: 0.35, sheenColor: new THREE.Color(0xffd9c2), sheenRoughness: 0.6, clearcoat: 0.08, clearcoatRoughness: 0.6 }),
    vlasy: fyz({ color: BARVY.vlasy, roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color(0x9a6a4a), clearcoat: 0.2, clearcoatRoughness: 0.4 }),
    mikina: fyz({ color: BARVY.mikina, roughness: 0.9, sheen: 0.8, sheenColor: new THREE.Color(0x6f86b8), sheenRoughness: 0.55, normalMap: latka, normalScale: new THREE.Vector2(0.25, 0.25) }),
    mikinaTmava: fyz({ color: BARVY.mikinaTmava, roughness: 0.9, sheen: 0.6, sheenColor: new THREE.Color(0x52699a), normalMap: latka, normalScale: new THREE.Vector2(0.25, 0.25) }),
    kremova: fyz({ color: BARVY.kremova, roughness: 0.75, sheen: 0.4, sheenColor: new THREE.Color(0xffffff) }),
    kalhoty: fyz({ color: BARVY.kalhoty, roughness: 0.88, sheen: 0.5, sheenColor: new THREE.Color(0xfff3df), normalMap: latka, normalScale: new THREE.Vector2(0.2, 0.2) }),
    bota: fyz({ color: BARVY.bota, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
    oranzova: fyz({ color: BARVY.oranzova, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4, sheen: 0.3, sheenColor: new THREE.Color(0xffc48a) }),
    ksilt: fyz({ color: BARVY.oranzova, roughness: 0.8, sheen: 0.7, sheenColor: new THREE.Color(0xffc48a), normalMap: latka, normalScale: new THREE.Vector2(0.2, 0.2) }),
    ksiltTmava: fyz({ color: 0xd06f17, roughness: 0.85 }),
    nasivka: fyz({ map: texturaNasivky(), roughness: 0.7, transparent: true }),
    horcice: fyz({ color: BARVY.horcice, roughness: 0.75, sheen: 0.5, sheenColor: new THREE.Color(0xffe3a0), normalMap: latka, normalScale: new THREE.Vector2(0.25, 0.25) }),
    hneda: fyz({ color: BARVY.hneda, roughness: 0.55, clearcoat: 0.25 }),
    sala: fyz({ map: texturaSaly(), roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(0xffd0c0), sheenRoughness: 0.7, normalMap: latka, normalScale: new THREE.Vector2(0.5, 0.5) }),
    oci: fyz({ color: BARVY.oci, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 }),
    lesk: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    pusa: fyz({ color: BARVY.pusa, roughness: 0.5 }),
    jazyk: fyz({ color: 0xe8837a, roughness: 0.5 }),
    tvare: new THREE.MeshBasicMaterial({ map: radialni('rgba(240,130,115,0.55)'), transparent: true, depthWrite: false }),
    khaki: fyz({ color: BARVY.khaki, roughness: 0.8, sheen: 0.4, sheenColor: new THREE.Color(0xfff1d0), normalMap: latka, normalScale: new THREE.Vector2(0.15, 0.15) }),
    zlata: fyz({ color: BARVY.zlata, metalness: 1, roughness: 0.28 }),
    kov: fyz({ color: 0x2a2f3a, metalness: 0.6, roughness: 0.35, clearcoat: 0.6 }),
    sklo: fyz({ color: 0x7fb0d8, metalness: 0.2, roughness: 0.05, clearcoat: 1 }),
    mapa: fyz({ map: texturaMapy(), roughness: 0.85, side: THREE.DoubleSide }),
    globus: fyz({ map: texturaGlobu('#86B6E0', '#F2EDE3'), roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15 }),
    zlatyGlobus: fyz({ map: texturaGlobu('#E9B347', '#FFF1C9'), metalness: 0.85, roughness: 0.25 }),
    pas: fyz({ map: texturaPasu(), roughness: 0.6 }),
    stuha: fyz({ color: BARVY.oranzova, roughness: 0.7, sheen: 0.6, sheenColor: new THREE.Color(0xffd0a0) }),
    vlajky: (['cz', 'jp', 'br', 'it'] as const).map((k) => fyz({ map: texturaVlajky(k), roughness: 0.45, clearcoat: 0.6 })),
    hvezdicka: new THREE.SpriteMaterial({ map: texturaHvezdicky(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    stin: new THREE.MeshBasicMaterial({ map: radialni('rgba(27,42,74,0.55)'), transparent: true, depthWrite: false }),
  };
}

// Pozice a natočení bodu na povrchu elipsoidu hlavy (souřadnice vůči středu hlavy)
const HLAVA = new THREE.Vector3(0.58, 0.555, 0.545);
function naHlave(o: THREE.Object3D, x: number, y: number, ven = 0) {
  const zz = 1 - (x / HLAVA.x) ** 2 - (y / HLAVA.y) ** 2;
  const z = HLAVA.z * Math.sqrt(Math.max(0.0001, zz));
  const n = new THREE.Vector3(x / HLAVA.x ** 2, y / HLAVA.y ** 2, z / HLAVA.z ** 2).normalize();
  o.position.set(x, y, z).addScaledVector(n, ven);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
  return o;
}

function mesh(g: THREE.BufferGeometry, m: THREE.Material, stin = true) {
  const x = new THREE.Mesh(g, m);
  x.castShadow = stin;
  x.receiveShadow = true;
  return x;
}

function postav(M: Materialy) {
  const koren = new THREE.Group(); // celé tělo, chodidla na y = 0
  const trup = new THREE.Group();
  koren.add(trup);

  // Nohy a boty
  for (const s of [-1, 1]) {
    const noha = mesh(new THREE.CapsuleGeometry(0.135, 0.22, 8, 20), M.kalhoty);
    noha.position.set(0.16 * s, 0.31, 0);
    koren.add(noha);
    const bota = mesh(new RoundedBoxGeometry(0.25, 0.15, 0.38, 4, 0.07), M.bota);
    bota.position.set(0.155 * s, 0.085, 0.05);
    koren.add(bota);
    const podrazka = mesh(new RoundedBoxGeometry(0.262, 0.05, 0.395, 3, 0.022), M.oranzova);
    podrazka.position.set(0.155 * s, 0.025, 0.05);
    koren.add(podrazka);
    const tkanicky = mesh(new RoundedBoxGeometry(0.12, 0.02, 0.12, 2, 0.008), M.kremova, false);
    tkanicky.position.set(0.155 * s, 0.16, 0.12); tkanicky.rotation.x = -0.35;
    koren.add(tkanicky);
  }

  // Trup: mikina jako soustružený tvar, dole lem, vpředu kapsa a šňůrky
  const profil = [
    [0.0, 0.43], [0.34, 0.435], [0.375, 0.47], [0.39, 0.6], [0.405, 0.78], [0.405, 0.9], [0.385, 0.98], [0.33, 1.05], [0.22, 1.1], [0.12, 1.125], [0.0, 1.13],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const telo = mesh(new THREE.LatheGeometry(profil, 48), M.mikina);
  trup.add(telo);
  const lem = mesh(new THREE.TorusGeometry(0.355, 0.042, 12, 48), M.mikinaTmava);
  lem.rotation.x = Math.PI / 2; lem.position.y = 0.465;
  trup.add(lem);
  const kapsa = mesh(new RoundedBoxGeometry(0.42, 0.18, 0.06, 4, 0.03), M.mikinaTmava);
  kapsa.position.set(0, 0.62, 0.375); kapsa.rotation.x = -0.04;
  trup.add(kapsa);
  // Kapuce složená za krkem
  const kapuce = mesh(new THREE.TorusGeometry(0.2, 0.085, 14, 32, Math.PI * 1.3), M.mikina);
  kapuce.rotation.set(Math.PI / 2 + 0.25, 0, Math.PI * 0.85 + Math.PI / 2);
  kapuce.position.set(0, 1.1, -0.06); kapuce.scale.set(1.25, 1.1, 1);
  trup.add(kapuce);
  const snurky = new THREE.Group();
  for (const s of [-1, 1]) {
    const sn = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.19, 8), M.kremova, false);
    sn.position.set(0.07 * s, 0.985, 0.405); sn.rotation.x = 0.3;
    const konec = mesh(new THREE.CapsuleGeometry(0.014, 0.03, 4, 10), M.kremova, false);
    konec.position.set(0.07 * s, 0.88, 0.44); konec.rotation.x = 0.3;
    snurky.add(sn, konec);
  }
  trup.add(snurky);
  // Krk
  const krk = mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.12, 20), M.kuze);
  krk.position.y = 1.16;
  trup.add(krk);

  // Ruce: kloub v rameni, rukáv a dlaň
  const ruka = (s: number) => {
    const kloub = new THREE.Group();
    kloub.position.set(0.36 * s, 0.97, 0.0);
    const rameno = mesh(new THREE.SphereGeometry(0.108, 20, 16), M.mikina);
    kloub.add(rameno);
    const rukav = mesh(new THREE.CapsuleGeometry(0.105, 0.32, 8, 20), M.mikina);
    rukav.position.y = -0.2;
    kloub.add(rukav);
    const manzeta = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 20), M.mikinaTmava);
    manzeta.position.y = -0.41;
    kloub.add(manzeta);
    const dlan = new THREE.Group();
    dlan.position.y = -0.52;
    const d = mesh(new THREE.SphereGeometry(0.108, 20, 16), M.kuze);
    d.scale.set(0.95, 1.05, 0.85);
    dlan.add(d);
    const palec = mesh(new THREE.CapsuleGeometry(0.035, 0.05, 6, 10), M.kuze);
    palec.position.set(-0.07 * s, 0.02, 0.05); palec.rotation.z = 0.7 * s;
    dlan.add(palec);
    kloub.add(dlan);
    kloub.rotation.z = 0.2 * s;
    trup.add(kloub);
    return { kloub, dlan };
  };
  const leva = ruka(1); // vlevo z pohledu postavy = vpravo na obrazovce, drží věci
  const prava = ruka(-1); // mává

  // Hlava: kloub v krku, uvnitř hlava se středem o 0,47 výš
  const krkKloub = new THREE.Group();
  krkKloub.position.y = 1.16;
  trup.add(krkKloub);
  const hlava = new THREE.Group();
  hlava.position.y = 0.47;
  krkKloub.add(hlava);
  const lebka = mesh(new THREE.SphereGeometry(1, 48, 36), M.kuze);
  lebka.scale.copy(HLAVA);
  hlava.add(lebka);
  for (const s of [-1, 1]) {
    const ucho = mesh(new THREE.SphereGeometry(0.1, 16, 12), M.kuze);
    ucho.scale.set(0.55, 0.95, 0.75);
    ucho.position.set(0.565 * s, -0.04, -0.03);
    hlava.add(ucho);
  }
  // Vlasy: vzadu a po stranách pod čepicí, vpředu ofina
  const vlasyZad = mesh(new THREE.SphereGeometry(1, 40, 28, 0, Math.PI * 2, 0, Math.PI * 0.62), M.vlasy);
  vlasyZad.scale.set(HLAVA.x * 1.04, HLAVA.y * 1.04, HLAVA.z * 1.06);
  vlasyZad.rotation.x = -0.55;
  vlasyZad.position.set(0, 0.0, -0.02);
  hlava.add(vlasyZad);
  const ofina = new THREE.Group();
  const prameny: [number, number, number, number][] = [[-0.3, 0.3, 0.17, 0.5], [-0.13, 0.34, 0.2, 0.2], [0.06, 0.345, 0.2, -0.1], [0.24, 0.31, 0.18, -0.45], [0.38, 0.22, 0.14, -0.8], [-0.42, 0.2, 0.13, 0.85]];
  for (const [x, y, r, rot] of prameny) {
    const p = mesh(new THREE.SphereGeometry(r, 20, 14), M.vlasy, false);
    naHlave(p, x, y, -r * 0.55);
    p.scale.set(1.15, 0.62, 0.45);
    p.rotateZ(rot);
    ofina.add(p);
  }
  hlava.add(ofina);

  // Obličej
  const oci = new THREE.Group();
  const oko = (s: number) => {
    const g = new THREE.Group();
    naHlave(g, 0.19 * s, -0.02, 0);
    const k = mesh(new THREE.SphereGeometry(0.082, 28, 20), M.oci, false);
    k.scale.set(0.82, 1.12, 0.42);
    g.add(k);
    const l1 = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), M.lesk);
    l1.position.set(-0.022, 0.035, 0.03);
    const l2 = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), M.lesk);
    l2.position.set(0.024, -0.03, 0.03);
    g.add(l1, l2);
    oci.add(g);
    return g;
  };
  const okoL = oko(1), okoP = oko(-1);
  hlava.add(oci);
  // Šťastné oči ^ ^ (při radosti místo kulatých)
  const stastne = new THREE.Group();
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    naHlave(g, 0.19 * s, -0.01, 0.005);
    const o = mesh(new THREE.TorusGeometry(0.058, 0.017, 10, 24, Math.PI), M.oci, false);
    g.add(o);
    stastne.add(g);
  }
  stastne.visible = false;
  hlava.add(stastne);
  const obocí: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    naHlave(g, 0.2 * s, 0.11, 0.004);
    const b = mesh(new THREE.CapsuleGeometry(0.016, 0.075, 6, 10), M.vlasy, false);
    b.rotation.z = Math.PI / 2;
    g.add(b);
    hlava.add(g);
    obocí.push(g);
  }
  const nos = mesh(new THREE.SphereGeometry(0.04, 16, 12), M.kuze, false);
  naHlave(nos, 0, -0.1, -0.012);
  nos.scale.set(1.1, 0.85, 0.7);
  hlava.add(nos);
  for (const s of [-1, 1]) {
    const tv = new THREE.Mesh(new THREE.CircleGeometry(0.085, 24), M.tvare);
    naHlave(tv, 0.31 * s, -0.12, 0.004);
    tv.scale.set(1.2, 0.8, 1);
    hlava.add(tv);
  }
  // Pusa: úsměv, otevřená (radost) a smutná
  const usta = new THREE.Group();
  naHlave(usta, 0, -0.2, 0.002);
  hlava.add(usta);
  const usmev = mesh(new THREE.TorusGeometry(0.06, 0.014, 10, 24, Math.PI * 0.9), M.pusa, false);
  usmev.rotation.z = Math.PI + Math.PI * 0.05;
  usmev.position.y = 0.025;
  usta.add(usmev);
  const tvarOtevrene = new THREE.Shape();
  tvarOtevrene.moveTo(-0.085, 0.01);
  tvarOtevrene.quadraticCurveTo(0, 0.03, 0.085, 0.01);
  tvarOtevrene.quadraticCurveTo(0.07, -0.11, 0, -0.11);
  tvarOtevrene.quadraticCurveTo(-0.07, -0.11, -0.085, 0.01);
  const otevrene = new THREE.Group();
  const dutina = mesh(new THREE.ExtrudeGeometry(tvarOtevrene, { depth: 0.012, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3, curveSegments: 18 }), M.pusa, false);
  otevrene.add(dutina);
  const jazyk = mesh(new THREE.SphereGeometry(0.045, 16, 10), M.jazyk, false);
  jazyk.scale.set(1.15, 0.6, 0.4); jazyk.position.set(0, -0.08, 0.016);
  otevrene.add(jazyk);
  otevrene.visible = false;
  usta.add(otevrene);
  const smutne = mesh(new THREE.TorusGeometry(0.05, 0.013, 10, 24, Math.PI * 0.8), M.pusa, false);
  smutne.rotation.z = Math.PI * 0.1;
  smutne.position.y = -0.04;
  smutne.visible = false;
  usta.add(smutne);

  // ---------- Výbava ----------
  const V: Record<string, THREE.Object3D> = {};

  // Kšiltovka: kopule, prohnutý kšilt a nášivka s grafem
  {
    const g = new THREE.Group();
    const kopule = mesh(new THREE.SphereGeometry(1, 44, 24, 0, Math.PI * 2, 0, Math.PI * 0.5), M.ksilt);
    kopule.scale.set(0.57, 0.44, 0.575);
    g.add(kopule);
    const lem = mesh(new THREE.TorusGeometry(0.565, 0.022, 10, 56), M.ksilt);
    lem.rotation.x = Math.PI / 2;
    g.add(lem);
    const knoflik = mesh(new THREE.SphereGeometry(0.042, 14, 10), M.ksilt);
    knoflik.position.y = 0.44;
    g.add(knoflik);
    // šev ve tvaru kříže přes kopuli
    for (const r of [0, Math.PI / 2]) {
      const sev = mesh(new THREE.TorusGeometry(1, 0.012, 6, 40, Math.PI), M.ksiltTmava, false);
      sev.scale.set(0.573, 0.445, 0.578); sev.rotation.y = r;
      g.add(sev);
    }
    const tvar = new THREE.Shape();
    tvar.absellipse(0, 0, 0.44, 0.42, Math.PI, Math.PI * 2, false, 0);
    const kg = new THREE.ExtrudeGeometry(tvar, { depth: 0.022, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 3, curveSegments: 32 });
    kg.rotateX(-Math.PI / 2);
    // kšilt se k okrajům mírně prohýbá dolů
    const kp = kg.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < kp.count; i++) kp.setY(i, kp.getY(i) - 0.08 * (kp.getX(i) / 0.44) ** 2);
    kg.computeVertexNormals();
    const stitek = mesh(kg, M.ksilt);
    stitek.position.set(0, 0.0, 0.36);
    stitek.rotation.x = 0.16;
    g.add(stitek);
    const nasivka = mesh(new THREE.CircleGeometry(0.11, 28), M.nasivka, false);
    naHlave(nasivka, 0, 0, 0);
    nasivka.position.set(0, 0.2, 0.522); nasivka.rotation.set(-0.45, 0, 0);
    g.add(nasivka);
    g.position.set(0, 0.215, -0.01);
    g.rotation.x = 0.1;
    hlava.add(g);
    V.ksiltovka = g;
  }
  // Cestovatelský klobouk (tropická helma) se stuhou; od úrovně 10 odznáčky, od 11 zlatá stuha, od 12 hvězda
  {
    const g = new THREE.Group();
    const kopule = mesh(new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.5), M.khaki);
    kopule.scale.set(0.62, 0.58, 0.64);
    g.add(kopule);
    // krempa skloněná dolů po celém obvodu (soustružený prstenec)
    const krempa = mesh(new THREE.LatheGeometry([[0.6, 0.035], [0.72, -0.005], [0.84, -0.06], [0.865, -0.085], [0.855, -0.1], [0.72, -0.035], [0.6, 0.0], [0.6, 0.035]].map(([r, y]) => new THREE.Vector2(r, y)), 64), M.khaki);
    g.add(krempa);
    const stuha = mesh(new THREE.CylinderGeometry(0.645, 0.655, 0.1, 48, 1, true), M.hneda);
    stuha.position.y = 0.07;
    g.add(stuha);
    const zlataStuha = mesh(new THREE.CylinderGeometry(0.648, 0.658, 0.1, 48, 1, true), M.zlata);
    zlataStuha.position.y = 0.07;
    zlataStuha.visible = false;
    g.add(zlataStuha);
    V.zlataStuha = zlataStuha;
    const spicka = mesh(new THREE.SphereGeometry(0.05, 14, 10), M.khaki);
    spicka.position.y = 0.56;
    g.add(spicka);
    // Odznáčky (vlajky) na stuze
    const odznacky = new THREE.Group();
    M.vlajky.forEach((m, i) => {
      const a = (i - 1.5) * 0.32;
      const o = mesh(new RoundedBoxGeometry(0.13, 0.09, 0.02, 2, 0.008), m, false);
      o.position.set(Math.sin(a) * 0.665, 0.075, Math.cos(a) * 0.665);
      o.rotation.y = a;
      odznacky.add(o);
    });
    g.add(odznacky);
    V.odznacky = odznacky;
    // Zlatá hvězda vpředu
    const hv = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.045 : 0.1; if (i === 0) hv.moveTo(Math.cos(a) * r, Math.sin(a) * r); else hv.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    const hvezda = mesh(new THREE.ExtrudeGeometry(hv, { depth: 0.02, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }), M.zlata, false);
    hvezda.position.set(0, 0.28, 0.58); hvezda.rotation.x = -0.5;
    g.add(hvezda);
    V.hvezda = hvezda;
    g.position.set(0, 0.2, -0.01);
    g.rotation.x = -0.1;
    hlava.add(g);
    V.klobouk = g;
  }
  // Batoh: na zádech, popruhy přes ramena
  {
    const g = new THREE.Group();
    const vak = mesh(new RoundedBoxGeometry(0.6, 0.62, 0.26, 5, 0.11), M.horcice);
    vak.position.set(0, 0.8, -0.47);
    g.add(vak);
    const kapsa = mesh(new RoundedBoxGeometry(0.42, 0.24, 0.08, 4, 0.04), M.horcice);
    kapsa.position.set(0, 0.68, -0.61);
    g.add(kapsa);
    const vika = mesh(new RoundedBoxGeometry(0.62, 0.2, 0.3, 4, 0.08), M.hneda);
    vika.position.set(0, 1.04, -0.46);
    g.add(vika);
    for (const s of [-1, 1]) {
      const popruh = mesh(new THREE.TorusGeometry(0.26, 0.03, 8, 24, Math.PI * 1.05), M.hneda);
      popruh.rotation.set(0, Math.PI / 2, Math.PI / 2 + 0.15);
      popruh.position.set(0.24 * s, 0.9, -0.08);
      popruh.scale.set(1.1, 1.25, 0.6);
      g.add(popruh);
      const predni = mesh(new RoundedBoxGeometry(0.07, 0.34, 0.03, 2, 0.012), M.hneda);
      predni.position.set(0.24 * s, 0.9, 0.375); predni.rotation.x = 0.28;
      g.add(predni);
      const prezka = mesh(new RoundedBoxGeometry(0.08, 0.045, 0.02, 2, 0.008), M.zlata, false);
      prezka.position.set(0.24 * s, 0.8, 0.405); prezka.rotation.x = 0.28;
      g.add(prezka);
    }
    trup.add(g);
    V.batoh = g;
  }
  // Pletená šála kolem krku s cípem
  {
    const g = new THREE.Group();
    const smycka = mesh(new THREE.TorusGeometry(0.2, 0.085, 16, 40), M.sala);
    smycka.rotation.x = Math.PI / 2 - 0.12; smycka.position.y = 1.12; smycka.scale.set(1.12, 1.05, 1);
    g.add(smycka);
    const cip = mesh(new RoundedBoxGeometry(0.15, 0.36, 0.05, 3, 0.02), M.sala);
    cip.position.set(0.12, 0.92, 0.37); cip.rotation.set(0.32, 0, 0.12);
    g.add(cip);
    for (let i = 0; i < 4; i++) {
      const strapec = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 6), M.sala, false);
      strapec.position.set(0.075 + i * 0.03, 0.72, 0.43); strapec.rotation.set(0.32, 0, 0.12);
      g.add(strapec);
    }
    trup.add(g);
    V.sala = g;
  }
  // Dalekohled na řemínku
  {
    const g = new THREE.Group();
    for (const s of [-1, 1]) {
      const tubus = mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.15, 20), M.kov);
      tubus.rotation.x = Math.PI / 2; tubus.position.set(0.062 * s, 0, 0);
      g.add(tubus);
      const sklo = mesh(new THREE.CircleGeometry(0.046, 20), M.sklo, false);
      sklo.position.set(0.062 * s, 0, 0.0765);
      g.add(sklo);
    }
    const most = mesh(new RoundedBoxGeometry(0.06, 0.05, 0.1, 2, 0.015), M.kov);
    g.add(most);
    g.position.set(-0.02, 0.84, 0.475); g.rotation.x = 0.25;
    trup.add(g);
    const remen = new THREE.Group();
    for (const x of [-1, 1]) {
      const r = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6), M.hneda, false);
      r.position.set(0.1 * x - 0.02, 0.97, 0.42); r.rotation.set(-0.25, 0, -0.35 * x);
      remen.add(r);
    }
    trup.add(remen);
    V.dalekohled = g;
    V.remen = remen;
  }
  // Medaile na hrudi (stuha a zlatý kotouč)
  {
    const g = new THREE.Group();
    const stuha = mesh(new RoundedBoxGeometry(0.08, 0.12, 0.012, 2, 0.006), M.stuha, false);
    stuha.position.y = 0.07;
    g.add(stuha);
    const kotouc = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.018, 28), M.zlata, false);
    kotouc.rotation.x = Math.PI / 2;
    g.add(kotouc);
    g.position.set(-0.24, 0.97, 0.43); g.rotation.x = 0.28; g.rotation.y = -0.2;
    trup.add(g);
    V.medaile = g;
  }
  // Věci v levé ruce: mapa, glóbus, zlatý glóbus
  {
    const mapa = new THREE.Group();
    const list = mesh(new THREE.PlaneGeometry(0.42, 0.3, 6, 1), M.mapa, false);
    // lehce zvlněný papír
    const p = list.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / 0.42) * Math.PI * 3) * 0.012);
    list.geometry.computeVertexNormals();
    mapa.add(list);
    const role = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.31, 12), M.mapa);
    role.position.x = 0.215;
    mapa.add(role);
    mapa.position.set(-0.12, 0.08, 0.15); mapa.rotation.set(0.55, -0.35, 0.1);
    leva.dlan.add(mapa);
    V.mapa = mapa;
    const globus = (mat: THREE.Material) => {
      const g = new THREE.Group();
      const k = mesh(new THREE.SphereGeometry(0.17, 40, 28), mat);
      k.rotation.set(0.35, -1.9, 0);
      g.add(k);
      const poledn = mesh(new THREE.TorusGeometry(0.19, 0.01, 8, 40, Math.PI * 1.2), M.zlata, false);
      poledn.rotation.set(0, Math.PI / 2, -0.6 + Math.PI * 0.5);
      g.add(poledn);
      g.position.set(0.0, 0.14, 0.07);
      leva.dlan.add(g);
      return g;
    };
    V.globus = globus(M.globus);
    V.zlatyGlobus = globus(M.zlatyGlobus);
    // Pas v pravé ruce
    const pas = mesh(new RoundedBoxGeometry(0.17, 0.23, 0.03, 2, 0.01), M.pas, false);
    pas.position.set(0.0, -0.08, 0.1); pas.rotation.set(-0.2, 0.4, -0.15);
    prava.dlan.add(pas);
    V.pas = pas;
  }

  return { koren, trup, krkKloub, hlava, oci, okoL, okoP, stastne, obocí, usmev, otevrene, smutne, leva, prava, V };
}
type Postava = ReturnType<typeof postav>;

function nastavVybavu(P: Postava, uroven: number) {
  const u = omez(Math.round(uroven) || 1, 1, MAX_UROVEN);
  const V = P.V;
  V.ksiltovka.visible = u < 5;
  V.klobouk.visible = u >= 5;
  V.batoh.visible = u >= 2;
  V.sala.visible = u >= 3;
  V.dalekohled.visible = V.remen.visible = u >= 4;
  V.mapa.visible = u === 6;
  V.globus.visible = u >= 7 && u < 11;
  V.zlatyGlobus.visible = u >= 11;
  V.pas.visible = u >= 8;
  V.medaile.visible = u >= 9;
  V.odznacky.visible = u >= 10;
  V.zlataStuha.visible = u >= 11;
  V.hvezda.visible = u >= 12;
  // Levá ruka drží věc před sebou, jinak visí volně
  P.leva.kloub.userData.drzi = u >= 6 ? 1 : 0;
  P.prava.kloub.userData.drzi = u >= 8 ? 1 : 0;
  return u;
}

function scena(M: Materialy) {
  const s = new THREE.Scene();
  const hemi = new THREE.HemisphereLight(0xfff4e6, 0xcdbd9f, 0.75);
  s.add(hemi);
  const klic = new THREE.DirectionalLight(0xfff0de, 2.4);
  klic.position.set(-1.6, 6, 3.6);
  klic.castShadow = true;
  klic.shadow.mapSize.set(1024, 1024);
  klic.shadow.camera.left = -1.6; klic.shadow.camera.right = 1.6; klic.shadow.camera.top = 2.8; klic.shadow.camera.bottom = -0.6;
  klic.shadow.camera.near = 1; klic.shadow.camera.far = 12;
  klic.shadow.bias = -0.0004; klic.shadow.normalBias = 0.02; klic.shadow.radius = 6;
  s.add(klic);
  const okraj = new THREE.DirectionalLight(0xffd6ae, 1.6);
  okraj.position.set(3.2, 3.2, -3.5);
  s.add(okraj);
  const vypln = new THREE.DirectionalLight(0xdfe8ff, 0.45);
  vypln.position.set(3, 1.5, 3);
  s.add(vypln);
  // Stín pod nohama: měkká skvrna + stín od světla
  const skvrna = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), M.stin);
  skvrna.rotation.x = -Math.PI / 2; skvrna.position.y = 0.002;
  s.add(skvrna);
  const podlaha = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShadowMaterial({ opacity: 0.07 }));
  podlaha.rotation.x = -Math.PI / 2; podlaha.receiveShadow = true;
  s.add(podlaha);
  return { s, skvrna };
}

function kamera(pohled: Pohled, pomer: number) {
  const k = new THREE.PerspectiveCamera(pohled === 'portret' ? 24 : 26, pomer, 0.1, 50);
  if (pohled === 'portret') { k.position.set(0, 2.25, 5.0); k.lookAt(0, 1.55, 0); }
  else { k.position.set(0, 2.45, 7.2); k.lookAt(0, 1.1, 0); }
  return k;
}

function renderer(platno: HTMLCanvasElement | undefined, zachovat = false) {
  const r = new THREE.WebGLRenderer({ canvas: platno, antialias: true, alpha: true, preserveDrawingBuffer: zachovat, powerPreference: 'low-power' });
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NeutralToneMapping;
  r.toneMappingExposure = 1.0;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  r.setClearColor(0x000000, 0);
  return r;
}

function prostredi(r: THREE.WebGLRenderer, s: THREE.Scene) {
  const pm = new THREE.PMREMGenerator(r);
  const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  s.environment = env;
  s.environmentIntensity = 0.55;
  pm.dispose();
  return env;
}

// ---------- Pohyb ----------
type Stav = { akce: Akce | null; od: number; delka: number; pohledX: number; pohledY: number; mrk: number; dalsiMrk: number; rozhled: number; rozhledCil: [number, number] };
const DELKY: Record<Akce, number> = { mavani: 2.0, radost: 1.6, smutek: 2.2, levelup: 2.2, kyvnuti: 0.9 };

function poza(P: Postava, st: Stav, cas: number, dt: number, uroven: number, klid: boolean) {
  const t = cas;
  const a = st.akce, ta = a ? omez((t - st.od) / st.delka, 0, 1) : 0;
  if (a && ta >= 1) st.akce = null;
  const h = (x: number) => (a ? hrb(ta, x, 0.25) : 0);

  // Dýchání a přešlapování
  const dech = klid ? 0 : Math.sin(t * 1.9);
  P.trup.scale.set(1 + dech * 0.006, 1 + dech * 0.011, 1 + dech * 0.006);
  P.koren.rotation.z = klid ? 0 : Math.sin(t * 0.8) * 0.012;
  P.koren.position.y = 0;
  P.koren.rotation.y = 0;

  // Rozhlížení: za myší, a když se nic neděje, občas samo
  if (!klid && t > st.rozhled) { st.rozhled = t + 2.5 + Math.random() * 3.5; st.rozhledCil = Math.random() < 0.35 ? [0, 0] : [(Math.random() - 0.5) * 0.9, (Math.random() - 0.3) * 0.5]; }
  const cilX = st.pohledX !== 0 || st.pohledY !== 0 ? st.pohledX : st.rozhledCil[0] * 0.6;
  const cilY = st.pohledX !== 0 || st.pohledY !== 0 ? st.pohledY : st.rozhledCil[1] * 0.6;
  const k = 1 - Math.exp(-dt * 5);
  let hlavaX = -cilY * 0.28 + (klid ? 0 : Math.sin(t * 1.9 + 0.6) * 0.012), hlavaZ = -cilX * 0.08;

  // Mrkání
  if (t > st.dalsiMrk) { st.mrk = t; st.dalsiMrk = t + 2.2 + Math.random() * 3.6 + (Math.random() < 0.15 ? -1.9 : 0); }
  const m = (t - st.mrk) / 0.16;
  const zavreni = m >= 0 && m <= 1 ? Math.sin(m * Math.PI) : 0;
  P.oci.scale.y = 1 - zavreni * 0.92;

  // Ruce v klidu: lehce visí, levá drží věc před tělem
  const drziL = P.leva.kloub.userData.drzi as number, drziP = P.prava.kloub.userData.drzi as number;
  const kyv = klid ? 0 : Math.sin(t * 1.9) * 0.03;
  let lZ = 0.2 + kyv, lX = drziL ? -0.75 : 0, lY = drziL ? -0.25 : 0;
  let pZ = -0.2 - kyv, pX = drziP ? -0.45 : 0, pY = drziP ? 0.25 : 0;
  let skok = 0, sklon = 0, otoceni = 0, mrknutiObrvy = 0, smutekObrvy = 0;
  let radost = false, smutny = false;

  if (a === 'mavani') {
    const w = h(0.18);
    pZ = pZ * (1 - w) + (-2.55 + Math.sin((t - st.od) * 11) * 0.32) * w;
    pX = pX * (1 - w) + -0.15 * w;
    hlavaZ += 0.1 * w;
    mrknutiObrvy = w;
  } else if (a === 'radost' || a === 'levelup') {
    const w = h(0.12);
    const faze = (t - st.od) * (a === 'levelup' ? 5.2 : 7.6);
    const sk = Math.max(0, Math.sin(faze));
    skok = sk * 0.22 * w;
    lZ = lZ * (1 - w) + (2.5 + Math.sin(faze) * 0.15) * w; lX *= 1 - w;
    pZ = pZ * (1 - w) + (-2.5 - Math.sin(faze) * 0.15) * w; pX *= 1 - w;
    if (a === 'levelup') otoceni = plynule(omez(ta / 0.55, 0, 1)) * Math.PI * 2;
    radost = w > 0.3;
    mrknutiObrvy = w;
  } else if (a === 'smutek') {
    const w = h(0.25, 0.3);
    sklon = 0.3 * w;
    lZ = lZ * (1 - w) + 0.08 * w; pZ = pZ * (1 - w) - 0.08 * w;
    smutekObrvy = w;
    smutny = w > 0.3;
  } else if (a === 'kyvnuti') {
    const w = h(0.2, 0.3);
    sklon = Math.sin(ta * Math.PI * 2) * 0.16 * w;
    mrknutiObrvy = w * 0.6;
  }

  // Doskok: při dopadu se postava trochu zplacatí
  P.koren.position.y = skok;
  const placka = skok < 0.02 && (a === 'radost' || a === 'levelup') ? 0.05 * h(0.12) : 0;
  P.koren.scale.set(1 + placka * 0.5, 1 - placka, 1 + placka * 0.5);
  P.koren.rotation.y = (P.koren.userData.natoceni ?? 0) + otoceni;
  hlavaX += sklon;
  P.krkKloub.rotation.y += (cilX * 0.55 - P.krkKloub.rotation.y) * k;
  P.krkKloub.rotation.x += (hlavaX - P.krkKloub.rotation.x) * k;
  P.krkKloub.rotation.z += (hlavaZ - P.krkKloub.rotation.z) * k;
  P.trup.rotation.y += (cilX * 0.16 - P.trup.rotation.y) * k;

  const lk = 1 - Math.exp(-dt * 12);
  P.leva.kloub.rotation.z += (lZ - P.leva.kloub.rotation.z) * lk;
  P.leva.kloub.rotation.x += (lX - P.leva.kloub.rotation.x) * lk;
  P.leva.kloub.rotation.y += (lY - P.leva.kloub.rotation.y) * lk;
  P.prava.kloub.rotation.z += (pZ - P.prava.kloub.rotation.z) * lk;
  P.prava.kloub.rotation.x += (pX - P.prava.kloub.rotation.x) * lk;
  P.prava.kloub.rotation.y += (pY - P.prava.kloub.rotation.y) * lk;

  // Obličej
  P.oci.visible = !radost;
  P.stastne.visible = radost;
  P.otevrene.visible = radost || (a === 'mavani' && h(0.18) > 0.5);
  P.usmev.visible = !P.otevrene.visible && !smutny;
  P.smutne.visible = smutny;
  P.obocí.forEach((o, i) => {
    const s = i === 0 ? -1 : 1;
    o.children[0].position.y = mrknutiObrvy * 0.03;
    o.rotation.z = (o.userData.rz0 ?? (o.userData.rz0 = o.rotation.z)) - s * (smutekObrvy * 0.3 - mrknutiObrvy * 0.06);
  });
  void uroven;
}

// ---------- Veřejné ----------
let sdilenyRenderer: THREE.WebGLRenderer | null = null;
let sdileneMaterialy: Materialy | null = null;

/** Živý maskot do prvku el (vyplní ho celý). */
export function vytvorMaskota(el: HTMLElement, volby: { uroven: number; pohled?: Pohled; interaktivni?: boolean; uvitani?: boolean; natoceni?: number }): Maskot {
  const pohled = volby.pohled ?? 'cely';
  const cv = document.createElement('canvas');
  cv.className = 'maskot__platno';
  cv.style.cssText = 'display:block;width:100%;height:100%;touch-action:manipulation;';
  el.appendChild(cv);
  const r = renderer(cv);
  r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const M = materialy();
  const { s } = scena(M);
  const env = prostredi(r, s);
  const P = postav(M);
  s.add(P.koren);
  P.koren.userData.natoceni = volby.natoceni ?? 0.32;
  let u = nastavVybavu(P, volby.uroven);
  const k = kamera(pohled, 1);
  const klid = klidne();

  // Hvězdičky: trvalá záře u Legendy a výbuch při nové úrovni
  const zare = new THREE.Group();
  const hvezdy: { sp: THREE.Sprite; a: number; r: number; y: number; v: number }[] = [];
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(M.hvezdicka);
    sp.scale.setScalar(0.12 + Math.random() * 0.1);
    zare.add(sp);
    hvezdy.push({ sp, a: Math.random() * Math.PI * 2, r: 0.85 + Math.random() * 0.35, y: 0.3 + Math.random() * 1.9, v: 0.25 + Math.random() * 0.35 });
  }
  s.add(zare);
  let vybuch = -10;

  const st: Stav = { akce: null, od: 0, delka: 1, pohledX: 0, pohledY: 0, mrk: -1, dalsiMrk: 1.2, rozhled: 3, rozhledCil: [0, 0] };
  let posledni = performance.now();
  let cas = 0;
  const akce = (a: Akce) => { st.akce = a; st.od = cas; st.delka = DELKY[a]; if (a === 'levelup') vybuch = cas; };

  function velikost() {
    const w = Math.max(1, el.clientWidth), h = Math.max(1, el.clientHeight);
    r.setSize(w, h, false);
    k.aspect = w / h;
    // Celá postava se musí vejít i do úzkého prvku
    const zaklad = pohled === 'portret' ? 24 : 26;
    k.fov = k.aspect < 0.62 ? zaklad * (0.62 / k.aspect) : zaklad;
    k.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(velikost);
  ro.observe(el);
  velikost();

  let viditelny = true, bezi = false, raf = 0;
  const io = new IntersectionObserver(([e]) => { viditelny = e.isIntersecting; spust(); }, { rootMargin: '80px' });
  io.observe(el);
  const naSkryti = () => spust();
  document.addEventListener('visibilitychange', naSkryti);

  function snimek() {
    const ted = performance.now(), dt = Math.min(0.05, (ted - posledni) / 1000); posledni = ted;
    cas += dt;
    poza(P, st, cas, dt, u, klid);
    const legenda = u >= MAX_UROVEN, odVybuchu = cas - vybuch;
    zare.visible = legenda || odVybuchu < 1.6;
    hvezdy.forEach((hv, i) => {
      const a = hv.a + cas * hv.v;
      let rr = hv.r, op = legenda ? 0.55 + Math.sin(cas * 2 + i) * 0.35 : 0;
      if (odVybuchu < 1.6) { const q = odVybuchu / 1.6; rr = 0.4 + q * 1.4; op = Math.max(op, 1 - q); }
      hv.sp.position.set(Math.cos(a) * rr, hv.y + (odVybuchu < 1.6 ? odVybuchu * 0.3 : Math.sin(cas + i) * 0.05), Math.sin(a) * rr * 0.6);
      (hv.sp.material as THREE.SpriteMaterial).opacity = 1;
      hv.sp.visible = op > 0.05;
      hv.sp.scale.setScalar((0.1 + (i % 3) * 0.05) * (0.6 + op * 0.6));
    });
    r.render(s, k);
  }
  function smycka() {
    if (!bezi) return;
    // Obrazovka hry se překreslila a maskot z ní zmizel: uklidit, ať nezůstane viset WebGL
    if (!el.isConnected) { api.znic(); return; }
    snimek();
    raf = requestAnimationFrame(smycka);
  }
  function spust() {
    const ma = viditelny && document.visibilityState === 'visible';
    if (ma && !bezi) { bezi = true; posledni = performance.now(); raf = requestAnimationFrame(smycka); }
    else if (!ma && bezi) { bezi = false; cancelAnimationFrame(raf); }
  }
  snimek();
  spust();

  // Myš: hlava se otáčí za kurzorem kdekoli na stránce, klepnutí na maskota = zamávání nebo radost
  const naPohyb = (e: PointerEvent) => {
    const b = el.getBoundingClientRect();
    const cx = b.left + b.width / 2, cy = b.top + b.height * (pohled === 'portret' ? 0.4 : 0.3);
    st.pohledX = omez((e.clientX - cx) / Math.max(300, innerWidth / 2), -1, 1);
    st.pohledY = omez(-(e.clientY - cy) / Math.max(300, innerHeight / 2), -1, 1);
  };
  const naOdchod = () => { st.pohledX = 0; st.pohledY = 0; };
  if (volby.interaktivni !== false && matchMedia('(pointer: fine)').matches) {
    addEventListener('pointermove', naPohyb, { passive: true });
    document.documentElement.addEventListener('pointerleave', naOdchod);
  }
  let posledniKlik = 0;
  const naKlik = () => { if (st.akce) return; akce(posledniKlik++ % 3 === 2 ? 'radost' : 'mavani'); };
  if (volby.interaktivni !== false) { cv.addEventListener('click', naKlik); cv.style.cursor = 'pointer'; }
  if (volby.uvitani && !klid) setTimeout(() => akce('mavani'), 450);

  let zniceno = false;
  const api: Maskot = {
    akce: (a) => { if (!klid || a === 'levelup') akce(a); },
    uroven: (n, sOslavou) => { const nova = nastavVybavu(P, n); if (sOslavou && nova > u) akce('levelup'); u = nova; },
    znic: () => {
      if (zniceno) return;
      zniceno = true;
      bezi = false; cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', naSkryti);
      removeEventListener('pointermove', naPohyb);
      document.documentElement.removeEventListener('pointerleave', naOdchod);
      s.traverse((o) => { if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose(); });
      Object.values(M).forEach((m) => (Array.isArray(m) ? m : [m]).forEach((x: any) => { x.map?.dispose?.(); x.normalMap?.dispose?.(); x.dispose?.(); }));
      env.dispose();
      r.dispose();
      cv.remove();
    },
  };
  return api;
}

/** Statický snímek maskota (PNG jako data URL), třeba pro výrobu obrázků do public/maskot/. */
export function snimek(uroven: number, o: { sirka: number; vyska: number; pohled?: Pohled; vyraz?: 'normal' | 'radost'; natoceni?: number }) {
  sdilenyRenderer ??= renderer(undefined, true);
  sdileneMaterialy ??= materialy();
  const r = sdilenyRenderer, M = sdileneMaterialy;
  r.setPixelRatio(1);
  r.setSize(o.sirka, o.vyska, false);
  const { s } = scena(M);
  const env = prostredi(r, s);
  const P = postav(M);
  s.add(P.koren);
  P.koren.userData.natoceni = o.natoceni ?? 0.3;
  const u = nastavVybavu(P, uroven);
  const k = kamera(o.pohled ?? 'cely', o.sirka / o.vyska);
  const st: Stav = { akce: null, od: 0, delka: 1, pohledX: 0.18, pohledY: 0.05, mrk: -10, dalsiMrk: 99, rozhled: 99, rozhledCil: [0, 0] };
  if (o.vyraz === 'radost') { st.akce = 'radost'; st.od = -0.4; st.delka = DELKY.radost; }
  for (let i = 0; i < 60; i++) poza(P, st, i / 60, 1 / 60, u, true);
  r.render(s, k);
  const url = r.domElement.toDataURL('image/png');
  s.traverse((x) => { if ((x as THREE.Mesh).geometry) (x as THREE.Mesh).geometry.dispose(); });
  env.dispose();
  return url;
}
