"""Historické okénko, krok 2: z obcí a okresů (jednotky.py) složí území a sousedy v čase.

Výstup dily.npy (rastr) a dily.json:
  dily      nejmenší kusy mapy, které se v žádném roce nedělí
  skupiny   jména území z historie-cas.ts (cechy, morava, slezsko…) → díly
  podpisy   od kterého roku patří který díl kterému sousedovi

Sousedé: Cliopatria (Seshat Global History Databank, CC BY 4.0, https://doi.org/10.1038/s41597-025-04516-9),
u hranic Polska, Německa, Rakouska, Uher a Slovenska zpřesněné po okresech podle dělení zemí a mírových smluv.

    python3 skripty/historie-atlas/atlas.py /tmp/historie-data /cesta/cliopatria.geojson
"""
import json, os, sys, math, collections
import numpy as np, cv2, rasterio.features, shapely
from shapely.geometry import shape, Point
from scipy import ndimage
DATA, CLIO = sys.argv[1], sys.argv[2]
KOREN = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
L0, F0 = math.radians(15.5), math.radians(50.0)
X0, Y0, MER, SIRKA, VYSKA = -0.12542994111377162, -0.10990035982489144, 5340.395869362236, 1400, 1239
Q, OKRAJ = 6, 12
R = np.load(f'{DATA}/jednotky.npy')
J = json.load(open(f'{DATA}/jednotky.json'))
H, W = R.shape
N = len(J)

def promitni(c):
    c = np.asarray(c, dtype=np.float64)
    l, f = np.radians(c[:, 0]), np.radians(c[:, 1])
    k = np.sqrt(2 / (1 + math.sin(F0) * np.sin(f) + math.cos(F0) * np.cos(f) * np.cos(l - L0)))
    return np.stack([(k * np.cos(f) * np.sin(l - L0) - X0) * MER, (-k * (math.cos(F0) * np.sin(f) - math.sin(F0) * np.cos(f) * np.cos(l - L0)) - Y0) * MER], 1)
def zpet(X, Y):
    X, Y = np.asarray(X, dtype=np.float64), np.asarray(Y, dtype=np.float64)
    x, y = X / MER + X0, -(Y / MER + Y0)
    rho = np.maximum(np.hypot(x, y), 1e-12); c = 2 * np.arcsin(rho / 2)
    lat = np.arcsin(np.cos(c) * math.sin(F0) + y * np.sin(c) * math.cos(F0) / rho)
    lon = L0 + np.arctan2(x * np.sin(c), rho * math.cos(F0) * np.cos(c) - y * math.sin(F0) * np.sin(c))
    return np.degrees(lon), np.degrees(lat)
# okresy, kterými vedla hranice po první vídeňské arbitráži (2. 11. 1938): jižní část je samostatná jednotka
def rozdel(z, n, v, podm):
    global N
    i = next(k for k in range(1, len(J)) if J[k]['z'] == z and J[k]['n'] == n and (v is None or J[k]['v'] == v))
    ys, xs = np.nonzero(R == i)
    lon, lat = zpet(xs / Q - OKRAJ, ys / Q - OKRAJ)
    m = podm(lon, lat)
    J.append({**J[i], 'n': n + ' (jih)', 'puv': n}); N = len(J)
    R[ys[m], xs[m]] = N - 1
for n, y in (('Trebišov', 48.53), ('Michalovce', 48.58), ('Revúca', 48.64), ('Rimavská Sobota', 48.52), ('Košice - okolie', 48.80), ('Rožňava', 48.76), ('Levice', 48.30)):
    rozdel('SK', n, None, lambda lon, lat, y=y: lat < y)
rozdel('NE', 'Transcarpathia', 'Ukraine', lambda lon, lat: (lat < 48.70 - (lon - 22.1) * 0.33) & (lon < 22.9))
# těžiště jednotek (zeměpisná délka a šířka)
poc = np.bincount(R.ravel(), minlength=N).astype(float)
yy, xx = np.indices((H, W), dtype=np.float32, sparse=True)
sx = np.bincount(R.ravel(), weights=np.broadcast_to(xx, R.shape).ravel(), minlength=N); sy = np.bincount(R.ravel(), weights=np.broadcast_to(yy, R.shape).ravel(), minlength=N)
with np.errstate(all='ignore'):
    LON, LAT = zpet(sx / poc / Q - OKRAJ, sy / poc / Q - OKRAJ)
def v_obrysu(geom):
    from shapely.prepared import prep
    p = prep(geom)
    return {i for i in range(1, N) if poc[i] and p.contains(Point(LON[i], LAT[i]))}

# ================================================================ skupiny území (jména používá historie-cas.ts)
vse = [i for i in range(1, N) if poc[i]]
def kde(z, v=None, n=None, bez=None, f=None):
    out = set()
    for i in vse:
        j = J[i]
        if j['z'] != z or (v is not None and not (j['v'] == v if isinstance(v, str) and z != 'DEg' else j['v'].startswith(v))):
            continue
        if n is not None and j['n'] not in n: continue
        if bez is not None and j['n'] in bez: continue
        if f is not None and not f(j, LON[i], LAT[i]): continue
        out.add(i)
    if n is not None:
        chybi = set(n) - {J[i]['n'] for i in out} - {J[i].get('puv') for i in out}
        if chybi: print('  ! nenalezeno', z, v, sorted(chybi))
    return out
CZ = kde('CZ')
okr = lambda *o: {i for i in CZ if J[i]['v'] in o}
obce = lambda o, *n: kde('CZ', o, n)

# ---- Čechy a Morava (zemská hranice nejde po dnešních okresech)
MOR = {'CZ0632', 'CZ0634', 'CZ0635', 'CZ0641', 'CZ0642', 'CZ0643', 'CZ0644', 'CZ0645', 'CZ0646', 'CZ0647', 'CZ0721', 'CZ0722', 'CZ0723', 'CZ0724', 'CZ0712', 'CZ0713', 'CZ0714', 'CZ0715', 'CZ0804'}
def je_morava(j, x, y):
    o = j['v']
    if o == 'CZ0632' and (y > 49.445 or (x < 15.47 and y < 49.36)): return False   # Polensko, Batelovsko
    if o == 'CZ0635' and x < 15.83 and y > 49.6: return False                       # Krucemburk
    if o == 'CZ0533': return x > 16.40                                               # Svitavy, Moravská Třebová, Jevíčko
    if o == 'CZ0313' and x > 15.27 and y < 49.25: return True                        # Dačice, Slavonice
    return o in MOR
G = {}
HLUCINSKO = ('Hlučín', 'Bělá', 'Bohuslavice', 'Bolatice', 'Darkovice', 'Děhylov', 'Dolní Benešov', 'Hať', 'Hněvošice', 'Chlebičov', 'Chuchelná', 'Kobeřice', 'Kozmice', 'Kravaře', 'Ludgeřovice',
             'Markvartovice', 'Oldřišov', 'Píšť', 'Rohov', 'Strahovice', 'Sudice', 'Služovice', 'Šilheřovice', 'Štěpánkovice', 'Třebom', 'Velké Hoštice', 'Vřesina', 'Závada')
G['hlucinsko'] = {i for i in okr('CZ0805', 'CZ0806') if J[i]['n'] in HLUCINSKO and LAT[i] > 49.86}
G['valticko'] = obce('CZ0644', 'Valtice', 'Hlohovec')
G['vitorazsko'] = obce('CZ0313', 'České Velenice', 'Dvory nad Lužnicí', 'Nová Ves nad Lužnicí', 'Rapšach', 'Halámky')
G['assko'] = obce('CZ0411', 'Aš', 'Hranice', 'Krásná', 'Podhradí', 'Hazlov') - {i for i in CZ if J[i]['n'] == 'Hazlov'}
G['chebsko'] = kde('CZ', 'CZ0411', f=lambda j, x, y: x < 12.55) - G['assko']
G['jesenicko'] = okr('CZ0711')
RYMAROVSKO = obce('CZ0801', 'Rýmařov', 'Břidličná', 'Dolní Moravice', 'Horní Město', 'Jiříkov', 'Malá Morávka', 'Malá Štáhle', 'Velká Štáhle', 'Ryžoviště', 'Stará Ves', 'Tvrdkov', 'Dětřichov nad Bystřicí', 'Lomnice')
BILOVECKO = obce('CZ0804', 'Bílovec', 'Odry', 'Heřmanice u Oder', 'Heřmánky', 'Jakubčovice nad Odrou', 'Mankovice', 'Bravantice', 'Velké Albrechtice', 'Slatina', 'Tísek', 'Bítov')
OSTRAVA_MOR = obce('CZ0806', 'Ostrava', 'Stará Ves nad Ondřejnicí')
TES_OV = obce('CZ0806', 'Vratimov', 'Šenov', 'Václavovice', 'Horní Bludovice') if False else {i for i in okr('CZ0806') if J[i]['n'] in ('Vratimov', 'Šenov', 'Václavovice')}
G['tesinsko'] = okr('CZ0803') | kde('CZ', 'CZ0802', f=lambda j, x, y: x > 18.37) | TES_OV
G['zaolzi'] = okr('CZ0803') | kde('CZ', 'CZ0802', f=lambda j, x, y: x > 18.55)
G['opavsko'] = (okr('CZ0805', 'CZ0801', 'CZ0806') | BILOVECKO) - G['hlucinsko'] - RYMAROVSKO - OSTRAVA_MOR - TES_OV
G['morava'] = (kde('CZ', f=je_morava) | kde('CZ', 'CZ0802', f=lambda j, x, y: x <= 18.37) | RYMAROVSKO | OSTRAVA_MOR) - G['valticko'] - BILOVECKO
G['cechy'] = CZ - set().union(*(G[k] for k in ('hlucinsko', 'valticko', 'vitorazsko', 'assko', 'chebsko', 'jesenicko', 'tesinsko', 'opavsko', 'morava')))
SLAV = okr('CZ0208', 'CZ0204', 'CZ0205', 'CZ0532', 'CZ0531', 'CZ0521', 'CZ0523', 'CZ0524', 'CZ0534', 'CZ0522')
G['slavnikovci'] = SLAV & G['cechy']
G['premyslovci-910'] = G['cechy'] - SLAV

# ---- Polsko po powiatech
P = lambda w, *n: kde('PL', w, n or None)
Pb = lambda w, *n: kde('PL', w, bez=n)
G['kladsko'] = P('dolnośląskie', 'kłodzki')
SVID = ('świdnicki', 'Wałbrzych', 'wałbrzyski', 'jaworski', 'karkonoski', 'jeleniogórski', 'Jelenia Góra', 'kamiennogórski', 'dzierżoniowski', 'bolesławiecki', 'lwówecki')
G['svidnicko'] = {i for i in P('dolnośląskie') if J[i]['n'] in SVID}
SL_HS = ('rybnicki', 'Gliwice', 'Piekary Śląskie', 'Siemianowice Śląskie', 'Bytom', 'Ruda Śląska', 'tarnogórski', 'Chorzów', 'Katowice', 'gliwicki', 'lubliniecki', 'wodzisławski', 'pszczyński', 'Tychy', 'Rybnik',
         'bieruńsko-lędziński', 'Jastrzębie-Zdrój', 'Mysłowice', 'mikołowski', 'Świętochłowice', 'Zabrze', 'Żory', 'raciborski')
G['tesinsko-pl'] = P('śląskie', 'cieszyński', 'bielski', 'Bielsko-Biała')
G['horni-slezsko'] = P('śląskie', *SL_HS) | Pb('opolskie', 'brzeski', 'namysłowski', 'nyski')
G['osvetimsko'] = P('małopolskie', 'oświęcimski', 'wadowicki') | P('śląskie', 'żywiecki')
G['krosensko'] = P('lubuskie', 'krośnieński')
LUZ_PL = P('dolnośląskie', 'zgorzelecki', 'lubański')
G['dolni-slezsko'] = (Pb('dolnośląskie', 'kłodzki', 'zgorzelecki', 'lubański') - G['svidnicko']) | P('opolskie', 'brzeski', 'namysłowski', 'nyski') | P('lubuskie', 'Zielona Góra', 'zielonogórski', 'nowosolski', 'żagański', 'świebodziński')
G['podkarpatsko-zapad'] = P('podkarpackie', 'mielecki', 'Tarnobrzeg', 'tarnobrzeski', 'stalowowolski', 'kolbuszowski', 'ropczycko-sędziszowski', 'dębicki')
G['krakov-mesto'] = P('małopolskie', 'Kraków', 'krakowski', 'chrzanowski') | P('śląskie', 'Jaworzno')
G['miechovsko'] = P('małopolskie', 'miechowski', 'olkuski', 'proszowicki')
G['krakovsko'] = P('małopolskie') - G['osvetimsko']
ZAGLEBI = P('śląskie', 'Sosnowiec', 'będziński', 'Dąbrowa Górnicza', 'zawierciański', 'myszkowski', 'częstochowski', 'Częstochowa', 'kłobucki')
G['sandomersko'] = P('świętokrzyskie') | ZAGLEBI | P('śląskie', 'Jaworzno')
MALOPOLSKO = G['krakovsko'] | G['podkarpatsko-zapad'] | G['sandomersko'] | G['osvetimsko']
NEUMARK = P('lubuskie', 'gorzowski', 'Gorzów Wielkopolski', 'strzelecko-drezdenecki', 'sulęciński', 'słubicki') | P('zachodniopomorskie', 'myśliborski', 'choszczeński', 'gryfiński')
G['polsko-1300'] = P('wielkopolskie') | P('kujawsko-pomorskie') | P('łódzkie') | P('pomorskie') | P('lubelskie') | P('lubuskie', 'międzyrzecki', 'wschowski') | (MALOPOLSKO - G['osvetimsko'])
G['polsko'] = P('wielkopolskie') | P('kujawsko-pomorskie') | P('łódzkie') | P('mazowieckie') | P('pomorskie') | P('zachodniopomorskie') | Pb('lubuskie', 'żarski') | P('lubelskie') | MALOPOLSKO | G['dolni-slezsko'] | G['svidnicko'] | G['horni-slezsko'] | G['tesinsko-pl']

# ---- Lužice, Braniborsko a Nové Čechy po obcích
B = lambda k, *n: kde('DEg', k, n or None)
MIS_BZ = ('Radeberg', 'Ottendorf-Okrilla', 'Wachau', 'Arnsdorf', 'Großröhrsdorf', 'Bischofswerda', 'Großharthau', 'Frankenthal', 'Laußnitz', 'Lichtenberg')   # patřilo k Míšni
OL_BZ = B('14625') - B('14625', *MIS_BZ)
G['zitavsko'] = B('14626', 'Zittau', 'Olbersdorf', 'Oybin', 'Jonsdorf', 'Großschönau', 'Hainewalde', 'Bertsdorf-Hörnitz', 'Mittelherwigsdorf', 'Ostritz', 'Leutersdorf', 'Seifhennersdorf', 'Oderwitz')
LOBAVSKO = B('14626', 'Löbau', 'Rosenbach', 'Lawalde', 'Großschweidnitz', 'Dürrhennersdorf', 'Neusalza-Spremberg', 'Schönbach', 'Beiersdorf', 'Oppach', 'Ebersbach-Neugersdorf', 'Kottmar')
RUHLAND = B('12066', 'Ruhland', 'Guteborn', 'Hermsdorf', 'Grünewald', 'Hohenbocka', 'Schwarzbach', 'Lindenau', 'Tettau')
G['budysinsko'] = (OL_BZ | LOBAVSKO | RUHLAND) - {i for i in RUHLAND if J[i]['n'] in ('Lindenau', 'Tettau')}      # bez odděleného cípu
G['zhorelecko'] = (B('14626') - LOBAVSKO - G['zitavsko']) | LUZ_PL
G['dolni-luzice'] = B('12071') | B('12052') | B('12066', 'Calau', 'Lübbenau/Spreewald', 'Vetschau/Spreewald', 'Altdöbern', 'Luckaitztal', 'Bronkow', 'Neupetershain', 'Neu-Seeland', 'Großräschen') \
    | B('12062', 'Finsterwalde', 'Doberlug-Kirchhain', 'Sonnewalde', 'Massen-Niederlausitz', 'Crinitz', 'Lichterfeld-Schacksdorf', 'Sallgast', 'Rückersdorf', 'Heideland', 'Schönborn') \
    | B('12061', 'Luckau', 'Lübben (Spreewald)', 'Golßen', 'Heideblick', 'Drahnsdorf', 'Kasel-Golzig', 'Rietzneuendorf-Staakow', 'Steinreich', 'Bersteland', 'Schönwald', 'Lieberose', 'Schwielochsee', 'Straupitz (Spreewald)', 'Neu Zauche',
        'Alt Zauche-Wußwerk', 'Byhleguhre-Byhlen', 'Märkische Heide', 'Spreewaldheide', 'Jamlitz', 'Schlepzig', 'Unterspreewald', 'Krausnick-Groß Wasserburg') \
    | B('12067', 'Friedland', 'Beeskow', 'Tauche', 'Storkow (Mark)', 'Eisenhüttenstadt', 'Neuzelle', 'Lawitz', 'Neißemünde', 'Schlaubetal', 'Siehdichum', 'Vogelsang', 'Wiesenau', 'Ziltendorf', 'Rietz-Neuendorf', 'Ragow-Merz', 'Grunow-Dammendorf', 'Wendisch Rietz') \
    | P('lubuskie', 'żarski')
G['dolni-luzice'] = {i for i in G['dolni-luzice'] if not (J[i]['v'] == '12067' and LON[i] < 13.9 and J[i]['n'] == 'Friedland')}
SAS_BB = B('12062') | B('12066')  # zbytek patřil Míšni a Sasku
JUTERBOG = kde('DEg', '12072', f=lambda j, x, y: y < 52.08)
BELZIG = kde('DEg', '12069', f=lambda j, x, y: y < 52.22 and x < 12.95)
G['braniborsko'] = ((kde('DEg', '12') - SAS_BB - JUTERBOG - BELZIG) | kde('DEk', '11') | kde('DEk', '15', ('Stendal', 'Altmarkkreis Salzwedel')) | NEUMARK) - G['dolni-luzice'] - RUHLAND
G['nove-cechy'] = B('09371', 'Sulzbach-Rosenberg', 'Auerbach i.d. OPf.', 'Hirschau', 'Neukirchen b. Sulzbach-Rosenberg', 'Edelsfeld', 'Königstein', 'Hirschbach', 'Etzelwang', 'Weigendorf', 'Hahnbach', 'Gebenbach', 'Poppenricht', 'Illschwang', 'Birgland', 'Eichen', 'Schnaittenbach', 'Freihung') \
    | B('09374', 'Eschenbach i.d. OPf.', 'Neustadt a.d. Waldnaab', 'Altenstadt a.d. Waldnaab', 'Störnstein', 'Floß', 'Flossenbürg', 'Parkstein', 'Mantel', 'Manteler Forst', 'Weiherhammer', 'Etzenricht', 'Kohlberg', 'Schwarzenbach', 'Püchersreuth', 'Theisseil', 'Kirchenthumbach',
        'Schlammersdorf', 'Speinshart', 'Speinsharter Forst', 'Pleystein', 'Waldthurn', 'Georgenberg', 'Vorbach', 'Grafenwöhr', 'Kirchendemenreuth', 'Schirmitz', 'Pirk', 'Irchenrieth', 'Bechtsrieth', 'Pressath', 'Trabitz') \
    | kde('DEg', '09363') | B('09377', 'Bärnau', 'Plößberg') | B('09472', 'Pegnitz', 'Plech', 'Veldensteiner Forst', 'Betzenstein') \
    | B('09574', 'Lauf a.d. Pegnitz', 'Hersbruck', 'Velden', 'Hartenstein', 'Neuhaus a.d. Pegnitz', 'Happurg', 'Pommelsbrunn', 'Vorra', 'Kirchensittenbach', 'Reichenschwand', 'Ottensoos', 'Neunkirchen a. Sand', 'Schnaittach', 'Simmelsdorf', 'Henfenfeld', 'Engelthal', 'Engelthaler Forst', 'Rückersdorf', 'Günthersbühler Forst')

# ---- Rakouské a alpské země
A = lambda k, *n: {i for i in vse if J[i]['z'] == 'AT' and J[i]['v'] == k and (not n or J[i]['n'] in n)}
G['innviertel'] = A('4', 'Braunau', 'Ried', 'Schärding')
G['rakousy'] = (A('3') | A('9') | A('4')) - G['innviertel'] | G['valticko'] | G['vitorazsko']
G['weinviertel'] = A('3', 'Mistelbach', 'Hollabrunn', 'Gänserndorf', 'Korneuburg', 'Horn')
NE = lambda zeme, *n: kde('NE', zeme, n or None)
SI = NE('Slovenia'); reg = lambda *r: {i for i in SI if J[i]['k'] in r}
PREK = {'Moravske Toplice', 'Šalovci', 'Hodoš', 'Gornji Petrovci', 'Kuzma', 'Lendava', 'Dobrovnik', 'Kobilje', 'Rogašovci', 'Cankova', 'Črenšovci', 'Puconci', 'Grad', 'Murska Sobota', 'Turnišče', 'Velika Polana', 'Beltinci', 'Odranci', 'Tišina', 'Razkrižje'}
G['prekmurje'] = {i for i in SI if J[i]['n'] in PREK}
STY_SI = (reg('Podravska', 'Savinjska', 'Koroška', 'Spodnjeposavska', 'Pomurska') | {i for i in SI if J[i]['n'] in ('Hrastnik', 'Trbovlje')}) - G['prekmurje']
G['kransko'] = (reg('Gorenjska', 'Osrednjeslovenska', 'Jugovzhodna Slovenija', 'Notranjsko-kraška') | {i for i in SI if J[i]['n'] in ('Zagorje ob Savi', 'Idrija', 'Litija')}) - STY_SI
G['kransko'] |= {i for i in SI if 14.3 < LON[i] and i not in STY_SI | G['prekmurje'] and LAT[i] > 45.62}
G['styrsko'] = A('6') | STY_SI
G['korutany'] = A('2')
G['gorice'] = NE('Italy', 'Gorizia', 'Trieste') | (SI - G['prekmurje'] - STY_SI - G['kransko'])
G['tyrolsko'] = A('7') | A('8') | NE('Italy', 'Bozen', 'Trento')
G['salcbursko'] = A('5')
G['burgenland'] = A('1')
G['istrie'] = NE('Croatia', 'Istarska')
G['furlansko'] = NE('Italy', 'Udine', 'Pordenone')
BENATSKO = NE('Italy', 'Belluno', 'Venezia', 'Padova', 'Rovigo', 'Vicenza', 'Verona', 'Treviso')
G['benatsko'] = BENATSKO | G['furlansko']
G['lombardie'] = NE('Italy', 'Varese', 'Como', 'Sondrio', 'Bergamo', 'Brescia', 'Cremona', 'Mantova', 'Milano', 'Lecco', 'Monza e Brianza', 'Lodi', 'Pavia')

# ---- Uhry
SK = kde('SK')
G['slovensko'] = SK
Z_SK = {'Bratislava I', 'Bratislava II', 'Bratislava III', 'Bratislava IV', 'Bratislava V', 'Malacky', 'Pezinok', 'Senec', 'Dunajská Streda', 'Galanta', 'Hlohovec', 'Piešťany', 'Senica', 'Skalica', 'Trnava', 'Komárno', 'Levice', 'Nitra', 'Nové Zámky', 'Šaľa', 'Topoľčany',
        'Zlaté Moravce', 'Bánovce nad Bebravou', 'Ilava', 'Myjava', 'Nové Mesto nad Váhom', 'Partizánske', 'Považská Bystrica', 'Prievidza', 'Púchov', 'Trenčín'}
G['zap-slovensko'] = {i for i in SK if J[i]['n'] in Z_SK or J[i].get('puv') in Z_SK}
G['podkarpatska'] = {i for i in vse if J[i]['v'] == 'Ukraine' and J[i]['n'].startswith('Transcarpathia')}
HU = NE('Hungary')
SEDM = ('Satu Mare', 'Arad', 'Bihor', 'Maramures', 'Cluj', 'Bistrita-Nasaud', 'Salaj', 'Hunedoara', 'Covasna', 'Brasov', 'Sibiu', 'Mures', 'Harghita', 'Alba')
SEDMIHRADSKO = NE('Romania', *SEDM)
G['banat'] = NE('Romania', 'Timis', 'Caras-Severin') | NE('Republic of Serbia', 'Severno-Banatski', 'Srednje-Banatski', 'Južno-Banatski')
BACKA = NE('Republic of Serbia', 'Severno-Backi', 'Zapadno-Backi', 'Južno-Backi', 'Sremski')
DALM = ('Zadarska', 'Šibensko-Kninska', 'Splitsko-Dalmatinska', 'Dubrovacko-Neretvanska')
G['dalmacie'] = NE('Croatia', *DALM)
CHORV = NE('Croatia') - G['dalmacie'] - G['istrie']
HU_ZAP = HU & kde('NE', 'Hungary', ('Gyor-Moson-Sopron', 'Sopron', 'Gyôr', 'Vas', 'Szombathely', 'Zala', 'Zalaegerszeg', 'Nagykanizsa', 'Komárom-Esztergom', 'Tatabánya', 'Veszprém'))
HU_KRAL_V = kde('NE', 'Hungary', ('Szabolcs-Szatmár-Bereg', 'Nyíregyháza', 'Borsod-Abaúj-Zemplén', 'Miskolc'))
HR_KRAL = kde('NE', 'Croatia', ('Zagrebacka', 'Grad Zagreb', 'Krapinsko-Zagorska', 'Varaždinska', 'Medimurska', 'Koprivničko-Križevačka', 'Karlovacka', 'Primorsko-Goranska'))
G['kral-uhry'] = HU_ZAP | HR_KRAL | HU_KRAL_V
UHRY_VSE = HU | SK | G['podkarpatska'] | SEDMIHRADSKO | G['banat'] | BACKA | CHORV | G['prekmurje'] | G['burgenland']
G['uhry'] = UHRY_VSE - G['kral-uhry'] - G['banat'] - SK - G['podkarpatska'] - G['burgenland'] - G['prekmurje']
G['panonie'] = kde('NE', 'Hungary', ('Gyor-Moson-Sopron', 'Sopron', 'Gyôr', 'Vas', 'Szombathely', 'Zala', 'Zalaegerszeg', 'Nagykanizsa', 'Komárom-Esztergom', 'Tatabánya', 'Veszprém', 'Fejér', 'Székesfehérvár', 'Dunaújváros', 'Somogy', 'Kaposvár', 'Tolna', 'Szekszárd', 'Baranya', 'Pécs')) | G['burgenland'] | G['prekmurje']
G['halic-1772'] = ((P('małopolskie') - G['miechovsko'] - G['krakov-mesto']) | P('śląskie', 'żywiecki') | P('podkarpackie')) | NE('Ukraine', "L'viv", "Ternopil'", "Ivano-Frankivs'k")
G['halic'] = (P('podkarpackie') - G['podkarpatsko-zapad']) | NE('Ukraine', "L'viv", "Ternopil'", "Ivano-Frankivs'k")
G['bukovina'] = NE('Ukraine', 'Chernivtsi') | NE('Romania', 'Suceava')
G['bosna'] = NE('Bosnia and Herzegovina')

# ---- Rok 1938: obec patří tam, kam padl její střed podle dobové hranice, a pak kontrola podle měst
hb = shapely.unary_union([shape(f['geometry']).buffer(0) for f in json.load(open(f'{DATA}/hb_1938.json'))['features'] if f['properties'].get('NAME') == 'Czechoslovakia'])
uvnitr = v_obrysu(hb)
NEM38 = {'Litoměřice': 'CZ0423', 'Lovosice': 'CZ0423', 'Podbořany': 'CZ0424', 'Žatec': 'CZ0424', 'Postoloprty': 'CZ0424', 'Kadaň': 'CZ0422', 'Chomutov': 'CZ0422', 'Most': 'CZ0425', 'Teplice': 'CZ0426', 'Duchcov': 'CZ0426', 'Bílina': 'CZ0426', 'Ústí nad Labem': 'CZ0427', 'Děčín': 'CZ0421',
         'Stříbro': 'CZ0327', 'Tachov': 'CZ0327', 'Planá': 'CZ0327', 'Dobřany': 'CZ0324', 'Stod': 'CZ0324', 'Horšovský Týn': 'CZ0321', 'Kašperské Hory': 'CZ0322', 'Vimperk': 'CZ0315', 'Prachatice': 'CZ0315', 'Volary': 'CZ0315', 'Český Krumlov': 'CZ0312', 'Kaplice': 'CZ0312', 'Nová Bystřice': 'CZ0313', 'Slavonice': 'CZ0313',
         'České Velenice': 'CZ0313', 'Znojmo': 'CZ0647', 'Moravský Krumlov': 'CZ0647', 'Mikulov': 'CZ0644', 'Břeclav': 'CZ0644', 'Valtice': 'CZ0644', 'Hustopeče': 'CZ0644', 'Pohořelice': 'CZ0643', 'Moravská Třebová': 'CZ0533', 'Svitavy': 'CZ0533', 'Lanškroun': 'CZ0534', 'Šternberk': 'CZ0712', 'Uničov': 'CZ0712', 'Moravský Beroun': 'CZ0712',
         'Zábřeh': 'CZ0715', 'Šumperk': 'CZ0715', 'Mohelnice': 'CZ0715', 'Nový Jičín': 'CZ0804', 'Příbor': 'CZ0804', 'Kopřivnice': 'CZ0804', 'Štramberk': 'CZ0804', 'Bílovec': 'CZ0804', 'Fulnek': 'CZ0804', 'Odry': 'CZ0804', 'Opava': 'CZ0805', 'Trutnov': 'CZ0525', 'Vrchlabí': 'CZ0525', 'Broumov': 'CZ0523', 'Liberec': 'CZ0513',
         'Jablonec nad Nisou': 'CZ0512', 'Česká Lípa': 'CZ0511', 'Doksy': 'CZ0511', 'Rokytnice v Orlických horách': 'CZ0524', 'Kraslice': 'CZ0413', 'Jesenice': 'CZ020C',
         'Nýrsko': 'CZ0322', 'Železná Ruda': 'CZ0322', 'Hartmanice': 'CZ0322', 'Poběžovice': 'CZ0321', 'Bělá nad Radbuzou': 'CZ0321', 'Holýšov': 'CZ0321', 'Nýřany': 'CZ0325', 'Úštěk': 'CZ0423', 'Štětí': 'CZ0423', 'Dubá': 'CZ0511', 'Mimoň': 'CZ0511', 'Hodkovice nad Mohelkou': 'CZ0513', 'Rokytnice nad Jizerou': 'CZ0514',
         'Tanvald': 'CZ0512', 'Hostinné': 'CZ0525', 'Teplice nad Metují': 'CZ0523', 'Králíky': 'CZ0534', 'Štíty': 'CZ0715', 'Klimkovice': 'CZ0806', 'Studénka': 'CZ0804', 'Nové Hrady': 'CZ0311', 'Vranov nad Dyjí': 'CZ0647', 'Miroslav': 'CZ0647', 'Hrušovany nad Jevišovkou': 'CZ0647', 'Lednice': 'CZ0644', 'Březová nad Svitavou': 'CZ0533',
         'Potštát': 'CZ0714', 'Vyšší Brod': 'CZ0312', 'Horní Planá': 'CZ0312'}
CS38 = {'Terezín': 'CZ0423', 'Roudnice nad Labem': 'CZ0423', 'Louny': 'CZ0424', 'Plzeň': 'CZ0323', 'Domažlice': 'CZ0321', 'Klatovy': 'CZ0322', 'Sušice': 'CZ0322', 'České Budějovice': 'CZ0311', 'Netolice': 'CZ0315', 'Jindřichův Hradec': 'CZ0313', 'Třeboň': 'CZ0313', 'Dačice': 'CZ0313', 'Telč': 'CZ0632', 'Jihlava': 'CZ0632', 'Moravské Budějovice': 'CZ0634',
        'Ivančice': 'CZ0643', 'Židlochovice': 'CZ0643', 'Brno': 'CZ0642', 'Vyškov': 'CZ0646', 'Hodonín': 'CZ0645', 'Boskovice': 'CZ0641', 'Letovice': 'CZ0641', 'Polička': 'CZ0533', 'Litomyšl': 'CZ0533', 'Česká Třebová': 'CZ0534', 'Ústí nad Orlicí': 'CZ0534', 'Žamberk': 'CZ0534', 'Olomouc': 'CZ0712', 'Litovel': 'CZ0712', 'Konice': 'CZ0713', 'Prostějov': 'CZ0713',
        'Přerov': 'CZ0714', 'Hranice': 'CZ0714', 'Lipník nad Bečvou': 'CZ0714', 'Frenštát pod Radhoštěm': 'CZ0804', 'Ostrava': 'CZ0806', 'Frýdek-Místek': 'CZ0802', 'Náchod': 'CZ0523', 'Dvůr Králové nad Labem': 'CZ0525', 'Úpice': 'CZ0525', 'Jaroměř': 'CZ0523', 'Jilemnice': 'CZ0514', 'Semily': 'CZ0514', 'Turnov': 'CZ0514', 'Železný Brod': 'CZ0512', 'Rychnov nad Kněžnou': 'CZ0524',
        'Mnichovo Hradiště': 'CZ0207', 'Mělník': 'CZ0206', 'Rakovník': 'CZ020C', 'Police nad Metují': 'CZ0523', 'Hronov': 'CZ0523', 'Letohrad': 'CZ0534', 'Vysoké Mýto': 'CZ0534', 'Lomnice nad Popelkou': 'CZ0514', 'Kralovice': 'CZ0325', 'Plasy': 'CZ0325', 'Přeštice': 'CZ0324', 'Blovice': 'CZ0324', 'Horažďovice': 'CZ0322', 'Trhové Sviny': 'CZ0311', 'Lišov': 'CZ0311',
        'Jemnice': 'CZ0634', 'Oslavany': 'CZ0643', 'Klobouky u Brna': 'CZ0644', 'Bystré': 'CZ0533', 'Kostelec nad Orlicí': 'CZ0524', 'Dobruška': 'CZ0524', 'Kunžak': 'CZ0313', 'Bělá pod Bezdězem': 'CZ0207', 'Libochovice': 'CZ0423', 'Bučovice': 'CZ0646'}
# okresy celé na jedné straně
CELE_CS = okr('CZ0100', 'CZ0201', 'CZ0202', 'CZ0203', 'CZ0204', 'CZ0205', 'CZ0208', 'CZ0209', 'CZ020A', 'CZ020B', 'CZ0314', 'CZ0316', 'CZ0317', 'CZ0326', 'CZ0521', 'CZ0522', 'CZ0531', 'CZ0532', 'CZ0631', 'CZ0633', 'CZ0635', 'CZ0641', 'CZ0642', 'CZ0645', 'CZ0721', 'CZ0722', 'CZ0723', 'CZ0724', 'CZ0323')
CELE_NEM = okr('CZ0411', 'CZ0412', 'CZ0413', 'CZ0421', 'CZ0422', 'CZ0425', 'CZ0426', 'CZ0427', 'CZ0711', 'CZ0801', 'CZ0805')
kod = {(J[i]['n'], J[i]['v']): i for i in CZ}
sud = {i for i in CZ if i not in uvnitr}
chyby = [n for n, o in NEM38.items() if (n, o) in kod and kod[n, o] not in sud] + [n + '*' for n, o in CS38.items() if (n, o) in kod and kod[n, o] in sud]
print('město jinak než ve skutečnosti (před opravou):', chyby, '| nenalezeno:', [n for n, o in {**NEM38, **CS38}.items() if (n, o) not in kod])
json.dump({'sud': sorted(sud), 'chyby': chyby}, open(f'{DATA}/sudety0.json', 'w'))
# oprava: okolí chybně zařazeného města (obce blíž k němu než k nejbližšímu správně zařazenému městu, nejvýš 14 km)
body = {i: (LON[i] * math.cos(math.radians(49.8)) * 111.3, LAT[i] * 111.3) for i in CZ}
vz = lambda a, b: math.hypot(body[a][0] - body[b][0], body[a][1] - body[b][1])
mesta = {kod[k]: True for k in NEM38.items() if k in kod} | {kod[k]: False for k in CS38.items() if k in kod}
for i in CZ:
    m = min(mesta, key=lambda q: vz(i, q))
    if mesta[m] != (m in {x for x in sud}) and vz(i, m) < 14:
        (sud.add if mesta[m] else sud.discard)(i) if i != m else None
for m, nem in mesta.items():
    (sud.add if nem else sud.discard)(m)
sud = (sud | CELE_NEM) - CELE_CS
# souvislá hranice: žádné ostrůvky uvnitř druhé strany a obec obklopená druhou stranou se k ní přidá
hrany = collections.Counter()
for a, b in ((R[:, :-1], R[:, 1:]), (R[:-1], R[1:])):
    m = a != b
    dv, po = np.unique(np.minimum(a[m], b[m]).astype(np.int64) * N + np.maximum(a[m], b[m]), return_counts=True)
    for k, n in zip(dv.tolist(), po.tolist()): hrany[k // N, k % N] += n
sousedi = collections.defaultdict(dict)
for (a, b), n in hrany.items(): sousedi[a][b] = sousedi[b][a] = n
pevne = set(mesta) | CELE_CS | CELE_NEM
for _ in range(3):
    for i in CZ - pevne:
        ven = sum(n for j, n in sousedi[i].items() if j in CZ and (j in sud) != (i in sud)); vse_ = sum(n for j, n in sousedi[i].items() if j in CZ)
        if ven > 0.62 * vse_: (sud.discard if i in sud else sud.add)(i)
def celky(mn):
    zb, out = set(mn), []
    while zb:
        f = [zb.pop()]; c = set(f)
        while f:
            for j in sousedi[f.pop()]:
                if j in zb: zb.discard(j); c.add(j); f.append(j)
        out.append(c)
    return sorted(out, key=len, reverse=True)
for c in celky(CZ - sud)[1:]: sud |= c                       # ostrůvky protektorátu v pohraničí
for c in celky(sud):                                          # kus pohraničí, který se nedotýká hranice státu
    if len(c) < 8 or not any(j not in CZ for i in c for j in sousedi[i]): sud -= c
print('města po opravě jinak:', [J[m]['n'] for m, nem in mesta.items() if (m in sud) != nem])
G['sudety'] = sud - G['zaolzi']
G['protektorat'] = CZ - G['sudety'] - G['zaolzi']
km2 = lambda mn: sum(poc[i] for i in mn) / Q ** 2 * (6371.0072 / MER) ** 2
print(f"kontrola rozlohy: protektorát {km2(G['protektorat']):.0f} km² (skutečnost 48 959), odtržené pohraničí {km2(G['sudety']):.0f} km² (skutečnost asi 28 900), Česko {km2(CZ):.0f} km² (78 871)")
# Jih Slovenska po první vídeňské arbitráži: celé okresy, u zbytku obrys
JIH = {'Dunajská Streda', 'Komárno', 'Galanta', 'Šaľa', 'Nové Zámky', 'Senec', 'Lučenec', 'Košice I', 'Košice II', 'Košice III', 'Košice IV', 'Veľký Krtíš'}
G['jizni-slovensko'] = {i for i in SK if J[i]['n'] in JIH or 'puv' in J[i]} | {i for i in G['podkarpatska'] if 'puv' in J[i]}

# ================================================================ sousedé v čase
PL = kde('PL')
SL = G['dolni-slezsko'] | G['svidnicko'] | G['horni-slezsko'] | G['tesinsko-pl'] | G['kladsko'] | G['krosensko'] | LUZ_PL | P('lubuskie', 'żarski')
ZACH, POM, KUJ, WM = P('zachodniopomorskie'), P('pomorskie'), P('kujawsko-pomorskie'), P('warmińsko-mazurskie')
POM_ZAP = P('pomorskie', 'Słupsk', 'słupski', 'lęborski', 'bytowski')
CHELMNO = P('kujawsko-pomorskie', 'chełmiński', 'grudziądzki', 'Grudziądz', 'toruński', 'Toruń', 'wąbrzeski', 'brodnicki', 'golubsko-dobrzyński')
WARMIE = P('warmińsko-mazurskie', 'braniewski', 'lidzbarski', 'Olsztyn', 'olsztyński', 'Elbląg', 'elbląski', 'nowomiejski')
KALIN = NE('Russia', 'Kaliningrad') if any(J[i]['v'] == 'Russia' and J[i]['n'] == 'Kaliningrad' for i in vse) else {i for i in vse if J[i]['v'] == 'Russia' and LON[i] < 23}
KLAIP = NE('Lithuania', 'Klaipedos')
UA, BY, LT = NE('Ukraine'), NE('Belarus'), NE('Lithuania')
UA_HAL = NE('Ukraine', "L'viv", "Ternopil'", "Ivano-Frankivs'k"); UA_VOL = NE('Ukraine', 'Volyn', 'Rivne')
PL_RUS = P('podkarpackie') - G['podkarpatsko-zapad'] - P('podkarpackie', 'Rzeszów', 'rzeszowski', 'strzyżowski', 'łańcucki', 'jasielski', 'Krosno', 'krośnieński')
CHELM = P('lubelskie', 'Chełm', 'chełmski', 'hrubieszowski', 'tomaszowski', 'krasnostawski', 'zamojski', 'włodawski', 'bialski', 'Biała Podlaska')
PODLASI = Pb('podlaskie', 'łomżyński', 'Łomża', 'zambrowski', 'kolneński', 'grajewski', 'wysokomazowiecki')
# Prusko 1815–1918 a Německo 1920–1938 na území dnešního Polska
WLKP_RUS = P('wielkopolskie', 'Kalisz', 'kaliski', 'Konin', 'koniński', 'kolski', 'turecki', 'słupecki'); KUJ_RUS = P('kujawsko-pomorskie', 'Włocławek', 'włocławski', 'lipnowski', 'rypiński', 'radziejowski', 'aleksandrowski')
PRUS_1815 = ZACH | P('lubuskie') | P('dolnośląskie') | P('opolskie') | P('śląskie', *SL_HS) | POM | WM | (KUJ - KUJ_RUS) | (P('wielkopolskie') - WLKP_RUS)
NEM_1920 = ZACH | P('lubuskie') | P('dolnośląskie') | P('opolskie') | P('śląskie', 'Gliwice', 'gliwicki', 'Zabrze', 'Bytom', 'raciborski') | P('wielkopolskie', 'złotowski', 'pilski', 'czarnkowsko-trzcianecki') \
    | POM_ZAP | P('pomorskie', 'człuchowski', 'malborski', 'sztumski', 'kwidzyński') | (WM - P('warmińsko-mazurskie', 'działdowski', 'nowomiejski'))
GDANSK = P('pomorskie', 'Gdańsk', 'Sopot', 'gdański', 'nowodworski')
RAK_1846 = (P('małopolskie') - G['miechovsko']) | P('śląskie', 'Jaworzno', 'żywiecki') | G['tesinsko-pl'] | P('podkarpackie')
P1772_P = (POM - P('pomorskie', 'Gdańsk')) | WM | CHELMNO - P('kujawsko-pomorskie', 'Toruń') | P('kujawsko-pomorskie', 'Bydgoszcz', 'bydgoski', 'nakielski', 'sępoleński', 'tucholski', 'świecki', 'żniński', 'inowrocławski', 'mogileński') | P('wielkopolskie', 'złotowski', 'pilski', 'chodzieski', 'czarnkowsko-trzcianecki', 'wągrowiecki')
MAZ = P('mazowieckie')
MAZ_1793 = {i for i in MAZ if LON[i] < 20.35 and LAT[i] > 51.8} ; MAZ_1795R = {i for i in MAZ if LAT[i] < 52.05 or (LAT[i] < 52.52 and LON[i] > 21.35)} - MAZ_1793
P1793_P = P('wielkopolskie') | KUJ | P('łódzkie') | ZAGLEBI | POM | MAZ_1793
DE = {i for i in vse if J[i]['z'] in ('DEg', 'DEk')}
ds = lambda i: J[i]['k'][:2]
SASKO = {i for i in DE if ds(i) == '14'}; BB = {i for i in DE if ds(i) in ('12', '11')}
OL_NEM, LL_NEM = (G['budysinsko'] | G['zhorelecko'] | G['zitavsko']) & DE, G['dolni-luzice'] & DE
OL_PRUS = B('14626', 'Görlitz', 'Niesky', 'Rothenburg/O.L.', 'Weißwasser/O.L.', 'Bad Muskau', 'Boxberg/O.L.', 'Rietschen', 'Krauschwitz i.d. O.L.', 'Reichenbach/O.L.', 'Schöpstal', 'Königshain', 'Markersdorf', 'Waldhufen', 'Vierkirchen', 'Hohendubrau', 'Mücka', 'Kreba-Neudorf', 'Quitzdorf am See',
              'Kodersdorf', 'Horka', 'Neißeaue', 'Hähnichen', 'Trebendorf', 'Groß Düben', 'Gablenz', 'Schleife', 'Weißkeißel') | B('14625', 'Hoyerswerda', 'Lauta', 'Elsterheide', 'Spreetal', 'Lohsa', 'Wittichenau', 'Bernsdorf')
WITT = kde('DEk', '15', ('Wittenberg',))
ALTMARK = kde('DEk', '15', ('Stendal', 'Altmarkkreis Salzwedel'))
SASKO_K = (SASKO - OL_NEM) | (SAS_BB - LL_NEM - RUHLAND) | BELZIG | WITT          # Míšeňsko a kurfiřtské Sasko do 1815
BRAN = G['braniborsko'] & DE
OPF = kde('DEg', '093'); OBB = {i for i in DE if J[i]['k'][:3] in ('091', '092')}
BAVOR = {i for i in DE if ds(i) == '09'}
AT = {i for i in vse if J[i]['z'] == 'AT'}
RO, IT, BA, RS = NE('Romania'), NE('Italy'), NE('Bosnia and Herzegovina'), NE('Republic of Serbia')
JUG = SI | NE('Croatia') | BA | RS | NE('Montenegro') | NE('Kosovo')
VLAD = {'France': 'francie', 'Belgium': 'belgie', 'Netherlands': 'nizozemi', 'Luxembourg': 'lucembursko', 'Denmark': 'dansko', 'Sweden': 'svedsko', 'Switzerland': 'svycarsko', 'Liechtenstein': 'svycarsko', 'Italy': 'italie', 'San Marino': 'italie', 'Monaco': 'francie', 'Bulgaria': 'bulharsko', 'Romania': 'rumunsko',
        'Hungary': 'madarsko', 'Moldova': 'moldavsko', 'Latvia': 'lotyssko', 'Lithuania': 'litva', 'Belarus': 'belorusko', 'Ukraine': 'ukrajina', 'Russia': 'rusko', 'Slovenia': 'slovinsko', 'Croatia': 'chorvatsko', 'Bosnia and Herzegovina': 'bosna', 'Republic of Serbia': 'srbsko', 'Montenegro': 'cernahora', 'Kosovo': 'kosovo'}

KL = {  # jména z databáze Cliopatria → naše skupiny
    'rise': ['Kingdom of the Franks', 'Carolingian Empire', 'East Franks', 'Kingdom of Germany', 'Holy Roman Empire', 'Holy Roman Empire Minor States', 'Merovingian Empire', 'Bavarians', 'Kingdom of Alamannia', 'Duchy of Thuringia', 'Lotharingia', 'House of Hohenstaufen', 'House of Wittelsbach', 'Duchy of Bavaria', 'House of Ascania', 'Electorate of Trier',
             'House of Luxembourg', 'Magna Frisia', 'Frisians', 'Margraviate of Brandenburg', 'Electorate of Brandenburg', 'Electorate of Saxony', 'Electorate of Hanover', 'Duchy of Luxembourg', 'County of Brabant', 'Duchy of Lorraine', 'Electorate of Württemberg', 'Electorate of Hesse', 'Electorate of Baden', 'Electorate of Salzburg', 'Duchy of Milan', 'Savoy', 'Union of Utrecht', 'Spanish Netherlands', 'Free County of Burgundy', 'Duchy of Styria', 'Carantania', 'Patriarchate of Aquileia'],
    'francie': ['West Franks', 'Kingdom of France', 'French First Republic', 'French Directory', 'French Consulate', 'First French Empire', 'Bourbon Kingdom of France', 'French Second Republic', 'Second French Empire', 'French Third Republic', 'Aquitaine', 'Dauphiné', 'House of Valois-Anjou', 'Vichy France', 'French Fourth Republic', 'French Fifth Republic'],
    'burgundsko': ['Duchy of Burgundy', 'Upper Burgundy', 'Lower Burgundy', 'Kingdom of Lower Burgundy', 'Kingdom of Arles'],
    'italie': ['Kingdom of the Lombards', 'Kingdoms of the Lombards', 'Papal States', 'Duchy of Spoleto', 'Republic of Florence', 'Republic of Genoa', 'Duchy of Savoy', 'County of Savoy', 'House of Savoy', 'Kingdom of Sardinia', 'Grand Duchy of Tuscany', 'Cisalpine Republic', 'Cispadane Republic', 'Italian Republic (Napoleonic)', 'Kingdom of Etruria', 'Kingdom of Italy (Napoleonic)', 'Kingdom of Italy', 'Duchy of Parma and Piacenza', 'Duchy of Modena and Reggio', 'Ambrosian Republic', 'Republic of Italy'],
    'benatky': ['Republic of Venice'], 'avari': ['Avar Khaganate'], 'byzanc': ['Byzantine Empire', 'Eastern Roman Empire'], 'bulharsko': ['First Bulgarian Empire', 'Second Bulgarian Empire', 'Despotate of Vidin', 'Principality of Bulgaria', 'Kingdom of Bulgaria'],
    'chorvatsko': ['Duchy of Croatia', 'Kingdom of Croatia'], 'srbsko': ['Principality of Serbia', 'Grand Principality of Serbia', 'Kingdom of Serbia', 'Serbian Empire', 'Moravian Serbia', 'Serbian Despots', 'Kingdom of Syrmia', 'Great Principality of Duklja', 'Kingdom of Duklja'],
    'bosna': ['Banate of Bosnia', 'Kingdom of Bosnia'], 'rus': ["Kievan Rus'", 'Principality of Volhynia', 'Principality of Kiev', 'Principality of Peremyshl', 'Principality of Polotsky', 'Principality of Terebovlia', 'Principality of Minsk', 'Principality of Halych', 'Principality of Turov and Pinsk', 'Halych-Volhynia occupation', 'Principality of Galicia-Volhynia', 'Kingdom of Galicia-Volhynia', 'Principality of Pinsk'],
    'litva': ['Grand Duchy of Lithuania'], 'polsko': ['Kingdom of Poland', 'Polish-Lithuanian Commonwealth', 'Duchy of Warsaw', 'House of Jagiellon', 'Pro-Swedish Poland', 'Poles'], 'uhry': ['Kingdom of Hungary', 'Principality of Hungary'], 'osmani': ['Ottoman Empire'],
    'valassko': ['Principality of Wallachia'], 'moldavsko': ['Principality of Moldavia'], 'rumunsko': ['United Principalities of Moldavia and Wallachia', 'Kingdom of Romania'], 'sedmihradsko': ['Principality of Transylvania', 'Eastern Hungarian Kingdom'], 'dansko': ['Kingdom of Denmark', 'North Sea Empire', 'Denmark-England', 'Kalmar Union', 'Denmark-Norway', 'Denmark'],
    'svedsko': ['Kingdom of Sweden', 'Swedish Empire', 'United Kingdoms of Sweden and Norway'], 'rusko': ['Russian Empire', 'Tsardom of Russia'], 'horda': ['Golden Horde', 'Mongol Empire'], 'svycarsko': ['Swiss Confederation', 'Helvetic Republic'], 'prusko': ['Brandenburg-Prussia', 'Kingdom of Prussia', 'Duchy of Prussia'],
    'habs': ['Habsburg Monarchy', 'House of Habsburg', 'Austrian Empire', 'Austria-Hungary'], 'nizozemi': ['Dutch Republic', 'Batavian Republic', 'Sovereign Principality of the United Netherlands', 'Netherlands'], 'belgie': ['Kingdom of Belgium'], 'spanelsko': ['Kingdom of Spain', 'Iberian Union'], 'rad': ['Teutonic Order'],
    'nemstaty': ['German Confederation', 'Kingdom of Hanover', 'Duchy of Nassau', 'Grand Duchy of Baden', 'Duchy of Oldenburg', 'Principality of Regensberg', 'Kingdom of Württemberg', 'Kingdom of Bavaria', 'Duchy of Mecklenburg', 'Grand Duchy of Hesse', 'Kingdom of Saxony', 'Grand Duchy of Berg', 'Kingdom of Westphalia', 'Confederation of the Rhine', 'Grand Duchy of Würzburg', 'Duchy of Brunswick', 'Grand Duchy of Saxe-Weimar-Eisenach', 'Saxe-Coburg and Gotha', 'Duchy of Holstein', 'North German Confederation', 'Electorate of Hesse'],
}
NAZEV = {n: k for k, v in KL.items() for n in v}
print('nacitam cliopatria')
clio = [f for f in json.load(open(CLIO))['features'] if f['properties']['ToYear'] >= 600 and f['properties']['Type'] == 'POLITY' and not f['properties']['Name'].startswith('(')]
Rm = R[::3, ::3]; qm = Q / 3
def z_clio(rok):
    img = np.zeros(Rm.shape, np.uint8); kl = [None]
    for f in sorted((f for f in clio if f['properties']['FromYear'] <= rok <= f['properties']['ToYear'] and f['properties']['Name'] in NAZEV), key=lambda f: -f['properties']['Area']):
        g = f['geometry']; ks = []
        for p in ([g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']):
            for r in p:
                r = np.asarray(r)
                if r[:, 0].max() < -12 or r[:, 0].min() > 60 or r[:, 1].max() < 25: continue
                ks.append(np.round((promitni(r) + OKRAJ) * qm * 16).astype(np.int32))
        if ks:
            kl.append(NAZEV[f['properties']['Name']]); cv2.fillPoly(img, ks, len(kl) - 1, shift=4)
    M = len(kl)
    h = np.bincount(Rm.ravel().astype(np.int64) * M + img.ravel(), minlength=N * M).reshape(N, M)
    v = h.argmax(1); pod = h[np.arange(N), v] / np.maximum(1, h.sum(1))
    # bez majitele jen tehdy, když to platí o většině jednotky
    h2 = h.copy(); h2[:, 0] = 0
    return [kl[v[i]] if v[i] else (kl[h2[i].argmax()] if h2[i].max() > 0.42 * h[i].sum() else None) for i in range(N)]

def sousede(y):
    o = list(CL[y]) if y < 1918 else [None] * N
    def dej(mn, kdo):
        for i in mn: o[i] = kdo
    RO_VNE = RO - SEDMIHRADSKO - G['banat'] - G['bukovina']; MOLD = {i for i in RO_VNE if LAT[i] > 45.6 and LON[i] > 26.2} | NE('Moldova')
    if y < 962:
        for i in DE | AT | SI | IT:
            if o[i] == 'francie': o[i] = 'rise'
    for i in DE:
        if o[i] is None and (y >= 800 or LAT[i] < 50.6): o[i] = 'rise'
        if o[i] == 'polsko': o[i] = 'rise'
        if o[i] == 'habs' and ds(i) != '08': o[i] = 'rise'
    if y < 1310:
        for i in RO_VNE | NE('Moldova'):
            if o[i] in ('rus', 'uhry'): o[i] = None
    if 1363 <= y < 1859: dej(RO_VNE, 'valassko'); dej(MOLD, 'moldavsko')
    if 1812 <= y < 1918: dej(NE('Moldova'), 'rusko')
    if 1859 <= y < 1918: dej(RO_VNE, 'rumunsko')
    if y >= 1871:
        for i in NE('France'):
            if o[i] is None: o[i] = 'nemecko'
    nem_vych = OL_NEM | LL_NEM | SASKO_K | BRAN | JUTERBOG | ALTMARK
    # ---------------- 20. a 21. století: dnešní státy a mírové smlouvy
    if y >= 1918:
        for i in vse:
            z = J[i]['z']; o[i] = {'CZ': 'cz', 'SK': 'slovensko', 'PL': 'polsko', 'AT': 'rakousko', 'DEg': 'nemecko', 'DEk': 'nemecko'}.get(z) or VLAD.get(J[i]['v'], 'ostatni')
        if y < 1992: dej(JUG, 'jugoslavie')
        if y < 1991: dej(UA | BY | LT | KALIN | NE('Moldova') | NE('Latvia') | NE('Russia'), 'sssr')
        if 1949 <= y < 1990:
            dej(DE, 'srn'); dej({i for i in DE if ds(i) in ('11', '12', '13', '14', '15', '16')}, 'ndr')
        if y < 1945:
            dej(LT, 'litva'); dej(NE('Latvia'), 'lotyssko'); dej(NEM_1920 | KALIN, 'nemecko'); dej(GDANSK, 'gdansk')
            dej(NE('Ukraine', 'Chernivtsi') | NE('Moldova'), 'rumunsko'); dej(UA_HAL | UA_VOL | NE('Belarus', 'Brest', 'Grodno') | NE('Lithuania', 'Vilniaus'), 'polsko')
            dej(G['gorice'] | G['istrie'] | NE('Croatia', 'Zadarska') - NE('Croatia', 'Zadarska'), 'italie'); dej(G['podkarpatska'], 'csr')
        if y < 1920: dej(G['hlucinsko'], 'nemecko'); dej(G['valticko'] | G['vitorazsko'], 'rakousko'); dej(G['burgenland'], 'madarsko')
        if 1938 <= y < 1945:
            dej(AT, 'nemecko'); dej(G['jizni-slovensko'], 'madarsko')
            if y >= 1938: dej(G['sudety'], 'nemecko'); dej(G['zaolzi'], 'polsko')
        if 1939 <= y < 1945:
            dej(G['zaolzi'], 'nemecko'); dej(G['protektorat'], 'nemecko'); dej(G['podkarpatska'], 'madarsko'); dej(GDANSK | KLAIP, 'nemecko')
            dej(PL - NEM_1920 - GDANSK, 'gg')
            dej(P('wielkopolskie') | KUJ | POM | P('śląskie') | WM | P('mazowieckie', 'płocki', 'Płock', 'ciechanowski', 'żuromiński', 'mławski', 'sierpecki', 'płoński', 'makowski', 'przasnyski', 'pułtuski') | P('łódzkie', 'Łódź', 'kutnowski', 'łęczycki', 'zgierski', 'sieradzki', 'wieluński', 'zduńskowolski', 'poddębicki', 'pabianicki', 'łaski', 'wieruszowski')
                | P('małopolskie', 'chrzanowski', 'olkuski', 'oświęcimski', 'wadowicki'), 'nemecko')
            dej(UA_HAL | UA_VOL | BY | LT - KLAIP, 'sssr')
        return o
    # ---------------- západ a sever: Německo
    if y < 929: dej(SASKO_K - WITT | OL_NEM | LL_NEM | BRAN | JUTERBOG | BELZIG | WITT | {i for i in DE if ds(i) == '13'} | B('14') , None)
    elif y < 965: dej(SASKO_K | JUTERBOG, 'rise'); dej(OL_NEM | LL_NEM, None); dej(BRAN - ALTMARK, None)
    if 965 <= y: 
        dej(SASKO_K, 'misen' if y < 1423 else 'sasko'); dej(JUTERBOG, 'rise')
        dej(OL_NEM, 'misen' if y < 1158 else 'cz' if y < 1253 else 'branib' if y < 1319 else 'cz'); dej(G['zhorelecko'] & DE, 'svidnicko') if 1319 <= y < 1329 else None; dej(G['zitavsko'], 'misen' if y < 1158 else 'cz' if y < 1319 or y >= 1346 else 'svidnicko'); dej(LL_NEM, 'misen' if y < 1304 else 'branib' if y < 1367 else 'cz')
        dej(BRAN - ALTMARK, None if 983 <= y < 1157 else 'rise'); dej(ALTMARK, 'rise')
        if y >= 1157: dej(BRAN, 'branib')
        if 1635 <= y: dej(OL_NEM | LL_NEM, 'sasko')
        dej(OBB | OPF, 'bavorsko')
        if 1329 <= y < 1628: dej(OPF, 'falc')
        if y < 1322: dej(G['chebsko'], 'rise')
        if y < 1775: dej(G['assko'], 'rise')
    else:
        dej(OBB | OPF | G['chebsko'] | G['assko'], 'bavorsko' if y >= 600 else None)
    if y >= 1701: dej(BRAN | (JUTERBOG if y >= 1815 else set()), 'prusko')
    if 1630 <= y < 1648: dej({i for i in DE if o[i] == 'svedsko'}, 'rise')      # švédská okupace za třicetileté války není hranice státu
    if 1806 <= y < 1871:
        dej({i for i in DE if o[i] in ('rise', None)}, 'nemstaty'); dej(BAVOR, 'bavorsko')
        dej(SASKO_K | OL_NEM | LL_NEM, 'sasko'); dej(BRAN | ALTMARK | JUTERBOG, 'prusko')
        if y >= 1815: dej(OL_PRUS | LL_NEM | RUHLAND | (SASKO_K - SASKO), 'prusko')
        dej({i for i in DE if ds(i) == '15' and J[i]['n'] not in ('Dessau-Roßlau', 'Anhalt-Bitterfeld', 'Salzlandkreis')}, 'prusko') if y >= 1815 else None
        if y >= 1866: dej({i for i in DE if ds(i) in ('01', '03', '06') and o[i] == 'nemstaty'}, 'prusko')
    if y >= 1871: dej(DE | NE('France', 'Bas-Rhin', 'Haute-Rhin', 'Moselle') , 'nemecko') if False else dej(DE, 'nemecko')
    # ---------------- Polsko, Prusko, Rus
    vych = PL | KALIN | KLAIP
    if y < 966: dej(vych, None)
    elif y < 1772:
        dej(PL, 'polsko')
        if 1007 <= y < 1121: dej(ZACH | POM, None)
        if y >= 1181: dej(ZACH, 'pomorany'); dej(POM_ZAP, 'pomorany')
        if y < 1240: dej(WM | KALIN | KLAIP, None)
        elif y < 1525: dej(WM | KALIN | KLAIP | CHELMNO, 'rad')
        else: dej(WM | KALIN | KLAIP, 'prusy' if y < 1701 else 'prusko')
        if 1309 <= y < 1466: dej((POM - POM_ZAP) | P('kujawsko-pomorskie', 'świecki', 'tucholski'), 'rad')
        if y >= 1466: dej((POM - POM_ZAP) | CHELMNO | WARMIE, 'polsko')
        if y >= 1250: dej(NEUMARK, 'branib' if y < 1701 else 'prusko'); dej(P('lubuskie', 'słubicki', 'sulęciński'), 'branib' if y < 1701 else 'prusko')
        if y >= 1660: dej(ZACH - P('zachodniopomorskie', 'Szczecin', 'policki', 'goleniowski', 'kamieński', 'Świnoujście') | POM_ZAP, 'branib' if y < 1701 else 'prusko')
        if 1648 <= y < 1720: dej(P('zachodniopomorskie', 'Szczecin', 'policki', 'goleniowski', 'kamieński', 'Świnoujście'), 'svedsko')
        elif y >= 1720: dej(ZACH, 'prusko')
        if 1199 <= y < 1340: dej(UA_HAL | UA_VOL, 'rus')
        if y < 1340: dej(PL_RUS | (CHELM if y < 1387 else set()), 'rus' if y > 980 else None)
        elif y < 1387: dej(CHELM, 'litva')
        dej(PODLASI, None if y < 1000 else 'rus' if y < 1270 else 'litva' if y < 1569 else 'polsko')
        if y >= 1742: dej(SL - G['tesinsko-pl'], 'prusko'); dej(LUZ_PL | P('lubuskie', 'żarski'), 'sasko')
        elif y >= 1327: dej(SL | G['osvetimsko'], 'cz')
        if y >= 1457: dej(G['osvetimsko'], 'polsko')
        if y >= 1482: dej(G['krosensko'], 'branib' if y < 1701 else 'prusko')
        if 1327 <= y < 1368: dej(G['svidnicko'], 'svidnicko')
        if y < 1158: dej(LUZ_PL | P('lubuskie', 'żarski'), 'misen' if y >= 1031 else 'polsko')
        elif y < 1367: dej(P('lubuskie', 'żarski'), 'misen' if y < 1304 else 'branib'); dej(LUZ_PL, 'cz' if y < 1253 else 'branib' if y < 1319 else 'svidnicko' if y < 1329 else 'cz')
        elif 1635 <= y < 1742: dej(LUZ_PL | P('lubuskie', 'żarski'), 'sasko')
        for m, od in ((UA_HAL, 1340), (UA_VOL, 1569)):
            if y >= od: dej(m, 'polsko')
        if 1340 <= y < 1569: dej(UA_VOL | BY | LT - KLAIP, 'litva')
        if 1250 <= y < 1340: dej(LT - KLAIP, 'litva')
        if 1569 <= y: dej(BY | LT - KLAIP | NE('Ukraine', 'Khmel\'nyts\'kyy', 'Vinnytsya', 'Zhytomyr'), 'polsko')
    else:
        dej(PL, 'polsko'); dej(PRUS_1815 & (SL | ZACH | P('lubuskie') | POM_ZAP | NEUMARK | WM - WARMIE), 'prusko'); dej(P1772_P | KALIN | KLAIP | WM, 'prusko')
        dej(LUZ_PL | P('lubuskie', 'żarski'), 'sasko' if y < 1815 else 'prusko'); dej(P('lubuskie', 'wschowski', 'międzyrzecki'), 'polsko' if y < 1793 else 'prusko')
        dej(RAK_1846 - G['krakov-mesto'], 'habs'); dej(UA_HAL | NE('Ukraine', 'Chernivtsi'), 'habs')
        if y < 1793: dej(UA_VOL | BY | LT - KLAIP, 'polsko'); dej(NE('Belarus', 'Vitebsk', 'Mogilev', 'Gomel'), 'rusko'); dej(NE('Ukraine', 'Khmel\'nyts\'kyy', 'Vinnytsya', 'Zhytomyr'), 'polsko')
        elif y < 1795: dej(P1793_P, 'prusko'); dej(UA_VOL, 'polsko'); dej(BY | NE('Ukraine', 'Khmel\'nyts\'kyy', 'Vinnytsya', 'Zhytomyr'), 'rusko'); dej(NE('Belarus', 'Grodno', 'Brest') | LT - KLAIP, 'polsko')
        else:
            dej(UA_VOL | BY | LT - KLAIP | NE('Ukraine', 'Khmel\'nyts\'kyy', 'Vinnytsya', 'Zhytomyr'), 'rusko')
            if y < 1807: dej(P1793_P | (MAZ - MAZ_1795R) | P('podlaskie'), 'prusko'); dej(P('świętokrzyskie') | P('lubelskie') | G['miechovsko'] | G['krakov-mesto'] | MAZ_1795R, 'habs')
            elif y < 1815: dej((P1793_P - P1772_P) | MAZ | P('podlaskie') | P('świętokrzyskie') | P('lubelskie') | G['miechovsko'] | G['krakov-mesto'] | P('kujawsko-pomorskie'), 'varsava'); dej(PODLASI, 'rusko')
            else:
                dej(PL, 'rusko'); dej(PRUS_1815, 'prusko' if y < 1871 else 'nemecko'); dej(RAK_1846, 'habs')
                if y < 1846: dej(G['krakov-mesto'], 'krakov')
        if y >= 1871: dej(KALIN | KLAIP, 'nemecko')
    # ---------------- Rakousy a alpské země
    if y < 796: dej(A('3') | A('9') | A('1') | G['weinviertel'], 'avari'); dej(A('4') | A('5') | A('7'), 'bavorsko'); dej(A('2') | A('6') | SI, 'karantanie')
    elif y < 976: dej(AT - A('1') | STY_SI | G['kransko'], 'rise'); dej(A('8'), 'rise')
    if 907 <= y < 955: dej(A('3') | A('9'), 'uhry')
    if 976 <= y < 1526:
        dej(G['rakousy'], 'rakousy'); dej(G['styrsko'], 'styrsko' if y < 1282 else 'rakousy'); dej(G['korutany'] | G['kransko'], 'korutany' if y < 1335 else 'rakousy'); dej(A('7') | A('8') | NE('Italy', 'Bozen', 'Trento'), 'tyrolsko' if y < 1363 else 'rakousy')
        dej(G['salcbursko'], 'salcbursko'); dej(G['innviertel'], 'bavorsko'); dej(G['gorice'], 'rise' if y < 1382 else 'rakousy')
    if y >= 1526:
        dej(G['rakousy'] | G['styrsko'] | G['korutany'] | G['kransko'] | A('7') | A('8') | NE('Italy', 'Bozen', 'Trento') | G['gorice'], 'habs')
        dej(G['salcbursko'], 'salcbursko' if y < 1805 else 'habs'); dej(G['innviertel'], 'bavorsko' if y < 1779 else 'habs')
        if 1806 <= y < 1814: dej(A('7') | A('8') | G['salcbursko'] | G['innviertel'], 'bavorsko'); dej(G['kransko'] | G['gorice'] | A('2', 'Villach Stadt', 'Villach Land', 'Hermagor', 'Spittal an der Drau'), 'francie')
    # ---------------- Uhry
    if y < 796: dej(HU | SK | G['podkarpatska'], 'avari'); dej(SK - G['zap-slovensko'], None)
    elif y < 896: dej(SK | HU, None); dej(G['panonie'], 'rise'); 
    elif y < 1000: dej(HU | G['burgenland'] | G['prekmurje'] | BACKA | G['banat'], 'uhry'); dej(SK if y >= 907 else set(), 'uhry' if y >= 907 else None)
    elif y < 1526: dej(UHRY_VSE if y >= 1102 else UHRY_VSE - CHORV, 'uhry')
    elif y < 1918:
        KR = SK | G['burgenland'] | G['kral-uhry'] | G['podkarpatska'] | (G['prekmurje'])
        if y < 1541: dej(UHRY_VSE, 'uhry'); dej(KR, 'habs')
        elif y < 1699: dej(UHRY_VSE, 'osmani'); dej(SEDMIHRADSKO, 'sedmihradsko'); dej(NE('Romania', 'Arad'), 'osmani'); dej(KR, 'habs')
        else: dej(UHRY_VSE, 'habs'); dej(G['banat'], 'osmani' if y < 1718 else 'habs')
        dej(G['dalmacie'], 'benatky' if y < 1797 else 'habs') if y >= 1699 else None
        if 1806 <= y < 1814: dej(G['dalmacie'] | G['istrie'], 'francie')
        elif y >= 1797: dej(G['istrie'], 'habs')
        if y >= 1775: dej(G['bukovina'], 'habs')
        if y >= 1878: dej(BA, 'habs')
    # ---------------- české země, když zrovna nepatří k českému státu
    if y < 966: dej(CZ - G['chebsko'] - G['assko'], 'cz')
    else:
        dej(G['cechy'] | G['morava'] | G['opavsko'], 'cz')
        if 1003 <= y < 1029: dej(G['morava'] | G['opavsko'], 'polsko')
        if y < 1327: dej(G['tesinsko'] | G['jesenicko'] | G['hlucinsko'], 'polsko'); dej(G['hlucinsko'], 'cz')
        else: dej(G['tesinsko'] | G['jesenicko'] | G['hlucinsko'], 'cz')
        if y < 1322: dej(G['chebsko'], 'rise')
        else: dej(G['chebsko'], 'cz')
        if y >= 1775: dej(G['assko'], 'cz')
        if y >= 1742: dej(G['hlucinsko'], 'prusko' if y < 1871 else 'nemecko')
        dej(G['valticko'] | G['vitorazsko'], 'habs' if y >= 1526 else 'rakousy' if y >= 976 else o[next(iter(A('3', 'Mistelbach')))])
    return o

ROKY = [600, 700, 796, 833, 870, 884, 896, 907, 929, 955, 965, 976, 990, 1003, 1007, 1029, 1035, 1102, 1121, 1157, 1158, 1181, 1204, 1230, 1240, 1250, 1253, 1261, 1270, 1282, 1304, 1309, 1319, 1322, 1329, 1335, 1340, 1346, 1353, 1363, 1367, 1375, 1387, 1410, 1423, 1445, 1457, 1466, 1482, 1500, 1526, 1541, 1569, 1580, 1600,
        1628, 1635, 1648, 1660, 1680, 1699, 1701, 1718, 1721, 1742, 1772, 1775, 1779, 1793, 1795, 1797, 1799, 1805, 1806, 1807, 1809, 1814, 1815, 1830, 1846, 1859, 1861, 1866, 1871, 1878, 1880, 1908, 1913, 1918, 1920, 1938, 1939, 1945, 1949, 1990, 1991, 1992, 2006]
import pickle
if os.path.exists(f'{DATA}/clio.pkl'): CL = pickle.load(open(f'{DATA}/clio.pkl', 'rb'))
else:
    CL = {y: z_clio(y) for y in ROKY if y < 1918}; pickle.dump(CL, open(f'{DATA}/clio.pkl', 'wb'))
VL = {y: sousede(y) for y in ROKY}
# stejné po sobě jdoucí roky spojit
roky2 = []
for y in ROKY:
    if not roky2 or VL[y] != VL[roky2[-1]]: roky2.append(y)
print('různých stavů sousedů', len(roky2), roky2)

# ================================================================ díly: jednotky se stejnou historií
sk_jm = sorted(G)
podpis = {}
for i in vse:
    podpis[i] = (tuple(k for k in sk_jm if i in G[k]), tuple(VL[y][i] for y in roky2), 'cz' if J[i]['z'] == 'CZ' else 'x')
dily = {s: n + 1 for n, s in enumerate(dict.fromkeys(podpis.values()))}
lut = np.zeros(N, np.uint16)
for i in vse: lut[i] = dily[podpis[i]]
D = lut[R]
print('dílů', len(dily))
# drobečky (pod 1,3 jednotky mapy, asi 2 km²) přidat k největšímu sousedovi
D = rasterio.features.sieve(D, int(1.3 * Q * Q), connectivity=4)
# vodní nádrže a jezírka uvnitř souše pryč (většina přehrad je z 20. století), zůstane jen moře; velká jezera kreslí mapa zvlášť
l, _ = ndimage.label(D == 0); c = np.bincount(l.ravel()); mal = np.isin(l, np.flatnonzero(c < 30000)[1:] if c[0] < 30000 else np.flatnonzero(c < 30000))
i = ndimage.distance_transform_edt(mal | (D == 0), return_distances=False, return_indices=True); D = np.where(mal, D[i[0], i[1]], D)
# drobné oddělené kousky ve vnitrozemí (do 40 km², exklávy dnešních okresů) patří k sousedovi s nejdelší společnou hranicí
cz_dil = np.array([False] + [s[2] == 'cz' for s in dily]); slouceno = 0
for v in np.unique(D):
    if not v: continue
    ys, xs = np.where(D == v); y0, y1, x0, x1 = max(0, ys.min() - 1), ys.max() + 2, max(0, xs.min() - 1), xs.max() + 2
    V = D[y0:y1, x0:x1]; l, n = ndimage.label(V == v); c = np.bincount(l.ravel(), minlength=n + 1)
    for k in range(1, n + 1):
        if c[k] / Q ** 2 * 1.423 > 40: continue
        kus = l == k; okoli = V[ndimage.binary_dilation(kus) & ~kus]
        if not len(okoli) or (okoli == 0).any(): continue
        h, p = np.unique(okoli, return_counts=True); ok = cz_dil[h] == cz_dil[v]
        if ok.any(): V[kus] = h[ok][p[ok].argmax()]; slouceno += 1
print('sloučených drobných kousků', slouceno)
np.save(f'{DATA}/dily.npy', D)
json.dump({'podpisy': [[list(s[0]), list(s[1]), s[2]] for s in dily], 'roky': roky2, 'skupiny': sk_jm}, open(f'{DATA}/dily.json', 'w'), ensure_ascii=False)
