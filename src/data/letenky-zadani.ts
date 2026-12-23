// Zadání hry Letem světem (uvnitř „letenky“). text = podmínka letu, podmět je „země“; zeme = všechny správné země.
// Kontrola, plán dnů a dokument pro Adama: node skripty/letenky.mjs (vypíše i chyby). Číslované k vyřazení v claude/letenky-zadani.md.
// tezkost: 1 = ví skoro každý, 2 = střední, 3 = těžké. pozn = vysvětlení u země, která může překvapit.
// Přesuny proti zdrojům podle claude/mapy-hranice.md: Kosovo je samostatná země, Krym patří Ukrajině.
export type Oblast = 'jazyk' | 'měna' | 'sousedé' | 'poloha' | 'moře a řeky' | 'hory a příroda' | 'obyvatelé' | 'rozloha' | 'život' | 'organizace' | 'stát' | 'historie' | 'sport' | 'kultura' | 'vlajka' | 'název';
export type Zadani = { id: string; oblast: Oblast; tezkost: 1 | 2 | 3; text: string; zeme: string[]; zdroj: string; pozn?: Record<string, string> };

const z = (id: string, oblast: Oblast, tezkost: 1 | 2 | 3, text: string, zeme: string, zdroj: string, pozn?: Record<string, string>): Zadani => ({ id, oblast, tezkost, text, zeme: zeme.trim().split(/\s+/), zdroj, pozn });

const MLEDOZE = 'databáze mledoze/countries, listopad 2026', M49 = 'OSN, členění světa M49', WB = 'Světová banka', NE = 'Natural Earth 1 : 10 milionů';
const NAZVY = 'české názvy zemí používané ve hře';

export const ZADANI: Zadani[] = [
  /* ---------- jazyk ---------- */
  z('spanelstina', 'jazyk', 1, 'Úředně se tam mluví španělsky', 'ARG BOL CHL COL CRI CUB DOM ECU ESP GNQ GTM HND MEX NIC PAN PER PRY SLV URY VEN', MLEDOZE, { GNQ: 'jediná v Africe' }),
  z('portugalstina', 'jazyk', 2, 'Úředně se tam mluví portugalsky', 'AGO BRA CPV GNB GNQ MOZ PRT STP TLS', MLEDOZE, { GNQ: 'vedle španělštiny a francouzštiny' }),
  z('francouzstina', 'jazyk', 2, 'Úředně se tam mluví francouzsky', 'BDI BEL BEN CAF CAN CHE CIV CMR COD COG COM DJI FRA GAB GIN GNQ HTI LUX MCO MDG MUS RWA SEN SYC TCD TGO VUT', MLEDOZE, { VUT: 'dřív ji spravovaly Francie a Británie dohromady' }),
  z('arabstina', 'jazyk', 2, 'Úředně se tam mluví arabsky', 'ARE BHR COM DJI DZA EGY ERI IRQ JOR KWT LBN LBY MAR MRT OMN PSE QAT SAU SDN SOM SYR TCD TUN YEM', MLEDOZE),
  z('anglictina', 'jazyk', 1, 'Úředně se tam mluví anglicky', 'ATG AUS BDI BHS BLZ BRB BWA CAN CMR DMA ERI FJI FSM GBR GHA GMB GRD GUY IND IRL JAM KEN KIR KNA LBR LCA LSO MHL MLT MUS MWI NAM NGA NRU NZL PAK PHL PLW PNG RWA SDN SGP SLB SLE SSD SWZ SYC TON TTO TUV TZA UGA USA VCT VUT WSM ZAF ZMB ZWE', MLEDOZE),
  z('nemcina', 'jazyk', 1, 'Úředně se tam mluví německy', 'AUT BEL CHE DEU LIE LUX', MLEDOZE, { BEL: 'východ země u německých hranic' }),
  z('svahilstina', 'jazyk', 3, 'Úřední nebo národní je tam svahilština', 'COD KEN RWA TZA UGA', MLEDOZE),

  /* ---------- měna ---------- */
  z('euro', 'měna', 1, 'Platí se tam eurem', 'AND AUT BEL BGR CYP DEU ESP EST FIN FRA GRC HRV IRL ITA LTU LUX LVA MCO MLT MNE NLD PRT SMR SVK SVN UNK VAT', 'Evropská unie, 2026; mimo EU databáze mledoze/countries', { BGR: 'od ledna 2026', MNE: 'i když není v EU', UNK: 'i když není v EU' }),
  z('koruna', 'měna', 1, 'Platí se tam korunou', 'CZE DNK ISL NOR SWE', MLEDOZE),
  z('dolar', 'měna', 2, 'Platí se tam dolarem, jedno jakým', 'ATG AUS BHS BLZ BRB BRN CAN DMA ECU FJI FSM GRD GUY JAM KIR KNA LBR LCA MHL NAM NRU NZL PAN PLW SGP SLB SLV SUR TLS TTO TUV TWN USA VCT ZWE', MLEDOZE),
  z('americky-dolar', 'měna', 3, 'Oficiálně se tam platí americkým dolarem', 'ECU FSM MHL PAN PLW SLV TLS USA ZWE', MLEDOZE, { ZWE: 'vedle vlastní měny ZiG' }),
  z('frank', 'měna', 2, 'Platí se tam frankem, jedno jakým', 'BDI BEN BFA CAF CHE CIV CMR COD COG COM DJI GAB GIN GNB GNQ LIE MLI NER RWA SEN TCD TGO', MLEDOZE, { LIE: 'švýcarským' }),
  z('peso', 'měna', 2, 'Platí se tam pesem', 'ARG CHL COL CUB DOM MEX PHL URY', MLEDOZE, { PHL: 'jediná mimo Ameriku' }),
  z('dinar', 'měna', 2, 'Platí se tam dinárem', 'BHR DZA IRQ JOR KWT LBY PSE SRB TUN', MLEDOZE, { SRB: 'jediná v Evropě', PSE: 'vedle izraelského šekelu' }),
  z('rupie', 'měna', 2, 'Platí se tam rupií', 'IDN IND LKA MDV MUS NPL PAK SYC', MLEDOZE),
  z('libra', 'měna', 2, 'Platí se tam librou, jedno jakou', 'EGY GBR LBN SDN SSD SYR', MLEDOZE),
  z('rijal', 'měna', 3, 'Platí se tam rijálem', 'IRN OMN QAT SAU YEM', MLEDOZE),

  /* ---------- sousedé ---------- */
  z('soused-nemecko', 'sousedé', 1, 'Sousedí s Německem', 'AUT BEL CHE CZE DNK FRA LUX NLD POL', MLEDOZE),
  z('soused-rakousko', 'sousedé', 1, 'Sousedí s Rakouskem', 'CHE CZE DEU HUN ITA LIE SVK SVN', MLEDOZE),
  z('soused-polsko', 'sousedé', 1, 'Sousedí s Polskem', 'BLR CZE DEU LTU RUS SVK UKR', MLEDOZE, { RUS: 'přes Kaliningradskou oblast' }),
  z('soused-madarsko', 'sousedé', 1, 'Sousedí s Maďarskem', 'AUT HRV ROU SRB SVK SVN UKR', MLEDOZE),
  z('soused-ukrajina', 'sousedé', 1, 'Sousedí s Ukrajinou', 'BLR HUN MDA POL ROU RUS SVK', MLEDOZE),
  z('soused-francie', 'sousedé', 1, 'Sousedí s Francií', 'AND BEL BRA CHE DEU ESP ITA LUX MCO SUR', MLEDOZE, { BRA: 'přes Francouzskou Guyanu', SUR: 'přes Francouzskou Guyanu' }),
  z('soused-italie', 'sousedé', 1, 'Sousedí s Itálií', 'AUT CHE FRA SMR SVN VAT', MLEDOZE),
  z('soused-srbsko', 'sousedé', 2, 'Sousedí se Srbskem', 'BGR BIH HRV HUN MKD MNE ROU UNK', MLEDOZE),
  z('soused-rusko', 'sousedé', 1, 'Sousedí s Ruskem', 'AZE BLR CHN EST FIN GEO KAZ LTU LVA MNG NOR POL PRK UKR', MLEDOZE, { LTU: 'přes Kaliningradskou oblast', POL: 'přes Kaliningradskou oblast' }),
  z('soused-turecko', 'sousedé', 2, 'Sousedí s Tureckem', 'ARM AZE BGR GEO GRC IRN IRQ SYR', MLEDOZE, { AZE: 'přes Nachičevan' }),
  z('soused-cina', 'sousedé', 2, 'Sousedí s Čínou', 'AFG BTN IND KAZ KGZ LAO MMR MNG NPL PAK PRK RUS TJK VNM', MLEDOZE),
  z('soused-indie', 'sousedé', 2, 'Sousedí s Indií', 'BGD BTN CHN MMR NPL PAK', MLEDOZE),
  z('soused-iran', 'sousedé', 2, 'Sousedí s Íránem', 'AFG ARM AZE IRQ PAK TKM TUR', MLEDOZE),
  z('soused-saudska-arabie', 'sousedé', 2, 'Sousedí se Saúdskou Arábií', 'ARE IRQ JOR KWT OMN QAT YEM', MLEDOZE),
  z('soused-brazilie', 'sousedé', 2, 'Sousedí s Brazílií', 'ARG BOL COL FRA GUY PER PRY SUR URY VEN', MLEDOZE, { FRA: 'přes Francouzskou Guyanu' }),
  z('soused-argentina', 'sousedé', 2, 'Sousedí s Argentinou', 'BOL BRA CHL PRY URY', MLEDOZE),
  z('soused-peru', 'sousedé', 2, 'Sousedí s Peru', 'BOL BRA CHL COL ECU', MLEDOZE),
  z('soused-jar', 'sousedé', 2, 'Sousedí s Jihoafrickou republikou', 'BWA LSO MOZ NAM SWZ ZWE', MLEDOZE, { LSO: 'leží celé uvnitř JAR' }),
  z('soused-kongo', 'sousedé', 3, 'Sousedí s Demokratickou republikou Kongo', 'AGO BDI CAF COG RWA SSD TZA UGA ZMB', MLEDOZE),
  z('soused-tanzanie', 'sousedé', 3, 'Sousedí s Tanzanií', 'BDI COD KEN MOZ MWI RWA UGA ZMB', MLEDOZE),
  z('soused-sudan', 'sousedé', 3, 'Sousedí se Súdánem', 'CAF EGY ERI ETH LBY SSD TCD', MLEDOZE),
  z('soused-mali', 'sousedé', 3, 'Sousedí s Mali', 'BFA CIV DZA GIN MRT NER SEN', MLEDOZE),
  z('bez-souseda', 'sousedé', 2, 'Nemá s nikým pozemní hranici', 'ATG AUS BHR BHS BRB COM CPV CUB CYP DMA FJI FSM GRD ISL JAM JPN KIR KNA LCA LKA MDG MDV MHL MLT MUS NRU NZL PHL PLW SGP SLB STP SYC TON TTO TUV TWN VCT VUT WSM', MLEDOZE, { CUB: 'základnu Guantánamo nepočítáme', CYP: 'britské základny nepočítáme', BHR: 'most nepočítáme', SGP: 'mosty nepočítáme' }),
  z('jediny-soused', 'sousedé', 2, 'Má jen jednoho pozemního souseda', 'BRN CAN DNK DOM GBR GMB HTI IRL KOR LSO MCO PNG PRT QAT SMR TLS VAT', MLEDOZE, { CAN: 'hranici na ostrůvku Hans nepočítáme', DNK: 'hranici na ostrůvku Hans nepočítáme' }),

  /* ---------- poloha ---------- */
  z('oceanie', 'poloha', 2, 'Leží v Oceánii', 'AUS FJI FSM KIR MHL NRU NZL PLW PNG SLB TON TUV VUT WSM', M49),
  z('jizni-amerika', 'poloha', 1, 'Leží v Jižní Americe', 'ARG BOL BRA CHL COL ECU GUY PER PRY SUR URY VEN', M49),
  z('mezi-mexikem-a-kolumbii', 'poloha', 2, 'Leží mezi Mexikem a Kolumbií', 'BLZ CRI GTM HND NIC PAN SLV', M49),
  z('karibik', 'poloha', 2, 'Je to ostrovní země v Karibiku', 'ATG BHS BRB CUB DMA DOM GRD HTI JAM KNA LCA TTO VCT', M49),
  z('jihovychodni-asie', 'poloha', 2, 'Leží v jihovýchodní Asii', 'BRN IDN KHM LAO MMR MYS PHL SGP THA TLS VNM', M49),
  z('zapadni-afrika', 'poloha', 3, 'Leží v západní Africe', 'BEN BFA CIV CPV GHA GIN GMB GNB LBR MLI MRT NER NGA SEN SLE TGO', M49),
  z('afrika-bez-more', 'poloha', 2, 'Je to africká země bez moře', 'BDI BFA BWA CAF ETH LSO MLI MWI NER RWA SSD SWZ TCD UGA ZMB ZWE', 'OSN, vnitrozemské rozvojové státy'),
  z('evropa-bez-more', 'poloha', 1, 'Je to evropská země bez moře', 'AND AUT BLR CHE CZE HUN LIE LUX MDA MKD SMR SRB SVK UNK VAT', MLEDOZE),
  z('asie-bez-more', 'poloha', 3, 'Je to asijská země bez přístupu k oceánu', 'AFG ARM AZE BTN KAZ KGZ LAO MNG NPL TJK TKM UZB', 'OSN, vnitrozemské rozvojové státy', { AZE: 'Kaspické moře je jezero', KAZ: 'Kaspické moře je jezero', TKM: 'Kaspické moře je jezero' }),
  z('rovnik', 'poloha', 2, 'Rovník vede přes její pevninu', 'BRA COD COG COL ECU GAB IDN KEN SOM STP UGA', NE, { STP: 'přes ostrůvek Rolas' }),
  z('kozoroh', 'poloha', 3, 'Vede přes ni obratník Kozoroha', 'ARG AUS BRA BWA CHL MDG MOZ NAM PRY ZAF', NE),
  z('nulty-polednik', 'poloha', 3, 'Vede přes ni nultý poledník', 'BFA DZA ESP FRA GBR GHA MLI TGO', NE),
  z('padesata-rovnobezka', 'poloha', 3, 'Vede přes ni 50. rovnoběžka jako přes Prahu', 'BEL CAN CHN CZE DEU FRA GBR KAZ LUX MNG POL RUS UKR', NE, { GBR: 'jen cípem Cornwallu' }),
  z('polarni-kruh', 'poloha', 1, 'Vede přes ni severní polární kruh', 'CAN DNK FIN ISL NOR RUS SWE USA', NE, { DNK: 'přes Grónsko', ISL: 'přes ostrůvek Grímsey', USA: 'přes Aljašku' }),
  z('severneji-nez-praha', 'poloha', 2, 'Hlavní město má severněji než Česko', 'BEL BLR DEU DNK EST FIN GBR IRL ISL KAZ LTU LVA NLD NOR POL RUS SWE UKR', 'GeoNames, zeměpisná šířka hlavních měst', { UKR: 'Kyjev je o 40 km severněji než Praha' }),
  z('hlavni-mesto-na-jihu', 'poloha', 2, 'Hlavní město má na jižní polokouli', 'AGO ARG AUS BDI BOL BRA BWA CHL COD COG COM ECU FJI IDN KEN LSO MDG MOZ MUS MWI NAM NRU NZL PER PNG PRY RWA SLB SWZ SYC TLS TON TUV TZA URY VUT WSM ZAF ZMB ZWE', 'GeoNames, zeměpisná šířka hlavních měst', { ECU: 'Quito leží 25 km pod rovníkem' }),

  /* ---------- moře a řeky ---------- */
  z('stredozemni-more', 'moře a řeky', 1, 'Leží u Středozemního moře', 'ALB BIH CYP DZA EGY ESP FRA GRC HRV ISR ITA LBN LBY MAR MCO MLT MNE PSE SVN SYR TUN TUR', NE, { BIH: 'má 20 km pobřeží u Neumu', PSE: 'pásmo Gazy' }),
  z('afrika-stredomori', 'moře a řeky', 1, 'Je to africká země u Středozemního moře', 'DZA EGY LBY MAR TUN', NE),
  z('baltske-more', 'moře a řeky', 1, 'Leží u Baltského moře', 'DEU DNK EST FIN LTU LVA POL RUS SWE', NE),
  z('cerne-more', 'moře a řeky', 1, 'Leží u Černého moře', 'BGR GEO ROU RUS TUR UKR', NE),
  z('jaderske-more', 'moře a řeky', 1, 'Leží u Jaderského moře', 'ALB BIH HRV ITA MNE SVN', 'Wikipedie, Jaderské moře, prosinec 2026', { BIH: 'má 20 km pobřeží u Neumu' }),
  z('severni-more', 'moře a řeky', 2, 'Leží u Severního moře', 'BEL DEU DNK FRA GBR NLD NOR', NE, { FRA: 'krátký kus pobřeží u Dunkerque' }),
  z('kaspicke-more', 'moře a řeky', 2, 'Leží u Kaspického moře', 'AZE IRN KAZ RUS TKM', NE),
  z('rude-more', 'moře a řeky', 2, 'Leží u Rudého moře', 'DJI EGY ERI ISR JOR SAU SDN YEM', NE, { ISR: 'přes Akabský záliv', JOR: 'přes Akabský záliv' }),
  z('persky-zaliv', 'moře a řeky', 2, 'Leží u Perského zálivu', 'ARE BHR IRN IRQ KWT OMN QAT SAU', NE, { OMN: 'poloostrov Musandam' }),
  z('pacifik-i-karibik', 'moře a řeky', 3, 'Má břeh u Tichého oceánu i u Karibiku', 'COL CRI GTM HND MEX NIC PAN', NE),
  z('dunaj', 'moře a řeky', 1, 'Teče přes ni nebo kolem ní Dunaj', 'AUT BGR DEU HRV HUN MDA ROU SRB SVK UKR', NE, { MDA: 'jen půl kilometru břehu' }),
  z('ryn', 'moře a řeky', 2, 'Teče přes ni nebo kolem ní Rýn', 'AUT CHE DEU FRA LIE NLD', NE, { AUT: 'na hranici se Švýcarskem' }),
  z('nil', 'moře a řeky', 3, 'Patří do povodí Nilu', 'BDI COD EGY ERI ETH KEN RWA SDN SSD TZA UGA', 'Wikipedie, Nil a Iniciativa povodí Nilu, prosinec 2026'),
  z('mekong', 'moře a řeky', 3, 'Teče přes ni nebo kolem ní Mekong', 'CHN KHM LAO MMR THA VNM', NE),

  /* ---------- hory a příroda ---------- */
  z('alpy', 'hory a příroda', 1, 'Zasahují do ní Alpy', 'AUT CHE DEU FRA ITA LIE MCO SVN', 'Alpská úmluva', { MCO: 'je členem Alpské úmluvy' }),
  z('karpaty', 'hory a příroda', 1, 'Zasahují do ní Karpaty', 'AUT CZE HUN POL ROU SRB SVK UKR', 'Wikipedie, Karpaty, prosinec 2026', { AUT: 'kopce u Hainburgu', CZE: 'Beskydy, Javorníky a Bílé Karpaty' }),
  z('himalaj', 'hory a příroda', 1, 'Zasahuje do ní Himálaj', 'BTN CHN IND NPL PAK', 'Wikipedie, Himálaj, prosinec 2026'),
  z('andy', 'hory a příroda', 1, 'Zasahují do ní Andy', 'ARG BOL CHL COL ECU PER VEN', NE),
  z('sahara', 'hory a příroda', 2, 'Zasahuje do ní Sahara', 'DZA EGY LBY MAR MLI MRT NER SDN TCD TUN', 'Wikipedie, Sahara, prosinec 2026'),
  z('amazonie', 'hory a příroda', 2, 'Zasahuje do ní Amazonský prales', 'BOL BRA COL ECU FRA GUY PER SUR VEN', 'Wikipedie, Amazonský prales, prosinec 2026', { FRA: 'přes Francouzskou Guyanu' }),
  z('tygri', 'hory a příroda', 2, 'Žijí tam divocí tygři', 'BGD BTN CHN IDN IND MMR MYS NPL RUS THA', 'Wikipedie, Tygr (odhady IUCN 2022), prosinec 2026', { RUS: 'tygr ussurijský na Dálném východě' }),
  z('hora-pres-5000', 'hory a příroda', 2, 'Má horu vyšší než 5 000 metrů', 'AFG ARG BOL BTN CAN CHL CHN COD COL ECU GEO IND IRN KAZ KEN KGZ MEX MMR NPL PAK PER RUS TJK TUR TZA UGA USA', 'Wikipedie, nejvyšší body zemí, prosinec 2026', { CAN: 'Mount Logan 5 959 m', GEO: 'Šchara 5 203 m', MMR: 'Hkakabo Razi 5 881 m' }),
  z('nejvyssi-bod-pod-500', 'hory a příroda', 3, 'Její nejvyšší bod nemá ani 500 metrů', 'ATG BHR BHS BLR BRB DNK EST GMB GNB KIR KWT LTU LVA MCO MDA MDV MHL MLT NRU PLW QAT SGP TUV VAT', 'Wikipedie, nejvyšší body zemí, prosinec 2026', { DNK: 'bez Grónska a Faerských ostrovů' }),

  /* ---------- obyvatelé ---------- */
  z('pres-100-milionu', 'obyvatelé', 1, 'Má přes 100 milionů obyvatel', 'BGD BRA CHN COD EGY ETH IDN IND JPN MEX NGA PAK PHL RUS USA VNM', `${WB}, 2025`),
  z('jako-cesko-obyvatel', 'obyvatelé', 3, 'Má 10 až 12 milionů obyvatel, jako Česko', 'ARE AZE BEL CUB CZE DOM GRC HND HTI ISR JOR PNG PRT SWE TJK', `${WB}, 2025`),
  z('min-nez-milion', 'obyvatelé', 2, 'Nemá ani milion obyvatel', 'AND ATG BHS BLZ BRB BRN BTN COM CPV DMA FJI FSM GRD GUY ISL KIR KNA LCA LIE LUX MCO MDV MHL MLT MNE NRU PLW SLB SMR STP SUR SYC TON TUV VAT VCT VUT WSM', `${WB}, 2025; Vatikán vatican.va`),
  z('min-nez-plzen', 'obyvatelé', 3, 'Má méně obyvatel než Plzeň', 'AND ATG DMA FSM GRD KIR KNA LCA LIE MCO MHL NRU PLW SMR SYC TON TUV VAT VCT', `ČSÚ (Plzeň 187 863, konec roku 2025) a ${WB}, 2025; Vatikán vatican.va`),
  z('evropa-lidnatejsi', 'obyvatelé', 2, 'Je to evropská země lidnatější než Česko', 'BEL DEU ESP FRA GBR ITA KAZ NLD POL ROU RUS TUR UKR', `${WB}, 2025`, { KAZ: 'malou částí leží v Evropě', TUR: 'malou částí leží v Evropě' }),
  z('evropa-min-nez-praha', 'obyvatelé', 2, 'Je to evropská země s méně lidmi než Praha', 'AND CYP EST ISL LIE LUX MCO MLT MNE SMR VAT', `ČSÚ (Praha, konec roku 2025) a ${WB}, 2025; Vatikán vatican.va`),
  z('afrika-pres-50', 'obyvatelé', 3, 'Je to africká země s více než 50 miliony lidí', 'COD EGY ETH KEN NGA SDN TZA UGA ZAF', `${WB}, 2025`),
  z('asie-pres-50', 'obyvatelé', 2, 'Je to asijská země s více než 50 miliony lidí', 'BGD CHN IDN IND IRN JPN KOR MMR PAK PHL RUS THA TUR VNM', `${WB}, 2025`),
  z('amerika-pres-30', 'obyvatelé', 2, 'Je to americká země s více než 30 miliony lidí', 'ARG BRA CAN COL MEX PER USA', `${WB}, 2025`),

  /* ---------- rozloha ---------- */
  z('milion-km2', 'rozloha', 2, 'Je větší než milion km²', 'AGO ARG AUS BOL BRA CAN CHN COD COL DZA EGY ETH IDN IND IRN KAZ LBY MEX MLI MNG MRT NER PER RUS SAU SDN TCD USA ZAF', `${WB}, 2023`),
  z('mensi-nez-praha', 'rozloha', 3, 'Je menší než Praha', 'AND ATG BRB GRD KNA LIE MCO MDV MHL MLT NRU PLW SMR SYC TUV VAT VCT', `ČSÚ (Praha 496 km²) a ${WB}, 2023; Vatikán vatican.va`),
  z('do-10-tisic-km2', 'rozloha', 2, 'Nemá ani 10 tisíc km²', 'AND ATG BHR BRB BRN COM CPV CYP DMA FSM GRD KIR KNA LCA LIE LUX MCO MDV MHL MLT MUS NRU PLW PSE SGP SMR STP SYC TON TTO TUV VAT VCT WSM', `${WB}, 2023; Vatikán vatican.va`),
  z('evropa-pres-100-tisic', 'rozloha', 2, 'Je to evropská země nad 100 tisíc km²', 'BGR BLR DEU ESP FIN FRA GBR GRC ISL ITA KAZ NOR POL ROU RUS SWE TUR UKR', `${WB}, 2023`, { KAZ: 'malou částí leží v Evropě', TUR: 'malou částí leží v Evropě' }),

  /* ---------- život ---------- */
  z('hdp-vic-nez-cesko', 'život', 2, 'Na osobu je bohatší než Česko', 'AND ARE AUS AUT BEL BHR BRN CAN CHE CYP DEU DNK FIN FRA GBR GUY IRL ISL ITA KOR LIE LUX MCO MLT NLD NOR QAT SAU SGP SMR SWE TWN USA', `${WB}, HDP na obyvatele v paritě kupní síly, 2025; Tchaj-wan podle MMF, Lichtenštejnsko a Monako podle HDP v dolarech`, { GUY: 'od roku 2019 těží ropu' }),
  z('doziti-83', 'život', 3, 'Lidé se tam dožívají aspoň 83 let', 'AND ARE AUS CHE ESP FRA IRL ISR ITA JPN KOR KWT LIE LUX MCO MLT NOR SGP SMR SWE', `${WB}, naděje dožití, 2024`),
  z('stastnejsi-nez-cesko', 'život', 2, 'Lidé jsou tam šťastnější než v Česku', 'AUS AUT BEL CHE CRI DEU DNK FIN IRL ISL ISR LUX MEX NLD NOR NZL SVN SWE', 'World Happiness Report 2026, průměr let 2023 až 2025'),
  z('mene-korupce', 'život', 2, 'Má méně korupce než Česko', 'ARE AUS AUT BEL BHS BRB BRN BTN CAN CHE CHL CPV DEU DMA DNK EST FIN FRA GBR IRL ISL ISR JPN KOR LTU LUX LVA NLD NOR NZL SGP SWE SYC TWN URY USA VCT', 'Transparency International, index vnímání korupce 2025'),
  z('svobodnejsi-tisk', 'život', 3, 'Má svobodnější média než Česko', 'CHE DNK EST FIN IRL LUX NLD NOR PRT SWE', 'Reportéři bez hranic, 2026'),

  /* ---------- organizace ---------- */
  z('eu', 'organizace', 1, 'Je v Evropské unii', 'AUT BEL BGR CYP CZE DEU DNK ESP EST FIN FRA GRC HRV HUN IRL ITA LTU LUX LVA MLT NLD POL PRT ROU SVK SVN SWE', 'Evropská unie, 2026'),
  z('evropa-mimo-eu', 'organizace', 2, 'Je to evropská země mimo Evropskou unii', 'ALB AND AZE BIH BLR CHE GBR GEO ISL KAZ LIE MCO MDA MKD MNE NOR RUS SMR SRB TUR UKR UNK VAT', 'Evropská unie, 2026', { AZE: 'na hranici Evropy a Asie', GEO: 'na hranici Evropy a Asie', KAZ: 'malou částí leží v Evropě', TUR: 'malou částí leží v Evropě' }),
  z('schengen', 'organizace', 2, 'Je v schengenském prostoru', 'AUT BEL BGR CHE CZE DEU DNK ESP EST FIN FRA GRC HRV HUN ISL ITA LIE LTU LUX LVA MLT NLD NOR POL PRT ROU SVK SVN SWE', 'Evropská unie a Wikipedie, Schengenský prostor, prosinec 2026'),
  z('kandidati-eu', 'organizace', 2, 'Je kandidátem na vstup do Evropské unie', 'ALB BIH GEO MDA MKD MNE SRB TUR UKR', 'Evropská komise, balíček k rozšíření 2026'),
  z('do-eu-s-ceskem', 'organizace', 2, 'Vstoupila do EU ve stejný den jako Česko', 'CYP EST HUN LTU LVA MLT POL SVK SVN', 'Evropská unie, rozšíření 1. května 2004'),
  z('zakladatele-eu', 'organizace', 2, 'Zakládala v 50. letech dnešní Evropskou unii', 'BEL DEU FRA ITA LUX NLD', 'Evropská unie, Římské smlouvy 1957'),
  z('nato', 'organizace', 1, 'Je členem NATO', 'ALB BEL BGR CAN CZE DEU DNK ESP EST FIN FRA GBR GRC HRV HUN ISL ITA LTU LUX LVA MKD MNE NLD NOR POL PRT ROU SVK SVN SWE TUR USA', 'Wikipedie, Členské státy NATO, prosinec 2026'),
  z('zakladatele-nato', 'organizace', 2, 'Zakládala v roce 1949 NATO', 'BEL CAN DNK FRA GBR ISL ITA LUX NLD NOR PRT USA', 'Wikipedie, Členské státy NATO, prosinec 2026', { ISL: 'i když nemá armádu' }),
  z('commonwealth', 'organizace', 2, 'Patří do Commonwealthu', 'ATG AUS BGD BHS BLZ BRB BRN BWA CAN CMR CYP DMA FJI GAB GBR GHA GMB GRD GUY IND JAM KEN KIR KNA LCA LKA LSO MDV MLT MOZ MUS MWI MYS NAM NGA NRU NZL PAK PNG RWA SGP SLB SLE SWZ SYC TGO TON TTO TUV TZA UGA VCT VUT WSM ZAF ZMB', 'Commonwealth, 2026'),
  z('oecd', 'organizace', 3, 'Je členem OECD', 'AUS AUT BEL CAN CHE CHL COL CRI CZE DEU DNK ESP EST FIN FRA GBR GRC HUN IRL ISL ISR ITA JPN KOR LTU LUX LVA MEX NLD NOR NZL POL PRT SVK SVN SWE TUR USA', 'Wikipedie, OECD, prosinec 2026'),
  z('opec', 'organizace', 3, 'Je členem ropného kartelu OPEC', 'COG DZA GAB GNQ IRN IRQ KWT LBY NGA SAU VEN', 'Wikipedie, OPEC, listopad 2026 (bez Emirátů, které odešly v květnu 2026)'),
  z('g20', 'organizace', 2, 'Je členem skupiny G20', 'ARG AUS BRA CAN CHN DEU FRA GBR IDN IND ITA JPN KOR MEX RUS SAU TUR USA ZAF', 'Wikipedie, G20, prosinec 2026 (bez EU a Africké unie)'),
  z('g7', 'organizace', 1, 'Je členem skupiny G7', 'CAN DEU FRA GBR ITA JPN USA', 'Wikipedie, G20 a G7, prosinec 2026'),
  z('arabska-liga', 'organizace', 2, 'Je členem Ligy arabských států', 'ARE BHR COM DJI DZA EGY IRQ JOR KWT LBN LBY MAR MRT OMN PSE QAT SAU SDN SOM SYR TUN YEM', 'Wikipedie, Liga arabských států, prosinec 2026'),
  z('rada-evropy', 'organizace', 3, 'Je členem Rady Evropy', 'ALB AND ARM AUT AZE BEL BGR BIH CHE CYP CZE DEU DNK ESP EST FIN FRA GBR GEO GRC HRV HUN IRL ISL ITA LIE LTU LUX LVA MCO MDA MKD MLT MNE NLD NOR POL PRT ROU SMR SRB SVK SVN SWE TUR UKR', 'Wikipedie, Rada Evropy, prosinec 2026'),
  z('veto-osn', 'organizace', 1, 'Má právo veta v Radě bezpečnosti OSN', 'CHN FRA GBR RUS USA', 'Wikipedie, Rada bezpečnosti OSN, prosinec 2026'),

  /* ---------- stát ---------- */
  z('panovnik', 'stát', 2, 'V čele státu má panovníka', 'AND ARE ATG AUS BEL BHR BHS BLZ BRN BTN CAN DNK ESP GBR GRD JAM JOR JPN KHM KNA KWT LCA LIE LSO LUX MAR MCO MYS NLD NOR NZL OMN PNG QAT SAU SLB SWE SWZ THA TON TUV VAT VCT', 'Wikipedie, seznam současných monarchií, prosinec 2026', { AND: 'spoluknížaty jsou francouzský prezident a urgellský biskup', VAT: 'papež' }),
  z('karel-iii', 'stát', 2, 'Její hlavou státu je král Karel III.', 'ATG AUS BHS BLZ CAN GBR GRD JAM KNA LCA NZL PNG SLB TUV VCT', 'Wikipedie, Commonwealth realm, prosinec 2026'),
  z('vlevo', 'stát', 2, 'Jezdí se tam vlevo', 'ATG AUS BGD BHS BRB BRN BTN BWA CYP DMA FJI GBR GRD GUY IDN IND IRL JAM JPN KEN KIR KNA LCA LKA LSO MDV MLT MOZ MUS MWI MYS NAM NPL NRU NZL PAK PNG SGP SLB SUR SWZ SYC THA TLS TON TTO TUV TZA UGA VCT WSM ZAF ZMB ZWE', 'Wikipedie, pravostranný a levostranný provoz, prosinec 2026'),
  z('jaderne-zbrane', 'stát', 2, 'Má jaderné zbraně', 'CHN FRA GBR IND ISR PAK PRK RUS USA', 'Wikipedie, Seznam států s jadernými zbraněmi, prosinec 2026', { ISR: 'oficiálně je nepotvrzuje' }),
  z('jaderne-elektrarny', 'stát', 3, 'Vyrábí elektřinu z jádra', 'ARE ARG ARM BEL BGR BLR BRA CAN CHE CHN CZE ESP FIN FRA GBR HUN IND IRN JPN KOR MEX NLD PAK ROU RUS SVK SVN SWE UKR USA ZAF', 'Wikipedie, Jaderná energetika podle zemí, prosinec 2026'),

  /* ---------- historie ---------- */
  z('rakousko-uhersko', 'historie', 1, 'Patřila celá nebo zčásti k Rakousku-Uhersku', 'AUT BIH CZE HRV HUN ITA MNE POL ROU SRB SVK SVN UKR', 'Wikipedie, Rakousko-Uhersko', { ITA: 'Tridentsko, Jižní Tyrolsko a Terst', POL: 'západní Halič', UKR: 'východní Halič a Zakarpatí', ROU: 'Sedmihradsko', SRB: 'Vojvodina', MNE: 'Boka Kotorská' }),
  z('sovetsky-svaz', 'historie', 1, 'Bývala součástí Sovětského svazu', 'ARM AZE BLR EST GEO KAZ KGZ LTU LVA MDA RUS TJK TKM UKR UZB', 'historická mapa světa 1960, projekt historical-basemaps'),
  z('jugoslavie', 'historie', 1, 'Bývala součástí Jugoslávie', 'BIH HRV MKD MNE SRB SVN UNK', 'historická mapa světa 1960, projekt historical-basemaps'),
  z('rok-afriky', 'historie', 3, 'Samostatná je od roku 1960', 'BEN BFA CAF CIV CMR COD COG CYP GAB MDG MLI MRT NER NGA SEN SOM TCD TGO', 'Wikipedie, Rok Afriky, prosinec 2026', { CYP: 'jediná mimo Afriku' }),

  /* ---------- sport ---------- */
  z('letni-olympiada', 'sport', 2, 'Pořádala letní olympiádu', 'AUS BEL BRA CAN CHN DEU ESP FIN FRA GBR GRC ITA JPN KOR MEX NLD RUS SWE USA', 'Wikipedie, pořadatelé olympijských her 1896 až 2024', { RUS: 'Moskva 1980, tehdy Sovětský svaz', BEL: 'Antverpy 1920', NLD: 'Amsterdam 1928', FIN: 'Helsinky 1952', SWE: 'Stockholm 1912' }),
  z('zimni-olympiada', 'sport', 2, 'Pořádala zimní olympiádu', 'AUT BIH CAN CHE CHN DEU FRA ITA JPN KOR NOR RUS USA', 'Wikipedie, pořadatelé olympijských her 1924 až 2026', { BIH: 'Sarajevo 1984, tehdy Jugoslávie' }),
  z('mistri-sveta-fotbal', 'sport', 1, 'Vyhrála mistrovství světa ve fotbale', 'ARG BRA DEU ESP FRA GBR ITA URY', 'Wikipedie, Mistrovství světa ve fotbale, muži 1930 až 2026', { GBR: 'Anglie 1966', ESP: '2010 a 2026', URY: '1930 a 1950' }),
  z('poradatele-ms-fotbal', 'sport', 2, 'Pořádala mistrovství světa ve fotbale', 'ARG BRA CAN CHE CHL DEU ESP FRA GBR ITA JPN KOR MEX QAT RUS SWE URY USA ZAF', 'Wikipedie, Mistrovství světa ve fotbale, muži 1930 až 2026'),
  z('ms-fotbal-2026', 'sport', 3, 'Hrála na mistrovství světa ve fotbale 2026', 'ARG AUS AUT BEL BIH BRA CAN CHE CIV COD COL CPV CZE DEU DZA ECU EGY ESP FRA GBR GHA HRV HTI IRN IRQ JOR JPN KOR MAR MEX NLD NOR NZL PAN PRT PRY QAT SAU SEN SWE TUN TUR URY USA UZB ZAF', 'Wikipedie, Mistrovství světa ve fotbale 2026, 48 týmů', { GBR: 'Anglie a Skotsko' }),
  z('mistri-evropy-fotbal', 'sport', 2, 'Vyhrála mistrovství Evropy ve fotbale', 'CZE DEU DNK ESP FRA GRC ITA NLD PRT RUS SVK', 'Wikipedie, Mistrovství Evropy ve fotbale, muži 1960 až 2024', { CZE: 'Československo 1976', SVK: 'Československo 1976', RUS: 'Sovětský svaz 1960' }),
  z('mistri-sveta-hokej', 'sport', 2, 'Vyhrála mistrovství světa v hokeji', 'CAN CZE FIN GBR RUS SVK SWE USA', 'Wikipedie, Mistrovství světa v ledním hokeji, muži do roku 2026', { GBR: '1936', SVK: '2002 a předtím Československo' }),

  /* ---------- kultura ---------- */
  z('eurovize', 'kultura', 3, 'Vyhrála Eurovizi', 'AUT AZE BEL BGR CHE DEU DNK ESP EST FIN FRA GBR GRC HRV IRL ISR ITA LUX LVA MCO NLD NOR PRT RUS SRB SWE TUR UKR', 'Wikipedie, vítězové Eurovize 1956 až 2026', { BGR: '2026', HRV: 'skupina Riva 1989 za Jugoslávii' }),

  /* ---------- vlajka ---------- */
  z('vlajka-cerveno-bila', 'vlajka', 2, 'Její vlajka je jen červená a bílá', 'AUT BHR CAN CHE DNK GEO IDN JPN LVA MCO PER POL QAT SGP TON TUN TUR', 'vlajky zemí používané na webu', { LVA: 'karmínová', QAT: 'kaštanově červená', PER: 'občanská vlajka bez znaku' }),
  z('vlajka-pulmesic', 'vlajka', 2, 'Má na vlajce půlměsíc', 'AZE BRN COM DZA HRV LBY MDA MDV MNG MRT MYS NPL PAK SGP TKM TUN TUR UZB', 'vlajky zemí používané na webu', { HRV: 'v malém štítku nad šachovnicí', MDA: 've znaku', MNG: 've znaku sojombo' }),
  z('vlajka-severska', 'vlajka', 1, 'Má na vlajce severský kříž', 'DNK FIN ISL NOR SWE', 'vlajky zemí používané na webu'),
  z('vlajka-union-jack', 'vlajka', 2, 'Má na vlajce britskou vlajku', 'AUS FJI GBR NZL TUV', 'vlajky zemí používané na webu'),

  /* ---------- název ---------- */
  z('konci-na-sko', 'název', 1, 'Její český název končí na „sko“', 'AUT BGR BLR CHE CZE DJI DNK DZA ESP EST FIN HRV HUN IRL JOR JPN LIE LUX LVA MDA MNG NLD NOR POL PRT ROU RUS SOM SRB SVK SVN SWE THA TUN', NAZVY),
  z('konci-na-stan', 'název', 1, 'Její název končí na „stán“', 'AFG KAZ KGZ PAK TJK TKM UZB', NAZVY),
  z('ctyri-pismena', 'název', 2, 'Její název má nejvýš čtyři písmena', 'CHN CUB CYP IRN IRQ KEN LAO MLI OMN PER TCD TGO', NAZVY),
  z('svetova-strana', 'název', 1, 'Má v názvu světovou stranu', 'KOR MKD PRK SSD TLS ZAF', NAZVY),
  z('zacina-na-j', 'název', 2, 'Její název začíná na J', 'JAM JOR JPN KOR SSD YEM ZAF', NAZVY),
  z('zacina-na-k', 'název', 2, 'Její název začíná na K', 'CAN CMR COG COL COM CPV CRI CUB CYP KAZ KEN KGZ KHM KIR KWT QAT UNK', NAZVY),
  z('zacina-na-m', 'název', 2, 'Její název začíná na M', 'FSM HUN MAR MCO MDA MDG MDV MEX MHL MLI MLT MMR MNG MOZ MRT MUS MWI MYS', NAZVY),
  z('zacina-na-t', 'název', 2, 'Její název začíná na T', 'TGO THA TJK TKM TON TTO TUN TUR TUV TWN TZA', NAZVY),
];

/* ---------- cíle letu ---------- */
// Podle čeho se správné země řadí. km = uletět zvolenou vzdálenost (kde = 0…1, jestli spíš blízko, nebo daleko),
// mesto = přistát co nejblíž městu (k = 3. pád). Zápis v plánu: id zadání, dvojtečka, cíl: „nato:sever“, „nato:km.6“, „nato:mesto.tokio“.
export type Misto = { nazev: string; k: string; lon: number; lat: number };
export type Cil = { typ: 'nejdal' | 'nejbliz' | 'km' | 'sever' | 'jih' | 'rovnik' | 'mesto'; kde?: number; misto?: Misto };
export type LetDne = { klic: string; zadani: Zadani; cil: Cil };

const m = (nazev: string, k: string, lon: number, lat: number): Misto => ({ nazev, k, lon, lat });
export const MESTA: Record<string, Misto> = {
  tokio: m('Tokio', 'Tokiu', 139.69, 35.69), peking: m('Peking', 'Pekingu', 116.4, 39.91), singapur: m('Singapur', 'Singapuru', 103.85, 1.29),
  dilli: m('Dillí', 'Dillí', 77.23, 28.65), dubaj: m('Dubaj', 'Dubaji', 55.3, 25.26), kahira: m('Káhira', 'Káhiře', 31.25, 30.06),
  kapske: m('Kapské Město', 'Kapskému Městu', 18.42, -33.93), nairobi: m('Nairobi', 'Nairobi', 36.82, -1.28), lagos: m('Lagos', 'Lagosu', 3.39, 6.45),
  istanbul: m('Istanbul', 'Istanbulu', 28.95, 41.01), rim: m('Řím', 'Římu', 12.51, 41.89), pariz: m('Paříž', 'Paříži', 2.35, 48.85),
  reykjavik: m('Reykjavík', 'Reykjavíku', -21.9, 64.14), newyork: m('New York', 'New Yorku', -74.01, 40.71), losangeles: m('Los Angeles', 'Los Angeles', -118.24, 34.05),
  lima: m('Lima', 'Limě', -77.03, -12.04), havana: m('Havana', 'Havaně', -82.38, 23.13), rio: m('Rio de Janeiro', 'Riu de Janeiru', -43.18, -22.91),
  buenosaires: m('Buenos Aires', 'Buenos Aires', -58.38, -34.61), sydney: m('Sydney', 'Sydney', 151.21, -33.87), bangkok: m('Bangkok', 'Bangkoku', 100.5, 13.75),
};

const podleId = new Map(ZADANI.map((x) => [x.id, x]));
/** Z klíče „nato:mesto.tokio“ udělá zadání a cíl letu; null, když zadání mezitím zmizelo */
export function letZKlice(klic: string): LetDne | null {
  const [id, c] = klic.split(':'), [typ, p] = c.split('.') as [Cil['typ'], string?], zadani = podleId.get(id);
  if (!zadani || (typ === 'mesto' && !MESTA[p!])) return null;
  return { klic, zadani, cil: typ === 'km' ? { typ, kde: Number(p) / 10 } : typ === 'mesto' ? { typ, misto: MESTA[p!] } : { typ } };
}
export const den = (radek: string): LetDne[] => radek.split(' ').map(letZKlice).filter((x): x is LetDne => !!x);

/** Tři ukázkové dny pro náhled mimo web */
export const UKAZKA = [
  'portugalstina:nejdal oceanie:rovnik soused-brazilie:km.3 letni-olympiada:sever pres-100-milionu:nejbliz',
  'nato:mesto.peking mistri-sveta-fotbal:jih rovnik:nejdal milion-km2:km.6 rakousko-uhersko:sever',
  'soused-cina:nejbliz min-nez-plzen:km.4 afrika-bez-more:mesto.kahira spanelstina:rovnik commonwealth:nejdal',
];
