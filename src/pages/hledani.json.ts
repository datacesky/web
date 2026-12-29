// Rejstřík pro hledání napříč webem (okno „Hledat“ v hlavičce, zkratka ⌘K / Ctrl+K).
// Stáhne se až ve chvíli, kdy někdo hledání otevře, takže stránky nijak nezatěžuje.
// Řádek: [druh, název, popisek, odkaz, vlajka nebo ikona, další slova pro hledání]
import { getCollection } from 'astro:content';
import { ZEME, SVET_VRSTVY } from '../lib/svet';
import { vrstvy } from '../data/vrstvy';
import { nactiVidea, rady } from '../lib/dily';
import { posledniNovinky } from '../lib/novinky';
import { hlasovaniZapnute } from '../data/hlasovani';
import { epizody, odkazDilu } from '../data/epizody';
import { t, jeEn, odkaz } from '../lib/jazyk';
import { geo as krajeData } from '../lib/kraje';
import { TEMA_EN } from '../lib/grafy';
import mestaData from '../data/mesta.json';
import { STAVY, VLADCI, OSOBY, UDALOSTI } from '../data/historie-cas';
import { roky } from '../lib/historie';
import { NAZEV, CESTA } from '../lib/letenky-stav';
import { vsechnyZebricky } from '../lib/zebricky';
import { hdpZemi } from '../lib/hdp';

type Radek = [string, string, string, string, string?, string?];

// Jiná jména, pod kterými lidé země hledají (v anglickém rejstříku navíc český název)
const PREZDIVKY: Record<string, string> = {
  USA: 'Spojené státy Amerika americké US',
  GBR: 'Anglie Británie UK Spojené království Skotsko',
  ARE: 'Emiráty SAE Dubaj',
  NLD: 'Holandsko',
  KOR: 'Korea',
  DEU: 'Německo Deutschland',
  CHE: 'Švýcarsko',
  COD: 'Kongo Kinshasa',
  CIV: 'Côte d’Ivoire',
  MMR: 'Barma',
  SWZ: 'Svazijsko',
  TUR: 'Turecko Türkiye',
};

// Žebříčky, které mají detail na stránce Žebříčky (ostatní ukáže glóbus)
const NA_ZEBRICKACH = new Set(['stesti', 'hdp', 'doziti', 'bm', 'korupce', 'tisk', 'akad', 'gini', 'pop', 'area']);
// Žebříčky, které už v rejstříku jsou jinak: vlastní stránka, graf nebo světová vrstva
const UZ_JSOU = new Set(['nejbohatsi-cesi', 'nejvetsi-firmy', 'mesta', 'zahranicni-turiste', 'vysokoskolaci', 'supermarkety', 'hokej', 'stesti', 'hdp', 'doziti', 'big-mac', 'korupce', 'svoboda-tisku', 'akademicka-svoboda', 'rovnost-prijmu', 'pocet-obyvatel', 'rozloha']);
// Slova, kterými se lidé na totéž ptají jinak, než jak se to na webu jmenuje
const JINAK: Record<string, string> = {
  'pohonne-hmoty': 'benzin nafta cena benzinu tankování palivo litr', 'inflace': 'zdražování ceny růst cen', 'nezamestnanost': 'práce úřad práce',
  'mzda': 'plat výplata kolik se vydělává', 'elektrina-eu': 'energie proud kwh', 'bydleni-eu': 'byty nemovitosti domy', 'dluh-eu': 'státní dluh zadlužení',
  'supermarkety-v-cesku': 'kolik prodejen počet obchodů otevírací doba nejbližší obchod', 'nejbohatsi-cesi': 'miliardáři majetek nejbohatší lidé forbes', 'nejvetsi-ceske-firmy': 'obrat tržby podniky společnosti',
  'zahranicni-turiste-2025': 'cestovní ruch návštěvnost hosté ubytování', 'vysokoskolaci-v-evrope': 'vzdělání vysoká škola univerzita titul',
  'prace': 'nejvíc pracovních míst zaměstnanci města práce', 'pohadky': 'štědrý večer vánoce televize nejsledovanější', 'hudba': 'spotify písničky zpěváci nejposlouchanější', 'autobusy': 'flixbus z prahy do evropy cesta autobusem',
  'hracky': 'vývoz lego výroba hraček', 'jaderne-hlavice': 'atomové bomby zbraně', 'ostrovy': 'největší ostrov grónsko', 'reky': 'nejdelší řeka evropy dunaj volha',
};

// Anglický rejstřík (/en/hledani.json) vznikne ze stejného kódu: texty přes t(), odkazy přes odkaz().
export async function GET() {
  const radky: Radek[] = [];
  const en = jeEn();
  const o = (url: string) => odkaz(url);

  // Stránky a nejdůležitější místa webu
  radky.push(
    ['stranka', t('Novinky z dat', 'Data news (in Czech)'), t('Nová čísla z Česka, Evropy a světa', 'New figures from Czechia, Europe and the world'), '/novinky/', 'blesk'],
    ['stranka', t('Žebříčky', 'Rankings'), t('Kde je Česko ve světě a žebříčky z Česka', 'Where Czechia ranks in the world and rankings from Czechia'), o('/zebricky/'), 'graf'],
    ['stranka', t('Mapa Česka', 'Map of Czechia'), t('Obce, řeky, vlaky, hrady, mzdy i ceny bytů', 'Regions, cities, change over time'), o('/mapa/'), 'mapa', t('mapa česka obce okresy kraje příroda doprava památky služby', 'map regions cities')],
    ...(en ? [] : [['stranka', 'Kraje a města v čase', 'Mapa krajů s vývojem, vlaky za 24 hodin a Česko ve 3D', '/mapa/kraje/', 'mapa'] as Radek]),
    ['stranka', t('Svět', 'World'), t('Glóbus a srovnání s Českem', 'Globe and comparison with Czechia'), o('/svet/'), 'svet'],
    ['stranka', t('Hry', 'Games'), t('Hry s daty, celkové skóre a síň slávy', 'Data games, total score and hall of fame'), o('/hry/'), 'kostka', t('hra hry skóre úroveň síň slávy zábava', 'game games score level hall of fame fun')],
    ['stranka', NAZEV, t('Denní hra: pět letů kolem světa, první z Prahy', 'Daily game in Czech: five flights around the world, starting in Prague'), CESTA, 'kostka', t('letem světem letenky denní hra glóbus státy zeměpis let letadlo cestování měsíc', 'daily game globe countries geography flight plane travel')],
    ['stranka', 'Pětiboj', t('Denní hra: 5 otázek, vždy 1 z 5 možností, razítka do Datového pasu', 'Daily game in Czech: 5 questions, pick 1 of 5, stamps for your Data passport'), '/hry/petiboj/', 'kostka', t('pětiboj petiboj top 5 dne denní hra kvíz otázky obrysy států hlavní města značky firmy kraje razítka pas', 'top 5 daily game quiz questions country shapes capitals brands companies regions stamps passport')],
    ['stranka', 'Spojky', t('Denní slovní hádanka: 16 slov, 4 skupiny po čtyřech', 'Daily word puzzle in Czech: 16 words, 4 groups of four'), '/hry/spojky/', 'kostka', t('spojky connections slovní hra hádanka skupiny slova chytáky denní hra nyt', 'connections word game puzzle groups daily nyt')],
    ['stranka', 'Kde a kdy?', t('Poznej místo a rok staré fotky, nové fotky v pondělí a ve čtvrtek', 'Game in Czech: guess the place and year of an old photo'), '/hry/kde-a-kdy/', 'kostka', t('kde a kdy hra staré fotky historické fotografie rok místo mapa hádání', 'where and when old photos guess place year')],
    ['stranka', t('Vlajky světa', 'World Flags'), t('Kostka, kartičky a bleskovka se 197 státy', 'Dice, cards and a blitz round with 197 countries'), o('/hry/vlajky-sveta/'), 'kostka', t('hra vlajky kvíz státy hlavní města měny jazyky sousedé', 'game flags quiz countries capitals currencies languages neighbours')],
    ['stranka', t('Denní výzva', 'Daily challenge'), t('Každý den 10 států na slepé mapě světa, pro všechny stejných', '10 countries on a blank world map every day, the same for everyone'), o('/hry/vlajky-sveta/#vyzva'), 'kostka', t('denní výzva slepá mapa dnešní státy sdílet výsledek wordle', 'daily challenge blank map today countries share result wordle')],
    ['stranka', t('Slepá mapa', 'Blank map'), t('Najdi státy na mapě bez popisků, kontinent po kontinentu', 'Find countries on a map without labels, continent by continent'), o('/hry/vlajky-sveta/#slepa-mapa'), 'kostka', t('slepá mapa zeměpis státy světa kde leží poloha evropa afrika asie procvičení', 'blank map geography countries where location europe africa asia practice')],
    ...(en ? [] : [['stranka', 'Videa', 'Všechna videa a série', '/videa/', 'serie', 'serie dily reely instagram tiktok'] as Radek]),
    ...(en ? [] : [['stranka', 'Historické okénko', 'Česko na mapě rok po roku od Sámovy říše po dnešek', '/historie/', 'kniha', 'historie dějiny mapa v čase území panovníci králové prezidenti rody osobnosti války mor'] as Radek]),
    ['stranka', t('Metodika a zdroje', 'Methodology and sources'), t('Odkud jsou data a jak s nimi pracujeme', 'Where the data come from and how we work with them'), o('/metodika/'), 'kniha', t('opravy chyby licence cc by', 'corrections errors licence cc by')],
    ['stranka', t('Soukromí a cookies', 'Privacy and cookies'), t('Co web ukládá', 'What the site stores'), o('/metodika/#soukromi'), 'stit', 'gdpr'],
    ['mapa', t('Vlaky za 24 hodin', 'Trains in 24 hours'), t('Mapa Česka · všech 9 143 vlaků jednoho dne', 'Map of Czechia · all 9,143 trains of one day'), o('/mapa/kraje/#v=vlaky'), 'vlak', t('železnice jízdní řád doprava', 'railway timetable transport')],
    ['mapa', t('Česko ve 3D', 'Czechia in 3D'), t('Mapa Česka · 6 254 obcí jako sloupce', 'Map of Czechia · 6,254 municipalities as columns'), o('/mapa/kraje/#cesko-3d'), 'kostka', t('obce 3d model', 'municipalities towns 3d model')],
    ['mapa', t('Kam letí čeští čápi', 'Where Czech storks fly'), t('Svět · cesta devíti čápů na zimu', 'World · nine storks’ journey for the winter'), o('/svet/#capi'), 'ptak', t('čáp čápi migrace ptáci', 'stork storks migration birds')],
    ['mapa', t('Konflikty ve světě', 'Conflicts in the world'), t('Svět · války a ozbrojené konflikty na glóbusu', 'World · wars and armed conflicts on the globe'), o('/svet/#v=konflikty'), 'svet', t('války válka boje konflikt ukrajina gaza súdán ucdp', 'wars war fighting conflict ukraine gaza sudan ucdp')],
  );
  // Historické okénko: každé období a postavy (jen česky)
  if (!en) {
    for (const s of STAVY) radky.push(['stranka', `${s.titul} (${s.od})`, 'Historické okénko · území na mapě', `/historie/#rok=${s.od}`, 'kniha', 'historie dějiny území mapa']);
    const videno = new Set<string>();
    for (const v of VLADCI) {
      if (videno.has(v.jmeno) || v.id === 'bezvladi') continue;
      videno.add(v.jmeno);
      // kdo vládl víckrát, má v popisu všechny vlády
      const vlady = VLADCI.filter((x) => x.jmeno === v.jmeno).map(roky).join(', ');
      radky.push(['stranka', v.jmeno, `Historické okénko · ${v.titul}, ${vlady}`, `/historie/#rok=${v.od}`, 'osoba', 'historie panovník král kníže prezident']);
    }
    for (const p of OSOBY) radky.push(['stranka', p.jmeno, `Historické okénko · ${p.zil}`, `/historie/#rok=${p.od}`, 'osoba', 'historie osobnost']);
    for (const u of UDALOSTI) radky.push(['stranka', u.nazev, `Historické okénko · ${u.od}${u.do ? '–' + u.do : ''}`, `/historie/#rok=${u.od}`, 'kniha', 'historie událost']);
  }
  if (hlasovaniZapnute) radky.push(['stranka', t('Hlasuj o dalším dílu', 'Vote for the next episode'), t('Vyber zemi pro Česko vs. svět', 'Pick a country for Czechia vs. the World'), o('/hlasovani/'), 'hlas', t('hlasování anketa', 'vote poll')]);

  // Témata nové mapy Česka (jen česky)
  if (!en) for (const [h, n, p, k] of [
    ['priroda', 'Příroda na mapě', 'řeky, lesy, hory a chráněná území', 'národní parky chko rybníky potoky vrcholy památné stromy rezervace'], ['zeleznice', 'Vlaky právě teď', 'poloha podle jízdního řádu a odjezdy ze stanic', 'železnice tratě stanice odjezdy'],
    ['silnice', 'Dálnice a silnice', 'dálnice, silnice, čerpací stanice a nabíječky', 'doprava benzinka elektromobil nehody'], ['pamatky', 'Památky na mapě', 'hrady, zámky, rozhledny, jeskyně a UNESCO', 'výlety zříceniny muzea zoo vodopády kláštery'], ['sluzby', 'Služby na mapě', 'nemocnice, lékárny, pošty a školy', 'policie knihovny divadla vysoké školy'],
    ['nezamestnanost', 'Nezaměstnanost podle obcí', 'kraje, okresy i obce', 'práce úřad práce'], ['stehovani', 'Stěhování podle obcí', 'kam se lidé stěhují', 'přírůstek úbytek obyvatel'],
  ]) radky.push(['mapa', n, `Mapa Česka · ${p}`, `/mapa/#${h}`, 'mapa', k]);

  // Žebříčky s vlastní stránkou (jen česky)
  if (!en) radky.push(
    ['zebricek', 'Největší města', 'Česko, pořadí podle počtu obyvatel a hledání pro každou obec', '/zebricky/nejvetsi-mesta/', 'graf', 'obyvatelstvo velikost obce nejmenší město kolik obyvatel počet obyvatel měst'],
    ['zebricek', 'Největší státy podle počtu obyvatel', 'Pořadí 197 zemí světa, kde je Česko', '/zebricky/staty-podle-poctu-obyvatel/', 'graf', 'nejlidnatější země svět populace indie čína evropa kolik lidí'],
    ['zebricek', 'Největší státy podle rozlohy', 'Pořadí 197 zemí světa v km²', '/zebricky/staty-podle-rozlohy/', 'graf', 'největší země svět velikost rusko kanada evropa nejmenší stát'],
    ['zebricek', 'HDP na obyvatele: nejbohatší země', `Pořadí ${hdpZemi().length} zemí světa a porovnání s Českem`, '/zebricky/hdp-na-obyvatele/', 'graf', 'nejbohatší státy bohatství ekonomika svět evropská unie'],
    ['zebricek', 'Hokejové tituly', 'Mistři extraligy od roku 1937', '/zebricky/hokejove-tituly/', 'graf', 'hokej extraliga mistr kometa sparta pardubice liga'],
  );
  // Ostatní žebříčky (hračky, pohádky, řeky…) vedou na svou kotvu na stránce Žebříčky
  for (const z of await vsechnyZebricky()) if (!UZ_JSOU.has(z.id)) radky.push(['zebricek', z.kratce, z.veta.join(''), `${o('/zebricky/')}#${z.id}`, 'graf', `${en ? '' : JINAK[z.id] ?? ''} ${z.radky.map((r) => r.nazev).join(' ')}`.trim()]);

  // Vrstvy mapy Česka
  for (const v of vrstvy) radky.push(['mapa', v.nazev, `${t('Mapa Česka', 'Map of Czechia')} · ${v.popis}`, o(`/mapa/kraje/#v=${v.id}`), 'mapa', en ? undefined : JINAK[v.id]]);

  // Kraje a města
  for (const k of (krajeData as { kraje: { id: string; nazev: string }[] }).kraje) {
    radky.push(['kraj', k.nazev, t('Kraj · na Mapě Česka', 'Region · on the Map of Czechia'), o(`/mapa/kraje/#v=obyvatele&k=${k.id}`), 'spendlik']);
  }
  (mestaData as { mesta: { n: string }[] }).mesta.forEach((m, i) => {
    radky.push(['mesto', en && m.n === 'Praha' ? 'Prague' : m.n, t('Město · vývoj počtu obyvatel', 'City · population over time'), o(`/mapa/kraje/#v=mesta&c=${i}`), 'mesto', en && m.n === 'Praha' ? 'Praha' : undefined]);
  });

  // Světové žebříčky
  for (const v of SVET_VRSTVY) {
    if (v.id === 'epizody' || v.id === 'konflikty') continue;
    const url = NA_ZEBRICKACH.has(v.id) ? `/zebricky/#z=${v.id}` : `/svet/#v=${v.id}`;
    radky.push(['zebricek', v.nazev, `${t('Žebříček zemí', 'Country ranking')} · ${v.zdroj.split(',')[0].split('(')[0].trim()}`, o(url), 'graf']);
  }

  // Grafy z Česka (mapa supermarketů je jen česky)
  const grafy = (await getCollection('grafy')).sort((a, b) => b.data.datum.valueOf() - a.data.datum.valueOf());
  for (const g of grafy) {
    const e = en ? (g.data as any).en : undefined;
    // graf bez anglické verze (supermarkety) vede na českou stránku a je označený
    const tema = en ? TEMA_EN[g.data.tema] ?? g.data.tema : g.data.tema;
    radky.push(['graf', e?.titul ?? g.data.titul, `${t('Graf', 'Chart')} · ${tema}${en && !e ? ' (in Czech)' : ''}`, o(`/grafy/${g.id}/`), 'graf', `${en ? '' : JINAK[g.id] ?? ''} ${(e?.polozky ?? g.data.polozky.map((p) => p.nazev)).join(' ')}`.trim()]);
  }

  // Anglicky: díly Česko vs. svět (Novinky a ostatní videa jsou jen česky)
  if (en) {
    for (const e of [...epizody].reverse()) radky.push(['dil', `Czechia vs. ${e.nazev}`, `Czechia vs. the World · episode ${e.dil} (in Czech)`, odkazDilu(e), ZEME[e.a3]?.[1] ?? 'video', e.popis]);
    for (const [a3, [nazev, a2]] of Object.entries(ZEME)) {
      if (a3 === 'CZE' || a3 === 'EUZ') continue;
      radky.push(['zeme', nazev, 'Country · compare with Czechia', o(`/svet/#z=${a3}`), a2]);
    }
    return new Response(JSON.stringify(radky.map((r) => (r[5] ? r : r[4] ? r.slice(0, 5) : r.slice(0, 4)))), {
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  // Novinky z dat
  for (const n of await posledniNovinky(12)) radky.push(['novinka', n.nadpis, `Novinky · ${n.cislo}${n.popisCisla ? ' ' + n.popisCisla : ''}`, `/novinky/#n-${n.id}`, n.ikona ?? 'blesk', `${n.stitek ?? ''} ${JINAK[n.id] ?? ''}`.trim()]);

  // Série (vedou na stránku Videa s filtrem) a jednotlivá videa (vedou na reel)
  for (const r of rady) radky.push(['stranka', r.nazev, `Série · ${r.dily.length} ${r.dily.length === 1 ? 'díl' : r.dily.length <= 4 ? 'díly' : 'dílů'}`, `/videa/#${r.id}`, 'serie', r.popis]);
  for (const d of (await nactiVidea()).vse.filter((v) => !v.brzy)) {
    radky.push(['dil', d.titul, d.serie ? `${d.serie}${d.dil ? ` · díl ${d.dil}` : ''}` : 'Video', d.odkaz, d.a3 ? (ZEME[d.a3]?.[1] ?? 'video') : 'video', d.hledat]);
  }

  // Země: srovnání s Českem na glóbusu
  for (const [a3, [nazev, a2]] of Object.entries(ZEME)) {
    if (a3 === 'CZE' || a3 === 'EUZ') continue;
    radky.push(['zeme', nazev, 'Země · porovnej s Českem', `/svet/#z=${a3}`, a2, PREZDIVKY[a3]]);
  }

  return new Response(JSON.stringify(radky.map((r) => (r[5] ? r : r[4] ? r.slice(0, 5) : r.slice(0, 4)))), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
