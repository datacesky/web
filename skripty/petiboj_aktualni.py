#!/usr/bin/env python3
"""Aktuální otázky do Pětiboje z vydání Novinek z dat.

Spouští se samo ve skripty/novinky.py (jednou měsíčně, .github/workflows/novinky.yml) a jde do stejného návrhu
ke schválení. Ručně: python3 skripty/petiboj_aktualni.py 2026-12

Z každé novinky vydání udělá podle šablony jednu až dvě otázky a uloží je do src/data/petiboj-aktualni/<vydání>.json.
Čísla bere jen z vydání, nic si nedomýšlí. Otázky o dění ve světě (sport, volby, kultura) automat neumí,
jdou dopsat do stejného souboru ručně ve stejném tvaru.
"""
import json
import random
import re
import sys
from datetime import date, timedelta
from pathlib import Path

KOREN = Path(__file__).resolve().parent.parent
NOVINKY = KOREN / 'src' / 'content' / 'novinky'
SLOZKA = KOREN / 'src' / 'data' / 'petiboj-aktualni'
NEJVIC = 10      # otázek v jednom vydání
PLATNOST = 62    # dní, pak otázka ze hry sama zmizí
ODKLAD = 3       # za kolik dní po vydání se začnou hrát, ať je čas je schválit

V_MESICI = ['lednu', 'únoru', 'březnu', 'dubnu', 'květnu', 'červnu', 'červenci', 'srpnu', 'září', 'říjnu', 'listopadu', 'prosinci']

MESICE_2 = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince']


def cislo(v: float, d: int = 1) -> str:
    return f'{v:,.{d}f}'.replace(',', ' ').replace('.', ',').replace('-', '−')


def kdy(obdobi: str) -> str:
    """2026-10 → v říjnu 2026, 2026-Q2 → ve 2. čtvrtletí 2026, 2026-S1 → v 1. pololetí 2026, 2025 → v roce 2025"""
    if m := re.fullmatch(r'(\d{4})-(\d\d)', obdobi):
        return f'v {V_MESICI[int(m[2]) - 1]} {m[1]}'
    if m := re.fullmatch(r'(\d{4})-Q(\d)', obdobi):
        return f'v{"" if m[2] == "1" else "e"} {m[2]}. čtvrtletí {m[1]}'
    if m := re.fullmatch(r'(\d{4})-S(\d)', obdobi):
        return f'v{"" if m[2] == "1" else "e"} {m[2]}. pololetí {m[1]}'
    if m := re.fullmatch(r'(\d{4})-W(\d+)', obdobi):  # týden: „v polovině prosince 2026“
        den = date.fromisocalendar(int(m[1]), int(m[2]), 4)
        cast = 'na začátku' if den.day <= 10 else 'v polovině' if den.day <= 20 else 'na konci'
        return f'{cast} {MESICE_2[den.month - 1]} {den.year}'
    return f'v roce {obdobi}'


def nacti(soubor: Path) -> dict:
    """Položky vydání z hlavičky .md. Každé pole je na jednom řádku a graf je JSON, stačí na to čistý Python."""
    t = soubor.read_text(encoding='utf-8')
    out = {'datum': re.search(r'^datum: (\S+)', t, re.M)[1], 'polozky': []}
    for blok in re.split(r'\n  - (?=id: ")', t.split('\npolozky:', 1)[1])[1:]:
        p = {}
        for m in re.finditer(r'^\s*(\w+): (.+)$', blok, re.M):
            try:
                p[m[1]] = json.loads(m[2])
            except ValueError:
                pass
        out['polozky'].append(p)
    return out


# ---------- šablony ----------
# země v grafu: (ikona, otázka na nejvyšší hodnotu, otázka na nejnižší); {kdy} se doplní z období
ZEME = {
    'inflace-eu': ('wallet', 'Kde {kdy} nejrychleji rostly ceny?', 'Kde {kdy} nejpomaleji rostly ceny?'),
    'nezamestnanost': ('factory', 'Kde byla {kdy} nejvyšší nezaměstnanost?', 'Kde byla {kdy} nejnižší nezaměstnanost?'),
    'elektrina-eu': ('zarovka', 'Kde měly domácnosti {kdy} nejdražší elektřinu?', 'Kde měly domácnosti {kdy} nejlevnější elektřinu?'),
    'bydleni-eu': ('house', 'Kde {kdy} za rok nejvíc zdražily byty a domy?', None),
    'dluh-eu': ('money', 'Která z těchto zemí má největší dluh vzhledem k HDP?', 'Která z těchto zemí má nejmenší dluh vzhledem k HDP?'),
    'hdp-na-obyvatele-svet': ('money', 'Která z těchto zemí je nejbohatší podle HDP na obyvatele?', None),
    'rust-hdp-svet': ('money', 'Která z těchto ekonomik rostla {kdy} nejrychleji?', None),
}


def z_grafu(p: dict, id_: str, q: str, ic: str, nejvyssi: bool, r: random.Random) -> dict | None:
    g = p['graf']
    z = sorted(g['zeme'], key=lambda x: x[2], reverse=nejvyssi)
    if len(z) < 8 or z[0][2] == z[1][2]:  # o první místo se dělí dvě země, otázka by nebyla jednoznačná
        return None
    cz = next((x for x in z if x[0] in ('CZ', 'CZE')), None)
    jine = [x for x in z[1:] if x is not cz]
    # jedna těsně za vítězem, zbytek z celého pořadí, a Česko, když samo není vítěz
    vyber = [jine[r.randrange(0, 3)]]
    zbytek = [x for x in jine if x not in vyber]
    vyber += r.sample(zbytek, 4 - len(vyber) - (1 if cz and cz is not z[0] else 0))
    if cz and cz is not z[0]:
        vyber.append(cz)
    fmt = lambda x: cislo(x[2], g['desetinna']) + (' %' if g['jednotka'] == '%' else f' {g["jednotka"]}')
    vic = f'{z[0][1]} {fmt(z[0])}' + (f', Česko {fmt(cz)}' if cz and cz is not z[0] else '')
    if g.get('reference'):
        vic += f', {g["reference"]["popis"]} {fmt([0, 0, g["reference"]["hodnota"]])}'
    return {'id': id_, 'ic': ic, 'q': q.format(kdy=kdy(p['obdobi'])), 'ok': z[0][1], 'sp': [x[1] for x in vyber], 'vic': vic + '.'}


def ciselna(v: float, krok: float, fmt, r: random.Random, nejmin: float = 0) -> tuple[str, list[str]]:
    """Správné číslo a čtyři jiná ve stejných rozestupech, správné je na náhodném místě v pořadí"""
    pod = r.choice([i for i in range(5) if v - i * krok > nejmin])
    m = [fmt(v + (i - pod) * krok) for i in range(5)]
    return m[pod], m[:pod] + m[pod + 1:]


def posledni(p: dict, rada: int = 0) -> tuple[float, float | None]:
    """Poslední hodnota grafu a hodnota před rokem, když tam je"""
    b = p['graf']['rady'][rada]['body'] if p['graf']['typ'] == 'cara' else p['graf']['body']
    k = b[-1][0]
    loni = str(int(k[:4]) - 1) + k[4:]
    return b[-1][1], next((v for o, v in b if o == loni), None)


def otazky_polozky(p: dict, r: random.Random) -> list[dict]:
    i, k = p['id'], kdy(p['obdobi'])
    if i in ZEME and p['graf']['typ'] == 'zeme':
        ic, nej, nejm = ZEME[i]
        return [x for x in (z_grafu(p, i + '-nej', nej, ic, True, r), nejm and z_grafu(p, i + '-nejm', nejm, ic, False, r)) if x]
    procenta = lambda v: cislo(v, 1) + ' %'
    q = None
    if i == 'inflace':
        v, _ = posledni(p)
        ok, sp = ciselna(v, max(1.0, round(v * 0.45, 1)), procenta, r)
        q = {'ic': 'wallet', 'q': f'O kolik byly ceny v Česku {k} vyšší než před rokem?', 'vic': f'Co před rokem stálo 1 000 Kč, stálo teď v průměru {cislo(1000 + v * 10, 0)} Kč.'}
        if v <= 0:
            q = None
    elif i == 'pohonne-hmoty':
        v, loni = posledni(p)
        ok, sp = ciselna(round(v), 6, lambda x: f'{cislo(x, 0)} Kč', r, 15)
        q = {'ic': 'car', 'q': f'Kolik stál {k} v průměru litr nafty?', 'vic': f'Přesně {cislo(v, 2)} Kč' + (f', před rokem {cislo(loni, 2)} Kč.' if loni else '.')}
    elif i == 'turiste':
        v, loni = posledni(p)
        ok, sp = ciselna(round(v / 1e6, 1), max(0.5, round(v / 1e6 * 0.4, 1)), lambda x: f'{cislo(x, 1)} mil.', r)
        cizi = re.search(r'Z ciziny přijelo .*?\((\d+) %\)', p.get('text', ''))
        q = {'ic': 'suitcase', 'q': f'Kolik hostů se {k} ubytovalo v Česku?', 'vic': f'Z ciziny jich přijelo {cizi[1]} %.' if cizi else f'Přesně {cislo(v, 0)}.'}
    elif i == 'mzdy':
        v, loni = posledni(p)
        ok, sp = ciselna(round(v / 1000) * 1000, 7000, lambda x: f'asi {cislo(x, 0)} Kč', r, 20000)
        q = {'ic': 'wallet', 'q': f'Jaká byla {k} v Česku průměrná hrubá mzda?', 'vic': f'Přesně {cislo(v, 0)} Kč' + (f', před rokem {cislo(loni, 0)} Kč.' if loni else '.')}
    elif i == 'narozeni':
        v, _ = posledni(p)
        obd = re.search(r', (.+)$', p['nadpis'])
        ok, sp = ciselna(round(v / 1000) * 1000, max(6000, round(v * 0.25 / 1000) * 1000), lambda x: f'asi {cislo(x, 0)}', r)
        q = {'ic': 'stroller', 'q': f'Kolik dětí se narodilo v Česku? ({obd[1]})' if obd else 'Kolik dětí se narodilo v Česku?', 'vic': f'Přesně {cislo(v, 0)}.'}
    elif i in ('maloobchod', 'prumysl', 'hdp'):
        v, _ = posledni(p)
        slova = {'maloobchod': ('obchod', f'O kolik víc než před rokem utržily české obchody {k}?', 'Po odečtení zdražení, bez prodeje aut.'),
                 'prumysl': ('factory', f'O kolik víc než před rokem vyrobil český průmysl {k}?', 'Očištěno o počet pracovních dní.'),
                 'hdp': ('money', f'O kolik byla česká ekonomika {k} větší než před rokem?', 'Po odečtení zdražení.')}[i]
        if v > 0.3:  # „o kolik víc“ se dá ptát jen na růst
            ok, sp = ciselna(v, max(1.0, round(v * 0.45, 1)), lambda x: 'o ' + procenta(x), r)
            q = {'ic': slova[0], 'q': slova[1], 'vic': slova[2]}
    return [{'id': i, 'ic': q['ic'], 'q': q['q'], 'ok': ok, 'sp': sp, 'vic': q['vic']}] if q else []


def priprav(vydani: str) -> list[dict]:
    """Uloží otázky pro vydání a vrátí je (pro popis návrhu). Nic neuloží, když z vydání žádná nevyjde."""
    v = nacti(NOVINKY / f'{vydani}.md')
    r = random.Random('petiboj-' + vydani)
    po_polozkach = []
    for p in v['polozky']:
        try:
            o = otazky_polozky(p, r)
        except Exception as ex:  # jedna nečekaná položka nesmí shodit celý měsíční návrh
            print(f'  Pětiboj, {p.get("id")}: CHYBA {ex}', file=sys.stderr)
            continue
        for x in o:
            x.update(src=p['zdroj'], url=p['url'])
        po_polozkach.append(o)
    # nejdřív od každé novinky jedna, pak druhé
    otazky = ([o[0] for o in po_polozkach if o] + [o[1] for o in po_polozkach if len(o) > 1])[:NEJVIC]
    otazky = [o for o in otazky if len({o['ok'], *o['sp']}) == 5]
    if not otazky:
        return []
    od = date.fromisoformat(v['datum']) + timedelta(days=ODKLAD)
    uloz(vydani, od.isoformat(), (od + timedelta(days=PLATNOST)).isoformat(), otazky)
    return otazky


def uloz(vydani: str, od: str, do: str, otazky: list[dict]) -> None:
    SLOZKA.mkdir(parents=True, exist_ok=True)
    radky = ',\n'.join('    ' + json.dumps(o, ensure_ascii=False) for o in otazky)
    (SLOZKA / f'{vydani}.json').write_text(
        f'{{\n  "vydani": "{vydani}",\n  "od": "{od}",\n  "do": "{do}",\n  "otazky": [\n{radky}\n  ]\n}}\n', encoding='utf-8')


def popis(vydani: str, otazky: list[dict]) -> list[str]:
    """Část popisu návrhu (pull request)"""
    out = ['### Pětiboj: aktuální otázky', '',
           f'Ve hře se objeví od {ODKLAD}. dne po vydání, vždycky jednou za dva dny, a po dvou měsících samy zmizí. '
           f'Otázku vyřadíš smazáním jejího řádku v `src/data/petiboj-aktualni/{vydani}.json`, stejně tak jde přidat vlastní (třeba o dění ve světě). '
           'Když v novinkách opravíš číslo, oprav ho i tady. Když návrh schválíš až po začátku hraní, otázky z dní, které už utekly, se přeskočí.', '']
    for i, o in enumerate(otazky, 1):
        out.append(f'{i}. {o["q"]} **{o["ok"]}** · {" · ".join(o["sp"])}  \n   _{o["vic"]}_ [{o["src"]}]({o["url"]})')
    return out + ['']


if __name__ == '__main__':
    if len(sys.argv) != 2 or not (NOVINKY / f'{sys.argv[1]}.md').exists():
        raise SystemExit('Použití: python3 skripty/petiboj_aktualni.py <vydání>, třeba 2026-12')
    for n, o in enumerate(priprav(sys.argv[1]), 1):
        print(f'{n}. {o["q"]}\n   {o["ok"]} | {" | ".join(o["sp"])}\n   {o["vic"]}')
