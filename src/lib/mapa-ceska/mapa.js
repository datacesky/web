// Mapa Česka přes celou obrazovku (/mapa/). Jedna mapa (MapLibre), šest témat.
// Obsah, texty a barvy jsou v temata.js, data v public/mapa-ceska/data/. Ulice po přiblížení dává OpenFreeMap.
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { IKONY, RADY, DVE, UKAZATELE, TEMATA, BARVY, LES, KLIMA, VYSKA, PROUD, BODY, DRUH, OSM } from './temata.js';
(async () => {
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const cis = (v, d = 0) => new Intl.NumberFormat('cs-CZ', { minimumFractionDigits: d, maximumFractionDigits: d }).format(v).replace('-', '−');
const nb = (s) => String(s).replace(/(^|[\s(])([ksvzouaiKSVZOUAI]) /g, '$1$2\u00a0').replace(/(^|[\s(])([ksvzouaiKSVZOUAI]) /g, '$1$2\u00a0').replace(/(\d) (?=\d|%|km|Kč|m\b|mil|tis)/g, '$1\u00a0');
const skl = (n, a, b, c) => (n === 1 ? a : n > 1 && n < 5 && n % 1 === 0 ? b : c);
const bezDia = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const uzka = () => innerWidth <= 860;
const klid = matchMedia('(prefers-reduced-motion: reduce)').matches;
const soubory = {}, hotove = {};
const nacti = (f) => (soubory[f] ??= fetch(`/mapa-ceska/data/${f}.json`).then((r) => { if (!r.ok) throw Error(f); return r.json(); }).then((d) => (hotove[f] = d)).catch((e) => { delete soubory[f]; throw e; }));

// ---------- Geometrie: souřadnice jsou v souborech zabalené jako text
const dec = (s) => { let i = 0, x = 0, y = 0; const o = []; const n = () => { let r = 0, b, h = 0; do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << h; h += 5; } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1; }; while (i < s.length) { x += n(); y += n(); o.push([x / 1e4, y / 1e4]); } return o; };
const plocha = (p) => ({ type: 'MultiPolygon', coordinates: p.map((r) => r.map(dec)) });
const cary = (l) => ({ type: 'MultiLineString', coordinates: l.map(dec) });
const prvek = (geometry, properties = {}, id) => ({ type: 'Feature', id, properties, geometry });
const bod = (x, y, p = {}) => prvek({ type: 'Point', coordinates: [x, y] }, p);
const fc = (features) => ({ type: 'FeatureCollection', features });
const box = (f) => f.bb ??= (() => { const b = [180, 90, -180, -90]; const jdi = (c) => { if (typeof c[0] === 'number') { if (c[0] < b[0]) b[0] = c[0]; if (c[1] < b[1]) b[1] = c[1]; if (c[0] > b[2]) b[2] = c[0]; if (c[1] > b[3]) b[3] = c[1]; } else c.forEach(jdi); }; jdi(f.geometry.coordinates); return b; })();
const uvnitr = (f, x, y) => { const b = box(f); if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) return false; let v = false; for (const p of f.geometry.coordinates) for (const r of p) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) v = !v; return v; };
const kmMezi = (x, y, a, b) => Math.hypot((x - a) * 71.5, (y - b) * 111.2);
const delka = (g) => g.coordinates.reduce((s, l) => { for (let i = 1; i < l.length; i++) s += kmMezi(...l[i], ...l[i - 1]); return s; }, 0);
const tezisteKruhu = (r) => { let a = 0, x = 0, y = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const k = r[j][0] * r[i][1] - r[i][0] * r[j][1]; a += k; x += (r[j][0] + r[i][0]) * k; y += (r[j][1] + r[i][1]) * k; } return [x / (3 * a), y / (3 * a), Math.abs(a)]; };
const teziste = (f) => f.geometry.coordinates.map((p) => tezisteKruhu(p[0])).sort((a, b) => b[2] - a[2])[0];

// ---------- Základní data
let H, O, S;
try { [H, O, S] = await Promise.all([nacti('hranice'), nacti('obce'), nacti('oblasti'), Promise.all(['500', '700', '800'].map((w) => document.fonts.load(`${w} 24px "Archivo Variable"`, 'Příliš žluťoučký kůň'))).catch(() => {})]); }
catch { $('#popis').textContent = 'Data mapy se nepodařilo načíst. Zkus stránku obnovit.'; return; }
const LOK = { praha: 'v Praze', stredocesky: 've Středočeském kraji', jihocesky: 'v Jihočeském kraji', plzensky: 'v Plzeňském kraji', karlovarsky: 'v Karlovarském kraji', ustecky: 'v Ústeckém kraji', liberecky: 'v Libereckém kraji', kralovehradecky: 'v Královéhradeckém kraji', pardubicky: 'v Pardubickém kraji', vysocina: 'na Vysočině', jihomoravsky: 'v Jihomoravském kraji', olomoucky: 'v Olomouckém kraji', zlinsky: 've Zlínském kraji', moravskoslezsky: 'v Moravskoslezském kraji' };
const KRATCE = { praha: 'Praha', stredocesky: 'Středočeský', jihocesky: 'Jihočeský', plzensky: 'Plzeňský', karlovarsky: 'Karlovarský', ustecky: 'Ústecký', liberecky: 'Liberecký', kralovehradecky: 'Královéhradecký', pardubicky: 'Pardubický', vysocina: 'Vysočina', jihomoravsky: 'Jihomoravský', olomoucky: 'Olomoucký', zlinsky: 'Zlínský', moravskoslezsky: 'Moravskoslezský' };
const POPISKY = { ustecky: [13.7795, 50.4998], liberecky: [15.02, 50.71], karlovarsky: [12.7473, 50.1704], plzensky: [13.173, 49.6318], jihocesky: [14.3466, 49.0953], kralovehradecky: [15.8749, 50.3662], olomoucky: [17.21, 49.5924], pardubicky: [16.3069, 49.8418], moravskoslezsky: [18.0973, 49.7273], jihomoravsky: [16.6815, 49.0709], zlinsky: [17.6502, 49.1643], vysocina: [15.8149, 49.3863], stredocesky: [15.0283, 49.9352], praha: [14.4508, 50.0682], 'Brno-venkov': [16.38, 49.29], 'Plzeň-sever': [13.25, 49.96], 'Plzeň-jih': [13.5, 49.58], 'Praha-západ': [14.3, 49.9], 'Praha-východ': [14.78, 50.0] };
if (uzka()) { POPISKY.praha = [14.3, 50.17]; POPISKY.stredocesky = [15.05, 49.84]; }
const krajN = Object.fromEntries(O.kraje.map((k, i) => [k, O.krajN[i]]));
const krajeF = H.kraje.map(([id, n, p], i) => prvek(plocha(p), { id, n, k: id }, i));
const okresyF = H.okresy.map(([n, k, p], i) => prvek(plocha(p), { id: n, n, k }, i));
const t = O.t;
const obce = t.n.map((n, i) => ({ i, n, okres: O.okresy[t.o[i]], kraj: O.krajOkresu[t.o[i]], x: t.x[i], y: t.y[i], p: t.ob[i], w: t.w[i], m: t.v[i], kod: t.k[i] }));
{ const s = {}; obce.forEach((o, i) => { for (const k of [`k${o.kraj}`, `o${o.okres}`]) s[k] = (s[k] ?? 0) + t.ha[i] / 100; }); for (const k in S.kraje) S.kraje[k].km = s[`k${k}`]; for (const k in S.okresy) S.okresy[k].km = s[`o${k}`]; }
const poradiObci = [...obce].sort((a, b) => b.p - a.p);
{ const c = {}; for (const o of poradiObci) o.rk = c[o.kraj] = (c[o.kraj] ?? 0) + 1; }
const stejne = {}; for (const o of obce) stejne[o.n] = (stejne[o.n] ?? 0) + 1;
let obceF = null;
const zajistiObce = async () => { if (obceF) return obceF; const g = await nacti('obce-hranice'); if (obceF) return obceF; obceF = obce.map((o) => prvek(plocha(g[o.kod]), { id: o.i, n: o.n, k: o.kraj }, o.i)); map.getSource('obce').setData(fc(obceF)); obarvi(true); return obceF; };
const zaznamObce = (i) => ({ ob: t.ob[i], km: t.ha[i] / 100, deti: t.deti[i], sen: t.sen[i], prod: t.prod[i], nar: t.nar[i], steh: t.steh[i], uch: t.uch[i], firmy_akt: t.firmy_akt[i], prijmy: t.prijmy[i], byty: t.byty[i], luzka: t.luzka[i], les: t.les[i], voda: t.voda[i], orna: t.orna[i], louky: t.louky[i], v15: t.v15[i], vs: t.vs[i] });
const zaznam = (typ, id) => (typ === 'kraj' ? S.kraje[id] : typ === 'okres' ? S.okresy[id] : zaznamObce(id));
const idcka = { kraj: O.kraje, okres: O.okresy, obec: obce.map((o) => o.i) };
const jmeno = (typ, id) => (typ === 'kraj' ? krajN[id] : typ === 'okres' ? (id === 'Praha' ? 'Praha' : `Okres ${id}`) : obce[id].n);
const lok = (typ, id) => (typ === 'kraj' ? LOK[id] : jmeno(typ, id) === 'Praha' ? 'v Praze' : typ === 'okres' ? `v okrese ${id}` : `${obce[id].p > 10000 ? 've městě' : 'v obci'} ${obce[id].n}`);
const CESKO = [[12.09, 48.55], [18.86, 51.06]];
const wiki = (a) => `https://cs.wikipedia.org/wiki/${encodeURIComponent(a.replace(/ /g, '_'))}`;
const wikiHledej = (a) => `https://cs.wikipedia.org/w/index.php?search=${encodeURIComponent(a)}`;

// ---------- Stav
const OBLASTI = ['kraj', 'okres', 'obec'];
const stav = { tema: 'lide', cast: {}, volba: { lide: 'obyvatele', ekonomika: 'mzda' }, uroven: 'kraj', urovenPred: null, posledni: {}, kraj: null, detail: null };
const T = () => TEMATA[stav.tema], B = () => BARVY[stav.tema];
const C = () => T().casti.find((c) => c.id === stav.cast[stav.tema]) ?? T().casti[0];
const filtry = () => C().filtry.filter((f) => f.id);
const zapnute = () => (C().druh === 'volba' ? filtry().filter((f) => f.id === stav.volba[stav.tema]) : filtry().filter((f) => f.zap));
const zap = (id) => zapnute().some((f) => f.id === id);
const ukaz = () => { if (C().druh === 'volba') { const f = zapnute()[0]; return f?.volba ? f : null; } const f = zapnute().find((q) => q.ukazatel); return f ? { ...UKAZATELE[f.ukazatel], id: f.ukazatel } : null; };
const PISMENA = { kraj: 'k', okres: 'o', obec: 'b' };
const uroven = (u = ukaz()) => { if (!u) return null; if (u.u.includes(PISMENA[stav.uroven])) return stav.uroven; for (const x of stav.uroven === 'kraj' ? ['okres', 'obec'] : ['okres', 'kraj', 'obec']) if (u.u.includes(PISMENA[x])) return x; };

// Ukazatel pro jednu úroveň: hodnoty, pořadí a hranice pěti tříd
const zaokr = (v, m) => { if (!v) return 0; const r = 10 ** (Math.floor(Math.log10(Math.abs(v))) - m + 1); return Math.round(v / r) * r; };
const spoctene = {};
function spocti(u, typ) {
  return spoctene[`${u.id}|${typ}`] ??= (() => {
    const v = new Map(); for (const id of idcka[typ]) { const r = zaznam(typ, id), x = r && u.f(r); if (Number.isFinite(x)) v.set(id, x); }
    const r = [...v].sort((a, b) => b[1] - a[1]), s = r.map((x) => x[1]).reverse(), d = typ === 'obec' ? Math.min(u.d, 1) : u.d;
    let hr = typ === 'obec' && u.dve ? u.dve.map((x) => (Math.abs(x) > 1 ? x * 4 : x * 5)) : u.dve; for (let m = 2; !hr || (hr.length < 4 && m < 4 && !u.dve); m++) { hr = [1, 2, 3, 4].map((i) => { const q = (s.length - 1) * i / 5, l = Math.floor(q), h = s[l] + ((s[l + 1] ?? s[l]) - s[l]) * (q - l); return s.at(-1) < 100 || h < 100 ? +h.toFixed(d) : zaokr(h, m); }); hr = [...new Set(hr)]; if (m >= 3) break; }
    return { v, r, hr, poradi: new Map(r.map((x, i) => [x[0], i + 1])) };
  })();
}
const barvyRady = (u) => (u.dve ? DVE : RADY[u.rada ?? T().rada ?? 'modra']);
const barvaTridy = (u, hr, x) => { let i = 0; while (i < hr.length && x > hr[i]) i++; return barvyRady(u)[Math.round(i * 4 / hr.length)]; };
const strucne = (x, d) => (Math.abs(x) >= 1e6 ? `${cis(x / 1e6, 1)}\u00a0mil.` : Math.abs(x) >= 1e4 ? `${cis(x / 1e3, x % 1e3 ? 1 : 0)}\u00a0tis.` : cis(x, x % 1 ? d : 0));

// ---------- Mapa a pořadí vrstev
let map;
const spodek = () => $('#spodni').offsetHeight;
const okraj = () => { const o = uzka() ? { top: 124, bottom: spodek() + 8, left: 10, right: 10 } : { top: 118, bottom: 84, left: 24, right: 24 }; if (D.hidden) return o; if (uzka()) o.bottom = Math.max(D.offsetHeight, OBLASTI.includes(stav.detail?.[0]) ? innerHeight * 0.52 : 0) + 12; else { o.top = 70; o.right = 384; } return o; };
const D = $('#detail');
try { map = new maplibregl.Map({ container: 'mapa', style: { version: 8, sources: {}, layers: [] }, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, renderWorldCopies: false, maxBounds: [[1, 44.6], [27.4, 54.9]], maxZoom: 17.5, bounds: CESKO, fitBoundsOptions: { padding: okraj() }, fadeDuration: 120 }); }
catch { $('#popis').textContent = 'Mapa potřebuje WebGL, který tenhle prohlížeč nepodporuje nebo ho má vypnutý.'; return; }
map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation();
await new Promise((r) => map.once('load', r));
const NAZEV = ['Archivo Variable Bold', 'Archivo Variable'], TEXT = ['Archivo Variable Medium', 'Archivo Variable'];
const KULATE = { 'line-cap': 'round', 'line-join': 'round' };
const zoomy = (...z) => ['interpolate', ['linear'], ['zoom'], ...z];
const zdroj = (id, data, o = {}) => map.addSource(id, { type: 'geojson', data, tolerance: 0.25, ...o });
// Vrstvy se přidávají až podle potřeby. Neviditelné kotvy drží jejich pořadí odspodu nahoru.
for (const k of ['zem', 'satelit', 'vyska', 'klima', 'oblasti', 'lesy', 'sidla', 'relief', 'geoparky', 'parky', 'chko', 'np', 'mala', 'potoky', 'reky', 'voda', 'ulice', 'hranice', 'zaclona', 's2', 's1', 'trate', 'stavba', 'dalnice', 'stanice', 'body', 'vyber', 'mesta', 'popisky']) map.addLayer({ id: `k-${k}`, type: 'background', layout: { visibility: 'none' } });
const vr = (kotva, id, type, source, o = {}) => map.addLayer({ id, type, source, ...o, layout: { ...(o.layout ?? {}) }, paint: { ...(o.paint ?? {}) } }, `k-${kotva}`);
const viditelne = (id, ano) => map.getLayer(id) && map.setLayoutProperty(id, 'visibility', ano ? 'visible' : 'none');
const barva = (id, vl, b) => map.getLayer(id) && map.setPaintProperty(id, vl, b);
const obrysF = prvek(plocha(H.obrys.map((p) => [p[0]])));
zdroj('zem', prvek(plocha(H.zem))); zdroj('cizi', prvek(cary(H.cizi))); zdroj('obrys', obrysF); zdroj('kraje', fc(krajeF)); zdroj('okresy', fc(okresyF)); zdroj('obce', fc([]));
zdroj('krajHr', prvek(cary(H.krajHr))); zdroj('okresHr', prvek(cary(H.okresHr)));
zdroj('sousede', fc([['Německo', 12.75, 48.93, 1], ...(uzka() ? [['Německo', 13.35, 51.17, 1], ['Lipsko', 12.37, 51.34]] : []), ['Polsko', 17.15, 50.75, 1], ['Rakousko', 15.45, 48.45, 1], ['Slovensko', 18.05, 48.6, 1], ['Drážďany', 13.74, 51.05], ['Norimberk', 11.08, 49.45], ['Vídeň', 16.37, 48.21], ['Linec', 14.29, 48.31], ['Bratislava', 17.11, 48.15], ['Vratislav', 17.03, 51.11], ['Katovice', 19.02, 50.26], ['Krakov', 19.94, 50.06], ['Žilina', 18.74, 49.22], ['Pasov', 13.43, 48.57], ['Mnichov', 11.58, 48.14]].map(([n, x, y, s]) => bod(x, y, { n, s: s ?? 0 }))));
zdroj('popisky', fc([])); zdroj('vyberPlocha', fc([])); zdroj('vyberCara', fc([])); zdroj('vyberBod', fc([])); zdroj('najete', fc([])); zdroj('ja', fc([]));
zdroj('mesta', fc(obce.map((o) => bod(o.x, o.y, { i: o.i, n: o.n, p: o.p, k: o.kraj, rk: o.rk }))));
const STAVOVA = ['to-color', ['feature-state', 'c'], '#E4DDCF'];
vr('zem', 'zem', 'fill', 'zem', { paint: { 'fill-opacity': 0.82 } }); vr('zem', 'cizi', 'line', 'cizi', { layout: KULATE, paint: { 'line-width': zoomy(5, 1, 9, 2.2) } });
vr('zem', 'stin2', 'fill', 'obrys', { paint: { 'fill-opacity': 0.2, 'fill-translate': [0, 13] } }); vr('zem', 'stin', 'fill', 'obrys', { paint: { 'fill-opacity': 0.8, 'fill-translate': [0, 5] } }); vr('zem', 'zeme', 'fill', 'obrys');
for (const [id, z] of [['krajePl', 'kraje'], ['okresyPl', 'okresy'], ['obcePl', 'obce']]) vr('oblasti', id, 'fill', z, { paint: { 'fill-color': STAVOVA, 'fill-opacity': 0 } });
vr('hranice', 'obceHr', 'line', 'obce', { minzoom: 8, paint: { 'line-width': zoomy(8, 0.3, 11, 0.9), 'line-opacity': zoomy(8, 0.3, 10, 0.75) } });
vr('hranice', 'okresHr', 'line', 'okresHr', { layout: KULATE, paint: { 'line-width': zoomy(6, 0.7, 9, 1.6) } });
vr('hranice', 'krajHr', 'line', 'krajHr', { layout: KULATE, paint: { 'line-width': zoomy(5, 1.1, 9, 2.6) } });
vr('hranice', 'obrys', 'line', 'obrys', { layout: KULATE, paint: { 'line-width': zoomy(5, 1.3, 9, 2.6), 'line-opacity': 0.8 } });
vr('zaclona', 'zaclona', 'fill', 'kraje', { filter: ['==', ['get', 'id'], '-'], paint: { 'fill-opacity': 0.6 } });
vr('zaclona', 'najete', 'line', 'najete', { layout: KULATE, paint: { 'line-color': '#F08829', 'line-width': 2.2 } });
vr('zaclona', 'vyberPlocha', 'line', 'vyberPlocha', { layout: KULATE, paint: { 'line-color': '#F08829', 'line-width': 3.5 } });
vr('vyber', 'vyberCara', 'line', 'vyberCara', { layout: KULATE, paint: { 'line-color': '#F08829', 'line-width': zoomy(5, 4, 10, 8), 'line-opacity': 0.9 } });
vr('vyber', 'vyberBod', 'circle', 'vyberBod', { paint: { 'circle-radius': 15, 'circle-color': '#F08829', 'circle-opacity': 0.25, 'circle-stroke-color': '#F08829', 'circle-stroke-width': 3 } });
vr('popisky', 'ja', 'circle', 'ja', { paint: { 'circle-radius': 8, 'circle-color': '#2F7FBE', 'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': 3 } });
vr('mesta', 'mesta', 'circle', 'mesta', { paint: { 'circle-radius': ['interpolate', ['linear'], ['get', 'p'], 0, 2, 20000, 3.4, 300000, 6], 'circle-stroke-width': 1.4 } });
vr('popisky', 'sousede', 'symbol', 'sousede', { layout: { 'text-field': ['get', 'n'], 'text-font': TEXT, 'text-size': ['match', ['get', 's'], 1, 15, 12], 'symbol-sort-key': ['-', 0, ['get', 's']] }, paint: { 'text-opacity': ['match', ['get', 's'], 1, 0.95, 0.75] } });
vr('popisky', 'popisky', 'symbol', 'popisky', { layout: { 'text-field': ['format', ['get', 'n'], { 'font-scale': 0.92 }, '\n', {}, ['get', 'h'], { 'font-scale': 1.1 }], 'text-font': NAZEV, 'text-size': zoomy(5, 11, 6, 12, 7, 14, 9, 17), 'text-line-height': 1.15, 'text-padding': 1 }, paint: { 'text-halo-width': 1.6 } });
vr('popisky', 'mestaJmena', 'symbol', 'mesta', { layout: { 'text-field': ['get', 'n'], 'text-font': NAZEV, 'text-size': ['interpolate', ['linear'], ['get', 'p'], 0, 11.5, 20000, 13, 300000, 16.5], 'text-variable-anchor': ['left', 'right', 'top', 'bottom'], 'text-radial-offset': 0.6, 'text-justify': 'auto', 'symbol-sort-key': ['-', 0, ['get', 'p']], 'text-padding': 3 }, paint: { 'text-halo-width': 1.8 } });

// Obrázky na mapě: kulaté značky s ikonou, vrchol a štítky silnic
const kresliObrazek = (id, w, h, f, o = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x); map.addImage(id, x.getImageData(0, 0, w, h), { pixelRatio: 2, ...o }); };
const znacka = (id, b, ikona) => kresliObrazek(id, 60, 60, (x) => { x.beginPath(); x.arc(30, 30, 26, 0, 7); x.fillStyle = b; x.fill(); x.lineWidth = 4; x.strokeStyle = '#fff'; x.stroke(); x.translate(12, 12); x.scale(1.5, 1.5); x.lineWidth = 2; x.lineCap = x.lineJoin = 'round'; x.stroke(new Path2D(IKONY[ikona])); });
kresliObrazek('vrchol', 36, 36, (x) => { x.beginPath(); x.moveTo(18, 5); x.lineTo(32, 30); x.lineTo(4, 30); x.closePath(); x.lineJoin = 'round'; x.lineWidth = 5; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#7A5C33'; x.fill(); });
for (const [id, b] of [['stitD', '#C5361F'], ['stitI', '#2C5FA8'], ['stitII', '#7C8AA3']]) kresliObrazek(id, 44, 36, (x) => { x.beginPath(); x.roundRect(3, 3, 38, 30, 9); x.fillStyle = b; x.fill(); x.lineWidth = 3; x.strokeStyle = '#fff'; x.stroke(); }, { stretchX: [[14, 30]], stretchY: [[13, 23]], content: [9, 6, 35, 30] });
const podel = (seznam, krok) => fc(seznam.flatMap((q, i0) => { const i = q.i ?? i0; const o = []; let z = 0; const cel = delka(q.g), n = Math.max(1, Math.round(cel / krok)); q.km = cel; const cile = [...Array(n)].map((_, j) => cel * (j + 0.5) / n); for (const l of q.g.coordinates) for (let j = 1; j < l.length; j++) { z += kmMezi(...l[j], ...l[j - 1]); while (cile.length && z >= cile[0]) { cile.shift(); o.push(bod(...l[j], { i, n: q.n, km: cel })); } } return o; }));
const stit = (id, od, size = 11.5) => ({ minzoom: od, layout: { 'symbol-sort-key': ['-', 0, ['get', 'km']], 'text-field': ['get', 'n'], 'text-font': NAZEV, 'text-size': size, 'icon-image': id, 'icon-text-fit': 'both', 'icon-text-fit-padding': [1, 3, 1, 3], 'text-padding': 5, 'icon-padding': 5 }, paint: { 'text-color': '#FFFFFF' } });

// ---------- Vrstvy, které se načtou, až je někdo zapne
const V = {}; // údaje pro detaily
const chranene = (id, typ, b, okr, kryti) => ({ vrstvy: [id, `${id}Okr`, `${id}Jm`], async pridej() {
  const d = (await nacti('priroda')).velka.map((r, i) => ({ r, i })).filter((q) => q.r[0] === typ);
  zdroj(id, fc(d.map((q) => prvek(plocha(q.r[6]), { i: q.i, n: q.r[1] })))); zdroj(`${id}Jm`, fc(d.map((q) => bod(q.r[4], q.r[5], { i: q.i, n: q.r[1] }))));
  vr(id, id, 'fill', id, { paint: { 'fill-color': b, 'fill-opacity': kryti } }); vr(id, `${id}Okr`, 'line', id, { layout: KULATE, paint: { 'line-color': okr, 'line-width': zoomy(6, 1, 10, 2.5) } });
  vr('popisky', `${id}Jm`, 'symbol', `${id}Jm`, { minzoom: typ === 'NP' ? 0 : 7, layout: { 'text-field': ['get', 'n'], 'text-font': NAZEV, 'text-size': typ === 'NP' ? 13.5 : 12.5, 'text-max-width': 8, 'text-variable-anchor': ['center', 'top', 'bottom'], 'text-radial-offset': 0.4, 'text-padding': 4 }, paint: { 'text-color': '#143D22', 'text-halo-color': '#F1F8E6', 'text-halo-width': 1.8 } });
} });
const uzemi = (id, klic, b, n, x0) => ({ vrstvy: [id, `${id}Okr`, `${id}Jm`], async pridej() {
  const d = (await nacti('priroda'))[klic]; zdroj(id, fc(d.map((r, i) => prvek(plocha(r.at(-1)), { i, n: n(r) })))); zdroj(`${id}Jm`, fc(d.map((r, i) => bod(r[x0], r[x0 + 1], { i, n: n(r) }))));
  vr(id, id, 'fill', id, { paint: { 'fill-color': b, 'fill-opacity': 0.42 } }); vr(id, `${id}Okr`, 'line', id, { layout: KULATE, paint: { 'line-color': b, 'line-width': 1.5 } });
  vr('popisky', `${id}Jm`, 'symbol', `${id}Jm`, { minzoom: d.length > 50 ? 8.6 : 6, layout: { 'text-field': ['get', 'n'], 'text-font': NAZEV, 'text-size': 12.5, 'text-max-width': 8 }, paint: { 'text-color': '#3E4A1C', 'text-halo-color': '#F6FAEC', 'text-halo-width': 1.8 } });
} });
const SIRKA = (z, k) => [z, ['*', k, ['interpolate', ['linear'], ['get', 'd'], 0, 0.55, 30, 0.8, 80, 1.3, 200, 2.1, 370, 2.6]]];
const obraz = (id, url, r, kryti) => ({ vrstvy: [id], async pridej() { map.addSource(id, { type: 'image', url, coordinates: [[r[0], r[3]], [r[2], r[3]], [r[2], r[1]], [r[0], r[1]]] }); vr(id, id, 'raster', id, { paint: { 'raster-fade-duration': 0, 'raster-opacity': kryti } }); } });
const RELIEF = [12, 48.46219, 18.95, 51.13580];
const VRSTVY = {
  np: chranene('np', 'NP', '#1F6B3A', '#12502A', zoomy(8, 0.78, 10.5, 0.36)), chko: chranene('chko', 'CHKO', '#6FAE48', '#3F7F28', zoomy(8, 0.5, 10.5, 0.24)),
  parky: uzemi('parky', 'parky', '#A3B545', (r) => r[0], 1), geoparky: uzemi('geoparky', 'geoparky', '#B08A4E', (r) => r[0], 2),
  mala: { vrstvy: ['mala', 'malaOkr', 'malaBod', 'malaJm'], async pridej() {
    const d = (await nacti('priroda')).mala; zdroj('mala', fc(d.map((r, i) => prvek(plocha(r[5]), { i })))); zdroj('malaBod', fc(d.map((r, i) => bod(r[3], r[4], { i, n: r[1], h: r[2] }))));
    vr('mala', 'mala', 'fill', 'mala', { paint: { 'fill-color': '#0F8A6B', 'fill-opacity': 0.55 } }); vr('mala', 'malaOkr', 'line', 'mala', { paint: { 'line-color': '#0A6B52', 'line-width': 1.2 } });
    vr('mala', 'malaBod', 'circle', 'malaBod', { maxzoom: 11, paint: { 'circle-color': '#0F8A6B', 'circle-radius': zoomy(5, 1.4, 8, 2.8, 11, 4), 'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': 0.8 } });
    vr('popisky', 'malaJm', 'symbol', 'malaBod', { minzoom: 10.6, layout: { 'text-field': ['get', 'n'], 'text-font': TEXT, 'text-size': 12, 'text-offset': [0, 0.9], 'text-anchor': 'top', 'symbol-sort-key': ['-', 0, ['get', 'h']] }, paint: { 'text-color': '#07523F', 'text-halo-color': '#F1F8E6', 'text-halo-width': 1.6 } });
  } },
  reky: { vrstvy: ['reky', 'potoky', 'rekyJm', 'potokyJm'], async pridej() {
    const R = await nacti('reky'); V.toky = [...R.toky];
    zdroj('reky', fc(R.toky.map((r, i) => prvek(cary(r[6]), { i, n: r[0], d: r[2] })).concat(prvek(cary(R.bez), { i: -1, n: '', d: 1 }))));
    vr('reky', 'reky', 'line', 'reky', { layout: KULATE, paint: { 'line-color': '#2F7FBE', 'line-width': ['interpolate', ['linear'], ['zoom'], ...SIRKA(5, 0.7), ...SIRKA(8, 1.5), ...SIRKA(12, 3.6)] } });
    vr('popisky', 'rekyJm', 'symbol', 'reky', { minzoom: 7, filter: ['>=', ['get', 'd'], 100], layout: { 'symbol-placement': 'line', 'symbol-spacing': 340, 'text-field': ['get', 'n'], 'text-font': NAZEV, 'text-size': 12.5, 'symbol-sort-key': ['-', 0, ['get', 'd']], 'text-max-angle': 32 }, paint: { 'text-color': '#1C5F94', 'text-halo-color': '#EFF6F6', 'text-halo-width': 1.8 } });
    pasma(true); const p = await nacti('potoky'), n0 = R.toky.length; V.toky.push(...p);
    zdroj('potoky', fc(p.map((r, i) => prvek(cary(r[6]), { i: n0 + i, n: r[0], d: r[2] }))));
    vr('potoky', 'potoky', 'line', 'potoky', { layout: KULATE, paint: { 'line-color': '#3E8CC7', 'line-width': zoomy(5, 0.22, 6.5, 0.4, 8, 0.8, 11, 1.7, 14, 3), 'line-opacity': zoomy(5, 0.3, 6.5, 0.42, 8.5, 0.95) } });
    vr('popisky', 'potokyJm', 'symbol', 'potoky', { minzoom: 11, layout: { 'symbol-placement': 'line', 'symbol-spacing': 300, 'text-field': ['get', 'n'], 'text-font': TEXT, 'text-size': 12, 'symbol-sort-key': ['-', 0, ['get', 'd']], 'text-max-angle': 32 }, paint: { 'text-color': '#1C5F94', 'text-halo-color': '#EFF6F6', 'text-halo-width': 1.6 } });
  } },
  voda: { vrstvy: ['voda', 'vodaJm'], async pridej() {
    const d = await nacti('voda'); zdroj('voda', fc(d.map((r, i) => prvek(plocha(r[5]), { i })))); zdroj('vodaJm', fc(d.map((r, i) => bod(r[3], r[4], { i, n: r[0], h: r[2] })).filter((f) => f.properties.n)));
    vr('voda', 'voda', 'fill', 'voda', { paint: { 'fill-color': '#4C9BD6', 'fill-outline-color': '#2F7FBE' } });
    vr('popisky', 'vodaJm', 'symbol', 'vodaJm', { minzoom: 8.2, layout: { 'text-field': ['get', 'n'], 'text-font': TEXT, 'text-size': 12, 'text-max-width': 7, 'symbol-sort-key': ['-', 0, ['get', 'h']], 'text-padding': 6 }, paint: { 'text-color': '#0F4C7C', 'text-halo-color': '#E9F4FB', 'text-halo-width': 1.7 } }); pasma(true);
  } },
  lesy: { vrstvy: ['lesy'], async pridej() { const d = await nacti('lesy'); zdroj('lesy', fc(d.map(([n, p]) => prvek(plocha(p), { n })))); vr('lesy', 'lesy', 'fill', 'lesy', { paint: { 'fill-color': ['match', ['get', 'n'], ...Object.entries(LES).flat(), '#8DB26B'], 'fill-opacity': zoomy(11.5, 0.62, 14, 0.35), 'fill-antialias': false } }); } },
  klima: { vrstvy: ['klima'], async pridej() { const d = (await nacti('priroda')).klima; zdroj('klima', fc(d.map(([n, p]) => prvek(plocha(p), { n })))); vr('klima', 'klima', 'fill', 'klima', { paint: { 'fill-color': ['match', ['get', 'n'], ...Object.entries(KLIMA).flat(), '#ddd'], 'fill-opacity': 0.85 } }); } },
  vyska: obraz('vyska', '/mapa-ceska/obr/vyska.webp', RELIEF, 1), satelit: obraz('satelit', '/mapa-ceska/obr/satelit.webp', [12.00697, 48.50994, 18.9066, 51.08338], 1), relief: obraz('relief', '/mapa-ceska/obr/relief.webp', RELIEF, 0.9),
  vrcholy: { vrstvy: ['vrcholy'], async pridej() {
    const d = await nacti('vrcholy'); zdroj('vrcholy', fc(d.map((r, i) => bod(r[0], r[1], { i, n: r[2], m: r[3], z: r[5] }))));
    vr('popisky', 'vrcholy', 'symbol', 'vrcholy', { layout: { 'icon-image': 'vrchol', 'icon-size': zoomy(5, 0.75, 9, 1), 'text-field': ['concat', ['get', 'n'], '\n', ['to-string', ['get', 'm']], ' m'], 'text-font': NAZEV, 'text-size': 12, 'text-variable-anchor': ['left', 'right', 'top', 'bottom'], 'text-radial-offset': 0.8, 'text-justify': 'auto', 'text-optional': true, 'text-line-height': 1.1, 'symbol-sort-key': ['-', 0, ['get', 'z']], 'icon-padding': 3 }, paint: { 'text-color': '#5A4220', 'text-halo-color': '#F6FAEE', 'text-halo-width': 1.8 } }); pasma(true);
  } },
  hlavni: { vrstvy: ['trateH'], pridej: () => trate() }, mistni: { vrstvy: ['trateM'], pridej: () => trate() },
  stanice: { vrstvy: ['stanice', 'staniceJm'], async pridej() {
    const d = (await nacti('vlaky')).stanice; zdroj('stanice', fc(d.map((r, i) => bod(r[0], r[1], { i, n: r[2], o: r[3] })).filter((f) => f.properties.o)));
    vr('stanice', 'stanice', 'circle', 'stanice', { layout: { 'circle-sort-key': ['get', 'o'] }, paint: { 'circle-color': '#FFFFFF', 'circle-stroke-color': '#1B2A4A', 'circle-stroke-width': zoomy(5, 0.6, 9, 1.8), 'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, ['+', 0.3, ['*', 0.09, ['sqrt', ['get', 'o']]]], 8, ['+', 1, ['*', 0.2, ['sqrt', ['get', 'o']]]], 12, ['+', 4, ['*', 0.35, ['sqrt', ['get', 'o']]]]] } });
    vr('popisky', 'staniceJm', 'symbol', 'stanice', { minzoom: 9.3, layout: { 'text-field': ['get', 'n'], 'text-font': NAZEV, 'text-size': 12.5, 'text-variable-anchor': ['left', 'right', 'top', 'bottom'], 'text-radial-offset': 0.9, 'text-justify': 'auto', 'symbol-sort-key': ['-', 0, ['get', 'o']], 'text-max-width': 9 }, paint: { 'text-color': '#1B2A4A', 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.8 } });
  } },
  vlaky: { vrstvy: [], async pridej() { await vlaky.priprav(); } },
  dalnice: { vrstvy: ['dalnicePod', 'dalnice', 'dalniceJm'], async pridej() {
    const d = (await nacti('silnice')).dalnice; V.dalnice = d.map(([n, l]) => ({ n, g: cary(l) })); zdroj('dalnice', fc(V.dalnice.map((q, i) => prvek(q.g, { i, n: q.n }))));
    vr('dalnice', 'dalnicePod', 'line', 'dalnice', { layout: KULATE, paint: { 'line-color': '#FFFFFF', 'line-width': zoomy(5, 3.4, 9, 7.5, 13, 13) } }); vr('dalnice', 'dalnice', 'line', 'dalnice', { layout: KULATE, paint: { 'line-color': '#D9432B', 'line-width': zoomy(5, 2, 9, 4.6, 13, 9) } }); zdroj('dalniceJm', podel(V.dalnice, 75)); vr('popisky', 'dalniceJm', 'symbol', 'dalniceJm', stit('stitD', 5, 12));
  } },
  stavba: { vrstvy: ['stavba'], async pridej() { const d = (await nacti('silnice')).stavba; zdroj('stavba', prvek(cary(d))); vr('stavba', 'stavba', 'line', 'stavba', { layout: { 'line-cap': 'butt' }, paint: { 'line-color': '#F2A516', 'line-width': zoomy(5, 3, 9, 5.5), 'line-dasharray': [1.4, 0.8] } }); } },
  s1: { vrstvy: ['s1', 's1Jm'], async pridej() { const d = (await nacti('silnice')).s1; V.s1 = d.map(([n, l], i) => ({ i, n, g: cary(l) })); zdroj('s1', fc(V.s1.map((q, i) => prvek(q.g, { i, n: q.n })))); vr('s1', 's1', 'line', 's1', { layout: KULATE, paint: { 'line-color': '#E08A3C', 'line-width': zoomy(5, 0.8, 9, 2.6, 13, 6) } }); zdroj('s1Jm', podel(V.s1.filter((q) => /^(\d+[A-Z]?|MO)$/.test(q.n)), 22)); vr('popisky', 's1Jm', 'symbol', 's1Jm', stit('stitI', 7.6)); } },
  s2: { vrstvy: ['s2', 's2Jm'], async pridej() { const d = await nacti('silnice2'); V.s2 = d.map(([n, l]) => ({ n, g: cary(l) })); zdroj('s2', fc(V.s2.map((q, i) => prvek(q.g, { i, n: q.n })))); vr('s2', 's2', 'line', 's2', { layout: KULATE, paint: { 'line-color': '#C2A46E', 'line-width': zoomy(5, 0.4, 9, 1.4, 13, 4) } }); zdroj('s2Jm', podel(V.s2, 9)); vr('popisky', 's2Jm', 'symbol', 's2Jm', stit('stitII', 9.6, 11)); } },
};
let trateHotove; const trate = () => (trateHotove ??= (async () => {
  const d = await nacti('trate'); zdroj('trate', fc(d.map(([n, l]) => prvek(cary(l), { h: n[0] === 'h' ? 1 : 0, e: n[1] === 'e' ? 1 : 0 })))); const b = (h, c, z) => ({ filter: ['==', ['get', 'h'], h], layout: KULATE, paint: { 'line-color': c, 'line-width': ['interpolate', ['linear'], ['zoom'], 5, ['*', z, ['match', ['get', 'e'], 1, 1.5, 1]], 9, ['*', z * 2.1, ['match', ['get', 'e'], 1, 1.5, 1]], 13, ['*', z * 3.6, ['match', ['get', 'e'], 1, 1.5, 1]]] } });
  vr('trate', 'trateM', 'line', 'trate', b(0, '#8FA0BF', 0.8)); vr('trate', 'trateH', 'line', 'trate', b(1, '#3E5688', 1.1));
})());
for (const [id, [f, klic, ikona, cti]] of Object.entries(BODY)) VRSTVY[id] = { vrstvy: [`b-${id}`, `s-${id}`], async pridej() {
  const q = Object.values(TEMATA).flatMap((x) => x.casti).flatMap((c) => c.filtry).find((x) => x.id === id), d = await nacti(f);
  const l = V[id] = (klic ? d[klic] : d).map((r) => { const o = cti(r); return o && { x: r[0], y: r[1], ...o }; }).filter(Boolean), n = l.length;
  zdroj(`b-${id}`, fc(l.map((o, i) => bod(o.x, o.y, { i, n: o.n, v: o.v ?? 0, d: o.d ?? '' }))));
  if (id === 'elektrarny') for (const [k, b] of Object.entries(PROUD)) znacka(`i-${k}`, b, 'blesk'); else znacka(`i-${id}`, q.b, ikona);
  const od = n <= 60 ? 0 : n <= 600 ? 7.6 : n <= 1600 ? 8.8 : 10, jm = n <= 60 ? 6.6 : od + 1.3, druhB = id === 'elektrarny' ? ['match', ['slice', ['get', 'd'], 0, 4], ...Object.entries(PROUD).filter(([k]) => !k.startsWith('na ')).flatMap(([k, b]) => [k.slice(0, 4), b]), ['match', ['get', 'd'], 'na biomasu', PROUD['na biomasu'], PROUD['na odpad']]] : q.b;
  vr('body', `b-${id}`, 'circle', `b-${id}`, { layout: { 'circle-sort-key': ['get', 'v'] }, paint: id === 'firmy' ? { 'circle-color': q.b, 'circle-opacity': 0.72, 'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': 1.5, 'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, ['*', 0.7, ['sqrt', ['get', 'v']]], 10, ['*', 1.5, ['sqrt', ['get', 'v']]]] } : { 'circle-color': druhB, 'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': zoomy(5, 0.5, 9, 1.2), 'circle-radius': id === 'elektrarny' ? ['interpolate', ['linear'], ['zoom'], 5, ['+', 2, ['*', 1.8, ['get', 'v']]], 10, ['+', 5, ['*', 3, ['get', 'v']]]] : zoomy(5, n > 1200 ? 1.5 : 2.3, 8, n > 1200 ? 2.6 : 4, 12, 6) } });
  const text = { 'text-font': NAZEV, 'text-size': 12, 'text-variable-anchor': ['top', 'bottom', 'left', 'right'], 'text-radial-offset': 1.35, 'text-justify': 'auto', 'text-optional': true, 'text-max-width': 9, 'symbol-sort-key': ['-', 0, ['get', 'v']] };
  vr('popisky', `s-${id}`, 'symbol', `b-${id}`, { minzoom: id === 'elektrarny' ? 5.8 : od, filter: id === 'elektrarny' && n > 60 ? ['>=', ['get', 'v'], 2] : ['has', 'i'], layout: id === 'firmy' ? { ...text, 'text-field': ['concat', ['get', 'n'], '\n', ['to-string', ['round', ['get', 'v']]], ' mld. Kč'], 'text-radial-offset': 0.4 } : id === 'elektrarny' ? { ...text, 'text-field': ['get', 'n'], 'text-radial-offset': 1 } : { ...text, 'text-field': ['step', ['zoom'], '', jm, ['get', 'n']], 'icon-image': `i-${id}`, 'icon-size': zoomy(5, 0.58, 9, 0.8, 13, 1), 'icon-allow-overlap': n <= 60, 'icon-padding': 1 }, paint: { 'text-color': B().text, 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.8 } });
} };
const pridane = {};
const zajisti = (id) => (VRSTVY[id] ? (pridane[id] ??= VRSTVY[id].pridej().catch((e) => { delete pridane[id]; console.error(id, e); hlaska('Část mapy se nepodařilo načíst. Zkus ji vypnout a zapnout.'); })) : Promise.resolve());

// ---------- Ulice, budovy a sídla po přiblížení: dlaždice OpenFreeMap (OpenStreetMap), barvy podle tématu
// Naše čáry jsou zjednodušené, zblízka je proto vystřídají přesné z dlaždic (až když se opravdu načtou)
const ULICE_OD = 10.5; let uliceJsou = false, dlazdice = false;
function pridejUlice() {
  if (uliceJsou) return; uliceJsou = true;
  map.on('sourcedata', (e) => { if (!dlazdice && e.sourceId === 'ulice' && e.tile && map.isSourceLoaded('ulice')) { dlazdice = true; barviUlice(); } });
  map.addSource('ulice', { type: 'vector', url: 'https://tiles.openfreemap.org/planet' });
  const v = (kotva, id, type, sl, o) => map.addLayer({ id: `u-${id}`, type, source: 'ulice', 'source-layer': sl, minzoom: ULICE_OD, ...o }, `k-${kotva}`), tridy = (...t) => ['all', ['in', ['get', 'class'], ['literal', t]], ['!=', ['get', 'brunnel'], 'tunnel']], siroke = (...z) => ['interpolate', ['exponential', 1.5], ['zoom'], ...z];
  v('sidla', 'sidla', 'fill', 'landuse', { filter: ['in', ['get', 'class'], ['literal', ['residential', 'suburb', 'neighbourhood', 'industrial', 'commercial', 'retail']]], paint: { 'fill-opacity': zoomy(10.5, 0, 12, 0.5) } });
  v('voda', 'toky', 'line', 'waterway', { minzoom: 11.8, filter: ['!=', ['get', 'brunnel'], 'tunnel'], layout: KULATE, paint: { 'line-color': '#3E8CC7', 'line-width': zoomy(12, ['match', ['get', 'class'], 'river', 2.4, 1.1], 16, ['match', ['get', 'class'], 'river', 7, 3]) } });
  v('voda', 'voda', 'fill', 'water', { minzoom: 11.8, filter: ['!=', ['get', 'brunnel'], 'tunnel'], paint: { 'fill-color': '#4C9BD6' } });
  v('ulice', 'budovy', 'fill', 'building', { minzoom: 14, paint: { 'fill-opacity': zoomy(14, 0, 15, 0.75) } });
  v('ulice', 'cesty', 'line', 'transportation', { minzoom: 14, filter: ['in', ['get', 'class'], ['literal', ['path', 'track']]], paint: { 'line-width': 1.2, 'line-dasharray': [2, 2] } });
  const S = [['mistni', 12, ['minor', 'service'], [12, 0.6, 14, 2.5, 17, 11], [12, 1, 14, 3.8, 17, 13.5]], ['vedlejsi', 10.5, ['secondary', 'tertiary'], [10.5, 0.8, 12, 1.8, 14, 4.5, 17, 15], [10.5, 1.3, 12, 2.8, 14, 6.2, 17, 17.5]], ['hlavni', 10.5, ['primary', 'trunk', 'motorway'], [10.5, 1.2, 14, 5.5, 17, 17], [10.5, 1.9, 14, 7.4, 17, 20]]];
  for (const [id, z, t] of S) { const w = S.find((q) => q[0] === id); v('ulice', `${id}Pod`, 'line', 'transportation', { minzoom: z, filter: tridy(...t), layout: KULATE, paint: { 'line-width': siroke(...w[4]) } }); }
  for (const [id, z, t, w] of S) v('ulice', id, 'line', 'transportation', { minzoom: z, filter: tridy(...t), layout: KULATE, paint: { 'line-width': siroke(...w) } });
  v('ulice', 'koleje', 'line', 'transportation', { minzoom: 12, filter: tridy('rail', 'transit'), paint: { 'line-width': zoomy(12, 0.8, 16, 2), 'line-dasharray': [3, 2] } });
  const N = ['coalesce', ['get', 'name:cs'], ['get', 'name'], '']; const popis = (o) => ({ 'text-field': N, 'text-font': TEXT, 'text-size': 12, ...o });
  v('popisky', 'jmena', 'symbol', 'transportation_name', { minzoom: 13.8, layout: popis({ 'symbol-placement': 'line', 'text-max-angle': 30, 'symbol-spacing': 280 }), paint: { 'text-halo-width': 1.6 } });
  v('popisky', 'casti', 'symbol', 'place', { minzoom: 11.5, filter: ['in', ['get', 'class'], ['literal', ['suburb', 'quarter', 'neighbourhood', 'hamlet']]], layout: popis({ 'text-size': 12.5, 'text-max-width': 8 }), paint: { 'text-halo-width': 1.8 } });
  barviUlice();
}
function barviUlice() {
  if (!uliceJsou) return; const b = BARVY[stav.tema], u = !!ukaz();
  for (const id of ['mistni', 'vedlejsi', 'hlavni']) { barva(`u-${id}`, 'line-color', '#FFFFFF'); barva(`u-${id}Pod`, 'line-color', b.cara); }
  // V Dopravě mají silnice barvu podle třídy, stejnou jako naše čáry při pohledu zdálky
  barva('u-hlavni', 'line-color', ['match', ['get', 'class'], 'motorway', zap('dalnice') ? '#D9432B' : '#FFFFFF', zap('s1') ? '#E08A3C' : '#FFFFFF']); barva('u-vedlejsi', 'line-color', ['match', ['get', 'class'], 'secondary', zap('s2') ? '#C2A46E' : '#FFFFFF', '#FFFFFF']);
  viditelne('u-toky', zap('reky')); viditelne('u-voda', !u); barva('u-voda', 'fill-color', stav.tema === 'priroda' ? '#4C9BD6' : '#BFD8EA');
  if (dlazdice) for (const [id, vl] of [['reky', 'line-opacity'], ['voda', 'fill-opacity'], ['trateH', 'line-opacity'], ['trateM', 'line-opacity'], ['dalnicePod', 'line-opacity'], ['dalnice', 'line-opacity'], ['s1', 'line-opacity'], ['s2', 'line-opacity']]) barva(id, vl, zoomy(11.8, 1, 12.5, 0));
  if (dlazdice) barva('potoky', 'line-opacity', zoomy(5, 0.3, 6.5, 0.42, 8.5, 0.95, 11.8, 0.95, 12.5, 0));
  barva('u-sidla', 'fill-color', b.cizina); viditelne('u-sidla', !u && !zap('satelit')); barva('u-budovy', 'fill-color', b.cara); barva('u-cesty', 'line-color', b.cara); barva('u-koleje', 'line-color', zap('hlavni') || zap('mistni') ? '#3E5688' : b.okoli); barva('u-koleje', 'line-width', zap('hlavni') || zap('mistni') ? zoomy(12, 2, 16, 4) : zoomy(12, 0.8, 16, 2));
  for (const id of ['jmena', 'casti']) { barva(`u-${id}`, 'text-color', u ? b.text : b.okoli); barva(`u-${id}`, 'text-halo-color', b.halo); }
}
map.on('zoomend', () => { if (map.getZoom() >= ULICE_OD - 0.5) pridejUlice(); });

// ---------- Kreslení podle stavu
const PRUHLEDNE = zoomy(11.5, 1, 13.5, 0.4);
let obarveno = '';
function obarvi(znovu) {
  const u = ukaz(), l = uroven(u);
  for (const [typ, id] of [['kraj', 'krajePl'], ['okres', 'okresyPl'], ['obec', 'obcePl']]) barva(id, 'fill-opacity', l === typ && (typ !== 'obec' || obceF) ? PRUHLEDNE : 0);
  if (l === 'obec' && !obceF) { barva('okresyPl', 'fill-opacity', u.u.includes('o') ? PRUHLEDNE : 0); zajistiObce(); }
  if (!u) { map.getSource('popisky').setData(fc([])); obarveno = ''; return; }
  const klic = `${u.id}|${l}|${stav.tema}`; if (klic === obarveno && !znovu) return; obarveno = klic;
  for (const typ of l === 'obec' && !obceF && u.u.includes('o') ? ['okres', 'obec'] : [l]) { const d = spocti(u, typ), z = { kraj: 'kraje', okres: 'okresy', obec: 'obce' }[typ], F = { kraj: krajeF, okres: okresyF, obec: obceF ?? [] }[typ]; map.removeFeatureState({ source: z }); for (const f of F) { const x = d.v.get(f.properties.id); if (x !== undefined) map.setFeatureState({ source: z, id: f.id }, { c: barvaTridy(u, d.hr, x) }); } }
  const typ = l === 'obec' ? null : l, b = B();
  if (!typ) { map.getSource('popisky').setData(fc([])); return; }
  const d = spocti(u, typ), rada = barvyRady(u);
  map.getSource('popisky').setData(fc((typ === 'kraj' ? krajeF : okresyF).filter((f) => d.v.has(f.properties.id)).map((f) => { const id = f.properties.id, x = d.v.get(id), c = barvaTridy(u, d.hr, x), [px, py] = POPISKY[id] ?? teziste(f); return bod(px, py, { n: uzka() && typ === 'kraj' ? '' : KRATCE[id] ?? id, h: x >= 1e6 ? `${cis(x / 1e6, 2)} mil.` : x >= 1e4 ? `${cis(x / 1e3, x < 1e5 ? 1 : 0)} tis.` : cis(x, u.d), t: [rada[3], rada[4], ...(u.dve ? [rada[0]] : [rada[2]])].includes(c) ? 1 : 0, k: f.properties.k }); })));
  barva('popisky', 'text-color', ['case', ['==', ['get', 't'], 1], '#FFFFFF', b.text]); barva('popisky', 'text-halo-color', ['case', ['==', ['get', 't'], 1], u.dve ? '#4A3A2A' : rada[4], '#FFFFFF']);
  map.setLayoutProperty('popisky', 'text-size', typ === 'kraj' ? zoomy(5, 11, 6, 12, 7, 14, 9, 17) : zoomy(5, 10, 7, 11, 9, 15)); map.setLayoutProperty('popisky', 'text-allow-overlap', typ === 'kraj');
}
function prekresli() {
  const b = B(), u = ukaz(), sat = zap('satelit'), je = new Set(zapnute().map((f) => f.id));
  barva('zem', 'fill-color', b.cizina); barva('cizi', 'line-color', b.cara); barva('stin', 'fill-color', b.stin); barva('stin2', 'fill-color', b.stin); barva('zeme', 'fill-color', b.zeme);
  barva('krajHr', 'line-color', sat ? '#FFFFFF' : b.hranice); barva('okresHr', 'line-color', sat ? '#FFFFFF' : b.okres); barva('okresHr', 'line-opacity', u && uroven(u) === 'kraj' ? 0.35 : u ? 0.8 : 0.9); barva('obceHr', 'line-color', u ? '#FFFFFF' : b.hranice); barva('obrys', 'line-color', b.obrys); barva('zaclona', 'fill-color', b.pozadi);
  barva('sousede', 'text-color', b.okoli); barva('mestaJmena', 'text-color', b.text); barva('mestaJmena', 'text-halo-color', b.halo); barva('mesta', 'circle-color', b.text); barva('mesta', 'circle-stroke-color', b.halo);
  const relief = !u && !sat && ['priroda', 'doprava', 'pamatky'].includes(stav.tema); if (relief) je.add('relief');
  const t0 = stav.tema;
  for (const id of je) if (VRSTVY[id] && !pridane[id]) zajisti(id).then(() => { barviUlice(); if (stav.tema === t0) ukazVrstvy(); });
  ukazVrstvy(); barva('relief', 'raster-opacity', stav.tema === 'priroda' ? zoomy(8.5, 0.9, 12, 0.35) : zoomy(8, 0.4, 11, 0.12));
  obarvi(); barviUlice(); pasma(true); vlaky.zapni(je.has('vlaky'));
}
function ukazVrstvy() { const je = new Set(zapnute().map((f) => f.id)); if (!ukaz() && !je.has('satelit') && ['priroda', 'doprava', 'pamatky'].includes(stav.tema)) je.add('relief'); for (const [id, v] of Object.entries(VRSTVY)) if (pridane[id]) for (const l of v.vrstvy) { viditelne(l, je.has(id)); if (l.startsWith('s-') && map.getLayer(l)) barva(l, 'text-color', B().text); } barva('relief', 'raster-opacity', stav.tema === 'priroda' ? zoomy(8.5, 0.9, 12, 0.35) : zoomy(8, 0.4, 11, 0.12)); pasma(true); }

// Čím blíž, tím menší místa. MapLibre počítá filtry jen pro celá přiblížení, proto pásma řídí skript.
let domaci = map.getZoom(), klicPasma = '';
const PASMA = [[0, 9e9], [6.6, 90000], [7.1, 40000], [7.7, 18000], [8.2, 8000], [8.8, 3000], [9.4, 1200], [10, 500], [10.7, 0]];
const V_KRAJI = [[0, 7], [7.5, 12], [8, 20], [8.5, 45], [9, 100], [9.6, 250], [10.3, 1200]];
const HORY = [[0, 60], [6.8, 30], [7.6, 15], [8.4, 7], [9.2, 3.5], [10, 1.5], [10.8, 0]], TOKY = [[0, 130], [8, 60], [8.8, 30], [9.6, 14], [10.5, 0]], STANICE = [[0, 110], [6.6, 75], [7.5, 35], [8.2, 1]], VODY = [[0, 800], [8.8, 250], [9.5, 80], [10.3, 25], [11, 0]];
const pasmo = (p, z) => p.filter((q) => z >= q[0]).at(-1)[1];
function pasma(vzdy) {
  const k = stav.kraj, z = map.getZoom(), mist = ukaz() ? 0 : -0.55, lu = uroven(), cisla = !k && ((lu === 'kraj' && z < domaci + 0.6) || (lu === 'okres' && z < domaci + 0.9)), dvakrat = zap('stanice') && z >= 9.3;
  const f = k ? ['all', ['==', ['get', 'k'], k], ['<=', ['get', 'rk'], pasmo(V_KRAJI, z)]] : ['>=', ['get', 'p'], pasmo(PASMA, z + mist)];
  const klic = JSON.stringify([f, pasmo(HORY, z), pasmo(TOKY, z), pasmo(VODY, z), pasmo(STANICE, z), uroven(), z > domaci + 0.6, z > domaci + 0.9, dvakrat]); if (klic === klicPasma && !vzdy) return; klicPasma = klic;
  map.setFilter('mesta', f); map.setFilter('mestaJmena', f); viditelne('mesta', !cisla && !dvakrat); viditelne('mestaJmena', !cisla && !dvakrat);
  if (map.getLayer('stanice')) map.setFilter('stanice', ['>=', ['get', 'o'], pasmo(STANICE, z)]);
  if (map.getLayer('vrcholy')) map.setFilter('vrcholy', ['>=', ['get', 'z'], pasmo(HORY, z)]); if (map.getLayer('rekyJm')) map.setFilter('rekyJm', ['>=', ['get', 'd'], pasmo(TOKY, z)]); if (map.getLayer('vodaJm')) map.setFilter('vodaJm', ['>=', ['get', 'h'], pasmo(VODY, z)]);
  map.setFilter('zaclona', k && (!stav.detail || OBLASTI.includes(stav.detail[0])) ? ['!=', ['get', 'id'], k] : ['==', ['get', 'id'], '-']);
  const l = uroven(); viditelne('popisky', l === 'kraj' ? !k && z < domaci + 0.6 : l === 'okres'); map.setFilter('popisky', k ? ['==', ['get', 'k'], k] : ['has', 'n']);
  if (z > domaci + 1.2 || k) zajistiObce().catch(() => {});
}
map.on('zoom', () => pasma());

// ---------- Panel
const IK = { ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>', x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12 M18 6L6 18"/></svg>' };
$('#zavriSeznam').innerHTML = IK.x;
$('#temata').innerHTML = Object.entries(TEMATA).map(([id, q]) => `<button type="button" data-t="${id}"><img src="/ikony/${q.ikona}-96.webp" width="34" height="34" alt="">${q.n}</button>`).join('');
$('#temata').onclick = (e) => { const b = e.target.closest('button'); if (b) tema(b.dataset.t); };
function kresliPanel() {
  const c = C(), u = ukaz(), l = uroven(u);
  $('#casti').innerHTML = T().casti.length > 1 ? T().casti.map((q) => `<button type="button" data-c="${q.id}" aria-pressed="${q === c}">${q.n}</button>`).join('') : '';
  $('#filtry').innerHTML = c.filtry.map((f) => { if (f.sk) return `<h3>${f.sk}</h3>`; const p = f.volba || c.druh === 'volba'; return `<button type="button" class="${p ? 'volba' : 'zap'}" data-f="${f.id}" aria-pressed="${p ? f.id === stav.volba[stav.tema] : !!f.zap}" style="--b:${f.b ?? ''}"><i>${p ? '' : IK.ok}</i><b>${f.n}</b>${f.pocet ? `<em>${cis(f.pocet)}</em>` : '<em></em>'}<small>${nb(f.p)}</small></button>`; }).join('');
  $('#uroven').innerHTML = u ? [['kraj', 'Kraje'], ['okres', 'Okresy'], ['obec', 'Obce']].map(([id, n]) => `<button type="button" data-u="${id}" aria-pressed="${l === id}" ${u.u.includes(PISMENA[id]) ? '' : 'disabled title="Za tuhle úroveň data nejsou"'}>${n}</button>`).join('') : '';
}
$('#casti').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; stav.cast[stav.tema] = b.dataset.c; zavri(); obnov(); adresa(); $(`[data-c="${b.dataset.c}"]`).focus({ preventScroll: true }); };
$('#uroven').onclick = (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; stav.uroven = b.dataset.u; stav.urovenPred = null; obnov(); $(`[data-u="${b.dataset.u}"]`).focus({ preventScroll: true }); };
$('#filtry').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return; const id = b.dataset.f, y = $('#seznam').scrollTop;
  if (C().druh === 'volba') { stav.volba[stav.tema] = id; adresa(); otevri(false); } else { const f = filtry().find((q) => q.id === id); f.zap = !f.zap; stav.posledni[C().id] = f.zap ? id : null; podklad(id, f.zap); }
  obnov(); $('#seznam').scrollTop = y; $(`#filtry [data-f="${id}"]`).focus({ preventScroll: true });
};
// Výška, podnebí a satelit jsou podklad: vždy jen jeden, plochy lesů a parků se při něm vypnou a pak zase vrátí
const PODKLADY = ['vyska', 'klima', 'satelit'], PLOCHY = ['lesy', 'np', 'chko']; let odlozene = [];
function podklad(id, ano) {
  if (!PODKLADY.includes(id)) return; const f = (x) => TEMATA.priroda.casti[0].filtry.find((q) => q.id === x);
  if (ano) { for (const x of PODKLADY) if (x !== id) f(x).zap = 0; const z = PLOCHY.filter((x) => f(x).zap); if (z.length) odlozene = z; for (const x of PLOCHY) f(x).zap = 0; } else { for (const x of odlozene) f(x).zap = 1; odlozene = []; }
}
const otevri = (a) => { $('#app').classList.toggle('otevreno', a); $('#vybrat').setAttribute('aria-expanded', String(a)); };
$('#vybrat').onclick = () => otevri(true); $('#zavriSeznam').onclick = $('#hotovo').onclick = () => otevri(false); $('#obalMapy').addEventListener('click', (e) => { if (e.target === $('#obalMapy')) otevri(false); });
const LEGENDY = { klima: Object.entries(KLIMA).map(([n, b]) => [b, n]), vyska: VYSKA, elektrarny: Object.entries(PROUD).map(([n, b]) => [b, n]), vlaky: [['#E8741A', 'dálkový vlak'], ['#2F6BD0', 'regionální vlak']] };
function kresliInfo() {
  const u = ukaz(), L = (p) => p.map(([b, s]) => `<span style="--b:${b}">${s}</span>`).join(''); let titul, popis, leg = '', navod = [], zdroje = zapnute().flatMap((f) => f.z ?? []);
  const leg$ = $('#legenda'); leg$.classList.toggle('skala', !!u); $('#poradiObal').hidden = !u && !zap('firmy');
  if (u) {
    const l = uroven(u), d = spocti(u, l), h = cis(d.r[0][1], u.d), hr = d.hr, r = barvyRady(u);
    titul = u.tOb && (l === 'obec' || d.r[0][0] === 'Praha') ? u.tOb(l === 'obec' && d.r[0][0] ? `obec ${obce[d.r[0][0]].n}` : 'Praha', h) : u.t(lok(l, d.r[0][0]), h); popis = `${u.p}.`; navod = l === 'obec' ? [...u.nav, 'Prázdná místa jsou vojenské újezdy, nikdo tam trvale nebydlí.'] : u.nav; zdroje = [u.z, ...zdroje];
    leg = L(u.dve ? DVE.map((b, i) => [b, [`úbytek přes ${hr[3]}`, `úbytek ${hr[2]} až ${hr[3]}`, 'skoro beze změny', `přírůstek ${hr[2]} až ${hr[3]}`, `přírůstek přes ${hr[3]}`][i].replace(/ (\d+)$/, '\u00a0$1')]) : [...Array(hr.length + 1)].map((_, i) => [r[Math.round(i * 4 / hr.length)], `${i ? 'nad' : 'do'} ${strucne(hr[i ? i - 1 : 0], u.d)}`]));
    $('#poradiNazev').textContent = { kraj: 'Pořadí krajů', okres: 'Pořadí okresů', obec: 'Prvních 20 obcí' }[l];
    $('#poradi').innerHTML = d.r.slice(0, l === 'obec' ? 20 : 77).map(([id, x], i) => `<li><button type="button" data-jdi="${l}:${esc(id)}"><span>${i + 1}.</span><b>${esc(l === 'okres' ? id : jmeno(l, id))}</b><span>${cis(x, u.d)}</span></button></li>`).join('');
  } else {
    if (zap('firmy')) nacti('ekonomika-mista').then((d) => { $('#poradiNazev').textContent = 'Pořadí firem'; $('#poradi').innerHTML = d.firmy.map((q, i) => `<li><button type="button" data-jdi="bod:firmy:${i}"><span>${i + 1}.</span><b>${esc(q[2])}</b><span>${cis(q[3])} mld. Kč</span></button></li>`).join(''); }).catch(() => {});
    const z = zapnute(), f = z.find((q) => q.id === stav.posledni[C().id]) ?? z[0];
    if (!f) { titul = 'Zapni aspoň jednu vrstvu'; popis = 'Vrstvy vybíráš v nabídce, může jich být zapnutých víc najednou.'; } else { titul = f.id === 'vlaky' ? vlaky.titul() : f.t; popis = f.x; if (C().druh === 'vic') navod = ['Vrstvy zapínáš a vypínáš, může jich být víc najednou.']; if (uzka()) navod.unshift(f.x); }
    leg = L(z.flatMap((q) => LEGENDY[q.id] ?? (C().druh === 'volba' ? [] : [[q.b, q.n]])));
  }
  navod = [...navod, stav.tema === 'priroda' ? 'Klikni na kraj a uvidíš jeho lesy, řeky a nejvyšší horu.' : 'Klikni na kraj: mapa se přiblíží a ukáže jeho obce.', 'Čím víc přiblížíš, tím menší místa uvidíš.'];
  $('#titul').textContent = nb(titul); $('#popis').textContent = nb(popis); leg$.innerHTML = leg; $('#navod').innerHTML = navod.map((x) => `<li>${nb(x)}</li>`).join('');
  $('#zdroj').textContent = nb(`Zdroj: ${[...new Set(zdroje)].join('. ')}. Hranice: ČÚZK a ČSÚ.`);
  document.title = `Mapa Česka: ${T().n} — data.cesky`;
}
$('#poradi').onclick = (e) => { const b = e.target.closest('[data-jdi]'); if (b) { otevri(false); jdi(b.dataset.jdi); } };
const obnov = () => { kresliPanel(); kresliInfo(); prekresli(); obnovDetail(); };
let hlaskaCas; function hlaska(s) { const h = $('#hlaska'); h.textContent = nb(s); h.hidden = false; clearTimeout(hlaskaCas); hlaskaCas = setTimeout(() => { h.hidden = true; }, 6000); }

// ---------- Vlaky: plátno nad mapou, polohy se počítají z jízdního řádu a vedou po skutečných kolejích
const vlaky = { zap: false, D: null, cas: null, pocet: 0, m: 0,
  ted() { if (this.cas !== null) return this.cas; const [h, m, s] = new Date().toLocaleTimeString('en-GB', { timeZone: 'Europe/Prague' }).split(':').map(Number); return h * 60 + m + s / 60; },
  hod: (m) => { m = Math.floor((m + 1440) % 1440); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; },
  titul() { return this.D ? `Podle jízdního řádu právě ${skl(this.pocet, 'jede', 'jedou', 'jede')} ${cis(this.pocet)} ${skl(this.pocet, 'vlak', 'vlaky', 'vlaků')}` : 'Kde teď jedou vlaky'; },
  async priprav() {
    const d = await nacti('vlaky'), M = (x, y) => { const q = maplibregl.MercatorCoordinate.fromLngLat([x, y]); return [q.x, q.y]; };
    this.st = d.stanice.map((r) => M(r[0], r[1])); this.hrany = new Map();
    for (const [a, b, e] of d.hrany) { const p = dec(e).map((q) => M(...q)), k = [0]; for (let i = 1; i < p.length; i++) k.push(k[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); this.hrany.set(a * 4096 + b, { p, k }); }
    this.spoje = d.spoje.map((s, i) => { let c = s[4]; const cas = Float32Array.from(s[6], (x) => (c += x) / 10); return { i, d: s[1], n: s[2], cil: d.cile[s[3]], u: s[5].map((x) => x >> 2), od: s[5].map((x) => !!(x & 2)), c: cas, a: cas[0], b: cas.at(-1) }; });
    this.D = d; this.m = this.ted(); this.spocitej(); if (zap('vlaky')) kresliInfo();
  },
  zapni(z) { this.zap = z; $('#vlakyPlatno').hidden = !z; clearInterval(this.iv); if (z) { this.iv = setInterval(() => { if (document.hidden || !this.D) return; const p = this.pocet; this.m = this.ted(); this.kresli(); if (p !== this.pocet && zapnute()[0]?.id === 'vlaky' && !ukaz()) { const f = zapnute().find((q) => q.id === stav.posledni[C().id]) ?? zapnute()[0]; if (f.id === 'vlaky') $('#titul').textContent = nb(this.titul()); } }, 1000); this.kresli(); } },
  poloha(s, m, o) {
    if (m < s.a) m += 1440; if (m < s.a || m > s.b) return false;
    const c = s.c; let l = 0, h = c.length - 1; while (h - l > 1) { const q = (l + h) >> 1; if (c[q] <= m) l = q; else h = q; }
    const f = c[h] > c[l] ? (m - c[l]) / (c[h] - c[l]) : 0, A = s.u[l], Z = s.u[h];
    if (A === Z) { [o[0], o[1]] = this.st[A]; return true; }
    const e = this.hrany.get(A < Z ? A * 4096 + Z : Z * 4096 + A);
    if (!e) { o[0] = this.st[A][0] + (this.st[Z][0] - this.st[A][0]) * f; o[1] = this.st[A][1] + (this.st[Z][1] - this.st[A][1]) * f; return true; }
    const g = (A < Z ? f : 1 - f) * e.k.at(-1); let i = 0, j = e.k.length - 1; while (j - i > 1) { const q = (i + j) >> 1; if (e.k[q] <= g) i = q; else j = q; }
    const r = e.k[j] > e.k[i] ? (g - e.k[i]) / (e.k[j] - e.k[i]) : 0; o[0] = e.p[i][0] + (e.p[j][0] - e.p[i][0]) * r; o[1] = e.p[i][1] + (e.p[j][1] - e.p[i][1]) * r; return true;
  },
  spocitej() { const o = [0, 0]; this.jedou = []; for (const s of this.spoje) if (this.poloha(s, this.m, o)) this.jedou.push([s, o[0], o[1]]); this.pocet = this.jedou.length; },
  prepocet() { const p0 = map.project([12, 51]), p1 = map.project([19, 48.5]), m0 = maplibregl.MercatorCoordinate.fromLngLat([12, 51]), m1 = maplibregl.MercatorCoordinate.fromLngLat([19, 48.5]), k = (p1.x - p0.x) / (m1.x - m0.x); return [k, p0.x - m0.x * k, p0.y - m0.y * k]; },
  kresli(jenPosun) {
    if (!this.zap || !this.D) return; if (!jenPosun) this.spocitej();
    const c = $('#vlakyPlatno'), r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), x = c.getContext('2d'), W = Math.round(r.width * d), Hh = Math.round(r.height * d); if (c.width !== W || c.height !== Hh) { c.width = W; c.height = Hh; }
    const [k, ox, oy] = this.prepocet(), z = map.getZoom(), R = (1.9 + Math.max(0, z - 5.5) * 0.95) * d; x.clearRect(0, 0, W, Hh);
    for (const [dal, co] of [[0, '#2F6BD0'], [1, '#E8741A']]) { const p = new Path2D(), rr = R * (dal ? 1.3 : 1); for (const [s, a, b] of this.jedou) { if (s.d !== dal) continue; const X = (a * k + ox) * d, Y = (b * k + oy) * d; if (X < -20 || Y < -20 || X > W + 20 || Y > Hh + 20) continue; p.moveTo(X + rr, Y); p.arc(X, Y, rr, 0, 7); } x.lineWidth = 1.6 * d; x.strokeStyle = '#fff'; x.stroke(p); x.fillStyle = co; x.fill(p); }
  },
  pod(p, o) { if (!this.zap || !this.D) return null; const [k, ox, oy] = this.prepocet(); let n = null, m = o; for (const [s, a, b] of this.jedou) { const q = Math.hypot(a * k + ox - p.x, b * k + oy - p.y); if (q < m) { m = q; n = s; } } return n; },
  odjezdy(i, kolik = 8) { this.rejstrik ??= (() => { const r = new Map(); for (const s of this.spoje) s.u.forEach((u, j) => { if (s.od[j] && j < s.u.length - 1) { if (!r.has(u)) r.set(u, []); r.get(u).push([s, s.c[j]]); } }); return r; })(); const m = this.ted(); return (this.rejstrik.get(i) ?? []).map(([s, c]) => [s, c, (c - m + 2880) % 1440]).sort((a, b) => a[2] - b[2]).slice(0, kolik); },
};
map.on('move', () => vlaky.kresli(true)); map.on('resize', () => vlaky.kresli(true));

// ---------- Detail vpravo (na telefonu dole). Obsah se řídí tématem.
let zadost = 0;
const udaj = (h, p) => `<div>${nb(h)}<span>${nb(p)}</span></div>`;
const udaje = (l) => { const z = l.filter(Boolean); return z.length ? `<div class="udaje">${z.join('')}</div>` : ''; };
const velke = (h, p) => `<p class="velke">${nb(h)}<small>${nb(p)}</small></p>`;
const radek = (kam, n, h = '') => (kam ? `<button type="button" data-jdi="${esc(kam)}">${nb(esc(n))}<span>${nb(h)}</span></button>` : `<p>${nb(esc(n))}<span>${nb(h)}</span></p>`);
const rada = (n, l, dal = '') => (l.length ? `<div class="mc-rada"><h3>${n}</h3>${l.join('')}${dal ? `<p class="pozn">${nb(dal)}</p>` : ''}</div>` : '');
const odkaz = (u, n = 'Víc na Wikipedii') => `<a class="wiki" href="${u}" target="_blank" rel="noopener">${n}</a>`;
const mapy = (x, y) => `https://mapy.com/fnc/v1/showmap?center=${x},${y}&zoom=17&marker=true`;
const hlava = (n, kde) => `<div class="mc-hlava"><div><h2>${esc(n)}</h2>${kde ? `<p class="kde">${nb(esc(kde))}</p>` : ''}</div></div>`;
const pozn = (s) => `<p class="pozn">${nb(s)}</p>`;
function ukazKartu(html) { D.innerHTML = `<button type="button" class="zavri" aria-label="Zavřít">${IK.x}</button>${html}`; D.hidden = false; D.scrollTop = 0; $('#app').classList.add('sDetailem'); }
function zvyrazni({ pl = [], ca = [], bo = [] } = {}) { map.getSource('vyberPlocha').setData(fc(pl)); map.getSource('vyberCara').setData(fc(ca)); map.getSource('vyberBod').setData(fc(bo)); }
function zavri() { D.hidden = true; zadost++; stav.detail = null; zvyrazni(); $('#app').classList.remove('sDetailem'); }
const obecNaBode = async (x, y) => { const f = (await zajistiObce()).find((q) => uvnitr(q, x, y)); return f ? obce[f.properties.id] : null; };
const kdeObec = (o) => (o.kraj === 'praha' ? 'hlavní město' : `okres ${o.okres}, ${krajN[o.kraj]}`);
const procenta = (a, b) => `${cis(a / b * 100, a && a / b < 0.0995 ? 1 : 0)} %`;

function blokUkazatele(typ, id) {
  const u = ukaz(); if (!u) return ['', null];
  const PO = { kraj: 'ze 14 krajů', okres: 'ze 77 okresů', obec: `z ${cis(6254)} obcí` }, o = typ === 'obec' ? obce[id] : null;
  for (const [l, i] of typ === 'kraj' ? [['kraj', id]] : typ === 'okres' ? [['okres', id], ['kraj', O.krajOkresu[O.okresy.indexOf(id)]]] : [['obec', id], ['okres', o.okres], ['kraj', o.kraj]]) {
    if (!u.u.includes(PISMENA[l])) continue; const d = spocti(u, l), x = d.v.get(i); if (x === undefined) continue;
    return [velke(cis(x, u.d), `${u.j}${l === typ ? `, ${cis(d.poradi.get(i))}. místo ${PO[l]}` : `, ${l === 'kraj' ? `údaj za celý ${krajN[i]}` : `údaj za celý okres ${i}`}`}`), u.id];
  }
  return [typ === 'kraj' ? pozn('Tenhle údaj za celý kraj ČSÚ nevydává. Klikni na některý okres.') : '', u.id];
}
const nejvetsi = (typ, id) => { const m = poradiObci.filter((o) => (typ === 'kraj' ? o.kraj === id : o.okres === id)); return m.length > 1 ? rada(typ === 'kraj' ? 'Největší města' : 'Největší obce', m.slice(0, 8).map((o) => radek(`obec:${o.i}`, o.n, `${cis(o.p)}`)), 'Číslo vpravo je počet obyvatel.') : ''; };
const okresyKraje = (typ, id) => { const l = O.okresy.filter((_, i) => O.krajOkresu[i] === id); return typ === 'kraj' && l.length > 1 ? rada('Okresy', l.map((o) => radek(`okres:${o}`, o))) : ''; };

const OBSAH = {
  async lide(typ, id, r) {
    const [b, uid] = blokUkazatele(typ, id), okr = typ === 'obec' ? S.okresy[obce[id].okres] : null, dv = r.prod;
    const vek = `<div><b>Věk obyvatel</b><div class="pruh" style="margin-top:8px"><i style="--b:#F08829;--w:${r.deti / r.ob * 100}%"></i><i style="--b:#7D8DA8;--w:${dv / r.ob * 100}%"></i><i style="--b:#1B2A4A;--w:${r.sen / r.ob * 100}%"></i></div><div class="pruhy"><span style="--b:#F08829">do 15 let: ${procenta(r.deti, r.ob)}</span><span style="--b:#7D8DA8">15 až 64 let: ${procenta(dv, r.ob)}</span><span style="--b:#1B2A4A">65 a víc: ${procenta(r.sen, r.ob)}</span></div></div>`;
    return b + vek + udaje([uid !== 'obyvatele' && udaj(cis(r.ob), 'obyvatel'), uid !== 'hustota' && udaj(cis(r.ob / r.km, r.ob / r.km < 10 ? 1 : 0), 'lidí na km²'), udaj(cis(r.nar), `${skl(r.nar, 'narozené dítě', 'narozené děti', 'narozených dětí')} za rok 2025`), udaj(`${r.steh > 0 ? '+' : ''}${cis(r.steh)}`, 'lidí stěhováním za rok 2025'), uid !== 'vzdelani' && r.v15 && udaj(procenta(r.vs, r.v15), 'vysokoškoláků nad 15 let'), typ !== 'obec' && r.dozZ && udaj(`${cis(r.dozM, 1)} a ${cis(r.dozZ, 1)} let`, 'naděje dožití mužů a žen'), typ === 'obec' && okr?.dozZ && obce[id].kraj !== 'praha' && udaj(`${cis((okr.dozM + okr.dozZ) / 2, 1)} let`, 'naděje dožití v okrese'), typ === 'kraj' && uid !== 'cizinci' && r.ciz && udaj(cis(r.ciz), 'cizinců')]) + (typ === 'obec' ? '' : nejvetsi(typ, id) + okresyKraje(typ, id)) + pozn('Zdroj: ČSÚ, obyvatelé k 31. 12. 2025, vzdělání Sčítání 2021.');
  },
  async priroda(typ, id, r) {
    const [P, R, Vr] = await Promise.all([nacti('priroda'), nacti('reky'), nacti('vrcholy')]), ha = r.km * 100, d = typ === 'obec' ? (await nacti('obce-detail'))[id] : null; let toky = R.toky;
    if (d?.r?.some((i) => i >= toky.length)) toky = [...toky, ...await nacti('potoky')];
    const ost = Math.max(0, ha - r.les - r.voda - r.orna - r.louky), cast = [['#5E9E3E', 'lesy', r.les], ['#4C9BD6', 'voda', r.voda], ['#D9A94B', 'pole', r.orna], ['#B7D07A', 'louky', r.louky], ['#B9B3A6', 'ostatní', ost]];
    const vy = d ? d.h : r.vrch, chr = d ? (d.v ?? []).reduce((a, q) => a + q[1], 0) : r.chr, mala = d ? d.m ?? [] : null, velka = d ? d.v ?? [] : r.velka, str = d ? d.t ?? 0 : r.stromy, pr = r.les / ha * 100;
    return velke(`${cis(pr, pr < 10 ? 1 : 0)} %`, `území pokrývá les, celé Česko má ${cis(34)} %`) + `<div><div class="pruh">${cast.map(([b, , x]) => `<i style="--b:${b};--w:${x / ha * 100}%"></i>`).join('')}</div><div class="pruhy">${cast.map(([b, n, x]) => `<span style="--b:${b}">${n} ${procenta(x, ha)}</span>`).join('')}</div></div>`
      + udaje([d && obce[id].m && udaj(`${cis(obce[id].m)} m n. m.`, 'nadmořská výška'), udaj(chr ? `${cis(Math.min(100, chr), chr < 10 ? 1 : 0)} %` : 'nic', 'území je v národním parku nebo CHKO'), udaj(cis(mala ? mala.length : r.mala), `${skl(mala ? mala.length : r.mala, 'malá rezervace nebo památka', 'malé rezervace a památky', 'malých rezervací a památek')}`), udaj(cis(str), skl(str, 'památný strom', 'památné stromy', 'památných stromů'))])
      + (Number.isInteger(vy) ? rada('Nejvyšší vrchol', [radek(`vrchol:${vy}`, Vr[vy][2], `${cis(Vr[vy][3])} m`)]) : '')
      + (d ? rada('Řeky a potoky v obci', (d.r ?? []).map((i) => radek(`tok:${i}`, toky[i][0], `${cis(toky[i][2])} km`)), d.r?.length ? 'Délka celého toku v Česku.' : '') : rada('Nejdelší řeky', r.reky.map(([i, km]) => radek(`tok:${i}`, toky[i][0], `${cis(km)} km`)), `Délka úseku ${lok(typ, id)}.`))
      + rada('Velká chráněná území', velka.map(([i, x]) => radek(`velka:${i}`, P.velka[i][1], d ? `${cis(x)} % obce` : `${cis(x)} km²`)))
      + (mala?.length ? rada('Rezervace a přírodní památky', mala.slice(0, 6).map((i) => radek(`mala:${i}`, P.mala[i][1], TYPY[P.mala[i][0]][1])), mala.length > 6 ? `A dalších ${mala.length - 6}, uvidíš je na mapě.` : '') : '') + (typ === 'kraj' ? okresyKraje(typ, id) : '')
      + pozn('Zdroj: ČSÚ, druhy pozemků 2025. AOPK ČR a OpenStreetMap, prosinec 2026.');
  },
  async doprava(typ, id, r) {
    const cast = C().id, d = typ === 'obec' ? (await nacti('obce-detail'))[id] : null, o = d && obce[id];
    if (cast === 'zeleznice') {
      const W = await nacti('vlaky'), st = d ? (d.s ?? []) : r.stan[1], por = [...st].sort((a, b) => W.stanice[b][3] - W.stanice[a][3]);
      if (d && !st.length) { const n = W.stanice.map((s, i) => [kmMezi(s[0], s[1], o.x, o.y), i]).filter(([, i]) => W.stanice[i][3]).sort((a, b) => a[0] - b[0]).slice(0, 3); return velke('Vlak tu nestaví', 'v obci není žádná stanice ani zastávka v provozu') + rada('Nejbližší stanice', n.map(([km, i]) => radek(`stanice:${i}`, W.stanice[i][2], `${cis(km, km < 10 ? 1 : 0)} km`)), 'Vzdušnou čarou.') + pozn('Zdroj: jízdní řád Správy železnic, 6. 10. 2026.'); }
      const n = d ? st.length : r.stan[0]; return velke(cis(n), `${skl(n, 'stanice nebo zastávka', 'stanice a zastávky', 'stanic a zastávek')}, kde staví vlaky`) + rada(n > 1 ? 'Nejrušnější stanice' : 'Stanice', por.slice(0, 8).map((i) => radek(`stanice:${i}`, W.stanice[i][2], cis(W.stanice[i][3]))), 'Číslo vpravo je počet odjezdů za běžný pracovní den. Klikni a uvidíš nejbližší odjezdy.') + (d ? '' : okresyKraje(typ, id)) + pozn('Zdroj: jízdní řád Správy železnic, 6. 10. 2026.');
    }
    if (cast === 'letiste') {
      const L = (await nacti('doprava-mista')).letiste, l = d ? d.l ?? [] : r.let, m = o && L.filter((q) => q[4] !== -1).map((q) => [kmMezi(q[0], q[1], o.x, o.y), q]).sort((a, b) => a[0] - b[0])[0], kam = (i) => { const v = L[i][4] !== -1 ? 'letisteM' : 'letisteX'; return `bod:${v}:${L.filter((q) => (q[4] !== -1) === (v === 'letisteM')).indexOf(L[i])}`; };
      return (m ? velke(`${cis(m[0])} km`, `vzdušnou čarou na nejbližší mezinárodní letiště: ${m[1][2]}`) : velke(cis(l.length), `${skl(l.length, 'letiště', 'letiště', 'letišť')} ${lok(typ, id)}`)) + rada('Letiště', l.slice(0, 12).map((i) => radek(kam(i), L[i][2], L[i][4] > 0 ? `${strucne(L[i][4], 1)} cestujících` : ''))) + pozn(`Zdroj: ${OSM}`);
    }
    const okres = typ === 'obec' ? S.okresy[o.okres] : null;
    if (d) return velke(d.d[1] < 0.3 ? `Dálnice ${d.d[0]}` : `${cis(d.d[1], d.d[1] < 10 ? 1 : 0)} km`, d.d[1] < 0.3 ? 'vede přímo přes území obce' : `vzdušnou čarou k nejbližší dálnici ${d.d[0]}`) + udaje([udaj((d.i ?? []).length ? d.i.map((x) => (Number.isFinite(+x) ? `I/${x}` : x)).join(', ') : 'žádná', 'silnice I. třídy v obci'), udaj(cis(d.c ?? 0), skl(d.c ?? 0, 'čerpací stanice', 'čerpací stanice', 'čerpacích stanic')), udaj(cis(d.n ?? 0), skl(d.n ?? 0, 'místo s nabíječkou', 'místa s nabíječkou', 'míst s nabíječkou')), okres && udaj(cis(okres.nehody / okres.ob * 1000, 1), 'nehody na 1 000 lidí v okrese')]) + pozn(`Zdroj: ${OSM}. Nehody: ČSÚ a Policie ČR, 2025.`);
    const km = r.dal.reduce((a, q) => a + q[1], 0); return velke(`${cis(km)} km`, km ? 'dálnic' : 'dálnic, zatím tudy žádná nevede') + rada('Dálnice', r.dal.map(([n, x]) => radek(`dalnice:${n}`, n === 'D0' ? 'D0 (Pražský okruh)' : n, `${cis(x)} km`))) + udaje([udaj(`${cis(r.i1)} km`, 'silnic I. třídy'), udaj(cis(r.cerp), 'čerpacích stanic'), udaj(cis(r.nab), 'míst s nabíječkou'), r.nehody && udaj(cis(r.nehody), 'nehod za rok 2025'), r.nehody && udaj(cis(r.usmrceni), skl(r.usmrceni, 'člověk při nich zemřel', 'lidé při nich zemřeli', 'lidí při nich zemřelo'))]) + (typ === 'kraj' ? okresyKraje(typ, id) : '') + pozn(`Zdroj: ${OSM}. Nehody: ČSÚ a Policie ČR, 2025.`);
  },
  async ekonomika(typ, id, r) {
    const [b, uid] = blokUkazatele(typ, id), okr = typ === 'obec' ? S.okresy[obce[id].okres] : null, k = typ === 'kraj' ? r : S.kraje[typ === 'obec' ? obce[id].kraj : O.krajOkresu[O.okresy.indexOf(id)]], ceny = typ === 'obec' ? okr : r, kde = typ === 'obec' ? ' v okrese' : '', vkr = typ === 'kraj' ? '' : ' v kraji';
    return b + udaje([uid !== 'mzda' && udaj(`${cis(k.mzda)} Kč`, `průměrná hrubá mzda${vkr}`), uid !== 'nezamestnanost' && udaj(`${cis(r.uch / r.prod * 100, r.uch ? 1 : 0)} %`, 'nezaměstnanost, konec roku 2024'), uid !== 'byt' && ceny.byt && udaj(`${cis(ceny.byt)} Kč`, `za m² bytu${kde}`), uid !== 'dum' && ceny.dum && udaj(`${cis(ceny.dum)} Kč`, `za m² domu${kde}`), udaj(cis(r.firmy_akt), 'aktivních firem a živnostníků'), udaj(cis(r.byty), `${skl(r.byty, 'nový byt', 'nové byty', 'nových bytů')} za rok 2025`), uid !== 'rozpocet' && typ === 'obec' && udaj(`${cis(r.prijmy / 1000, r.prijmy < 1e5 ? 1 : 0)} mil. Kč`, 'příjmy obce za rok 2025'), uid !== 'hdp' && typ === 'kraj' && udaj(`${cis(r.hdp)} %`, 'HDP na obyvatele, průměr EU je 100 %'), udaj(cis(r.luzka), 'lůžek pro turisty')]) + (typ === 'kraj' ? okresyKraje(typ, id) : typ === 'okres' ? rada('Nezaměstnanost ve větších obcích', poradiObci.filter((o) => o.okres === id).slice(0, 8).map((o) => radek(`obec:${o.i}`, o.n, `${cis(t.uch[o.i] / t.prod[o.i] * 100, 1)} %`))) : '') + pozn('Zdroj: ČSÚ. Mzda 2. čtvrtletí 2026, ceny nemovitostí 2025, firmy 3. čtvrtletí 2026.');
  },
  async pamatky(typ, id, r) {
    const P = await nacti('pamatky'), d = typ === 'obec' ? (await nacti('obce-detail'))[id] : null, h = d ? d.z ?? [] : r.hrady, n = d ? h.length : r.hrady_n, u = d ? d.u ?? [] : r.unesco, ro = d ? d.o ?? [] : r.roz, roN = d ? ro.length : r.roz_n, jes = d ? d.j ?? [] : r.jes, zoo = d ? d.x ?? [] : r.zoo, mu = d ? d.q ?? 0 : r.muz, H1 = (i) => { const f = P.hrady[i][3] === 'hrad' ? 'hrady' : P.hrady[i][3] === 'zámek' ? 'zamky' : 'zriceniny'; return `pam:${f}:${i}`; };
    if (d && !n && !u.length && !ro.length && !jes.length && !zoo.length && !mu) return velke('Nic většího', 'v obci nemáme na mapě hrad, zámek, rozhlednu ani muzeum') + pozn(`Zdroj: ${OSM}`);
    return velke(cis(n), skl(n, 'hrad, zámek nebo tvrz', 'hrady, zámky a tvrze', 'hradů, zámků, zřícenin a tvrzí')) + udaje([udaj(cis(roN), skl(roN, 'rozhledna', 'rozhledny', 'rozhleden')), udaj(cis(mu), skl(mu, 'muzeum', 'muzea', 'muzeí'))]) + rada('Světové dědictví UNESCO', u.map((i) => radek(`pam:unesco:${i}`, P.unesco[i][2], P.unesco[i][3]))) + rada(n > h.length ? 'Známé hrady a zámky' : 'Hrady a zámky', h.slice(0, 8).map((i) => radek(H1(i), P.hrady[i][2], P.hrady[i][3])), n > Math.min(8, h.length) ? 'Ostatní uvidíš na mapě.' : '') + rada('Rozhledny', ro.slice(0, 5).map((i) => radek(`pam:rozhledny:${i}`, P.rozhledny[i][2], P.rozhledny[i][3] ? `${P.rozhledny[i][3]} m` : ''))) + rada('Přístupné jeskyně', jes.map((i) => radek(`pam:jeskyne:${i}`, P.jeskyne[i][2]))) + rada('Zoo', zoo.map((i) => radek(`pam:zoo:${i}`, P.zoo[i][2]))) + (typ === 'kraj' ? okresyKraje(typ, id) : '') + pozn(`Zdroj: ${OSM}`);
  },
  async sluzby(typ, id, r) {
    const P = await nacti('sluzby'), d = typ === 'obec' ? (await nacti('obce-detail'))[id] : null, nem = d ? d.N ?? [] : r.nem, sk = d ? d.S ?? [] : r.vs_, x = d ? [d.L ?? 0, d.P ?? 0, d.B ?? 0, d.F ?? 0] : [r.lek, r.post, r.knih, r.pol]; let bliz = '';
    if (d && !nem.length) { const o = obce[id], n = P.nemocnice.map((q, i) => [kmMezi(q[0], q[1], o.x, o.y), i]).sort((a, b) => a[0] - b[0])[0]; bliz = [velke(`${cis(n[0], n[0] < 10 ? 1 : 0)} km`, 'vzdušnou čarou do nejbližší nemocnice'), rada('Nejbližší nemocnice', [radek(`bod:nemocnice:${n[1]}`, P.nemocnice[n[1]][2])])]; }
    return (bliz ? bliz[0] : velke(cis(nem.length), skl(nem.length, 'nemocnice', 'nemocnice', 'nemocnic'))) + udaje([x[0] && udaj(cis(x[0]), skl(x[0], 'lékárna', 'lékárny', 'lékáren')), x[1] && udaj(cis(x[1]), skl(x[1], 'pošta', 'pošty', 'pošt')), x[2] && udaj(cis(x[2]), skl(x[2], 'knihovna', 'knihovny', 'knihoven')), x[3] && udaj(cis(x[3]), skl(x[3], 'služebna policie', 'služebny policie', 'služeben policie'))]) + rada('Nemocnice', nem.slice(0, 10).map((i) => radek(`bod:nemocnice:${i}`, P.nemocnice[i][2])), nem.length > 10 ? `A dalších ${nem.length - 10}, uvidíš je na mapě.` : '') + (bliz ? bliz[1] : '') + rada('Vysoké školy', sk.slice(0, 10).map((i) => radek(`bod:skoly:${i}`, P.skoly[i][2])), sk.length > 10 ? `A dalších ${sk.length - 10}, uvidíš je na mapě.` : '') + (typ === 'kraj' ? okresyKraje(typ, id) : '') + pozn(`Zdroj: ${OSM}. Některé služby v mapě můžou chybět.`);
  },
};
const TYPY = { NPR: ['národní přírodní rezervace', 'národní rezervace'], PR: ['přírodní rezervace', 'rezervace'], NPP: ['národní přírodní památka', 'národní památka'], PP: ['přírodní památka', 'památka'] };
const RODIC = { velka: ['priroda'], mala: ['priroda'], parky: ['priroda'], geoparky: ['priroda'], tok: ['priroda'], voda: ['priroda'], vrchol: ['priroda'], dalnice: ['doprava', 'silnice'], s1: ['doprava', 'silnice'], s2: ['doprava', 'silnice'], stanice: ['doprava', 'zeleznice'], vlak: ['doprava', 'zeleznice'] };

async function detailOblasti(typ, id, ticho) {
  const z = ++zadost, r = zaznam(typ, id), kde = typ === 'kraj' ? (id === 'praha' ? '' : `kraj, ${cis(r.km)} km²`) : typ === 'okres' ? `${krajN[O.krajOkresu[O.okresy.indexOf(id)]]}, ${cis(r.km)} km²` : kdeObec(obce[id]), o = typ === 'obec' ? obce[id] : null;
  if (!ticho) ukazKartu(hlava(jmeno(typ, id), kde) + '<p class="pozn">Načítám údaje…</p>');
  let s; try { s = await OBSAH[stav.tema](typ, id, r); } catch (e) { console.error(e); s = pozn('Údaje se nepodařilo načíst. Zkus to znovu.'); }
  if (z !== zadost) return; const a = typ === 'kraj' ? krajN[id].replace('Hlavní město ', '') : typ === 'okres' ? (id === 'Praha' ? 'Praha' : `Okres ${id}`) : o.w || o.n;
  ukazKartu(hlava(jmeno(typ, id), kde) + s + (o && o.w === null ? odkaz(wikiHledej(`${o.n} okres ${o.okres}`), 'Najít na Wikipedii') : odkaz(wiki(a))));
}
// Místa, řeky, parky a další prvky. Každý vrací nadpis, obsah a co zvýraznit.
const PRVKY = {
  async velka(i) { const P = (await nacti('priroda')).velka, [typ, n, km, od, x, y, pl] = P[i], np = typ === 'NP', r = P.filter((q) => q[0] === typ && q[2] > km).length + 1; return { h: hlava(n, np ? 'národní park' : 'chráněná krajinná oblast') + velke(`${cis(km, km < 100 ? 1 : 0)} km²`, `${r > 1 ? `${r}. ` : ''}největší ${np ? 'ze 4 národních parků' : 'z 27 CHKO'}`) + udaje([udaj(od, 'vyhlášení'), udaj(`${cis(km / 496, km < 4960 ? 1 : 0)}×`, 'rozloha Prahy')]) + odkaz(wiki(np ? n : n.replace('CHKO', 'Chráněná krajinná oblast'))) + pozn('Zdroj: AOPK ČR, prosinec 2026.'), pl: prvek(plocha(pl)), max: 11 }; },
  async mala(i) { const [typ, n, ha, x, y, pl] = (await nacti('priroda')).mala[i], o = await obecNaBode(x, y); return { h: hlava(n, TYPY[typ][0]) + velke(ha >= 100 ? `${cis(ha / 100, 1)} km²` : `${cis(ha, ha < 10 ? 1 : 0)} ha`, `rozloha, asi ${cis(Math.max(1, ha / 0.714))} ${skl(Math.round(ha / 0.714) || 1, 'fotbalové hřiště', 'fotbalová hřiště', 'fotbalových hřišť')}`) + (o ? rada('Kde to je', [radek(`obec:${o.i}`, o.n, kdeObec(o))]) : '') + odkaz(mapy(x, y), 'Ukázat na Mapy.com') + pozn('Zdroj: AOPK ČR, prosinec 2026.'), pl: prvek(plocha(pl)), max: 13.5 }; },
  async parky(i) { const [n, x, y, pl] = (await nacti('priroda')).parky[i]; return { h: hlava(n, 'přírodní park') + pozn('Přírodní park vyhlašuje kraj. Hlídá hlavně vzhled krajiny, třeba aby v ní nevyrostla rušivá stavba.') + odkaz(wikiHledej(`Přírodní park ${n}`), 'Najít na Wikipedii'), pl: prvek(plocha(pl)), max: 12 }; },
  async geoparky(i) { const [n, d, x, y, pl] = (await nacti('priroda')).geoparky[i]; return { h: hlava(`Geopark ${n}`, d === 'UN' ? 'globální geopark UNESCO' : 'národní geopark') + pozn('Geopark ukazuje, jak vznikala krajina: skály, lomy, jeskyně nebo staré sopky.') + odkaz(wikiHledej(`Geopark ${n}`), 'Najít na Wikipedii'), pl: prvek(plocha(pl)), max: 11 }; },
  async tok(i) {
    const R = (await nacti('reky')).toky, r = i < R.length ? R[i] : (await nacti('potoky'))[i - R.length], [n, d, km, cel, w, usti, l] = r, por = R.filter((q) => q[2] > km).length + 1, druh = { r: 'řeka', k: 'umělý kanál', p: 'potok' }[d];
    return { h: hlava(n, druh) + velke(`${cis(km, km < 20 ? 1 : 0)} km`, `délka v Česku${por <= 50 ? `, ${por}. nejdelší tok` : ''}`) + udaje([cel > km * 1.03 + 1 && udaj(`${cis(cel)} km`, 'délka celého toku'), usti && udaj(usti, 'kam se vlévá')]) + (w ? odkaz(wiki(w)) : odkaz(wikiHledej(`${n} ${druh}`), 'Najít na Wikipedii')) + pozn('Délku v Česku počítáme z mapy OpenStreetMap, a to jen pro úsek s tímhle jménem. Od úřední se může lišit.'), ca: prvek(cary(l)), max: 13 };
  },
  async voda(i) { const [n, d, ha, x, y, pl] = (await nacti('voda'))[i], o = await obecNaBode(x, y); return { h: hlava(n || 'Bez názvu', d) + velke(ha >= 100 ? `${cis(ha / 100, 1)} km²` : `${cis(ha, ha < 10 ? 1 : 0)} ha`, `vodní hladina, ${cis(i + 1)}. největší v Česku`) + (o ? rada('Kde to je', [radek(`obec:${o.i}`, o.n, kdeObec(o))]) : '') + odkaz(mapy(x, y), 'Ukázat na Mapy.com') + pozn(`Zdroj: ${OSM}`), pl: prvek(plocha(pl)), max: 14 }; },
  async vrchol(i) { const W = await nacti('vrcholy'), [x, y, n, m, w, iz] = W[i], o = await obecNaBode(x, y), r = W.filter((q) => q[3] > m).length + 1; return { h: hlava(n, 'vrchol') + velke(`${cis(m)} m`, `nad mořem${r <= 200 ? `, ${r}. nejvyšší na mapě` : ''}`) + udaje([udaj(iz >= 999 ? 'žádný' : `${cis(iz, iz < 10 ? 1 : 0)} km`, iz >= 999 ? 'vyšší vrchol v Česku není' : 'k nejbližšímu vyššímu vrcholu')]) + (o ? rada('Kde to je', [radek(`obec:${o.i}`, o.n, kdeObec(o))]) : '') + (w ? odkaz(wiki(w)) : odkaz(mapy(x, y), 'Ukázat na Mapy.com')) + pozn(`Zdroj: ${OSM}`), bo: [x, y], z: 11 }; },
  async dalnice(n) { await zajisti('dalnice'); const q = V.dalnice[Number.isInteger(+n) ? +n : V.dalnice.findIndex((d) => d.n === n)], km = delka(q.g), kr = O.kraje.map((k) => [k, S.kraje[k].dal.find((d) => d[0] === q.n)?.[1]]).filter((k) => k[1]).sort((a, b) => b[1] - a[1]); return { h: hlava(q.n === 'D0' ? 'Pražský okruh (D0)' : `Dálnice ${q.n}`, 'v provozu') + velke(`${cis(km)} km`, 'hotových úseků') + rada('Kudy vede', kr.map(([k, x]) => radek(`kraj:${k}`, krajN[k], `${cis(x)} km`))) + odkaz(wiki(q.n === 'D0' ? 'Dálnice D0' : `Dálnice ${q.n}`)) + pozn('Délku počítáme z mapy OpenStreetMap, může se lišit od úřední.'), ca: prvek(q.g), max: 11 }; },
  async s1(i) { await zajisti('s1'); const q = V.s1[i], cislo = Number.isFinite(+q.n) || /^\d/.test(q.n); return { h: hlava(cislo ? `Silnice I/${q.n}` : q.n === 'MO' ? 'Městský okruh v Praze' : q.n, 'silnice I. třídy') + velke(`${cis(delka(q.g))} km`, 'délka v Česku') + odkaz(cislo ? wiki(`Silnice I/${q.n}`) : wikiHledej('Městský okruh Praha'), cislo ? undefined : 'Najít na Wikipedii') + pozn('Délku počítáme z mapy OpenStreetMap, může se lišit od úřední.'), ca: prvek(q.g), max: 12 }; },
  async s2(i) { await zajisti('s2'); const q = V.s2[i]; return { h: hlava(`Silnice II/${q.n}`, 'krajská silnice II. třídy') + velke(`${cis(delka(q.g))} km`, 'délka v Česku') + pozn(`Zdroj: ${OSM}`), ca: prvek(q.g), max: 13 }; },
  async stanice(i) { const W = await nacti('vlaky'); await zajisti('vlaky'); const [x, y, n, o, dal] = W.stanice[i], l = vlaky.odjezdy(i); return { h: hlava(n, 'železniční stanice nebo zastávka') + velke(cis(o), `${skl(o, 'odjezd', 'odjezdy', 'odjezdů')} za běžný pracovní den${dal ? `, z toho ${cis(dal)} ${skl(dal, 'dálkový', 'dálkové', 'dálkových')}` : ''}`) + rada('Nejbližší odjezdy', l.map(([s, c]) => radek(null, `${vlaky.hod(c)}  ${s.cil}`, s.n))) + odkaz(mapy(x, y), 'Ukázat na Mapy.com') + pozn('Podle jízdního řádu pro běžný pracovní den (úterý 6. 10. 2026). O víkendu a o svátcích jezdí vlaky jinak, spojení si vždy ověř.'), bo: [x, y], z: 11 }; },
  async vlak(i) { const s = vlaky.spoje[i], W = vlaky.D, m = vlaky.m < s.a ? vlaky.m + 1440 : vlaky.m, l = []; s.u.forEach((u, j) => { if (s.c[j] >= m && s.od[j] && s.u[j - 1] === u) l.push([u, s.c[j]]); }); const k = s.u.at(-1); if (!l.length || l.at(-1)[0] !== k) l.push([k, s.b]); return { h: hlava(`${s.n} do stanice ${s.cil}`, s.d ? 'dálkový vlak' : 'regionální vlak') + rada('Další zastávky', l.slice(0, 7).map(([u, c]) => radek(`stanice:${u}`, W.stanice[u][2], vlaky.hod(c))), l.length > 7 ? `A dalších ${l.length - 7}.` : '') + pozn('Podle jízdního řádu pro běžný pracovní den, bez zpoždění.') }; },
  async bod(k) {
    const [id, i] = k.split(':'); await zajisti(id); const o = V[id][+i], ob = await obecNaBode(o.x, o.y), kde = ob ? `${ob.n}${ob.kraj === 'praha' ? '' : `, okres ${ob.okres}`}` : '', zn = ['cerpaci', 'nabijecky'].includes(id); let s = '';
    if (id === 'firmy') s = velke(`${cis(o.v, 0)} mld. Kč`, `tržby za rok 2024, ${V.firmy.filter((q) => q.v > o.v).length + 1}. největší firma`); if (id === 'letisteM') s = o.v ? velke(cis(o.v), 'cestujících za rok 2025') : pozn('Počet cestujících za rok 2025 zatím nemáme ověřený.');
    if (id === 'unesco') s = velke(o.v, 'rok zápisu na seznam světového dědictví'); if (id === 'rozhledny' && o.m) s = velke(`${cis(o.m)} m`, 'výška stavby'); if (id === 'stromy') s = velke(cis(o.v), skl(o.v, 'strom', 'stromy', 'stromů')); if (id === 'elektrarny') s = velke(o.d.startsWith('na ') ? o.d.replace('na ', 'na ') : o.d, 'elektrárna');
    if (o.kod) s += udaje([udaj(o.kod, 'mezinárodní kód letiště')]);
    return { h: hlava(o.n, [o.d && id !== 'elektrarny' ? o.d : DRUH[id], kde].filter(Boolean).join(', ')) + s + (o.w ? odkaz(wiki(o.w)) : '') + `<a class="wiki druhy" href="${mapy(o.x, o.y)}" target="_blank" rel="noopener">Ukázat na Mapy.com</a>` + pozn(id === 'firmy' ? 'Zdroj: CZECH TOP 100, tržby za rok 2024. Bod je v místě sídla.' : id === 'stromy' ? 'Zdroj: AOPK ČR, prosinec 2026.' : `Zdroj: ${OSM}`), bo: [o.x, o.y], z: zn ? 14 : 12.5 };
  },
};
async function detailPrvku(typ, id, bezPohybu) {
  const z = ++zadost; let q; try { q = await PRVKY[typ](/^\d+$/.test(id) ? +id : id); } catch (e) { console.error(e); hlaska('Údaje se nepodařilo načíst. Zkus to znovu.'); return; }
  if (z !== zadost) return; ukazKartu(q.h); zvyrazni({ pl: q.pl ? [q.pl] : [], ca: q.ca ? [q.ca] : [], bo: q.bo ? [bod(...q.bo)] : [] });
  if (bezPohybu) return; if (q.bo) naBod(q.bo, bezPohybu === undefined ? q.z : 0); else if (q.pl || q.ca) { const b = box(q.pl ?? q.ca); jedNa([[b[0], b[1]], [b[2], b[3]]], q.max); }
}
function obnovDetail() { const d = stav.detail; if (!d) return; if (OBLASTI.includes(d[0])) detailOblasti(d[0], d[1], true); else zavri(); }

// ---------- Pohyb a výběr
const jedNa = (b, max) => map.fitBounds(b, { padding: okraj(), maxZoom: max ?? 13, duration: klid ? 0 : 900 });
const naBod = ([x, y], z) => { const o = okraj(); map.easeTo({ center: [x, y], zoom: Math.max(map.getZoom(), z ?? 0), offset: [(o.left - o.right) / 2, (o.top - o.bottom) / 2], duration: klid ? 0 : 900 }); };
const tvar = (typ, id) => (typ === 'kraj' ? krajeF.find((f) => f.properties.id === id) : typ === 'okres' ? okresyF.find((f) => f.properties.id === id) : obceF?.[id]);
async function vyberOblast(typ, id, kamera) {
  if (typ === 'okres' && id === 'Praha') { typ = 'kraj'; id = 'praha'; }
  const k = typ === 'kraj' ? id : typ === 'okres' ? O.krajOkresu[O.okresy.indexOf(id)] : obce[id].kraj, u = ukaz(), novy = stav.kraj !== k;
  if (typ === 'kraj' || (stav.kraj && novy)) { stav.kraj = k; if (u && stav.uroven === 'kraj' && (u.u.includes('b') || u.u.includes('o'))) { stav.urovenPred = 'kraj'; stav.uroven = u.u.includes('b') ? 'obec' : 'okres'; } kresliPanel(); kresliInfo(); prekresli(); }
  stav.detail = [typ, id]; pasma(true); const p = detailOblasti(typ, id); if (typ === 'obec' && !obceF) await zajistiObce().catch(() => {}); const f = tvar(typ, id); if (f && stav.detail?.[1] === id) { zvyrazni({ pl: [f] }); const b = box(f); if (kamera) naBod(kamera, 13); else jedNa([[b[0], b[1]], [b[2], b[3]]], typ === 'obec' ? 12 : 12.5); } zpetka(); return p;
}
function vyberPrvek(typ, id, bezPohybu) { stav.detail = [typ, id]; pasma(true); return detailPrvku(typ, id, bezPohybu); }
function celeCesko() { stav.kraj = null; if (stav.urovenPred) { stav.uroven = stav.urovenPred; stav.urovenPred = null; } zavri(); kresliPanel(); kresliInfo(); prekresli(); jedNa(CESKO); }
// Odkaz z karty, žebříčku nebo hledání: přepne správné téma, zapne vrstvu a skočí na místo
async function jdi(kam) {
  const i = kam.indexOf(':'); let typ = kam.slice(0, i), id = kam.slice(i + 1);
  if (OBLASTI.includes(typ)) return vyberOblast(typ, typ === 'obec' ? +id : id);
  if (typ === 'pam') { const [f, j] = id.split(':'), r = (await nacti('pamatky'))[BODY[f][1]]; id = `${f}:${r.filter((q) => BODY[f][3](q)).indexOf(r[+j])}`; typ = 'bod'; }
  const vrstva = typ === 'bod' ? id.split(':')[0] : { tok: 'reky', vrchol: 'vrcholy', velka: null }[typ] === undefined ? typ : { tok: 'reky', vrchol: 'vrcholy' }[typ] ?? 'chko';
  const [tm, ca] = RODIC[typ] ?? Object.entries(TEMATA).flatMap(([a, q]) => q.casti.filter((c) => c.filtry.some((f) => f.id === vrstva)).map((c) => [a, c.id]))[0];
  if (stav.tema !== tm || (ca && C().id !== ca)) { if (ca) stav.cast[tm] = ca; tema(tm, true); }
  const f = filtry().find((q) => q.id === vrstva); if (f && C().druh === 'vic' && !f.zap) { f.zap = true; stav.posledni[C().id] = vrstva; kresliPanel(); kresliInfo(); prekresli(); }
  if (typ === 'velka' && !filtry().find((q) => q.id === 'np').zap) { filtry().find((q) => q.id === 'np').zap = true; kresliPanel(); prekresli(); }
  if (C().druh === 'volba' && f && stav.volba[tm] !== vrstva) { stav.volba[tm] = vrstva; kresliPanel(); kresliInfo(); prekresli(); }
  return vyberPrvek(typ, id);
}
D.onclick = (e) => { if (e.target.closest('.zavri')) { zavri(); pasma(true); if (stav.kraj) vyberJenKraj(); return; } const b = e.target.closest('[data-jdi]'); if (b) jdi(b.dataset.jdi); };
const vyberJenKraj = () => { const f = tvar('kraj', stav.kraj); zvyrazni({ pl: [f] }); };
$('#zpet').onclick = () => { const d = stav.detail; if (stav.kraj && d && d[0] !== 'kraj' && !(d[0] === 'obec' && stav.kraj === 'praha')) vyberOblast('kraj', stav.kraj); else celeCesko(); };
$('#plus').onclick = () => map.zoomIn(); $('#minus').onclick = () => map.zoomOut();
$('#siroko').onclick = (e) => { const z = $('#app').classList.toggle('siroka'); e.currentTarget.setAttribute('aria-label', z ? 'Ukázat panel' : 'Skrýt panel'); };
const zpetka = () => { const z = !!stav.kraj || map.getZoom() > domaci + 0.35; $('#zpet').hidden = !z; $('#zpet span').textContent = stav.kraj && stav.detail && stav.detail[0] !== 'kraj' ? KRATCE[stav.kraj] + (['praha', 'vysocina'].includes(stav.kraj) ? '' : ' kraj') : 'Celé Česko'; $('#app').classList.toggle('zblizka', z); };
map.on('zoomend', zpetka); map.on('moveend', zpetka);
const srovnej = () => { map.resize(); if (!stav.kraj && !stav.detail && $('#zpet').hidden) { map.setMinZoom(0); map.fitBounds(CESKO, { padding: okraj(), duration: 0 }); domaci = map.getZoom(); map.setMinZoom(domaci - 0.5); pasma(true); } };
new ResizeObserver(srovnej).observe($('#obalMapy'));

// Moje okolí: jen na kliknutí, sama se mapa posune jen tehdy, když už člověk polohu dřív povolil
function mojePoloha(ticho) {
  if (!navigator.geolocation) { if (!ticho) hlaska('Polohu tenhle prohlížeč neumí. Najdi svou obec v hledání nahoře.'); return; }
  if (!ticho) hlaska('Hledám tvoji polohu…');
  navigator.geolocation.getCurrentPosition(async (p) => { const { longitude: x, latitude: y } = p.coords, o = await obecNaBode(x, y).catch(() => null); $('#hlaska').hidden = true; if (!o) { if (!ticho) hlaska('Vypadá to, že teď nejsi v Česku.'); return; } map.getSource('ja').setData(fc([bod(x, y)])); vyberOblast('obec', o.i, [x, y]); }, (e) => { if (!ticho) hlaska(e.code === 1 ? 'Poloha tu není povolená. Povol ji v nastavení prohlížeče, nebo najdi svou obec v hledání nahoře.' : 'Polohu se nepodařilo zjistit. Zkus to znovu, nebo najdi svou obec v hledání nahoře.'); }, { maximumAge: 6e5, timeout: 10000 });
}
$('#ja').onclick = () => mojePoloha();

// ---------- Co je pod prstem nebo kurzorem
const cilova = () => { const l = uroven(); if (l && l !== 'kraj') return l; return stav.kraj || map.getZoom() > domaci + 1.3 ? 'obec' : 'kraj'; };
function coJePod(p, dotyk) {
  const o = dotyk ? 13 : 5, b = [[p.x - o, p.y - o], [p.x + o, p.y + o]], vid = (l) => l.filter((x) => map.getLayer(x) && map.getLayoutProperty(x, 'visibility') !== 'none');
  const najdi = (l) => { const w = vid(l); if (!w.length) return; return map.queryRenderedFeatures(b, { layers: w }).map((f) => { const g = f.geometry.type === 'Point' ? map.project(f.geometry.coordinates) : p; return [Math.hypot(g.x - p.x, g.y - p.y), f]; }).sort((x, y) => x[0] - y[0])[0]?.[1]; };
  const pod = (l) => { const w = vid(l); return w.length ? map.queryRenderedFeatures(p, { layers: w })[0] : undefined; }; let f;
  const s = vlaky.pod(p, dotyk ? 14 : 8); if (s && map.getZoom() > 6.4) return ['vlak', String(s.i), `${s.n} směr ${s.cil}`, 'Klikni a uvidíš další zastávky'];
  const body = zapnute().filter((q) => BODY[q.id]).flatMap((q) => [`b-${q.id}`, `s-${q.id}`]);
  if ((f = najdi(body))) { const id = f.layer.id.slice(2), q = V[id][f.properties.i]; return ['bod', `${id}:${f.properties.i}`, q.n, id === 'firmy' ? `${cis(q.v)} mld. Kč` : id === 'elektrarny' ? `${q.d} elektrárna`.replace(/^(na \S+) elektrárna$/, 'elektrárna $1') : q.d || DRUH[id]]; }
  if ((f = najdi(['stanice', 'staniceJm']))) return ['stanice', String(f.properties.i), f.properties.n, `${cis(f.properties.o)} odjezdů za den`];
  if ((f = najdi(['vrcholy']))) return ['vrchol', String(f.properties.i), f.properties.n, `${cis(f.properties.m)} m`];
  if ((f = najdi(['npJm', 'chkoJm']))) return ['velka', String(f.properties.i), f.properties.n, ''];
  if ((f = najdi(['mestaJmena', 'mesta']))) { const q = obce[f.properties.i], u = ukaz(), x = u && u.u.includes('b') ? spocti(u, 'obec').v.get(q.i) : undefined; return ['obec', q.i, q.n, x !== undefined ? `${cis(x, u.d)} ${u.j}` : `okres ${q.okres}`]; }
  if ((f = najdi(['dalniceJm', 'dalnice']))) return ['dalnice', String(f.properties.i), `Dálnice ${f.properties.n}`, ''];
  if ((f = najdi(['s1Jm', 's1']))) return /^\d+[A-Z]?$/.test(f.properties.n) || f.properties.n === 'MO' ? ['s1', String(f.properties.i), f.properties.n === 'MO' ? 'Městský okruh v Praze' : `Silnice I/${f.properties.n}`, ''] : ['nic', '', 'Silnice I. třídy', ''];
  if (map.getZoom() > 8 && (f = najdi(['s2Jm', 's2']))) return ['s2', String(f.properties.i), `Silnice II/${f.properties.n}`, ''];
  if ((f = najdi(['stavba']))) return ['nic', '', 'Úsek ve stavbě', ''];
  if ((f = pod(['voda']))) { const q = hotove.voda[f.properties.i]; if (q[0] || map.getZoom() > 9) return ['voda', String(f.properties.i), q[0] || q[1], q[0] ? q[1] : '']; }
  if ((f = najdi(['reky'])) && f.properties.i >= 0 && (f.properties.d > 60 || map.getZoom() > 7.6)) return ['tok', String(f.properties.i), f.properties.n, `${cis(f.properties.d)} km`];
  if (map.getZoom() > 8.4 && (f = najdi(['potoky']))) return ['tok', String(f.properties.i), f.properties.n, `${cis(f.properties.d, f.properties.d < 10 ? 1 : 0)} km`];
  if ((f = map.getZoom() > 8 ? najdi(['malaBod']) ?? pod(['mala']) : undefined)) { const q = hotove.priroda.mala[f.properties.i]; return ['mala', String(f.properties.i), q[1], TYPY[q[0]][0]]; }
  if ((f = pod(['np', 'chko']))) return ['velka', String(f.properties.i), f.properties.n, ''];
  if ((f = pod(['parky', 'geoparky']))) return [f.layer.id, String(f.properties.i), f.properties.n, f.layer.id === 'parky' ? 'přírodní park' : 'geopark'];
  let l = cilova(); if (l === 'obec' && !obceF) l = uroven()?.includes('o') && ukaz().u.includes('o') ? 'okres' : 'kraj';
  f = map.queryRenderedFeatures(p, { layers: [{ kraj: 'krajePl', okres: 'okresyPl', obec: 'obcePl' }[l]] })[0]; if (!f) return null;
  if (stav.kraj && f.properties.k !== stav.kraj) return ['kraj', f.properties.k, krajN[f.properties.k], 'Klikni a přejdi sem'];
  const id = f.properties.id, u = ukaz(), x = u && u.u.includes(PISMENA[l]) ? spocti(u, l).v.get(id) : undefined; return [l, id, jmeno(l, id), x !== undefined ? `${cis(x, u.d)} ${u.j}` : l === 'obec' ? `okres ${obce[id].okres}` : ''];
}
map.on('click', (e) => {
  otevri(false); const c = coJePod(e.point, e.originalEvent.pointerType === 'touch' || uzka()); if (!c) { if (stav.kraj || stav.detail) celeCesko(); return; }
  if (c[0] === 'nic') return; if (OBLASTI.includes(c[0])) vyberOblast(c[0], c[1]); else vyberPrvek(c[0], c[1], ['vlak', 'tok', 'dalnice', 's1', 's2', 'voda'].includes(c[0]) || (c[0] !== 'velka' && map.getZoom() > 9) ? true : undefined);
});
if (matchMedia('(hover: hover)').matches) {
  const bub = $('#bublina'); let klic = '', ceka = 0;
  map.on('mousemove', (e) => { if (ceka) return; ceka = requestAnimationFrame(() => {
    ceka = 0; const c = coJePod(e.point), k = c ? c[0] + c[1] : ''; map.getCanvas().style.cursor = c ? 'pointer' : '';
    if (k !== klic) { klic = k; const f = c && OBLASTI.includes(c[0]) ? tvar(c[0], c[1]) : null; map.getSource('najete').setData(fc(f ? [f] : [])); bub.hidden = !c; if (c) bub.innerHTML = `<b>${esc(c[2])}</b>${esc(c[3] ?? '')}`; }
    if (!c) return; const s = $('#obalMapy').clientWidth, w = bub.offsetWidth / 2 + 8; bub.style.left = `${Math.max(w, Math.min(s - w, e.point.x))}px`; bub.style.top = `${Math.max(70, e.point.y)}px`;
  }); });
  map.on('mouseout', () => { cancelAnimationFrame(ceka); ceka = 0; klic = ''; bub.hidden = true; map.getSource('najete').setData(fc([])); });
}

// ---------- Hledání: obce hned, řeky, hory a památky se donačtou, až někdo klikne do pole
const pol = $('#hledat'), nav = $('#navrhy'); let vys = [], akt = 0, seznam = [];
const doSeznamu = (l) => { for (const x of l) x.h = bezDia(x.n); seznam = seznam.concat(l); };
doSeznamu([...O.kraje.map((k) => ({ n: krajN[k], d: 'kraj', v: 1e8, k: `kraj:${k}` })), ...O.okresy.filter((o) => o !== 'Praha').map((o) => ({ n: `Okres ${o}`, d: 'okres', v: 1e3, k: `okres:${o}` })), ...obce.map((o) => ({ n: o.n, d: stejne[o.n] > 1 ? `okres ${o.okres}` : krajN[o.kraj], v: o.p, k: `obec:${o.i}` }))].filter((x) => x.k !== 'kraj:praha'));
let doplneno; const dopln = () => (doplneno ??= Promise.all([nacti('reky'), nacti('vrcholy'), nacti('pamatky'), nacti('priroda')]).then(([R, W, P, Pr]) => { doSeznamu([...R.toky.map((r, i) => ({ n: r[6].length ? r[0] : '', d: `${{ r: 'řeka', k: 'kanál', p: 'potok' }[r[1]]}, ${cis(r[2])} km`, v: r[2] * 150, k: `tok:${i}` })), ...W.map((r, i) => ({ n: r[2], d: `vrchol, ${cis(r[3])} m`, v: r[3] * (r[4] ? 8 : 0.4), k: `vrchol:${i}` })), ...P.hrady.map((r, i) => ({ n: r[2], d: r[3], v: r[4] ? 4000 : 400, k: `pam:${r[3] === 'hrad' ? 'hrady' : r[3] === 'zámek' ? 'zamky' : 'zriceniny'}:${i}` })), ...['unesco', 'rozhledny', 'jeskyne', 'zoo', 'klastery', 'vodopady'].flatMap((f) => P[f].map((r, i) => ({ n: r[2], d: f === 'unesco' ? 'UNESCO' : DRUH[f], v: f === 'unesco' ? 9e4 : 2500, k: `pam:${f}:${i}` }))), ...Pr.velka.map((r, i) => ({ n: r[1], d: r[0] === 'NP' ? 'národní park' : 'chráněná oblast', v: 1e6, k: `velka:${i}` }))].filter((x) => x.n)); if (pol.value) hledej(); }).catch(() => { doplneno = null; }));
const kresliNavrhy = () => { nav.hidden = !vys.length; pol.setAttribute('aria-expanded', String(!!vys.length)); nav.innerHTML = vys.map((x, i) => `<li role="option" data-i="${i}" aria-selected="${i === akt}">${esc(x.n)}<small>${esc(x.d)}</small></li>`).join(''); };
const vyber = (i) => { const x = vys[i]; if (!x) return; vys = []; kresliNavrhy(); pol.value = ''; pol.blur(); jdi(x.k); };
function hledej() { const q = bezDia(pol.value.trim()); akt = 0; vys = q.length < 2 ? [] : seznam.map((x) => [x.h === q ? 0 : x.h.startsWith(q) ? 1 : x.h.includes(` ${q}`) ? 2 : 9, x]).filter((x) => x[0] < 9).sort((a, b) => a[0] - b[0] || b[1].v - a[1].v).slice(0, 8).map((x) => x[1]); kresliNavrhy(); }
pol.onfocus = dopln; pol.oninput = () => { dopln(); hledej(); };
pol.onkeydown = (e) => { if (e.key === 'ArrowDown') akt = Math.min(vys.length - 1, akt + 1); else if (e.key === 'ArrowUp') akt = Math.max(0, akt - 1); else if (e.key === 'Enter') { vyber(akt); return; } else if (e.key === 'Escape') vys = []; else return; e.preventDefault(); kresliNavrhy(); };
nav.onpointerdown = (e) => { const l = e.target.closest('li'); if (l) { e.preventDefault(); vyber(+l.dataset.i); } };
pol.onblur = () => { vys = []; kresliNavrhy(); };
addEventListener('keydown', (e) => { if (e.key !== 'Escape' || document.activeElement === pol) return; if ($('#app').classList.contains('otevreno')) otevri(false); else if (stav.kraj || stav.detail) celeCesko(); });

// ---------- Přepnutí tématu a odkaz na konkrétní pohled
const adresa = () => { const a = `#${C().druh === 'volba' ? stav.volba[stav.tema] ?? stav.tema : T().casti.length > 1 ? C().id : stav.tema}`; if (location.hash !== a) history.replaceState(null, '', a); };
function tema(q, bezDetailu) {
  stav.tema = q; $('#app').dataset.tema = q; if (stav.urovenPred && !stav.kraj) { stav.uroven = stav.urovenPred; stav.urovenPred = null; }
  if (stav.kraj && ukaz() && stav.uroven === 'kraj') { stav.urovenPred = 'kraj'; stav.uroven = 'obec'; }
  for (const b of document.querySelectorAll('#temata button')) { const a = b.dataset.t === q; b.setAttribute('aria-pressed', String(a)); if (a && uzka()) b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: klid ? 'auto' : 'smooth' }); }
  if (bezDetailu || (stav.detail && !OBLASTI.includes(stav.detail[0]))) zavri();
  obnov(); adresa(); $('#seznam').scrollTop = 0; if (uzka()) requestAnimationFrame(srovnej);
}
stav.volba.lide = 'obyvatele';
function zAdresy() {
  if (/^#(v=|k=|cesko-?3d)/.test(location.hash)) { location.replace(`/mapa/kraje/${location.hash}`); return; } // odkazy na dřívější mapu krajů
  const h = decodeURIComponent(location.hash.slice(1)); if (TEMATA[h]) { tema(h); return; }
  // #obec=Horní Lhota, Blansko: odkaz z hledání na webu rovnou na obec (za čárkou je okres)
  if (h.startsWith('obec=')) { const [n, okres] = h.slice(5).split(', '), o = obce.find((x) => x.n === n && (!okres || x.okres === okres)); tema('lide'); if (o) jdi(`obec:${o.i}`); return; }
  for (const [a, q] of Object.entries(TEMATA)) for (const c of q.casti) { if (c.id === h && q.casti.length > 1) { stav.cast[a] = h; tema(a); return; } const f = c.filtry.find((x) => x.id === h); if (f) { stav.cast[a] = c.id; if (c.druh === 'volba') stav.volba[a] = h; else { f.zap = 1; stav.posledni[c.id] = h; podklad(h, true); } tema(a); return; } }
  tema('lide');
}
addEventListener('hashchange', zAdresy);
if (uzka()) $('#cist').open = false;
zAdresy(); srovnej();
if (uzka() && !location.hash.includes('=')) navigator.permissions?.query({ name: 'geolocation' }).then((p) => { if (p.state === 'granted') mojePoloha(true); }).catch(() => {});
if (new URLSearchParams(location.search).has('ladeni')) window.__mapa = { map, stav, vyberOblast, vyberPrvek, jdi, tema, obce, vlaky, celeCesko, zajisti, V, TEMATA, spocti, ukaz, coJePod };
})();
