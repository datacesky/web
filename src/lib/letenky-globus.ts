// Kreslený glóbus pro hru Letem světem: nerovná tmavá linka, pastelková textura, oblouky letů a letadlo.
//
// Aby to na telefonu běželo plynule:
// - Nerovnost linek je spočítaná jednou v souřadnicích hranic (posun závisí jen na místě, sousední země ho mají stejný).
// - Textura moře, šrafy pevniny a stín koule jsou hotové obrázky, za běhu žádné filtry.
// - Při pohybu se kreslí jen jedna linka, druhá (jako přetažená tužkou) se dokreslí v klidu.
// Přiblížení funguje jako lupa: obrys koule zůstává na místě a zvětšuje se mapa uvnitř.
import { geoNaturalEarth1 } from 'd3-geo';
import svet from '../data/svet.json';
import { ZEME } from '../data/letenky-zeme';
import { vzdalenost } from './letenky-body';

type V3 = [number, number, number];
export type Bod2 = { x: number; y: number; z: number; h: number };
export type Trasa = { od: string; kam: string };

const D = Math.PI / 180;
export const INKOUST = '#231C17';
export const PISMO = "'Grandstander Variable', Grandstander, 'Archivo Variable', sans-serif";
const BARVA = { more: '#86BBD8', pevnina: '#FBE3A2', navstivena: '#F28A1E', vybrana: '#D9473A', papir: '#FFFDF6', zlata: '#FFC93C' };
const klidne = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const naKouli = (lo: number, la: number): V3 => [Math.cos(la * D) * Math.cos(lo * D), Math.cos(la * D) * Math.sin(lo * D), Math.sin(la * D)];
const naMapu = (p: V3): [number, number] => [Math.atan2(p[1], p[0]) / D, Math.asin(Math.max(-1, Math.min(1, p[2]))) / D];
const uhel = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;
const mez = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const hladce = (t: number) => t * t * (3 - 2 * t);
export const hlavniMesto = (a3: string): V3 => naKouli(ZEME[a3][4], ZEME[a3][5]);

/* ---------- ruční nepřesnost ---------- */
const nahoda = (i: number, j: number, k: number, s: number) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7 + s * 53.3) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
function sum(x: number, y: number, z: number, s: number) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = hladce(x - i), v = hladce(y - j), w = hladce(z - k);
  const m = (a: number, b: number, t: number) => a + (b - a) * t;
  return m(m(m(nahoda(i, j, k, s), nahoda(i + 1, j, k, s), u), m(nahoda(i, j + 1, k, s), nahoda(i + 1, j + 1, k, s), u), v),
    m(m(nahoda(i, j, k + 1, s), nahoda(i + 1, j, k + 1, s), u), m(nahoda(i, j + 1, k + 1, s), nahoda(i + 1, j + 1, k + 1, s), u), v), w);
}
function roztres(p: V3, sila: number, f: number, s: number): V3 {
  const o = [0, 1, 2].map((i) => p[i] + sila * sum(p[0] * f, p[1] * f, p[2] * f, s + i * 9)) as V3;
  const l = Math.hypot(...o);
  return [o[0] / l, o[1] / l, o[2] / l];
}

/* ---------- hranice ---------- */
type Oblouk = { a: Float32Array; b: Float32Array; n: number; bezCary: Uint8Array; stred: V3; r: number; x: Float32Array; y: Float32Array; vid: Uint8Array; nekde: boolean };
type Zeme = { a3: string; kruhy: number[][]; hra: boolean };

const jeKrym = (body: [number, number][]) => { const s = body.reduce((a, p) => [a[0] + p[0], a[1] + p[1]], [0, 0]).map((x) => x / body.length); return s[0] > 32.4 && s[0] < 36.8 && s[1] > 44.2 && s[1] < 46.3 && body.every((p) => p[0] > 31 && p[0] < 38 && p[1] > 43 && p[1] < 47.3); };

/* ---------- podrobné hranice pro přiblížení (1 : 50 mil., public/data/hra-vlajky.json, pole mapa) ---------- */
export type PodrobnaMapa = { W: number; H: number; paths: Record<string, string>; other: string };
// hrube = pořadí bodů pro menší přiblížení (body blíž než 0,07° se vynechají), n = kolik bodů je právě promítnutých
type Kruh = { xy: number[]; a: Float32Array | null; hrube: Uint32Array; n: number; sev: boolean; stred: V3; r: number; x: Float32Array; y: Float32Array; vid: Uint8Array };
type Podrobna = { a3: string; kruhy: Kruh[] };
function rozeber(d: string): number[][] {
  const t = d.match(/[MLlz]|-?\d+/g) ?? [], out: number[][] = [];
  let x = 0, y = 0, c = 'M', k: number[] = [];
  for (let i = 0; i < t.length; i++) {
    if (t[i] === 'z') { if (k.length > 4) out.push(k); k = []; continue; }
    if (/[MLl]/.test(t[i])) { c = t[i]; continue; }
    const a = +t[i], b = +t[++i];
    if (c === 'l') { x += a; y += b; } else { x = a; y = b; if (c === 'M') c = 'L'; }
    k.push(x, y);
  }
  return out;
}
// Spojí dva sousední kruhy: hrany, které mají společné, zmizí
function spojKruhy(a: number[], b: number[]): number[][] {
  const hrany = new Map<string, [string, string]>(), kl = (k: number[], i: number) => `${k[i]},${k[i + 1]}`;
  for (const k of [a, b]) for (let i = 0; i < k.length; i += 2) { const p = kl(k, i), q = kl(k, (i + 2) % k.length); if (p === q) continue; if (hrany.has(q + '|' + p)) hrany.delete(q + '|' + p); else hrany.set(p + '|' + q, [p, q]); }
  const dal = new Map<string, string[]>(); for (const [p, q] of hrany.values()) dal.set(p, [...(dal.get(p) ?? []), q]);
  const out: number[][] = [];
  while (dal.size) { let p = dal.keys().next().value as string; const k: number[] = []; while (dal.has(p)) { const v = dal.get(p)!, q = v.pop()!; if (!v.length) dal.delete(p); k.push(...p.split(',').map(Number)); p = q; } if (k.length > 4) out.push(k); }
  return out;
}
function pripravPodrobnou(m: PodrobnaMapa): Podrobna[] {
  const proj = geoNaturalEarth1().fitSize([m.W, m.H], { type: 'Sphere' } as any);
  const kruhy: Record<string, number[][]> = {};
  for (const [a3, d] of Object.entries(m.paths)) kruhy[a3] = rozeber(d);
  // Krym k Ukrajině i v podrobné vrstvě
  const ll = (k: number[]) => { const o: [number, number][] = []; for (let i = 0; i < k.length; i += 2) o.push(proj.invert!([k[i], k[i + 1]]) as [number, number]); return o; };
  const ik = (kruhy.RUS ?? []).findIndex((k) => k.length > 40 && jeKrym(ll(k)));
  if (ik >= 0 && kruhy.UKR) {
    const krym = kruhy.RUS.splice(ik, 1)[0], hl = kruhy.UKR.reduce((n, k, i, p) => (k.length > p[n].length ? i : n), 0);
    kruhy.UKR.splice(hl, 1, ...spojKruhy(kruhy.UKR[hl], krym));
  }
  const naKruh = (k: number[]): Kruh => {
    const xy: number[] = []; const s: V3 = [0, 0, 0]; const b: V3[] = [];
    for (let i = 0; i < k.length; i += 2) { const [lo, la] = proj.invert!([k[i], k[i + 1]]) as [number, number]; xy.push(lo, la); const p = naKouli(lo, la); b.push(p); s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; }
    const l = Math.hypot(...s) || 1, stred: V3 = [s[0] / l, s[1] / l, s[2] / l];
    const n = b.length, hrube = [0];
    for (let i = 1; i < n; i++) { const j = hrube[hrube.length - 1]; if (i === n - 1 || Math.abs(xy[2 * i + 1] - xy[2 * j + 1]) + Math.abs(xy[2 * i] - xy[2 * j]) * Math.cos(xy[2 * i + 1] * D) > 0.07) hrube.push(i); }
    // kruh s umělým řezem podél 180. poledníku se obtahuje zvlášť
    const sev = xy.some((v, i) => i % 2 === 0 && Math.abs(v) > 179.8);
    return { xy, a: null, hrube: Uint32Array.from(hrube.length > 5 ? hrube : b.map((_, i) => i)), n, sev, stred, r: Math.max(...b.map((p) => Math.acos(mez(p[0] * stred[0] + p[1] * stred[1] + p[2] * stred[2], -1, 1)))), x: new Float32Array(n), y: new Float32Array(n), vid: new Uint8Array(n) };
  };
  return [...Object.entries(kruhy).map(([a3, k]) => ({ a3, kruhy: k.map(naKruh) })), { a3: '', kruhy: rozeber(m.other).map(naKruh) }];
}

function pripravMapu() {
  const topo = (svet as any).topo;
  const { scale, translate } = topo.transform;
  const oblouky: Oblouk[] = topo.arcs.map((arc: number[][]) => {
    let x = 0, y = 0;
    const lb = arc.map(([dx, dy]) => { x += dx; y += dy; return [x * scale[0] + translate[0], y * scale[1] + translate[1]]; });
    const body: [number, number][] = [];
    // rovné úseky (třeba 49. rovnoběžka) rozdělit, ať se linka chvěje i na nich
    lb.forEach(([lo, la], i) => {
      if (i) {
        const [pl, pa] = lb[i - 1];
        const dl = uhel(lo - pl); // přes 180. poledník kratší cestou, ne kolem světa
        const d = Math.hypot(dl * Math.cos(((la + pa) / 2) * D), la - pa), kusu = Math.min(200, Math.ceil(d / 1.6));
        for (let k = 1; k < kusu; k++) body.push([pl + (dl * k) / kusu, pa + ((la - pa) * k) / kusu]);
      }
      body.push([lo, la]);
    });
    const n = body.length, a = new Float32Array(n * 3), b = new Float32Array(n * 3), bezCary = new Uint8Array(n);
    const s: V3 = [0, 0, 0];
    body.forEach(([lo, la], i) => {
      const p = naKouli(lo, la);
      a.set(roztres(p, 0.0085, 30, 1), i * 3);
      b.set(roztres(p, 0.012, 26, 5), i * 3);
      s[0] += p[0]; s[1] += p[1]; s[2] += p[2];
      // umělý řez podél 180. poledníku a u pólu není hranice, čára se tam nekreslí
      if (i && ((Math.abs(lo) > 179.9 && Math.abs(body[i - 1][0]) > 179.9) || (la < -89 && body[i - 1][1] < -89))) bezCary[i] = 1;
    });
    const l = Math.hypot(...s) || 1, stred: V3 = [s[0] / l, s[1] / l, s[2] / l];
    let r = 0;
    for (let i = 0; i < n; i++) r = Math.max(r, Math.acos(mez(a[i * 3] * stred[0] + a[i * 3 + 1] * stred[1] + a[i * 3 + 2] * stred[2], -1, 1)));
    return { a, b, n, bezCary, stred, r, x: new Float32Array(n), y: new Float32Array(n), vid: new Uint8Array(n), nekde: false };
  });
  // Hranice podle českého stanoviska (claude/mapy-hranice.md): Krym k Ukrajině, Severní Kypr ke Kypru, Somaliland k Somálsku.
  // V podkladu jsou zvlášť nebo jinde, proto se přesunou a čára mezi nimi a zbytkem země se nekreslí.
  const PREPIS: Record<string, string> = { XKX: 'UNK' }, BEZ_KODU: Record<string, string> = { Somaliland: 'SOM', 'N. Cyprus': 'CYP' };
  const zeme: Zeme[] = [], bez: { a3: string; kruh: number[] }[] = [];
  for (const g of topo.objects.countries.geometries.filter((x: any) => x.arcs)) {
    const polygony: number[][][] = g.type === 'Polygon' ? [g.arcs] : g.arcs;
    if (!g.id) { bez.push({ a3: BEZ_KODU[g.properties?.n] ?? '', kruh: polygony[0][0] }); continue; }
    const a3 = PREPIS[g.id] ?? g.id, kruhy: number[][] = [];
    for (const p of polygony) { if (a3 === 'RUS' && jeKrym(p[0].flatMap((i) => oblouky[i < 0 ? ~i : i]).flatMap((o) => Array.from({ length: o.n }, (_, k) => naMapu([o.a[k * 3], o.a[k * 3 + 1], o.a[k * 3 + 2]])))) ) bez.push({ a3: 'UKR', kruh: p[0] }); else kruhy.push(...p); }
    zeme.push({ a3, kruhy, hra: a3 in ZEME });
  }
  for (const { a3, kruh } of bez) {
    const z = zeme.find((x) => x.a3 === a3);
    if (!z) continue;
    const jeho = new Set(z.kruhy.flat().map((i) => (i < 0 ? ~i : i)));
    for (const i of kruh) { const j = i < 0 ? ~i : i; if (jeho.has(j)) oblouky[j].bezCary.fill(1); }
    z.kruhy.push(kruh);
  }
  return { oblouky, zeme };
}

export type VolbyGlobu = {
  vlajka: (a2: string) => string;
  /** Hráč ťukl na zemi (null = moře nebo území mimo hru) */
  naTuk: (a3: string | null) => void;
  /** Ťuknutí nebylo jednoznačné, glóbus se přiblížil */
  naPriblizeni?: () => void;
  /** Hráč se dotkl glóbu; true = dotek jen zavřel ukázku země a dál se nepoužije */
  naDotek?: () => boolean;
  /** Po každém vykreslení (posun letadla, tlačítko zpět na celý svět) */
  poKresleni?: () => void;
};

export function kreslenyGlobus(platno: HTMLCanvasElement, volby: VolbyGlobu) {
  const ctx = platno.getContext('2d')!;
  const { oblouky, zeme } = pripravMapu();
  const maTvar = new Set(zeme.map((s) => s.a3));
  const tecky = Object.keys(ZEME).filter((a3) => !maTvar.has(a3)).map((a3) => ({ a3, p: hlavniMesto(a3), s: { x: 0, y: 0, z: 0 } }));

  let w = 1, h = 1, dpr = 1, R = 100, cx = 0, cy = 0;
  const pohled = { lon: 14, lat: 34, k: 1 };
  let mapaBarev = new Map<string, string>();
  let znacky: { a3: string; text: string; start?: boolean; popis?: string }[] = [];
  let hotove: V3[][] = [];          // body doletěných letů
  let plan: { body: V3[]; kam: string } | null = null;
  let let_: { body: V3[]; t: number } | null = null;
  let otaceni = false;
  // pomůcky k cíli letu (rovník, město) a po přistání nejlepší volba a kruh zadané vzdálenosti
  let cilLetu: { rovnik?: boolean; mesto?: { nazev: string; p: V3 } } = {};
  // po přistání: všechny správné země obarvené podle bodů a vlajky u nejlepších (a u volby hráče)
  let prehled: { barvy: Map<string, string>; vlajky: { a3: string; ja: boolean }[]; kruh: V3[] | null } | null = null;
  const obrazky = new Map<string, HTMLImageElement>();
  const obrazekVlajky = (a3: string) => { let o = obrazky.get(a3); if (!o) { o = new Image(); o.onload = () => pozadej(); o.src = volby.vlajka(ZEME[a3][0]); obrazky.set(a3, o); } return o; };
  let vyznacena: { a3: string; barva: string } | null = null;
  const naRovniku = Array.from({ length: 121 }, (_, i) => roztres(naKouli(i * 3, 0), 0.004, 9, 3));

  /* ---------- hotové textury ---------- */
  let textura: HTMLCanvasElement | null = null, stin: HTMLCanvasElement | null = null, srafy: CanvasPattern | null = null;
  const osaE = [0, 0], osaN = [0, 0, 0], osaC = [0, 0, 0];
  const generator = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  function tahy(c: CanvasRenderingContext2D, W: number, H: number, pocet: number, uhelT: number, barvy: [string, number][], delka: [number, number], sire: [number, number], dlazdice: boolean, seed: number) {
    const r = generator(seed);
    c.lineCap = 'round';
    for (let i = 0; i < pocet; i++) {
      const [b, sila] = barvy[Math.floor(r() * barvy.length)];
      const x = r() * W, y = r() * H, d = delka[0] + r() * (delka[1] - delka[0]), u = uhelT + (r() - 0.5) * 0.09;
      const dx = Math.cos(u) * d, dy = Math.sin(u) * d, ohyb = (r() - 0.5) * 3;
      c.strokeStyle = b; c.globalAlpha = sila * (0.5 + r() * 0.5); c.lineWidth = sire[0] + r() * (sire[1] - sire[0]);
      for (const ox of dlazdice ? [-W, 0, W] : [0]) for (const oy of dlazdice ? [-H, 0, H] : [0]) {
        c.beginPath(); c.moveTo(x + ox - dx / 2, y + oy - dy / 2);
        c.quadraticCurveTo(x + ox + ohyb, y + oy - ohyb, x + ox + dx / 2, y + oy + dy / 2); c.stroke();
      }
    }
    c.globalAlpha = 1;
  }
  const noveplatno = (W: number, H: number) => { const p = document.createElement('canvas'); p.width = Math.ceil(W * dpr); p.height = Math.ceil(H * dpr); const c = p.getContext('2d')!; c.scale(dpr, dpr); return [p, c] as const; };
  function pripravTextury() {
    const S = R * 2.06;
    const [m, mc] = noveplatno(S, S);
    mc.fillStyle = BARVA.more; mc.fillRect(0, 0, S, S);
    tahy(mc, S, S, Math.round((S * S) / 62), 0.6, [['#B9DDEF', 0.62], ['#A5D0E6', 0.6], ['#5E9AC2', 0.4], ['#6FA9CC', 0.5]], [14, 62], [0.7, 1.9], false, 11);
    textura = m;
    const [s, sc] = noveplatno(S, S);
    const g = sc.createRadialGradient(S * 0.4, S * 0.36, R * 0.55, S * 0.46, S * 0.44, R * 1.22);
    g.addColorStop(0, 'rgba(38, 70, 110, 0)'); g.addColorStop(0.55, 'rgba(38, 70, 110, 0.05)'); g.addColorStop(1, 'rgba(38, 66, 104, 0.36)');
    sc.fillStyle = g; sc.fillRect(0, 0, S, S);
    stin = s;
    const T = 220, [t, tc] = noveplatno(T, T);
    tahy(tc, T, T, 620, -0.52, [['#FFFDF2', 0.42], ['#FFF6D8', 0.42], ['#B9791F', 0.2], ['#D9A544', 0.3]], [10, 44], [0.6, 1.7], true, 23);
    srafy = ctx.createPattern(t, 'repeat')!;
    srafy.setTransform(new DOMMatrix().scale(1 / dpr));
  }

  /* ---------- projekce ---------- */
  function osy() {
    const l = pohled.lon * D, f = pohled.lat * D;
    osaC[0] = Math.cos(f) * Math.cos(l); osaC[1] = Math.cos(f) * Math.sin(l); osaC[2] = Math.sin(f);
    osaE[0] = -Math.sin(l); osaE[1] = Math.cos(l);
    osaN[0] = -Math.sin(f) * Math.cos(l); osaN[1] = -Math.sin(f) * Math.sin(l); osaN[2] = Math.cos(f);
  }
  /** Bod na kouli (nebo nad ní, vyska > 1) v pixelech plátna. h = vzdálenost od středu v poloměrech koule. */
  function bod(p: V3, vyska = 1): Bod2 {
    const z = p[0] * osaC[0] + p[1] * osaC[1] + p[2] * osaC[2], q = R * pohled.k * vyska;
    const x = p[0] * osaE[0] + p[1] * osaE[1], y = p[0] * osaN[0] + p[1] * osaN[1] + p[2] * osaN[2];
    return { x: cx + q * x, y: cy - q * y, z, h: Math.hypot(x, y) * vyska };
  }
  const naZemi = (x: number, y: number): [number, number] | null => {
    const q = R * pohled.k, a = (x - cx) / q, b = -(y - cy) / q, r2 = a * a + b * b;
    if (r2 > 1) return null;
    const c = Math.sqrt(1 - r2);
    return naMapu([a * osaE[0] + b * osaN[0] + c * osaC[0], a * osaE[1] + b * osaN[1] + c * osaC[1], b * osaN[2] + c * osaC[2]]);
  };

  /* ---------- kreslení ---------- */
  function obrysKoule(s: number, sila: number) {
    ctx.beginPath();
    for (let i = 0; i <= 90; i++) {
      const u = ((i % 90) / 90) * Math.PI * 2, r = R * (1 + sila * sum(Math.cos(u) * 6 + 20, Math.sin(u) * 6 + 20, s, s));
      const x = cx + Math.cos(u) * r, y = cy + Math.sin(u) * r;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.closePath();
  }
  const antarktida = new Set(zeme.filter((z) => z.a3 === 'ATA').flatMap((z) => z.kruhy.flat()).map((i) => (i < 0 ? ~i : i)));
  function promitni(jenAta = false) {
    const q = R * pohled.k, okraj = Math.asin(Math.min(1, 1 / pohled.k)) + 0.03;
    for (let io = 0; io < oblouky.length; io++) {
      const o = oblouky[io];
      if (jenAta && !antarktida.has(io)) continue;
      const d = Math.acos(mez(o.stred[0] * osaC[0] + o.stred[1] * osaC[1] + o.stred[2] * osaC[2], -1, 1)) - o.r;
      o.nekde = d < okraj;
      // oblouky za obzorem jsou potřeba taky, když patří zemi, která je z části vidět
      const a = o.a;
      for (let i = 0, j = 0; i < o.n; i++, j += 3) {
        const z = a[j] * osaC[0] + a[j + 1] * osaC[1] + a[j + 2] * osaC[2];
        let x = a[j] * osaE[0] + a[j + 1] * osaE[1], y = a[j] * osaN[0] + a[j + 1] * osaN[1] + a[j + 2] * osaN[2];
        if (z < 0) { const l = Math.hypot(x, y) || 1; x /= l; y /= l; o.vid[i] = 0; } else o.vid[i] = 1;
        o.x[i] = cx + q * x; o.y[i] = cy - q * y;
      }
    }
  }
  function kruhDoCesty(c: Path2D, kruh: number[]) {
    let prvni = true, lx = 0, ly = 0;
    for (const i of kruh) {
      const o = oblouky[i < 0 ? ~i : i];
      for (let m = 0; m < o.n; m++) {
        const k = i < 0 ? o.n - 1 - m : m, x = o.x[k], y = o.y[k];
        if (prvni) { c.moveTo(x, y); prvni = false; lx = x; ly = y; } else if (Math.abs(x - lx) + Math.abs(y - ly) > 0.9) { c.lineTo(x, y); lx = x; ly = y; }
      }
    }
    c.closePath();
  }
  function cara(druha: boolean) {
    const q = R * pohled.k;
    ctx.beginPath();
    for (const o of oblouky) {
      if (!o.nekde) continue;
      let pero = false, lx = 0, ly = 0;
      for (let i = 0; i < o.n; i++) {
        if (!o.vid[i]) { pero = false; continue; }
        let x = o.x[i], y = o.y[i];
        if (druha) {
          const j = i * 3, b = o.b;
          x = cx + q * (b[j] * osaE[0] + b[j + 1] * osaE[1]); y = cy - q * (b[j] * osaN[0] + b[j + 1] * osaN[1] + b[j + 2] * osaN[2]);
        }
        if (!pero || o.bezCary[i]) { ctx.moveTo(x, y); pero = true; lx = x; ly = y; } else if (i === o.n - 1 || Math.abs(x - lx) + Math.abs(y - ly) > 0.9) { ctx.lineTo(x, y); lx = x; ly = y; }
      }
    }
  }
  let podrobna: Podrobna[] | null = null;
  const OD_K = 2.2; // od tohoto přiblížení se kreslí podrobné hranice
  const jeDetail = () => !!podrobna && pohled.k > OD_K;
  function promitniKruh(k: Kruh) {
    if (!k.a) { // nerovnost až při prvním zobrazení, menší než na celém glóbu
      k.a = new Float32Array(k.x.length * 3);
      for (let i = 0; i < k.x.length; i++) k.a.set(roztres(naKouli(k.xy[2 * i], k.xy[2 * i + 1]), 0.0011, 190, 1), i * 3);
    }
    const a = k.a, q = R * pohled.k, hr = pohled.k < 7 ? k.hrube : null, n = hr ? hr.length : k.x.length;
    k.n = n;
    for (let i = 0; i < n; i++) {
      const j = (hr ? hr[i] : i) * 3, z = a[j] * osaC[0] + a[j + 1] * osaC[1] + a[j + 2] * osaC[2];
      let x = a[j] * osaE[0] + a[j + 1] * osaE[1], y = a[j] * osaN[0] + a[j + 1] * osaN[1] + a[j + 2] * osaN[2];
      if (z < 0) { const l = Math.hypot(x, y) || 1; x /= l; y /= l; k.vid[i] = 0; } else k.vid[i] = 1;
      k.x[i] = cx + q * x; k.y[i] = cy - q * y;
    }
  }
  const videtKruh = (k: Kruh) => k.r * R * pohled.k > 0.6 && Math.acos(mez(k.stred[0] * osaC[0] + k.stred[1] * osaC[1] + k.stred[2] * osaC[2], -1, 1)) - k.r < Math.asin(Math.min(1, 1 / pohled.k)) + 0.01;
  // cary = obtažení kruhu s řezem na 180. poledníku: čára se na řezu přeruší
  function kruhPath(c: Path2D, k: Kruh, cary: boolean) {
    let lx = 1e9, ly = 1e9, pero = false;
    const hr = pohled.k < 7 ? k.hrube : null, naRezu = (i: number) => Math.abs(k.xy[2 * (hr ? hr[i] : i)]) > 179.8;
    for (let i = 0; i < k.n; i++) {
      const x = k.x[i], y = k.y[i];
      if (cary && i && naRezu(i) && naRezu(i - 1)) pero = false;
      if (!pero) { c.moveTo(x, y); pero = true; lx = x; ly = y; } else if (Math.abs(x - lx) + Math.abs(y - ly) > 1) { c.lineTo(x, y); lx = x; ly = y; }
    }
    if (!cary) c.closePath();
  }
  // Vyznačená země po přistání: silný obrys a barevný pruh uvnitř hranice
  function vyznac(a3: string, barva: string) {
    const c = new Path2D(), m = mez(R / 190, 0.8, 1.4);
    const p = podrobna?.find((z) => z.a3 === a3);
    if (p && jeDetail()) { for (const k of p.kruhy) if (videtKruh(k)) kruhPath(c, k, false); }
    else { const z = zeme.find((x) => x.a3 === a3); if (z) for (const k of z.kruhy) if (k.some((i) => oblouky[i < 0 ? ~i : i].nekde)) kruhDoCesty(c, k); }
    ctx.save(); ctx.clip(c, 'evenodd'); ctx.lineWidth = 22 * m; ctx.strokeStyle = barva; ctx.globalAlpha = 0.5; ctx.stroke(c); ctx.lineWidth = 11 * m; ctx.globalAlpha = 0.9; ctx.stroke(c); ctx.restore();
    ctx.lineWidth = 3.4 * m; ctx.strokeStyle = INKOUST; ctx.stroke(c);
    const b = bod(hlavniMesto(a3));
    // ostrůvek na pár pixelů by nebyl vidět, dostane tečku
    if (b.z > 0 && obrys(a3).r * 2 * R * pohled.k < 18) { ctx.beginPath(); ctx.arc(b.x, b.y, 7.5 * m, 0, Math.PI * 2); ctx.fillStyle = barva; ctx.fill(); ctx.lineWidth = 2.6 * m; ctx.stroke(); }
    if (b.z > 0) { ctx.beginPath(); ctx.ellipse(b.x, b.y, 15 * m, 13.5 * m, 0.3, 0.15, Math.PI * 2 + 0.05); ctx.lineWidth = 3.2 * m; ctx.strokeStyle = BARVA.vybrana; ctx.stroke(); }
  }
  const barvaZeme = (a3: string) => (prehled ? prehled.barvy.get(a3) : mapaBarev.get(a3)) ?? BARVA.pevnina;
  const polomerTecky = () => mez(1.9 * Math.pow(pohled.k, 0.85) * (R / 190), 1.8, 7);

  // Trasa letu: krémový podklad a tmavá nerovná linka
  function trasa(body: V3[], od: number, kam: number, carkovane: boolean) {
    const n = body.length - 1, lom: [number, number][][] = [];
    let ted: [number, number][] | null = null;
    const pridej = (t: number) => {
      const i = Math.min(n - 1, Math.floor(t * n)), u = t * n - i, a = body[i], b = body[i + 1];
      const p = bod([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]);
      const videt = p.z > -0.02 || (pohled.k < 1.02 && p.h > 1);
      if (!videt) { ted = null; return; }
      if (!ted) { ted = []; lom.push(ted); }
      ted.push([p.x, p.y]);
    };
    pridej(od);
    for (let i = Math.floor(od * n) + 1; i < kam * n; i++) pridej(i / n);
    pridej(kam);
    const m = mez(R / 190, 0.8, 1.35);
    for (const [barva, sirka] of [[BARVA.papir, 7 * m], [INKOUST, 3.1 * m]] as const) {
      ctx.strokeStyle = barva; ctx.lineWidth = sirka;
      ctx.setLineDash(carkovane ? [9 * m, 9 * m] : []);
      ctx.beginPath();
      for (const l of lom) l.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  // Vlajky na špendlících; když by se překrývaly, posunou se kolem svého místa
  function vlajkyNaGlobu(v: { a3: string; ja: boolean }[], m: number) {
    const W = 34 * m, H = 25 * m, hotovo: { x: number; y: number }[] = [];
    const b = v.map((z) => ({ ...z, p: bod(hlavniMesto(z.a3)) })).filter((z) => z.p.z > 0.02);
    const mista = b.map(({ p }) => {
      for (const d of [34, 52, 74]) for (const u of [-90, -45, -135, 0, 180, 45, 135, 90]) {
        const x = mez(p.x + Math.cos(u * D) * d * m * 1.15, W / 2 + 3, w - W / 2 - 3), y = mez(p.y + Math.sin(u * D) * d * m, H / 2 + 3, h - H / 2 - 3);
        if (hotovo.every((o) => Math.abs(o.x - x) > W + 5 || Math.abs(o.y - y) > H + 5) && b.every((o) => Math.abs(o.p.x - x) > W / 2 + 5 || Math.abs(o.p.y - y) > H / 2 + 5)) { hotovo.push({ x, y }); return { x, y }; }
      }
      const x = p.x, y = p.y - 34 * m; hotovo.push({ x, y }); return { x, y };
    });
    ctx.strokeStyle = INKOUST; ctx.lineWidth = 2.6 * m;
    b.forEach(({ p }, i) => { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(mista[i].x, mista[i].y); ctx.stroke(); });
    b.forEach(({ p, a3, ja }, i) => {
      ctx.beginPath(); ctx.arc(p.x, p.y, 4 * m, 0, Math.PI * 2); ctx.fillStyle = INKOUST; ctx.fill();
      const { x, y } = mista[i], o = obrazekVlajky(a3);
      ctx.beginPath(); ctx.roundRect(x - W / 2, y - H / 2, W, H, 5 * m);
      ctx.save(); ctx.fillStyle = BARVA.papir; ctx.fill(); ctx.clip(); if (o.complete && o.naturalWidth) ctx.drawImage(o, x - W / 2, y - H / 2, W, H); ctx.restore();
      if (ja) { ctx.lineWidth = 8 * m; ctx.strokeStyle = INKOUST; ctx.stroke(); ctx.lineWidth = 4 * m; ctx.strokeStyle = BARVA.navstivena; ctx.stroke(); } else { ctx.lineWidth = 2.6 * m; ctx.strokeStyle = INKOUST; ctx.stroke(); }
    });
  }
  // Čárkovaná linka po povrchu (rovník, kruh vzdálenosti)
  function linka(body: V3[], barva: string) {
    const m = mez(R / 190, 0.8, 1.35);
    ctx.beginPath();
    let pero = false;
    for (const b of body) { const p = bod(b); if (p.z < 0) { pero = false; continue; } if (pero) ctx.lineTo(p.x, p.y); else { ctx.moveTo(p.x, p.y); pero = true; } }
    ctx.setLineDash([11 * m, 9 * m]);
    ctx.lineWidth = 5.6 * m; ctx.strokeStyle = INKOUST; ctx.stroke();
    ctx.lineWidth = 2.8 * m; ctx.strokeStyle = barva; ctx.stroke();
    ctx.setLineDash([]);
  }
  function hvezda(x: number, y: number, r: number, barva: string) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const u = (i * Math.PI) / 5 - Math.PI / 2 + 0.12, q = i % 2 ? r * 0.5 : r * (1 + 0.08 * nahoda(i, 2, 3, 1)); if (i) ctx.lineTo(x + Math.cos(u) * q, y + Math.sin(u) * q); else ctx.moveTo(x + Math.cos(u) * q, y + Math.sin(u) * q); }
    ctx.closePath(); ctx.fillStyle = barva; ctx.fill(); ctx.lineWidth = Math.max(1.8, r * 0.2); ctx.strokeStyle = INKOUST; ctx.stroke();
  }
  function popisek(t: string, x: number, y: number, m: number) {
    ctx.font = `800 ${Math.round(14 * m)}px ${PISMO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const s = ctx.measureText(t).width / 2; x = mez(x, s + 6, w - s - 6);
    ctx.lineWidth = 4.5 * m; ctx.strokeStyle = BARVA.papir; ctx.strokeText(t, x, y); ctx.fillStyle = INKOUST; ctx.fillText(t, x, y);
  }
  function kresli(klid: boolean) {
    osy();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (!textura) return;
    promitni(jeDetail());
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const S = R * 2.06, m = mez(R / 190, 0.75, 1.5);
    ctx.save();
    obrysKoule(3, 0.0085); ctx.clip();
    ctx.drawImage(textura, cx - S / 2, cy - S / 2, S, S);
    // země stejné barvy jednou cestou, přes všechno pak jedny šrafy
    const skupiny = new Map<string, Path2D>();
    const detail = jeDetail(), cary = new Path2D(), rezy = new Map<string, Path2D>();
    if (detail) for (const z of podrobna!) for (const k of z.kruhy) {
      if (!videtKruh(k)) continue;
      promitniKruh(k);
      const b = barvaZeme(z.a3); let c = skupiny.get(b);
      if (!c) skupiny.set(b, (c = new Path2D()));
      if (k.sev) { kruhPath(cary, k, true); let r = rezy.get(b); if (!r) rezy.set(b, (r = new Path2D())); kruhPath(r, k, false); } else kruhPath(c, k, false);
    }
    // sousedé, které podrobná vrstva nemá (Antarktida), a celý glóbus z hrubší vrstvy
    for (const z of zeme) {
      if (detail && z.a3 !== 'ATA') continue;
      const b = barvaZeme(z.a3);
      for (const kruh of z.kruhy) {
        let vid = false;
        for (const i of kruh) { const o = oblouky[i < 0 ? ~i : i]; if (o.nekde && (o.vid[0] || o.vid[o.n - 1] || o.vid.includes(1))) { vid = true; break; } }
        if (!vid) continue;
        let c = skupiny.get(b);
        if (!c) skupiny.set(b, (c = new Path2D()));
        kruhDoCesty(c, kruh);
      }
    }
    for (const [b, c] of skupiny) { ctx.fillStyle = b; ctx.fill(c, 'evenodd'); ctx.fillStyle = srafy!; ctx.fill(c, 'evenodd'); }
    for (const [b, c] of rezy) { ctx.fillStyle = b; ctx.fill(c, 'evenodd'); ctx.fillStyle = srafy!; ctx.fill(c, 'evenodd'); }
    ctx.strokeStyle = INKOUST;
    ctx.lineWidth = mez((1.15 + pohled.k * 0.22) * m, 1, 2.4);
    if (detail) { for (const c of skupiny.values()) ctx.stroke(c); ctx.stroke(cary); } else { cara(false); ctx.stroke(); }
    if (klid && !detail) { ctx.globalAlpha = 0.38; cara(true); ctx.lineWidth = 0.7 * m; ctx.stroke(); ctx.globalAlpha = 1; }
    const rt = polomerTecky();
    for (const t of tecky) {
      t.s = bod(t.p);
      if (t.s.z < 0.05) continue;
      if (detail && podrobna!.find((z) => z.a3 === t.a3)?.kruhy.some((k) => k.r * 2 * R * pohled.k > 14)) continue;
      ctx.beginPath(); ctx.arc(t.s.x, t.s.y, prehled?.barvy.has(t.a3) ? Math.max(rt, 5.5 * m) : rt, 0, Math.PI * 2);
      ctx.fillStyle = barvaZeme(t.a3); ctx.fill(); ctx.lineWidth = Math.min(1.6, 0.9 * m + pohled.k * 0.1); ctx.stroke();
    }
    if (vyznacena) vyznac(vyznacena.a3, vyznacena.barva);
    ctx.drawImage(stin!, cx - S / 2, cy - S / 2, S, S);
    ctx.restore();
    // obrys koule
    ctx.strokeStyle = INKOUST;
    obrysKoule(3, 0.0085); ctx.lineWidth = 3.3 * m; ctx.stroke();
    if (klid) { ctx.globalAlpha = 0.5; obrysKoule(8, 0.017); ctx.lineWidth = 1 * m; ctx.stroke(); ctx.globalAlpha = 1; }

    // lety a značky; při přiblížení jen uvnitř koule
    ctx.save();
    if (pohled.k >= 1.02) { obrysKoule(3, 0.0085); ctx.clip(); }
    if (vyznacena) { ctx.restore(); volby.poKresleni?.(); return; }
    if (cilLetu.rovnik) linka(naRovniku, BARVA.vybrana);
    if (prehled?.kruh) linka(prehled.kruh, BARVA.vybrana);
    if (!prehled) for (const b of hotove) trasa(b, 0, 1, false);
    if (plan) { trasa(plan.body, 0, 1, true); }
    if (let_) { trasa(let_.body, let_.t, 1, true); if (let_.t > 0.002) trasa(let_.body, 0, let_.t, false); }
    const cil = plan?.kam ?? null;
    if (cil) {
      // cíl malého státu by nebyl vidět, dostane červené kolečko
      const p = bod(hlavniMesto(cil));
      const tvar = zeme.find((z) => z.a3 === cil);
      if (p.z > 0.02 && (!tvar || (!jeDetail() && rozmer(tvar) < 24))) { ctx.beginPath(); ctx.arc(p.x, p.y, 5.6 * m, 0, Math.PI * 2); ctx.fillStyle = BARVA.vybrana; ctx.fill(); ctx.lineWidth = 2 * m; ctx.strokeStyle = INKOUST; ctx.stroke(); }
    }
    if (cilLetu.mesto) {
      const p = bod(cilLetu.mesto.p);
      if (p.z > 0.02) { hvezda(p.x, p.y, 7.5 * m, BARVA.vybrana); popisek(cilLetu.mesto.nazev, p.x, p.y - 17 * m, m); }
    }
    const rz = 10.5 * mez(R / 190, 0.85, 1.35);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (!prehled) for (const z of znacky) {
      const p = bod(hlavniMesto(z.a3));
      if (p.z < 0.02) continue;
      ctx.beginPath(); ctx.arc(p.x, p.y, rz, 0, Math.PI * 2);
      ctx.fillStyle = z.start ? BARVA.vybrana : BARVA.papir; ctx.fill();
      ctx.lineWidth = 2.3 * mez(R / 190, 0.85, 1.35); ctx.strokeStyle = INKOUST; ctx.stroke();
      ctx.fillStyle = z.start ? BARVA.papir : INKOUST;
      ctx.font = `800 ${Math.round(rz * 1.32)}px ${PISMO}`;
      ctx.fillText(z.text, p.x, p.y + rz * 0.12);
      if (z.popis) popisek(z.popis, p.x, p.y + rz + 13 * m, m);
    }
    if (prehled) vlajkyNaGlobu(prehled.vlajky, m);
    ctx.restore();
    volby.poKresleni?.();
  }

  /* ---------- pohyb ---------- */
  let snimekId = 0, pred = 0, klidId = 0;
  let anim: { z: { lon: number; lat: number; k: number }; do: { lon: number; lat: number; k: number }; t0: number; ms: number; hotovo?: () => void } | null = null;
  let krok: ((t: number, dt: number) => boolean) | null = null; // let letadla
  let vlon = 0, vlat = 0;
  function pozadej() {
    clearTimeout(klidId);
    if (!snimekId) { pred = performance.now(); snimekId = requestAnimationFrame(snimek); }
  }
  function snimek(t: number) {
    snimekId = 0;
    const dt = mez((t - pred) / 1000, 0.001, 0.05); pred = t;
    let hybe = false;
    if (krok) { if (krok(t, dt)) hybe = true; else krok = null; }
    if (anim) {
      const u = klidne() ? 1 : mez((t - anim.t0) / anim.ms, 0, 1), e = 1 - Math.pow(1 - u, 3);
      pohled.lon = uhel(anim.z.lon + uhel(anim.do.lon - anim.z.lon) * e);
      pohled.lat = anim.z.lat + (anim.do.lat - anim.z.lat) * e;
      pohled.k = Math.exp(Math.log(anim.z.k) + (Math.log(anim.do.k) - Math.log(anim.z.k)) * e);
      if (u >= 1) { const f = anim.hotovo; anim = null; f?.(); }
      hybe = true;
    } else if (!prsty.size) {
      if (Math.abs(vlon) > 1 || Math.abs(vlat) > 1) {
        pohled.lon = uhel(pohled.lon + vlon * dt); pohled.lat = mez(pohled.lat + vlat * dt, -85, 85);
        const u = Math.pow(0.03, dt); vlon *= u; vlat *= u; hybe = true;
      } else if (otaceni && !klidne()) { pohled.lon = uhel(pohled.lon + 5 * dt); hybe = true; }
    }
    kresli(false);
    if (hybe && !document.hidden) snimekId = requestAnimationFrame(snimek);
    else klidId = window.setTimeout(() => { if (!snimekId && !prsty.size) kresli(true); }, 90);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pozadej(); });

  function velikost() {
    const b = platno.getBoundingClientRect();
    if (b.width < 20 || b.height < 20) return; // glóbus je právě schovaný
    const nw = Math.max(1, b.width), nh = Math.max(1, b.height), nd = Math.min(2, window.devicePixelRatio || 1);
    if (Math.abs(nw - w) < 0.5 && Math.abs(nh - h) < 0.5 && nd === dpr && textura) return;
    w = nw; h = nh; dpr = nd;
    platno.width = Math.round(w * dpr); platno.height = Math.round(h * dpr);
    const nR = Math.max(40, Math.min(w / 2, h / 2) * 0.975 - 3);
    cx = w / 2; cy = h / 2;
    if (Math.abs(nR - R) > 0.5 || !textura) { R = nR; pripravTextury(); }
    kresli(true);
    if (otaceni) pozadej();
  }
  new ResizeObserver(velikost).observe(platno);

  /* ---------- ovládání: otáčení, přiblížení, ťuknutí ---------- */
  const prsty = new Map<number, { x: number; y: number }>();
  let posun = 0, zamceno = false, tukMozny = false, roztec = 0;
  const stopa: { x: number; y: number; t: number }[] = [];
  const mistne = (e: PointerEvent | WheelEvent) => { const b = platno.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  const stupne = () => 1 / D / (R * pohled.k);
  const MAX_K = 26;
  function priblizK(k: number, x: number, y: number) {
    const pred2 = naZemi(x, y);
    pohled.k = mez(k, 1, MAX_K);
    if (!pred2) return;
    osy();
    const po = naZemi(x, y);
    if (po) { pohled.lon = uhel(pohled.lon + uhel(pred2[0] - po[0])); pohled.lat = mez(pohled.lat + pred2[1] - po[1], -85, 85); }
  }
  platno.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const p = mistne(e);
    if (!prsty.size && Math.hypot(p.x - cx, p.y - cy) > R * 1.05) return;
    prsty.set(e.pointerId, p);
    try { platno.setPointerCapture(e.pointerId); } catch { /* prst už je pryč */ }
    if (zamceno) return;
    if (volby.naDotek?.()) { prsty.clear(); return; }
    anim = null; vlon = vlat = 0; otaceni = false;
    if (prsty.size === 1) { posun = 0; tukMozny = true; stopa.length = 0; stopa.push({ ...p, t: performance.now() }); }
    else { tukMozny = false; const [a, b] = [...prsty.values()]; roztec = Math.hypot(a.x - b.x, a.y - b.y); }
  });
  platno.addEventListener('pointermove', (e) => {
    const stary = prsty.get(e.pointerId);
    if (!stary || zamceno) return;
    const p = mistne(e);
    if (prsty.size === 1) {
      const dx = p.x - stary.x, dy = p.y - stary.y;
      posun += Math.abs(dx) + Math.abs(dy);
      prsty.set(e.pointerId, p);
      if (tukMozny && posun < (e.pointerType === 'mouse' ? 4 : 9)) return;
      tukMozny = false;
      pohled.lon = uhel(pohled.lon - (dx * stupne()) / Math.max(0.35, Math.cos(pohled.lat * D)));
      pohled.lat = mez(pohled.lat + dy * stupne(), -85, 85);
      const t = performance.now(); stopa.push({ ...p, t });
      while (stopa.length > 2 && t - stopa[0].t > 90) stopa.shift();
    } else {
      prsty.set(e.pointerId, p);
      const [a, b] = [...prsty.values()], r = Math.hypot(a.x - b.x, a.y - b.y);
      if (roztec > 0) priblizK(pohled.k * (r / roztec), (a.x + b.x) / 2, (a.y + b.y) / 2);
      roztec = r;
    }
    pozadej();
  });
  const pust = (e: PointerEvent, zruseno: boolean) => {
    const p = prsty.get(e.pointerId);
    if (!p) return;
    prsty.delete(e.pointerId);
    if (zamceno) return;
    if (prsty.size) { tukMozny = false; return; }
    if (tukMozny && !zruseno) { tuk(p.x, p.y, e.pointerType !== 'mouse'); return; }
    const a = stopa[0], b = stopa.at(-1);
    if (a && b && performance.now() - b.t < 70 && b.t > a.t && !klidne()) {
      const s = stupne() / ((b.t - a.t) / 1000);
      vlon = mez((-(b.x - a.x) * s) / Math.max(0.35, Math.cos(pohled.lat * D)), -260, 260); vlat = mez((b.y - a.y) * s, -160, 160);
    }
    pozadej();
  };
  platno.addEventListener('pointerup', (e) => pust(e, false));
  platno.addEventListener('pointercancel', (e) => pust(e, true));
  platno.addEventListener('wheel', (e) => {
    const p = mistne(e);
    if (zamceno || Math.hypot(p.x - cx, p.y - cy) > R) return;
    e.preventDefault();
    anim = null; otaceni = false;
    priblizK(pohled.k * Math.exp(-mez(e.deltaY, -120, 120) * (e.ctrlKey ? 0.012 : 0.0032)), p.x, p.y);
    pozadej();
  }, { passive: false });

  // Je bod uvnitř země tak, jak je právě nakreslená
  function uvnitr(z: Zeme, x: number, y: number) {
    let ano = false;
    for (const kruh of z.kruhy) {
      if (!kruh.some((i) => { const o = oblouky[i < 0 ? ~i : i]; return o.nekde && o.vid.includes(1); })) continue;
      let px = NaN, py = NaN, sx = 0, sy = 0;
      const hrana = (ax: number, ay: number, bx: number, by: number) => { if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) ano = !ano; };
      for (const i of kruh) {
        const o = oblouky[i < 0 ? ~i : i];
        for (let m = 0; m < o.n; m++) {
          const k = i < 0 ? o.n - 1 - m : m;
          if (px !== px) { sx = o.x[k]; sy = o.y[k]; } else hrana(px, py, o.x[k], o.y[k]);
          px = o.x[k]; py = o.y[k];
        }
      }
      hrana(px, py, sx, sy);
    }
    return ano;
  }
  // Velikost největší nakreslené části země v pixelech
  function rozmer(z: Zeme) {
    let nej = 0;
    for (const kruh of z.kruhy) {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const i of kruh) { const o = oblouky[i < 0 ? ~i : i]; for (let k = 0; k < o.n; k++) if (o.vid[k]) { x0 = Math.min(x0, o.x[k]); x1 = Math.max(x1, o.x[k]); y0 = Math.min(y0, o.y[k]); y1 = Math.max(y1, o.y[k]); } }
      if (x1 > x0) nej = Math.max(nej, Math.sqrt((x1 - x0) * (y1 - y0)));
    }
    return nej;
  }
  const uvnitrKruhu = (k: Kruh, x: number, y: number) => { let ano = false; for (let i = 0, j = k.n - 1; i < k.n; j = i++) if (k.y[i] > y !== k.y[j] > y && x < ((k.x[j] - k.x[i]) * (y - k.y[i])) / (k.y[j] - k.y[i]) + k.x[i]) ano = !ano; return ano; };
  const presneNa = (x: number, y: number) => {
    if (!jeDetail()) return zeme.find((z) => uvnitr(z, x, y)) ?? null;
    const p = podrobna!.find((z) => z.a3 && z.kruhy.reduce((a, k) => (videtKruh(k) ? (promitniKruh(k), a !== uvnitrKruhu(k, x, y)) : a), false));
    return p ? zeme.find((z) => z.a3 === p.a3) ?? { a3: p.a3, kruhy: [], hra: p.a3 in ZEME } : null;
  };
  function tuk(x: number, y: number, prst: boolean) {
    if (Math.hypot(x - cx, y - cy) > R) return;
    osy(); promitni();
    const presne = presneNa(x, y);
    // malé státy v okolí ťuknutí: tečky a země drobné na pár pixelů
    const okoli: { a3: string; d: number }[] = [];
    const dosah = presne ? (prst ? 12 : 6) : prst ? 24 : 13;
    for (const t of tecky) { const p = bod(t.p); if (p.z > 0.05) { const d = Math.hypot(p.x - x, p.y - y) - polomerTecky(); if (d < dosah) okoli.push({ a3: t.a3, d }); } }
    for (const z of zeme) {
      if (!z.hra || z === presne) continue;
      const p = bod(hlavniMesto(z.a3));
      if (p.z > 0.05 && Math.hypot(p.x - x, p.y - y) < dosah + 14 && rozmer(z) < 20) { const d = Math.hypot(p.x - x, p.y - y) - 4; if (d < dosah) okoli.push({ a3: z.a3, d }); }
    }
    okoli.sort((a, b) => a.d - b.d);
    const drobna = presne?.hra && !jeDetail() && rozmer(presne) < (prst ? 22 : 9);
    const nejasne = (okoli.length + (presne?.hra ? 1 : 0) > 1 || drobna) && pohled.k < 4;
    if (nejasne) {
      const ll = naZemi(x, y);
      if (ll) { natoc(ll[0], ll[1], Math.min(6, Math.max(4, pohled.k * 2.4)), 420); volby.naPriblizeni?.(); return; }
    }
    const nejbliz = okoli[0];
    if (nejbliz && (!presne || !presne.hra || nejbliz.d < (prst ? 7 : 3))) return volby.naTuk(nejbliz.a3);
    volby.naTuk(presne?.hra ? presne.a3 : null);
  }

  function natoc(lon: number, lat: number, k = pohled.k, ms = 700, hotovo?: () => void) {
    vlon = vlat = 0;
    anim = { z: { ...pohled }, do: { lon, lat: mez(lat, -85, 85), k }, t0: performance.now(), ms, hotovo };
    pozadej();
  }

  /** Body letu mezi dvěma hlavními městy: hlavní kružnice, uprostřed trochu nad povrchem, linka kreslená rukou */
  function bodyLetu(od: string, kam: string): V3[] {
    const a = hlavniMesto(od), b = hlavniMesto(kam), om = Math.acos(mez(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1)), s = Math.sin(om) || 1e-6;
    const n = Math.max(16, Math.round(om * 40)), seed = od.charCodeAt(0) + kam.charCodeAt(1) * 3;
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, p = Math.sin((1 - t) * om) / s, q = Math.sin(t * om) / s;
      const v = roztres([a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q], 0.013 * Math.min(1, om) * Math.sin(Math.PI * t), 13, seed);
      const vy = 1 + 0.11 * Math.sin(Math.PI * t) * (om / Math.PI);
      return [v[0] * vy, v[1] * vy, v[2] * vy] as V3;
    });
  }
  const naTrase = (body: V3[], t: number): V3 => { const n = body.length - 1, i = Math.min(n - 1, Math.floor(t * n)), u = t * n - i, a = body[i], b = body[i + 1]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };

  /** Střed a úhlový poloměr hlavního území země */
  function obrys(a3: string): { lon: number; lat: number; r: number } {
    const p = podrobna?.find((z) => z.a3 === a3), hm = hlavniMesto(a3);
    if (!p?.kruhy.length) return { lon: ZEME[a3][4], lat: ZEME[a3][5], r: 0.03 };
    const nej = p.kruhy.reduce((a, k) => (k.r > a.r ? k : a)), uh = (u: V3, v: V3) => Math.acos(mez(u[0] * v[0] + u[1] * v[1] + u[2] * v[2], -1, 1));
    // ostrovy a zámoří daleko od hlavního území se do záběru nepočítají
    const b: V3[] = []; for (const k of p.kruhy) if (k.r > nej.r * 0.12 && uh(k.stred, nej.stred) < Math.max(0.05, nej.r * 2.2)) for (let i = 0; i < k.xy.length; i += 2) b.push(naKouli(k.xy[i], k.xy[i + 1]));
    b.push(hm);
    let s = b.reduce((a, q) => [a[0] + q[0], a[1] + q[1], a[2] + q[2]] as V3, [0, 0, 0] as V3); const l = Math.hypot(...s); s = [s[0] / l, s[1] / l, s[2] / l];
    // střed posouvat k nejvzdálenějšímu bodu, až je kružnice skoro nejmenší
    for (let i = 0; i < 40; i++) { let d = 0, f = s; for (const q of b) { const u = uh(s, q); if (u > d) { d = u; f = q; } } const t = 0.5 / (i + 2), v = [s[0] + (f[0] - s[0]) * t, s[1] + (f[1] - s[1]) * t, s[2] + (f[2] - s[2]) * t] as V3, m = Math.hypot(...v); s = [v[0] / m, v[1] / m, v[2] / m]; }
    const [lon, lat] = naMapu(s);
    return { lon, lat, r: Math.max(...b.map((q) => uh(s, q))) };
  }

  velikost();
  return {
    /** Podrobné hranice se načtou až po startu, do té doby stačí hrubé */
    podrobne(m: PodrobnaMapa) { podrobna = pripravPodrobnou(m); pozadej(); },
    /** Po přistání: přiblíží zemi a vyznačí ji */
    ukazZemi(a3: string, barva: string) {
      const o = obrys(a3); vyznacena = { a3, barva };
      natoc(o.lon, o.lat, mez(0.8 / Math.max(o.r, 0.004), 1.05, 24), 700);
    },
    skryjZemi() { vyznacena = null; pozadej(); },
    /** Natočí a přiblíží glóbus tak, aby byla vidět všechna místa z první skupiny, která se na polokouli vejde; jinak jen první místo */
    natocNa(skupiny: string[][], ms: number, nejvic = 4) {
      for (const z of skupiny) {
        const b = z.map(hlavniMesto), s = b.reduce((a, p) => [a[0] + p[0], a[1] + p[1], a[2] + p[2]] as V3, [0, 0, 0] as V3), l = Math.hypot(...s);
        if (l < 0.3) continue;
        const st: V3 = [s[0] / l, s[1] / l, s[2] / l], uh = Math.max(...b.map((p) => Math.acos(mez(p[0] * st[0] + p[1] * st[1] + p[2] * st[2], -1, 1))));
        if (uh > 1.2) continue;
        const [lo, la] = naMapu(st);
        return natoc(lo, la, mez(0.72 / Math.sin(Math.max(0.05, uh)), 1, nejvic), ms);
      }
      const [lo, la] = naMapu(hlavniMesto(skupiny[0][0]));
      natoc(lo, la * 0.85, 1, ms);
    },
    pohled, bod, naMapu, pozadej, natoc,
    rozmery: () => ({ w, h, R, cx, cy }),
    /** Barvy zemí: navštívené a vybraná, ostatní pevnina */
    obarvi(navstivene: string[], vybrana: string | null) {
      mapaBarev = new Map(navstivene.map((a) => [a, BARVA.navstivena]));
      if (vybrana) mapaBarev.set(vybrana, BARVA.vybrana);
      pozadej();
    },
    trasy(lety: Trasa[], z: typeof znacky) { hotove = lety.map((l) => bodyLetu(l.od, l.kam)); znacky = z; pozadej(); },
    naplanuj(od: string | null, kam: string | null) { plan = od && kam ? { body: bodyLetu(od, kam), kam } : null; pozadej(); },
    otacej(ano: boolean) { otaceni = ano; pozadej(); },
    zamkni(ano: boolean) { zamceno = ano; },
    /** Přeruší rozběhnutý let (hráč odešel zpátky na začátek hry). Slib z letej() se pak už nesplní. */
    prerus() { krok = null; let_ = null; plan = null; pozadej(); },
    /** Pomůcka k cíli letu: rovník nebo město, ke kterému se má hráč dostat */
    cil(c: { rovnik?: boolean; mesto?: { nazev: string; lon: number; lat: number } }) { cilLetu = { rovnik: c.rovnik, mesto: c.mesto && { nazev: c.mesto.nazev, p: naKouli(c.mesto.lon, c.mesto.lat) } }; pozadej(); },
    /** Po přistání: všechny správné země podle bodů, vlajky nejlepších a kruh zadané vzdálenosti */
    prehled(u: { barvy: Map<string, string>; vlajky: { a3: string; ja: boolean }[]; od?: string; km?: number } | null) {
      if (!u) { prehled = null; pozadej(); return; }
      let kruh: V3[] | null = null;
      if (u.km && u.od) {
        const a = hlavniMesto(u.od), r = u.km / 6371, o: V3 = Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
        const k = (p: V3, q: V3): V3 => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
        const e = k(o, a), l = Math.hypot(...e); const e1: V3 = [e[0] / l, e[1] / l, e[2] / l], e2 = k(a, e1);
        kruh = Array.from({ length: 121 }, (_, i) => { const u2 = (i % 120) * 3 * D, c = Math.cos(r), s = Math.sin(r), x = Math.cos(u2) * s, y = Math.sin(u2) * s; return roztres([a[0] * c + e1[0] * x + e2[0] * y, a[1] * c + e1[1] * x + e2[1] * y, a[2] * c + e1[2] * x + e2[2] * y], 0.004, 9, 4); });
      }
      prehled = { barvy: u.barvy, vlajky: u.vlajky, kruh }; pozadej();
    },
    /** Let z jedné země do druhé. Špatná odpověď (dolet < 1) se otočí a vrátí. pozice(bod, směr) posouvá letadlo. */
    letej(od: string, kam: string, dolet: number, pozice: (p: V3, t: number) => void): Promise<void> {
      const body = bodyLetu(od, kam), km = vzdalenost(od, kam);
      plan = null; anim = null; vlon = vlat = 0; otaceni = false;
      const zpet = dolet < 1;
      if (klidne()) {
        const konec = zpet ? 0 : 1; pozice(naTrase(body, konec), konec);
        const [lo, la] = naMapu(hlavniMesto(zpet ? od : kam)); pohled.lon = lo; pohled.lat = la * 0.85; pohled.k = 1; pozadej();
        return Promise.resolve();
      }
      const ms = zpet ? 1500 : 1300 + Math.min(1, km / 18000) * 1700, t0 = performance.now(), kLet = mez(7500 / Math.max(900, km), 1, 3.2);
      return new Promise((hotovo) => {
        krok = (t, dt) => {
          const u = mez((t - t0) / ms, 0, 1);
          const e = zpet ? dolet * Math.sin(Math.PI * u) : u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          let_ = { body, t: mez(e, 0, 1) };
          const p = naTrase(body, mez(e, 0, 1)), l = Math.hypot(...p);
          const [lo, la] = naMapu([p[0] / l, p[1] / l, p[2] / l]);
          // glóbus letadlo dohání, neotáčí se škubaně ani přes pól
          const a = 1 - Math.exp(-dt / 0.24), cilK = u > 0.86 && !zpet ? Math.max(1, kLet * 0.72) : zpet ? Math.max(1, pohled.k * 0.96) : kLet;
          pohled.lon = uhel(pohled.lon + uhel(lo - pohled.lon) * a); pohled.lat += (la * 0.82 - pohled.lat) * a;
          pohled.k = Math.exp(Math.log(pohled.k) + (Math.log(cilK) - Math.log(pohled.k)) * a);
          osy(); pozice(p, u);
          if (u < 1) return true;
          let_ = null; hotovo();
          return false;
        };
        pozadej();
      });
    },
  };
}
export type KreslenyGlobus = ReturnType<typeof kreslenyGlobus>;
