// Contenuti del vivaio. Indicazioni botaniche generali: fonti nel README. Nessun prezzo, nessuna disponibilità.
export const CASA = [
  { id: 'audrey', nome: 'Ficus Audrey', lat: 'Ficus benghalensis', bg: '#ff5127', fg: '#0c2f1e', h: 1, dx: 0,
    testo: 'Foglie larghe con le nervature chiare. In pochi anni diventa un alberello da salotto.',
    luce: 'Tanta, senza sole diretto', acqua: 'Quando i primi 3 cm di terra sono asciutti', animali: 'Lattice irritante: fuori portata' },
  { id: 'palma', nome: 'Palma da salotto', lat: 'Chamaedorea', bg: '#ffd21f', fg: '#0c2f1e', h: 1, dx: 0,
    testo: 'Si accontenta di una stanza a nord e cresce piano, senza invadere.',
    luce: 'Media, va bene anche poca', acqua: 'Una volta a settimana, meno d’inverno', animali: 'Non tossica per cani e gatti' },
  { id: 'strelitzia', nome: 'Strelitzia', lat: 'Strelitzia', bg: '#2fd0bb', fg: '#0c2f1e', h: 1.02, dx: 0,
    testo: 'L’uccello del paradiso: foglie enormi, da mettere davanti alla finestra più luminosa.',
    luce: 'Tanta, anche sole del mattino', acqua: 'Regolare d’estate, poca d’inverno', animali: 'Irritante se masticata' },
  { id: 'dieffenbachia', nome: 'Dieffenbachia', lat: 'Dieffenbachia', bg: '#ff8fbd', fg: '#0c2f1e', h: 0.9, dx: 0,
    testo: 'Foglie chiare e macchiate, che accendono gli angoli lontani dalla finestra.',
    luce: 'Media, mai sole diretto', acqua: 'Terra appena umida, mai bagnata', animali: 'Tossica: non con cani, gatti e bimbi piccoli' },
  { id: 'falangio', nome: 'Falangio', lat: 'Chlorophytum comosum', bg: '#2c47f0', fg: '#ffffff', h: 0.78, dx: 0,
    testo: 'La prima pianta da regalare a chi le fa morire tutte. Fa piccoli che si ripiantano da soli.',
    luce: 'Media', acqua: 'Perdona chi se la dimentica', animali: 'Non tossico per cani e gatti' },
];

// luce: 0 poca, 1 media, 2 tanta. tempo: 0 poco, 1 un po’, 2 tanto. sicura: non tossica per cani e gatti
export const SCELTA = [
  { id: 'falangio', nome: 'Falangio', luce: [1, 0], tempo: [0, 1], sicura: true, k: 0.78, bg: '#2c47f0', perche: 'sopporta le dimenticanze' },
  { id: 'palma', nome: 'Palma da salotto', luce: [0, 1], tempo: [1, 0], sicura: true, k: 1, bg: '#ffd21f', perche: 'vive bene anche a nord' },
  { id: 'ginseng', nome: 'Ficus ginseng', luce: [2, 1], tempo: [0, 1], sicura: false, k: 0.86, bg: '#ff8fbd', perche: 'le radici fanno da riserva' },
  { id: 'dieffenbachia', nome: 'Dieffenbachia', luce: [1, 0], tempo: [1, 2], sicura: false, k: 0.9, bg: '#2fd0bb', perche: 'illumina gli angoli' },
  { id: 'audrey', nome: 'Ficus Audrey', luce: [2, 1], tempo: [1, 0], sicura: false, k: 1, bg: '#ff5127', perche: 'cresce dritto e ordinato' },
  { id: 'strelitzia', nome: 'Strelitzia', luce: [2], tempo: [1, 2], sicura: false, k: 1.05, bg: '#ffd21f', perche: 'vuole la finestra migliore' },
  { id: 'benjamina', nome: 'Ficus benjamina', luce: [2, 1], tempo: [2, 1], sicura: false, k: 0.88, bg: '#2fd0bb', perche: 'non ama essere spostato' },
];

export const MESI = [
  { m: 'Gennaio', orto: 'Aglio, dove la terra non è gelata.', giardino: 'Alberi, siepi e rose a radice nuda.', balcone: 'Viole ed ellebori. Poca acqua a tutto il resto.' },
  { m: 'Febbraio', orto: 'Piselli e cipolle. Pomodori in semenzaio, al caldo.', giardino: 'Ultime rose e alberi da frutto a radice nuda.', balcone: 'Primule. Si potano i gerani tenuti al riparo.' },
  { m: 'Marzo', orto: 'Patate, carote, lattuga e spinaci.', giardino: 'Siepi e arbusti in vaso. Si semina il prato.', balcone: 'Rinvasi e terriccio nuovo per tutti.' },
  { m: 'Aprile', orto: 'Pomodori e zucchine, passate le gelate.', giardino: 'Girasoli da seme, a 2 o 3 cm di profondità.', balcone: 'Gerani, petunie ed erbe aromatiche.' },
  { m: 'Maggio', orto: 'Peperoni, melanzane, fagiolini e basilico.', giardino: 'Dalie, piante perenni e tappezzanti.', balcone: 'Gerani, surfinie e tutte le fioriture estive.' },
  { m: 'Giugno', orto: 'Zucchine, cetrioli e fagiolini, seconda semina.', giardino: 'Lavanda e rosmarino in vaso, con acqua costante.', balcone: 'Piante grasse e fiori da pieno sole.' },
  { m: 'Luglio', orto: 'Cavolfiori, verze e porri, da trapiantare la sera.', giardino: 'Poco: si annaffia presto e si pacciama.', balcone: 'Si tolgono i fiori secchi e si concima.' },
  { m: 'Agosto', orto: 'Radicchio, finocchi, lattuga e spinaci.', giardino: 'Si prepara la terra per il prato di settembre.', balcone: 'Ciclamini, verso fine mese.' },
  { m: 'Settembre', orto: 'Lattughe, rucola e spinaci.', giardino: 'Prato, piante perenni e arbusti.', balcone: 'Eriche, ciclamini e viole.' },
  { m: 'Ottobre', orto: 'Aglio e fave, dove l’inverno è mite.', giardino: 'Bulbi di tulipani e narcisi. Alberi in zolla.', balcone: 'Bulbi in vaso, su due strati.' },
  { m: 'Novembre', orto: 'Fave, piselli e aglio al Centro e al Sud.', giardino: 'Alberi, siepi e rose a radice nuda.', balcone: 'Viole. I limoni vanno al riparo.' },
  { m: 'Dicembre', orto: 'Aglio, se la terra si lavora ancora.', giardino: 'Alberi e rose a radice nuda, nei giorni senza gelo.', balcone: 'Ellebori e viole. In casa, meno acqua.' },
];

/** Ore di luce a metà mese a 42° di latitudine (Roma), con la formula della declinazione solare. */
export const oreDiLuce = MESI.map((_, i) => {
  const g = [15, 46, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349][i], d = -23.44 * Math.cos((2 * Math.PI / 365) * (g + 10)) * Math.PI / 180, f = 42 * Math.PI / 180;
  const c = (Math.sin(-0.833 * Math.PI / 180) - Math.sin(f) * Math.sin(d)) / (Math.cos(f) * Math.cos(d));
  return (2 * Math.acos(c) * 180 / Math.PI) / 15;
});
