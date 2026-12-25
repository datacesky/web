// Zvuky a hudba všech her na jednom místě.
//
// Efekty se skládají přímo v prohlížeči (Web Audio), nic se nestahuje. Každá hra má svoje: dílky ze dřeva ve Spojkách,
// závěrka a špendlík v Kde a kdy?, vrtule a palubní gong v Letem světem, kostka a karty ve Vlajkách, razítko a hodiny v Pětiboji.
// Hudba jsou krátké smyčky public/hry/hudba/{hra}.mp3 (vyrábí je skripty/hudba_her.py), stáhnou se až při hraní a jen se zapnutou hudbou.
//
// Volby se pamatují pro všechny hry společně: „hry_ticho“ (efekty, dřív i „hra_vlajky_ticho“ u Vlajek světa) a „hry_hudba“.
// Tlačítko a okénko s vypínači kreslí src/lib/hra-spolecne.ts. Poslechnout si všechno jde v dílně /ladeni/zvuky/.
// Prohlížeč pustí zvuk až po prvním klepnutí, proto se AudioContext vytváří až tehdy.

const KLIC = 'hry_ticho', KLIC_HUDBA = 'hry_hudba';
const cti = (k: string): unknown => { try { const v = localStorage.getItem(k); return v == null ? null : JSON.parse(v); } catch { return null; } };
const pis = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* soukromý režim */ } };

let AC: AudioContext | null = null, vystup: AudioNode | null = null, zesHudby: GainNode | null = null;
let ticho = (cti(KLIC) ?? cti('hra_vlajky_ticho')) === true;
let hudbaZap = cti(KLIC_HUDBA) !== false; // výchozí stav: hudba hraje, vypíná se jedním přepínačem

export const jeTicho = () => ticho;
export const jeHudba = () => hudbaZap;
const oznam = () => document.dispatchEvent(new CustomEvent('hry-zvuk'));
export function nastavTicho(t: boolean) { ticho = t; pis(KLIC, t); oznam(); }

function kontext() {
  if (!AC) {
    // iPhone: zvuk hry se smíchá s hudbou, kterou si člověk pouští sám, a respektuje tichý režim
    try { const s = (navigator as any).audioSession; if (s) s.type = 'ambient'; } catch { /* starší prohlížeč */ }
    AC = new (window.AudioContext || (window as any).webkitAudioContext)();
    const k = AC.createDynamicsCompressor(); // víc zvuků naráz nepraská
    k.threshold.value = -12; k.ratio.value = 5; k.attack.value = 0.003; k.release.value = 0.18;
    k.connect(AC.destination); vystup = k;
    zesHudby = AC.createGain(); zesHudby.gain.value = 0; zesHudby.connect(k);
  }
  if (AC.state !== 'running') void AC.resume();
  return AC;
}

/* ---------- stavební kameny ---------- */
type P = { ac: BaseAudioContext; kam: AudioNode; t: number };

/** Tón: frekvence, začátek, délka, tvar vlny, hlasitost, případně klouzání na jinou frekvenci */
function ton({ ac, kam, t }: P, f: number, t0: number, d: number, typ: OscillatorType = 'sine', v = 0.14, f2?: number, nabeh = 0.008) {
  const o = ac.createOscillator(), g = ac.createGain(), z = t + t0;
  o.type = typ; o.frequency.setValueAtTime(f, z);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, z + d);
  g.gain.setValueAtTime(0, z); g.gain.linearRampToValueAtTime(v, z + nabeh); g.gain.exponentialRampToValueAtTime(0.0008, z + d);
  o.connect(g).connect(kam); o.start(z); o.stop(z + d + 0.05);
}
/** Úder do pevné věci: několik rychle doznívajících tónů. Podle poměrů zní jako dřevo, sklo, kov nebo plast. */
const LATKY = {
  drevo: [[1, 1, 0.055], [2.57, 0.5, 0.03], [4.9, 0.22, 0.016]],
  sklo: [[1, 1, 0.5], [2.76, 0.4, 0.28], [5.4, 0.2, 0.14]],
  kov: [[1, 1, 0.16], [1.83, 0.6, 0.11], [3.41, 0.4, 0.07], [5.13, 0.2, 0.04]],
  plast: [[1, 1, 0.028], [1.71, 0.7, 0.02], [3.2, 0.4, 0.012]],
} as const;
function uder(p: P, latka: keyof typeof LATKY, f: number, t0: number, v: number, delsi = 1) {
  for (const [k, s, d] of LATKY[latka]) ton(p, f * k, t0, d * delsi, 'sine', v * s, undefined, 0.0015);
}
/** Šum přes filtr, který může přejíždět mezi dvěma frekvencemi (papír, vítr, závěrka) */
function sum({ ac, kam, t }: P, t0: number, d: number, f: number, v = 0.2, o: { f2?: number; typ?: BiquadFilterType; q?: number; nabeh?: number } = {}) {
  const n = Math.max(1, Math.floor(ac.sampleRate * (d + 0.02))), buf = ac.createBuffer(1, n, ac.sampleRate), data = buf.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(), fi = ac.createBiquadFilter(), g = ac.createGain(), z = t + t0;
  s.buffer = buf; fi.type = o.typ ?? 'lowpass'; fi.Q.value = o.q ?? 0.8; fi.frequency.setValueAtTime(f, z);
  if (o.f2) fi.frequency.exponentialRampToValueAtTime(o.f2, z + d);
  g.gain.setValueAtTime(0, z); g.gain.linearRampToValueAtTime(v, z + (o.nabeh ?? 0.002)); g.gain.exponentialRampToValueAtTime(0.0008, z + d);
  s.connect(fi).connect(g).connect(kam); s.start(z); s.stop(z + d + 0.02);
}
/** Vrtulové letadlo: hluboký motor, který bublá podle otáček, a proud vzduchu */
function vrtule(p: P, d: number, v = 0.1) {
  const { ac, kam, t } = p, o = ac.createOscillator(), o2 = ac.createOscillator(), lfo = ac.createOscillator(), hl = ac.createGain(), trem = ac.createGain(), fi = ac.createBiquadFilter(), g = ac.createGain();
  o.type = 'sawtooth'; o2.type = 'triangle'; o.frequency.setValueAtTime(58, t); o.frequency.exponentialRampToValueAtTime(112, t + d * 0.55); o.frequency.exponentialRampToValueAtTime(92, t + d);
  o2.frequency.setValueAtTime(117, t); o2.frequency.exponentialRampToValueAtTime(226, t + d * 0.55); o2.frequency.exponentialRampToValueAtTime(186, t + d);
  lfo.frequency.setValueAtTime(11, t); lfo.frequency.exponentialRampToValueAtTime(26, t + d * 0.5); hl.gain.value = 0.35; trem.gain.value = 0.65; lfo.connect(hl).connect(trem.gain);
  fi.type = 'lowpass'; fi.frequency.setValueAtTime(320, t); fi.frequency.exponentialRampToValueAtTime(900, t + d * 0.5); fi.frequency.exponentialRampToValueAtTime(420, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.18); g.gain.setValueAtTime(v, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
  o.connect(fi); o2.connect(fi); fi.connect(trem).connect(g).connect(kam);
  for (const x of [o, o2, lfo]) { x.start(t); x.stop(t + d + 0.05); }
  sum(p, 0.1, d - 0.1, 380, v * 0.7, { f2: 1500, typ: 'bandpass', q: 0.7, nabeh: d * 0.4 });
}
const melodie = (p: P, tony: number[], krok: number, d: number, typ: OscillatorType, v: number, od = 0) => tony.forEach((f, i) => ton(p, f, od + i * krok, d, typ, v));
const nahoda = (a: number, b: number) => a + Math.random() * (b - a);
const PENTA = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];

/* ---------- zvuky ---------- */
// Druhý parametr n: u „ano“ série správných odpovědí, u „dilek“ kolikáté slovo, u „stoupani“ podíl bodů 0…1, u „hod“ počet kostek
const ZVUKY = {
  // společné
  klik: (p: P) => uder(p, 'drevo', 760, 0, 0.09),
  list: (p: P) => sum(p, 0, 0.1, 900, 0.3, { f2: 2600, typ: 'bandpass', q: 0.9, nabeh: 0.02 }),
  start: (p: P) => melodie(p, [392, 523, 784], 0.09, 0.2, 'triangle', 0.1),
  ano: (p: P, n: number) => { // s každou správnou v řadě o celý tón výš (nejvýš čtyřikrát)
    const k = 2 ** ((Math.max(0, Math.min(n - 1, 4)) * 2) / 12);
    ton(p, 659 * k, 0, 0.14, 'triangle', 0.13); ton(p, 988 * k, 0.1, 0.28, 'triangle', 0.12); ton(p, 1976 * k, 0.1, 0.18, 'sine', 0.03);
  },
  ne: (p: P) => { ton(p, 240, 0, 0.18, 'triangle', 0.15, 170); ton(p, 160, 0.13, 0.3, 'triangle', 0.13, 110); },
  skoro: (p: P) => { ton(p, 392, 0, 0.16, 'triangle', 0.12); ton(p, 370, 0.14, 0.3, 'triangle', 0.11); },
  mince: (p: P) => { ton(p, 988, 0, 0.07, 'square', 0.04); ton(p, 1319, 0.07, 0.22, 'square', 0.04); },
  razitko: (p: P) => { sum(p, 0, 0.12, 900, 0.34); ton(p, 110, 0, 0.16, 'sine', 0.22, 60); },
  konec: (p: P) => melodie(p, [523, 659, 784, 1047], 0.11, 0.32, 'triangle', 0.11),
  perfekt: (p: P) => { melodie(p, [523, 659, 784, 1047, 1319, 1568], 0.09, 0.34, 'triangle', 0.1); [2093, 2637, 3136].forEach((f, i) => uder(p, 'sklo', f, 0.6 + i * 0.07, 0.035)); },
  // Pětiboj: hodiny a vypršený čas
  tik: (p: P) => { uder(p, 'plast', 1500, 0, 0.12); uder(p, 'drevo', 620, 0, 0.04); },
  cas: (p: P) => { [0, 0.16].forEach((t) => ton(p, 300, t, 0.12, 'square', 0.045)); ton(p, 200, 0.32, 0.34, 'triangle', 0.13, 130); },
  // Spojky: dřevěné dílky, každý další vybraný o kousek výš
  dilek: (p: P, n: number) => { uder(p, 'drevo', 430 * 2 ** ((Math.max(1, Math.min(n, 4)) - 1) * 2 / 12), 0, 0.2, 1.3); sum(p, 0, 0.018, 3200, 0.05); },
  dilekZpet: (p: P) => uder(p, 'drevo', 340, 0, 0.16),
  otoceni: (p: P) => { uder(p, 'drevo', nahoda(500, 560), 0.12, 0.17); sum(p, 0, 0.12, 700, 0.045, { f2: 1900, typ: 'bandpass', nabeh: 0.05 }); },
  michat: (p: P) => { for (let i = 0; i < 9; i++) uder(p, 'drevo', nahoda(330, 700), i * 0.042 + nahoda(0, 0.02), nahoda(0.07, 0.15)); },
  skupina: (p: P, n: number) => { // čtyři struny akordu, s každou nalezenou skupinou výš
    const k = [1, 9 / 8, 5 / 4, 3 / 2][Math.max(0, Math.min(3, n - 1))];
    [392, 494, 587, 784].forEach((f, i) => { ton(p, f * k, i * 0.06, 0.5, 'triangle', 0.09); uder(p, 'sklo', f * k * 2, i * 0.06, 0.025); });
  },
  napoveda: (p: P) => { uder(p, 'sklo', 1568, 0, 0.09); uder(p, 'sklo', 2093, 0.09, 0.09); },
  // Kde a kdy?: starý fotoaparát, promítačka diapozitivů, špendlík do mapy, kolečko s roky
  zaverka: (p: P) => { sum(p, 0, 0.022, 4200, 0.3, { typ: 'highpass' }); uder(p, 'kov', 1500, 0, 0.09, 0.4); sum(p, 0.075, 0.035, 3000, 0.26, { typ: 'highpass' }); uder(p, 'kov', 1050, 0.077, 0.09, 0.5); },
  projektor: (p: P) => { uder(p, 'plast', 260, 0, 0.24, 2); sum(p, 0.01, 0.09, 1300, 0.12, { typ: 'bandpass' }); uder(p, 'plast', 420, 0.16, 0.22, 1.6); sum(p, 0.16, 0.05, 2400, 0.12, { typ: 'bandpass' }); },
  spendlik: (p: P) => { sum(p, 0, 0.05, 520, 0.3); uder(p, 'drevo', 210, 0, 0.24, 1.6); uder(p, 'kov', 2900, 0.004, 0.035, 0.6); },
  rok: (p: P, n: number) => { uder(p, 'plast', n % 10 === 0 ? 1250 : 2300, 0, n % 10 === 0 ? 0.12 : 0.05); if (n % 10 === 0) uder(p, 'drevo', 480, 0, 0.06); },
  // Letem světem: výběr země, vrtule, přistání s palubním gongem, stoupání po obloze, zlatá letenka
  zamereni: (p: P) => { ton(p, 880, 0, 0.12, 'sine', 0.09); ton(p, 1175, 0.07, 0.22, 'sine', 0.07); },
  vzlet: (p: P) => { sum(p, 0, 0.05, 2600, 0.1, { typ: 'bandpass' }); uder(p, 'plast', 900, 0, 0.12); vrtule(p, 2.1, 0.13); },
  pristani: (p: P) => { sum(p, 0, 0.09, 1500, 0.14, { f2: 700, typ: 'bandpass', q: 2.5 }); [[784, 0.1], [622, 0.42]].forEach(([f, t]) => { ton(p, f, t, 0.75, 'sine', 0.11); ton(p, f * 2, t, 0.4, 'sine', 0.025); }); },
  stoupani: (p: P, n: number) => { const k = Math.max(1, Math.round(Math.max(0, Math.min(1, n)) * PENTA.length)); melodie(p, PENTA.slice(0, k), 0.085, 0.26, 'triangle', 0.075); sum(p, 0, 0.25 + k * 0.09, 420, 0.07, { f2: 500 + k * 210, typ: 'bandpass', nabeh: 0.12 }); },
  zlata: (p: P) => [1319, 1661, 1976, 2637].forEach((f, i) => uder(p, 'sklo', f, i * 0.055, 0.06)),
  // Vlajky světa: kostka po stole a otočení karty
  hod: (p: P) => { let t = 0; for (let i = 0; i < 11; i++) { uder(p, 'plast', nahoda(520, 1050), t, 0.26 * (1 - i / 15), 1.5); uder(p, 'drevo', nahoda(170, 240), t, 0.12 * (1 - i / 14)); t += 0.05 + i * 0.012 + nahoda(0, 0.02); } },
  otoc: (p: P) => { sum(p, 0, 0.13, 800, 0.16, { f2: 3000, typ: 'bandpass', q: 0.8, nabeh: 0.05 }); uder(p, 'drevo', 300, 0.13, 0.12); },
} satisfies Record<string, (p: P, n: number) => void>;

export type Zvuk = keyof typeof ZVUKY;
export const SEZNAM_ZVUKU = Object.keys(ZVUKY) as Zvuk[];
/** Tyhle zvuky mají na chvíli přednost před hudbou */
const HLASITE = new Set<Zvuk>(['ano', 'ne', 'cas', 'konec', 'perfekt', 'skupina', 'pristani', 'stoupani', 'razitko', 'hod']);

/** Zahraje zvuk. Co znamená druhý parametr, je popsané u ZVUKY. */
export function zvuk(z: Zvuk, n = 1) {
  if (ticho) return;
  try {
    const ac = kontext();
    ZVUKY[z]({ ac, kam: vystup!, t: ac.currentTime + 0.005 }, n);
    if (HLASITE.has(z) && hraje) ztlum();
  } catch { /* bez zvuku se hraje dál */ }
}
/** Vykreslí zvuk mimo reproduktor (dílna a kontroly) */
export function vykresli(z: Zvuk, n = 1, delka = 2.6) {
  const ac = new OfflineAudioContext(1, 44100 * delka, 44100);
  ZVUKY[z]({ ac, kam: ac.destination, t: 0.01 }, n);
  return ac.startRendering();
}

let posledniRok = 0, casRoku = 0;
/** Cvakání kolečka s roky: při rychlém tažení jen tak často, aby znělo jako kolečko, a ne jako bzučení */
export function cvakniRok(r: number) {
  const ted = performance.now();
  if (r === posledniRok || ted - casRoku < 38) return;
  posledniRok = r; casRoku = ted; zvuk('rok', r);
}

/* ---------- hudba ---------- */
// Délka smyčky ve vteřinách (vypíše ji skripty/hudba_her.py). Soubor má na obou koncích přesah 0,25 s, takže na přesném začátku nezáleží.
export const HUDBA = { spojky: 51.89188, top5: 53.33333, kdeakdy: 60, letenky: 62.60868, vlajky: 56.47059 };
export type Skladba = keyof typeof HUDBA;
const HLASITOST = 0.42, PRESAH = 0.12;

let chci: Skladba | null = null, hraje: { id: Skladba; zdroj: AudioBufferSourceNode } | null = null, ceka = false;
const nahrane = new Map<Skladba, Promise<AudioBuffer>>();

function rampa(na: number, za: number, od = 0) {
  if (!AC || !zesHudby) return;
  const g = zesHudby.gain, t = AC.currentTime + od;
  g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(na, t + za);
}
function ztlum() { rampa(HLASITOST * 0.45, 0.06); rampa(HLASITOST, 0.9, 0.55); }
function zastav(za = 0.6) {
  if (!hraje) return;
  const { zdroj } = hraje; hraje = null;
  rampa(0, za); try { zdroj.stop(AC!.currentTime + za + 0.05); } catch { /* už stojí */ }
}
async function pust() {
  if (!hudbaZap || !chci || document.hidden) return;
  // Bez klepnutí prohlížeč zvuk nepustí (třeba když se rovnou otevře dnešní výsledek), počká se na první
  if ((navigator as any).userActivation && !(navigator as any).userActivation.hasBeenActive) {
    if (!ceka) { ceka = true; const jdi = () => { ceka = false; removeEventListener('pointerup', jdi); removeEventListener('keydown', jdi); void pust(); }; addEventListener('pointerup', jdi); addEventListener('keydown', jdi); }
    return;
  }
  const id = chci;
  if (hraje?.id === id) return;
  try {
    const ac = kontext();
    if (!nahrane.has(id)) nahrane.set(id, fetch(`/hry/hudba/${id}.mp3`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then((b) => ac.decodeAudioData(b)));
    const buf = await nahrane.get(id)!;
    if (chci !== id || !hudbaZap || (hraje as any)?.id === id) return;
    zastav(0.3);
    const s = ac.createBufferSource();
    s.buffer = buf; s.loop = true; s.loopStart = PRESAH; s.loopEnd = PRESAH + HUDBA[id];
    s.connect(zesHudby!); s.start(0, PRESAH);
    hraje = { id, zdroj: s }; rampa(HLASITOST, 2.2);
  } catch { nahrane.delete(id); /* hudba se nestáhla, hraje se bez ní */ }
}
/** Hudba hry: zavolat při vstupu do hry, s null při návratu na začátek. Vypnutá hudba se ani nestahuje. */
export function hudba(id: Skladba | null) {
  chci = id;
  if (id) void pust(); else zastav();
}
/** skladba = co pustit, když se hudba zapne mimo hraní (na začátku hry nebo u výsledku), ať je hned slyšet, co se zaplo */
export function nastavHudbu(z: boolean, skladba?: Skladba) {
  hudbaZap = z; pis(KLIC_HUDBA, z); oznam();
  if (z && !chci && skladba) chci = skladba;
  if (z) void pust(); else zastav(0.25);
}
// Na pozadí (jiná karta, zhasnutý telefon) je ticho, po návratu hudba pokračuje
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => {
  if (!AC) { if (!document.hidden && chci) void pust(); return; }
  if (document.hidden) void AC.suspend(); else { void AC.resume(); if (chci && !hraje) void pust(); }
});
