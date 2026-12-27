// La palla: fisica in metri dentro un campo 10 × 20. x di lato, y in lunghezza (la rete è a y = 0), z in alto.
export const R = 0.033; const G = 9.81, K = 0.0204, DT = 1 / 240;
export function passo(p, v, eventi) {
  const s = Math.hypot(...v); for (let i = 0; i < 3; i++) v[i] -= K * s * v[i] * DT; v[2] -= G * DT; const y0 = p[1]; for (let i = 0; i < 3; i++) p[i] += v[i] * DT;
  if (p[2] < R && v[2] < 0 && Math.abs(p[0]) < 6 && Math.abs(p[1]) < 11) { const forte = -v[2]; p[2] = R; v[2] *= -0.76; v[0] *= 0.8; v[1] *= 0.8; if (forte > 0.5) eventi.push(['terra', [...p], forte]); else v[2] = 0; }
  if ((y0 < 0) !== (p[1] < 0) && p[2] < 0.9 && Math.abs(p[0]) < 5) { p[1] = y0; v[1] *= -0.12; v[0] *= 0.4; v[2] *= 0.4; eventi.push(['rete', [...p], 3]); }
  const ay = Math.abs(p[1]), ax = Math.abs(p[0]);
  if (ay > 10 - R && ay < 10.3 && v[1] * p[1] > 0) { if (p[2] < 4) { const vetro = p[2] < 3; p[1] = Math.sign(p[1]) * (10 - R); eventi.push([vetro ? 'vetro' : 'griglia', [...p], Math.abs(v[1]), 'y']); v[1] *= vetro ? -0.8 : -0.42; v[0] *= 0.93; } else eventi.push(['oltre', [...p], 1]); }
  if (ax > 5 - R && ax < 5.3 && v[0] * p[0] > 0) { const alto = ay > 8 ? 4 : 3; if (p[2] < alto) { const vetro = (ay > 8 && p[2] < 3) || (ay > 6 && ay <= 8 && p[2] < 2); p[0] = Math.sign(p[0]) * (5 - R); eventi.push([vetro ? 'vetro' : 'griglia', [...p], Math.abs(v[0]), 'x']); v[0] *= vetro ? -0.8 : -0.42; v[1] *= 0.93; } else eventi.push(['oltre', [...p], 1]); }
}
// velocità iniziale che porta da a a b in t secondi, aria compresa (si corregge per tentativi)
export function lancio(a, b, t) {
  const v = [(b[0] - a[0]) / t, (b[1] - a[1]) / t, (b[2] - a[2]) / t + (G * t) / 2]; const n = Math.round(t / DT);
  for (let g = 0; g < 7; g++) { const p = [...a], w = [...v]; for (let i = 0; i < n; i++) { const s = Math.hypot(...w); for (let j = 0; j < 3; j++) w[j] -= K * s * w[j] * DT; w[2] -= G * DT; for (let j = 0; j < 3; j++) p[j] += w[j] * DT; } for (let j = 0; j < 3; j++) v[j] += ((b[j] - p[j]) / t) * 0.95; }
  return v;
}
export { DT };
