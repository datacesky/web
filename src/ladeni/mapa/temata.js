// Obsah mapy: témata, filtry, texty a barvy. Kreslení a ovládání je v mapa.js.
// n = název, p = popisek ve filtru, b = barva, zap = zapnuto od začátku, u = pro jaká území jsou data
export const IKONY = {
  hrad: 'M4 21V9h3v2h3V9h4v2h3V9h3v12h-6v-4a2 2 0 0 0-4 0v4z M12 8V3l4 1.5-4 1.5', zamek: 'M4 21V11l4-5 4 5 4-5 4 5v10z M10 21v-4h4v4', zricenina: 'M4 21V8l3 2 3-3v7l3-2v9 M13 21v-6l4-2 3 3v5z',
  rozhledna: 'M8 21l2-11h4l2 11 M7 10h10V5H7z M9 16h6', jeskyne: 'M3 20C3 10 8 5 12 5s9 5 9 15z M9 20c0-4 1-6 3-6s3 2 3 6', zoo: 'M12 13c-3 0-5 2.500-5 4.500s2 2.500 5 2.500 5-.5 5-2.500-2-4.500-5-4.500z M6 10v.5 M10 6.500v.5 M14 6.500v.5 M18 10v.5',
  kostel: 'M12 2v5 M10 4h4 M6 21v-9l6-5 6 5v9z M11 21v-4h2v4', vodopad: 'M8 4v10 M12 4v12 M16 4v10 M5 20c2-2 4-2 7 0s5 2 7 0', muzeum: 'M4 9l8-5 8 5z M6 9v8 M10 9v8 M14 9v8 M18 9v8 M4 20h16', hvezda: 'M12 4l2.400 5 5.600.7-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.700 9.600 9z',
  nemocnice: 'M12 5v14 M5 12h14', skola: 'M2 9l10-5 10 5-10 5z M6 11v5c3 3 9 3 12 0v-5', lekarna: 'M7 12l5-5a3.500 3.500 0 0 1 5 5l-5 5a3.500 3.500 0 0 1-5-5z M9.500 9.500l5 5', posta: 'M4 6h16v12H4z M4 7l8 6 8-6', policie: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', knihovna: 'M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4z M20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z', divadlo: 'M5 5c4 2 10 2 14 0v6c0 5-3 8-7 9-4-1-7-4-7-9z M9 10v.01 M15 10v.01 M9 14c2 2 4 2 6 0',
  letadlo: 'M15 10h5a2 2 0 0 1 0 4h-5l-4 7H8l2-7H6l-2 2H1l2-4-2-4h3l2 2h4L8 3h3z', cerpaci: 'M5 21V5h9v16 M3 21h13 M14 11h2a2 2 0 0 1 2 2v3a1.500 1.500 0 0 0 3 0V9l-3-3 M8 9h3', blesk: 'M13 3L5 14h6l-1 7 8-11h-6z', strom: 'M12 21v-7 M12 3c-4 0-6 3-5 5-3 1-3 6 1 6h8c4 0 4-5 1-6 1-2-1-5-5-5z', firma: 'M3 21h18 M5 21V8l7-4v17 M19 21V11l-7-4',
};
export const RADY = { modra: ['#DDE2EA', '#AEB9CB', '#7D8DA8', '#4B5E82', '#1B2A4A'], zelena: ['#DCEDE8', '#A8D3C9', '#6DB1A4', '#2C867A', '#0E4C47'], cervena: ['#FBE6D8', '#F5BE98', '#E88A5A', '#C5522D', '#7E2415'] };
export const DVE = ['#1B2A4A', '#7D8DA8', '#E9E4DA', '#F3AF6B', '#C4600F']; // úbytek modře, přírůstek oranžově
const TMAVSI = (co) => `Čím tmavší barva, tím ${co}.`;
const CSU25 = 'ČSÚ, k 31. 12. 2025';
export const UKAZATELE = {
  obyvatele: { n: 'Počet obyvatel', p: 'Kolik lidí tu žije', u: 'kob', f: (r) => r.ob, d: 0, j: 'obyvatel', t: (k, h) => `Nejvíc lidí žije ${k}: ${h}`, nav: [TMAVSI('víc obyvatel')], z: CSU25 },
  hustota: { n: 'Hustota zalidnění', p: 'Kolik lidí připadá na 1 km²', u: 'kob', f: (r) => r.ob / r.km, d: 0, j: 'lidí na km²', t: (k, h) => `Nejhustěji se žije ${k}: ${h} lidí na km²`, nav: [TMAVSI('víc lidí na stejné ploše')], z: CSU25 },
  deti: { n: 'Děti do 15 let', p: 'Kolik procent obyvatel jsou děti', u: 'kob', f: (r) => r.deti / r.ob * 100, d: 1, j: '% obyvatel je mladších 15 let', t: (k, h) => `Nejvíc dětí žije ${k}: ${h} % obyvatel`, nav: [TMAVSI('větší podíl dětí')], z: CSU25 },
  seniori: { n: 'Lidé nad 65 let', p: 'Kolik procent obyvatel má 65 a víc let', u: 'kob', f: (r) => r.sen / r.ob * 100, d: 1, j: '% obyvatel má 65 a víc let', t: (k, h) => `Seniorů je nejvíc ${k}: ${h} % obyvatel`, nav: [TMAVSI('větší podíl seniorů')], z: CSU25 },
  narozeni: { n: 'Narozené děti', p: 'Kolik dětí se narodilo na 1 000 lidí', u: 'kob', f: (r) => r.nar / r.ob * 1000, d: 1, j: 'narozených dětí na 1 000 lidí v roce 2025', t: (k, h) => `Nejvíc dětí se rodí ${k}: ${h} na 1 000 lidí`, nav: [TMAVSI('víc narozených dětí'), 'V malých obcích stačí pár dětí a číslo vyskočí. Spolehlivější je pohled na okresy.'], z: 'ČSÚ, rok 2025 (předběžné údaje)' },
  stehovani: { n: 'Stěhování', p: 'Kam se lidé stěhují a odkud odcházejí', u: 'kob', f: (r) => r.steh / r.ob * 1000, d: 1, j: 'lidí na 1 000 obyvatel přibylo nebo ubylo stěhováním', dve: [-5, -1, 1, 5], t: (k, h) => `Stěhováním přibývá lidí nejvíc ${k}: ${h} na 1 000 obyvatel`, nav: ['Oranžová: přistěhovalo se víc lidí, než odešlo.', 'Modrá: víc lidí odešlo. Počítá se i stěhování do ciziny a z ciziny.'], z: 'ČSÚ, rok 2025' },
  cizinci: { n: 'Cizinci', p: 'Kolik procent obyvatel jsou cizinci', u: 'k', f: (r) => r.ciz / r.ob * 100, d: 1, j: 'cizinců na 100 obyvatel', t: (k, h) => `Nejvíc cizinců žije ${k}: ${h} na 100 obyvatel`, nav: [TMAVSI('víc cizinců'), 'Čísla jsou k dispozici jen za kraje.'], z: 'ČSÚ, cizinci k 30. 9. 2026, obyvatelé k 31. 12. 2025' },
  vzdelani: { n: 'Vysokoškoláci', p: 'Kolik lidí nad 15 let má vysokou školu', u: 'kob', f: (r) => r.vs / r.v15 * 100, d: 1, j: '% lidí nad 15 let má vysokou školu', t: (k, h) => `Nejvíc vysokoškoláků žije ${k}: ${h} %`, nav: [TMAVSI('větší podíl vysokoškoláků'), 'Vzdělání se zjišťuje jen při sčítání lidu, poslední bylo v roce 2021.'], z: 'ČSÚ, Sčítání 2021' },
  doziti: { n: 'Naděje dožití', p: 'Jakého věku se dožije dnešní novorozenec', u: 'o', f: (r) => (r.dozM + r.dozZ) / 2, d: 1, j: 'let, průměr mužů a žen', t: (k, h) => `Nejdéle se žije ${k}: ${h} roku`, nav: [TMAVSI('delší život'), 'Kolika let by se v průměru dožil člověk narozený dnes, kdyby se poměry nezměnily.'], z: 'ČSÚ, průměr let 2021–2025' },
  mzda: { n: 'Průměrná mzda', p: 'Hrubá mzda za měsíc', u: 'k', f: (r) => r.mzda, d: 0, j: 'Kč hrubého měsíčně', t: (k, h) => `Nejvíc se vydělává ${k}: ${h} Kč hrubého`, nav: [TMAVSI('vyšší mzda'), 'Průměr zvedají vysoké platy, většina lidí bere méně.', 'Čísla jsou k dispozici jen za kraje.'], z: 'ČSÚ, 2. čtvrtletí 2026' },
  nezamestnanost: { n: 'Nezaměstnanost', p: 'Podíl nezaměstnaných mezi lidmi od 15 do 64 let', u: 'kob', rada: 'cervena', f: (r) => r.uch / r.prod * 100, d: 1, j: '% lidí od 15 do 64 let bez práce', t: (k, h) => `Největší nezaměstnanost je ${k}: ${h} %`, nav: [TMAVSI('větší nezaměstnanost'), 'Lidé v evidenci úřadu práce, kteří můžou hned nastoupit.'], z: 'ČSÚ a MPSV, uchazeči k 31. 12. 2024 (novější údaj za obce ČSÚ nemá)' },
  byt: { n: 'Cena bytu', p: 'Kolik stojí 1 m² bytu', u: 'ko', f: (r) => r.byt, d: 0, j: 'Kč za m² bytu', t: (k, h) => `Nejdražší byty jsou ${k}: ${h} Kč za m²`, nav: [TMAVSI('dražší byty'), 'Ceny, za které se byty opravdu prodaly.'], z: 'ČSÚ, rok 2025' },
  dum: { n: 'Cena domu', p: 'Kolik stojí 1 m² rodinného domu', u: 'ko', f: (r) => r.dum, d: 0, j: 'Kč za m² domu', t: (k, h) => `Nejdražší domy jsou ${k}: ${h} Kč za m²`, nav: [TMAVSI('dražší domy'), 'Ceny, za které se domy opravdu prodaly.'], z: 'ČSÚ, rok 2025' },
  m2: { n: 'Byt za jednu mzdu', p: 'Kolik m² bytu koupíš za průměrnou mzdu', u: 'k', f: (r) => r.m2, d: 2, j: 'm² za jednu mzdu', t: (k, h) => `Za jednu mzdu koupíš nejvíc bytu ${k}: ${h} m²`, nav: [TMAVSI('víc metrů za jednu mzdu'), 'Hrubá měsíční mzda vydělená cenou jednoho metru bytu.'], z: 'ČSÚ, mzda 2. čtvrtletí 2026, byty 2025, vlastní výpočet' },
  nove: { n: 'Nové byty', p: 'Kolik se dokončilo bytů na 1 000 lidí', u: 'kob', f: (r) => r.byty / r.ob * 1000, d: 1, j: 'dokončeného bytu na 1 000 lidí', t: (k, h) => `Nejvíc se staví ${k}: ${h} nového bytu na 1 000 lidí`, nav: [TMAVSI('víc nových bytů'), 'Počítají se byty v bytových i rodinných domech.'], z: 'ČSÚ, rok 2025' },
  hdp: { n: 'HDP na obyvatele', p: 'Výkon ekonomiky proti průměru EU', u: 'k', f: (r) => r.hdp, d: 0, j: '% průměru EU', t: (k, h) => `Nejvyšší HDP na obyvatele je ${k}: ${h} % průměru EU`, nav: [TMAVSI('silnější ekonomika na obyvatele'), 'Průměr EU je 100 %. Číslo už počítá s tím, že je v každé zemi jinak draho.'], z: 'Eurostat, rok 2024' },
  podnikani: { n: 'Firmy a živnostníci', p: 'Kolik jich je na 1 000 lidí', u: 'kob', f: (r) => r.firmy_akt / r.ob * 1000, d: 0, j: 'aktivních firem a živnostníků na 1 000 lidí', t: (k, h) => `Nejvíc se podniká ${k}: ${h} firem a živnostníků na 1 000 lidí`, nav: [TMAVSI('víc podnikatelů'), 'Jen ti, u kterých úřady zjistily činnost. Firma se počítá tam, kde má sídlo.'], z: 'ČSÚ, Registr ekonomických subjektů, 3. čtvrtletí 2026' },
  rozpocet: { n: 'Příjmy obcí', p: 'Kolik obec získá na jednoho obyvatele', u: 'ob', f: (r) => r.prijmy / r.ob * 1000, d: 0, j: 'Kč ročně na jednoho obyvatele', t: (k, h) => `Nejvyšší příjmy na obyvatele mají obce ${k}: ${h} Kč`, tOb: (k, h) => `Nejvyšší příjmy na obyvatele má ${k}: ${h} Kč`, nav: [TMAVSI('vyšší příjem obecního rozpočtu na obyvatele'), 'Daně, dotace a vlastní příjmy obce za rok. Dotace na velkou stavbu může číslo jednorázově zvednout.'], z: 'ČSÚ, rok 2025' },
  nehody: { n: 'Dopravní nehody', p: 'Kolik nehod připadá na 1 000 lidí', u: 'ko', rada: 'cervena', f: (r) => r.nehody / r.ob * 1000, d: 1, j: 'nehody na 1 000 lidí za rok', t: (k, h) => `Nejvíc nehod na 1 000 lidí je ${k}: ${h}`, nav: [TMAVSI('víc nehod'), 'Nehody nahlášené policii v roce 2025. Tam, kde vede dálnice, je jich víc i kvůli projíždějícím.'], z: 'ČSÚ a Policie ČR, rok 2025' },
};
export const OSM = '© přispěvatelé OpenStreetMap, prosinec 2026';
const jed = (id) => ({ id, ...UKAZATELE[id], volba: true });
export const TEMATA = {
  lide: { n: 'Lidé', ikona: 'pocet-obyvatel', rada: 'modra', tip: 'kraj', casti: [{ id: 'lide', druh: 'volba', filtry: ['obyvatele', 'hustota', 'deti', 'seniori', 'narozeni', 'stehovani', 'cizinci', 'vzdelani', 'doziti'].map(jed) }] },
  priroda: { n: 'Příroda', ikona: 'reky', casti: [{ id: 'priroda', druh: 'vic', filtry: [
    { sk: 'Chráněná území' },
    { id: 'np', n: 'Národní parky', p: 'Nejpřísněji chráněná velká území', b: '#1F6B3A', zap: 1, pocet: 4, t: 'Česko má 4 národní parky a 27 CHKO', x: 'CHKO je chráněná krajinná oblast. Klikni na kteroukoli a zjistíš víc.', z: 'AOPK ČR, prosinec 2026' },
    { id: 'chko', n: 'CHKO', p: 'Chráněné krajinné oblasti', b: '#5E9E3E', zap: 1, pocet: 27, t: '27 CHKO zabírá sedminu Česka', x: 'Největší jsou Beskydy, nejmenší Blaník.', z: 'AOPK ČR, prosinec 2026' },
    { id: 'mala', n: 'Rezervace a přírodní památky', p: 'Malá chráněná místa', b: '#0F8A6B', pocet: 2689, t: 'Malých rezervací a přírodních památek je 2 689', x: 'Skály, rašeliniště, louky i kusy pralesa. Přibliž si mapu, většina je velmi malá.', z: 'AOPK ČR, prosinec 2026' },
    { id: 'parky', n: 'Přírodní parky', p: 'Hezká krajina, kterou chrání kraje', b: '#A3B545', pocet: 141, t: 'Kraje vyhlásily 141 přírodních parků', x: 'Mírnější ochrana než CHKO, hlídá hlavně vzhled krajiny.', z: 'AOPK ČR, prosinec 2026' },
    { id: 'geoparky', n: 'Geoparky', p: 'Území s výjimečnou geologií', b: '#B08A4E', pocet: 11, t: 'Na mapě je 11 geoparků', x: 'Jediný geopark UNESCO je Český ráj.', z: 'AOPK ČR, prosinec 2026' },
    { id: 'stromy', n: 'Památné stromy', p: 'Chráněné stromy, stromořadí a skupiny', b: '#6B7F2A', pocet: 5466, t: 'Památné stromy rostou na 5 466 místech', x: 'Dohromady jde o víc než 27 tisíc stromů, hodně jich je v alejích.', z: 'AOPK ČR, prosinec 2026' },
    { sk: 'Voda' },
    { id: 'reky', n: 'Řeky a potoky', p: 'Všechny pojmenované toky', b: '#2F7FBE', zap: 1, pocet: 8037, t: 'Na mapě teče 8 037 pojmenovaných řek a potoků', x: 'Klikni na tok a mapa ho celý zvýrazní. Čím blíž, tím menší potoky uvidíš.', z: [OSM, 'Délky celých toků Wikidata'] },
    { id: 'voda', n: 'Rybníky a přehrady', p: 'Vodní plochy nad 1 hektar', b: '#4C9BD6', zap: 1, pocet: 6327, t: 'Na mapě je 6 327 rybníků, přehrad a jezer', x: 'Největší vodní plocha je Lipno.', z: OSM },
    { sk: 'Krajina' },
    { id: 'lesy', n: 'Lesy', p: 'Jehličnaté, listnaté a smíšené', b: '#8DB26B', zap: 1, t: 'Lesy pokrývají třetinu Česka', x: 'Tmavší jsou jehličnaté lesy, světlejší listnaté, mezi nimi smíšené.', z: 'Podíl lesů ČSÚ 2025, mapa Corine Land Cover 2018 (AOPK ČR)' },
    { id: 'vrcholy', n: 'Hory a kopce', p: 'Vrcholy s nadmořskou výškou', b: '#7A5C33', zap: 1, pocet: 9590, t: 'Nejvyšší hora je Sněžka: 1 603 m', x: 'Zdálky vidíš nejvýraznější vrcholy, zblízka i malé kopce.', z: OSM },
    { id: 'vyska', n: 'Nadmořská výška', p: 'Od nížin po hory', b: '#C99A6B', t: 'Česko leží mezi 115 a 1 603 metry nad mořem', x: 'Zelená je nížina, žlutá pahorkatina, hnědá hory.', z: 'ČÚZK a AOPK ČR' },
    { id: 'klima', n: 'Podnebí', p: 'Teplé, mírně teplé a chladné oblasti', b: '#E08A3C', t: 'Nejtepleji je na jižní Moravě a v Polabí', x: 'Oblasti podle dlouhodobých teplot, srážek a sněhu.', z: 'Klimatické oblasti podle E. Quitta, AOPK ČR' },
    { id: 'satelit', n: 'Satelitní snímek', p: 'Jak Česko vypadá z vesmíru', b: '#3D5A4C', t: 'Česko z vesmíru', x: 'Snímek je vhodný jen pro pohled zdálky.', z: 'NASA Blue Marble' },
  ] }] },
  doprava: { n: 'Doprava', ikona: 'vlaky', casti: [
    { id: 'zeleznice', n: 'Železnice', druh: 'vic', filtry: [
      { id: 'vlaky', n: 'Vlaky právě teď', p: 'Kde jedou v tuto chvíli podle jízdního řádu', b: '#E8741A', zap: 1, t: '', x: 'Oranžové jsou dálkové vlaky, modré regionální. Poloha je dopočítaná z jízdního řádu pro běžný pracovní den, zpoždění nezná.', z: 'Jízdní řád Správy železnic, 6. 10. 2026' },
      { id: 'hlavni', n: 'Hlavní tratě', p: 'Koridory a další důležité tratě', b: '#3E5688', zap: 1, t: 'Po hlavních tratích jezdí nejvíc dálkových vlaků', x: 'Silnější čára je elektrifikovaná trať, tenčí je bez elektřiny.', z: OSM },
      { id: 'mistni', n: 'Regionální tratě', p: 'Místní a vedlejší tratě', b: '#8FA0BF', zap: 1, t: 'Vlak staví v 1 556 obcích', x: 'To je každá čtvrtá obec v Česku. Místní tratě vedou i do malých vesnic.', z: ['Jízdní řád Správy železnic, 6. 10. 2026', OSM] },
      { id: 'stanice', n: 'Stanice a zastávky', p: 'Klikni a uvidíš nejbližší odjezdy', b: '#1B2A4A', zap: 1, pocet: 2417, t: 'Nejrušnější stanice je Praha hl. n.: 566 odjezdů za den', x: 'Čím větší tečka, tím víc vlaků odtud za den odjede.', z: 'Jízdní řád Správy železnic, 6. 10. 2026' }] },
    { id: 'silnice', n: 'Silnice', druh: 'vic', filtry: [
      { id: 'dalnice', n: 'Dálnice', p: 'Dálnice v provozu', b: '#D9432B', zap: 1, t: 'Dálnice v Česku měří 1 550 km', x: 'Nejdelší je D1. Klikni na dálnici a uvidíš její délku.', z: ['Celková délka dálnic ŘSD, k 1. 1. 2026', OSM] },
      { id: 'stavba', n: 'Ve stavbě', p: 'Dálnice a rychlé silnice, které se staví', b: '#F2A516', zap: 1, t: 'Kde se právě staví dálnice', x: 'Přerušovaná čára ukazuje úseky, na kterých se pracuje.', z: OSM },
      { id: 's1', n: 'Silnice I. třídy', p: 'Hlavní silnice s jedno- a dvoumístným číslem', b: '#E08A3C', zap: 1, t: 'Silnice I. třídy spojují velká města', x: 'Mají číslo od 1 do 99 a stará se o ně stát.', z: OSM },
      { id: 's2', n: 'Silnice II. třídy', p: 'Krajské silnice s trojmístným číslem', b: '#C2A46E', t: 'Silnice II. třídy patří krajům', x: 'Mají trojmístné číslo.', z: OSM },
      { id: 'cerpaci', n: 'Čerpací stanice', p: 'Benzinky podle značky', b: '#7A3E9D', pocet: 3608, t: 'Na mapě je 3 608 čerpacích stanic', x: 'Přibliž si mapu a uvidíš značku.', z: OSM },
      { id: 'nabijecky', n: 'Nabíječky', p: 'Kde dobiješ elektromobil', b: '#1E9E63', pocet: 3105, t: 'Elektromobil dobiješ na 3 105 místech', x: 'Jedna tečka je jedno místo, může mít víc stojanů.', z: OSM },
      { id: 'nehody', n: 'Dopravní nehody', p: 'Kde se nejvíc bourá, podle okresů', b: '#B23A2A', ukazatel: 'nehody' }] },
    { id: 'letiste', n: 'Letiště', druh: 'vic', filtry: [
      { id: 'letisteM', n: 'Mezinárodní letiště', p: 'Odsud létají pravidelné a dovolenkové linky', b: '#1F6E94', zap: 1, pocet: 6, t: 'Přes pražské letiště projde víc než 9 z 10 cestujících', x: 'Praha odbavila v roce 2025 celkem 17,75 milionu lidí.', z: 'Letiště Praha a ministerstvo dopravy, rok 2025' },
      { id: 'letisteX', n: 'Menší letiště', p: 'Sportovní, vojenská a vnitrostátní', b: '#6E93AB', zap: 1, pocet: 89, t: 'Na mapě je 89 menších letišť', x: 'Většina má travnatou dráhu a slouží aeroklubům.', z: OSM }] }] },
  ekonomika: { n: 'Ekonomika', ikona: 'hdp', rada: 'zelena', tip: 'kraj', casti: [{ id: 'ekonomika', druh: 'volba', filtry: [{ sk: 'Práce a výkon' }, ...['mzda', 'nezamestnanost', 'hdp', 'podnikani'].map(jed), { sk: 'Bydlení a obce' }, ...['byt', 'dum', 'm2', 'nove', 'rozpocet'].map(jed), { sk: 'Místa' },
    { id: 'firmy', n: 'Největší firmy', p: '10 firem s nejvyššími tržbami', b: '#146F66', t: 'Největší firma je EP Group: tržby 692 miliard Kč', x: 'Kruh stojí v místě sídla. Šest z deseti největších firem sídlí v Praze.', z: 'CZECH TOP 100, tržby za rok 2024' },
    { id: 'elektrarny', n: 'Elektrárny', p: 'Jaderné, uhelné, plynové, vodní a další', b: '#C5522D', t: 'Největší elektrárny jsou Temelín a Dukovany', x: 'Barva ukazuje, z čeho elektrárna vyrábí. Ze solárních jsou tu jen velké.', z: OSM }] }] },
  pamatky: { n: 'Památky', ikona: 'karel-iv', casti: [{ id: 'pamatky', druh: 'vic', filtry: [
    { sk: 'Historie' },
    { id: 'unesco', n: 'UNESCO', p: 'Místa na seznamu světového dědictví', b: '#C98A12', zap: 1, pocet: 17, t: 'Česko má na seznamu UNESCO 17 míst', x: 'Lázeňská města jsou jeden zápis, na mapě mají tři body.', z: 'UNESCO, prosinec 2026' },
    { id: 'hrady', n: 'Hrady', p: 'Dochované hrady', b: '#8C2F1F', zap: 1, pocet: 135, t: 'Na mapě je 135 hradů a 985 zámků', x: 'Klikni na hrad a zjistíš víc.', z: OSM },
    { id: 'zamky', n: 'Zámky', p: 'Zámky a paláce', b: '#C4654A', zap: 1, pocet: 985, t: 'Na mapě je 985 zámků', x: 'Některé jsou soukromé a dovnitř se nedostaneš.', z: OSM },
    { id: 'zriceniny', n: 'Zříceniny a tvrze', p: 'Zbytky hradů a menší opevněná sídla', b: '#8A7460', pocet: 375, t: 'Zřícenin a tvrzí je na mapě 375', x: 'Z některých zbyly jen valy nebo kus zdi.', z: OSM },
    { id: 'klastery', n: 'Kláštery', p: 'Činné i bývalé', b: '#6B4E86', pocet: 49, t: 'Na mapě je 49 klášterů', x: 'Seznam není úplný, ukazuje kláštery zakreslené v OpenStreetMap.', z: OSM },
    { id: 'muzea', n: 'Muzea', p: 'Muzea a menší expozice', b: '#46688C', pocet: 1428, t: 'Na mapě je 1 428 muzeí a expozic', x: 'Od Národního muzea po malé obecní expozice.', z: OSM },
    { sk: 'Výlety' },
    { id: 'rozhledny', n: 'Rozhledny', p: 'Rozhledny a vyhlídkové věže', b: '#2F7F6F', zap: 1, pocet: 478, t: 'Rozhlížet se můžeš ze 478 rozhleden', x: 'Klikni a uvidíš výšku, pokud je známá.', z: OSM },
    { id: 'jeskyne', n: 'Přístupné jeskyně', p: 'Jeskyně s prohlídkami', b: '#4E5F84', pocet: 14, t: 'S průvodcem se dostaneš do 14 jeskyní', x: 'Stará se o ně Správa jeskyní České republiky.', z: ['Správa jeskyní ČR', OSM] },
    { id: 'zoo', n: 'Zoo a zooparky', p: 'Zoologické zahrady', b: '#D07A1F', pocet: 28, t: 'Na mapě je 28 zoologických zahrad a zooparků', x: 'Velké zahrady i menší zooparky.', z: OSM },
    { id: 'vodopady', n: 'Vodopády', p: 'Pojmenované vodopády', b: '#2F7FBE', pocet: 239, t: 'Na mapě je 239 pojmenovaných vodopádů', x: 'Nejvyšší je Pančavský vodopád v Krkonoších.', z: OSM },
  ] }] },
  sluzby: { n: 'Služby', ikona: 'doziti', casti: [{ id: 'sluzby', druh: 'vic', filtry: [
    { id: 'nemocnice', n: 'Nemocnice', p: 'Všeobecné i specializované', b: '#C8372D', zap: 1, pocet: 160, t: 'Na mapě je 160 nemocnic', x: 'Bez léčeben dlouhodobě nemocných.', z: OSM },
    { id: 'lekarny', n: 'Lékárny', p: 'Kamenné lékárny', b: '#2E9A5B', pocet: 2549, t: 'Na mapě je 2 549 lékáren', x: 'Čím blíž, tím víc lékáren uvidíš podle názvu.', z: OSM },
    { id: 'skoly', n: 'Vysoké školy', p: 'Veřejné, státní a větší soukromé', b: '#1F6E94', zap: 1, pocet: 36, t: 'Na mapě je 36 vysokých škol', x: 'Bod je v místě rektorátu nebo hlavní budovy.', z: ['Wikidata', OSM] },
    { id: 'knihovny', n: 'Knihovny', p: 'Městské, obecní i odborné', b: '#8A5A2B', pocet: 1810, t: 'Na mapě je 1 810 knihoven', x: 'Malé obecní knihovny můžou chybět.', z: OSM },
    { id: 'divadla', n: 'Divadla', p: 'Stálé scény i kulturní domy', b: '#9A3B7A', pocet: 521, t: 'Na mapě je 521 divadel a scén', x: 'Velké scény i malá divadla.', z: OSM },
    { id: 'posty', n: 'Pošty', p: 'Pobočky a partnerské pošty', b: '#D99A12', pocet: 3049, t: 'Na mapě je 3 049 pošt', x: 'Některé pobočky můžou být mezitím zavřené.', z: OSM },
    { id: 'policie', n: 'Policie', p: 'Služebny státní i městské policie', b: '#2B4C9B', pocet: 1131, t: 'Na mapě je 1 131 policejních služeben', x: 'Tísňové volání je 158, jednotné evropské číslo 112.', z: OSM },
  ] }] },
};
// Barvy mapy podle tématu. Barvy panelu jsou ve styl.css.
export const BARVY = {
  lide: { zeme: '#FAF6EE', obrys: '#1B2A4A', hranice: '#FFFFFF', okres: '#FFFFFF', text: '#1B2A4A', halo: '#FFFFFF', stin: '#8C7F66', okoli: '#857A64', cizina: '#F1EADC', cara: '#B9AC93', pozadi: '#E9E1D1' },
  priroda: { zeme: '#F3F8E8', obrys: '#2F5A38', hranice: '#A9C08C', okres: '#C6D8AE', text: '#1C3A26', halo: '#F6FAEE', stin: '#6C8751', okoli: '#61784C', cizina: '#E1EACF', cara: '#9FB483', pozadi: '#D3E0BE' },
  doprava: { zeme: '#FBFCFE', obrys: '#42577F', hranice: '#C3CEDE', okres: '#DDE4EE', text: '#1B2A4A', halo: '#FFFFFF', stin: '#7D8DA8', okoli: '#66768F', cizina: '#E6EBF2', cara: '#A9B7CB', pozadi: '#D5DDE8' },
  ekonomika: { zeme: '#F2FAF8', obrys: '#0F4B47', hranice: '#FFFFFF', okres: '#FFFFFF', text: '#143A3C', halo: '#FFFFFF', stin: '#5E938B', okoli: '#50797A', cizina: '#E0EEEA', cara: '#9BBFB8', pozadi: '#CFE3DE' },
  pamatky: { zeme: '#FFFAF5', obrys: '#8A4A38', hranice: '#E3C8B4', okres: '#F0DECF', text: '#3E1F1A', halo: '#FFFDFB', stin: '#B98B70', okoli: '#8F6B5B', cizina: '#F8EADD', cara: '#CFAE97', pozadi: '#F0DCCB' },
  sluzby: { zeme: '#FBFDFF', obrys: '#2B5D78', hranice: '#BBD2DF', okres: '#D8E6EE', text: '#17364A', halo: '#FFFFFF', stin: '#7DA0B3', okoli: '#58788A', cizina: '#E3EEF4', cara: '#A4C0CF', pozadi: '#D3E3EC' },
};
// Legendy vrstev, kde nestačí jedna barva
export const LES = { listnaté: '#A9CE84', smíšené: '#8DB26B', jehličnaté: '#6A9459' };
export const KLIMA = { 'Teplá oblast': '#F0A35E', 'Mírně teplá oblast': '#F6DFA0', 'Chladná oblast': '#8FBBD9' };
export const VYSKA = [['#8EAD6A', 'do 200 m'], ['#B0C47C', '200–300'], ['#D2DB8F', '300–400'], ['#F2EEA2', '400–500'], ['#F2E096', '500–700'], ['#F2CE85', '700–900'], ['#D9A982', '900–1 200'], ['#C28C7C', 'přes 1 200 m']];
export const PROUD = { jaderná: '#6B4EA8', uhelná: '#4A4A4A', plynová: '#D98A1F', vodní: '#2F7FBE', solární: '#E3B20F', větrná: '#45A3A0', 'na biomasu': '#5E9E3E', 'na odpad': '#9C6B4A' };
// Vrstvy z bodů: soubor, klíč v něm, ikona, jak řádek přeložit na údaje
export const BODY = {
  stromy: ['stromy', null, 'strom', (r) => ({ n: r[2], v: r[3] })],
  letisteM: ['doprava-mista', 'letiste', 'letadlo', (r) => r[4] !== -1 && ({ n: r[2], kod: r[3], v: r[4], w: r[5] })], letisteX: ['doprava-mista', 'letiste', 'letadlo', (r) => r[4] === -1 && ({ n: r[2], kod: r[3], v: 0, w: r[5] })],
  cerpaci: ['doprava-mista', 'cerpaci', 'cerpaci', (r) => ({ n: r[2] || 'Čerpací stanice', v: 0 })], nabijecky: ['doprava-mista', 'nabijecky', 'blesk', (r) => ({ n: r[2] || 'Nabíječka', v: 0 })],
  firmy: ['ekonomika-mista', 'firmy', 'firma', (r) => ({ n: r[2], v: r[3], mesto: r[4] })], elektrarny: ['ekonomika-mista', 'elektrarny', 'blesk', (r) => ({ n: r[2], d: r[3], w: r[4], v: r[3] === 'jaderná' ? 3 : r[5] })],
  unesco: ['pamatky', 'unesco', 'hvezda', (r) => ({ n: r[2], v: r[3], w: r[4] })],
  hrady: ['pamatky', 'hrady', 'hrad', (r) => r[3] === 'hrad' && ({ n: r[2], d: 'hrad', w: r[4], v: r[4] ? 1 : 0 })], zamky: ['pamatky', 'hrady', 'zamek', (r) => r[3] === 'zámek' && ({ n: r[2], d: 'zámek', w: r[4], v: r[4] ? 1 : 0 })], zriceniny: ['pamatky', 'hrady', 'zricenina', (r) => (r[3] === 'zřícenina' || r[3] === 'tvrz') && ({ n: r[2], d: r[3], w: r[4], v: r[4] ? 1 : 0 })],
  klastery: ['pamatky', 'klastery', 'kostel', (r) => ({ n: r[2], w: r[3], v: 0 })], muzea: ['pamatky', 'muzea', 'muzeum', (r) => ({ n: r[2], w: r[3], v: r[3] ? 1 : 0 })],
  rozhledny: ['pamatky', 'rozhledny', 'rozhledna', (r) => ({ n: r[2], m: r[3], w: r[4], v: r[3] })], jeskyne: ['pamatky', 'jeskyne', 'jeskyne', (r) => ({ n: r[2], w: r[3], v: 0 })], zoo: ['pamatky', 'zoo', 'zoo', (r) => ({ n: r[2], w: r[3], v: 0 })], vodopady: ['pamatky', 'vodopady', 'vodopad', (r) => ({ n: r[2], w: r[3], v: r[3] ? 1 : 0 })],
  nemocnice: ['sluzby', 'nemocnice', 'nemocnice', (r) => ({ n: r[2], w: r[3], v: r[3] ? 1 : 0 })], skoly: ['sluzby', 'skoly', 'skola', (r) => ({ n: r[2], w: r[3], v: 0 })],
  lekarny: ['sluzby', 'lekarny', 'lekarna', (r) => ({ n: r[2] || 'Lékárna', v: 0 })], posty: ['sluzby', 'posty', 'posta', (r) => ({ n: r[2] || 'Pošta', v: 0 })], policie: ['sluzby', 'policie', 'policie', (r) => ({ n: r[2] || 'Policie', v: 0 })], knihovny: ['sluzby', 'knihovny', 'knihovna', (r) => ({ n: r[2] || 'Knihovna', v: 0 })], divadla: ['sluzby', 'divadla', 'divadlo', (r) => ({ n: r[2] || 'Divadlo', v: 0 })],
};
export const DRUH = { stromy: 'památný strom', letisteM: 'mezinárodní letiště', letisteX: 'letiště', cerpaci: 'čerpací stanice', nabijecky: 'nabíječka pro elektromobily', firmy: 'velká firma', elektrarny: 'elektrárna', unesco: 'památka UNESCO', klastery: 'klášter', muzea: 'muzeum', rozhledny: 'rozhledna', jeskyne: 'jeskyně s prohlídkami', zoo: 'zoologická zahrada', vodopady: 'vodopád', nemocnice: 'nemocnice', skoly: 'vysoká škola', lekarny: 'lékárna', posty: 'pošta', policie: 'policejní služebna', knihovny: 'knihovna', divadla: 'divadlo' };
