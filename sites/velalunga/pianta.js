// Pianta della barca: stesso scafo della scena 3D (13,4 m), visto dall'alto. Unita' in centimetri, prua a destra.
const semi = (x) => { const t = Math.min(1, Math.max(0, (1340 - x) / 1340)); const s = Math.max(0, Math.min(1, (t - 0.6) / 0.4)); return 210 * Math.pow(Math.sin(Math.min(t / 0.6, 1) * Math.PI / 2), 0.8) * (1 - 0.07 * s * s * (3 - 2 * s)); };
const C = 230;
function profilo(dentro = 0) {
  const a = [], b = []; for (let x = dentro; x <= 1340 - dentro * 1.6; x += 10) { const h = Math.max(0, semi(x) - dentro); a.push(`${x} ${(C - h).toFixed(1)}`); b.unshift(`${x} ${(C + h).toFixed(1)}`); }
  return `M${a.join('L')}L${b.join('L')}Z`;
}
export const AREE = { sinistra: [96, 20, 330, 168], dritta: [96, 272, 330, 168], centro: [812, 20, 206, 168], prua: [1026, 20, 214, 420] };
let n = 0;
export function mini(attive = []) {
  const id = `m${n++}`; const r = ([x, y, w, h]) => `x="${x}" y="${y}" width="${w}" height="${h}"`;
  return `<svg viewBox="-8 8 1360 444" aria-hidden="true"><defs><clipPath id="${id}"><path d="${profilo(20)}"/></clipPath></defs><g clip-path="url(#${id})">${Object.entries(AREE).map(([k, a]) => `<rect class="c${attive.includes(k) ? ' on' : ''}" ${r(a)}/>`).join('')}</g><path class="s" d="${profilo()}"/></svg>`;
}
export function pianta(svg, verticale, nomi) {
  const r = (c, x, y, w, h, q = 0) => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}"/>`;
  const p = (c, d) => `<path class="${c}" d="${d}"/>`, t = (x, y, s, yv = y, xv = x) => s.split('|').map((l, i, A) => { const k = (i - (A.length - 1) / 2) * (verticale ? 27 : 24); return verticale ? `<text transform="translate(${xv - k - 8} ${yv}) rotate(90)">${l}</text>` : `<text x="${x}" y="${y + k + 7}">${l}</text>`; }).join('');
  const letto = (x, y, w, h, testa) => r('letto', x, y, w, h, 12) + (testa === 'x' ? r('cusc', x + w - 46, y + 10, 36, h / 2 - 14, 8) + r('cusc', x + w - 46, y + h / 2 + 4, 36, h / 2 - 14, 8) + p('fine', `M${x + w * 0.62} ${y + 3}Q${x + w * 0.58} ${y + h / 2} ${x + w * 0.62} ${y + h - 3}`) : '');
  const cab = (k, dentro) => `<g class="cab" data-k="${k}" role="button" tabindex="0" aria-label="${nomi[k][0]}">${r('fondo', ...AREE[k])}${dentro}</g>`;
  svg.setAttribute('viewBox', verticale ? '10 -1350 440 1362' : '-6 6 1356 448');
  svg.innerHTML = `<defs><clipPath id="dentro"><path d="${profilo(17)}"/></clipPath></defs><g ${verticale ? 'transform="rotate(-90)"' : ''}>${verticale ? '<g transform="translate(0 0)">' : '<g>'}
    <path class="scafo" d="${profilo()}"/><g clip-path="url(#dentro)">
    ${r('legno', 0, 190, 440, 80)}${r('legno', 434, 20, 372, 420)}${r('legno', 812, 196, 210, 90)}
    ${cab('sinistra', letto(112, 46, 226, 128, 'x') + r('piatto', 346, 30, 74, 62, 4) + t(214, 111, ''))}
    ${cab('dritta', letto(112, 286, 226, 128, 'x') + r('piatto', 346, 370, 74, 62, 4))}
    ${cab('centro', r('letto', 818, 46, 194, 68, 10) + r('cusc', 968, 54, 34, 50, 8) + p('fine', 'M818 122H1012M900 122V182M926 122V182M900 136H926M900 152H926M900 168H926'))}
    ${cab('prua', letto(1040, 158, 176, 144, 'x') + r('piatto', 1030, 40, 80, 52, 4) + r('piatto', 1030, 366, 80, 60, 4))}
    ${r('piatto', 14, 20, 76, 420, 0)}${p('fine', 'M14 190H90M14 270H90')}${r('piatto', 96, 194, 60, 72, 8)}${p('fine', 'M126 194V266')}
    ${p('fine', 'M344 196V264M362 196V264M380 196V264M398 196V264M416 196V264')}
    ${r('piatto', 440, 24, 122, 134, 0)}${p('fine', 'M448 70a20 24 0 1 0 40 0a20 24 0 1 0 -40 0M520 44h30v44h-30z')}
    ${r('piatto', 440, 352, 220, 90, 0)}${p('fine', 'M456 378h40v34h-40zM506 378h40v34h-40zM580 372h58v48h-58zM599 372v48M619 372v48M580 388h58M580 404h58')}
    ${r('piatto', 586, 40, 210, 56, 14)}${p('fine', 'M656 40V96M726 40V96')}
    ${p('piatto', 'M680 440V350Q680 336 694 336H700Q712 336 712 350V382H786V350Q786 336 794 336H800V440Z')}${r('piatto', 640, 186, 148, 100, 12)}${p('fine', 'M640 212H788')}
    ${r('piatto', 812, 290, 206, 150, 0)}${p('fine', 'M944 290V440M954 304h54v70h-54z')}
    ${r('piatto', 1246, 120, 90, 220, 0)}${p('fine', 'M1254 212h52v36h-52z')}
    ${p('int', 'M432 20V188M432 272V440M96 188H432M96 272H432M566 20V164M438 164H566M806 20V190M806 288V440M812 190H1022M812 288H1022M1022 20V205M1022 262V440M1242 100V360')}
    </g>${t(50, 340, 'gavone')}${t(500, 138, 'bagno', 116, 512)}${t(550, 330, 'cucina', 316)}${t(714, 250, 'quadrato', 236)}${t(884, 356, 'bagno|di prua', 356, 876)}
    ${t(184, 110, 'poppa|sinistra')}${t(184, 350, 'poppa|dritta')}${t(894, 80, 'centrale', 122, 856)}${t(1092, 230, 'prua')}</g></g>`;
}
