// Ileven — console SQL in sola lettura: il sito interrogabile come un database.
// I dati arrivano dal DOM della pagina (aree, partner, metodo, storia): un'unica fonte, niente da tenere allineato.

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

function tables() {
  return {
    servizi: {
      cols: ['id', 'area', 'tipo'],
      rows: $$('#servizi [role="tab"]').map((t, i) => {
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        return [String(i + 1).padStart(2, '0'), txt(t).replace(/^\d+\s*/, ''), txt($('.area__badge', panel)).toLowerCase()];
      }),
    },
    tecnologie: {
      cols: ['area', 'tecnologia'],
      rows: $$('#servizi [role="tab"]').flatMap((t) => {
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        const area = txt(t).replace(/^\d+\s*/, '');
        return $$('.area__tech li', panel).map((li) => [area, txt(li)]);
      }),
    },
    partner: {
      cols: ['nome', 'focus', 'sito'],
      rows: $$('#partner .partner').map((p) => [$('.partner__logo', p).alt, txt($('.partner__line', p)), txt($('.partner__link', p)).replace(' (si apre in una nuova scheda)', '')]),
    },
    metodo: {
      cols: ['n', 'fase', 'in italiano'],
      rows: $$('#metodo .step').map((s) => [txt($('.step__n', s)), txt($('h3', s)), txt($('.step__it', s))]),
    },
    storia: {
      cols: ['anno', 'evento'],
      rows: $$('.timeline li').map((li) => [txt($('b', li)), txt($('span', li))]),
    },
    contatti: {
      cols: ['canale', 'valore'],
      rows: [['email', 'info@ileven.net'], ['pec', 'ileven@lineapec.it'], ['sede', 'Via Francesco Arnaldi 88, Napoli'], ['hosting', 'ileven.cloud'], ['modulo', '→ digita: contatti']],
    },
  };
}

// tabella ASCII con larghezze calcolate; le celle lunghe vanno a capo per restare leggibili
function render({ cols, rows }) {
  const max = window.innerWidth < 600 ? 22 : 46;
  const wrap = (s) => { const out = []; let line = ''; for (const w of String(s).split(' ')) { if ((line + ' ' + w).trim().length > max) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); } out.push(line); return out; };
  const cells = rows.map((r) => r.map(wrap));
  const w = cols.map((c, i) => Math.max(c.length, ...cells.map((r) => Math.max(...r[i].map((l) => l.length)))));
  const sep = '+' + w.map((n) => '-'.repeat(n + 2)).join('+') + '+';
  const row = (vals) => '| ' + vals.map((v, i) => v.padEnd(w[i])).join(' | ') + ' |';
  const lines = [sep, row(cols), sep];
  cells.forEach((r) => { const h = Math.max(...r.map((c) => c.length)); for (let k = 0; k < h; k++) lines.push(row(r.map((c) => c[k] || ''))); });
  lines.push(sep, `(${rows.length} ${rows.length === 1 ? 'riga' : 'righe'})`);
  return lines.join('\n');
}

const HELP = `Comandi disponibili:
  show tables;                        elenca le tabelle
  select * from servizi;              le sei aree di competenza
  select * from servizi where tipo = 'competenza diretta';
  select * from tecnologie;           le piattaforme, area per area
  select * from partner;              il network
  select * from metodo;               i cinque passaggi
  select * from storia;               dal 2005 a oggi
  select * from contatti;             come raggiungerci
  call failover();                    simula un guasto sul primario
  vai <sezione>                       servizi, ecosistema, metodo, partner, contatti
  scheda <area>                       apre una scheda: 01…06, dati, sicurezza…
  contatti                            apre il modulo di contatto
  scorciatoie on | off                tasti 1–7 (capitoli), S (suono), / (console)
  clear  ·  exit`;

const SECTIONS = { home: '#top', 'chi-siamo': '#chi-siamo', chi: '#chi-siamo', servizi: '#servizi', ecosistema: '#ecosistema', metodo: '#metodo', partner: '#partner', prossimo: '#prossimo', contatti: '#contatti' };
const COMPLETIONS = ['help', 'show tables;', 'select * from servizi;', 'select * from tecnologie;', 'select * from partner;', 'select * from metodo;', 'select * from storia;', 'select * from contatti;', 'call failover();', 'select version();', 'select now();', 'vai servizi', 'vai ecosistema', 'vai metodo', 'vai partner', 'vai contatti', 'scheda 01', 'scheda dati', 'contatti', 'scorciatoie off', 'scorciatoie on', 'clear', 'exit'];

export function createConsole({ onFailover, goTo, onOpen, onClose, sound, keysOn = () => true, setKeys = () => {}, openSheet = () => false }) {
  const dlg = $('[data-console]');
  const out = $('[data-console-out]', dlg);
  const input = $('[data-console-in]', dlg);
  const form = $('[data-console-form]', dlg);
  let opener = null, history = [], hIdx = -1, booted = false;

  const print = (text, cls = '') => {
    const pre = document.createElement('pre');
    if (cls) pre.className = cls;
    pre.textContent = text;
    out.appendChild(pre);
    out.scrollTop = out.scrollHeight;
    // ogni riga entra come se arrivasse dal server
    if (window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches) window.gsap.from(pre, { x: -10, autoAlpha: 0, duration: 0.4, ease: 'expo.out' });
    // ogni riga stampata ha la sua voce: comando, errore, oppure un flusso di dati lungo quanto il risultato
    if (!sound) return;
    if (cls === 'is-cmd') sound.enter();
    else if (cls === 'is-err') sound.error();
    else sound.output(text.split('\n').length);
  };

  function run(raw) {
    const cmd = raw.trim();
    if (!cmd) return;
    print(`ileven=# ${cmd}`, 'is-cmd');
    history.unshift(cmd); hIdx = -1;
    const q = cmd.toLowerCase().replace(/;+\s*$/, '').replace(/\s+/g, ' ').trim();
    const T = tables();

    if (q === 'help' || q === '\\?' || q === '?') return print(HELP);
    if (q === 'clear' || q === 'cls') { out.innerHTML = ''; sound && sound.clear(); return; }
    if (q === 'exit' || q === 'quit' || q === '\\q') return close();
    if (q === 'show tables' || q === '\\dt') return print(render({ cols: ['tabella', 'righe'], rows: Object.entries(T).map(([k, v]) => [k, String(v.rows.length)]) }));
    if (q === 'select version()') return print('ileven · dal 2005 · Napoli\nmotore: Three.js + GSAP, nessun dato personale raccolto da questa console');
    if (q === 'select now()') return print(new Date().toLocaleString('it-IT', { timeZone: 'Europe/Rome', dateStyle: 'full', timeStyle: 'medium' }) + ' (Europe/Rome)');
    if (/^(drop|delete|truncate|update|insert|alter|create|grant)\b/.test(q)) {
      return print('ERRORE 42501: permesso negato. Questa console è in sola lettura.\nE in ogni caso: i backup esistono, ma non serve metterli alla prova.', 'is-err');
    }
    if (q === 'call failover()' || q === 'failover') { print('Avvio della simulazione nella sezione "Alta affidabilità & DR"…', 'is-ok'); setTimeout(() => { close(); onFailover(); }, 500); return; }
    if (q === 'contatti') { print('Apro il modulo di contatto…', 'is-ok'); setTimeout(() => { close(); goTo('#contatti', true); }, 400); return; }
    const sh = q.match(/^(scheda|apri) (.+)$/);
    if (sh) {
      const name = sh[2].replace(/^['"]|['"]$/g, '');
      setTimeout(() => { if (!openSheet(name)) print(`Nessuna scheda per "${name}". Prova: scheda 01…06, scheda dati, scheda sicurezza`, 'is-err'); }, 250);
      return print(`Apro la scheda "${name}"…`, 'is-ok');
    }
    const keys = q.match(/^scorciatoie(?: (on|off))?$/);
    if (keys) {
      if (keys[1]) setKeys(keys[1] === 'on');
      return print(keysOn()
        ? 'Scorciatoie attive: 1–7 capitoli, S suono, / console. Per spegnerle: scorciatoie off'
        : 'Scorciatoie spente. La console resta raggiungibile dal pulsante >_ nella barra. Per riaccenderle: scorciatoie on', 'is-ok');
    }
    const go = q.match(/^(vai|goto|cd) (.+)$/);
    if (go) {
      const id = SECTIONS[go[2].replace(/^#/, '')];
      if (!id) return print(`Sezione sconosciuta: ${go[2]}. Prova: ${Object.keys(SECTIONS).join(', ')}`, 'is-err');
      print(`→ ${id}`, 'is-ok'); setTimeout(() => { close(); goTo(id); }, 300); return;
    }
    const sel = q.match(/^select (.+?) from ([a-z_]+)(?: where (.+))?$/);
    if (sel) {
      const t = T[sel[2]];
      if (!t) return print(`ERRORE 42P01: la tabella "${sel[2]}" non esiste. Digita: show tables;`, 'is-err');
      let { cols, rows } = t;
      if (sel[3]) {
        const m = sel[3].match(/^([a-z ]+?)\s*(=|like)\s*'(.*)'$/);
        if (!m) return print("Filtro non riconosciuto. Esempio: where tipo = 'tramite network'", 'is-err');
        const ci = cols.indexOf(m[1].trim());
        if (ci < 0) return print(`ERRORE 42703: la colonna "${m[1].trim()}" non esiste. Colonne: ${cols.join(', ')}`, 'is-err');
        const v = m[3].replace(/%/g, '');
        rows = rows.filter((r) => (m[2] === '=' ? r[ci].toLowerCase() === v : r[ci].toLowerCase().includes(v)));
      }
      if (sel[1] !== '*') {
        const pick = sel[1].split(',').map((s) => s.trim());
        const idx = pick.map((c) => cols.indexOf(c));
        if (idx.some((i) => i < 0)) return print(`ERRORE 42703: colonna sconosciuta. Colonne: ${cols.join(', ')}`, 'is-err');
        cols = pick; rows = rows.map((r) => idx.map((i) => r[i]));
      }
      return print(render({ cols, rows }));
    }
    print(`ERRORE: comando non riconosciuto "${cmd}". Digita help.`, 'is-err');
  }

  function open(from) {
    opener = from || document.activeElement;
    dlg.hidden = false;
    document.documentElement.classList.add('console-open');
    if (!booted) {
      booted = true;
      print('ileven SQL console · sola lettura\nConnesso a ileven.it. Digita help, oppure scegli un comando qui sotto.', 'is-ok');
    }
    onOpen && onOpen();
    sound && sound.consoleOpen();
    input.focus();
  }
  function close() {
    if (dlg.hidden) return;
    input.blur();
    dlg.hidden = true;
    document.documentElement.classList.remove('console-open');
    onClose && onClose();
    sound && sound.consoleClose();
    if (opener && opener.focus) opener.focus({ preventScroll: true });
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); const v = input.value; input.value = ''; run(v); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' && history.length) { e.preventDefault(); hIdx = Math.min(history.length - 1, hIdx + 1); input.value = history[hIdx]; sound && sound.history(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); hIdx = Math.max(-1, hIdx - 1); input.value = hIdx < 0 ? '' : history[hIdx]; sound && sound.history(); }
    else if (e.key === 'Tab' && input.value.trim()) {
      const v = input.value.toLowerCase();
      const hit = COMPLETIONS.find((c) => c.startsWith(v) && c !== v);
      if (hit) { e.preventDefault(); input.value = hit; sound && sound.complete(); }
    }
    // tastiera meccanica: un clic per ogni carattere, cancellazione compresa
    else if (sound && !e.ctrlKey && !e.metaKey && (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Delete')) sound.key();
  });
  $$('[data-console-run]', dlg).forEach((b) => b.addEventListener('click', () => { run(b.dataset.consoleRun); input.focus(); }));
  $$('[data-console-close]', dlg).forEach((b) => b.addEventListener('click', close));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });

  // tastiera: Esc chiude, Tab resta dentro la finestra
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab' || e.defaultPrevented) return;
    const f = $$('button, input, a[href]', dlg).filter((el) => !el.disabled && el.offsetParent !== null);
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  // scorciatoia: "/" apre la console quando non si sta scrivendo altrove
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || !dlg.hidden || !keysOn() || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (/INPUT|TEXTAREA|SELECT/.test(tag) || document.activeElement.isContentEditable) return;
    e.preventDefault(); open();
  });

  return { open, close, run, get isOpen() { return !dlg.hidden; } };
}
