// Partite a quattro: calendario dei posti liberi, campo con chi c'è già, profilo del giocatore e notifiche.
// I dati arrivano dalle funzioni in netlify/functions; qui non si decide niente, si mostra e si chiede.
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LATI = { destra: 'Lato destro', sinistra: 'Lato sinistro', entrambi: 'Destra o sinistra' };
const MANI = { destro: 'Destro', mancino: 'Mancino' };
const LIVELLI = ['', 'Principiante', 'Intermedio', 'Avanzato', 'Agonista'];
const latoPosto = (i) => (i % 2 ? 'destra' : 'sinistra'); // posti pari a sinistra, dispari a destra
const SCHERMO = [3, 2, 0, 1]; // ordine sullo schermo: chi sta di là vede la sua destra alla nostra sinistra
const breve = new Intl.DateTimeFormat('it-IT', { weekday: 'short', timeZone: 'UTC' });
const lungo = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const quel = (g) => new Date(`${g}T12:00:00Z`);
const fino = (ora, min) => { const [h, m] = ora.split(':').map(Number), t = h * 60 + m + min; return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
const liberi = (p) => p.posti.filter((x) => !x).length;
const quanti = (n) => (n === 0 ? 'Completo' : n === 4 ? '4 liberi' : n === 1 ? 'Manca 1' : `${n} liberi`);
const iniziali = (n) => String(n).trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
const SAGOMA = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="4.5"/><path d="M3 22c0-5 4-8 9-8s9 3 9 8z"/></svg>';
const sera = (ora) => ora >= '18:00';

async function chiama(metodo, via, dati) {
  let r;
  try { r = await fetch(`api/${via}`, { method: metodo, headers: dati ? { 'content-type': 'application/json' } : {}, body: dati ? JSON.stringify(dati) : undefined }); } catch { throw new Error('Non c’è connessione: riprova.'); }
  const j = await r.json().catch(() => null);
  if (!r.ok || !j) throw Object.assign(new Error(j?.errore ?? (r.status === 429 ? 'Troppi tentativi: aspetta un minuto e riprova.' : 'Il calendario non risponde: riprova tra poco.')), { stato: r.status });
  return j;
}

/** La foto si riduce a un quadrato di 256 pixel prima di partire: pesa poco e perde i dati di scatto. */
async function riduci(file) {
  const im = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const c = document.createElement('canvas'), l = Math.min(im.width, im.height);
  c.width = c.height = 256;
  c.getContext('2d').drawImage(im, (im.width - l) / 2, (im.height - l) * 0.4, l, l, 0, 0, 256, 256);
  return c.toDataURL('image/jpeg', 0.82);
}

export function partite({ lenis }) {
  const sez = $('#prenota'), dlg = $('#dlg');
  let D = null, giorno = null, filtro = 0, mioLivello = false, vista = null, attesa = null, scelto = null, foto = null, firma = '';

  /* ---------- pezzi ---------- */
  const chi = (x) => (x.o ? { nome: x.o, mano: x.m } : D.giocatori[x.g]);
  function ava(x) {
    const g = chi(x);
    if (x.o) return D.io ? `<span class="ava ava--ospite">${esc(iniziali(x.o))}</span>` : `<span class="ava ava--anonimo">${SAGOMA}</span>`;
    if (g.foto) return `<span class="ava"><img src="${esc(g.foto)}" alt="" width="256" height="256" loading="lazy" decoding="async"></span>`;
    return `<span class="ava ava--anonimo">${g.nascosto ? SAGOMA : esc(iniziali(g.nome))}</span>`;
  }
  const trova = (g, ora, campo) => D.giorni.find((d) => d.data === g)?.partite.find((p) => p.ora === ora && p.campo === campo);
  const dentro = (p) => !!D.io && p.posti.some((x) => x?.g === D.io.id);
  const adatta = (p) => p.posti.every((x) => !x || x.o || Math.abs(D.giocatori[x.g].livello - D.io.livello) <= 1);
  const passa = (p) => !p.iniziata && (!filtro || liberi(p) === filtro) && (!mioLivello || !D.io || adatta(p));

  /* ---------- la pagina ---------- */
  function disegnaIo() {
    const io = D.io, nuovi = D.avvisi.filter((a) => !a.letto).length;
    $('#io').innerHTML = io
      ? `<button type="button" class="io__chi" data-apri="profilo">${io.foto ? `<span class="ava"><img src="${esc(io.foto)}" alt="" width="256" height="256"></span>` : `<span class="ava ava--anonimo">${esc(iniziali(io.nome))}</span>`}<span><b>${esc(io.nome)}</b><small>${LATI[io.lato]}, ${MANI[io.mano].toLowerCase()}, ${LIVELLI[io.livello].toLowerCase()}</small></span></button>
         <button type="button" class="bott bott--vuoto" data-apri="avvisi">Notifiche${nuovi ? ` <i class="conta">${nuovi}<span class="solo-voce"> da leggere</span></i>` : ''}</button>`
      : `<p><b>Gioca con chi c’è già.</b> Crea il tuo profilo con foto, lato del campo e mano.</p>
         <button type="button" class="bott bott--blu" data-apri="iscrizione">Crea il profilo</button>
         <button type="button" class="bott bott--vuoto" data-apri="accesso">Accedi</button>`;
  }

  function disegnaMie() {
    const mie = D.io ? D.giorni.flatMap((g) => g.partite.filter((p) => !p.iniziata && dentro(p)).map((p) => ({ g: g.data, p }))) : [];
    const box = $('#mie');
    box.hidden = !mie.length;
    box.innerHTML = mie.length ? `<span>Le tue partite</span>${mie.map(({ g, p }) => `<button type="button" data-ora="${p.ora}" data-campo="${p.campo}" data-data="${g}"><b>${breve.format(quel(g))} ${quel(g).getUTCDate()}, ${p.ora}</b> campo ${p.campo}, ${liberi(p) ? (liberi(p) === 1 ? 'manca 1' : `mancano ${liberi(p)}`) : 'si gioca'}</button>`).join('')}` : '';
  }

  function disegnaGiorni() {
    $('#giorni').innerHTML = D.giorni.map((g, i) => {
      const aperte = g.partite.filter((p) => !p.iniziata && liberi(p) > 0 && liberi(p) < 4).length;
      return `<button type="button" data-giorno="${g.data}" aria-pressed="${g.data === giorno}" aria-label="${lungo.format(quel(g.data))}, ${aperte} partite da completare"><span>${i ? breve.format(quel(g.data)) : 'oggi'}</span><b>${quel(g.data).getUTCDate()}</b><small>${aperte} ${aperte === 1 ? 'aperta' : 'aperte'}</small></button>`;
    }).join('');
  }

  function disegnaFiltri() {
    $('#filtri').innerHTML = `<span>Posti liberi</span>${[0, 1, 2, 3, 4].map((n) => `<button type="button" data-filtro="${n}" aria-pressed="${filtro === n}">${n === 0 ? 'Tutti' : n === 1 ? '1 posto' : `${n} posti`}</button>`).join('')}
      ${D.io ? `<label class="filtri__liv"><input type="checkbox" data-livello${mioLivello ? ' checked' : ''}> solo il mio livello</label>` : ''}`;
  }

  function cella(p) {
    const n = liberi(p), mia = dentro(p), nomi = p.posti.filter(Boolean).map((x) => chi(x).nome);
    return `<button type="button" class="cella${mia ? ' cella--mia' : ''}" data-ora="${p.ora}" data-campo="${p.campo}" data-liberi="${n}" aria-label="Campo ${p.campo} alle ${p.ora}: ${n === 0 ? 'completo' : n === 1 ? '1 posto libero' : `${n} posti liberi`}${nomi.length ? `, con ${esc(nomi.join(', '))}` : ''}">
      <span class="mini" aria-hidden="true">${SCHERMO.map((i) => (p.posti[i] ? ava(p.posti[i]) : '<span class="ava ava--libero">+</span>')).join('')}</span>
      <span class="cella__t" aria-hidden="true"><span>Campo ${p.campo}</span><b>${quanti(n)}</b>${mia ? '<em>ci sei tu</em>' : p.segui ? '<em>la segui</em>' : ''}</span></button>`;
  }

  function disegnaOrari() {
    const P = D.giorni.find((g) => g.data === giorno).partite;
    const righe = D.orari.map((ora) => {
      const campi = P.filter((p) => p.ora === ora);
      if (!campi.some(passa)) return '';
      return `<div class="riga${sera(ora) ? ' sera' : ''}"><h3>${ora}<small>fino alle ${fino(ora, D.durata)}</small></h3><div class="riga__c">${campi.map((p) => (passa(p) ? cella(p) : '<span class="cella cella--no" aria-hidden="true"></span>')).join('')}</div></div>`;
    }).join('');
    $('#orari').innerHTML = righe || `<p class="vuoto">${P.every((p) => p.iniziata) ? 'Per oggi i campi hanno finito. Scegli un altro giorno.' : filtro ? `Nessun orario con ${filtro} ${filtro === 1 ? 'posto libero' : 'posti liberi'} in questo giorno: prova un altro giorno o togli il filtro.` : 'Nessuna partita del tuo livello in questo giorno.'}</p>`;
  }

  /* ---------- il foglio: partita, iscrizione, profilo, notifiche ---------- */
  const testa = (titolo, sotto = '') => `<div class="foglio__testa"><div><h3 id="dlgT">${titolo}</h3>${sotto ? `<p>${sotto}</p>` : ''}</div><button type="button" class="chiudi" data-chiudi aria-label="Chiudi">×</button></div>`;
  const esito = '<p class="esito" role="status"></p>';
  const seg = (nome, titolo, opz, val) => `<fieldset class="seg"><legend>${titolo}</legend><div>${opz.map(([k, t]) => `<label><input type="radio" name="${nome}" value="${k}"${String(k) === String(val) ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
  const scelte = (v) => seg('mano', 'Sei destro o mancino?', [['destro', 'Destro'], ['mancino', 'Mancino']], v?.mano ?? 'destro')
    + seg('lato', 'Lato del campo che preferisci', [['sinistra', 'Sinistra'], ['destra', 'Destra'], ['entrambi', 'Tutti e due']], v?.lato ?? 'entrambi')
    + seg('livello', 'Livello', LIVELLI.slice(1).map((t, i) => [i + 1, t]), v?.livello ?? 2);
  const campoFoto = (attuale) => `<label class="foto"><span class="ava" data-anteprima>${attuale ? `<img src="${esc(attuale)}" alt="">` : '+'}</span><span><b>La tua foto</b><small>Gli altri ti riconoscono in campo</small></span><input type="file" accept="image/*" data-foto></label>`;

  function vistaPartita() {
    const { data, ora, campo } = vista, p = trova(data, ora, campo);
    if (!p) return `${testa('Partita non più disponibile')}<p>Scegli un altro orario.</p>`;
    const n = liberi(p), io = D.io, ci = dentro(p);
    const posto = (i) => {
      const x = p.posti[i], lato = LATI[latoPosto(i)];
      if (!x) return `<button type="button" class="posto posto--libero" data-posto="${i}" aria-pressed="${scelto === i}"${p.iniziata ? ' disabled' : ''}><span class="ava ava--libero">+</span><b>${ci ? 'Libero' : 'Gioca qui'}</b><span>${lato}</span></button>`;
      const g = chi(x), tu = !!io && x.g === io.id;
      const sotto = x.o ? `ospite di ${esc(D.giocatori[x.di]?.nome ?? 'un iscritto')}` : `${LIVELLI[g.livello]}${g.esempio ? ' <i class="es">esempio</i>' : ''}${tu ? ' <i class="tu">tu</i>' : ''}`;
      return `<div class="posto${tu ? ' posto--tu' : ''}">${ava(x)}<b>${esc(g.nome)}</b><span>${lato}, ${MANI[g.mano].toLowerCase()}</span><small>${sotto}</small>${x.o && io && x.di === io.id && !p.iniziata ? `<button type="button" class="togli" data-togli="${i}">togli</button>` : ''}</div>`;
    };
    const libero = scelto !== null && !p.posti[scelto] && ci;
    return `${testa(lungo.format(quel(data)), `Dalle ${ora} alle ${fino(ora, D.durata)}, campo ${campo}`)}
      <p class="manca" data-liberi="${n}">${n === 0 ? 'Partita al completo: si gioca.' : n === 4 ? 'Campo libero: 4 posti.' : n === 1 ? 'Manca 1 giocatore.' : `Mancano ${n} giocatori.`}</p>
      <div class="terra${sera(ora) ? ' terra--sera' : ''}"><div class="terra__m">${posto(3)}${posto(2)}</div><div class="terra__rete" aria-hidden="true"></div><div class="terra__m">${posto(0)}${posto(1)}</div></div>
      ${libero ? `<form class="scelta" data-forma="amico"><p><b>Posto libero, ${LATI[latoPosto(scelto)].toLowerCase()}.</b></p><button type="button" class="bott bott--vuoto" data-sposta="${scelto}">Spostati qui</button>
        <label>Oppure porta un amico: come si chiama?<input name="nome" maxlength="24" autocomplete="off" required></label>${seg('mano', 'Con che mano gioca?', [['destro', 'Destro'], ['mancino', 'Mancino']], 'destro')}<button class="bott bott--blu" type="submit">Aggiungi l’amico</button></form>` : ''}
      ${esito}
      ${p.iniziata ? '' : `<div class="azioni">${ci ? '<button type="button" class="bott bott--vuoto" data-esci>Esci dalla partita</button>' : ''}<button type="button" class="bott bott--vuoto" data-segui="${p.segui ? 0 : 1}">${p.segui ? 'Non avvisarmi più' : 'Avvisami se cambia'}</button></div>`}
      ${io ? '' : '<p class="piccolo">Nome e foto degli iscritti si vedono dopo l’accesso.</p>'}`;
  }

  const schede = (quale) => `<div class="schede"><button type="button" data-apri="iscrizione" aria-pressed="${quale === 'iscrizione'}">Nuovo profilo</button><button type="button" data-apri="accesso" aria-pressed="${quale === 'accesso'}">Ho già un account</button></div>`;
  const VISTE = {
    partita: vistaPartita,
    iscrizione: () => `${testa('Il tuo profilo da giocatore', attesa ? 'Due righe e il posto è tuo.' : 'Serve per entrare nelle partite.')}${schede('iscrizione')}
      <form data-forma="iscrizione" novalidate>${campoFoto(null)}
        <label>Come vuoi comparire<input name="nome" maxlength="24" autocomplete="given-name" required></label>
        <label>Email<input name="email" type="email" autocomplete="email" required></label>
        <label>Password, almeno 8 caratteri<input name="password" type="password" minlength="8" maxlength="72" autocomplete="new-password" required></label>
        ${scelte(null)}
        <label class="consenso"><input type="checkbox" name="consenso"><span>Va bene che nome, foto, lato, mano e livello siano visibili agli altri iscritti. L’email serve solo per entrare. <button type="button" class="link" data-apri="dati">Come usiamo i dati</button></span></label>
        ${esito}<button class="bott bott--blu" type="submit">Crea il profilo</button></form>`,
    accesso: () => `${testa('Bentornato in campo')}${schede('accesso')}
      <form data-forma="accesso" novalidate><label>Email<input name="email" type="email" autocomplete="email" required></label>
        <label>Password<input name="password" type="password" autocomplete="current-password" required></label>${esito}<button class="bott bott--blu" type="submit">Accedi</button></form>`,
    profilo: () => `${testa('Il tuo profilo')}
      <form data-forma="profilo" novalidate>${campoFoto(D.io.foto)}<label>Come vuoi comparire<input name="nome" maxlength="24" value="${esc(D.io.nome)}" required></label>${scelte(D.io)}${esito}<button class="bott bott--blu" type="submit">Salva</button></form>
      <div class="azioni"><button type="button" class="bott bott--vuoto" data-uscita>Esci dall’account</button></div>
      <details class="cancella"><summary>Cancella l’account</summary><form data-forma="cancella" novalidate><p>Spariscono profilo, foto e i tuoi posti nelle partite. Non si torna indietro.</p><label>Scrivi la password per confermare<input name="password" type="password" autocomplete="current-password" required></label><button class="bott bott--rosso" type="submit">Cancella per sempre</button></form></details>`,
    avvisi: () => `${testa('Notifiche')}<div class="push" id="push"></div>${esito}
      ${D.avvisi.length ? `<ol class="avvisi">${D.avvisi.map((a) => `<li><button type="button" data-ora="${a.ora}" data-campo="${a.campo}" data-data="${a.data}"${a.letto ? '' : ' class="nuovo"'}${trova(a.data, a.ora, a.campo) ? '' : ' disabled'}>${esc(a.testo)}</button></li>`).join('')}</ol>` : '<p class="vuoto">Ancora niente. Entra in una partita, o tocca «Avvisami se cambia»: qui vedi chi arriva e chi se ne va.</p>'}`,
    dati: () => `${testa('Come usiamo i dati')}<div class="testo">
      <p>Questo è un club dimostrativo, ma i profili che crei vengono salvati davvero, nell’archivio privato del sito (Netlify).</p>
      <p><b>Cosa conserviamo:</b> email, password cifrata (non leggibile), nome, foto se la carichi, lato, mano, livello, le partite in cui entri e le notifiche.</p>
      <p><b>Chi vede cosa:</b> nome, foto, lato, mano e livello li vedono gli iscritti; chi non ha l’accesso vede solo lato, mano e livello. L’email non la vede nessun giocatore.</p>
      <p><b>Cancellare:</b> dal tuo profilo, «Cancella l’account». Usiamo un solo cookie, per tenerti collegato.</p></div>`,
  };

  function disegnaDlg() {
    foto = null;
    dlg.innerHTML = `<div class="foglio__in" data-lenis-prevent>${VISTE[vista.tipo]()}</div>`;
    if (vista.tipo === 'avvisi') disegnaPush();
  }
  function apri(v) {
    vista = v; scelto = null;
    disegnaDlg();
    if (!dlg.open) { dlg.showModal(); lenis?.stop(); }
    dlg.firstChild.scrollTop = 0;
    if (v.tipo === 'avvisi' && D.avvisi.some((a) => !a.letto)) chiama('POST', 'letti', {}).then(ricevi).catch(() => {});
  }
  dlg.addEventListener('close', () => { vista = null; attesa = null; lenis?.start(); });
  const dico = (testo, bene) => { const e = $('.esito', dlg); if (e) { e.textContent = testo; e.classList.toggle('bene', !!bene); e.scrollIntoView({ block: 'nearest' }); } };

  /* ---------- dati ---------- */
  function ridisegna() {
    const a = document.activeElement, chiave = a && (sez.contains(a) || dlg.contains(a)) && Object.entries(a.dataset).map(([k, v]) => `[data-${k}="${v}"]`).join('');
    const radice = chiave && (dlg.contains(a) ? dlg : sez);
    disegnaIo(); disegnaMie(); disegnaGiorni(); disegnaFiltri(); disegnaOrari();
    // i moduli in compilazione non si toccano
    if (dlg.open && ['partita', 'avvisi'].includes(vista?.tipo) && !dlg.querySelector('form.scelta :focus')) disegnaDlg();
    if (chiave) $(chiave, radice)?.focus({ preventScroll: true });
  }
  function ricevi(nuovo) {
    D = nuovo;
    if (!D.giorni.some((g) => g.data === giorno)) giorno = (D.giorni.find((g) => g.partite.some((p) => !p.iniziata)) ?? D.giorni[0]).data;
    const f = JSON.stringify({ ...D, adesso: 0 });
    if (f !== firma) { firma = f; ridisegna(); }
  }
  const aggiorna = () => chiama('GET', 'calendario').then(ricevi).catch((e) => { if (!D) $('#orari').innerHTML = `<p class="vuoto">${esc(e.message)} <button type="button" class="link" data-riprova>Riprova</button></p>`; });

  async function fai(bottone, fn) {
    if (bottone) bottone.disabled = true;
    try { await fn(); } catch (e) { if (e.stato === 409) await aggiorna(); dico(e.message); } finally { if (bottone?.isConnected) bottone.disabled = false; }
  }
  const qui = () => ({ data: vista.data, ora: vista.ora, campo: vista.campo });
  async function entra(dove, pos) {
    const nuovo = await chiama('POST', 'posto', { ...dove, pos });
    scelto = null; ricevi(nuovo);
    const p = trova(dove.data, dove.ora, dove.campo);
    dico(liberi(p) ? 'Sei in partita. Ti avvisiamo quando arrivano gli altri.' : 'Sei in partita ed è al completo: si gioca.', true);
  }
  async function dopoAccesso() {
    ricevi(await chiama('GET', 'calendario'));
    const da = attesa; attesa = null;
    if (!da) return dlg.close();
    apri({ tipo: 'partita', ...da.dove });
    if (da.segui) { ricevi(await chiama('POST', 'segui', { ...da.dove, attivo: true })); dico('Ti avvisiamo quando cambia qualcosa.', true); } else await entra(da.dove, da.pos);
  }

  /* ---------- notifiche sul dispositivo ---------- */
  const sistema = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const iscrizione = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
  async function disegnaPush() {
    const box = $('#push', dlg);
    if (!box) return;
    if (/iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone) { box.innerHTML = '<p>Su iPhone le notifiche arrivano se aggiungi il sito alla schermata Home (Condividi, poi «Aggiungi alla schermata Home») e lo apri da lì.</p>'; return; }
    if (!sistema()) { box.innerHTML = '<p>Questo browser non riceve notifiche: le trovi comunque qui.</p>'; return; }
    const attive = !!(await iscrizione().catch(() => null));
    if (!box.isConnected) return;
    box.innerHTML = attive ? '<p><b>Notifiche attive su questo dispositivo.</b></p><button type="button" class="bott bott--vuoto" data-push="0">Disattiva</button>' : '<p>Fatti avvisare anche a pagina chiusa quando la tua partita si riempie.</p><button type="button" class="bott bott--blu" data-push="1">Attiva le notifiche</button>';
  }
  async function spegniPush() {
    if (!sistema()) return;
    const s = await iscrizione().catch(() => null);
    if (s) { await chiama('DELETE', 'push', { endpoint: s.endpoint }).catch(() => {}); await s.unsubscribe().catch(() => {}); }
  }
  async function accendiPush() {
    if ((await Notification.requestPermission()) !== 'granted') throw new Error('Il browser non ha dato il permesso: controlla le impostazioni delle notifiche.');
    await navigator.serviceWorker.register('sw.js');
    const reg = await navigator.serviceWorker.ready, { chiave } = await chiama('GET', 'chiave-push');
    const byte = Uint8Array.from(atob(chiave.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: byte }).catch(() => { throw new Error('Su questo dispositivo le notifiche non si sono attivate.'); });
    await chiama('POST', 'push', { iscrizione: s.toJSON() });
  }

  /* ---------- tocchi ---------- */
  function tocco(e) {
    const b = e.target.closest('button');
    if (e.target === dlg) return dlg.close(); // tocco fuori dal foglio
    if (!b || b.disabled) return;
    const d = b.dataset;
    if ('riprova' in d) return aggiorna();
    if (!D) return;
    if ('giorno' in d) { giorno = d.giorno; return ridisegna(); }
    if ('filtro' in d) { filtro = +d.filtro; return ridisegna(); }
    if ('ora' in d) return apri({ tipo: 'partita', data: d.data ?? giorno, ora: d.ora, campo: +d.campo });
    if ('apri' in d) return apri({ tipo: d.apri });
    if ('chiudi' in d) return dlg.close();
    if ('posto' in d) {
      if (!D.io) { attesa = { dove: qui(), pos: +d.posto }; return apri({ tipo: 'iscrizione' }); }
      if (dentro(trova(vista.data, vista.ora, vista.campo))) { scelto = +d.posto; disegnaDlg(); $('form.scelta', dlg)?.scrollIntoView({ block: 'nearest' }); return $('[data-sposta]', dlg)?.focus({ preventScroll: true }); }
      return fai(b, () => entra(qui(), +d.posto));
    }
    if ('sposta' in d) return fai(b, async () => { scelto = null; ricevi(await chiama('POST', 'posto', { ...qui(), pos: +d.sposta })); disegnaDlg(); });
    if ('togli' in d) return fai(b, async () => ricevi(await chiama('DELETE', 'posto', { ...qui(), pos: +d.togli })));
    if ('esci' in d) return fai(b, async () => { scelto = null; ricevi(await chiama('DELETE', 'posto', qui())); dico('Sei uscito: il posto torna libero.', true); });
    if ('segui' in d) {
      if (!D.io) { attesa = { dove: qui(), segui: true }; return apri({ tipo: 'iscrizione' }); }
      return fai(b, async () => { ricevi(await chiama('POST', 'segui', { ...qui(), attivo: d.segui === '1' })); dico(d.segui === '1' ? 'Ti avvisiamo quando cambia qualcosa.' : 'Non ti avvisiamo più.', true); });
    }
    if ('uscita' in d) return fai(b, async () => { await spegniPush(); await chiama('POST', 'uscita', {}); dlg.close(); mioLivello = false; await aggiorna(); });
    if ('push' in d) return fai(b, async () => { if (d.push === '1') await accendiPush(); else await spegniPush(); await disegnaPush(); });
  }
  sez.addEventListener('click', tocco);
  dlg.addEventListener('click', tocco);
  sez.addEventListener('change', (e) => { if (e.target.matches('[data-livello]')) { mioLivello = e.target.checked; ridisegna(); } });
  dlg.addEventListener('change', async (e) => {
    if (!e.target.matches('[data-foto]') || !e.target.files[0]) return;
    try { foto = await riduci(e.target.files[0]); $('[data-anteprima]', dlg).innerHTML = `<img src="${foto}" alt="La foto scelta">`; dico(''); } catch { foto = null; dico('Questa foto non si apre: scegline un’altra (JPG o PNG).'); }
  });
  dlg.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target, v = Object.fromEntries(new FormData(f)), tipo = f.dataset.forma, b = e.submitter;
    const manca = [...f.querySelectorAll('input[required]')].find((i) => !i.value.trim());
    if (manca) { manca.setAttribute('aria-invalid', 'true'); manca.focus(); return dico('Compila i campi che mancano.'); }
    fai(b, async () => {
      if (tipo === 'amico') { const pos = scelto; const nuovo = await chiama('POST', 'ospite', { ...qui(), pos, nome: v.nome, mano: v.mano }); scelto = null; f.remove(); ricevi(nuovo); return dico('Amico aggiunto.', true); }
      if (tipo === 'iscrizione') { await chiama('POST', 'iscrizione', { ...v, consenso: !!v.consenso, foto }); return dopoAccesso(); }
      if (tipo === 'accesso') { await chiama('POST', 'accesso', v); return dopoAccesso(); }
      if (tipo === 'profilo') { ricevi(await chiama('PUT', 'io', { ...v, foto })); return dico('Profilo salvato.', true); }
      if (tipo === 'cancella') { await spegniPush(); await chiama('DELETE', 'io', v); dlg.close(); mioLivello = false; await aggiorna(); }
    });
  });

  /* ---------- aggiornamento: ogni mezzo minuto, solo se qualcuno sta guardando ---------- */
  let visto = false;
  new IntersectionObserver(([x]) => { visto = x.isIntersecting; if (visto && D) aggiorna(); }).observe(sez);
  setInterval(() => { if ((visto || dlg.open) && !document.hidden) aggiorna(); }, 30_000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && visto) aggiorna(); });
  aggiorna();
}
