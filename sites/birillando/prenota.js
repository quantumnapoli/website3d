// Prenotazione dimostrativa: si sceglie, si legge il riepilogo, non parte nessun dato.
export function prenota({ gsap, ridotto }) {
  const $ = (s) => document.querySelector(s), f = $('#prenota'), fila = $('#fila'), esito = $('#preEsito'), quante = $('#quante');
  const g = $('#preGiorno'), oggi = new Date(); let n = 4;
  for (let i = 1; i <= 7; i++) { const d = new Date(oggi); d.setDate(d.getDate() + i);
    const lungo = d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }), l = document.createElement('label');
    l.innerHTML = `<input type="radio" name="giorno" value="${lungo}"${i === 1 ? ' checked' : ''}><span aria-label="${lungo}"><small>${d.toLocaleDateString('it-IT', { weekday: 'short' })}</small>${d.getDate()}</span>`; g.append(l); }
  const birillo = document.querySelector('.birillo');
  const conta = (v) => { const prima = n; n = Math.min(12, Math.max(1, v)); quante.textContent = n; $('#meno').disabled = n === 1; $('#piu').disabled = n === 12;
    while (fila.children.length < n) { const b = birillo.cloneNode(true); fila.append(b); if (!ridotto && prima !== n) gsap.from(b, { y: -30, rotate: 25, duration: 0.45, ease: 'bounce.out' }); }
    while (fila.children.length > n) fila.lastChild.remove(); };
  conta(4); $('#meno').addEventListener('click', () => conta(n - 1)); $('#piu').addEventListener('click', () => conta(n + 1));
  // in cattura sul documento: il salto alla sezione ferma l'evento sul link
  document.addEventListener('click', (e) => { const a = e.target.closest?.('[data-tipo]'); if (!a) return; const r = f.querySelector(`input[value="${a.dataset.tipo}"]`); if (r) r.checked = true; if (n < 6) conta(a.dataset.tipo === 'Compleanno' ? 10 : 6); }, true);
  f.addEventListener('submit', (e) => { e.preventDefault(); const d = new FormData(f), piste = Math.ceil(n / 6);
    esito.textContent = `${d.get('tipo')}: ${n} ${n === 1 ? 'persona' : 'persone'}, ${piste === 1 ? 'una pista' : 'due piste vicine'}, ${d.get('giorno')} ${d.get('ora')}. È una prova: nessun dato è stato inviato.`; esito.classList.add('fatto');
    if (!ridotto) gsap.fromTo(fila.children, { rotate: 0, y: 0 }, { rotate: 82, y: 8, duration: 0.35, stagger: 0.05, ease: 'power2.in', yoyo: true, repeat: 1, repeatDelay: 0.5, transformOrigin: '50% 95%' }); });
}
