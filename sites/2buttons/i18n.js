// 2Buttons — doppia lingua. L'HTML è scritto in inglese; qui c'è il dizionario italiano.
// Scelta della lingua, in ordine: ?lang=it|en nell'indirizzo, scelta fatta col tastino (ricordata), Paese del
// visitatore (window.__GEO, vedi geo.js e netlify.toml: Italia = italiano, estero = inglese); dove il Paese non è
// noto (in locale) decide il fuso orario.
// In italiano ogni testo della pagina viene sostituito cercandolo nel dizionario, anche quelli che il JS scrive dopo
// (un MutationObserver li intercetta). window.tr(testo) serve ai testi composti nel codice.
(function () {
  var IT = {
    '2Buttons — Immersive Digital Experience Studio': '2Buttons — Immersive Digital Experience Studio',
    'Skip the animated intro': 'Salta l’introduzione animata',
    'Sound on': 'Suono acceso', 'Sound off': 'Suono spento', 'Turn sound on': 'Accendi il suono',
    'Hold Massimo: rock. Hold Guglielmo: house.': 'Tieni premuto Massimo: rock. Tieni premuto Guglielmo: house.',
    'Loading': 'Caricamento', 'Skip intro': 'Salta l’intro',
    'Work': 'Lavori', 'Worlds': 'Mondi', 'Method': 'Metodo', 'Contact': 'Contatti',
    'Reopen in red': 'Riapri in rosso', 'Reopen in blue': 'Riapri in blu',
    'The mind': 'La mente', 'The strategy': 'La strategia',
    'About Massimo': 'Chi è Massimo', 'About Guglielmo': 'Chi è Guglielmo',
    'The mind. The code. Everything else.': 'La mente. Il codice. Tutto il resto.',
    'Creative direction, code and effects: ideas become something you can touch, scroll and play.': 'Direzione creativa, codice ed effetti: le idee diventano qualcosa da toccare, scorrere e giocare.',
    'The strategy.': 'La strategia.', 'The mind.': 'La mente.',
    'Projects, concepts and storyboards: every experience starts with a reason to exist and a plan.': 'Progetti, concept e storyboard: ogni esperienza nasce da un motivo per esistere e da un piano.',
    'Welcome to 2Buttons': 'Benvenuti in 2Buttons',
    'Create something they’ll talk about.': 'Crea qualcosa di cui parleranno.',
    'Create something they’ll': 'Crea qualcosa di cui', 'talk about.': 'parleranno.',
    'We design websites and immersive digital experiences that capture attention, engage people and turn emotions into action.': 'Progettiamo siti ed esperienze digitali immersive che catturano l’attenzione, coinvolgono le persone e trasformano le emozioni in azioni.',
    'It’s not enough to be online.': 'Non basta essere online.', 'It’s not enough to be beautiful.': 'Non basta essere belli.', 'You have to be unforgettable.': 'Devi essere indimenticabile.',
    'It’s not enough': 'Non basta', 'to be online.': 'essere online.', 'beautiful.': 'belli.', 'You have to be': 'Devi essere', 'unforgettable.': 'indimenticabile.',
    'In a world where everyone competes for a few seconds of attention, we design experiences that give people a reason to stop, explore, remember and share.': 'In un mondo dove tutti si contendono pochi secondi di attenzione, progettiamo esperienze che danno alle persone un motivo per fermarsi, esplorare, ricordare e condividere.',
    'In a world where everyone competes for': 'In un mondo dove tutti si contendono', 'a few seconds': 'pochi secondi', 'of attention,': 'di attenzione,',
    'we design experiences that give people a reason to': 'progettiamo esperienze che danno alle persone un motivo per',
    'stop,': 'fermarsi,', 'explore,': 'esplorare,', 'remember': 'ricordare', 'and share.': 'e condividere.',
    'See what we can do': 'Guarda cosa sappiamo fare',
    'What we make': 'Cosa facciamo',
    'Product experiences': 'Esperienze di prodotto', 'Brand experiences': 'Esperienze di brand', 'Cultural experiences': 'Esperienze culturali', 'Digital activations': 'Attivazioni digitali',
    'We turn products into the protagonists of experiences to explore, understand and desire.': 'Trasformiamo i prodotti nei protagonisti di esperienze da esplorare, capire e desiderare.',
    'We turn products into the stars of experiences to explore, understand and desire.': 'Trasformiamo i prodotti nei protagonisti di esperienze da esplorare, capire e desiderare.',
    'We bring a brand’s identity to life through recognisable, engaging digital worlds.': 'Diamo vita all’identità di un brand con mondi digitali riconoscibili e coinvolgenti.',
    'New ways to tell the story of places, museums, works of art, cultural heritage and exhibitions.': 'Nuovi modi di raccontare luoghi, musei, opere d’arte, patrimonio culturale e mostre.',
    'New ways to tell the story of places, museums, artworks, cultural heritage and exhibitions.': 'Nuovi modi di raccontare luoghi, musei, opere d’arte, patrimonio culturale e mostre.',
    'Experiences built for campaigns, events, launches and special initiatives, designed to get people talking.': 'Esperienze per campagne, eventi, lanci e iniziative speciali, pensate per far parlare le persone.',
    'Experiences for campaigns, events, launches and special initiatives, designed to get people talking.': 'Esperienze per campagne, eventi, lanci e iniziative speciali, pensate per far parlare le persone.',
    'Press and hold the glass': 'Tieni premuto il vetro', 'Touch and hold the glass': 'Tieni il dito sul vetro',
    'Work · Portfolio': 'Lavori · Portfolio', 'Work · Experiment': 'Lavori · Experiment',
    'Sites we designed and built that are online today.': 'Siti che abbiamo progettato e realizzato, online oggi.',
    'Live site': 'Sito online', 'Portfolio · Online': 'Portfolio · Online',
    'Concepts, demos and experiments from our lab: brands imagined or reimagined in 3D, labelled as such.': 'Concept, demo ed esperimenti del nostro laboratorio: brand immaginati o reimmaginati in 3D, dichiarati come tali.',
    'Zero-G showroom': 'Showroom a gravità zero', 'Experiment · Concept': 'Experiment · Concept',
    'Craft brewery · Fictional brand': 'Birrificio artigianale · Brand di fantasia', 'Four beers. No filler.': 'Quattro birre. Niente di più.',
    'Stadium · Naples': 'Stadio · Napoli', '3D concept': 'Concept 3D', 'Immersive concept': 'Concept immersivo',
    'Start a project': 'Inizia un progetto',
    'Step through.': 'Attraversa.', 'Another world.': 'Un altro mondo.', 'Keep scrolling': 'Continua a scorrere',
    'Every story deserves its own world.': 'Ogni storia merita il suo mondo.',
    'Not necessarily a whole website. A single page, a product launch or a digital installation can also become a memorable experience.': 'Non per forza un sito intero. Anche una pagina, il lancio di un prodotto o un’installazione digitale possono diventare un’esperienza memorabile.',
    'Product experiences · Brand experiences · Cultural experiences · Digital activations ·': 'Esperienze di prodotto · Esperienze di brand · Esperienze culturali · Attivazioni digitali ·',
    'Four possible worlds.': 'Quattro mondi possibili.',
    'Two buttons.': 'Due bottoni.', 'One direction.': 'Una direzione.',
    'Button 01': 'Bottone 01', 'Button 02': 'Bottone 02',
    'Strategy.': 'Strategia.', 'Together with you.': 'Insieme a te.', 'We define what needs to happen, for whom and why.': 'Definiamo cosa deve succedere, per chi e perché.',
    'Execution.': 'Esecuzione.', 'Leave it to us.': 'Lascia fare a noi.', 'We turn strategy into something you can experience.': 'Trasformiamo la strategia in qualcosa da vivere.',
    'Press the two buttons, one at a time or together.': 'Premi i due bottoni, uno alla volta o insieme.',
    'Strategy decides what needs to happen. Execution makes it happen.': 'La strategia decide cosa deve succedere. L’esecuzione lo fa succedere.',
    'We bring creative direction, digital strategy, design, development and artificial intelligence together in a single production process.': 'Uniamo direzione creativa, strategia digitale, design, sviluppo e intelligenza artificiale in un unico processo di produzione.',
    'Artificial intelligence amplifies what we can do. It doesn’t replace our vision.': 'L’intelligenza artificiale amplifica ciò che sappiamo fare. Non sostituisce la nostra visione.',
    'Journey': 'Percorso', 'The wow effect is only the beginning.': 'L’effetto wow è solo l’inizio.',
    'A digital experience shouldn’t stop at surprising people. It should lead them somewhere.': 'Un’esperienza digitale non deve fermarsi a stupire. Deve portare le persone da qualche parte.',
    'Attract.': 'Attrarre.', 'Capture attention.': 'Catturare l’attenzione.', 'Engage.': 'Coinvolgere.', 'Turn curiosity into engagement.': 'Trasformare la curiosità in coinvolgimento.',
    'Remember.': 'Ricordare.', 'Leave a lasting impression.': 'Lasciare un segno che resta.', 'Act.': 'Agire.', 'Prompt an action.': 'Spingere a un’azione.',
    'Discover a product. Buy it. Book. Sign up. Visit a place. Share an experience.': 'Scoprire un prodotto. Comprarlo. Prenotare. Iscriversi. Visitare un luogo. Condividere un’esperienza.',
    'Whatever your goal, we design the path to reach it.': 'Qualunque sia il tuo obiettivo, progettiamo la strada per raggiungerlo.',
    'Beautiful experiences. Solid foundations.': 'Esperienze belle. Fondamenta solide.',
    'Everything you don’t see matters as much as what you do.': 'Tutto quello che non vedi conta quanto quello che vedi.',
    'User experience and conversion design': 'User experience e design per la conversione', 'Performance and optimisation': 'Prestazioni e ottimizzazione',
    'Accessibility': 'Accessibilità', 'Responsive design': 'Design responsive', 'SEO and indexing': 'SEO e indicizzazione', 'Analytics and measurement': 'Analytics e misurazione',
    'Integration with the client’s digital ecosystems': 'Integrazione con gli ecosistemi digitali del cliente',
    'Collaborations': 'Collaborazioni', 'Great ideas deserve great collaborations.': 'Le grandi idee meritano grandi collaborazioni.',
    'For brands': 'Per i brand', 'Do you have a product, a story or a project that deserves to be experienced differently?': 'Hai un prodotto, una storia o un progetto che merita di essere vissuto in modo diverso?',
    'For agencies': 'Per le agenzie', 'Extend your creative and production capabilities with a partner specialised in immersive digital experiences.': 'Estendi le tue capacità creative e produttive con un partner specializzato in esperienze digitali immersive.',
    'Every experience starts somewhere.': 'Ogni esperienza comincia da qualche parte.', 'Ready to press the first button?': 'Pronto a premere il primo bottone?',
    'Let’s start with your idea.': 'Partiamo dalla tua idea.', 'Built to be talked about.': 'Fatto per far parlare.',
    'Back to top ↑': 'Torna su ↑',
    'Click and hold': 'Clicca e tieni premuto', 'Touch and hold': 'Tocca e tieni premuto', 'Release to come back': 'Rilascia per tornare',
    'Close': 'Chiudi', 'Visit the site': 'Visita il sito', 'Scroll for the next project': 'Scorri per il progetto successivo', 'Open': 'Apri',
    'Scroll': 'Scorri', 'Online': 'Online', 'Concept': 'Concept',
    // attributi
    '2Buttons, immersive digital experience studio. Two people, one agency: press blue or red and step in.': '2Buttons, immersive digital experience studio. Due persone, un’agenzia: premi il blu o il rosso ed entra.',
    '2Buttons — Create something they’ll talk about.': '2Buttons — Crea qualcosa di cui parleranno.',
    'Sound: open the mixer': 'Suono: apri il mixer', 'Audio mixer': 'Mixer audio', 'Close the mixer': 'Chiudi il mixer',
    'Enter with the blue button': 'Entra con il bottone blu', 'Enter with the red button': 'Entra con il bottone rosso',
    '2Buttons, back to top': '2Buttons, torna in cima', 'Sections': 'Sezioni',
    'Massimo, the mind: press and hold to enter his memories': 'Massimo, la mente: tieni premuto per entrare nei suoi ricordi',
    'Guglielmo, the strategy: press and hold to enter his memories': 'Guglielmo, la strategia: tieni premuto per entrare nei suoi ricordi',
    'Another world': 'Un altro mondo', 'Press Button 01, Strategy': 'Premi il Bottone 01, Strategia', 'Press Button 02, Execution': 'Premi il Bottone 02, Esecuzione',
    'Parallel world': 'Mondo parallelo', 'Previous project': 'Progetto precedente', 'Next project': 'Progetto successivo',
    'the background changes colour': 'lo sfondo cambia colore', 'Welcome to 2Buttons. Design strategy agency.': 'Benvenuti in 2Buttons. Design strategy agency.',
    'Switch to English': 'Passa all’inglese', 'Passa all’italiano': 'Passa all’italiano',
    'Scroll to travel': 'Scorri per viaggiare', 'Live': 'Online'
  };
  // prova dei font: ?font=hanken | instrument | gatega
  try { var f = new URLSearchParams(location.search).get('font'); if (f) document.documentElement.setAttribute('data-font', f); } catch (e) { /* indirizzo non leggibile */ }
  var q = null, saved = null;
  try { q = new URLSearchParams(location.search).get('lang'); } catch (e) { /* indirizzo non leggibile */ }
  try { saved = localStorage.getItem('2buttons-lang'); } catch (e) { /* storage non disponibile */ }
  var geo = window.__GEO, tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* fuso non disponibile */ }
  var byPlace = geo && geo !== 'XX' ? (geo === 'IT' ? 'it' : 'en') : (tz === 'Europe/Rome' ? 'it' : 'en');
  var lang = q === 'it' || q === 'en' ? q : saved === 'it' || saved === 'en' ? saved : byPlace;
  if (q === 'it' || q === 'en') { try { localStorage.setItem('2buttons-lang', q); } catch (e) { /* storage non disponibile */ } }
  var it = lang === 'it';
  window.LANG = lang;
  window.tr = function (s) { return it && Object.prototype.hasOwnProperty.call(IT, s) ? IT[s] : s; };
  document.documentElement.lang = lang;

  // i modelli con un nome dentro ("Ecohome Specialist: open the site (…)")
  var PAT = [
    [/^(.+): open the site \((.+)\)$/, '$1: apri il sito ($2)'], [/^(.+): open the project \((.+)\)$/, '$1: apri il progetto ($2)'],
    [/^Cover of (.+)$/, 'Copertina di $1'], [/^Preview of the (.+) site$/, 'Anteprima del sito $1'],
    [/^Visit the (.+) site \(opens in a new tab\)$/, 'Visita il sito $1 (si apre in una nuova scheda)']
  ];
  function conv(v) {
    var k = v.replace(/\s+/g, ' ').trim();
    if (!k) return null;
    if (Object.prototype.hasOwnProperty.call(IT, k)) return v.replace(/^(\s*)[\s\S]*?(\s*)$/, function (m, a, b) { return a + IT[k] + b; });
    for (var i = 0; i < PAT.length; i++) if (PAT[i][0].test(k)) return k.replace(PAT[i][0], PAT[i][1]);
    return null;
  }
  var ATTR = ['aria-label', 'alt', 'title'];
  function el(n) {
    for (var i = 0; i < ATTR.length; i++) { var v = n.getAttribute && n.getAttribute(ATTR[i]); if (v) { var t = conv(v); if (t && t !== v) n.setAttribute(ATTR[i], t); } }
  }
  function walk(root) {
    if (root.nodeType === 3) { var t = conv(root.nodeValue); if (t && t !== root.nodeValue) root.nodeValue = t; return; }
    if (root.nodeType !== 1 || root.tagName === 'SCRIPT' || root.tagName === 'STYLE') return;
    el(root);
    for (var c = root.firstChild; c; c = c.nextSibling) walk(c);
  }
  function apply() {
    // tastino della lingua nella barra in alto
    var nav = document.querySelector('.nav');
    if (nav && !nav.querySelector('.lang')) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'lang';
      b.innerHTML = '<span' + (it ? ' class="is-on"' : '') + '>IT</span><i aria-hidden="true">/</i><span' + (it ? '' : ' class="is-on"') + '>EN</span>';
      b.setAttribute('aria-label', it ? 'Switch to English' : 'Passa all’italiano');
      b.setAttribute('lang', it ? 'en' : 'it');
      b.addEventListener('click', function () {
        try { localStorage.setItem('2buttons-lang', it ? 'en' : 'it'); } catch (e) { /* storage non disponibile */ }
        var u = new URL(location.href); u.searchParams.delete('lang'); u.hash = ''; location.replace(u.toString());
      });
      var sw = nav.querySelector('.switch');
      nav.insertBefore(b, sw || null);
    }
    if (!it) return;
    document.title = conv(document.title) || document.title;
    var metas = document.querySelectorAll('meta[name="description"], meta[property="og:title"]');
    for (var i = 0; i < metas.length; i++) { var t = conv(metas[i].content); if (t) metas[i].content = t; }
    walk(document.body);
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === 'characterData') walk(m.target);
        else if (m.type === 'attributes') el(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  }
  if (document.body) apply(); else document.addEventListener('DOMContentLoaded', apply);
})();
