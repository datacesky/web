// Letem světem: denní hra. Pět letů za sebou, první z Prahy, každý další odtamtud, kde hráč přistál.
// Každý let má podmínku (které země platí) a cíl (co nejblíž rovníku, přesně 6 000 km…).
//
// Obrazovka má pořád stejná místa a mění se jen jejich obsah: nahoře dva řádky, uprostřed obraz, dole ovládání.
// Po každém tipu jde jedna věc po druhé, samo, bez klikání (ťuknutím se dá přeskočit):
//   zeme      glóbus přiblíží vybranou zemi, nahoře její jméno a body
//   moznosti  glóbus obarví všechny správné země podle bodů, dole pořadí nejlepších a tip hráče
//   nebe      letadlo vystoupá po obloze o získané body (na širokém displeji je obloha vidět pořád)
// Barvy: oranžová = tip hráče, zelená = ostatní možnosti, čím tmavší, tím lepší.
// Tři velikosti písma, víc jich tu není: --t-1 název hry a výsledek, --t-2 dva řádky nahoře, --t-5 všechno ostatní.
//
// Společné s ostatními hrami: hraje se jednou denně, výsledek jde do profilu přes zapis() (body / DO_SKORE), tip se
// uloží hned při vzletu, krok zpět (šipka, Escape i gesto zpět v telefonu) nikdy nic nesmaže a na telefonu
// se hraje přes celou obrazovku. Stav v prohlížeči je v src/lib/letenky-stav.ts.
import { ZEME, PRAHA } from '../data/letenky-zeme';
import { letZKlice, type LetDne } from '../data/letenky-zadani';
import { kreslenyGlobus, hlavniMesto, type PodrobnaMapa } from './letenky-globus';
import { nebe } from './letenky-nebe';
import { textCile, mira, pripravCil, vyhodnot, poloha, pouziteZeme, pasmo, MAXIMUM, ZLATA, type Let } from './letenky-body';
import { naseptavac } from './naseptavac';
import { NAZEV, DO_SKORE, K_DNY, K_ROZEHRANA, K_CELA, cti, pis, vysledkyLetenek, vysledekLetenek, rozehraneLetenky, serieLetenek, type UlozenyLet } from './letenky-stav';
import { zapis, vrat, oznamZmenu, nactiProfil, uroven, cislo as cisloCz, sklonuj, zapniFullscreen, vypniFullscreen, jeFullscreen } from './hry';
import { doPulnoci, odpocet } from './vyzva';
import { dlazdiceJa, dalsiHry } from './hra-spolecne';
import { obrazekMaskota, MAX_UROVEN } from './maskot-data';
import { zaznam } from './mereni';

/** klic = pod čím se výsledek ukládá: na webu datum, v náhledu „ukazka-1“ */
export type HerniDen = { klic: string; lety: LetDne[]; popis?: string };
export type VolbyHry = {
  /** Na webu jen dnešek, v náhledu mimo web tři ukázkové dny s přepínačem */
  dny: HerniDen[];
  /** Číslo dnešní hry */
  cislo?: number;
  vlajka: (a2: string) => string;
  letadlo: string;
  /** Podrobné hranice pro přiblížení, načtou se až po startu */
  hranice: () => Promise<PodrobnaMapa>;
  /** Tlačítko vedle Sdílet na konci */
  dalsi: { text: string; akce: (jdiNaDalsi: () => void) => void };
  /** Krok zpět ze začátku hry: rozcestník her */
  vsechnyHry: string;
  /** Prvek, který se při hraní roztáhne přes celou obrazovku */
  obal: HTMLElement;
  /** Jen v náhledu: dohraný den jde zahrát znovu */
  znovu?: boolean;
  adresa: string;
};

const nazev = (a3: string) => ZEME[a3][1];
const klidne = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const siroke = () => matchMedia('(min-width: 640px)').matches;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
// jednopísmenné předložky a čísla nezůstanou na konci řádku
const spoj = (s: string) => s.replace(/(^|\s)([kszvouaiKSZVOUAI])\s/g, '$1$2\u00a0').replace(/(\d)\s(milion|kilometr|km)/g, '$1\u00a0$2').replace(/(\p{L})-(?=\p{L})/gu, '$1\u2060-\u2060');
const bodu = (n: number) => `${n}\u00a0${n === 1 ? 'bod' : n > 1 && n < 5 ? 'body' : 'bodů'}`;

// Zelená stupnice možností (q = 0…1), stejná na glóbu i v pruzích
const JA = '#F28A1E';
const zelena = (q: number) => { const a = [226, 232, 160], b = [74, 158, 84]; return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * q)).join(', ')})`; };

const MRAK = (t: string) => `<svg class="lt-mrak lt-mrak--${t}" viewBox="0 0 150 72" aria-hidden="true"><path d="M20 66c-9 0-15-6-15-14 0-9 7-15 16-14 0-12 8-20 19-20 6 0 11 2 15 7C59 12 69 5 82 5c14 0 24 9 27 21 4-1 8-1 12 0 14 2 23 11 23 22 0 11-8 19-20 19z" fill="#FFFDF6" stroke="#231C17" stroke-width="3.6" stroke-linejoin="round"/><path d="M58 40c5-5 12-6 18-2M36 55c5-4 11-4 16 0M74 55c5-4 12-5 18-1" fill="none" stroke="#86BBD8" stroke-width="3.2" stroke-linecap="round"/></svg>`;
const cara = (d: string, v = 24, s = 2.8) => `<svg viewBox="0 0 24 24" width="${v}" height="${v}" fill="none" stroke="currentColor" stroke-width="${s}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const SIPKA = cara('<path d="M15.2 4.6l-7 7.6l7.4 7"/>', 24, 3);
const ZVETSIT = cara('<path d="M4.200 9.500l.1-5l5.200-.2M14.700 4.300l5 .1l.1 5.200M19.700 14.600l-.1 5l-5.200.2M9.300 19.700l-5-.1l-.1-5.200"/>', 22);
const ZMENSIT = cara('<path d="M9.500 4.300l.1 5.200l-5.300.1M14.500 4.200l-.1 5.300l5.300.1M14.500 19.800l-.1-5.300l5.300-.1M9.500 19.700l.1-5.200l-5.300-.1"/>', 22);
const LUPA = cara('<path d="M10.6 4.2c3.9-.2 6.6 2.700 6.500 6.400c-.1 3.700-2.900 6.400-6.500 6.300c-3.700 0-6.400-2.800-6.300-6.500c.1-3.500 2.800-6.100 6.300-6.200zM15.600 15.700l5.200 5.100"/>', 21);
const KRIZEK = cara('<path d="M5.600 6.200l12.800 11.900M18.200 5.800L6 18.300"/>', 22, 3);
const LETADELKO = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M21.500 3.200c-1-1.200-2.900-.9-4.100.3l-3.700 3.600L5.200 5 3.600 6.600l7 3.700-3.500 3.600-2.900-.5-1.300 1.300 3.700 2 2 3.700 1.300-1.300-.4-2.900 3.500-3.500 3.700 7 1.600-1.600-2.100-8.500 3.700-3.700c1.100-1.200 2.700-1.500 1.600-2.700z"/></svg>';
const HVEZDA = '<svg class="lt-hvezda" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.300 2.300l2.700 6.300 6.900.6-5.200 4.500 1.700 6.900-6.300-3.700-5.900 3.900 1.500-7L2.400 9.500l7-.7z" fill="#FFC93C" stroke="#231C17" stroke-width="2.200" stroke-linejoin="round"/></svg>';
// malá kreslená ikona k cíli letu
const IKONA: Record<string, string> = {
  nejdal: '<path d="M3 12.300h17M14.500 6.500l6 5.700l-6.200 5.500M3.200 7.500v9.300"/>',
  nejbliz: '<path d="M2.500 12.200h7M6.500 8.600l3.500 3.600l-3.700 3.500M21.500 12h-7M17.800 8.400l-3.700 3.700l3.600 3.600"/>',
  km: '<path d="M12 3.300c5-.1 8.800 3.700 8.700 8.600c0 5-3.900 8.900-8.800 8.800c-4.900 0-8.700-3.900-8.600-8.800c.1-4.900 3.900-8.600 8.700-8.600zM12 8.200c2.200 0 3.800 1.700 3.800 3.800c0 2.200-1.700 3.800-3.800 3.800c-2.200 0-3.900-1.600-3.800-3.800c0-2.200 1.600-3.800 3.800-3.800z"/>',
  sever: '<path d="M12 20.500V4M5.700 10.200L12 3.700l6.200 6.600"/>',
  jih: '<path d="M12 3.500V20M5.800 13.800l6.200 6.500l6.300-6.400"/>',
  rovnik: '<path d="M12 3.300c5-.1 8.800 3.700 8.700 8.600c0 5-3.900 8.900-8.800 8.800c-4.900 0-8.700-3.900-8.600-8.800c.1-4.900 3.900-8.600 8.700-8.600zM3.600 12.300c5 1.700 11.500 1.600 16.800-.1"/>',
  mesto: '<path d="M12.100 21c-4-4.600-6.300-7.700-6.200-11.200c0-3.800 2.600-6.500 6.200-6.500c3.700 0 6.200 2.800 6.100 6.500c0 3.500-2.200 6.700-6.100 11.200zM12 7.800c1.300 0 2.200.9 2.200 2.100"/>',
};
const LISTEK = '<svg class="lt-listek__tvar" viewBox="0 0 52 46" preserveAspectRatio="none" aria-hidden="true"><path d="M4.500 2.600L47 3.300q2.600.1 2.400 3l-.2 11.400a5.400 5.400 0 0 0 .1 10.700l.3 11.300q-.1 3.200-3 3.200L5.300 43.300q-2.700 0-2.700-3l.2-11.900a5.300 5.300 0 0 0-.2-10.600L2.300 5.700q.1-3 2.200-3.100z" vector-effect="non-scaling-stroke"/></svg>';


type Radek = { a3: string; podil: number; barva: string; vpravo: string; ja?: boolean; nej?: boolean };

export function petLetenek(root: HTMLElement, o: VolbyHry) {
  root.classList.add('lt');
  root.innerHTML = `
    <div class="lt-lista">
      <a class="lt-zpet lt-zpet--hry" href="${o.vsechnyHry}">${SIPKA}Všechny hry</a>
      <button type="button" class="lt-zpet" data-zpet aria-label="Krok zpět" title="Krok zpět">${SIPKA}</button>
      <ol class="lt-listky" data-listky aria-label="Průběh hry"></ol>
      <b class="lt-soucet" data-soucet>0</b>
      <button type="button" class="lt-cela" data-cela aria-pressed="false"></button>
    </div>
    <div class="lt-hlava">
      <h1 data-nadpis tabindex="-1"></h1>
      <p class="lt-cil" data-cil></p>
      <p class="lt-veta" data-veta></p>
      <div class="lt-uroven" data-uroven></div>
      <button type="button" class="lt-dal" data-dal aria-label="Přeskočit na další"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20"/><circle class="cas" cx="24" cy="24" r="20" pathLength="1"/><path d="M20 15.500l9 8.700l-8.800 8.300"/></svg></button>
    </div>
    <div class="lt-globus">
      ${MRAK('1')}${MRAK('2')}${MRAK('3')}${MRAK('4')}
      <canvas data-platno aria-label="Glóbus. Zemi vybereš ťuknutím, nebo ji napiš do pole."></canvas>
      <div class="lt-letadlo" data-letadlo aria-hidden="true"><div><img src="${o.letadlo}" alt="" width="640" height="502"><i></i></div></div>
      <button type="button" class="lt-cely" data-cely hidden>Celý svět</button>
      <p class="lt-zprava" data-zprava role="status" hidden></p>
    </div>
    <div class="lt-dole">
      <div class="lt-dny" data-dny role="group" aria-label="Ukázkový den"></div>
      <div class="lt-hledani" data-hledani>
        <label class="lt-pole">${LUPA}<input data-vstup type="text" placeholder="Vyber zemi, nebo ji napiš" aria-label="Napiš název země" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="done"></label>
        <ul class="lt-seznam-zemi" data-naseptavac hidden></ul>
      </div>
      <div class="lt-rada" data-rada>
        <button type="button" class="lt-male" data-jinou aria-label="Napsat jinou zemi">${LUPA}</button>
        <button type="button" class="lt-tlacitko lt-tlacitko--hlavni" data-hlavni></button>
        <button type="button" class="lt-male lt-zlata" data-zlata aria-pressed="false" aria-label="Zlatá letenka: body za tenhle let dvakrát">2×</button>
        <button type="button" class="lt-tlacitko" data-vedlejsi hidden></button>
      </div>
      <div class="lt-ja" data-ja></div>
      <div data-moznosti></div>
    </div>
    <div class="lt-nebe" data-nebe></div>
    <div class="lt-seznam" data-seznam></div>
    <p class="lt-ohlas" data-ohlas role="status"></p>
    <dialog class="lt-okno" data-okno aria-labelledby="lt-okno-nadpis"></dialog>`;
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(`[data-${s}]`)!;
  const el = { listky: $('listky'), soucet: $('soucet'), nadpis: $('nadpis'), cil: $('cil'), veta: $('veta'), dal: $<HTMLButtonElement>('dal'), letadlo: $('letadlo'), cely: $('cely'), zprava: $('zprava'), dny: $('dny'), hledani: $('hledani'), vstup: $<HTMLInputElement>('vstup'), rada: $('rada'), jinou: $<HTMLButtonElement>('jinou'), zlata: $<HTMLButtonElement>('zlata'), hlavni: $<HTMLButtonElement>('hlavni'), vedlejsi: $<HTMLButtonElement>('vedlejsi'), moznosti: $('moznosti'), nebe: $('nebe'), seznam: $('seznam'), cela: $<HTMLButtonElement>('cela'), uroven: $('uroven'), ja: $('ja'), ohlas: $('ohlas'), okno: $<HTMLDialogElement>('okno') };

  type Faze = 'start' | 'vyber' | 'let' | 'zeme' | 'moznosti' | 'nebe' | 'konec';
  let faze: Faze = 'start', den = 0, lety: Let[] = [], vybrana: string | null = null, zlata = false;
  // Lety, které hráč opravdu hraje: u rozehrané a dohrané hry podle uloženého zápisu, kdyby se plán mezitím změnil
  let letyDne: LetDne[] = o.dny[0].lety;
  const dnes = () => letyDne, klicDne = () => o.dny[den].klic;
  const kde = () => poloha(lety);
  const soucet = () => lety.reduce((s, l) => s + l.body, 0);
  const vysledek = () => faze === 'zeme' || faze === 'moznosti' || faze === 'nebe';

  /* ---------- rozehraná hra a výsledek ---------- */
  const zahraj = (a3: string, zl: boolean) => vyhodnot(dnes()[lety.length], a3, zl, kde(), pouziteZeme(lety));
  const zapsane = (l: Let[]): UlozenyLet[] => l.map((x) => [x.a3, x.zlata ? 1 : 0]);
  /** Načte lety dne: dohraný den celý, rozehraný jen část. Vrací true, když je dohráno. */
  function nactiDen() {
    const v = vysledekLetenek(klicDne()), u = v ?? rozehraneLetenky(klicDne()), hrane = u?.p?.map(letZKlice) ?? [];
    letyDne = hrane.length === 5 && hrane.every(Boolean) ? (hrane as LetDne[]) : o.dny[den].lety;
    lety = [];
    for (const [a, z] of u?.l ?? []) if (ZEME[a] && lety.length < 5) lety.push(zahraj(a, !!z));
    return !!v && lety.length === 5;
  }
  /** Tip se uloží hned při vzletu, ať ho nejde vzít zpátky odchodem ze hry. Po pátém letu se rovnou zapíše výsledek. */
  let novaUroven = 0;
  function uloz(hrane: Let[]) {
    const l = zapsane(hrane), p = dnes().map((x) => x.klic);
    if (hrane.length < 5) { pis(K_ROZEHRANA, { den: klicDne(), l, p }); return; }
    if (vysledekLetenek(klicDne())) return;
    const b = hrane.reduce((s, x) => s + x.body, 0), z = Math.round(b / DO_SKORE), ok = hrane.filter((x) => x.ok), pred = uroven(nactiProfil().skore).cislo;
    zapis({ hra: 'letenky', skore: z, her: 1, spravne: ok.length, odpovedi: 5, cisla: { hry: 1, body: b }, rekordy: { rekord: b }, objev: ok.map((x) => x.a3) });
    pis(K_DNY, { ...vysledkyLetenek(), [klicDne()]: { b, z, l, p } }); pis(K_ROZEHRANA, null);
    const ted = uroven(nactiProfil().skore).cislo;
    novaUroven = ted > pred ? ted : 0;
    oznamZmenu(); // přihlášenému hráči se výsledek uloží i k účtu
  }

  /* ---------- letadlo ---------- */
  // poloha letadla v pixelech glóbu; při změně režimu se plynule přesune
  const poza = { x: 0, y: 0, s: 1, u: 0, smer: 1 };
  let smerCil = 1, prechod = 0, prechodT = 0, stara = { x: 0, y: 0, s: 1, u: 0 };
  let vLetu: { p: [number, number, number]; u: number } | null = null, predchozi: { x: number; y: number } | null = null, uhelLetu = 0;
  const presun = () => { stara = { ...poza }; prechod = klidne() ? 0 : 1; prechodT = performance.now(); g.pozadej(); };
  function umistiLetadlo() {
    const { R, cx, cy } = g.rozmery(), zaklad = R * 0.78; // šířka letadla při měřítku 1
    let x = cx, y = cy, s = 1, u = 0, videt = 1;
    if (!['start', 'vyber', 'let'].includes(faze)) videt = 0;
    else if (vLetu) {
      const b = g.bod(vLetu.p);
      x = b.x; y = b.y - R * 0.09;
      s = 0.42 + 0.58 * Math.sin(Math.PI * Math.min(1, vLetu.u * 1.02)) ** 0.7;
      if (predchozi) {
        const dx = b.x - predchozi.x, dy = b.y - predchozi.y;
        if (Math.hypot(dx, dy) > 0.4) {
          if (Math.abs(dx) > 0.25 * Math.abs(dy)) smerCil = dx < 0 ? -1 : 1;
          const cil = Math.max(-0.42, Math.min(0.42, smerCil > 0 ? Math.atan2(dy, Math.abs(dx)) : -Math.atan2(dy, Math.abs(dx))));
          uhelLetu += (cil - uhelLetu) * 0.12;
        }
      }
      predchozi = { x: b.x, y: b.y }; u = uhelLetu;
    } else if (faze === 'vyber') {
      const b = g.bod(hlavniMesto(kde()));
      s = 0.4; x = b.x; y = b.y - 9 * Math.max(0.85, Math.min(1.35, R / 190)) - s * zaklad * 0.392; // koly na značce
      videt = b.z < 0.03 || g.pohled.k > 1.6 || y - s * zaklad * 0.4 < -6 ? 0 : 1; // při přiblížení by letadlo zakrývalo malé státy
    }
    if (prechod > 0) {
      const t = Math.min(1, (performance.now() - prechodT) / 620); prechod = t >= 1 ? 0 : 1 - t;
      const e = t * t * (3 - 2 * t);
      x = stara.x + (x - stara.x) * e; y = stara.y + (y - stara.y) * e; s = stara.s + (s - stara.s) * e; u = stara.u + (u - stara.u) * e;
      if (prechod) requestAnimationFrame(() => g.pozadej());
    }
    poza.smer += (smerCil - poza.smer) * (vLetu ? 0.2 : 1);
    Object.assign(poza, { x, y, s, u });
    const sm = Math.abs(poza.smer) < 0.12 ? 0.12 * Math.sign(poza.smer || 1) : poza.smer;
    el.letadlo.style.width = `${zaklad}px`;
    el.letadlo.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${u.toFixed(3)}rad) scale(${(s * sm).toFixed(3)}, ${s.toFixed(3)})`;
    el.letadlo.style.opacity = String(videt);
  }

  /* ---------- glóbus a obloha ---------- */
  let pripraveno = false;
  const g = kreslenyGlobus($('platno') as unknown as HTMLCanvasElement, {
    vlajka: o.vlajka,
    naTuk: (a3) => { if (faze === 'vyber') vyber(a3); },
    naPriblizeni: () => zprava('Teď ťukni přesně'),
    naDotek: () => { if (!vysledek()) return false; preskoc(); return true; },
    poKresleni: () => { if (!pripraveno) return; umistiLetadlo(); el.cely.hidden = !(g.pohled.k > 1.25 && faze === 'vyber'); },
  });
  const obloha = nebe(el.nebe);
  const ukazOblohu = (b: number, ms = 0) => obloha.ukaz({ lety, vlajka: o.vlajka, letadlo: o.letadlo }, b, ms);

  let zpravaId = 0;
  function zprava(s: string) {
    clearTimeout(zpravaId);
    el.zprava.textContent = s; el.zprava.hidden = false;
    zpravaId = window.setTimeout(() => (el.zprava.hidden = true), 2400);
  }

  /* ---------- výběr země ---------- */
  const polozky = Object.entries(ZEME).map(([kod, z]) => ({ kod, nazev: z[1], vlajka: o.vlajka(z[0]) })).sort((a, b) => a.nazev.localeCompare(b.nazev, 'cs'));
  naseptavac(el.vstup, $('naseptavac'), polozky, (p) => { el.vstup.blur(); vyber(p.kod, true); }, { max: 5 });

  function vyber(a3: string | null, natoc = false) {
    if (a3 && a3 === kde()) { zprava('Tady právě jsi'); a3 = null; }
    else if (a3 && pouziteZeme(lety).includes(a3)) { zprava('Tady už letadlo přistálo'); a3 = null; }
    vybrana = a3;
    if (!a3) { el.vstup.value = ''; zlata = false; }
    g.obarvi(pouziteZeme(lety), a3);
    g.naplanuj(a3 ? kde() : null, a3);
    if (a3) smerCil = smerK(a3);
    if (a3 && natoc) g.natocNa([[a3, kde()]], 800, 2);
    ovladani();
  }
  const smerK = (a3: string) => { const d = ((ZEME[a3][4] - ZEME[kde()][4] + 540) % 360) - 180; return d < 0 ? -1 : 1; };

  /* ---------- kousky obrazovky ---------- */
  function nastav(f: Faze) { faze = f; root.dataset.faze = f; }
  const vlajka = (a3: string) => `<img class="lt-vlajka" src="${o.vlajka(ZEME[a3][0])}" alt="" width="34" height="26">`;
  const cislo = (t: string) => `<span class="lt-cislo" data-t="${t}">${t}</span>`;
  // Horní dva řádky: při hře podmínka a cíl, po tipu země a body, u oblohy součet a výška
  function hlava(a: string, b: string, trida = '') { el.nadpis.innerHTML = a; el.cil.innerHTML = b; el.cil.className = `lt-cil ${trida}`; el.veta.innerHTML = ''; }

  function lista() {
    const n = lety.length;
    el.listky.innerHTML = Array.from({ length: 5 }, (_, i) => {
      const l = lety[i], ted = i === n && (faze === 'vyber' || faze === 'let');
      const popis = l ? `${i + 1}. let: ${nazev(l.a3)}, ${bodu(l.body)}` : ted ? `${i + 1}. let, právě hraješ` : `${i + 1}. let čeká`;
      const vnitrek = l ? `${vlajka(l.a3)}<b>${l.body}</b>` : ted ? LETADELKO : `<b>${i + 1}</b>`;
      return `<li>${l ? `<button type="button" class="lt-listek ${l.ok ? 'ok' : 'ne'}" data-let="${i}" aria-label="${esc(popis)}. Ukázat všechny správné země">` : `<span class="lt-listek ${ted ? 'ted' : ''}" role="img" aria-label="${popis}">`}${LISTEK}<span>${vnitrek}</span>${l ? '</button>' : '</span>'}</li>`;
    }).join('');
  }
  function ovladani() {
    const h = el.hlavni, hraje = faze === 'vyber';
    el.hledani.hidden = !hraje || !!vybrana;
    el.rada.hidden = hraje ? !vybrana : faze !== 'start' && faze !== 'konec';
    el.jinou.hidden = !hraje;
    el.zlata.hidden = !hraje || lety.some((l) => l.zlata);
    el.zlata.setAttribute('aria-pressed', String(zlata));
    const dohrano = lety.length === 5;
    el.vedlejsi.hidden = faze !== 'konec' && !(faze === 'start' && dohrano && o.znovu); el.vedlejsi.textContent = faze === 'start' ? 'Hrát znovu' : o.dalsi.text;
    el.dny.hidden = faze !== 'start' || o.dny.length < 2; el.ja.hidden = faze !== 'start';
    el.moznosti.hidden = faze !== 'moznosti';
    h.classList.toggle('zlate', zlata && hraje);
    h.textContent = faze === 'start' ? (dohrano ? 'Dnešní výsledek' : lety.length ? `Pokračovat ${lety.length + 1}. letem` : 'Vzlétnout z Prahy') : faze === 'konec' ? 'Sdílet' : vybrana ? `Letím ${ZEME[vybrana][2]}`.replace(/(do|na) /, '$1\u00a0') : '';
  }
  // Pruhy: jedna země = jeden řádek, délka pruhu = body
  const radky = (r: Radek[]) => `<ol class="lt-radky">${r.map((x) => `<li class="${x.ja ? 'ja' : ''}">${vlajka(x.a3)}<span class="pruh"><i style="width:${Math.round(x.podil * 100)}%;background-color:${x.barva}"></i><b>${esc(nazev(x.a3))}</b>${x.nej ? HVEZDA : ''}</span><b class="vpravo">${x.vpravo}</b></li>`).join('')}</ol>`;
  const krat = (l: Let) => (l.zlata ? ZLATA : 1);
  const radekMoznosti = (l: Let, i: number, vpravo?: string): Radek => { const m = l.moznosti[i], ja = m.a3 === l.a3; return { a3: m.a3, podil: m.body / 100, barva: ja ? JA : zelena(m.q), vpravo: vpravo ?? String(m.body * krat(l)), ja, nej: i === 0 }; };
  const radekVedle = (l: Let, vpravo = '0'): Radek => ({ a3: l.a3, podil: 0, barva: JA, vpravo, ja: true });
  // Tři nejlepší možnosti a tip hráče, když mezi nimi není
  function nejlepsi(l: Let, kolik: number): Radek[] {
    const r = l.moznosti.slice(0, kolik).map((_, i) => radekMoznosti(l, i)), ja = l.moznosti.findIndex((m) => m.a3 === l.a3);
    if (ja >= kolik) r.push(radekMoznosti(l, ja)); else if (ja < 0) r.push(radekVedle(l));
    return r;
  }
  const znacky = () => { const z = [{ a3: PRAHA, text: 'P', start: true, popis: '' }, ...lety.map((l, i) => ({ a3: l.a3, text: String(i + 1), ok: l.ok, popis: '' })).filter((x) => x.ok)]; const p = z.at(-1)!; p.popis = p.a3 === PRAHA && z.length === 1 ? 'Praha' : nazev(p.a3); return z; };
  const trasy = () => g.trasy(lety.filter((l) => l.ok).map((l) => ({ od: l.od, kam: l.a3 })), znacky());

  /* ---------- průběh hry ---------- */
  // Čekání mezi kroky výsledku; preskoc() ho ukončí hned. beh pozná, že hráč mezitím odešel na začátek.
  let beh = 0, hotovoCekani: (() => void) | null = null;
  const preskoc = () => hotovoCekani?.();
  function cekej(ms: number) {
    el.dal.style.setProperty('--ms', `${ms}ms`); el.dal.classList.remove('bezi'); void el.dal.offsetWidth; el.dal.classList.add('bezi');
    return new Promise<void>((hotovo) => { const id = window.setTimeout(() => hotovoCekani?.(), ms); hotovoCekani = () => { clearTimeout(id); hotovoCekani = null; hotovo(); }; });
  }

  function start(novy = den) {
    beh++; preskoc(); g.prerus(); vLetu = null; root.classList.remove('lt--leti');
    den = novy; vybrana = null; zlata = false;
    const dohrano = nactiDen(), p = nactiProfil();
    nastav('start');
    hlava(cislo(NAZEV), '');
    el.veta.innerHTML = dohrano
      ? `Dnes máš ${bodu(soucet())}. Nová hra je za <b data-odpocet>${odpocet(doPulnoci())}</b>.`
      : 'Pět letů, pět úkolů. Čím lepší zemi vybereš, tím výš vyletíš. Měří se mezi hlavními městy.';
    el.dny.innerHTML = o.dny.length > 1 ? o.dny.map((d, i) => `<button type="button" data-den="${i}" aria-pressed="${i === den}">${esc(d.popis ?? '')}</button>`).join('') : '';
    const ser = serieLetenek(), zemi = (p.objev.letenky ?? []).length;
    el.ja.innerHTML = `${dlazdiceJa()}<div>${ser > 1 ? `<b>${ser} ${sklonuj(ser, 'den', 'dny', 'dní')}</b><span>v řadě</span>` : zemi ? `<b>${zemi} ${sklonuj(zemi, 'země', 'země', 'zemí')}</b><span>ve sbírce</span>` : `<b>Let č. ${o.cislo ?? den + 1}</b><span>nový každý den</span>`}</div>`;
    el.seznam.innerHTML = ''; el.uroven.innerHTML = '';
    lista(); ovladani(); ukazOblohu(soucet());
    g.zamkni(false); g.cil({}); g.prehled(null); g.skryjZemi(); g.obarvi([], null); g.naplanuj(null, null); g.trasy([], []);
    g.natoc(14, 24, 1, 700, () => { if (faze === 'start') g.otacej(true); });
    presun();
  }
  function kolo() {
    const l = dnes()[lety.length], m = kde(), cil = pripravCil(l, m, pouziteZeme(lety));
    vybrana = null; vLetu = null; zlata = false;
    nastav('vyber');
    hlava(spoj(esc(l.zadani.text)), `${cara(IKONA[cil.typ], 26, 2.8)}<span>${spoj(esc(textCile(cil)))}</span>`);
    el.vstup.value = ''; el.soucet.textContent = String(soucet());
    lista(); ovladani(); trasy(); nahoru(); g.prehled(null); g.skryjZemi(); g.obarvi(pouziteZeme(lety), null); g.naplanuj(null, null); g.zamkni(false); g.otacej(false);
    g.cil({ rovnik: cil.typ === 'rovnik', mesto: cil.misto });
    smerCil = 1; poza.smer = 1;
    g.natoc(ZEME[m][4], ZEME[m][5] * 0.62, 1, 800); presun();
    root.classList.remove('lt--nove'); void root.offsetWidth; root.classList.add('lt--nove');
  }
  async function vzlet() {
    if (!vybrana || faze !== 'vyber') return;
    const ja = ++beh, l = zahraj(vybrana, zlata), pred = soucet();
    uloz([...lety, l]);
    nastav('let'); ovladani(); lista(); g.zamkni(true); g.cil({}); g.obarvi(pouziteZeme(lety), vybrana);
    predchozi = null; uhelLetu = 0; presun();
    root.classList.add('lt--leti');
    await g.letej(l.od, l.a3, l.ok ? 1 : 0.2, (p, u) => { vLetu = { p, u }; });
    if (ja !== beh) return;
    root.classList.remove('lt--leti'); vLetu = null; vybrana = null;
    lety.push(l);

    // 1. přiblížená země a body
    const nej = l.moznosti[0], body = `${l.ok ? bodu(l.body) : 'Nesedí, 0\u00a0bodů'}`;
    el.ohlas.textContent = `${nazev(l.a3)}: ${body}. Nejlepší volba: ${nazev(nej.a3)}.`;
    nastav('zeme'); lista(); ovladani(); g.zamkni(false);
    hlava(esc(nazev(l.a3)), `${l.ok && l.a3 === nej.a3 ? HVEZDA : ''}<span>${body}</span>`, l.ok ? 'body' : 'vedle');
    g.trasy([], []); g.ukazZemi(l.a3, l.ok ? JA : '#D9473A');
    pocitej(pred, soucet());
    if (siroke()) { obloha.od(pred); ukazOblohu(pred); setTimeout(() => { if (ja === beh) ukazOblohu(soucet(), l.body ? 1600 : 0); }, 500); }
    await cekej(1700);
    if (ja !== beh) return;

    // 2. co šlo líp: glóbus obarvený podle bodů a pořadí nejlepších
    const r = nejlepsi(l, 3), barvy = new Map(l.moznosti.map((m) => [m.a3, zelena(m.q)]));
    barvy.set(l.a3, l.ok ? JA : '#D9473A');
    el.moznosti.innerHTML = radky(r);
    nastav('moznosti'); ovladani(); g.skryjZemi();
    g.cil({ rovnik: l.cil.typ === 'rovnik', mesto: l.cil.misto });
    g.prehled({ barvy, vlajky: r.map((x) => ({ a3: x.a3, ja: !!x.ja })), od: l.od, km: l.cil.typ === 'km' ? l.cil.km : undefined });
    g.natocNa([[nej.a3, l.a3, ...r.map((x) => x.a3)], [nej.a3, l.a3]], 900);
    await cekej(3800);
    if (ja !== beh) return;

    // 3. obloha: letadlo vystoupá o získané body
    if (!siroke()) {
      obloha.od(pred); nastav('nebe'); ovladani(); ukazOblohu(pred);
      hlava(bodu(soucet()), `<span>${pasmo(soucet())}</span>`, 'body');
      setTimeout(() => { if (ja === beh && faze === 'nebe') ukazOblohu(soucet(), l.body ? 1300 : 0); }, 350);
      await cekej(2500);
      if (ja !== beh) return;
    }
    if (lety.length < 5) kolo(); else konec();
  }
  function pocitej(od: number, na: number) {
    const t0 = performance.now(), n = lety.length, d = den;
    const krok = () => {
      if (lety.length !== n || den !== d) return;
      const u = klidne() ? 1 : Math.min(1, (performance.now() - t0) / 900), e = 1 - Math.pow(1 - u, 3);
      el.soucet.textContent = String(Math.round(od + (na - od) * e));
      if (u < 1) requestAnimationFrame(krok);
    };
    krok();
  }
  function konec() {
    const s = soucet(), v = vysledekLetenek(klicDne()), u = uroven(nactiProfil().skore), ser = serieLetenek();
    g.prehled(null); g.cil({}); nastav('konec');
    hlava(cislo(String(s)), `<span>${pasmo(s)}</span>`, 'body');
    el.veta.textContent = s < MAXIMUM ? `Na Měsíc ${MAXIMUM - s === 1 ? 'chyběl' : MAXIMUM - s < 5 ? 'chyběly' : 'chybělo'} ${bodu(MAXIMUM - s)}.` : 'Přistání na Měsíci!';
    // co výsledek přidal do společného skóre všech her
    el.uroven.innerHTML = `<img src="${obrazekMaskota(Math.min(MAX_UROVEN, u.cislo), 'portret')}" alt="" width="44" height="44"><span><b>+${v?.z ?? 0}</b> do všech her</span><b>${novaUroven ? 'Nová úroveň' : 'Úroveň'} ${u.cislo}</b><span class="pruh" role="img" aria-label="Do další úrovně chybí ${cisloCz(u.chybi)}"><i style="width:${(u.podil * 100).toFixed(1)}%"></i></span>`;
    // u každého letu tip hráče a pod ním to nejlepší, co šlo
    el.seznam.innerHTML = lety.map((l, i) => `<button type="button" data-let="${i}" aria-label="${i + 1}. let: ${esc(nazev(l.a3))}, ${bodu(l.body)}. Ukázat všechny správné země">${radky([l.ok ? radekMoznosti(l, l.moznosti.findIndex((m) => m.a3 === l.a3)) : radekVedle(l), ...(l.a3 === l.moznosti[0].a3 ? [] : [radekMoznosti(l, 0)])])}</button>`).join('')
      + `<p class="lt-pristi">Nová hra za <b data-odpocet>${odpocet(doPulnoci())}</b>${ser > 1 ? `, hraješ ${ser} ${sklonuj(ser, 'den', 'dny', 'dní')} v řadě` : ''}</p>${dalsiHry('letenky')}`;
    ovladani(); nahoru(); obloha.od(0); ukazOblohu(0); setTimeout(() => { if (faze === 'konec') ukazOblohu(s, 2000); }, 300);
    el.nadpis.focus({ preventScroll: true });
  }
  setInterval(() => root.querySelectorAll('[data-odpocet]').forEach((x) => (x.textContent = odpocet(doPulnoci()))), 1000);

  /* ---------- celá obrazovka: na telefonu rovnou při startu, na počítači tlačítkem ---------- */
  let cela = false, apiCela = false;
  let celaPref = cti<boolean>(K_CELA, matchMedia('(max-width: 760px), (pointer: coarse) and (max-height: 560px)').matches);
  function nastavCelou(on: boolean, api = true) {
    cela = on; o.obal.classList.toggle('cela', on); document.documentElement.classList.toggle('hry-cela', on);
    if (on && api) void zapniFullscreen();
    if (!on) void vypniFullscreen();
    el.cela.innerHTML = on ? ZMENSIT : ZVETSIT; el.cela.setAttribute('aria-pressed', String(on)); el.cela.setAttribute('aria-label', on ? 'Ukončit celou obrazovku' : 'Hra na celou obrazovku');
  }
  nastavCelou(false);
  const zmenaFs = () => { if (jeFullscreen()) apiCela = true; else if (apiCela) { apiCela = false; if (cela) nastavCelou(false, false); } };
  document.addEventListener('fullscreenchange', zmenaFs); document.addEventListener('webkitfullscreenchange', zmenaFs);
  /** Začátek obrazovky: v celé obrazovce nahoru, jinak těsně pod hlavičku webu */
  function nahoru() {
    if (cela) { o.obal.scrollTop = 0; return; }
    const h = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hlavicka-vyska')) || 0;
    window.scrollTo?.({ top: Math.max(0, scrollY + root.getBoundingClientRect().top - h) });
  }

  /* ---------- krok zpět: šipka, Escape i gesto nebo tlačítko zpět v telefonu ---------- */
  // Vždy o jeden krok: okno se zavře, vybraná země se zruší, jinak zpátky na začátek hry. Odeslaný tip už vzít nejde.
  /** Vrací true, když hráč po kroku zpět zůstává ve hře */
  function zpet() {
    if (el.okno.open) { el.okno.close(); return faze !== 'start'; }
    if (faze === 'start') return false;
    if (faze === 'vyber' && (vybrana || el.vstup.value)) { vyber(null); el.vstup.blur(); return true; }
    if (cela) nastavCelou(false);
    start(); nahoru();
    return false;
  }
  // Hra si při startu přidá krok do historie prohlížeče, takže gesto zpět vede na začátek hry, ne pryč z webu
  let vHistorii = false;
  const doHistorie = () => { if (vHistorii) return; try { history.pushState({ hra: 'letenky' }, ''); vHistorii = true; } catch { /* prohlížeč historii nepovolil */ } };
  const zHistorie = () => { if (!vHistorii) return; vHistorii = false; history.back(); };
  addEventListener('popstate', () => { if (!vHistorii) return; vHistorii = false; if (zpet()) doHistorie(); });

  /** Vstup do hry ze začátku: nový let, pokračování nebo dnešní výsledek */
  function vstup() {
    if (!lety.length) zaznam('hra-start', { hra: 'letem-svetem', rezim: 'denni-hra' });
    if (celaPref && !cela) nastavCelou(true);
    doHistorie();
    if (lety.length === 5) { el.soucet.textContent = String(soucet()); konec(); } else kolo();
  }

  /* ---------- okno: všechny správné země jednoho letu ---------- */
  const okno = (nadpis: string, telo: string) => {
    el.okno.innerHTML = `<button type="button" class="lt-zavrit" data-zavri aria-label="Zavřít">${KRIZEK}</button><h2 id="lt-okno-nadpis">${nadpis}</h2>${telo}`;
    if (!el.okno.open) el.okno.showModal();
    el.okno.scrollTop = 0;
  };
  function otevri(i: number) {
    const z = dnes()[i].zadani, l = lety[i], m = (a3: string) => mira(l.cil, l.od, a3);
    okno(spoj(esc(z.text)), `<p class="lt-cil">${cara(IKONA[l.cil.typ], 26, 2.8)}<span>${spoj(esc(textCile(l.cil)))}</span></p>
      ${radky([...(l.ok ? [] : [radekVedle(l, 'nesedí')]), ...l.moznosti.map((x, k) => radekMoznosti(l, k, m(x.a3)))])}
      <p class="lt-zdroj">Zdroj: ${esc(z.zdroj)}. Hlavní města: GeoNames.</p>`);
  }

  /* ---------- sdílení bez prozrazení odpovědí ---------- */
  function textSdileni() {
    const s = soucet();
    const znak = (l: Let) => { const q = l.body / krat(l); return (q >= 85 ? '🟩' : q >= 55 ? '🟨' : q > 0 ? '🟧' : '⬜') + (l.zlata ? '⭐' : ''); };
    return `${NAZEV}${o.cislo ? ` #${o.cislo}` : ''} ✈️\n${lety.map(znak).join('')}\n${s} z ${MAXIMUM} bodů, ${pasmo(s).toLowerCase()}\n${o.adresa}`;
  }
  async function sdilej() {
    const t = textSdileni();
    if (matchMedia('(pointer: coarse)').matches && navigator.share) { try { await navigator.share({ text: t }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
    let ok = false;
    try { await navigator.clipboard.writeText(t); ok = true; } catch { /* prohlížeč schránku nepovolil */ }
    okno(ok ? 'Zkopírováno' : 'Zkopíruj si text', `<pre class="lt-sdilet">${esc(t)}</pre>`);
  }

  /* ---------- ovládání ---------- */
  el.hlavni.addEventListener('click', () => { if (faze === 'start') vstup(); else if (faze === 'vyber') void vzlet(); else if (faze === 'konec') void sdilej(); });
  el.dal.addEventListener('click', preskoc);
  el.nebe.addEventListener('click', () => { if (faze === 'nebe') preskoc(); });
  el.jinou.addEventListener('click', () => { vyber(null); el.vstup.focus(); });
  el.zlata.addEventListener('click', () => { zlata = !zlata; ovladani(); if (zlata) zprava('Body dvakrát, jen jednou za hru'); });
  el.vedlejsi.addEventListener('click', () => {
    if (faze === 'konec') { o.dalsi.akce(() => { if (cela) nastavCelou(false); zHistorie(); start((den + 1) % o.dny.length); nahoru(); }); return; }
    // Hrát znovu je jen v náhledu mimo web: výsledek se smaže a body se ze skóre zase odečtou
    const r = vysledkyLetenek(), v = r[klicDne()]; delete r[klicDne()]; pis(K_DNY, r);
    if (v) vrat({ hra: 'letenky', skore: v.z, her: 1, spravne: lety.filter((l) => l.ok).length, odpovedi: 5, cisla: { hry: 1, body: v.b }, _zeb: { den: '', body: v.z } });
    start();
  });
  $('zpet').addEventListener('click', () => { if (!zpet()) zHistorie(); });
  el.cela.addEventListener('click', () => { celaPref = !cela; pis(K_CELA, celaPref); nastavCelou(!cela); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || el.okno.open || faze === 'start') return; // okno se na Escape zavře samo
    if (e.target === el.vstup && !$('naseptavac').hidden) return; // první Escape zavře našeptávač
    e.preventDefault(); if (!zpet()) zHistorie();
  });
  el.cely.addEventListener('click', () => g.natoc(g.pohled.lon, g.pohled.lat * 0.7, 1, 500));
  el.dny.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-den]'); if (b) start(Number(b.dataset.den)); });
  root.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-let]'); if (b) otevri(Number(b.dataset.let)); });
  el.okno.addEventListener('click', (e) => { if (e.target === el.okno || (e.target as HTMLElement).closest('[data-zavri]')) el.okno.close(); });

  pripraveno = true;
  o.hranice().then((m) => setTimeout(() => g.podrobne(m), 300)).catch(() => { /* bez podrobných hranic se hraje dál */ });
  // V náhledu se otevře den, který je rozehraný. Dohraná dnešní hra zůstane na začátku s tlačítkem Dnešní výsledek.
  start(Math.max(0, o.dny.findIndex((d) => rozehraneLetenky(d.klic))));
  // Přihlášený hráč: když z účtu dorazí, že dnešní hra je odehraná jinde, začátek se překreslí
  addEventListener('dc-skore-nacteno', () => { if (faze === 'start') start(); });
  return { start, stav: () => ({ faze, den, lety, vybrana, zlata }), g };
}
