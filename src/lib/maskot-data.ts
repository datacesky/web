// Lehká data o maskotovi bez three.js: jak lev roste podle úrovně a cesty k předem vyrenderovaným obrázkům.
// Živého maskota kreslí src/lib/maskot.ts (načítá se až když je potřeba, přes src/lib/maskot-misto.ts).
import { jeEn } from './jazyk';

export type Pohled = 'cely' | 'portret';

// Maskot je sedící český lev se dvěma ocasy a jmenuje se Václav
export const JMENO = 'Václav';

// Jak lev roste s úrovní hráče: od lvíčete přes mladého lva až po krále s korunou (vzhled kreslí RUST v src/lib/maskot.ts).
// Úrovně hráče a jejich názvy jsou v src/lib/hry.ts (uroven).
export const PROMENY: { od: number; cs: string; en: string }[] = [
  { od: 1, cs: 'Lvíče', en: 'Cub' },
  { od: 2, cs: 'Odrostlé lvíče', en: 'Older cub' },
  { od: 3, cs: 'První hříva', en: 'First mane' },
  { od: 4, cs: 'Mladý lev', en: 'Young lion' },
  { od: 5, cs: 'Hustší hříva', en: 'Thicker mane' },
  { od: 6, cs: 'Dospívající lev', en: 'Adolescent lion' },
  { od: 7, cs: 'Dospělý lev', en: 'Adult lion' },
  { od: 8, cs: 'Tmavnoucí hříva', en: 'Darkening mane' },
  { od: 9, cs: 'Statný lev', en: 'Mighty lion' },
  { od: 10, cs: 'Vůdce smečky', en: 'Pride leader' },
  { od: 11, cs: 'Plná tmavá hříva', en: 'Full dark mane' },
  { od: 12, cs: 'Král s korunou', en: 'Crowned king' },
];
export const MAX_UROVEN = PROMENY.length;

const omez = (v: number) => Math.min(MAX_UROVEN, Math.max(1, Math.round(v) || 1));
/** Cesta k obrázku maskota v public/maskot/ (vyrábí je stránka /ladeni/maskot/?snimky). */
export const obrazekMaskota = (uroven: number, pohled: Pohled = 'cely') => `/maskot/${pohled === 'portret' ? 'portret' : 'postava'}-${omez(uroven)}.webp`;
/** Název podoby, do které lev na dané úrovni doroste. */
export const promenaUrovne = (uroven: number) => { const v = PROMENY[omez(uroven) - 1]; return jeEn() ? v.en : v.cs; };
