"""Atlas pro Historické okénko (/historie/): území českého státu v čase, stejně podrobně jako ve videu
„České dějiny na mapě“. Skládá se z malých dílů („atomů“), každý se kreslí jednou; jednotlivé stavy
území (src/data/historie-cas.ts) jen říkají, které díly a jak obarvit.

Zdroje (všechny volně použitelné i komerčně, s uvedením zdroje):
- obce, okresy a kraje ČR: siwekm/czech-geojson (ČÚZK / RÚIAN),
- powiaty a vojvodství Polska: ppatrzyk/polska-geojson (GUGiK, MIT),
- rakouské okresy: ginseng666/GeoJSON-TopoJSON-Austria (Statistik Austria, CC BY 4.0),
- země, kraje, župy a slovinské obce: Natural Earth (public domain),
- Sudety 1938: historical-basemaps (André Ourednik, GPL-3.0 data), vyhlazené.
Lužice, Altmark, Nové Čechy a jádro Velké Moravy jsou přibližnou linií (německé okresy nejsou volně k dispozici).

Spuštění (data stáhne do složky v argumentu):
    python3 skripty/historie_atlas.py /tmp/historie-data
"""
import json, math, os, subprocess, sys
from shapely.geometry import shape, box, Polygon, MultiPolygon, Point
from shapely.ops import unary_union, transform, polylabel

DATA = sys.argv[1] if len(sys.argv) > 1 else '/tmp/historie-data'
VYSTUP = os.path.join(os.path.dirname(__file__), '..', 'src', 'data', 'historie-atlas.json')
os.makedirs(DATA, exist_ok=True)
GH = 'https://raw.githubusercontent.com'
ZDROJE = {
    'cz_obce.json': f'{GH}/siwekm/czech-geojson/master/obce.json',
    'cz_kraje.json': f'{GH}/siwekm/czech-geojson/master/kraje.json',
    'pl_powiaty.json': f'{GH}/ppatrzyk/polska-geojson/master/powiaty/powiaty-medium.geojson',
    'pl_woj.json': f'{GH}/ppatrzyk/polska-geojson/master/wojewodztwa/wojewodztwa-medium.geojson',
    'at_bezirke.json': f'{GH}/ginseng666/GeoJSON-TopoJSON-Austria/master/2021/simplified-99.9/bezirke_999_geo.json',
    'ne_admin1.json': f'{GH}/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson',
    'ne_c50.json': f'{GH}/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson',
    'ne_c10.json': f'{GH}/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson',
    'ne_lakes.json': f'{GH}/nvkelso/natural-earth-vector/master/geojson/ne_10m_lakes.geojson',
    'hb_1938.json': f'{GH}/aourednik/historical-basemaps/master/geojson/world_1938.geojson',
}
for soubor, url in ZDROJE.items():
    cesta = os.path.join(DATA, soubor)
    if not os.path.exists(cesta):
        subprocess.run(['curl', '-sSL', '-o', cesta, url], check=True)


def nacti(soubor):
    return json.load(open(os.path.join(DATA, soubor)))['features']


def g(f):
    return shape(f['geometry']).buffer(0)


U = lambda xs: unary_union([x for x in xs if x is not None and not x.is_empty]).buffer(0)


def cist(geom, e=0.0015, min_dira=0.0004, min_cast=0.0002):
    # zavře škvíry mezi zjednodušenými obcemi, zahodí drobné díry a ostrůvky
    geom = geom.buffer(e).buffer(-e)
    polys = [geom] if isinstance(geom, Polygon) else list(getattr(geom, 'geoms', []))
    out = []
    for p in polys:
        if not isinstance(p, Polygon) or p.area < min_cast:
            continue
        out.append(Polygon(p.exterior, [i for i in p.interiors if Polygon(i).area > min_dira]))
    return unary_union(out).buffer(0) if out else geom

# ---------------------------------------------------------------- Česko po obcích
obce = nacti('cz_obce.json')
# obce zjednodušené na ~50 m (víc mapa v tomto měřítku nepotřebuje, sjednocení je pak rychlé)
OB = [(f['name'], f['id'][:6], shape(f['geometry']).simplify(0.0005, preserve_topology=True).buffer(0)) for f in obce]
del obce
def obce_kde(fn):
    return cist(U([geom for n, o, geom in OB if fn(n, o, geom.representative_point())]))
def obce_jmena(okres_prefix, jmena):
    jm = set(jmena)
    nalez = [(n, geom) for n, o, geom in OB if o.startswith(okres_prefix) and n in jm]
    chybi = jm - {n for n, _ in nalez}
    if chybi:
        print('  ! nenalezené obce', okres_prefix, sorted(chybi))
    return cist(U([geom for _, geom in nalez]))

cesko = cist(U([geom for _, _, geom in OB]), 0.002)

MORAVA_OKRESY = {'CZ0632', 'CZ0634', 'CZ0635', 'CZ0641', 'CZ0642', 'CZ0643', 'CZ0644', 'CZ0645', 'CZ0646', 'CZ0647',
                 'CZ0721', 'CZ0722', 'CZ0723', 'CZ0724', 'CZ0712', 'CZ0713', 'CZ0714', 'CZ0715', 'CZ0804'}

# Hranice Čech a Moravy nejde přesně po dnešních okresech: Polensko (okres Jihlava) a Polička s Litomyšlí
# (okres Svitavy) patří k Čechám, Dačicko a Slavonicko (okres Jindřichův Hradec) k Moravě.
def je_morava(n, o, p):
    if o == 'CZ0632' and (p.y > 49.445 or (p.x < 15.47 and p.y < 49.36)):
        return False  # Polensko, Batelovsko
    if o == 'CZ0635' and p.x < 15.83 and p.y > 49.6:
        return False  # Přibyslavsko, Krucemburk
    if o == 'CZ0533':
        return p.x > 16.40  # Svitavy, Moravská Třebová, Jevíčko
    if o == 'CZ0313' and p.x > 15.27 and p.y < 49.25:
        return True  # Dačice, Slavonice
    return o in MORAVA_OKRESY

HLUCINSKO = ['Hlučín', 'Bělá', 'Bohuslavice', 'Bolatice', 'Darkovice', 'Děhylov', 'Dobroslavice', 'Dolní Benešov', 'Hať',
             'Hněvošice', 'Chlebičov', 'Chuchelná', 'Kobeřice', 'Kozmice', 'Kravaře', 'Ludgeřovice', 'Markvartovice',
             'Oldřišov', 'Píšť', 'Rohov', 'Strahovice', 'Sudice', 'Šilheřovice', 'Štěpánkovice', 'Třebom',
             'Velké Hoštice', 'Vřesina', 'Závada']
hlucinsko = U([obce_jmena('CZ0805', HLUCINSKO), obce_jmena('CZ0806', ['Vřesina', 'Dobroslavice', 'Děhylov', 'Markvartovice', 'Ludgeřovice', 'Šilheřovice', 'Hať'])])
valticko = obce_jmena('CZ0644', ['Valtice', 'Hlohovec'])
vitorazsko = obce_jmena('CZ0313', ['České Velenice', 'Dvory nad Lužnicí', 'Nová Ves nad Lužnicí', 'Rapšach', 'Halámky'])
assko = obce_jmena('CZ0411', ['Aš', 'Hranice', 'Krásná', 'Podhradí'])
chebsko = obce_kde(lambda n, o, p: o == 'CZ0411' and p.x < 12.55).difference(assko)
jesenicko = obce_kde(lambda n, o, p: o == 'CZ0711')
# Těšínsko: okres Karviná a východ okresu Frýdek-Místek za Ostravicí
tesinsko_cz = U([obce_kde(lambda n, o, p: o == 'CZ0803'), obce_kde(lambda n, o, p: o == 'CZ0802' and p.x > 18.37)])
zaolzi = U([obce_kde(lambda n, o, p: o == 'CZ0803'), obce_kde(lambda n, o, p: o == 'CZ0802' and p.x > 18.55)])
# Opavsko a Krnovsko (u Moravy do 14. století, pak Slezsko)
opavsko = U([obce_kde(lambda n, o, p: o in ('CZ0805', 'CZ0801')), obce_kde(lambda n, o, p: o == 'CZ0806')]).difference(hlucinsko)
morava = obce_kde(je_morava).difference(valticko)
morava = U([morava, obce_kde(lambda n, o, p: o == 'CZ0802' and p.x <= 18.37)])
cechy = cesko.difference(morava).difference(opavsko).difference(tesinsko_cz).difference(jesenicko).difference(hlucinsko) \
    .difference(valticko).difference(vitorazsko).difference(chebsko).difference(assko).buffer(0)
# po rozdílech zůstanou podél hranic tenké proužky: Čechy jsou jeden celek, ostatní kousky pryč
cechy = max(cechy.geoms, key=lambda q: q.area) if hasattr(cechy, 'geoms') else cechy
morava = U([q for q in (morava.geoms if hasattr(morava, 'geoms') else [morava]) if q.area > 0.003])
# Slavníkovci: východní Čechy kolem Libice (přibližně po okresech)
SLAVNIK = {'CZ0208', 'CZ0204', 'CZ0205', 'CZ0532', 'CZ0531', 'CZ0521', 'CZ0523', 'CZ0524', 'CZ0534', 'CZ0522'}
slavnikovci = obce_kde(lambda n, o, p: o in SLAVNIK).intersection(cechy).buffer(0)
premyslovci_910 = cechy.difference(slavnikovci).buffer(0)
print('česko hotovo')

# ---------------------------------------------------------------- Polsko po powiatech
woj = {f['properties']['nazwa']: g(f) for f in nacti('pl_woj.json')}
POW = []
for f in nacti('pl_powiaty.json'):
    geom = g(f)
    c = geom.representative_point()
    w = next((k for k, v in woj.items() if v.contains(c)), '?')
    POW.append((w, f['properties']['nazwa'].replace('powiat ', ''), geom))
def pow_(w, *jmena):
    if not jmena:
        return U([geom for ww, n, geom in POW if ww == w])
    jm = set(jmena)
    nalez = [(n, geom) for ww, n, geom in POW if ww == w and n in jm]
    if jm - {n for n, _ in nalez}:
        print('  ! nenalezené powiaty', w, sorted(jm - {n for n, _ in nalez}))
    return U([geom for _, geom in nalez])
def pow_bez(w, *jmena):
    return U([geom for ww, n, geom in POW if ww == w and n not in set(jmena)])

kladsko = pow_('dolnośląskie', 'kłodzki')
SVIDNICE = ('świdnicki', 'Wałbrzych', 'wałbrzyski', 'jaworski', 'jeleniogórski', 'Jelenia Góra', 'kamiennogórski', 'dzierżoniowski', 'bolesławiecki', 'lwówecki')
svidnicko = pow_('dolnośląskie', *SVIDNICE)
SLASKIE_SLEZSKO = ('rybnicki', 'Gliwice', 'Piekary Śląskie', 'Siemianowice Śląskie', 'Bytom', 'Ruda Śląska', 'tarnogórski', 'Chorzów',
                   'Katowice', 'gliwicki', 'lubliniecki', 'wodzisławski', 'pszczyński', 'Tychy', 'Rybnik', 'bieruńsko-lędziński',
                   'Jastrzębie-Zdrój', 'Mysłowice', 'mikołowski', 'Świętochłowice', 'Zabrze', 'Żory', 'raciborski')
tesinsko_pl = pow_('śląskie', 'cieszyński', 'bielski', 'Bielsko-Biała')
horni_slezsko_pl = U([pow_('śląskie', *SLASKIE_SLEZSKO), pow_bez('opolskie', 'brzeski', 'namysłowski', 'nyski')])
dolni_slezsko = U([pow_bez('dolnośląskie', 'kłodzki', 'zgorzelecki', 'lubański', *SVIDNICE),
                   pow_('opolskie', 'brzeski', 'namysłowski', 'nyski'),
                   pow_('lubuskie', 'Zielona Góra', 'zielonogórski', 'nowosolski', 'żagański', 'świebodziński'),
                   pow_('lubuskie', 'krośnieński').difference(Polygon([(14.4, 51.75), (14.95, 51.75), (14.95, 52.03), (14.4, 52.03)]))])
MALOPOLSKO_SLASKIE = ('Sosnowiec', 'Jaworzno', 'będziński', 'Dąbrowa Górnicza', 'zawierciański', 'myszkowski', 'częstochowski', 'Częstochowa', 'żywiecki', 'kłobucki')
krakovsko = pow_('małopolskie')
PODKARPATSKO_ZAPAD = ('mielecki', 'Tarnobrzeg', 'tarnobrzeski', 'stalowowolski', 'kolbuszowski', 'ropczycko-sędziszowski', 'dębicki')
podkarpatsko_zapad = pow_('podkarpackie', *PODKARPATSKO_ZAPAD)
sandomersko = U([pow_('świętokrzyskie'), pow_('śląskie', *MALOPOLSKO_SLASKIE)])
malopolsko = U([krakovsko, podkarpatsko_zapad, sandomersko])
neumark = pow_('lubuskie', 'gorzowski', 'Gorzów Wielkopolski', 'strzelecko-drezdenecki', 'sulęciński', 'słubicki')
neumark = U([neumark, pow_('zachodniopomorskie', 'myśliborski', 'choszczeński', 'gryfiński')])
polsko_1300 = U([pow_('wielkopolskie'), pow_('kujawsko-pomorskie'), pow_('łódzkie'), pow_('pomorskie'), pow_('lubelskie'), malopolsko])
polsko_1003 = U([pow_('wielkopolskie'), pow_('kujawsko-pomorskie'), pow_('łódzkie'), pow_('mazowieckie'), pow_('pomorskie'),
                 pow_('zachodniopomorskie'), pow_bez('lubuskie', 'żarski', 'krośnieński'), pow_('lubelskie'), malopolsko,
                 dolni_slezsko, horni_slezsko_pl, tesinsko_pl, svidnicko])
print('polsko hotovo')

# ---------------------------------------------------------------- Natural Earth
adm = nacti('ne_admin1.json')
def adm1(stat, *nazvy, region=None):
    return U([g(f) for f in adm if f['properties'].get('admin') == stat and
              ((not nazvy) or f['properties'].get('name') in nazvy) and
              (region is None or f['properties'].get('region') in region)])
zeme50 = nacti('ne_c50.json')
zeme10 = nacti('ne_c10.json')
def stat(nazev, zdroj=zeme10):
    return U([g(f) for f in zdroj if f['properties'].get('NAME') == nazev or f['properties'].get('ADMIN') == nazev])

sasko, branib, berlin = adm1('Germany', 'Sachsen'), adm1('Germany', 'Brandenburg'), adm1('Germany', 'Berlin')
sasko_anhalt, bavorsko = adm1('Germany', 'Sachsen-Anhalt'), adm1('Germany', 'Bayern')

# Lužice: přibližný obrys (Pulsnice na západě, Kvisa na východě), oříznutý zeměmi a powiaty
# lehce rozšířené, ať mezi saskými a polskými daty nezůstane podél Nisy prázdný proužek
pevnina_luzic = U([sasko, branib, pow_('dolnośląskie', 'zgorzelecki', 'lubański'), pow_('lubuskie', 'żarski', 'krośnieński')]).buffer(0.03)
HORNI = Polygon([(14.02, 51.28), (14.05, 51.12), (14.25, 50.85), (14.55, 50.78), (14.82, 50.78), (15.05, 50.85), (15.3, 50.95),
                 (15.4, 51.2), (15.3, 51.33), (14.98, 51.45), (14.62, 51.5), (14.25, 51.47)])
DOLNI = Polygon([(13.62, 51.6), (13.85, 51.42), (14.25, 51.43), (14.62, 51.45), (14.98, 51.4), (15.28, 51.3), (15.55, 51.5),
                 (15.45, 51.75), (15.05, 51.95), (14.6, 52.08), (14.15, 52.1), (13.8, 51.95)])
horni_luzice = U([HORNI.intersection(pevnina_luzic), pow_('dolnośląskie', 'zgorzelecki', 'lubański')]).difference(cesko).buffer(0)
budysinsko = horni_luzice.intersection(box(13.5, 50.5, 14.72, 52)).buffer(0)
zhorelecko = horni_luzice.difference(budysinsko).buffer(0)
dolni_luzice = DOLNI.intersection(pevnina_luzic).difference(horni_luzice).buffer(0)
ALTMARK = Polygon([(10.55, 52.85), (11.0, 53.05), (11.6, 53.05), (12.2, 52.9), (12.25, 52.5), (11.9, 52.35), (11.2, 52.35), (10.75, 52.55)])
braniborsko = U([branib, berlin, ALTMARK.intersection(sasko_anhalt), neumark]).difference(DOLNI).buffer(0)
NOVE_CECHY = Polygon([(12.5, 49.93), (12.42, 49.66), (12.18, 49.55), (11.95, 49.42), (11.65, 49.39), (11.33, 49.44), (10.98, 49.54),
                      (10.95, 49.64), (11.3, 49.71), (11.55, 49.79), (11.9, 49.84), (12.25, 49.92)])
nove_cechy = NOVE_CECHY.intersection(bavorsko).buffer(0)

# Rakousy a alpské země
bezirke = nacti('at_bezirke.json')
innviertel = U([g(f) for f in bezirke if f['properties'].get('name', '').startswith(('Braunau', 'Ried', 'Schärding'))])
rakousy = U([adm1('Austria', 'Niederösterreich', 'Wien', 'Oberösterreich')]).difference(innviertel).buffer(0)
slovinsko = stat('Slovenia')
si_obec = lambda *regiony: adm1('Slovenia', region=set(regiony))
PREKMURJE = ('Moravske Toplice', 'Šalovci', 'Hodoš', 'Gornji Petrovci', 'Kuzma', 'Lendava', 'Dobrovnik', 'Kobilje', 'Rogašovci',
             'Cankova', 'Črenšovci', 'Puconci', 'Grad', 'Murska Sobota', 'Turnišče', 'Velika Polana', 'Beltinci', 'Odranci')
prekmurje = adm1('Slovenia', *PREKMURJE)
styrsko_si = U([si_obec('Podravska', 'Savinjska', 'Koroška', 'Spodnjeposavska'), si_obec('Pomurska').difference(prekmurje),
                adm1('Slovenia', 'Hrastnik', 'Trbovlje')])
kransko = U([si_obec('Gorenjska', 'Osrednjeslovenska', 'Jugovzhodna Slovenija', 'Notranjsko-kraška'), adm1('Slovenia', 'Zasavska', 'Idrija')]).difference(styrsko_si)
styrsko = U([adm1('Austria', 'Steiermark'), styrsko_si]).buffer(0)
korutany = adm1('Austria', 'Kärnten')
prim_si = slovinsko.difference(U([prekmurje, styrsko_si, kransko])).buffer(0)  # Gorice, Kras a pobřeží
tyrolsko = U([adm1('Austria', 'Tirol', 'Vorarlberg'), adm1('Italy', 'Bozen', 'Trento')])
salcbursko = adm1('Austria', 'Salzburg')
burgenland = adm1('Austria', 'Burgenland')
gorice_terst = U([adm1('Italy', 'Gorizia', 'Trieste'), prim_si])
istrie = adm1('Croatia', 'Istarska')
furlansko = adm1('Italy', 'Udine', 'Pordenone')
benatsko = U([adm1('Italy', region={'Veneto'}), furlansko])
lombardie = adm1('Italy', region={'Lombardia'})

# Uhry ze žup a krajů dnešních států
slovensko = stat('Slovakia')
zap_slovensko = adm1('Slovakia', 'Bratislavský', 'Trnavský', 'Nitriansky', 'Trenciansky')
podkarpatska = adm1('Ukraine', 'Transcarpathia')
madarsko = stat('Hungary')
SEDMIHRADSKO = ('Satu Mare', 'Arad', 'Bihor', 'Maramures', 'Cluj', 'Bistrita-Nasaud', 'Salaj', 'Hunedoara', 'Covasna', 'Brasov', 'Sibiu', 'Mures', 'Harghita', 'Alba')
sedmihradsko = adm1('Romania', *SEDMIHRADSKO)
banat = U([adm1('Romania', 'Timis', 'Caras-Severin'), adm1('Republic of Serbia', 'Severno-Banatski', 'Srednje-Banatski', 'Južno-Banatski')])
backa_srem = adm1('Republic of Serbia', 'Severno-Backi', 'Zapadno-Backi', 'Južno-Backi', 'Sremski')
DALMACIE = ('Zadarska', 'Šibensko-Kninska', 'Splitsko-Dalmatinska', 'Dubrovacko-Neretvanska')
chorvatsko = adm1('Croatia').difference(adm1('Croatia', 'Istarska', *DALMACIE)).buffer(0)
dalmacie = adm1('Croatia', *DALMACIE)
uhry = U([madarsko, slovensko, podkarpatska, sedmihradsko, banat, backa_srem, chorvatsko, prekmurje, burgenland])
# Královské Uhry (habsburská část v 16. a 17. století, přibližně)
HU_KRAL = ('Gyor-Moson-Sopron', 'Sopron', 'Gyôr', 'Vas', 'Szombathely', 'Zala', 'Zalaegerszeg', 'Nagykanizsa', 'Komárom-Esztergom', 'Tatabánya', 'Veszprém')
HR_KRAL = ('Zagrebacka', 'Grad Zagreb', 'Krapinsko-Zagorska', 'Varaždinska', 'Medimurska', 'Koprivničko-Križevačka', 'Karlovacka', 'Primorsko-Goranska', 'Licko-Senjska')
kral_uhry = U([slovensko, burgenland, adm1('Hungary', *HU_KRAL), adm1('Croatia', *HR_KRAL)])
uhry_zbytek = uhry.difference(kral_uhry).difference(banat).buffer(0)
halic = U([pow_bez('podkarpackie', *PODKARPATSKO_ZAPAD), adm1('Ukraine', "L'viv", "Ternopil'", "Ivano-Frankivs'k")])
bukovina = U([adm1('Ukraine', 'Chernivtsi'), adm1('Romania', 'Suceava')])
bosna = stat('Bosnia and Herzegovina')
panonie = U([adm1('Hungary', 'Gyor-Moson-Sopron', 'Sopron', 'Gyôr', 'Vas', 'Szombathely', 'Zala', 'Zalaegerszeg', 'Nagykanizsa',
                   'Komárom-Esztergom', 'Tatabánya', 'Veszprém', 'Fejér', 'Székesfehérvár', 'Dunaújváros', 'Somogy', 'Kaposvár',
                   'Tolna', 'Szekszárd', 'Baranya', 'Pécs'), burgenland])
WEINVIERTEL = Polygon([(15.55, 48.95), (16.1, 48.8), (16.95, 48.65), (16.98, 48.15), (16.5, 48.22), (15.9, 48.38), (15.45, 48.55)])
weinviertel = WEINVIERTEL.intersection(adm1('Austria', 'Niederösterreich')).buffer(0)
rakousko_dnes = stat('Austria')

# 20. století
slovensko_cs = slovensko
hb38 = [g(f) for f in nacti('hb_1938.json') if f['properties'].get('NAME') == 'Czechoslovakia']
def chaikin(geom, kolo=3):
    def kruh(c):
        for _ in range(kolo):
            n = []
            for (x0, y0), (x1, y1) in zip(c[:-1], c[1:]):
                n += [(0.75 * x0 + 0.25 * x1, 0.75 * y0 + 0.25 * y1), (0.25 * x0 + 0.75 * x1, 0.25 * y0 + 0.75 * y1)]
            c = n + [n[0]]
        return c
    polys = [geom] if isinstance(geom, Polygon) else list(geom.geoms)
    return U([Polygon(kruh(list(p.exterior.coords))) for p in polys])
cs1938 = chaikin(U(hb38))
ceske_zeme_1920 = U([cechy, chebsko, assko, morava, opavsko, tesinsko_cz, jesenicko, hlucinsko, valticko, vitorazsko])
# Hranice po Mnichovu: hrubý obrys z historical-basemaps „přichycený“ k obcím (obec patří k protektorátu,
# když v obrysu leží její střed), takže hranice vede po skutečných hranicích obcí, ne hladkou čarou.
cs1938_hrube = U(hb38)
protektorat = cist(U([geom for n, o, geom in OB if cs1938_hrube.contains(geom.representative_point())])).intersection(ceske_zeme_1920).difference(zaolzi).buffer(0)
sudety = cist(ceske_zeme_1920.difference(protektorat).difference(zaolzi), 0.002, 0.001, 0.003)
jizni_slovensko = slovensko.difference(cs1938.buffer(0.02)).buffer(-0.01).buffer(0.01)
jizni_slovensko = U([p for p in (jizni_slovensko.geoms if hasattr(jizni_slovensko, 'geoms') else [jizni_slovensko]) if p.area > 0.01])
print('ne hotovo')

# Atomy: každé území jednou, bez překryvů s předchozími (pořadí je důležité)
ATOMY = [
    ('cechy', cechy), ('chebsko', chebsko), ('assko', assko), ('vitorazsko', vitorazsko), ('morava', morava), ('valticko', valticko),
    ('opavsko', opavsko), ('hlucinsko', hlucinsko), ('jesenicko', jesenicko), ('tesinsko', tesinsko_cz), ('kladsko', kladsko),
    ('tesinsko-pl', tesinsko_pl), ('horni-slezsko', horni_slezsko_pl), ('svidnicko', svidnicko), ('dolni-slezsko', dolni_slezsko),
    ('budysinsko', budysinsko), ('zhorelecko', zhorelecko), ('dolni-luzice', dolni_luzice), ('braniborsko', braniborsko),
    ('nove-cechy', nove_cechy), ('krakovsko', krakovsko), ('podkarpatsko-zapad', podkarpatsko_zapad), ('sandomersko', sandomersko), ('polsko', polsko_1003), ('rakousy', rakousy), ('innviertel', innviertel),
    ('styrsko', styrsko), ('korutany', korutany), ('kransko', kransko), ('gorice', gorice_terst), ('tyrolsko', tyrolsko),
    ('salcbursko', salcbursko), ('furlansko', furlansko), ('slovensko', slovensko), ('podkarpatska', podkarpatska), ('burgenland', burgenland),
    ('prekmurje', prekmurje), ('kral-uhry', kral_uhry), ('banat', banat), ('uhry', uhry), ('istrie', istrie), ('dalmacie', dalmacie),
    ('halic', halic), ('bukovina', bukovina), ('benatsko', benatsko), ('lombardie', lombardie), ('bosna', bosna),
]
# Části, které se kreslí přes jiné (překryvné vrstvy: celé Polsko 1300, Velká Morava, Sudety…)
PREKRYVY = [
    ('polsko-1300', polsko_1300), ('panonie', panonie), ('weinviertel', weinviertel), ('zap-slovensko', zap_slovensko),
    ('slavnikovci', slavnikovci), ('premyslovci-910', premyslovci_910), ('sudety', sudety), ('zaolzi', zaolzi),
    ('jizni-slovensko', jizni_slovensko), ('protektorat', protektorat),
]

# ---------------------------------------------------------------- projekce (LAEA, střed 15,5° v. d., 50° s. š.)
L0, F0 = math.radians(15.5), math.radians(50.0)
def laea(lon, lat):
    l, f = math.radians(lon), math.radians(lat)
    k = math.sqrt(2 / (1 + math.sin(F0) * math.sin(f) + math.cos(F0) * math.cos(f) * math.cos(l - L0)))
    return k * math.cos(f) * math.sin(l - L0), -k * (math.cos(F0) * math.sin(f) - math.sin(F0) * math.cos(f) * math.cos(l - L0))
VYREZ = box(2.0, 40.5, 32.0, 58.5)
X0, X1 = laea(4.5, 49.0)[0], laea(27.5, 49.0)[0]
Y0, Y1 = laea(15.5, 56.3)[1], laea(15.5, 43.0)[1]
SIRKA = 1400
MER = SIRKA / (X1 - X0)
VYSKA = round((Y1 - Y0) * MER)
RAM = box(-40, -40, SIRKA + 40, VYSKA + 40)

def bod(lon, lat):
    x, y = laea(lon, lat)
    return round((x - X0) * MER, 1), round((y - Y0) * MER, 1)

def _proj(x, y, z=None):
    import numpy as np
    out = [bod(a, b) for a, b in zip(np.atleast_1d(x), np.atleast_1d(y))]
    return tuple(o[0] for o in out), tuple(o[1] for o in out)

def promitni(geom, tol):
    geom = geom.intersection(VYREZ).simplify(tol, preserve_topology=True)
    return transform(_proj, geom).buffer(0).intersection(RAM)

def cesta(geom, tol=0.008, min_plocha=1.5):
    geom = promitni(geom, tol)
    polys = [geom] if isinstance(geom, Polygon) else [p for p in getattr(geom, 'geoms', []) if isinstance(p, Polygon)]
    casti = []
    for p in polys:
        if p.area < min_plocha:
            continue
        for kruh in [p.exterior, *p.interiors]:
            k = list(kruh.coords)
            # relativní příkazy, ať je soubor menší
            s = f'M{k[0][0]:.1f} {k[0][1]:.1f}'
            px, py = k[0]
            body = []
            for x, y in k[1:-1]:
                dx, dy = round(x - px, 1), round(y - py, 1)
                if dx == 0 and dy == 0:
                    continue
                body.append(f'{dx:g} {dy:g}')
                px, py = px + dx, py + dy
            casti.append(s + 'l' + ' '.join(body) + 'z')
    return ''.join(casti)

def info(geom):
    p = promitni(geom, 0.01)
    if p.is_empty:
        return None
    x0, y0, x1, y1 = p.bounds
    nejvetsi = max(p.geoms, key=lambda q: q.area) if hasattr(p, 'geoms') else p
    try:
        st = polylabel(nejvetsi, tolerance=1.0)
    except Exception:
        st = nejvetsi.representative_point()
    return {'ram': [round(x0, 1), round(y0, 1), round(x1, 1), round(y1, 1)], 'stred': [round(st.x, 1), round(st.y, 1)], 'plocha': round(p.area)}

# Atomy bez překryvů: každý další minus všechno předchozí
hotovo = None
atomy, atomy_info = {}, {}
for klic, geom in ATOMY:
    # zjednodušení na ~200 m před rozdíly (výstup se stejně zjednoduší víc), jinak to trvá desítky minut
    geom = geom.intersection(VYREZ).simplify(0.002, preserve_topology=True).buffer(0)
    if hotovo is not None:
        geom = cist(geom.difference(hotovo), 0.0008)
    hotovo = geom if hotovo is None else unary_union([hotovo, geom]).simplify(0.001).buffer(0)
    atomy[klic] = cesta(geom)
    atomy_info[klic] = info(geom)
    print(f'  {klic:16s} {len(atomy[klic]) // 1024:4d} kB')
for klic, geom in PREKRYVY:
    geom = geom.simplify(0.002, preserve_topology=True).buffer(0)
    atomy[klic] = cesta(geom)
    atomy_info[klic] = info(geom)
    print(f'  {klic:16s} {len(atomy[klic]) // 1024:4d} kB (překryv)')

# Podklad: souš a dnešní státy (tenké hranice), jezera
souse = [g(f) for f in zeme50 if g(f).intersects(VYREZ)]
podklad = [cesta(s, 0.02, 4) for s in souse]
jezera = [cesta(g(f), 0.01, 2) for f in nacti('ne_lakes.json') if g(f).intersects(VYREZ) and g(f).area > 0.02]
json.dump({
    'sirka': SIRKA, 'vyska': VYSKA,
    'projekce': {'l0': 15.5, 'f0': 50.0, 'x0': X0, 'y0': Y0, 'mer': MER},
    'podklad': [p for p in podklad if p], 'jezera': [j for j in jezera if j],
    'dnes': cesta(cesko, 0.003),
    'atomy': atomy, 'info': atomy_info,
}, open(VYSTUP, 'w'), ensure_ascii=False, separators=(',', ':'))
print('zapsáno', VYSTUP, os.path.getsize(VYSTUP) // 1024, 'kB')
