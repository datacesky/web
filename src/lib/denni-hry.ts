// Stav dnešních denních her (pro úvodní stránku): číslo dnešní hry a jestli je dohraná.
// Lehký modul bez dat her. Data první hry musí sedět s EPOCHA v src/data/spojky.ts a src/lib/top5.ts.
import { dnes, cisloVyzvy, vysledekDne } from './vyzva';
import { cisloLetenek, vysledekLetenek } from './letenky-stav';

const SPOJKY_OD = '2026-11-30';
const PETIBOJ_OD = '2026-11-26';
const den = (d: string) => Math.round(Date.parse(d + 'T12:00:00Z') / 864e5);
const cti = (k: string) => { try { return JSON.parse(localStorage.getItem(k) || '{}') ?? {}; } catch { return {}; } };

/** Číslo hádanky Spojek pro daný den */
export const cisloSpojek = (d: string) => den(d) - den(SPOJKY_OD) + 1;

export function dnesniHry() {
  const d = dnes();
  const spojky = den(d) - den(SPOJKY_OD) + 1, petiboj = den(d) - den(PETIBOJ_OD) + 1;
  return {
    letenky: { cislo: cisloLetenek(d), hotovo: !!vysledekLetenek(d) },
    spojky: { cislo: spojky, hotovo: !!cti('hra_spojky_vysledky')[spojky] },
    petiboj: { cislo: petiboj, hotovo: !!cti('hra_top5_dny')[d] },
    vyzva: { cislo: cisloVyzvy(d), hotovo: !!vysledekDne(d) },
  };
}
