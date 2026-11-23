// Ozbrojené konflikty ve světě: vrstva Konflikty na stránce Svět (podle reelu z 5. 10. 2026).
//
// Jak aktualizovat (jednou za čas, třeba když vyjde nová ročenka UCDP, obvykle v červnu):
//   1. Uprav seznam KONFLIKTY: přidej nový konflikt, smaž skončený, přepiš oběti a úroveň.
//      zeme = kódy států (ISO 3166-1, tři písmena), na jejichž území se bojuje. Stát, který bojuje
//      jen jinde (USA, Velká Británie), se nebarví. Rusko se nebarví celé, i když se bojuje v příhraničí.
//   2. Přepiš STAV (k jakému dni platí) a případně ZDROJE.
//   3. Glóbus, legenda, žebříček i detail státu se přepočítají samy.
//
// uroven: valka = aspoň 1 000 obětí v boji za rok (UCDP), konflikt = 25 až 999 obětí (UCDP),
//         zamrzly = spor pod prahem UCDP (vlastní výběr podle CFR Global Conflict Tracker)
// rok2026: boje v roce 2026, které ještě nejsou v datech UCDP (podle zpravodajství). Stát pak glóbus
//          ukáže jako válku 2026 (pruhy).
// obeti: oběti v boji za rok 2025, nejlepší odhad UCDP

import { dvojjazycne } from '../lib/jazyk';

export type Uroven = 'valka' | 'konflikt' | 'zamrzly';
export type Konflikt = {
  nazev: string; zeme: string[]; uroven: Uroven; od: number; strany: string;
  obeti?: number; rok2026?: boolean; pozn?: string;
  en?: Partial<Konflikt>;
};

export const STAV = '1. 10. 2026';
export const REEL = 'https://www.instagram.com/reel/DeHV5h2qLTR/';
export const ZDROJE = [
  { nazev: 'UCDP, Uppsala Conflict Data Program (ročenka za rok 2025)', url: 'https://ucdp.uu.se/' },
  { nazev: 'CFR Global Conflict Tracker (zamrzlé konflikty)', url: 'https://www.cfr.org/global-conflict-tracker' },
];


// Anglické texty pro anglickou verzi webu (klíč = český název konfliktu). Nový konflikt sem připiš taky.
const EN: Record<string, Partial<Konflikt>> = {
  "Rusko–Ukrajina": {"nazev": "Russia–Ukraine", "strany": "Russia (+ North Korean troops) × Ukraine", "pozn": "The world's deadliest conflict for the third year in a row. Fighting also in the Russian border area."},
  "Izrael–Gaza": {"nazev": "Israel–Gaza", "strany": "Israel × Hamas, PIJ", "pozn": "Formal ceasefire since 10 Oct 2025, strikes continue."},
  "Súdán: občanská válka": {"nazev": "Sudan: civil war", "strany": "SAF army × RSF", "pozn": "Plus tens of thousands of civilian deaths after the fall of El Fasher."},
  "DR Kongo: M23": {"nazev": "DR Congo: M23", "strany": "government × AFC/M23 (+ Rwanda)", "pozn": "The UCDP high estimate is 21,297 deaths."},
  "Etiopie: Amhara": {"nazev": "Ethiopia: Amhara", "strany": "government × Fano"},
  "Somálsko: aš-Šabáb": {"nazev": "Somalia: al-Shabaab", "strany": "government (+ AU mission, USA) × al-Shabaab"},
  "Burkina Faso: JNIM": {"nazev": "Burkina Faso: JNIM", "strany": "government × JNIM"},
  "Pákistán: TTP": {"nazev": "Pakistan: TTP", "strany": "government × TTP"},
  "Nigérie: Islámský stát": {"nazev": "Nigeria: Islamic State", "strany": "government × ISWAP"},
  "Myanmar: občanská válka": {"nazev": "Myanmar: civil war", "strany": "junta × NUG"},
  "Írán–Izrael": {"nazev": "Iran–Israel", "strany": "Israel (+ USA) × Iran", "pozn": "A twelve-day war in 2025."},
  "Haiti: gangy": {"nazev": "Haiti: gangs", "strany": "government × Viv Ansanm gangs", "pozn": "The first war in the Americas since 2005."},
  "Mali: JNIM": {"nazev": "Mali: JNIM", "strany": "government (+ Russia) × JNIM"},
  "Írán: Balúčistán": {"nazev": "Iran: Baluchistan", "strany": "government × Jaish al-Adl"},
  "Irák: Islámský stát": {"nazev": "Iraq: Islamic State", "strany": "government (+ France, UK, USA) × IS"},
  "Izrael–Sýrie": {"nazev": "Israel–Syria", "strany": "Israel × Syria"},
  "Izrael–Jemen": {"nazev": "Israel–Yemen", "strany": "Israel × Houthis"},
  "Izrael–Hizballáh": {"nazev": "Israel–Hezbollah", "strany": "Israel × Hezbollah"},
  "Sýrie: Asadovi loajalisté": {"nazev": "Syria: Assad loyalists", "strany": "government × Military Council for the Liberation of Syria"},
  "Sýrie: Islámský stát": {"nazev": "Syria: Islamic State", "strany": "government (+ USA) × IS"},
  "Sýrie: Rojava": {"nazev": "Syria: Rojava", "strany": "government (+ Turkey) × SDF"},
  "Turecko: Kurdistán": {"nazev": "Turkey: Kurdistan", "strany": "government × PKK", "pozn": "The PKK announced its dissolution in May 2025."},
  "Rudé moře": {"nazev": "Red Sea", "strany": "USA, UK and others × Houthis"},
  "Jemen: vláda": {"nazev": "Yemen: government", "strany": "Houthis × Presidential Council (+ Saudi Arabia, UAE)"},
  "Jemen: Jižní Jemen": {"nazev": "Yemen: South Yemen", "strany": "Houthis × STC"},
  "Afghánistán: NRF": {"nazev": "Afghanistan: NRF", "strany": "Taliban × NRF"},
  "Afghánistán: Islámský stát": {"nazev": "Afghanistan: Islamic State", "strany": "Taliban × IS (ISKP)"},
  "Afghánistán–Pákistán": {"nazev": "Afghanistan–Pakistan", "strany": "Pakistan × Afghanistan"},
  "Kambodža–Thajsko": {"nazev": "Cambodia–Thailand", "strany": "Cambodia × Thailand", "pozn": "Border dispute, active for the first time since 2011."},
  "Indie–Pákistán": {"nazev": "India–Pakistan", "strany": "India × Pakistan", "pozn": "Clash in May 2025."},
  "Indie: maoisté": {"nazev": "India: Maoists", "strany": "government × CPI-Maoist"},
  "Indie: Kašmír": {"nazev": "India: Kashmir", "strany": "government × Kashmiri insurgents"},
  "Indie: severovýchod": {"nazev": "India: Northeast", "strany": "government × UNLFW"},
  "Indonésie: Západní Papua": {"nazev": "Indonesia: West Papua", "strany": "government × OPM"},
  "Myanmar: Arakan": {"nazev": "Myanmar: Arakan", "strany": "junta × Arakan Army"},
  "Myanmar: Kačjinsko": {"nazev": "Myanmar: Kachin", "strany": "junta × KIO"},
  "Myanmar: Karenové": {"nazev": "Myanmar: Karen", "strany": "junta × KNU"},
  "Myanmar: Karenni": {"nazev": "Myanmar: Karenni", "strany": "junta × KNPP"},
  "Pákistán: Balúčistán": {"nazev": "Pakistan: Baluchistan", "strany": "government × BRAS"},
  "Pákistán: Islámský stát": {"nazev": "Pakistan: Islamic State", "strany": "government × IS"},
  "Filipíny: komunisté": {"nazev": "Philippines: communists", "strany": "government × CPP (NPA)"},
  "Thajsko: Patani": {"nazev": "Thailand: Patani", "strany": "government × Patani insurgents"},
  "Angola: Cabinda": {"nazev": "Angola: Cabinda", "strany": "government × FLEC-FAC"},
  "Benin: JNIM": {"nazev": "Benin: JNIM", "strany": "government × JNIM"},
  "Burkina Faso: Islámský stát": {"nazev": "Burkina Faso: Islamic State", "strany": "government × IS"},
  "Kamerun: Ambazonie": {"nazev": "Cameroon: Ambazonia", "strany": "government × Ambazonian separatists"},
  "Kamerun: Boko Haram": {"nazev": "Cameroon: Boko Haram", "strany": "government (+ Chad) × Boko Haram"},
  "Kamerun: Islámský stát": {"nazev": "Cameroon: Islamic State", "strany": "government (+ Nigeria) × IS"},
  "Středoafrická republika": {"nazev": "Central African Republic", "strany": "government (+ MINUSCA, Russian Africa Corps) × CPC"},
  "DR Kongo: Islámský stát": {"nazev": "DR Congo: Islamic State", "strany": "government (+ Uganda) × IS (ADF)"},
  "Etiopie: Oromie": {"nazev": "Ethiopia: Oromia", "strany": "government × OLA"},
  "Keňa: aš-Šabáb": {"nazev": "Kenya: al-Shabaab", "strany": "government × al-Shabaab"},
  "Mali: Islámský stát": {"nazev": "Mali: Islamic State", "strany": "government (+ Russia) × IS"},
  "Mali: Azavad": {"nazev": "Mali: Azawad", "strany": "government (+ Russia) × FLA (Tuareg)"},
  "Mosambik: Islámský stát": {"nazev": "Mozambique: Islamic State", "strany": "government (+ Rwanda) × IS"},
  "Mosambik: Naparama": {"nazev": "Mozambique: Naparama", "strany": "government × Naparama"},
  "Niger: JNIM": {"nazev": "Niger: JNIM", "strany": "government × JNIM"},
  "Niger: Islámský stát": {"nazev": "Niger: Islamic State", "strany": "government × IS"},
  "Nigérie: Boko Haram": {"nazev": "Nigeria: Boko Haram", "strany": "government (+ Chad, Niger) × Boko Haram"},
  "Nigérie: Biafra": {"nazev": "Nigeria: Biafra", "strany": "government × IPOB"},
  "Rwanda: FDLR": {"nazev": "Rwanda: FDLR", "strany": "government × FDLR", "pozn": "Fighting mostly on the territory of DR Congo."},
  "Somálsko: Islámský stát": {"nazev": "Somalia: Islamic State", "strany": "government (+ USA) × IS"},
  "Jižní Súdán": {"nazev": "South Sudan", "strany": "government × SPLM/A-IO"},
  "Togo: JNIM": {"nazev": "Togo: JNIM", "strany": "government × JNIM"},
  "Kolumbie": {"nazev": "Colombia", "strany": "government × ELN, FARC-EMC"},
  "Korejský poloostrov": {"nazev": "Korean Peninsula", "strany": "North Korea × South Korea (+ USA)", "pozn": "Armistice from 1953, a peace treaty was never signed."},
  "Kypr": {"nazev": "Cyprus", "strany": "Republic of Cyprus × Northern Cyprus (+ Turkey)", "pozn": "The island is divided by a UN buffer zone."},
  "Podněstří": {"nazev": "Transnistria", "strany": "Moldova × separatists (+ Russian troops)"},
  "Abcházie a Jižní Osetie": {"nazev": "Abkhazia and South Ossetia", "strany": "Georgia × separatists (+ Russia)", "pozn": "War in 2008."},
  "Kosovo–Srbsko": {"nazev": "Kosovo–Serbia", "strany": "Kosovo × Serbia", "pozn": "War in 1998–1999, tensions persist."},
  "Indie–Čína: himálajská hranice": {"nazev": "India–China: Himalayan border", "strany": "India × China", "pozn": "Border dispute in Ladakh, the last major clash in the Galwan Valley in 2020."},
  "Západní Sahara": {"nazev": "Western Sahara", "strany": "Morocco × Polisario", "pozn": "The 1991 ceasefire collapsed in 2020."},
  "Válka USA a Izraele s Íránem": {"nazev": "US and Israeli war with Iran", "strany": "USA, Israel × Iran", "pozn": "Since 28 Feb 2026, ceasefire on 8 Apr, fighting resumed on 8 Jul."},
  "Válka v Libanonu": {"nazev": "War in Lebanon", "strany": "Israel × Hezbollah", "pozn": "Since 2 Mar 2026, formally a temporary ceasefire since 16 Apr."},
  "Pákistán–Afghánistán: otevřená válka": {"nazev": "Pakistan–Afghanistan: open war", "strany": "Pakistan × Taliban", "pozn": "Pakistan declared open war on 27 Feb 2026."},
  "Jemen: obnovená válka": {"nazev": "Yemen: renewed war", "strany": "Houthis × government (+ Saudi Arabia)", "pozn": "Since July 2026, Saudi air strikes."},
};

export const KONFLIKTY: Konflikt[] = ([
  // --- války (UCDP 2025)
  { nazev: 'Rusko–Ukrajina', zeme: ['UKR'], uroven: 'valka', od: 2022, strany: 'Rusko (+ vojáci KLDR) × Ukrajina', obeti: 94741, pozn: 'Nejsmrtelnější konflikt světa třetí rok po sobě. Boje i v ruském příhraničí.' },
  { nazev: 'Izrael–Gaza', zeme: ['PSE', 'ISR'], uroven: 'valka', od: 2023, strany: 'Izrael × Hamás, PIJ', obeti: 14434, pozn: 'Formální příměří od 10. 10. 2025, údery pokračují.' },
  { nazev: 'Súdán: občanská válka', zeme: ['SDN'], uroven: 'valka', od: 2023, strany: 'armáda SAF × RSF', obeti: 12269, pozn: 'Navíc desítky tisíc civilních obětí po pádu El Fašíru.' },
  { nazev: 'DR Kongo: M23', zeme: ['COD'], uroven: 'valka', od: 2021, strany: 'vláda × AFC/M23 (+ Rwanda)', obeti: 4428, pozn: 'Horní odhad UCDP je 21 297 obětí.' },
  { nazev: 'Etiopie: Amhara', zeme: ['ETH'], uroven: 'valka', od: 2023, strany: 'vláda × Fano', obeti: 3835 },
  { nazev: 'Somálsko: aš-Šabáb', zeme: ['SOM'], uroven: 'valka', od: 2006, strany: 'vláda (+ mise AU, USA) × aš-Šabáb', obeti: 2989 },
  { nazev: 'Burkina Faso: JNIM', zeme: ['BFA'], uroven: 'valka', od: 2018, strany: 'vláda × JNIM', obeti: 2939 },
  { nazev: 'Pákistán: TTP', zeme: ['PAK'], uroven: 'valka', od: 2007, strany: 'vláda × TTP', obeti: 2511 },
  { nazev: 'Nigérie: Islámský stát', zeme: ['NGA'], uroven: 'valka', od: 2015, strany: 'vláda × ISWAP', obeti: 1662 },
  { nazev: 'Myanmar: občanská válka', zeme: ['MMR'], uroven: 'valka', od: 2021, strany: 'junta × NUG', obeti: 1353 },
  { nazev: 'Írán–Izrael', zeme: ['IRN', 'ISR'], uroven: 'valka', od: 2018, strany: 'Izrael (+ USA) × Írán', obeti: 1222, pozn: 'V roce 2025 dvanáctidenní válka.' },
  { nazev: 'Haiti: gangy', zeme: ['HTI'], uroven: 'valka', od: 2024, strany: 'vláda × gangy Viv Ansanm', obeti: 1211, pozn: 'První válka v Americe od roku 2005.' },
  { nazev: 'Mali: JNIM', zeme: ['MLI'], uroven: 'valka', od: 2012, strany: 'vláda (+ Rusko) × JNIM', obeti: 1086 },

  // --- ozbrojené konflikty (UCDP 2025)
  { nazev: 'Írán: Balúčistán', zeme: ['IRN'], uroven: 'konflikt', od: 2023, strany: 'vláda × Džajš al-Adl', obeti: 52 },
  { nazev: 'Irák: Islámský stát', zeme: ['IRQ'], uroven: 'konflikt', od: 2004, strany: 'vláda (+ Francie, VB, USA) × IS', obeti: 77 },
  { nazev: 'Izrael–Sýrie', zeme: ['SYR'], uroven: 'konflikt', od: 2025, strany: 'Izrael × Sýrie', obeti: 35 },
  { nazev: 'Izrael–Jemen', zeme: ['YEM', 'ISR'], uroven: 'konflikt', od: 2025, strany: 'Izrael × Húsíové', obeti: 164 },
  { nazev: 'Izrael–Hizballáh', zeme: ['LBN'], uroven: 'konflikt', od: 2023, strany: 'Izrael × Hizballáh', obeti: 337 },
  { nazev: 'Sýrie: Asadovi loajalisté', zeme: ['SYR'], uroven: 'konflikt', od: 2025, strany: 'vláda × Vojenská rada pro osvobození Sýrie', obeti: 500 },
  { nazev: 'Sýrie: Islámský stát', zeme: ['SYR'], uroven: 'konflikt', od: 2013, strany: 'vláda (+ USA) × IS', obeti: 29 },
  { nazev: 'Sýrie: Rojava', zeme: ['SYR'], uroven: 'konflikt', od: 2023, strany: 'vláda (+ Turecko) × SDF', obeti: 171 },
  { nazev: 'Turecko: Kurdistán', zeme: ['TUR'], uroven: 'konflikt', od: 2015, strany: 'vláda × PKK', obeti: 55, pozn: 'PKK v květnu 2025 oznámila rozpuštění.' },
  { nazev: 'Rudé moře', zeme: ['YEM'], uroven: 'konflikt', od: 2024, strany: 'USA, VB a další × Húsíové', obeti: 781 },
  { nazev: 'Jemen: vláda', zeme: ['YEM'], uroven: 'konflikt', od: 2008, strany: 'Húsíové × Prezidentská rada (+ Saúdská Arábie, SAE)', obeti: 444 },
  { nazev: 'Jemen: Jižní Jemen', zeme: ['YEM'], uroven: 'konflikt', od: 2025, strany: 'Húsíové × STC', obeti: 25 },
  { nazev: 'Afghánistán: NRF', zeme: ['AFG'], uroven: 'konflikt', od: 1978, strany: 'Tálibán × NRF', obeti: 25 },
  { nazev: 'Afghánistán: Islámský stát', zeme: ['AFG'], uroven: 'konflikt', od: 2015, strany: 'Tálibán × IS (ISKP)', obeti: 56 },
  { nazev: 'Afghánistán–Pákistán', zeme: ['AFG', 'PAK'], uroven: 'konflikt', od: 2024, strany: 'Pákistán × Afghánistán', obeti: 178 },
  { nazev: 'Kambodža–Thajsko', zeme: ['KHM', 'THA'], uroven: 'konflikt', od: 2025, strany: 'Kambodža × Thajsko', obeti: 252, pozn: 'Spor o hranici, aktivní poprvé od roku 2011.' },
  { nazev: 'Indie–Pákistán', zeme: ['IND', 'PAK'], uroven: 'konflikt', od: 2025, strany: 'Indie × Pákistán', obeti: 67, pozn: 'Střet v květnu 2025.' },
  { nazev: 'Indie: maoisté', zeme: ['IND'], uroven: 'konflikt', od: 1996, strany: 'vláda × CPI-Maoist', obeti: 417 },
  { nazev: 'Indie: Kašmír', zeme: ['IND'], uroven: 'konflikt', od: 1990, strany: 'vláda × kašmírští povstalci', obeti: 93 },
  { nazev: 'Indie: severovýchod', zeme: ['IND'], uroven: 'konflikt', od: 2025, strany: 'vláda × UNLFW', obeti: 27 },
  { nazev: 'Indonésie: Západní Papua', zeme: ['IDN'], uroven: 'konflikt', od: 2018, strany: 'vláda × OPM', obeti: 104 },
  { nazev: 'Myanmar: Arakan', zeme: ['MMR'], uroven: 'konflikt', od: 2022, strany: 'junta × Arakanská armáda', obeti: 286 },
  { nazev: 'Myanmar: Kačjinsko', zeme: ['MMR'], uroven: 'konflikt', od: 2021, strany: 'junta × KIO', obeti: 220 },
  { nazev: 'Myanmar: Karenové', zeme: ['MMR'], uroven: 'konflikt', od: 2021, strany: 'junta × KNU', obeti: 151 },
  { nazev: 'Myanmar: Karenni', zeme: ['MMR'], uroven: 'konflikt', od: 2021, strany: 'junta × KNPP', obeti: 73 },
  { nazev: 'Pákistán: Balúčistán', zeme: ['PAK'], uroven: 'konflikt', od: 2019, strany: 'vláda × BRAS', obeti: 526 },
  { nazev: 'Pákistán: Islámský stát', zeme: ['PAK'], uroven: 'konflikt', od: 2025, strany: 'vláda × IS', obeti: 54 },
  { nazev: 'Filipíny: komunisté', zeme: ['PHL'], uroven: 'konflikt', od: 1999, strany: 'vláda × CPP (NPA)', obeti: 141 },
  { nazev: 'Thajsko: Patani', zeme: ['THA'], uroven: 'konflikt', od: 2003, strany: 'vláda × patanští povstalci', obeti: 36 },
  { nazev: 'Angola: Cabinda', zeme: ['AGO'], uroven: 'konflikt', od: 2024, strany: 'vláda × FLEC-FAC', obeti: 25 },
  { nazev: 'Benin: JNIM', zeme: ['BEN'], uroven: 'konflikt', od: 2022, strany: 'vláda × JNIM', obeti: 149 },
  { nazev: 'Burkina Faso: Islámský stát', zeme: ['BFA'], uroven: 'konflikt', od: 2019, strany: 'vláda × IS', obeti: 92 },
  { nazev: 'Kamerun: Ambazonie', zeme: ['CMR'], uroven: 'konflikt', od: 2017, strany: 'vláda × ambazonští separatisté', obeti: 133 },
  { nazev: 'Kamerun: Boko Haram', zeme: ['CMR'], uroven: 'konflikt', od: 2022, strany: 'vláda (+ Čad) × Boko Haram', obeti: 45 },
  { nazev: 'Kamerun: Islámský stát', zeme: ['CMR'], uroven: 'konflikt', od: 2025, strany: 'vláda (+ Nigérie) × IS', obeti: 62 },
  { nazev: 'Středoafrická republika', zeme: ['CAF'], uroven: 'konflikt', od: 2018, strany: 'vláda (+ MINUSCA, ruský Africa Corps) × CPC', obeti: 197 },
  { nazev: 'DR Kongo: Islámský stát', zeme: ['COD'], uroven: 'konflikt', od: 2017, strany: 'vláda (+ Uganda) × IS (ADF)', obeti: 36 },
  { nazev: 'Etiopie: Oromie', zeme: ['ETH'], uroven: 'konflikt', od: 2019, strany: 'vláda × OLA', obeti: 477 },
  { nazev: 'Keňa: aš-Šabáb', zeme: ['KEN'], uroven: 'konflikt', od: 2015, strany: 'vláda × aš-Šabáb', obeti: 44 },
  { nazev: 'Mali: Islámský stát', zeme: ['MLI'], uroven: 'konflikt', od: 2017, strany: 'vláda (+ Rusko) × IS', obeti: 189 },
  { nazev: 'Mali: Azavad', zeme: ['MLI'], uroven: 'konflikt', od: 2023, strany: 'vláda (+ Rusko) × FLA (Tuaregové)', obeti: 82 },
  { nazev: 'Mosambik: Islámský stát', zeme: ['MOZ'], uroven: 'konflikt', od: 2019, strany: 'vláda (+ Rwanda) × IS', obeti: 245 },
  { nazev: 'Mosambik: Naparama', zeme: ['MOZ'], uroven: 'konflikt', od: 2025, strany: 'vláda × Naparama', obeti: 51 },
  { nazev: 'Niger: JNIM', zeme: ['NER'], uroven: 'konflikt', od: 2021, strany: 'vláda × JNIM', obeti: 167 },
  { nazev: 'Niger: Islámský stát', zeme: ['NER'], uroven: 'konflikt', od: 2015, strany: 'vláda × IS', obeti: 535 },
  { nazev: 'Nigérie: Boko Haram', zeme: ['NGA'], uroven: 'konflikt', od: 2011, strany: 'vláda (+ Čad, Niger) × Boko Haram', obeti: 195 },
  { nazev: 'Nigérie: Biafra', zeme: ['NGA'], uroven: 'konflikt', od: 2021, strany: 'vláda × IPOB', obeti: 48 },
  { nazev: 'Rwanda: FDLR', zeme: ['RWA'], uroven: 'konflikt', od: 2022, strany: 'vláda × FDLR', obeti: 60, pozn: 'Boje převážně na území DR Konga.' },
  { nazev: 'Somálsko: Islámský stát', zeme: ['SOM'], uroven: 'konflikt', od: 2025, strany: 'vláda (+ USA) × IS', obeti: 106 },
  { nazev: 'Jižní Súdán', zeme: ['SSD'], uroven: 'konflikt', od: 2025, strany: 'vláda × SPLM/A-IO', obeti: 282 },
  { nazev: 'Togo: JNIM', zeme: ['TGO'], uroven: 'konflikt', od: 2022, strany: 'vláda × JNIM', obeti: 69 },
  { nazev: 'Kolumbie', zeme: ['COL'], uroven: 'konflikt', od: 1964, strany: 'vláda × ELN, FARC-EMC', obeti: 298 },

  // --- zamrzlé konflikty (pod prahem UCDP)
  { nazev: 'Korejský poloostrov', zeme: ['PRK', 'KOR'], uroven: 'zamrzly', od: 1950, strany: 'KLDR × Jižní Korea (+ USA)', pozn: 'Příměří z roku 1953, mírová smlouva nikdy nepodepsána.' },
  { nazev: 'Kypr', zeme: ['CYP'], uroven: 'zamrzly', od: 1974, strany: 'Kyperská republika × Severní Kypr (+ Turecko)', pozn: 'Ostrov dělí nárazníková zóna OSN.' },
  { nazev: 'Podněstří', zeme: ['MDA'], uroven: 'zamrzly', od: 1992, strany: 'Moldavsko × separatisté (+ ruská vojska)' },
  { nazev: 'Abcházie a Jižní Osetie', zeme: ['GEO'], uroven: 'zamrzly', od: 1992, strany: 'Gruzie × separatisté (+ Rusko)', pozn: 'Válka v roce 2008.' },
  { nazev: 'Kosovo–Srbsko', zeme: ['XKX'], uroven: 'zamrzly', od: 1998, strany: 'Kosovo × Srbsko', pozn: 'Válka 1998–1999, napětí trvá.' },
  { nazev: 'Indie–Čína: himálajská hranice', zeme: ['IND'], uroven: 'zamrzly', od: 1962, strany: 'Indie × Čína', pozn: 'Spor o hranici v Ladaku, poslední velký střet v údolí Galwán v roce 2020.' },
  { nazev: 'Západní Sahara', zeme: ['ESH'], uroven: 'zamrzly', od: 1975, strany: 'Maroko × Polisario', pozn: 'Příměří z roku 1991 se v roce 2020 zhroutilo.' },

  // --- rok 2026: podle zpravodajství, v datech UCDP zatím nejsou
  { nazev: 'Válka USA a Izraele s Íránem', zeme: ['IRN', 'ISR'], uroven: 'valka', od: 2026, strany: 'USA, Izrael × Írán', rok2026: true, pozn: 'Od 28. 2. 2026, příměří 8. 4., boje obnovené 8. 7.' },
  { nazev: 'Válka v Libanonu', zeme: ['LBN'], uroven: 'valka', od: 2026, strany: 'Izrael × Hizballáh', rok2026: true, pozn: 'Od 2. 3. 2026, formálně dočasné příměří od 16. 4.' },
  { nazev: 'Pákistán–Afghánistán: otevřená válka', zeme: ['AFG', 'PAK'], uroven: 'valka', od: 2026, strany: 'Pákistán × Tálibán', rok2026: true, pozn: 'Pákistán vyhlásil otevřenou válku 27. 2. 2026.' },
  { nazev: 'Jemen: obnovená válka', zeme: ['YEM'], uroven: 'valka', od: 2026, strany: 'Húsíové × vláda (+ Saúdská Arábie)', rok2026: true, pozn: 'Od července 2026, saúdské nálety.' },
] as Konflikt[]).map((k) => dvojjazycne({ ...k, en: EN[k.nazev] }));

const PORADI: Record<Uroven, number> = { valka: 0, konflikt: 1, zamrzly: 2 };
export const NAZEV_UROVNE: Record<Uroven, string> = dvojjazycne({ valka: 'válka', konflikt: 'ozbrojený konflikt', zamrzly: 'zamrzlý konflikt', en: { valka: 'war', konflikt: 'armed conflict', zamrzly: 'frozen conflict' } } as Record<Uroven, string>);

export type StatVKonfliktu = { a3: string; uroven: Uroven; rok2026: boolean; konflikty: Konflikt[]; obeti: number };

// Státy podle nejvážnějšího konfliktu na jejich území
export const STATY: Map<string, StatVKonfliktu> = (() => {
  const m = new Map<string, StatVKonfliktu>();
  for (const k of KONFLIKTY) {
    for (const a3 of k.zeme) {
      const s = m.get(a3) ?? { a3, uroven: k.uroven, rok2026: false, konflikty: [], obeti: 0 };
      if (PORADI[k.uroven] < PORADI[s.uroven]) s.uroven = k.uroven;
      if (k.rok2026) s.rok2026 = true;
      s.konflikty.push(k);
      s.obeti = Math.max(s.obeti, k.obeti ?? 0);
      m.set(a3, s);
    }
  }
  for (const s of m.values()) s.konflikty.sort((a, b) => PORADI[a.uroven] - PORADI[b.uroven] || (b.obeti ?? 0) - (a.obeti ?? 0) || Number(!!b.rok2026) - Number(!!a.rok2026));
  return m;
})();

// Seřazené: války (nejdřív podle největšího počtu obětí), konflikty, zamrzlé
export const STATY_PORADI = [...STATY.values()].sort((a, b) => PORADI[a.uroven] - PORADI[b.uroven] || b.obeti - a.obeti || Number(b.rok2026) - Number(a.rok2026));

export const POCTY = {
  valky: KONFLIKTY.filter((k) => k.uroven === 'valka' && !k.rok2026).length,
  konflikty: KONFLIKTY.filter((k) => k.uroven === 'konflikt').length,
  zamrzle: KONFLIKTY.filter((k) => k.uroven === 'zamrzly').length,
};
