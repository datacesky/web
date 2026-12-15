// Maskot data.cesky: 3D kreslený český lev Václav (dva ocasy, koruna) podle Adamovy předlohy, three.js.
// Model a převleky podle úrovně staví src/lib/maskot-lev3d.ts, která podoba patří k úrovni, říká src/lib/maskot-data.ts.
// Tady je scéna a život: lev dýchá, mrká, otáčí hlavu za myší, vrtí ocasy, po klepnutí zamává nebo poskočí,
// při nové podobě se otočí a vybuchne ohňostroj. Od 6. podoby má za sebou zlatou záři, od 7. jiskry,
// od 9. paprsky a poslední podoba ohňostroj (2D plátno za 3D scénou).
// Malé obrázky (žebříček, profil, úvod) jsou předem vyrenderované snímky v public/maskot/ (snimek(), dílna /ladeni/maskot/).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { JMENO, podoba, type Pohled } from './maskot-data';
import { materialy, postavLva, type Lev, type Materialy } from './maskot-lev3d';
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
const hrb = (t: number, nabeh = 0.2, dobeh = 0.25) => (t <= 0 || t >= 1 ? 0 : t < nabeh ? plynule(t / nabeh) : t > 1 - dobeh ? plynule((1 - t) / dobeh) : 1);
const DELKY: Record<Akce, number> = { mavani: 1.6, radost: 1.2, smutek: 2.0, levelup: 1.8, kyvnuti: 0.9 };
const NATOCENI = 0.42; // lev se dívá trochu doprava jako v předloze

// ---------- efekty za lvem (2D) ----------
type Castice = { x: number; y: number; vx: number; vy: number; zivot: number; delka: number; barva: string; r: number };
const BARVY_OHNE = ['#F7C948', '#F08829', '#E8483B', '#FFF1B8', '#F5A623'];
function efekty(c: CanvasRenderingContext2D, w: number, h: number) {
  let nahoda = 7;
  const rnd = () => ((nahoda = (nahoda * 16807) % 2147483647) / 2147483647);
  const jiskry = Array.from({ length: 14 }, () => ({ x: 0.1 + rnd() * 0.8, y: 0.05 + rnd() * 0.65, f: rnd() * 6.28, v: 1.5 + rnd() * 2, s: 0.5 + rnd() * 0.6 }))
    .filter((j) => Math.hypot(j.x - 0.5, (j.y - 0.38) * 0.9) > 0.27);
  let castice: Castice[] = [];
  let dalsiOhen = 1.2;
  const ef = {
    w, h,
    ohnostroj(x: number, y: number, pocet = 26, sila = 1) {
      const barva = BARVY_OHNE[Math.floor(rnd() * BARVY_OHNE.length)];
      for (let i = 0; i < pocet; i++) {
        const a = (i / pocet) * Math.PI * 2 + rnd() * 0.2, v = (0.12 + rnd() * 0.1) * sila;
        castice.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, zivot: 0, delka: 0.9 + rnd() * 0.5, barva: rnd() < 0.3 ? '#FFF1B8' : barva, r: 1.6 + rnd() * 1.4 });
      }
    },
    krok(dt: number) {
      for (const p of castice) { p.zivot += dt; p.x += p.vx * ef.w * dt; p.y += p.vy * ef.w * dt; p.vy += 0.25 * dt; p.vx *= 0.985; p.vy *= 0.985; }
    },
    kresli(n: number, t: number, klid: boolean, pohled: Pohled) {
      const { w, h } = ef;
      c.clearRect(0, 0, w, h);
      // vše musí doznít uvnitř plátna, jinak by za lvem byl vidět obdélník
      const cx = w / 2, cy = h * (pohled === 'portret' ? 0.45 : 0.36), R = Math.min(w * 0.5, cy, h - cy) * 0.95;
      const hvezda = (x: number, y: number, r: number, a: number) => {
        c.save(); c.translate(x, y); c.rotate(a); c.beginPath();
        for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.28 : r, u = (i / 8) * Math.PI * 2; c.lineTo(Math.cos(u) * rr, Math.sin(u) * rr); }
        c.closePath(); c.fill(); c.restore();
      };
      if (n >= 9) {
        c.save(); c.translate(cx, cy); c.rotate(t * 0.08);
        const g = c.createRadialGradient(0, 0, R * 0.1, 0, 0, R);
        g.addColorStop(0, 'rgba(255,214,110,0.55)'); g.addColorStop(0.7, 'rgba(255,214,110,0.18)'); g.addColorStop(1, 'rgba(255,214,110,0)');
        c.fillStyle = g;
        for (let i = 0; i < 18; i++) { c.rotate((Math.PI * 2) / 18); c.beginPath(); c.moveTo(0, 0); c.lineTo(R, -R * 0.08); c.lineTo(R, R * 0.08); c.closePath(); c.fill(); }
        c.restore();
      }
      if (n >= 6) {
        const puls = 0.5 + 0.5 * Math.sin(t * 1.6);
        const g = c.createRadialGradient(cx, cy, 0, cx, cy, R);
        const a = (n >= 9 ? 0.5 : n >= 8 ? 0.4 : 0.3) + puls * 0.08;
        g.addColorStop(0, `rgba(255,222,140,${a})`); g.addColorStop(0.55, `rgba(255,214,120,${a * 0.45})`); g.addColorStop(1, 'rgba(255,214,120,0)');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
      }
      if (n >= 7) {
        const kolik = Math.min(jiskry.length, 5 + (n - 7) * 3);
        jiskry.slice(0, kolik).forEach((j) => {
          const o = klid ? 0.8 : Math.max(0, Math.sin(t * j.v + j.f));
          if (o < 0.05) return;
          c.fillStyle = `rgba(255,236,170,${0.95 * o})`;
          hvezda(j.x * w, j.y * h, (5 + j.s * 7) * (0.6 + o * 0.5) * Math.min(1.4, w / 260), t * 0.5);
        });
      }
      if (n >= 10 && !klid && t > dalsiOhen) { dalsiOhen = t + 1.3 + rnd() * 1.2; ef.ohnostroj((0.15 + rnd() * 0.7) * w, (0.06 + rnd() * 0.3) * h, 22, Math.min(1.6, w / 300)); }
      castice = castice.filter((p) => p.zivot < p.delka);
      for (const p of castice) {
        const q = p.zivot / p.delka;
        c.globalAlpha = 1 - q; c.fillStyle = p.barva;
        c.beginPath(); c.arc(p.x, p.y, p.r * (1 - q * 0.5), 0, Math.PI * 2); c.fill();
      }
      c.globalAlpha = 1;
    },
  };
  return ef;
}

// ---------- scéna ----------
function scena() {
  const s = new THREE.Scene();
  s.add(new THREE.HemisphereLight(0xfff6e8, 0xd9c8a8, 1.35));
  const klic = new THREE.DirectionalLight(0xfff2de, 1.9);
  klic.position.set(-3, 6, 6);
  s.add(klic);
  const okraj = new THREE.DirectionalLight(0xffe0bb, 0.9);
  okraj.position.set(4, 3, -3);
  s.add(okraj);
  return s;
}
function stin() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(60,40,20,0.32)'); g.addColorStop(0.6, 'rgba(60,40,20,0.1)'); g.addColorStop(1, 'rgba(60,40,20,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.005;
  return m;
}
const ZORNE = 22;
function kamera(pohled: Pohled, pomer: number, L?: Lev) {
  const k = new THREE.PerspectiveCamera(ZORNE, pomer, 0.1, 80);
  zamer(k, pohled, L);
  return k;
}
function zamer(k: THREE.PerspectiveCamera, pohled: Pohled, L?: Lev) {
  if (pohled === 'portret' && L) {
    const p = new THREE.Vector3(); L.hlava.skupina.getWorldPosition(p);
    const r = L.hlava.skupina.getWorldScale(new THREE.Vector3()).x;
    k.position.set(p.x, p.y + 0.15 * r, p.z + 7.2 * r); k.lookAt(p.x, p.y + 0.12 * r, p.z);
  } else {
    // celá postava; dospělý lev i s korunou je vysoký asi 4,4
    k.position.set(0, 2.35, 13.2); k.lookAt(0, 2.15, 0);
  }
  const zaklad = ZORNE, cil = pohled === 'cely' ? 0.75 : 1;
  k.fov = k.aspect < cil ? (2 * Math.atan(Math.tan((zaklad * Math.PI) / 360) * (cil / k.aspect)) * 180) / Math.PI : zaklad;
  k.updateProjectionMatrix();
}
function renderer(cv: HTMLCanvasElement | undefined, zachovat = false) {
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: zachovat, powerPreference: 'low-power' });
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NeutralToneMapping;
  r.toneMappingExposure = 1.0;
  r.setClearColor(0x000000, 0);
  return r;
}
function prostredi(r: THREE.WebGLRenderer, s: THREE.Scene) {
  const pm = new THREE.PMREMGenerator(r);
  const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  s.environment = env; s.environmentIntensity = 0.45;
  pm.dispose();
  return env;
}
function uvolni(o: THREE.Object3D) {
  o.traverse((x) => { const g = (x as THREE.Mesh).geometry; if (g && g.type !== 'SphereGeometry') g.dispose(); });
}

// ---------- pohyb ----------
type Stav = { akce: Akce | null; od: number; delka: number; px: number; py: number; mrk: number; dalsiMrk: number };
const novyStav = (): Stav => ({ akce: null, od: 0, delka: 1, px: 0, py: 0, mrk: -1, dalsiMrk: 2 });
function poza(L: Lev, st: Stav, t: number, dt: number, klid: boolean) {
  const a = st.akce, ta = a ? omez((t - st.od) / st.delka, 0, 1) : 0;
  if (a && ta >= 1) st.akce = null;
  const h = (x: number, y = 0.25) => (a ? hrb(ta, x, y) : 0);
  const dech = klid ? 0 : Math.sin(t * 2.2);
  let rotY = NATOCENI + st.px * 0.25, skok = 0, hlY = st.px * 0.35 + (klid ? 0 : Math.sin(t * 0.6) * 0.06), hlX = -st.py * 0.12, hlZ = klid ? 0 : Math.sin(t * 0.9) * 0.03;
  let pravaZ = 0, pravaX = 0, levaZ = 0, ocas = klid ? 0 : Math.sin(t * 1.7) * 0.12, sy = 1 + dech * 0.008;
  if (!klid && t > st.dalsiMrk) { st.mrk = t; st.dalsiMrk = t + 2.5 + Math.random() * 3.5; }
  const m = (t - st.mrk) / 0.16;
  let zavreni = m >= 0 && m <= 1 ? Math.sin(m * Math.PI) : 0;
  if (a === 'mavani') {
    const w = h(0.15, 0.25);
    pravaZ = 1.1 * w + Math.sin((t - st.od) * 12) * 0.25 * w; pravaX = -0.2 * w;
    hlZ += 0.08 * w;
  } else if (a === 'radost') {
    const f = (ta * 2) % 1, s = Math.sin(f * Math.PI);
    skok = s * 0.35; sy *= 1 + s * 0.03;
    pravaZ = 0.9 * h(0.1, 0.2); levaZ = -0.9 * h(0.1, 0.2); ocas += Math.sin((t - st.od) * 14) * 0.25;
    zavreni = Math.max(zavreni, 0.6 * h(0.1, 0.2));
  } else if (a === 'levelup') {
    rotY += plynule(omez(ta / 0.8, 0, 1)) * Math.PI * 2;
    skok = Math.sin(omez(ta / 0.8, 0, 1) * Math.PI) * 0.6;
    pravaZ = 0.8 * h(0.15); levaZ = -0.8 * h(0.15);
  } else if (a === 'smutek') {
    const w = h(0.25, 0.3);
    hlX += 0.3 * w; hlY *= 1 - w; sy *= 1 - 0.03 * w; ocas -= 0.3 * w;
    zavreni = Math.max(zavreni, 0.45 * w);
  } else if (a === 'kyvnuti') {
    hlX += Math.sin(ta * Math.PI * 2) * 0.16 * h(0.2, 0.3);
  }
  const k = 1 - Math.exp(-dt * 6);
  L.koren.rotation.y += (rotY - L.koren.rotation.y) * (a === 'levelup' ? 1 : k);
  L.koren.position.y = skok;
  L.trup.scale.set(1, sy, 1);
  const H = L.hlavaKloub;
  H.rotation.y += (hlY - H.rotation.y) * k; H.rotation.x += (hlX - H.rotation.x) * k; H.rotation.z += (hlZ - H.rotation.z) * k;
  L.pravaRuka.skupina.rotation.z += (pravaZ - L.pravaRuka.skupina.rotation.z) * Math.min(1, k * 2);
  L.pravaRuka.skupina.rotation.x += (pravaX - L.pravaRuka.skupina.rotation.x) * Math.min(1, k * 2);
  L.levaRuka.skupina.rotation.z += (levaZ - L.levaRuka.skupina.rotation.z) * Math.min(1, k * 2);
  L.ocasy.rotation.y = ocas; L.ocasy.rotation.z = ocas * 0.4;
  L.hlava.oci.forEach((o) => { o.scale.y = 1 - zavreni * 0.92; });
  L.hlava.usi.forEach((u, i) => { u.rotation.z = (klid ? 0 : Math.sin(t * 1.3 + i) * 0.05); });
}

// ---------- veřejné ----------
/** Živý 3D maskot v prvku el (obrázek .maskot__obr z maskot-misto.ts se po načtení skryje). */
export async function vytvorMaskota(el: HTMLElement, volby: { uroven: number; pohled?: Pohled; interaktivni?: boolean; uvitani?: boolean; natoceni?: number }): Promise<Maskot> {
  const pohled = volby.pohled ?? 'cely';
  el.classList.add('maskot');
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  const efCv = document.createElement('canvas');
  efCv.className = 'maskot__efekt';
  efCv.setAttribute('aria-hidden', 'true');
  efCv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
  const cv = document.createElement('canvas');
  cv.className = 'maskot__platno';
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', `Lev ${JMENO}`);
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:manipulation;';
  el.append(efCv, cv);
  const c2 = efCv.getContext('2d')!;
  const ef = efekty(c2, 1, 1);
  const r = renderer(cv);
  r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const s = scena();
  const env = prostredi(r, s);
  const M: Materialy = materialy();
  let n = podoba(volby.uroven);
  let L = postavLva(M, n);
  s.add(L.koren);
  const st0 = stin(); s.add(st0);
  L.koren.rotation.y = NATOCENI;
  const k = kamera(pohled, 1, L);
  const klid = klidne();

  function velikost() {
    const w = Math.max(1, el.clientWidth), h = Math.max(1, el.clientHeight), dpr = Math.min(2, devicePixelRatio || 1);
    r.setSize(w, h, false);
    efCv.width = Math.round(w * dpr); efCv.height = Math.round(h * dpr);
    c2.setTransform(dpr, 0, 0, dpr, 0, 0);
    ef.w = w; ef.h = h;
    k.aspect = w / h;
    L.koren.updateMatrixWorld(true);
    zamer(k, pohled, L);
  }
  const ro = new ResizeObserver(velikost);
  ro.observe(el);
  velikost();

  const st = novyStav();
  let cas = 0, posledni = performance.now(), cekaPodoba: number | null = null;
  const akce = (a: Akce) => {
    st.akce = a; st.od = cas; st.delka = DELKY[a];
    if (a === 'radost') ef.ohnostroj(ef.w * 0.5, ef.h * 0.25, 24, Math.min(1.4, ef.w / 320));
    if (a === 'levelup') { ef.ohnostroj(ef.w * 0.3, ef.h * 0.2, 28, Math.min(1.6, ef.w / 300)); ef.ohnostroj(ef.w * 0.7, ef.h * 0.16, 28, Math.min(1.6, ef.w / 300)); }
  };
  function vymen(nova: number) {
    const rot = L.koren.rotation.y, y = L.koren.position.y;
    s.remove(L.koren); uvolni(L.koren);
    n = nova; L = postavLva(M, n); L.koren.rotation.y = rot; L.koren.position.y = y;
    s.add(L.koren);
    L.koren.updateMatrixWorld(true);
    zamer(k, pohled, L);
  }

  let viditelny = true, bezi = false, raf = 0, zniceno = false;
  const io = new IntersectionObserver(([e]) => { viditelny = e.isIntersecting; spust(); }, { rootMargin: '80px' });
  io.observe(el);
  const naSkryti = () => spust();
  document.addEventListener('visibilitychange', naSkryti);
  function snimek() {
    const ted = performance.now(), dt = Math.min(0.05, (ted - posledni) / 1000);
    posledni = ted; cas += dt;
    if (cekaPodoba !== null && st.akce === 'levelup' && (cas - st.od) / st.delka > 0.3) { vymen(cekaPodoba); cekaPodoba = null; }
    poza(L, st, cas, dt, klid);
    st0.scale.setScalar(1 - Math.min(0.4, L.koren.position.y * 0.6));
    ef.krok(dt);
    ef.kresli(n, cas, klid, pohled);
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
    st.px = omez((e.clientX - (b.left + b.width / 2)) / Math.max(300, innerWidth / 2), -1, 1);
    st.py = omez((e.clientY - (b.top + b.height * 0.3)) / Math.max(300, innerHeight / 2), -1, 1);
  };
  const naOdchod = () => { st.px = 0; st.py = 0; };
  if (volby.interaktivni !== false && !klid && matchMedia('(pointer: fine)').matches) {
    addEventListener('pointermove', naPohyb, { passive: true });
    document.documentElement.addEventListener('pointerleave', naOdchod);
  }
  let klik = 0;
  const naKlik = () => { if (st.akce) return; akce(klik++ % 3 === 2 ? 'radost' : 'mavani'); };
  if (volby.interaktivni !== false) { cv.addEventListener('click', naKlik); cv.style.cursor = 'pointer'; }
  if (volby.uvitani && !klid) setTimeout(() => akce('mavani'), 600);
  if (location.pathname.startsWith('/ladeni/')) Object.assign(window, { __lev: { get L() { return L; }, s, r, k } });

  const api: Maskot = {
    akce: (a) => { if (!klid) akce(a); },
    uroven: (u, sOslavou) => {
      const nova = podoba(u);
      if (nova === n) return;
      if (sOslavou && nova > n && !klid) { cekaPodoba = nova; akce('levelup'); }
      else vymen(nova);
    },
    znic: () => {
      if (zniceno) return;
      zniceno = true;
      bezi = false; cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', naSkryti);
      removeEventListener('pointermove', naPohyb);
      document.documentElement.removeEventListener('pointerleave', naOdchod);
      uvolni(s);
      Object.values(M).forEach((m: any) => { m.map?.dispose?.(); m.dispose?.(); });
      env.dispose(); r.dispose();
      cv.remove(); efCv.remove();
    },
  };
  return api;
}

let sdilenyRenderer: THREE.WebGLRenderer | null = null;
/** Statický snímek maskota (PNG jako data URL, průhledné pozadí) pro obrázky v public/maskot/. */
export async function snimek(uroven: number, o: { sirka: number; vyska: number; pohled?: Pohled; vyraz?: 'normal' | 'radost' }) {
  const pohled = o.pohled ?? 'cely';
  sdilenyRenderer ??= renderer(undefined, true);
  const r = sdilenyRenderer;
  r.setPixelRatio(1);
  r.setSize(o.sirka, o.vyska, false);
  const s = scena();
  const env = prostredi(r, s);
  const M = materialy();
  const n = podoba(uroven);
  const L = postavLva(M, n);
  s.add(L.koren);
  if (pohled === 'cely') s.add(stin());
  L.koren.rotation.y = NATOCENI;
  L.koren.updateMatrixWorld(true);
  const k = kamera(pohled, o.sirka / o.vyska, L);
  const st = novyStav();
  st.dalsiMrk = 99;
  if (o.vyraz === 'radost') { st.akce = 'radost'; st.od = -0.3; st.delka = DELKY.radost; }
  for (let i = 0; i < 60; i++) poza(L, st, i / 60, 1 / 60, true);
  r.render(s, k);
  // jen lev na průhledném pozadí (záře a jiskry kreslí až živý maskot)
  const out = document.createElement('canvas'); out.width = o.sirka; out.height = o.vyska;
  out.getContext('2d')!.drawImage(r.domElement, 0, 0);
  uvolni(s);
  Object.values(M).forEach((m: any) => { m.map?.dispose?.(); m.dispose?.(); });
  env.dispose();
  return out.toDataURL('image/png');
}
