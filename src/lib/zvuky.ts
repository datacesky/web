// Zvuky her: krátké tóny skládané přímo v prohlížeči (Web Audio), žádné soubory ke stažení.
// Vypnutý zvuk se pamatuje pro všechny hry (localStorage „hry_ticho“, dřív jen „hra_vlajky_ticho“ u Vlajek světa).
// Prohlížeč pustí zvuk až po prvním klepnutí nebo kliknutí, proto se AudioContext vytváří až při prvním zvuku.

const KLIC = 'hry_ticho';
let AC: AudioContext | null = null;
let ticho = (() => {
  try {
    const v = localStorage.getItem(KLIC) ?? localStorage.getItem('hra_vlajky_ticho');
    return v ? JSON.parse(v) === true : false;
  } catch { return false; }
})();

export const jeTicho = () => ticho;
export function nastavTicho(t: boolean) {
  ticho = t;
  try { localStorage.setItem(KLIC, JSON.stringify(t)); } catch {}
}

function kontext() {
  AC = AC || new (window.AudioContext || (window as any).webkitAudioContext)();
  if (AC.state === 'suspended') AC.resume();
  return AC;
}

/** Jeden tón: frekvence, začátek a délka v sekundách, tvar vlny, hlasitost, případně klouzání na jinou frekvenci */
function ton(ac: AudioContext, f: number, t0: number, d: number, typ: OscillatorType = 'sine', v = 0.14, f2?: number) {
  const o = ac.createOscillator(), g = ac.createGain(), z = ac.currentTime + t0;
  o.type = typ;
  o.frequency.setValueAtTime(f, z);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, z + d);
  g.gain.setValueAtTime(0, z);
  g.gain.linearRampToValueAtTime(v, z + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0008, z + d);
  o.connect(g).connect(ac.destination);
  o.start(z); o.stop(z + d + 0.05);
}

/** Krátký šum přes filtr (dopad razítka, šustnutí) */
function sum(ac: AudioContext, t0: number, d: number, frekvence: number, v = 0.2) {
  const n = Math.floor(ac.sampleRate * d), buf = ac.createBuffer(1, n, ac.sampleRate), data = buf.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), z = ac.currentTime + t0;
  s.buffer = buf; f.type = 'lowpass'; f.frequency.value = frekvence; g.gain.value = v;
  s.connect(f).connect(g).connect(ac.destination);
  s.start(z);
}

export type Zvuk = 'klik' | 'start' | 'ano' | 'ne' | 'cas' | 'tik' | 'mince' | 'razitko' | 'konec' | 'perfekt' | 'list';

/** Zahraje zvuk. Druhý parametr u „ano“ je série správných odpovědí v řadě: s každou je melodie o kousek výš. */
export function zvuk(z: Zvuk, serie = 1) {
  if (ticho) return;
  try {
    const ac = kontext();
    if (z === 'klik') ton(ac, 520, 0, 0.05, 'triangle', 0.06);
    else if (z === 'list') { ton(ac, 380, 0, 0.06, 'triangle', 0.05, 560); }
    else if (z === 'start') { ton(ac, 392, 0, 0.12, 'triangle', 0.1); ton(ac, 523, 0.09, 0.12, 'triangle', 0.1); ton(ac, 784, 0.18, 0.22, 'triangle', 0.1); }
    else if (z === 'ano') {
      const k = Math.pow(2, Math.min(serie - 1, 4) / 12 * 2); // série: o celý tón výš za každou správnou v řadě (max. 4×)
      ton(ac, 659 * k, 0, 0.14, 'triangle', 0.13); ton(ac, 988 * k, 0.1, 0.28, 'triangle', 0.12); ton(ac, 1976 * k, 0.1, 0.18, 'sine', 0.03);
    }
    else if (z === 'ne') { ton(ac, 240, 0, 0.18, 'triangle', 0.16, 170); ton(ac, 160, 0.13, 0.3, 'triangle', 0.14, 110); }
    else if (z === 'cas') { ton(ac, 300, 0, 0.12, 'square', 0.05); ton(ac, 300, 0.16, 0.12, 'square', 0.05); ton(ac, 200, 0.32, 0.32, 'triangle', 0.13, 130); }
    else if (z === 'tik') ton(ac, 1050, 0, 0.035, 'square', 0.035);
    else if (z === 'mince') { ton(ac, 988, 0, 0.07, 'square', 0.045); ton(ac, 1319, 0.07, 0.22, 'square', 0.045); }
    else if (z === 'razitko') { sum(ac, 0, 0.12, 900, 0.35); ton(ac, 110, 0, 0.16, 'sine', 0.22, 60); }
    else if (z === 'konec') [523, 659, 784, 1047].forEach((f, i) => ton(ac, f, i * 0.11, 0.32, 'triangle', 0.11));
    else if (z === 'perfekt') {
      [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => ton(ac, f, i * 0.09, 0.34, 'triangle', 0.1));
      [2093, 2637, 3136].forEach((f, i) => ton(ac, f, 0.6 + i * 0.07, 0.25, 'sine', 0.035));
    }
  } catch {}
}
