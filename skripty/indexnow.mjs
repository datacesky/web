// Po nasazení nahlásí změněné stránky vyhledávačům přes IndexNow (Seznam, Bing a další, Google ho nepodporuje).
// Spouští ho .github/workflows/deploy.yml. Ručně:  node skripty/indexnow.mjs <starý commit> <nový commit> [--nanecisto]
// Bez commitů vezme změny za poslední hodinu (nasazení po měsíční aktualizaci dat).
// Klíč je veřejný, vyhledávače si ho ověří na https://datacesky.cz/<klíč>.txt (soubor v public/).
import { execFileSync } from 'node:child_process';
import { zdrojeStranky } from './zmeny-stranek.mjs';

const WEB = 'datacesky.cz';
const KLIC = '16793c9ee4f5dfe3e80f2df67bdf9b33';
const nanecisto = process.argv.includes('--nanecisto');
const [od, doCommitu] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const platny = (s) => /^[0-9a-f]{7,40}$/.test(s ?? '') && !/^0+$/.test(s);

const git = (...a) => execFileSync('git', a, { encoding: 'utf-8' }).split('\n').filter(Boolean);
const zmenene = platny(od) && platny(doCommitu)
  ? git('diff', '--name-only', od, doCommitu)
  : [...new Set(git('log', '--since=1 hour ago', '--name-only', '--format='))];

const nactiXml = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return [...(await r.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
};
const mapy = await nactiXml(`https://${WEB}/sitemap-index.xml`);
const adresy = (await Promise.all(mapy.map(nactiXml))).flat();

const patri = (soubor, zdroj) => soubor === zdroj || soubor.startsWith(`${zdroj}/`);
const kNahlaseni = adresy.filter((a) => zdrojeStranky(new URL(a).pathname).some((z) => zmenene.some((s) => patri(s, z))));

if (!kNahlaseni.length) {
  console.log('Obsah žádné stránky se nezměnil, není co hlásit.');
} else {
  console.log(`Změněné stránky (${kNahlaseni.length}):\n${kNahlaseni.join('\n')}`);
  if (!nanecisto) {
    const r = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: WEB, key: KLIC, keyLocation: `https://${WEB}/${KLIC}.txt`, urlList: kNahlaseni }),
    });
    console.log(`IndexNow odpověděl ${r.status}`);
    if (r.status >= 400) process.exitCode = 1;
  }
}
