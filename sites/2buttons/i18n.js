// Two Buttons — lingue. Italiano per i browser italiani, inglese per tutti gli altri (richiesta del committente).
// Si può forzare con ?lang=it / ?lang=en (o dai link IT · EN in fondo alla pagina): la scelta resta salvata.
// L'HTML è scritto in inglese; con l'italiano questo script, classico e caricato in fondo al body (quindi eseguito
// prima dei moduli, che dividono i testi in lettere e parole), sostituisce testi e attributi cercando la frase inglese
// nel dizionario. I moduli traducono le loro frasi con window.I18N.t(en) o window.I18N.tr(en, it).
// Testi italiani: dal brief del committente (BRIEF-HOMEPAGE.md); come lì restano in inglese alcuni label e payoff
// (Product/Brand/Cultural experiences, Digital activations, Strategy, Execution, Attract… Act, For brands/agencies,
// Every experience starts somewhere, Built to be talked about).
(function () {
  'use strict';
  var KEY = '2b-lang';
  var q = null;
  try { q = new URLSearchParams(location.search).get('lang'); } catch (e) { /* niente */ }
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* niente */ }
  if (q === 'it' || q === 'en') { saved = q; try { localStorage.setItem(KEY, q); } catch (e) { /* niente */ } }
  var nav = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
  var lang = saved === 'it' || saved === 'en' ? saved : /^it\b/i.test(nav) ? 'it' : 'en';

  var IT = {
    // head
    'Two Buttons, immersive digital experience studio. Two people, one agency: press blue or red and step in.':
      'Two Buttons, immersive digital experience studio. Due persone, un’agenzia: premi il blu o il rosso ed entra.',
    'Two Buttons — Create something they’ll talk about.': 'Two Buttons — Crea qualcosa di cui parleranno.',
    // suono e mixer
    'Skip the animated intro': 'Salta l’introduzione animata',
    'Sound: open the mixer': 'Suono: apri il mixer',
    'Sound on': 'Suono attivo',
    'Sound off': 'Suono spento',
    'Turn sound on': 'Attiva il suono',
    'Audio mixer': 'Mixer audio',
    'Close the mixer': 'Chiudi il mixer',
    'Bases': 'Basi',
    'Play': 'Avvia',
    'Stop': 'Ferma',
    'stopped': 'fermo',
    'Channels': 'Canali',
    'Sound mood': 'Carattere del suono',
    'Hold Massimo: rock. Hold Guglielmo: house.': 'Tieni premuto Massimo: rock. Tieni premuto Guglielmo: house.',
    'Round, airy sounds. The site breathes.': 'Suoni tondi e ariosi. Il sito respira.',
    'Dry and precise. A smaller room.': 'Asciutti e precisi. Una stanza più piccola.',
    'Warm and a little worn, like tape.': 'Caldi e un po’ consumati, come un nastro.',
    'Filter': 'Filtro',
    'Echo': 'Eco',
    'Space': 'Spazio',
    // ingresso e presentazione
    'Loading': 'Caricamento',
    'Enter with the blue button': 'Entra con il bottone blu',
    'Enter with the red button': 'Entra con il bottone rosso',
    'Skip intro': 'Salta l’intro',
    'Skip video': 'Salta il video',
    'It’s not enough': 'Non basta',
    'to be online.': 'essere online.',
    'beautiful.': 'belli.',
    'You have to be': 'Bisogna essere',
    'unforgettable.': 'indimenticabili.',
    'Two Buttons. Design strategy agency.': 'Two Buttons. Agenzia di design e strategia.',
    // barra in alto
    'Two Buttons, back to top': 'Two Buttons, torna all’inizio',
    'Sections': 'Sezioni',
    'Work': 'Lavori',
    'Worlds': 'Mondi',
    'Method': 'Metodo',
    'Contact': 'Contatti',
    'Reopen in red': 'Riapri in rosso',
    'Reopen in blue': 'Riapri in blu',
    ': the background changes colour': ': lo sfondo cambia colore',
    // hero, chi siamo, coreografia
    'Massimo, the mind: press and hold to enter his memories': 'Massimo, la mente: tieni premuto per entrare nei suoi ricordi',
    'Guglielmo, the strategy: press and hold to enter his memories': 'Guglielmo, la strategia: tieni premuto per entrare nei suoi ricordi',
    'Massimo: press and hold to enter his memories': 'Massimo: tieni premuto per entrare nei suoi ricordi',
    'Guglielmo: press and hold to enter his memories': 'Guglielmo: tieni premuto per entrare nei suoi ricordi',
    'The mind': 'La mente',
    'The strategy': 'La strategia',
    'The mind.': 'La mente.',
    'The strategy.': 'La strategia.',
    'About Massimo': 'Chi è Massimo',
    'About Guglielmo': 'Chi è Guglielmo',
    'Close': 'Chiudi',
    '01 · The mind': '01 · La mente',
    '02 · The strategy': '02 · La strategia',
    'The mind. The code. Everything else.': 'La mente. Il codice. Tutto il resto.',
    'Creative direction, code and effects: ideas become something you can touch, scroll and play.':
      'Direzione creativa, codice ed effetti: le idee diventano qualcosa da toccare, da scorrere, con cui giocare.',
    'Projects, concepts and storyboards: every experience starts with a reason to exist and a plan.':
      'Progetti, concept e storyboard: ogni esperienza nasce da un motivo per esistere e da un piano.',
    'Hold the face to enter the memories.': 'Tieni premuto il volto per entrare nei ricordi.',
    'Two people, one agency': 'Due persone, un’agenzia',
    'Click and hold a face': 'Tieni premuto un volto',
    'Touch and hold a face': 'Tocca e tieni premuto un volto',
    'to enter the memories': 'per entrare nei ricordi',
    'Creative direction': 'Direzione creativa',
    'Code': 'Codice',
    'Effects': 'Effetti',
    'Projects': 'Progetti',
    'Concepts': 'Concept',
    'Storyboards': 'Storyboard',
    'Click and hold to enter his memories': 'Tieni premuto per entrare nei suoi ricordi',
    'Touch and hold to enter his memories': 'Tocca e tieni premuto per entrare nei suoi ricordi',
    'Click and hold': 'Tieni premuto',
    'Touch and hold': 'Tocca e tieni premuto',
    'Create something they’ll talk about.': 'Crea qualcosa di cui parleranno.',
    'Scroll': 'Scorri',
    'Open the site': 'Apri il sito',
    'Open the project': 'Apri il progetto',
    // 02 racconto e manifesto
    'Create something they’ll': 'Crea qualcosa',
    'talk about.': 'di cui parleranno.',
    'We design websites and immersive digital experiences that capture attention, engage people and turn emotions into action.':
      'Progettiamo siti web ed esperienze digitali immersive che catturano l’attenzione, coinvolgono le persone e trasformano le emozioni in azioni.',
    'It’s not enough to be online.': 'Non basta essere online.',
    'It’s not enough to be beautiful.': 'Non basta essere belli.',
    'You have to be unforgettable.': 'Bisogna essere indimenticabili.',
    'In a world where everyone competes for a few seconds of attention, we design experiences that give people a reason to stop, explore, remember and share.':
      'In un mondo in cui tutti competono per pochi secondi di attenzione, progettiamo esperienze che danno alle persone un motivo per fermarsi, esplorare, ricordare e condividere.',
    'In a world where everyone competes for': 'In un mondo in cui tutti competono per',
    'a few seconds': 'pochi secondi',
    'of attention,': 'di attenzione,',
    'we design experiences that give people a reason to': 'progettiamo esperienze che danno alle persone un motivo per',
    'stop,': 'fermarsi,',
    'explore,': 'esplorare,',
    'remember': 'ricordare',
    'and share.': 'e condividere.',
    'See what we can do': 'Scopri cosa possiamo fare',
    'Websites and immersive digital experiences that turn emotions into action.':
      'Siti ed esperienze digitali immersive che trasformano le emozioni in azioni.',
    'Experiences that give people a reason to stop, explore, remember and share.':
      'Esperienze che danno alle persone un motivo per fermarsi, esplorare, ricordare e condividere.',
    'Experiences that give people a reason to': 'Esperienze che danno alle persone un motivo per',
    'stop.': 'fermarsi.',
    'explore.': 'esplorare.',
    'remember.': 'ricordare.',
    'share.': 'condividere.',
    // barra del menu
    'Page sections': 'Sezioni della pagina',
    'Home': 'Inizio',
    'Next': 'Successivo',
    'Previous': 'Precedente',
    // 03 cosa facciamo e lavori
    'What we make': 'Cosa possiamo creare',
    'We turn products into the protagonists of experiences to explore, understand and desire.':
      'Trasformiamo i prodotti in protagonisti di esperienze da esplorare, comprendere e desiderare.',
    'We turn products into the stars of experiences to explore, understand and desire.':
      'Trasformiamo i prodotti in protagonisti di esperienze da esplorare, comprendere e desiderare.',
    'We bring a brand’s identity to life through recognisable, engaging digital worlds.':
      'Diamo vita all’identità di un brand attraverso mondi digitali riconoscibili e coinvolgenti.',
    'New ways to tell the story of places, museums, works of art, cultural heritage and exhibitions.':
      'Nuovi modi di raccontare luoghi, musei, opere, patrimoni culturali ed esposizioni.',
    'New ways to tell the story of places, museums, artworks, cultural heritage and exhibitions.':
      'Nuovi modi di raccontare luoghi, musei, opere, patrimoni culturali ed esposizioni.',
    'Experiences built for campaigns, events, launches and special initiatives, designed to get people talking.':
      'Esperienze dedicate a campagne, eventi, lanci e iniziative speciali, progettate per far parlare di sé.',
    'Experiences for campaigns, events, launches and special initiatives, designed to get people talking.':
      'Esperienze dedicate a campagne, eventi, lanci e iniziative speciali, progettate per far parlare di sé.',
    'Press and hold the glass': 'Tieni premuto il vetro',
    'Touch and hold the glass': 'Tocca e tieni premuto il vetro',
    'Drag the glass · hold it to melt it': 'Trascina il vetro · tienilo premuto per scioglierlo',
    'Swipe the glass sideways · hold it to melt it': 'Trascina il vetro di lato · tienilo premuto per scioglierlo',
    'Work · Portfolio': 'Lavori · Portfolio',
    'Work · Experiment': 'Lavori · Experiment',
    'Sites we designed and built that are online today.': 'Siti che abbiamo progettato e realizzato, oggi online.',
    'Live site': 'Sito online',
    // il loft (prima del Portfolio)
    'Live our studio in 3D.': 'Vivi il nostro studio in 3D.',
    'The project · Two Buttons Loft': 'Il progetto · Two Buttons Loft',
    'Our studio as a 3D loft you can visit: click an area and the camera flies in.': 'Il nostro studio come un loft in 3D da visitare: clicchi un’area e la telecamera ci vola dentro.',
    'Enter the loft': 'Entra nel loft',
    'Enter the loft: our studio in 3D (opens in a new tab)': 'Entra nel loft: il nostro studio in 3D (si apre in una nuova scheda)',
    'The Two Buttons loft in 3D: the studio seen from above, in a park': 'Il loft di Two Buttons in 3D: lo studio visto dall’alto, in un parco',
    'What we do': 'Cosa facciamo',
    'The bar': 'Il bar',
    'The method': 'Il metodo',
    'Experiments': 'Esperimenti',
    'The loft in 3D': 'Il loft in 3D',
    'Concepts, demos and experiments from our lab: brands imagined or reimagined in 3D, labelled as such.':
      'Concept, demo ed esperimenti del nostro laboratorio: brand immaginati o reinterpretati in 3D, dichiarati come tali.',
    'Craft brewery · Fictional brand': 'Birrificio artigianale · Brand di fantasia',
    'Stadium · Naples': 'Stadio · Napoli',
    '3D concept': 'Concept 3D',
    'Immersive concept': 'Concept immersivo',
    'Start a project': 'Inizia un progetto',
    'Visit the site': 'Visita il sito',
    'Previous project': 'Progetto precedente',
    'Next project': 'Progetto successivo',
    'Scroll for the next project': 'Scorri per il progetto successivo',
    'Open': 'Apri',
    // l'altro mondo e 04 mondi
    'Another world': 'Un altro mondo',
    'Another world.': 'Un altro mondo.',
    'Step through.': 'Attraversa.',
    'Keep scrolling': 'Continua a scorrere',
    'Every story deserves its own world.': 'Ogni storia merita il suo mondo.',
    'Not necessarily a whole website. A single page, a product launch or a digital installation can also become a memorable experience.':
      'Non necessariamente un intero sito web. Anche una singola pagina, un lancio di prodotto o un’installazione digitale possono diventare un’esperienza memorabile.',
    'Four possible worlds.': 'Quattro mondi possibili.',
    // 05 metodo
    'Two buttons.': 'Due pulsanti.',
    'One direction.': 'Una direzione.',
    'Press Button 01, Strategy': 'Premi il Button 01, Strategy',
    'Press Button 02, Execution': 'Premi il Button 02, Execution',
    'Together with you.': 'Insieme a te.',
    'We define what needs to happen, for whom and why.': 'Definiamo cosa deve accadere, per chi e perché.',
    'Leave it to us.': 'Lascia fare a noi.',
    'We turn strategy into something you can experience.': 'Trasformiamo la strategia in qualcosa che puoi vivere.',
    'Press the two buttons, one at a time or together.': 'Premi i due pulsanti, uno alla volta o insieme.',
    'Strategy decides what needs to happen. Execution makes it happen.':
      'La strategia decide cosa deve accadere. L’esecuzione lo rende possibile.',
    'Strategy decides what needs to happen.': 'La strategia decide cosa deve accadere.',
    'Execution makes it happen.': 'L’esecuzione lo rende possibile.',
    'We bring creative direction, digital strategy, design, development and artificial intelligence together in a single production process.':
      'Uniamo direzione creativa, strategia digitale, design, sviluppo e intelligenza artificiale in un unico processo produttivo.',
    'Artificial intelligence amplifies what we can do. It doesn’t replace our vision.':
      'L’intelligenza artificiale amplifica le nostre possibilità. Non sostituisce la nostra visione.',
    // 06 percorso
    'Journey': 'Percorso',
    'The wow effect is only the beginning.': 'L’effetto wow è solo l’inizio.',
    'A digital experience shouldn’t stop at surprising people. It should lead them somewhere.':
      'Un’esperienza digitale non dovrebbe limitarsi a sorprendere. Dovrebbe accompagnare le persone verso qualcosa.',
    'Capture attention.': 'Catturare l’attenzione.',
    'Turn curiosity into engagement.': 'Trasformare la curiosità in coinvolgimento.',
    'Leave a lasting impression.': 'Lasciare un’impressione duratura.',
    'Prompt an action.': 'Stimolare un’azione.',
    'Discover a product. Buy it. Book. Sign up. Visit a place. Share an experience.':
      'Scoprire un prodotto. Acquistarlo. Prenotare. Iscriversi. Visitare un luogo. Condividere un’esperienza.',
    'Whatever your goal, we design the path to reach it.': 'Qualunque sia il tuo obiettivo, progettiamo il percorso per raggiungerlo.',
    'Beautiful experiences. Solid foundations.': 'Belle esperienze. Solide fondamenta.',
    'Everything you don’t see matters as much as what you do.': 'Tutto quello che non vedi conta quanto quello che vedi.',
    'User experience and conversion design': 'User experience e conversion design',
    'Performance and optimisation': 'Performance e ottimizzazione',
    'Accessibility': 'Accessibilità',
    'SEO and indexing': 'SEO e indicizzazione',
    'Analytics and measurement': 'Analytics e misurazione',
    'Integration with the client’s digital ecosystems': 'Integrazioni con gli ecosistemi digitali del cliente',
    // 07 collaborazioni e 08 chiusura
    'Collaborations': 'Collaborazioni',
    'Great ideas deserve great collaborations.': 'Le grandi idee meritano grandi collaborazioni.',
    'Do you have a product, a story or a project that deserves to be experienced differently?':
      'Hai un prodotto, una storia o un progetto che merita di essere vissuto in modo diverso?',
    'Extend your creative and production capabilities with a partner specialised in immersive digital experiences.':
      'Estendi le tue possibilità creative e produttive con un partner specializzato in esperienze digitali immersive.',
    'Ready to press the first button?': 'Pronto a premere il primo pulsante?',
    'Let’s start with your idea.': 'Iniziamo dalla tua idea.',
    'Back to top ↑': 'Torna su ↑',
    // ricordi
    'Parallel world': 'Mondo parallelo',
    'Release to come back': 'Lascia per tornare',
  };
  // frasi con un nome o un indirizzo dentro
  var RX = [
    [/^(.+): open the site \((.+)\)$/, '$1: apri il sito ($2)'],
    [/^(.+): open the project \((.+)\)$/, '$1: apri il progetto ($2)'],
    [/^Cover of (.+)$/, 'Copertina di $1'],
    [/^Preview of the (.+) concept site$/, 'Anteprima del sito concept $1'],
    [/^Preview of the (.+) site$/, 'Anteprima del sito $1'],
    [/^Visit the (.+) site \(opens in a new tab\)$/, 'Visita il sito $1 (si apre in una nuova scheda)'],
  ];

  function t(s) {
    if (lang !== 'it' || !s) return s;
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), k = m[2].replace(/\s+/g, ' ');
    if (Object.prototype.hasOwnProperty.call(IT, k)) return m[1] + IT[k] + m[3];
    for (var i = 0; i < RX.length; i++) if (RX[i][0].test(k)) return m[1] + k.replace(RX[i][0], RX[i][1]) + m[3];
    return s;
  }
  function tr(en, it) { return lang === 'it' ? it : en; }

  function apply(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode && n.parentNode.nodeName;
        return p === 'SCRIPT' || p === 'STYLE' || !n.nodeValue.trim() ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      },
    });
    var n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (x) { var v = t(x.nodeValue); if (v !== x.nodeValue) x.nodeValue = v; });
    root.querySelectorAll('[aria-label], [alt], [title]').forEach(function (el) {
      ['aria-label', 'alt', 'title'].forEach(function (a) {
        var v = el.getAttribute(a);
        if (v) { var nv = t(v); if (nv !== v) el.setAttribute(a, nv); }
      });
    });
  }

  window.I18N = { lang: lang, t: t, tr: tr };
  document.documentElement.lang = lang;
  // i link IT · EN in fondo: segnano la lingua attiva
  document.querySelectorAll('.js-lang').forEach(function (a) {
    if (a.getAttribute('hreflang') === lang) a.setAttribute('aria-current', 'true');
  });
  if (lang !== 'it') return;
  document.title = t(document.title);
  document.querySelectorAll('meta[name="description"], meta[property="og:title"]').forEach(function (m) {
    m.setAttribute('content', t(m.getAttribute('content')));
  });
  apply(document.body);
})();
