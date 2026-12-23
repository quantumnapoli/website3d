// I siti nelle schede. Le schermate sono catture di siti veri e funzionanti, costruiti per marchi di fantasia.
// color/on: retro della scheda. bg: fondale quando la scheda è aperta. ink: colore del testo su quel fondale.
export const SECTORS = [
  ['tutti', 'Tutti'],
  ['cibo', 'Cibo e bevande'],
  ['casa', 'Casa e interni'],
  ['moto', 'Moto e bici'],
  ['prodotti', 'Orologi e tecnologia'],
  ['sport', 'Sport e tempo libero'],
];

export const PROJECTS = [
  {
    slug: 'frantuma', name: 'Frantuma', what: 'Frantoio', sector: 'cibo', loop: true,
    color: '#A9B800', on: '#1c2108', bg: ['#D3DC4A', '#9DAA12'], ink: '#1c2108',
    line: 'Tieni premuto e la macina schiaccia le olive, finché l’olio riempie lo schermo.',
    facts: [['L’olio lo fa chi guarda', 'Si tiene premuto il dito, la macina gira e un contatore segna le olive frante.'],
      ['Olio che si muove davvero', 'È un liquido in 3D: piega le parole che ha sotto e conserva il solco del dito.'],
      ['Dalla macina alla bottiglia', 'Raccolta, spremitura e pane si seguono scorrendo, fino all’etichetta con la data del giorno.']],
  },
  {
    slug: 'valico', name: 'Valico', what: 'Biciclette', sector: 'moto sport', loop: true,
    color: '#FF5227', on: '#22110b', bg: ['#2E7A68', '#0F3B33'], ink: '#F6F1E4',
    line: 'Sei bici in 3D da girare con il dito. Dici quanto sei alto e il sito ti dà la taglia.',
    facts: [['La bici gira sotto il dito', 'Telaio, ruote e cambio sono modelli 3D: si guardano da ogni lato.'],
      ['La taglia giusta, subito', 'Chi compra indica la sua altezza e legge misura del telaio e posizione della sella.'],
      ['Ogni modello ha il suo passo', 'Il nome gigante, la quota e il colore della pagina cambiano insieme alla bici.']],
  },
  {
    slug: 'nuvola', name: 'Nuvola', what: 'Bevande vegetali', sector: 'cibo', loop: true,
    color: '#2140FF', on: '#FFF6DF', bg: ['#4A66FF', '#1A32D8'], ink: '#FFF9EA',
    line: 'La bottiglia gira tra le parole, si rovescia e versa la bevanda nella sezione dopo.',
    facts: [['Il prodotto sta nel titolo', 'La bottiglia è al centro della frase e si gira trascinandola.'],
      ['Una sezione versa nell’altra', 'Il tappo salta, la bevanda cade e diventa lo sfondo di quello che viene dopo.'],
      ['I gusti si riconoscono dal colore', 'Avena, mandorla, tostata e barista hanno ognuna la sua bottiglia e la sua scheda.']],
  },
  {
    slug: 'rombo', name: 'Rombo', what: 'Moto e scooter', sector: 'moto', loop: true,
    color: '#D8261C', on: '#FFF1E6', bg: ['#C9D3CD', '#9FB0A8'], ink: '#1b1512',
    line: 'La moto arriva a pezzi, si monta mentre scorri e la vernici tu con il dito.',
    facts: [['Si monta scorrendo', 'Motore, ruote e serbatoio vanno al loro posto uno alla volta, con il nome accanto.'],
      ['La cabina di verniciatura', 'Si sceglie il colore e si spruzza sulla carrozzeria passando il dito.'],
      ['Una moto, tre modelli', 'La stessa base diventa scooter, café racer o scrambler senza cambiare pagina.']],
  },
  {
    slug: 'calibro', name: 'Calibro', what: 'Orologi meccanici', sector: 'prodotti', loop: true,
    color: '#0E7C78', on: '#EFFBF6', bg: ['#2CA09A', '#0B5553'], ink: '#F2FFFB',
    line: 'Sei orologi in 3D che segnano l’ora vera e si aprono fino agli ingranaggi.',
    facts: [['Segna l’ora di chi guarda', 'Le lancette sono quelle giuste nel momento in cui si apre il sito.'],
      ['Si apre pezzo per pezzo', 'Vetro, quadrante e movimento si separano per far vedere come è fatto.'],
      ['Lo provi al polso', 'Si indica la misura del polso e si vede quanto è grande la cassa.']],
  },
  {
    slug: 'tondo', name: 'Tondo', what: 'Poltrone e pouf', sector: 'casa',
    color: '#1C3FE0', on: '#FFFFFF', bg: ['#5E7BFF', '#1C3FE0'], ink: '#FFFFFF',
    line: 'La poltrona sta dentro il nome, gira su sé stessa e cambia colore insieme al sito.',
    facts: [['La poltrona è una lettera', 'Sta in mezzo alla parola: metà del nome le passa davanti, metà dietro.'],
      ['Un tocco e cambia tutto', 'Si sceglie il tessuto e l’intera pagina prende quel colore.'],
      ['Si vede cosa c’è dentro', 'Velluto, ovatta, schiuma e telaio si sollevano uno sopra l’altro.']],
  },
  {
    slug: 'lume', name: 'Lume', what: 'Carta di pagamento', sector: 'prodotti', loop: true,
    color: '#15130F', on: '#F2E8D5', bg: ['#4A3F35', '#1D1814'], ink: '#F6EDDC',
    line: 'File di carte in piedi: ne scegli una, esce dalla fila e si gira davanti a te.',
    facts: [['Le carte cadono come un domino', 'Passando il dito sulle file, ogni carta spinge quella dopo.'],
      ['La scelta del colore è un gesto', 'La carta esce dal mucchio, viene avanti e mostra fronte e retro.'],
      ['Spiega senza annoiare', 'Chip, bordo e incisione si staccano uno alla volta, ognuno con la sua riga di testo.']],
  },
  {
    slug: 'modular', name: 'Modular', what: 'Cucine su misura', sector: 'casa',
    color: '#5D6B35', on: '#F6F2E2', bg: ['#D9C7A3', '#AE9468'], ink: '#231a0e',
    line: 'Una stanza vuota diventa la tua cucina: scegli ante, piano e luce.',
    facts: [['La cucina si compone davanti a te', 'I moduli entrano nella stanza e si fermano al loro posto.'],
      ['Materiali da provare', 'Rovere, nero o verde oliva: ante e piano cambiano con un tocco.'],
      ['Dal giorno alla sera', 'Scorrendo cala il sole e si accendono le lampade, per vedere la stanza con luci diverse.']],
  },
  {
    slug: 'playform', name: 'Playform', what: 'Parchi gioco', sector: 'sport',
    color: '#FFC93C', on: '#2A1E5C', bg: ['#BDEFE2', '#79D3C8'], ink: '#1F1A4A',
    line: 'Scendi dallo scivolo, attraversi il tunnel e vedi il parco come lo vede un bambino.',
    facts: [['Il parco si percorre', 'Scorrere vuol dire scendere, attraversare il ponte, girare attorno alla torre.'],
      ['Si costruisce il proprio', 'Sei moduli da combinare in una piazza, con forma e colore a scelta.'],
      ['Alla fine si vede tutto', 'La camera sale e mostra dall’alto il percorso appena fatto.']],
  },
  {
    slug: 'brina', name: 'Brina', what: 'Tè frizzante', sector: 'cibo',
    color: '#F59A1B', on: '#1d120a', bg: ['#F7B24A', '#DB7B0C'], ink: '#23120a',
    line: 'La bottiglia resta al centro dello schermo e tutta la pagina le gira intorno.',
    facts: [['Una sola bottiglia, sempre in scena', 'Ruota, si avvicina e alla fine si alza in piedi per essere aperta.'],
      ['L’etichetta si legge girandola', 'Ingredienti e formato compaiono quando la bottiglia mostra quel lato.'],
      ['Il freddo si vede', 'Cubetti di ghiaccio, gocce e bolle passano davanti e dietro al vetro.']],
  },
  {
    slug: 'chroma', name: 'Chroma', what: 'Vernici per interni', sector: 'casa',
    color: '#E2674A', on: '#FFF3E8', bg: ['#F3A887', '#D8694A'], ink: '#2a0f08',
    line: 'Attraversi le stanze e le pareti si dipingono mentre passi.',
    facts: [['Si entra nelle stanze', 'La camera cammina tra archi, soggiorno e terrazza: ogni soglia cambia colore.'],
      ['Il campione dipinge la parete', 'Si tocca una tinta e la vernice si allarga su tutta la sala.'],
      ['Opaco, satinato, lucido', 'Dieci pannelli ruotano alla luce per far vedere come cambia la finitura.']],
  },
  {
    slug: 'eco', name: 'Eco', what: 'Cuffie', sector: 'prodotti',
    color: '#EDE4CF', on: '#14120f', bg: ['#6C8DFF', '#2B4FE0'], ink: '#FFFFFF',
    line: 'La cuffia gira su sé stessa, si apre in cinque strati e cambia colore con la pagina.',
    facts: [['Il suono si vede', 'Dal padiglione escono cerchi che si allargano fino a diventare la sezione successiva.'],
      ['Si guarda da ogni lato', 'La cuffia ruota trascinandola, con i gradi scritti in grande dietro.'],
      ['Dentro il padiglione', 'Cinque dischi si separano e a ognuno corrisponde una riga di spiegazione.']],
  },
];

export const FLIGHT = ['frantuma', 'valico', 'nuvola', 'rombo', 'calibro', 'lume'];

// Finale: attività di chi visita -> sito da cui partiremmo
export const NEEDS = [
  ['Ristorante o locale', 'frantuma', 'Chi guarda prepara l’olio con le sue mani. Per un ristorante faremmo lo stesso con il piatto più richiesto, e subito dopo il menu e il pulsante per prenotare.'],
  ['Negozio', 'tondo', 'Il prodotto sta al centro, gira e cambia colore con un tocco. È la base giusta per un negozio che vuole far vedere bene poche cose scelte.'],
  ['Hotel o casa vacanze', 'chroma', 'Qui si cammina dentro le stanze. Per un hotel vuol dire far visitare camera, terrazza e colazione prima di scegliere le date.'],
  ['Prodotti su misura', 'modular', 'Il cliente compone, vede il risultato e arriva alla richiesta con le idee chiare.'],
  ['Un prodotto da lanciare', 'calibro', 'Un oggetto solo, da girare e aprire per capire com’è fatto. Funziona quando un prodotto va spiegato bene prima di comprarlo.'],
  ['Palestra o tempo libero', 'playform', 'Prima ti diverti, poi leggi. Per chi offre un’esperienza il sito deve farla assaggiare.'],
];
