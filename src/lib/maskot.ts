// Maskot data.cesky: lev Václav, heraldický dvouocasý český lev ve skoku s korunou, jako kovový reliéf (three.js).
// Tvar je 3D model public/maskot/lev.bin (kreslí ho skripty/maskot_znak.py, balí skripty/maskot-lev.mjs).
// Není to státní znak: ten (červený štít se stříbrným lvem) smí užívat jen oprávněné osoby (zákon č. 352/2001 Sb.).
// S úrovní hráče se znak zdobí (stupen): kámen, bronz, stříbro, zlatá koruna a zbroj, modrý medailon, věnec,
// drahokamy, paprsky, perly a na úrovni 12 záře. Lev se natáčí za myší, dýchá, hýbe ocasem, mává tlapou,
// při radosti vyskočí, při nové úrovni se otočí (akce()).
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
function textura(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function texturaHvezdicky() {
  return textura(platno(64, 64, (x) => {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,248,220,1)'); g.addColorStop(0.25, 'rgba(245,200,90,0.9)'); g.addColorStop(1, 'rgba(240,160,40,0)');
    x.fillStyle = g;
    x.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = i % 2 ? 8 : 32; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); }
    x.closePath(); x.fill();
  }));
}
// Zlaté paprsky za medailonem (úroveň 10+)
function texturaPaprsku() {
  return textura(platno(512, 512, (x) => {
    x.translate(256, 256);
    const g = x.createRadialGradient(0, 0, 60, 0, 0, 256);
    g.addColorStop(0, 'rgba(250,205,110,0.95)'); g.addColorStop(0.55, 'rgba(240,170,70,0.45)'); g.addColorStop(1, 'rgba(240,150,40,0)');
    x.fillStyle = g;
    for (let i = 0; i < 32; i++) {
      x.rotate((Math.PI * 2) / 32);
      x.beginPath(); x.moveTo(0, 0); x.lineTo(256, i % 2 ? -10 : -22); x.lineTo(256, i % 2 ? 10 : 22); x.closePath(); x.fill();
    }
  }));
}
const texturaStinu = () => textura(platno(128, 128, (x) => {
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(27,42,74,0.4)'); g.addColorStop(0.6, 'rgba(27,42,74,0.12)'); g.addColorStop(1, 'rgba(27,42,74,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
}));

// ---------- Model ----------
type V3 = [number, number, number];
type Model = {
  dily: Record<string, THREE.BufferGeometry>;
  k: { hlava: V3; tlapa: V3; ocas: V3; drahokamy: V3[]; medailon: [number, number, number, number] };
};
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
      const dekoduj = <T extends Uint16Array | Int8Array>(k: string, velikost: number, out: T) => {
        const [o, l] = d[k];
        MeshoptDecoder.decodeVertexBuffer(new Uint8Array(out.buffer), d.pocet, velikost, data.subarray(o, o + l));
        return out;
      };
      const q = dekoduj('pos', 8, new Uint16Array(d.pocet * 4));
      const n4 = dekoduj('nor', 4, new Int8Array(d.pocet * 4));
      const pos = new Float32Array(d.pocet * 3), nor = new Float32Array(d.pocet * 3);
      for (let i = 0; i < d.pocet; i++) {
        for (let j = 0; j < 3; j++) pos[i * 3 + j] = d.kvadr[j] + (q[i * 4 + j] / 65535) * d.kvadr[j + 3];
        const x = n4[i * 4] / 127, y = n4[i * 4 + 1] / 127, z = n4[i * 4 + 2] / 127, l = Math.hypot(x, y, z) || 1;
        nor[i * 3] = x / l; nor[i * 3 + 1] = y / l; nor[i * 3 + 2] = z / l;
      }
      const idx = new Uint32Array(d.indexu);
      const [o, l] = d.idx;
      MeshoptDecoder.decodeIndexBuffer(new Uint8Array(idx.buffer), d.indexu, 4, data.subarray(o, o + l));
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      // skupina = materiál: 0 tělo, 1 drápy, 2 jazyk, 3 zuby, 4 oko, 5 medailon, 6 koruna, 7 zlaté ozdoby
      for (const [m, start, pocet] of d.skupiny) g.addGroup(start, pocet, m);
      g.computeBoundingSphere();
      dily[d.nazev] = g;
    }
    return { dily, k: hl.kotvy };
  })();
  model.catch(() => { model = null; });
  return model;
}

// ---------- Materiály a stupně zdobení ----------
type Kov = { barva: number; kov: number; drsnost: number; lak?: number };
const KAMEN: Kov = { barva: 0xa39a8a, kov: 0, drsnost: 0.8 };
const BRONZ: Kov = { barva: 0xa9743f, kov: 1, drsnost: 0.42 };
const BRONZ_LESK: Kov = { barva: 0xc58a4f, kov: 1, drsnost: 0.24 };
const STRIBRO: Kov = { barva: 0xe2e5ea, kov: 1, drsnost: 0.4 };
const ZLATO: Kov = { barva: 0xf0b84a, kov: 1, drsnost: 0.28 };
const SMALT_CERVENY: Kov = { barva: 0xc8202c, kov: 0, drsnost: 0.25, lak: 1 };
const SMALT_BILY: Kov = { barva: 0xf6f1e6, kov: 0, drsnost: 0.3, lak: 1 };
const SMALT_MODRY: Kov = { barva: 0x1b2a4a, kov: 0, drsnost: 0.55, lak: 0.35 };
const OKO: Kov = { barva: 0x15203a, kov: 0, drsnost: 0.1, lak: 1 };

// Co má znak na které úrovni (1–12); názvy proměn jsou v PROMENY v src/lib/maskot-data.ts
function stupen(u: number) {
  const telo = u <= 1 ? KAMEN : u === 2 ? BRONZ : u === 3 ? BRONZ_LESK : STRIBRO;
  return {
    telo,
    koruna: u >= 5 ? ZLATO : telo,
    drapy: u >= 6 ? ZLATO : telo,
    jazyk: u >= 6 ? SMALT_CERVENY : telo,
    zuby: u >= 6 ? SMALT_BILY : telo,
    oko: u >= 4 ? OKO : telo,
    medailon: u >= 7, venec: u >= 8, drahokamy: u >= 9, paprsky: u >= 10, perly: u >= 11, zare: u >= 12,
  };
}

function materialy() {
  const fyz = () => new THREE.MeshPhysicalMaterial({ roughness: 0.3, metalness: 1 });
  return {
    sloty: [fyz(), fyz(), fyz(), fyz(), fyz(), fyz(), fyz(), fyz()], // podle čísla materiálu v modelu
    kamenCerveny: new THREE.MeshPhysicalMaterial({ color: 0xd0202e, roughness: 0.05, clearcoat: 1, metalness: 0 }),
    kamenModry: new THREE.MeshPhysicalMaterial({ color: 0x2556b0, roughness: 0.05, clearcoat: 1, metalness: 0 }),
    hvezdicka: new THREE.SpriteMaterial({ map: texturaHvezdicky(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    paprsky: new THREE.MeshBasicMaterial({ map: texturaPaprsku(), transparent: true, depthWrite: false, opacity: 0.9 }),
    stin: new THREE.MeshBasicMaterial({ map: texturaStinu(), transparent: true, depthWrite: false }),
  };
}
type Materialy = ReturnType<typeof materialy>;
function nastavKov(m: THREE.MeshPhysicalMaterial, k: Kov) {
  m.color.setHex(k.barva); m.metalness = k.kov; m.roughness = k.drsnost; m.clearcoat = k.lak ?? 0; m.clearcoatRoughness = 0.05;
}

function postav(M: Materialy, D: Model) {
  const koren = new THREE.Group(); // celý znak, otáčí se za myší
  const znak = new THREE.Group(); // houpe se a vyskakuje
  koren.add(znak);
  const mesh = (g: THREE.BufferGeometry, stin = true) => { const x = new THREE.Mesh(g, M.sloty); x.castShadow = stin; x.receiveShadow = true; return x; };
  const v = (p: V3) => new THREE.Vector3(...p);
  // pohyblivý díl: skupina s kloubem v bodě p, síť posunutá zpět
  const kloub = (nazev: string, p: V3) => { const g = new THREE.Group(); g.position.copy(v(p)); const m = mesh(D.dily[nazev]); m.position.copy(v(p)).negate(); g.add(m); return g; };

  const medailon = mesh(D.dily.medailon, false);
  const perly = mesh(D.dily.perly, false);
  const venec = mesh(D.dily.venec, false);
  const [mx, my, mrx, mry] = D.k.medailon;
  const paprsky = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), M.paprsky);
  paprsky.scale.set(mrx * 2.8, mry * 2.3, 1); paprsky.position.set(mx, my, -0.32);
  // plná výplň uvnitř medailonu (zakryje případné drobné díry v síti po zjednodušení)
  const vypln = new THREE.Mesh(new THREE.CircleGeometry(1, 96), M.sloty[5]);
  vypln.scale.set(mrx - 0.02, mry - 0.02, 1); vypln.position.set(mx, my, -0.2);
  medailon.add(vypln);
  znak.add(paprsky, medailon, perly, venec);

  const trup = new THREE.Group();
  znak.add(trup);
  trup.add(mesh(D.dily.trup));
  const ocas = kloub('ocas', D.k.ocas);
  const tlapa = kloub('tlapa', D.k.tlapa);
  const hlava = kloub('hlava', D.k.hlava);
  trup.add(ocas, tlapa, hlava);

  // drahokamy v koruně (úroveň 9+): střídavě rubín a safír
  const drahokamy = new THREE.Group();
  D.k.drahokamy.forEach((p, i) => {
    const g = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 1), i % 2 ? M.kamenModry : M.kamenCerveny);
    g.position.copy(v(p)).sub(v(D.k.hlava)); g.scale.z = 0.6;
    drahokamy.add(g);
  });
  hlava.add(drahokamy);

  return { koren, znak, trup, hlava, tlapa, ocas, medailon, perly, venec, paprsky, drahokamy };
}
type Postava = ReturnType<typeof postav>;

function nastavStupen(P: Postava, M: Materialy, uroven: number) {
  const u = omez(Math.round(uroven) || 1, 1, MAX_UROVEN);
  const s = stupen(u);
  const [telo, drapy, jazyk, zuby, oko, medailon, koruna, ozdoby] = M.sloty;
  nastavKov(telo, s.telo); nastavKov(drapy, s.drapy); nastavKov(jazyk, s.jazyk); nastavKov(zuby, s.zuby);
  nastavKov(oko, s.oko); nastavKov(medailon, SMALT_MODRY); nastavKov(koruna, s.koruna); nastavKov(ozdoby, ZLATO);
  P.medailon.visible = s.medailon; P.venec.visible = s.venec; P.perly.visible = s.perly;
  P.paprsky.visible = s.paprsky; P.drahokamy.visible = s.drahokamy;
  return { u, zare: s.zare };
}

function scena(M: Materialy) {
  const s = new THREE.Scene();
  s.add(new THREE.HemisphereLight(0xfff6ea, 0xb9ad98, 0.6));
  const klic = new THREE.DirectionalLight(0xfff3e2, 2.6);
  klic.position.set(-2.5, 4, 5);
  klic.castShadow = true;
  klic.shadow.mapSize.set(1024, 1024);
  Object.assign(klic.shadow.camera, { left: -2, right: 2, top: 2.2, bottom: -2.2, near: 1, far: 15 });
  klic.shadow.bias = -0.0005; klic.shadow.normalBias = 0.02;
  s.add(klic);
  const okraj = new THREE.DirectionalLight(0xffd9b0, 1.4);
  okraj.position.set(3, 2, -2);
  s.add(okraj);
  const stin = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.9), M.stin);
  stin.rotation.x = -Math.PI / 2; stin.position.set(0, -1.62, 0);
  s.add(stin);
  return { s, klic, stin };
}

const ZORNE = { cely: 27, portret: 27 };
function kamera(pohled: Pohled, pomer: number) {
  const k = new THREE.PerspectiveCamera(ZORNE[pohled], pomer, 0.1, 50);
  if (pohled === 'portret') { k.position.set(0, 0.25, 6.9); k.lookAt(0, 0.08, 0); }
  else { k.position.set(0, 0.2, 7.6); k.lookAt(0, 0.02, 0); }
  return k;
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
  s.environmentIntensity = 0.65;
  pm.dispose();
  return env;
}

// ---------- Pohyb ----------
type Stav = { akce: Akce | null; od: number; delka: number; pohledX: number; pohledY: number };
const DELKY: Record<Akce, number> = { mavani: 1.8, radost: 1.4, smutek: 2.2, levelup: 2.0, kyvnuti: 1.0 };
const novyStav = (): Stav => ({ akce: null, od: 0, delka: 1, pohledX: 0, pohledY: 0 });

function poza(P: Postava, st: Stav, t: number, dt: number, klid: boolean, natoceni: number) {
  const a = st.akce, ta = a ? omez((t - st.od) / st.delka, 0, 1) : 0;
  if (a && ta >= 1) st.akce = null;
  const h = (x: number, y = 0.25) => (a ? hrb(ta, x, y) : 0);

  // klid: znak se pomalu houpe, lev dýchá, ocas se vlní, tlapa trochu pracuje
  let rotY = natoceni + st.pohledX * 0.38 + (klid ? 0 : Math.sin(t * 0.5) * 0.06);
  const rotX = -st.pohledY * 0.16 + (klid ? 0 : Math.sin(t * 0.37) * 0.025);
  let skok = klid ? 0 : Math.sin(t * 1.1) * 0.025;
  let hlava = klid ? 0 : Math.sin(t * 0.8) * 0.03, tlapa = klid ? 0 : Math.sin(t * 1.3) * 0.04;
  let ocas = klid ? 0 : Math.sin(t * 0.9) * 0.05, naklon = 0;
  const dech = klid ? 0 : Math.sin(t * 1.5) * 0.006;

  if (a === 'mavani') {
    const w = h(0.15);
    tlapa += Math.sin((t - st.od) * 9) * 0.28 * w + 0.15 * w;
    hlava += 0.06 * w;
  } else if (a === 'radost') {
    const w = h(0.12, 0.3);
    skok += Math.sin(ta * Math.PI) * 0.22;
    hlava += 0.12 * w; tlapa += 0.25 * w; ocas += Math.sin((t - st.od) * 10) * 0.12 * w;
  } else if (a === 'levelup') {
    // otočka jako mince a výskok
    rotY += plynule(omez(ta / 0.75, 0, 1)) * Math.PI * 2;
    skok += Math.sin(omez(ta / 0.75, 0, 1) * Math.PI) * 0.3;
    tlapa += 0.25 * h(0.2);
  } else if (a === 'smutek') {
    const w = h(0.25, 0.3);
    hlava -= 0.16 * w; tlapa -= 0.2 * w; ocas -= 0.1 * w; naklon = -0.1 * w; skok -= 0.05 * w;
  } else if (a === 'kyvnuti') {
    hlava += Math.sin(ta * Math.PI * 2) * 0.12 * h(0.2, 0.3);
  }

  const k = 1 - Math.exp(-dt * 4);
  P.koren.rotation.y += (rotY - P.koren.rotation.y) * (a === 'levelup' ? 1 : k);
  P.koren.rotation.x += (rotX + naklon - P.koren.rotation.x) * k;
  P.znak.position.y = skok;
  P.trup.scale.set(1 + dech, 1 + dech * 0.6, 1);
  P.hlava.rotation.z += (hlava - P.hlava.rotation.z) * Math.min(1, k * 2);
  P.tlapa.rotation.z += (tlapa - P.tlapa.rotation.z) * Math.min(1, k * 3);
  P.ocas.rotation.z += (ocas - P.ocas.rotation.z) * Math.min(1, k * 2);
}

// Lesk, který pomalu přejíždí po kovu (pohyb hlavního světla)
function lesk(klic: THREE.DirectionalLight, t: number, klid: boolean) {
  const a = klid ? 0 : Math.sin(t * 0.35) * 0.9;
  klic.position.set(-2.5 + a * 2, 4 - Math.abs(a) * 0.6, 5);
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
  const M = materialy();
  const { s, klic } = scena(M);
  const env = prostredi(r, s);
  const P = postav(M, D);
  s.add(P.koren);
  const natoceni = volby.natoceni ?? 0.14;
  P.koren.rotation.y = natoceni;
  let { u, zare: kral } = nastavStupen(P, M, volby.uroven);
  if (location.pathname.startsWith('/ladeni/')) Object.assign(window, { __lev: { P, s, r } });
  const k = kamera(pohled, 1);
  const klid = klidne();

  // Hvězdičky: kolem krále stále, při nové úrovni jednou vybuchnou
  const zare = new THREE.Group();
  const hvezdy: { sp: THREE.Sprite; a: number; r: number; y: number; v: number }[] = [];
  for (let i = 0; i < 16; i++) {
    const sp = new THREE.Sprite(M.hvezdicka);
    zare.add(sp);
    hvezdy.push({ sp, a: Math.random() * Math.PI * 2, r: 1.1 + Math.random() * 0.4, y: -1.2 + Math.random() * 2.6, v: 0.2 + Math.random() * 0.3 });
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
    // na úzké ploše rozšířit zorné pole, aby se znak vešel celý
    const zaklad = ZORNE[pohled], cil = pohled === 'cely' ? 0.78 : 0.95;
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
    poza(P, st, cas, dt, klid, natoceni);
    lesk(klic, cas, klid);
    const odVybuchu = cas - vybuch;
    zare.visible = kral || odVybuchu < 1.8;
    hvezdy.forEach((hv, i) => {
      const a = hv.a + cas * hv.v;
      let rr = hv.r, op = kral ? 0.5 + Math.sin(cas * 2 + i) * 0.35 : 0;
      if (odVybuchu < 1.8) { const q = odVybuchu / 1.8; rr = 0.5 + q * 1.4; op = Math.max(op, 1 - q); }
      hv.sp.position.set(Math.cos(a) * rr, hv.y + (odVybuchu < 1.8 ? odVybuchu * 0.3 : Math.sin(cas + i) * 0.05), Math.sin(a) * rr * 0.5 + 0.3);
      hv.sp.visible = op > 0.05;
      hv.sp.scale.setScalar((0.12 + (i % 3) * 0.06) * (0.6 + op * 0.6));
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
    const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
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
    uroven: (n, sOslavou) => { const nova = nastavStupen(P, M, n); if (sOslavou && nova.u > u) akce('levelup'); u = nova.u; kral = nova.zare; },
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
      for (const m of [...M.sloty, M.kamenCerveny, M.kamenModry, M.hvezdicka, M.paprsky, M.stin] as THREE.Material[]) { (m as any).map?.dispose?.(); m.dispose(); }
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
  const M = materialy();
  const { s, klic } = scena(M);
  const env = prostredi(r, s);
  const P = postav(M, D);
  s.add(P.koren);
  const natoceni = o.natoceni ?? 0.14;
  P.koren.rotation.y = natoceni;
  nastavStupen(P, M, uroven);
  const pohled = o.pohled ?? 'cely';
  const k = kamera(pohled, o.sirka / o.vyska);
  const zaklad = ZORNE[pohled], cil = pohled === 'cely' ? 0.78 : 0.95;
  if (k.aspect < cil) { k.fov = (2 * Math.atan(Math.tan((zaklad * Math.PI) / 360) * (cil / k.aspect)) * 180) / Math.PI; k.updateProjectionMatrix(); }
  const st = novyStav();
  if (o.vyraz === 'radost') { st.akce = 'radost'; st.od = -0.5; st.delka = DELKY.radost; }
  for (let i = 0; i < 90; i++) poza(P, st, i / 60, 1 / 60, true, natoceni);
  lesk(klic, 0, true);
  r.render(s, k);
  const url = r.domElement.toDataURL('image/png');
  env.dispose();
  return url;
}
