// Lehká data o maskotovi: jeho podoby podle úrovně hráče a cesty k obrázkům v public/maskot/.
// Živého maskota (pohyb, reakce, záře) dělá src/lib/maskot.ts, na stránku ho dává src/lib/maskot-misto.ts.
export type Pohled = 'cely' | 'portret';

// Maskot je kreslený český lev se dvěma ocasy a korunou a jmenuje se Václav
export const JMENO = 'Václav';

// Podoby lva a od které úrovně hráče platí. Každá z 12 úrovní má vlastní: v názvu obrázku postava-N.webp, portret-N.webp a hloubka-N.webp je N úroveň.
// Podoby jsou podle Adamovy předlohy (lvíče, batole, školák, … rytíř, král se žezlem), bez přezdívek. Úrovně hráče a jejich názvy jsou v src/lib/hry.ts (uroven).
export const PROMENY: { od: number }[] = Array.from({ length: 12 }, (_, i) => ({ od: i + 1 }));
/** Úroveň hráče, od které má lev poslední podobu. */
export const MAX_UROVEN = PROMENY[PROMENY.length - 1].od;

/** Všechny úrovně pro přehled v profilu. */
export const UROVNE: { u: number }[] = PROMENY.map((p) => ({ u: p.od }));

/** Podoba (číslo v názvu obrázku) pro úroveň hráče. */
export function podoba(uroven: number) {
  const u = Math.round(uroven) || 1;
  let n = 1;
  PROMENY.forEach((p) => { if (u >= p.od) n = p.od; });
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

// Václav jako průvodce v patičce (Base.astro): kostým podle sekce webu. Ve Hrách lev už je, v patičce se tam neopakuje.
// Menší obrázky postava-N-440.webp vyrobí skripty/maskot_obrazky.py --male.
const PRUVODCE: [string[], number | null][] = [
  [['/hry/', '/hra/'], null],
  [['/novinky/', '/videa/', '/serie/'], 6], // desky
  [['/grafy/supermarkety-v-cesku/', '/mapa/', '/svet/', '/hlasovani/'], 4], // vlaječka
  [['/zebricky/', '/grafy/'], 8], // pohár
  [['/historie/'], 10], // listina
];
/** Obrázek Václava do patičky pro adresu bez /en (null = nestojí tam). Úvod a ostatní stránky: mává. */
export function pruvodce(cesta: string) {
  const n = (PRUVODCE.find(([p]) => p.some((x) => cesta.startsWith(x))) ?? [[], 7])[1];
  return n === null ? null : `/maskot/postava-${n}-440.webp`;
}
