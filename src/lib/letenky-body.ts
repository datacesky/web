// Letem světem: cíle letů a bodování. Bez vzhledu, ať jde zkoušet i mimo prohlížeč.
// Každý let má podmínku (které země platí) a cíl (podle čeho se správné země řadí).
// Nejlepší země = 100 bodů, nejhorší správná = 10, ostatní podle toho, kde mezi nimi leží. Špatná země = 0.
// Porovnává se jen s tím, kam se dá z místa hráče opravdu letět, takže žádná část světa nemá výhodu.
import { ZEME, PRAHA } from '../data/letenky-zeme';
import type { LetDne, Cil } from '../data/letenky-zadani';

const D = Math.PI / 180;
export const ZLATA = 2;
export const MAXIMUM = 600; // pět letů po 100 bodech a jeden z nich dvakrát (zlatá letenka)

type Misto = { lon: number; lat: number };
const misto = (a3: string): Misto => ({ lon: ZEME[a3][4], lat: ZEME[a3][5] });
/** Vzdušná čára v km na kouli o poloměru 6 371 km */
export function mezi(a: Misto, b: Misto) {
  const h = Math.sin(((b.lat - a.lat) * D) / 2) ** 2 + Math.cos(a.lat * D) * Math.cos(b.lat * D) * Math.sin(((b.lon - a.lon) * D) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}
export const vzdalenost = (a: string, b: string) => mezi(misto(a), misto(b));
export const cis = (n: number) => Math.round(n).toLocaleString('cs-CZ').replace(/\s/g, '\u00a0');

/** Cíl konkrétního letu: u „uleť X km“ se vzdálenost zvolí podle toho, odkud hráč letí, ať je vždy co trefovat */
export type CilLetu = Cil & { km?: number };
export function pripravCil(l: LetDne, od: string, pouzite: string[]): CilLetu {
  if (l.cil.typ !== 'km') return l.cil;
  const d = platne(l, od, pouzite).map((a) => vzdalenost(od, a)).sort((a, b) => a - b);
  const x = d[Math.round((d.length - 1) * (l.cil.kde ?? 0.5))] ?? 5000;
  return { ...l.cil, km: Math.max(500, Math.round(x / 500) * 500) };
}
export const platne = (l: LetDne, od: string, pouzite: string[]) => l.zadani.zeme.filter((a) => a !== od && !pouzite.includes(a));

/** Čím menší číslo, tím lepší volba */
export function chyba(c: CilLetu, od: string, a3: string) {
  const m = misto(a3);
  switch (c.typ) {
    case 'nejdal': return -vzdalenost(od, a3);
    case 'nejbliz': return vzdalenost(od, a3);
    case 'km': return Math.abs(vzdalenost(od, a3) - c.km!);
    case 'sever': return -m.lat;
    case 'jih': return m.lat;
    case 'rovnik': return Math.abs(m.lat);
    case 'mesto': return mezi(m, c.misto!);
  }
}
export function textCile(c: CilLetu) {
  switch (c.typ) {
    case 'nejdal': return 'Co nejdál odsud';
    case 'nejbliz': return 'Co nejblíž odsud';
    case 'km': return `Přesně ${cis(c.km!)}\u00a0km odsud`;
    case 'sever': return 'Co nejvíc na severu';
    case 'jih': return 'Co nejvíc na jihu';
    case 'rovnik': return 'Co nejblíž rovníku';
    case 'mesto': return `Co nejblíž ${c.misto!.k}`;
  }
}
/** Naměřená hodnota země pro daný cíl, krátce (do seznamu všech možností) */
export function mira(c: CilLetu, od: string, a3: string) {
  const { lat } = misto(a3), km = (x: number) => `${cis(x)}\u00a0km`;
  switch (c.typ) {
    case 'sever': case 'jih': return `${Math.abs(lat).toFixed(1).replace('.', ',')}°\u00a0${lat < 0 ? 'j.' : 's.'}\u00a0š.`;
    case 'rovnik': return km(Math.abs(lat) * 111.19);
    case 'mesto': return km(mezi(misto(a3), c.misto!));
    default: return km(vzdalenost(od, a3));
  }
}

export type Moznost = { a3: string; q: number; body: number };
/** Všechny správné země od nejlepší. q = 0…1, kde mezi nejhorší a nejlepší leží. */
export function moznosti(l: LetDne, c: CilLetu, od: string, pouzite: string[]): Moznost[] {
  const r = platne(l, od, pouzite).map((a3) => ({ a3, v: chyba(c, od, a3) })).sort((a, b) => a.v - b.v);
  const nej = r[0]?.v ?? 0, konec = r.at(-1)?.v ?? 0;
  return r.map(({ a3, v }) => { const q = konec > nej ? (konec - v) / (konec - nej) : 1; return { a3, q, body: v === nej ? 100 : Math.min(99, Math.round(10 + 90 * q)) }; });
}

export type Let = { a3: string; od: string; ok: boolean; zlata: boolean; km: number; body: number; cil: CilLetu; moznosti: Moznost[] };
export function vyhodnot(l: LetDne, a3: string, zlata: boolean, od: string, pouzite: string[]): Let {
  const cil = pripravCil(l, od, pouzite), m = moznosti(l, cil, od, pouzite), v = m.find((x) => x.a3 === a3);
  return { a3, od, ok: !!v, zlata, km: v ? Math.round(vzdalenost(od, a3)) : 0, body: (v?.body ?? 0) * (zlata ? ZLATA : 1), cil, moznosti: m };
}
export const poloha = (lety: Let[]) => lety.filter((l) => l.ok).at(-1)?.a3 ?? PRAHA;
export const pouziteZeme = (lety: Let[]) => lety.filter((l) => l.ok).map((l) => l.a3);
/** Mapa postupu: za body letadlo stoupá, se 600 body doletí na Měsíc */
export const PASMA: [number, string][] = [[0, 'Nad střechami'], [120, 'V oblacích'], [250, 'Nad oblaky'], [400, 'Stratosféra'], [510, 'Vesmír'], [MAXIMUM, 'Měsíc']];
export const pasmo = (body: number) => PASMA.filter(([m]) => body >= m).at(-1)![1];
