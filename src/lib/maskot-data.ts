// Lehká data o maskotovi: jeho podoby podle úrovně hráče a cesty k obrázkům v public/maskot/.
// Živého maskota (pohyb, reakce, záře) dělá src/lib/maskot.ts, na stránku ho dává src/lib/maskot-misto.ts.
export type Pohled = 'cely' | 'portret';

// Maskot je kreslený český lev se dvěma ocasy a korunou a jmenuje se Václav
export const JMENO = 'Václav';

// Podoby lva (obrázky postava-N.webp a portret-N.webp, N = pořadí podoby) a od které úrovně hráče platí.
// Podoby jsou podle Adamovy předlohy (lvíče, batole, školák, … král se žezlem), bez přezdívek. Úrovně hráče a jejich názvy jsou v src/lib/hry.ts (uroven).
export const PROMENY: { od: number }[] = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12].map((od) => ({ od }));
/** Úroveň hráče, od které má lev poslední podobu. */
export const MAX_UROVEN = PROMENY[PROMENY.length - 1].od;

/**
 * Všech 12 úrovní pro přehled v profilu. Obrázky jsou jen pro podoby v PROMENY (úrovně 1–8, 10 a 12), úrovně bez vlastní
 * podoby (9 a 11) proto ukazují předchozí podobu. Až přibudou postava-9 a postava-11, stačí je doplnit do PROMENY.
 */
export const UROVNE: { u: number; nova: boolean }[] = Array.from({ length: MAX_UROVEN }, (_, i) => ({ u: i + 1, nova: PROMENY.some((p) => p.od === i + 1) }));

/** Pořadí podoby (1 až počet podob) pro úroveň hráče. */
export function podoba(uroven: number) {
  const u = Math.round(uroven) || 1;
  let n = 1;
  PROMENY.forEach((p, i) => { if (u >= p.od) n = i + 1; });
  return n;
}
/** Cesta k obrázku lva pro úroveň hráče. */
export const obrazekMaskota = (uroven: number, pohled: Pohled = 'cely') => `/maskot/${pohled === 'portret' ? 'portret' : 'postava'}-${podoba(uroven)}.webp`;
/** Další podoba nad danou úrovní: od které úrovně a její obrázek (null, když už má lev všechno). */
export function dalsiPromena(uroven: number) {
  const p = PROMENY.find((x) => x.od > (Math.round(uroven) || 1));
  return p ? { od: p.od, obrazek: obrazekMaskota(p.od, 'portret') } : null;
}
/** Dostal lev na této úrovni novou podobu? */
export const novaPodoba = (uroven: number) => PROMENY.some((p) => p.od === Math.round(uroven) && p.od > 1);
