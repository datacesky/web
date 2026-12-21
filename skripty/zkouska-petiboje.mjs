// Zkouška výběru otázek do Pětiboje: projede hru na stovky dní dopředu a zkontroluje pravidla
// (5 různých oblastí, nejvýš jedna o počtu obyvatel, nejvýš jedna o původu výrobku, aspoň jedna obrázková, neopakování).
// Spustit po každé změně src/data/top5-balik.ts nebo src/lib/top5-vyber.ts: node skripty/zkouska-petiboje.mjs [dní]
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const DNI = Number(process.argv[2] ?? 400);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'petiboj-')), cil = path.join(tmp, 'hra.mjs');
await build({
  stdin: { contents: `export * from './src/lib/top5-vyber'; export { postav, pripravData } from './src/lib/top5'; export { BALIK } from './src/data/top5-balik'; export { IC } from './src/lib/top5-ilustrace';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, format: 'esm', platform: 'node', outfile: cil, logLevel: 'error', define: { 'import.meta.env.DEV': 'false' }, loader: { '.json': 'json' },
});
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const H = await import(cil);
H.pripravData(JSON.parse(fs.readFileSync('public/data/hra-top5.json', 'utf8')));

const chyby = [], chyba = (t) => chyby.push(t);
const slozka = 'src/data/petiboj-aktualni';
const aktualni = fs.existsSync(slozka) ? fs.readdirSync(slozka).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(slozka, f), 'utf8'))) : [];
const b = { balik: H.BALIK, aktualni };

// 1) data
const cisla = new Set();
for (const o of [...H.BALIK, ...aktualni.flatMap((v) => v.otazky)]) {
  const kdo = o.n ?? o.id;
  if (o.n && cisla.has(o.n)) chyba(`číslo ${o.n} je dvakrát`); cisla.add(o.n);
  if (new Set([o.ok, ...o.sp]).size !== 5) chyba(`${kdo}: nemá 5 různých možností`);
  if (!o.src || !/^https?:/.test(o.url ?? '')) chyba(`${kdo}: chybí zdroj`);
  if (!H.IC[o.ic]) chyba(`${kdo}: neznámá kresba ${o.ic}`);
  if (o.typ && o.k?.length !== 5) chyba(`${kdo}: chybí obrázky`);
  for (const k of o.typ === 'vlajky' || o.typ === 'vlajka' ? o.k : []) if (!fs.existsSync(`public/vlajky/${k}.svg`)) chyba(`${kdo}: chybí vlajka ${k}`);
  for (const k of o.typ === 'loga' ? o.k : []) if (!fs.existsSync(`public/loga/${k}.png`)) chyba(`${kdo}: chybí logo ${k}`);
}

// 2) dny
const konec = new Date(Date.parse(H.ZACATEK + 'T12:00:00Z') + (DNI - 1) * 864e5).toISOString().slice(0, 10);
const t0 = performance.now(), plan = H.planDoDne(b, konec), ms = performance.now() - t0;
const naposledy = {}, odstupy = [], oblasti = {}, pozice = [0, 0, 0, 0, 0]; let aktDni = 0;
const podleN = Object.fromEntries(H.BALIK.map((o) => ['b' + o.n, o]));
plan.forEach(({ den, klice }, i) => {
  const kola = klice.map((k) => H.postav(k, den, b));
  if (kola.length !== 5 || kola.some((x) => !x)) return chyba(`${den}: nemá 5 otázek (${klice})`);
  const ob = kola.map((Q) => ({ 'Česko · města': 'Česko', 'Hlavní města': 'Svět', Značky: 'Peníze', Firmy: 'Peníze', 'Česko · mapa': 'Obrázky' }[Q.tag] ?? Q.tag)).map((t, j) => (t === 'Kolik?' ? (klice[j] === 'g:lide-stat' ? 'Svět' : 'Česko') : t));
  if (new Set(ob).size !== 5) chyba(`${den}: opakuje se oblast (${ob})`);
  if (!ob.includes('Obrázky')) chyba(`${den}: chybí obrázková otázka`);
  const lide = klice.filter((k) => podleN[k]?.lide || /^g:(lide|mesta|tema:.-obyv)/.test(k)).length + kola.filter((Q, j) => klice[j].startsWith('g:fakt') && /obyvatel/.test(Q.q)).length;
  if (lide > 1) chyba(`${den}: ${lide} otázky o počtu obyvatel`);
  if (klice.filter((k) => podleN[k]?.vyrobek || k.startsWith('g:znacka')).length > 1) chyba(`${den}: víc otázek o původu výrobku`);
  if (klice.some((k) => k.startsWith('a:'))) aktDni++;
  ob.forEach((o) => { oblasti[o] = (oblasti[o] ?? 0) + 1; });
  klice.forEach((k, j) => {
    if (/^b/.test(k)) { if (naposledy[k] != null) odstupy.push([i - naposledy[k], k]); naposledy[k] = i; }
    const Q = kola[j]; pozice[Q.opts.findIndex((x) => x.id === Q.win)]++;
    if (new Set(Q.opts.map((x) => x.id)).size !== 5) chyba(`${den} ${k}: možnosti se opakují`);
  });
});
// stejný den musí vyjít stejně bez ohledu na to, kam se výběr počítá
const pul = plan[Math.floor(DNI / 2)];
if (JSON.stringify(H.planDoDne(b, pul.den).at(-1)) !== JSON.stringify(pul)) chyba('výběr dne se mění podle délky výpočtu');
if (JSON.stringify(H.planDoDne({ ...b, aktualni: [] }, pul.den).at(-1).klice.filter((k) => k[0] === 'b')) !== JSON.stringify(pul.klice.filter((k) => k[0] === 'b'))) chyba('aktuální otázky mění výběr z balíku');

odstupy.sort((x, y) => x[0] - y[0]);
console.log(`${DNI} dní od ${H.ZACATEK}, výpočet ${ms.toFixed(0)} ms`);
console.log('oblasti:', Object.entries(oblasti).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${((v / DNI) * 100).toFixed(0)} %`).join(', '));
console.log(`z balíku se hrálo ${Object.keys(naposledy).length} ze ${H.BALIK.length} otázek, nejkratší odstup stejné otázky ${odstupy[0] ? `${odstupy[0][0]} dní (${odstupy[0][1]})` : '–'}`);
console.log(`dnů s aktuální otázkou: ${aktDni}; pozice správné odpovědi 1–5: ${pozice.join(', ')}`);
console.log(chyby.length ? `CHYBY (${chyby.length}):\n  ${chyby.slice(0, 20).join('\n  ')}` : 'Všechna pravidla sedí.');
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(chyby.length ? 1 : 0);
