# Vzhled datacesky.cz

Pravidla vzhledu webu. **Před každou vizuální změnou si je přečti** (platí pro lidi i pro každý chat s Claudem).
Cíl: web má působit jako @data.cesky, ne jako šablona od AI. Krémová, tmavě modrá a oranžová zůstávají,
pryč jsou štítky nad nadpisy, záře, sklo, karty kolem všeho a písmo všude stejné.

Tokeny jsou nahoře v `src/styles/global.css` (blok „Tokeny vzhledu“). Jiné hodnoty nepoužívej.
Před pushem spusť `skripty/kontrola-designu.sh`: čísla nesmí růst (výchozí stav je dole v tomto souboru).

## Písmo

- **Montserrat** (`var(--f-titulky)`) jen na titulky (h1, h2) a velká čísla, řezy 800 a 900. Tenký řez 300 pryč.
  Velké číslo dostane třídu `cislo-velke`, nebo v CSS `font-family: var(--f-titulky)`.
- **Archivo** (`var(--f-text)`, balíček `@fontsource-variable/archivo`) na text, popisky, tabulky, čísla v tabulkách a ovládání.
  Je to výchozí písmo `body`, takže ho není potřeba psát.
- **7 velikostí** jako tokeny, jiné velikosti nepoužívat:

  | Token | Velikost | Na co |
  | :-- | :-- | :-- |
  | `--t-1` | 40–68 px | h1, titulek stránky |
  | `--t-2` | 30–43 px | h2, nadpis sekce, velké číslo |
  | `--t-3` | 22–28 px | menší nadpis, číslo v kartě |
  | `--t-4` | 18 / 17 px | perex, nadpis karty (h3) |
  | `--t-5` | 16 / 15 px | běžný text, tlačítka |
  | `--t-6` | 14 px | popisky, ovládání |
  | `--t-7` | 13 px | zdroj, datum, drobné poznámky |

  Nejmenší text 13 px (`--t-7`). Jen popisky os a hodnot v grafech a mapách smí mít 12 px (`--t-graf`).
  Výjimky: grafika ze sítí (`SerieObalka.astro`), popisky v SVG grafech a mapách a ve hrách písmo, které se řídí
  výškou hry (`cqh`), a popisky na kostce ve Vlajkách světa.
- Čísla v tabulkách a žebříčcích: `font-variant-numeric: tabular-nums` (v `global.css` už platí pro třídy `__cislo`, `__hodnota`, `__misto`, `td`…).
- **Verzálky jen v hlavním titulku úvodu** (shoda s titulními slidy na IG). Nikde jinde `text-transform: uppercase`.
- **Žádné prostrkávání** (`letter-spacing`) na textu. Jediné stažení písma je u h1, h2 a loga v `global.css`.
- Řádek textu nejvýš 65–70 znaků (`max-width: 65ch`).
- V nadpisu se nezvýrazňuje jedno slovo jiným řezem ani barvou. Oranžově smí být jen číslo.

## Barva

- **Oranžová** (`--orange`, na textu `--orange-text`) = hlavní akce (jedna na obrazovku) a jedno klíčové číslo.
  Ne na tečky, proužky, podtržení ani jiné dekorace.
- Text tmavě modrý (`--navy`), druhotný text `--muted`. Šedý text na barevném podkladu ne.
- Datová paleta jen v grafech a mapách.
- Žádné záře za objekty (`radial-gradient`) a žádné sklo (`backdrop-filter`).
  Výjimka pro sklo: lišta a ovládání plovoucí nad mapou (`.zoom-ovladani`, mapa supermarketů, Historie).

## Plochy a tvary

- Obsah leží přímo na krémové. **Kartu (bílou plochu) má jen to, co je celé klikací** (hra, video, novinka, řádek archivu).
  Co nejde prokliknout, nesmí vypadat jako karta ani tlačítko. Třídy `.karta` a `.plocha-grafu` už plochu nemají.
- **Stín jen pro to, co plave nad obsahem**: rozjeté menu, dialog, našeptávač, ovládání mapy, lišta. Token `--stin-plovouci`.
  Staré proměnné `--stin`, `--stin-maly` a `--stin-mekky` jsou průhledné.
- **Zaoblení jen 3 hodnoty**: `--r-1` 8 px (malé prvky), `--r-2` 16 px (karty, obrázky), `--r-3` 999 px (jen pilulky, přepínače, tlačítka a kolečka).
  Vlajky bez zaoblení, jen s jemným obrysem.
- Žádné barevné proužky po straně ani nahoře.

## Rozvržení

- Hierarchie velikostí písma a mezerami, ne rámečky a čarami.
- Mezery jen ze škály 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96 px (`--m-1` až `--m-9`). Mezi sekcemi na počítači aspoň 96 px.
- Zarovnání doleva (výjimka: hry a jedno velké číslo).
- Jedna hlavní akce na sekci, sekce končí jedním odkazem.

## Text

- **Žádné štítky nad nadpisy.** Datum, díl a zdroj patří pod nadpis menším písmem.
  (Starý štítek `.nadhlavi` je zatím tichý šedý text; ze stránek mizí postupně, viz plán níže.)
- Nadpis = zjištění, ideálně s číslem („Nafta je o 23 % dražší než loni“). Ne obecný popisek („Mapa Česka“).
- Podtitulek jen tehdy, když řekne něco, co nadpis neřekl. Návod patří do ovládání.
- Šipka „→“ jen u odkazu, který vede na jinou stránku.
- Zdroj vždy stejně: „Zdroj: ČSÚ, 2026“. Výjimka: na stránce Novinky jsou všechny zdroje čísel, fotek a zpráv pohromadě dole
  (`NovinkyZdroje.astro`), ne pod každým obrázkem a grafem.

## Pohyb

- Žádné pulzující, blikající ani „dýchající“ prvky. Nekonečné animace jen u glóbu, ve hrách a u kolečka načítání.
- Přechody 150–300 ms, `ease-out` (`--ease-out`), bez přestřelu. Odskok (bounce) jen ve hrách při získání bodů.
- Vždy respektovat `prefers-reduced-motion`.

## Před každým pushem

- Projít změnu na šířce 360 px a ovládání klávesnicí (focus musí být vidět).
- Spustit `skripty/kontrola-designu.sh`. Čísla nesmí růst.

## Příklady před → po

| Teď | Nově |
| :-- | :-- |
| „● ZAJÍMAVOSTI Z ČESKA“ + šipky + text | jen text zajímavosti, pod ním zdroj |
| „● Česko vs. svět, díl 15“ / „Kterou zemi chceš příště?“ | „Kterou zemi chceš v 15. dílu?“ |
| „03 ŽEBŘÍČKY“ / „Kde je Česko ve světě“ / „Vyber žebříček a glóbus se přebarví.“ | „Česko je 20. nejšťastnější zemí ze 147“ (mění se podle vybraného žebříčku), bez podtitulku |
| „Mapa Česka“ / „Porovnej kraje“ | „Porovnej kraje“ |
| „Videa“ / „Nový graf každý týden“ / „Animované grafy a mapy vycházejí nejdřív na sítích.“ | „Nový graf každý týden na Instagramu a TikToku“ |
| „— HRY“ / „Zahraj si“ | „Hry“ |
| „Celý souhrn s grafy →“ + „Všechny novinky →“ | „Všechny novinky“ |
| „ČESKO“ (900) / „V MAPÁCH, GRAFECH“ (300) / „A ČÍSLECH“ (oranžová) | celý titulek jedním řezem a jednou barvou |

## Co necháváme

Krémové pozadí s vrstevnicemi (shoda s Instagramem), nadpisy, které říkají zjištění, zdroj u každého čísla,
glóbus, mapy, lva Václava, vlastní 3D ikony, tmavě modrou a oranžovou.

## Stav a plán

Postup je v projektu na claude.ai v `claude/web-vzhled.md`:
Fáze 0 (tato pravidla, kontrolní skript) a Fáze 1 (tokeny v `global.css`, písmo, průchod komponent) jsou hotové.
Fáze 2: úvod a Hry (hero nejvýš 3 bloky, pryč čísla kapitol 01–04 a jejich navigace, nadpisy na zjištění).
Fáze 3: ostatní stránky průběžně (Žebříčky, Historie, Novinky, Svět, Mapa: bílé panely u neklikacích prvků, štítky nad nadpisy).

Výchozí stav pro kontrolu (počítá `skripty/kontrola-designu.sh`; čísla se mírně liší od ručního auditu, protože skript
nepočítá grafiku ze sítí, dílny `/ladeni/` a dovolené výjimky):

| Co se počítá | před Fází 1 (`b1998f8`) | po Fázi 1 | Cíl |
| :-- | --: | --: | :-- |
| verzálky `text-transform: uppercase` | 54 | 3 | do 5 |
| prostrkání `letter-spacing` | 166 | 6 | do 20 |
| velikosti písma mimo 7 tokenů | 137 | 15 | jen popisky v grafech |
| písmo pod 12 px (mimo SVG popisky) | 188 | 9 | 0 |
| zaoblení mimo 3 tokeny | 43 | 0 | 0 |
| bílá plocha `var(--paper)` | 177 | 166 | jen klikací karty |
| `box-shadow` | 346 | 326 | jen plovoucí prvky |
| záře `radial-gradient` (mimo mapy) | 18 | 0 | 0 |
| sklo `backdrop-filter` mimo lišty nad mapou | 8 | 0 | 0 |
| pulzující animace | 5 | 0 | 0 |
| šipky „→“ v textu | 60 | 60 | do 15 |

Co zbývá (Fáze 2 a 3): bílé panely u neklikacích prvků na stránkách Svět, Mapa, Žebříčky, Historie a Hlasování,
stíny u nich, štítky nad nadpisy, šipky u odkazů, čísla kapitol na úvodu a popisky menší než 12 px v grafech
(`MiniGraf`, `VyvojZeme`, `Zebricek3D`).
