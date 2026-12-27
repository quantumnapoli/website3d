// SCATOLONE: contenuti. Volumi e misure sono ingombri indicativi, usati solo per la stima dimostrativa.
// c = colonne, r = righe nel vano (una casella vale circa 35 cm)
export const COSE = [
  { id: 'bianco', n: 'Divano grande', v: 1.7, c: 6, r: 3 }, { id: 'scuro', n: 'Divano', v: 1.5, c: 5, r: 2 },
  { id: 'azzurra', n: 'Poltrona', v: 0.8, c: 3, r: 2 }, { id: 'gialla', n: 'Poltrona alta', v: 0.9, c: 2, r: 3 },
  { id: 'verde', n: 'Cassettiera', v: 0.4, c: 1, r: 3 }, { id: 'tavolino', n: 'Tavolino', v: 0.4, c: 3, r: 1 },
  { id: 'toletta', n: 'Toletta', v: 0.6, c: 2, r: 4 }, { id: 'uovo', n: 'Dondolo', v: 1.4, c: 3, r: 5 },
  { id: 'specchio', n: 'Specchio', v: 0.2, c: 1, r: 3 }, { id: 'paravento', n: 'Paravento', v: 0.2, c: 1, r: 4 },
  { id: 'pouf', n: 'Pouf', v: 0.2, c: 1, r: 1 }, { id: 'scatola-grande', n: 'Scatola grande', v: 0.15, c: 2, r: 2 },
  { id: 'scatola-media', n: 'Scatola media', v: 0.1, c: 2, r: 1 }, { id: 'scatola-piccola', n: 'Scatola di libri', v: 0.05, c: 1, r: 1 },
  { id: 'pianta', n: 'Pianta', v: 0.2, c: 1, r: 4 },
];
export const BILOCALE = ['uovo', 'bianco', 'toletta', 'verde', 'scatola-media', 'scatola-media', 'tavolino', 'scatola-grande', 'scatola-piccola', 'pouf'];

export const MODI = {
  casa: { t: 'In casa ogni stanza prende un colore. L’adesivo va su mobili e scatole, e chi scarica sa dove appoggiare senza chiedervelo ogni volta.', voci: ['Appartamenti, ville e singole stanze', 'Traslochi in città o verso un’altra città', 'Pianoforti e pezzi pesanti da valutare al sopralluogo'],
    st: [['Salotto', 'bianco', '#ff7d5c', '1/1/2/4'], ['Studio', 'verde', '#46d3bf', '1/4/2/6'], ['Camera', 'toletta', '#b7a4ff', '2/1/3/3'], ['Cucina', 'scatola-grande', '#ffcf1a', '2/3/3/6']] },
  ufficio: { t: 'In ufficio il colore dice il reparto. Si può lavorare di sera o nel fine settimana, così il lunedì le scrivanie sono già in piedi.', voci: ['Scrivanie, archivi, sale riunioni', 'Una persona vostra e una nostra per ogni reparto', 'Computer e documenti in scatole a parte, con l’elenco'],
    st: [['Archivio', 'verde', '#46d3bf', '1/1/2/3'], ['Sala riunioni', 'gialla', '#ffcf1a', '1/3/2/6'], ['Postazioni', 'scatola-media', '#ff7d5c', '2/1/3/4'], ['Ingresso', 'azzurra', '#b7a4ff', '2/4/3/6']] },
};
export const IMBALLO = ['I divani viaggiano nella pellicola: niente polvere, niente macchie.', 'I libri vanno in scatole piccole, i cuscini in quelle grandi. Il contrario si fa una volta sola.', 'Piatti e bicchieri si avvolgono uno per uno e stanno in piedi, di taglio.'];
export const FASI = ['Dal vivo è una cassettiera qualunque.', 'Smontata, passa da qualsiasi porta. Ogni pezzo ha un numero.', 'Viti e maniglie finiscono in un sacchetto con lo stesso nome del mobile.', 'A casa nuova si rimonta nello stesso ordine. Senza viti che avanzano.'];
export const BOX = [
  { mc: 3, t: 'Una stanza da studente', c: '#ff9dc6', d: [['scatola-grande', 6, 58, 0], ['scatola-media', 10, 46, 40], ['verde', 68, 24, 0]] },
  { mc: 8, t: 'Un monolocale con il suo divano', c: '#ffcf1a', d: [['bianco', 4, 70, 0], ['toletta', 72, 25, 0], ['scatola-media', 18, 34, 16.5], ['scatola-piccola', 22, 24, 38]] },
  { mc: 16, t: 'Un appartamento di tre stanze', c: '#2b3ae8', d: [['paravento', 3, 13, 0], ['uovo', 66, 32, 0], ['scuro', 14, 56, 0], ['scatola-grande', 21, 30, 11.5], ['scatola-media', 23, 26, 32], ['pouf', 52, 13, 11.5]] },
];
export const GIORNO = [
  { o: '7.30', t: 'Suoniamo il campanello', d: 'Un giro veloce delle stanze per ripassare cosa parte e cosa resta.' },
  { o: '8.00', t: 'Si protegge e si imballa', d: 'Teli su pavimenti e ascensore, poi scatole, pellicola e coperte.' },
  { o: '10.30', t: 'Si carica', d: 'Prima i mobili pesanti contro la cabina, le scatole fragili in alto.' },
  { o: '13.00', t: 'Si viaggia', d: 'Voi fate la strada con calma, magari con un panino.' },
  { o: '14.30', t: 'Si scarica per colore', d: 'Ogni scatola va nella stanza del suo adesivo.' },
  { o: '17.00', t: 'Si rimonta il letto', d: 'Per primo, perché è lì che finirete tutti.' },
];
