// Společné kousky obrazovek všech her, ať se hry ovládají stejně:
// - tlačítka do lišty: krok zpět, Všechny hry, Zvuk a hudba, celá obrazovka (pořadí vlevo zpět + hry, vpravo zvuk + obrazovka),
// - okénko s vypínači zvuků a hudby, které patří ke každému tlačítku [data-hry-zvuk] na stránce,
// - dlaždice „já“ (maskot a úroveň) do řady čísel na startu hry, maskot, který na konci hry reaguje na výsledek,
// - nabídka dalších her pod výsledkem (nejdřív ty, které dnes ještě čekají) a sdílení výsledku.
// Styly jsou v src/styles/hry.css (hry-tl, hry-zvuky, hry-ja, hry-konec-maskot, hry-dalsi).
import { nactiProfil, uroven } from './hry';
import { obrazekMaskota, MAX_UROVEN } from './maskot-data';
import { osadMaskota } from './maskot-misto';
import type { Maskot } from './maskot';
import { jeEn, odkaz } from './jazyk';
import { NAZEV, CESTA } from './letenky-stav';
import { dnesniHry } from './denni-hry';
import { sadaDne, vysledekSady } from './kdeakdy-stav';
import { jeTicho, jeHudba, nastavTicho, nastavHudbu, zvuk, type Skladba } from './zvuky';

const uM = (n: number) => Math.min(MAX_UROVEN, n);
const tt = (cs: string, en: string) => (jeEn() ? en : cs);

/* ---------- tlačítka v liště ---------- */
const IKONY = {
  zpet: '<path d="M15 6l-6 6l6 6"/>',
  hry: '<path d="M12 5h3.5a5 5 0 0 1 0 10h-5.5l-4.015 4.227a2.3 2.3 0 0 1-3.923-2.035l1.634-6.537a6 6 0 0 1 5.804-4.655h3.5z"/><path d="M14 15l4.07 4.284a2.3 2.3 0 0 0 3.925-2.023l-1.6-6.38M8 9v2M7 10h2M14 10h2"/>', // stejný ovladač jako „Hry“ ve spodní liště
  zvuk: '<path d="M15 8a5 5 0 0 1 0 8"/><path d="M17.7 5a9 9 0 0 1 0 14"/><path d="M6 15h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l3.5 -4.5a.8 .8 0 0 1 1.5 .5v14a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5"/>',
  ticho: '<path d="M6 15h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l3.5 -4.5a.8 .8 0 0 1 1.5 .5v14a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5"/><path d="M16 10l4 4M20 10l-4 4"/>',
  nota: '<circle cx="6.5" cy="17" r="3"/><circle cx="17.5" cy="15" r="3"/><path d="M9.5 17V6l11-2v11M9.5 10l11-2"/>',
  celaZap: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  celaVyp: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
};
const ik = (k: keyof typeof IKONY, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKONY[k]}</svg>`;

/** Krok zpět. atr = čím ho hra pozná (data-a="zpet"…) */
export const tlZpet = (popis: string, atr = 'data-a="zpet"') => `<button type="button" class="hry-tl" ${atr} aria-label="${popis}" title="${popis}">${ik('zpet', 21)}</button>`;
/** Odkaz na rozcestník, je na každé obrazovce každé hry. Rozehraná denní hra zůstává uložená. */
export const tlVsechnyHry = () => `<a class="hry-tl" data-vsechny-hry href="${odkaz('/hry/')}" aria-label="${tt('Všechny hry', 'All games')}" title="${tt('Všechny hry', 'All games')}">${ik('hry', 22)}</a>`;
const ticheUplne = () => jeTicho() && !jeHudba();
export const tlZvuk = () => `<button type="button" class="hry-tl" data-hry-zvuk aria-haspopup="dialog" aria-expanded="false" aria-label="${tt('Zvuk a hudba', 'Sound and music')}" title="${tt('Zvuk a hudba', 'Sound and music')}">${ik(ticheUplne() ? 'ticho' : 'zvuk')}</button>`;
const popisCele = (cela: boolean) => (cela ? tt('Ukončit celou obrazovku', 'Exit full screen') : tt('Hra na celou obrazovku', 'Play full screen'));
/** Celá obrazovka. Na úzkém telefonu se schová a přepíná se v okénku zvuku, ať se lišta vejde. */
export const tlCela = (cela: boolean, atr = 'data-a="cela"') => `<button type="button" class="hry-tl hry-tl--cela" ${atr} aria-pressed="${cela}" aria-label="${popisCele(cela)}" title="${popisCele(cela)}">${ik(cela ? 'celaVyp' : 'celaZap', 19)}</button>`;
/** Po zapnutí nebo vypnutí celé obrazovky srovná všechna její tlačítka */
export const srovnejCelou = (koren: ParentNode, cela: boolean) => koren.querySelectorAll<HTMLElement>('.hry-tl--cela').forEach((b) => {
  b.setAttribute('aria-pressed', String(cela)); b.setAttribute('aria-label', popisCele(cela)); b.title = popisCele(cela); b.innerHTML = ik(cela ? 'celaVyp' : 'celaZap', 19);
});

/* ---------- okénko Zvuk a hudba ---------- */
let okenko: HTMLElement | null = null, uTlacitka: HTMLElement | null = null;
function zavriZvuk(vratFokus = false) {
  if (!okenko) return false;
  okenko.remove(); okenko = null;
  uTlacitka?.setAttribute('aria-expanded', 'false');
  if (vratFokus) uTlacitka?.focus({ preventScroll: true });
  uTlacitka = null;
  return true;
}
function otevriZvuk(b: HTMLElement) {
  zavriZvuk(); uTlacitka = b; b.setAttribute('aria-expanded', 'true');
  const cela = [...document.querySelectorAll<HTMLElement>('.hry-tl--cela')].find((x) => x.closest('main')) ?? null;
  const radek = (k: string, ikona: keyof typeof IKONY, text: string, zap: boolean) => `<button type="button" role="switch" aria-checked="${zap}" data-prep="${k}">${ik(ikona, 20)}<span>${text}</span><i aria-hidden="true"></i></button>`;
  okenko = document.createElement('div');
  okenko.className = 'hry-zvuky'; okenko.setAttribute('role', 'dialog'); okenko.setAttribute('aria-label', tt('Zvuk a hudba', 'Sound and music'));
  okenko.innerHTML = radek('zvuky', 'zvuk', tt('Zvuky', 'Sounds'), !jeTicho()) + radek('hudba', 'nota', tt('Hudba', 'Music'), jeHudba())
    + (cela && !cela.offsetWidth ? radek('cela', 'celaZap', tt('Celá obrazovka', 'Full screen'), cela.getAttribute('aria-pressed') === 'true') : '');
  document.body.appendChild(okenko);
  const r = b.getBoundingClientRect(), s = okenko.getBoundingClientRect();
  okenko.style.left = `${Math.max(10, Math.min(innerWidth - s.width - 10, r.right - s.width))}px`;
  okenko.style.top = `${r.bottom + 8 + s.height > innerHeight ? Math.max(10, r.top - s.height - 8) : r.bottom + 8}px`;
  okenko.addEventListener('click', (e) => {
    const p = (e.target as HTMLElement).closest<HTMLElement>('[data-prep]'); if (!p) return;
    const zap = p.getAttribute('aria-checked') !== 'true';
    p.setAttribute('aria-checked', String(zap));
    if (p.dataset.prep === 'zvuky') { nastavTicho(!zap); zvuk('klik'); }
    else if (p.dataset.prep === 'hudba') nastavHudbu(zap, document.querySelector<HTMLElement>('[data-hudba]')?.dataset.hudba as Skladba | undefined);
    else { cela?.click(); zavriZvuk(); }
  });
  (okenko.firstElementChild as HTMLElement).focus({ preventScroll: true });
}
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest?.<HTMLElement>('[data-hry-zvuk]'); if (!b) return;
    if (okenko && uTlacitka === b) zavriZvuk(); else otevriZvuk(b);
  });
  document.addEventListener('pointerdown', (e) => { const t = e.target as HTMLElement; if (okenko && !t.closest?.('.hry-zvuky, [data-hry-zvuk]')) zavriZvuk(); });
  // Escape zavře jen okénko, ne celou hru, proto dřív než posluchače her
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && zavriZvuk(true)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  addEventListener('resize', () => zavriZvuk());
  document.addEventListener('hry-zvuk', () => document.querySelectorAll<HTMLElement>('[data-hry-zvuk]').forEach((b) => (b.innerHTML = ik(ticheUplne() ? 'ticho' : 'zvuk'))));
}

/* ---------- sdílení výsledku ---------- */
/** Na telefonu nabídka sdílení (WhatsApp, Instagram…), jinde zkopírování do schránky. Když nejde ani to, ukáže text k označení. */
export async function sdilejText(text: string, b: HTMLElement) {
  if (matchMedia('(pointer: coarse)').matches && navigator.share) {
    try { await navigator.share({ text }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(text);
    const puvodni = b.innerHTML; b.textContent = tt('Zkopírováno', 'Copied');
    setTimeout(() => { if (b.isConnected) b.innerHTML = puvodni; }, 2200);
  } catch {
    if (b.parentElement?.querySelector('.hry-kopie')) return;
    const ta = document.createElement('textarea'); ta.className = 'hry-kopie'; ta.value = text; ta.readOnly = true; ta.rows = 5;
    b.after(ta); ta.select();
  }
}

/** Dlaždice s maskotem, názvem a číslem úrovně. Vede na profil na rozcestníku her. */
export function dlazdiceJa(trida = '') {
  const u = uroven(nactiProfil().skore);
  return `<a class="hry-ja ${trida}" href="${odkaz('/hry/#profil')}" aria-label="${tt('Tvůj profil', 'Your profile')}: ${tt('úroveň', 'level')} ${u.cislo}"><img src="${obrazekMaskota(uM(u.cislo), 'portret')}" alt="" width="44" height="44"><span><b>${tt('Úroveň', 'Level')} ${u.cislo}</b><span>${tt('tvůj profil', 'your profile')}</span></span></a>`;
}

let aktivni: Maskot | null = null;
/** Maskot na konci hry: uspech 0…1, od 0,6 se raduje, od 0,3 kývne, jinak posmutní. */
export function maskotNaKonci(el: HTMLElement | null, uspech: number) {
  aktivni?.znic();
  aktivni = null;
  if (!el) return;
  const u = uroven(nactiProfil().skore);
  osadMaskota(el, { uroven: uM(u.cislo) }).then((m) => {
    if (!m) return;
    if (!el.isConnected) { m.znic(); return; }
    aktivni = m;
    setTimeout(() => m.akce(uspech >= 0.6 ? 'radost' : uspech >= 0.3 ? 'kyvnuti' : 'smutek'), 450);
  });
}

// Ikony her jsou 3D obrázky z public/hry/ikony/ (vyrábí je dílna /ladeni/ikony/ ze src/lib/ikony-her.ts)
const HRY = [
  { id: 'letenky', href: CESTA, nazev: [NAZEV, NAZEV], popis: ['Pět letů denně kolem světa', 'Five flights a day'], barva: '#86BBD8' },
  { id: 'spojky', href: '/hry/spojky/', nazev: ['Spojky', 'Spojky'], popis: ['Denní slovní hádanka', 'Daily word puzzle'], barva: '#E0664F' },
  { id: 'top5', href: '/hry/petiboj/', nazev: ['Pětiboj', 'Pětiboj'], popis: ['5 otázek každý den', '5 questions every day'], barva: '#1B2A4A' },
  { id: 'kdeakdy', href: '/hry/kde-a-kdy/', nazev: ['Kde a kdy?', 'Kde a kdy?'], popis: ['Místo a rok staré fotky', 'Place and year of an old photo'], barva: '#D9771F' },
  { id: 'vlajky', href: '/hry/vlajky-sveta/', nazev: ['Vlajky světa', 'World Flags'], popis: ['Bleskovka, slepá mapa, výzva', 'Blitz, blind map, challenge'], barva: '#1E8F84' },
];

/** Které hry už má hráč dnes dohrané (u Vlajek denní výzvu, u Kde a kdy? aktuální sadu) */
function hotoveDnes(): Record<string, boolean> {
  const d = dnesniHry();
  return { letenky: d.letenky.hotovo, spojky: d.spojky.hotovo, top5: d.petiboj.hotovo, vlajky: d.vyzva.hotovo, kdeakdy: !!vysledekSady(sadaDne().od) };
}
const FAJFKA = '<em class="hry-dalsi__hotovo"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l5 5L20 7"/></svg></em>';
/** Nabídka ostatních her pod výsledkem: nejdřív ty, které dnes ještě čekají, dohrané mají fajfku. A odkaz zpět na všechny hry. */
export function dalsiHry(ted: string) {
  const en = jeEn() ? 1 : 0, h = hotoveDnes(), hotovo = HRY.filter((x) => h[x.id]).length;
  const nadpis = hotovo === HRY.length ? tt('Dnes máš hotových všech pět her', 'You have finished all five games today') : `${tt('Zahraj si ještě', 'Play another')} <small>${tt(`dnes hotovo ${hotovo} z ${HRY.length}`, `${hotovo} of ${HRY.length} done today`)}</small>`;
  return `<nav class="hry-dalsi" aria-label="${tt('Další hry', 'More games')}"><div class="hry-dalsi__hlava"><span class="hry-dalsi__nadpis">${nadpis}</span><a href="${odkaz('/hry/')}">${tt('Všechny hry', 'All games')}</a></div><div class="hry-dalsi__rada">${HRY.filter((x) => x.id !== ted)
    .sort((a, b) => Number(h[a.id]) - Number(h[b.id]))
    .map((x) => `<a href="${odkaz(x.href)}" style="--hc:${x.barva}"${h[x.id] ? ` aria-label="${x.nazev[en]}, ${tt('dnes hotovo', 'done today')}"` : ''}><i><img src="/hry/ikony/${x.id}-144.webp" alt="" width="64" height="64" loading="lazy">${h[x.id] ? FAJFKA : ''}</i><span><b>${x.nazev[en]}</b><small>${x.popis[en]}</small></span></a>`)
    .join('')}</div></nav>`;
}
