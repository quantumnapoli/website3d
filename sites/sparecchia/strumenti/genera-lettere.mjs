// Genera ../lettere.js: contorni delle lettere (Passion One Bold, OFL) + scomposizione in poligoni convessi per la fisica.
// Uso: node genera-lettere.mjs <opentype.js> <three.module> <PassionOne.woff>
import fs from 'node:fs';
const [,, otPath, threePath, fontPath] = process.argv;
const otm = await import(otPath), opentype = otm.default || otm;
const THREE = await import(threePath);
const buf = fs.readFileSync(fontPath);
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const ALTEZZA = 2.1, STRETCH = 1.42; // unità di scena; le lettere sono più slanciate del font: devono sembrare birilli
const GLIFI = [...new Set('SPARECCHIAPISTELISCEROSSAPERSAVIAIPIATTIFINOATARDIULTIMOTIRO')].sort();
const cap = font.charToGlyph('H').getBoundingBox().y2;
const s = ALTEZZA / cap, sx = s / STRETCH;
const r3 = (n) => Math.round(n * 1000) / 1000;

function contorni(ch) {
  const out = []; let cur = null, x = 0, y = 0;
  const put = (px, py) => { cur.push([px, py]); x = px; y = py; };
  for (const c of font.charToGlyph(ch).path.commands) {
    const cy = (v) => v; // coordinate font: y in su
    if (c.type === 'M') { cur = []; out.push(cur); put(c.x, cy(c.y)); }
    else if (c.type === 'L') put(c.x, cy(c.y));
    else if (c.type === 'Q') { const [a, b] = [x, y]; for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t; put(u*u*a + 2*u*t*c.x1 + t*t*c.x, u*u*b + 2*u*t*c.y1 + t*t*c.y); } }
    else if (c.type === 'C') { const [a, b] = [x, y]; for (let i = 1; i <= 10; i++) { const t = i / 10, u = 1 - t; put(u**3*a + 3*u*u*t*c.x1 + 3*u*t*t*c.x2 + t**3*c.x, u**3*b + 3*u*u*t*c.y1 + 3*u*t*t*c.y2 + t**3*c.y); } }
  }
  return out;
}
// base piana: S, C, O, U poggiano davvero invece di dondolare
const y0 = 0.014 * cap;
const pulisci = (pts) => {
  let p = pts.map(([x, y]) => [x * sx, (Math.max(y, y0) - y0) * s]);
  const q = []; for (const a of p) { const b = q[q.length - 1]; if (!b || Math.hypot(a[0]-b[0], a[1]-b[1]) > 0.012) q.push(a); }
  if (Math.hypot(q[0][0]-q.at(-1)[0], q[0][1]-q.at(-1)[1]) < 0.012) q.pop();
  // toglie i punti allineati
  const d = (a, b, c) => Math.abs((b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0])) / (Math.hypot(c[0]-a[0], c[1]-a[1]) || 1e-9);
  for (let i = 0; i < q.length && q.length > 3;) { if (d(q[(i-1+q.length)%q.length], q[i], q[(i+1)%q.length]) < 5e-4) q.splice(i, 1); else i++; }
  return q;
};
const area = (p) => p.reduce((t, a, i) => { const b = p[(i+1)%p.length]; return t + a[0]*b[1] - b[0]*a[1]; }, 0) / 2;
function rdp(p, tol) { // semplifica un anello chiuso
  const ric = (a) => { if (a.length < 3) return a; const [A, B] = [a[0], a.at(-1)]; let m = 0, k = 0; const L = Math.hypot(B[0]-A[0], B[1]-A[1]) || 1e-9;
    for (let i = 1; i < a.length-1; i++) { const d = Math.abs((B[0]-A[0])*(A[1]-a[i][1]) - (A[0]-a[i][0])*(B[1]-A[1])) / L; if (d > m) { m = d; k = i; } }
    return m > tol ? [...ric(a.slice(0, k+1)).slice(0, -1), ...ric(a.slice(k))] : [A, B]; };
  let far = 0, best = 0; p.forEach((q, i) => { const d = Math.hypot(q[0]-p[0][0], q[1]-p[0][1]); if (d > best) { best = d; far = i; } });
  return [...ric(p.slice(0, far+1)).slice(0, -1), ...ric([...p.slice(far), p[0]]).slice(0, -1)];
}
function convessi(outer, holes) {
  const V = [...outer, ...holes.flat()];
  const tri = THREE.ShapeUtils.triangulateShape(outer.map((p) => new THREE.Vector2(...p)), holes.map((h) => h.map((p) => new THREE.Vector2(...p))));
  let polys = tri.map((t) => { const p = [...t]; return area(p.map((i) => V[i])) < 0 ? p.reverse() : p; });
  const conv = (p) => p.every((_, i) => { const a = V[p[i]], b = V[p[(i+1)%p.length]], c = V[p[(i+2)%p.length]]; return (b[0]-a[0])*(c[1]-b[1]) - (b[1]-a[1])*(c[0]-b[0]) > -0.004; });
  for (let again = true; again;) { again = false; let best = null;
    for (let i = 0; i < polys.length; i++) for (let j = i+1; j < polys.length; j++) { const P = polys[i], Q = polys[j];
      for (let a = 0; a < P.length; a++) { const u = P[a], v = P[(a+1)%P.length]; const b = Q.findIndex((q, k) => q === v && Q[(k+1)%Q.length] === u); if (b < 0) continue;
        const m = []; for (let k = 1; k <= P.length; k++) m.push(P[(a+k)%P.length]); for (let k = 2; k < Q.length; k++) m.push(Q[(b+k)%Q.length]);
        if (new Set(m).size !== m.length || !conv(m)) continue;
        const L = Math.hypot(V[u][0]-V[v][0], V[u][1]-V[v][1]); if (!best || L > best.L) best = { L, i, j, m }; } }
    if (best) { polys.splice(best.j, 1); polys[best.i] = best.m; again = true; } }
  return polys.map((p) => p.map((i) => V[i]));
}
const out = {};
for (const g of GLIFI) {
  const c = contorni(g).map(pulisci).filter((p) => p.length > 2);
  c.sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
  const xs = c[0].map((p) => p[0]), x1 = Math.min(...xs), x2 = Math.max(...xs), cx = (x1 + x2) / 2;
  c.forEach((p) => p.forEach((q) => { q[0] -= cx; }));
  const forma = area(c[0]) < 0 ? c[0].reverse() : c[0];
  const fori = c.slice(1).map((h) => (area(h) > 0 ? h.reverse() : h));
  const pezzi = convessi(rdp(forma, 0.022), fori.map((h) => rdp(h, 0.03)));
  const base = forma.filter((p) => p[1] < 0.01).map((p) => p[0]);
  let A = 0, mx = 0; for (const p of pezzi) { const a = area(p); A += a; mx += a * p.reduce((t, q) => t + q[0], 0) / p.length; }
  out[g] = { w: r3(x2 - x1), base: [r3(Math.min(...base)), r3(Math.max(...base))], cx: r3(mx / A), area: r3(A),
    forma: forma.map((p) => p.map(r3)), fori: fori.map((h) => h.map((p) => p.map(r3))), pezzi: pezzi.map((p) => p.map((q) => q.map(r3))) };
  console.log(g, 'w', out[g].w, 'base', out[g].base, 'cx', out[g].cx, 'pti', forma.length, 'pezzi', pezzi.length);
}
fs.writeFileSync(new URL('../lettere.js', import.meta.url), `// Generato da strumenti/genera-lettere.mjs (contorni da Passion One Bold, licenza OFL). Non modificare a mano.\nexport const ALTEZZA = ${ALTEZZA};\nexport const LETTERE = ${JSON.stringify(out)};\n`);
