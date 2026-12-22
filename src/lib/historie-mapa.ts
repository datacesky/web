// Mapa Historického okénka na plátně (canvas).
// Území se kreslí do hotového obrázku o kousek většího než okno. Při posunu, přiblížení a letu kamery se jen
// hýbe tím obrázkem (to zvládne grafika telefonu bez práce procesoru) a ostře se překreslí až po dotažení.
// Tři vrstvy: „základ“ (celý výřez, menší rozlišení, kryje okraje při letu) a dvě ostré, které se prolínají.
import atlas from '../data/historie-atlas.json';
import { STAVY, type Druh, type Stav } from '../data/historie-cas';

export type Kamera = { s: number; tx: number; ty: number };
type Tvar = { p: Path2D; ram: number[] };
const A = atlas as unknown as {
  sirka: number; vyska: number; podklad: string[]; jezera: string[]; dnes: string;
  atomy: Record<string, string>; info: Record<string, { ram: number[] } | null>;
};
export const SIRKA = A.sirka, VYSKA = A.vyska;
export const MAX_PRIBLIZENI = 14;
const PRESAH = 0.15; // o kolik je ostrý obrázek na každé straně větší než okno

// rám tvaru z relativní cesty (M x y l dx dy … z)
function ramCesty(d: string): number[] {
  const r = [Infinity, Infinity, -Infinity, -Infinity];
  for (const cast of d.split('M').slice(1)) {
    const c = cast.match(/-?[\d.]+/g)?.map(Number) ?? [];
    let x = 0, y = 0;
    for (let i = 0; i + 1 < c.length; i += 2) {
      x += c[i]; y += c[i + 1];
      r[0] = Math.min(r[0], x); r[1] = Math.min(r[1], y); r[2] = Math.max(r[2], x); r[3] = Math.max(r[3], y);
    }
  }
  return r;
}

type Barvy = Record<'more' | 'souse' | 'hranice' | 'jadro' | 'koruna' | 'unie' | 'unieS' | 'pribl' | 'priblS' | 'cizi' | 'ciziS' | 'ricce' | 'ricceH' | 'ztrata' | 'ztrataS' | 'hrana' | 'oranzova', string>;
const PROMENNE: [keyof Barvy, string][] = [
  ['more', '--hc-more'], ['souse', '--hc-souse'], ['hranice', '--hc-hranice'], ['jadro', '--hc-jadro'], ['koruna', '--hc-koruna'], ['unie', '--hc-unie'],
  ['unieS', '--hc-unie-s'], ['pribl', '--hc-pribl'], ['priblS', '--hc-pribl-s'], ['cizi', '--hc-cizi'], ['ciziS', '--hc-cizi-s'], ['ricce', '--hc-ricce'],
  ['ricceH', '--hc-ricce-h'], ['ztrata', '--hc-ztrata'], ['ztrataS', '--hc-ztrata-s'], ['hrana', '--hc-hrana'], ['oranzova', '--orange'],
];
// šrafované druhy: podklad, barva čáry, šířka čáry, průhlednost
const SRAFY: Partial<Record<Druh, [keyof Barvy, keyof Barvy, number, number]>> = {
  unie: ['unie', 'unieS', 2.6, 0.9], priblizne: ['pribl', 'priblS', 1.8, 0.55], cizi: ['cizi', 'ciziS', 2.6, 0.8],
};

export function vytvorMapu(obal: HTMLElement, platna: HTMLCanvasElement[], klid: boolean) {
  const podklad: Tvar[] = A.podklad.map((d) => ({ p: new Path2D(d), ram: ramCesty(d) }));
  const jezera = A.jezera.map((d) => new Path2D(d));
  const dnes = new Path2D(A.dnes);
  const atomy = new Map<string, Tvar>(Object.entries(A.atomy).map(([id, d]) => [id, { p: new Path2D(d), ram: A.info[id]?.ram ?? ramCesty(d) }]));

  let sir = obal.clientWidth, vys = obal.clientHeight, dpr = 1;
  let barvy = {} as Barvy;
  const nactiBarvy = () => {
    const cs = getComputedStyle(obal);
    for (const [k, v] of PROMENNE) barvy[k] = cs.getPropertyValue(v).trim();
  };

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
  let stav: Stav | null = null;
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
    const [p, c, sirkaCary] = SRAFY[druh]!;
    const klic = `${druh}${r}`;
    let d = dlazdice.get(klic);
    if (!d) {
      d = document.createElement('canvas'); d.width = d.height = Math.round(7 * r);
      const y = d.getContext('2d')!;
      y.fillStyle = barvy[p]; y.fillRect(0, 0, d.width, d.height);
      y.fillStyle = barvy[c]; y.fillRect(0, 0, sirkaCary * r, d.height);
      dlazdice.set(klic, d);
    }
    const o = x.createPattern(d, 'repeat')!;
    o.setTransform?.(new DOMMatrix().rotate(45).scale(1 / meritko));
    return o;
  };

  const kresli = (v: Vrstva, s: Stav, k: Kamera, r: number, nove?: Set<string>) => {
    const { x, c } = v, m = r * k.s, px = 1 / k.s;
    v.k = k;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.fillStyle = barvy.more; x.fillRect(0, 0, c.width, c.height);
    x.setTransform(m, 0, 0, m, r * (k.tx + v.mx), r * (k.ty + v.my));
    // co je z mapy na plátně, zbytek se nekreslí
    const x0 = -(k.tx + v.mx) / k.s, y0 = -(k.ty + v.my) / k.s, x1 = x0 + c.width / m, y1 = y0 + c.height / m;
    const videt = (t: Tvar) => t.ram[0] < x1 && t.ram[2] > x0 && t.ram[1] < y1 && t.ram[3] > y0;
    x.lineJoin = 'round';
    x.fillStyle = barvy.souse; x.strokeStyle = barvy.hranice; x.lineWidth = 0.8 * px;
    for (const t of podklad) if (videt(t)) { x.fill(t.p); x.stroke(t.p); }
    x.fillStyle = barvy.more;
    for (const p of jezera) x.fill(p);
    const druhy = new Map(s.vrstvy.map((y) => [y.a, y.d]));
    for (const [id, t] of atomy) {
      const d = druhy.get(id);
      if (!d || !videt(t)) continue;
      x.fillStyle = barvy[({ jadro: 'jadro', koruna: 'koruna', unie: 'unie', priblizne: 'pribl', cizi: 'cizi', ricce: 'ricce', ztrata: 'ztrata' } as const)[d]];
      x.fill(t.p);
      const sr = SRAFY[d];
      if (sr) { x.globalAlpha = sr[3]; x.fillStyle = vzor(x, d, m, r); x.fill(t.p); x.globalAlpha = 1; }
      if (d === 'ztrata') { x.setLineDash([5 * px, 4 * px]); x.strokeStyle = barvy.ztrataS; x.lineWidth = 1.3 * px; }
      else { x.strokeStyle = d === 'ricce' ? barvy.ricceH : barvy.hrana; x.lineWidth = 0.7 * px; }
      x.stroke(t.p); x.setLineDash([]);
    }
    x.strokeStyle = barvy.oranzova;
    // nově získané území krátce svítí oranžovým obrysem
    if (nove?.size) { x.lineWidth = 2.6 * px; for (const id of nove) x.stroke(atomy.get(id)!.p); }
    x.lineWidth = 1.6 * px; x.globalAlpha = 0.9; x.setLineDash([6 * px, 4 * px]); x.stroke(dnes); x.setLineDash([]); x.globalAlpha = 1;
  };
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
  const ukaz = (s: Stav, cilova: Kamera, doba: number) => {
    const predchozi = stav, cil = omezKameru(cilova);
    zrusLet(); clearTimeout(ostreni); clearTimeout(dosviceni);
    let nove: Set<string> | undefined;
    if (s !== stav) {
      // jen mezi sousedními obdobími: při skoku přes staletí by svítilo skoro všechno
      if (predchozi && !klid && STAVY.indexOf(s) === STAVY.indexOf(predchozi) + 1) {
        const pred = new Map(predchozi.vrstvy.map((v) => [v.a, v.d]));
        nove = new Set(s.vrstvy.filter((v) => v.d !== 'ztrata' && v.d !== 'ricce' && ['', 'ztrata', 'ricce', 'priblizne'].includes(pred.get(v.a) ?? '') && !(pred.get(v.a) === 'priblizne' && v.d === 'priblizne')).map((v) => v.a));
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
  const druhPod = (x: number, y: number): Druh | null => {
    if (!stav) return null;
    const klic = `${stav.id}|${Math.round(x)}|${Math.round(y)}`;
    let d = pod.get(klic);
    if (d !== undefined) return d;
    d = null;
    zaklad.x.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = stav.vrstvy.length - 1; i >= 0; i--) {
      const v = stav.vrstvy[i], t = atomy.get(v.a)!;
      if (x < t.ram[0] || x > t.ram[2] || y < t.ram[1] || y > t.ram[3]) continue;
      if (zaklad.x.isPointInPath(t.p, x, y)) { d = v.d; break; }
    }
    pod.set(klic, d);
    return d;
  };
  // rám dílů území (malému území se popisek píše vedle)
  const ramDilu = (dily: string[]) => dily.map((a) => atomy.get(a)!.ram).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
  // díl území, ve kterém bod leží
  const dilPod = (x: number, y: number): string | null => {
    zaklad.x.setTransform(1, 0, 0, 1, 0, 0);
    for (const v of stav?.vrstvy ?? []) {
      const t = atomy.get(v.a)!;
      if (x >= t.ram[0] && x <= t.ram[2] && y >= t.ram[1] && y <= t.ram[3] && zaklad.x.isPointInPath(t.p, x, y)) return v.a;
    }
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
    naKameru: (f: typeof priKamere) => { priKamere = f; },
    naKlid: (f: () => void) => { priKlidu = f; },
    // změna velikosti okna: plátna mají nový rozměr, je potřeba kreslit znovu
    prizpusob: () => { zrusLet(); nastavRozmery(); },
    // rám vlastního území státu (bez ostatních zemí panovníka), body navíc rozšíří výřez
    ramStavu: (s: Stav, navic: [number, number][] = []) => {
      const vlastni = s.vrstvy.filter((v) => v.d !== 'ricce'), r = [Infinity, Infinity, -Infinity, -Infinity];
      for (const v of vlastni.length ? vlastni : s.vrstvy) {
        const i = atomy.get(v.a)!.ram;
        r[0] = Math.min(r[0], i[0]); r[1] = Math.min(r[1], i[1]); r[2] = Math.max(r[2], i[2]); r[3] = Math.max(r[3], i[3]);
      }
      for (const [x, y] of navic) { r[0] = Math.min(r[0], x); r[1] = Math.min(r[1], y); r[2] = Math.max(r[2], x); r[3] = Math.max(r[3], y); }
      return r;
    },
  };
}
export type Mapa = ReturnType<typeof vytvorMapu>;
