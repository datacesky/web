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
  // 32 · 31. 12.
  {
    skupiny: [
      { nazev: 'Na silvestrovském stole', slova: ['CHLEBÍČEK', 'JEDNOHUBKA', 'BRAMBŮRKY', 'TYČINKY'], ikona: 'confetti', pasti: ['ROKFÓR'] },
      { nazev: 'Silvestrovský rámus', slova: ['RACHEJTLE', 'PETARDA', 'DĚLOBUCH', 'PRSKAVKA'], ikona: 'bomb' },
      { nazev: 'Ostrovní státy v Tichém oceánu', slova: ['KIRIBATI', 'SAMOA', 'TONGA', 'FIDŽI'], ikona: 'beach', proc: 'Na východních ostrovech Kiribati začíná nový rok jako první, v Česku je v tu chvíli 31. 12. a 11 hodin dopoledne.', pasti: ['MAROKO'] },
      { nazev: 'Skrývá se v nich ROK', slova: ['ROKFÓR', 'MAROKO', 'KROKODÝL', 'NÁROK'], ikona: 'search', proc: 'ROKfór, maROKo, kROKodýl, náROK.' },
    ],
  },
  // 33 · 1. 1. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Novoroční předsevzetí', slova: ['CVIČIT', 'HUBNOUT', 'ŠETŘIT', 'NEKOUŘIT'], ikona: 'checklist' },
      { nazev: 'Sousedé Česka', slova: ['NĚMECKO', 'POLSKO', 'SLOVENSKO', 'RAKOUSKO'], ikona: 'map' },
      { nazev: 'Samé stromy', slova: ['LES', 'HÁJ', 'HVOZD', 'PRALES'], ikona: 'trees', pasti: ['BOR'] },
      { nazev: 'Nový ___', slova: ['BOR', 'JIČÍN', 'ZÉLAND', 'ZÁKON'], ikona: 'sparkles', proc: 'Nový Bor, Nový Jičín, Nový Zéland a Nový zákon.' },
    ],
  },
  // 34 · 2. 1.
  {
    skupiny: [
      { nazev: 'Plazi', slova: ['ŽELVA', 'ZMIJE', 'LEGUÁN', 'JEŠTĚRKA'], ikona: 'paw', pasti: ['HAD'] },
      { nazev: 'Podoby vody', slova: ['PÁRA', 'MLHA', 'SNÍH', 'KROUPY'], ikona: 'droplet', pasti: ['LED'] },
      { nazev: 'Pouště', slova: ['SAHARA', 'GOBI', 'NAMIB', 'ATACAMA'], ikona: 'cactus' },
      { nazev: 'Stejně se píšou i anglická slova', slova: ['HAD', 'LED', 'PAST', 'PLOT'], ikona: 'language', proc: 'Anglicky had = měl, led = vedl, past = minulost a plot = zápletka.' },
    ],
  },
  // 35 · 3. 1.
  {
    skupiny: [
      { nazev: 'Řemesla', slova: ['TRUHLÁŘ', 'ŠVEC', 'KOMINÍK', 'TESAŘ'], ikona: 'hammer', pasti: ['KREJČÍ'] },
      { nazev: 'Města v Kanadě', slova: ['TORONTO', 'MONTREAL', 'OTTAWA', 'CALGARY'], ikona: 'map-pin' },
      { nazev: 'Čeští spisovatelé', slova: ['HRABAL', 'ČAPEK', 'NĚMCOVÁ', 'KUNDERA'], ikona: 'book', pasti: ['HAŠEK'] },
      { nazev: 'Čeští hokejisté', slova: ['KREJČÍ', 'HAŠEK', 'NEČAS', 'RŮŽIČKA'], ikona: 'ice-skating', proc: 'David Krejčí, Dominik Hašek, Martin Nečas a Vladimír Růžička. První zápas československé hokejové ligy se hrál 3. 1. 1937.' },
    ],
  },
  // 36 · 4. 1. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Společenské hry', slova: ['PEXESO', 'DOMINO', 'MONOPOLY', 'KOSTKY'], ikona: 'dice-5', pasti: ['DÁMA'] },
      { nazev: 'Ostrovy ve Středozemním moři', slova: ['KRÉTA', 'SICÍLIE', 'KORSIKA', 'SARDINIE'], ikona: 'beach' },
      { nazev: 'Znamení zvěrokruhu', slova: ['PANNA', 'VÁHY', 'BLÍŽENCI', 'VODNÁŘ'], ikona: 'moon-stars', pasti: ['STŘELEC'] },
      { nazev: 'Šachové figurky', slova: ['DÁMA', 'STŘELEC', 'VĚŽ', 'JEZDEC'], ikona: 'chess' },
    ],
  },
  // 37 · 5. 1.
  {
    skupiny: [
      { nazev: 'V kosmetické taštičce', slova: ['ŘASENKA', 'RTĚNKA', 'PUDR', 'PILNÍK'], ikona: 'brush', pasti: ['LAK'] },
      { nazev: 'Plavidla', slova: ['ČLUN', 'PONORKA', 'TRAJEKT', 'JACHTA'], ikona: 'ship', pasti: ['VOR'] },
      { nazev: 'Řecké ostrovy', slova: ['RHODOS', 'KORFU', 'SANTORINI', 'THASOS'], ikona: 'map-2', pasti: ['KOS'] },
      { nazev: 'Pozpátku jiné slovo', slova: ['LAK', 'VOR', 'KOS', 'MAT'], ikona: 'arrows-exchange', proc: 'LAK – KAL, VOR – ROV, KOS – SOK, MAT – TAM.' },
    ],
  },
  // 38 · 6. 1.
  {
    skupiny: [
      { nazev: 'Na mlsání', slova: ['ROZINKY', 'MANDLE', 'KEŠU', 'DATLE'], ikona: 'cookie', pasti: ['OŘÍŠKY'] },
      { nazev: 'Panovníci', slova: ['CÍSAŘI', 'KNÍŽATA', 'VÉVODOVÉ', 'SULTÁNI'], ikona: 'crown', pasti: ['KRÁLOVÉ'] },
      { nazev: 'Evropské monarchie', slova: ['BELGIE', 'ŠPANĚLSKO', 'MONAKO', 'BRITÁNIE'], ikona: 'building-castle' },
      { nazev: 'Tři ___', slova: ['KRÁLOVÉ', 'OŘÍŠKY', 'SESTRY', 'VETERÁNI'], ikona: 'number-3', proc: 'Tři králové, Tři oříšky pro Popelku, Tři sestry (Čechovova hra i česká kapela) a film Tři veteráni.' },
    ],
  },
  // 39 · 7. 1. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Počasí', slova: ['DÉŠŤ', 'VÍTR', 'MRAK', 'HROM'], ikona: 'cloud-rain', pasti: ['BLESK'] },
      { nazev: 'Vozí lidi po městě', slova: ['TRAMVAJ', 'AUTOBUS', 'TAXI', 'TROLEJBUS'], ikona: 'bus', pasti: ['METRO'] },
      { nazev: 'Hlavní města v Asii', slova: ['TOKIO', 'PEKING', 'SOUL', 'HANOJ'], ikona: 'building-skyscraper' },
      { nazev: 'České noviny', slova: ['BLESK', 'METRO', 'PRÁVO', 'SPORT'], ikona: 'news' },
    ],
  },
  // 40 · 8. 1.
  {
    skupiny: [
      { nazev: 'Pracují v restauraci', slova: ['ČÍŠNÍK', 'KUCHAŘ', 'SOMELIÉR', 'SERVÍRKA'], ikona: 'chef-hat', pasti: ['BARMAN'] },
      { nazev: 'Hraje z nich hudba', slova: ['RÁDIO', 'WALKMAN', 'JUKEBOX', 'KAZEŤÁK'], ikona: 'radio', pasti: ['GRAMOFON'] },
      { nazev: 'Hlavní města v Jižní Americe', slova: ['LIMA', 'BOGOTA', 'QUITO', 'SANTIAGO'], ikona: 'building-monument', pasti: ['METROPOLE'] },
      { nazev: 'Skrývají jednotku', slova: ['BARMAN', 'GRAMOFON', 'METROPOLE', 'REVOLTA'], ikona: 'ruler-2', proc: 'BARman (tlak), GRAMofon (hmotnost), METRopole (délka), reVOLTa (napětí).' },
    ],
  },
  // 41 · 9. 1.
  {
    skupiny: [
      { nazev: 'V puse', slova: ['ZUBY', 'DÁSEŇ', 'PATRO', 'ČÍPEK'], ikona: 'dental', pasti: ['JAZYK'] },
      { nazev: 'Na noze', slova: ['LÝTKO', 'STEHNO', 'KOTNÍK', 'CHODIDLO'], ikona: 'walk', pasti: ['PATA'] },
      { nazev: 'Velká jezera světa', slova: ['BAJKAL', 'TITICACA', 'ONTARIO', 'MALAWI'], ikona: 'ripple' },
      { nazev: 'Části boty', slova: ['JAZYK', 'PATA', 'PODRÁŽKA', 'TKANIČKA'], ikona: 'shoe' },
    ],
  },
  // 42 · 10. 1. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Části kola', slova: ['PEDÁL', 'ŘÍDÍTKA', 'SEDLO', 'BLATNÍK'], ikona: 'bike' },
      { nazev: 'Jehličnany', slova: ['SMRK', 'BOROVICE', 'TIS', 'CYPŘIŠ'], ikona: 'trees', pasti: ['MODŘÍN'] },
      { nazev: 'Pražské čtvrti', slova: ['SMÍCHOV', 'ŽIŽKOV', 'KARLÍN', 'DEJVICE'], ikona: 'building-community' },
      { nazev: 'Začínají barvou', slova: ['MODŘÍN', 'ČERVENKA', 'ČERNOBYL', 'ZELENINA'], ikona: 'palette', proc: 'MODŘín, ČERVENka, ČERNobyl, ZELENina.' },
    ],
  },
  // 43 · 11. 1.
  {
    skupiny: [
      { nazev: 'V dílně', slova: ['KLADIVO', 'ŠROUBOVÁK', 'VRTAČKA', 'VODOVÁHA'], ikona: 'hammer', pasti: ['PILA'] },
      { nazev: 'Na zahradě', slova: ['KONEV', 'MOTYKA', 'RÝČ', 'SEKAČKA'], ikona: 'plant', pasti: ['HRÁBĚ'] },
      { nazev: 'V horách', slova: ['VRCHOL', 'ÚDOLÍ', 'SVAH', 'PRŮSMYK'], ikona: 'mountain', pasti: ['HŘEBEN'] },
      { nazev: 'Mají zuby, ale nekoušou', slova: ['PILA', 'HRÁBĚ', 'HŘEBEN', 'ZIP'], ikona: 'dental' },
    ],
  },
  // 44 · 12. 1.
  {
    skupiny: [
      { nazev: 'Čokoládové tyčinky', slova: ['MARS', 'TWIX', 'SNICKERS', 'BOUNTY'], ikona: 'candy' },
      { nazev: 'Planety', slova: ['VENUŠE', 'JUPITER', 'SATURN', 'NEPTUN'], ikona: 'planet', proc: 'Planet je osm. Mars, Merkur a Uran tentokrát patřily jinam.', pasti: ['MARS', 'MERKUR', 'URAN'] },
      { nazev: 'Těžilo se nebo těží v Česku', slova: ['URAN', 'UHLÍ', 'KAOLIN', 'VÁPENEC'], ikona: 'shovel', proc: 'Poslední uranový důl v Rožné skončil v roce 2017.' },
      { nazev: 'České stavebnice a hračky', slova: ['MERKUR', 'IGRÁČEK', 'SEVA', 'CHEVA'], ikona: 'puzzle' },
    ],
  },
  // 45 · 13. 1. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'V obličeji', slova: ['NOS', 'BRADA', 'TVÁŘE', 'ČELO'], ikona: 'mood-smile', pasti: ['OČI'] },
      { nazev: 'Kovy', slova: ['STŘÍBRO', 'MĚĎ', 'PLATINA', 'HLINÍK'], ikona: 'medal', pasti: ['ZLATO'] },
      { nazev: 'Africké státy', slova: ['GHANA', 'KEŇA', 'ANGOLA', 'SENEGAL'], ikona: 'world' },
      { nazev: 'Kočičí ___', slova: ['OČI', 'ZLATO', 'HLAVY', 'JAZÝČKY'], ikona: 'cat', proc: 'Kočičí oči (odrazky), kočičí zlato (třeba pyrit), kočičí hlavy (dlažba) a kočičí jazýčky (čokoláda).' },
    ],
  },
  // 46 · 14. 1.
  {
    skupiny: [
      { nazev: 'Všechno dohromady', slova: ['SMĚS', 'KOKTEJL', 'SALÁT', 'MIŠMAŠ'], ikona: 'bowl', pasti: ['MIX'] },
      { nazev: 'Slavné stavby Evropy', slova: ['KOLOSEUM', 'AKROPOLE', 'EIFFELOVKA', 'ALHAMBRA'], ikona: 'building-monument', proc: 'Řím, Atény, Paříž a Granada.' },
      { nazev: 'Hodně lidí', slova: ['DAV', 'NÁROD', 'KMEN', 'ZÁSTUP'], ikona: 'users-group', pasti: ['LID'] },
      { nazev: 'Složená jen z římských číslic', slova: ['MIX', 'LID', 'CIVIL', 'DIV'], ikona: 'numbers', proc: 'Římské číslice jsou I, V, X, L, C, D a M. Samotné MIX je 1009.' },
    ],
  },
  // 47 · 15. 1.
  {
    skupiny: [
      { nazev: 'Značky aut', slova: ['FIAT', 'VOLVO', 'OPEL', 'SEAT'], ikona: 'car', pasti: ['FORD', 'LINCOLN'] },
      { nazev: 'V rychlém občerstvení', slova: ['BURGER', 'HRANOLKY', 'HOT DOG', 'NUGETY'], ikona: 'burger' },
      { nazev: 'Státy USA', slova: ['TEXAS', 'OHIO', 'UTAH', 'NEVADA'], ikona: 'map', pasti: ['WASHINGTON'] },
      { nazev: 'Prezidenti USA', slova: ['FORD', 'LINCOLN', 'WASHINGTON', 'NIXON'], ikona: 'building-bank', proc: 'Gerald Ford, Abraham Lincoln, George Washington a Richard Nixon.' },
    ],
  },
  // 48 · 16. 1. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Luštěniny', slova: ['HRÁCH', 'FAZOLE', 'CIZRNA', 'SÓJA'], ikona: 'soup', pasti: ['ČOČKA'] },
      { nazev: 'Aby bylo líp vidět', slova: ['BRÝLE', 'LUPA', 'MIKROSKOP', 'ČOČKA'], ikona: 'eyeglass' },
      { nazev: 'Hlavní města na Dunaji', slova: ['VÍDEŇ', 'BRATISLAVA', 'BUDAPEŠŤ', 'BĚLEHRAD'], ikona: 'ripple', proc: 'Dunaj protéká čtyřmi hlavními městy, víc než kterákoli jiná řeka na světě.' },
      { nazev: 'Začínají příbuzným', slova: ['SYNAGOGA', 'TETANUS', 'DĚDICTVÍ', 'VNUKNUTÍ'], ikona: 'users', proc: 'SYNagoga, TETAnus, DĚDictví, VNUKnutí. I BRATislava, ta ale leží na Dunaji.', pasti: ['BRATISLAVA'] },
    ],
  },
  // 49 · 17. 1.
  {
    skupiny: [
      { nazev: 'Doklady', slova: ['OBČANKA', 'ŘIDIČÁK', 'VÍZUM', 'PRŮKAZKA'], ikona: 'id', pasti: ['PAS'] },
      { nazev: 'Dá se v nich bydlet', slova: ['CHATA', 'CHALUPA', 'DOMEK', 'PANELÁK'], ikona: 'home', pasti: ['VILA', 'BYT'] },
      { nazev: '___ moře', slova: ['BALTSKÉ', 'JADERSKÉ', 'MRTVÉ', 'ČERNÉ'], ikona: 'ripple' },
      { nazev: 'S čárkou nad písmenem jiné slovo', slova: ['VILA', 'BYT', 'PAS', 'RADA'], ikona: 'writing', proc: 'VILA – VÍLA, BYT – BÝT, PAS – PÁS, RADA – RÁDA.' },
    ],
  },
  // 50 · 18. 1.
  {
    skupiny: [
      { nazev: 'Na pozdrav', slova: ['AHOJ', 'ČAU', 'NAZDAR', 'SERVUS'], ikona: 'message-circle', pasti: ['HELE'] },
      { nazev: 'V šachové partii', slova: ['ŠACH', 'TAH', 'ROŠÁDA', 'PĚŠEC'], ikona: 'chess', pasti: ['MAT'] },
      { nazev: 'Přehrady v Česku', slova: ['ORLÍK', 'SLAPY', 'VRANOV', 'NECHRANICE'], ikona: 'ripple' },
      { nazev: 'Druhý ze slavné dvojice', slova: ['MAT', 'HELE', 'BOBEK', 'HURVÍNEK'], ikona: 'users', proc: 'Pat a Mat, Jů a Hele, Bob a Bobek, Spejbl a Hurvínek.' },
    ],
  },
  // 51 · 19. 1. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Hmyz', slova: ['MOUCHA', 'KOMÁR', 'MRAVENEC', 'VČELA'], ikona: 'bug', pasti: ['BROUK'] },
      { nazev: 'Sporty s míčem', slova: ['TENIS', 'FLORBAL', 'HÁZENÁ', 'RAGBY'], ikona: 'ball-tennis', pasti: ['GOLF', 'POLO'] },
      { nazev: 'Města v Itálii', slova: ['MILÁNO', 'NEAPOL', 'BENÁTKY', 'TURÍN'], ikona: 'map-pin' },
      { nazev: 'Volkswageny', slova: ['BROUK', 'GOLF', 'POLO', 'PASSAT'], ikona: 'car' },
    ],
  },
  // 52 · 20. 1.
  {
    skupiny: [
      { nazev: 'Slovenská mužská jména', slova: ['JURAJ', 'MATEJ', 'ONDREJ', 'ŠTEFAN'], ikona: 'user', pasti: ['MARTIN'] },
      { nazev: 'Chuť do práce', slova: ['VERVA', 'NADŠENÍ', 'ZÁPAL', 'ENERGIE'], ikona: 'flame', pasti: ['ELÁN'] },
      { nazev: 'Města na Slovensku', slova: ['KOŠICE', 'ŽILINA', 'TRENČÍN', 'MARTIN'], ikona: 'building-community' },
      { nazev: 'Slovenské kapely', slova: ['ELÁN', 'DESMOD', 'HEX', 'TUBLATANKA'], ikona: 'microphone-2' },
    ],
  },
  // 53 · 21. 1.
  {
    skupiny: [
      { nazev: 'Květiny', slova: ['KOSATEC', 'MEČÍK', 'KARAFIÁT', 'LILIE'], ikona: 'flower', pasti: ['PIVOŇKA'] },
      { nazev: 'Skladatelé vážné hudby', slova: ['MOZART', 'VIVALDI', 'CHOPIN', 'BACH'], ikona: 'music', pasti: ['ČAJKOVSKIJ'] },
      { nazev: 'Státy u Černého moře', slova: ['BULHARSKO', 'TURECKO', 'GRUZIE', 'UKRAJINA'], ikona: 'map', pasti: ['RUMUNSKO'] },
      { nazev: 'Začínají pitím', slova: ['PIVOŇKA', 'ČAJKOVSKIJ', 'RUMUNSKO', 'GINKGO'], ikona: 'glass-full', proc: 'PIVOňka, ČAJkovskij, RUMunsko, GINkgo.' },
    ],
  },
  // 54 · 22. 1. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Z cukrárny', slova: ['VĚTRNÍK', 'LASKONKA', 'INDIÁNEK', 'RAKVIČKA'], ikona: 'cake' },
      { nazev: 'Na stavbě', slova: ['BAGR', 'MÍCHAČKA', 'LEŠENÍ', 'BULDOZER'], ikona: 'crane', pasti: ['JEŘÁB'] },
      { nazev: 'Ostrovní státy v Evropě', slova: ['ISLAND', 'KYPR', 'MALTA', 'IRSKO'], ikona: 'world' },
      { nazev: 'Na zimu odlétají do tepla', slova: ['JEŘÁB', 'VLAŠTOVKA', 'KUKAČKA', 'SLAVÍK'], ikona: 'feather' },
    ],
  },
  // 55 · 23. 1.
  {
    skupiny: [
      { nazev: 'Ve městě', slova: ['NÁMĚSTÍ', 'CHODNÍK', 'PARK', 'KŘIŽOVATKA'], ikona: 'building-community', pasti: ['ULICE'] },
      { nazev: 'O víkendu v přírodě', slova: ['TURISTÉ', 'HOUBAŘI', 'VODÁCI', 'RYBÁŘI'], ikona: 'tent', pasti: ['CHALUPÁŘI'] },
      { nazev: 'V Chorvatsku', slova: ['SPLIT', 'ZADAR', 'HVAR', 'MAKARSKA'], ikona: 'beach' },
      { nazev: 'České seriály', slova: ['ULICE', 'CHALUPÁŘI', 'SANITKA', 'ARABELA'], ikona: 'device-tv' },
    ],
  },
  // 56 · 24. 1.
  {
    skupiny: [
      { nazev: 'Elektřina v bytě', slova: ['ZÁSUVKA', 'VYPÍNAČ', 'ŽÁROVKA', 'KABEL'], ikona: 'plug' },
      { nazev: 'Města ve Velké Británii', slova: ['LIVERPOOL', 'OXFORD', 'GLASGOW', 'BRISTOL'], ikona: 'map-pin' },
      { nazev: 'Slavní vědci', slova: ['EINSTEIN', 'DARWIN', 'MENDEL', 'HEYROVSKÝ'], ikona: 'flask', pasti: ['TESLA', 'NEWTON', 'PASCAL', 'KELVIN'] },
      { nazev: 'Vědci, po kterých je jednotka', slova: ['TESLA', 'NEWTON', 'PASCAL', 'KELVIN'], ikona: 'ruler-2', proc: 'Tesla (magnetická indukce), newton (síla), pascal (tlak) a kelvin (teplota).' },
    ],
  },
  // 57 · 25. 1. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Pro miminko', slova: ['KOČÁREK', 'DUDLÍK', 'PLENKY', 'BRYNDÁK'], ikona: 'baby-carriage' },
      { nazev: 'Velké řeky světa', slova: ['NIL', 'AMAZONKA', 'GANGA', 'VOLHA'], ikona: 'ripple' },
      { nazev: 'Prezidenti', slova: ['HAVEL', 'KLAUS', 'PAVEL', 'MASARYK'], ikona: 'building-bank', pasti: ['ZEMAN'] },
      { nazev: 'Karel ___', slova: ['GOTT', 'KRYL', 'ŠÍP', 'ZEMAN'], ikona: 'user', proc: 'Zpěváci Karel Gott a Karel Kryl, bavič Karel Šíp a filmař Karel Zeman.' },
    ],
  },
  // 58 · 26. 1.
  {
    skupiny: [
      { nazev: 'U počítače', slova: ['PROCESOR', 'MYŠ', 'MONITOR', 'KLÁVESNICE'], ikona: 'device-desktop', pasti: ['DISK'] },
      { nazev: 'U kováře', slova: ['KOVADLINA', 'VÝHEŇ', 'MĚCH', 'PODKOVA'], ikona: 'flame', pasti: ['KLADIVO'] },
      { nazev: 'Města v Japonsku', slova: ['OSAKA', 'KJÓTO', 'HIROŠIMA', 'NAGANO'], ikona: 'torii' },
      { nazev: 'Hází nebo vrhá se v atletice', slova: ['DISK', 'KLADIVO', 'OŠTĚP', 'KOULE'], ikona: 'trophy' },
    ],
  },
  // 59 · 27. 1.
  {
    skupiny: [
      { nazev: 'Z vlasů', slova: ['COP', 'DRDOL', 'OFINA', 'CULÍK'], ikona: 'scissors' },
      { nazev: 'Panovníci z dalekých zemí', slova: ['CAR', 'FARAON', 'ŠÁH', 'CHÁN'], ikona: 'crown', pasti: ['SULTÁN', 'KNĚŽNA'] },
      { nazev: 'Chráněné krajinné oblasti', slova: ['PÁLAVA', 'POODŘÍ', 'BLANÍK', 'KOKOŘÍNSKO'], ikona: 'leaf' },
      { nazev: 'Z Babičky Boženy Němcové', slova: ['SULTÁN', 'KNĚŽNA', 'VIKTORKA', 'BARUNKA'], ikona: 'book', proc: 'Pes Sultán, kněžna ze zámku, nešťastná Viktorka a vnučka Barunka.' },
    ],
  },
  // 60 · 28. 1. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'V české řece nebo rybníku', slova: ['ŠTIKA', 'CANDÁT', 'SUMEC', 'PSTRUH'], ikona: 'fish', pasti: ['RYBKA'] },
      { nazev: 'V kanceláři', slova: ['SEŠÍVAČKA', 'TISKÁRNA', 'ŠANON', 'PROPISKA'], ikona: 'briefcase' },
      { nazev: 'Ostrovní státy v Karibiku', slova: ['KUBA', 'HAITI', 'JAMAJKA', 'BARBADOS'], ikona: 'beach' },
      { nazev: 'Zlatá ___', slova: ['RYBKA', 'HOREČKA', 'MEDAILE', 'ULIČKA'], ikona: 'coin', proc: 'Zlatá rybka, zlatá horečka, zlatá medaile a Zlatá ulička na Pražském hradě.' },
    ],
  },
  // 61 · 29. 1.
  {
    skupiny: [
      { nazev: 'Topí se jimi doma', slova: ['KAMNA', 'KOTEL', 'RADIÁTOR', 'PŘÍMOTOP'], ikona: 'temperature', pasti: ['KRB'] },
      { nazev: 'Prudký vítr', slova: ['ORKÁN', 'TORNÁDO', 'TAJFUN', 'VICHŘICE'], ikona: 'tornado', pasti: ['SMRŠŤ'] },
      { nazev: 'Státy u Baltského moře', slova: ['LITVA', 'LOTYŠSKO', 'ESTONSKO', 'FINSKO'], ikona: 'map' },
      { nazev: 'Nemají ani jednu samohlásku', slova: ['KRB', 'SMRŠŤ', 'CHRT', 'PRST'], ikona: 'abc' },
    ],
  },
  // 62 · 30. 1.
  {
    skupiny: [
      { nazev: 'Mořští savci', slova: ['DELFÍN', 'VELRYBA', 'MROŽ', 'TULEŇ'], ikona: 'fish', pasti: ['KOSATKA'] },
      { nazev: 'Vojáci ze starých časů', slova: ['DRAGOUN', 'HULÁN', 'MUŠKETÝR', 'GRANÁTNÍK'], ikona: 'sword', pasti: ['HUSAR'] },
      { nazev: 'Velká pohoří světa', slova: ['ANDY', 'URAL', 'ATLAS', 'ALTAJ'], ikona: 'mountain', pasti: ['KAVKAZ'] },
      { nazev: 'Začínají ptákem', slova: ['KOSATKA', 'HUSAR', 'KAVKAZ', 'VÝROBA'], ikona: 'feather', proc: 'KOSatka, HUSAr, KAVKAz, VÝRoba.' },
    ],
  },
  // 63 · 31. 1. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Školní předměty', slova: ['DĚJEPIS', 'TĚLOCVIK', 'CHEMIE', 'FYZIKA'], ikona: 'school' },
      { nazev: 'Vaří a peče se v nich', slova: ['HRNEC', 'PÁNEV', 'KASTROL', 'PEKÁČ'], ikona: 'tools-kitchen-2', pasti: ['MÍSA'] },
      { nazev: 'Portugalsko', slova: ['LISABON', 'PORTO', 'FADO', 'MADEIRA'], ikona: 'map', proc: 'Dvě největší města, hudební styl fado a ostrov Madeira.' },
      { nazev: 'Studená ___', slova: ['VÁLKA', 'FRONTA', 'MÍSA', 'SPRCHA'], ikona: 'snowflake', proc: 'Studená válka, studená fronta, studená mísa a studená sprcha.' },
    ],
  },
  // 64 · 1. 2.
  {
    skupiny: [
      { nazev: 'Létají', slova: ['SRŠEŇ', 'ČMELÁK', 'MŮRA', 'VÁŽKA'], ikona: 'butterfly', pasti: ['OSA'] },
      { nazev: 'Úseky času', slova: ['HODINA', 'TÝDEN', 'STOLETÍ', 'MINUTA'], ikona: 'clock', pasti: ['ROK'] },
      { nazev: 'Mezinárodní organizace', slova: ['OSN', 'WHO', 'OECD', 'WTO'], ikona: 'world', pasti: ['OPEC'] },
      { nazev: 'S písmenem K na začátku jiné slovo', slova: ['OSA', 'ROK', 'OPEC', 'LÍN'], ikona: 'letter-k', proc: 'OSA – KOSA, ROK – KROK, OPEC – KOPEC, LÍN – KLÍN.' },
    ],
  },
  // 65 · 2. 2.
  {
    skupiny: [
      { nazev: 'V parku', slova: ['LAVIČKA', 'FONTÁNA', 'TRÁVNÍK', 'PÍSKOVIŠTĚ'], ikona: 'trees', pasti: ['STROM'] },
      { nazev: 'V balíčku karet', slova: ['ESO', 'SPODEK', 'SVRŠEK', 'JOKER'], ikona: 'cards', pasti: ['KRÁL'] },
      { nazev: 'Evropské státy mimo EU', slova: ['ŠVÝCARSKO', 'SRBSKO', 'ALBÁNIE', 'MOLDAVSKO'], ikona: 'map', pasti: ['NORSKO'] },
      { nazev: 'Mají korunu', slova: ['STROM', 'KRÁL', 'NORSKO', 'ZUB'], ikona: 'crown', proc: 'Koruna stromu, královská koruna, norská koruna a zubní korunka.' },
    ],
  },
  // 66 · 3. 2. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Uzeniny', slova: ['ŠUNKA', 'SALÁM', 'PÁREK', 'KLOBÁSA'], ikona: 'sausage' },
      { nazev: 'Města v Polsku', slova: ['KRAKOV', 'GDAŇSK', 'VRATISLAV', 'LODŽ'], ikona: 'map-pin' },
      { nazev: 'Zvuky zvířat', slova: ['ŠTĚKAT', 'MŇOUKAT', 'KDÁKAT', 'VRČET'], ikona: 'volume', pasti: ['BUČET', 'ŘVÁT'] },
      { nazev: 'Jinými slovy plakat', slova: ['BREČET', 'BULIT', 'BUČET', 'ŘVÁT'], ikona: 'mood-cry' },
    ],
  },
  // 67 · 4. 2.
  {
    skupiny: [
      { nazev: 'Sýry', slova: ['HERMELÍN', 'MOZZARELLA', 'RICOTTA', 'ŽERVÉ'], ikona: 'cheese', pasti: ['EIDAM'] },
      { nazev: 'Letní oblečení', slova: ['TRIČKO', 'KRAŤASY', 'SUKNĚ', 'TÍLKO'], ikona: 'shirt', pasti: ['BIKINY'] },
      { nazev: 'Látky', slova: ['HEDVÁBÍ', 'BAVLNA', 'SAMET', 'LEN'], ikona: 'needle-thread', pasti: ['MANŠESTR'] },
      { nazev: 'Jmenují se podle místa', slova: ['EIDAM', 'BIKINY', 'MANŠESTR', 'MARATON'], ikona: 'map-pin', proc: 'Nizozemský Edam, atol Bikini v Tichém oceánu, anglický Manchester a řecký Marathón.' },
    ],
  },
  // 68 · 5. 2.
  {
    skupiny: [
      { nazev: 'Za kulturou', slova: ['DIVADLO', 'GALERIE', 'KNIHOVNA', 'KINO'], ikona: 'masks-theater', pasti: ['MUZEUM'] },
      { nazev: 'Skok na lyžích', slova: ['NÁJEZD', 'ODRAZ', 'LET', 'TELEMARK'], ikona: 'ski-jumping', pasti: ['MŮSTEK'] },
      { nazev: 'Města v Rakousku', slova: ['LINEC', 'GRAZ', 'SALCBURK', 'INNSBRUCK'], ikona: 'map-pin' },
      { nazev: 'Stanice pražského metra', slova: ['MUZEUM', 'MŮSTEK', 'ANDĚL', 'FLORENC'], ikona: 'train' },
    ],
  },
  // 69 · 6. 2. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Na statku', slova: ['HUSA', 'KACHNA', 'KRÁVA', 'KRŮTA'], ikona: 'tractor', pasti: ['KOZA', 'KŮŇ'] },
      { nazev: 'V tělocvičně', slova: ['KRUHY', 'HRAZDA', 'ŽÍNĚNKA', 'BRADLA'], ikona: 'barbell', pasti: ['KOZA', 'KŮŇ'] },
      { nazev: 'Velkoměsta v Číně', slova: ['ŠANGHAJ', 'HONGKONG', 'KANTON', 'MACAO'], ikona: 'building-skyscraper' },
      { nazev: 'Čínský zvěrokruh', slova: ['KOZA', 'KŮŇ', 'DRAK', 'TYGR'], ikona: 'moon-stars', proc: '6. února 2027 končí rok koně a začíná rok kozy.' },
    ],
  },
  // 70 · 7. 2.
  {
    skupiny: [
      { nazev: 'Kde se ubytovat', slova: ['HOTEL', 'PENZION', 'HOSTEL', 'KEMP'], ikona: 'bed', pasti: ['BOUDA'] },
      { nazev: 'U vinaře', slova: ['SUD', 'LIS', 'HROZNY', 'KOŠTÝŘ'], ikona: 'bottle', pasti: ['VÍNO'] },
      { nazev: 'Města na Ukrajině', slova: ['KYJEV', 'LVOV', 'ODĚSA', 'CHARKOV'], ikona: 'map-pin' },
      { nazev: 'Psí ___', slova: ['BOUDA', 'VÍNO', 'POČASÍ', 'KUSY'], ikona: 'dog', proc: 'Psí bouda, psí víno (popínavá rostlina), psí počasí a psí kusy.' },
    ],
  },
  // 71 · 8. 2.
  {
    skupiny: [
      { nazev: 'V dopise', slova: ['DATUM', 'PODPIS', 'ADRESA', 'POZDRAV'], ikona: 'mail', pasti: ['OSLOVENÍ'] },
      { nazev: 'Plemena psů', slova: ['VLČÁK', 'BÍGL', 'MOPS', 'LABRADOR'], ikona: 'dog', pasti: ['BERNARDÝN'] },
      { nazev: 'Studuje se na vysoké', slova: ['PRÁVA', 'MEDICÍNA', 'EKONOMIE', 'PEDAGOGIKA'], ikona: 'school', pasti: ['FILOSOFIE'] },
      { nazev: 'Skrývají hlavní město', slova: ['OSLOVENÍ', 'BERNARDÝN', 'FILOSOFIE', 'BRIGADÝR'], ikona: 'search', proc: 'OSLOvení, BERNardýn, filoSOFIE, bRIGAdýr.' },
    ],
  },
  // 72 · 9. 2. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'V zoo', slova: ['SLON', 'ŽIRAFA', 'ZEBRA', 'HROCH'], ikona: 'paw', pasti: ['OPICE'] },
      { nazev: 'Masopust', slova: ['JITRNICE', 'KOBLIHY', 'MASKY', 'PRŮVOD'], ikona: 'masks-theater', proc: 'V roce 2027 končí masopust 9. února, den nato je Popeleční středa.' },
      { nazev: 'Města slavných karnevalů', slova: ['RIO', 'BENÁTKY', 'NICE', 'KOLÍN'], ikona: 'confetti', proc: 'Rio de Janeiro, Benátky, Nice a Kolín nad Rýnem.' },
      { nazev: 'Ráno po oslavě', slova: ['OPICE', 'KOCOVINA', 'ŽÍZEŇ', 'BOLEHLAV'], ikona: 'glass-full', proc: 'Mít opici znamená mít kocovinu. Bolehlav je i jedovatá rostlina.' },
    ],
  },
  // 73 · 10. 2.
  {
    skupiny: [
      { nazev: 'Na střeše', slova: ['KOMÍN', 'ANTÉNA', 'OKAP', 'VIKÝŘ'], ikona: 'home', pasti: ['HROMOSVOD'] },
      { nazev: 'Energetické nápoje', slova: ['RED BULL', 'MONSTER', 'TIGER', 'ROCKSTAR'], ikona: 'bolt', pasti: ['SEMTEX'] },
      { nazev: 'Města v Nizozemsku', slova: ['AMSTERDAM', 'ROTTERDAM', 'HAAG', 'UTRECHT'], ikona: 'map-pin' },
      { nazev: 'Vynálezy z Česka', slova: ['HROMOSVOD', 'SEMTEX', 'REMOSKA', 'SILON'], ikona: 'bulb', proc: 'Hromosvod Prokopa Diviše, výbušnina semtex, remoska Oldřicha Homuty a silon Otto Wichterleho.' },
    ],
  },
  // 74 · 11. 2.
  {
    skupiny: [
      { nazev: 'V lékárničce', slova: ['OBVAZ', 'NÁPLAST', 'DEZINFEKCE', 'TEPLOMĚR'], ikona: 'first-aid-kit', pasti: ['VÁTA'] },
      { nazev: 'U rybníka', slova: ['LABUTĚ', 'ŽÁBY', 'RÁKOSÍ', 'HRÁZ'], ikona: 'ripple', pasti: ['KAČKY'] },
      { nazev: 'Města ve Švýcarsku', slova: ['ŽENEVA', 'CURYCH', 'BERN', 'BASILEJ'], ikona: 'map-pin' },
      { nazev: 'Hovorově peníze', slova: ['VÁTA', 'KAČKY', 'PRACHY', 'ŠKVÁRA'], ikona: 'cash' },
    ],
  },
  // 75 · 12. 2. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Exotické ovoce', slova: ['ANANAS', 'MANGO', 'PAPÁJA', 'LIČI'], ikona: 'lemon', pasti: ['KIWI'] },
      { nazev: 'Města v Austrálii', slova: ['SYDNEY', 'PERTH', 'MELBOURNE', 'CANBERRA'], ikona: 'map-pin' },
      { nazev: 'Ptáci, kteří nelétají', slova: ['PŠTROS', 'TUČŇÁK', 'EMU', 'KIWI'], ikona: 'feather' },
      { nazev: 'Dvakrát to samé za sebou', slova: ['BONBON', 'KUSKUS', 'JOJO', 'TAMTAM'], ikona: 'repeat', proc: 'BON-BON, KUS-KUS, JO-JO, TAM-TAM.' },
    ],
  },
  // 76 · 13. 2.
  {
    skupiny: [
      { nazev: 'Mají pecku', slova: ['TŘEŠEŇ', 'MERUŇKA', 'BROSKEV', 'VIŠEŇ'], ikona: 'cherry', pasti: ['ŠVESTKA'] },
      { nazev: 'Světadíly', slova: ['ASIE', 'EVROPA', 'AUSTRÁLIE', 'ANTARKTIDA'], ikona: 'world', pasti: ['AFRIKA'] },
      { nazev: 'Prší', slova: ['MRHOLENÍ', 'PŘEHÁŇKA', 'SLEJVÁK', 'PRŮTRŽ'], ikona: 'cloud-rain', pasti: ['LIJAVEC'] },
      { nazev: 'Hry Divadla Járy Cimrmana', slova: ['ŠVESTKA', 'AFRIKA', 'LIJAVEC', 'ZÁSKOK'], ikona: 'masks-theater' },
    ],
  },
  // 77 · 14. 2.
  {
    skupiny: [
      { nazev: 'Mláďata', slova: ['ŠTĚNĚ', 'HŘÍBĚ', 'TELE', 'KUŘE'], ikona: 'paw', pasti: ['KOTĚ'] },
      { nazev: 'Piráti', slova: ['OSTROV', 'TRUHLA', 'ŠAVLE', 'PAPOUŠEK'], ikona: 'anchor', pasti: ['POKLAD'] },
      { nazev: 'Města ve Francii', slova: ['PAŘÍŽ', 'LYON', 'MARSEILLE', 'BORDEAUX'], ikona: 'building-monument' },
      { nazev: 'Něžná oslovení', slova: ['KOTĚ', 'POKLAD', 'BROUČEK', 'MILÁČEK'], ikona: 'heart' },
    ],
  },
  // 78 · 15. 2. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'V rodině', slova: ['BRATR', 'TETA', 'STRÝC', 'TCHÁN'], ikona: 'users', pasti: ['SESTRA', 'BABIČKA'] },
      { nazev: 'Pracují v nemocnici', slova: ['DOKTOR', 'SESTRA', 'CHIRURG', 'PRIMÁŘ'], ikona: 'stethoscope' },
      { nazev: 'Ve Španělsku', slova: ['MADRID', 'SEVILLA', 'VALENCIE', 'IBIZA'], ikona: 'map' },
      { nazev: 'Slavné české knihy', slova: ['BABIČKA', 'MÁJ', 'KYTICE', 'KRAKATIT'], ikona: 'book', proc: 'Božena Němcová, Karel Hynek Mácha, Karel Jaromír Erben a Karel Čapek.' },
    ],
  },
  // 79 · 16. 2.
  {
    skupiny: [
      { nazev: 'Na svatbě', slova: ['ŽENICH', 'NEVĚSTA', 'PRSTENY', 'ZÁVOJ'], ikona: 'diamond', pasti: ['BUKET'] },
      { nazev: 'Číslovky', slova: ['STO', 'MILION', 'MILIARDA', 'DESET'], ikona: 'numbers', pasti: ['TISÍC'] },
      { nazev: 'Státy na Arabském poloostrově', slova: ['KATAR', 'OMÁN', 'KUVAJT', 'JEMEN'], ikona: 'map', pasti: ['DUBAJ'] },
      { nazev: 'Začínají stromem', slova: ['BUKET', 'TISÍC', 'DUBAJ', 'SMRKAT'], ikona: 'tree', proc: 'BUKet, TISíc, DUBaj, SMRKat.' },
    ],
  },
  // 80 · 17. 2.
  {
    skupiny: [
      { nazev: 'Na kalhotách', slova: ['KAPSA', 'ZIP', 'PÁSEK', 'KNOFLÍK'], ikona: 'hanger', pasti: ['NOHAVICA'] },
      { nazev: 'Jak se pohybuje kůň', slova: ['KROK', 'CVAL', 'TRYSK', 'SKOK'], ikona: 'horse', pasti: ['KLUS'] },
      { nazev: 'Daleko na severu', slova: ['GRÓNSKO', 'SIBIŘ', 'ALJAŠKA', 'LAPONSKO'], ikona: 'snowflake' },
      { nazev: 'Čeští zpěváci', slova: ['NOHAVICA', 'KLUS', 'HŮLKA', 'POKÁČ'], ikona: 'microphone-2', proc: 'Jaromír Nohavica, Tomáš Klus, Daniel Hůlka a Pokáč.' },
    ],
  },
  // 81 · 18. 2. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'V zimě nás trápí', slova: ['RÝMA', 'KAŠEL', 'ANGÍNA', 'NACHLAZENÍ'], ikona: 'temperature', pasti: ['CHŘIPKA'] },
      { nazev: 'Na sjezdovce', slova: ['LYŽE', 'VLEK', 'VÁZÁNÍ', 'SNOWBOARD'], ikona: 'ski-jumping' },
      { nazev: 'V Turecku', slova: ['ISTANBUL', 'ANKARA', 'ANTALYA', 'BOSPOR'], ikona: 'map', proc: 'Tři města a průliv mezi Evropou a Asií.' },
      { nazev: 'Ptačí ___', slova: ['CHŘIPKA', 'BUDKA', 'MLÉKO', 'ZOB'], ikona: 'feather', proc: 'Ptačí chřipka, ptačí budka, ptačí mléko (cukrovinka) a ptačí zob (keř).' },
    ],
  },
  // 82 · 19. 2.
  {
    skupiny: [
      { nazev: 'Části domu', slova: ['OKNO', 'STĚNA', 'STŘECHA', 'SCHODIŠTĚ'], ikona: 'home', pasti: ['DVEŘE'] },
      { nazev: 'Hudební nástroje', slova: ['KLAVÍR', 'FLÉTNA', 'TRUBKA', 'CELLO'], ikona: 'music', pasti: ['HOUSLE'] },
      { nazev: 'V Řecku', slova: ['OLYMP', 'SOLUŇ', 'SPARTA', 'KORINT'], ikona: 'building-monument', pasti: ['ATÉNY'] },
      { nazev: 'Mají jen množné číslo', slova: ['DVEŘE', 'HOUSLE', 'ATÉNY', 'KALHOTY'], ikona: 'abc', proc: 'Podstatná jména pomnožná: ty dveře, ty housle, ty Atény, ty kalhoty.' },
    ],
  },
  // 83 · 20. 2.
  {
    skupiny: [
      { nazev: 'Kočkovité šelmy', slova: ['TYGR', 'LEVHART', 'GEPARD', 'OCELOT'], ikona: 'cat', pasti: ['JAGUAR', 'PUMA'] },
      { nazev: 'Jihomoravský kraj', slova: ['ZNOJMO', 'BŘECLAV', 'HODONÍN', 'VYŠKOV'], ikona: 'map-pin' },
      { nazev: 'Koně', slova: ['LIPICÁN', 'PONÍK', 'HUCUL', 'KLADRUBÁK'], ikona: 'horse', pasti: ['MUSTANG'] },
      { nazev: 'Auta pojmenovaná po zvířeti', slova: ['JAGUAR', 'PUMA', 'MUSTANG', 'PANDA'], ikona: 'car', proc: 'Značka Jaguar, Ford Puma, Ford Mustang a Fiat Panda.' },
    ],
  },
  // 84 · 21. 2. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Pije se z nich', slova: ['HRNEK', 'SKLENIČKA', 'KELÍMEK', 'ŠÁLEK'], ikona: 'coffee' },
      { nazev: 'Na dětském hřišti', slova: ['HOUPAČKA', 'SKLUZAVKA', 'KOLOTOČ', 'PROLÉZAČKA'], ikona: 'horse-toy' },
      { nazev: 'Evropské státy bez moře', slova: ['ČESKO', 'MAĎARSKO', 'BĚLORUSKO', 'ŠVÝCARSKO'], ikona: 'map' },
      { nazev: 'Točí se dokola', slova: ['VRTULE', 'RULETA', 'KÁČA', 'ZEMĚ'], ikona: 'rotate', pasti: ['KOLOTOČ'] },
    ],
  },
  // 85 · 22. 2.
  {
    skupiny: [
      { nazev: 'Na jídelním lístku', slova: ['PŘEDKRM', 'DEZERT', 'PŘÍLOHA', 'NÁPOJE'], ikona: 'tools-kitchen-2', pasti: ['POLÉVKA'] },
      { nazev: 'Přírodní pohromy', slova: ['POVODEŇ', 'SUCHO', 'LAVINA', 'SESUV'], ikona: 'alert-triangle', pasti: ['HURIKÁN'] },
      { nazev: 'Řeky ve Francii', slova: ['SEINA', 'LOIRA', 'RHÔNA', 'GARONNA'], ikona: 'ripple' },
      { nazev: 'Mají oko nebo oka', slova: ['POLÉVKA', 'HURIKÁN', 'PUNČOCHA', 'SÍŤ'], ikona: 'eye', proc: 'Mastná oka na polévce, oko hurikánu, oko na punčoše a oka sítě.' },
    ],
  },
  // 86 · 23. 2.
  {
    skupiny: [
      { nazev: 'Značky hodinek', slova: ['ROLEX', 'SWATCH', 'CASIO', 'PRIM'], ikona: 'device-watch', pasti: ['OMEGA'] },
      { nazev: 'Na řece', slova: ['PRAMEN', 'MEANDR', 'KORYTO', 'SOUTOK'], ikona: 'ripple', pasti: ['DELTA'] },
      { nazev: 'Fotbalové kluby', slova: ['BOHEMIANS', 'SLOVÁCKO', 'TEPLICE', 'VIKTORIA'], ikona: 'ball-football', pasti: ['SIGMA'] },
      { nazev: 'Řecká písmena', slova: ['OMEGA', 'DELTA', 'SIGMA', 'LAMBDA'], ikona: 'omega' },
    ],
  },
  // 87 · 24. 2. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Koření', slova: ['PEPŘ', 'SKOŘICE', 'KARI', 'KMÍN'], ikona: 'pepper' },
      { nazev: 'Jihoamerické státy', slova: ['CHILE', 'BOLÍVIE', 'ARGENTINA', 'URUGUAY'], ikona: 'world' },
      { nazev: 'Zimu prospí', slova: ['PLCH', 'SVIŠŤ', 'NETOPÝR', 'SYSEL'], ikona: 'zzz', pasti: ['JEŽEK'] },
      { nazev: 'Mořský ___', slova: ['JEŽEK', 'KONÍK', 'VLK', 'ÚHOŘ'], ikona: 'anchor', proc: 'Mořský ježek, mořský koník, mořský vlk (zkušený námořník) a mořský úhoř.' },
    ],
  },
  // 88 · 25. 2.
  {
    skupiny: [
      { nazev: 'Stavby na statku', slova: ['CHLÉV', 'KURNÍK', 'STÁJ', 'SENÍK'], ikona: 'building-warehouse', pasti: ['STODOLA'] },
      { nazev: 'Plané byliny', slova: ['KOPŘIVA', 'JITROCEL', 'LOPUCH', 'PAMPELIŠKA'], ikona: 'plant-2', pasti: ['DEVĚTSIL'] },
      { nazev: 'Moravskoslezský kraj', slova: ['KARVINÁ', 'HAVÍŘOV', 'BOHUMÍN', 'KRNOV'], ikona: 'map-pin', pasti: ['TŘINEC'] },
      { nazev: 'Začínají číslem', slova: ['STODOLA', 'DEVĚTSIL', 'TŘINEC', 'OSMAN'], ikona: 'numbers', proc: 'STOdola, DEVĚTsil, TŘInec, OSMan.' },
    ],
  },
  // 89 · 26. 2.
  {
    skupiny: [
      { nazev: 'Druhy kávy', slova: ['LUNGO', 'LATTE', 'ESPRESSO', 'TUREK'], ikona: 'coffee' },
      { nazev: 'Na dveřích', slova: ['KLIKA', 'ZÁMEK', 'PANTY', 'KUKÁTKO'], ikona: 'door' },
      { nazev: 'Obyvatelé jižní Evropy', slova: ['ŘEK', 'ITAL', 'PORTUGALEC', 'ALBÁNEC'], ikona: 'users-group', pasti: ['TUREK', 'FRANCOUZ'] },
      { nazev: 'Klíče, které nic neodemknou', slova: ['FRANCOUZ', 'GOLA', 'HASÁK', 'IMBUS'], ikona: 'tool', proc: 'Nářadí: francouzský klíč, gola sada, hasák a imbusový klíč.' },
    ],
  },
  // 90 · 27. 2. · malinko lehčí
  {
    lehci: true,
    skupiny: [
      { nazev: 'Příchutě zmrzliny', slova: ['VANILKA', 'PISTÁCIE', 'JAHODA', 'ČOKOLÁDA'], ikona: 'ice-cream' },
      { nazev: 'Ve vlaku', slova: ['PRŮVODČÍ', 'KUPÉ', 'JÍZDENKA', 'LOKOMOTIVA'], ikona: 'train' },
      { nazev: 'Domácí spotřebiče', slova: ['PRAČKA', 'MYČKA', 'TROUBA', 'VYSAVAČ'], ikona: 'wash-machine', pasti: ['LEDNICE'] },
      { nazev: 'Zámky v Česku', slova: ['LEDNICE', 'HLUBOKÁ', 'KONOPIŠTĚ', 'VALTICE'], ikona: 'building-castle' },
    ],
  },
  // 91 · 28. 2.
  {
    skupiny: [
      { nazev: '___ polévka', slova: ['DRŠŤKOVÁ', 'ČESNEKOVÁ', 'GULÁŠOVÁ', 'KUŘECÍ'], ikona: 'soup', pasti: ['ČERNÁ'] },
      { nazev: '___ mapa', slova: ['SLEPÁ', 'NÁSTĚNNÁ', 'TURISTICKÁ', 'MYŠLENKOVÁ'], ikona: 'map-2' },
      { nazev: '___ voda', slova: ['ŽIVÁ', 'SVĚCENÁ', 'MINERÁLNÍ', 'KOLÍNSKÁ'], ikona: 'droplet', pasti: ['SVATÁ'] },
      { nazev: '___ hora', slova: ['KUTNÁ', 'LYSÁ', 'ČERNÁ', 'SVATÁ'], ikona: 'mountain', proc: 'Kutná Hora, Lysá hora, Černá Hora a Svatá Hora u Příbrami.' },
    ],
  },
];
