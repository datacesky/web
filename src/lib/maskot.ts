// Maskot data.cesky: lev Václav, sedící lev se dvojitým ocasem jako ve znaku (three.js).
// Tvar je 3D model public/maskot/lev.bin (vyrábí ho skripty/maskot-lev.mjs ze „sochy“ poskládané z hladkých tvarů).
// S úrovní hráče lev roste (RUST): lvíče bez hřívy, mladý lev, dospělý lev s tmavnoucí hřívou, na úrovni 12 král s korunou.
// Dýchá, mrká, cuká ušima, hýbe ocasem a otáčí hlavu za myší; umí pozdravit, zařvat radostí a posmutnět (akce()).
// Velké plochy (rozcestník her, konec hry) mají živou scénu (vytvorMaskota), malé obrázky (žebříček, proměny,
// úvod webu) jsou předem vyrenderované snímky v public/maskot/ (vyrábí je stránka /ladeni/maskot/ přes snimek()).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { MAX_UROVEN, JMENO, type Pohled } from './maskot-data';
export { PROMENY, MAX_UROVEN, obrazekMaskota } from './maskot-data';

export type Akce = 'mavani' | 'radost' | 'smutek' | 'levelup' | 'kyvnuti';
export type Maskot = {
  akce: (a: Akce) => void;
  uroven: (n: number, sOslavou?: boolean) => void;
  znic: () => void;
};

// Růst podle úrovně: [měřítko těla, měřítko hlavy (lvíče má hlavu větší), velikost hřívy (0 = žádná), tmavost hřívy, koruna]
const RUST: [number, number, number, number, boolean][] = [
  [0.64, 1.22, 0, 0, false], [0.7, 1.17, 0, 0, false], [0.76, 1.12, 0.66, 0, false], [0.81, 1.09, 0.74, 0.1, false],
  [0.86, 1.06, 0.8, 0.2, false], [0.9, 1.04, 0.85, 0.3, false], [0.93, 1.02, 0.89, 0.4, false], [0.96, 1.01, 0.93, 0.5, false],
  [0.98, 1, 0.97, 0.6, false], [1, 1, 1, 0.7, false], [1, 1, 1.04, 0.85, false], [1, 1, 1.06, 0.95, true],
];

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

// Jemná srst: normálová mapa z krátkých svislých tahů (chloupky), opakuje se po povrchu
function srstNormala() {
  const N = 256;
  let s = 7;
  const nahoda = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const c = platno(N, N, (x) => {
    const img = x.createImageData(N, N);
    const h = new Float32Array(N * N);
    for (let i = 0; i < 2600; i++) {
      const sx = nahoda() * N, sy = nahoda() * N, d = 6 + nahoda() * 10, a = Math.PI / 2 + (nahoda() - 0.5) * 0.5;
      for (let k = 0; k < d; k++) { const px = Math.floor(sx + Math.cos(a) * k) & (N - 1), py = Math.floor(sy + Math.sin(a) * k) & (N - 1); h[py * N + px] += 0.5; }
    }
    for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) {
      const dx = h[y * N + ((i + 1) & (N - 1))] - h[y * N + ((i - 1) & (N - 1))];
      const dy = h[((y + 1) & (N - 1)) * N + i] - h[((y - 1) & (N - 1)) * N + i];
      const k = (y * N + i) * 4;
      img.data[k] = 128 - dx * 40; img.data[k + 1] = 128 - dy * 40; img.data[k + 2] = 255; img.data[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
  });
  const t = textura(c, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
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
const texturaStinu = () => textura(platno(128, 128, (x) => {
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(27,42,74,0.45)'); g.addColorStop(0.6, 'rgba(27,42,74,0.14)'); g.addColorStop(1, 'rgba(27,42,74,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
}));

// Ostré detaily obličeje: čenich, nozdry, pysky, tečky vousů, tmavé linky očí. Násobí se s barvou srsti (bílá = beze změny).
function texturaObliceje(o: Oblicej) {
  const N = 1024, k = N / OB_W;
  const X = (x: number) => (x + OB_W / 2) * k, Y = (y: number) => (OB_Y + OB_W - y) * k;
  return textura(platno(N, N, (c) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, N, N);
    const tmava = '#2a1810';
    c.lineCap = 'round'; c.lineJoin = 'round';
    // oči: tmavá mandle a slzná linka dolů k čumáku
    for (const s of [-1, 1]) {
      const cx = X(o.oko[0] * s), cy = Y(o.oko[1]);
      c.save();
      c.translate(cx, cy); c.rotate(0.16 * s);
      c.fillStyle = tmava;
      c.beginPath(); c.ellipse(0, 0, o.okoR[0] * k * 1.0, o.okoR[1] * k * 1.12, 0, 0, Math.PI * 2); c.fill();
      // prodloužený vnitřní koutek
      const sl = c.createLinearGradient(0, 0, 0, o.okoR[1] * k * 1.9);
      sl.addColorStop(0, 'rgba(42,24,16,0.7)'); sl.addColorStop(1, 'rgba(42,24,16,0)');
      c.beginPath(); c.moveTo(-s * o.okoR[0] * k * 0.85, o.okoR[1] * k * 0.3);
      c.quadraticCurveTo(-s * o.okoR[0] * k * 1.05, o.okoR[1] * k * 1.1, -s * o.okoR[0] * k * 1.02, o.okoR[1] * k * 1.9);
      c.lineWidth = 0.003 * k; c.strokeStyle = sl; c.stroke();
      c.restore();
    }
    // čenich: tmavý spodní okraj a nozdry
    const nx = X(o.nos[0]), ny = Y(o.nos[1]), rx = o.nosR[0] * k, ry = o.nosR[1] * k;
    c.strokeStyle = tmava; c.lineWidth = 0.0045 * k;
    c.beginPath(); c.ellipse(nx, ny, rx * 0.98, ry * 0.95, 0, Math.PI * 0.08, Math.PI * 0.92); c.stroke();
    c.fillStyle = tmava;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(nx + s * rx * 0.5, ny + ry * 0.5, rx * 0.2, ry * 0.22, s * 0.6, 0, Math.PI * 2);
      c.fill();
    }
    // rýha pod nosem a pysky po spodním okraji polštářků vousů
    const ret = Y(o.ret);
    c.lineWidth = 0.004 * k;
    c.beginPath(); c.moveTo(nx, ny + ry * 0.9); c.lineTo(nx, ret); c.stroke();
    for (const s of [-1, 1]) {
      const px = X(o.polstar[0] * s), py = Y(o.polstar[1]), prx = o.polstarR[0] * k, pry = o.polstarR[1] * k;
      c.beginPath(); c.moveTo(nx, ret);
      for (let i = 0; i <= 24; i++) {
        const t = -Math.PI / 2 - 0.95 + (i / 24) * 1.3;
        c.lineTo(px + Math.cos(t) * prx * 1.02 * s, py - Math.sin(t) * pry * 1.04);
      }
      // koutek úst klesá dolů: vážný výraz
      c.quadraticCurveTo(px + prx * 0.75 * s, py + pry * 1.15, px + prx * 0.95 * s, py + pry * 1.45);
      c.lineWidth = 0.0042 * k; c.stroke();
      // tečky vousů ve čtyřech řadách
      c.fillStyle = 'rgba(42,24,16,0.8)';
      for (let r = 0; r < 4; r++) for (let j = 0; j < 4 + (r % 2); j++) {
        const u = 0.25 + j * 0.15 + (r % 2) * 0.06, v = 0.15 + r * 0.16;
        c.beginPath(); c.arc(px + s * prx * (u - 0.5) * 1.3, py - pry * (0.25 - v) * 1.5, 0.0024 * k, 0, Math.PI * 2); c.fill();
      }
    }
  }));
}
const OKO_PROTAZENI = 1.32;
// Oko: jantarová duhovka s paprsky, kulatá zornice (lev nemá štěrbinu)
function texturaOka() {
  return textura(platno(256, 256, (c) => {
    c.fillStyle = '#24150c'; c.fillRect(0, 0, 256, 256);
    c.translate(128, 128); c.scale(1 / OKO_PROTAZENI, 1); c.translate(-128, -128);
    const g = c.createRadialGradient(128, 128, 20, 128, 128, 92);
    g.addColorStop(0, '#f0c460'); g.addColorStop(0.45, '#cf9032'); g.addColorStop(0.85, '#8f561b'); g.addColorStop(1, '#3a2010');
    c.fillStyle = g; c.beginPath(); c.arc(128, 128, 92, 0, Math.PI * 2); c.fill();
    for (let i = 0; i < 70; i++) {
      const a = (i / 70) * Math.PI * 2 + Math.sin(i * 7.3) * 0.04;
      c.strokeStyle = i % 2 ? 'rgba(120,70,20,0.35)' : 'rgba(255,225,150,0.25)';
      c.lineWidth = 2;
      c.beginPath(); c.moveTo(128 + Math.cos(a) * 34, 128 + Math.sin(a) * 34); c.lineTo(128 + Math.cos(a) * 90, 128 + Math.sin(a) * 90); c.stroke();
    }
    c.fillStyle = '#080503'; c.beginPath(); c.arc(128, 128, 34, 0, Math.PI * 2); c.fill();
  }));
}
// Srst v shaderu: normálová mapa chloupků promítnutá ze tří stran (model nemá UV pro srst)
function pridejSrst(m: THREE.MeshPhysicalMaterial, mapa: THREE.Texture, meritko: number, sila: number) {
  m.customProgramCacheKey = () => 'srst';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.srstMapa = { value: mapa };
    sh.uniforms.srstMeritko = { value: meritko };
    sh.uniforms.srstSila = { value: sila };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float srstMaska;\nvarying float vSrstMaska;\nvarying vec3 vSrstPos;\nvarying vec3 vSrstN;\nvarying mat3 vSrstNM;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSrstPos = position; vSrstN = normal; vSrstNM = normalMatrix; vSrstMaska = srstMaska;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D srstMapa;\nuniform float srstMeritko;\nuniform float srstSila;\nvarying float vSrstMaska;\nvarying vec3 vSrstPos;\nvarying vec3 vSrstN;\nvarying mat3 vSrstNM;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec3 n0 = normalize(vSrstN);
        vec3 w = pow(abs(n0), vec3(4.0)); w /= (w.x + w.y + w.z);
        vec2 ax = texture2D(srstMapa, vSrstPos.zy * srstMeritko).xy * 2.0 - 1.0;
        vec2 ay = texture2D(srstMapa, vSrstPos.xz * srstMeritko).xy * 2.0 - 1.0;
        vec2 az = texture2D(srstMapa, vSrstPos.xy * srstMeritko).xy * 2.0 - 1.0;
        vec3 p = vec3(0.0, ax.y, ax.x) * w.x + vec3(ay.x, 0.0, ay.y) * w.y + vec3(az.x, az.y, 0.0) * w.z;
        normal = normalize(vSrstNM * normalize(n0 + p * srstSila * vSrstMaska));
      }`);
  };
}

// ---------- Model ----------
type V3 = [number, number, number];
type Oblicej = { nos: V3; nosR: V3; oko: V3; okoR: V3; polstar: V3; polstarR: V3; ret: number };
type Model = { dily: Record<string, THREE.BufferGeometry>; k: { hlava: V3; hriva: V3; krk: V3; oko: V3; meritkoHlavy: number; celist: V3; tlama: V3; ucho: V3; koruna: V3; spicka: V3; oblicej: Oblicej } };

// Textura obličeje se promítá zepředu: čtverec x ∈ ±OB_W/2, y ∈ OB_Y…OB_Y+OB_W (v souřadnicích modelu)
const OB_W = 0.46, OB_Y = 1.4, OB_Z = 0.4;
let model: Promise<Model> | null = null;
function nactiModel(): Promise<Model> {
  model ??= (async () => {
    const [buf] = await Promise.all([
      fetch('/maskot/lev.bin').then((r) => { if (!r.ok) throw new Error('lev.bin'); return r.arrayBuffer(); }),
      MeshoptDecoder.ready,
    ]);
    const delka = new DataView(buf).getUint32(0, true);
    const hl = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, delka)));
    const data = new Uint8Array(buf, 4 + delka);
    const dily: Record<string, THREE.BufferGeometry> = {};
    for (const d of hl.dily) {
      const dekoduj = <T extends Uint16Array | Int8Array | Uint8Array>(k: string, velikost: number, out: T) => {
        const [o, l] = d[k];
        MeshoptDecoder.decodeVertexBuffer(new Uint8Array(out.buffer), d.pocet, velikost, data.subarray(o, o + l));
        return out;
      };
      const q = dekoduj('pos', 8, new Uint16Array(d.pocet * 4));
      const pos = new Float32Array(d.pocet * 3);
      for (let i = 0; i < d.pocet; i++) for (let j = 0; j < 3; j++) pos[i * 3 + j] = d.kvadr[j] + (q[i * 4 + j] / 65535) * d.kvadr[j + 3];
      const n4 = dekoduj('nor', 4, new Int8Array(d.pocet * 4));
      const col = dekoduj('col', 4, new Uint8Array(d.pocet * 4));
      // barvy jsou uložené v sRGB, three.js počítá v lineárním prostoru
      const lin = new Float32Array(d.pocet * 3);
      const c = new THREE.Color();
      for (let i = 0; i < d.pocet; i++) { c.setRGB(col[i * 4] / 255, col[i * 4 + 1] / 255, col[i * 4 + 2] / 255, THREE.SRGBColorSpace); lin[i * 3] = c.r; lin[i * 3 + 1] = c.g; lin[i * 3 + 2] = c.b; }
      const n3 = new Float32Array(d.pocet * 3);
      for (let i = 0; i < d.pocet; i++) {
        const x = n4[i * 4] / 127, y = n4[i * 4 + 1] / 127, z = n4[i * 4 + 2] / 127, l = Math.hypot(x, y, z) || 1;
        n3[i * 3] = x / l; n3[i * 3 + 1] = y / l; n3[i * 3 + 2] = z / l;
      }
      const idx = new Uint32Array(d.indexu);
      const [o, l] = d.idx;
      MeshoptDecoder.decodeIndexBuffer(new Uint8Array(idx.buffer), d.indexu, 4, data.subarray(o, o + l));
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(n3, 3));
      g.setAttribute('color', new THREE.BufferAttribute(lin, 3));
      const maska = new Float32Array(d.pocet);
      for (let i = 0; i < d.pocet; i++) maska[i] = col[i * 4 + 3] / 255;
      g.setAttribute('srstMaska', new THREE.BufferAttribute(maska, 1));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      if (d.nazev === 'hlava') {
        const uv = new Float32Array(d.pocet * 2);
        for (let i = 0; i < d.pocet; i++) {
          const x = pos[i * 3], vpredu = pos[i * 3 + 2] >= OB_Z;
          // zadní část hlavy dostane bílý okraj textury ve stejné výšce (detaily se nepromítnou dozadu)
          uv[i * 2] = vpredu ? omez((x + OB_W / 2) / OB_W, 0, 1) : x < 0 ? 0 : 1;
          uv[i * 2 + 1] = omez((pos[i * 3 + 1] - OB_Y) / OB_W, 0, 1);
        }
        g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      }
      g.computeBoundingSphere();
      dily[d.nazev] = g;
    }
    return { dily, k: hl.kotvy };
  })();
  model.catch(() => { model = null; });
  return model;
}

type Materialy = ReturnType<typeof materialy>;
function materialy(D: Model) {
  const chlupy = srstNormala();
  const fyz = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(o);
  const srst = (o: THREE.MeshPhysicalMaterialParameters = {}, meritko = 3, sila = 0.5) => {
    const m = fyz({ vertexColors: true, roughness: 0.82, sheen: 0.7, sheenColor: new THREE.Color(0xffe2b8), sheenRoughness: 0.55, ...o });
    pridejSrst(m, chlupy, meritko, sila);
    return m;
  };
  return {
    chlupy,
    srst: srst(),
    hlava: srst({ map: texturaObliceje(D.k.oblicej) }, 4, 0.35),
    hriva: srst({ roughness: 0.88, sheen: 0.8, sheenColor: new THREE.Color(0xd9a76a), sheenRoughness: 0.5 }, 2.5, 0.5),
    oko: fyz({ map: texturaOka(), roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }),
    vicko: fyz({ color: 0xa87a46, roughness: 0.85, sheen: 0.6, sheenColor: new THREE.Color(0xffe2b8) }),
    lesk: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }),
    tlama: fyz({ color: 0x4a1f1c, roughness: 0.6 }),
    jazyk: fyz({ color: 0xc8676a, roughness: 0.45, clearcoat: 0.4 }),
    zuby: fyz({ color: 0xf7f1e4, roughness: 0.3, clearcoat: 0.6 }),
    vousy: new THREE.LineBasicMaterial({ color: 0xfbf6ee, transparent: true, opacity: 0.7 }),
    zlata: fyz({ color: 0xe9b347, metalness: 1, roughness: 0.26 }),
    kamenCerveny: fyz({ color: 0xc8202c, roughness: 0.1, clearcoat: 1 }),
    kamenModry: fyz({ color: 0x1d4f9c, roughness: 0.1, clearcoat: 1 }),
    hvezdicka: new THREE.SpriteMaterial({ map: texturaHvezdicky(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    stin: new THREE.MeshBasicMaterial({ map: texturaStinu(), transparent: true, depthWrite: false }),
  };
}

function mesh(g: THREE.BufferGeometry, m: THREE.Material, stin = true) {
  const x = new THREE.Mesh(g, m);
  x.castShadow = stin; x.receiveShadow = true;
  return x;
}

function postav(M: Materialy, D: Model) {
  const koren = new THREE.Group(); // tlapy na y = 0
  const trup = new THREE.Group();
  koren.add(trup);
  trup.add(mesh(D.dily.telo, M.srst));

  const K = D.k, S = K.meritkoHlavy;
  const v = (p: V3) => new THREE.Vector3(...p);
  // Hlava (a hříva) se otáčí v krku
  const KRK = v(K.krk);
  const krkKloub = new THREE.Group();
  krkKloub.position.copy(KRK);
  trup.add(krkKloub);
  const hlava = new THREE.Group();
  hlava.position.copy(KRK).negate();
  krkKloub.add(hlava);
  // měřítko hlavy (lvíče má větší) kolem spodku hlavy
  const STRED = v(K.hlava);
  const hlavaMer = new THREE.Group();
  hlavaMer.position.copy(STRED);
  const hl = new THREE.Group();
  hl.position.copy(STRED).negate();
  hlavaMer.add(hl);
  hlava.add(hlavaMer);
  hl.add(mesh(D.dily.hlava, M.hlava));

  // Čelist s kloubem vzadu; za ní tmavá tlama, jazyk a zuby (vidět jen při řevu)
  const celist = new THREE.Group();
  celist.position.copy(v(K.celist));
  const celistMesh = mesh(D.dily.celist, M.srst, false);
  celistMesh.position.copy(celist.position).negate();
  celist.add(celistMesh);
  const jazyk = mesh(new THREE.SphereGeometry(1, 20, 12), M.jazyk, false);
  jazyk.scale.set(0.055 * S, 0.016 * S, 0.08 * S); jazyk.position.set(0, -0.012 * S, 0.1 * S);
  celist.add(jazyk);
  for (const s of [-1, 1]) {
    const tesak = mesh(new THREE.ConeGeometry(0.01 * S, 0.036 * S, 10), M.zuby, false);
    tesak.position.set(0.036 * s * S, 0.004 * S, 0.165 * S);
    celist.add(tesak);
  }
  hl.add(celist);
  const TL = v(K.tlama);
  const tlama = mesh(new THREE.SphereGeometry(1, 24, 16), M.tlama, false);
  tlama.scale.set(0.08 * S, 0.042 * S, 0.1 * S); tlama.position.copy(TL);
  hl.add(tlama);
  for (const s of [-1, 1]) {
    const tesak = mesh(new THREE.ConeGeometry(0.011 * S, 0.045 * S, 10), M.zuby, false);
    tesak.position.set(0.038 * s * S, TL.y - 0.004, TL.z + 0.076 * S); tesak.rotation.x = Math.PI;
    hl.add(tesak);
  }

  // Oči: koule s jantarovou duhovkou zasazená do důlku, horní víčko při mrknutí sjede dolů
  const RB = 0.041 * S;
  const kouleOka = new THREE.SphereGeometry(RB, 32, 24);
  {
    const p = kouleOka.getAttribute('position'), uv = kouleOka.getAttribute('uv');
    for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * RB), 0.5 + p.getY(i) / (2 * RB));
  }
  const vicko = new THREE.SphereGeometry(RB * 1.06, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const oci: THREE.Group[] = [], vicka: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(K.oko[0] * s, K.oko[1], K.oko[2]);
    g.lookAt(new THREE.Vector3(0.32 * s, K.oko[1] + 0.03, 2.4));
    g.translateZ(-0.008 * S);
    // koule je protažená do mandle a vnějším koutkem natočená nahoru
    const mandle = new THREE.Group();
    mandle.rotation.z = 0.16 * s;
    mandle.scale.set(OKO_PROTAZENI, 1, 1);
    const koule = mesh(kouleOka, M.oko, false);
    const v = mesh(vicko, M.vicko, false);
    mandle.add(koule, v);
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.004 * S, 8, 6), M.lesk);
    l.position.set(-0.014 * s * S, 0.008 * S, RB * 0.97);
    g.add(mandle, l);
    hl.add(g);
    oci.push(g); vicka.push(v);
  }

  // Vousy: tenké světlé chlupy z polštářků
  {
    const O = K.oblicej, body: number[] = [];
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
      const y = O.polstar[1] + (0.012 - i * 0.008) * S, x = (O.polstar[0] + (0.02 + (i % 3) * 0.012) * S) * s, z = O.polstar[2] + 0.03 * S;
      const dx = (0.17 + (i % 3) * 0.03) * s, dy = -0.015 - i * 0.012;
      for (let j = 0; j < 6; j++) {
        const t0 = j / 6, t1 = (j + 1) / 6;
        const bod = (t: number) => [x + dx * t, y + dy * t - 0.03 * t * t, z - 0.06 * t];
        body.push(...bod(t0), ...bod(t1));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(body, 3));
    hl.add(new THREE.LineSegments(g, M.vousy));
  }

  // Uši (jeden model ucha, zrcadlený)
  const usi: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const k = new THREE.Group();
    k.position.set(K.ucho[0] * s, K.ucho[1], K.ucho[2]);
    k.rotation.set(-0.15, 0.45 * s, -0.35 * s);
    k.scale.setScalar(S);
    const u = mesh(D.dily.ucho, M.srst);
    if (s < 0) u.scale.x = -1;
    k.add(u);
    hl.add(k);
    usi.push(k);
  }

  // Hříva: roste s úrovní kolem svého středu
  const MS = v(K.hriva);
  const hrivaMer = new THREE.Group();
  hrivaMer.position.copy(MS);
  const hrivaMesh = mesh(D.dily.hriva, M.hriva);
  hrivaMesh.position.copy(MS).negate();
  hrivaMer.add(hrivaMesh);
  hlava.add(hrivaMer);

  // Koruna jako ve znaku (král, úroveň 12)
  const koruna = new THREE.Group();
  {
    koruna.add(mesh(new THREE.CylinderGeometry(0.17, 0.155, 0.07, 48, 1, true), M.zlata));
    for (const y of [-0.035, 0.035]) {
      const lem = mesh(new THREE.TorusGeometry(y < 0 ? 0.156 : 0.17, 0.008, 8, 48), M.zlata);
      lem.rotation.x = Math.PI / 2; lem.position.y = y;
      koruna.add(lem);
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
      const hrot = mesh(new THREE.ConeGeometry(0.032, 0.09, 4), M.zlata);
      hrot.position.set(Math.cos(a) * 0.165, 0.078, Math.sin(a) * 0.165);
      hrot.rotation.y = -a;
      const kul = mesh(new THREE.SphereGeometry(0.014, 10, 8), M.zlata);
      kul.position.set(Math.cos(a) * 0.165, 0.13, Math.sin(a) * 0.165);
      const kamen = mesh(new THREE.SphereGeometry(0.013, 10, 8), i % 2 ? M.kamenModry : M.kamenCerveny, false);
      kamen.position.set(Math.cos(a) * 0.172, 0, Math.sin(a) * 0.172);
      koruna.add(hrot, kul, kamen);
    }
    koruna.position.copy(v(K.koruna));
    koruna.rotation.set(-0.12, 0, 0.05);
    koruna.scale.setScalar(1.15);
    hlava.add(koruna);
  }

  // Dvojitý ocas jako ve znaku: leží kolem boku k předním tlapám, špička s rozdvojenými střapci se hýbe zvlášť
  trup.add(mesh(D.dily.ocas, M.srst));
  const ocas = new THREE.Group();
  ocas.position.copy(v(K.spicka));
  const spicka = mesh(D.dily.spicka, M.srst);
  spicka.position.copy(ocas.position).negate();
  ocas.add(spicka);
  trup.add(ocas);

  return { koren, trup, krkKloub, hlavaMer, celist, oci, vicka, usi, hrivaMer, koruna, ocas };
}
type Postava = ReturnType<typeof postav>;

function nastavRust(P: Postava, M: Materialy, uroven: number) {
  const u = omez(Math.round(uroven) || 1, 1, MAX_UROVEN);
  const [telo, hlava, hriva, tmavost, koruna] = RUST[u - 1];
  P.koren.scale.setScalar(telo);
  P.hlavaMer.scale.setScalar(hlava);
  P.hrivaMer.visible = hriva > 0;
  P.hrivaMer.userData.zaklad = hriva || 1;
  P.hrivaMer.scale.setScalar(hriva || 1);
  // mladá hříva je světlá a zlatavá, s věkem tmavne
  M.hriva.color.setRGB(1.15 - tmavost * 0.5, 1.12 - tmavost * 0.56, 1.08 - tmavost * 0.6);
  P.koruna.visible = koruna;
  P.koruna.position.y = P.hrivaMer.position.y + (P.koruna.userData.y0 ??= P.koruna.position.y - P.hrivaMer.position.y) * (hriva || 1);
  return u;
}

function scena(M: Materialy) {
  const s = new THREE.Scene();
  s.add(new THREE.HemisphereLight(0xfff4e6, 0xcdbd9f, 0.75));
  const klic = new THREE.DirectionalLight(0xfff0de, 2.4);
  klic.position.set(-1.8, 5.5, 4);
  klic.castShadow = true;
  klic.shadow.mapSize.set(1024, 1024);
  Object.assign(klic.shadow.camera, { left: -1.6, right: 1.6, top: 2.6, bottom: -0.8, near: 1, far: 14 });
  klic.shadow.bias = -0.0004; klic.shadow.normalBias = 0.02;
  s.add(klic);
  const okraj = new THREE.DirectionalLight(0xffd6ae, 1.6);
  okraj.position.set(3.2, 3.2, -3.5);
  s.add(okraj);
  const vypln = new THREE.DirectionalLight(0xdfe8ff, 0.5);
  vypln.position.set(3, 1.5, 3);
  s.add(vypln);
  const skvrna = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), M.stin);
  skvrna.rotation.x = -Math.PI / 2; skvrna.position.set(0.08, 0.002, -0.12);
  s.add(skvrna);
  const podlaha = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.1 }));
  podlaha.rotation.x = -Math.PI / 2; podlaha.receiveShadow = true;
  s.add(podlaha);
  return s;
}

const ZORNE = { cely: 25, portret: 21 };
function kamera(pohled: Pohled, pomer: number) {
  return new THREE.PerspectiveCamera(ZORNE[pohled], pomer, 0.1, 50);
}
// Malé lvíče kamera trochu přiblíží (růst je vidět, ale nezmizí v rohu); portrét drží hlavu zhruba stejně velkou
function zamer(k: THREE.PerspectiveCamera, pohled: Pohled, uroven: number) {
  const [m, h] = RUST[omez(Math.round(uroven) || 1, 1, MAX_UROVEN) - 1];
  if (pohled === 'portret') {
    const d = 0.25 + 0.75 * m * h;
    k.position.set(0, 1.9 * m, 4.3 * d); k.lookAt(0, 1.55 * m, 0.2 * m);
  } else {
    const d = 0.4 + 0.6 * m;
    k.position.set(0, 1.6 * m, 6.4 * d); k.lookAt(0, 1.0 * m, 0);
  }
}

function renderer(cv: HTMLCanvasElement | undefined, zachovat = false) {
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: zachovat, powerPreference: 'low-power' });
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
  s.environmentIntensity = 0.5;
  pm.dispose();
  return env;
}

// ---------- Pohyb ----------
type Stav = {
  akce: Akce | null; od: number; delka: number; pohledX: number; pohledY: number;
  mrk: number; dalsiMrk: number; rozhled: number; rozhledCil: [number, number]; ucho: number; dalsiUcho: number;
};
const DELKY: Record<Akce, number> = { mavani: 1.8, radost: 1.9, smutek: 2.4, levelup: 2.4, kyvnuti: 1.0 };
const novyStav = (): Stav => ({ akce: null, od: 0, delka: 1, pohledX: 0, pohledY: 0, mrk: -1, dalsiMrk: 1.5, rozhled: 3, rozhledCil: [0, 0], ucho: -1, dalsiUcho: 2.5 });

function poza(P: Postava, st: Stav, t: number, dt: number, klid: boolean) {
  const a = st.akce, ta = a ? omez((t - st.od) / st.delka, 0, 1) : 0;
  if (a && ta >= 1) st.akce = null;
  const h = (x: number, y = 0.25) => (a ? hrb(ta, x, y) : 0);

  // Dýchání: hrudník se zvedá
  const dech = klid ? 0 : Math.sin(t * 1.5);
  P.trup.scale.set(1 + dech * 0.005, 1 + dech * 0.007, 1 + dech * 0.01);

  // Rozhlížení: za myší, jinak se občas sám rozhlédne
  if (!klid && t > st.rozhled) { st.rozhled = t + 3 + Math.random() * 4; st.rozhledCil = Math.random() < 0.4 ? [0, 0] : [(Math.random() - 0.5) * 0.9, (Math.random() - 0.4) * 0.4]; }
  const mys = st.pohledX !== 0 || st.pohledY !== 0;
  const cilX = mys ? st.pohledX : st.rozhledCil[0] * 0.6;
  const cilY = mys ? st.pohledY : st.rozhledCil[1] * 0.6;
  let hlX = -cilY * 0.22 + (klid ? 0 : Math.sin(t * 1.5 + 0.6) * 0.008), hlY = cilX * 0.5, hlZ = -cilX * 0.06;

  // Mrkání (pomalé, kočičí)
  if (t > st.dalsiMrk) { st.mrk = t; st.dalsiMrk = t + 2.8 + Math.random() * 4; }
  const m = (t - st.mrk) / 0.2;
  let zavreni = m >= 0 && m <= 1 ? Math.sin(m * Math.PI) : 0;
  // Uši občas cuknou
  if (!klid && t > st.dalsiUcho) { st.ucho = t; st.dalsiUcho = t + 3 + Math.random() * 6; }
  const cuk = (t - st.ucho) / 0.35;
  let usi = cuk >= 0 && cuk <= 1 ? Math.sin(cuk * Math.PI) * 0.25 : 0;
  let usiDozadu = 0, celist = 0, hriva = 0, ocas = 0, pruzina = 0;

  if (a === 'mavani') {
    // pozdrav: nakloní hlavu, pomalu mrkne a švihne ocasem
    const w = h(0.2);
    hlZ += 0.16 * w; hlX -= 0.05 * w;
    if (ta > 0.3 && ta < 0.55) zavreni = Math.max(zavreni, Math.sin(((ta - 0.3) / 0.25) * Math.PI) * 0.85);
    ocas = Math.sin((t - st.od) * 7) * 0.22 * w;
    usi += 0.15 * w;
  } else if (a === 'radost' || a === 'levelup') {
    // řev: hlava nahoru, otevřená tlama, načepýřená hříva
    const w = h(0.16, 0.3);
    hlX -= 0.3 * w; hlY *= 1 - w;
    celist = 0.42 * w;
    hriva = 0.04 * w;
    usiDozadu = 0.35 * w;
    zavreni = Math.max(zavreni, 0.45 * w);
    ocas = Math.sin((t - st.od) * 6) * 0.18 * w;
    if (a === 'levelup') pruzina = Math.sin(ta * Math.PI) * 0.04;
  } else if (a === 'smutek') {
    const w = h(0.25, 0.3);
    hlX += 0.24 * w; hlY *= 1 - w * 0.7;
    usiDozadu = 0.55 * w;
    zavreni = Math.max(zavreni, 0.5 * w);
    ocas = -0.08 * w;
  } else if (a === 'kyvnuti') {
    const w = h(0.2, 0.3);
    hlX += Math.sin(ta * Math.PI * 2) * 0.13 * w;
  }

  const k = 1 - Math.exp(-dt * 5);
  P.krkKloub.rotation.x += (hlX - P.krkKloub.rotation.x) * k;
  P.krkKloub.rotation.y += (hlY - P.krkKloub.rotation.y) * k;
  P.krkKloub.rotation.z += (hlZ - P.krkKloub.rotation.z) * k;
  P.trup.rotation.y += (cilX * 0.08 - P.trup.rotation.y) * k;
  P.celist.rotation.x += (celist - P.celist.rotation.x) * (1 - Math.exp(-dt * 10));
  P.vicka.forEach((v) => { v.rotation.x = -0.52 + zavreni * 2.0; });
  P.usi.forEach((u, i) => {
    const s = i === 0 ? -1 : 1;
    u.rotation.z = -0.35 * s - usi * s * 0.6 - usiDozadu * s * 0.4;
    u.rotation.x = -0.15 - usiDozadu * 0.5;
  });
  const z = P.hrivaMer.userData.zaklad ?? 1;
  P.hrivaMer.scale.setScalar(z * (1 + hriva + dech * 0.004));
  P.ocas.rotation.y = (klid ? 0 : Math.sin(t * 0.9) * 0.12) + ocas;
  P.ocas.rotation.z = klid ? 0 : Math.max(0, Math.sin(t * 0.45)) * 0.12 + Math.abs(ocas) * 0.4;
  P.koren.position.y = pruzina;
}

// ---------- Veřejné ----------
/** Živý maskot do prvku el (vyplní ho celý). Model se stahuje, proto vrací Promise. */
export async function vytvorMaskota(el: HTMLElement, volby: { uroven: number; pohled?: Pohled; interaktivni?: boolean; uvitani?: boolean; natoceni?: number }): Promise<Maskot> {
  const D = await nactiModel();
  const pohled = volby.pohled ?? 'cely';
  const cv = document.createElement('canvas');
  cv.className = 'maskot__platno';
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', `Lev ${JMENO}`);
  cv.style.cssText = 'display:block;width:100%;height:100%;touch-action:manipulation;';
  el.appendChild(cv);
  const r = renderer(cv);
  r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const M = materialy(D);
  const s = scena(M);
  const env = prostredi(r, s);
  const P = postav(M, D);
  s.add(P.koren);
  P.koren.rotation.y = volby.natoceni ?? 0.42;
  let u = nastavRust(P, M, volby.uroven);
  if (location.pathname.startsWith('/ladeni/')) Object.assign(window, { __lev: { P, s, r } });
  const k = kamera(pohled, 1);
  zamer(k, pohled, u);
  const klid = klidne();

  // Hvězdičky: kolem krále stále, při nové úrovni jednou vybuchnou
  const zare = new THREE.Group();
  const hvezdy: { sp: THREE.Sprite; a: number; r: number; y: number; v: number }[] = [];
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(M.hvezdicka);
    zare.add(sp);
    hvezdy.push({ sp, a: Math.random() * Math.PI * 2, r: 0.9 + Math.random() * 0.4, y: 0.3 + Math.random() * 1.8, v: 0.25 + Math.random() * 0.35 });
  }
  s.add(zare);
  let vybuch = -10;

  const st = novyStav();
  let posledni = performance.now();
  let cas = 0;
  const akce = (a: Akce) => { st.akce = a; st.od = cas; st.delka = DELKY[a]; if (a === 'levelup') vybuch = cas; };

  function velikost() {
    const w = Math.max(1, el.clientWidth), h = Math.max(1, el.clientHeight);
    r.setSize(w, h, false);
    k.aspect = w / h;
    // na úzké ploše rozšířit zorné pole, aby se lev vešel celý
    const zaklad = ZORNE[pohled], cil = pohled === 'cely' ? 0.75 : 1;
    k.fov = k.aspect < cil ? (2 * Math.atan(Math.tan((zaklad * Math.PI) / 360) * (cil / k.aspect)) * 180) / Math.PI : zaklad;
    k.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(velikost);
  ro.observe(el);
  velikost();

  let viditelny = true, bezi = false, raf = 0, zniceno = false;
  const io = new IntersectionObserver(([e]) => { viditelny = e.isIntersecting; spust(); }, { rootMargin: '80px' });
  io.observe(el);
  const naSkryti = () => spust();
  document.addEventListener('visibilitychange', naSkryti);

  function snimek() {
    const ted = performance.now(), dt = Math.min(0.05, (ted - posledni) / 1000);
    posledni = ted;
    cas += dt;
    poza(P, st, cas, dt, klid);
    const kral = u >= MAX_UROVEN, odVybuchu = cas - vybuch;
    zare.visible = kral || odVybuchu < 1.8;
    hvezdy.forEach((hv, i) => {
      const a = hv.a + cas * hv.v;
      let rr = hv.r, op = kral ? 0.5 + Math.sin(cas * 2 + i) * 0.35 : 0;
      if (odVybuchu < 1.8) { const q = odVybuchu / 1.8; rr = 0.4 + q * 1.4; op = Math.max(op, 1 - q); }
      hv.sp.position.set(Math.cos(a) * rr, hv.y + (odVybuchu < 1.8 ? odVybuchu * 0.3 : Math.sin(cas + i) * 0.05), Math.sin(a) * rr * 0.6);
      hv.sp.visible = op > 0.05;
      hv.sp.scale.setScalar((0.1 + (i % 3) * 0.05) * (0.6 + op * 0.6));
    });
    r.render(s, k);
  }
  function smycka() {
    if (!bezi) return;
    if (!el.isConnected) { api.znic(); return; }
    snimek();
    raf = requestAnimationFrame(smycka);
  }
  function spust() {
    const ma = viditelny && document.visibilityState === 'visible' && !zniceno;
    if (ma && !bezi) { bezi = true; posledni = performance.now(); raf = requestAnimationFrame(smycka); }
    else if (!ma && bezi) { bezi = false; cancelAnimationFrame(raf); }
  }
  snimek();
  spust();

  const naPohyb = (e: PointerEvent) => {
    const b = el.getBoundingClientRect();
    const cx = b.left + b.width / 2, cy = b.top + b.height * (pohled === 'portret' ? 0.4 : 0.3);
    st.pohledX = omez((e.clientX - cx) / Math.max(300, innerWidth / 2), -1, 1);
    st.pohledY = omez(-(e.clientY - cy) / Math.max(300, innerHeight / 2), -1, 1);
  };
  const naOdchod = () => { st.pohledX = 0; st.pohledY = 0; };
  const sMysi = volby.interaktivni !== false && matchMedia('(pointer: fine)').matches;
  if (sMysi) {
    addEventListener('pointermove', naPohyb, { passive: true });
    document.documentElement.addEventListener('pointerleave', naOdchod);
  }
  let klik = 0;
  const naKlik = () => { if (st.akce) return; akce(klik++ % 3 === 2 ? 'radost' : 'mavani'); };
  if (volby.interaktivni !== false) { cv.addEventListener('click', naKlik); cv.style.cursor = 'pointer'; }
  if (volby.uvitani && !klid) setTimeout(() => akce('mavani'), 500);

  const api: Maskot = {
    akce: (a) => { if (!klid || a === 'levelup') akce(a); },
    uroven: (n, sOslavou) => { const nova = nastavRust(P, M, n); if (sOslavou && nova > u) akce('levelup'); u = nova; zamer(k, pohled, u); },
    znic: () => {
      if (zniceno) return;
      zniceno = true;
      bezi = false; cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', naSkryti);
      removeEventListener('pointermove', naPohyb);
      document.documentElement.removeEventListener('pointerleave', naOdchod);
      // geometrie modelu sdílí všechny instance, uvolňují se jen vlastní
      const sdilene = new Set(Object.values(D.dily));
      s.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (g && !sdilene.has(g)) g.dispose(); });
      Object.values(M).forEach((m: any) => { m.map?.dispose?.(); m.normalMap?.dispose?.(); m.dispose?.(); });
      env.dispose();
      r.dispose();
      cv.remove();
    },
  };
  return api;
}

let sdilenyRenderer: THREE.WebGLRenderer | null = null;
/** Statický snímek maskota (PNG jako data URL) pro obrázky v public/maskot/. */
export async function snimek(uroven: number, o: { sirka: number; vyska: number; pohled?: Pohled; vyraz?: 'normal' | 'radost'; natoceni?: number }) {
  const D = await nactiModel();
  sdilenyRenderer ??= renderer(undefined, true);
  const r = sdilenyRenderer;
  r.setPixelRatio(1);
  r.setSize(o.sirka, o.vyska, false);
  const M = materialy(D);
  const s = scena(M);
  const env = prostredi(r, s);
  const P = postav(M, D);
  s.add(P.koren);
  P.koren.rotation.y = o.natoceni ?? 0.42;
  const u = nastavRust(P, M, uroven);
  const k = kamera(o.pohled ?? 'cely', o.sirka / o.vyska);
  zamer(k, o.pohled ?? 'cely', u);
  const st = novyStav();
  st.pohledX = 0.2; st.pohledY = 0.05; st.dalsiMrk = 99;
  if (o.vyraz === 'radost') { st.akce = 'radost'; st.od = -0.5; st.delka = DELKY.radost; }
  for (let i = 0; i < 90; i++) poza(P, st, i / 60, 1 / 60, true);
  r.render(s, k);
  const url = r.domElement.toDataURL('image/png');
  env.dispose();
  return url;
}
