// Testi e materiali. Le informazioni tecniche sono nozioni comuni di oreficeria, non promesse del marchio.
export const PASSI = [
  // [da, a (frazione del film), titolo, testo, fotogramma per la versione ferma]
  [-1, 0.055, 'L’oro in grani', 'Pesiamo l’oro e gli altri metalli della lega e li versiamo nel crogiolo.', 0],
  [0.055, 0.17, 'La fusione', 'Verso i 900 gradi i grani cedono, si uniscono e diventano liquidi.', 9],
  [0.17, 0.42, 'La colata', 'Versiamo il metallo nella staffa. Corre attorno al fuso d’acciaio e chiude il cerchio.', 21],
  [0.42, 0.645, 'La fede grezza', 'Si raffredda in pochi istanti. È opaca e ruvida, ma ha già la misura del dito.', 34],
  [0.645, 0.785, 'La lucidatura', 'La spazzola di cotone toglie i segni della fusione, finché l’oro fa da specchio.', 45],
  [0.785, 0.86, 'Il castone', 'Saldiamo in cima la piccola corona a quattro griffe che terrà la pietra.', 53],
  [0.86, 0.965, 'La pietra', 'Scende nel castone. Poi le griffe si chiudono sul bordo, una per una.', 58],
];
export const METALLI = {
  giallo: { n: 'Giallo', g: ['#fff0bf', '#e0ab4c', '#9a6a1d'], t: 'Oro giallo: oro, argento e rame. È il colore classico delle fedi.' },
  bianco: { n: 'Bianco', g: ['#ffffff', '#c9cbc8', '#7f8583'], t: 'Oro bianco: la lega schiarisce l’oro e fa risaltare le pietre fredde.' },
  rosa: { n: 'Rosa', g: ['#ffe2d2', '#dd9272', '#96512f'], t: 'Oro rosa: nella lega c’è più rame, e il tono diventa più caldo.' },
};
export const GEMME = {
  diamante: { n: 'Diamante', t: 'Il diamante è la pietra più dura e scompone la luce nei suoi colori.' },
  zaffiro: { n: 'Zaffiro', t: 'Lo zaffiro è secondo solo al diamante per durezza: adatto a tutti i giorni.' },
  smeraldo: { n: 'Smeraldo', t: 'Lo smeraldo è delicato: chiede un castone protettivo e un po’ di attenzione.' },
  rubino: { n: 'Rubino', t: 'Il rubino è lo stesso minerale dello zaffiro, il corindone, in versione rossa.' },
};
export const LAVORI = [
  ['Anelli di fidanzamento', 'Una pietra sola, montata alta. Si parte dalla pietra e le si costruisce attorno l’anello.', 'Anello in oro bianco con zaffiro montato a quattro griffe'],
  ['Fedi nuziali', 'Dello stesso oro o di due ori diversi, bombate o piatte, con l’incisione all’interno.', 'Una fede in oro giallo in piedi e una in oro bianco appoggiata accanto'],
  ['Verette', 'Un giro completo di brillanti, incastonati uno accanto all’altro.', 'Veretta in oro rosa con brillanti lungo tutto il giro'],
  ['Rimessa a modello', 'Un gioiello che non porti più diventa un anello nuovo: la pietra resta, cambia tutto il resto.', 'Anello in oro giallo con uno smeraldo rettangolare'],
];
export const PIETRE = [
  // [file, x%, y%, lato vmin, profondità, sfocatura px, giro, x% e y% in verticale]
  ['zaffiro', 47, 15, 15, 1.1, 0, -1, 15, 15], ['smeraldo', 88, 64, 19, 1.9, 0, 1, 85, 47], ['rubino', 56, 80, 11, 0.8, 0, 1, 14, 46], ['diamante', 93, 22, 12, 0.7, 0, -1, 90, 17], ['diamante2', 40, 96, 26, 3.2, 5, 1, -3, 31], ['zaffiro', 101, 40, 13, 2.8, 4, -1, 102, 34],
];
