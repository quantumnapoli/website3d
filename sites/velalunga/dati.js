// Programmi di esempio. Le miglia sono misurate sulla carta (mappe.js), arrotondate; le quote dei monti sono dati geografici noti.
export const ROTTE = {
  eolie: {
    nome: 'Isole Eolie', da: 'Milazzo', a: 'alle Isole Eolie',
    intro: 'Sette isole vulcaniche a nord della Sicilia. Rade tranquille, cave di pomice e una notte davanti allo Stromboli.',
    giorni: [
      ['Sabato', 'Milazzo', 'Imbarco nel pomeriggio, cabine, spesa e cena in porto. Lo skipper spiega la barca e la rotta.', null],
      ['Domenica', 'Vulcano', 'Prima traversata. Bagno alle Piscine di Venere, notte alla fonda davanti a Porto di Levante.', 0],
      ['Lunedì', 'Salina', 'Si costeggia Lipari, bagno sotto le cave di pomice. Sera a Santa Marina, tra capperi e malvasia.', 1],
      ['Martedì', 'Panarea', 'Rotta sugli isolotti di Lisca Bianca e Dattilo per lo snorkeling, poi il paese a piedi.', 2],
      ['Mercoledì', 'Stromboli', 'Vela verso il vulcano. Dopo il tramonto si guarda la Sciara del Fuoco dalla barca.', 3],
      ['Giovedì', 'Lipari', 'La tratta più lunga della settimana. Arrivo sotto il castello e cena in centro.', 4],
      ['Venerdì', 'Milazzo', 'Ultimo bagno e rientro in porto. Cena di saluto a bordo.', 5],
      ['Sabato', 'Milazzo', 'Colazione e sbarco in mattinata.', null],
    ],
    luoghi: [['Alicudi', 212 / 1.6, 790 / 1.6], ['Filicudi', 548 / 1.6, 735 / 1.6], ['SICILIA', 600, 985]],
    cime: [['924', 'Stromboli', 994, 139], ['962', 'Fossa delle Felci', 622, 432]],
    vista: [60, 70, 1120, 930],
  },
  egadi: {
    nome: 'Isole Egadi', da: 'Trapani', a: 'alle Isole Egadi',
    intro: 'Tre isole a poche miglia da Trapani. Tratte brevi e fondali bassi: la rotta giusta per la prima volta.',
    giorni: [
      ['Sabato', 'Trapani', 'Imbarco nel pomeriggio, cabine, spesa e cena in porto. Lo skipper spiega la barca e la rotta.', null],
      ['Domenica', 'Favignana', 'Prima vela corta. Bagno a Cala Rossa, tra le vecchie cave di tufo, poi il paese.', 0],
      ['Lunedì', 'Levanzo', 'Poche miglia e si cambia isola. Cala Fredda, Cala Minnola e una sera molto tranquilla.', 1],
      ['Martedì', 'Marettimo', 'Traversata verso l’isola più lontana. Case bianche, un sentiero nel bosco e cena di pesce.', 2],
      ['Mercoledì', 'Marettimo', 'Giro completo dell’isola a vela, con sosta alle grotte e tuffi dalla barca.', 3],
      ['Giovedì', 'Cala Azzurra', 'Si torna a Favignana dal lato sud. Acqua bassa e chiara, notte in rada se il vento lo permette.', 4],
      ['Venerdì', 'Trapani', 'Rientro al traverso davanti alle saline. Cena di saluto a bordo.', 5],
      ['Sabato', 'Trapani', 'Colazione e sbarco in mattinata.', null],
    ],
    luoghi: [['SICILIA', 1105, 420], ['Formica', 838, 312], ['Stagnone', 905, 585]],
    cime: [['686', 'Monte Falcone', 168, 322], ['314', 'S. Caterina', 610, 432]],
    vista: [60, 160, 980, 400],
  },
  toscana: {
    nome: 'Arcipelago Toscano', da: 'Piombino', a: 'nell’Arcipelago Toscano',
    intro: 'Il giro dell’Elba con la puntata a Capraia. Baie riparate da ogni vento e paesi dove scendere a cena.',
    giorni: [
      ['Sabato', 'Piombino', 'Imbarco nel pomeriggio, cabine, spesa e cena in porto. Lo skipper spiega la barca e la rotta.', null],
      ['Domenica', 'Portoferraio', 'Si attraversa il canale di Piombino. Ormeggio sotto le fortezze e passeggiata in centro.', 0],
      ['Lunedì', 'Marciana Marina', 'Costa nord dell’Elba, bagno alla Biodola o a Sant’Andrea. Sera sul lungomare.', 1],
      ['Martedì', 'Capraia', 'Mare aperto verso l’isola più selvaggia della rotta. Con un po’ di fortuna si vedono i delfini.', 2],
      ['Mercoledì', 'Marina di Campo', 'La giornata di vela più lunga, girando l’Elba da ovest. Arrivo in spiaggia.', 3],
      ['Giovedì', 'Porto Azzurro', 'Capo Stella e Capo Calamita visti dal mare, poi il borgo sull’acqua.', 4],
      ['Venerdì', 'Piombino', 'Costa est e canale, ultimo bagno e rientro. Cena di saluto a bordo.', 5],
      ['Sabato', 'Piombino', 'Colazione e sbarco in mattinata.', null],
    ],
    luoghi: [['TOSCANA', 1075, 150], ['ISOLA D’ELBA', 650, 505], ['Pianosa', 440, 798]],
    cime: [['1019', 'Monte Capanne', 535, 503]],
    vista: [150, 70, 800, 590],
  },
};

export const CABINE = {
  prua: ['Cabina di prua', 'Letto matrimoniale e bagno riservato. La più ampia: dall’oblò sul letto si vedono le stelle.', 'due persone'],
  centro: ['Cabina centrale', 'Due letti a castello, bagno a due passi. Per ragazzi, amici o chi viaggia da solo e condivide.', 'due persone'],
  sinistra: ['Cabina di poppa sinistra', 'Letto matrimoniale basso, armadio e oblò sul pozzetto. Silenziosa quando si è alla fonda.', 'due persone'],
  dritta: ['Cabina di poppa dritta', 'Gemella dell’altra, accanto alla cucina. Comoda per chi si alza presto a fare il caffè.', 'due persone'],
};
