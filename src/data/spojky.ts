// Hádanky hry Spojky (/hry/spojky/). Každý den jedna, pro všechny stejná, mění se o půlnoci (Praha).
// Hádanka č. 1 patří ke dni EPOCHA, č. 2 ke dni po něm atd. Nové hádanky se jen přidávají na konec pole.
// Už odehrané hádanky (starší než dnešek) se nemění, hráči je mají v archivu a ve výsledcích.
//
// Obtížnost: běžný den má 2–3 chytáky a fialová bývá slovní hříčka. Zhruba každý třetí den je malinko lehčí (lehci: true):
// známější slova a snazší chytáky, ale pořád s chytákem a hříčkou. Hráčům se to nijak neoznačuje, body jsou stejné.
// V každé hádance je aspoň jedna skupina ze zeměpisu nebo dat.
//
// Každá hádanka = 4 skupiny po 4 slovech, seřazené od nejlehčí (0, hořčicová) po nejtěžší (3, korálová).
//   nazev  — co mají slova společného (ukáže se po nalezení skupiny)
//   slova  — přesně 4 slova, VERZÁLKAMI, na ploše se nesmí opakovat
//   ikona  — obrázek skupiny (název ikony Tabler, musí být v src/data/spojky-ikony.ts; doplní skripty/spojky-ikony.mjs)
//   proc   — krátké vysvětlení do přehledu po hře (hlavně u slovních hříček)
//   pasti  — slova z JINÝCH skupin, která sem na první pohled taky patří (chytáky)
// Kontrola: node skripty/spojky-kontrola.mjs ověří, že každá hádanka má s chytáky jen jedno řešení.

export type SkupinaSpojek = { nazev: string; slova: string[]; ikona: string; proc?: string; pasti?: string[] };
export type HadankaSpojek = { lehci?: boolean; skupiny: SkupinaSpojek[] };

export const EPOCHA = '2026-11-30'; // hádanka č. 1 (den spuštění hry)

export const HADANKY: HadankaSpojek[] = [
  // 1 · 30. 11.
  {
    skupiny: [
      { nazev: 'Šelmy', slova: ['RYS', 'VLK', 'LIŠKA', 'TCHOŘ'], ikona: 'paw', pasti: ['LEV', 'KUNA'] },
      { nazev: 'Státy, které platí korunou', slova: ['DÁNSKO', 'ŠVÉDSKO', 'NORSKO', 'ISLAND'], ikona: 'crown', proc: 'Dánská, švédská, norská a islandská koruna.' },
      { nazev: 'Spojky', slova: ['ALE', 'NEBO', 'ANI', 'AVŠAK'], ikona: 'link', proc: 'Spojují věty a větné členy.', pasti: ['JEN'] },
      { nazev: 'Měny (i bývalé)', slova: ['JEN', 'LEV', 'KUNA', 'KORUNA'], ikona: 'coins', proc: 'Japonský jen, bulharský lev (od 2026 euro), chorvatská kuna (od 2023 euro) a koruna.' },
    ],
  },
  // 2 · 1. 12. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Hlavní města', slova: ['ŘÍM', 'PAŘÍŽ', 'VÍDEŇ', 'BERLÍN'], ikona: 'building-monument' },
      { nazev: 'Ptáci', slova: ['VRABEC', 'SÝKORA', 'ČÁP', 'DATEL'], ikona: 'feather', pasti: ['SOKOL', 'OREL'] },
      { nazev: 'České značky vozidel', slova: ['TATRA', 'ŠKODA', 'AVIA', 'ZETOR'], ikona: 'car' },
      { nazev: 'Sportovní a mládežnické spolky', slova: ['SOKOL', 'OREL', 'JUNÁK', 'PIONÝR'], ikona: 'flag', proc: 'Sokol, katolický Orel, skautský Junák a Pionýr.' },
    ],
  },
  // 3 · 2. 12.
  {
    skupiny: [
      { nazev: 'Himálaj', slova: ['EVEREST', 'ŠERPA', 'JAK', 'NEPÁL'], ikona: 'mountain', pasti: ['YETI'] },
      { nazev: 'Fotbalové kluby', slova: ['SPARTA', 'SLAVIA', 'BANÍK', 'DUKLA'], ikona: 'ball-football', pasti: ['RAPID'] },
      { nazev: 'Čeští filmoví režiséři', slova: ['MENZEL', 'SVĚRÁK', 'CHYTILOVÁ', 'HŘEBEJK'], ikona: 'movie', proc: 'Jiří Menzel, Jan Svěrák, Věra Chytilová, Jan Hřebejk.', pasti: ['FORMAN'] },
      { nazev: 'Modely Škody', slova: ['FAVORIT', 'YETI', 'FORMAN', 'RAPID'], ikona: 'car', proc: 'Favorit, Yeti, Rapid a Forman, kombi verze Favoritu z 90. let.' },
    ],
  },
  // 4 · 3. 12.
  {
    skupiny: [
      { nazev: 'Pohoří v Česku', slova: ['ŠUMAVA', 'BESKYDY', 'JESENÍKY', 'BRDY'], ikona: 'mountain' },
      { nazev: 'U pokladny a v letáku', slova: ['AKCE', 'VÝPRODEJ', 'KUPON', 'ÚČTENKA'], ikona: 'receipt', pasti: ['SLEVA'] },
      { nazev: 'Bílá ___', slova: ['HORA', 'PANÍ', 'KÁVA', 'NEMOC'], ikona: 'color-swatch', proc: 'Bílá hora, Bílá paní, bílá káva a Čapkova Bílá nemoc.', pasti: ['SOBOTA'] },
      { nazev: 'Ukrývají zvíře', slova: ['SOBOTA', 'MYŠLENKA', 'SLEVA', 'KOSTEL'], ikona: 'search', proc: 'SOBota, MYŠlenka, sLEVa, KOStel.' },
    ],
  },
  // 5 · 4. 12. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Květiny', slova: ['TULIPÁN', 'RŮŽE', 'KOPRETINA', 'NARCIS'], ikona: 'flower', pasti: ['JIŘINA'] },
      { nazev: 'Hudební nástroje', slova: ['HOUSLE', 'KYTARA', 'BUBEN', 'HARFA'], ikona: 'music', pasti: ['VIOLA'] },
      { nazev: 'Evropské řeky', slova: ['DUNAJ', 'RÝN', 'SEINA', 'TEMŽE'], ikona: 'ripple' },
      { nazev: 'Ženská jména', slova: ['VIOLA', 'JIŘINA', 'NORA', 'BLANKA'], ikona: 'user', proc: 'Všechna jsou i obyčejná slova: viola (nástroj), jiřina (květina), nora (úkryt), blanka (tenká vrstva).' },
    ],
  },
  // 6 · 5. 12.
  {
    skupiny: [
      { nazev: 'Města se slavnými vánočními trhy', slova: ['VÍDEŇ', 'DRÁŽĎANY', 'NORIMBERK', 'ŠTRASBURK'], ikona: 'building-store' },
      { nazev: 'Vánoční tradice', slova: ['BARBORKY', 'BETLÉM', 'JMELÍ', 'OLOVO'], ikona: 'christmas-tree', proc: 'Větvičky barborky, betlém, jmelí nad dveřmi a lití olova.' },
      { nazev: 'Svátek v prosinci', slova: ['BARBORA', 'ŠTĚPÁN', 'SILVESTR', 'ADAM'], ikona: 'calendar-event', proc: 'Barbora 4. 12., Adam 24. 12., Štěpán 26. 12. a Silvestr 31. 12.', pasti: ['LUCIE', 'MIKULÁŠ'] },
      { nazev: 'V prosinci obcházejí děti', slova: ['MIKULÁŠ', 'ANDĚL', 'ČERT', 'LUCIE'], ikona: 'users', proc: 'Mikuláš s andělem a čertem 5. 12., Lucie (Lucky v bílém) 13. 12. Svátek mají Mikuláš i Lucie taky v prosinci.' },
    ],
  },
  // 7 · 6. 12.
  {
    skupiny: [
      { nazev: 'Části ptačího těla', slova: ['ZOBÁK', 'KŘÍDLO', 'OCAS', 'PAŘÁT'], ikona: 'feather', pasti: ['PERUŤ'] },
      { nazev: 'Drobné ovoce z keřů', slova: ['OSTRUŽINA', 'RYBÍZ', 'ANGREŠT', 'BORŮVKA'], ikona: 'cherry', pasti: ['MALINA'] },
      { nazev: 'Literární žánry', slova: ['POVÍDKA', 'BÁSEŇ', 'NOVELA', 'BAJKA'], ikona: 'book', pasti: ['ROMÁN'] },
      { nazev: 'Ukrývají stát', slova: ['ROMÁN', 'MALINA', 'PERUŤ', 'KUBATURA'], ikona: 'world', proc: 'rOMÁN, MALIna, PERUť, KUBAtura.' },
    ],
  },
  // 8 · 7. 12. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Části těla', slova: ['RUKA', 'NOHA', 'KOLENO', 'LOKET'], ikona: 'hand-stop', pasti: ['OKO', 'KRK'] },
      { nazev: 'Čtyři největší města Česka', slova: ['PRAHA', 'BRNO', 'OSTRAVA', 'PLZEŇ'], ikona: 'building-skyscraper', proc: 'Podle počtu obyvatel (ČSÚ). Pátý je Liberec.' },
      { nazev: 'Vodní sporty', slova: ['KANOE', 'VESLOVÁNÍ', 'SURF', 'RAFT'], ikona: 'swimming', pasti: ['KAJAK'] },
      { nazev: 'Čtou se stejně pozpátku', slova: ['OKO', 'KRK', 'KAJAK', 'RADAR'], ikona: 'arrows-exchange', proc: 'Palindromy: OKO, KRK, KAJAK, RADAR.' },
    ],
  },
  // 9 · 8. 12.
  {
    skupiny: [
      { nazev: 'Zvířata s rohy', slova: ['BERAN', 'BUVOL', 'KAMZÍK', 'NOSOROŽEC'], ikona: 'deer', pasti: ['KOZEL', 'ZUBR'] },
      { nazev: 'Krajská města', slova: ['ZLÍN', 'JIHLAVA', 'OLOMOUC', 'PLZEŇ'], ikona: 'map-pin' },
      { nazev: 'V čele obce, kraje, vlády a státu', slova: ['STAROSTA', 'HEJTMAN', 'PREMIÉR', 'PREZIDENT'], ikona: 'building-bank', pasti: ['PRIMÁTOR', 'RYCHTÁŘ'] },
      { nazev: 'České pivní značky', slova: ['KOZEL', 'ZUBR', 'PRIMÁTOR', 'RYCHTÁŘ'], ikona: 'beer', proc: 'Kozel z Velkých Popovic, Zubr z Přerova, Primátor z Náchoda a Rychtář z Hlinska.', pasti: ['PLZEŇ'] },
    ],
  },
  // 10 · 9. 12.
  {
    skupiny: [
      { nazev: 'Pro psa', slova: ['OBOJEK', 'VODÍTKO', 'NÁHUBEK', 'PAMLSEK'], ikona: 'dog', pasti: ['PELÍŠKY'] },
      { nazev: 'U moře', slova: ['PŘÍLIV', 'ODLIV', 'PŘÍBOJ', 'MOLO'], ikona: 'beach', pasti: ['VLNY'] },
      { nazev: 'Lyžařská střediska', slova: ['HARRACHOV', 'PEC', 'KLÍNOVEC', 'LIPNO'], ikona: 'ski-jumping', pasti: ['ŠPINDL'] },
      { nazev: 'České filmy', slova: ['PELÍŠKY', 'SAMOTÁŘI', 'ŠPINDL', 'VLNY'], ikona: 'movie', proc: 'Pelíšky (1999), Samotáři (2000), Špindl (2017) a Vlny (2024).' },
    ],
  },
  // 11 · 10. 12. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Pečivo', slova: ['ROHLÍK', 'HOUSKA', 'VÁNOČKA', 'KOBLIHA'], ikona: 'bread' },
      { nazev: 'Hlavní řeky Česka', slova: ['VLTAVA', 'LABE', 'MORAVA', 'ODRA'], ikona: 'ripple', proc: 'Labe s Vltavou tečou do Severního moře, Odra do Baltu a Morava přes Dunaj do Černého moře.' },
      { nazev: 'Žijí v norách', slova: ['JEZEVEC', 'SYSEL', 'KRÁLÍK', 'LIŠKA'], ikona: 'paw', pasti: ['KRTEK'] },
      { nazev: 'Postavy z večerníčků', slova: ['KRTEK', 'RUMCAJS', 'FERDA', 'KŘEMÍLEK'], ikona: 'moon-stars', proc: 'Krtek, Rumcajs, Ferda Mravenec a Křemílek s Vochomůrkou.' },
    ],
  },
  // 12 · 11. 12.
  {
    skupiny: [
      { nazev: 'Na prostřeném stole', slova: ['TALÍŘ', 'UBROUS', 'SKLENICE', 'MISKA'], ikona: 'tools-kitchen-2', pasti: ['PŘÍBOR'] },
      { nazev: 'Nábytek', slova: ['SKŘÍŇ', 'KOMODA', 'GAUČ', 'KŘESLO'], ikona: 'armchair', pasti: ['POLIČKA'] },
      { nazev: 'Řeky v Česku', slova: ['OTAVA', 'JIZERA', 'BEČVA', 'DYJE'], ikona: 'ripple', pasti: ['OPAVA'] },
      { nazev: 'Česká města', slova: ['PŘÍBOR', 'POLIČKA', 'OPAVA', 'HRANICE'], ikona: 'building-community', proc: 'Příbor, Polička, Opava a Hranice. Opava je i řeka.' },
    ],
  },
  // 13 · 12. 12.
  {
    skupiny: [
      { nazev: 'Do zeměpisu', slova: ['MAPA', 'ATLAS', 'KOMPAS', 'BUZOLA'], ikona: 'compass', pasti: ['GLOBUS'] },
      { nazev: 'Mince (i historické)', slova: ['HALÉŘ', 'GROŠ', 'TOLAR', 'DUKÁT'], ikona: 'coin', proc: 'Tolar dostal jméno po Jáchymově (Joachimsthal) a od něj se jmenuje i dolar.', pasti: ['PENNY'] },
      { nazev: 'Supermarkety v Česku', slova: ['LIDL', 'BILLA', 'GLOBUS', 'PENNY'], ikona: 'shopping-cart' },
      { nazev: 'Skrývají číslo', slova: ['ZPĚT', 'MĚSTO', 'KOSMOS', 'STŘIH'], ikona: 'numbers', proc: 'zPĚT, měSTO, kOSMos, sTŘIh.' },
    ],
  },
  // 14 · 13. 12. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Zelenina', slova: ['MRKEV', 'CELER', 'KEDLUBEN', 'PÓREK'], ikona: 'carrot', pasti: ['ŘEPA'] },
      { nazev: 'Pohádkové postavy', slova: ['POPELKA', 'SNĚHURKA', 'PALEČEK', 'BUDULÍNEK'], ikona: 'wand', pasti: ['KARKULKA'] },
      { nazev: 'Hlavní města na Balkáně', slova: ['BĚLEHRAD', 'SOFIE', 'TIRANA', 'ZÁHŘEB'], ikona: 'building-monument' },
      { nazev: 'Červená ___', slova: ['KARKULKA', 'ŘEPA', 'KARTA', 'LHOTA'], ikona: 'color-swatch', proc: 'Červená Karkulka, červená řepa, červená karta a zámek Červená Lhota.' },
    ],
  },
  // 15 · 14. 12.
  {
    skupiny: [
      { nazev: 'Stromy', slova: ['DUB', 'BUK', 'JASAN', 'JEDLE'], ikona: 'tree', pasti: ['LÍPA'] },
      { nazev: 'Na poště', slova: ['ZNÁMKA', 'OBÁLKA', 'BALÍK', 'RAZÍTKO'], ikona: 'mail' },
      { nazev: 'Státy větší než 8 milionů km²', slova: ['RUSKO', 'ČÍNA', 'USA', 'BRAZÍLIE'], ikona: 'world', proc: 'Rusko 17,1, Čína 9,6, USA 9,8 a Brazílie 8,5 milionu km². Kanada (10,0) sem patří taky.', pasti: ['KANADA'] },
      { nazev: 'Česká ___', slova: ['LÍPA', 'KANADA', 'TŘEBOVÁ', 'SKALICE'], ikona: 'map-pin', proc: 'Česká Lípa, Česká Kanada, Česká Třebová a Česká Skalice.' },
    ],
  },
  // 16 · 15. 12.
  {
    skupiny: [
      { nazev: 'Šperky', slova: ['NÁUŠNICE', 'NÁRAMEK', 'ŘETÍZEK', 'BROŽ'], ikona: 'diamond', pasti: ['PRSTEN'] },
      { nazev: 'Státní symboly Česka', slova: ['VLAJKA', 'HYMNA', 'ZNAK', 'PEČEŤ'], ikona: 'shield', proc: 'Podle Ústavy: znak, barvy, vlajka, vlajka prezidenta, pečeť a hymna. Ústava sama symbolem není.', pasti: ['ÚSTAVA'] },
      { nazev: 'Hory v Česku', slova: ['SNĚŽKA', 'PRADĚD', 'JEŠTĚD', 'ŘÍP'], ikona: 'mountain', pasti: ['KRKONOŠE'] },
      { nazev: 'Skrývají část těla', slova: ['ZUBR', 'KRKONOŠE', 'PRSTEN', 'ÚSTAVA'], ikona: 'search', proc: 'ZUBr, KRKonoše, PRSTen, ÚSTAva.' },
    ],
  },
  // 17 · 16. 12. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Psí plemena', slova: ['JEZEVČÍK', 'PUDL', 'DOGA', 'KOLIE'], ikona: 'dog', pasti: ['BOXER'] },
      { nazev: 'Sportovci', slova: ['ZÁPASNÍK', 'ŠERMÍŘ', 'JUDISTA', 'BOXER'], ikona: 'karate' },
      { nazev: 'Orel na vlajce', slova: ['ALBÁNIE', 'MEXIKO', 'EGYPT', 'ZAMBIE'], ikona: 'flag' },
      { nazev: 'Bez prvního písmene jiné slovo', slova: ['ŠKOLA', 'PLES', 'KRAJ', 'SKLAD'], ikona: 'scissors', proc: 'šKOLA, pLES, kRAJ, sKLAD.' },
    ],
  },
  // 18 · 17. 12.
  {
    skupiny: [
      { nazev: 'Z pekárny', slova: ['BAGETA', 'VEKA', 'CHLEBA', 'LOUPÁK'], ikona: 'bread', pasti: ['HOUSKA'] },
      { nazev: 'Části ruky', slova: ['DLAŇ', 'PALEC', 'ZÁPĚSTÍ', 'RAMENO'], ikona: 'hand-stop', pasti: ['LOKET', 'KOST'] },
      { nazev: 'Řeky na Slovensku', slova: ['VÁH', 'HRON', 'NITRA', 'ORAVA'], ikona: 'ripple' },
      { nazev: 'České hrady', slova: ['HOUSKA', 'KOST', 'LOKET', 'TROSKY'], ikona: 'building-castle', proc: 'Houska na Mělnicku, Kost a Trosky v Českém ráji, Loket u Sokolova.' },
    ],
  },
  // 19 · 18. 12.
  {
    skupiny: [
      { nazev: 'S čím chodíš nakupovat', slova: ['TAŠKA', 'VOZÍK', 'SÁČEK', 'BATOH'], ikona: 'shopping-bag', pasti: ['KOŠÍK'] },
      { nazev: 'K snídani', slova: ['MÜSLI', 'KAŠE', 'VAJÍČKO', 'TOUST'], ikona: 'coffee', pasti: ['ROHLÍK'] },
      { nazev: 'Hlavní města severských států', slova: ['OSLO', 'STOCKHOLM', 'KODAŇ', 'HELSINKY'], ikona: 'building-monument' },
      { nazev: 'České e-shopy', slova: ['ROHLÍK', 'KOŠÍK', 'ALZA', 'NOTINO'], ikona: 'world-www', proc: 'Rohlík.cz, Košík.cz, Alza.cz a Notino.' },
    ],
  },
  // 20 · 19. 12. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Omáčky', slova: ['KEČUP', 'HOŘČICE', 'TATARKA', 'SALSA'], ikona: 'bottle' },
      { nazev: 'Tance', slova: ['VALČÍK', 'TANGO', 'SAMBA', 'ČAČA'], ikona: 'music', pasti: ['POLKA', 'SALSA'] },
      { nazev: 'Obyvatelky států', slova: ['NĚMKA', 'ITALKA', 'SLOVENKA', 'POLKA'], ikona: 'woman' },
      { nazev: 'Zkratky, které se čtou jako slovo', slova: ['NATO', 'FIFA', 'ČEZ', 'UNESCO'], ikona: 'abc' },
    ],
  },
  // 21 · 20. 12.
  {
    skupiny: [
      { nazev: 'Regiony Evropy', slova: ['PROVENCE', 'TOSKÁNSKO', 'ALSASKO', 'SLEZSKO'], ikona: 'map', pasti: ['KARELIE'] },
      { nazev: 'Bylinky', slova: ['PAŽITKA', 'KOPR', 'BAZALKA', 'MAJORÁNKA'], ikona: 'leaf', pasti: ['PETRŽEL'] },
      { nazev: 'Alkohol', slova: ['VÍNO', 'RUM', 'GIN', 'VODKA'], ikona: 'glass-full', pasti: ['PIVO', 'MARTINI'] },
      { nazev: 'Skrývají mužské jméno', slova: ['PETRŽEL', 'PIVO', 'MARTINI', 'KARELIE'], ikona: 'user', proc: 'PETRžel, pIVO, MARTINi, KARELie.' },
    ],
  },
  // 22 · 21. 12.
  {
    skupiny: [
      { nazev: 'Obuv', slova: ['TENISKY', 'SANDÁLY', 'PANTOFLE', 'KOZAČKY'], ikona: 'shoe', pasti: ['ŽABKY'] },
      { nazev: 'V koupelně', slova: ['VANA', 'SPRCHA', 'UMYVADLO', 'ZRCADLO'], ikona: 'bath', pasti: ['KOHOUTEK'] },
      { nazev: 'Poloostrovy v Evropě', slova: ['BALKÁN', 'KRYM', 'JUTSKO', 'PELOPONÉS'], ikona: 'map-2' },
      { nazev: 'Zdrobnělá zvířata s jiným významem', slova: ['KOHOUTEK', 'ŽABKY', 'MOTÝLEK', 'KONÍČEK'], ikona: 'butterfly', proc: 'Kohoutek u vody, žabky na nohy, motýlek ke košili a koníček jako záliba.' },
    ],
  },
  // 23 · 22. 12. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Na zimu na sebe', slova: ['BUNDA', 'SVETR', 'MIKINA', 'ŠÁLA'], ikona: 'shirt', pasti: ['KABÁT'] },
      { nazev: 'Lesní zvěř', slova: ['SRNEC', 'DANĚK', 'MUFLON', 'DIVOČÁK'], ikona: 'deer', pasti: ['JELEN'] },
      { nazev: 'Pohoří v Evropě', slova: ['ALPY', 'PYRENEJE', 'KARPATY', 'APENINY'], ikona: 'mountain' },
      { nazev: 'České kapely', slova: ['KABÁT', 'LUCIE', 'JELEN', 'SLZA'], ikona: 'microphone-2' },
    ],
  },
  // 24 · 23. 12.
  {
    skupiny: [
      { nazev: 'Mléčné výrobky', slova: ['MLÉKO', 'SÝR', 'TVAROH', 'MÁSLO'], ikona: 'cheese', pasti: ['SMETANA'] },
      { nazev: 'Na stromě', slova: ['KŮRA', 'VĚTEV', 'LETOKRUH', 'PAŘEZ'], ikona: 'tree', pasti: ['SUK'] },
      { nazev: 'Nejčastější příjmení v Česku', slova: ['SVOBODA', 'NOVOTNÝ', 'ČERNÝ', 'PROCHÁZKA'], ikona: 'id-badge', proc: 'Podle evidence obyvatel. Nejčastější je Novák, Dvořák je čtvrtý.', pasti: ['DVOŘÁK'] },
      { nazev: 'Čeští skladatelé', slova: ['SMETANA', 'RYBA', 'SUK', 'DVOŘÁK'], ikona: 'music', proc: 'Bedřich Smetana, Jakub Jan Ryba (Česká mše vánoční), Josef Suk a Antonín Dvořák.' },
    ],
  },
  // 25 · 24. 12. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Štědrovečerní večeře', slova: ['KAPR', 'SALÁT', 'POLÉVKA', 'ŘÍZEK'], ikona: 'fish' },
      { nazev: 'Vánoční ozdoby', slova: ['BAŇKA', 'ŘETĚZ', 'SVÍČKA', 'ANDĚL'], ikona: 'christmas-tree', pasti: ['HVĚZDA'] },
      { nazev: 'Vánoce slaví až 7. ledna', slova: ['RUSKO', 'SRBSKO', 'GRUZIE', 'ETIOPIE'], ikona: 'calendar', proc: 'Pravoslavné a etiopské Vánoce podle juliánského kalendáře.' },
      { nazev: 'Vánoční ___: ostrov a rostliny', slova: ['OSTROV', 'HVĚZDA', 'KAKTUS', 'RŮŽE'], ikona: 'snowflake', proc: 'Vánoční ostrov v Indickém oceánu, vánoční hvězda, vánoční kaktus a vánoční růže (čemeřice).' },
    ],
  },
  // 26 · 25. 12.
  {
    skupiny: [
      { nazev: 'Zbraně ze starých časů', slova: ['LUK', 'ŠÍP', 'KOPÍ', 'OŠTĚP'], ikona: 'sword', pasti: ['STŘELA'] },
      { nazev: 'Samice zvířat', slova: ['KLISNA', 'LVICE', 'SRNA', 'KRÁVA'], ikona: 'gender-female', pasti: ['ORLICE'] },
      { nazev: 'Pořádná zábava', slova: ['VEČÍREK', 'MEJDAN', 'PÁRTY', 'FLÁM'], ikona: 'confetti', pasti: ['OSLAVA'] },
      { nazev: 'I tohle jsou řeky v Česku', slova: ['OSLAVA', 'STŘELA', 'ORLICE', 'BLANICE'], ikona: 'ripple', proc: 'Oslava na Vysočině, Střela na Plzeňsku, Orlice ve východních Čechách a Blanice na jihu Čech.' },
    ],
  },
  // 27 · 26. 12.
  {
    skupiny: [
      { nazev: 'Národy střední Evropy', slova: ['SLOVÁK', 'NĚMEC', 'MAĎAR', 'RAKUŠAN'], ikona: 'users-group', pasti: ['ČECH'] },
      { nazev: 'Ptáci u krmítka', slova: ['PĚNKAVA', 'STEHLÍK', 'ČÍŽEK', 'BRHLÍK'], ikona: 'feather', pasti: ['SÝKORA', 'STRAKA'] },
      { nazev: 'Z kovu', slova: ['ZLATÝ', 'STŘÍBRNÝ', 'MĚDĚNÝ', 'CÍNOVÝ'], ikona: 'medal', pasti: ['ŽELEZNÝ'] },
      { nazev: 'Slavní čeští sportovci', slova: ['ČECH', 'STRAKA', 'SÝKORA', 'ŽELEZNÝ'], ikona: 'trophy', proc: 'Petr Čech (fotbalový brankář), Martin Straka a Petr Sýkora (hokej) a Jan Železný (oštěp).' },
    ],
  },
  // 28 · 27. 12. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Česká jídla', slova: ['SVÍČKOVÁ', 'KULAJDA', 'BRAMBORÁK', 'ŠKUBÁNKY'], ikona: 'tools-kitchen-2', pasti: ['GULÁŠ'] },
      { nazev: 'Maďarsko', slova: ['LÁNGOŠ', 'TOKAJ', 'BALATON', 'GULÁŠ'], ikona: 'map' },
      { nazev: 'Lázeňská města', slova: ['TEPLICE', 'TŘEBOŇ', 'PODĚBRADY', 'JÁCHYMOV'], ikona: 'droplet' },
      { nazev: 'Odrůdy vína', slova: ['RYZLINK', 'MUŠKÁT', 'FRANKOVKA', 'MERLOT'], ikona: 'glass-full', proc: 'Tokaj je vinařská oblast, ne odrůda.', pasti: ['TOKAJ'] },
    ],
  },
  // 29 · 28. 12.
  {
    skupiny: [
      { nazev: 'Chutě', slova: ['SLADKÝ', 'KYSELÝ', 'HOŘKÝ', 'UMAMI'], ikona: 'salt', pasti: ['SLANÝ'] },
      { nazev: 'Stavební materiály', slova: ['CIHLA', 'ŠTĚRK', 'CEMENT', 'VÁPNO'], ikona: 'wall', pasti: ['MALTA', 'PÍSEK'] },
      { nazev: 'Státy, které vypadají jako česká slova', slova: ['MALTA', 'KUBA', 'PERU', 'ČAD'], ikona: 'world', proc: 'Malta (malta na stavbu), Kuba (zdrobnělina Jakuba), Peru (peru prádlo) a Čad (kouř).' },
      { nazev: 'Města v Česku', slova: ['SLANÝ', 'PÍSEK', 'MOST', 'TÁBOR'], ikona: 'building-community' },
    ],
  },
  // 30 · 29. 12.
  {
    skupiny: [
      { nazev: 'Ve vesmíru', slova: ['PLANETA', 'MĚSÍC', 'METEOR', 'GALAXIE'], ikona: 'planet', pasti: ['KOMETA'] },
      { nazev: 'V autě', slova: ['VOLANT', 'BRZDA', 'SPOJKA', 'KAPOTA'], ikona: 'steering-wheel', pasti: ['MOTOR'] },
      { nazev: 'Krajská města', slova: ['LIBEREC', 'PARDUBICE', 'HRADEC', 'ÚSTÍ'], ikona: 'map-pin', proc: 'Hradec Králové a Ústí nad Labem se běžně zkracují.' },
      { nazev: 'Hokejové kluby', slova: ['KOMETA', 'MOTOR', 'DYNAMO', 'OCELÁŘI'], ikona: 'ice-skating', proc: 'Kometa Brno, Motor České Budějovice, Dynamo Pardubice a Oceláři Třinec.' },
    ],
  },
  // 31 · 30. 12.
  {
    skupiny: [
      { nazev: 'Středočeský kraj', slova: ['KLADNO', 'KOLÍN', 'BENEŠOV', 'PŘÍBRAM'], ikona: 'map-pin', pasti: ['RAKOVNÍK', 'KOSMONOSY'] },
      { nazev: 'Karlovarský kraj', slova: ['CHEB', 'AŠ', 'OSTROV', 'NEJDEK'], ikona: 'map-pins', pasti: ['SOKOLOV'] },
      { nazev: 'Pohádkové bytosti', slova: ['VODNÍK', 'POLEDNICE', 'BUBÁK', 'HEJKAL'], ikona: 'ghost' },
      { nazev: 'Města, ve kterých se skrývá zvíře', slova: ['SOKOLOV', 'RAKOVNÍK', 'KOSMONOSY', 'HUSINEC'], ikona: 'paw', proc: 'SOKOLov, RAKovník, KOSmonosy, HUSinec.' },
    ],
  },
];
