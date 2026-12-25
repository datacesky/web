// Mapa Historického okénka na plátně (canvas).
// Atlas (src/data/historie-atlas.json) je mozaika dílů se společnými hranicemi: každá hranice je v datech jen
// jednou, takže mezi územími nejsou škvíry. Z dílů se pro každý rok složí český stát (historie-cas.ts), další země
// a sousedé v tehdejších hranicích, přes ně se položí stínovaný reliéf.
// Území se kreslí do hotového obrázku o kousek většího než okno. Při posunu, přiblížení a letu kamery se jen
// hýbe tím obrázkem (to zvládne grafika telefonu bez práce procesoru) a ostře se překreslí až po dotažení.
// Tři vrstvy: „základ“ (celý výřez, menší rozlišení, kryje okraje při letu) a dvě ostré, které se prolínají.
import atlas from '../data/historie-atlas.json';
import { STAVY, type Druh, type Stav } from '../data/historie-cas';

export type Kamera = { s: number; tx: number; ty: number };
type Ram = [number, number, number, number];
const A = atlas as unknown as {
  sirka: number; vyska: number; krok: number; oblouky: number[][]; strany: [number, number][]; dily: number[][][]; km2: number[];
  skupiny: Record<string, number[]>; vlastnici: string[]; historie: number[][]; jezera: number[][];
};
export const SIRKA = A.sirka, VYSKA = A.vyska;
export const MAX_PRIBLIZENI = 14;
const PRESAH = 0.15; // o kolik je ostrý obrázek na každé straně větší než okno

// ---------------------------------------------------------------- hranice: souřadnice a uzly
const N_OBL = A.oblouky.length;
const BODY = A.oblouky.map((o) => {
  const b = new Float32Array(o.length);
  let x = 0, y = 0;
  for (let i = 0; i < o.length; i += 2) { x += o[i]; y += o[i + 1]; b[i] = x / A.krok; b[i + 1] = y / A.krok; }
  return b;
});
const uzly = new Map<string, number>();
const uzel = (x: number, y: number) => { const k = `${x}|${y}`; let u = uzly.get(k); if (u === undefined) uzly.set(k, u = uzly.size); return u; };
const KONCE = BODY.map((b) => [uzel(b[0], b[1]), uzel(b[b.length - 2], b[b.length - 1])]);
const RAMY: Ram[] = BODY.map((b) => {
  const r: Ram = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < b.length; i += 2) { if (b[i] < r[0]) r[0] = b[i]; if (b[i] > r[2]) r[2] = b[i]; if (b[i + 1] < r[1]) r[1] = b[i + 1]; if (b[i + 1] > r[3]) r[3] = b[i + 1]; }
  return r;
});
const pridejCaru = (p: Path2D, i: number) => { const b = BODY[i]; p.moveTo(b[0], b[1]); for (let j = 2; j < b.length; j += 2) p.lineTo(b[j], b[j + 1]); };

const JEZERA = new Path2D();
for (const o of A.jezera) { let x = 0, y = 0; for (let i = 0; i < o.length; i += 2) { x += o[i]; y += o[i + 1]; if (i) JEZERA.lineTo(x / A.krok, y / A.krok); else JEZERA.moveTo(x / A.krok, y / A.krok); } JEZERA.closePath(); }

// obrys množiny dílů: vezmou se jen hranice, za kterými už množina nepokračuje, a pospojují se do okruhů
type Tvar = { p: Path2D; ram: Ram };
function obrys(uvnitr: (dil: number) => boolean): Tvar {
  const od = new Map<number, number[]>(), ram: Ram = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < N_OBL; i++) {
    const [a, b] = A.strany[i], ua = a > 0 && uvnitr(a), ub = b > 0 && uvnitr(b);
    if (ua === ub) continue;
    const r = RAMY[i];
    if (r[0] < ram[0]) ram[0] = r[0]; if (r[1] < ram[1]) ram[1] = r[1]; if (r[2] > ram[2]) ram[2] = r[2]; if (r[3] > ram[3]) ram[3] = r[3];
    const z = ua ? KONCE[i][0] : KONCE[i][1], s = od.get(z);
    if (s) s.push(ua ? i : ~i); else od.set(z, [ua ? i : ~i]);
  }
  const p = new Path2D();
  for (const [z, seznam] of od) while (seznam.length) {
    let tady = z, prvni = true;
    for (;;) {
      const s = od.get(tady);
      if (!s?.length) break;
      const o = s.pop()!, i = o < 0 ? ~o : o, b = BODY[i];
      if (o >= 0) { for (let j = prvni ? 0 : 2; j < b.length; j += 2) { if (prvni) { p.moveTo(b[0], b[1]); prvni = false; } else p.lineTo(b[j], b[j + 1]); } tady = KONCE[i][1]; }
      else { for (let j = b.length - (prvni ? 2 : 4); j >= 0; j -= 2) { if (prvni) { p.moveTo(b[j], b[j + 1]); prvni = false; } else p.lineTo(b[j], b[j + 1]); } tady = KONCE[i][0]; }
      if (tady === z) break;
    }
    p.closePath();
  }
  return { p, ram };
}
const skupiny = new Map<string, Tvar>();
const skupina = (a: string): Tvar => {
  let t = skupiny.get(a);
  if (!t) { const s = new Set(A.skupiny[a]); skupiny.set(a, t = obrys((d) => s.has(d))); }
  return t;
};

// ---------------------------------------------------------------- sousedé v čase
const vlastnikV = (dil: number, rok: number) => { const h = A.historie[dil]; let v = h[1]; for (let i = 2; i < h.length && h[i] <= rok; i += 2) v = h[i + 1]; return A.vlastnici[v]; };
const ROKY_SOUSEDU = [...new Set(A.historie.flatMap((h) => h.filter((_, i) => i % 2 === 0)))].sort((a, b) => a - b);
export const obdobiSousedu = (rok: number) => { let r = ROKY_SOUSEDU[0]; for (const x of ROKY_SOUSEDU) if (x <= rok) r = x; return r; };

// barva souseda: odstíny jako ve starém atlase. Země Svaté říše jsou si podobné, Habsburkové mají barvu „dalších zemí panovníka“
const BARVY_SOUSEDU: Record<string, string> = {
  rise: 'rise', nemstaty: 'rise', nemecko: 'rise', srn: 'rise', bavorsko: 'rise2', falc: 'rise3', misen: 'rise4', sasko: 'rise4', branib: 'rise5', ndr: 'rise5', rakousy: 'rak', styrsko: 'rak2', korutany: 'rak3', tyrolsko: 'rak2', salcbursko: 'rise4', rakousko: 'rak', karantanie: 'rak3',
  svidnicko: 'pol2', polsko: 'pol', pomorany: 'pol2', gg: 'pol2', varsava: 'pol', krakov: 'pol2', gdansk: 'pol2', uhry: 'uhry', madarsko: 'uhry', sedmihradsko: 'uhry2', chorvatsko: 'uhry2', slovinsko: 'uhry2', jugoslavie: 'uhry2', avari: 'step', horda: 'step', osmani: 'osm', bulharsko: 'osm2', byzanc: 'osm2', srbsko: 'osm3', bosna: 'osm2', cernahora: 'osm2', kosovo: 'osm2', valassko: 'osm3', moldavsko: 'step', rumunsko: 'osm3',
  prusko: 'prus', prusy: 'prus2', rad: 'prus2', rusko: 'rus', rus: 'rus', sssr: 'rus', belorusko: 'rus', ukrajina: 'step', litva: 'lit', lotyssko: 'lit', benatky: 'ital2', italie: 'ital', spanelsko: 'ital2', francie: 'fr', burgundsko: 'fr2', svycarsko: 'fr2', nizozemi: 'fr2', belgie: 'fr', lucembursko: 'fr2', dansko: 'sev', svedsko: 'sev2', habs: 'ricce', slovensko: 'uhry2', csr: 'uhry2',
};
// země, mezi kterými byla jen vnitřní hranice jednoho celku (kreslí se tence)
const RISE = new Set(['rise', 'bavorsko', 'falc', 'misen', 'sasko', 'branib', 'rakousy', 'styrsko', 'korutany', 'tyrolsko', 'salcbursko', 'nemstaty', 'pomorany']);
// k jaké zemi patří díl českého státu (mezi zeměmi je čára, uvnitř země ne)
const ZEME: Record<string, string> = {
  kladsko: 'cechy', chebsko: 'cechy', assko: 'cechy', vitorazsko: 'cechy', valticko: 'morava', budysinsko: 'lh', zhorelecko: 'lh', zitavsko: 'lh', 'dolni-luzice': 'ld', opavsko: 'slezsko', jesenicko: 'slezsko', tesinsko: 'slezsko', hlucinsko: 'slezsko',
  'horni-slezsko': 'slezsko', 'dolni-slezsko': 'slezsko', svidnicko: 'slezsko', 'tesinsko-pl': 'slezsko', osvetimsko: 'slezsko', krosensko: 'slezsko', krakovsko: 'mp', sandomersko: 'mp', 'podkarpatsko-zapad': 'mp', 'krakov-mesto': 'mp', 'uhry': 'uh', 'kral-uhry': 'uh', slovensko: 'uh', podkarpatska: 'uh', burgenland: 'uh', prekmurje: 'uh', banat: 'uh', 'zap-slovensko': 'uh',
};
const zemeDilu = (a: string, s: Stav) => (s.od < 659 ? 'slovane' : (a === 'opavsko' || a === 'hlucinsko') && s.od < 1329 ? 'morava' : (a === 'slovensko' || a === 'podkarpatska') && s.od >= 1918 ? a : ZEME[a] ?? a);

type Obraz = {
  sousede: { barva: string; p: Path2D }[]; vrstvy: { d: Druh; p: Path2D }[]; ricce: Path2D | null;
  pobrezi: Path2D; hranice: Path2D; tenke: Path2D; zeme: Path2D; stat: Path2D; dnes: Path2D; ztrata: Path2D;
};
const obrazy = new Map<string, Obraz>();
const DNES = new Set(A.skupiny.cesko);
const HLAVNI: Druh[] = ['jadro', 'koruna', 'unie', 'priblizne', 'cizi'];
function sestav(s: Stav, rokSousedu: number): Obraz {
  const klic = `${s.id}|${rokSousedu}`;
  let o = obrazy.get(klic);
  if (o) return o;
  const n = A.dily.length, druh = new Array<Druh | undefined>(n), zem = new Array<string>(n), kdo = new Array<string>(n), barva = new Array<string>(n);
  for (const v of s.vrstvy) { const z = zemeDilu(v.a, s); for (const d of A.skupiny[v.a]) { druh[d] = v.d; zem[d] = z; } }
  for (let d = 1; d < n; d++) {
    kdo[d] = vlastnikV(d, rokSousedu);
    const b = BARVY_SOUSEDU[kdo[d]] ?? 'nic';
    barva[d] = druh[d] && druh[d] !== 'ztrata' ? `@${druh[d]}` : b === 'ricce' ? '@ricce' : b;
  }
  const c = (): Path2D => new Path2D();
  o = { sousede: [], vrstvy: [], ricce: null, pobrezi: c(), hranice: c(), tenke: c(), zeme: c(), stat: c(), dnes: c(), ztrata: c() };
  for (const b of new Set(barva.slice(1))) {
    const t = obrys((d) => barva[d] === b);
    if (b === '@ricce') o.ricce = t.p;
    else if (b[0] === '@') o.vrstvy.push({ d: b.slice(1) as Druh, p: t.p });
    else o.sousede.push({ barva: b, p: t.p });
  }
  if (druh.includes('ztrata')) o.vrstvy.unshift({ d: 'ztrata', p: obrys((d) => druh[d] === 'ztrata').p });
  const hl = (d: number) => d > 0 && !!druh[d] && HLAVNI.includes(druh[d]!);
  for (let i = 0; i < N_OBL; i++) {
    const [a, b] = A.strany[i];
    if (a > 0 !== b > 0 && Math.min(a, b) < 0) continue; // okraj mapy
    if (a >= 0 && b >= 0 && DNES.has(a) !== DNES.has(b)) pridejCaru(o.dnes, i);
    if (a <= 0 || b <= 0) { pridejCaru(o.pobrezi, i); if (hl(a) || hl(b)) pridejCaru(o.stat, i); continue; }
    const ha = hl(a), hb = hl(b);
    if (ha !== hb) pridejCaru(o.stat, i);
    else if (ha) { if (zem[a] !== zem[b] || druh[a] !== druh[b]) pridejCaru(o.zeme, i); }
    else if (barva[a] === '@ricce' && barva[b] === '@ricce') continue;
    else if (kdo[a] !== kdo[b] || barva[a] !== barva[b]) pridejCaru(RISE.has(kdo[a]) && RISE.has(kdo[b]) ? o.tenke : o.hranice, i);
    if ((druh[a] === 'ztrata') !== (druh[b] === 'ztrata')) pridejCaru(o.ztrata, i);
  }
  if (obrazy.size > 40) obrazy.delete(obrazy.keys().next().value!);
  obrazy.set(klic, o);
  return o;
}

// ---------------------------------------------------------------- rozloha českého státu v km² (jen vlastní a připojené země)
export function rozlohaStavu(s: Stav): { km2: number; priblizne: boolean } | null {
  const d = new Set<number>();
  let priblizne = s.od < 1742;
  for (const v of s.vrstvy) for (const x of A.skupiny[v.a]) if (v.d === 'jadro' || v.d === 'koruna') d.add(x); else d.delete(x);
  if (!d.size) return null;
  let k = 0;
  for (const x of d) k += A.km2[x];
  return { km2: k, priblizne };
}
export const ROZLOHA_DNES = A.skupiny.cesko.reduce((a, d) => a + A.km2[d], 0);
export const maHabsburky = (s: Stav, rok: number) => s.od >= 1526 && rok < 1918 && A.historie.some((_, d) => d > 0 && vlastnikV(d, rok) === 'habs');

// malá mapka území do seznamu: tvar státu, slabě dnešní Česko pro srovnání velikosti
export function mapka(platno: HTMLCanvasElement, s: Stav, cs: CSSStyleDeclaration) {
  const b = (n: string) => cs.getPropertyValue(n).trim(), x = platno.getContext('2d')!, w = platno.width, h = platno.height;
  const druhy = new Map<Druh, Set<number>>(), dano = new Map<number, Druh>();
  for (const v of s.vrstvy) for (const d of A.skupiny[v.a]) dano.set(d, v.d);
  for (const [d, k] of dano) { if (k === 'ztrata' || k === 'ricce') continue; if (!druhy.has(k)) druhy.set(k, new Set()); druhy.get(k)!.add(d); }
  const tvary = [...druhy].map(([k, m]) => ({ k, t: obrys((d) => m.has(d)) })), dnes = obrys((d) => DNES.has(d));
  const r = [dnes.ram, ...tvary.map((t) => t.t.ram)].reduce((p, q) => [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[2], q[2]), Math.max(p[3], q[3])]);
  const m = Math.min((w * 0.94) / (r[2] - r[0]), (h * 0.94) / (r[3] - r[1]));
  x.setTransform(m, 0, 0, m, w / 2 - ((r[0] + r[2]) / 2) * m, h / 2 - ((r[1] + r[3]) / 2) * m);
  const barva: Partial<Record<Druh, string>> = { jadro: '--hc-jadro', koruna: '--hc-koruna', unie: '--hc-unie', priblizne: '--hc-pribl', cizi: '--hc-cizi' };
  for (const { k, t } of tvary) { x.fillStyle = b(barva[k]!); x.fill(t.p, 'evenodd'); }
  x.strokeStyle = b('--orange'); x.lineWidth = (w / 44) / m; x.stroke(dnes.p);
}

type Srafa = { podklad: string; cara: string; sirka: number; sila: number };
type Barvy = { more: string; breh: string; brehy: string; hranice: string; tenka: string; jadro: string; koruna: string; ricce: string; ztrata: string; ztrataS: string; hrana: string; statS: string; statO: string; oranzova: string; nic: string; reliefSila: number; sousede: Record<string, string>; srafy: Partial<Record<Druh, Srafa>> };

export function vytvorMapu(obal: HTMLElement, platna: HTMLCanvasElement[], klid: boolean) {
  let sir = obal.clientWidth, vys = obal.clientHeight, dpr = 1;
  let barvy = {} as Barvy;
  const JMENA = ['rise', 'rise2', 'rise3', 'rise4', 'rise5', 'rak', 'rak2', 'rak3', 'pol', 'pol2', 'uhry', 'uhry2', 'step', 'osm', 'osm2', 'osm3', 'prus', 'prus2', 'rus', 'lit', 'ital', 'ital2', 'fr', 'fr2', 'sev', 'sev2'];
  const nactiBarvy = () => {
    const cs = getComputedStyle(obal), b = (n: string) => cs.getPropertyValue(`--hc-${n}`).trim();
    barvy = {
      more: b('more'), breh: b('breh'), brehy: b('brehy'), hranice: b('hranice'), tenka: b('tenka'), jadro: b('jadro'), koruna: b('koruna'), ricce: b('ricce'), ztrata: b('ztrata'), ztrataS: b('ztrata-s'), hrana: b('hrana'), statS: b('stat-s'), statO: b('stat-o'),
      oranzova: cs.getPropertyValue('--orange').trim(), nic: b('nic'), reliefSila: Number(b('relief')) || 0.8, sousede: Object.fromEntries(JMENA.map((j) => [j, b(`s-${j}`)])),
      srafy: { unie: { podklad: b('unie'), cara: b('unie-s'), sirka: 2.6, sila: 0.85 }, priblizne: { podklad: b('pribl'), cara: b('pribl-s'), sirka: 2, sila: 0.6 }, cizi: { podklad: b('cizi'), cara: b('cizi-s'), sirka: 2.6, sila: 0.75 }, ztrata: { podklad: b('ztrata'), cara: b('ztrata-s'), sirka: 1.4, sila: 0.5 } },
    };
  };

  // reliéf se dotáhne až po prvním vykreslení
  const relief = new Image();
  relief.decoding = 'async';
  relief.src = matchMedia('(max-width: 899px)').matches ? '/historie/relief-mobil.webp' : '/historie/relief.webp';
  relief.onload = () => { staryZaklad = true; if (stav && !let_) zaostri(); };

  // ---------------------------------------------------------------- kamera: výřez mapy vždy vyplní celé okno
  const nejmensi = () => Math.max(sir / SIRKA, vys / VYSKA);
  const omezKameru = (k: Kamera): Kamera => {
    const s = Math.min(MAX_PRIBLIZENI, Math.max(nejmensi(), k.s));
    // když se měřítko muselo změnit, zůstane na místě střed okna
    const cx = (sir / 2 - k.tx) / k.s, cy = (vys / 2 - k.ty) / k.s;
    const tx = s === k.s ? k.tx : sir / 2 - cx * s, ty = s === k.s ? k.ty : vys / 2 - cy * s;
    return { s, tx: Math.min(0, Math.max(sir - SIRKA * s, tx)), ty: Math.min(0, Math.max(vys - VYSKA * s, ty)) };
  };
  let kam: Kamera = { s: 1, tx: 0, ty: 0 };
  let stav: Stav | null = null, sousedi = 600;
  let priKamere: (k: Kamera, jenPosun: boolean) => void = () => {};
  let priKlidu: () => void = () => {};

  // ---------------------------------------------------------------- vrstvy
  type Vrstva = { c: HTMLCanvasElement; x: CanvasRenderingContext2D; k: Kamera; mx: number; my: number };
  const vrstva = (c: HTMLCanvasElement): Vrstva => ({ c, x: c.getContext('2d', { alpha: false })!, k: { s: 1, tx: 0, ty: 0 }, mx: 0, my: 0 });
  const zaklad = vrstva(platna[0]);
  let predni = vrstva(platna[1]), zadni = vrstva(platna[2]);
  const usad = (v: Vrstva) => {
    const q = kam.s / v.k.s;
    v.c.style.transform = `translate3d(${(kam.tx - v.k.tx * q - v.mx * q).toFixed(2)}px, ${(kam.ty - v.k.ty * q - v.my * q).toFixed(2)}px, 0) scale(${q.toFixed(5)})`;
  };
  // nepotřebné vrstvy se nezobrazují, ať je prohlížeč nemusí každý snímek skládat
  const zobraz = (v: Vrstva, ano: boolean) => { const d = ano ? 'block' : 'none'; if (v.c.style.display !== d) v.c.style.display = d; };
  const kryje = (v: Vrstva) => {
    const q = kam.s / v.k.s, x = kam.tx - (v.k.tx + v.mx) * q, y = kam.ty - (v.k.ty + v.my) * q;
    return x <= 0 && y <= 0 && x + sir * (1 + 2 * PRESAH) * q >= sir && y + vys * (1 + 2 * PRESAH) * q >= vys;
  };
  const usadVse = () => {
    const mezera = !kryje(predni) && !(let_ && kryje(zadni) && zadni.c.style.opacity === '1');
    zobraz(predni, true); zobraz(zadni, !!let_); zobraz(zaklad, mezera);
    if (mezera) { if (staryZaklad) kresliZaklad(); usad(zaklad); }
    usad(predni); if (let_) usad(zadni);
    return mezera;
  };

  const velikost = (v: Vrstva, w: number, h: number, r: number) => {
    const pw = Math.round(w * r), ph = Math.round(h * r);
    if (v.c.width !== pw || v.c.height !== ph) { v.c.width = pw; v.c.height = ph; v.c.style.width = `${w}px`; v.c.style.height = `${h}px`; }
  };
  const nastavRozmery = () => {
    sir = obal.clientWidth; vys = obal.clientHeight;
    // na telefonu stačí dvojnásobné rozlišení (trojnásobné by bylo přes dvakrát víc bodů)
    dpr = Math.min(2, devicePixelRatio || 1);
    const w = Math.round(sir * (1 + 2 * PRESAH)), h = Math.round(vys * (1 + 2 * PRESAH));
    for (const v of [predni, zadni]) { velikost(v, w, h, dpr); v.mx = Math.round(sir * PRESAH); v.my = Math.round(vys * PRESAH); }
    velikost(zaklad, SIRKA, VYSKA, 0.9);
    dlazdice.clear(); staryZaklad = true;
  };

  const dlazdice = new Map<string, HTMLCanvasElement>();
  const vzor = (x: CanvasRenderingContext2D, druh: Druh, meritko: number, r: number) => {
    const s = barvy.srafy[druh]!, klic = `${druh}${r}`;
    let d = dlazdice.get(klic);
    if (!d) {
      d = document.createElement('canvas'); d.width = d.height = Math.round(8 * r);
      const y = d.getContext('2d')!;
      y.fillStyle = s.podklad; y.fillRect(0, 0, d.width, d.height);
      y.globalAlpha = s.sila; y.fillStyle = s.cara; y.fillRect(0, 0, s.sirka * r, d.height);
      dlazdice.set(klic, d);
    }
    const o = x.createPattern(d, 'repeat')!;
    o.setTransform?.(new DOMMatrix().rotate(45).scale(1 / meritko));
    return o;
  };

  const kresli = (v: Vrstva, s: Stav, k: Kamera, r: number, nove?: Set<string>) => {
    const { x, c } = v, m = r * k.s, px = (sir < 600 ? 0.78 : 1) / k.s, o = sestav(s, sousedi);
    v.k = k;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.fillStyle = barvy.more; x.fillRect(0, 0, c.width, c.height);
    x.setTransform(m, 0, 0, m, r * (k.tx + v.mx), r * (k.ty + v.my));
    x.lineJoin = 'round'; x.lineCap = 'round';
    // moře světlá směrem ke břehu, jako vrstevnice
    x.strokeStyle = barvy.brehy;
    for (const w of [26, 15, 6]) { x.lineWidth = w * Math.min(1, 1.4 * px); x.stroke(o.pobrezi); }
    // sousedé
    for (const t of o.sousede) { x.fillStyle = barvy.sousede[t.barva] ?? barvy.nic; x.fill(t.p, 'evenodd'); }
    if (o.ricce) { x.fillStyle = barvy.ricce; x.fill(o.ricce, 'evenodd'); }
    // český stát leží o kousek výš: pod ním měkký stín
    x.strokeStyle = barvy.statS;
    for (const w of [13, 7]) { x.lineWidth = w * px; x.stroke(o.stat); }
    for (const t of o.vrstvy) { x.fillStyle = barvy.srafy[t.d] ? vzor(x, t.d, m, r) : t.d === 'koruna' ? barvy.koruna : barvy.jadro; x.fill(t.p, 'evenodd'); }
    // reliéf: šedá nemění nic, svahy zesvětlí nebo ztmaví barvu pod nimi
    if (relief.complete && relief.naturalWidth) { x.globalCompositeOperation = 'hard-light'; x.globalAlpha = barvy.reliefSila; x.imageSmoothingQuality = 'high'; x.drawImage(relief, 0, 0, SIRKA, VYSKA); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
    x.fillStyle = barvy.more; x.fill(JEZERA);
    x.strokeStyle = barvy.breh; x.lineWidth = 0.9 * px; x.stroke(o.pobrezi); x.stroke(JEZERA);
    x.strokeStyle = barvy.tenka; x.lineWidth = 0.9 * px; x.stroke(o.tenke);
    x.strokeStyle = barvy.hranice; x.lineWidth = 1.2 * px; x.stroke(o.hranice);
    x.setLineDash([5 * px, 4 * px]); x.strokeStyle = barvy.ztrataS; x.lineWidth = 1.5 * px; x.stroke(o.ztrata); x.setLineDash([]);
    x.strokeStyle = barvy.hrana; x.lineWidth = 1 * px; x.stroke(o.zeme);
    x.strokeStyle = barvy.statO; x.lineWidth = 1.8 * px; x.stroke(o.stat);
    x.strokeStyle = barvy.oranzova;
    x.lineWidth = 2 * px; x.setLineDash([6 * px, 5 * px]); x.stroke(o.dnes); x.setLineDash([]);
    // nově získané území krátce svítí oranžovým obrysem
    if (nove?.size) { const t = obrys((d) => noveDily.has(d)); x.lineWidth = 3.4 * px; x.stroke(t.p); }
  };
  let noveDily = new Set<number>();
  // základ se kreslí až ve chvíli, kdy má být vidět, ať se dvě kreslení nesejdou v jednom snímku
  let staryZaklad = true;
  const kresliZaklad = () => { if (stav) { staryZaklad = false; kresli(zaklad, stav, { s: 1, tx: 0, ty: 0 }, 0.9); } };

  // ---------------------------------------------------------------- pohyb
  type Let = { od: Kamera; cil: Kamera; t0: number; doba: number; prolnuti: number };
  let let_: Let | null = null, snimek = 0, ostreni = 0, dosviceni = 0, posledniOstreni = 0;
  const prohod = () => {
    [predni, zadni] = [zadni, predni];
    predni.c.style.opacity = '1'; predni.c.style.zIndex = '1';
    zadni.c.style.opacity = '0'; zadni.c.style.zIndex = '2';
  };
  const krok = (t: number) => {
    if (!let_) return;
    const { od, cil, t0, doba, prolnuti } = let_;
    const k = doba ? Math.min(1, Math.max(0, (t - t0) / doba)) : 1, e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    // přiblížení v logaritmickém měřítku, střed okna se posouvá rovnoměrně
    const s = Math.exp(Math.log(od.s) + (Math.log(cil.s) - Math.log(od.s)) * e);
    const cx = (sir / 2 - od.tx) / od.s + ((sir / 2 - cil.tx) / cil.s - (sir / 2 - od.tx) / od.s) * e;
    const cy = (vys / 2 - od.ty) / od.s + ((vys / 2 - cil.ty) / cil.s - (vys / 2 - od.ty) / od.s) * e;
    kam = k === 1 ? cil : { s, tx: sir / 2 - cx * s, ty: vys / 2 - cy * s };
    zadni.c.style.opacity = String(Math.min(1, (t - t0) / prolnuti));
    usadVse(); priKamere(kam, false);
    if (k < 1 || t - t0 < prolnuti) snimek = requestAnimationFrame(krok);
    else { let_ = null; prohod(); usadVse(); priKlidu(); }
  };
  const zrusLet = () => {
    if (!let_) return;
    cancelAnimationFrame(snimek);
    // co je právě víc vidět, zůstane vepředu
    const vic = Number(zadni.c.style.opacity) > 0.5;
    let_ = null;
    if (vic) prohod(); else zadni.c.style.opacity = '0';
    usadVse();
  };

  // nový stav území a kamera: ostrý obrázek se připraví rovnou pro cíl a během letu se do něj mapa prolne
  const ukaz = (s: Stav, cilova: Kamera, doba: number, rokSousedu = sousedi) => {
    const predchozi = stav, cil = omezKameru(cilova);
    zrusLet(); clearTimeout(ostreni); clearTimeout(dosviceni);
    let nove: Set<string> | undefined;
    if (rokSousedu !== sousedi) { sousedi = rokSousedu; staryZaklad = true; }
    if (s !== stav) {
      // jen mezi sousedními obdobími: při skoku přes staletí by svítilo skoro všechno
      if (predchozi && !klid && STAVY.indexOf(s) === STAVY.indexOf(predchozi) + 1) {
        const pred = new Map(predchozi.vrstvy.map((v) => [v.a, v.d]));
        nove = new Set(s.vrstvy.filter((v) => v.d !== 'ztrata' && v.d !== 'ricce' && ['', 'ztrata', 'ricce', 'priblizne'].includes(pred.get(v.a) ?? '') && !(pred.get(v.a) === 'priblizne' && v.d === 'priblizne')).map((v) => v.a));
        noveDily = new Set([...nove].flatMap((a) => A.skupiny[a]));
      }
      stav = s; staryZaklad = true;
    }
    if (!doba || !predchozi) {
      kam = cil; kresli(predni, s, cil, dpr);
      usadVse(); priKamere(kam, false); priKlidu();
      return;
    }
    kresli(zadni, s, cil, dpr, nove);
    let_ = { od: kam, cil, t0: performance.now(), doba, prolnuti: Math.min(doba, 420) };
    usadVse();
    snimek = requestAnimationFrame(krok);
    if (nove?.size) dosviceni = window.setTimeout(() => { if (!let_ && stav === s) ukaz(s, kam, 600); }, doba + 1500);
  };

  // ostré překreslení na místě, po dotažení nebo když se posunem dojede na kraj obrázku
  const zaostri = () => {
    if (!stav || let_) return;
    clearTimeout(ostreni); posledniOstreni = performance.now();
    kresli(zadni, stav, kam, dpr); usad(zadni); prohod(); usadVse();
  };
  const posun = (k: Kamera) => {
    zrusLet(); clearTimeout(dosviceni);
    const drive = kam;
    kam = omezKameru(k);
    const mimo = usadVse() || kam.s / predni.k.s > 2.2;
    priKamere(kam, kam.s === drive.s);
    if (mimo && performance.now() - posledniOstreni > 250) zaostri();
    clearTimeout(ostreni);
    ostreni = window.setTimeout(() => { zaostri(); priKlidu(); }, 140);
  };

  // ---------------------------------------------------------------- co leží pod bodem (barva popisků)
  const pod = new Map<string, Druh | null>();
  const vTvaru = (t: Tvar, x: number, y: number) => x >= t.ram[0] && x <= t.ram[2] && y >= t.ram[1] && y <= t.ram[3] && zaklad.x.isPointInPath(t.p, x, y, 'evenodd');
  const druhPod = (x: number, y: number): Druh | null => {
    if (!stav) return null;
    const klic = `${stav.id}|${Math.round(x)}|${Math.round(y)}`;
    let d = pod.get(klic);
    if (d !== undefined) return d;
    d = null;
    zaklad.x.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = stav.vrstvy.length - 1; i >= 0; i--) if (vTvaru(skupina(stav.vrstvy[i].a), x, y)) { d = stav.vrstvy[i].d; break; }
    pod.set(klic, d);
    return d;
  };
  // rám dílů území (malému území se popisek píše vedle)
  const ramDilu = (dily: string[]) => dily.map((a) => skupina(a).ram as number[]).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
  // díl území, ve kterém bod leží
  const dilPod = (x: number, y: number): string | null => {
    zaklad.x.setTransform(1, 0, 0, 1, 0, 0);
    for (const v of stav?.vrstvy ?? []) if (vTvaru(skupina(v.a), x, y)) return v.a;
    return null;
  };

  nactiBarvy(); nastavRozmery(); prohod(); prohod();
  // přepnutí světlého a tmavého režimu
  new MutationObserver(() => {
    nactiBarvy(); dlazdice.clear();
    staryZaklad = true;
    if (stav) { zrusLet(); zaostri(); }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] });

  return {
    ukaz, posun, zrusLet, druhPod, dilPod, ramDilu, omezKameru, nejmensi,
    get kamera() { return kam; },
    get sirka() { return sir; },
    get vyska() { return vys; },
    get cil() { return let_?.cil ?? kam; },
    get sousede() { return sousedi; },
    naKameru: (f: typeof priKamere) => { priKamere = f; },
    naKlid: (f: () => void) => { priKlidu = f; },
    // změna velikosti okna: plátna mají nový rozměr, je potřeba kreslit znovu
    prizpusob: () => { zrusLet(); nastavRozmery(); },
    // rám vlastního území státu (bez ostatních zemí panovníka), body navíc rozšíří výřez
    ramStavu: (s: Stav, navic: [number, number][] = []) => {
      const vlastni = s.vrstvy.filter((v) => v.d !== 'ricce'), r = [Infinity, Infinity, -Infinity, -Infinity];
      for (const v of vlastni.length ? vlastni : s.vrstvy) {
        const i = skupina(v.a).ram;
        r[0] = Math.min(r[0], i[0]); r[1] = Math.min(r[1], i[1]); r[2] = Math.max(r[2], i[2]); r[3] = Math.max(r[3], i[3]);
      }
      for (const [x, y] of navic) { r[0] = Math.min(r[0], x); r[1] = Math.min(r[1], y); r[2] = Math.max(r[2], x); r[3] = Math.max(r[3], y); }
      return r;
    },
  };
}
export type Mapa = ReturnType<typeof vytvorMapu>;
