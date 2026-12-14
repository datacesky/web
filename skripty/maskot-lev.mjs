// Generátor 3D modelu lva Václava (sedící lev, maskot her na datacesky.cz).
// Tvar je poskládaný ze signed distance funkcí (elipsoidy a kužely se zaoblením, plynule spojené),
// převedený na síť (surface nets), zjednodušený (meshoptimizer) a uložený jako komprimované buffery
// do public/maskot/lev.bin. Web ho načte v src/lib/maskot.ts.
// Spuštění (nástroje jen dočasně, do package.json nepatří):
//   npm i --no-save isosurface meshoptimizer simplex-noise@4 && node skripty/maskot-lev.mjs
import fs from 'fs';
import isosurface from 'isosurface';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { createNoise3D } from 'simplex-noise';

const VYSTUP = process.argv[2] ?? 'public/maskot/lev.bin';

// --- pomocné SDF
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
function smin(a, b, k) { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }
const smax = (a, b, k) => -smin(-a, -b, k);
function ell(px, py, pz, cx, cy, cz, rx, ry, rz) {
  const x = (px - cx) / rx, y = (py - cy) / ry, z = (pz - cz) / rz;
  const k0 = Math.sqrt(x * x + y * y + z * z);
  const k1 = Math.sqrt((x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2);
  return k1 === 0 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
}
// elipsoid natočený kolem osy x (úhel a)
function ellX(px, py, pz, cx, cy, cz, rx, ry, rz, a) {
  const y = py - cy, z = pz - cz, c = Math.cos(a), s = Math.sin(a);
  return ell(px, cy + c * y + s * z, cz - s * y + c * z, cx, cy, cz, rx, ry, rz);
}
// kužel se zaoblenými konci (iq): od bodu A s poloměrem r1 k bodu B s poloměrem r2
function kuzel(px, py, pz, ax, ay, az, bx, by, bz, r1, r2) {
  const bax = bx - ax, bay = by - ay, baz = bz - az;
  const l2 = bax * bax + bay * bay + baz * baz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const pax = px - ax, pay = py - ay, paz = pz - az;
  const y = pax * bax + pay * bay + paz * baz, z = y - l2;
  const qx = pax * l2 - bax * y, qy = pay * l2 - bay * y, qz = paz * l2 - baz * y;
  const x2 = qx * qx + qy * qy + qz * qz, y2 = y * y * l2, z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}

// --- šum (stejný při každém spuštění)
let s0 = 12345;
const nahoda = () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647);
const sum = createNoise3D(nahoda);

// ================= TVARY =================
// Souřadnice: y nahoru, lev se dívá do +z, sedí na zemi y = 0. Výška asi 2.
// Kotvy (oči, uši, kloub čelisti, krk, koruna) se ukládají do hlavičky, web podle nich skládá pohyblivé části.

function telo(x, y, z) {
  const ax = Math.abs(x);
  let d = ell(x, y, z, 0, 0.44, -0.33, 0.3, 0.34, 0.34); // pánev a zadek
  d = smin(d, kuzel(x, y, z, 0, 0.5, -0.27, 0, 1.1, 0.04, 0.3, 0.27), 0.14); // trup od beder k plecím
  d = smin(d, ell(x, y, z, 0, 0.98, 0.15, 0.25, 0.34, 0.26), 0.12); // hluboký hrudník
  d = smin(d, ell(ax, y, z, 0.14, 1.12, -0.02, 0.1, 0.1, 0.16), 0.08); // lopatky
  d = smin(d, ellX(ax, y, z, 0.24, 0.34, -0.18, 0.15, 0.27, 0.36, -0.3), 0.1); // stehna sedících zadních nohou
  d = smin(d, kuzel(ax, y, z, 0.27, 0.3, 0.02, 0.27, 0.1, -0.22, 0.1, 0.07), 0.06); // bérec k patě
  d = smin(d, kuzel(ax, y, z, 0.27, 0.07, -0.2, 0.28, 0.05, 0.12, 0.065, 0.07), 0.05); // zadní nárt
  d = smin(d, ell(ax, y, z, 0.28, 0.055, 0.16, 0.095, 0.055, 0.1), 0.05); // zadní tlapy
  d = smin(d, ell(ax, y, z, 0.17, 0.98, 0.1, 0.13, 0.24, 0.17), 0.1); // plece
  d = smin(d, kuzel(ax, y, z, 0.17, 0.95, 0.15, 0.18, 0.55, 0.24, 0.105, 0.088), 0.07); // přední nohy, předloktí
  d = smin(d, ell(ax, y, z, 0.175, 0.72, 0.13, 0.07, 0.09, 0.07), 0.06); // loket vzadu
  d = smin(d, kuzel(ax, y, z, 0.18, 0.55, 0.24, 0.18, 0.13, 0.3, 0.086, 0.072), 0.05);
  d = smin(d, ell(ax, y, z, 0.18, 0.062, 0.37, 0.1, 0.062, 0.14), 0.06); // přední tlapy
  for (const k of [-1, 0, 1]) d = smin(d, ell(ax, y, z, 0.18 + k * 0.048, 0.045, 0.48, 0.034, 0.038, 0.045), 0.025); // prsty
  d = smin(d, kuzel(x, y, z, 0, 1.06, 0.03, 0, 1.45, 0.2, 0.24, 0.18), 0.1); // krk
  return Math.max(d, -y); // rovně na zemi
}

// Hlava se modeluje v základní velikosti a zvětšuje kolem bodu HC (lev má hlavu velkou)
const HS = 1.12, HC = [0, 1.62, 0.3];
const hp = (x, y, z) => [(x - HC[0]) / HS + HC[0], (y - HC[1]) / HS + HC[1], (z - HC[2]) / HS + HC[2]];
const hpInv = (p) => [(p[0] - HC[0]) * HS + HC[0], (p[1] - HC[1]) * HS + HC[1], (p[2] - HC[2]) * HS + HC[2]];
const OKO = [0.095, 1.716, 0.486], OKO_R = [0.047, 0.022, 0.028];
const NOS = [0, 1.628, 0.628], NOS_R = [0.07, 0.034, 0.027];
const POLSTAR = [0.06, 1.558, 0.566], POLSTAR_R = [0.074, 0.062, 0.066];
function hlava0(x, y, z) {
  const ax = Math.abs(x);
  let d = ell(x, y, z, 0, 1.7, 0.25, 0.205, 0.185, 0.23); // lebka, dlouhá
  d = smin(d, ell(ax, y, z, 0.118, 1.615, 0.35, 0.115, 0.112, 0.14), 0.08); // líce
  d = smin(d, kuzel(x, y, z, 0, 1.74, 0.4, 0, 1.645, 0.565, 0.08, 0.066), 0.06); // široký plochý hřbet nosu
  d = smin(d, ell(x, y, z, 0, 1.578, 0.51, 0.125, 0.098, 0.13), 0.06); // čumák
  d = smin(d, ell(ax, y, z, ...POLSTAR, ...POLSTAR_R), 0.03); // polštářky vousů
  d = smin(d, ell(x, y, z, ...NOS, ...NOS_R), 0.025); // čenich
  d = smin(d, ell(x, y, z, 0, 1.762, 0.41, 0.168, 0.05, 0.085), 0.05); // nadočnicové oblouky
  d = smax(d, -ell(ax, y, z, OKO[0], OKO[1], OKO[2] + 0.008, ...OKO_R), 0.014); // důlky pro oči
  return d;
}
const hlava = (x, y, z) => hlava0(...hp(x, y, z)) * HS;
function celist0(x, y, z) {
  let d = ell(x, y, z, 0, 1.5, 0.44, 0.084, 0.038, 0.105);
  d = smin(d, ell(x, y, z, 0, 1.496, 0.5, 0.05, 0.032, 0.045), 0.035);
  return d;
}
const celist = (x, y, z) => celist0(...hp(x, y, z)) * HS;
function ucho(x, y, z) {
  let d = ell(x, y, z, 0, 0, 0, 0.068, 0.066, 0.028);
  d = smax(d, -ell(x, y, z, 0, -0.008, 0.03, 0.046, 0.044, 0.03), 0.012);
  return d;
}
const M = [0, 1.58, 0.14]; // střed hřívy
const UCHO = hpInv([0.165, 1.86, 0.215]); // kořen ucha (už ve zvětšené hlavě)
function hriva(x, y, z) {
  let d = ell(x, y, z, 0, 1.63, 0.05, 0.42, 0.46, 0.34); // kolem hlavy a za ní
  d = smin(d, ell(x, y, z, 0, 1.26, 0.2, 0.3, 0.4, 0.24), 0.18); // náprsenka
  d = smin(d, ell(x, y, z, 0, 1.38, -0.08, 0.36, 0.42, 0.3), 0.12); // šíje a plece
  d = smax(d, -ell(x, y, z, 0, 1.69, 0.5, 0.235, 0.275, 0.3), 0.07); // otvor pro obličej, čelo a uši zůstanou volné
  d = smax(d, -ell(Math.abs(x), y, z, UCHO[0], UCHO[1] + 0.01, UCHO[2] + 0.09, 0.1, 0.11, 0.15), 0.04); // uši vykukují z hřívy
  // prameny: hřebeny ve směru od obličeje ven (úhel kolem osy pohledu), podél pramene se tvar mění jen pomalu
  const cx = x - M[0], cy = y - M[1] - 0.06, cz = z - M[2];
  const a = Math.atan2(cy, cx), r = Math.hypot(cx, cy), ca = Math.cos(a), sa = Math.sin(a);
  const pramen = (f, g, o) => sum(ca * f + o, sa * f, r * g + cz * g * 0.7);
  const hreben = (f, g, o) => { const v = 1 - Math.abs(pramen(f, g, o)); return v * v; };
  const vpredu = pramen(3.2, 1.1, 0) * 0.5 + hreben(7, 1.6, 11) * 0.28 + pramen(13, 2, 23) * 0.06;
  // vzadu na šíji visí prameny dolů (jinak by se kresba sbíhala do víru)
  const vzadu = sum(x * 7, z * 7, y * 1.4) * 0.5 + (1 - Math.abs(sum(x * 14 + 5, z * 14, y * 2))) ** 2 * 0.28;
  const n = mix(vzadu, vpredu, clamp((cz + 0.12) / 0.22, 0, 1));
  const tah = clamp((r - 0.18) / 0.25, 0, 1); // u obličeje kratší srst, dál delší prameny
  return d - (0.03 + 0.07 * tah) * (n - 0.2) - 0.015 * tah;
}

// Ocas: Catmull-Rom křivka kolem boku k předním tlapám, na konci rozdvojený se dvěma střapci (jako ve znaku)
const OCAS = [[0.04, 0.38, -0.66], [0.3, 0.07, -0.8], [0.6, 0.055, -0.48], [0.62, 0.055, -0.05], [0.48, 0.06, 0.3]];
function catmull(body, t) {
  const n = body.length - 1, f = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i;
  const p0 = body[Math.max(0, i - 1)], p1 = body[i], p2 = body[i + 1], p3 = body[Math.min(n, i + 2)];
  return [0, 1, 2].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u * u * u));
}
const OCAS_KLOUB = 0.66; // od tohoto místa se špička ocasu hýbe zvlášť
const vzorky = (od, do_, n) => Array.from({ length: n + 1 }, (_, i) => catmull(OCAS, od + ((do_ - od) * i) / n));
const OCAS_BODY = vzorky(0, OCAS_KLOUB + 0.02, 22);
const SPICKA_BODY = vzorky(OCAS_KLOUB - 0.02, 1, 12);
const KONEC = catmull(OCAS, 1), PRED = catmull(OCAS, 0.94);
const SMER = (() => { const d = KONEC.map((v, k) => v - PRED[k]); const l = Math.hypot(...d); return d.map((v) => v / l); })();
const VETVE = [[-0.09, 0.02, 0.07], [0.08, 0.025, 0.1]].map((o) => KONEC.map((v, k) => v + o[k] + SMER[k] * 0.05));
const STRAPCE = VETVE.map((c) => { const d = c.map((v, k) => v - KONEC[k]); const l = Math.hypot(...d); const u = d.map((v) => v / l); return { c: c.map((v, k) => v + u[k] * 0.06), u }; });
const polomerOcasu = (t) => mix(0.042, 0.03, t);
function retez(x, y, z, body, r0, r1) {
  let d = 1e9;
  for (let i = 0; i < body.length - 1; i++) {
    const a = body[i], b = body[i + 1];
    d = Math.min(d, kuzel(x, y, z, ...a, ...b, mix(r0, r1, i / (body.length - 1)), mix(r0, r1, (i + 1) / (body.length - 1))));
  }
  return d;
}
function ocas(x, y, z) { return Math.max(retez(x, y, z, OCAS_BODY, polomerOcasu(0), polomerOcasu(OCAS_KLOUB)), -y + 0.012); }
function strapec(x, y, z, { c, u }) {
  // protáhlý chomáč chlupů podél směru u, s hřebeny kolem osy
  const px = x - c[0], py = y - c[1], pz = z - c[2];
  const podel = px * u[0] + py * u[1] + pz * u[2];
  const qx = px - u[0] * podel, qy = py - u[1] * podel, qz = pz - u[2] * podel;
  const r = Math.hypot(qx, qy, qz);
  const a = Math.atan2(qy, qx * u[2] - qz * u[0]);
  const zuzeni = clamp(1 - Math.max(0, podel) / 0.095, 0, 1);
  const tvar = Math.hypot(r / (0.066 * (0.3 + 0.7 * Math.sqrt(zuzeni)) + 1e-4), podel / (podel > 0 ? 0.13 : 0.06)) - 1;
  const n = sum(Math.cos(a) * 2, Math.sin(a) * 2, podel * 5);
  return tvar * 0.06 - 0.005 * n;
}
function spicka(x, y, z) {
  let d = retez(x, y, z, SPICKA_BODY, polomerOcasu(OCAS_KLOUB - 0.02), polomerOcasu(1));
  VETVE.forEach((v, i) => {
    d = smin(d, kuzel(x, y, z, ...PRED, ...v, polomerOcasu(1), 0.028), 0.02);
    d = smin(d, strapec(x, y, z, STRAPCE[i]), 0.025);
  });
  return Math.max(d, -y + 0.012);
}

// ================= BARVY =================
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mixC = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const SRST = hex(0xad8556), SRST_TMAVA = hex(0x86643f), KREM = hex(0xece2cf), BRICHO = hex(0xd2bd98), CENICH = hex(0x8d574b), TMAVA = hex(0x2c1a12);
// jemné žíhání srsti: pomalé skvrny a svislé tahy
const zihani = (c, x, y, z, sila = 1) => { const k = 1 + sila * (sum(x * 5, y * 5, z * 5) * 0.05 + sum(x * 60, y * 9, z * 60) * 0.035); return c.map((v) => v * k); };
const vaha = (d, sirka) => clamp(1 - d / sirka, 0, 1);

function barvaTela(x, y, z, ny) {
  const ax = Math.abs(x);
  let c = SRST;
  c = mixC(c, SRST_TMAVA, clamp(ny, 0, 1) * clamp((-z + 0.15) / 0.5, 0, 1) * 0.7); // tmavší hřbet
  c = mixC(c, BRICHO, vaha(ell(x, y, z, 0, 0.85, 0.3, 0.2, 0.36, 0.14), 0.12)); // světlejší hruď a břicho
  c = mixC(c, BRICHO, vaha(ell(ax, y, z, 0.18, 0.06, 0.42, 0.12, 0.08, 0.18), 0.05) * 0.8); // tlapy
  c = mixC(c, BRICHO, vaha(ell(ax, y, z, 0.28, 0.06, 0.12, 0.12, 0.07, 0.14), 0.05) * 0.7);
  c = mixC(c, SRST_TMAVA, vaha(ell(ax, y, z, 0.175, 0.72, 0.1, 0.06, 0.07, 0.05), 0.04) * 0.6); // loket
  return zihani(c, x, y, z);
}
function barvaHlavy0(x, y, z) {
  const ax = Math.abs(x);
  let c = SRST;
  c = mixC(c, SRST_TMAVA, clamp((y - 1.74) / 0.08, 0, 1) * clamp((0.36 - z) / 0.2, 0, 1) * 0.6); // tmavší temeno vzadu
  c = mixC(c, SRST_TMAVA, vaha(ell(x, y, z, 0, 1.69, 0.56, 0.045, 0.06, 0.05), 0.03) * 0.45); // hřbet nosu
  c = mixC(c, KREM, vaha(ell(ax, y, z, POLSTAR[0], POLSTAR[1] - 0.004, POLSTAR[2] + 0.01, POLSTAR_R[0], POLSTAR_R[1], POLSTAR_R[2]), 0.03)); // polštářky
  c = mixC(c, KREM, vaha(ell(x, y, z, 0, 1.533, 0.51, 0.1, 0.03, 0.1), 0.03)); // horní ret
  c = mixC(c, KREM, vaha(ell(ax, y, z, OKO[0] + 0.004, OKO[1] - 0.03, OKO[2] + 0.018, 0.048, 0.014, 0.04), 0.016) * 0.95); // světlé skvrny pod očima
  c = mixC(c, KREM, vaha(ell(ax, y, z, OKO[0] - 0.006, OKO[1] + 0.032, OKO[2], 0.04, 0.011, 0.04), 0.012) * 0.65); // nad očima
  c = zihani(c, x, y, z, 0.7);
  const nos = vaha(ell(x, y, z, ...NOS, ...NOS_R) - 0.006, 0.006); // povrch čenichu je kvůli plynulému spojení o kousek venku
  return [...mixC(c, CENICH, nos), 255 * (1 - nos)]; // čenich je hladký, bez chlupů (4. složka = síla srsti)
}
const barvaHlavy = (x, y, z) => barvaHlavy0(...hp(x, y, z));
function barvaCelisti(x, y, z) { const p = hp(x, y, z); return mixC(KREM, hex(0x6b4a3a), clamp((p[1] - 1.506) / 0.012, 0, 1) * 0.8); }
function barvaUcha(x, y, z, nz) { const okraj = clamp((Math.hypot(x / 0.068, y / 0.066) - 0.8) / 0.2, 0, 1); return nz < -0.2 ? mixC(hex(0x8a6440), hex(0x2a1810), okraj) : mixC(mixC(SRST, TMAVA, okraj * 0.6), hex(0xb79670), vaha(ell(x, y, z, 0, -0.008, 0.03, 0.046, 0.044, 0.03), 0.012)); }
const HRIVA_SVETLA = hex(0xc29a68), HRIVA_STRED = hex(0x8a5f38), HRIVA_TMAVA = hex(0x4c3122);
function barvaHrivy(x, y, z) {
  const cx = x - M[0], cy = y - M[1] - 0.06, cz = z - M[2];
  const r = Math.hypot(cx, cy);
  // čím dál od obličeje, tím tmavší (u krku a vzadu nejtmavší)
  const t = clamp((Math.hypot(x, (y - 1.66) * 0.9, z - 0.42) - 0.3) / 0.34, 0, 1.4);
  const a = Math.atan2(cy, cx);
  const p = sum(Math.cos(a) * 14, Math.sin(a) * 14, r * 3) * 0.12;
  const c = t < 0.55 ? mixC(HRIVA_SVETLA, HRIVA_STRED, clamp(t / 0.55 + p, 0, 1)) : mixC(HRIVA_STRED, HRIVA_TMAVA, clamp((t - 0.55) / 0.6 + p, 0, 1));
  return zihani(c, x, y, z, 0.8);
}
function barvaOcasu(x, y, z) {
  let c = zihani(mixC(SRST, BRICHO, clamp(0.5 - y * 6, 0, 0.4)), x, y, z);
  for (const { c: s } of STRAPCE) c = mixC(c, hex(0x452a18), clamp(1 - (Math.hypot(x - s[0], y - s[1], z - s[2]) - 0.05) / 0.045, 0, 1));
  return c;
}

// ================= SÍŤ =================
function sit(sdf, meze, krok) {
  const [[x0, y0, z0], [x1, y1, z1]] = meze;
  const dims = [Math.ceil((x1 - x0) / krok), Math.ceil((y1 - y0) / krok), Math.ceil((z1 - z0) / krok)];
  const t = Date.now();
  const { positions, cells } = isosurface.surfaceNets(dims, sdf, meze);
  console.log('  síť', dims.join('×'), positions.length, 'vrcholů', cells.length, 'trojúhelníků', Date.now() - t, 'ms');
  return { pos: new Float32Array(positions.flat()), idx: new Uint32Array(cells.flat()) };
}
const gradient = (sdf, x, y, z) => {
  const e = 0.002;
  const nx = sdf(x + e, y, z) - sdf(x - e, y, z), ny = sdf(x, y + e, z) - sdf(x, y - e, z), nz = sdf(x, y, z + e) - sdf(x, y, z - e);
  const l = Math.hypot(nx, ny, nz) || 1;
  return [nx / l, ny / l, nz / l];
};

async function dil(nazev, sdf, meze, krok, cil, barva) {
  console.log(nazev);
  let { pos, idx } = sit(sdf, meze, krok);
  // zjednodušení
  const [nove] = MeshoptSimplifier.simplify(idx, pos, 3, Math.min(idx.length, cil * 3), 0.002, ['LockBorder']);
  const [vrcholy, unikatni] = MeshoptSimplifier.compactMesh(nove);
  const n = unikatni;
  const p2 = new Float32Array(n * 3);
  // compactMesh přečísluje indexy na místě a vrátí mapu
  for (let i = 0; i < vrcholy.length; i++) { const v = vrcholy[i]; if (v !== 0xffffffff) { p2[v * 3] = pos[i * 3]; p2[v * 3 + 1] = pos[i * 3 + 1]; p2[v * 3 + 2] = pos[i * 3 + 2]; } }
  idx = nove; pos = p2;
  // normály z gradientu SDF, barvy podle oblastí
  const nor = new Int8Array(n * 4), col = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    const g = gradient(sdf, x, y, z);
    nor[i * 4] = Math.round(g[0] * 127); nor[i * 4 + 1] = Math.round(g[1] * 127); nor[i * 4 + 2] = Math.round(g[2] * 127); nor[i * 4 + 3] = 0;
    const c = barva(x, y, z, g[1], g[2]);
    col[i * 4] = clamp(Math.round(c[0]), 0, 255); col[i * 4 + 1] = clamp(Math.round(c[1]), 0, 255); col[i * 4 + 2] = clamp(Math.round(c[2]), 0, 255); col[i * 4 + 3] = clamp(Math.round(c[3] ?? 255), 0, 255);
  }
  // otočení trojúhelníků, aby mířily ven (podle normály vrcholu)
  let ven = 0;
  for (let t = 0; t < Math.min(idx.length, 3000); t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    const ux = pos[b * 3] - pos[a * 3], uy = pos[b * 3 + 1] - pos[a * 3 + 1], uz = pos[b * 3 + 2] - pos[a * 3 + 2];
    const vx = pos[c * 3] - pos[a * 3], vy = pos[c * 3 + 1] - pos[a * 3 + 1], vz = pos[c * 3 + 2] - pos[a * 3 + 2];
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
    ven += Math.sign(fx * nor[a * 4] + fy * nor[a * 4 + 1] + fz * nor[a * 4 + 2]);
  }
  if (ven < 0) for (let t = 0; t < idx.length; t += 3) { const k = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = k; }
  console.log('  ->', n, 'vrcholů', idx.length / 3, 'trojúhelníků');
  // komprese
  const [remap] = MeshoptEncoder.reorderMesh(idx, true, true);
  const re = (src, stride, T) => { const out = new T(n * stride); for (let i = 0; i < n; i++) { const j = remap[i]; if (j === undefined || j === 0xffffffff) continue; for (let k = 0; k < stride; k++) out[j * stride + k] = src[i * stride + k]; } return out; };
  const P = re(pos, 3, Float32Array), N = re(nor, 4, Int8Array), C = re(col, 4, Uint8Array);
  // pozice jako 16bitová celá čísla v rámci kvádru dílu (menší soubor, přesnost ~0,03 mm na 2 m vysokého lva)
  const min = [0, 1, 2].map((k) => Math.min(...P.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...P.filter((_, i) => i % 3 === k)));
  const Q = new Uint16Array(n * 4);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) Q[i * 4 + k] = Math.round(((P[i * 3 + k] - min[k]) / (max[k] - min[k] || 1)) * 65535);
  return {
    nazev, pocet: n, indexu: idx.length, kvadr: [...min, ...max.map((v, k) => v - min[k])],
    pos: MeshoptEncoder.encodeVertexBuffer(new Uint8Array(Q.buffer), n, 8),
    nor: MeshoptEncoder.encodeVertexBuffer(new Uint8Array(N.buffer), n, 4),
    col: MeshoptEncoder.encodeVertexBuffer(new Uint8Array(C.buffer), n, 4),
    idx: MeshoptEncoder.encodeIndexBuffer(new Uint8Array(idx.buffer), idx.length, 4),
  };
}

await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const dily = [
  await dil('telo', telo, [[-0.5, -0.02, -0.85], [0.5, 1.7, 0.62]], 0.012, 16000, (x, y, z, ny) => barvaTela(x, y, z, ny)),
  await dil('hlava', hlava, [[-0.32, 1.4, -0.04], [0.32, 1.97, 0.76]], 0.007, 10000, barvaHlavy),
  await dil('celist', celist, [[-0.14, 1.4, 0.3], [0.14, 1.56, 0.64]], 0.005, 1500, barvaCelisti),
  await dil('ucho', ucho, [[-0.1, -0.1, -0.06], [0.1, 0.1, 0.06]], 0.004, 600, (x, y, z, ny, nz) => barvaUcha(x, y, z, nz)),
  await dil('hriva', hriva, [[-0.62, 0.8, -0.42], [0.62, 2.22, 0.56]], 0.01, 22000, barvaHrivy),
  await dil('ocas', ocas, [[-0.06, -0.01, -0.9], [0.72, 0.46, 0.1]], 0.008, 2500, barvaOcasu),
  await dil('spicka', spicka, [[0.25, -0.01, -0.15], [0.75, 0.24, 0.62]], 0.0055, 4000, barvaOcasu),
];
// soubor: 4 bajty délka hlavičky, hlavička JSON, pak buffery za sebou
const kotvy = {
  hlava: hpInv([0, 1.6, 0.3]), hriva: M, krk: [0, 1.45, 0.2],
  oko: hpInv(OKO), meritkoHlavy: HS, celist: hpInv([0, 1.52, 0.38]), tlama: hpInv([0, 1.513, 0.48]),
  ucho: UCHO, koruna: [0, 1.9, 0.19], spicka: catmull(OCAS, OCAS_KLOUB),
  // ostré detaily obličeje (čenich, pysky, vousky, linky očí) kreslí web do textury promítnuté zepředu
  oblicej: { nos: hpInv(NOS), nosR: NOS_R.map((v) => v * HS), oko: hpInv(OKO), okoR: OKO_R.map((v) => v * HS), polstar: hpInv(POLSTAR), polstarR: POLSTAR_R.map((v) => v * HS), ret: hpInv([0, 1.525, 0.57])[1] },
};
const hlavicka = { v: 4, kotvy, dily: [] };
const buf = [];
let off = 0;
for (const d of dily) {
  const z = { nazev: d.nazev, pocet: d.pocet, indexu: d.indexu, kvadr: d.kvadr };
  for (const k of ['pos', 'nor', 'col', 'idx']) { z[k] = [off, d[k].length]; buf.push(d[k]); off += d[k].length; }
  hlavicka.dily.push(z);
}
const h = Buffer.from(JSON.stringify(hlavicka));
const delka = Buffer.alloc(4); delka.writeUInt32LE(h.length);
fs.writeFileSync(VYSTUP, Buffer.concat([delka, h, ...buf.map((b) => Buffer.from(b))]));
console.log('uloženo', VYSTUP, fs.statSync(VYSTUP).size, 'B');
