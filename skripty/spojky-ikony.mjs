// Vygeneruje src/data/spojky-ikony.ts: jen ty ikony Tabler (outline), které hádanky Spojek používají (pole ikona).
// Spuštění z kořene repozitáře (balíček ikon se jen dočasně stáhne, do package.json se nezapíše):
//   npm i --no-save @tabler/icons@3 && node skripty/spojky-ikony.mjs
// Nebo s cestou ke složce s SVG:  node skripty/spojky-ikony.mjs /cesta/k/@tabler/icons/icons/outline
import fs from 'node:fs';
import { HADANKY } from '../src/data/spojky.ts';

const slozka = process.argv[2] ?? 'node_modules/@tabler/icons/icons/outline';
const jmena = [...new Set(HADANKY.flatMap((h) => h.skupiny.map((s) => s.ikona)))].sort();
const radky = [];
for (const j of jmena) {
  const soubor = `${slozka}/${j}.svg`;
  if (!fs.existsSync(soubor)) { console.error(`Ikona „${j}“ v ${slozka} není.`); process.exit(1); }
  const svg = fs.readFileSync(soubor, 'utf8');
  const vnitrek = [...svg.matchAll(/<(path|circle|rect|line|polyline|polygon|ellipse)\b[^>]*\/>/g)]
    .map((m) => m[0].replace(/\s+/g, ' ').replace(' />', '/>'))
    .filter((t) => !t.includes('stroke="none"'))
    .join('');
  radky.push(`  '${j}': '${vnitrek}',`);
}
fs.writeFileSync('src/data/spojky-ikony.ts', `// Vygenerováno skriptem skripty/spojky-ikony.mjs z ikon Tabler (MIT, tabler.io/icons). Ručně neupravovat.
// Vnitřek SVG s viewBox 0 0 24 24, kreslí se tahem (stroke) barvou textu.
export const IKONY_SPOJEK: Record<string, string> = {
${radky.join('\n')}
};
`);
console.log(`Hotovo: ${jmena.length} ikon.`);
