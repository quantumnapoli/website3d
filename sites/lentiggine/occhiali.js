// La collezione: sei montature disegnate in SVG, viste di fronte, con acetato e lenti intercambiabili.
import { CONTORNI } from './montature.js';
import { LENTI } from './scena.js';

export const MONTATURE = {
  meriggio: { nome: 'Meriggio', forma: 'Trapezio', testo: 'Linea dritta in alto, spessore pieno. La forma classica da tutti i giorni.', acetato: 'arancia', lente: 'verde' },
  controra: { nome: 'Controra', forma: 'Panto', testo: 'Tonda sotto, più dritta sopra. Leggera, con il ponte ad arco.', acetato: 'tartaruga', lente: 'marrone' },
  cicala: { nome: 'Cicala', forma: 'A farfalla', testo: 'Gli angoli salgono verso le tempie. Si nota appena entri.', acetato: 'latte', lente: 'grigio' },
  ginestra: { nome: 'Ginestra', forma: 'Esagonale', testo: 'Sei lati con gli angoli smussati, per chi cerca una forma diversa.', acetato: 'miele', lente: 'sfumata' },
  libeccio: { nome: 'Libeccio', forma: 'Pilota', testo: 'Doppio ponte e lenti a goccia, tutto in acetato.', acetato: 'inchiostro', lente: 'ambra' },
  lido: { nome: 'Lido', forma: 'Quadrata grande', testo: 'Lenti ampie che coprono bene anche di lato.', acetato: 'oliva', lente: 'polarizzata' },
};
export const ACETATI = {
  arancia: 'Arancia', miele: 'Miele', tartaruga: 'Tartaruga', oliva: 'Oliva', latte: 'Latte', inchiostro: 'Inchiostro',
};

const specchio = (d) => d.replace(/(-?[\d.]+)([ ])(-?[\d.]+)/g, (m, x, s, y) => `${+(600 - x).toFixed(1)} ${y}`);
export const tracciati = Object.fromEntries(Object.entries(CONTORNI).map(([k, c]) => [k, { ...c, dx: c.lente, sx: specchio(c.lente) }]));

let serie = 0;
/** Restituisce { ombra, occhiale }: due SVG sovrapponibili (l'ombra si muove da sola con il sole). */
export function disegna(id, { acetato, lente, titolo = '' } = {}) {
  const c = tracciati[id], l = LENTI[lente], n = `o${++serie}`, [hx, hy] = c.cerniera;
  const asta = `M${hx + 16} ${hy - 11}C${hx - 6} ${hy - 9} ${hx - 34} ${hy + 6} ${hx - 44} ${hy + 22}C${hx - 52} ${hy + 40} ${hx - 52} ${hy + 74} ${hx - 60} ${hy + 104}C${hx - 63} ${hy + 113} ${hx - 75} ${hy + 110} ${hx - 74} ${hy + 100}C${hx - 70} ${hy + 68} ${hx - 70} ${hy + 40} ${hx - 60} ${hy + 14}C${hx - 48} ${hy + 0} ${hx - 20} ${hy + 6} ${hx + 16} ${hy + 10}Z`;
  const viti = [hx - 3.5, hx + 3.5].map((x) => `<g transform="translate(${x} ${hy})"><ellipse rx="2.1" ry="3.9" fill="#8d7a52"/><ellipse cx="-.4" cy="-.7" rx="1.4" ry="2.8" fill="#f6ecd0"/></g>`).join('');
  const op = lente === 'sfumata' ? [0.9, 0.28] : lente === 'ambra' ? [0.78, 0.66] : [0.93, 0.8];
  const occhiale = `<svg class="oc" viewBox="0 0 600 260" ${titolo ? `role="img" aria-label="${titolo}"` : 'aria-hidden="true"'} data-id="${id}">
<defs>
<clipPath id="${n}b"><path clip-rule="evenodd" d="${c.corpo}${c.dx}${c.sx}"/></clipPath>
<clipPath id="${n}l"><path d="${c.dx}"/><path d="${c.sx}"/></clipPath>
<clipPath id="${n}s"><path d="${asta}"/></clipPath>
<linearGradient id="${n}g" x1="0" y1="0" x2="0" y2="1"><stop class="v1" offset="0" stop-color="${l.hex}" stop-opacity="${op[0]}"/><stop class="v2" offset="1" stop-color="${l.hex}" stop-opacity="${op[1]}"/></linearGradient>
<linearGradient id="${n}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".6" stop-color="#fff" stop-opacity=".05"/></linearGradient>
</defs>
<g class="oc__aste"><g id="${n}a"><path d="${asta}" fill="#3a2008"/><image class="oc__ace" href="media/acetato/${acetato}.webp" x="330" y="0" width="300" height="190" preserveAspectRatio="xMidYMid slice" clip-path="url(#${n}s)" opacity=".62"/></g><use href="#${n}a" transform="translate(600 0) scale(-1 1)"/></g>
<g class="oc__lenti"><g clip-path="url(#${n}l)">
<path class="oc__vetro" d="${c.dx}${c.sx}" fill="url(#${n}g)"/>
<g fill="url(#${n}r)"><path opacity=".42" d="M${c.c[0] - 62} 20h58l-92 220h-60z"/><path opacity=".26" d="M${c.c[0] + 10} 20h16l-92 220h-16z"/><path opacity=".42" d="M${538 - c.c[0]} 20h58l-92 220h-60z"/><path opacity=".26" d="M${610 - c.c[0]} 20h16l-92 220h-16z"/></g>
<path d="${c.dx}${c.sx}" fill="none" stroke="#1a0d02" stroke-opacity=".42" stroke-width="9"/><path d="${c.dx}${c.sx}" fill="none" stroke="#1a0d02" stroke-opacity=".25" stroke-width="18"/>
</g></g>
<g class="oc__corpo"><g clip-path="url(#${n}b)"><image class="oc__ace" href="media/acetato/${acetato}.webp" x="-10" y="${-120 + (serie % 5) * 26}" width="640" height="405" preserveAspectRatio="xMidYMid slice"/></g>
<image class="oc__luce" href="media/montature/${id}-luce.webp" width="600" height="260"/>
<g class="oc__viti">${viti}<g transform="translate(600 0) scale(-1 1)">${viti}</g></g></g>
</svg>`;
  const ombra = `<svg class="oc-ombra" viewBox="0 0 600 260" aria-hidden="true"><path fill="#5b3606" fill-rule="evenodd" d="${c.corpo}${c.dx}${c.sx}"/><path class="oc-ombra__v" fill="${l.hex}" fill-opacity=".62" d="${c.dx}${c.sx}"/></svg>`;
  return { ombra, occhiale };
}
/** Cambia acetato e lente senza ridisegnare. */
export function vesti(el, { acetato, lente }) {
  if (acetato) el.querySelectorAll('.oc__ace').forEach((i) => i.setAttribute('href', `media/acetato/${acetato}.webp`));
  if (lente) {
    const h = LENTI[lente].hex, op = lente === 'sfumata' ? [0.9, 0.28] : lente === 'ambra' ? [0.78, 0.66] : [0.93, 0.8];
    el.querySelectorAll('.v1,.v2').forEach((s, i) => { s.setAttribute('stop-color', h); s.setAttribute('stop-opacity', op[i % 2]); });
    el.querySelectorAll('.oc-ombra__v').forEach((s) => s.setAttribute('fill', h));
  }
}
