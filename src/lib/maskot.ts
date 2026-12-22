// Maskot data.cesky: lev Václav přesně podle Adamovy předlohy (kreslený český lev se dvěma ocasy a korunou),
// rozpohybovaný jako 3D: obrázek postavy (public/maskot/postava-N.webp) leží na jemné síti, kterou mapa hloubky
// (public/maskot/hloubka-N.webp: koule hlavy s hřívou, vystouplý obličej a čumák, zaoblené tělo) vytlačí do prostoru.
// Lev se pak natáčí za myší, přes kresbu přejíždí světlo a odlesk, dýchá, po klepnutí zamává nebo poskočí,
// při nové podobě se otočí a vybuchne ohňostroj. Od 6. podoby má za sebou zlatou záři, od 7. jiskry,
// od 10. paprsky a poslední podoba ohňostroj (2D plátno za scénou). Obrázky a hloubku vyrábí skripty/maskot_obrazky.py.
import * as THREE from 'three';
import { JMENO, podoba, type Pohled } from './maskot-data';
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
const DELKY: Record<Akce, number> = { mavani: 1.3, radost: 1.2, smutek: 2.0, levelup: 1.7, kyvnuti: 0.9 };

// ---------- efekty za lvem (2D) ----------
type Castice = { x: number; y: number; vx: number; vy: number; zivot: number; delka: number; barva: string; r: number };
const BARVY_OHNE = ['#F7C948', '#F08829', '#E8483B', '#FFF1B8', '#F5A623'];
function efekty(c: CanvasRenderingContext2D) {
  let nahoda = 7;
  const rnd = () => ((nahoda = (nahoda * 16807) % 2147483647) / 2147483647);
  const jiskry = Array.from({ length: 14 }, () => ({ x: 0.1 + rnd() * 0.8, y: 0.05 + rnd() * 0.65, f: rnd() * 6.28, v: 1.5 + rnd() * 2, s: 0.5 + rnd() * 0.6 }))
    .filter((j) => Math.hypot(j.x - 0.5, (j.y - 0.36) * 0.9) > 0.27);
  let castice: Castice[] = [];
  let dalsiOhen = 1.2;
  const ef = {
    w: 1, h: 1,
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
    kresli(n: number, t: number, klid: boolean) {
      const { w, h } = ef;
      c.clearRect(0, 0, w, h);
      // vše musí doznít uvnitř plátna, jinak by za lvem byl vidět obdélník
      const cx = w / 2, cy = h * 0.36, R = Math.min(w * 0.5, cy, h - cy) * 0.95;
      const hvezda = (x: number, y: number, r: number, a: number) => {
        c.save(); c.translate(x, y); c.rotate(a); c.beginPath();
        for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.28 : r, u = (i / 8) * Math.PI * 2; c.lineTo(Math.cos(u) * rr, Math.sin(u) * rr); }
        c.closePath(); c.fill(); c.restore();
      };
      if (n >= 10) {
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
        const a = (n >= 10 ? 0.5 : n >= 8 ? 0.4 : 0.3) + puls * 0.08;
        g.addColorStop(0, `rgba(255,222,140,${a})`); g.addColorStop(0.55, `rgba(255,214,120,${a * 0.45})`); g.addColorStop(1, 'rgba(255,214,120,0)');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
      }
      if (n >= 7) {
        const kolik = Math.min(jiskry.length, 5 + (n - 7) * 2);
        jiskry.slice(0, kolik).forEach((j) => {
          const o = klid ? 0.8 : Math.max(0, Math.sin(t * j.v + j.f));
          if (o < 0.05) return;
          c.fillStyle = `rgba(255,236,170,${0.95 * o})`;
          hvezda(j.x * w, j.y * h, (5 + j.s * 7) * (0.6 + o * 0.5) * Math.min(1.4, w / 260), t * 0.5);
        });
      }
      if (n >= 12 && !klid && t > dalsiOhen) { dalsiOhen = t + 1.3 + rnd() * 1.2; ef.ohnostroj((0.15 + rnd() * 0.7) * w, (0.06 + rnd() * 0.3) * h, 22, Math.min(1.6, w / 300)); }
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

// ---------- kresba vytlačená do 3D ----------
const SIRKA = 1.5, VYSKA = 2; // obrázky jsou 480 × 640, nohy dole
const nacti = (url: string) => new Promise<THREE.Texture>((ok, chyba) => new THREE.TextureLoader().load(url, (t) => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; ok(t); }, undefined, chyba));
const textury = (n: number) => Promise.all([nacti(`/maskot/postava-${n}.webp`), nacti(`/maskot/hloubka-${n}.webp`)]);

function material(mapa: THREE.Texture, hloubka: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: {
      mapa: { value: mapa }, hloubka: { value: hloubka }, sila: { value: 0.38 },
      svetlo: { value: new THREE.Vector3(-0.6, 0.6, 0.8) }, lesk: { value: 0.16 }, sytost: { value: 1 }, texel: { value: new THREE.Vector2(1.5 / 480, 1.5 / 640) },
    },
    vertexShader: `
      uniform sampler2D hloubka; uniform float sila; varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.z += texture2D(hloubka, uv).r * sila;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D mapa; uniform sampler2D hloubka; uniform vec3 svetlo; uniform float lesk; uniform float sytost; uniform vec2 texel; uniform float sila;
      varying vec2 vUv;
      void main() {
        vec4 c = texture2D(mapa, vUv);
        if (c.a < 0.02) discard;
        float hx = texture2D(hloubka, vUv + vec2(texel.x, 0.0)).r - texture2D(hloubka, vUv - vec2(texel.x, 0.0)).r;
        float hy = texture2D(hloubka, vUv + vec2(0.0, texel.y)).r - texture2D(hloubka, vUv - vec2(0.0, texel.y)).r;
        vec3 n = normalize(vec3(-hx * 9.0 * sila, -hy * 9.0 * sila, 1.0));
        vec3 L = normalize(svetlo);
        float dif = dot(n, L);
        vec3 col = c.rgb * (0.9 + 0.24 * dif);
        vec3 h = normalize(L + vec3(0.0, 0.0, 1.0));
        col += pow(max(dot(n, h), 0.0), 28.0) * lesk;
        float g = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(vec3(g), col, sytost);
        gl_FragColor = vec4(col * c.a, c.a);
      }`,
    transparent: true, premultipliedAlpha: true,
  });
}

// ---------- veřejné ----------
/** Živý maskot v prvku el (obrázek .maskot__obr z maskot-misto.ts se po načtení skryje). */
export async function vytvorMaskota(el: HTMLElement, volby: { uroven: number; pohled?: Pohled; interaktivni?: boolean; uvitani?: boolean; natoceni?: number }): Promise<Maskot> {
  let n = podoba(volby.uroven);
  const [mapa, hloubka] = await textury(n);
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
  const ef = efekty(c2);
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' });
  r.setClearColor(0x000000, 0);
  r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const s = new THREE.Scene();
  const geo = new THREE.PlaneGeometry(SIRKA, VYSKA, 150, 200);
  geo.translate(0, VYSKA / 2, 0);
  const mat = material(mapa, hloubka);
  const lev = new THREE.Mesh(geo, mat);
  const koren = new THREE.Group();
  koren.add(lev);
  s.add(koren);
  const k = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
  const klid = klidne();

  function velikost() {
    const w = Math.max(1, el.clientWidth), h = Math.max(1, el.clientHeight), dpr = Math.min(2, devicePixelRatio || 1);
    r.setSize(w, h, false);
    efCv.width = Math.round(w * dpr); efCv.height = Math.round(h * dpr);
    c2.setTransform(dpr, 0, 0, dpr, 0, 0);
    ef.w = w; ef.h = h;
    k.aspect = w / h;
    // obrázek 3:4 se má vejít celý; na užší ploše se kamera vzdálí
    const vys = Math.max(VYSKA, (SIRKA / k.aspect)) * 1.02;
    const d = vys / 2 / Math.tan((k.fov * Math.PI) / 360);
    k.position.set(0, VYSKA / 2, d + 0.2); k.lookAt(0, VYSKA / 2, 0);
    k.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(velikost);
  ro.observe(el);
  velikost();

  const st = { akce: null as Akce | null, od: 0, delka: 1, px: 0, py: 0 };
  let cas = 0, posledni = performance.now(), cekaPodoba: { n: number; mapa?: THREE.Texture; hloubka?: THREE.Texture } | null = null;
  const akce = (a: Akce) => {
    st.akce = a; st.od = cas; st.delka = DELKY[a];
    if (a === 'radost') ef.ohnostroj(ef.w * 0.5, ef.h * 0.22, 24, Math.min(1.4, ef.w / 320));
    if (a === 'levelup') { ef.ohnostroj(ef.w * 0.3, ef.h * 0.2, 28, Math.min(1.6, ef.w / 300)); ef.ohnostroj(ef.w * 0.7, ef.h * 0.16, 28, Math.min(1.6, ef.w / 300)); }
  };
  function nasad(m: THREE.Texture, h: THREE.Texture) {
    const u = mat.uniforms;
    (u.mapa.value as THREE.Texture).dispose(); (u.hloubka.value as THREE.Texture).dispose();
    u.mapa.value = m; u.hloubka.value = h;
  }

  function poza(t: number, dt: number) {
    const a = st.akce, ta = a ? omez((t - st.od) / st.delka, 0, 1) : 0;
    if (a && ta >= 1) st.akce = null;
    const hb = (x: number, y = 0.25) => (a ? hrb(ta, x, y) : 0);
    const dech = klid ? 0 : Math.sin(t * 2.2);
    let rotY = st.px * 0.27 + (klid ? 0 : Math.sin(t * 0.5) * 0.07), rotX = st.py * 0.12 + (klid ? 0 : Math.sin(t * 0.37) * 0.02), rotZ = 0;
    let skok = 0, sx = 1 - dech * 0.004, sy = 1 + dech * 0.01, sytost = 1;
    if (a === 'mavani') {
      const w = hb(0.12, 0.3);
      rotZ = Math.sin(ta * Math.PI * 5) * 0.06 * w; skok = Math.sin(ta * Math.PI) * 0.04;
    } else if (a === 'radost') {
      const f = (ta * 2) % 1, sn = Math.sin(f * Math.PI);
      skok = sn * 0.16; sy *= 1 + sn * 0.04 - (f < 0.12 ? (0.12 - f) * 0.5 : 0); sx *= 1 - sn * 0.02;
    } else if (a === 'levelup') {
      // otočka jako u karty: do boku, výměna podoby, a z druhého boku zpátky čelem (lev není nikdy vidět zezadu)
      const f = omez(ta / 0.8, 0, 1), uhel = plynule(f) * Math.PI;
      rotY += uhel < Math.PI / 2 ? uhel : uhel - Math.PI; skok = Math.sin(f * Math.PI) * 0.22;
      if (cekaPodoba?.mapa && uhel >= Math.PI / 2) { nasad(cekaPodoba.mapa, cekaPodoba.hloubka!); n = cekaPodoba.n; cekaPodoba = null; }
    } else if (a === 'smutek') {
      const w = hb(0.25, 0.3);
      sy *= 1 - 0.05 * w; sx *= 1 + 0.02 * w; rotX += 0.18 * w; rotZ -= 0.04 * w; sytost = 1 - 0.4 * w;
    } else if (a === 'kyvnuti') {
      rotX += Math.sin(ta * Math.PI * 2) * 0.1 * hb(0.2, 0.3);
    }
    const kk = 1 - Math.exp(-dt * 6);
    koren.rotation.y = a === 'levelup' ? rotY : koren.rotation.y + (rotY - koren.rotation.y) * kk;
    koren.rotation.x += (rotX - koren.rotation.x) * kk;
    koren.rotation.z += (rotZ - koren.rotation.z) * Math.min(1, kk * 2);
    koren.position.y = skok;
    lev.scale.set(sx, sy, 1);
    // světlo jde trochu za myší a pomalu přejíždí, ať se kresba leskne jako plastická
    const u = mat.uniforms;
    (u.svetlo.value as THREE.Vector3).set(-0.6 + st.px * 0.9 + (klid ? 0 : Math.sin(t * 0.3) * 0.35), 0.6 - st.py * 0.4, 0.85);
    u.sytost.value = sytost;
  }

  let viditelny = true, bezi = false, raf = 0, zniceno = false;
  const io = new IntersectionObserver(([e]) => { viditelny = e.isIntersecting; spust(); }, { rootMargin: '80px' });
  io.observe(el);
  const naSkryti = () => spust();
  document.addEventListener('visibilitychange', naSkryti);
  function snimek() {
    const ted = performance.now(), dt = Math.min(0.05, (ted - posledni) / 1000);
    posledni = ted; cas += dt;
    poza(cas, dt);
    ef.krok(dt);
    ef.kresli(n, cas, klid);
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
    st.py = omez((e.clientY - (b.top + b.height * 0.35)) / Math.max(300, innerHeight / 2), -1, 1);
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
  if (location.pathname.startsWith('/ladeni/')) Object.assign(window, { __lev: { koren, mat, s, r, k } });

  const api: Maskot = {
    akce: (a) => { if (!klid) akce(a); },
    uroven: (u, sOslavou) => {
      const nova = podoba(u);
      if (nova === n || cekaPodoba?.n === nova) return;
      const cil = { n: nova } as NonNullable<typeof cekaPodoba>;
      cekaPodoba = cil;
      textury(nova).then(([m, h]) => {
        if (zniceno || cekaPodoba !== cil) { m.dispose(); h.dispose(); return; }
        if (sOslavou && nova > n && !klid) { cil.mapa = m; cil.hloubka = h; akce('levelup'); }
        else { nasad(m, h); n = nova; cekaPodoba = null; }
      });
    },
    znic: () => {
      if (zniceno) return;
      zniceno = true;
      bezi = false; cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', naSkryti);
      removeEventListener('pointermove', naPohyb);
      document.documentElement.removeEventListener('pointerleave', naOdchod);
      (mat.uniforms.mapa.value as THREE.Texture).dispose(); (mat.uniforms.hloubka.value as THREE.Texture).dispose();
      mat.dispose(); geo.dispose(); r.dispose();
      cv.remove(); efCv.remove();
    },
  };
  return api;
}
