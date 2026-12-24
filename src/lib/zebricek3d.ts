// 3D žebříček (three.js): věže z mincí (majetek lidí) nebo budovy s patry (tržby firem).
// Poctivost: výška věže odpovídá hodnotě (1 mince / 1 patro = 10 jednotek, tedy 10 mld. Kč), všechny věže stojí
// na stejné základně a kamera je ortografická, takže výšky jdou porovnat i u věží vzadu a po otočení.
// Načítá se až ve chvíli, kdy je scéna u obrazovky (viz src/components/Zebricek3D.astro).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type Rezim = 'mince' | 'budovy';
export type Bod = { x: number; y: number };
export type Udalosti = {
  naKlik: (i: number) => void;
  naNajeti: (i: number | null) => void;
  naPozice: (body: Bod[]) => void;
  // barvy podstavců (u mincí obor, u budov značka); volá se znovu po přepnutí tmavého režimu
  barvy: () => string[];
};
export type Scena = { vyber: (i: number) => void; najed: (i: number | null) => void; znic: () => void };

export const NA_JEDNOTKU = 10;
const R = 23; // poloměr mince
const B = 44; // šířka budovy
const KROK_MINCE = 7.2; // výška jedné mince včetně mezery = 10 jednotek
const MEZERA = 0.9;
const PATRO = 5.6; // výška jednoho patra = 10 jednotek
const PODSTAVEC = 5;
const DESKA = 14;

const plynule = (t: number) => 1 - Math.pow(1 - t, 3);
const omez = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function platno(w: number, h: number, kresli: (x: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  kresli(c.getContext('2d')!);
  return c;
}

// Vroubkovaný okraj mince a vystouplý lem na líci (jen reliéf, barvu dává materiál)
function texturyMince() {
  const hrana = new THREE.CanvasTexture(platno(256, 8, (x) => {
    x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, 256, 8);
    x.fillStyle = '#ffffff';
    for (let i = 0; i < 256; i += 4) x.fillRect(i, 0, 2, 8);
  }));
  hrana.wrapS = THREE.RepeatWrapping; hrana.repeat.set(3, 1);
  const lic = new THREE.CanvasTexture(platno(256, 256, (x) => {
    x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
    x.lineWidth = 16; x.strokeStyle = '#ffffff';
    x.beginPath(); x.arc(128, 128, 114, 0, Math.PI * 2); x.stroke();
    x.lineWidth = 3; x.strokeStyle = '#5c5c5c';
    x.beginPath(); x.arc(128, 128, 92, 0, Math.PI * 2); x.stroke();
    x.fillStyle = '#b0b0b0';
    x.beginPath(); x.arc(128, 128, 44, 0, Math.PI * 2); x.fill();
  }));
  return { hrana, lic };
}

// Fasáda: jedno pole = jeden úsek pásového okna na jednom patře (sklo, sloupky, světlý parapet).
// Svítící okna mají vlastní mapu, část úseků zůstane zhasnutá, ať budova nesvítí jako jedna plocha.
function texturyFasady() {
  const POLE = 64;
  const fasada = platno(POLE, POLE, (x) => {
    x.fillStyle = '#F3EEE5'; x.fillRect(0, 0, POLE, POLE);
    const g = x.createLinearGradient(0, 8, 0, 52);
    g.addColorStop(0, '#6F87A8'); g.addColorStop(0.45, '#3E5579'); g.addColorStop(1, '#22324F');
    x.fillStyle = g; x.fillRect(0, 8, POLE, 44);
    x.fillStyle = 'rgba(255,255,255,0.16)'; x.fillRect(0, 8, POLE, 5);
    x.fillStyle = '#D9D1C3'; x.fillRect(0, 8, 3, 44); x.fillRect(31, 8, 2, 44);
    x.fillStyle = '#E2DACB'; x.fillRect(0, 52, POLE, 3);
  });
  const drsnost = platno(POLE, POLE, (x) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, POLE, POLE);
    x.fillStyle = '#2a2a2a'; x.fillRect(3, 8, 28, 44); x.fillRect(33, 8, 31, 44);
  });
  const SL = 3, RA = 16;
  const svetla = platno(POLE * SL, POLE * RA, (x) => {
    x.fillStyle = '#000000'; x.fillRect(0, 0, POLE * SL, POLE * RA);
    let s = 11;
    const nahoda = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let r = 0; r < RA; r++) for (let c = 0; c < SL * 2; c++) {
      if (nahoda() < 0.22) continue;
      const jas = Math.round(170 + 85 * nahoda());
      x.fillStyle = `rgb(${jas},${jas},${jas})`;
      x.fillRect(c * (POLE / 2) + 3, r * POLE + 9, POLE / 2 - 4, 42);
    }
  });
  return { fasada, drsnost, svetla, SL, RA };
}

function zaobdelnik(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}

const cssBarva = (nazev: string, zaloha: string) => {
  const v = getComputedStyle(document.documentElement).getPropertyValue(nazev).trim();
  return v || zaloha;
};

export function spust(scena: HTMLElement, canvas: HTMLCanvasElement, hodnoty: number[], rezim: Rezim, u: Udalosti): Scena {
  const klid = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = hodnoty.length;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;

  const svet = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const prostredi = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  svet.environment = prostredi;
  svet.environmentIntensity = rezim === 'mince' ? 0.9 : 0.55;

  svet.add(new THREE.HemisphereLight('#ffffff', '#D9CFBD', 1.1));
  const slunce = new THREE.DirectionalLight('#FFF6E8', 2.4);
  slunce.position.set(-260, 620, 380);
  slunce.castShadow = true;
  slunce.shadow.mapSize.set(2048, 2048);
  Object.assign(slunce.shadow.camera, { left: -520, right: 520, top: 520, bottom: -520, near: 50, far: 1800 });
  slunce.shadow.bias = -0.0004;
  slunce.shadow.radius = 4;
  svet.add(slunce);

  const ROZESTUP = rezim === 'mince' ? 84 : 90;
  const kroky = rezim === 'mince' ? KROK_MINCE : PATRO;
  const vysky = hodnoty.map((h) => (h / NA_JEDNOTKU) * kroky);
  const xs = hodnoty.map((_, i) => (i - (N - 1) / 2) * ROZESTUP);
  const sirkaDesky = (N - 1) * ROZESTUP + 150;
  const hloubkaDesky = 150;

  // Deska (pódium), na kterou věže dopadají stínem, a měkký stín pod ní
  const deskaVrch = new THREE.MeshStandardMaterial({ color: '#FBF8F2', roughness: 0.92, metalness: 0 });
  const deskaBok = new THREE.MeshStandardMaterial({ color: '#E9E1D3', roughness: 0.95, metalness: 0 });
  {
    const g = new THREE.ExtrudeGeometry(zaobdelnik(sirkaDesky, hloubkaDesky, 34), { depth: DESKA, bevelEnabled: true, bevelThickness: 2, bevelSize: 2, bevelSegments: 3, curveSegments: 12 });
    const deska = new THREE.Mesh(g, [deskaVrch, deskaBok]);
    deska.rotation.x = -Math.PI / 2;
    deska.position.y = -DESKA - 2;
    deska.receiveShadow = true;
    svet.add(deska);
    const c = platno(128, 128, (x) => {
      const gr = x.createRadialGradient(64, 64, 6, 64, 64, 64);
      gr.addColorStop(0, 'rgba(27,42,74,0.28)'); gr.addColorStop(1, 'rgba(27,42,74,0)');
      x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    });
    const stin = new THREE.Mesh(new THREE.PlaneGeometry(sirkaDesky * 1.25, hloubkaDesky * 2.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    stin.rotation.x = -Math.PI / 2; stin.position.set(30, -DESKA - 5, 30);
    svet.add(stin);
  }

  // Věže
  type Vez = { skupina: THREE.Group; zasah: THREE.Mesh; materialy: THREE.MeshStandardMaterial[]; podstavec: THREE.MeshStandardMaterial; mince?: THREE.InstancedMesh; cile?: number[]; tloustky?: number[]; budova?: THREE.Group };
  const veze: Vez[] = [];
  const valec = new THREE.CylinderGeometry(R, R, 1, 56, 1);
  const tm = rezim === 'mince' ? texturyMince() : null;
  const tf = rezim === 'budovy' ? texturyFasady() : null;
  const zlato = new THREE.Color('#D9A23C');
  const zlatoVyber = new THREE.Color('#F5A43B');
  const orez = new THREE.Plane(new THREE.Vector3(0, 1, 0), -PODSTAVEC + 0.01);

  hodnoty.forEach((_, i) => {
    const skupina = new THREE.Group();
    skupina.position.set(xs[i], 0, 0);
    svet.add(skupina);
    const podstavec = new THREE.MeshStandardMaterial({ color: '#1B2A4A', roughness: 0.6, metalness: 0.05 });
    const zakladna = rezim === 'mince'
      ? new THREE.Mesh(new THREE.CylinderGeometry(R + 6, R + 7, PODSTAVEC, 56), podstavec)
      : new THREE.Mesh(new THREE.BoxGeometry(B + 12, PODSTAVEC, B + 12), podstavec);
    zakladna.position.y = PODSTAVEC / 2;
    zakladna.castShadow = true; zakladna.receiveShadow = true;
    skupina.add(zakladna);
    const H = vysky[i];
    const vez: Vez = { skupina, zasah: null as any, materialy: [], podstavec };

    if (rezim === 'mince') {
      const hranaM = new THREE.MeshStandardMaterial({ color: zlato.clone(), metalness: 0.92, roughness: 0.34, bumpMap: tm!.hrana, bumpScale: 1.2 });
      const licM = new THREE.MeshStandardMaterial({ color: zlato.clone(), metalness: 0.92, roughness: 0.3, bumpMap: tm!.lic, bumpScale: 1.5 });
      const pocet = Math.ceil(H / KROK_MINCE - 0.02);
      const mince = new THREE.InstancedMesh(valec, [hranaM, licM, licM], pocet);
      mince.castShadow = true; mince.receiveShadow = true;
      const cile: number[] = [], tloustky: number[] = [];
      for (let j = 0; j < pocet; j++) {
        const spodek = j * KROK_MINCE;
        const t = Math.max(0.6, Math.min(KROK_MINCE, H - spodek) - MEZERA);
        cile.push(PODSTAVEC + spodek + t / 2); tloustky.push(t);
      }
      vez.mince = mince; vez.cile = cile; vez.tloustky = tloustky;
      vez.materialy = [hranaM, licM];
      skupina.add(mince);
    } else {
      const patra = H / PATRO;
      const fasada = (svetla: boolean) => {
        const map = new THREE.CanvasTexture(tf!.fasada); map.colorSpace = THREE.SRGBColorSpace;
        const rough = new THREE.CanvasTexture(tf!.drsnost);
        const emis = new THREE.CanvasTexture(tf!.svetla); emis.colorSpace = THREE.SRGBColorSpace;
        for (const t of [map, rough]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(tf!.SL, patra); t.anisotropy = 4; }
        emis.wrapS = emis.wrapT = THREE.RepeatWrapping; emis.repeat.set(1, patra / tf!.RA); emis.offset.y = svetla ? 0 : 0.37;
        return new THREE.MeshStandardMaterial({ map, roughnessMap: rough, roughness: 1, metalness: 0.08, emissiveMap: emis, emissive: new THREE.Color('#FFA94D'), emissiveIntensity: 0, clippingPlanes: [orez], clipShadows: true });
      };
      const predni = fasada(true), bocni = fasada(false);
      const strecha = new THREE.MeshStandardMaterial({ color: '#E6DED0', roughness: 0.9, clippingPlanes: [orez] });
      const budova = new THREE.Group();
      const telo = new THREE.Mesh(new THREE.BoxGeometry(B, H, B), [bocni, bocni, strecha, strecha, predni, predni]);
      telo.position.y = PODSTAVEC + H / 2;
      telo.castShadow = true; telo.receiveShadow = true;
      budova.add(telo);
      const korunaM = new THREE.MeshStandardMaterial({ color: '#1B2A4A', roughness: 0.5, metalness: 0.1, clippingPlanes: [orez] });
      const koruna = new THREE.Mesh(new THREE.BoxGeometry(B + 3, 5, B + 3), korunaM);
      koruna.position.y = PODSTAVEC + H + 2.5; koruna.castShadow = true;
      budova.add(koruna);
      // malá nástavba na střeše, ať střechy nejsou ploché krabice
      const nastavba = new THREE.Mesh(new THREE.BoxGeometry(B * 0.42, 6, B * 0.42), strecha);
      nastavba.position.set(-B * 0.12, PODSTAVEC + H + 8, -B * 0.1); nastavba.castShadow = true;
      budova.add(nastavba);
      vez.budova = budova;
      vez.materialy = [predni, bocni];
      (vez as any).koruna = korunaM;
      skupina.add(budova);
    }

    const zasah = new THREE.Mesh(
      rezim === 'mince' ? new THREE.CylinderGeometry(R + 8, R + 8, H + PODSTAVEC + 30, 12) : new THREE.BoxGeometry(B + 14, H + PODSTAVEC + 30, B + 14),
      new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
    );
    zasah.position.y = (H + PODSTAVEC + 30) / 2;
    zasah.userData.i = i;
    skupina.add(zasah);
    vez.zasah = zasah;
    veze.push(vez);
  });

  // Prstenec pod vybranou věží
  const prstenM = new THREE.MeshBasicMaterial({ color: '#F08829', transparent: true, opacity: 0.9, depthWrite: false });
  const prsten = rezim === 'mince'
    ? new THREE.Mesh(new THREE.RingGeometry(R + 11, R + 14.5, 64), prstenM)
    : new THREE.Mesh(new THREE.RingGeometry(B * 0.78, B * 0.78 + 3.5, 4, 1, Math.PI / 4), prstenM);
  prsten.rotation.x = -Math.PI / 2;
  prsten.position.y = 0.4;
  svet.add(prsten);

  function nastavBarvy() {
    const b = u.barvy();
    veze.forEach((v, i) => {
      v.podstavec.color.set(b[i] || '#1B2A4A');
      if ((v as any).koruna) (v as any).koruna.color.set(b[i] || '#1B2A4A');
    });
    deskaVrch.color.set(cssBarva('--scena-3d-1', '#FBF8F2'));
    deskaBok.color.set(cssBarva('--scena-3d-3', '#E9E1D3'));
    prstenM.color.set(cssBarva('--orange', '#F08829'));
    pozadovano = true;
  }

  // Kamera: ortografická, otáčení vlastní (vodorovně i na dotyku, svisle jen myší), stránka se dál dá posouvat
  const kamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 5000);
  const maxV = Math.max(...vysky);
  const cil = new THREE.Vector3(0, maxV * 0.38, 0);
  // Na úzkém displeji víc z úhlu: řada věží je strmější a věže vyjdou větší
  const VYCHOZI = { az: rezim === 'mince' ? 0.5 : 0.44, pol: 1.13 };
  const nastavVychozi = () => { VYCHOZI.az = sirka < 620 ? 0.66 : rezim === 'mince' ? 0.34 : 0.3; };
  const stav = { az: VYCHOZI.az, pol: VYCHOZI.pol, cilAz: VYCHOZI.az, cilPol: VYCHOZI.pol };
  const LIM = { az: [-0.2, 0.82], pol: [0.95, 1.32] };
  const umisti = () => {
    const r = 1500;
    kamera.position.set(cil.x + r * Math.sin(stav.pol) * Math.sin(stav.az), cil.y + r * Math.cos(stav.pol), cil.z + r * Math.sin(stav.pol) * Math.cos(stav.az));
    kamera.lookAt(cil);
    kamera.updateMatrixWorld();
  };

  // Rámování: celý výjev (s místem pro štítky nad věžemi) se vejde do plátna ve výchozím pohledu, s rezervou na otočení
  let sirka = 1, vyska = 1;
  const DOLE_PX = 18;
  function zarámuj() {
    const az = stav.az, pol = stav.pol;
    stav.az = VYCHOZI.az; stav.pol = VYCHOZI.pol; umisti();
    const body: THREE.Vector3[] = [];
    for (const x of [-sirkaDesky / 2, sirkaDesky / 2]) for (const z of [-hloubkaDesky / 2, hloubkaDesky / 2]) body.push(new THREE.Vector3(x, -DESKA, z));
    veze.forEach((_, i) => { for (const dx of [-R, R]) body.push(new THREE.Vector3(xs[i] + dx, PODSTAVEC + vysky[i] + 10, 0)); });
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const b of body) {
      b.applyMatrix4(kamera.matrixWorldInverse);
      x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x); y0 = Math.min(y0, b.y); y1 = Math.max(y1, b.y);
    }
    const rezerva = 1.06;
    let w = (x1 - x0) * rezerva, h = y1 - y0;
    // místo pro štítky nahoře a malý okraj dole (v pixelech převedených na jednotky scény)
    const STITEK_PX = sirka < 620 ? 104 : 136;
    h = (h * vyska) / Math.max(120, vyska - STITEK_PX - DOLE_PX);
    const pomer = sirka / vyska;
    if (w / h > pomer) h = w / pomer; else w = h * pomer;
    const cx = (x0 + x1) / 2;
    const jednotka = h / vyska;
    const dole = y0 - DOLE_PX * jednotka - (h - (y1 - y0) - (STITEK_PX + DOLE_PX) * jednotka) / 2;
    kamera.left = cx - w / 2; kamera.right = cx + w / 2;
    kamera.bottom = dole; kamera.top = dole + h;
    kamera.updateProjectionMatrix();
    stav.az = az; stav.pol = pol; umisti();
    pozadovano = true;
  }

  function velikost() {
    const r = scena.getBoundingClientRect();
    const uzka = sirka < 620;
    sirka = Math.max(1, r.width); vyska = Math.max(1, r.height);
    nastavVychozi();
    if (uzka !== sirka < 620) { stav.az = stav.cilAz = VYCHOZI.az; }
    renderer.setSize(sirka, vyska, false);
    zarámuj();
  }

  // Vstupní animace: mince padají jedna po druhé, budovy rostou ze země
  const start = performance.now() + 150;
  const SPOZDENI = 0.085, MINCE_ZA = 0.014, PAD = 0.32, RUST = 1.1;
  let animuje = !klid;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
  const natoceni = veze.map((v) => (v.cile ?? []).map(() => Math.random() * Math.PI * 2));
  const posun = veze.map((v) => (v.cile ?? []).map(() => [(Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9]));
  function snimek(ted: number) {
    const t = klid ? 1e9 : (ted - start) / 1000;
    let hotovo = true;
    veze.forEach((v, i) => {
      const d = i * SPOZDENI;
      if (v.mince) {
        v.cile!.forEach((y, j) => {
          const k = omez((t - d - j * MINCE_ZA) / PAD, 0, 1);
          if (k < 1) hotovo = false;
          const e = plynule(k);
          q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, natoceni[i][j]);
          const s = k <= 0 ? 0.0001 : 1;
          sc.set(s, v.tloustky![j] * s, s);
          pos.set(posun[i][j][0], y + (1 - e) * 70, posun[i][j][1]);
          m4.compose(pos, q, sc);
          v.mince!.setMatrixAt(j, m4);
        });
        v.mince.instanceMatrix.needsUpdate = true;
      } else if (v.budova) {
        const k = omez((t - d * 1.4) / RUST, 0, 1);
        if (k < 1) hotovo = false;
        v.budova.position.y = -(1 - plynule(k)) * (vysky[i] + 12);
      }
    });
    if (hotovo) animuje = false;
  }

  // Výběr a najetí
  let vybrana = 0, najeta: number | null = null;
  function zvyrazni() {
    veze.forEach((v, i) => {
      const vyb = i === vybrana, naj = i === najeta;
      if (rezim === 'mince') {
        for (const m of v.materialy) {
          m.color.copy(vyb ? zlatoVyber : zlato);
          m.emissive.set(vyb ? '#6B3300' : '#3A2500');
          m.emissiveIntensity = vyb ? 0.35 : naj ? 0.5 : 0;
        }
      } else {
        for (const m of v.materialy) m.emissiveIntensity = vyb ? 2.2 : naj ? 0.8 : 0;
      }
    });
    prsten.position.x = xs[vybrana];
    pozadovano = true;
  }

  // Ovládání myší a dotykem
  const paprsek = new THREE.Raycaster();
  const ukazatel = new THREE.Vector2();
  const zasahy = veze.map((v) => v.zasah);
  const trefa = (e: PointerEvent): number | null => {
    const r = canvas.getBoundingClientRect();
    ukazatel.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    paprsek.setFromCamera(ukazatel, kamera);
    const z = paprsek.intersectObjects(zasahy, false)[0];
    return z ? (z.object.userData.i as number) : null;
  };
  let tah: { x: number; y: number; az: number; pol: number; id: number; mys: boolean; pohnul: boolean } | null = null;
  let posledniDotek = 0;
  const dolu = (e: PointerEvent) => {
    tah = { x: e.clientX, y: e.clientY, az: stav.cilAz, pol: stav.cilPol, id: e.pointerId, mys: e.pointerType === 'mouse', pohnul: false };
    posledniDotek = performance.now();
  };
  const pohyb = (e: PointerEvent) => {
    if (tah && e.pointerId === tah.id) {
      const dx = e.clientX - tah.x, dy = e.clientY - tah.y;
      if (!tah.pohnul && Math.hypot(dx, dy) > 6) {
        tah.pohnul = true;
        if (tah.mys) canvas.setPointerCapture(e.pointerId);
      }
      if (tah.pohnul) {
        stav.cilAz = omez(tah.az - dx * 0.006, LIM.az[0], LIM.az[1]);
        if (tah.mys) stav.cilPol = omez(tah.pol - dy * 0.004, LIM.pol[0], LIM.pol[1]);
        posledniDotek = performance.now();
        canvas.classList.add('je-tah');
      }
      return;
    }
    if (e.pointerType === 'mouse') {
      const i = trefa(e);
      if (i !== najeta) { najeta = i; zvyrazni(); u.naNajeti(i); canvas.style.cursor = i === null ? 'grab' : 'pointer'; }
    }
  };
  const nahoru = (e: PointerEvent) => {
    if (!tah || e.pointerId !== tah.id) return;
    if (!tah.pohnul) { const i = trefa(e); if (i !== null) u.naKlik(i); }
    tah = null;
    canvas.classList.remove('je-tah');
  };
  const pryc = () => { tah = null; canvas.classList.remove('je-tah'); if (najeta !== null) { najeta = null; zvyrazni(); u.naNajeti(null); } };
  canvas.addEventListener('pointerdown', dolu);
  canvas.addEventListener('pointermove', pohyb);
  canvas.addEventListener('pointerup', nahoru);
  canvas.addEventListener('pointercancel', pryc);
  canvas.addEventListener('pointerleave', () => { if (!tah) pryc(); });
  canvas.style.cursor = 'grab';

  // Smyčka: kreslí jen když je scéna vidět; v klidu se pomalu pohupuje
  const pomocny = new THREE.Vector3();
  let pozadovano = true, bezi = false, rafId = 0, viditelna = false;
  let posledni: string = '';
  function promitni() {
    const body = veze.map((v, i) => {
      pomocny.set(xs[i], PODSTAVEC + vysky[i] + (rezim === 'budovy' ? 14 : 6), 0).project(kamera);
      return { x: (pomocny.x * 0.5 + 0.5) * sirka, y: (-pomocny.y * 0.5 + 0.5) * vyska };
    });
    const klic = body.map((b) => `${b.x.toFixed(1)},${b.y.toFixed(1)}`).join(';');
    if (klic !== posledni) { posledni = klic; u.naPozice(body); }
  }
  function smycka(ted: number) {
    rafId = requestAnimationFrame(smycka);
    if (animuje) { snimek(ted); pozadovano = true; }
    const necinny = ted - posledniDotek > 3500 && !tah;
    if (!klid && necinny) {
      stav.cilAz = VYCHOZI.az + 0.12 * Math.sin((ted - posledniDotek - 3500) / 5200);
    }
    const dAz = stav.cilAz - stav.az, dPol = stav.cilPol - stav.pol;
    if (Math.abs(dAz) > 1e-5 || Math.abs(dPol) > 1e-5) {
      const k = klid ? 1 : 0.12;
      stav.az += dAz * k; stav.pol += dPol * k;
      umisti(); pozadovano = true;
    }
    if (!klid) {
      const s = 1 + 0.06 * Math.sin(ted / 420);
      prsten.scale.set(s, s, 1);
      prstenM.opacity = 0.65 + 0.3 * Math.sin(ted / 420);
      pozadovano = true;
    }
    if (pozadovano) { renderer.render(svet, kamera); promitni(); pozadovano = false; }
  }
  const spustSmycku = () => { if (!bezi && viditelna && !document.hidden && !document.documentElement.classList.contains('bp-otevreny')) { bezi = true; rafId = requestAnimationFrame(smycka); } };
  const zastav = () => { bezi = false; cancelAnimationFrame(rafId); };
  const pozorovatel = new IntersectionObserver(([z]) => { viditelna = z.isIntersecting; if (viditelna) spustSmycku(); else zastav(); });
  pozorovatel.observe(scena);
  const naSkryti = () => (document.hidden ? zastav() : spustSmycku());
  document.addEventListener('visibilitychange', naSkryti);
  // pod otevřeným bočním panelem scéna stojí
  const naPanel = (e: Event) => ((e as CustomEvent).detail.otevreny ? zastav() : spustSmycku());
  document.addEventListener('bocni-panel', naPanel);
  const zmenaVelikosti = new ResizeObserver(() => velikost());
  zmenaVelikosti.observe(scena);
  const tema = new MutationObserver(() => nastavBarvy());
  tema.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] });

  nastavBarvy();
  velikost();
  snimek(klid ? 1e12 : performance.now());
  zvyrazni();
  renderer.render(svet, kamera);
  promitni();

  return {
    vyber(i) { vybrana = i; zvyrazni(); },
    najed(i) { najeta = i; zvyrazni(); },
    znic() {
      zastav(); pozorovatel.disconnect(); zmenaVelikosti.disconnect(); tema.disconnect();
      document.removeEventListener('visibilitychange', naSkryti);
      document.removeEventListener('bocni-panel', naPanel);
      renderer.dispose(); pmrem.dispose(); prostredi.dispose();
    },
  };
}
