// Kraje Česka (SVG mapa ze src/data/kraje.json). Název kraje se čte podle jazyka stránky.
import geoJson from '../data/kraje.json';
import { jeEn } from './jazyk';

// Anglické názvy podle ČSÚ
export const KRAJE_EN: Record<string, string> = {
  praha: 'Prague', stredocesky: 'Central Bohemian Region', jihocesky: 'South Bohemian Region', plzensky: 'Plzeň Region',
  karlovarsky: 'Karlovy Vary Region', ustecky: 'Ústí nad Labem Region', liberecky: 'Liberec Region',
  kralovehradecky: 'Hradec Králové Region', pardubicky: 'Pardubice Region', vysocina: 'Vysočina Region',
  jihomoravsky: 'South Moravian Region', olomoucky: 'Olomouc Region', zlinsky: 'Zlín Region', moravskoslezsky: 'Moravian-Silesian Region',
};

type Kraj = { id: string; nazev: string; d: string };
const CS: Record<string, string> = {};
for (const k of geoJson.kraje as Kraj[]) {
  if (Object.getOwnPropertyDescriptor(k, 'nazev')?.get) break; // už upraveno (modul se načetl podruhé)
  const cs = k.nazev;
  CS[k.id] = cs;
  Object.defineProperty(k, 'nazev', { get: () => (jeEn() ? KRAJE_EN[k.id] ?? cs : cs), enumerable: true, configurable: true });
}
export const geo = geoJson as typeof geoJson & { kraje: Kraj[] };
export const nazevKraje = (id: string) => (jeEn() ? KRAJE_EN[id] : CS[id] ?? geo.kraje.find((k) => k.id === id)?.nazev) ?? id;
