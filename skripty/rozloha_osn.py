# Rozloha zemí v src/data/svet.json (vrstva area) z Demografické ročenky OSN, tabulka 3.
# Světová banka (AG.SRF.TOTL.K2) od roku 2023 počítá některým zemím i moře (Kanada 15,6 mil. km², Chorvatsko 88 tisíc),
# proto se nepoužívá. Čísla jsou v skripty/rozloha-osn-2025.txt (kód země;km²), při nové ročence stačí soubor vyměnit.
import json
from pathlib import Path

WEB = Path(__file__).resolve().parent.parent
ROK = 2025
r = {}
for l in open(WEB / 'skripty/rozloha-osn-2025.txt', encoding='utf8'):
    if l.strip() and l[0] != '#':
        k, v = l.split('#')[0].split(';'); r[k] = float(v) if '.' in v else int(v)
p = WEB / 'src/data/svet.json'
d = json.load(open(p, encoding='utf8'))
stare = d['vrstvy']['area']
d['vrstvy']['area'] = {k: [r[k], ROK] for k in d['zeme'] if k in r and (k in d['vrstvy']['pop'] or k == 'TWN')}  # stejné země jako u obyvatel
for k in stare:
    assert k in d['vrstvy']['area'] or k not in d['vrstvy']['pop'], k
# Tchaj-wan ve Světové bance není: ministerstvo vnitra Tchaj-wanu, konec roku 2025 (ris.gov.tw)
d['vrstvy']['pop']['TWN'] = [23299132, 2025]
json.dump(d, open(p, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
