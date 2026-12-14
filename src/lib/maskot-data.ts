// Lehká data o maskotovi: jeho podoby podle úrovně hráče a cesty k obrázkům v public/maskot/.
// Živého maskota (pohyb, reakce, záře) dělá src/lib/maskot.ts, na stránku ho dává src/lib/maskot-misto.ts.
import { jeEn } from './jazyk';

export type Pohled = 'cely' | 'portret';

// Maskot je kreslený český lev se dvěma ocasy a korunou a jmenuje se Václav
export const JMENO = 'Václav';

// Podoby lva (obrázky postava-N.webp a portret-N.webp, N = pořadí podoby) a od které úrovně hráče platí.
// Kresby jsou z Adamovy předlohy (skripty/maskot_obrazky.py). Úrovně hráče a jejich názvy jsou v src/lib/hry.ts (uroven).
export const PROMENY: { od: number; cs: string; en: string }[] = [
  { od: 1, cs: 'Lvíče s chrastítkem', en: 'Cub with a rattle' },
  { od: 2, cs: 'V laclácích', en: 'In dungarees' },
  { od: 3, cs: 'S batohem do školy', en: 'Off to school' },
  { od: 4, cs: 'S českou vlajkou', en: 'With the Czech flag' },
  { od: 5, cs: 'S knihami', en: 'With books' },
  { od: 6, cs: 'S motýlkem', en: 'With a bow tie' },
  { od: 7, cs: 'Ve vestě', en: 'In a waistcoat' },
  { od: 8, cs: 'S pohárem', en: 'With the trophy' },
  { od: 10, cs: 'V hermelínu', en: 'In ermine' },
  { od: 12, cs: 'Se žezlem', en: 'With the sceptre' },
];
/** Úroveň hráče, od které má lev poslední podobu. */
export const MAX_UROVEN = PROMENY[PROMENY.length - 1].od;

/** Pořadí podoby (1 až počet podob) pro úroveň hráče. */
export function podoba(uroven: number) {
  const u = Math.round(uroven) || 1;
  let n = 1;
  PROMENY.forEach((p, i) => { if (u >= p.od) n = i + 1; });
  return n;
}
/** Cesta k obrázku lva pro úroveň hráče. */
export const obrazekMaskota = (uroven: number, pohled: Pohled = 'cely') => `/maskot/${pohled === 'portret' ? 'portret' : 'postava'}-${podoba(uroven)}.webp`;
const nazev = (p: { cs: string; en: string }) => (jeEn() ? p.en : p.cs);
/** Název podoby lva na dané úrovni hráče. */
export const promenaUrovne = (uroven: number) => nazev(PROMENY[podoba(uroven) - 1]);
/** Další podoba nad danou úrovní: od které úrovně a jak se jmenuje (null, když už má lev všechno). */
export function dalsiPromena(uroven: number) {
  const p = PROMENY.find((x) => x.od > (Math.round(uroven) || 1));
  return p ? { od: p.od, nazev: nazev(p), obrazek: obrazekMaskota(p.od, 'portret') } : null;
}
/** Dostal lev na této úrovni novou podobu? */
export const novaPodoba = (uroven: number) => PROMENY.some((p) => p.od === Math.round(uroven) && p.od > 1);
