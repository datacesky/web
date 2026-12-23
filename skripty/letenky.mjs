// Hra Letem světem (uvnitř „letenky“): kontrola zadání a plán dnů.
//   node skripty/letenky.mjs            zkontroluje zadání i plán (nic nemění)
//   node skripty/letenky.mjs plan 200   doplní plán na 200 dnů; dny, které už v plánu jsou, se nikdy nezmění
//   node skripty/letenky.mjs plan 200 --znovu   celý plán od začátku (jen před spuštěním hry)
// Zadání jsou v src/data/letenky-zadani.ts, plán v src/data/letenky-plan.ts (jeden řádek = jeden den, pět letů).
import fs from 'node:fs';
import { build } from 'esbuild';

const PLAN = 'src/data/letenky-plan.ts';
const { outputFiles } = await build({
  stdin: { contents: `export * from './src/data/letenky-zadani'; export { ZEME } from './src/data/letenky-zeme'; export * from './src/lib/letenky-body';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, format: 'esm', write: false, logLevel: 'error',
});
const { ZADANI, MESTA, UKAZKA, ZEME, den, moznosti, pripravCil, mezi } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));
const chyby = [];
const zadani = new Map(ZADANI.map((z) => [z.id, z]));

/* ---------- kontrola zadání ---------- */
if (zadani.size !== ZADANI.length) chyby.push('některé id je dvakrát');
for (const z of ZADANI) {
  const u = new Set(z.zeme);
  if (u.size !== z.zeme.length) chyby.push(`${z.id}: země dvakrát`);
  for (const c of z.zeme) if (!ZEME[c]) chyby.push(`${z.id}: neznámá země ${c}`);
  for (const c of Object.keys(z.pozn ?? {})) if (!u.has(c)) chyby.push(`${z.id}: poznámka u země, která do zadání nepatří (${c})`);
  if (z.zeme.length < 5) chyby.push(`${z.id}: jen ${z.zeme.length} zemí, je potřeba aspoň 5`);
  if (z.text.length > 50) chyby.push(`${z.id}: text má ${z.text.length} znaků, nejvýš 50`);
  if (!z.zdroj) chyby.push(`${z.id}: chybí zdroj`);
}

/* ---------- které cíle se k zadání hodí ---------- */
// Cíl, který jen opakuje podmínku, by byl zadarmo (rovníkové země a „co nejblíž rovníku“)
const BEZ = { rovnik: ['rovnik'], 'severneji-nez-praha': ['sever'], 'polarni-kruh': ['sever'], kozoroh: ['jih', 'rovnik'], 'hlavni-mesto-na-jihu': ['rovnik'] };
const ZEME_MESTA = { tokio: 'JPN', peking: 'CHN', singapur: 'SGP', dilli: 'IND', dubaj: 'ARE', kahira: 'EGY', kapske: 'ZAF', nairobi: 'KEN', lagos: 'NGA', istanbul: 'TUR', rim: 'ITA', pariz: 'FRA', reykjavik: 'ISL', newyork: 'USA', losangeles: 'USA', lima: 'PER', havana: 'CUB', rio: 'BRA', buenosaires: 'ARG', sydney: 'AUS', bangkok: 'THA' };
for (const k of Object.keys(MESTA)) if (!ZEME_MESTA[k]) chyby.push(`město ${k} nemá v ZEME_MESTA zemi`);
const bod = (c) => ({ lon: ZEME[c][4], lat: ZEME[c][5] });
function cile(z) {
  const v = ['nejdal', 'nejbliz'], stupne = z.zeme.map((c) => ZEME[c][5]);
  if (z.zeme.length >= 6) v.push('km.3', 'km.5', 'km.7');
  // u cíle, který nezáleží na poloze hráče, musí být rozdíl mezi zeměmi znát a nejlepší jen jedna
  const jasny = (h) => { const s = [...h].sort((a, b) => a - b); return s.at(-1) - s[0] > 700 && s[1] - s[0] > 45; };
  const zakaz = BEZ[z.id] ?? [], km = (f) => stupne.map((x) => f(x) * 111);
  if (!zakaz.includes('sever') && jasny(km((x) => -x))) v.push('sever');
  if (!zakaz.includes('jih') && jasny(km((x) => x))) v.push('jih');
  if (!zakaz.includes('rovnik') && jasny(km(Math.abs)) && Math.min(...stupne) < 25) v.push('rovnik');
  for (const [k, m] of Object.entries(MESTA)) if (!z.zeme.includes(ZEME_MESTA[k]) && jasny(z.zeme.map((c) => mezi(bod(c), m)))) v.push(`mesto.${k}`);
  return v;
}

/* ---------- plán dnů ---------- */
const nacti = () => { try { return [...fs.readFileSync(PLAN, 'utf8').matchAll(/^\s*'([^']+)',$/gm)].map((x) => x[1]); } catch { return []; } };
function mulberry(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const POTRETI = [1, 2, 2, 3, 2]; // obtížnost letů: začíná se lehkým, nejtěžší je čtvrtý

function novyDen(i, plan) {
  const r = mulberry(7919 * (i + 1)); for (let k = 0; k < 5; k++) r();
  const naposled = new Map(), poslCile = new Map();
  plan.forEach((radek, d) => radek.split(' ').forEach((k) => { const [id, c] = k.split(':'); naposled.set(id, d); poslCile.set(id, [...(poslCile.get(id) ?? []), c.split('.')[0] + (c.startsWith('mesto') ? c.split('.')[1] : '')]); }));
  const lety = [], oblasti = new Set(), typy = new Map();
  for (const obt of POTRETI) {
    // čím déle zadání nebylo, tím spíš přijde na řadu
    const kandidati = ZADANI.filter((z) => !oblasti.has(z.oblast) && (z.tezkost === obt || (obt === 2 && z.tezkost === 1 && r() < 0.25)))
      .map((z) => ({ z, stari: i - (naposled.get(z.id) ?? -60 - Math.floor(r() * 40)) })).sort((a, b) => b.stari - a.stari);
    if (!kandidati.length) return null;
    const { z } = kandidati[Math.floor(r() ** 2 * Math.min(6, kandidati.length))];
    // v jednom dni se typ cíle neopakuje, „co nejdál“ je jen občas a u stejného zadání se cíle střídají
    const uz = poslCile.get(z.id) ?? [], jeTyp = (c) => c.split('.')[0], klic = (c) => jeTyp(c) + (c.startsWith('mesto') ? c.split('.')[1] : '');
    const mozne = cile(z).filter((c) => !typy.has(jeTyp(c)) && !uz.slice(-3).includes(klic(c)));
    if (!mozne.length) return null;
    const druhy = [...new Set(mozne.map(jeTyp))].filter((t) => t !== 'nejdal' || r() < 0.5), t = druhy[Math.floor(r() * druhy.length)] ?? 'nejdal', v = mozne.filter((c) => jeTyp(c) === t);
    if (!v.length) return null;
    const c = v[Math.floor(r() * v.length)];
    lety.push(`${z.id}:${c}`); oblasti.add(z.oblast); typy.set(t, 1);
  }
  return lety.join(' ');
}

if (process.argv[2] === 'plan') {
  const cil = Number(process.argv[3]) || 200, plan = process.argv.includes('--znovu') ? [] : nacti();
  const drive = plan.length;
  while (plan.length < cil) {
    let d = null;
    for (let pokus = 0; !d && pokus < 400; pokus++) d = novyDen(plan.length + pokus * 1000, plan);
    if (!d) { chyby.push(`den ${plan.length + 1} se nepodařilo sestavit`); break; }
    plan.push(d);
  }
  fs.writeFileSync(PLAN, `// Plán hry Letem světem: jeden řádek = jeden den, první je den EPOCHA z src/lib/letenky-stav.ts.\n// Vyrábí ho node skripty/letenky.mjs plan 200, dny, které už tu jsou, skript nemění (hráči by dostali jinou hru).\nexport const PLAN = [\n${plan.map((x) => `  '${x}',`).join('\n')}\n];\n`);
  console.log(`Plán má ${plan.length} dnů (nových ${plan.length - drive}).`);
}

/* ---------- kontrola plánu: projede každý den třemi hráči ---------- */
const plan = nacti(), pouziti = new Map(), typy = {}, skore = { nahodny: [], dobry: [] };
[...UKAZKA, ...plan].forEach((radek, i) => {
  const lety = den(radek), jmeno = i < UKAZKA.length ? `ukázka ${i + 1}` : `den ${i - UKAZKA.length + 1}`;
  if (lety.length !== 5) { chyby.push(`${jmeno}: má ${lety.length} platných letů`); return; }
  if (new Set(lety.map((l) => l.zadani.oblast)).size < 5) chyby.push(`${jmeno}: oblast se opakuje`);
  if (i >= UKAZKA.length) radek.split(' ').forEach((k) => { const [id, c] = k.split(':'); pouziti.set(id, (pouziti.get(id) ?? 0) + 1); typy[c.split('.')[0]] = (typy[c.split('.')[0]] ?? 0) + 1; });
  const r = mulberry(i + 1);
  for (const [kdo, podil] of [['nahodny', 1], ['dobry', 0.35], ['dobry', 0.35]]) {
    let od = 'CZE', suma = 0; const pouzite = [], b = [];
    for (const l of lety) {
      const c = pripravCil(l, od, pouzite), m = moznosti(l, c, od, pouzite);
      if (m.length < 3) chyby.push(`${jmeno}: ${l.klic} z ${od} má jen ${m.length} možností`);
      const x = m[Math.floor(r() * Math.max(1, m.length * podil))] ?? m[0];
      b.push(x.body); od = x.a3; pouzite.push(x.a3);
    }
    suma = b.reduce((a, x) => a + x, 0) + Math.max(...b); skore[kdo].push(suma);
  }
});
const prumer = (a) => Math.round(a.reduce((x, y) => x + y, 0) / Math.max(1, a.length));
console.log(`${ZADANI.length} zadání, plán ${plan.length} dnů, nepoužitých zadání ${ZADANI.filter((z) => !pouziti.has(z.id)).length}`);
if (plan.length) console.log('Cíle:', typy, '\nNejčastější zadání:', [...pouziti].sort((a, b) => b[1] - a[1]).slice(0, 4), '\nPrůměr bodů ze 600: náhodný výběr ze správných', prumer(skore.nahodny), ', z lepší třetiny', prumer(skore.dobry));
if (chyby.length) { console.log(`\nChyby (${chyby.length}):`); chyby.slice(0, 40).forEach((x) => console.log(' ', x)); process.exitCode = 1; } else console.log('Bez chyb.');

