// Ritratto in SVG: il contorno del viso si trasforma da una forma all'altra, le lentiggini restano al loro posto.
import { gsap, reducedMotion } from './_shared/engine/core.js';
import { disegna } from './occhiali.js';

const LIV = [0, 0.05, 0.17, 0.34, 0.52, 0.68, 0.81, 0.92, 0.985, 1]; // altezze dalla fronte al mento
export const VISI = {
  tondo: { nome: 'Un cerchio', alt: 344, l: [0, 62, 116, 146, 151, 139, 112, 74, 28, 0], pelle: ['#d98a52', '#b96a36'], capelli: '#5a1f0c', contrasto: ['ginestra', 'meriggio'], affine: ['controra', 'lido'] },
  ovale: { nome: 'Un ovale', alt: 388, l: [0, 58, 106, 131, 132, 119, 95, 62, 24, 0], pelle: ['#8a4a26', '#6b3417'], capelli: '#1d0f08', contrasto: ['ginestra', 'cicala'], affine: ['controra', 'libeccio'] },
  quadrato: { nome: 'Un quadrato', alt: 364, l: [0, 78, 128, 142, 143, 139, 126, 92, 40, 0], pelle: ['#f0b588', '#d48f5e'], capelli: '#a8480f', contrasto: ['controra', 'libeccio'], affine: ['meriggio', 'lido'] },
  cuore: { nome: 'Un cuore', alt: 384, l: [0, 78, 130, 143, 134, 108, 76, 45, 17, 0], pelle: ['#c07443', '#9c5529'], capelli: '#2e160b', contrasto: ['controra', 'lido'], affine: ['cicala', 'libeccio'] },
};
const X0 = 300, Y0 = 120;
const curva = (p) => { const n = p.length; let s = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) { const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n];
    s += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]].map((v) => v.toFixed(1)).join(' ')}`; }
  return s + 'Z'; };
const contorno = (l, alt) => { const dx = [], sx = []; for (let i = 0; i < l.length; i++) { const y = Y0 + LIV[i] * alt; dx.push([X0 + l[i], y]); if (l[i]) sx.unshift([X0 - l[i], y]); } return curva([...dx, ...sx]); };

export function creaViso(qui) {
  let s = 11; const caso = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let punti = '';
  for (let i = 0; i < 74; i++) { const lato = i % 2 ? 1 : -1, a = caso(), b = (caso() + caso()) / 2; const x = X0 + lato * (12 + a * 92), y = Y0 + 206 + (b - 0.5) * 74 - Math.abs(a - 0.4) * 16; punti += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.3 + caso() * 2.1).toFixed(1)}"/>`; }
  qui.innerHTML = `<svg viewBox="0 0 600 700" role="img" aria-label="Ritratto disegnato con lentiggini e occhiali da sole">
<defs><clipPath id="vClip"><path class="v-viso"/></clipPath><clipPath id="vAlto"><rect width="600" height="188"/></clipPath><clipPath id="vTela"><rect width="600" height="700" rx="0"/></clipPath></defs>
<g clip-path="url(#vTela)">
<circle cx="404" cy="206" r="186" fill="#f3c648"/>
<path class="v-capelli" d="M300 62C178 58 118 148 122 262c4 92-34 140-10 214 20 58 92 66 128 28h120c40 38 112 28 130-30 22-72-14-122-12-212C482 146 422 60 300 62Z"/>
<path class="v-collo" d="M244 420h112v104c0 24 34 34 92 50 62 18 96 60 104 140H48c8-80 42-122 104-140 58-16 92-26 92-50Z"/>
<path class="v-buio" d="M244 430c26 44 78 52 112 26v66c-40 34-92 22-112-24Z"/>
<path fill="#434d1f" d="M48 714c6-86 46-130 112-144 34 62 92 88 146 88s108-28 140-88c66 14 100 58 106 144Z"/>
<path fill="#2f3714" d="M430 582c10-4 14-8 16-12 66 14 100 58 106 144H452c14-52 8-98-22-132Z"/>
<g class="v-or"><ellipse class="v-pelle" cx="0" cy="0" rx="21" ry="34"/><path class="v-tratto" d="M-6-14c12-2 14 14 4 24" fill="none" stroke-width="4" stroke-linecap="round"/></g>
<g class="v-or2"><ellipse class="v-buio" cx="0" cy="0" rx="21" ry="34"/></g>
<path class="v-viso v-pelle"/>
<g clip-path="url(#vClip)"><path class="v-buio" d="M600 60v560H330c46-40 40-86 26-112-10-20 4-34 18-50 20-24 8-58 26-92 22-48-6-100-30-150-22-44-8-96 0-156Z"/>
<path class="v-capelli" d="M120 90h360v96c-54 10-116-10-152-52-26 44-104 78-208 76Z"/></g>
<g clip-path="url(#vAlto)"><path class="v-viso v-orlo" fill="none" stroke-width="4"/></g>
<g class="v-punti">${punti}</g>
<path class="v-buio" d="M300 268c4 26 26 50 24 66-2 14-34 16-46 6 14 2 24-2 24-14 0-16-8-34-2-58Z"/>
<g class="v-bocca"><path fill="#a8321a" d="M250 0c20-12 38-14 50-7 12-7 30-5 50 7-16 6-34 7-50 7s-34-1-50-7Z"/><path fill="#d4512b" d="M250 0c18 5 82 5 100 0-14 20-32 27-50 27s-36-7-50-27Z"/></g>
<g class="v-occhiali"></g></g></svg>`;
  const $ = (q) => qui.querySelectorAll(q);
  const st = { alt: VISI.tondo.alt, ...Object.fromEntries(VISI.tondo.l.map((v, i) => [`l${i}`, v])) };
  const traccia = () => { const l = LIV.map((_, i) => st[`l${i}`]); const d = contorno(l, st.alt); $('.v-viso').forEach((p) => p.setAttribute('d', d));
    $('.v-or')[0].setAttribute('transform', `translate(${X0 - l[4] - 6} ${Y0 + st.alt * 0.5})`); $('.v-or2')[0].setAttribute('transform', `translate(${X0 + l[4] + 6} ${Y0 + st.alt * 0.5})`);
    $('.v-bocca')[0].setAttribute('transform', `translate(0 ${Y0 + st.alt * 0.76})`); };
  traccia();
  return {
    viso(k, subito) {
      const v = VISI[k];
      gsap.to(st, { alt: v.alt, ...Object.fromEntries(v.l.map((x, i) => [`l${i}`, x])), duration: subito || reducedMotion ? 0 : 0.9, ease: 'elastic.out(1,.75)', onUpdate: traccia, onComplete: traccia, overwrite: true });
      qui.style.setProperty('--pelle', v.pelle[0]); qui.style.setProperty('--buio', v.pelle[1]); qui.style.setProperty('--capelli', v.capelli); qui.style.setProperty('--punti', k === 'ovale' ? '#321002' : '#7a2c0a');
    },
    occhiali(id, o) {
      const g = $('.v-occhiali')[0]; const { occhiale } = disegna(id, o);
      g.innerHTML = `<g transform="translate(300 270) scale(.60) translate(-300 -112)">${occhiale.replace('<svg class="oc"', '<svg class="oc" width="600" height="260"')}</g>`;
      if (!reducedMotion) gsap.fromTo(g, { y: -46, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: 'back.out(1.7)' });
    },
  };
}
