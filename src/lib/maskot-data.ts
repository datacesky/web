// Lehká data o maskotovi bez three.js: jak se znak lva zdobí podle úrovně a cesty k předem vyrenderovaným obrázkům.
// Živého maskota kreslí src/lib/maskot.ts (načítá se až když je potřeba, přes src/lib/maskot-misto.ts).
import { jeEn } from './jazyk';

export type Pohled = 'cely' | 'portret';

// Maskot je heraldický český lev (dva ocasy, koruna, ve skoku) a jmenuje se Václav
export const JMENO = 'Václav';

// Jak se znak lva zdobí s úrovní hráče: z kamene přes bronz a stříbro až po královský medailon se září
// (vzhled podle úrovně určuje stupen() v src/lib/maskot.ts). Úrovně hráče a jejich názvy jsou v src/lib/hry.ts (uroven).
export const PROMENY: { od: number; cs: string; en: string }[] = [
  { od: 1, cs: 'Kamenný lev', en: 'Stone lion' },
  { od: 2, cs: 'Bronzový lev', en: 'Bronze lion' },
  { od: 3, cs: 'Leštěný bronz', en: 'Polished bronze' },
  { od: 4, cs: 'Stříbrný lev', en: 'Silver lion' },
  { od: 5, cs: 'Zlatá koruna', en: 'Golden crown' },
  { od: 6, cs: 'Zlatá zbroj', en: 'Golden claws' },
  { od: 7, cs: 'Modrý medailon', en: 'Blue medallion' },
  { od: 8, cs: 'Vavřínový věnec', en: 'Laurel wreath' },
  { od: 9, cs: 'Drahokamy v koruně', en: 'Jewelled crown' },
  { od: 10, cs: 'Zlaté paprsky', en: 'Golden rays' },
  { od: 11, cs: 'Perlový lem', en: 'Pearl rim' },
  { od: 12, cs: 'Královská záře', en: 'Royal glow' },
];
export const MAX_UROVEN = PROMENY.length;

const omez = (v: number) => Math.min(MAX_UROVEN, Math.max(1, Math.round(v) || 1));
/** Cesta k obrázku maskota v public/maskot/ (vyrábí je stránka /ladeni/maskot/?snimky). */
export const obrazekMaskota = (uroven: number, pohled: Pohled = 'cely') => `/maskot/${pohled === 'portret' ? 'portret' : 'postava'}-${omez(uroven)}.webp`;
/** Název proměny znaku na dané úrovni. */
export const promenaUrovne = (uroven: number) => { const v = PROMENY[omez(uroven) - 1]; return jeEn() ? v.en : v.cs; };
