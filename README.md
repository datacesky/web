# datacesky.cz

Web projektu @data.cesky: Astro, statický web na GitHub Pages.

## Spuštění

```sh
npm install
npm run dev      # náhled na localhost:4321
npm run build    # sestavení do dist/
```

Po `git push` do větve main se web sám nasadí.

## Kde co upravit

| Co | Soubor |
| :-- | :-- |
| Nový díl Česko vs. svět | `src/data/epizody.ts` (kód země, číslo dílu, popis, datum, odkaz na reel) |
| Vrstvy Mapy Česka | `src/data/vrstvy.ts` |
| Města na mapě | `src/data/mesta.json` (ČSÚ, Databáze demografických údajů za vybraná města) |
| Podklad mapy (popisky krajů, řeky, vrcholy) | `src/data/cesko-mapa.json` |
| Světová data pro glóbus | `src/data/svet.json` |
| Ostatní série a samostatná videa | `src/data/serie.ts` (série, díly, témata, odkazy na reely), stránka `src/pages/videa.astro` |
| Náhledovky videí | `public/videa/{id}.webp` (id videa ze `serie.ts`, díly Česko vs. svět `cesko-vs-svet-11.webp`) |
| Konflikty na glóbusu | `src/data/konflikty.ts` (návod na aktualizaci je nahoře v souboru) |
| Mapa supermarketů | `src/components/SupermarketyMapa.astro`, ovládání jako Google Maps: nahoře hledání (obec i řetězec, třeba „lidl brno“) a filtry, karta prodejny s trasou, oblíbenými (pamatuje si je prohlížeč), navigací a sdílením; na mobilu přes celou obrazovku bez hlavičky webu. Podklad OpenFreeMap v barvách webu: `src/lib/mapa-styl.ts`, otevírací doba: `src/lib/oteviraci.ts`. Odkazy `#obec=Brno`, `#poloha` a `#prodejna=n123` otevřou mapu rovnou na obci, u polohy nebo na prodejně |
| Úvodní stránka | `src/components/uvod/Cesta.astro`: nadpis, glóbus, zajímavost, dnešní trasa her s hlasováním, pak dvě krátké sekce (tento měsíc, Česko ve světě); supermarkety na úvod nepatří. `src/pages/index.astro`: tři karty map (náhledy 720 × 440 px v `public/nahledy/`) a pás s videi. Na počítači je glóbus přilepený vpravo a podle scrollu ho řídí `src/lib/cesta.ts` (pohledy kapitol jsou nahoře v `POHLEDY`), kreslí ho `src/lib/globus.ts`. Na telefonu a tabletu (do 899 px) se nic nepřilepuje. Pravidlo: každá sekce má jeden nadpis, jednu věc k prohlédnutí a jeden odkaz a na telefonu se vejde na jednu obrazovku |
| Prodejny a obce na mapě | `public/data/obchody.json` a `public/data/obce.json` z OpenStreetMap. Obnovuje je jednou měsíčně Action „Supermarkety z OpenStreetMap“ jako návrh ke schválení, ručně `python3 skripty/data_obchody.py export.json` (postup v hlavičce skriptu) |
| Trasy pěšky a autem (Mapy.com) | Cloudflare Worker v `navody/trasy/` (časy k prodejnám i čára trasy na mapu, návod v README tam), jeho adresu vlož do `src/data/web.ts` jako `trasy` |
| Sídla největších firem | tabulka `SIDLA` v `src/components/FirmyNaMape.astro` |
| Loga firem a obchodů | `public/loga/{název bez diakritiky}.png`, třeba `penny.png`, `skoda-auto.png`; v grafech a mapách se ukážou samy |
| Hlasování o dalším dílu | `src/data/hlasovani.ts`, skript `navody/hlasovani-apps-script.gs` |
| Ověření pro Google, Seznam a měření návštěvnosti | `src/data/web.ts` |
| Největší města (`/zebricky/nejvetsi-mesta/`) | obyvatelé z `public/mapa-ceska/data/obce.json` (ČSÚ, pořadí i velikost plakátů se přepočítají samy). Kresby plakátů: `src/lib/plakaty-mest.ts`; když se do první desítky dostane jiné město, dokreslit jeho plakát. Jednou ročně po vydání publikace ČSÚ Města ČR opravit datum a rok v textech, `MEST`, `NEJMENSI` a `ZDROJ` na stránce a text v `src/lib/zebricky.ts`, pak `node skripty/og_grafy.mjs nejvetsi-mesta` |
| Hranice na mapách světa (glóbus, Svět, Vlajky světa, Slepá mapa, Letem světem) | `src/data/svet.json` a `public/data/hra-vlajky.json` jsou z Natural Earth, který kreslí, kdo území ovládá. Po každém novém stažení spustit `python3 skripty/hranice_sveta.py` (Krym, Severní Kypr, Somaliland, Golany a Západní Sahara podle českého stanoviska, příprava sporných hranic), ty kreslí mapy čárkovaně podle `src/lib/sporne-hranice.ts` a `python3 skripty/mapy_novinek.py` |
| Největší státy (`/zebricky/staty-podle-poctu-obyvatel/` a `/zebricky/staty-podle-rozlohy/`) | hodnoty z `src/data/svet.json` přes `src/lib/staty.ts` (pořadí i velikost tvarů se přepočítají samy, Vatikán je přímo tam). Rozloha je z ročenky OSN: `skripty/rozloha-osn-2025.txt` a `python3 skripty/rozloha_osn.py`, Světovou banku na rozlohu nepoužívat (některým zemím počítá i moře). Tvary: `python3 skripty/staty_tvary.py SLOZKA` (Natural Earth, Krym u Ukrajiny); když se do první desítky dostane jiný stát, přidat ho v tom skriptu do `PRESNE`. Porovnání dvou států je `src/components/StatyPorovnani.astro` (výchozí dvojice Česko a Německo), modrý podklad `AtlasPozadi.astro`. Obrázky ke sdílení: `node skripty/og_grafy.mjs staty-obyvatele` a `staty-rozloha` |
| HDP na obyvatele (`/zebricky/hdp-na-obyvatele/`) | hodnoty z `src/data/svet.json`, pořadí ze `src/lib/svet.ts` (stejné jako na glóbusu, v Žebříčcích a v Novinkách: bez závislých území a jen země s číslem za poslední rok). Kresba bankovky: `src/lib/bankovka.ts`, jedna = 20 000 dolarů. EU: `src/data/hdp-eu.ts` (Eurostat, tabulka tec00114), přepisuje se ručně. Po obnovení dat spustit `node skripty/og_grafy.mjs hdp-na-obyvatele` a zkontrolovat nadpis o Rakousku a Slovensku |
| Obyvatelé, HDP a naděje dožití zemí | `python3 skripty/svetova_banka.py`, Světová banka čísla opravuje v červenci a v prosinci |
| Seznam žebříčků s vlastní stránkou (menu, boční panel, patička, řada Další žebříčky) | `ZEBRICKY_STRANKY` v `src/lib/menu.ts` |
| Hledání na webu | rejstřík `src/pages/hledani.json.ts`; slova, kterými se lidé ptají jinak, jsou v `JINAK`. Obce se stahují zvlášť, až když rejstřík skoro nic nenajde, a vedou na `/mapa/#obec=Název, Okres` |
| Hokejové tituly (`/zebricky/hokejove-tituly/`) | data `src/data/hokej-mistri.ts` (po sezoně přidat jeden řádek, počty, roky i pořadí se přepočítají samy; pak opravit i `HOKEJ` v `src/data/zebricky.ts` a větu „Kdo vyhrál extraligu naposledy?“ na stránce, nakonec `node skripty/og_grafy.mjs hokejove-tituly`). Loga klubů: průhledné PNG do `skripty/loga-hokej/{id}.png` a `python3 skripty/loga_hokej.py`, bez loga se ukáže puk se zkratkou |
| Náhledové obrázky pro sdílení | `public/og/`, ke grafům je vyrobí `node skripty/og_grafy.mjs` (po změně dat spustit znovu) |
| Titulky a popisy pro vyhledávače | `titul` a `popis` v každé stránce, u grafů `titulHledani` a `popisHledani` v `src/content/grafy/` (na stránce zůstává `titul` a `perex`), u supermarketů se popis s počty skládá sám v `src/pages/grafy/[slug].astro`. Stránku skryje z vyhledávačů `neindexovat` u `Base` |
| Data změn v mapě webu a hlášení vyhledávačům | `skripty/zmeny-stranek.mjs` ví, ze kterých souborů stránka vzniká (nová data stránky přidej tam). Podle toho má mapa webu datum poslední změny a po nasazení `skripty/indexnow.mjs` nahlásí změněné adresy Seznamu a Bingu |
| Vývoj v čase a „Porovnej se“ u grafů | `src/data/grafy/*.json`, obnoví je `python3 skripty/data_grafu.py` |
| Novinky z dat | `src/content/novinky/RRRR-MM.md`, připravuje je `skripty/novinky.py`, stránka `src/pages/novinky.astro`, seznam čísel `src/components/NovinkySeznam.astro`, zdroje dole `src/components/NovinkyZdroje.astro`, titulky zpráv `src/lib/zpravy.ts`, fotky k tématům `public/novinky/foto/` a `src/data/novinky-foto.json` (na úvodu je souhrn měsíce jako první kapitola v `src/components/uvod/Cesta.astro`, karta `src/components/NovinkaKarta.astro`) |
| Náhledy novinek | `src/components/NahledNovinky.astro`, ilustrace podle ikony `src/lib/ilustrace.ts`, siluety map `public/novinky/mapy/` (vyrábí `skripty/mapy_novinek.py`) |
| 3D model Česka | `public/data/cesko3d.json`, obnoví ho `python3 skripty/data_3d.py` |
| Mapa Česka (`/mapa/`) | stránka `src/pages/mapa/index.astro`, témata, filtry, texty a zdroje `src/lib/mapa-ceska/temata.js`, mapa a ovládání `mapa.js` tamtéž, vzhled `src/styles/mapa-ceska.css`. Data `public/mapa-ceska/data/` (hranice a čáry jsou zabalené jako Google polyline, 4 desetinná místa, pořadí délka a šířka), reliéf a satelit `public/mapa-ceska/obr/`. Od přiblížení 10,5 se přidají ulice z OpenFreeMap. S `?ladeni` v adrese je mapa v konzoli jako `__mapa` |
| Kraje a města v čase (`/mapa/kraje/`, anglicky `/en/mapa/`) | `src/pages/mapa/kraje.astro`: dřívější mapa krajů s vývojem, vlaky za 24 hodin a 3D modelem. Staré odkazy `/mapa/#v=…` sem samy přesměrují |
| Vlaky za 24 hodin (Kraje a města v čase) | `public/data/vlaky.json`, vyrobí ho `python3 skripty/data_vlaky.py` z GTFS jízdního řádu (postup je v hlavičce skriptu) |
| Cesta čápů (Svět) | `src/data/capi.json`, vyrobí ho `python3 skripty/data_capi.py` ze zamčených dat `skripty/capi_data.py` |
| Odkaz z dílu série na interaktivní verzi | pole `web` u dílu v `src/data/serie.ts` |
| Vrstevnice v úvodu | `public/vrstevnice.svg`, generuje `navody/vrstevnice.py` |
| Hledání na webu (⌘K / Ctrl+K) | okno `src/components/Hledani.astro`, rejstřík `src/pages/hledani.json.ts` (skládá se sám ze zemí, krajů, měst, vrstev, žebříčků, grafů, novinek a dílů; přezdívky zemí jsou nahoře v souboru) |
| Hlavička, spodní lišta na mobilu a patička | `src/layouts/Base.astro` (hlavička jen logo, menu a hledání; jazyk CZ/EN a vzhled se přepínají dole v patičce každé stránky; v liště na telefonu: Novinky, Žebříčky, Hry, Svět, Obchody; Mapa Česka je pod Světem přes přepínač `src/components/MapyPrepinac.astro`), styly v `src/styles/global.css` |
| Hry | rozcestník `src/pages/hry/index.astro`, seznam her `src/data/hry.ts`, Vlajky světa `src/pages/hry/vlajky-sveta.astro` (data `public/data/hra-vlajky.json`; slepá mapa kreslí do canvasu přes `src/lib/slepa-mapa.ts`, odkaz rovnou na ni je `/hry/vlajky-sveta/#slepa-mapa`; denní výzva je v `src/lib/vyzva.ts` a v menu hry je jako první velká karta (`vyzvaHlavni`), odkaz `/hry/vlajky-sveta/#vyzva`, další režimy `#bleskovka` a `#deskova-hra`, výzva č. 1 je 18. 11. 2026). Dlouhodobé skóre, úrovně, síň slávy a celá obrazovka jsou společné pro všechny hry v `src/lib/hry.ts`, styly v `src/styles/hry.css`. Pětiboj (do 27. 11. 2026 Top 5 dne, stará adresa `/hry/top-5-dne/` přesměruje) `src/pages/hry/petiboj.astro` (logika `src/lib/top5.ts`, uvnitř se dál jmenuje `top5`, ať hráčům zůstane skóre i razítka; texty otázek, hlavní města, značky, firmy a čísla o Česku `src/data/top5-otazky.ts`, ilustrace `src/lib/top5-ilustrace.ts`, čísla a mapy `public/data/hra-top5.json`; hra č. 1 je 26. 11. 2026, jen česky). Obrazovky: menu hry, otázka, výsledek a přehled otázek po dohrání (u každé všech pět možností, správná a tvoje volba); otázka i výsledek se vejdou na jednu obrazovku, velikosti se řídí výškou hry (`cqh`). Zvuky a hudba všech her `src/lib/zvuky.ts` (efekty skládané v prohlížeči, hudba `public/hry/hudba/{id}.mp3` z `skripty/hudba_her.py`; vypnutí zvuků i hudby se pamatuje pro všechny hry společně, poslech je v dílně `/ladeni/zvuky/`). **Nová hra:** položka v `src/data/hry.ts` (id se už nemění), stránka v `src/pages/hry/` a po dohrání `zapis({ hra: 'id', skore, her: 1, ... })`, krok zpět po konci hry vrátí zápis přes `vrat()`. Letem světem `src/pages/hry/letem-svetem.astro` (logika `src/lib/letenky.ts`, uvnitř se jmenuje `letenky`; zadání `src/data/letenky-zadani.ts`, plán dnů `src/data/letenky-plan.ts`, kontrola a prodloužení plánu `node skripty/letenky.mjs plan 400`; jen česky). Stará adresa `/hra/` přesměruje na Vlajky světa |
| Maskot (průvodce her) | lev Václav (jméno `JMENO` v `src/lib/maskot-data.ts`): přesně kresby z Adamovy předlohy (kreslený český lev se dvěma ocasy a korunou), s úrovní hráče dospívá (12 podob od lvíčete po krále, `PROMENY` v `maskot-data.ts`; bez přezdívek). `skripty/maskot_obrazky.py` z předlohy (úrovně 9 a 11 ze samostatných obrázků) vyřízne postavy bez pozadí a spočítá mapy hloubky: `public/maskot/postava-N.webp` (480 × 640), `portret-N.webp` (256 × 256) a `hloubka-N.webp` (N = úroveň). `src/lib/maskot.ts` (three.js) kresbu podle mapy hloubky vytlačí do prostoru a nasvítí, takže působí jako 3D: natáčí se za myší, přes kresbu přejíždí světlo a odlesk, dýchá, po klepnutí zamává nebo poskočí, při nové podobě se otočí s ohňostrojem; od 6. podoby zlatá záře, od 7. jiskry, od 10. paprsky, poslední podoba ohňostroj. Na stránku ho dává `src/lib/maskot-misto.ts`: hned obrázek postavy, po načtení živý lev. Dílna `/ladeni/maskot/` je mimo mapu webu. `public/maskot/zeme.png` je pevnina pro ikonu Vlajek světa |
| Václav mimo hry | v patičce každé stránky v kostýmu podle sekce (`pruvodce` v `src/lib/maskot-data.ts`, menší obrázky `public/maskot/postava-N-440.webp`), na 404 `vaclav-zmateny.webp`, v hledání bez výsledku `vaclav-lupa.webp`. Jen obrázek, bez animace; v patičce má vyhrazené místo, takže nic nepřekrývá |
| 3D ikony | `public/ikony/{nazev}-96.webp` a `-192.webp`, průhledné pozadí. Z archů 2 × 2 na bílém pozadí je vyřízne `skripty/ikony_archy.py`. Horní menu: pole `ikona` v `src/lib/menu.ts`, rozjetý panel ukáže 3D ikony, až když je mají všechny jeho odkazy (jinak čárové z pole `d`). Boční panel na telefonu (`src/components/BocniPanel.astro`): ikony a popisky řádků v `RADKY`, hry z `public/hry/ikony/{id}-144.webp` (zmenšená ikona hry na 144 px). Typy událostí v Historii: `ikona()` v `src/pages/historie.astro` |
| Společné obrazovky her | `src/lib/hra-spolecne.ts`: tlačítka v liště (`tlZpet`, `tlVsechnyHry`, `tlZvuk`, `tlCela`, vždy v tomhle pořadí: vlevo zpět a všechny hry, vpravo zvuk a celá obrazovka), okénko se zvukem a hudbou, sdílení výsledku `sdilejText`, dlaždice s maskotem a úrovní na startu každé hry, maskot reagující na výsledek, `tlDalsiHra(id)` = oranžové tlačítko na další hru hned pod kartou s výsledkem a `dalsiHry(id)` = dnešní trasa a „Uložit sérii“ pro nepřihlášené úplně dole. Ve výsledku je oranžová jen další hra, sdílení je tmavé. Řádek nad začátkem hry je `src/components/hry/HryHlava.astro`. Styly `hry-tl`, `hry-zvuky`, `hry-zpet`, `hry-obalka`, `hry-ja`, `hry-dalsi` v `src/styles/hry.css`. Nová hra použije tyhle prvky a zavolá `hudba('id')` při hraní a `hudba(null)` na začátku |
| Ikony her | 3D ikony (dlaždice se řetízkem, medaile s pětkou, fotka se špendlíkem, glóbus s praporky) kreslí `src/lib/ikony-her.ts`; obrázky `public/hry/ikony/{id}.webp` vyrobí dílna `/ladeni/ikony/`. |
| Odznaky | `src/lib/odznaky.ts` (název, popis, cíl a jak se počítá z profilu). Zobrazují se v profilu na `/hry/#profil` |
| Česko právě teď (úvod) | odhad z posledních čísel ČSÚ v `src/data/cesko-ted.ts`; po nové rychlé informaci ČSÚ „Pohyb obyvatelstva“ přepiš stav, datum a čísla za období |
| Dnešní trasa (rozcestník, úvod, konec her) | Pět denních her v jednom pořadí. Pořadí, názvy, stav, série a týden: `src/lib/trasa.ts` (čísla dnešních her `src/lib/denni-hry.ts`, data první hry musí sedět s `EPOCHA` ve Spojkách a Pětiboji). Komponenta `src/components/hry/Trasa.astro` (hra na řadě je větší, `mala` = řádek obrázků na úvodu), stav na stránce doplňuje `src/lib/trasa-na-strance.ts`; každý odkaz s `data-trasa-hrat` vede na hru, která je na řadě. Obrázky jsou koláže (vystřižená fotka s rastrem a kresba k tématu hry) přímo na pozadí stránky, bez karet: `python3 skripty/kolaze-her/kolaze.py` → `public/hry/kolaze/{hra}-360.webp`, `-720.webp` a `{režim}-ikona.webp`. Zdroje a licence fotek: `skripty/kolaze-her/foto/zdroje.txt`, autor mince musí zůstat uvedený dole na stránce Hry. Nová hra = nový řádek v `TRASA` a nová koláž |
| Den a noc na glóbusu, srovnání po kliknutí | noc podle skutečné polohy Slunce v `src/lib/globus.ts` (`slunce`, volba `noc`), karta srovnání s Českem po kliknutí na stát v `src/lib/cesta.ts` (`ukazSrovnani`) |
| Barvy a tmavý režim | proměnné nahoře v `src/styles/global.css` (světlé v `:root`, tmavé v bloku `:root[data-tema='tmavy']`); přepínač je v patičce (`Base.astro`), skripty s canvasem berou barvy přes `src/lib/tema.ts` |

## Pohyb na webu

- **Přechody mezi stránkami:** hlavička a spodní lišta zůstanou na místě, obsah se prolne (View Transitions v `src/styles/global.css`, v prohlížečích, které to umí).
- **Hlavička** se při scrollu o kousek zmenší, pod ní je oranžová čára, kolik ze stránky už máš za sebou (ne na úvodu a na mapě supermarketů).
- **Naskakování:** třída `odhal` (prvek vyjede, až přijede do obrazu), atribut `data-postupne` na seznamu (položky naskočí jedna po druhé), `data-pocitej` (číslo naskočí od nuly).
- Kdo má v systému zapnuté omezení pohybu, nic se nehýbe a glóbus jen přeskakuje mezi kapitolami.

## Novinky z dat

Jednou měsíčně (12. den v 8:00) spustí GitHub skript `skripty/novinky.py`. Ten stáhne čerstvá čísla
z otevřených dat ČSÚ (DataStat), Eurostatu a Světové banky, vybere to nejzajímavější a pošle to jako
**návrh ke schválení** (Pull request „Novinky z dat: RRRR-MM“). Projdi ho, případně uprav text a klikni **Merge**.
Až pak se novinky objeví na webu.

**Nová data hned, bez čekání na 12.:** záložka Actions → Novinky z dat → Run workflow. Když už vydání
za tento měsíc vyšlo, nepřepíše se: vznikne samostatné vydání `RRRR-MM-DD` („říjen 2026, 2. vydání“)
jen s tím, co od minula přibylo. Když nic nového není, návrh nevznikne.

Sleduje tyhle ukazatele (ukazatel, který od minulého vydání nemá nová data, se vynechá):

| Oblast | Ukazatele |
| :-- | :-- |
| Česko | inflace (ČSÚ CEN0101H), pohonné hmoty (CENPHMT), průměrná mzda (MZDQ1), narození (OBY01CRQM), turisté (CRU02M), průmysl (PRU01B), maloobchod (OBC01) |
| Evropa | nezaměstnanost (Eurostat une_rt_m), HDP (namq_10_gdp), inflace v zemích EU (prc_hicp_minr), ceny bydlení (prc_hpi_q), ceny elektřiny pro domácnosti (nrg_pc_204), veřejný dluh (gov_10q_ggdebt) |
| Svět | HDP na obyvatele v paritě kupní síly (Světová banka NY.GDP.PCAP.PP.CD), růst HDP (NY.GDP.MKTP.KD.ZG); vycházejí jednou ročně |

**Stránka Novinky:** nahoře **nadpis = zjištění měsíce**, 3–5 krátkých vět a fotka k hlavnímu tématu, vedle jeden seznam
čísel: „Lepší než loni“, „Horší než loni“, „Skoro beze změny“. Řádek se rozklikne na vysvětlení, graf, srovnání s EU
a související zprávy. Pod tím titulky z ČT24 a iROZHLAS („Co se kolem toho děje“) a starší měsíce jako pilulky.
Zdroje čísel, fotky i zpráv jsou schválně jen dole na stránce. Odkaz rovnou na řádek: `/novinky/#s-ceny` nebo `/novinky/#n-inflace`.

**Souhrn měsíce** skládá skript z nejnovějších čísel všech ukazatelů (i těch, která už vyšla dřív) do bloku `souhrn:`
v hlavičce vydání: `titulek`, `perex` (jsou i na úvodní stránce), `foto` a osm oblastí (ceny, výplaty po odečtení
inflace, tankování, elektřina, nákupy, práce, bydlení, ekonomika). Každá oblast má:

- `radek`: řádek seznamu, `veta` („Elektřina byla v pololetí levnější“), `cislo` („o 12 %“) a `slovy` („méně než loni“);
- `ton` (dobre, spatne, neutralni): skupina v seznamu, vždy podle změny proti loňsku, ne podle srovnání s EU;
- `veta` a `text`: co to znamená v praxi a čísla po rozkliknutí, `srovnani`: malé pruhy Česko / průměr EU;
- `obdobi`, `zdroj`, `url`: do zdrojů dole; `novinka`: id ukazatele, jehož graf se po rozkliknutí ukáže;
- `stav`, `cislo`, `popisCisla`: štítek a číslo na úvodní stránce.

Ostatní nové ukazatele (turisté, průmysl, inflace v EU, dluh…) mají `radek` a `ton` přímo u své položky a jsou ve stejném seznamu.
Narození se do Novinek nedávají (`VYNECHAT` ve skriptu). Věty jsou šablony, takže je v návrhu klidně přepiš po svém.
Souhrn do už zveřejněného posledního vydání přepočítáš příkazem `python3 skripty/novinky.py --souhrn` (přepíše i ruční úpravy).
Průměrnou mzdu bere skript z rychlé informace ČSÚ, protože otevřená data (MZDQ1) vycházejí o měsíce později.
Když se ji nepovede přečíst, použije otevřená data a návrh na to upozorní.

**Fotky:** jedna na téma, platí každý měsíc: `public/novinky/foto/{tema}-1280.webp` a `-720.webp`, autor a licence
v `src/data/novinky-foto.json`. Témata: tankovani, bydleni, vyplaty, energie, prace, nakupy, prumysl, turiste.

**Titulky zpráv** (`src/lib/zpravy.ts`) se stahují při každém sestavení webu, tedy každé ráno. K tématům je přiřazují klíčová
slova v titulku. Zpráva starší než 14 dní nebo bez shody se neukáže, a když zdroj neodpoví, blok se skryje.
Vyzkoušet bez internetu: `ZPRAVY_SLOZKA=slozka npm run build` se soubory `ct24.xml`, `irozhlas.xml` a `irozhlas-svet.xml`.

**Karty novinek** (úvodní stránka): klik otevře detail s grafem, celým textem a zdrojem.

Úpravy v souboru vydání `src/content/novinky/…md` (v návrhu: Files changed → tři tečky → Edit file):

- **Nadpis, věty, řádky seznamu:** `titulek`, `perex` a pole `radek` v bloku `souhrn:` nebo u položky.
- **Jiná skupina v seznamu:** pole `ton`. **Jiná fotka nahoře:** řádek `foto`.
- **Hlavní novinka** (`hlavni:`) je téma z nadpisu, je první na úvodní stránce mezi nejčerstvějšími položkami.
- **Smazání položky:** odstraň celý její blok od `- id:` po `graf:` včetně.

Každá položka má v souboru i řádek `graf:` s daty pro graf (JSON na jednom řádku) a `oblast:` (cesko, evropa, svet).

Aby GitHub mohl návrh vytvořit, musí být v Settings → Actions → General → Workflow permissions
zapnuté **Read and write permissions** a **Allow GitHub Actions to create and approve pull requests**.

## 3D model Česka

Data pro 3D model na Mapě Česka jsou v `public/data/cesko3d.json`. Obnovíš je (jednou ročně, až ČSÚ zveřejní nový počet
obyvatel obcí) takhle, každý příkaz zvlášť:

```
pip install shapely pyproj
```

```
python3 skripty/data_3d.py
```

Skript stáhne asi 500 MB dat (ČSÚ, hranice obcí, Natural Earth), uloží si je do dočasné složky a trvá pár minut.
Samotný model je v `src/lib/cesko3d.ts` (three.js) a `src/components/Cesko3D.astro`.

## Historické okénko

Stránka je `src/pages/historie.astro`, mapu kreslí `src/lib/historie-mapa.ts`, popisky rozmisťuje `src/lib/historie-popisky.ts`.

| Co | Soubor |
| :-- | :-- |
| Období a jejich shrnutí, barva a obraz | `src/data/historie-obdobi.ts` |
| Území podle let, panovníci, osobnosti, události | `src/data/historie-cas.ts` |
| 25 zastavení Příběhu | `src/data/historie-pribeh.ts` |
| Obrazy a jejich licence | `public/historie/`, `src/data/historie-obrazky.json` |

Hranice jsou v `src/data/historie-atlas.json`. Skládají se z dnešních obcí a okresů, zdroje jsou v hlavičkách skriptů.
Když se má změnit, kam která obec v kterém roce patřila, uprav `skripty/historie-atlas/atlas.py` a spusť postupně:

```
python3 skripty/historie-atlas/jednotky.py /tmp/historie-data
```

```
python3 skripty/historie-atlas/atlas.py /tmp/historie-data /cesta/cliopatria.geojson
```

```
python3 skripty/historie-atlas/oblouky.py /tmp/historie-data
```

Stínovaný reliéf dělá `skripty/historie-atlas/relief.py` z rastru Natural Earth SR_HR.
Odkaz na rok: `/historie/#rok=1348`, na období: `/historie/#obdobi=husite`.

## Videa a náhledovky

Stránka Videa (`/videa/`, stará adresa `/serie/` na ni přesměruje) už není v menu, vede na ni tlačítko „Všechna videa“
u nejnovějších videí na úvodu a hledání. Vypadá jako profil na Instagramu: nahoře profil,
pod ním série jako kroužky a hustá mřížka všech videí od nejnovějšího. Klik na kroužek ukáže jen jednu sérii,
nad mřížkou je hledání, téma a řazení.
Filtr jde poslat odkazem: `/videa/#ceske-rody`, `/videa/#t=historie`, `/videa/#q=brno`.

- Nový díl Česko vs. svět přidáš do `src/data/epizody.ts`, ostatní videa do `src/data/serie.ts` (u série do `dily`,
  video mimo sérii do `samostatna`). Grafy s odkazem na reel (`src/content/grafy`) se mezi videa přidají samy.
- Dokud video nemá odkaz na Instagram, karta vede na profil a video se neukáže jako nejnovější.
- Náhledovka: `public/videa/{id}.webp` (nebo JPG, PNG), ideálně 540 × 960 px. Bez ní se obálka vygeneruje sama.
- Štítek „Nové“ mají videa z posledních deseti dnů.

## Data u grafů

Vývoj v čase (vysokoškoláci, turisté) a průměrná mzda u „Porovnej se“ jsou v `src/data/grafy/`.
Obnovíš je příkazem `python3 skripty/data_grafu.py` (potřebuje jen Python 3). Změny se ukážou
v `git diff`, zkontroluj je před pushnutím.

## Hlasování

Tabulka ukazuje celkové počty hlasů ze všech kol. Země, které už mají díl v `src/data/epizody.ts`, z výběru,
z tabulky i ze součtu hlasů zmizí samy. Hlasovat jde jednou za díl: po přidání dalšího dílu může každý hlasovat znovu.

Doporučené je zapojení přes Google Apps Script: hlasy se zapisují hned a web dostane výsledky okamžitě.
Postup je přímo v hlavičce souboru `navody/hlasovani-apps-script.gs`. Adresu webové aplikace (končí `/exec`)
vlož do `src/data/hlasovani.ts` jako `skript`. Dokud je prázdná, web používá Google Formulář a zveřejněnou tabulku.
