// Le sezioni di giorno: ruota degli spettacoli, programma per le scuole, cielo della sera scelta, mappa e modulo.
import { gsap, ScrollTrigger, isMobile, reducedMotion, clamp } from './_shared/engine/flat/index.js';
import { giorni, orizzonte, corpo, per, altaz, luna, verso, LUOGO } from './astro.js';
import { FIGURE } from './dati/figure.js';
import { STORIE, SPETTACOLI, SCUOLE } from './dati.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function sezioni({ mie, vaiA }) {
  /* spettacoli: quattro dischi su una ruota */
  const lista = $('#lista'), ruota = $('#ruota'), voci = []; let qui = -1, moto = null; const gira = { a: 0 };
  SPETTACOLI.forEach((s, i) => { const li = document.createElement('li'); li.className = 'voce'; li.innerHTML = `<button type="button" aria-expanded="false"><span>${s.nome}</span></button><div class="voce__c"><div><img src="media/disco-${s.id}.webp" alt="" width="900" height="900" loading="lazy"><p>${s.t}</p><p class="nota">${s.d}</p></div></div>`; li.firstChild.addEventListener('click', () => { if (moto) moto(i); else scegli(i); }); lista.append(li); voci.push(li);
    const d = document.createElement('div'); d.className = 'disco'; d.innerHTML = `<img src="media/disco-${s.id}.webp" alt="" width="900" height="900" loading="lazy">`; d.style.setProperty('--i', i); ruota.append(d); });
  const dischi = [...ruota.children];
  const posa = () => dischi.forEach((d, i) => { const g = (i * 90 - gira.a); d.style.transform = `rotate(${g}deg) translateX(calc(var(--rr) * -1)) rotate(${-g * 0.35}deg) scale(${(1 - Math.min(1, Math.abs(((g + 540) % 360) - 180) / 90) * 0.42).toFixed(3)})`; });
  function scegli(i, subito) { if (i === qui) return; qui = i; voci.forEach((v, k) => { v.classList.toggle('on', k === i); v.firstChild.setAttribute('aria-expanded', String(k === i)); }); gsap.to(gira, { a: i * 90, duration: subito ? 0 : 1.5, ease: 'expo.out', overwrite: true, onUpdate: posa, onComplete: posa }); }
  posa(); scegli(0, true);

  /* scuole */
  const gradi = $('#gradi'), chiavi = Object.keys(SCUOLE);
  function grado(k, muovi) { const s = SCUOLE[k]; [...gradi.children].forEach((b, i) => b.setAttribute('aria-pressed', String(chiavi[i] === k))); $('#arg').textContent = s.arg; $('#programma').innerHTML = s.p.map(([h, t]) => `<li><b>${h}</b><span>${t}</span></li>`).join(''); if (muovi && !reducedMotion) gsap.from('#programma li', { x: 26, opacity: 0, duration: 0.6, stagger: 0.07, ease: 'power3.out' }); }
  chiavi.forEach((k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = SCUOLE[k].nome; b.addEventListener('click', () => grado(k, true)); gradi.append(b); }); grado('primaria');

  /* la sera scelta: posizioni calcolate davvero */
  const data = $('#data'), pian = $('#pianeti'), mData = $('#mData'), oggi = new Date(), CORPI = [['luna', 'Luna', 13], ['venere', 'Venere', 6], ['marte', 'Marte', 6.4], ['giove', 'Giove', 9], ['saturno', 'Saturno', 15]];
  CORPI.forEach(([id]) => { const d = document.createElement('div'); d.className = 'pianeta'; d.innerHTML = id === 'luna' ? '<canvas width="240" height="240"></canvas>' : id === 'venere' ? '<i></i>' : `<img src="media/${id === 'saturno' ? 'saturno-p' : id}.webp" alt="" loading="lazy">`; d.dataset.c = id; pian.append(d); });
  const imL = new Image(); imL.src = 'media/luna.webp'; imL.onload = () => faseLuna();
  let fase = { luce: 0.5, cresce: true };
  function faseLuna() { const c = pian.firstChild.firstChild, x = c.getContext('2d', { willReadFrequently: true }); if (!imL.complete || !imL.naturalWidth) return; x.clearRect(0, 0, 240, 240); x.drawImage(imL, 0, 0, 240, 240); const im = x.getImageData(0, 0, 240, 240), D = im.data, k = 1 - 2 * fase.luce; for (let j = 0; j < 240; j++) for (let i = 0; i < 240; i++) { const u = (i - 119.5) / 119, v = (j - 119.5) / 119, w = Math.sqrt(Math.max(0, 1 - v * v)); if (w < 0.01) continue; const q = (fase.cresce ? u : -u) / w; const l = clamp((q - k) * 6 + 0.5); const o = (j * 240 + i) * 4, m = 0.1 + 1.45 * l; D[o] = Math.min(255, D[o] * m * 1.02); D[o + 1] = Math.min(255, D[o + 1] * m); D[o + 2] = Math.min(255, D[o + 2] * m * 0.94); } x.putImageData(im, 0, 0); }
  function sera() {
    if (!data.value) return; const [y, m, g] = data.value.split('-').map(Number); let t = Date.UTC(y, m - 1, g, 15); const altS = (ms) => { const d = giorni(ms); return altaz(per(orizzonte(d), corpo('sole', d))).alt; };
    while (altS(t) > -0.8) t += 3e5; t += 54e5; const d = giorni(t), Q = orizzonte(d); fase = luna(d); faseLuna();
    const r = CORPI.map(([id, nome, l]) => ({ id, nome, l, ...altaz(per(Q, corpo(id, d))) })), su = r.filter((c) => c.alt > 6 && !(c.id === 'luna' && fase.luce < 0.02));
    [...pian.children].forEach((e, i) => { const c = r[i], v = su.includes(c); let az = c.az - 180; const nord = Math.abs(az) > 90; const x = 50 - Math.sin(clamp(az, -90, 90) * Math.PI / 180) * -1 * 43 * Math.cos(c.alt * Math.PI / 180), h = Math.sin(c.alt * Math.PI / 180); e.style.width = `${c.l}%`; e.classList.toggle('via', !v); e.style.left = `${x}%`; e.style.bottom = `${7.5 + h * 78}%`; e.style.opacity = v ? (nord ? 0.55 : 1) : 0; });
    const p = Math.round(fase.luce * 100), ora = new Date(t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' }), giorno = new Date(t).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Rome' }), lu = su.find((c) => c.id === 'luna'), al = su.filter((c) => c.id !== 'luna');
    $('#riassunto').textContent = `${giorno[0].toUpperCase()}${giorno.slice(1)}, alle ${ora}. ${!lu ? 'La Luna non c’è: è la sera giusta per la Via Lattea e gli ammassi.' : p > 85 ? 'La Luna è quasi piena e illumina tutto: si guardano lei e i pianeti.' : 'La Luna è di taglio: i crateri si vedono in rilievo.'}${al.length ? '' : ' Nessun pianeta è alto abbastanza: si puntano stelle doppie e nebulose.'}`;
    $('#visibili').innerHTML = su.map((c) => `<li><b>${c.nome}</b><span>${c.id === 'luna' ? `illuminata al ${p}%, ` : ''}${Math.round(c.alt)}° di altezza, verso ${verso(c.az)}</span></li>`).join(''); mData.value = data.value;
  }
  const sposta = (n) => { const d = new Date(`${data.value || iso(oggi)}T12:00:00`); d.setDate(d.getDate() + n); data.value = iso(d); sera(); };
  data.value = iso(oggi); data.addEventListener('change', sera); $('#ieri').addEventListener('click', () => sposta(-1)); $('#domani').addEventListener('click', () => sposta(1)); sera(); void LUOGO;

  /* le dieci figure in piccolo */
  const mappa = $('#mappa'), pezzi = {};
  Object.entries(FIGURE).forEach(([id, f]) => { const v = f.s.map((s) => [Math.cos(s[1]) * Math.cos(s[0]), Math.cos(s[1]) * Math.sin(s[0]), Math.sin(s[1])]), c = [0, 1, 2].map((k) => v.reduce((a, x) => a + x[k], 0) / v.length), m = Math.hypot(...c), F = c.map((x) => x / m), l = Math.hypot(F[0], F[1]), E = [-F[1] / l, F[0] / l, 0], N = [-F[2] * E[1], F[2] * E[0], F[0] * E[1] - F[1] * E[0]], p = v.map((x) => [-(x[0] * E[0] + x[1] * E[1]), -(x[0] * N[0] + x[1] * N[1] + x[2] * N[2])]), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), w = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2, q = p.map(([x, y]) => [50 + (x - cx) / w * 78, 50 + (y - cy) / w * 78]);
    const d = document.createElement('figure'); d.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${f.l.map(([a, b]) => `<path pathLength="1" d="M${q[a].map((n) => n.toFixed(1)).join(' ')}L${q[b].map((n) => n.toFixed(1)).join(' ')}"/>`).join('')}${q.map((z, i) => `<circle cx="${z[0].toFixed(1)}" cy="${z[1].toFixed(1)}" r="${Math.max(1.7, 4.6 - f.s[i][2] * 0.6).toFixed(1)}"/>`).join('')}</svg><figcaption>${STORIE[id][0]}</figcaption>`; mappa.append(d); pezzi[id] = d; });
  const accendi = (id) => { pezzi[id].classList.add('accesa'); const n = mie.size; $('#mappaT').textContent = n === 10 ? 'Dieci costellazioni su dieci: hai unito tutta la notte.' : `Hai unito ${n} ${n === 1 ? 'costellazione' : 'costellazioni'} su dieci. Le altre ti aspettano in cupola.`; };

  /* modulo dimostrativo */
  const modulo = $('#modulo'), esito = $('#esito'); mData.min = data.min = iso(oggi);
  modulo.addEventListener('submit', (e) => { e.preventDefault(); const ko = [...modulo.elements].find((x) => x.willValidate && !x.checkValidity()); $$('#modulo [aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid')); if (ko) { ko.setAttribute('aria-invalid', 'true'); esito.textContent = ko.type === 'email' ? 'Controlla l’email: serve un indirizzo completo.' : `Manca un dato: ${document.querySelector(`label[for="${ko.id}"]`).textContent.toLowerCase()}.`; ko.focus(); return; } esito.textContent = `Fatto, ${$('#mNome').value.trim()}. In un sito vero la richiesta partirebbe adesso; qui non è stato inviato nulla.`; });

  return {
    accendi,
    ferma() { Object.keys(FIGURE).forEach((id) => { pezzi[id].classList.add('accesa'); }); $('#mappaT').textContent = 'Le dieci costellazioni che si riconoscono in una notte di fine agosto.'; },
    viva() {
      if (!isMobile) { // la ruota segue lo scroll, un quarto di giro per spettacolo
        const T = ScrollTrigger.create({ trigger: '#spettacoli', start: 'top top', end: 'bottom bottom', onUpdate: (s) => { if (!T.salto) scegli(Math.min(3, Math.floor(s.progress * 4))); } });
        moto = (i) => { T.salto = true; scegli(i); vaiA_y(T.start + (T.end - T.start) * ((i + 0.5) / 4)); setTimeout(() => { T.salto = false; }, 1500); };
      }
      // la testata prende la tinta della sezione che le passa sotto
      for (const [q, f, t] of [['.cupola', '#ffd58a', '#0c2630'], ['.scuole', '#cfe3e6', '#0c2630'], ['.tele', '#0d3543', '#eef4f1'], ['.visita', '#0d3543', '#eef4f1'], ['.prenota', '#08161d', '#eef4f1']]) ScrollTrigger.create({ trigger: q, start: 'top 60px', end: 'bottom 60px', onToggle: (e) => { if (e.isActive) { document.documentElement.style.setProperty('--testa', f); document.documentElement.style.setProperty('--testaT', t); } } });
      gsap.fromTo('.scuole__f', { clipPath: 'ellipse(38% 30% at 50% 100%)' }, { clipPath: 'ellipse(120% 118% at 50% 100%)', ease: 'none', scrollTrigger: { trigger: '.scuole', start: 'top 85%', end: 'top 5%', scrub: 0.6 } });
      gsap.fromTo('.scuole__f img', { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.scuole', start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.from('#programma li', { x: 40, opacity: 0, duration: 0.8, stagger: 0.09, ease: 'power3.out', scrollTrigger: { trigger: '#programma', start: 'top 85%' } });
      gsap.fromTo('.tele__f img', { yPercent: -9 }, { yPercent: 9, ease: 'none', scrollTrigger: { trigger: '.tele__f', start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.from('.volta svg path', { opacity: 0, y: 40, duration: 1.2, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: '.sera', start: 'top 70%' } });
      gsap.from('.pianeta', { scale: 0, duration: 1.1, stagger: 0.09, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.volta', start: 'top 70%' } });
      gsap.utils.toArray('.visita dl > div').forEach((d) => gsap.from(d, { '--k': 0, y: 34, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: d, start: 'top 90%' } }));
      gsap.from('.mappa figure', { opacity: 0, scale: 0.6, duration: 0.8, stagger: 0.05, ease: 'power3.out', scrollTrigger: { trigger: '.mappa', start: 'top 85%' } });
      function vaiA_y(y) { vaiA(y); }
    },
  };
}
