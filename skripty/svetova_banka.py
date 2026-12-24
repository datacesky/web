# Obnoví v src/data/svet.json vrstvy ze Světové banky: počet obyvatel, HDP na obyvatele a naději dožití.
# Světová banka čísla opravuje v červenci a v prosinci. Spustit:  python3 skripty/svetova_banka.py
# Bere poslední rok, který má aspoň 150 států; zemi, která ho nemá, nechá poslední starší údaj i s jeho rokem.
# Pořadí států počítá až src/lib/svet.ts (závislá území a země se starším údajem v něm místo nemají).
import json
import urllib.request
from datetime import date
from pathlib import Path

CIL = Path(__file__).resolve().parent.parent / 'src/data/svet.json'
VRSTVY = {'pop': ('SP.POP.TOTL', 0), 'hdp': ('NY.GDP.PCAP.PP.CD', 0), 'doziti': ('SP.DYN.LE00.IN', 1)}

svet = json.loads(CIL.read_text(encoding='utf-8'))
for vrstva, (ukazatel, desetinna) in VRSTVY.items():
    url = f'https://api.worldbank.org/v2/country/all/indicator/{ukazatel}?format=json&per_page=20000&date=2010:{date.today().year}'
    with urllib.request.urlopen(url, timeout=120) as r:
        meta, radky = json.load(r)
    data = [(x['countryiso3code'], int(x['date']), x['value']) for x in radky if x['value'] is not None and x['countryiso3code'] in svet['zeme']]
    rok = max(y for y in {d[1] for d in data} if sum(d[1] == y for d in data) >= 150)
    zmeny, stare = 0, svet['vrstvy'][vrstva]
    for a3 in list(stare):
        moje = [(y, v) for k, y, v in data if k == a3 and y <= rok]
        if not moje:
            continue  # země mimo Světovou banku (Tchaj-wan) má číslo odjinud
        y, v = max(moje)
        nove = [round(v, desetinna) if desetinna else round(v), y]
        zmeny += nove != stare[a3]
        stare[a3] = nove
    svet['meta'].setdefault('roky', {})[vrstva] = rok
    print(f'{vrstva}: rok {rok}, aktualizace {meta["lastupdated"]}, změněno {zmeny} zemí, Česko {stare["CZE"]}')
    if vrstva == 'pop':
        svet['meta']['pop'] = {'rok': rok, 'aktualizace': meta['lastupdated'], 'svet': round(next(x['value'] for x in radky if x['countryiso3code'] == 'WLD' and x['date'] == str(rok)))}
# Stránka HDP na obyvatele: průměr světa a EU, Česko a Německo v roce 2000 a HDP Česka v korunách
def cisla(ukazatel, zeme, roky):
    with urllib.request.urlopen(f'https://api.worldbank.org/v2/country/{zeme}/indicator/{ukazatel}?format=json&per_page=1000&date={roky}', timeout=120) as r:
        return {(x['countryiso3code'], int(x['date'])): x['value'] for x in json.load(r)[1] if x['value'] is not None}


rok = svet['meta']['roky']['hdp']
d = cisla('NY.GDP.PCAP.PP.CD', 'WLD;EUU;CZE;DEU', f'2000:{rok}')
kc = cisla('NY.GDP.PCAP.CN', 'CZE', str(rok))
svet['meta']['hdp'] = {'svet': round(d['WLD', rok]), 'eu': round(d['EUU', rok]), 'cesko2000': round(d['CZE', 2000]), 'nemecko2000': round(d['DEU', 2000]), 'ceskoKc': round(kc['CZE', rok])}
print('HDP navíc:', svet['meta']['hdp'])
svet['meta']['wbAktualizace'] = meta['lastupdated']
CIL.write_text(json.dumps(svet, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
