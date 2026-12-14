// 3D ikony her (three.js) ve stejném stylu jako maskot. Na webu se nekreslí živě: dílna /ladeni/ikony/ z nich
// vyrobí obrázky public/hry/ikony/{id}.webp (průhledné pozadí), které používá rozcestník her, úvod a „Zahraj si ještě“.
//   spojky  – čtyři barevné dlaždice skupin spojené řetízkem
//   top5    – medaile s pětkou na stužce (Pětiboj)
//   kdeakdy – stará fotka ve fotorámečku se špendlíkem z mapy
//   vlajky  – stolní glóbus s praporky států
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';

export const IKONY_HER = ['spojky', 'top5', 'kdeakdy', 'vlajky'] as const;
export type IkonaHry = (typeof IKONY_HER)[number];

// Obrysy znaků z písma Montserrat Black (velikost 100, účaří y = 0)
const PET = 'M28.10 1.60L28.10 1.60Q20.90 1.60 13.50 0Q6.10-1.60 0.50-4.70L0.50-4.70L8.50-22.10Q13-19.50 17.90-18.25Q22.80-17 27.20-17L27.20-17Q31.20-17 33.80-18.40Q36.40-19.80 36.40-22.50L36.40-22.50Q36.40-24 35.50-25.15Q34.60-26.30 32.35-26.90Q30.10-27.50 25.80-27.50L25.80-27.50L5.50-27.50L9-70L55.50-70L55.50-52.20L28.40-52.20L27.90-45.30L31.50-45.30Q41.90-45.300 48.15-42.30Q54.40-39.30 57.25-34.25Q60.10-29.20 60.10-23Q60.10-16.80 56.75-11.15Q53.40-5.50 46.35-1.95Q39.30 1.60 28.10 1.60Z';

const fyz = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(o);
function mesh(g: THREE.BufferGeometry, m: THREE.Material, stin = true) {
  const x = new THREE.Mesh(g, m);
  x.castShadow = stin; x.receiveShadow = true;
  return x;
}
function platno(w: number, h: number, kresli: (x: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  kresli(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const obrazek = (src: string) => new Promise<HTMLImageElement>((ok, chyba) => { const i = new Image(); i.onload = () => ok(i); i.onerror = chyba; i.src = src; });

function vlajka(kod: 'cz' | 'jp' | 'br') {
  return platno(192, 128, (x) => {
    if (kod === 'cz') {
      x.fillStyle = '#fff'; x.fillRect(0, 0, 192, 64); x.fillStyle = '#D7141A'; x.fillRect(0, 64, 192, 64);
      x.fillStyle = '#11457E'; x.beginPath(); x.moveTo(0, 0); x.lineTo(96, 64); x.lineTo(0, 128); x.fill();
    } else if (kod === 'jp') {
      x.fillStyle = '#fff'; x.fillRect(0, 0, 192, 128); x.fillStyle = '#BC002D'; x.beginPath(); x.arc(96, 64, 36, 0, Math.PI * 2); x.fill();
    } else {
      x.fillStyle = '#009C3B'; x.fillRect(0, 0, 192, 128); x.fillStyle = '#FFDF00'; x.beginPath(); x.moveTo(96, 12); x.lineTo(180, 64); x.lineTo(96, 116); x.lineTo(12, 64); x.fill();
      x.fillStyle = '#002776'; x.beginPath(); x.arc(96, 64, 28, 0, Math.PI * 2); x.fill();
    }
  });
}

function zakladScena() {
  const s = new THREE.Scene();
  s.add(new THREE.HemisphereLight(0xfff4e6, 0xcdbd9f, 0.7));
  const klic = new THREE.DirectionalLight(0xfff0de, 2.5);
  klic.position.set(-2.2, 5, 4.5);
  klic.castShadow = true;
  klic.shadow.mapSize.set(2048, 2048);
  Object.assign(klic.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: 1, far: 14 });
  klic.shadow.bias = -0.0004; klic.shadow.normalBias = 0.02;
  s.add(klic);
  const okraj = new THREE.DirectionalLight(0xffd6ae, 1.4);
  okraj.position.set(3.5, 2.5, -3);
  s.add(okraj);
  const vypln = new THREE.DirectionalLight(0xdfe8ff, 0.5);
  vypln.position.set(3, 1, 4);
  s.add(vypln);
  return s;
}

// Měkký stín pod ikonou (ikona „levituje“ nad barevnou dlaždicí)
function stin(sirka: number, y: number) {
  const t = platno(128, 128, (x) => {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,0.42)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(sirka, sirka * 0.42), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = y;
  return m;
}

const BARVY_SKUPIN = [0xe8b04b, 0x1e9e91, 0x3b6fb6, 0xe0664f];

function spojky() {
  const g = new THREE.Group();
  const kremova = fyz({ color: 0xfaf6ee, roughness: 0.35, clearcoat: 0.6 });
  // čtvrtá dlaždice je ještě „neodhalená“ (krémová), ať je na korálové barvě Spojek vidět
  [BARVY_SKUPIN[0], BARVY_SKUPIN[1], BARVY_SKUPIN[2], 0xfaf6ee].forEach((b, i) => {
    const x = i % 2 ? 0.54 : -0.54, y = i < 2 ? 0.54 : -0.54;
    const m = fyz({ color: b, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.25 });
    const d = mesh(new RoundedBoxGeometry(0.96, 0.96, 0.26, 6, 0.16), m);
    d.position.set(x, y, i === 2 ? 0.14 : 0);
    g.add(d);
    // „slovo“ na dlaždici
    const slovo = mesh(new RoundedBoxGeometry(0.56, 0.13, 0.05, 3, 0.05), i === 3 ? fyz({ color: 0x1b2a4a, roughness: 0.4 }) : kremova, false);
    slovo.position.set(x, y, (i === 2 ? 0.14 : 0) + 0.14);
    g.add(slovo);
  });
  // řetízek: dvě do sebe zapadající oka přes střed
  const kov = fyz({ color: 0x1b2a4a, metalness: 0.55, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 });
  const oko1 = mesh(new THREE.TorusGeometry(0.27, 0.075, 20, 48), kov);
  oko1.position.set(-0.17, 0.02, 0.34); oko1.rotation.set(0, 0.25, 0.6);
  const oko2 = mesh(new THREE.TorusGeometry(0.27, 0.075, 20, 48), kov);
  oko2.position.set(0.17, -0.02, 0.34); oko2.rotation.set(Math.PI / 2, 0.15, 0.6);
  g.add(oko1, oko2);
  g.rotation.set(-0.42, 0.32, 0.06);
  g.position.y = 0.15;
  return g;
}

function petiboj() {
  const g = new THREE.Group();
  const zlata = fyz({ color: 0xe9b347, metalness: 1, roughness: 0.24 });
  const smalt = fyz({ color: 0x1b2a4a, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 });
  // stužka se dvěma pruhy, za medailí
  const stuha = platno(64, 256, (x) => {
    x.fillStyle = '#F08829'; x.fillRect(0, 0, 64, 256);
    x.fillStyle = '#F2EDE3'; x.fillRect(22, 0, 20, 256);
    x.fillStyle = '#1B2A4A'; x.fillRect(28, 0, 8, 256);
  });
  const mStuha = fyz({ map: stuha, roughness: 0.6, sheen: 0.6, sheenColor: new THREE.Color(0xffffff), side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const p = mesh(new RoundedBoxGeometry(0.44, 1.3, 0.035, 2, 0.015), mStuha);
    p.position.set(0.27 * s, 0.98, -0.1); p.rotation.z = -0.38 * s;
    g.add(p);
  }
  const medaile = new THREE.Group();
  const kotouc = mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.16, 72), zlata);
  kotouc.rotation.x = Math.PI / 2;
  medaile.add(kotouc);
  const lem = mesh(new THREE.TorusGeometry(0.8, 0.055, 16, 72), zlata);
  lem.position.z = 0.08;
  medaile.add(lem);
  const stred = mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.04, 64), smalt, false);
  stred.rotation.x = Math.PI / 2; stred.position.z = 0.09;
  medaile.add(stred);
  // pětka z písma Montserrat Black
  const cesty = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${PET}"/></svg>`).paths;
  const tvary = cesty.flatMap((p) => SVGLoader.createShapes(p));
  const cislo = mesh(new THREE.ExtrudeGeometry(tvary, { depth: 6, bevelEnabled: true, bevelSize: 1.6, bevelThickness: 1.6, bevelSegments: 4, curveSegments: 16 }), zlata, false);
  cislo.geometry.center();
  cislo.scale.set(0.0118, -0.0118, 0.0118);
  cislo.position.set(0.01, 0, 0.16);
  medaile.add(cislo);
  // pět hvězdiček na okraji (pět disciplín)
  const hv = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.026 : 0.06; if (i === 0) hv.moveTo(Math.cos(a) * r, Math.sin(a) * r); else hv.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  const hg = new THREE.ExtrudeGeometry(hv, { depth: 0.02, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 });
  for (let i = 0; i < 5; i++) {
    const a = Math.PI / 2 + (i - 2) * 0.42;
    const h = mesh(hg, smalt, false);
    h.position.set(Math.cos(a) * 0.71, Math.sin(a) * 0.71, 0.085);
    medaile.add(h);
  }
  g.add(medaile);
  g.rotation.set(-0.12, 0.38, 0.08);
  g.position.y = -0.34;
  g.scale.setScalar(0.93);
  return g;
}

async function kdeakdy() {
  const g = new THREE.Group();
  const papir = fyz({ color: 0xfbf8f1, roughness: 0.75, sheen: 0.3, sheenColor: new THREE.Color(0xffffff) });
  const fotka = async (src: string) => {
    const img = await obrazek(src);
    const t = platno(512, 512, (x) => {
      const s = Math.min(img.width, img.height);
      x.filter = 'grayscale(1) sepia(0.25) contrast(1.05)';
      x.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 512, 512);
    });
    const r = new THREE.Group();
    const ram = mesh(new RoundedBoxGeometry(1.36, 1.6, 0.05, 3, 0.03), papir);
    r.add(ram);
    const obr = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 1.16), fyz({ map: t, roughness: 0.7 }));
    obr.position.set(0, 0.12, 0.027);
    r.add(obr);
    return r;
  };
  const zadni = await fotka('/hry/kde-a-kdy/zl1949-m.webp');
  zadni.position.set(0.32, 0.12, -0.18); zadni.rotation.z = 0.2;
  const predni = await fotka('/hry/kde-a-kdy/ph1956-m.webp');
  predni.rotation.z = -0.1;
  g.add(zadni, predni);
  // špendlík z mapy zapíchnutý do fotky
  const spendlik = new THREE.Group();
  const hlava = mesh(new THREE.SphereGeometry(0.2, 32, 24), fyz({ color: 0xf08829, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }));
  const jehla = mesh(new THREE.ConeGeometry(0.035, 0.42, 16), fyz({ color: 0xc9ced6, metalness: 1, roughness: 0.25 }));
  jehla.position.y = -0.27; jehla.rotation.x = Math.PI;
  const lesk = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
  lesk.position.set(-0.07, 0.08, 0.14);
  spendlik.add(hlava, jehla, lesk);
  spendlik.position.set(0.5, 0.82, 0.3); spendlik.rotation.set(0.55, 0, -0.35);
  g.add(spendlik);
  g.rotation.set(-0.25, 0.3, 0);
  g.position.y = 0.05;
  return g;
}

async function vlajky() {
  const g = new THREE.Group();
  // mořská modrá s pevninou z public/maskot/zeme.png
  const img = await obrazek('/maskot/zeme.png');
  const t = platno(1024, 512, (x) => {
    x.fillStyle = '#7FB0DC'; x.fillRect(0, 0, 1024, 512);
    const m = document.createElement('canvas'); m.width = 1024; m.height = 512;
    const mx = m.getContext('2d')!; mx.drawImage(img, 0, 0, 1024, 512); mx.globalCompositeOperation = 'source-in'; mx.fillStyle = '#F4EAD3'; mx.fillRect(0, 0, 1024, 512);
    x.drawImage(m, 0, 0);
  });
  const koule = mesh(new THREE.SphereGeometry(0.82, 64, 48), fyz({ map: t, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.12 }));
  koule.rotation.set(0.45, -1.85, 0);
  const mosaz = fyz({ color: 0xe9b347, metalness: 1, roughness: 0.3 });
  // poledník: půloblouk od spodního k hornímu pólu, natočený dozadu vlevo, se sklonem osy jako u stolního glóbusu
  const poledn = mesh(new THREE.TorusGeometry(0.93, 0.032, 12, 72, Math.PI), mosaz);
  poledn.rotation.z = -Math.PI / 2;
  const drzak = new THREE.Group();
  drzak.add(poledn);
  drzak.rotation.y = Math.PI + 0.75;
  const osa = new THREE.Group();
  osa.add(koule, drzak);
  osa.rotation.z = -0.38;
  g.add(osa);
  const nozka = mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.32, 20), mosaz);
  nozka.position.y = -1.02;
  const podstavec = mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.12, 48), fyz({ color: 0x1b2a4a, roughness: 0.35, clearcoat: 0.8 }));
  podstavec.position.y = -1.2;
  g.add(nozka, podstavec);
  // praporky států zapíchnuté do glóbusu
  const tyc = fyz({ color: 0xf5f1e8, roughness: 0.3, clearcoat: 0.5 });
  const praporek = (kod: 'cz' | 'jp' | 'br', smer: THREE.Vector3, delka: number) => {
    const p = new THREE.Group();
    const n = smer.clone().normalize();
    const zerd = mesh(new THREE.CylinderGeometry(0.024, 0.024, delka, 10), tyc);
    zerd.position.y = delka / 2;
    const kulicka = mesh(new THREE.SphereGeometry(0.035, 12, 8), fyz({ color: 0xf08829, roughness: 0.2, clearcoat: 1 }));
    kulicka.position.y = delka;
    const geo = new THREE.PlaneGeometry(0.52, 0.35, 12, 1);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) + 0.26; pos.setZ(i, Math.sin(x * 8) * 0.035 * (x / 0.52)); }
    geo.computeVertexNormals();
    const latka = mesh(geo, fyz({ map: vlajka(kod), roughness: 0.6, sheen: 0.5, sheenColor: new THREE.Color(0xffffff), side: THREE.DoubleSide }));
    latka.position.set(0.26, delka - 0.2, 0);
    p.add(zerd, kulicka, latka);
    p.position.copy(n.clone().multiplyScalar(0.8));
    p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    return p;
  };
  g.add(praporek('cz', new THREE.Vector3(-0.05, 0.7, 0.72), 0.62));
  g.add(praporek('jp', new THREE.Vector3(0.82, 0.32, 0.42), 0.5));
  g.add(praporek('br', new THREE.Vector3(-0.78, -0.02, 0.58), 0.5));
  g.rotation.set(0.05, -0.12, 0);
  g.position.y = 0.22;
  return g;
}

/** Vykreslí ikonu hry do PNG (data URL), průhledné pozadí. */
export async function vykresliIkonu(id: IkonaHry, velikost = 512) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NeutralToneMapping;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  r.setPixelRatio(1);
  r.setSize(velikost, velikost, false);
  r.setClearColor(0x000000, 0);
  const s = zakladScena();
  const pm = new THREE.PMREMGenerator(r);
  s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  s.environmentIntensity = 0.6;
  const objekt = id === 'spojky' ? spojky() : id === 'top5' ? petiboj() : id === 'kdeakdy' ? await kdeakdy() : await vlajky();
  s.add(objekt);
  s.add(stin(2.6, -1.32));
  const k = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  k.position.set(0, 1.35, 5.5);
  k.lookAt(0, -0.08, 0);
  r.render(s, k);
  const url = r.domElement.toDataURL('image/png');
  r.dispose();
  pm.dispose();
  return url;
}
