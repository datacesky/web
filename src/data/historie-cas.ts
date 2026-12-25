// Historické okénko (/historie/): Česko na mapě rok po roku, od příchodu Slovanů po dnešek.
// Mapa je ze skriptů ve složce skripty/historie-atlas (src/data/historie-atlas.json): území složená z dnešních
// obcí a okresů. Tady se říká, která území v kterém roce patří k českému státu a jak je obarvit. Sousedy
// (i „ostatní habsburské země“ od roku 1526) si mapa bere z atlasu sama podle roku.
// Stavy území podle Akademického atlasu českých dějin (územní vývoj, mapy 1Aa–1D) jako ve videu
// „České dějiny na mapě“, doplněné o 20. století. Panovníci podle seznamu českých panovníků (Wikipedie,
// české letopočty), roky vlády ověřené podle přehledu Panovníci českých zemí (Pedagogická fakulta UK), obyvatelé podle ČSÚ. Hranice jsou přibližné, slouží k představě.

// ---------------------------------------------------------------- druhy území (legenda)
export type Druh = 'jadro' | 'koruna' | 'unie' | 'priblizne' | 'cizi' | 'ricce' | 'ztrata';
export const DRUHY: Record<Druh, string> = {
  jadro: 'Český stát',
  koruna: 'Další země pod českou vládou',
  unie: 'Stejný panovník, jiný stát',
  priblizne: 'Přibližný rozsah',
  cizi: 'České země pod cizí vládou',
  ricce: 'Ostatní země panovníka',
  ztrata: 'Ztracené území',
};

// ---------------------------------------------------------------- rody a období (barvy na časové ose)
export type Rod = { id: string; nazev: string; barva: string };
export const RODY: Record<string, Rod> = {
  slovane: { id: 'slovane', nazev: 'Slovanská knížectví', barva: '#CDB892' },
  samo: { id: 'samo', nazev: 'Sámova říše', barva: '#B9A27A' },
  mojmirovci: { id: 'mojmirovci', nazev: 'Mojmírovci (Velká Morava)', barva: '#8A9A5B' },
  premyslovci: { id: 'premyslovci', nazev: 'Přemyslovci', barva: '#D9A93A' },
  piastovci: { id: 'piastovci', nazev: 'Piastovci (Polsko)', barva: '#C0563F' },
  korutanci: { id: 'korutanci', nazev: 'Korutanci a Habsburkové', barva: '#A89A84' },
  lucemburkove: { id: 'lucemburkove', nazev: 'Lucemburkové', barva: '#E07A5F' },
  bezvladi: { id: 'bezvladi', nazev: 'Bez krále', barva: '#BDB5A6' },
  podebradove: { id: 'podebradove', nazev: 'Jiří z Poděbrad', barva: '#F0882A' },
  hunyadi: { id: 'hunyadi', nazev: 'Hunyadiové (Uhry)', barva: '#B08D57' },
  jagellonci: { id: 'jagellonci', nazev: 'Jagellonci', barva: '#8C5A3C' },
  habsburkove: { id: 'habsburkove', nazev: 'Habsburkové', barva: '#6E7C96' },
  wittelsbachove: { id: 'wittelsbachove', nazev: 'Wittelsbachové', barva: '#5C8FB8' },
  republika: { id: 'republika', nazev: 'Československá republika', barva: '#3D6FB6' },
  okupace: { id: 'okupace', nazev: 'Okupace', barva: '#5E5A55' },
  komunismus: { id: 'komunismus', nazev: 'Komunistický režim', barva: '#A9473D' },
  cr: { id: 'cr', nazev: 'Česká republika', barva: '#2F62A8' },
};

// ---------------------------------------------------------------- místa (zeměpisná délka, šířka)
export const MISTA: Record<string, [number, number]> = {
  'Praha': [14.42, 50.08], 'Brno': [16.61, 49.19], 'Olomouc': [17.25, 49.59], 'Vídeň': [16.37, 48.21], 'Budín': [19.04, 47.5],
  'Budapešť': [19.04, 47.5], 'Krakov': [19.94, 50.06], 'Vratislav': [17.03, 51.11], 'Berlín': [13.4, 52.52], 'Budyšín': [14.42, 51.18],
  'Zhořelec': [14.99, 51.15], 'Cheb': [12.37, 50.08], 'Kutná Hora': [15.27, 49.95], 'Kladsko': [16.65, 50.43], 'Opava': [17.9, 49.94],
  'Lublaň': [14.51, 46.05], 'Štýrský Hradec': [15.44, 47.07], 'Linec': [14.29, 48.31], 'Mikulčice': [17.06, 48.8], 'Nitra': [18.09, 48.31],
  'Bratislava': [17.11, 48.15], 'Libice': [15.18, 50.13], 'Sulzbach': [11.75, 49.5], 'Tábor': [14.66, 49.41], 'Plzeň': [13.38, 49.75],
  'Ostrava': [18.29, 49.84], 'Drážďany': [13.74, 51.05], 'Mnichov': [11.58, 48.14], 'Norimberk': [11.08, 49.45], 'Kostnice': [9.17, 47.66],
  'Gdaňsk': [18.65, 54.35], 'Těšín': [18.63, 49.75], 'Moháč': [18.68, 45.99], 'Slavkov': [16.88, 49.15], 'Bílá hora': [14.32, 50.08],
  'Lipany': [14.97, 50.03], 'Moravské pole': [16.85, 48.47], 'Hradec Králové': [15.83, 50.21], 'Kolín': [15.2, 50.03], 'Lidice': [14.19, 50.14],
  'Mladá Boleslav': [14.9, 50.41], 'Zlín': [17.66, 49.22], 'Jáchymov': [12.92, 50.36], 'Velehrad': [17.39, 49.1], 'Stará Boleslav': [14.68, 50.19],
  'Tetín': [14.1, 49.95], 'Ostřihom': [18.74, 47.79], 'Řezno': [12.1, 49.02], 'Lech (Augsburg)': [10.9, 48.37], 'Leszno': [16.57, 51.84],
  'Fulnek': [17.9, 49.71], 'Jičín': [15.35, 50.44], 'Lešno': [16.57, 51.84], 'Ratibořice': [16.04, 50.41], 'Příbor': [18.15, 49.64],
  'Kroměříž': [17.39, 49.3], 'Litomyšl': [16.31, 49.87], 'Nelahozeves': [14.3, 50.26], 'Hukvaldy': [18.22, 49.62], 'Kopřivnice': [18.14, 49.6],
  'Žďár nad Sázavou': [15.94, 49.56], 'Terezín': [14.15, 50.51], 'Vyšehrad': [14.42, 50.06], 'Hlučín': [18.19, 49.9], 'Karlštejn': [14.18, 49.94],
  'Sadová': [15.68, 50.29], 'Pardubice': [15.78, 50.04], 'Kunštát': [16.52, 49.51], 'Brandýs nad Labem': [14.66, 50.19],
};

// Města s tečkou na mapě: [od, do] (Praha vždy oranžově)
export const MESTA_NA_MAPE: { m: string; od: number; do: number }[] = [
  { m: 'Praha', od: 880, do: 2100 }, { m: 'Brno', od: 1100, do: 2100 }, { m: 'Olomouc', od: 1063, do: 2100 }, { m: 'Vídeň', od: 976, do: 2100 },
  { m: 'Vratislav', od: 1000, do: 2100 }, { m: 'Krakov', od: 1000, do: 2100 }, { m: 'Ostřihom', od: 1000, do: 1255 }, { m: 'Budín', od: 1256, do: 1872 },
  { m: 'Budapešť', od: 1873, do: 2100 }, { m: 'Berlín', od: 1237, do: 2100 }, { m: 'Drážďany', od: 1206, do: 2100 }, { m: 'Mnichov', od: 1158, do: 2100 },
  { m: 'Mikulčice', od: 800, do: 906 }, { m: 'Nitra', od: 828, do: 906 }, { m: 'Libice', od: 900, do: 995 }, { m: 'Kutná Hora', od: 1290, do: 1620 },
  { m: 'Budyšín', od: 1319, do: 1635 }, { m: 'Lublaň', od: 1269, do: 1276 }, { m: 'Štýrský Hradec', od: 1261, do: 1276 }, { m: 'Bratislava', od: 1918, do: 2100 },
  { m: 'Tábor', od: 1420, do: 1450 }, { m: 'Plzeň', od: 1295, do: 2100 }, { m: 'Ostrava', od: 1850, do: 2100 }, { m: 'Cheb', od: 1322, do: 2100 },
];

// ---------------------------------------------------------------- popisky zemí (verzálkami přímo v území)
const P: Record<string, [number, number]> = {
  'ČECHY': [13.75, 49.33], 'MORAVA': [16.35, 49.45], 'SLEZSKO': [17.6, 50.66], 'HORNÍ SLEZSKO': [18.45, 50.42], 'KLADSKO': [16.58, 50.4],
  'CHEBSKO': [12.37, 50.1], 'HORNÍ LUŽICE': [14.8, 51.35], 'DOLNÍ LUŽICE': [14.3, 51.76], 'LUŽICE': [14.45, 51.45], 'BUDYŠÍNSKO': [14.15, 51.38],
  'BRANIBORSKO': [13.0, 52.2], 'NOVÉ ČECHY': [11.75, 49.64], 'RAKOUSY': [15.15, 48.28], 'ŠTÝRSKO': [15.15, 47.3], 'KORUTANY': [13.9, 46.76],
  'KRAŇSKO': [15.0, 45.85], 'FURLANSKO': [13.05, 46.12], 'POLSKO': [18.9, 52.35], 'KRAKOVSKO': [20.6, 50.4], 'UHRY': [19.9, 47.3],
  'SLOVENSKO': [19.5, 48.72], 'PODKARPATSKÁ RUS': [23.0, 48.42], 'VELKÁ MORAVA': [18.35, 48.62], 'PANONIE': [17.6, 47.05],
  'SÁMOVA ŘÍŠE': [15.6, 49.75], 'SLOVANÉ': [15.4, 49.8], 'SLAVNÍKOVCI': [15.85, 50.12], 'VISLANÉ': [20.2, 50.25], 'ČEŠI': [14.4, 49.85],
  'SUDETY': [13.05, 50.55], 'PROTEKTORÁT': [15.3, 49.62], 'ZAOLŽÍ': [18.75, 49.72], 'JIŽNÍ SLOVENSKO': [19.6, 48.12],
  'HALIČ': [22.6, 49.55], 'BUKOVINA': [25.7, 48.1], 'BOSNA': [17.8, 44.0], 'DALMÁCIE': [16.2, 43.75], 'LOMBARDIE': [9.9, 45.45],
  'BENÁTSKO': [12.2, 45.75], 'SEDMIHRADSKO': [24.2, 46.6], 'HLUČÍNSKO': [18.17, 49.93], 'MORAVA A SLEZSKO': [17.35, 49.6],
  'ŠLESKO': [17.15, 50.9], 'SVÍDNICKO': [16.15, 50.9],
};
type Popisek = { t: string; rok?: string; ztrata?: boolean; maly?: boolean; poz?: [number, number] };
const L = (t: string, rok?: string, maly = false, poz?: [number, number]): Popisek => ({ t, rok, maly, poz: poz ?? P[t] });
const Z = (t: string, rok: string, poz?: [number, number]): Popisek => ({ t, rok, ztrata: true, maly: true, poz: poz ?? P[t] });

// ---------------------------------------------------------------- skupiny dílů mapy
const CECHY = ['cechy', 'kladsko'];
const CECHY_ZITAVA = [...CECHY, 'zitavsko'];
const SLEZSKO_CZ = ['opavsko', 'jesenicko', 'tesinsko', 'hlucinsko'];
const SLEZSKO_PL = ['horni-slezsko', 'dolni-slezsko', 'tesinsko-pl', 'krosensko'];
const SLEZSKO_1335 = [...SLEZSKO_CZ, ...SLEZSKO_PL, 'osvetimsko'];
const SLEZSKO_1368 = [...SLEZSKO_1335, 'svidnicko'];
const SLEZSKO_1457 = [...SLEZSKO_CZ, ...SLEZSKO_PL, 'svidnicko'];
const SLEZSKO_1482 = [...SLEZSKO_CZ, 'horni-slezsko', 'dolni-slezsko', 'tesinsko-pl', 'svidnicko'];
const LUZICE_1329 = ['budysinsko', 'zhorelecko'];
const HORNI_LUZICE = [...LUZICE_1329, 'zitavsko'];
const LUZICE = [...HORNI_LUZICE, 'dolni-luzice'];
const MALOPOLSKO = ['krakovsko', 'sandomersko', 'podkarpatsko-zapad'];
const UHRY = ['uhry', 'kral-uhry', 'slovensko', 'podkarpatska', 'burgenland', 'prekmurje', 'banat'];
const CESKE_ZEME_1742 = ['cechy', 'chebsko', 'morava', 'opavsko', 'jesenicko', 'tesinsko', 'tesinsko-pl'];
const CESKE_ZEME_1920 = ['cechy', 'chebsko', 'assko', 'morava', 'opavsko', 'jesenicko', 'tesinsko', 'hlucinsko', 'valticko', 'vitorazsko'];

const d = (druh: Druh, ...a: string[]) => a.map((x) => ({ a: x, d: druh }));

export type Vrstva = { a: string; d: Druh };
export type Stav = {
  id: string; od: number; titul: string; popis: string;
  vrstvy: Vrstva[]; popisky: Popisek[];
  zmeny?: { t: string; plus: boolean }[];
  legenda?: Partial<Record<Druh, string>>;
};

export const STAVY: Stav[] = [
  {
    id: 'slovane', od: 600, titul: 'Příchod Slovanů', popis: 'Slované sem přicházeli od 6. století. Žili v kmenech, společný stát ještě neměli.',
    vrstvy: d('priblizne', 'cechy', 'chebsko', 'kladsko', 'morava', 'opavsko', 'valticko', 'hlucinsko', 'jesenicko', 'tesinsko'),
    popisky: [L('SLOVANÉ')], legenda: { priblizne: 'Území Slovanů (přibližně)' },
  },
  {
    id: 'samo', od: 623, titul: 'Sámova říše', popis: 'Franský kupec Sámo spojil Slovany proti Avarům. Kde přesně jeho říše ležela, se neví, nejspíš v Čechách, na Moravě a v Dolních Rakousích.',
    vrstvy: [...d('priblizne', 'cechy', 'chebsko', 'kladsko', 'morava', 'opavsko', 'valticko', 'hlucinsko', 'jesenicko', 'tesinsko', 'weinviertel', 'budysinsko')],
    popisky: [L('SÁMOVA ŘÍŠE', 'asi 623–658')], legenda: { priblizne: 'Sámova říše (poloha nejistá)' },
  },
  {
    id: 'kmeny', od: 659, titul: 'Slovanské kmeny', popis: 'Po Sámově smrti se jeho říše rozpadla. Další dvě století tu žily slovanské kmeny pod vlastními knížaty.',
    vrstvy: d('priblizne', 'cechy', 'chebsko', 'kladsko', 'morava', 'opavsko', 'valticko', 'hlucinsko', 'jesenicko', 'tesinsko'),
    popisky: [L('ČEŠI'), L('MORAVA')], legenda: { priblizne: 'Území slovanských kmenů (přibližně)' },
  },
  {
    id: 'vm-833', od: 833, titul: 'Velká Morava', popis: 'Kníže Mojmír I. připojil Nitransko a vznikla Velká Morava, první velký slovanský stát ve střední Evropě.',
    vrstvy: [...d('jadro', 'morava', 'opavsko', 'valticko', 'zap-slovensko', 'weinviertel'), ...d('priblizne', 'cechy', 'chebsko', 'kladsko')],
    popisky: [L('VELKÁ MORAVA'), L('ČEŠI', undefined, true)], zmeny: [{ t: 'Nitransko 833', plus: true }],
    legenda: { jadro: 'Velká Morava', priblizne: 'Česká kmenová knížectví' },
  },
  {
    id: 'vm-871', od: 871, titul: 'Velká Morava za Svatopluka', popis: 'Svatopluk I. ovládl celé dnešní Slovensko a začal rozšiřovat říši na všechny strany.',
    vrstvy: [...d('jadro', 'morava', 'opavsko', 'valticko', 'slovensko', 'weinviertel'), ...d('priblizne', 'cechy', 'chebsko', 'kladsko')],
    popisky: [L('VELKÁ MORAVA', undefined, false, [19.1, 48.78]), L('ČEŠI', undefined, true)],
    legenda: { jadro: 'Velká Morava', priblizne: 'Česká knížectví' },
  },
  {
    id: 'vm-884', od: 884, titul: 'Velká Morava na vrcholu', popis: 'Svatopluk získal Panonii, Slezsko a území Vislanů kolem Krakova. Od roku 890 uznávala jeho svrchovanost i česká knížata.',
    vrstvy: [...d('jadro', 'morava', 'opavsko', 'valticko', 'slovensko', 'weinviertel'),
      ...d('priblizne', 'cechy', 'chebsko', 'kladsko', 'jesenicko', 'tesinsko', 'hlucinsko', ...SLEZSKO_PL, 'osvetimsko', 'svidnicko', 'krakovsko', 'panonie')],
    popisky: [L('VELKÁ MORAVA', undefined, false, [19.1, 48.78]), L('ČECHY', '890', true), L('SLEZSKO', undefined, true), L('VISLANÉ', undefined, true), L('PANONIE', '884', true)],
    zmeny: [{ t: 'Panonie 884', plus: true }, { t: 'Čechy 890', plus: true }],
    legenda: { jadro: 'Velká Morava', priblizne: 'Svatoplukova svrchovanost (přibližně)' },
  },
  {
    id: 'cechy-895', od: 895, titul: 'Čechy se odtrhly', popis: 'Česká knížata v čele se Spytihněvem se v Řezně poklonila východofranskému králi a odpojila se od Velké Moravy. Vládli Přemyslovci ze středních Čech, na východě Slavníkovci.',
    vrstvy: [...d('jadro', 'premyslovci-910'), ...d('priblizne', 'slavnikovci', 'kladsko'), ...d('ricce', 'morava', 'opavsko', 'valticko', 'slovensko', 'weinviertel')],
    popisky: [L('ČECHY'), L('SLAVNÍKOVCI', undefined, true), L('VELKÁ MORAVA', 'do asi 906', true)],
    legenda: { jadro: 'Přemyslovci', priblizne: 'Slavníkovci (přibližně)', ricce: 'Velká Morava' },
  },
  {
    id: 'cechy-907', od: 907, titul: 'Přemyslovci a Slavníkovci', popis: 'Velká Morava se pod nájezdy Maďarů rozpadla a těžiště se přesunulo do Čech. Přemyslovci vládli z Prahy, Slavníkovci z Libice.',
    vrstvy: [...d('jadro', 'premyslovci-910'), ...d('priblizne', 'slavnikovci', 'kladsko')],
    popisky: [L('ČECHY'), L('SLAVNÍKOVCI', undefined, true)], zmeny: [{ t: 'Velká Morava zanikla', plus: false }],
    legenda: { jadro: 'Přemyslovci', priblizne: 'Slavníkovci (přibližně)' },
  },
  {
    id: 'boleslav-965', od: 965, titul: 'Boleslavská říše', popis: 'Za Boleslava I. a Boleslava II. patřily Praze na čas i Morava, Slezsko a Krakovsko. Hranice tehdejších panství jsou jen přibližné.',
    vrstvy: [...d('jadro', 'premyslovci-910'), ...d('priblizne', 'slavnikovci', 'kladsko'),
      ...d('koruna', 'morava', 'opavsko', 'jesenicko', 'tesinsko', 'hlucinsko', ...SLEZSKO_PL, 'osvetimsko', 'svidnicko', 'krakovsko', 'sandomersko')],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLEZSKO'), L('KRAKOVSKO'), L('SLAVNÍKOVCI', undefined, true)],
    legenda: { jadro: 'Přemyslovci', koruna: 'Další země pod vládou Prahy (přibližně)', priblizne: 'Slavníkovci (přibližně)' },
  },
  {
    id: 'cechy-995', od: 995, titul: 'Celé Čechy pod Přemyslovci', popis: 'Boleslav II. dal vyvraždit Slavníkovce a ovládl celé Čechy. Slezsko a Krakovsko kolem té doby získali polští Piastovci.',
    vrstvy: [...d('jadro', ...CECHY), ...d('koruna', 'morava', 'opavsko', 'hlucinsko'), ...d('ztrata', ...SLEZSKO_PL, 'osvetimsko', 'svidnicko', 'krakovsko', 'sandomersko')],
    popisky: [L('ČECHY', '995'), L('MORAVA'), Z('Polsku asi 990', '', P['SLEZSKO'])],
    zmeny: [{ t: 'Slavníkovské panství 995', plus: true }, { t: 'Slezsko a Krakovsko Polsku', plus: false }],
  },
  {
    id: 'chrabry-1003', od: 1003, titul: 'Polský kníže v Praze', popis: 'Po sporech o trůn se Prahy na rok zmocnil polský kníže Boleslav Chrabrý. Pod jeho vládou byla i Morava, Slezsko a Krakovsko.',
    vrstvy: [...d('jadro', ...CECHY), ...d('unie', 'polsko', ...MALOPOLSKO, ...SLEZSKO_PL, 'svidnicko', 'morava', 'opavsko', 'jesenicko', 'tesinsko', 'hlucinsko', ...HORNI_LUZICE, 'dolni-luzice')],
    popisky: [L('ČECHY'), L('POLSKO'), L('MORAVA', undefined, true)],
    legenda: { unie: 'Polsko Boleslava Chrabrého (přibližně)' },
  },
  {
    id: 'cechy-1004', od: 1004, titul: 'Čechy bez Moravy', popis: 'Jaromír s německou pomocí vyhnal Poláky z Prahy. Morava ale zůstala polská.',
    vrstvy: [...d('jadro', ...CECHY), ...d('ztrata', 'morava', 'opavsko', 'hlucinsko')],
    popisky: [L('ČECHY'), Z('Polsku', '', P['MORAVA'])],
  },
  {
    id: 'cechy-morava-1029', od: 1029, titul: 'Čechy a Morava', popis: 'Oldřich a jeho syn Břetislav získali zpět Moravu. Od té doby tvoří Čechy a Morava jádro českého státu.',
    vrstvy: d('jadro', ...CECHY, 'morava', 'opavsko', 'hlucinsko'),
    popisky: [L('ČECHY'), L('MORAVA', '1029')], zmeny: [{ t: 'Morava 1029', plus: true }],
  },
  {
    id: 'luzice-1158', od: 1158, titul: 'Horní Lužice', popis: 'Vladislav II. dostal od císaře Fridricha Barbarossy královskou korunu a připadla mu i Horní Lužice kolem Budyšína. Přemyslovci ji drželi 95 let.',
    vrstvy: [...d('jadro', ...CECHY, 'morava', 'opavsko', 'hlucinsko'), ...d('koruna', ...HORNI_LUZICE)],
    popisky: [L('ČECHY'), L('MORAVA'), L('HORNÍ LUŽICE', '1158', true)], zmeny: [{ t: 'Horní Lužice 1158', plus: true }],
  },
  {
    id: 'otakar-1251', od: 1251, titul: 'Přemysl Otakar II. v Rakousích', popis: 'Mladý Přemysl Otakar získal Rakousy a sňatek s Markétou Babenberskou mu je pojistil. O dva roky později se stal českým králem.',
    vrstvy: [...d('jadro', ...CECHY, 'morava', 'opavsko', 'hlucinsko'), ...d('koruna', 'rakousy', ...HORNI_LUZICE)],
    popisky: [L('ČECHY'), L('MORAVA'), L('RAKOUSY', '1251'), L('HORNÍ LUŽICE', undefined, true)], zmeny: [{ t: 'Rakousy 1251', plus: true }],
  },
  {
    id: 'otakar-1253', od: 1253, titul: 'Přemysl Otakar II. králem', popis: 'Horní Lužici dostali braniborští markrabí jako věno české princezny. Přemyslu Otakarovi II. zůstaly Čechy, Morava a Rakousy.',
    vrstvy: [...d('jadro', ...CECHY_ZITAVA, 'morava', 'opavsko', 'hlucinsko'), ...d('koruna', 'rakousy'), ...d('ztrata', ...LUZICE_1329)],
    popisky: [L('ČECHY'), L('MORAVA'), L('RAKOUSY', '1251'), Z('Braniborsku 1253', '', P['HORNÍ LUŽICE'])], zmeny: [{ t: 'Horní Lužice 1253', plus: false }],
  },
  {
    id: 'otakar-1261', od: 1261, titul: 'Štýrsko', popis: 'Po vítězství nad Uhry u Kressenbrunnu v roce 1260 získal Přemysl Otakar II. Štýrsko.',
    vrstvy: [...d('jadro', ...CECHY_ZITAVA, 'morava', 'opavsko', 'hlucinsko'), ...d('koruna', 'rakousy', 'styrsko')],
    popisky: [L('ČECHY'), L('MORAVA'), L('RAKOUSY', '1251', true), L('ŠTÝRSKO', '1261')], zmeny: [{ t: 'Štýrsko 1261', plus: true }],
  },
  {
    id: 'otakar-1266', od: 1266, titul: 'Chebsko', popis: 'Přemysl Otakar II. získal i Chebsko na západě Čech.',
    vrstvy: [...d('jadro', ...CECHY_ZITAVA, 'morava', 'opavsko', 'hlucinsko'), ...d('koruna', 'rakousy', 'styrsko', 'chebsko')],
    popisky: [L('ČECHY'), L('MORAVA'), L('RAKOUSY', undefined, true), L('ŠTÝRSKO', undefined, true), L('CHEBSKO', '1266', true)], zmeny: [{ t: 'Chebsko 1266', plus: true }],
  },
  {
    id: 'otakar-1269', od: 1269, titul: 'Od Krkonoš až k Jadranu', popis: 'Podle dohody s korutanským vévodou Oldřichem získal po jeho smrti Korutany a Kraňsko a jako generální kapitán spravoval i Furlansko. Král železný a zlatý vládl od Krkonoš až k Jadranu.',
    vrstvy: [...d('jadro', ...CECHY_ZITAVA, 'morava', 'opavsko', 'hlucinsko'), ...d('koruna', 'rakousy', 'styrsko', 'chebsko', 'korutany', 'kransko'), ...d('priblizne', 'furlansko')],
    popisky: [L('ČECHY'), L('MORAVA'), L('RAKOUSY', undefined, true), L('ŠTÝRSKO', undefined, true), L('KORUTANY', '1269'), L('KRAŇSKO', '1269'), L('FURLANSKO', 'správa', true)],
    zmeny: [{ t: 'Korutany a Kraňsko 1269', plus: true }], legenda: { priblizne: 'Spravované území (přibližně)' },
  },
  {
    id: 'otakar-1273', od: 1273, titul: 'Spor s Rudolfem Habsburským', popis: 'Říšští kurfiřti zvolili římským králem Rudolfa Habsburského. Přemysl Otakar II. ho odmítl uznat a Rudolf mu začal brát alpské země.',
    vrstvy: [...d('jadro', ...CECHY_ZITAVA, 'morava', 'opavsko', 'hlucinsko'), ...d('koruna', 'rakousy', 'styrsko', 'chebsko', 'korutany', 'kransko')],
    popisky: [L('ČECHY'), L('MORAVA'), L('RAKOUSY', undefined, true), L('ŠTÝRSKO', undefined, true), L('KORUTANY', undefined, true), L('KRAŇSKO', undefined, true)],
  },
  {
    id: 'otakar-1276', od: 1276, titul: 'O všechno přišel', popis: 'Vídeňským mírem musel Přemysl Otakar II. vydat Rakousy, Štýrsko, Korutany, Kraňsko i Chebsko. O dva roky později padl na Moravském poli.',
    vrstvy: [...d('jadro', ...CECHY_ZITAVA, 'morava', 'opavsko', 'hlucinsko'), ...d('ztrata', 'rakousy', 'styrsko', 'chebsko', 'korutany', 'kransko')],
    popisky: [L('ČECHY'), L('MORAVA'), Z('Habsburkům 1276', '', [15.0, 47.6])], zmeny: [{ t: 'Alpské země a Chebsko 1276', plus: false }],
  },
  {
    id: 'vaclav2-1291', od: 1291, titul: 'Václav II. a Krakov', popis: 'Václav II. bohatl na kutnohorském stříbře. Získal Krakovsko a Sandoměřsko a lenní hold mu složila hornoslezská knížata.',
    vrstvy: [...d('jadro', ...CECHY_ZITAVA, 'morava', 'opavsko', 'hlucinsko'), ...d('koruna', 'krakovsko', 'sandomersko', 'podkarpatsko-zapad', 'horni-slezsko', 'tesinsko-pl', 'tesinsko', 'osvetimsko')],
    popisky: [L('ČECHY'), L('MORAVA'), L('KRAKOVSKO', '1291'), L('HORNÍ SLEZSKO', '1289', true)], zmeny: [{ t: 'Krakovsko 1291', plus: true }, { t: 'Horní Slezsko 1289', plus: true }],
  },
  {
    id: 'vaclav2-1300', od: 1300, titul: 'Václav II. polským králem', popis: 'V Hnězdně byl Václav II. korunován polským králem. Česko a Polsko měly společného panovníka.',
    vrstvy: [...d('jadro', ...CECHY_ZITAVA, 'morava', 'opavsko', 'hlucinsko'), ...d('koruna', 'horni-slezsko', 'tesinsko-pl', 'tesinsko', 'osvetimsko'), ...d('unie', 'polsko-1300')],
    popisky: [L('ČECHY'), L('MORAVA'), L('POLSKO', '1300')], zmeny: [{ t: 'Polsko 1300', plus: true }],
  },
  {
    id: 'vaclav3-1301', od: 1301, titul: 'Tři koruny', popis: 'Syn Václava II. dostal v jedenácti letech uherskou korunu. Přemyslovci vládli Čechám, Polsku i Uhrám.',
    vrstvy: [...d('jadro', ...CECHY_ZITAVA, 'morava', 'opavsko', 'hlucinsko'), ...d('koruna', 'horni-slezsko', 'tesinsko-pl', 'tesinsko', 'osvetimsko'), ...d('unie', 'polsko-1300', ...UHRY)],
    popisky: [L('ČECHY'), L('MORAVA'), L('POLSKO', '1300'), L('UHRY', '1301')], zmeny: [{ t: 'Uhry 1301', plus: true }],
  },
  {
    id: 'vaclav3-1305', od: 1305, titul: 'Konec v Uhrách', popis: 'Václav III. se uherské koruny vzdal. Zůstalo mu Polsko, kam se chystal táhnout.',
    vrstvy: [...d('jadro', ...CECHY_ZITAVA, 'morava', 'opavsko', 'hlucinsko'), ...d('koruna', 'horni-slezsko', 'tesinsko-pl', 'tesinsko', 'osvetimsko'), ...d('unie', 'polsko-1300'), ...d('ztrata', ...UHRY)],
    popisky: [L('ČECHY'), L('MORAVA'), L('POLSKO'), Z('Uhry 1305', '', P['UHRY'])], zmeny: [{ t: 'Uhry 1305', plus: false }],
  },
  {
    id: 'konec-premyslovcu', od: 1306, titul: 'Konec Přemyslovců', popis: 'Václava III. zavraždili v Olomouci. Polsko se odtrhlo a o český trůn se čtyři roky přetahovali Habsburkové a Korutanci.',
    vrstvy: [...d('jadro', ...CECHY_ZITAVA, 'morava', 'opavsko', 'hlucinsko'), ...d('ztrata', 'polsko-1300', 'horni-slezsko', 'tesinsko-pl', 'tesinsko', 'osvetimsko')],
    popisky: [L('ČECHY'), L('MORAVA'), Z('Polsko 1306', '', P['POLSKO'])], zmeny: [{ t: 'Polsko 1306', plus: false }],
  },
  {
    id: 'jan-1310', od: 1310, titul: 'Lucemburkové', popis: 'Čtrnáctiletý Jan Lucemburský si vzal Elišku Přemyslovnu a s ní i českou korunu.',
    vrstvy: d('jadro', ...CECHY_ZITAVA, 'morava', 'opavsko', 'hlucinsko'),
    popisky: [L('ČECHY'), L('MORAVA')],
  },
  {
    id: 'jan-1319', od: 1319, titul: 'Budyšínsko', popis: 'Jan Lucemburský připojil Budyšínsko, první část Horní Lužice.',
    vrstvy: [...d('jadro', ...CECHY, 'morava', 'opavsko', 'hlucinsko'), ...d('koruna', 'budysinsko')],
    popisky: [L('ČECHY'), L('MORAVA'), L('BUDYŠÍNSKO', '1319', true)], zmeny: [{ t: 'Budyšínsko 1319', plus: true }],
  },
  {
    id: 'jan-1322', od: 1322, titul: 'Chebsko', popis: 'Chebsko dostal Jan Lucemburský do zástavy od římského krále Ludvíka Bavora. Už nikdy ho nevydal.',
    vrstvy: [...d('jadro', ...CECHY, 'morava', 'opavsko', 'hlucinsko'), ...d('koruna', 'budysinsko', 'chebsko')],
    popisky: [L('ČECHY'), L('MORAVA'), L('BUDYŠÍNSKO', '1319', true), L('CHEBSKO', '1322', true)], zmeny: [{ t: 'Chebsko 1322', plus: true }],
  },
  {
    id: 'jan-1329', od: 1329, titul: 'Slezsko a Zhořelecko', popis: 'Slezská knížata jedno po druhém přijímala Jana Lucemburského za pána. Přibylo i Zhořelecko, takže celá Horní Lužice patřila k Čechám.',
    vrstvy: [...d('jadro', ...CECHY, 'morava', 'chebsko'), ...d('koruna', ...SLEZSKO_1335, ...LUZICE_1329)],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLEZSKO', '1327–1335'), L('HORNÍ LUŽICE', '1329', true)], zmeny: [{ t: 'Slezská knížectví', plus: true }, { t: 'Zhořelecko 1329', plus: true }],
  },
  {
    id: 'jan-1335', od: 1335, titul: 'Slezsko natrvalo', popis: 'V Trenčíně se polský král vzdal nároků na Slezsko a Jan Lucemburský na polskou korunu.',
    vrstvy: [...d('jadro', ...CECHY, 'morava', 'chebsko'), ...d('koruna', ...SLEZSKO_1335, ...LUZICE_1329)],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLEZSKO', '1335'), L('HORNÍ LUŽICE', '1329', true)],
  },
  {
    id: 'karel-1353', od: 1353, titul: 'Nové Čechy', popis: 'Karel IV. nakoupil v Horní Falci panství, kterým se dnes říká Nové Čechy. Sahala až k Norimberku.',
    vrstvy: [...d('jadro', ...CECHY, 'morava', 'chebsko'), ...d('koruna', ...SLEZSKO_1335, ...HORNI_LUZICE, 'nove-cechy')],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLEZSKO'), L('HORNÍ LUŽICE', undefined, true), L('NOVÉ ČECHY', '1353', true)], zmeny: [{ t: 'Nové Čechy 1353', plus: true }],
  },
  {
    id: 'karel-1367', od: 1367, titul: 'Dolní Lužice', popis: 'Karel IV. koupil Dolní Lužici. A po smrti Bolka II. připadlo Koruně i Svídnicko-javorské knížectví, věno jeho třetí ženy Anny Svídnické.',
    vrstvy: [...d('jadro', ...CECHY, 'morava', 'chebsko'), ...d('koruna', ...SLEZSKO_1368, ...LUZICE, 'nove-cechy')],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLEZSKO'), L('HORNÍ LUŽICE', undefined, true), L('DOLNÍ LUŽICE', '1367', true), L('NOVÉ ČECHY', undefined, true)],
    zmeny: [{ t: 'Dolní Lužice 1367', plus: true }, { t: 'Svídnicko 1368', plus: true }],
  },
  {
    id: 'karel-1373', od: 1373, titul: 'Braniborsko', popis: 'Za půl milionu zlatých koupil Karel IV. Braniborsko. Na oplátku vrátil Bavorům Nové Čechy.',
    vrstvy: [...d('jadro', ...CECHY, 'morava', 'chebsko'), ...d('koruna', ...SLEZSKO_1368, ...LUZICE, 'braniborsko'), ...d('ztrata', 'nove-cechy')],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLEZSKO'), L('LUŽICE', undefined, true), L('BRANIBORSKO', '1373'), Z('Bavorsku 1373', '', [11.6, 49.45])],
    zmeny: [{ t: 'Braniborsko 1373', plus: true }, { t: 'Nové Čechy 1373', plus: false }],
  },
  {
    id: 'zikmund-1415', od: 1415, titul: 'Braniborsko v zástavě', popis: 'Zikmund Lucemburský dal Braniborsko do zástavy Hohenzollernům. Koruně se už nevrátilo.',
    vrstvy: [...d('jadro', ...CECHY, 'morava', 'chebsko'), ...d('koruna', ...SLEZSKO_1368, ...LUZICE), ...d('ztrata', 'braniborsko')],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLEZSKO'), L('LUŽICE', undefined, true), Z('Hohenzollernům 1415', '', P['BRANIBORSKO'])],
    zmeny: [{ t: 'Braniborsko 1415', plus: false }],
  },
  {
    id: 'husite', od: 1419, titul: 'Husitské války', popis: 'Po upálení Jana Husa a první pražské defenestraci vypukly husitské války. Husité odrazili pět křížových výprav a vojsko táhlo až k Baltu.',
    vrstvy: [...d('jadro', ...CECHY, 'morava', 'chebsko'), ...d('koruna', ...SLEZSKO_1368, ...LUZICE)],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLEZSKO'), L('LUŽICE', undefined, true)],
  },
  {
    id: 'koruna-1437', od: 1437, titul: 'Země Koruny české', popis: 'Lucemburkové vymřeli po meči. Koruna zůstala spojená, ale na trůnu se střídali Habsburkové a domácí šlechta.',
    vrstvy: [...d('jadro', ...CECHY, 'morava', 'chebsko'), ...d('koruna', ...SLEZSKO_1368, ...LUZICE)],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLEZSKO'), L('LUŽICE', undefined, true)],
  },
  {
    id: 'jiri-1458', od: 1458, titul: 'Jiří z Poděbrad', popis: 'Sněm zvolil králem domácího šlechtice. Osvětimské knížectví na východě Slezska koupil v roce 1457 polský král.',
    vrstvy: [...d('jadro', ...CECHY, 'morava', 'chebsko'), ...d('koruna', ...SLEZSKO_1457, ...LUZICE), ...d('ztrata', 'osvetimsko')],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLEZSKO'), L('LUŽICE', undefined, true), Z('Polsku 1457', '', [19.6, 49.72])], zmeny: [{ t: 'Osvětimsko 1457', plus: false }],
  },
  {
    id: 'dva-krale', od: 1469, titul: 'Dva čeští králové', popis: 'Uherský král Matyáš Korvín se dal zvolit českým králem a obsadil Moravu, Slezsko a Lužici. Skoro dvacet let měly české země dva krále.',
    vrstvy: [...d('jadro', ...CECHY, 'chebsko'), ...d('cizi', 'morava', ...SLEZSKO_1457, ...LUZICE)],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLEZSKO'), L('LUŽICE', undefined, true)],
    legenda: { cizi: 'Pod vládou Matyáše Korvína' }, zmeny: [{ t: 'Morava, Slezsko, Lužice Matyášovi', plus: false }],
  },
  {
    id: 'jagellonci-1490', od: 1490, titul: 'Jagellonci a Uhry', popis: 'Po Matyášově smrti získal Vladislav Jagellonský zpět vedlejší země i uherskou korunu a přestěhoval se do Budína.',
    vrstvy: [...d('jadro', ...CECHY, 'morava', 'chebsko'), ...d('koruna', ...SLEZSKO_1482, ...LUZICE), ...d('unie', ...UHRY)],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLEZSKO'), L('LUŽICE', undefined, true), L('UHRY', '1490')], zmeny: [{ t: 'Uhry 1490', plus: true }],
  },
  {
    id: 'habsburkove-1526', od: 1526, titul: 'Habsburkové', popis: 'Po smrti Ludvíka u Moháče zvolila šlechta králem Ferdinanda Habsburského. Země Koruny české se staly součástí habsburské monarchie.',
    vrstvy: [...d('jadro', ...CECHY, 'morava', 'chebsko'), ...d('koruna', ...SLEZSKO_1482, ...LUZICE)],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLEZSKO'), L('LUŽICE', undefined, true)], legenda: { ricce: 'Další habsburské země' },
  },
  {
    id: 'luzice-1635', od: 1635, titul: 'Lužice Sasku', popis: 'Pražským mírem připadly obě Lužice saskému kurfiřtovi. Česká koruna o ně přišla natrvalo.',
    vrstvy: [...d('jadro', ...CECHY, 'morava', 'chebsko'), ...d('koruna', ...SLEZSKO_1482), ...d('ztrata', ...LUZICE)],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLEZSKO'), Z('Sasku 1635', '', P['LUŽICE'])], legenda: { ricce: 'Další habsburské země' },
    zmeny: [{ t: 'Horní a Dolní Lužice 1635', plus: false }],
  },
  {
    id: 'uhry-1699', od: 1699, titul: 'Celé Uhry', popis: 'Po obléhání Vídně Habsburkové vytlačili Turky a Karlovickým mírem získali celé Uhry.',
    vrstvy: [...d('jadro', ...CECHY, 'morava', 'chebsko'), ...d('koruna', ...SLEZSKO_1482)],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLEZSKO'), L('UHRY', '1699', true)], legenda: { ricce: 'Další habsburské země' },
  },
  {
    id: 'banat-1718', od: 1718, titul: 'Habsburská monarchie', popis: 'Habsburkové získali i Banát. Monarchie sahala od Čech po Sedmihradsko.',
    vrstvy: [...d('jadro', ...CECHY, 'morava', 'chebsko'), ...d('koruna', ...SLEZSKO_1482)],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLEZSKO'), L('UHRY', undefined, true)], legenda: { ricce: 'Další habsburské země' },
  },
  {
    id: 'slezsko-1742', od: 1742, titul: 'Slezsko Prusku', popis: 'Marie Terezie prohrála válku s pruským králem Fridrichem II. Většina Slezska, Kladsko i Hlučínsko připadly Prusku. Zbylo jen Rakouské Slezsko.',
    vrstvy: [...d('jadro', ...CESKE_ZEME_1742), ...d('ztrata', 'horni-slezsko', 'dolni-slezsko', 'svidnicko', 'kladsko', 'hlucinsko')],
    popisky: [L('ČECHY'), L('MORAVA'), Z('Prusku 1742', '', P['SLEZSKO'])], legenda: { ricce: 'Další habsburské země' },
    zmeny: [{ t: 'Slezsko, Kladsko a Hlučínsko 1742', plus: false }],
  },
  {
    id: 'halic-1772', od: 1772, titul: 'Halič', popis: 'Při prvním dělení Polska získali Habsburkové Halič.',
    vrstvy: [...d('jadro', ...CESKE_ZEME_1742), ...d('ztrata', 'horni-slezsko', 'dolni-slezsko', 'svidnicko', 'kladsko', 'hlucinsko')],
    popisky: [L('ČECHY'), L('MORAVA'), L('HALIČ', '1772', true)], legenda: { ricce: 'Další habsburské země' },
  },
  {
    id: 'assko-1775', od: 1775, titul: 'Ašsko', popis: 'K Čechám se definitivně připojilo Ašsko, poslední kousek dnešního Česka. Habsburkové získali i Bukovinu.',
    vrstvy: d('jadro', ...CESKE_ZEME_1742, 'assko'),
    popisky: [L('ČECHY'), L('MORAVA')], legenda: { ricce: 'Další habsburské země' }, zmeny: [{ t: 'Ašsko 1775', plus: true }],
  },
  {
    id: 'cisarstvi-1815', od: 1815, titul: 'Rakouské císařství', popis: 'Habsburkové se v roce 1804 prohlásili rakouskými císaři. Po Vídeňském kongresu získali Benátsko, Lombardii, Dalmácii i Salcbursko.',
    vrstvy: d('jadro', ...CESKE_ZEME_1742, 'assko'),
    popisky: [L('ČECHY'), L('MORAVA')], legenda: { ricce: 'Rakouské císařství' },
  },
  {
    id: 'lombardie-1859', od: 1859, titul: 'Ztráta Lombardie', popis: 'Po prohrané válce s Francií a Sardinií přišli Habsburkové o Lombardii.',
    vrstvy: d('jadro', ...CESKE_ZEME_1742, 'assko'),
    popisky: [L('ČECHY'), L('MORAVA')], legenda: { ricce: 'Rakouské císařství' },
  },
  {
    id: 'valka-1866', od: 1866, titul: 'Prusko-rakouská válka', popis: 'Rozhodující bitva se odehrála u Hradce Králové. Rakousko prohrálo a přišlo o Benátsko.',
    vrstvy: d('jadro', ...CESKE_ZEME_1742, 'assko'),
    popisky: [L('ČECHY'), L('MORAVA')], legenda: { ricce: 'Rakouské císařství' },
  },
  {
    id: 'ru-1867', od: 1867, titul: 'Rakousko-Uhersko', popis: 'Monarchie se rozdělila na rakouskou a uherskou část se společným panovníkem. Češi rovnoprávnost s Uhry nezískali.',
    vrstvy: d('jadro', ...CESKE_ZEME_1742, 'assko'),
    popisky: [L('ČECHY'), L('MORAVA')], legenda: { ricce: 'Rakousko-Uhersko' },
  },
  {
    id: 'bosna-1878', od: 1878, titul: 'Bosna', popis: 'Rakousko-Uhersko obsadilo Bosnu a Hercegovinu, v roce 1908 ji připojilo.',
    vrstvy: d('jadro', ...CESKE_ZEME_1742, 'assko'),
    popisky: [L('ČECHY'), L('MORAVA')], legenda: { ricce: 'Rakousko-Uhersko' },
  },
  {
    id: 'csr-1918', od: 1918, titul: 'Vznik Československa', popis: '28. října 1918 vzniklo Československo. České země se spojily se Slovenskem a skončila vláda Habsburků.',
    vrstvy: [...d('jadro', ...CESKE_ZEME_1742, 'assko'), ...d('koruna', 'slovensko')],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLOVENSKO', '1918')], legenda: { jadro: 'České země', koruna: 'Další části Československa' },
    zmeny: [{ t: 'Slovensko 1918', plus: true }],
  },
  {
    id: 'csr-1919', od: 1919, titul: 'Podkarpatská Rus', popis: 'K Československu se připojila Podkarpatská Rus. Nejvýchodnější konec státu ležel blíž Černému moři než Praze.',
    vrstvy: [...d('jadro', ...CESKE_ZEME_1742, 'assko'), ...d('koruna', 'slovensko', 'podkarpatska')],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLOVENSKO'), L('PODKARPATSKÁ RUS', '1919', true)], legenda: { jadro: 'České země', koruna: 'Další části Československa' },
    zmeny: [{ t: 'Podkarpatská Rus 1919', plus: true }],
  },
  {
    id: 'csr-1920', od: 1920, titul: 'První republika', popis: 'Mírové smlouvy přidaly Hlučínsko, Valticko a Vitorazsko a rozdělily Těšínsko s Polskem. Hranice českých zemí byly skoro stejné jako dnes.',
    vrstvy: [...d('jadro', ...CESKE_ZEME_1920), ...d('koruna', 'slovensko', 'podkarpatska')],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLOVENSKO'), L('PODKARPATSKÁ RUS', undefined, true), L('HLUČÍNSKO', '1920', true)], legenda: { jadro: 'České země', koruna: 'Další části Československa' },
    zmeny: [{ t: 'Hlučínsko, Valticko, Vitorazsko 1920', plus: true }, { t: 'Polská část Těšínska', plus: false }],
  },
  {
    id: 'mnichov-1938', od: 1938, titul: 'Mnichovská dohoda', popis: 'Velmoci v Mnichově rozhodly, že pohraničí připadne Německu. Polsko zabralo Zaolží a Maďarsko jih Slovenska.',
    vrstvy: [...d('jadro', 'protektorat'), ...d('koruna', 'slovensko', 'podkarpatska'), ...d('ztrata', 'sudety', 'zaolzi', 'jizni-slovensko')],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLOVENSKO'), Z('Německu 1938', '', P['SUDETY']), Z('Polsku', '', P['ZAOLŽÍ']), Z('Maďarsku', '', P['JIŽNÍ SLOVENSKO'])],
    legenda: { jadro: 'České země', koruna: 'Další části Československa' }, zmeny: [{ t: 'Pohraničí Německu', plus: false }, { t: 'Zaolží Polsku', plus: false }, { t: 'Jih Slovenska Maďarsku', plus: false }],
  },
  {
    id: 'protektorat-1939', od: 1939, titul: 'Protektorát Čechy a Morava', popis: '15. března 1939 obsadila zbytek českých zemí německá armáda. Slovensko vyhlásilo samostatný stát pod vlivem Německa.',
    vrstvy: d('cizi', 'protektorat'),
    popisky: [L('PROTEKTORÁT'), L('SUDETY', undefined, true)], legenda: { cizi: 'Protektorát pod německou okupací' },
  },
  {
    id: 'csr-1945', od: 1945, titul: 'Obnovené Československo', popis: 'Po válce se obnovilo Československo v předválečných hranicích, jen bez Podkarpatské Rusi, kterou získal Sovětský svaz.',
    vrstvy: [...d('jadro', ...CESKE_ZEME_1920), ...d('koruna', 'slovensko'), ...d('ztrata', 'podkarpatska')],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLOVENSKO'), Z('SSSR 1945', '', P['PODKARPATSKÁ RUS'])], legenda: { jadro: 'České země', koruna: 'Slovensko' },
    zmeny: [{ t: 'Pohraničí zpět 1945', plus: true }, { t: 'Podkarpatská Rus SSSR', plus: false }],
  },
  {
    id: 'komunismus-1948', od: 1948, titul: 'Komunistické Československo', popis: 'V únoru 1948 převzala moc komunistická strana. Na čtyřicet let skončila demokracie.',
    vrstvy: [...d('jadro', ...CESKE_ZEME_1920), ...d('koruna', 'slovensko')],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLOVENSKO')], legenda: { jadro: 'České země', koruna: 'Slovensko' },
  },
  {
    id: 'federace-1969', od: 1969, titul: 'Česká a Slovenská socialistická republika', popis: 'Od roku 1969 bylo Československo federací dvou republik.',
    vrstvy: [...d('jadro', ...CESKE_ZEME_1920), ...d('koruna', 'slovensko')],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLOVENSKO')], legenda: { jadro: 'Česká socialistická republika', koruna: 'Slovenská socialistická republika' },
  },
  {
    id: 'svoboda-1989', od: 1989, titul: 'Sametová revoluce', popis: 'Po listopadu 1989 se vrátila demokracie. Od roku 1990 se stát jmenoval Česká a Slovenská Federativní Republika.',
    vrstvy: [...d('jadro', ...CESKE_ZEME_1920), ...d('koruna', 'slovensko')],
    popisky: [L('ČECHY'), L('MORAVA'), L('SLOVENSKO')], legenda: { jadro: 'Česká republika', koruna: 'Slovenská republika' },
  },
  {
    id: 'cr-1993', od: 1993, titul: 'Česká republika', popis: '1. ledna 1993 se Československo pokojně rozdělilo a vznikla samostatná Česká republika.',
    vrstvy: d('jadro', ...CESKE_ZEME_1920),
    popisky: [L('ČECHY'), L('MORAVA')], legenda: { jadro: 'Česká republika' }, zmeny: [{ t: 'Slovensko samostatné', plus: false }],
  },
];

// Muté popisky sousedů (jen když stejný název není v popiscích stavu)
export const SOUSEDE: { t: string; poz: [number, number]; od: number; do: number }[] = [
  { t: 'SLOVANSKÉ KMENY', poz: [18.9, 51.9], od: 600, do: 965 },
  { t: 'FRANSKÁ ŘÍŠE', poz: [10.0, 50.4], od: 600, do: 842 },
  { t: 'AVAŘI', poz: [18.6, 46.9], od: 600, do: 795 },
  { t: 'VÝCHODOFRANSKÁ ŘÍŠE', poz: [10.0, 50.4], od: 843, do: 961 },
  { t: 'BAVORSKO', poz: [12.2, 48.6], od: 600, do: 1917 },
  { t: 'MAĎAŘI', poz: [19.2, 46.9], od: 896, do: 999 },
  { t: 'SVATÁ ŘÍŠE ŘÍMSKÁ', poz: [10.1, 50.8], od: 962, do: 1805 },
  { t: 'NĚMECKÉ STÁTY', poz: [9.8, 51.4], od: 1806, do: 1870 },
  { t: 'MÍŠEŇ', poz: [13.15, 51.1], od: 965, do: 1422 },
  { t: 'SASKO', poz: [13.0, 51.1], od: 1423, do: 1870 },
  { t: 'BRANIBORSKO', poz: [13.0, 52.35], od: 1157, do: 1700 },
  { t: 'PRUSKO', poz: [15.4, 52.55], od: 1701, do: 1741 },
  { t: 'PRUSKO', poz: [16.4, 51.35], od: 1742, do: 1870 },
  { t: 'HORNÍ FALC', poz: [12.0, 49.35], od: 1329, do: 1627 },
  { t: 'POLSKO', poz: [19.1, 52.1], od: 966, do: 1137 },
  { t: 'POLSKÁ KNÍŽECTVÍ', poz: [19.1, 52.1], od: 1138, do: 1319 },
  { t: 'POLSKO', poz: [19.1, 52.1], od: 1320, do: 1568 },
  { t: 'POLSKO-LITVA', poz: [20.4, 52.0], od: 1569, do: 1771 },
  { t: 'POLSKO', poz: [20.0, 51.9], od: 1772, do: 1794 },
  { t: 'VARŠAVSKÉ VÉVODSTVÍ', poz: [19.6, 51.9], od: 1807, do: 1814 },
  { t: 'RUSKO', poz: [19.9, 51.6], od: 1815, do: 1917 },
  { t: 'SVÍDNICKO', poz: [16.2, 50.95], od: 1327, do: 1367 },
  { t: 'POMOŘANSKO', poz: [15.7, 53.9], od: 1181, do: 1647 },
  { t: 'ŘÁD NĚMECKÝCH RYTÍŘŮ', poz: [20.7, 53.95], od: 1240, do: 1524 },
  { t: 'LITVA', poz: [24.6, 53.4], od: 1250, do: 1568 },
  { t: 'KYJEVSKÁ RUS', poz: [25.0, 50.9], od: 980, do: 1198 },
  { t: 'HALIČ-VOLYŇ', poz: [24.2, 50.0], od: 1199, do: 1339 },
  { t: 'RAKOUSY', poz: [15.2, 48.25], od: 976, do: 1917 },
  { t: 'ŠTÝRSKO', poz: [15.1, 47.25], od: 1056, do: 1281 },
  { t: 'KORUTANY', poz: [13.8, 46.75], od: 976, do: 1334 },
  { t: 'TYROLSKO', poz: [11.4, 47.1], od: 1140, do: 1362 },
  { t: 'SALCBURSKO', poz: [13.1, 47.4], od: 976, do: 1804 },
  { t: 'UHRY', poz: [19.3, 47.2], od: 1000, do: 1540 },
  { t: 'UHRY', poz: [18.3, 48.45], od: 1541, do: 1698 },
  { t: 'UHRY', poz: [19.6, 47.3], od: 1699, do: 1917 },
  { t: 'OSMANSKÁ ŘÍŠE', poz: [19.4, 46.6], od: 1541, do: 1698 },
  { t: 'OSMANSKÁ ŘÍŠE', poz: [19.8, 44.3], od: 1463, do: 1540 },
  { t: 'OSMANSKÁ ŘÍŠE', poz: [18.4, 44.2], od: 1699, do: 1877 },
  { t: 'SEDMIHRADSKO', poz: [24.0, 46.5], od: 1541, do: 1698 },
  { t: 'CHORVATSKO', poz: [16.6, 45.4], od: 925, do: 1101 },
  { t: 'BENÁTKY', poz: [12.0, 45.65], od: 1405, do: 1796 },
  { t: 'BYZANTSKÁ ŘÍŠE', poz: [22.4, 43.8], od: 1018, do: 1185 },
  { t: 'BULHARSKÁ ŘÍŠE', poz: [22.6, 44.0], od: 830, do: 1017 },
  { t: 'BOSNA', poz: [17.9, 44.2], od: 1200, do: 1462 },
  { t: 'SRBSKO', poz: [20.8, 44.0], od: 1220, do: 1458 },
  { t: 'VALAŠSKO', poz: [25.2, 44.7], od: 1363, do: 1858 },
  { t: 'RUMUNSKO', poz: [25.0, 44.9], od: 1859, do: 2100 },
  { t: 'NĚMECKÁ ŘÍŠE', poz: [11.6, 51.5], od: 1871, do: 1917 },
  { t: 'NĚMECKO', poz: [11.8, 51.4], od: 1918, do: 1948 },
  { t: 'NDR', poz: [12.6, 51.75], od: 1949, do: 1989 },
  { t: 'SRN', poz: [10.2, 49.9], od: 1949, do: 1989 },
  { t: 'NĚMECKO', poz: [11.8, 51.0], od: 1990, do: 2100 },
  { t: 'RAKOUSKO', poz: [14.7, 47.6], od: 1918, do: 1937 },
  { t: 'RAKOUSKO', poz: [14.7, 47.6], od: 1945, do: 2100 },
  { t: 'MAĎARSKO', poz: [19.2, 47.1], od: 1918, do: 2100 },
  { t: 'POLSKO', poz: [19.1, 51.9], od: 1918, do: 1938 },
  { t: 'GENERÁLNÍ GOUVERNEMENT', poz: [20.9, 51.2], od: 1939, do: 1944 },
  { t: 'POLSKO', poz: [18.9, 51.9], od: 1945, do: 2100 },
  { t: 'SLOVENSKÝ ŠTÁT', poz: [19.4, 48.85], od: 1939, do: 1944 },
  { t: 'SLOVENSKO', poz: [19.4, 48.72], od: 1993, do: 2100 },
  { t: 'SSSR', poz: [25.4, 51.6], od: 1922, do: 1938 },
  { t: 'SSSR', poz: [24.6, 49.6], od: 1939, do: 1991 },
  { t: 'UKRAJINA', poz: [24.4, 49.6], od: 1992, do: 2100 },
  { t: 'ITÁLIE', poz: [11.0, 45.2], od: 1861, do: 2100 },
  { t: 'ŠVÝCARSKO', poz: [8.3, 46.9], od: 1500, do: 2100 },
  { t: 'FRANCIE', poz: [6.2, 47.6], od: 1700, do: 2100 },
  { t: 'JUGOSLÁVIE', poz: [17.6, 45.3], od: 1918, do: 1991 },
  { t: 'SLOVINSKO', poz: [14.8, 46.05], od: 1992, do: 2100 },
  { t: 'CHORVATSKO', poz: [16.6, 45.6], od: 1992, do: 2100 },
  { t: 'SRBSKO', poz: [20.3, 45.2], od: 1992, do: 2100 },
  { t: 'DÁNSKO', poz: [9.4, 55.6], od: 936, do: 2100 },
];

// ---------------------------------------------------------------- panovníci a hlavy státu
export type Vladce = {
  id: string; jmeno: string; titul: string; od: number; do: number; rod: string; sidlo?: string; wiki: string; text: string;
  // vládl souběžně s jiným (protikrál), ukáže se jako druhý
  vedlejsi?: boolean;
  // skutečné letopočty vlády pro zobrazení. Pole od a do říkají jen to, koho mapa v kterém roce ukáže
  // (v roce změny už nového), proto u většiny panovníků do končí o rok dřív. Bez tohoto pole platí od–do.
  vlada?: string;
};
export const VLADCI: Vladce[] = [
  { id: 'samo', jmeno: 'Sámo', titul: 'vládce Slovanů', od: 623, do: 658, rod: 'samo', wiki: 'Sámo', text: 'Franský kupec, kterého si Slované zvolili za vůdce proti Avarům. Kolem roku 631 porazil u Wogastisburgu i franské vojsko. Podle kroniky měl dvanáct žen, dvacet dva synů a patnáct dcer.' },
  { id: 'mojmir1', jmeno: 'Mojmír I.', titul: 'kníže', od: 833, do: 846, rod: 'mojmirovci', sidlo: 'Mikulčice', wiki: 'Mojmír I.', text: 'První známý kníže Velké Moravy. Kolem roku 833 vyhnal z Nitry knížete Pribinu a spojil obě knížectví.' },
  { id: 'rostislav', jmeno: 'Rostislav', titul: 'kníže', od: 846, do: 870, rod: 'mojmirovci', sidlo: 'Mikulčice', wiki: 'Rostislav', text: 'Pozval z Byzance Konstantina a Metoděje, aby šířili křesťanství ve slovanském jazyce. Jeho synovec Svatopluk ho vydal Frankům.' },
  { id: 'svatopluk', jmeno: 'Svatopluk I.', titul: 'kníže, později král', od: 871, do: 894, rod: 'mojmirovci', sidlo: 'Mikulčice', wiki: 'Svatopluk I.', text: 'Za jeho vlády byla Velká Morava největší. Ovládl Panonii, Slezsko i Vislany a jeho svrchovanost uznávala i česká knížata.' },
  { id: 'spytihnev1', jmeno: 'Spytihněv I.', titul: 'kníže', od: 895, do: 915, rod: 'premyslovci', sidlo: 'Praha', wiki: 'Spytihněv I.', text: 'Syn Bořivoje. V roce 895 odvedl česká knížata od Velké Moravy pod ochranu východofranského krále.' },
  { id: 'vratislav1', jmeno: 'Vratislav I.', titul: 'kníže', od: 915, do: 921, rod: 'premyslovci', sidlo: 'Praha', wiki: 'Vratislav I.', text: 'Mladší bratr Spytihněva a otec svatého Václava. Založil kostel svatého Jiří na Pražském hradě.' },
  { id: 'vaclav-svaty', jmeno: 'sv. Václav', titul: 'kníže', od: 921, do: 935, rod: 'premyslovci', sidlo: 'Praha', wiki: 'Svatý Václav', text: 'Kníže a patron české země. Podle legend ho dal zabít jeho bratr Boleslav ve Staré Boleslavi.' },
  { id: 'boleslav1', jmeno: 'Boleslav I.', titul: 'kníže', od: 935, do: 972, rod: 'premyslovci', sidlo: 'Praha', wiki: 'Boleslav I.', text: 'Bratr a podle legend vrah svatého Václava. Za jeho vlády vznikly první české mince a Praha ovládla i Slezsko a Krakovsko.' },
  { id: 'boleslav2', jmeno: 'Boleslav II.', titul: 'kníže', od: 972, do: 999, rod: 'premyslovci', sidlo: 'Praha', wiki: 'Boleslav II.', text: 'V roce 995 dal vyvraždit Slavníkovce a ovládl celé Čechy. Za jeho vlády vzniklo pražské biskupství.' },
  { id: 'boleslav3', jmeno: 'Boleslav III.', titul: 'kníže', od: 999, do: 1002, vlada: '999–1002, 1003', rod: 'premyslovci', sidlo: 'Praha', wiki: 'Boleslav III.', text: 'Krutý vládce, kterého šlechta brzy vyhnala. Na krátko se vrátil v roce 1003 a nechal povraždit své odpůrce.' },
  { id: 'vladivoj', jmeno: 'Vladivoj', titul: 'kníže', od: 1002, do: 1002, vlada: '1002–1003', rod: 'piastovci', sidlo: 'Praha', wiki: 'Vladivoj', text: 'Vládl necelý rok. Byl nejspíš z polského rodu Piastovců a jako první český kníže přijal Čechy od římského krále jako léno.' },
  { id: 'chrabry', jmeno: 'Boleslav Chrabrý', titul: 'polský kníže', od: 1003, do: 1003, vlada: '1003–1004', rod: 'piastovci', sidlo: 'Praha', wiki: 'Boleslav I. Chrabrý', text: 'Polský kníže, který se na rok zmocnil Prahy. Pod jeho vládou byly Polsko, Čechy, Morava i Slezsko.' },
  { id: 'jaromir', jmeno: 'Jaromír', titul: 'kníže', od: 1004, do: 1012, rod: 'premyslovci', sidlo: 'Praha', wiki: 'Jaromír', text: 'S pomocí německého krále Jindřicha II. vyhnal Poláky z Prahy. Jeho bratr Oldřich ho později sesadil a dal oslepit.' },
  { id: 'oldrich', jmeno: 'Oldřich', titul: 'kníže', od: 1012, do: 1032, vlada: '1012–1033, 1034', rod: 'premyslovci', sidlo: 'Praha', wiki: 'Oldřich (kníže)', text: 'Získal zpět Moravu. Podle pověsti si vzal za ženu Boženu, dceru prostého člověka, kterou potkal u studánky.' },
  { id: 'jaromir2', jmeno: 'Jaromír', titul: 'kníže, podruhé', od: 1033, do: 1034, rod: 'premyslovci', sidlo: 'Praha', wiki: 'Jaromír', text: 'Po Oldřichově uvěznění se oslepený Jaromír na krátko vrátil na trůn. Brzy ho zavraždili a vlády se ujal Břetislav.' },
  { id: 'bretislav1', jmeno: 'Břetislav I.', titul: 'kníže', od: 1035, do: 1055, rod: 'premyslovci', sidlo: 'Praha', wiki: 'Břetislav I.', text: 'Unesl si nevěstu Jitku z kláštera a v roce 1039 vyplenil Hnězdno. Určil, že vládnout má vždy nejstarší z rodu (stařešinský řád).' },
  { id: 'spytihnev2', jmeno: 'Spytihněv II.', titul: 'kníže', od: 1055, do: 1061, rod: 'premyslovci', sidlo: 'Praha', wiki: 'Spytihněv II.', text: 'Nejstarší syn Břetislava. Vyhnal z Čech Němce a dal přestavět rotundu svatého Víta v baziliku.' },
  { id: 'vratislav2', jmeno: 'Vratislav II.', titul: 'kníže, od 1085 král', od: 1061, do: 1092, rod: 'premyslovci', sidlo: 'Praha', wiki: 'Vratislav II.', text: 'První český král, korunovaný ale jen doživotně. Sídlil i na Vyšehradě.' },
  { id: 'konrad1', jmeno: 'Konrád I. Brněnský', titul: 'kníže', od: 1092, do: 1092, rod: 'premyslovci', sidlo: 'Praha', wiki: 'Konrád I. Brněnský', text: 'Vládl jen osm měsíců a zemřel. Trůn po něm převzal jeho synovec Břetislav II.' },
  { id: 'bretislav2', jmeno: 'Břetislav II.', titul: 'kníže', od: 1093, do: 1100, vlada: '1092–1100', rod: 'premyslovci', sidlo: 'Praha', wiki: 'Břetislav II.', text: 'Bojoval proti zbytkům pohanství a nechal vyhnat věštce a čaroděje. Zabili ho na lovu.' },
  { id: 'borivoj2', jmeno: 'Bořivoj II.', titul: 'kníže', od: 1101, do: 1106, vlada: '1101–1107, 1117–1120', rod: 'premyslovci', sidlo: 'Praha', wiki: 'Bořivoj II.', text: 'Na trůn se dostal dvakrát a dvakrát ho o něj připravili jeho příbuzní.' },
  { id: 'svatopluk-ol', jmeno: 'Svatopluk Olomoucký', titul: 'kníže', od: 1107, do: 1108, vlada: '1107–1109', rod: 'premyslovci', sidlo: 'Praha', wiki: 'Svatopluk Olomoucký', text: 'Nechal vyvraždit mocný rod Vršovců. Sám byl zavražděn při tažení do Polska.' },
  { id: 'vladislav1', jmeno: 'Vladislav I.', titul: 'kníže', od: 1109, do: 1125, vlada: '1109–1117, 1120–1125', rod: 'premyslovci', sidlo: 'Praha', wiki: 'Vladislav I.', text: 'S přestávkou vládl šestnáct let. Založil klášter v Kladrubech.' },
  { id: 'sobeslav1', jmeno: 'Soběslav I.', titul: 'kníže', od: 1125, do: 1140, rod: 'premyslovci', sidlo: 'Praha', wiki: 'Soběslav I.', text: 'V bitvě u Chlumce v roce 1126 porazil vojsko římského krále Lothara III.' },
  { id: 'vladislav2', jmeno: 'Vladislav II.', titul: 'kníže, od 1158 král', od: 1140, do: 1172, rod: 'premyslovci', sidlo: 'Praha', wiki: 'Vladislav II.', text: 'Druhý český král. Podle jeho ženy Judity se jmenoval kamenný most přes Vltavu, předchůdce Karlova mostu.' },
  { id: 'sobeslav2', jmeno: 'Soběslav II.', titul: 'kníže', od: 1173, do: 1177, vlada: '1173–1178', rod: 'premyslovci', sidlo: 'Praha', wiki: 'Soběslav II.', text: 'Pro zastávání prostých lidí mu přezdívali kníže sedláků. Bedřich ho s pomocí císaře vyhnal.' },
  { id: 'bedrich', jmeno: 'Bedřich', titul: 'kníže', od: 1172, do: 1189, vlada: '1172–1173, 1178–1189', rod: 'premyslovci', sidlo: 'Praha', wiki: 'Bedřich (kníže)', text: 'Syn Vladislava II., vládl s přestávkami. Za jeho vlády se Morava na čas oddělila jako samostatné markrabství.' },
  { id: 'konrad-ota', jmeno: 'Konrád II. Ota', titul: 'kníže', od: 1189, do: 1191, rod: 'premyslovci', sidlo: 'Praha', wiki: 'Konrád II. Ota', text: 'Znojemský kníže, který na krátko spojil Čechy a Moravu. Vydal první zákoník, Konrádova statuta.' },
  { id: 'otakar1a', jmeno: 'Přemysl Otakar I.', titul: 'kníže', od: 1192, do: 1192, vlada: '1192–1193', rod: 'premyslovci', sidlo: 'Praha', wiki: 'Přemysl Otakar I.', text: 'Poprvé se dostal na trůn v roce 1192, ale už po roce ho císař sesadil.' },
  { id: 'jindrich-bretislav', jmeno: 'Jindřich Břetislav', titul: 'kníže a pražský biskup', od: 1193, do: 1197, rod: 'premyslovci', sidlo: 'Praha', wiki: 'Jindřich Břetislav', text: 'Pražský biskup, který se stal zároveň českým knížetem. Jediný případ, kdy zemi vládl biskup.' },
  { id: 'otakar1', jmeno: 'Přemysl Otakar I.', titul: 'král', od: 1197, do: 1230, rod: 'premyslovci', sidlo: 'Praha', wiki: 'Přemysl Otakar I.', text: 'Získal dědičný královský titul. Zlatá bula sicilská z roku 1212 ho potvrdila i jeho nástupcům.' },
  { id: 'vaclav1', jmeno: 'Václav I.', titul: 'král', od: 1230, do: 1253, rod: 'premyslovci', sidlo: 'Praha', wiki: 'Václav I.', text: 'Zvaný Jednooký. Ubránil zemi před Mongoly a za jeho vlády vznikala královská města.' },
  { id: 'otakar2', jmeno: 'Přemysl Otakar II.', titul: 'král', od: 1253, do: 1277, vlada: '1253–1278', rod: 'premyslovci', sidlo: 'Praha', wiki: 'Přemysl Otakar II.', text: 'Král železný a zlatý. Vládl od Krkonoš až k Jadranu, o všechno ale přišel a v roce 1278 padl na Moravském poli.' },
  { id: 'vaclav2', jmeno: 'Václav II.', titul: 'král', od: 1278, do: 1304, vlada: '1278–1305', rod: 'premyslovci', sidlo: 'Praha', wiki: 'Václav II.', text: 'Do roku 1283 za něj vládl poručník Ota Braniborský. Zbohatl na kutnohorském stříbře, razil pražský groš a stal se i polským králem.' },
  { id: 'vaclav3', jmeno: 'Václav III.', titul: 'král', od: 1305, do: 1305, vlada: '1305–1306', rod: 'premyslovci', sidlo: 'Praha', wiki: 'Václav III.', text: 'Uherskou korunu dostal v jedenácti letech. V šestnácti ho v Olomouci zavraždili a Přemyslovci vymřeli po meči.' },
  { id: 'jindrich-kor', jmeno: 'Jindřich Korutanský', titul: 'král', od: 1306, do: 1306, rod: 'korutanci', sidlo: 'Praha', wiki: 'Jindřich Korutanský', text: 'Manžel Anny Přemyslovny. Na českém trůnu se dvakrát vystřídal s Habsburky, šlechta ho nakonec odmítla.' },
  { id: 'rudolf1', jmeno: 'Rudolf Habsburský', titul: 'král', od: 1307, do: 1307, vlada: '1306–1307', rod: 'korutanci', sidlo: 'Praha', wiki: 'Rudolf I. Habsburský', text: 'Syn římského krále. Vzal si vdovu po Václavu II. Elišku Rejčku, ale po necelém roce zemřel na úplavici.' },
  { id: 'jindrich-kor2', jmeno: 'Jindřich Korutanský', titul: 'král, podruhé', od: 1308, do: 1309, vlada: '1307–1310', rod: 'korutanci', sidlo: 'Praha', wiki: 'Jindřich Korutanský', text: 'Po Rudolfově smrti se vrátil na trůn. Šlechta a církev ho brzy nahradily Janem Lucemburským.' },
  { id: 'jan', jmeno: 'Jan Lucemburský', titul: 'král', od: 1310, do: 1345, vlada: '1310–1346', rod: 'lucemburkove', sidlo: 'Praha', wiki: 'Jan Lucemburský', text: 'Král cizinec, který doma moc nepobýval. Přesto připojil Horní Lužici, Chebsko i Slezsko. Slepý padl v bitvě u Kresčaku.' },
  { id: 'karel4', jmeno: 'Karel IV.', titul: 'král a římský císař', od: 1346, do: 1377, vlada: '1346–1378', rod: 'lucemburkove', sidlo: 'Praha', wiki: 'Karel IV.', text: 'Z Prahy udělal centrum celé říše. Založil univerzitu, Nové Město, Karlštejn i Karlův most a rozšířil zemi až po Braniborsko.' },
  { id: 'vaclav4', jmeno: 'Václav IV.', titul: 'král', od: 1378, do: 1418, vlada: '1378–1419', rod: 'lucemburkove', sidlo: 'Praha', wiki: 'Václav IV.', text: 'Korunovaný už ve dvou letech. Dvakrát ho zajali a za jeho vlády upálili Jana Husa.' },
  { id: 'zikmund', jmeno: 'Zikmund Lucemburský', titul: 'král a císař', od: 1419, do: 1437, rod: 'lucemburkove', sidlo: 'Budín', wiki: 'Zikmund Lucemburský', text: 'Liška ryšavá. Uherský král a římský císař, kterého husitské Čechy přijaly za krále až v roce 1436.' },
  { id: 'albrecht2', jmeno: 'Albrecht II. Habsburský', titul: 'král', od: 1438, do: 1439, rod: 'habsburkove', sidlo: 'Vídeň', wiki: 'Albrecht II. Habsburský', text: 'Zikmundův zeť. Vládl jen dva roky a zemřel na úplavici při tažení proti Turkům.' },
  { id: 'bezvladi', jmeno: 'Bez krále', titul: 'bezvládí', od: 1440, do: 1452, vlada: '1439–1453', rod: 'bezvladi', wiki: 'Ladislav Pohrobek', text: 'Albrechtův syn Ladislav se narodil až po otcově smrti. Zemi spravovaly krajské jednoty šlechty a měst, od roku 1452 jako zemský správce Jiří z Poděbrad.' },
  { id: 'ladislav', jmeno: 'Ladislav Pohrobek', titul: 'král', od: 1453, do: 1457, rod: 'habsburkove', sidlo: 'Praha', wiki: 'Ladislav Pohrobek', text: 'Korunovaný ve třinácti letech. Zemřel v sedmnácti v Praze, nejspíš na leukémii.' },
  { id: 'jiri', jmeno: 'Jiří z Poděbrad', titul: 'král', od: 1458, do: 1470, vlada: '1458–1471', rod: 'podebradove', sidlo: 'Praha', wiki: 'Jiří z Poděbrad', text: 'Jediný český král, který nepocházel z panovnického rodu. Navrhl, aby evropští panovníci řešili spory mírem místo války.' },
  { id: 'matyas-korvin', jmeno: 'Matyáš Korvín', titul: 'uherský král, protikrál', od: 1469, do: 1490, rod: 'hunyadi', sidlo: 'Budín', wiki: 'Matyáš Korvín', text: 'Uherský král, kterého katolická šlechta zvolila českým králem. Ovládal Moravu, Slezsko a Lužici.', vedlejsi: true },
  { id: 'vladislav-j', jmeno: 'Vladislav Jagellonský', titul: 'král', od: 1471, do: 1515, vlada: '1471–1516', rod: 'jagellonci', sidlo: 'Praha', wiki: 'Vladislav Jagellonský', text: 'Král Bene: na všechno prý odpovídal jen „dobře“. Od roku 1490 i uherský král, sídlil v Budíně.' },
  { id: 'ludvik', jmeno: 'Ludvík Jagellonský', titul: 'král', od: 1516, do: 1526, rod: 'jagellonci', sidlo: 'Budín', wiki: 'Ludvík Jagellonský', text: 'Králem se stal v devíti letech. Ve dvaceti prohrál bitvu u Moháče s Turky a na útěku se utopil.' },
  { id: 'ferdinand1', jmeno: 'Ferdinand I.', titul: 'král a císař', od: 1526, do: 1563, vlada: '1526–1564', rod: 'habsburkove', sidlo: 'Vídeň', wiki: 'Ferdinand I. Habsburský', text: 'První Habsburk, kterého zvolila česká šlechta. Potlačil stavovské povstání v roce 1547.' },
  { id: 'maxmilian2', jmeno: 'Maxmilián II.', titul: 'král a císař', od: 1564, do: 1575, vlada: '1564–1576', rod: 'habsburkove', sidlo: 'Vídeň', wiki: 'Maxmilián II. Habsburský', text: 'Ve víře byl tolerantní a nebránil protestantům. S rodiči je pohřbený v královském mauzoleu v katedrále svatého Víta.' },
  { id: 'rudolf2', jmeno: 'Rudolf II.', titul: 'král a císař', od: 1576, do: 1610, vlada: '1576–1611', rod: 'habsburkove', sidlo: 'Praha', wiki: 'Rudolf II.', text: 'Přestěhoval císařský dvůr do Prahy. Sbíral umění a podivnosti a na jeho dvoře pracovali Tycho Brahe a Johannes Kepler.' },
  { id: 'matyas', jmeno: 'Matyáš', titul: 'král a císař', od: 1611, do: 1618, vlada: '1611–1619', rod: 'habsburkove', sidlo: 'Vídeň', wiki: 'Matyáš Habsburský', text: 'Sesadil vlastního bratra Rudolfa. Za jeho vlády vypuklo stavovské povstání.' },
  { id: 'fridrich', jmeno: 'Fridrich Falcký', titul: 'král', od: 1619, do: 1620, rod: 'wittelsbachove', sidlo: 'Praha', wiki: 'Fridrich Falcký', text: 'Zimní král. Stavové ho zvolili proti Habsburkům, po Bílé hoře utekl ze země.' },
  { id: 'ferdinand2', jmeno: 'Ferdinand II.', titul: 'král a císař', od: 1621, do: 1636, vlada: '1620–1637', rod: 'habsburkove', sidlo: 'Vídeň', wiki: 'Ferdinand II. Štýrský', text: 'Po Bílé hoře nechal popravit 27 vůdců povstání a povolil jen katolickou víru.' },
  { id: 'ferdinand3', jmeno: 'Ferdinand III.', titul: 'král a císař', od: 1637, do: 1656, vlada: '1637–1657', rod: 'habsburkove', sidlo: 'Vídeň', wiki: 'Ferdinand III. Habsburský', text: 'Za jeho vlády skončila třicetiletá válka Vestfálským mírem.' },
  { id: 'leopold1', jmeno: 'Leopold I.', titul: 'král a císař', od: 1657, do: 1704, vlada: '1657–1705', rod: 'habsburkove', sidlo: 'Vídeň', wiki: 'Leopold I.', text: 'Ubránil Vídeň před Turky a získal celé Uhry. Vládl skoro padesát let.' },
  { id: 'josef1', jmeno: 'Josef I.', titul: 'král a císař', od: 1705, do: 1710, vlada: '1705–1711', rod: 'habsburkove', sidlo: 'Vídeň', wiki: 'Josef I. Habsburský', text: 'Zemřel mladý na neštovice. Trůn po něm převzal bratr Karel.' },
  { id: 'karel6', jmeno: 'Karel VI.', titul: 'král a císař', od: 1711, do: 1739, vlada: '1711–1740', rod: 'habsburkove', sidlo: 'Vídeň', wiki: 'Karel VI.', text: 'Neměl syna, a tak Pragmatickou sankcí prosadil, že po něm může nastoupit dcera.' },
  { id: 'marie-terezie', jmeno: 'Marie Terezie', titul: 'královna', od: 1740, do: 1779, vlada: '1740–1780', rod: 'habsburkove', sidlo: 'Vídeň', wiki: 'Marie Terezie', text: 'Jediná žena, která sama vládla českým zemím. Měla šestnáct dětí. Prohrála Slezsko, ale zavedla povinnou školní docházku a čísla domů.' },
  { id: 'karel-albrecht', jmeno: 'Karel Albrecht', titul: 'protikrál', od: 1741, do: 1742, rod: 'wittelsbachove', sidlo: 'Praha', wiki: 'Karel VII. Bavorský', text: 'Bavorský kurfiřt, který s francouzskou pomocí obsadil Prahu a dal se provolat českým králem.', vedlejsi: true },
  { id: 'josef2', jmeno: 'Josef II.', titul: 'císař', od: 1780, do: 1789, vlada: '1780–1790', rod: 'habsburkove', sidlo: 'Vídeň', wiki: 'Josef II.', text: 'Král v klobouku: nedal se korunovat. Zrušil nevolnictví a povolil i jiná vyznání než katolické.' },
  { id: 'leopold2', jmeno: 'Leopold II.', titul: 'král a císař', od: 1790, do: 1791, vlada: '1790–1792', rod: 'habsburkove', sidlo: 'Vídeň', wiki: 'Leopold II.', text: 'Vládl jen dva roky. Při jeho korunovaci v Praze zazněla Mozartova opera La clemenza di Tito.' },
  { id: 'frantisek', jmeno: 'František I.', titul: 'císař', od: 1792, do: 1834, vlada: '1792–1835', rod: 'habsburkove', sidlo: 'Vídeň', wiki: 'František I. Rakouský', text: 'Poslední římský a první rakouský císař. Bojoval s Napoleonem a prohrál u Slavkova.' },
  { id: 'ferdinand5', jmeno: 'Ferdinand Dobrotivý', titul: 'císař', od: 1835, do: 1847, vlada: '1835–1848', rod: 'habsburkove', sidlo: 'Vídeň', wiki: 'Ferdinand I. Dobrotivý', text: 'Poslední korunovaný český král. Za jeho vlády přijel do Brna první vlak.' },
  { id: 'frantisek-josef', jmeno: 'František Josef I.', titul: 'císař', od: 1848, do: 1915, vlada: '1848–1916', rod: 'habsburkove', sidlo: 'Vídeň', wiki: 'František Josef I.', text: 'Vládl šedesát osm let. Počet lidí v českých zemích za něj vzrostl ze sedmi na deset milionů.' },
  { id: 'karel1', jmeno: 'Karel I.', titul: 'císař', od: 1916, do: 1917, vlada: '1916–1918', rod: 'habsburkove', sidlo: 'Vídeň', wiki: 'Karel I. Rakouský', text: 'Poslední Habsburk na českém trůnu. Zkoušel uzavřít mír, ale monarchie se rozpadla.' },
  { id: 'masaryk', jmeno: 'T. G. Masaryk', titul: 'prezident', od: 1918, do: 1934, vlada: '1918–1935', rod: 'republika', sidlo: 'Praha', wiki: 'Tomáš Garrigue Masaryk', text: 'Zakladatel Československa a jeho první prezident. Zvolen čtyřikrát.' },
  { id: 'benes', jmeno: 'Edvard Beneš', titul: 'prezident', od: 1935, do: 1938, rod: 'republika', sidlo: 'Praha', wiki: 'Edvard Beneš', text: 'Masarykův nástupce. Po Mnichově abdikoval a odešel do exilu, v Londýně pak vedl odboj.' },
  { id: 'hacha', jmeno: 'Emil Hácha', titul: 'prezident, pak státní prezident', od: 1939, do: 1944, vlada: '1938–1945', rod: 'okupace', sidlo: 'Praha', wiki: 'Emil Hácha', text: 'Prezidentem ho zvolili v listopadu 1938. V březnu 1939 pod nátlakem podepsal v Berlíně souhlas s okupací. Skutečnou moc v protektorátu měl říšský protektor.' },
  { id: 'benes2', jmeno: 'Edvard Beneš', titul: 'prezident', od: 1945, do: 1947, vlada: '1945–1948', rod: 'republika', sidlo: 'Praha', wiki: 'Edvard Beneš', text: 'Po válce se vrátil z exilu. V únoru 1948 ustoupil komunistům a v červnu abdikoval.' },
  { id: 'gottwald', jmeno: 'Klement Gottwald', titul: 'prezident', od: 1948, do: 1952, vlada: '1948–1953', rod: 'komunismus', sidlo: 'Praha', wiki: 'Klement Gottwald', text: 'První komunistický prezident. Za jeho vlády proběhly politické procesy a popravy.' },
  { id: 'zapotocky', jmeno: 'Antonín Zápotocký', titul: 'prezident', od: 1953, do: 1956, vlada: '1953–1957', rod: 'komunismus', sidlo: 'Praha', wiki: 'Antonín Zápotocký', text: 'Prezident v letech měnové reformy, která lidem vzala úspory.' },
  { id: 'novotny', jmeno: 'Antonín Novotný', titul: 'prezident', od: 1957, do: 1967, vlada: '1957–1968', rod: 'komunismus', sidlo: 'Praha', wiki: 'Antonín Novotný', text: 'Prezident i první tajemník KSČ. V roce 1968 musel odejít z čela strany i z funkce prezidenta.' },
  { id: 'svoboda', jmeno: 'Ludvík Svoboda', titul: 'prezident', od: 1968, do: 1974, vlada: '1968–1975', rod: 'komunismus', sidlo: 'Praha', wiki: 'Ludvík Svoboda', text: 'Generál z války, zvolený za Pražského jara. Po okupaci zůstal ve funkci až do roku 1975.' },
  { id: 'husak', jmeno: 'Gustáv Husák', titul: 'prezident', od: 1975, do: 1989, rod: 'komunismus', sidlo: 'Praha', wiki: 'Gustáv Husák', text: 'Tvář normalizace. Jako vůdce KSČ a pak i prezident vládl dvacet let.' },
  { id: 'havel', jmeno: 'Václav Havel', titul: 'prezident', od: 1989, do: 2002, vlada: '1989–2003', rod: 'cr', sidlo: 'Praha', wiki: 'Václav Havel', text: 'Dramatik a disident. Poslední prezident Československa a první prezident České republiky.' },
  { id: 'klaus', jmeno: 'Václav Klaus', titul: 'prezident', od: 2003, do: 2012, vlada: '2003–2013', rod: 'cr', sidlo: 'Praha', wiki: 'Václav Klaus', text: 'Bývalý premiér a jeden z otců kupónové privatizace. Prezidentem byl deset let.' },
  { id: 'zeman', jmeno: 'Miloš Zeman', titul: 'prezident', od: 2013, do: 2022, vlada: '2013–2023', rod: 'cr', sidlo: 'Praha', wiki: 'Miloš Zeman', text: 'První prezident zvolený přímo lidmi.' },
  { id: 'pavel', jmeno: 'Petr Pavel', titul: 'prezident', od: 2023, do: 2100, rod: 'cr', sidlo: 'Praha', wiki: 'Petr Pavel', text: 'Bývalý náčelník generálního štábu a předseda vojenského výboru NATO.' },
];

// ---------------------------------------------------------------- osobnosti na mapě
export type Osoba = { id: string; jmeno: string; od: number; do: number; zil: string; misto: string; text: string; wiki: string };
export const OSOBY: Osoba[] = [
  { id: 'cyril-metodej', jmeno: 'Konstantin a Metoděj', od: 863, do: 885, zil: '9. století', misto: 'Mikulčice', wiki: 'Cyril a Metoděj', text: 'Bratři z Byzance, které pozval kníže Rostislav. Přinesli první slovanské písmo hlaholici a bohoslužby ve slovanském jazyce.' },
  { id: 'borivoj', jmeno: 'Bořivoj I.', od: 872, do: 889, zil: 'asi 852–889', misto: 'Praha', wiki: 'Bořivoj I.', text: 'První doložený přemyslovský kníže. Pokřtil ho Metoděj a začal stavět Pražský hrad.' },
  { id: 'ludmila', jmeno: 'sv. Ludmila', od: 900, do: 921, zil: 'asi 860–921', misto: 'Tetín', wiki: 'Svatá Ludmila', text: 'Manželka Bořivoje a babička svatého Václava. Zavraždili ji na Tetíně, je první českou světicí.' },
  { id: 'vojtech', jmeno: 'sv. Vojtěch', od: 982, do: 997, zil: 'asi 956–997', misto: 'Praha', wiki: 'Svatý Vojtěch', text: 'Slavníkovec a druhý pražský biskup. Zahynul jako misionář v Prusku.' },
  { id: 'kosmas', jmeno: 'Kosmas', od: 1100, do: 1125, zil: 'asi 1045–1125', misto: 'Praha', wiki: 'Kosmas', text: 'Děkan pražské kapituly a autor Kroniky Čechů, nejstarší české kroniky. Od něj známe pověsti o Libuši a Přemyslovi.' },
  { id: 'anezka', jmeno: 'sv. Anežka Česká', od: 1231, do: 1282, zil: '1211–1282', misto: 'Praha', wiki: 'Anežka Česká', text: 'Dcera Přemysla Otakara I. Odmítla sňatek s císařem a založila v Praze klášter a špitál.' },
  { id: 'parler', jmeno: 'Petr Parléř', od: 1356, do: 1399, zil: '1333–1399', misto: 'Praha', wiki: 'Petr Parléř', text: 'Architekt, kterého Karel IV. povolal do Prahy. Stavěl katedrálu svatého Víta a Karlův most.' },
  { id: 'hus', jmeno: 'Jan Hus', od: 1400, do: 1415, zil: 'asi 1371–1415', misto: 'Praha', wiki: 'Jan Hus', text: 'Kazatel v Betlémské kapli a rektor univerzity. Kritizoval církev, na koncilu v Kostnici ho upálili.' },
  { id: 'zizka', jmeno: 'Jan Žižka', od: 1419, do: 1424, zil: 'asi 1360–1424', misto: 'Tábor', wiki: 'Jan Žižka', text: 'Husitský vojevůdce. Jedno oko ztratil v mládí, druhé u hradu Rabí, a přesto v poli nikdy neprohrál.' },
  { id: 'prokop', jmeno: 'Prokop Holý', od: 1425, do: 1434, zil: 'asi 1380–1434', misto: 'Tábor', wiki: 'Prokop Holý', text: 'Po Žižkovi nejvýznamnější husitský vůdce. Padl v bitvě u Lipan.' },
  { id: 'brahe', jmeno: 'Tycho Brahe', od: 1599, do: 1601, zil: '1546–1601', misto: 'Praha', wiki: 'Tycho Brahe', text: 'Dánský astronom na dvoře Rudolfa II. Je pohřbený v Týnském chrámu.' },
  { id: 'kepler', jmeno: 'Johannes Kepler', od: 1600, do: 1612, zil: '1571–1630', misto: 'Praha', wiki: 'Johannes Kepler', text: 'V Praze objevil zákony pohybu planet kolem Slunce.' },
  { id: 'valdstejn', jmeno: 'Albrecht z Valdštejna', od: 1625, do: 1634, zil: '1583–1634', misto: 'Jičín', wiki: 'Albrecht z Valdštejna', text: 'Vrchní velitel císařských vojsk ve třicetileté válce. Zavraždili ho v Chebu.' },
  { id: 'komensky', jmeno: 'Jan Amos Komenský', od: 1628, do: 1656, zil: '1592–1670', misto: 'Lešno', wiki: 'Jan Amos Komenský', text: 'Učitel národů. Po Bílé hoře musel jako protestant odejít do exilu, žil v polském Lešně a v Amsterdamu.' },
  { id: 'santini', jmeno: 'Jan Blažej Santini-Aichel', od: 1700, do: 1723, zil: '1677–1723', misto: 'Žďár nad Sázavou', wiki: 'Jan Blažej Santini-Aichel', text: 'Architekt barokní gotiky. Postavil poutní kostel na Zelené hoře.' },
  { id: 'dientzenhofer', jmeno: 'K. I. Dientzenhofer', od: 1720, do: 1751, zil: '1689–1751', misto: 'Praha', wiki: 'Kilián Ignác Dientzenhofer', text: 'Barokní architekt. S otcem postavil kostel svatého Mikuláše na Malé Straně.' },
  { id: 'mozart', jmeno: 'W. A. Mozart', od: 1787, do: 1791, zil: '1756–1791', misto: 'Praha', wiki: 'Wolfgang Amadeus Mozart', text: 'V pražském Stavovském divadle měla v roce 1787 premiéru jeho opera Don Giovanni.' },
  { id: 'dobrovsky', jmeno: 'Josef Dobrovský', od: 1780, do: 1829, zil: '1753–1829', misto: 'Praha', wiki: 'Josef Dobrovský', text: 'Zakladatel slavistiky a jeden ze zakladatelů národního obrození.' },
  { id: 'jungmann', jmeno: 'Josef Jungmann', od: 1800, do: 1847, zil: '1773–1847', misto: 'Praha', wiki: 'Josef Jungmann', text: 'Sestavil pětisvazkový česko-německý slovník a ukázal, že čeština zvládne vědu i literaturu.' },
  { id: 'napoleon', jmeno: 'Napoleon', od: 1805, do: 1805, zil: '1769–1821', misto: 'Slavkov', wiki: 'Napoleon Bonaparte', text: 'Francouzský císař. U Slavkova porazil rakouského i ruského císaře najednou.' },
  { id: 'macha', jmeno: 'Karel Hynek Mácha', od: 1830, do: 1836, zil: '1810–1836', misto: 'Praha', wiki: 'Karel Hynek Mácha', text: 'Básník romantismu. V roce 1836 vydal Máj a ještě téhož roku zemřel.' },
  { id: 'palacky', jmeno: 'František Palacký', od: 1830, do: 1876, zil: '1798–1876', misto: 'Praha', wiki: 'František Palacký', text: 'Otec národa. Napsal Dějiny národu českého a vedl české politiky v roce 1848.' },
  { id: 'nemcova', jmeno: 'Božena Němcová', od: 1840, do: 1862, zil: '1820–1862', misto: 'Ratibořice', wiki: 'Božena Němcová', text: 'Spisovatelka. Babičku zasadila do Ratibořic, kde vyrůstala.' },
  { id: 'mendel', jmeno: 'Gregor Mendel', od: 1856, do: 1884, zil: '1822–1884', misto: 'Brno', wiki: 'Gregor Mendel', text: 'Augustinián z brněnského kláštera. Pokusy s hrachem objevil zákony dědičnosti.' },
  { id: 'smetana', jmeno: 'Bedřich Smetana', od: 1860, do: 1884, zil: '1824–1884', misto: 'Praha', wiki: 'Bedřich Smetana', text: 'Skladatel Prodané nevěsty a Mé vlasti. Velkou část Mé vlasti složil, když už ohluchl.' },
  { id: 'skoda', jmeno: 'Emil Škoda', od: 1869, do: 1900, zil: '1839–1900', misto: 'Plzeň', wiki: 'Emil Škoda', text: 'Koupil plzeňskou strojírnu a udělal z ní jednu z největších zbrojovek v Evropě.' },
  { id: 'dvorak', jmeno: 'Antonín Dvořák', od: 1875, do: 1904, zil: '1841–1904', misto: 'Praha', wiki: 'Antonín Dvořák', text: 'Skladatel Novosvětské symfonie a Rusalky. Jeho hudba vzlétla až na Měsíc.' },
  { id: 'janacek', jmeno: 'Leoš Janáček', od: 1880, do: 1928, zil: '1854–1928', misto: 'Brno', wiki: 'Leoš Janáček', text: 'Skladatel z Hukvald, který většinu života prožil v Brně. Proslavily ho opery Její pastorkyňa a Liška Bystrouška.' },
  { id: 'bata', jmeno: 'Tomáš Baťa', od: 1894, do: 1932, zil: '1876–1932', misto: 'Zlín', wiki: 'Tomáš Baťa', text: 'Ze ševcovské dílny ve Zlíně udělal světovou obuvnickou firmu a ze Zlína moderní tovární město.' },
  { id: 'mucha', jmeno: 'Alfons Mucha', od: 1910, do: 1939, zil: '1860–1939', misto: 'Praha', wiki: 'Alfons Mucha', text: 'Malíř secese, slavný plakáty z Paříže. Doma namaloval Slovanskou epopej a navrhl první československé bankovky a známky.' },
  { id: 'kafka', jmeno: 'Franz Kafka', od: 1908, do: 1924, zil: '1883–1924', misto: 'Praha', wiki: 'Franz Kafka', text: 'Pražský německy píšící spisovatel. Proslavily ho až po smrti Proces a Zámek.' },
  { id: 'capek', jmeno: 'Karel Čapek', od: 1920, do: 1938, zil: '1890–1938', misto: 'Praha', wiki: 'Karel Čapek', text: 'Spisovatel, ve hře R.U.R. poprvé použil slovo robot. To vymyslel jeho bratr Josef.' },
  { id: 'hasek', jmeno: 'Jaroslav Hašek', od: 1921, do: 1923, zil: '1883–1923', misto: 'Praha', wiki: 'Jaroslav Hašek', text: 'Autor Osudů dobrého vojáka Švejka, jedné z nejpřekládanějších českých knih.' },
  { id: 'heyrovsky', jmeno: 'Jaroslav Heyrovský', od: 1922, do: 1959, zil: '1890–1967', misto: 'Praha', wiki: 'Jaroslav Heyrovský', text: 'Vynálezce polarografie. V roce 1959 dostal jako první Čech Nobelovu cenu.' },
  { id: 'horakova', jmeno: 'Milada Horáková', od: 1945, do: 1950, zil: '1901–1950', misto: 'Praha', wiki: 'Milada Horáková', text: 'Politička a odbojářka. Komunisté ji v politickém procesu odsoudili k smrti a v roce 1950 popravili.' },
  { id: 'zatopek', jmeno: 'Emil Zátopek', od: 1948, do: 1956, zil: '1922–2000', misto: 'Praha', wiki: 'Emil Zátopek', text: 'Běžec, který na olympiádě v Helsinkách 1952 vyhrál pět, deset kilometrů i maraton.' },
  { id: 'wichterle', jmeno: 'Otto Wichterle', od: 1955, do: 1965, zil: '1913–1998', misto: 'Praha', wiki: 'Otto Wichterle', text: 'Chemik, který vymyslel měkké kontaktní čočky. První vyrobil doma na stavebnici Merkur.' },
  { id: 'caslavska', jmeno: 'Věra Čáslavská', od: 1964, do: 1968, zil: '1942–2016', misto: 'Praha', wiki: 'Věra Čáslavská', text: 'Gymnastka se sedmi olympijskými zlatými. Podepsala manifest Dva tisíce slov a podpis nikdy neodvolala.' },
  { id: 'dubcek', jmeno: 'Alexander Dubček', od: 1968, do: 1969, zil: '1921–1992', misto: 'Praha', wiki: 'Alexander Dubček', text: 'Tvář Pražského jara a socialismu s lidskou tváří.' },
  { id: 'palach', jmeno: 'Jan Palach', od: 1969, do: 1969, zil: '1948–1969', misto: 'Praha', wiki: 'Jan Palach', text: 'Student, který se upálil na protest proti okupaci a rezignaci společnosti.' },
  { id: 'seifert', jmeno: 'Jaroslav Seifert', od: 1984, do: 1984, zil: '1901–1986', misto: 'Praha', wiki: 'Jaroslav Seifert', text: 'Básník a jediný Čech s Nobelovou cenou za literaturu.' },
  { id: 'forman', jmeno: 'Miloš Forman', od: 1963, do: 1968, zil: '1932–2018', misto: 'Praha', wiki: 'Miloš Forman', text: 'Režisér Hoří, má panenko. Po okupaci odešel do USA, kde natočil Přelet nad kukaččím hnízdem a Amadea.' },
];

// ---------------------------------------------------------------- události (války, epidemie, kultura)
export type TypUdalosti = 'valka' | 'bitva' | 'mor' | 'hladomor' | 'krize' | 'povoden' | 'pozar' | 'kultura' | 'veda' | 'politika' | 'stavba' | 'sport';
export const TYPY: Record<TypUdalosti, string> = {
  valka: 'Válka', bitva: 'Bitva', mor: 'Epidemie', hladomor: 'Hladomor', krize: 'Krize', povoden: 'Povodeň', pozar: 'Požár',
  kultura: 'Kultura', veda: 'Věda', politika: 'Politika', stavba: 'Stavba', sport: 'Sport',
};
export type Udalost = { id: string; od: number; do?: number; typ: TypUdalosti; nazev: string; text: string; misto?: string; wiki: string };
export const UDALOSTI: Udalost[] = [
  { id: 'wogastisburg', od: 631, typ: 'bitva', nazev: 'Bitva u Wogastisburgu', text: 'Sámova vojska porazila franského krále Dagoberta. Kde Wogastisburg ležel, se neví.', wiki: 'Bitva u Wogastisburgu' },
  { id: 'karel-veliky', od: 805, do: 806, typ: 'valka', nazev: 'Tažení Karla Velikého do Čech', text: 'Franská vojska vtrhla do Čech a vypálila kraj. Česká knížata pak Frankům odváděla poplatek.', wiki: 'Karel Veliký' },
  { id: 'krest-845', od: 845, typ: 'politika', nazev: 'Křest 14 českých knížat', text: 'V Řezně se dalo pokřtít čtrnáct českých knížat se svými družinami.', misto: 'Řezno', wiki: 'Křest čtrnácti českých knížat roku 845' },
  { id: 'misie', od: 863, typ: 'kultura', nazev: 'Příchod Konstantina a Metoděje', text: 'Bratři z Byzance přinesli na Moravu první slovanské písmo hlaholici.', misto: 'Mikulčice', wiki: 'Cyril a Metoděj' },
  { id: 'bratislava-907', od: 907, typ: 'bitva', nazev: 'Bitva u Bratislavy', text: 'Maďaři porazili bavorské vojsko. Velká Morava v té době zanikla.', misto: 'Bratislava', wiki: 'Bitva u Bratislavy' },
  { id: 'vrazda-ludmily', od: 921, typ: 'politika', nazev: 'Zavraždění svaté Ludmily', text: 'Kněžnu Ludmilu zavraždili na Tetíně, podle legend na příkaz její snachy Drahomíry.', misto: 'Tetín', wiki: 'Svatá Ludmila' },
  { id: 'vrazda-vaclava', od: 935, typ: 'politika', nazev: 'Zavraždění knížete Václava', text: 'Knížete Václava zabili ve Staré Boleslavi lidé jeho bratra Boleslava. Brzy ho začali uctívat jako světce.', misto: 'Stará Boleslav', wiki: 'Svatý Václav' },
  { id: 'lech', od: 955, typ: 'bitva', nazev: 'Bitva na Lechu', text: 'Spojená vojska včetně Čechů porazila Maďary a jejich nájezdy do střední Evropy skončily.', misto: 'Lech (Augsburg)', wiki: 'Bitva na Lechu' },
  { id: 'biskupstvi', od: 973, typ: 'politika', nazev: 'Pražské biskupství', text: 'V Praze vzniklo biskupství. Čechy už nemusely spadat pod Řezno.', misto: 'Praha', wiki: 'Arcidiecéze pražská' },
  { id: 'libice', od: 995, typ: 'politika', nazev: 'Vyvraždění Slavníkovců', text: 'Vojsko Boleslava II. dobylo Libici a vyvraždilo Slavníkovce. Přemyslovci ovládli celé Čechy.', misto: 'Libice', wiki: 'Vyvraždění Slavníkovců' },
  { id: 'hnezdno', od: 1039, typ: 'valka', nazev: 'Břetislavovo tažení do Polska', text: 'Břetislav I. vyplenil Hnězdno a odvezl do Prahy ostatky svatého Vojtěcha.', wiki: 'Břetislav I.' },
  { id: 'korunovace-1085', od: 1085, typ: 'politika', nazev: 'První český král', text: 'Vratislav II. získal královskou korunu, ale jen pro sebe, ne pro své nástupce.', misto: 'Praha', wiki: 'Vratislav II.' },
  { id: 'chlumec', od: 1126, typ: 'bitva', nazev: 'Bitva u Chlumce', text: 'Soběslav I. porazil vojsko římského krále Lothara III.', wiki: 'Bitva u Chlumce (1126)' },
  { id: 'juditin-most', od: 1172, typ: 'stavba', nazev: 'Juditin most', text: 'Dokončen první kamenný most přes Vltavu. Byl teprve druhým kamenným mostem ve střední Evropě.', misto: 'Praha', wiki: 'Juditin most' },
  { id: 'bula-1212', od: 1212, typ: 'politika', nazev: 'Zlatá bula sicilská', text: 'Fridrich II. potvrdil českým panovníkům dědičný královský titul.', wiki: 'Zlatá bula sicilská' },
  { id: 'mongolove', od: 1241, typ: 'valka', nazev: 'Vpád Mongolů', text: 'Mongolská vojska pustošila Moravu. Václav I. ubránil Čechy.', wiki: 'Mongolský vpád do Evropy' },
  { id: 'kressenbrunn', od: 1260, typ: 'bitva', nazev: 'Bitva u Kressenbrunnu', text: 'Přemysl Otakar II. porazil uherského krále Bélu IV. a získal Štýrsko.', wiki: 'Bitva u Kressenbrunnu' },
  { id: 'moravske-pole', od: 1278, typ: 'bitva', nazev: 'Bitva na Moravském poli', text: 'Přemysl Otakar II. padl v bitvě s Rudolfem Habsburským.', misto: 'Moravské pole', wiki: 'Bitva na Moravském poli' },
  { id: 'gros', od: 1300, typ: 'kultura', nazev: 'Pražský groš', text: 'Václav II. začal razit stříbrný groš z kutnohorského stříbra. Platil se jím po celé střední Evropě.', misto: 'Kutná Hora', wiki: 'Pražský groš' },
  { id: 'vrazda-vaclava3', od: 1306, typ: 'politika', nazev: 'Vražda Václava III.', text: 'Posledního Přemyslovce zavraždili v Olomouci. Kdo za tím stál, se dodnes neví.', misto: 'Olomouc', wiki: 'Václav III.' },
  { id: 'povoden-1342', od: 1342, typ: 'povoden', nazev: 'Povodeň strhla Juditin most', text: 'Povodeň s ledovými krami v únoru 1342 zničila Juditin most. Nový kamenný most začal Karel IV. stavět až o patnáct let později.', misto: 'Praha', wiki: 'Juditin most' },
  { id: 'kresčak', od: 1346, typ: 'bitva', nazev: 'Bitva u Kresčaku', text: 'Slepý král Jan Lucemburský padl ve Francii ve stoleté válce.', wiki: 'Bitva u Kresčaku' },
  { id: 'cerna-smrt', od: 1348, do: 1350, typ: 'mor', nazev: 'Černá smrt', text: 'Morová pandemie zabila třetinu až polovinu Evropanů. České země zasáhla méně než jiné části Evropy.', wiki: 'Černá smrt' },
  { id: 'univerzita', od: 1348, typ: 'kultura', nazev: 'Založení univerzity', text: 'Karel IV. založil v Praze první univerzitu ve střední Evropě a začal stavět Nové Město.', misto: 'Praha', wiki: 'Univerzita Karlova' },
  { id: 'bula-1356', od: 1356, typ: 'politika', nazev: 'Zlatá bula Karla IV.', text: 'Říšský zákon určil, jak se volí římský král. Český král byl prvním světským kurfiřtem.', wiki: 'Zlatá bula Karla IV.' },
  { id: 'karluv-most', od: 1357, typ: 'stavba', nazev: 'Karlův most', text: 'Karel IV. položil základní kámen nového kamenného mostu. Stavba trvala skoro padesát let.', misto: 'Praha', wiki: 'Karlův most' },
  { id: 'mor-1380', od: 1380, typ: 'mor', nazev: 'Morová epidemie', text: 'Další vlna moru zasáhla tentokrát i Čechy velmi tvrdě.', wiki: 'Mor' },
  { id: 'dekret', od: 1409, typ: 'politika', nazev: 'Dekret kutnohorský', text: 'Václav IV. dal na univerzitě Čechům tři hlasy a cizincům jeden. Němečtí profesoři a studenti odešli.', misto: 'Kutná Hora', wiki: 'Dekret kutnohorský' },
  { id: 'orloj', od: 1410, typ: 'stavba', nazev: 'Pražský orloj', text: 'Na Staroměstské radnici začal fungovat orloj, dnes nejstarší dosud fungující astronomický orloj na světě.', misto: 'Praha', wiki: 'Pražský orloj' },
  { id: 'upaleni-husa', od: 1415, typ: 'politika', nazev: 'Upálení Jana Husa', text: 'Koncil v Kostnici odsoudil Jana Husa jako kacíře a 6. července ho upálili.', misto: 'Kostnice', wiki: 'Jan Hus' },
  { id: 'husitske-valky', od: 1419, do: 1434, typ: 'valka', nazev: 'Husitské války', text: 'Po první pražské defenestraci vypukla válka. Husité odrazili pět křížových výprav a táhli až k Baltu.', wiki: 'Husitské války' },
  { id: 'vitkov', od: 1420, typ: 'bitva', nazev: 'Bitva na Vítkově', text: 'Žižkovo vojsko odrazilo první křížovou výpravu.', misto: 'Praha', wiki: 'Bitva na Vítkově' },
  { id: 'lipany', od: 1434, typ: 'bitva', nazev: 'Bitva u Lipan', text: 'Umírnění husité spolu s katolíky porazili radikální husity. Válka skončila.', misto: 'Lipany', wiki: 'Bitva u Lipan' },
  { id: 'mirovy-projekt', od: 1464, typ: 'politika', nazev: 'Mírový projekt Jiřího z Poděbrad', text: 'Jiří navrhl, aby se evropští panovníci spojili a spory řešili mírem. Bývá označován za předchůdce evropské integrace.', wiki: 'Mírové poselstvo Jiřího z Poděbrad' },
  { id: 'cesko-uherske-valky', od: 1468, do: 1478, typ: 'valka', nazev: 'Česko-uherské války', text: 'Matyáš Korvín vedl válku proti Jiřímu z Poděbrad a pak proti Vladislavovi. Skončila Olomouckým mírem.', wiki: 'Česko-uherské války' },
  { id: 'vladislavsky-sal', od: 1502, typ: 'stavba', nazev: 'Vladislavský sál', text: 'Na Pražském hradě dokončili sál, tehdy největší klenutý prostor bez podpěr ve střední Evropě.', misto: 'Praha', wiki: 'Vladislavský sál' },
  { id: 'tolar', od: 1520, typ: 'kultura', nazev: 'Jáchymovský tolar', text: 'V Jáchymově začali razit stříbrné tolary. Podle nich dostal jméno i dolar.', misto: 'Jáchymov', wiki: 'Jáchymovský tolar' },
  { id: 'mohac', od: 1526, typ: 'bitva', nazev: 'Bitva u Moháče', text: 'Turci porazili uherské vojsko a král Ludvík se na útěku utopil.', misto: 'Moháč', wiki: 'Bitva u Moháče (1526)' },
  { id: 'volba-1526', od: 1526, typ: 'politika', nazev: 'Habsburkové na českém trůnu', text: 'Česká šlechta zvolila králem Ferdinanda Habsburského. Jeho rod pak vládl českým zemím skoro čtyři sta let.', misto: 'Praha', wiki: 'Ferdinand I. Habsburský' },
  { id: 'pozar-1541', od: 1541, typ: 'pozar', nazev: 'Požár Malé Strany a Hradčan', text: 'Velký požár zničil Malou Stranu, Hradčany i část Pražského hradu. Shořely i zemské desky.', misto: 'Praha', wiki: 'Požár Malé Strany a Hradčan' },
  { id: 'povstani-1547', od: 1547, typ: 'politika', nazev: 'Stavovské povstání', text: 'Česká města a šlechta odmítly podpořit Ferdinanda I. ve válce. Povstání skončilo tresty pro města.', wiki: 'Stavovský odboj roku 1547' },
  { id: 'rudolf-praha', od: 1583, typ: 'politika', nazev: 'Císař v Praze', text: 'Rudolf II. přestěhoval císařský dvůr do Prahy, která se stala centrem umění a vědy.', misto: 'Praha', wiki: 'Rudolf II.' },
  { id: 'majestat', od: 1609, typ: 'politika', nazev: 'Rudolfův majestát', text: 'Rudolf II. zaručil v Čechách svobodu vyznání.', misto: 'Praha', wiki: 'Rudolfův majestát' },
  { id: 'defenestrace-1618', od: 1618, typ: 'politika', nazev: 'Pražská defenestrace', text: 'Protestanti vyhodili královské místodržící z okna Pražského hradu. Všichni přežili, ale začala válka.', misto: 'Praha', wiki: 'Třetí pražská defenestrace' },
  { id: 'tricetileta', od: 1618, do: 1648, typ: 'valka', nazev: 'Třicetiletá válka', text: 'Válka, která začala v Čechách a zasáhla celou Evropu. České země přišly o velkou část obyvatel.', wiki: 'Třicetiletá válka' },
  { id: 'bila-hora', od: 1620, typ: 'bitva', nazev: 'Bitva na Bílé hoře', text: 'Za necelé dvě hodiny porazila císařská vojska stavovské. Fridrich Falcký utekl.', misto: 'Bílá hora', wiki: 'Bitva na Bílé hoře' },
  { id: 'poprava-1621', od: 1621, typ: 'politika', nazev: 'Staroměstská exekuce', text: 'Na Staroměstském náměstí popravili 27 vůdců stavovského povstání.', misto: 'Praha', wiki: 'Staroměstská exekuce' },
  { id: 'obnovene-zrizeni', od: 1627, typ: 'politika', nazev: 'Obnovené zřízení zemské', text: 'Povolena zůstala jen katolická víra a tisíce nekatolíků odešly ze země.', wiki: 'Obnovené zřízení zemské' },
  { id: 'valdstejn-smrt', od: 1634, typ: 'politika', nazev: 'Zavraždění Valdštejna', text: 'Císařští důstojníci zavraždili Albrechta z Valdštejna v Chebu.', misto: 'Cheb', wiki: 'Albrecht z Valdštejna' },
  { id: 'svedove-praha', od: 1648, typ: 'bitva', nazev: 'Švédové v Praze', text: 'Švédové vyplenili Pražský hrad a Malou Stranu. Ďáblova bible je od té doby ve Stockholmu.', misto: 'Praha', wiki: 'Bitva o Prahu (1648)' },
  { id: 'mor-1680', od: 1679, do: 1680, typ: 'mor', nazev: 'Morová epidemie', text: 'Mor zasáhl Prahu a velkou část Čech. Ve stejném roce vypuklo velké selské povstání.', misto: 'Praha', wiki: 'Morová epidemie v českých zemích (1679–1681)' },
  { id: 'viden-1683', od: 1683, typ: 'bitva', nazev: 'Obléhání Vídně', text: 'Turci oblehli Vídeň. Habsburkové je s pomocí polského krále Jana Sobieského porazili.', misto: 'Vídeň', wiki: 'Bitva u Vídně' },
  { id: 'mor-1713', od: 1713, do: 1715, typ: 'mor', nazev: 'Poslední velký mor', text: 'Poslední velká morová epidemie v českých zemích. Připomínají ji morové sloupy na náměstích.', wiki: 'Morový sloup' },
  { id: 'slezske-valky', od: 1740, do: 1748, typ: 'valka', nazev: 'Válka o rakouské dědictví', text: 'Pruský král Fridrich II. napadl Slezsko. Marie Terezie musela bojovat o své dědictví.', wiki: 'Válka o rakouské dědictví' },
  { id: 'sedmileta', od: 1756, do: 1763, typ: 'valka', nazev: 'Sedmiletá válka', text: 'Marie Terezie se pokusila získat Slezsko zpět. Nepodařilo se to.', wiki: 'Sedmiletá válka' },
  { id: 'kolin', od: 1757, typ: 'bitva', nazev: 'Bitva u Kolína', text: 'Rakouská armáda porazila Fridricha II. Byla to jeho první velká porážka.', misto: 'Kolín', wiki: 'Bitva u Kolína' },
  { id: 'hladomor', od: 1770, do: 1772, typ: 'hladomor', nazev: 'Velký hladomor', text: 'Po neúrodách zemřely v Čechách hladem a nemocemi desítky tisíc lidí. Jeden z nejhorších hladomorů v dějinách země.', wiki: 'Hladomor v českých zemích (1770–1772)' },
  { id: 'skolni-rad', od: 1774, typ: 'kultura', nazev: 'Povinná školní docházka', text: 'Marie Terezie zavedla povinnou školní docházku.', wiki: 'Povinná školní docházka' },
  { id: 'nevolnictvi', od: 1781, typ: 'politika', nazev: 'Zrušení nevolnictví', text: 'Josef II. zrušil nevolnictví a toleranční patent povolil i evangelíky a pravoslavné.', wiki: 'Patent o zrušení nevolnictví' },
  { id: 'don-giovanni', od: 1787, typ: 'kultura', nazev: 'Premiéra Dona Giovanniho', text: 'Mozart uvedl ve Stavovském divadle v Praze svou operu Don Giovanni.', misto: 'Praha', wiki: 'Don Giovanni' },
  { id: 'slavkov', od: 1805, typ: 'bitva', nazev: 'Bitva u Slavkova', text: 'Bitva tří císařů. Napoleon porazil rakouské a ruské vojsko.', misto: 'Slavkov', wiki: 'Bitva u Slavkova' },
  { id: 'cholera', od: 1831, do: 1832, typ: 'mor', nazev: 'Cholera', text: 'Do českých zemí poprvé dorazila cholera z Asie.', wiki: 'Cholera' },
  { id: 'vlak-brno', od: 1839, typ: 'stavba', nazev: 'První vlak do Brna', text: 'Na Severní dráze císaře Ferdinanda přijel do Brna první vlak z Vídně.', misto: 'Brno', wiki: 'Severní dráha císaře Ferdinanda' },
  { id: 'vlak-praha', od: 1845, typ: 'stavba', nazev: 'První vlak do Prahy', text: 'Z Olomouce do Prahy přijel první vlak.', misto: 'Praha', wiki: 'Železniční trať Česká Třebová – Praha' },
  { id: 'revoluce-1848', od: 1848, typ: 'politika', nazev: 'Revoluce 1848', text: 'Revoluce v celé Evropě. Zrušila se robota a v Praze se sešel Slovanský sjezd.', misto: 'Praha', wiki: 'Revoluce 1848–1849 v Rakouském císařství' },
  { id: 'hradec-1866', od: 1866, typ: 'bitva', nazev: 'Bitva u Hradce Králové', text: 'Pruská armáda porazila rakouskou. Byla to jedna z největších bitev 19. století.', misto: 'Sadová', wiki: 'Bitva u Hradce Králové' },
  { id: 'narodni-divadlo', od: 1868, typ: 'kultura', nazev: 'Základní kámen Národního divadla', text: 'Na stavbu Národního divadla přispívali lidé z celé země. Otevřelo se v roce 1881, po požáru znovu 1883.', misto: 'Praha', wiki: 'Národní divadlo' },
  { id: 'narodni-divadlo-2', od: 1883, typ: 'kultura', nazev: 'Národní divadlo otevřeno', text: 'Po požáru se Národní divadlo znovu otevřelo Smetanovou Libuší.', misto: 'Praha', wiki: 'Národní divadlo' },
  { id: 'vystava-1891', od: 1891, typ: 'kultura', nazev: 'Jubilejní výstava', text: 'Na výstavě v Praze se představil průmysl českých zemí. Postavila se i Petřínská rozhledna.', misto: 'Praha', wiki: 'Jubilejní zemská výstava v Praze 1891' },
  { id: 'laurin-klement', od: 1895, typ: 'veda', nazev: 'Laurin & Klement', text: 'V Mladé Boleslavi začali vyrábět jízdní kola, později motocykly a auta. Dnešní Škoda Auto.', misto: 'Mladá Boleslav', wiki: 'Laurin & Klement' },
  { id: 'ww1', od: 1914, do: 1918, typ: 'valka', nazev: 'První světová válka', text: 'Po atentátu v Sarajevu začala válka. Z českých zemí narukovaly statisíce mužů.', wiki: 'První světová válka' },
  { id: 'chripka', od: 1918, do: 1920, typ: 'mor', nazev: 'Španělská chřipka', text: 'Pandemie chřipky zabila ve světě desítky milionů lidí, mezi nimi i malíře Egona Schieleho a Bohumila Kubištu.', wiki: 'Španělská chřipka' },
  { id: 'vznik-csr', od: 1918, typ: 'politika', nazev: 'Vznik Československa', text: '28. října 1918 vyhlásil Národní výbor v Praze samostatný stát.', misto: 'Praha', wiki: 'Vznik Československa' },
  { id: 'krize', od: 1929, do: 1934, typ: 'krize', nazev: 'Velká hospodářská krize', text: 'Krize z USA zasáhla průmyslové české země. Nezaměstnaných bylo v Československu přes 900 tisíc.', wiki: 'Velká hospodářská krize' },
  { id: 'mnichov', od: 1938, typ: 'politika', nazev: 'Mnichovská dohoda', text: 'Německo, Itálie, Británie a Francie rozhodly bez Československa o odstoupení pohraničí.', wiki: 'Mnichovská dohoda' },
  { id: 'ww2', od: 1939, do: 1945, typ: 'valka', nazev: 'Druhá světová válka', text: 'Okupace, nucené práce a holocaust. V Pinkasově synagoze v Praze je napsáno 77 297 jmen židovských obětí z Čech a Moravy.', wiki: 'Druhá světová válka' },
  { id: 'heydrich', od: 1942, typ: 'politika', nazev: 'Atentát na Heydricha', text: 'Parašutisté z Londýna zaútočili na zastupujícího říšského protektora. Nacisté se pomstili vyhlazením Lidic a Ležáků.', misto: 'Lidice', wiki: 'Atentát na Reinharda Heydricha' },
  { id: 'povstani-1945', od: 1945, typ: 'bitva', nazev: 'Pražské povstání', text: 'Praha povstala 5. května. Válka v Evropě skončila 8. května.', misto: 'Praha', wiki: 'Pražské povstání' },
  { id: 'odsun', od: 1945, do: 1946, typ: 'politika', nazev: 'Odsun Němců', text: 'Z Československa muselo odejít kolem tří milionů Němců.', wiki: 'Vysídlení Němců z Československa' },
  { id: 'unor-1948', od: 1948, typ: 'politika', nazev: 'Únorový převrat', text: 'Komunistická strana převzala moc. Následovaly politické procesy a znárodnění.', misto: 'Praha', wiki: 'Únor 1948' },
  { id: 'menova-reforma', od: 1953, typ: 'politika', nazev: 'Měnová reforma', text: 'Měnová reforma připravila lidi o úspory. V Plzni proti ní demonstrovali dělníci.', misto: 'Plzeň', wiki: 'Československá měnová reforma (1953)' },
  { id: 'prazske-jaro', od: 1968, typ: 'politika', nazev: 'Pražské jaro a okupace', text: 'Uvolnění režimu ukončila 21. srpna invaze vojsk Varšavské smlouvy.', misto: 'Praha', wiki: 'Pražské jaro' },
  { id: 'normalizace', od: 1969, do: 1987, typ: 'politika', nazev: 'Normalizace', text: 'Návrat tvrdého režimu po Pražském jaru. Tisíce lidí přišly o práci a sovětská vojska zůstala v zemi.', wiki: 'Normalizace' },
  { id: 'charta', od: 1977, typ: 'politika', nazev: 'Charta 77', text: 'Disidenti v čele s Václavem Havlem vyzvali režim, aby dodržoval lidská práva.', misto: 'Praha', wiki: 'Charta 77' },
  { id: 'sametova', od: 1989, typ: 'politika', nazev: 'Sametová revoluce', text: 'Po zásahu proti studentům 17. listopadu padl komunistický režim.', misto: 'Praha', wiki: 'Sametová revoluce' },
  { id: 'rozdeleni', od: 1993, typ: 'politika', nazev: 'Rozdělení Československa', text: 'Československo se pokojně rozdělilo na Českou a Slovenskou republiku.', wiki: 'Rozdělení Československa' },
  { id: 'povodne-1997', od: 1997, typ: 'povoden', nazev: 'Povodně na Moravě', text: 'Červencové povodně zasáhly Moravu a Slezsko.', misto: 'Olomouc', wiki: 'Povodně na Moravě a Odře (1997)' },
  { id: 'nagano', od: 1998, typ: 'sport', nazev: 'Nagano', text: 'Čeští hokejisté vyhráli olympijský turnaj v Naganu.', wiki: 'Lední hokej na Zimních olympijských hrách 1998' },
  { id: 'nato', od: 1999, typ: 'politika', nazev: 'Vstup do NATO', text: 'Česko se stalo členem Severoatlantické aliance.', wiki: 'Severoatlantická aliance' },
  { id: 'povodne-2002', od: 2002, typ: 'povoden', nazev: 'Povodně v Čechách', text: 'Srpnové povodně zaplavily Prahu i velkou část Čech.', misto: 'Praha', wiki: 'Povodeň v Česku (2002)' },
  { id: 'eu', od: 2004, typ: 'politika', nazev: 'Vstup do Evropské unie', text: '1. května 2004 se Česko stalo členem Evropské unie.', wiki: 'Vstup Česka do Evropské unie' },
  { id: 'schengen', od: 2007, typ: 'politika', nazev: 'Schengen', text: 'Zmizely kontroly na hranicích se sousedy.', wiki: 'Schengenský prostor' },
  { id: 'covid', od: 2020, do: 2022, typ: 'mor', nazev: 'Pandemie covidu-19', text: 'Pandemie nového koronaviru. Školy a obchody se zavíraly, nemoc zabila v Česku desítky tisíc lidí.', wiki: 'Pandemie covidu-19 v Česku' },
];

// ---------------------------------------------------------------- obyvatelé na území dnešního Česka (ČSÚ)
// Do roku 1850 odhady, pak sčítání lidu. Poslední číslo: stav k 30. 6. 2026 (předběžně, ČSÚ).
export const OBYVATELE: { rok: number; od: number; do?: number; popis: string; odhad: boolean }[] = [
  { rok: 550, od: 350_000, do: 500_000, popis: '5.–6. století', odhad: true },
  { rok: 1050, od: 680_000, popis: 'kolem roku 1050', odhad: true },
  { rok: 1200, od: 1_235_000, popis: 'kolem roku 1200', odhad: true },
  { rok: 1400, od: 2_800_000, do: 3_270_000, popis: 'kolem roku 1400', odhad: true },
  { rok: 1500, od: 1_625_000, do: 2_000_000, popis: 'kolem roku 1500', odhad: true },
  { rok: 1600, od: 2_000_000, do: 2_440_000, popis: 'kolem roku 1600', odhad: true },
  { rok: 1650, od: 1_725_000, popis: 'kolem roku 1650', odhad: true },
  { rok: 1700, od: 2_527_000, do: 2_725_000, popis: 'v roce 1700', odhad: true },
  { rok: 1754, od: 3_800_000, popis: 'v roce 1754', odhad: true },
  { rok: 1787, od: 4_578_000, popis: 'v roce 1787', odhad: true },
  { rok: 1800, od: 4_812_000, popis: 'v roce 1800', odhad: true },
  { rok: 1840, od: 6_341_000, popis: 'v roce 1840', odhad: true },
  { rok: 1850, od: 6_838_000, popis: 'v roce 1850', odhad: true },
  { rok: 1857, od: 7_016_531, popis: 'sčítání 1857', odhad: false },
  { rok: 1869, od: 7_565_463, popis: 'sčítání 1869', odhad: false },
  { rok: 1880, od: 8_223_227, popis: 'sčítání 1880', odhad: false },
  { rok: 1890, od: 8_666_456, popis: 'sčítání 1890', odhad: false },
  { rok: 1900, od: 9_374_028, popis: 'sčítání 1900', odhad: false },
  { rok: 1910, od: 10_076_727, popis: 'sčítání 1910', odhad: false },
  { rok: 1921, od: 10_009_480, popis: 'sčítání 1921', odhad: false },
  { rok: 1930, od: 10_674_240, popis: 'sčítání 1930', odhad: false },
  { rok: 1950, od: 8_896_086, popis: 'sčítání 1950', odhad: false },
  { rok: 1961, od: 9_571_531, popis: 'sčítání 1961', odhad: false },
  { rok: 1970, od: 9_807_697, popis: 'sčítání 1970', odhad: false },
  { rok: 1980, od: 10_291_927, popis: 'sčítání 1980', odhad: false },
  { rok: 1991, od: 10_302_215, popis: 'sčítání 1991', odhad: false },
  { rok: 2001, od: 10_230_060, popis: 'sčítání 2001', odhad: false },
  { rok: 2011, od: 10_436_560, popis: 'sčítání 2011', odhad: false },
  { rok: 2021, od: 10_524_167, popis: 'sčítání 2021', odhad: false },
  { rok: 2026, od: 10_903_655, popis: 'k 30. 6. 2026, předběžně', odhad: false },
];
export const ZDROJ_OBYVATEL = { nazev: 'ČSÚ, Obyvatelstvo na území Česka od 5.–6. století', url: 'https://csu.gov.cz/' };

// ---------------------------------------------------------------- rychlé skoky (menu, boční panel, osa)
export const KLICOVE_ROKY: { rok: number; nazev: string }[] = [
  { rok: 623, nazev: 'Sámo' }, { rok: 884, nazev: 'Velká Morava' }, { rok: 935, nazev: 'sv. Václav' }, { rok: 1270, nazev: 'Otakar II.' },
  { rok: 1355, nazev: 'Karel IV.' }, { rok: 1420, nazev: 'Husité' }, { rok: 1526, nazev: 'Habsburkové' }, { rok: 1620, nazev: 'Bílá hora' },
  { rok: 1742, nazev: 'Ztráta Slezska' }, { rok: 1918, nazev: 'Československo' }, { rok: 1939, nazev: 'Protektorát' },
  { rok: 1968, nazev: 'Okupace' }, { rok: 1989, nazev: 'Listopad' }, { rok: 1993, nazev: 'Česko' },
];

export const ROK_OD = 600;
export const ROK_DO = 2026;
