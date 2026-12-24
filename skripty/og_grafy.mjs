// Náhledové obrázky pro sdílení (1200 × 630) ke stránkám /grafy/… a /zebricky/…: public/og/graf-<id>.png a anglicky graf-<id>-en.png.
// Data bere ze src/content/grafy/, u supermarketů z public/data/obchody.json. Po změně dat spustit znovu:
//   node skripty/og_grafy.mjs            (všechny)
//   node skripty/og_grafy.mjs nejbohatsi-cesi
// Potřebuje Google Chrome, cestu jde dát do proměnné CHROME.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import yaml from 'js-yaml';
import { MISTRI, KLUBY } from '../src/data/hokej-mistri.ts';
import { velkaMesta } from '../src/lib/mesta.ts';
import { PLAKATY } from '../src/lib/plakaty-mest.ts';
import { kresba } from '../src/lib/tvar-statu.ts';
import { kresbaBankovky, radaBankovek } from '../src/lib/bankovka.ts';

const CHROME = process.env.CHROME ?? ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync);
const cs = (n, d = 0) => n.toLocaleString('cs-CZ', { minimumFractionDigits: d, maximumFractionDigits: d });
const en = (n, d = 0) => n.toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });

// n = nadpis, p = co je v grafu, h = zápis hodnoty, r = kolik řádků, z = zdroj
const GRAFY = {
  'nejbohatsi-cesi': { n: ['Nejbohatší Češi 2026', 'Richest Czechs 2026'], p: ['Majetek v miliardách korun', 'Wealth in billions of Czech crowns'], z: ['Forbes Česko, 2026', 'Forbes Česko, 2026'], cele: true },
  'nejvetsi-ceske-firmy': { n: ['Největší české firmy', 'Largest Czech companies'], p: ['Tržby za rok 2024 v miliardách korun', 'Revenue for 2024 in billions of Czech crowns'], z: ['CZECH TOP 100, tržby za rok 2024', 'CZECH TOP 100, revenue for 2024'], d: 1 },
  'supermarkety-v-cesku': { n: ['Supermarkety v Česku'], p: ['Počet prodejen podle řetězců'], z: ['OpenStreetMap, 2026'], r: 7 },
  'vysokoskolaci-v-evrope': { n: ['Vysokoškoláci v Evropě', 'University graduates in Europe'], p: ['Podíl lidí ve věku 25 až 34 let, rok 2025', 'Share of people aged 25 to 34, 2025'], z: ['Eurostat, 2025', 'Eurostat, 2025'], d: 1, konec: '%', cesko: true },
  'zahranicni-turiste-2025': { n: ['Zahraniční turisté v Česku 2025', 'Foreign tourists in Czechia 2025'], p: ['Hosté v tisících podle země, kde žijí', 'Guests in thousands by country of residence'], z: ['ČSÚ, 2025', 'Czech Statistical Office, 2025'], deleno: 1000 },
};

// Stránky žebříčků: řádky se počítají z dat, soubor je public/og/<id>.png
const tituly = Object.entries(KLUBY).map(([id, k]) => ({ id, ...k, roky: MISTRI.filter((m) => m.klub === id).map((m) => m.rok) })).sort((a, b) => b.roky.length - a.roky.length || b.roky.at(-1) - a.roky.at(-1));
GRAFY['hokejove-tituly'] = { n: ['Hokejové tituly'], p: ['Mistři od roku 1937'], z: ['90.hokej.cz, stav po sezoně 2025/26'], vlajky: tituly.filter((k) => k.roky.length > 2), soubor: 'hokejove-tituly' };

GRAFY['nejvetsi-mesta'] = { n: ['Největší města v Česku'], p: ['Čím větší plakát, tím víc obyvatel'], z: ['ČSÚ, k 1. 1. 2026'], mesta: velkaMesta().slice(0, 6), soubor: 'nejvetsi-mesta' };

// Největší státy: první čtyři podle obyvatel, první tři podle rozlohy a Česko ve stejném měřítku
const svet = JSON.parse(readFileSync('src/data/svet.json', 'utf-8')), tvary = JSON.parse(readFileSync('src/data/staty-tvary.json', 'utf-8'));
const stat = (vrstva) => (a3) => ({ a3, a2: svet.zeme[a3][1], n: svet.zeme[a3][0], v: svet.vrstvy[vrstva][a3][0], tvar: tvary[a3] });
GRAFY['staty-obyvatele'] = { n: ['Největší státy světa'], p: ['Čím větší tvar, tím víc lidí v zemi žije'], z: ['Světová banka, 2025'], staty: ['IND', 'CHN', 'USA', 'IDN', 'CZE'].map(stat('pop')), soubor: 'staty-obyvatele' };
GRAFY['staty-rozloha'] = { n: ['Největší státy podle rozlohy'], p: ['Tvary ve stejném měřítku'], z: ['OSN, Demografická ročenka 2025'], staty: ['RUS', 'CAN', 'USA', 'CZE'].map(stat('area')), soubor: 'staty-rozloha' };

// HDP na obyvatele: pět nejbohatších zemí a Česko. Pořadí jako v src/lib/svet.ts: bez závislých území a jen země s číslem za stejný rok.
const UZEMI = new Set(readFileSync('src/lib/svet.ts', 'utf-8').match(/const UZEMI = new Set\('([^']+)'/)[1].split(' '));
const hdp = Object.entries(svet.vrstvy.hdp).filter(([a3, [, rok]]) => !UZEMI.has(a3) && rok === svet.meta.roky.hdp).map(([a3, [v]]) => ({ a3, a2: svet.zeme[a3][1], n: svet.zeme[a3][0], v })).sort((a, b) => b.v - a.v).map((z, i) => ({ ...z, r: i + 1 }));
GRAFY['hdp-na-obyvatele'] = { n: ['Nejbohatší země světa'], p: [`HDP na obyvatele, rok ${svet.meta.roky.hdp}`], z: [`Světová banka, ${svet.meta.roky.hdp}`], hdp: [...hdp.slice(0, 5), hdp.find((z) => z.a3 === 'CZE')], soubor: 'hdp-na-obyvatele' };

const pismo = (f) => `data:font/woff2;base64,${readFileSync(`node_modules/${f}`).toString('base64')}`;
const FONTY = [
  ['Montserrat', 900, '@fontsource/montserrat/files/montserrat-latin-900-normal.woff2', 'U+0000-00FF'],
  ['Montserrat', 900, '@fontsource/montserrat/files/montserrat-latin-ext-900-normal.woff2', 'U+0100-02BA'],
  ['Archivo', '100 900', '@fontsource-variable/archivo/files/archivo-latin-wght-normal.woff2', 'U+0000-00FF,U+2000-206F'],
  ['Archivo', '100 900', '@fontsource-variable/archivo/files/archivo-latin-ext-wght-normal.woff2', 'U+0100-02BA'],
].map(([n, w, f, u]) => `@font-face{font-family:${n};font-weight:${w};src:url(${pismo(f)}) format('woff2');unicode-range:${u}}`).join('');

const stranka = (nadpis, podnadpis, zdroj, radky) => {
  const max = Math.max(...radky.map((r) => r.v)), vys = radky.length > 5 ? 40 : 52, mez = radky.length > 5 ? 9 : 16;
  return `<!doctype html><meta charset="utf-8"><style>${FONTY}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;padding:52px 60px 40px;background:#F3EFE6;color:#1B2A4A;font-family:Archivo;display:flex;flex-direction:column}
header{display:flex;justify-content:space-between;align-items:flex-start;gap:40px}h1{font:900 56px/1.12 Montserrat;letter-spacing:-.02em}
.logo{font:900 34px/1.2 Montserrat;letter-spacing:-.02em;white-space:nowrap;padding-top:10px}.logo i{font-style:normal;color:#F0882A}
p{margin-top:10px;font-size:27px;font-weight:600;color:#4A5670}ol{list-style:none;padding:0;margin:auto 0;display:grid;gap:${mez}px}
li{display:grid;grid-template-columns:300px 1fr;align-items:center;gap:20px;font-size:27px;font-weight:700;height:${vys}px}
li>span:first-child{white-space:nowrap}.d{display:flex;align-items:center;gap:16px}.d b{display:block;height:${vys - 8}px;border-radius:8px;background:#1B2A4A}
.d strong{font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}li.o .d b{background:#F0882A}footer{font-size:21px;font-weight:600;color:#4A5670;display:flex;justify-content:space-between}
</style><header><div><h1${nadpis.length > 25 ? ' style="font-size:45px"' : ''}>${nadpis}</h1><p>${podnadpis}</p></div><div class="logo">data<i>.cesky</i></div></header>
<ol>${radky.map((r) => `<li class="${r.o ? 'o' : ''}"><span>${r.n}</span><span class="d"><b style="width:${(r.v / max) * 610}px"></b><strong>${r.t}</strong></span></li>`).join('')}</ol>
<footer><span>${zdroj}</span><span>datacesky.cz</span></footer>`;
};

// Hokej: mistrovské vlajky jako na stránce (src/components/HokejVlajky.astro), jeden řádek = jeden titul
const strankaVlajky = (nadpis, podnadpis, zdroj, kluby) => `<!doctype html><meta charset="utf-8"><style>${FONTY}
*{box-sizing:border-box;margin:0}body{position:relative;width:1200px;height:630px;padding:34px 44px;background:#F3EFE6;color:#1B2A4A;font-family:Archivo}
header{display:flex;align-items:baseline;gap:24px}h1{font:900 52px/1.1 Montserrat;letter-spacing:-.02em}header p{flex:1;font-size:27px;font-weight:600;color:#4A5670}
.logo{font:900 34px/1.2 Montserrat;letter-spacing:-.02em}.logo i{font-style:normal;color:#F0882A}
ol{list-style:none;padding:0;margin-top:22px;border-top:7px solid #1B2A4A;display:grid;grid-template-columns:repeat(8,1fr);align-items:start}
li{position:relative;margin:13px 7px 0;padding:14px 6px 34px;text-align:center;color:#F2EDE3;clip-path:polygon(0 0,100% 0,100% calc(100% - 20px),50% 100%,0 calc(100% - 20px))}
.p{position:relative}.p::before,.p::after{content:'';position:absolute;top:0;width:4px;height:14px;background:#1B2A4A}.p::before{left:26%}.p::after{right:26%}
.l{height:92px;display:grid;place-items:center}.l b{display:grid;place-items:center;width:84px;height:84px;border:4px solid #fff;border-radius:50%;background:#20293B;font-size:26px}
strong{display:block;margin:4px 0 6px;font:900 50px/1 Montserrat}li div{font-size:16px;line-height:19px;font-weight:600}
footer{position:absolute;right:52px;bottom:34px;text-align:right;font-size:22px;line-height:1.4;font-weight:600;color:#4A5670}
</style><header><h1>${nadpis}</h1><p>${podnadpis}</p><div class="logo">data<i>.cesky</i></div></header>
<ol>${kluby.map((k) => {
  const logo = `public/loga/hokej/${k.id}.webp`;
  return `<div class="p"><li style="background:${k.barva ?? '#1B2A4A'}"><span class="l">${existsSync(logo) ? `<img height="${Math.min(92, readFileSync(logo).readUIntLE(27, 3) * 0.46)}" src="data:image/webp;base64,${readFileSync(logo).toString('base64')}">` : `<b>${k.zkratka}</b>`}</span><strong>${k.roky.length}</strong>${k.roky.map((x) => `<div>${x}</div>`).join('')}</li></div>`;
}).join('')}</ol><footer>${zdroj}<br>datacesky.cz</footer>`;

// Největší města: plakáty jako na stránce (src/components/MestaPlakaty.astro), plocha = počet obyvatel
const strankaMesta = (nadpis, podnadpis, zdroj, mesta) => {
  const plakat = (m, q) => `<div style="width:${(Math.sqrt(m.ob / 1000) * q).toFixed(1)}px"><svg viewBox="0 0 200 300">${PLAKATY[m.n]}</svg><b>${m.n}</b><i>${cs(m.ob)}</i></div>`;
  return `<!doctype html><meta charset="utf-8"><style>${FONTY}
*{box-sizing:border-box;margin:0}body{position:relative;width:1200px;height:630px;background:#F3EFE6;color:#1B2A4A;font-family:Archivo}
h1{position:absolute;left:421px;top:34px;font:900 48px/1.1 Montserrat;letter-spacing:-.02em}p{position:absolute;left:421px;top:94px;font-size:25px;font-weight:600;color:#4A5670}
main{position:absolute;left:421px;right:40px;bottom:34px;display:flex;align-items:flex-end;justify-content:space-between}.velky{position:absolute;left:40px;top:28px}
svg{display:block;width:100%;border-radius:8px}b{display:block;margin-top:8px;font-size:21px;line-height:1.2;white-space:nowrap}i{font-style:normal;font-size:19px;font-weight:600;color:#4A5670;font-variant-numeric:tabular-nums}
.velky b{font-size:27px}.velky i{font-size:24px;color:#9A520E;font-weight:800}
.logo{position:absolute;right:40px;top:150px;font:900 32px/1.2 Montserrat;letter-spacing:-.02em}.logo u{text-decoration:none;color:#F0882A}footer{position:absolute;right:40px;top:192px;text-align:right;font-size:19px;line-height:1.35;font-weight:600;color:#4A5670}
</style><section class="velky">${plakat(mesta[0], 9.2)}</section><h1>${nadpis}</h1><p>${podnadpis}</p><main>${mesta.slice(1).map((m) => plakat(m, 9.2)).join('')}</main><div class="logo">data<u>.cesky</u></div><footer>${zdroj}</footer>`;
};

// Státy: tvary s vlajkou jako na stránce (src/components/StatyRada.astro), plocha odpovídá hodnotě
const strankaStaty = (nadpis, podnadpis, zdroj, staty) => {
  const pom = staty.map((s) => Math.sqrt(s.v / staty[0].v) / 500), mez = 30;
  const m = Math.min(370 / Math.max(...staty.map((s, i) => pom[i] * s.tvar[1])), (1112 - 60 - mez * (staty.length - 1)) / staty.reduce((a, s, i) => a + pom[i] * s.tvar[0], 0));
  const t = (v) => (v >= 1e9 ? `${cs(v / 1e9, 2)} mld.` : v >= 1e6 ? `${cs(v / 1e6, v < 1e8 ? 1 : 0)} mil.${staty[0].a3 === 'RUS' ? ' km²' : ''}` : `${cs(v)} km²`);
  const li = (s, i) => `<li><svg viewBox="0 0 ${s.tvar[0]} ${s.tvar[1]}" width="${pom[i] * m * s.tvar[0]}">${kresba(s.a3, s.a2, s.tvar, `t${i}`).replace(/\/vlajky\/(\w+)\.svg/g, (_, k) => `data:image/svg+xml;base64,${readFileSync(`public/vlajky/${k}.svg`).toString('base64')}`)}</svg><strong>${s.n}</strong><span>${t(s.v)}</span></li>`;
  return `<!doctype html><meta charset="utf-8"><style>${FONTY}
*{box-sizing:border-box;margin:0}body{position:relative;width:1200px;height:630px;padding:36px 44px;background:#F3EFE6;color:#1B2A4A;font-family:Archivo}
h1{font:900 50px/1.1 Montserrat;letter-spacing:-.02em}body>p{margin-top:6px;font-size:27px;font-weight:600;color:#4A5670}
ol{position:absolute;left:44px;right:0;bottom:66px;list-style:none;padding:0;display:flex;align-items:flex-end;gap:${mez}px}svg{display:block;overflow:visible;margin-bottom:12px}
.obrys{fill:none;stroke:#1B2A4A;stroke-opacity:.5;vector-effect:non-scaling-stroke}strong,span{display:block;white-space:nowrap;line-height:1.25}strong{font-size:27px;font-weight:800}span{font-size:22px;font-weight:600;color:#4A5670}
.logo{position:absolute;right:44px;top:40px;font:900 34px/1.2 Montserrat;letter-spacing:-.02em}.logo u{text-decoration:none;color:#F0882A}footer{position:absolute;left:44px;bottom:22px;font-size:20px;font-weight:600;color:#4A5670}
</style><h1>${nadpis}</h1><p>${podnadpis}</p><ol>${staty.map(li).join('')}</ol><div class="logo">data<u>.cesky</u></div><footer>${zdroj}</footer>`;
};

// HDP: řady bankovek jako na stránce (src/components/Bankovky.astro), jedna = 20 000 dolarů na osobu
const strankaHdp = (nadpis, podnadpis, zdroj, zeme) => `<!doctype html><meta charset="utf-8"><style>${FONTY}
*{box-sizing:border-box;margin:0}body{position:relative;width:1200px;height:630px;padding:36px 44px;background:#F3EFE6;color:#1B2A4A;font-family:Archivo}
h1{font:900 50px/1.1 Montserrat;letter-spacing:-.02em}body>p{margin-top:6px;font-size:27px;font-weight:600;color:#4A5670}
ol{position:absolute;left:44px;right:0;bottom:72px;list-style:none;padding:0;display:grid;gap:12px;--bk-papir:#D3E3DD;--bk-tisk:#146F66}li{display:flex;align-items:center;gap:14px;font-size:27px;font-weight:800}
li>b{width:44px;text-align:right;color:#4A5670;font-size:23px}li>img{width:44px;height:32px;object-fit:cover}li>span{width:190px;white-space:nowrap}li>svg{height:52px;flex:none}li>strong{font:800 24px Montserrat;white-space:nowrap}
li.o{--bk-papir:#F5D9B9;--bk-tisk:#9A520E;color:#9A520E;margin-top:10px}li.o>b{color:#9A520E}
.logo{position:absolute;right:44px;top:40px;font:900 34px/1.2 Montserrat;letter-spacing:-.02em}.logo u{text-decoration:none;color:#F0882A}footer{position:absolute;left:44px;right:44px;bottom:24px;display:flex;justify-content:space-between;font-size:20px;font-weight:600;color:#4A5670}
</style><svg width="0" height="0" style="position:absolute"><symbol id="bankovka" viewBox="0 0 220 100">${kresbaBankovky()}</symbol></svg><h1>${nadpis}</h1><p>${podnadpis}</p>
<ol>${zeme.map((z) => `<li class="${z.a3 === 'CZE' ? 'o' : ''}"><b>${z.r}.</b><img src="data:image/svg+xml;base64,${readFileSync(`public/vlajky/${z.a2}.svg`).toString('base64')}"><span>${z.n}</span>${radaBankovek(z.v).replace(/viewBox="0 0 ([\d.]+) 100"/, (s, w) => `${s} width="${(w * 0.35).toFixed(1)}"`)}<strong>${cs(z.v)} $</strong></li>`).join('')}</ol>
<div class="logo">data<u>.cesky</u></div><footer><span>${zdroj}</span><span>1 bankovka = 20 000 dolarů na osobu za rok</span></footer>`;

// Rodina se píše krátce („Kellnerovi“), hvězdičky k poznámkám na obrázek nepatří
const jmeno = (cele, kratce) => (/rodinou$|family$/.test(cele) ? kratce : cele).replace('*', '');
const slozka = mkdtempSync(join(tmpdir(), 'og-'));
const jen = process.argv[2];
for (const [id, g] of Object.entries(GRAFY)) {
  if (jen && jen !== id) continue;
  const data = g.vlajky || g.mesta || g.staty || g.hdp ? {} : yaml.load(readFileSync(`src/content/grafy/${id}.md`, 'utf-8').split(/^---$/m)[1]);
  const polozky = id === 'supermarkety-v-cesku'
    ? JSON.parse(readFileSync('public/data/obchody.json', 'utf-8')).retezce.map((r) => ({ nazev: r.nazev, hodnota: r.pocet })).sort((a, b) => b.hodnota - a.hodnota)
    : data.polozky ?? [];
  g.n.forEach((nadpis, j) => {
    const f = j ? en : cs, nazvy = j ? (g.cele ? data.en.cele : data.en.polozky) : polozky.map((p) => (g.cele ? p.cele : p.nazev));
    const vse = polozky.map((p, i) => ({ n: jmeno(nazvy?.[i] ?? p.nazev, j ? data.en.polozky?.[i] : p.nazev), v: p.hodnota, t: `${f(p.hodnota / (g.deleno ?? 1), g.d ?? 0)}${g.konec ? `${j ? '' : ' '}${g.konec}` : ''}`, i }));
    let radky = vse.slice(0, g.r ?? 5);
    if (g.cesko) { const c = vse.findIndex((_, i) => polozky[i].kategorie === 'Česko'); radky = [...vse.slice(0, 4), { ...vse[c], n: j ? `${vse[c].n} (24th)` : `${vse[c].n} (24.)`, o: true }]; }
    else if (radky[0]) radky[0].o = true;
    const html = join(slozka, 'og.html'), cil = `public/og/${g.soubor ?? `graf-${id}`}${j ? '-en' : ''}.png`;
    writeFileSync(html, (g.vlajky ? strankaVlajky : g.mesta ? strankaMesta : g.staty ? strankaStaty : g.hdp ? strankaHdp : stranka)(nadpis, g.p[j], `${j ? 'Source' : 'Zdroj'}: ${g.z[j]}`, g.vlajky ?? g.mesta ?? g.staty ?? g.hdp ?? radky));
    execFileSync(CHROME, ['--headless=new', '--no-sandbox', '--hide-scrollbars', '--force-device-scale-factor=1', '--virtual-time-budget=2000', '--window-size=1200,630', `--screenshot=${cil}`, `file://${html}`], { stdio: 'ignore' });
    console.log(cil);
  });
}
