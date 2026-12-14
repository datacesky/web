// Zabalí síť lva Václava pro web: přečte surové díly ze skripty/maskot_znak.py, zjednoduší je (meshoptimizer),
// zkomprimuje a uloží do public/maskot/lev.bin. Web ho načte v src/lib/maskot.ts.
// Spuštění (nástroje jen dočasně, do package.json nepatří):
//   python3 skripty/maskot_znak.py --3d /tmp/lev_dily.bin
//   npm i --no-save meshoptimizer && node skripty/maskot-lev.mjs /tmp/lev_dily.bin public/maskot/lev.bin
import fs from 'fs';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const [VSTUP, VYSTUP = 'public/maskot/lev.bin'] = process.argv.slice(2);
// Kolik trojúhelníků smí mít který díl na webu
const CIL = { trup: 16000, tlapa: 3500, hlava: 18000, ocas: 5000, medailon: 3000, perly: 3500, venec: 6000 };

await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const vstup = fs.readFileSync(VSTUP);
const dh = vstup.readUInt32LE(0);
const hl = JSON.parse(vstup.subarray(4, 4 + dh).toString());
let o = 4 + dh;
const cast = (T, n) => { const b = vstup.subarray(o, o + n * T.BYTES_PER_ELEMENT); o += n * T.BYTES_PER_ELEMENT; return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };

const dily = [];
for (const d of hl.dily) {
  const pos = cast(Float32Array, d.pocet * 3), nor = cast(Float32Array, d.pocet * 3), mat = cast(Uint8Array, d.pocet), tri = cast(Uint32Array, d.indexu);
  const cil = Math.min(d.indexu, (CIL[d.nazev] ?? 4000) * 3);
  const [zjedn] = MeshoptSimplifier.simplify(tri, pos, 3, cil, 0.01);
  const [mapa, n] = MeshoptSimplifier.compactMesh(zjedn);
  const P = new Float32Array(n * 3), N = new Int8Array(n * 4);
  for (let i = 0; i < mapa.length; i++) {
    const j = mapa[i];
    if (j === 0xffffffff) continue;
    for (let k = 0; k < 3; k++) { P[j * 3 + k] = pos[i * 3 + k]; N[j * 4 + k] = Math.round(nor[i * 3 + k] * 127); }
    N[j * 4 + 3] = mat[i]; // 4. bajt normály = materiál (0 tělo, 1 drápy, 2 jazyk, 3 zuby, 4 oko, 5 medailon, 6 koruna, 7 zlaté ozdoby)
  }
  // trojúhelníky musí mířit ven (stejně jako normály)
  let ven = 0;
  for (let t = 0; t < Math.min(zjedn.length, 6000); t += 3) {
    const [a, b, c] = [zjedn[t], zjedn[t + 1], zjedn[t + 2]];
    const u = [0, 1, 2].map((k) => P[b * 3 + k] - P[a * 3 + k]), v = [0, 1, 2].map((k) => P[c * 3 + k] - P[a * 3 + k]);
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    ven += Math.sign(f[0] * N[a * 4] + f[1] * N[a * 4 + 1] + f[2] * N[a * 4 + 2]);
  }
  if (ven < 0) for (let t = 0; t < zjedn.length; t += 3) { const k = zjedn[t + 1]; zjedn[t + 1] = zjedn[t + 2]; zjedn[t + 2] = k; }
  const [preradit] = MeshoptEncoder.reorderMesh(zjedn, true, true);
  const P2 = new Float32Array(n * 3), N2 = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) { const j = preradit[i]; if (j === 0xffffffff) continue; P2.set(P.subarray(i * 3, i * 3 + 3), j * 3); N2.set(N.subarray(i * 4, i * 4 + 4), j * 4); }
  // trojúhelníky seřadit podle materiálu (rozhoduje většina vrcholů), web pak kreslí každý materiál zvlášť
  const troj = [];
  for (let t = 0; t < zjedn.length; t += 3) {
    const m = [N2[zjedn[t] * 4 + 3], N2[zjedn[t + 1] * 4 + 3], N2[zjedn[t + 2] * 4 + 3]];
    troj.push([m[0] === m[1] || m[0] === m[2] ? m[0] : m[1] === m[2] ? m[1] : Math.max(...m), t]);
  }
  troj.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const serazene = new Uint32Array(zjedn.length), skupiny = [];
  troj.forEach(([m, t], i) => {
    serazene.set(zjedn.subarray(t, t + 3), i * 3);
    const s = skupiny[skupiny.length - 1];
    if (s && s[0] === m) s[2] += 3; else skupiny.push([m, i * 3, 3]);
  });
  zjedn.set(serazene);
  // pozice jako 16bitová čísla v rámci kvádru dílu
  const min = [0, 1, 2].map((k) => { let m = Infinity; for (let i = k; i < P2.length; i += 3) m = Math.min(m, P2[i]); return m; });
  const max = [0, 1, 2].map((k) => { let m = -Infinity; for (let i = k; i < P2.length; i += 3) m = Math.max(m, P2[i]); return m; });
  const Q = new Uint16Array(n * 4);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) Q[i * 4 + k] = Math.round(((P2[i * 3 + k] - min[k]) / (max[k] - min[k] || 1)) * 65535);
  console.log(d.nazev, d.indexu / 3, '->', zjedn.length / 3, 'trojúhelníků,', n, 'vrcholů');
  dily.push({
    nazev: d.nazev, pocet: n, indexu: zjedn.length, kvadr: [...min, ...max.map((v, k) => v - min[k])], skupiny,
    pos: MeshoptEncoder.encodeVertexBuffer(new Uint8Array(Q.buffer), n, 8),
    nor: MeshoptEncoder.encodeVertexBuffer(new Uint8Array(N2.buffer), n, 4),
    idx: MeshoptEncoder.encodeIndexBuffer(new Uint8Array(zjedn.buffer, zjedn.byteOffset, zjedn.byteLength), zjedn.length, 4),
  });
}
// soubor: 4 bajty délka hlavičky, hlavička JSON, pak buffery za sebou
const hlavicka = { v: 5, kotvy: hl.kotvy, dily: [] };
const buf = [];
let off = 0;
for (const d of dily) {
  const z = { nazev: d.nazev, pocet: d.pocet, indexu: d.indexu, kvadr: d.kvadr, skupiny: d.skupiny };
  for (const k of ['pos', 'nor', 'idx']) { z[k] = [off, d[k].length]; buf.push(d[k]); off += d[k].length; }
  hlavicka.dily.push(z);
}
const h = Buffer.from(JSON.stringify(hlavicka));
const delka = Buffer.alloc(4); delka.writeUInt32LE(h.length);
fs.writeFileSync(VYSTUP, Buffer.concat([delka, h, ...buf.map((b) => Buffer.from(b))]));
console.log('uloženo', VYSTUP, fs.statSync(VYSTUP).size, 'B');
