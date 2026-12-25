// Stav hry Letem světem v prohlížeči: název a adresa, číslo dnešní hry, výsledky, rozehraná hra a série.
// Zvlášť od src/lib/letenky.ts, aby rozcestník her (/hry/) nenačítal celou hru s glóbem.
// Uvnitř se hra jmenuje „letenky“ (skóre hráčů, klíče v prohlížeči, ikona). Tohle id se po spuštění už nemění,
// název a adresa jsou jen tady, v src/data/hry.ts a v názvu souboru stránky v src/pages/hry/.
import { dnes } from './vyzva';

export const NAZEV = 'Letem světem';
export const CESTA = '/hry/letem-svetem/';
export const EPOCHA = '2026-12-23'; // den hry č. 1
export const DO_SKORE = 12; // do celkového skóre webu jde body / 12, tedy nejvýš 50 za den jako u Spojek a Kde a kdy?

export const K_DNY = 'hra_letenky_dny';
export const K_ROZEHRANA = 'hra_letenky_rozehrana';
export const K_CELA = 'hra_letenky_cela';

/** Let v paměti: kód země a jestli na něj hráč dal zlatou letenku */
export type UlozenyLet = [string, 0 | 1];
/** Výsledek dne: b = body ve hře, z = kolik šlo do skóre webu, l = lety, p = zadání a cíle, které hráč opravdu hrál */
export type VysledekLetenek = { b: number; z: number; l: UlozenyLet[]; p: string[] };
export type RozehraneLetenky = { den: string; l: UlozenyLet[]; p: string[] };

const cti = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v == null ? d : (JSON.parse(v) ?? d); } catch { return d; } };
export const pis = (k: string, v: unknown) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* soukromý režim */ } };
export { cti };

const denCislo = (d: string) => Math.round(Date.parse(d + 'T12:00:00Z') / 864e5);
export const cisloLetenek = (d: string = dnes()) => Math.max(1, denCislo(d) - denCislo(EPOCHA) + 1);

export const vysledkyLetenek = () => cti<Record<string, VysledekLetenek>>(K_DNY, {});
export const vysledekLetenek = (den: string) => vysledkyLetenek()[den] ?? null;
export const rozehraneLetenky = (den: string) => { const r = cti<RozehraneLetenky | null>(K_ROZEHRANA, null); return r && r.den === den && r.l?.length ? r : null; };

/** Kolik dní v řadě (do dneška nebo včera) hráč hru dohrál */
export function serieLetenek() {
  const r = vysledkyLetenek(), den = (n: number) => new Date((n - 0.5) * 864e5).toISOString().slice(0, 10);
  let k = denCislo(dnes()), n = 0;
  if (!r[den(k)]) k--;
  while (r[den(k)]) { n++; k--; }
  return n;
}
