// SALIDRITTO: contenuti. I piani, i carichi, i tipi di scala, le fasi del lavoro.
export const PIANI = [
  { id: 'casa', t: 'T', nome: 'Casa', muro: '#d92b19', inchiostro: '#ffffff', titolo: 'Mini ascensori per la casa', testo: 'Per case su due o tre livelli. Si montano nella tromba delle scale, in un angolo del soggiorno o in un vano all’esterno. Chi abita sopra smette di fare le scale con la spesa, chi ha male al ginocchio pure.', voci: ['Interno o esterno', 'Porte automatiche o a battente', 'Vetro, acciaio o legno'] },
  { id: 'condominio', t: '1', nome: 'Condominio', muro: '#ffc21c', inchiostro: '#15181c', titolo: 'Ascensori per condomini', testo: 'Anche dove un ascensore non c’è mai stato: in cortile, sulla facciata o al posto di un pezzo di scala. All’assemblea portiamo disegni e conti che si leggono senza un ingegnere accanto.', voci: ['Nuovi impianti', 'Sostituzioni complete', 'Un referente per l’amministratore'] },
  { id: 'hotel', t: '2', nome: 'Hotel', muro: '#1d3fd1', inchiostro: '#ffffff', titolo: 'Ascensori per hotel e uffici', testo: 'Cabine silenziose vicino alle camere, chiamata con la tessera, un montacarichi separato per biancheria e colazioni. I lavori si fanno a zone, così la struttura resta aperta.', voci: ['Gruppi di più ascensori', 'Accesso ai piani con tessera', 'Lavori a struttura aperta'] },
  { id: 'ospedale', t: '3', nome: 'Ospedale', muro: '#087d75', inchiostro: '#ffffff', titolo: 'Montalettighe per ospedali e cliniche', testo: 'Cabine profonde, dove entra il letto e chi lo spinge. Porte larghe, arrivo al livello esatto del pavimento perché le ruote non saltino, precedenza alle chiamate urgenti.', voci: ['Cabina a misura di letto', 'Chiamata prioritaria', 'Superfici facili da pulire'] },
  { id: 'terrazza', t: '4', nome: 'Terrazza', muro: '#ff8fb4', inchiostro: '#15181c', titolo: 'L’ultima fermata è la terrazza', testo: 'Il tetto è il piano che nessuno usa perché ci si arriva a piedi. Porte da esterno, cabina panoramica in vetro, protezione da pioggia e vento: si prende il sole anche al quinto piano.', voci: ['Cabine panoramiche', 'Porte da esterno', 'Fermata aggiunta su impianti esistenti'] },
];

// misure in centimetri, viste dall'alto: ingombri indicativi scelti da noi. Pallet EUR: 80 x 120
export const CARICHI = [
  { id: 'persona', n: 'Due persone', w: 52, h: 92, cab: [80, 120], tipo: 'Mini ascensore', t: 'Per una casa basta poco spazio: due persone in piedi, o una con le borse della spesa.' },
  { id: 'carrozzina', n: 'Carrozzina e accompagnatore', w: 70, h: 126, cab: [110, 140], tipo: 'Ascensore accessibile', t: 'Un metro e dieci per uno e quaranta: è il minimo di legge per la cabina negli edifici nuovi non residenziali. Meglio partire da qui anche quando si può fare meno.' },
  { id: 'bici', n: 'Bicicletta', w: 60, h: 178, cab: [110, 210], tipo: 'Ascensore profondo', t: 'Una bici in piedi occupa quasi un metro e ottanta. In condominio è la differenza fra salire in ascensore e fare le scale col manubrio in spalla.' },
  { id: 'letto', n: 'Letto d’ospedale', w: 100, h: 215, cab: [150, 270], tipo: 'Montalettighe', t: 'Il letto entra dritto e accanto resta il posto per chi lo accompagna.' },
  { id: 'pallet', n: 'Pallet e transpallet', w: 80, h: 185, cab: [150, 230], tipo: 'Montacarichi', t: 'Pareti e pavimento rinforzati, soglia a filo: il transpallet entra senza rincorsa.' },
  { id: 'auto', n: 'Automobile', w: 182, h: 440, cab: [260, 540], tipo: 'Montauto', t: 'Quando la rampa non ci sta. L’auto entra in marcia avanti e scende in garage con chi guida a bordo.' },
];

export const SCALE = [
  { id: 'poltroncina', n: 'Poltroncina', t: 'Ci si siede, si allaccia la cintura e si tiene premuto il comando. La rotaia si fissa sui gradini e segue anche le curve. A riposo si chiude contro il muro e la scala resta libera.' },
  { id: 'pedana', n: 'Pedana', t: 'Una piattaforma che corre lungo la scala: chi è in carrozzina sale senza cambiare seduta. Va bene anche per un passeggino. Serve una scala abbastanza larga: la misuriamo al sopralluogo.' },
  { id: 'verticale', n: 'Piattaforma verticale', t: 'Per pochi gradini o per un piano intero, quando la scala è stretta o si vuole lasciare com’è. Sale dritta, di fianco, con porte e pareti proprie.' },
];

export const RINNOVI = [
  { id: 'quadro', n: 'Quadro di manovra', t: 'È il cervello. Quello nuovo rallenta prima del piano e ferma la cabina a filo del pavimento: finito lo scalino di due dita.' },
  { id: 'porte', n: 'Porte', t: 'Da battente ad automatiche, con la barriera di luce che le ferma se c’è qualcuno di mezzo.' },
  { id: 'pulsanti', n: 'Pulsantiera', t: 'Tasti grandi, numeri in rilievo e in braille, luce e voce che dicono il piano. A un’altezza che si raggiunge anche da seduti.' },
  { id: 'luci', n: 'Luce e finiture', t: 'Luce a led che si spegne quando la cabina è ferma, pavimento, specchio, corrimano.' },
  { id: 'motore', n: 'Motore', t: 'Macchina nuova, più piccola e silenziosa. Chi dorme accanto al vano se ne accorge per primo.' },
];

export const FASI = [
  { n: 'Sopralluogo', c: '#d92b19', k: '#fff', t: 'Misuriamo vano, scala, fossa e testata. Guardiamo dove passa la corrente e chiediamo chi userà l’ascensore.' },
  { n: 'Progetto', c: '#ffc21c', k: '#15181c', t: 'Un disegno quotato e una proposta scritta, voce per voce: cosa è compreso e cosa no.' },
  { n: 'Pratiche', c: '#1d3fd1', k: '#fff', t: 'Con il vostro tecnico prepariamo i documenti per il Comune e per l’assemblea.' },
  { n: 'Cantiere', c: '#087d75', k: '#fff', t: 'Opere murarie, guide, cabina, porte. I giorni rumorosi li scriviamo in bacheca prima.' },
  { n: 'Collaudo', c: '#ff8fb4', k: '#15181c', t: 'Prove di carico, freni, allarme. Consegniamo libretto e chiavi e spieghiamo tutto a chi abita lì.' },
  { n: 'Cura', c: '#15181c', k: '#fff', t: 'Da quel giorno passiamo noi, a calendario. E se si ferma, rispondiamo.' },
];
