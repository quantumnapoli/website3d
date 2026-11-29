// Artigian — richiesta informazioni: prepara un'email per l'indirizzo ufficiale (nessun dato inviato dal sito).
import { quote, thumb, root, toast } from './common.js';

const EMAIL = 'info@gelartigian.it';
const form = document.querySelector('[data-request]');
const list = form.querySelector('[data-request-list]');
const empty = form.querySelector('[data-request-empty]');
const err = form.querySelector('[data-request-error]');

// arrivo da una scheda: ?prodotto=slug aggiunge il prodotto alla lista
const pre = new URLSearchParams(location.search).get('prodotto');
if (pre && !quote.has(pre)) {
  fetch(`${root}data/index.json`).then((r) => r.json()).then((all) => {
    const p = all.find((x) => x.s === pre);
    if (p) quote.add({ s: p.s, n: p.n, c: p.c });
  }).catch(() => {});
}

function render() {
  list.innerHTML = quote.list.map((x) => `<li><img src="${thumb(x.s)}" alt="" width="64" height="56" loading="lazy"><a href="${root}prodotti/${x.s}/">${x.n}<small>${x.c}</small></a><button type="button" data-remove="${x.s}" aria-label="Rimuovi ${x.n}">×</button></li>`).join('');
  empty.hidden = quote.list.length > 0;
}
window.addEventListener('quote:change', render);
render();

function compose() {
  const d = Object.fromEntries(new FormData(form));
  const lines = [
    'Buongiorno,',
    '',
    `vorrei ricevere informazioni sui prodotti Artigian${d.catalogo ? ' e sull’intero catalogo' : ''}.`,
    '',
  ];
  if (quote.list.length) {
    lines.push('Prodotti di interesse:');
    quote.list.forEach((x) => lines.push(`- ${x.n} (${x.c})`));
    lines.push('');
  }
  if (d.messaggio) lines.push(d.messaggio.trim(), '');
  lines.push(`${d.nome}`, `${d.azienda} — ${d.tipo}${d.citta ? ', ' + d.citta : ''}`, d.email, d.telefono || '');
  return { subject: `Richiesta informazioni — ${d.azienda || 'professionista'}`, body: lines.join('\n').trim() };
}

function validate() {
  let ok = true;
  form.querySelectorAll('[required]').forEach((el) => {
    const bad = !el.value.trim() || (el.type === 'email' && !/^\S+@\S+\.\S+$/.test(el.value));
    el.setAttribute('aria-invalid', String(bad));
    if (bad && ok) { el.focus(); ok = false; }
  });
  err.hidden = ok;
  err.textContent = ok ? '' : 'Compila nome, attività ed email (valida) per preparare la richiesta.';
  return ok;
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validate()) return;
  const { subject, body } = compose();
  location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  toast('Si apre il tuo programma di posta');
});
form.querySelector('[data-copy]').addEventListener('click', async () => {
  if (!validate()) return;
  const { subject, body } = compose();
  try { await navigator.clipboard.writeText(`A: ${EMAIL}\nOggetto: ${subject}\n\n${body}`); toast('Testo copiato: incollalo in una email'); } catch { toast('Copia non disponibile su questo browser'); }
});
