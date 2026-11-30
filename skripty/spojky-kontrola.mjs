// Kontrola hádanek hry Spojky (src/data/spojky.ts).
// Spuštění z kořene repozitáře:  node skripty/spojky-kontrola.mjs
// U každé hádanky ověří:
//   - 4 skupiny po 4 slovech, 16 různých slov, všechno verzálkami
//   - chytáky (pasti) jsou slova z jiných skupin téže hádanky
//   - s chytáky má hádanka právě jedno řešení: rozdělit 16 slov do 4 skupin tak, aby každá skupina
//     dostala 4 slova ze svých kandidátů (svoje slova + chytáky), jde jen jedním způsobem
//   - žádná skupina se neopakuje v jiné hádance (stejný název a stejná slova)
//   - každá skupina má ikonu, která je v src/data/spojky-ikony.ts
//   - malinko lehčí dny (lehci: true) nejsou dva za sebou a je jich zhruba třetina (jen upozornění)
// Skončí chybou (kód 1), když něco nesedí.
import { HADANKY, EPOCHA } from '../src/data/spojky.ts';
import { IKONY_SPOJEK } from '../src/data/spojky-ikony.ts';

const chyby = [];
const den = (i) => new Date(Date.parse(EPOCHA + 'T12:00:00Z') + i * 864e5).toISOString().slice(0, 10);
const videne = new Map();

HADANKY.forEach((h, i) => {
  const c = `#${i + 1} (${den(i)})`;
  if (h.skupiny.length !== 4) chyby.push(`${c}: má ${h.skupiny.length} skupin místo 4`);
  const vsechna = h.skupiny.flatMap((s) => s.slova);
  const mnozina = new Set(vsechna);
  if (vsechna.length !== 16 || mnozina.size !== 16) chyby.push(`${c}: slov je ${vsechna.length}, různých ${mnozina.size} (má být 16 a 16)`);
  for (const w of vsechna) if (w !== w.toLocaleUpperCase('cs-CZ') || w.trim() !== w) chyby.push(`${c}: „${w}“ není verzálkami nebo má mezery na kraji`);
  h.skupiny.forEach((s, k) => {
    if (s.slova.length !== 4) chyby.push(`${c}: skupina „${s.nazev}“ má ${s.slova.length} slov`);
    for (const p of s.pasti ?? []) {
      if (s.slova.includes(p)) chyby.push(`${c}: chyták „${p}“ je ve vlastní skupině „${s.nazev}“`);
      else if (!mnozina.has(p)) chyby.push(`${c}: chyták „${p}“ u „${s.nazev}“ na ploše není`);
    }
    if (!s.ikona || !IKONY_SPOJEK[s.ikona]) chyby.push(`${c}: skupina „${s.nazev}“ má ikonu „${s.ikona}“, která v spojky-ikony.ts není (node skripty/spojky-ikony.mjs)`);
    const klic = s.nazev + '|' + [...s.slova].sort().join(',');
    if (videne.has(klic)) chyby.push(`${c}: skupina „${s.nazev}“ už je v hádance ${videne.get(klic)}`);
    videne.set(klic, c);
  });

  // počet řešení: každé slovo přiřadit skupině, která ho má mezi kandidáty, a každá skupina musí mít přesně 4
  const kandidati = h.skupiny.map((s) => new Set([...s.slova, ...(s.pasti ?? [])]));
  const slova = [...mnozina];
  const obsazeno = [0, 0, 0, 0];
  let reseni = 0;
  (function zkus(j) {
    if (reseni > 1) return;
    if (j === slova.length) { if (obsazeno.every((n) => n === 4)) reseni++; return; }
    for (let k = 0; k < 4; k++) {
      if (obsazeno[k] < 4 && kandidati[k].has(slova[j])) { obsazeno[k]++; zkus(j + 1); obsazeno[k]--; }
    }
  })(0);
  if (reseni !== 1) chyby.push(`${c}: řešení ${reseni > 1 ? 'je víc než jedno' : 'není žádné'}`);
});

const nejdal = den(HADANKY.length - 1);
HADANKY.forEach((h, i) => { if (i && h.lehci && HADANKY[i - 1].lehci) console.warn(`Upozornění: #${i} a #${i + 1} jsou obě lehčí.`); });
const podil = HADANKY.filter((h) => h.lehci).length / HADANKY.length;
if (podil < 0.2 || podil > 0.45) console.warn(`Upozornění: lehčích dnů je ${Math.round(podil * 100)} %, cíl je zhruba třetina.`);
if (chyby.length) {
  console.error(chyby.join('\n'));
  console.error(`\n${chyby.length} chyb.`);
  process.exit(1);
}
console.log(`V pořádku: ${HADANKY.length} hádanek, poslední na ${nejdal}.`);
