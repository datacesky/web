#!/usr/bin/env bash
# Kontrola vzhledu podle DESIGN.md: spočítá vzorce, které web prozrazují jako šablonu od AI.
# Spusť z kořene repa:  bash skripty/kontrola-designu.sh
# Čísla nesmí růst (výchozí stav a cíle jsou v DESIGN.md). Skript nic nemění a vždy skončí bez chyby.
# Funguje na Linuxu i na macOS (jen grep -E, sed, awk, sort).

cd "$(dirname "$0")/.." || exit 0
SRC=src

# grafika ze sítí (obálky dílů) a dílny mimo web se nepočítají
VYNECHAT='SerieObalka\.astro|/ladeni(/|\.astro)'

soubory() { grep -rlE "$1" "$SRC" 2>/dev/null | grep -vE "$VYNECHAT"; }
pocet() { # pocet <vzor> [vynechat]: kolikrát se vzor v src vyskytuje
  local vzor="$1" navic="${2:-^$}"
  soubory "$vzor" | while read -r f; do grep -oE "$vzor" "$f" | sed "s|^|$f:|"; done | grep -vE "$navic" | wc -l | tr -d ' '
}

radek() { # radek <popis> <teď> <cíl> <splněno 1, nesplněno 0, jen hlídat nic>
  local stav="·"; [ "$4" = "1" ] && stav="✓"; [ "$4" = "0" ] && stav="✗"
  printf '  %s %5s  %s (cíl: %s)\n' "$stav" "$2" "$1" "$3"
}
je() { if [ "$1" -le "$2" ]; then echo 1; else echo 0; fi; }

# --- verzálky (dovolené: titulek úvodu, popisky v mapách)
VERZALKY=$(pocet 'uppercase')
# --- prostrkání
PROSTRKANI=$(pocet 'letter-spacing')
# --- velikosti písma: hodnoty mimo tokeny --t-1 až --t-7 a --t-graf
VELIKOSTI_VSE=$(soubory 'font-size' | xargs grep -hoE 'font-size:[[:space:]]*[^;"}]+' | sed -E 's/font-size:[[:space:]]*//; s/[[:space:]]*!important//; s/[[:space:]]+$//')
# výjimky, které se nepočítají: písmo podle výšky hry (cq…), popisky map podle měřítka (calc(… * var(--s))), kořen html (%), relativní em
VELIKOSTI_MIMO=$(printf '%s\n' "$VELIKOSTI_VSE" | grep -vE '^var\(--t-([1-7]|graf)\)$|^$|cq|\* var\(--|%$|[0-9]em$|^0$|\$\{')
VELIKOSTI=$(printf '%s\n' "$VELIKOSTI_MIMO" | grep -vE '^$' | sort -u | wc -l | tr -d ' ')
TOKENY=$(printf '%s\n' "$VELIKOSTI_VSE" | grep -oE '^var\(--t-[1-7]\)$' | sort -u | wc -l | tr -d ' ')
# --- písmo pod 12 px: rem × 16 < 12 nebo px < 12 (mimo SVG popisky v grafech: selektory s „text“)
MALE=$(soubory 'font-size' | xargs grep -hE 'font-size' | grep -vE '(^|[[:space:],>(])text[[:space:]]*[{)]|text\)' \
  | grep -oE 'font-size:[[:space:]]*(clamp\()?[0-9.]+(rem|px)' | sed -E 's/font-size:[[:space:]]*(clamp\()?//' \
  | awk '/rem$/ { v=$0; sub(/rem/,"",v); if (v*16 < 12) n++ } /px$/ { v=$0; sub(/px/,"",v); if (v < 12) n++ } END { print n+0 }')
# --- zaoblení: hodnoty mimo --r-1, --r-2, --r-3 a 0
ZAOBLENI=$(soubory 'border-radius' | xargs grep -hoE 'border-radius:[[:space:]]*[^;"}]+' | sed -E 's/border-radius:[[:space:]]*//; s/[[:space:]]*!important//' \
  | tr ' /' '\n\n' | grep -vE '^var\(--r-[123]\)$|^0$|^$|^inherit$' | sort -u | wc -l | tr -d ' ')
# --- bílá plocha, stíny
PAPIR=$(pocet 'var\(--paper\)')
STINY=$(pocet 'box-shadow')
# --- záře: radial-gradient mimo masky, 3D mapu Česka a grafiku ze sítí
ZARE=$(soubory 'radial-gradient' | grep -v 'Cesko3D' | xargs grep -hE 'radial-gradient' 2>/dev/null | grep -vE 'mask' | grep -oE 'radial-gradient' | wc -l | tr -d ' ')
# --- sklo: backdrop-filter (bez -webkit- dvojníků a bez „none“)
# (dovolené jen u lišt a ovládání plovoucích nad mapou: global.css .zoom-ovladani, Historie, mapa supermarketů, slepá mapa ve Vlajkách)
SKLO=$(soubory 'backdrop-filter' | xargs grep -hoE '(^|[^-])backdrop-filter:[[:space:]]*[^;]+' | grep -vE 'none' | wc -l | tr -d ' ')
SKLO_MIMO=$(soubory 'backdrop-filter' | grep -vE 'historie\.astro|SupermarketyMapa|vlajky-sveta' | xargs grep -hE '(^|[^-])backdrop-filter:' 2>/dev/null | grep -vE 'none|zoom-ovladani|^[[:space:]]*background: var\(--sklo\); backdrop' | wc -l | tr -d ' ')
# --- pulzující animace: keyframes, které pulzují, blikají, dýchají nebo poskakují (mimo mapu supermarketů a hry)
PULZ=$(soubory '@keyframes' | grep -vE 'SupermarketyMapa|/hry/|hry\.css|spojky\.css' | xargs grep -hoE '@keyframes[[:space:]]+[a-z0-9-]*(pul[sz]|zive|dych|blik|dolu)[a-z0-9-]*' | wc -l | tr -d ' ')
# --- šipky v textu
SIPKY=$(pocet '→')

echo "Kontrola vzhledu (DESIGN.md), $(date +%-d.\ %-m.\ %Y)"
echo
radek 'verzálky (text-transform: uppercase)' "$VERZALKY" 'do 5' "$(je "$VERZALKY" 5)"
radek 'prostrkání (letter-spacing)' "$PROSTRKANI" 'do 20' "$(je "$PROSTRKANI" 20)"
radek "velikosti písma mimo 7 tokenů (použitých tokenů: $TOKENY; hry podle výšky a popisky map se nepočítají)" "$VELIKOSTI" 'jen popisky v grafech' ''
radek 'písmo pod 12 px (mimo popisky v SVG grafech)' "$MALE" '0' "$(je "$MALE" 0)"
radek 'zaoblení mimo 3 tokeny (hodnoty)' "$ZAOBLENI" '0' "$(je "$ZAOBLENI" 0)"
radek 'bílá plocha var(--paper)' "$PAPIR" 'jen klikací karty' ''
radek 'box-shadow' "$STINY" 'jen plovoucí prvky' ''
radek 'záře (radial-gradient mimo mapy)' "$ZARE" '0' "$(je "$ZARE" 0)"
radek "sklo mimo lišty nad mapou (backdrop-filter celkem: $SKLO)" "$SKLO_MIMO" '0' "$(je "$SKLO_MIMO" 0)"
radek 'pulzující animace' "$PULZ" '0' "$(je "$PULZ" 0)"
radek 'šipky „→“ v textu' "$SIPKY" 'do 15' "$(je "$SIPKY" 15)"
echo
echo "✓ splněno, ✗ ještě ne, · hlídá se jen, aby číslo nerostlo. Čísla nesmí růst proti tabulce v DESIGN.md."
echo "Podrobný výpis: bash skripty/kontrola-designu.sh -v"
if [ "${1:-}" = "-v" ]; then
  echo; echo "Velikosti písma mimo tokeny:"; printf '%s\n' "$VELIKOSTI_MIMO" | grep -vE '^$' | sort | uniq -c | sort -rn
  echo; echo "Zaoblení mimo tokeny:"; soubory 'border-radius' | xargs grep -nE 'border-radius:[[:space:]]*[^;"}]*[0-9](px|%|rem)' | grep -vE 'var\(--r-[123]\)[;" }]*$' | cut -c1-140
  echo; echo "Verzálky:"; soubory 'uppercase' | xargs grep -n 'uppercase' | cut -c1-140
fi
exit 0
