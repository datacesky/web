// Okénko se zajímavostmi na úvodní stránce (místo počítadla „Česko právě teď“).
// Střídá se v něm víc druhů obsahu:
// - čerstvé rychlé informace ČSÚ (RSS, stahuje se při sestavení webu, web se sestavuje každý den ráno),
// - kurz eura a dolaru podle ČNB (denní kurz, také při sestavení),
// - ověřené zajímavosti o Česku s uvedeným zdrojem,
// - kulatá výročí z Historického okénka (před 100, 500… lety).
// Když portál při sestavení neodpoví, jeho položky se prostě vynechají, web se sestaví dál.
import { CESKO_TED } from '../data/cesko-ted';
import { UDALOSTI } from '../data/historie-cas';

export type Zajimavost = {
  druh: 'csu' | 'cnb' | 'fakt' | 'vyroci' | 'lide';
  stitek: string; // malý nadpis nad textem (zdroj nebo kategorie)
  velke?: string; // výrazné číslo
  text: string;
  zdroj: string;
  odkaz?: string;
  datum?: string;
};

const CEKANI = 8000;
const nf = new Intl.NumberFormat('cs-CZ');
const cislo = (n: number) => nf.format(n).replace(/\s/g, ' ');

async function stahni(url: string): Promise<string | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(CEKANI), headers: { 'user-agent': 'datacesky.cz (sestaveni webu)' } });
    return r.ok ? await r.text() : null;
  } catch {
    return null;
  }
}

const odXml = (s: string) => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();

// Rychlé informace ČSÚ: „10. 12. 2026 Indexy spotřebitelských cen - inflace - listopad 2026“ + jednovětá zpráva
async function csu(en: boolean): Promise<Zajimavost[]> {
  const xml = await stahni(`https://csu.gov.cz/rss/produkty?kodVlastnostiVystupu=RI&jazyk=${en ? 'EN' : 'CS'}`);
  if (!xml) return [];
  const polozky = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 8).map((m) => {
    const tag = (t: string) => odXml(m[1].match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`))?.[1] ?? '');
    const titul = tag('title');
    const datum = titul.match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/);
    const tema = titul.replace(/^\d{1,2}\.\s*\d{1,2}\.\s*\d{4}\s*/, '').replace(/\s+-\s+/g, ' · ');
    return { titul, tema, text: tag('description'), odkaz: tag('link'), datum: datum ? `${Number(datum[1])}. ${Number(datum[2])}. ${datum[3]}` : '' };
  });
  // jedna zpráva na téma (předběžný odhad inflace i inflace samotná: stačí novější)
  const videno = new Set<string>();
  return polozky.filter((p) => p.text && p.odkaz.startsWith('https://csu.gov.cz/')).filter((p) => {
    const klic = p.tema.replace(/^Předběžný odhad\s+|^Preliminary estimate of\s+/i, '').split(' · ')[0].toLowerCase();
    if (videno.has(klic)) return false;
    videno.add(klic);
    return true;
  }).slice(0, 5).map((p) => ({
    druh: 'csu' as const, stitek: en ? `Fresh from the Czech Statistical Office · ${p.datum}` : `Čerstvě z ČSÚ · ${p.datum}`,
    text: p.text.replace(/\s+/g, ' ').replace(/\.$/, '') + '.', zdroj: p.tema, odkaz: p.odkaz, datum: p.datum,
  }));
}

// Denní kurz ČNB (textový formát: „15.12.2026 #241“, hlavička, pak „země|měna|množství|kód|kurz“)
async function cnb(en: boolean): Promise<Zajimavost[]> {
  const txt = await stahni('https://www.cnb.cz/cs/financni-trhy/devizovy-trh/kurzy-devizoveho-trhu/kurzy-devizoveho-trhu/denni_kurz.txt');
  if (!txt) return [];
  const radky = txt.trim().split('\n');
  const datum = radky[0]?.match(/^(\d{2})\.(\d{2})\.(\d{4})/);
  const kurz = (kod: string) => {
    const r = radky.find((x) => x.split('|')[3] === kod)?.split('|');
    if (!r) return null;
    const v = Number(r[4].replace(',', '.')) / Number(r[2]);
    return Number.isFinite(v) && v > 0 ? v : null;
  };
  const eur = kurz('EUR'), usd = kurz('USD');
  if (!datum || !eur) return [];
  const d = `${Number(datum[1])}. ${Number(datum[2])}. ${datum[3]}`;
  const f = (v: number) => v.toLocaleString(en ? 'en-GB' : 'cs-CZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return [{
    druh: 'cnb', stitek: en ? `Exchange rate · ${d}` : `Kurz koruny · ${d}`, velke: `${f(eur)} Kč`,
    text: en ? `One euro costs ${f(eur)} crowns${usd ? `, one US dollar ${f(usd)}` : ''}.` : `Tolik stojí jedno euro${usd ? `, dolar ${f(usd)} Kč` : ''}.`,
    zdroj: en ? 'Czech National Bank, daily exchange rate' : 'ČNB, denní kurz devizového trhu', odkaz: 'https://www.cnb.cz/cs/financni-trhy/devizovy-trh/kurzy-devizoveho-trhu/kurzy-devizoveho-trhu/', datum: d,
  }];
}

// Ověřené zajímavosti (stálé údaje) se zdrojem
const FAKTA: { cs: [string, string]; en: [string, string]; zdroj: [string, string]; odkaz: string }[] = [
  { cs: ['1 603 m', 'Sněžka je nejvyšší hora Česka.'], en: ['1,603 m', 'Sněžka is the highest mountain in Czechia.'], zdroj: ['ČÚZK, Geoportál', 'Czech Office for Surveying and Cadastre'], odkaz: 'https://geoportal.cuzk.cz/' },
  { cs: ['115 m', 'Nejníže leží Česko u Hřenska, kde z něj odtéká Labe.'], en: ['115 m', 'The lowest point of Czechia is near Hřensko, where the Elbe leaves the country.'], zdroj: ['ČÚZK, Geoportál', 'Czech Office for Surveying and Cadastre'], odkaz: 'https://geoportal.cuzk.cz/' },
  { cs: ['430 km', 'Vltava je nejdelší řeka, která teče jen po českém území.'], en: ['430 km', 'The Vltava is the longest river flowing only through Czechia.'], zdroj: ['ČHMÚ, Vodohospodářská mapa', 'Czech Hydrometeorological Institute'], odkaz: 'https://www.chmi.cz/' },
  { cs: ['40,4 °C', 'Nejvyšší teplota v historii Česka. Naměřili ji v Dobřichovicích 20. srpna 2012.'], en: ['40.4 °C', 'The highest temperature ever recorded in Czechia, in Dobřichovice on 20 August 2012.'], zdroj: ['ČHMÚ, rekordy', 'Czech Hydrometeorological Institute'], odkaz: 'https://www.chmi.cz/' },
  { cs: ['−42,2 °C', 'Nejnižší teplota v historii Česka. Litvínovice u Českých Budějovic, 11. února 1929.'], en: ['−42.2 °C', 'The lowest temperature ever recorded in Czechia, Litvínovice, 11 February 1929.'], zdroj: ['ČHMÚ, rekordy', 'Czech Hydrometeorological Institute'], odkaz: 'https://www.chmi.cz/' },
  { cs: ['78 871 km²', 'Rozloha Česka. Je 14. největší zemí Evropské unie.'], en: ['78,871 km²', 'The area of Czechia, the 14th largest country in the European Union.'], zdroj: ['ČSÚ', 'Czech Statistical Office'], odkaz: 'https://csu.gov.cz/' },
  { cs: ['1 065 m', 'Kvilda na Šumavě je nejvýše položená obec v Česku.'], en: ['1,065 m', 'Kvilda in the Šumava mountains is the highest-lying municipality in Czechia.'], zdroj: ['ČSÚ, Malý lexikon obcí', 'Czech Statistical Office'], odkaz: 'https://csu.gov.cz/' },
  { cs: ['Číhošť', 'Vesnice u Ledče nad Sázavou leží v geografickém středu Česka.'], en: ['Číhošť', 'This village near Ledeč nad Sázavou lies at the geographical centre of Czechia.'], zdroj: ['ČÚZK', 'Czech Office for Surveying and Cadastre'], odkaz: 'https://www.cuzk.cz/' },
];

export async function nactiZajimavosti(en: boolean, rok = new Date().getFullYear()): Promise<Zajimavost[]> {
  const [zCsu, zCnb] = await Promise.all([csu(en), cnb(en)]);
  const D = CESKO_TED;
  const dny = D.obdobi.dni;
  const lide: Zajimavost[] = [
    {
      druh: 'lide', stitek: en ? 'People' : 'Obyvatelé', velke: cislo(D.stav),
      text: en ? `people lived in Czechia at the end of June 2026 (preliminary).` : `obyvatel mělo Česko na konci června 2026 (předběžně).`,
      zdroj: en ? D.zdrojEn : D.zdroj, odkaz: D.url,
    },
    {
      druh: 'lide', stitek: en ? 'Births' : 'Narození', velke: cislo(Math.round(D.obdobi.narozeni / dny)),
      text: en ? 'babies were born in Czechia on an average day in the first half of 2026.' : 'dětí se v Česku v 1. pololetí 2026 průměrně narodilo za den.',
      zdroj: en ? D.zdrojEn : D.zdroj, odkaz: D.url,
    },
  ];
  const fakta: Zajimavost[] = FAKTA.map((f) => ({
    druh: 'fakt', stitek: en ? 'Did you know?' : 'Věděli jste?', velke: en ? f.en[0] : f.cs[0],
    text: en ? f.en[1] : f.cs[1], zdroj: en ? f.zdroj[1] : f.zdroj[0], odkaz: f.odkaz,
  }));
  // Kulatá výročí: události z Historického okénka před 50, 100, 150… lety (jen česky, Historie je jen česky)
  const vyroci: Zajimavost[] = en ? [] : UDALOSTI
    .filter((u) => rok - u.od >= 50 && (rok - u.od) % 50 === 0)
    .sort((a, b) => a.od - b.od)
    .slice(0, 4)
    .map((u) => ({
      druh: 'vyroci', stitek: `Před ${rok - u.od} lety · ${u.od}`, text: `${u.nazev}. ${u.text}`,
      zdroj: 'Historické okénko', odkaz: `/historie/#rok=${u.od}`,
    }));
  return [...zCsu, ...zCnb, ...lide, ...vyroci, ...fakta];
}
