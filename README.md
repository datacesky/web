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
| Úvod s glóbusem | `src/components/uvod/Cesta.astro`: příběh ve čtyřech kapitolách (Svět, Žebříčky, Evropa, Česko), glóbus se při scrollování otáčí a přibližuje až do Česka, kde se promění v mapu supermarketů (hledání obce, poloha, řetězce). Glóbus kreslí `src/lib/globus.ts`, podle scrollu ho řídí `src/lib/cesta.ts` (pohledy kapitol jsou nahoře v `POHLEDY`). Ukazatele EU v kapitole Evropa se berou z novinek. Bez JavaScriptu zůstane statický glóbus `src/components/uvod/HeroGlobus.astro`. V menu je mapa supermarketů jako „Supermarkety“, v liště na telefonu „Obchody“ |
| Prodejny a obce na mapě | `public/data/obchody.json` a `public/data/obce.json` z OpenStreetMap. Obnovuje je jednou měsíčně Action „Supermarkety z OpenStreetMap“ jako návrh ke schválení, ručně `python3 skripty/data_obchody.py export.json` (postup v hlavičce skriptu) |
| Trasy pěšky a autem (Mapy.com) | Cloudflare Worker v `navody/trasy/` (časy k prodejnám i čára trasy na mapu, návod v README tam), jeho adresu vlož do `src/data/web.ts` jako `trasy` |
| Sídla největších firem | tabulka `SIDLA` v `src/components/FirmyNaMape.astro` |
| Loga firem a obchodů | `public/loga/{název bez diakritiky}.png`, třeba `penny.png`, `skoda-auto.png`; v grafech a mapách se ukážou samy |
| Hlasování o dalším dílu | `src/data/hlasovani.ts`, skript `navody/hlasovani-apps-script.gs` |
| Ověření pro Google, Seznam a měření návštěvnosti | `src/data/web.ts` |
| Náhledové obrázky pro sdílení | `public/og/` |
| Vývoj v čase a „Porovnej se“ u grafů | `src/data/grafy/*.json`, obnoví je `python3 skripty/data_grafu.py` |
| Novinky z dat | `src/content/novinky/RRRR-MM.md`, připravuje je `skripty/novinky.py`, stránka `src/pages/novinky.astro`, karta `src/components/NovinkaKarta.astro`, hlavní novinka `src/components/NovinkaHlavni.astro`, souhrn měsíce `src/components/SouhrnMesice.astro` (na úvodu jako první kapitola v `src/components/uvod/Cesta.astro`) |
| Náhledy novinek | `src/components/NahledNovinky.astro`, ilustrace podle ikony `src/lib/ilustrace.ts`, siluety map `public/novinky/mapy/` (vyrábí `skripty/mapy_novinek.py`) |
| 3D model Česka | `public/data/cesko3d.json`, obnoví ho `python3 skripty/data_3d.py` |
| Vlaky za 24 hodin (Mapa Česka) | `public/data/vlaky.json`, vyrobí ho `python3 skripty/data_vlaky.py` z GTFS jízdního řádu (postup je v hlavičce skriptu) |
| Cesta čápů (Svět) | `src/data/capi.json`, vyrobí ho `python3 skripty/data_capi.py` ze zamčených dat `skripty/capi_data.py` |
| „Nově na webu“ v kapitolách úvodu | `src/data/nove-na-webu.ts` (kapitola svet nebo cesko), náhledy v `public/nahledy/` |
| Rozcestník na úvodu (tečky vpravo) | `src/components/uvod/Rozcestnik.astro`, seznam částí v `src/pages/index.astro` |
| Odkaz z dílu série na interaktivní verzi | pole `web` u dílu v `src/data/serie.ts` |
| Vrstevnice v úvodu | `public/vrstevnice.svg`, generuje `navody/vrstevnice.py` |
| Hledání na webu (⌘K / Ctrl+K) | okno `src/components/Hledani.astro`, rejstřík `src/pages/hledani.json.ts` (skládá se sám ze zemí, krajů, měst, vrstev, žebříčků, grafů, novinek a dílů; přezdívky zemí jsou nahoře v souboru) |
| Hlavička, spodní lišta na mobilu a patička | `src/layouts/Base.astro` (hlavička jen logo, menu a hledání; jazyk CZ/EN a vzhled se přepínají dole v patičce každé stránky; v liště na telefonu: Novinky, Žebříčky, Hry, Svět, Obchody; Mapa Česka je pod Světem přes přepínač `src/components/MapyPrepinac.astro`), styly v `src/styles/global.css` |
| Hry | rozcestník `src/pages/hry/index.astro`, seznam her `src/data/hry.ts`, Vlajky světa `src/pages/hry/vlajky-sveta.astro` (data `public/data/hra-vlajky.json`; slepá mapa kreslí do canvasu přes `src/lib/slepa-mapa.ts`, odkaz rovnou na ni je `/hry/vlajky-sveta/#slepa-mapa`; denní výzva je v `src/lib/vyzva.ts` a v menu hry je jako první velká karta (`vyzvaHlavni`), odkaz `/hry/vlajky-sveta/#vyzva`, výzva č. 1 je 18. 11. 2026). Dlouhodobé skóre, úrovně, síň slávy a celá obrazovka jsou společné pro všechny hry v `src/lib/hry.ts`, styly v `src/styles/hry.css`. Pětiboj (do 27. 11. 2026 Top 5 dne, stará adresa `/hry/top-5-dne/` přesměruje) `src/pages/hry/petiboj.astro` (logika `src/lib/top5.ts`, uvnitř se dál jmenuje `top5`, ať hráčům zůstane skóre i razítka; texty otázek, hlavní města, značky, firmy a čísla o Česku `src/data/top5-otazky.ts`, ilustrace `src/lib/top5-ilustrace.ts`, čísla a mapy `public/data/hra-top5.json`; hra č. 1 je 26. 11. 2026, jen česky). Obrazovky: menu hry, otázka, výsledek a přehled otázek po dohrání (u každé všech pět možností, správná a tvoje volba); otázka i výsledek se vejdou na jednu obrazovku, velikosti se řídí výškou hry (`cqh`). Zvuky her `src/lib/zvuky.ts` (skládané v prohlížeči, vypnutí se pamatuje). **Nová hra:** položka v `src/data/hry.ts` (id se už nemění), stránka v `src/pages/hry/` a po dohrání `zapis({ hra: 'id', skore, her: 1, ... })`, krok zpět po konci hry vrátí zápis přes `vrat()`. Stará adresa `/hra/` přesměruje na Vlajky světa |
| Maskot (průvodce her) | lev Václav (jméno `JMENO` v `src/lib/maskot-data.ts`): heraldický dvouocasý český lev ve skoku s korunou jako kovový reliéf. Vlastní kresba, ne státní znak (červený štít se stříbrným lvem smí užívat jen oprávněné osoby, zákon č. 352/2001 Sb.). Tvar kreslí `skripty/maskot_znak.py` (2D tvary dílů převedené na reliéf a síť), balí `skripty/maskot-lev.mjs` do `public/maskot/lev.bin`; postup je v hlavičkách skriptů. Živou scénu kreslí `src/lib/maskot.ts` (three.js): natáčí se za myší, dýchá, hýbe ocasem, mává tlapou, vyskočí radostí, posmutní, při nové úrovni se otočí. S úrovní se znak zdobí (`stupen` v `maskot.ts`, názvy proměn `PROMENY` v `maskot-data.ts`): kámen, bronz, stříbro, zlatá koruna a zbroj, modrý medailon, věnec, drahokamy, paprsky, perly, královská záře. Na stránku ho dává `src/lib/maskot-misto.ts`: hned obrázek z `public/maskot/` (`postava-N.webp`, `portret-N.webp`, N = úroveň 1–12), po načtení živý lev. Po změně otevři `/ladeni/maskot/?snimky` a obrázky ulož znovu (dílna je mimo mapu webu). `public/maskot/zeme.png` je pevnina pro ikonu Vlajek světa |
| Společné obrazovky her | `src/lib/hra-spolecne.ts`: dlaždice s maskotem a úrovní na startu každé hry, maskot reagující na výsledek a nabídka „Zahraj si ještě“ pod výsledkem. Styly `hry-zpet`, `hry-obalka`, `hry-ja`, `hry-dalsi` v `src/styles/hry.css` |
| Ikony her | 3D ikony (dlaždice se řetízkem, medaile s pětkou, fotka se špendlíkem, glóbus s praporky) kreslí `src/lib/ikony-her.ts`; obrázky `public/hry/ikony/{id}.webp` vyrobí dílna `/ladeni/ikony/` |
| Odznaky | `src/lib/odznaky.ts` (název, popis, cíl a jak se počítá z profilu). Zobrazují se v profilu na `/hry/#profil` |
| Česko právě teď (úvod) | odhad z posledních čísel ČSÚ v `src/data/cesko-ted.ts`; po nové rychlé informaci ČSÚ „Pohyb obyvatelstva“ přepiš stav, datum a čísla za období |
| Dnešní hry (úvod) | `src/lib/denni-hry.ts` (data první hry musí sedět s `EPOCHA` ve Spojkách a Pětiboji) |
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

**Stránka Novinky:** nahoře **souhrn měsíce**, pod ním velká **hlavní novinka měsíce**, pak ostatní novinky posledního
vydání s filtrem Česko / Evropa / Svět a dole **archiv starších vydání** (rozbalovací, nic se nemaže, u každého
vydání zůstane i jeho souhrn). Úvodní stránka ukazuje krátký souhrn a šest nejčerstvějších položek napříč vydáními,
hlavní novinka je první.

**Souhrn měsíce** je shrnutí lidskou řečí: co se pro lidi změnilo a jak je na tom Česko proti Evropě a světu.
Skript ho skládá z nejnovějších čísel všech ukazatelů (i těch, která už vyšla dřív) do bloku `souhrn:` v hlavičce
vydání. Má titulek, perex (2–3 věty, pro archiv), delší text o třech odstavcích (peněženka; práce a ekonomika; Česko
v Evropě a ve světě) a osm oblastí: ceny, výplaty (reálně, po odečtení inflace), tankování, elektřina, práce, nákupy,
bydlení a ekonomika. Na úvodní stránce je celý souhrn jako první kapitola hned pod úvodem. Každá oblast má:

- `stav` a `ton` (dobre, spatne, neutralni): štítek a barva, jak zpráva vyznívá pro lidi;
- `cislo` a `popisCisla`: velké číslo;
- `veta`: co to znamená v praxi („Co loni v říjnu stálo 1 000 Kč, stálo letos 1 024 Kč“);
- `text`: čísla a souvislosti, `srovnani`: malé pruhy Česko / průměr EU (JSON na jednom řádku, pruhy vždy od nuly);
- `zdroj`, `url` a `novinka` (id novinky, na jejíž graf vede odkaz „Graf a detail“).

Věty jsou šablony, takže je v návrhu klidně přepiš po svém. Odstavce v řádku `text:` odděluje `\n\n`. Souhrn do už zveřejněného posledního vydání přepočítáš příkazem
`python3 skripty/novinky.py --souhrn`. Otevřená data ČSÚ o mzdách (MZDQ1) občas vycházejí později než tisková
zpráva: když jsou starší, návrh na to upozorní a nejnovější čtvrtletí najdeš na https://csu.gov.cz/statistika/zamestnanci-a-mzdy.

**Karty novinek:** nahoře náhledový obrázek, pod ním číslo, nadpis a tři řádky textu. Klik na kartu otevře detail
s grafem, celým textem a zdrojem (na stránce Novinky jde poslat odkaz rovnou na detail: `/novinky/#n-inflace`).
Náhled se skládá sám: ilustrace podle `ikona:` (pumpa, cenovka, kufr, továrna…) na siluetě Česka, Evropy nebo glóbu
podle `oblast:`. **Vlastní obrázek** místo ilustrace:

- pro ukazatel natrvalo (každý měsíc): soubor `public/novinky/{id}.webp` (nebo .jpg, .png), třeba
  `public/novinky/pohonne-hmoty.jpg`, ideálně 1200 × 750 px (u hlavní novinky se ořízne na široký pruh 3 : 1);
- jen pro jedno vydání: soubor do `public/novinky/` a k položce řádek `obrazek: "/novinky/nazev.jpg"`.

Úpravy v souboru vydání `src/content/novinky/…md` (v návrhu: Files changed → tři tečky → Edit file):

- **Jiná hlavní novinka:** v řádku `hlavni:` přepiš id na id jiné položky. Skript vybírá nejzajímavější položku,
  ale nikdy stejný ukazatel jako minulý měsíc.
- **Delší text k hlavní novince:** pod její `text:` přidej `pribeh: "…"` (odstavce odděl `\n\n`).
- **Obrázek k hlavní novince:** soubor dej do `public/novinky/` (JPG nebo WebP, ideálně 2100 × 700 px) a k položce
  přidej `obrazek: "/novinky/nazev.jpg"` a `obrazekPopis: "co je na obrázku"`. Bez obrázku je nahoře ilustrace.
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
