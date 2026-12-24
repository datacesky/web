// Obce Česka seřazené podle počtu obyvatel. Zdroj: public/mapa-ceska/data/obce.json (ČSÚ, k 1. 1. 2026), takže se po
// aktualizaci mapy přepočítá i stránka /zebricky/nejvetsi-mesta/ a položka v Žebříčcích. Běží jen při buildu.
import fs from 'node:fs';
import path from 'node:path';

export type Obec = { n: string; okres: string; ob: number; poradi: number };

let pamet: Obec[] | null = null;
export function vsechnyObce(): Obec[] {
  if (pamet) return pamet;
  const d = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public/mapa-ceska/data/obce.json'), 'utf-8')) as { okresy: string[]; t: { n: string[]; o: number[]; ob: number[] } };
  const o = d.t.n
    .map((n, i) => ({ n, okres: d.okresy[d.t.o[i]], ob: d.t.ob[i], poradi: 0 }))
    .filter((x) => x.ob > 0)
    .sort((a, b) => b.ob - a.ob || a.n.localeCompare(b.n, 'cs'));
  o.forEach((x, i) => (x.poradi = i && o[i - 1].ob === x.ob ? o[i - 1].poradi : i + 1));
  return (pamet = o);
}
// Nad 10 tisíc obyvatel. Všechny takové obce jsou města (ověřeno proti publikaci ČSÚ Města ČR 2026).
export const velkaMesta = () => vsechnyObce().filter((o) => o.ob >= 10000);
