// Řízení glóbusu na úvodní stránce (src/components/uvod/Cesta.astro). Na počítači podle scrollu říká glóbusu,
// kam se má dívat a jak obarvit státy, ukazuje legendu a aktivní kapitolu.
// Na telefonu a tabletu je glóbus jen nahoře, pohled se nemění. Všude ukazuje srovnání země s Českem po kliknutí.
// Načítá se až po prvním vykreslení stránky.
import { spustGlobus, type Pohled, type Obarveni } from './globus';
import { zebricek, vrstvaPodleId, jmeno, hodnota, vlajka } from './svet';
import { hranice, trida } from './mapa';
import { t, radova, odkaz } from './jazyk';

type Data = { epizody: string[] };

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const hladce = (x: number) => x * x * (3 - 2 * x);

export function spustCestu(koren: HTMLElement) {
  const data = JSON.parse(koren.dataset.json!) as Data;
  const $ = <T extends Element>(s: string) => koren.querySelector<T>(s)!;
  const platno = $<HTMLCanvasElement>('[data-platno]');
  const scena = $<HTMLElement>('[data-scena]');
  const tip = $<HTMLElement>('[data-tip]');
  const legenda = $<HTMLElement>('[data-legenda]');
  const kroky = [...koren.querySelectorAll<HTMLElement>('[data-krok]')];
  const klidne = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nf = (v: number, d = 1) => new Intl.NumberFormat('cs-CZ', { minimumFractionDigits: d, maximumFractionDigits: d }).format(v).replace(/ /g, ' ');

  const telefon = () => innerWidth < 900;
  const g = spustGlobus(platno, { oblouky: data.epizody, zacatek: 0, noc: true });

  // --- obarvení států
  const ep = new Set(data.epizody);
  const tridaPalety = (pal: string[], i: number, n: number) => pal[n <= 1 ? pal.length - 1 : Math.round((i * (pal.length - 1)) / (n - 1))];
  const serie: Obarveni = (a3) => (a3 === 'CZE' ? 'orange' : ep.has(a3) ? 'navy' : 'zeme');
  // Tento měsíc: Česko a ostatní země EU
  const EU = new Set(['AUT', 'BEL', 'BGR', 'HRV', 'CYP', 'DNK', 'EST', 'FIN', 'FRA', 'DEU', 'GRC', 'HUN', 'IRL', 'ITA', 'LVA', 'LTU', 'LUX', 'MLT', 'NLD', 'POL', 'PRT', 'ROU', 'SVK', 'SVN', 'ESP', 'SWE']);
  const mesic: Obarveni = (a3) => (a3 === 'CZE' ? 'orange' : EU.has(a3) ? 'k2' : 'zeme');
  const obarveni = new Map<string, Obarveni>();
  function podleZebricku(id: string): Obarveni {
    const klic = 'z:' + id;
    if (!obarveni.has(klic)) {
      const z = zebricek(id);
      const hr = hranice(z.map((x) => x.v));
      const m = new Map(z.map((x) => [x.a3, tridaPalety(['s1', 's2', 's3', 's4', 's5'], trida(x.v, hr), hr.length + 1)]));
      obarveni.set(klic, (a3) => (a3 === 'CZE' ? 'orange' : m.get(a3) ?? 'bez-dat-2'));
    }
    return obarveni.get(klic)!;
  }

  // --- kapitoly: pohled, barvy, legenda
  let zebricekId = $<HTMLElement>('[data-zebricek]')?.dataset.zebricek ?? 'stesti';
  let aktivni = '';
  const POHLEDY: Record<string, Pohled> = {
    uvod: { lon: 17, lat: 36, k: 1 },
    mesic: { lon: 12, lat: 51, k: 2.7 },
    svet: { lon: 60, lat: 24, k: 1 },
  };

  const tecka = (barva: string, text: string) => `<span><i style="background: var(--${barva});"></i>${text}</span>`;
  const skala = (pal: string, text: string) => `<span><i class="skala" style="background: linear-gradient(90deg, var(--${pal}1), var(--${pal}3), var(--${pal}5));"></i>${text}</span>`;
  const navod = legenda.textContent ?? ''; // „Vyber zemi…“ přímo ze stránky
  function obarviKapitolu() {
    if (aktivni === 'svet') {
      g.obarvi(podleZebricku(zebricekId)); g.oblouky(false);
      legenda.innerHTML = tecka('orange', t('Česko', 'Czechia')) + skala('s', `${vrstvaPodleId(zebricekId)?.nazev ?? ''}: ${t('méně → víc', 'less → more')}`);
    } else if (aktivni === 'mesic') {
      g.obarvi(mesic); g.oblouky(false);
      legenda.innerHTML = tecka('orange', 'Česko') + tecka('k2', 'ostatní země EU');
    } else {
      g.obarvi(serie); g.oblouky(true);
      legenda.textContent = navod;
    }
  }
  function nastavKapitolu(k: string) {
    aktivni = k;
    g.samoOtaceni(k === 'uvod');
    g.noc(k === 'uvod');
    if (k !== 'uvod' && k !== 'svet') zavriSrovnani();
    obarviKapitolu();
    for (const el of kroky) el.classList.toggle('je-aktivni', el.dataset.krok === k);
    scena.dataset.kapitola = k;
  }

  // --- scroll: každá kapitola má úsek, kdy je glóbus v klidu (čteš ji), mezi úseky se plynule přesune.
  // U dlouhé kapitoly (souhrn měsíce) drží glóbus její pohled po celou dobu čtení.
  let drz: [number, number][] = [];
  function zmer() {
    if (telefon()) { naScroll(true); return; }
    const vh = innerHeight;
    const hv = parseFloat(getComputedStyle(scena).top) || 64;
    const stred = vh / 2 + hv / 2;
    drz = kroky.map((el, i) => {
      const r = el.getBoundingClientRect();
      const top = r.top + scrollY, okraj = Math.min(r.height / 2, vh * 0.32);
      const a = i === 0 ? 0 : Math.max(1, top + okraj - stred);
      return [a, Math.max(a, top + r.height - okraj - stred)];
    });
    for (let i = 1; i < drz.length; i++) {
      drz[i][0] = Math.max(drz[i][0], drz[i - 1][1] + 1);
      drz[i][1] = Math.max(drz[i][1], drz[i][0]);
    }
    naScroll(true);
  }
  let bylTelefon = false;
  function naScroll(okamzite = false) {
    if (telefon()) {
      if (bylTelefon && aktivni === 'uvod') return;
      bylTelefon = true;
      g.nastav(POHLEDY.uvod, true);
      nastavKapitolu('uvod');
      return;
    }
    bylTelefon = false;
    if (!drz.length) return;
    const y = scrollY;
    // i = poslední kapitola, jejíž úsek už začal
    let i = 0;
    while (i < drz.length - 1 && y >= drz[i + 1][0]) i++;
    const k0 = kroky[i].dataset.krok!;
    let k1 = k0, f = 0;
    if (y > drz[i][1] && i < drz.length - 1) {
      k1 = kroky[i + 1].dataset.krok!;
      f = clamp((y - drz[i][1]) / (drz[i + 1][0] - drz[i][1]));
    }
    const A = POHLEDY[k0], B = POHLEDY[k1];
    const e = hladce(f);
    const p: Pohled = klidne
      ? POHLEDY[f < 0.5 ? k0 : k1]
      : { lon: A.lon + (B.lon - A.lon) * e, lat: A.lat + (B.lat - A.lat) * e, k: Math.exp(Math.log(A.k) + (Math.log(B.k) - Math.log(A.k)) * e) };
    g.nastav(p, okamzite && aktivni === '');
    const nova = f < 0.5 ? k0 : k1;
    if (nova !== aktivni) nastavKapitolu(nova);
    g.prekresli();
  }
  addEventListener('scroll', () => naScroll(), { passive: true });
  addEventListener('resize', () => zmer());
  addEventListener('load', zmer);
  new ResizeObserver(() => zmer()).observe(koren);

  // žebříček, na který člověk najel (posílá ho Cesta.astro)
  koren.addEventListener('cesta:zebricek', (e) => { zebricekId = (e as CustomEvent).detail; if (aktivni === 'svet') obarviKapitolu(); });

  // --- bublina se jménem státu pod myší a klik na glóbus
  const popis = (a3: string): string => {
    const n = jmeno(a3);
    if (a3 === 'CZE') return `<b>${t('Česko', 'Czechia')}</b>`;
    if (aktivni === 'svet') {
      const z = zebricek(zebricekId).find((x) => x.a3 === a3);
      return z?.r ? `${n} · <b>${t(`${z.r}.`, radova(z.r))} ${vrstvaPodleId(zebricekId)?.poradiSlovo ?? ''}</b>` : `${n} · ${t('bez dat', 'no data')}`;
    }
    const i = data.epizody.indexOf(a3);
    return i >= 0 ? `${n} · <b>${t('díl', 'episode')} ${i + 1}</b>` : n;
  };
  function skryjTip() { tip.hidden = true; }
  let cekaTip = false, posledni: PointerEvent | null = null;
  platno.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || e.buttons) { skryjTip(); return; }
    posledni = e;
    if (cekaTip) return;
    cekaTip = true;
    requestAnimationFrame(() => {
      cekaTip = false;
      if (!posledni) return skryjTip();
      const r = platno.getBoundingClientRect();
      const x = posledni.clientX - r.left, y = posledni.clientY - r.top;
      const a3 = g.statNa(x, y);
      if (!a3) return skryjTip();
      tip.innerHTML = popis(a3);
      tip.style.left = `${x}px`; tip.style.top = `${y}px`;
      tip.hidden = false;
      platno.style.cursor = 'pointer';
    });
  });
  platno.addEventListener('pointerleave', () => { skryjTip(); platno.style.cursor = ''; });
  platno.addEventListener('click', (e) => {
    if (!g.kliknuti()) return;
    const r = platno.getBoundingClientRect();
    const a3 = g.statNa(e.clientX - r.left, e.clientY - r.top);
    // Na úvodu a u série: klik na stát hned ukáže srovnání s Českem, celé srovnání je až v kartě
    if ((aktivni === 'uvod' || aktivni === 'svet') && a3 && a3 !== 'CZE' && hodnota('pop', a3) !== undefined) {
      ukazSrovnani(a3, e.clientX - r.left, e.clientY - r.top);
      return;
    }
    if ((aktivni === 'uvod' || aktivni === 'svet') && srovnani && !srovnani.hidden) { zavriSrovnani(); return; }
    const url = aktivni === 'mesic' ? '/novinky/#souhrn'
      : a3 && a3 !== 'CZE' ? odkaz(`/svet/#z=${a3}`) : odkaz('/svet/');
    location.href = url;
  });

  // --- srovnání státu s Českem po kliknutí na glóbus (data Světové banky ze src/data/svet.json)
  const srovnani = koren.querySelector<HTMLElement>('[data-srovnani]');
  const nazevVrstvy = (id: string) => vrstvaPodleId(id)?.nazev ?? id;
  const kratce = (id: string, v: number) => { const x = vrstvaPodleId(id)!; return (x.kratce ?? x.format)(v); };
  function rozdil(id: string, v: number, cz: number) {
    if (id === 'doziti') {
      const d = v - cz;
      if (Math.abs(d) < 0.25) return t('skoro stejně', 'about the same');
      return t(`o ${nf(Math.abs(d), 1)} roku ${d > 0 ? 'více' : 'méně'}`, `${nf(Math.abs(d), 1)} years ${d > 0 ? 'more' : 'less'}`);
    }
    const q = v / cz;
    if (q >= 0.9 && q <= 1.1) return t('skoro stejně', 'about the same');
    if (q > 1) return `${nf(q, q >= 10 ? 0 : 1)}× ${t('více', 'more')}`;
    return `${nf(1 / q, 1 / q >= 10 ? 0 : 1)}× ${t('méně', 'less')}`;
  }
  function ukazSrovnani(a3: string, x: number, y: number) {
    if (!srovnani) return;
    const radky = ['pop', 'area', 'hdp', 'doziti'].map((id) => {
      const v = hodnota(id, a3), cz = hodnota(id, 'CZE');
      if (v === undefined || cz === undefined) return '';
      const max = Math.max(v, cz);
      const s = (n: number) => `${Math.max(2, (n / max) * 100).toFixed(1)}%`;
      return `<div class="ss__radek"><div class="ss__nazev"><span>${nazevVrstvy(id)}</span><b>${rozdil(id, v, cz)}</b></div>
        <div class="ss__pruh"><i style="width:${s(v)}"></i><span>${kratce(id, v)}</span></div>
        <div class="ss__pruh ss__pruh--cz"><i style="width:${s(cz)}"></i><span>${kratce(id, cz)}</span></div></div>`;
    }).join('');
    const dil = data.epizody.indexOf(a3);
    srovnani.innerHTML = `<button type="button" class="ss__zavrit" data-ss-zavrit aria-label="${t('Zavřít', 'Close')}">×</button>
      <div class="ss__hlava"><img src="${vlajka(a3)}" alt="" width="40" height="30"><div><b>${jmeno(a3)}</b><small>${t('vedle Česka', 'next to Czechia')}</small></div></div>
      <div class="ss__legenda"><span><i></i>${jmeno(a3)}</span><span><i class="cz"></i>${t('Česko', 'Czechia')}</span></div>
      ${radky}
      <div class="ss__akce"><a href="${odkaz(`/svet/#z=${a3}`)}">${t('Celé srovnání', 'Full comparison')} →</a>${dil >= 0 ? `<span>${t('Díl', 'Episode')} ${dil + 1} ${t('naší série', 'of our series')}</span>` : ''}</div>
      <small class="ss__zdroj">${t('Zdroj: Světová banka (2023–2025)', 'Source: World Bank (2023–2025)')}</small>`;
    srovnani.hidden = false;
    const box = srovnani.parentElement!.getBoundingClientRect();
    if (innerWidth >= 900) {
      const w = srovnani.offsetWidth, h = srovnani.offsetHeight;
      const left = Math.min(Math.max(8, x + 16), box.width - w - 8), top = Math.min(Math.max(8, y - h / 2), box.height - h - 8);
      srovnani.style.left = `${left}px`; srovnani.style.top = `${top}px`;
    } else { srovnani.style.left = ''; srovnani.style.top = ''; }
    g.zamer(a3);
    skryjTip();
  }
  function zavriSrovnani() { if (srovnani && !srovnani.hidden) { srovnani.hidden = true; g.zamer(null); } }
  srovnani?.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('[data-ss-zavrit]')) zavriSrovnani(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') zavriSrovnani(); });

  zmer();
  requestAnimationFrame(() => requestAnimationFrame(() => koren.classList.add('je-zivy')));
}
