// Hra Kde a kdy? (/hry/kde-a-kdy/): u staré fotky se hádá místo na mapě Česka a rok, u předmětu jen rok.
// Za kolo až 10 000 bodů (5 000 místo + 5 000 rok, u předmětu rok ×2), sada má 5 kol a hraje se jednou.
// Po kole: tehdy × dnes (stará fotka proti Panoramě Mapy.com přes worker v navody/trasy) a data k místu (ČSÚ).
// Do celkového skóre webu jde body / DO_SKORE přes zapis(), takže se hra sama počítá do účtu i žebříčku.
// Výsledky sad a rozehraná sada se ukládají do prohlížeče a přihlášenému hráči i k účtu (balík v src/lib/ucet.ts).
// Kola a fotky: src/data/kdeakdy.ts. Kraje pro nápovědu a maska okolí Česka: public/data/hra-kde-a-kdy.json.
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { stylMapy, prebarvi, PODKLAD } from './mapa-styl';
import { zapis, oznamZmenu, cislo, nactiProfil, zapniFullscreen, vypniFullscreen, jeFullscreen } from './hry';
import { dlazdiceJa, maskotNaKonci, dalsiHry, tlDalsiHra, tlZpet, tlVsechnyHry, tlZvuk, tlCela, srovnejCelou, sdilejText } from './hra-spolecne';
import { zvuk, hudba, cvakniRok } from './zvuky';
import { spustUcet } from './ucet';
import { zaznam } from './mereni';
import { dnes } from './vyzva';
import { SADY, type Kolo } from '../data/kdeakdy';
import { web } from '../data/web';

import { K_DNY, K_ROZEHRANA, DO_SKORE, sadaDne, vysledkyKdeAKdy, vysledekSady, cti, pis, esc, type VysledekKola, type VysledekSady, type Rozehrana } from './kdeakdy-stav';

const K_CELA = 'hra_kdeakdy_cela';
const CZ: [[number, number], [number, number]] = [[12.09, 48.55], [18.86, 51.06]];

const km = (a: [number, number], b: [number, number]) => {
  const R = 6371, r = Math.PI / 180, dLa = (b[1] - a[1]) * r, dLo = (b[0] - a[0]) * r;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
const bodyMisto = (d: number) => Math.round(5000 * Math.exp(-Math.max(0, d - 0.3) / 45));
const bodyRok = (r: number) => Math.round(5000 * Math.exp(-r / 10));
const tmavy = () => document.documentElement.dataset.tema === 'tmavy';
const foto = (k: Kolo, mobil = false) => `/hry/kde-a-kdy/${k.id}${mobil ? '-m' : ''}.webp`;
const dalsiText = (od?: string) => od ? `Další sada: ${new Date(od + 'T12:00').toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'numeric' }).replace(/\.$/, '')}.` : 'Další sada se chystá.';
/** Kde začíná posuvník s rokem: obvykle 1960, ale nikdy ne blízko správné odpovědi, ať se body nedají získat jen potvrzením */
const vychoziRok = (k: Kolo) => [1960, 1935, 1985].find((r) => Math.abs(r - k.rok) >= 12)!;
const let_ = (n: number) => (n === 1 ? 'rok' : n < 5 ? 'roky' : 'let');

export function spust(koren: HTMLElement) {
  const app = koren.querySelector<HTMLElement>('[data-kk-app]')!;
  const sada = sadaDne();
  const kola = sada.kola;
  const KOL = kola.length; // sada má obvykle 5 kol, ale funguje i s jiným počtem
  const MAX = KOL * 10000;
  let stav: 'uvod' | 'tip' | 'vysledek' | 'konec' = 'uvod';
  let i = 0, vysledky: VysledekKola[] = [], tip: [number, number] | null = null, trenink = false;
  let napovedy = { kraj: false, dekada: false };
  let mapa: maplibregl.Map | null = null, data: any = null, moje: maplibregl.Marker | null = null, prava: maplibregl.Marker | null = null;
  const kolo = () => kola[i];
  // Mapa se vyrobí jednou a při dalším hraní se jen vrátí do hry. Chystá se na pozadí: fotka a rok jdou hned,
  // a když hráč mezitím odejde na začátek, nic se nerozbije.
  const plochaMapy = document.createElement('div'); plochaMapy.className = 'kk-mapa__el';
  let priprava: Promise<void> | null = null, mapaHotova = false;

  /* ---------- úvod ---------- */
  function uvod() {
    stav = 'uvod';
    zavriCelou(); hudba(null);
    const v = vysledekSady(sada.od), r = cti<Rozehrana | null>(K_ROZEHRANA, null);
    const rozehrana = r && r.den === sada.od && r.i > 0 && !v;
    const album = new Set(nactiProfil().objev.kdeakdy ?? []);
    const dalsiSada = SADY.find((s) => s.od > dnes());
    const tlacitka = v
      ? `<button class="tlacitko tlacitko--oranzovy kk-btn" data-a="konec">Tvůj výsledek: ${cislo(v.b)} b.</button><button class="tlacitko kk-btn kk-btn--sec" data-a="trenink">Zahrát znovu bez bodů</button>`
      : `<button class="tlacitko tlacitko--oranzovy kk-btn" data-a="hrat">${rozehrana ? `Pokračovat (kolo ${r!.i + 1} z ${KOL})` : 'Hrát'}</button>`;
    const pocetAlba = (nactiProfil().objev.kdeakdy ?? []).length;
    app.innerHTML = `
      <div class="kk-start">
        <div class="hry-obalka">
          <div class="hry-obalka__ilu" aria-hidden="true"><img class="hry-obalka__ikona" src="/hry/ikony/kdeakdy.webp" alt="" width="512" height="512"></div>
          <h1>Kde a kdy<span>?</span></h1>
          <p>Stará fotka z Česka. Zapíchni špendlík do mapy, nastav rok a po každém kole uvidíš, jak to místo vypadá dnes, i čísla, která k němu patří.</p>
        </div>
        <div class="kk-start__tlacitka">${tlacitka}</div>
        <div class="kk-cisla"><div><b>${KOL} ${KOL < 5 ? 'fotky' : 'fotek'}</b><span>v této sadě</span></div><div><b>${pocetAlba}</b><span>${pocetAlba === 1 ? 'místo' : pocetAlba >= 2 && pocetAlba <= 4 ? 'místa' : 'míst'} v albu</span></div>${dlazdiceJa()}</div>
        <div class="kk-panel">
          <h2>Album této sady</h2>
          <div class="kk-album">${kola.map((k) => album.has(k.id) ? `<div class="ma" style="background-image:url('${foto(k, true)}')"><span><em>${esc(k.nazev)}</em><i>${k.rok}</i></span></div>` : '<div>?</div>').join('')}</div>
          <p class="drobne">Místo se ti do alba zapíše, když se trefíš na pár desítek kilometrů (nebo u předmětu na pár let). Fotky: Fortepan a Wikimedia Commons, volné licence.</p>
        </div>
        <p class="kk-jak">${v ? `${dalsiText(dalsiSada?.od)} Nové sady vycházejí v pondělí a ve čtvrtek.` : 'Až 10 000 bodů za kolo: 5 000 za místo a 5 000 za rok. U předmětu se hádá jen rok a body se počítají dvakrát. Každá sada se hraje jednou a body jdou do tvého skóre i žebříčku.'}</p>
      </div>`;
  }

  /* ---------- celá obrazovka ---------- */
  // Při hraní je hra vždycky přes celé okno. Tlačítko (na telefonu samo při startu, jako u ostatních her) schová i lištu prohlížeče.
  const naTelefonu = matchMedia('(max-width: 760px), (pointer: coarse) and (max-height: 560px)').matches;
  let celaPref = cti<boolean>(K_CELA, naTelefonu);
  function otevriCelou() { koren.classList.add('cela'); document.documentElement.classList.add('hry-cela'); if (celaPref) void zapniFullscreen(); }
  function zavriCelou() { koren.classList.remove('cela'); document.documentElement.classList.remove('hry-cela'); void vypniFullscreen(); }
  const zmenaFs = () => srovnejCelou(koren, jeFullscreen());
  document.addEventListener('fullscreenchange', zmenaFs); document.addEventListener('webkitfullscreenchange', zmenaFs);

  /* ---------- mapa ---------- */
  async function pripravMapu() {
    data ??= await fetch('/data/hra-kde-a-kdy.json').then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
    mapa = new maplibregl.Map({
      container: plochaMapy, style: stylMapy(tmavy()), bounds: CZ, fitBoundsOptions: { padding: 24 },
      maxBounds: [[8.2, 45.2], [22.8, 54.2]], minZoom: 4.5, maxZoom: 15, dragRotate: false, pitchWithRotate: false, touchPitch: false,
      attributionControl: false,
      locale: { 'NavigationControl.ZoomIn': 'Přiblížit', 'NavigationControl.ZoomOut': 'Oddálit', 'AttributionControl.ToggleAttribution': 'Zdroje mapy' },
    });
    mapa.touchZoomRotate.disableRotation();
    mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
    mapa.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: '<a href="https://openfreemap.org">OpenFreeMap</a>' }), 'bottom-left');
    mapa.on('click', (e) => { if (mapaHotova && stav === 'tip' && kolo().typ === 'misto') polozTip([e.lngLat.lng, e.lngLat.lat]); });
    await new Promise<void>((r) => mapa!.once('load', () => r()));
    const pred = mapa.getLayer('nazvy-ulic') ? 'nazvy-ulic' : undefined;
    mapa.addSource('kk-maska', { type: 'geojson', data: data.maska });
    mapa.addSource('kk-kraje', { type: 'geojson', data: data.kraje });
    mapa.addSource('kk-cara', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    mapa.addLayer({ id: 'kk-maska', type: 'fill', source: 'kk-maska', paint: { 'fill-color': tmavy() ? '#0B1322' : '#E3DCCF', 'fill-opacity': 0.5 } }, pred);
    mapa.addLayer({ id: 'kk-kraj', type: 'fill', source: 'kk-kraje', filter: ['==', ['get', 'kod'], ''], paint: { 'fill-color': '#F08829', 'fill-opacity': 0.16 } }, pred);
    mapa.addLayer({ id: 'kk-kraj-obrys', type: 'line', source: 'kk-kraje', filter: ['==', ['get', 'kod'], ''], paint: { 'line-color': '#F08829', 'line-width': 2.4 } }, pred);
    mapa.addLayer({ id: 'kk-cara', type: 'line', source: 'kk-cara', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#F08829', 'line-width': 3, 'line-dasharray': [1.2, 1.6] } });
    // Města i při oddálení: podklad OpenFreeMap má na malém zoomu jen pár velkých měst, proto vlastní vrstva
    // krajských (t 1), okresních (t 2) a dalších větších měst (t 3) až do zoomu 9,5, dál přebírá podklad.
    const videt = ['any', ['==', ['get', 't'], 1], ['all', ['==', ['get', 't'], 2], ['>=', ['zoom'], 6.2]], ['>=', ['zoom'], 7.2]] as any;
    mapa.addSource('kk-mesta', { type: 'geojson', data: data.mesta });
    mapa.addLayer({ id: 'kk-mesta-tecky', type: 'circle', source: 'kk-mesta', maxzoom: 9.5, filter: videt, paint: { 'circle-radius': ['match', ['get', 't'], 1, 3.6, 2, 2.6, 2.2], 'circle-stroke-width': ['match', ['get', 't'], 1, 1.6, 1.1] } }, 'kk-cara');
    mapa.addLayer({ id: 'kk-mesta', type: 'symbol', source: 'kk-mesta', maxzoom: 9.5, filter: videt,
      layout: { 'text-field': ['get', 'n'], 'text-font': ['match', ['get', 't'], 1, ['literal', ['Noto Sans Bold']], ['literal', ['Noto Sans Regular']]],
        'text-size': ['interpolate', ['linear'], ['zoom'], 5, ['match', ['get', 't'], 1, 12.5, 2, 11, 10.5], 9.5, ['match', ['get', 't'], 1, 16, 2, 13.5, 12.5]],
        'text-variable-anchor': ['top', 'bottom', 'right', 'left'], 'text-radial-offset': 0.55, 'text-justify': 'auto', 'symbol-sort-key': ['get', 't'], 'text-max-width': 8 },
      paint: { 'text-halo-width': 1.6 } });
    if (mapa.getLayer('nazvy-obci')) mapa.setFilter('nazvy-obci', ['any',
      ['all', ['in', ['get', 'class'], ['literal', ['city', 'town']]], ['>=', ['zoom'], 9.5]],
      ['all', ['==', ['get', 'class'], 'village'], ['>=', ['zoom'], 11]],
      ['all', ['in', ['get', 'class'], ['literal', ['suburb', 'quarter']]], ['>=', ['zoom'], 12]]]);
    barvyMest();
    mapaHotova = true;
    document.addEventListener('tema', () => { if (!mapa) return; prebarvi(mapa, tmavy()); mapa.setPaintProperty('kk-maska', 'fill-color', tmavy() ? '#0B1322' : '#E3DCCF'); barvyMest(); });
  }
  function barvyMest() {
    const p = PODKLAD(tmavy());
    mapa!.setPaintProperty('kk-mesta', 'text-color', ['match', ['get', 't'], 3, p.textSlaby, p.text]);
    mapa!.setPaintProperty('kk-mesta', 'text-halo-color', p.halo);
    mapa!.setPaintProperty('kk-mesta-tecky', 'circle-color', p.pozadi);
    mapa!.setPaintProperty('kk-mesta-tecky', 'circle-stroke-color', p.text);
  }
  function pohled(p: 'foto' | 'mapa') {
    const hra = app.querySelector<HTMLElement>('[data-kk-hra]'); if (!hra) return;
    hra.dataset.pohled = p;
    hra.querySelectorAll<HTMLElement>('.kk-prepinac button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.p === p)));
    if (p === 'mapa') setTimeout(() => { mapa?.resize(); if (stav === 'tip' && !tip) vycentruj(); }, 30);
  }
  const pin = (cls: string) => { const el = document.createElement('div'); el.innerHTML = `<div class="kk-pin ${cls}"></div>`; return el; };
  function polozTip(ll: [number, number]) {
    tip = ll; zvuk('spendlik');
    if (!moje) {
      moje = new maplibregl.Marker({ element: pin(''), draggable: true, anchor: 'bottom', offset: [0, -4] }).setLngLat(ll).addTo(mapa!);
      moje.on('dragend', () => { const p = moje!.getLngLat(); tip = [p.lng, p.lat]; zvuk('spendlik'); });
    } else moje.setLngLat(ll);
    app.querySelector<HTMLElement>('[data-hint]')!.style.opacity = '0';
    app.querySelector<HTMLElement>('[data-err]')!.textContent = '';
  }
  const vycentruj = () => mapa?.fitBounds(CZ, { padding: { top: 48, bottom: 14, left: 10, right: 10 }, duration: 0 });
  const krajFiltr = (kod: string) => { if (mapaHotova) ['kk-kraj', 'kk-kraj-obrys'].forEach((l) => mapa!.setFilter(l, ['==', ['get', 'kod'], kod])); };

  /* ---------- hra ---------- */
  function start(t = false) {
    trenink = t;
    const r = cti<Rozehrana | null>(K_ROZEHRANA, null);
    if (!t && r && r.den === sada.od && r.i < KOL) { i = r.i; vysledky = r.kola; } else { i = 0; vysledky = []; }
    if (i === 0) zaznam('hra-start', { hra: 'kde-a-kdy', rezim: t ? 'trenink' : 'denni-hra' }); // ne při pokračování rozehrané sady
    otevriCelou();
    app.innerHTML = `
      <div class="kk-hra" data-kk-hra>
        <div class="kk-lista">
          ${tlZpet('Zpět na začátek hry')}${tlVsechnyHry()}
          <b class="kk-nazev">Kde a kdy?${trenink ? ' <small>bez bodů</small>' : ''}</b>
          <span class="kk-pill" data-kolo></span><span class="kk-pill" data-soucet></span>${tlZvuk()}${tlCela(jeFullscreen())}
        </div>
        <div class="kk-prepinac" role="tablist" aria-label="Zobrazit">
          <button role="tab" data-a="pohled" data-p="foto" aria-selected="true">Fotka</button><button role="tab" data-a="pohled" data-p="mapa" aria-selected="false">Mapa</button>
        </div>
        <div class="kk-foto" data-foto></div>
        <div class="kk-side">
          <div class="kk-mapa" data-mapa-box>
            <div data-mapa></div>
            <div class="kk-hint" data-hint></div>
            <button class="kk-mini" data-a="pohled" data-p="foto" aria-label="Zpět na fotku"><img data-mini alt=""></button>
          </div>
          <div class="kk-dok" data-dok>
            <div class="kk-rokrada">
              <div class="kk-rok">
                <button class="kk-krok" data-a="minus" aria-label="O rok dřív">−</button>
                <div class="kk-rok__cislo"><span data-rok>1960</span><small data-rok-pop>tvůj tip roku</small></div>
                <button class="kk-krok" data-a="plus" aria-label="O rok později">+</button>
              </div>
              <div><input type="range" data-slider min="1900" max="2025" step="1" value="1960" aria-label="Rok">
                <div class="kk-osa"><span>1900</span><span>1925</span><span>1950</span><span>1975</span><span>2000</span><span>2025</span></div></div>
            </div>
            <div class="kk-akce"><button class="kk-chip" data-a="kraj">Ukázat kraj −1 000</button><button class="kk-chip" data-a="dekada">Ukázat desetiletí −1 000</button></div>
            <div class="kk-err" data-err></div>
            <button class="tlacitko tlacitko--oranzovy kk-btn" data-a="potvrdit">Potvrdit tip</button>
          </div>
          <div class="kk-vysl" data-vysl hidden></div>
        </div>
      </div>`;
    const slider = app.querySelector<HTMLInputElement>('[data-slider]')!;
    slider.addEventListener('input', () => { nastavRok(+slider.value); cvakniRok(+slider.value); });
    app.querySelector('[data-mapa]')!.replaceWith(plochaMapy);
    zvuk('start'); hudba('kdeakdy');
    noveKolo();
    priprava ??= pripravMapu();
    priprava.then(() => { if (stav === 'tip' && plochaMapy.isConnected) mapaKola(); })
      .catch(() => { priprava = null; napisHint('Mapa se nenačetla. Zkontroluj připojení a otevři hru znovu.'); });
  }
  function nastavRok(r: number) {
    r = Math.max(1900, Math.min(2025, r));
    const s = app.querySelector<HTMLInputElement>('[data-slider]')!;
    s.value = String(r); s.style.setProperty('--p', ((r - 1900) / 125) * 100 + '%');
    app.querySelector('[data-rok]')!.textContent = String(r);
  }
  function lista() {
    const soucet = vysledky.reduce((s, v) => s + v.celkem, 0);
    app.querySelector('[data-kolo]')!.innerHTML = `Kolo <b>${Math.min(i + 1, KOL)}/${KOL}</b>`;
    app.querySelector('[data-soucet]')!.innerHTML = `<b>${cislo(soucet)}</b> b.`;
  }
  function fotoHtml(k: Kolo) {
    return `<span class="kk-tag">${k.typ === 'predmet' ? 'Předmět · hádáš jen rok' : `Kolo ${i + 1} z ${KOL}`}</span>
      <picture><source media="(max-width: 760px)" srcset="${foto(k, true)}"><img src="${foto(k)}" alt="Fotka kola ${i + 1}" decoding="async"></picture>`;
  }
  const napisHint = (s: string) => { const h = app.querySelector<HTMLElement>('[data-hint]'); if (h) { h.textContent = s; h.style.opacity = '1'; } };
  /** Mapa na začátku kola: bez špendlíků a čáry, celé Česko (a kraj, když si o něj hráč řekl dřív, než se mapa načetla) */
  function mapaKola() {
    if (!mapaHotova) { napisHint('Chystám mapu…'); return; }
    moje?.remove(); moje = null; prava?.remove(); prava = null;
    (mapa!.getSource('kk-cara') as maplibregl.GeoJSONSource).setData({ type: 'FeatureCollection', features: [] });
    napisHint('Klikni do mapy a zapíchni špendlík');
    krajFiltr(napovedy.kraj ? kolo().misto?.kraj ?? '' : '');
    setTimeout(() => { mapa!.resize(); vycentruj(); }, 30);
    setTimeout(() => { mapa!.resize(); if (!tip) vycentruj(); }, 400);
  }
  function noveKolo() {
    const k = kolo(); stav = 'tip'; tip = null; napovedy = { kraj: false, dekada: false };
    const hra = app.querySelector<HTMLElement>('[data-kk-hra]')!;
    hra.classList.remove('vysledek');
    app.querySelector('[data-foto]')!.innerHTML = fotoHtml(k);
    app.querySelector<HTMLImageElement>('[data-mini]')!.src = foto(k, true);
    const [tf, tm] = app.querySelectorAll<HTMLElement>('.kk-prepinac button'); tf.textContent = 'Fotka'; tm.textContent = 'Mapa';
    hra.classList.toggle('predmet', k.typ !== 'misto');
    pohled('foto');
    (app.querySelector('[data-vysl]') as HTMLElement).hidden = true;
    (app.querySelector('[data-dok]') as HTMLElement).hidden = false;
    app.querySelector('[data-err]')!.textContent = '';
    const bk = app.querySelector<HTMLElement>('[data-a="kraj"]')!, bd = app.querySelector<HTMLElement>('[data-a="dekada"]')!;
    bk.classList.remove('on'); bd.classList.remove('on'); bk.textContent = 'Ukázat kraj −1 000'; bd.textContent = 'Ukázat desetiletí −1 000';
    bk.hidden = k.typ !== 'misto';
    nastavRok(vychoziRok(k));
    app.querySelector('[data-rok-pop]')!.textContent = k.typ === 'predmet' ? k.otazka ?? 'tvůj tip roku' : 'tvůj tip roku';
    (app.querySelector('[data-mapa-box]') as HTMLElement).hidden = k.typ !== 'misto';
    mapaKola();
    lista();
  }
  function napovedaKraj() {
    const k = kolo(); if (napovedy.kraj || !k.misto) return;
    napovedy.kraj = true; zvuk('napoveda');
    const b = app.querySelector<HTMLElement>('[data-a="kraj"]')!; b.classList.add('on'); b.textContent = k.misto.krajNazev;
    if (!mapaHotova) return;
    krajFiltr(k.misto.kraj);
    const f = data.kraje.features.find((x: any) => x.properties.kod === k.misto!.kraj);
    if (f) {
      const bb = new maplibregl.LngLatBounds();
      (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).forEach((p: any) => p[0].forEach((c: [number, number]) => bb.extend(c)));
      mapa!.fitBounds(bb, { padding: 40, duration: 700 });
    }
  }
  function napovedaDekada() {
    if (napovedy.dekada) return; napovedy.dekada = true; zvuk('napoveda');
    const d = Math.floor(kolo().rok / 10) * 10;
    const b = app.querySelector<HTMLElement>('[data-a="dekada"]')!; b.classList.add('on'); b.textContent = `${d}–${d + 9}`;
    nastavRok(d + 5);
  }
  function potvrd() {
    const k = kolo();
    if (k.typ === 'misto' && !tip) { app.querySelector('[data-err]')!.textContent = 'Nejdřív zapíchni špendlík do mapy.'; zvuk('klik'); pohled('mapa'); return; }
    const rok = +app.querySelector<HTMLInputElement>('[data-slider]')!.value, rozdil = Math.abs(rok - k.rok);
    const v: VysledekKola = { id: k.id, rok, rozdil, pRok: bodyRok(rozdil), pMisto: 0, d: null, srazka: 0, celkem: 0 };
    if (k.misto && tip) { v.d = Math.round(km(tip, [k.misto.lon, k.misto.lat]) * 10) / 10; v.pMisto = bodyMisto(v.d); v.tip = [+tip[0].toFixed(4), +tip[1].toFixed(4)]; }
    else v.pRok *= 2;
    v.srazka = (napovedy.kraj ? 1000 : 0) + (napovedy.dekada ? 1000 : 0);
    v.celkem = Math.max(0, v.pRok + v.pMisto - v.srazka);
    vysledky.push(v); stav = 'vysledek';
    if (!trenink) pis(K_ROZEHRANA, { den: sada.od, i: i + 1, kola: vysledky } satisfies Rozehrana);
    ukazVysledek(k, v);
    // Závěrka, a hned nato jak tip dopadl
    zvuk('zaverka'); setTimeout(() => zvuk(v.celkem >= 8000 ? 'ano' : v.celkem >= 4000 ? 'skoro' : 'ne'), 420);
  }

  /* ---------- výsledek kola ---------- */
  function ukazVysledek(k: Kolo, v: VysledekKola) {
    const hra = app.querySelector<HTMLElement>('[data-kk-hra]')!;
    hra.classList.add('vysledek');
    (app.querySelector('[data-dok]') as HTMLElement).hidden = true;
    const vysl = app.querySelector<HTMLElement>('[data-vysl]')!; vysl.hidden = false;
    app.querySelector('[data-foto]')!.innerHTML = tehdyDnes(k);
    zapojTehdyDnes();
    const [tf, tm] = app.querySelectorAll<HTMLElement>('.kk-prepinac button'); tf.textContent = k.pano ? 'Tehdy × dnes' : 'Fotka'; tm.textContent = 'Výsledek';
    pohled(k.typ === 'misto' ? 'mapa' : 'foto');
    if (k.misto && tip) {
      prava = new maplibregl.Marker({ element: pin('prava'), anchor: 'bottom', offset: [0, -4] }).setLngLat([k.misto.lon, k.misto.lat]).addTo(mapa!);
      moje?.setDraggable(false);
      (mapa!.getSource('kk-cara') as maplibregl.GeoJSONSource).setData({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [tip, [k.misto.lon, k.misto.lat]] } });
      const bb = new maplibregl.LngLatBounds(tip, tip).extend([k.misto.lon, k.misto.lat]);
      const fit = (dur: number) => { mapa!.resize(); const w = mapa!.getContainer().clientWidth, p = Math.max(36, Math.min(70, w / 6)); mapa!.fitBounds(bb, { padding: { top: p + 20, bottom: p - 10, left: p, right: p + 30 }, maxZoom: 13, duration: dur }); };
      setTimeout(() => fit(900), 120); setTimeout(() => fit(300), 1100);
    }
    const posledni = i === KOL - 1, misto = k.typ === 'misto';
    const album = (misto ? v.pMisto : v.pRok / 2) >= 2500;
    vysl.innerHTML = `
      <div><h2>${esc(k.nazev)}, ${k.rok}</h2><div class="kk-kde">${esc(k.popis)}</div></div>
      <div class="kk-body${misto ? '' : ' dva'}">
        ${misto ? `<div class="kk-bod"><small>Místo</small><b>${cislo(v.pMisto)}</b><i>${v.d! < 1 ? 'pod 1 km' : cislo(Math.round(v.d!)) + ' km vedle'}</i><div class="kk-bar"><span data-w="${v.pMisto / 50}"></span></div></div>` : ''}
        <div class="kk-bod"><small>Rok${misto ? '' : ' ×2'}</small><b>${cislo(v.pRok)}</b><i>tip ${v.rok}${v.rozdil ? `, vedle o ${v.rozdil} ${let_(v.rozdil)}` : ', přesně'}</i><div class="kk-bar"><span data-w="${v.pRok / (misto ? 50 : 100)}"></span></div></div>
        <div class="kk-bod sum"><small>Za kolo</small><b>${cislo(v.celkem)}</b><i>z 10 000</i><div class="kk-bar"><span data-w="${v.celkem / 100}"></span></div></div>
      </div>
      ${v.srazka || album ? `<div class="kk-meta">${[v.srazka ? 'nápovědy −' + cislo(v.srazka) : '', album && !trenink ? (misto ? 'místo do alba' : 'předmět do alba') : ''].filter(Boolean).join(' · ')}</div>` : ''}
      <div class="kk-karta">${kartaData(k)}</div>
      <p class="kk-zdroj">Foto: <a href="${esc(k.foto.odkaz)}" target="_blank" rel="noopener">${esc(k.foto.autor)}</a>, ${esc(k.foto.licence)}. Data: ${esc(k.data.zdroj)}.</p>
      <div class="kk-sticky"><button class="tlacitko tlacitko--oranzovy kk-btn" data-a="dalsi">${posledni ? 'Zobrazit výsledek' : 'Další kolo'}</button></div>`;
    requestAnimationFrame(() => setTimeout(() => vysl.querySelectorAll<HTMLElement>('.kk-bar span').forEach((s) => (s.style.width = s.dataset.w + '%')), 60));
    const sp = vysl.querySelector<HTMLElement>('.kk-spark'); if (sp) kresliSpark(sp, k);
    vysl.scrollTop = 0;
    lista();
  }
  function tehdyDnes(k: Kolo) {
    if (!k.misto || !k.pano) return fotoHtml(k);
    const p = k.pano, url = web.trasy ? `${web.trasy.replace(/\/+$/, '')}/pano?ll=${p.lon},${p.lat}&yaw=${p.yaw}` : '';
    const mapy = `https://mapy.com/fnc/v1/showmap?center=${k.misto.lon},${k.misto.lat}&zoom=18&marker=true`;
    return `<span class="kk-tag">Tehdy × dnes${url ? ' · táhni předělem' : ''}</span>
      <div class="kk-td" style="--x:${url ? 50 : 100}%">
        <div class="kk-td__vrstva tehdy"><picture><source media="(max-width: 760px)" srcset="${foto(k, true)}"><img src="${foto(k)}" alt="Fotka z roku ${k.rok}"></picture><b>${k.rok}</b></div>
        ${url ? `<div class="kk-td__vrstva dnes"><img data-pano src="${esc(url)}" alt="Stejné místo dnes, Panorama Mapy.com"><b>dnes</b></div><div class="kk-td__cara"></div><input type="range" min="0" max="100" value="50" aria-label="Posunout předěl mezi tehdy a dnes">` : ''}
        <a class="kk-td__mapy" href="${esc(mapy)}" target="_blank" rel="noopener">Jak to tu vypadá dnes · Mapy.com</a>
      </div>`;
  }
  function zapojTehdyDnes() {
    const td = app.querySelector<HTMLElement>('.kk-td'); if (!td) return;
    const r = td.querySelector<HTMLInputElement>('input');
    r?.addEventListener('input', () => td.style.setProperty('--x', r.value + '%'));
    // Panorama se nemusí načíst (worker bez /pano, žádný snímek poblíž): pak jen stará fotka a odkaz na Mapy.com
    td.querySelector<HTMLImageElement>('[data-pano]')?.addEventListener('error', () => {
      td.querySelector('.dnes')?.remove(); td.querySelector('.kk-td__cara')?.remove(); r?.remove(); td.style.setProperty('--x', '100%');
      const tag = app.querySelector('[data-foto] .kk-tag'); if (tag) tag.textContent = 'Tehdy';
    });
  }
  function kartaData(k: Kolo) {
    if (k.data.cena && k.data.mzda) {
      const pl = k.data.cena / k.data.mzda, cele = Math.floor(pl);
      return `<p>${esc(k.data.text)}</p>
        <div class="kk-platy" role="img" aria-label="Cena jako ${pl.toFixed(1).replace('.', ',')} průměrných měsíčních mezd">${'<span></span>'.repeat(cele)}<span class="cast" style="--c:${Math.round((pl - cele) * 100)}%"></span></div>
        <span class="kk-zdroj">Jeden obdélník = jedna průměrná hrubá mzda (${cislo(k.data.mzda)} Kčs).</span>`;
    }
    if (k.data.fakta) return `<p>${esc(k.data.text)}</p><div class="kk-fakta">${k.data.fakta.map(([c, t]) => `<div><b>${esc(c)}</b><span>${esc(t)}</span></div>`).join('')}</div>`;
    if (!k.data.rady) return `<p>${esc(k.data.text)}</p>`;
    const r = k.data.rady;
    return `<p>${esc(k.data.text)}</p><div class="kk-spark" role="img" aria-label="Počet obyvatel ${r[0][0]}–${r[r.length - 1][0]}"><svg></svg></div><span class="kk-zdroj">Počet obyvatel podle ČSÚ, svislá čára je rok fotky.</span>`;
  }
  function kresliSpark(box: HTMLElement, k: Kolo) {
    const svg = box.querySelector('svg')!, r = k.data.rady!;
    const kresli = () => {
      const W = box.clientWidth, H = box.clientHeight, pad = { l: 8, r: 8, t: 22, b: 22 };
      if (!W || !H) return;
      const max = Math.max(...r.map((x) => x[1])) * 1.12;
      // Osa podle dat (u řady 1869–2021 vyjde 1860–2030 jako dřív)
      const x0 = Math.min(r[0][0], k.rok) - 9, x1 = Math.max(r[r.length - 1][0], k.rok) + 9;
      const X = (y: number) => pad.l + ((y - x0) / (x1 - x0)) * (W - pad.l - pad.r), Y = (v: number) => H - pad.b - (v / max) * (H - pad.t - pad.b);
      const line = r.map((p, j) => (j ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('');
      const area = line + `L${X(r[r.length - 1][0]).toFixed(1)} ${Y(0)}L${X(r[0][0]).toFixed(1)} ${Y(0)}Z`;
      const fx = X(k.rok), malo = W < 340, last = r[r.length - 1];
      svg.innerHTML = `<path d="${area}" fill="#F08829" opacity=".12"/><line x1="${pad.l}" x2="${W - pad.r}" y1="${Y(0)}" y2="${Y(0)}" stroke="currentColor" opacity=".25"/>
        <line x1="${fx}" x2="${fx}" y1="${pad.t - 6}" y2="${Y(0)}" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 3" opacity=".6"/>
        <text x="${fx}" y="${pad.t - 10}" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor">fotka ${k.rok}</text>
        <path d="${line}" fill="none" stroke="#F08829" stroke-width="2.5" stroke-linejoin="round"/>
        ${r.map((p, j) => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="3.5" fill="#F08829" stroke="var(--cream)" stroke-width="1.5"/>${malo && j % 2 && j !== r.length - 1 ? '' : `<text x="${X(p[0])}" y="${H - 6}" text-anchor="middle" font-size="11" fill="currentColor" opacity=".7">${p[0]}</text>`}`).join('')}
        <text x="${X(last[0]) - 4}" y="${Y(last[1]) - 9}" text-anchor="end" font-size="11" font-weight="700" fill="currentColor">${cislo(last[1])}</text>`;
    };
    kresli(); new ResizeObserver(kresli).observe(box);
  }

  /* ---------- konec sady ---------- */
  function konec() {
    const soucet = vysledky.reduce((s, v) => s + v.celkem, 0);
    let v = vysledekSady(sada.od);
    if (!trenink && !v && vysledky.length === KOL) {
      const z = Math.round(soucet / DO_SKORE);
      const objev = vysledky.filter((x, j) => (kola[j].typ === 'misto' ? x.pMisto : x.pRok / 2) >= 2500).map((x) => x.id);
      zapis({ hra: 'kdeakdy', skore: z, her: 1, cisla: { hry: 1, body: soucet }, rekordy: { rekord: soucet }, objev });
      const r = vysledkyKdeAKdy(); r[sada.od] = { b: soucet, kola: vysledky, z }; pis(K_DNY, r); pis(K_ROZEHRANA, null);
      oznamZmenu(); // přihlášenému hráči se výsledek uloží i k účtu a body se propíšou do žebříčku
      v = r[sada.od];
    }
    ukazKonec(trenink ? { b: soucet, kola: vysledky, z: 0 } : v!);
    zvuk(soucet >= MAX * 0.85 ? 'perfekt' : 'konec');
  }
  function ukazKonec(v: VysledekSady) {
    stav = 'konec'; zavriCelou();
    const barva = (c: number) => (c >= 8000 ? 'var(--orange)' : c >= 5000 ? 'var(--akcent-na-inkoustu)' : 'color-mix(in srgb, var(--navy) 14%, transparent)');
    const ctverec = (c: number) => (c >= 8000 ? '🟧' : c >= 5000 ? '🟨' : '⬜');
    const text = `Kde a kdy? · data.cesky\n${v.kola.map((x) => ctverec(x.celkem)).join('')} ${cislo(v.b)} / ${cislo(MAX)}\nhttps://datacesky.cz/hry/kde-a-kdy/`;
    const album = new Set(nactiProfil().objev.kdeakdy ?? []);
    app.innerHTML = `<div class="kk-konec">
      <div class="kk-konec__hlava"><span class="hry-konec-maskot" data-konec-maskot></span><div>
      <span class="drobne">${trenink ? 'Hra bez bodů' : 'Tvůj výsledek'}</span>
      <div class="kk-skore">${cislo(v.b)}</div>
      <span class="drobne">z ${cislo(MAX)} bodů${trenink ? '' : ` · do celkového skóre +${cislo(v.z)}`}</span>
      </div></div>
      ${tlDalsiHra('kdeakdy')}
      <div class="kk-radky">${v.kola.map((x, j) => { const k = kola[j]; return `<div><span class="sq" style="background:${barva(x.celkem)}"></span><span>${esc(k.nazev)}, ${k.rok}<small>${x.d != null ? (x.d < 1 ? 'pod 1 km' : cislo(Math.round(x.d)) + ' km vedle') + ' · ' : ''}tip roku ${x.rok}</small></span><b>${cislo(x.celkem)}</b></div>`; }).join('')}</div>
      <div class="kk-album">${kola.map((k) => album.has(k.id) ? `<div class="ma" style="background-image:url('${foto(k, true)}')"><span><em>${esc(k.nazev)}</em><i>${k.rok}</i></span></div>` : '<div>?</div>').join('')}</div>
      <div class="kk-start"><button class="tlacitko tlacitko--plny kk-btn" data-a="sdilet">Sdílet výsledek</button><a class="tlacitko kk-btn kk-btn--sec" href="/hry/#zebricek">Žebříček hráčů</a></div>
      <button class="kk-odkaz" data-a="uvod">Zpět na začátek</button>
      <span class="drobne" data-odpocet></span>
      ${dalsiHry('kdeakdy')}
    </div>`;
    maskotNaKonci(app.querySelector<HTMLElement>('[data-konec-maskot]'), v.b / MAX);
    const od = app.querySelector<HTMLElement>('[data-odpocet]')!;
    const dalsi = SADY.find((s) => s.od > dnes());
    od.textContent = `${dalsiText(dalsi?.od)} Nové sady vycházejí v pondělí a ve čtvrtek.`;
    app.querySelector('[data-a="sdilet"]')!.addEventListener('click', (e) => { zvuk('klik'); void sdilejText(text, e.currentTarget as HTMLElement); });
  }

  /* ---------- ovládání ---------- */
  app.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
    if (!a) return;
    if (a === 'hrat') start(false);
    else if (a === 'trenink') start(true);
    else if (a === 'konec') { const v = vysledekSady(sada.od); if (v) { zvuk('klik'); trenink = false; ukazKonec(v); } }
    else if (a === 'uvod' || a === 'zpet') { zvuk('klik'); uvod(); }
    else if (a === 'cela') { celaPref = !jeFullscreen(); pis(K_CELA, celaPref); if (celaPref) void zapniFullscreen(); else void vypniFullscreen(); }
    else if (a === 'minus' || a === 'plus') { const s = app.querySelector<HTMLInputElement>('[data-slider]')!; nastavRok(+s.value + (a === 'plus' ? 1 : -1)); zvuk('rok', +s.value); }
    else if (a === 'kraj') napovedaKraj();
    else if (a === 'dekada') napovedaDekada();
    else if (a === 'potvrdit') potvrd();
    else if (a === 'pohled') { zvuk('list'); pohled(((e.target as HTMLElement).closest<HTMLElement>('[data-p]')!.dataset.p as 'foto' | 'mapa')); }
    else if (a === 'dalsi') { if (i === KOL - 1) konec(); else { i++; zvuk('projektor'); noveKolo(); } }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && stav === 'tip' && !(e.target as HTMLElement).closest('button, a')) potvrd();
    if (e.key === 'Escape' && (stav === 'tip' || stav === 'vysledek')) uvod();
  });
  addEventListener('dc-skore-nacteno', () => { if (stav === 'uvod') uvod(); });

  uvod();
  spustUcet();
}
