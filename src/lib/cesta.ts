// Řízení příběhu na úvodní stránce (src/components/uvod/Cesta.astro): podle scrollu říká glóbusu,
// kam se má dívat a jak obarvit státy, ukazuje mapu Česka se supermarkety, legendu, aktivní kapitolu
// a bublinu s názvem státu pod myší. Načítá se až po prvním vykreslení stránky.
import { spustGlobus, type Pohled, type Obarveni } from './globus';
import { zebricek, vrstvaPodleId, jmeno, hodnota, vlajka } from './svet';
import { hranice, trida } from './mapa';
import { t, radova, odkaz } from './jazyk';

type EuSada = { id: string; hodnoty: Record<string, number>; desetinna: number; jednotka: string; stitek: string };
type Data = { epizody: string[]; eu: EuSada[]; supermarkety: string; projekce: { k: number; tx: number; ty: number } };

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const hladce = (x: number) => x * x * (3 - 2 * x);

export function spustCestu(koren: HTMLElement) {
  const data = JSON.parse(koren.dataset.json!) as Data;
  const $ = <T extends Element>(s: string) => koren.querySelector<T>(s)!;
  const platno = $<HTMLCanvasElement>('[data-platno]');
  const scena = $<HTMLElement>('[data-scena]');
  const mapa = $<HTMLElement>('[data-cz-mapa]');
  const svgMapa = $<SVGSVGElement>('[data-cz-svg]');
  const tip = $<HTMLElement>('[data-tip]');
  const legenda = $<HTMLElement>('[data-legenda]');
  const odkazyKapitol = koren.querySelectorAll<HTMLAnchorElement>('[data-kapitola]');
  const kroky = [...koren.querySelectorAll<HTMLElement>('[data-krok]')];
  const klidne = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nf = (v: number, d = 1) => new Intl.NumberFormat('cs-CZ', { minimumFractionDigits: d, maximumFractionDigits: d }).format(v).replace(/ /g, ' ');

  let mapaVidet = 0;
  const g = spustGlobus(platno, { oblouky: data.epizody, zacatek: 0, priSnimku: polozMapu, noc: true });

  // Mapa Česka se supermarkety sedí přesně na Česku, jak je zrovna nakreslené na glóbusu. Mapa krajů je
  // v Mercatorově projekci (src/data/cesko-mapa.json), glóbus v ortografické; obě zachovávají tvar,
  // takže stačí stejné měřítko a posun spočítané ve středu Česka.
  const P = data.projekce;
  const STRED: [number, number] = [15.47, 49.8];
  const svgX = (lon: number) => P.tx + P.k * (lon * Math.PI) / 180;
  const svgY = (lat: number) => P.ty - P.k * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
  function polozMapu() {
    mapa.style.opacity = mapaVidet.toFixed(3);
    mapa.classList.toggle('je-videt', mapaVidet > 0.6);
    if (mapaVidet <= 0.001) return;
    const a = g.bod(STRED[0] - 0.5, STRED[1]), b = g.bod(STRED[0] + 0.5, STRED[1]), c = g.bod(STRED[0], STRED[1]);
    if (!a || !b || !c) return;
    const s = (b[0] - a[0]) / (svgX(STRED[0] + 0.5) - svgX(STRED[0] - 0.5));
    svgMapa.style.transform = `translate(${(c[0] - svgX(STRED[0]) * s).toFixed(1)}px, ${(c[1] - svgY(STRED[1]) * s).toFixed(1)}px) scale(${s.toFixed(4)})`;
  }

  // --- obarvení států
  const ep = new Set(data.epizody);
  const tridaPalety = (pal: string[], i: number, n: number) => pal[n <= 1 ? pal.length - 1 : Math.round((i * (pal.length - 1)) / (n - 1))];
  const serie: Obarveni = (a3) => (a3 === 'CZE' ? 'orange' : ep.has(a3) ? 'navy' : 'zeme');
  const cesko: Obarveni = (a3) => (a3 === 'CZE' ? 'orange' : 'zeme');
  // Tento měsíc: Česko a ostatní země EU
  const EU = new Set(['AUT', 'BEL', 'BGR', 'HRV', 'CYP', 'DNK', 'EST', 'FIN', 'FRA', 'DEU', 'GRC', 'HUN', 'IRL', 'ITA', 'LVA', 'LTU', 'LUX', 'MLT', 'NLD', 'POL', 'PRT', 'ROU', 'SVK', 'SVN', 'ESP', 'SWE']);
  const mesic: Obarveni = (a3) => (a3 === 'CZE' ? 'orange' : EU.has(a3) ? 'k2' : 'zeme');
  // Pod mapou krajů se Česko na glóbusu ztratí: hrubý obrys ze světové mapy by vykukoval zpod přesné mapy
  const ceskoPodMapou: Obarveni = () => 'zeme';
  let podMapou = false;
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
  function podleEu(id: string): Obarveni {
    const klic = 'e:' + id;
    if (!obarveni.has(klic)) {
      const sada = data.eu.find((x) => x.id === id);
      const hod = sada?.hodnoty ?? {};
      const hr = hranice(Object.values(hod));
      const m = new Map(Object.entries(hod).map(([a3, v]) => [a3, tridaPalety(['k1', 'k2', 'k3', 'k4', 'k5'], trida(v, hr), hr.length + 1)]));
      obarveni.set(klic, (a3) => (a3 === 'CZE' ? 'orange' : m.get(a3) ?? 'zeme'));
    }
    return obarveni.get(klic)!;
  }

  // --- kapitoly: pohled, barvy, legenda
  let zebricekId = $<HTMLElement>('[data-zebricek][aria-pressed="true"]')?.dataset.zebricek ?? 'stesti';
  let euId = $<HTMLElement>('[data-eu-sada][aria-pressed="true"]')?.dataset.euSada ?? data.eu[0]?.id;
  let aktivni = '';
  const POHLEDY: Record<string, Pohled> = {
    uvod: { lon: 17, lat: 36, k: 1 },
    mesic: { lon: 14, lat: 47, k: 1.55 },
    svet: { lon: -40, lat: 12, k: 1 },
    zebricky: { lon: -300, lat: 24, k: 1 },
    evropa: { lon: -345, lat: 51, k: 2.6 },
    cesko: { lon: -344.6, lat: 49.8, k: 14 },
  };
  const telefon = () => innerWidth < 900;
  function prepocitejCesko() {
    const z = g.zoomNaCesko(telefon() ? 0.86 : 0.76);
    POHLEDY.cesko = { lon: z.lon - 360, lat: z.lat, k: z.k };
  }

  const tecka = (barva: string, text: string) => `<span><i style="background: var(--${barva});"></i>${text}</span>`;
  const noc = () => `<span><i style="background: linear-gradient(90deg, rgba(10,18,40,.55), rgba(10,18,40,.12));"></i>${t('noc právě teď', 'night right now')}</span>`;
  const skala = (pal: string, text: string) => `<span><i class="skala" style="background: linear-gradient(90deg, var(--${pal}1), var(--${pal}3), var(--${pal}5));"></i>${text}</span>`;
  function obarviKapitolu() {
    if (aktivni === 'zebricky') {
      g.obarvi(podleZebricku(zebricekId)); g.oblouky(false);
      legenda.innerHTML = tecka('orange', t('Česko', 'Czechia')) + skala('s', `${vrstvaPodleId(zebricekId)?.nazev ?? ''}: ${t('méně → víc', 'less → more')}`);
    } else if (aktivni === 'evropa') {
      g.obarvi(podleEu(euId)); g.oblouky(false);
      const s = data.eu.find((x) => x.id === euId);
      legenda.innerHTML = tecka('orange', 'Česko') + skala('k', `${s?.stitek ?? ''} v zemích EU: méně → víc`);
    } else if (aktivni === 'mesic') {
      g.obarvi(mesic); g.oblouky(false);
      legenda.innerHTML = tecka('orange', 'Česko') + tecka('k2', 'ostatní země EU');
    } else if (aktivni === 'cesko') {
      g.obarvi(podMapou ? ceskoPodMapou : cesko); g.oblouky(false);
      legenda.innerHTML = `<span>${t('Každá tečka je jeden supermarket. Klikni na řetězec a zůstane jen on.', 'Every dot is one supermarket. Click a chain to show only that one.')}</span>`;
    } else {
      g.obarvi(serie); g.oblouky(true);
      legenda.innerHTML = tecka('orange', t('Česko', 'Czechia')) + tecka('navy', t(`${data.epizody.length} zemí ze série Česko vs. svět`, `${data.epizody.length} countries from Czechia vs. the World`)) + noc();
    }
  }
  function nastavKapitolu(k: string) {
    aktivni = k;
    g.samoOtaceni(k === 'uvod');
    g.noc(k === 'uvod' || k === 'svet');
    if (k !== 'uvod' && k !== 'svet') zavriSrovnani();
    obarviKapitolu();
    for (const a of odkazyKapitol) a.classList.toggle('je-aktivni', a.dataset.kapitola === k);
    for (const el of kroky) el.classList.toggle('je-aktivni', el.dataset.krok === k);
    scena.dataset.kapitola = k;
  }

  // --- scroll: každá kapitola má úsek, kdy je glóbus v klidu (čteš ji), mezi úseky se plynule přesune.
  // U dlouhé kapitoly (souhrn měsíce) drží glóbus její pohled po celou dobu čtení.
  let drz: [number, number][] = [];
  let kotvy: number[] = [];
  function zmer() {
    prepocitejCesko();
    const vh = innerHeight;
    // na telefonu je nahoře glóbus, čte se v ploše pod ním
    const s = scena.getBoundingClientRect();
    const hv = parseFloat(getComputedStyle(scena).top) || 64;
    const stred = telefon() ? hv + s.height + (vh - hv - s.height) / 2 : vh / 2 + hv / 2;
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
    kotvy = drz.map(([a]) => a);
    naScroll(true);
  }
  function naScroll(okamzite = false) {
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
    mapaVidet = k1 === 'cesko' && k0 !== 'cesko' ? (klidne ? (f < 0.5 ? 0 : 1) : hladce(clamp((f - 0.6) / 0.35))) : k0 === 'cesko' ? 1 : 0;
    if (mapaVidet > 0.5) skryjTip();
    const pod = mapaVidet > 0.3;
    if (pod !== podMapou) { podMapou = pod; if (aktivni === 'cesko') g.obarvi(pod ? ceskoPodMapou : cesko); }
    g.prekresli();
  }
  addEventListener('scroll', () => naScroll(), { passive: true });
  addEventListener('resize', () => zmer());
  addEventListener('load', zmer);
  new ResizeObserver(() => zmer()).observe(koren);

  // odkazy na kapitoly (lišta pod glóbusem, „Projeď to celé“): dojede tak, aby kapitola byla uprostřed
  koren.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#k-"]');
    if (!a) return;
    const i = kroky.findIndex((k) => `#${k.id}` === a.getAttribute('href'));
    if (i < 0) return;
    e.preventDefault();
    scrollTo({ top: kotvy[i] + 1, behavior: klidne ? 'auto' : 'smooth' });
  });

  // přepínače v kapitolách (posílá je Cesta.astro)
  koren.addEventListener('cesta:zebricek', (e) => { zebricekId = (e as CustomEvent).detail; if (aktivni === 'zebricky') obarviKapitolu(); });
  koren.addEventListener('cesta:eu', (e) => { euId = (e as CustomEvent).detail; if (aktivni === 'evropa') obarviKapitolu(); });

  // vlajky: najetí (na dotyku první ťuknutí) natočí glóbus na zemi, druhé ťuknutí ji otevře
  const dotyk = matchMedia('(hover: none)').matches;
  let zamereno: HTMLAnchorElement | null = null;
  const zamer = (a: HTMLAnchorElement | null) => {
    zamereno?.classList.remove('je-zamer');
    zamereno = a;
    a?.classList.add('je-zamer');
    g.zamer(a?.dataset.zeme ?? null);
  };
  for (const a of koren.querySelectorAll<HTMLAnchorElement>('[data-vlajky] a')) {
    a.addEventListener('mouseenter', () => zamer(a));
    a.addEventListener('mouseleave', () => zamer(null));
    a.addEventListener('focus', () => zamer(a));
    a.addEventListener('blur', () => { if (!dotyk) zamer(null); });
    a.addEventListener('click', (e) => { if (dotyk && zamereno !== a) { e.preventDefault(); zamer(a); } });
  }
  addEventListener('scroll', () => { if (zamereno && aktivni !== 'svet' && aktivni !== 'uvod') zamer(null); }, { passive: true });

  // --- bublina se jménem státu pod myší a klik na glóbus
  const popis = (a3: string): string => {
    const n = jmeno(a3);
    if (a3 === 'CZE') return `<b>${t('Česko', 'Czechia')}</b>`;
    if (aktivni === 'zebricky') {
      const z = zebricek(zebricekId).find((x) => x.a3 === a3);
      return z?.r ? `${n} · <b>${t(`${z.r}.`, radova(z.r))} ${vrstvaPodleId(zebricekId)?.poradiSlovo ?? ''}</b>` : `${n} · ${t('bez dat', 'no data')}`;
    }
    if (aktivni === 'evropa') {
      const s = data.eu.find((x) => x.id === euId);
      const v = s?.hodnoty[a3];
      return v === undefined ? n : `${n} · <b>${nf(v, s!.desetinna)}${s!.jednotka === '%' ? ' %' : ' ' + s!.jednotka}</b>`;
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
      if (!posledni || mapaVidet > 0.5) return skryjTip();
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
    const a3 = mapaVidet > 0.5 ? null : g.statNa(e.clientX - r.left, e.clientY - r.top);
    // Na úvodu a u série: klik na stát hned ukáže srovnání s Českem, celé srovnání je až v kartě
    if ((aktivni === 'uvod' || aktivni === 'svet') && a3 && a3 !== 'CZE' && hodnota('pop', a3) !== undefined) {
      ukazSrovnani(a3, e.clientX - r.left, e.clientY - r.top);
      return;
    }
    if ((aktivni === 'uvod' || aktivni === 'svet') && srovnani && !srovnani.hidden) { zavriSrovnani(); return; }
    const url = aktivni === 'mesic' ? '/novinky/#souhrn'
      : aktivni === 'zebricky' ? odkaz(`/zebricky/#z=${zebricekId}`)
      : aktivni === 'evropa' ? `/novinky/#n-${euId}`
      : aktivni === 'cesko' ? data.supermarkety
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
