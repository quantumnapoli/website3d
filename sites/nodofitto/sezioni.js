// Le sezioni con cui si gioca senza WebGL: catalogo, lane, pianta, prima e dopo, modulo.
const $ = (s) => document.querySelector(s);
export const CATALOGO = [
  { id: 'onde', nome: 'Onde', testo: 'Archi uno sull’altro, a quattro anelli. Pelo medio, morbido sotto i piedi scalzi.', al: 'archi sovrapposti di molti colori' },
  { id: 'ritagli', nome: 'Ritagli', testo: 'Foglie grandi su macchie di colore e fondo latte. Pelo medio, sta bene con mobili chiari.', al: 'grandi foglie colorate su fondo latte' },
  { id: 'tessere', nome: 'Tessere', testo: 'Venti riquadri, nessuno uguale al vicino. Pelo corto, per vedere bene ogni disegno.', al: 'riquadri con soli, rombi e frecce' },
  { id: 'strisce', nome: 'Strisce', testo: 'Quattro colonne di fasce spezzate. Pelo corto, adatto dove si passa spesso.', al: 'quattro colonne di strisce spezzate' },
  { id: 'soli', nome: 'Soli', testo: 'Quattro cerchi giganti che escono dal bordo. Pelo lungo, da mettere al centro della stanza.', al: 'cerchi concentrici giganti' },
  { id: 'vele', nome: 'Vele', testo: 'Triangoli di dieci colori che salgono in diagonale. Pelo corto, buono anche in corridoio.', al: 'triangoli in diagonale di dieci colori' },
];

export function rastrello(scelto) {
  const r = $('#rastrello'), c = $('#cartellino');
  const bot = CATALOGO.map((d, i) => { const b = document.createElement('button'); b.type = 'button'; b.role = 'tab'; b.setAttribute('aria-controls', 'cartellino'); b.innerHTML = `<span><img src="media/${d.id}.webp" alt="Tappeto ${d.nome}: ${d.al}" width="760" height="1136" loading="lazy"></span>`; b.addEventListener('click', () => usa(i, true)); r.append(b); return b; });
  let ora = -1;
  const usa = (i, porta) => {
    if (i === ora) return; ora = i; const d = CATALOGO[i];
    bot.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
    c.innerHTML = `<h3>${d.nome}</h3><p>${d.testo} Misure da 120 × 180 a 300 × 400 cm, oppure la tua.</p><a class="btn" href="#stanza">Provalo nella pianta</a>`; scelto(d.id);
    if (porta && r.scrollWidth > r.clientWidth + 4) r.scrollTo({ left: bot[i].offsetLeft - (r.clientWidth - bot[i].clientWidth) / 2, behavior: 'smooth' });
  };
  r.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = (ora + d + bot.length) % bot.length; usa(i, true); bot[i].focus(); });
  let t; r.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => { if (r.scrollWidth <= r.clientWidth + 4) return; const m = r.scrollLeft + r.clientWidth / 2; let b = 0, q = 1e9; bot.forEach((e, i) => { const v = Math.abs(e.offsetLeft + e.clientWidth / 2 - m); if (v < q) { q = v; b = i; } }); usa(b); }, 120); }, { passive: true });
  usa(1); if (r.scrollWidth > r.clientWidth + 4) requestAnimationFrame(() => { r.scrollLeft = bot[1].offsetLeft - (r.clientWidth - bot[1].clientWidth) / 2; });
  return usa;
}

const LANE = [['Latte', [8, 4, 3], 'il fondo che fa respirare gli altri'], ['Giallo', [8, 7, 5], 'accende le stanze a nord'], ['Arancio', [6, 0, 9], 'scalda il legno chiaro'], ['Rosso', [5, 0, 9], 'ne basta una fascia'], ['Fucsia', [1, 11, 0], 'il più acceso della cesta'], ['Rosa', [3, 7, 11], 'morbido, mai zuccheroso accanto al rosso'], ['Prugna', [2, 10, 5], 'scuro ma caldo'], ['Notte', [5, 1, 10], 'al posto del nero'], ['Blu', [0, 1, 5], 'pieno anche con poca luce'], ['Cielo', [3, 7, 2], 'fresco vicino ai grigi'], ['Menta', [4, 11, 6], 'leggero nelle stanze piccole'], ['Verde', [5, 10, 1], 'tiene insieme piante e tappeto']];
export function campioni() {
  const g = $('#campioni'), d = $('#campioniD');
  const b = LANE.map(([n], i) => { const e = document.createElement('button'); e.type = 'button'; e.style.setProperty('--i', i); e.setAttribute('aria-label', n); e.addEventListener('click', () => usa(i)); g.append(e); return e; });
  const usa = (i) => { const [n, s, t] = LANE[i]; b.forEach((e, k) => { e.setAttribute('aria-pressed', k === i); e.classList.toggle('sta', s.includes(k)); }); const v = s.map((k) => LANE[k][0].toLowerCase()); d.innerHTML = `<strong>${n}</strong>: ${t}. Sta bene con ${v[0]}, ${v[1]} e ${v[2]}.`; };
  usa(4);
}

const STD = [[120, 180], [140, 200], [170, 240], [200, 300], [250, 350], [300, 400]];
const MOB = { soggiorno: { n: 'Larghezza del divano', min: 150, max: 320, v: 220 }, pranzo: { n: 'Lunghezza del tavolo', min: 120, max: 280, v: 180 }, camera: { n: 'Larghezza del letto', min: 90, max: 200, v: 160 } };
export function pianta() {
  const S = $('#pianta'), rL = $('#rL'), rP = $('#rP'), rM = $('#rM'), es = $('#esito'); let tipo = 'soggiorno', dis = 'ritagli';
  const cm = (v) => (v / 100).toLocaleString('it-IT', { minimumFractionDigits: 2 }) + ' m';
  const fai = () => {
    const L = +rL.value, P = +rP.value, M = +rM.value; $('#oL').textContent = cm(L); $('#oP').textContent = cm(P); $('#oM').textContent = cm(M);
    // quanto tappeto serve: 20 cm oltre il divano, 70 cm oltre il tavolo, 60 cm oltre il letto
    let w, h, per; if (tipo === 'soggiorno') { w = M + 40; h = Math.max(160, Math.round(M * .72)); per = 'Sporge di 20 cm per lato dal divano, che ci appoggia le gambe davanti.'; } else if (tipo === 'pranzo') { w = M + 140; h = 90 + 140; per = 'Lascia 70 cm attorno al tavolo: le sedie restano sul tappeto anche quando ti alzi.'; } else { w = M + 120; h = 200; per = 'Esce di almeno 60 cm ai lati del letto e spunta ai piedi: la mattina scendi sulla lana.'; }
    const mw = L - 40, mh = P - 40; let r = null, su = false;
    for (const [a, b] of STD) if (b >= w - 12 && a >= h - 25 && b <= mw && a <= mh) { r = [b, a]; break; }
    if (!r) for (const [a, b] of STD) if (a >= w - 12 && b >= h - 25 && a <= mw && b <= mh) { r = [a, b]; break; }
    if (!r) { su = true; r = [Math.min(mw, Math.ceil(w / 10) * 10), Math.min(mh, Math.ceil(h / 10) * 10)]; }
    const [tw, th] = r; es.innerHTML = `<b>${Math.min(tw, th)} × ${Math.max(tw, th)} cm</b>${su ? 'Fuori dalle misure pronte: te lo annodiamo su misura. ' : ''}${per}`;
    const mur = 14, X = 0, Y = 0; S.setAttribute('viewBox', `${-mur - 8} ${-mur - 46} ${L + 2 * mur + 62} ${P + 2 * mur + 54}`);
    const cx = L / 2; let mob = '', cy;
    const N = '#17224a', la = '#f3eee2';
    if (tipo === 'soggiorno') { const py = P - 98; cy = Math.max(20 + th / 2, py + 34 - th / 2); const x = cx - M / 2; const nc = M > 230 ? 3 : 2, cw = (M - 36) / nc; mob = `<rect x="${x}" y="${py}" width="${M}" height="92" rx="12" fill="#fff"/><rect x="${x}" y="${py + 68}" width="${M}" height="24" rx="10" fill="#dcd6c8"/><rect x="${x}" y="${py + 4}" width="18" height="86" rx="8" fill="#dcd6c8"/><rect x="${x + M - 18}" y="${py + 4}" width="18" height="86" rx="8" fill="#dcd6c8"/>` + Array.from({ length: nc }, (_, i) => `<rect x="${x + 18 + i * cw + 2}" y="${py + 4}" width="${cw - 4}" height="62" rx="8" fill="#fff" stroke="#cfc8b8" stroke-width="2"/>`).join('') + `<circle cx="${cx}" cy="${Math.max(48, py - 74)}" r="36" fill="${N}"/>`; }
    else if (tipo === 'pranzo') { cy = P / 2; const n = Math.max(2, Math.floor(M / 62)); for (let i = 0; i < n; i++) { const a = cx - M / 2 + (i + .5) * M / n; for (const s of [-1, 1]) mob += `<rect x="${a - 21}" y="${cy + s * 62 - 21}" width="42" height="42" rx="9" fill="#ff7a1a"/>`; } mob += `<rect x="${cx - M / 2}" y="${cy - 45}" width="${M}" height="90" rx="6" fill="#fff" stroke="#cfc8b8" stroke-width="2"/>`; }
    else { const by = P - 206; cy = Math.max(20 + th / 2, by - 60 + th / 2); if (cy + th / 2 > P - 6) cy = P - 6 - th / 2; mob = `<rect x="${cx - M / 2}" y="${by}" width="${M}" height="200" rx="6" fill="#fff"/><rect x="${cx - M / 2}" y="${by}" width="${M}" height="128" fill="#1f4fc4"/>` + (M > 130 ? [-1, 1].map((s) => `<rect x="${cx + s * M / 4 - M * .2}" y="${by + 142}" width="${M * .4}" height="44" rx="10" fill="#e9e3d4"/>`).join('') : `<rect x="${cx - M * .36}" y="${by + 142}" width="${M * .72}" height="44" rx="10" fill="#e9e3d4"/>`) + [-1, 1].map((s) => { const a = cx + s * (M / 2 + 28); return a - 22 > 4 && a + 22 < L - 4 ? `<rect x="${a - 22}" y="${P - 50}" width="44" height="44" fill="#ff7a1a"/>` : ''; }).join(''); }
    const lungo = Math.max(tw, th), corto = Math.min(tw, th), giro = tw > th ? 90 : 0;
    S.innerHTML = `<rect x="${-mur}" y="${-mur}" width="${L + 2 * mur}" height="${P + 2 * mur}" fill="${N}"/><rect width="${L}" height="${P}" fill="#e8c893"/><path d="${Array.from({ length: Math.floor(P / 20) }, (_, i) => `M0 ${(i + 1) * 20}H${L}`).join('')}" stroke="#d9b478" stroke-width="1.5"/><rect x="${L * .28}" y="${-mur}" width="${L * .44}" height="${mur}" fill="#cfeaf8"/>
      <g transform="translate(${cx} ${cy}) rotate(${giro})"><rect x="${-corto / 2 + 3}" y="${-lungo / 2 + 5}" width="${corto}" height="${lungo}" fill="#7a5520" opacity=".35"/><image href="media/${dis}.webp" x="${-corto / 2}" y="${-lungo / 2}" width="${corto}" height="${lungo}" preserveAspectRatio="none"/></g>${mob}
      <path d="M0 ${-mur - 14}H${L}M0 ${-mur - 20}v12M${L} ${-mur - 20}v12M${L + mur + 14} 0V${P}M${L + mur + 8} 0h12M${L + mur + 8} ${P}h12" stroke="${N}" stroke-width="2" fill="none"/><text x="${cx}" y="${-mur - 22}" text-anchor="middle">${cm(L)}</text><text transform="translate(${L + mur + 34} ${P / 2}) rotate(90)" text-anchor="middle">${cm(P)}</text>`;
  };
  pianta.disegno = (id) => { dis = id; fai(); };
  [rL, rP, rM].forEach((e) => e.addEventListener('input', fai));
  $('#tipo').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; tipo = b.dataset.tipo;[...b.parentNode.children].forEach((k) => k.setAttribute('aria-pressed', k === b)); const m = MOB[tipo]; $('#nM').textContent = m.n; rM.min = m.min; rM.max = m.max; rM.value = m.v; fai(); });
  fai();
}

export function primaDopo() { const b = $('#primadopo'), i = b.querySelector('input'); i.addEventListener('input', () => b.style.setProperty('--v', i.value + '%')); }
export function modulo() {
  const m = $('#modulo'), e = $('#moduloE');
  m.addEventListener('submit', (v) => { v.preventDefault(); const no = [m.nome, m.email].filter((c) => { const k = !c.checkValidity(); c.setAttribute('aria-invalid', k); return k; }); if (no.length) { e.textContent = no[0] === m.nome ? 'Scrivi il tuo nome.' : 'Controlla l’indirizzo email.'; no[0].focus(); return; } e.textContent = `Grazie ${m.nome.value.trim()}. È un sito dimostrativo: il messaggio non è stato inviato.`; });
}
