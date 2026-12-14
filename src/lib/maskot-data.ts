// Lehká data o maskotovi bez three.js: výbava podle úrovně a cesty k předem vyrenderovaným obrázkům.
// Živého maskota kreslí src/lib/maskot.ts (načítá se až když je potřeba, přes src/lib/maskot-misto.ts).
import { jeEn } from './jazyk';

export type Pohled = 'cely' | 'portret';

// Maskot je český lev se dvěma ocasy a jmenuje se Václav
export const JMENO = 'Václav';

// Od které úrovně má maskot kterou věc. Úrovně a jejich názvy jsou v src/lib/hry.ts (uroven).
export const VYBAVA: { od: number; cs: string; en: string }[] = [
  { od: 1, cs: 'Kšiltovka a mikina', en: 'Cap and hoodie' },
  { od: 2, cs: 'Batoh', en: 'Backpack' },
  { od: 3, cs: 'Pletená šála', en: 'Knitted scarf' },
  { od: 4, cs: 'Dalekohled', en: 'Binoculars' },
  { od: 5, cs: 'Cestovatelský klobouk', en: 'Explorer hat' },
  { od: 6, cs: 'Mapa', en: 'Map' },
  { od: 7, cs: 'Glóbus', en: 'Globe' },
  { od: 8, cs: 'Cestovní pas', en: 'Passport' },
  { od: 9, cs: 'Medaile', en: 'Medal' },
  { od: 10, cs: 'Odznáčky ze světa', en: 'Pins from around the world' },
  { od: 11, cs: 'Zlatý glóbus', en: 'Golden globe' },
  { od: 12, cs: 'Zlatá koruna a záře', en: 'Golden crown and glow' },
];
export const MAX_UROVEN = VYBAVA.length;

const omez = (v: number) => Math.min(MAX_UROVEN, Math.max(1, Math.round(v) || 1));
/** Cesta k obrázku maskota v public/maskot/ (vyrábí je stránka /ladeni/maskot/?snimky). */
export const obrazekMaskota = (uroven: number, pohled: Pohled = 'cely') => `/maskot/${pohled === 'portret' ? 'portret' : 'postava'}-${omez(uroven)}.webp`;
/** Název věci, kterou maskot dostane na dané úrovni. */
export const vecUrovne = (uroven: number) => { const v = VYBAVA[omez(uroven) - 1]; return jeEn() ? v.en : v.cs; };
