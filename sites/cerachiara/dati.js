// CERACHIARA — i quattro mieli. sig = quanto assorbe ogni colore (rosso, verde, blu), flusso = quanto corre, spesso = larghezza del filo.
export const MIELI = [
  { id: 'trifoglio', nome: 'Trifoglio', fiore: 'trifoglio', pagina: '#f1bfd5', sig: [0.02, 0.13, 0.62], ratio: [0.5, 0.42, 0.45], flusso: 1.35, spesso: 0.8, colore: 'Chiaro, quasi paglierino', densita: 'Liquido in primavera, poi cristallizza fine', sapore: 'Delicato, sa di erba fresca', con: 'Yogurt, tè, ricotta', cola: 'Corre veloce: il filo è sottile e non si spezza.' },
  { id: 'lavanda', nome: 'Lavanda', fiore: 'lavanda', pagina: '#cdc5f1', sig: [0.03, 0.27, 0.95], ratio: [0.7, 0.7, 0.75], flusso: 0.85, spesso: 1.05, colore: 'Ambra chiaro', densita: 'Morbido, diventa una crema', sapore: 'Floreale, si riconosce subito', con: 'Pane tostato, formaggi di capra', cola: 'Scende morbido e si arrotola quando tocca.' },
  { id: 'millefiori', nome: 'Millefiori', fiore: 'fiordaliso', pagina: '#aec7f0', sig: [0.05, 0.5, 1.7], ratio: [1, 1, 1], flusso: 1, spesso: 1, colore: 'Ambra', densita: 'Cambia a ogni raccolto', sapore: 'Pieno, con note di frutta', con: 'Dolci, frutta, ogni mattina', cola: 'Un filo pieno e regolare: è il miele di tutti i giorni.' },
  { id: 'bosco', nome: 'Melata', fiore: 'foglia', pagina: '#b2c998', sig: [0.3, 1.15, 2.6], ratio: [2.3, 2, 1.6], flusso: 0.6, spesso: 1.3, colore: 'Bruno scuro', densita: 'Denso, resta liquido a lungo', sapore: 'Poco dolce, sa di malto e di resina', con: 'Carne alla griglia, formaggi stagionati', cola: 'È il più denso: scende piano, tieni premuto.' },
];
export const TINTE = [['7fa765', 'Verde trifoglio'], ['d9573c', 'Rosso papavero'], ['5b7fc7', 'Blu fiordaliso'], ['f0b23a', 'Giallo girasole']];
// angoli della targhetta nel render dell’arnia (frazioni dell’immagine)
export const TARGA = [[0.3513, 0.5708], [0.4742, 0.5878], [0.4743, 0.6279], [0.3519, 0.6093]];
