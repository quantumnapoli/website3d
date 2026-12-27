// Voci d'esempio del preventivo: nessun importo, li mette lo studio.
export const VOCI = [
  { id: 'igiene', nome: 'Igiene', perche: 'Toglie il tartaro. Se aspetti, se ne forma altro.', adesso: true },
  { id: 'cura', nome: 'Otturazione', perche: 'Chiude una carie piccola. Se aspetti, può crescere: te lo mostriamo sull’immagine.', adesso: true },
  { id: 'corona', nome: 'Corona', perche: 'Protegge un dente già curato. Ha senso, ma si può programmare.', adesso: false },
  { id: 'bite', nome: 'Bite per la notte', perche: 'Se stringi i denti mentre dormi. Lo decidiamo dopo qualche settimana.', adesso: false },
];
export const PASSI = [ // allineatori: posizione di partenza dei sei denti (x, y in unità, rotazione in gradi)
  [-0.03, -0.10, -9], [0.12, 0.13, 13], [0.02, -0.05, -8], [-0.07, 0.10, 7], [-0.05, -0.14, -12], [0.05, 0.09, 10],
];
