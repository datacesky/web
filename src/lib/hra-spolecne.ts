// Společné kousky obrazovek všech her, ať se hry ovládají stejně:
// - tlačítka do lišty: krok zpět, Všechny hry, Zvuk a hudba, celá obrazovka (pořadí vlevo zpět + hry, vpravo zvuk + obrazovka),
// - okénko s vypínači zvuků a hudby, které patří ke každému tlačítku [data-hry-zvuk] na stránce,
// - dlaždice „já“ (maskot a úroveň) do řady čísel na startu hry, maskot, který na konci hry reaguje na výsledek,
// - dnešní trasa pod výsledkem (tlačítko na další hru, všech pět her, uložení série k účtu) a sdílení výsledku.
// Styly jsou v src/styles/hry.css (hry-tl, hry-zvuky, hry-ja, hry-konec-maskot, hry-dalsi).
import { nactiProfil, uroven, sklonuj } from './hry';
import { obrazekMaskota, MAX_UROVEN } from './maskot-data';
import { osadMaskota } from './maskot-misto';
import type { Maskot } from './maskot';
import { jeEn, odkaz } from './jazyk';
import { stavTrasy, serie } from './trasa';
import { stavUctu, naZmenuUctu } from './ucet';
import { SADY } from '../data/kdeakdy';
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
const FAJFKA = '<em><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l5 5L20 7"/></svg></em>';
const trasaDnes = () => stavTrasy(SADY.map((x) => x.od));
/** Hra, na kterou má hráč pokračovat. ted = hra, kterou právě dohrál. null = dnes má hotovo. */
export function pristiHra(ted: string) {
  const s = trasaDnes();
  return s.dalsi && s.dalsi.id !== ted ? s.dalsi : s.zastavky.find((z) => !z.hotovo && z.id !== ted) ?? null;
}
/** Hlavní tlačítko výsledku: další hra dnešní trasy. Patří hned pod kartu s výsledkem, ať je vidět bez posouvání. */
export function tlDalsiHra(ted: string) {
  const d = pristiHra(ted), en = jeEn() ? 1 : 0;
  return d
    ? `<a class="hry-hrat" href="${odkaz(d.href)}"><span><small>${d.rozehrano ? tt('Pokračovat ve hře', 'Continue') : tt('Další hra', 'Next game')}</small><b>${d.nazev[en]}</b></span><u aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6l-6 6"/></svg></u></a>`
    : `<a class="hry-hrat hry-hrat--hotovo" href="${odkaz('/hry/#bez-omezeni')}"><span><small>${tt('Dnes máš všech pět her', 'All five games done today')}</small><b>${tt('Hrát dál bez omezení', 'Keep playing')}</b></span></a>`;
}
/** Dnešní trasa dole pod výsledkem: pět her na jedné cestě (stejné pořadí jako na rozcestníku)
 *  a po první dohrané hře nabídka uložit sérii k účtu. */
export function dalsiHry(ted: string) {
  const s = trasaDnes(), en = jeEn() ? 1 : 0, n = s.zastavky.length, d = pristiHra(ted);
  const uzly = s.zastavky.map((z) => `<li class="${z.hotovo ? 'je-hotovo' : ''}${z.id === d?.id ? ' je-dalsi' : ''}"><a href="${odkaz(z.href)}"${z.hotovo ? ` aria-label="${z.nazev[en]}, ${tt('dnes hotovo', 'done today')}"` : ''}><i><img src="/hry/kolaze/${z.id}-360.webp" alt="" width="360" height="360" loading="lazy">${z.hotovo ? FAJFKA : ''}</i><b>${z.nazev[en]}</b></a></li>`).join('');
  const nadpis = s.hotovo === n ? tt('Dnes máš všech pět her', 'All five games done today') : `${tt('Dnešní hry', "Today's games")} <small>${tt(`hotovo ${s.hotovo} z ${n}`, `${s.hotovo} of ${n} done`)}</small>`;
  return `<nav class="hry-dalsi" aria-label="${tt('Další hry', 'More games')}"><div class="hry-dalsi__hlava"><span class="hry-dalsi__nadpis">${nadpis}</span><a href="${odkaz('/hry/')}">${tt('Všechny hry', 'All games')}</a></div><ol class="hry-dalsi__rada" role="list">${uzly}</ol>${ulozitSerii()}</nav>`;
}

/* ---------- uložení série k účtu ---------- */
const chceUcet = () => { const u = stavUctu(); return u.zapnuto && !u.prihlasen && !u.nacita && serie() > 0; };
/** Pruh „Uložit sérii“ pro nepřihlášeného hráče. Přihlášenému se sám schová. */
function ulozitSerii() {
  const d = serie();
  return `<div class="hry-dalsi__ucet" data-ulozit-serii${chceUcet() ? '' : ' hidden'}><p><b>${d} ${sklonuj(d, 'den', 'dny', 'dní', 'day', 'days')} ${tt('v řadě', 'in a row')}</b> ${tt('Zatím jen v tomhle prohlížeči.', 'Only in this browser so far.')}</p><button type="button" class="tlacitko tlacitko--male">${tt('Uložit sérii', 'Save streak')}</button></div>`;
}
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest?.('[data-ulozit-serii] button')) import('./ucet-panel').then((m) => m.otevriPrihlaseni());
  });
  naZmenuUctu(() => document.querySelectorAll<HTMLElement>('[data-ulozit-serii]').forEach((x) => (x.hidden = !chceUcet())));
}
