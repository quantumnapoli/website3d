// I pani e il calendario delle sfornate. Dati di esempio: li sostituisce il forno.
export const GIORNI = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
export const PANI = [
  { id: 'nera', nome: 'Nera di segale', img: 'nera', w: 900, h: 895, farina: 'Segale integrale e grano tenero', sapore: 'Crosta amara, mollica compatta e umida', con: 'Burro e alici, formaggi forti, salumi', peso: '1 kg o mezza', giorni: [1, 3, 5] },
  { id: 'quadra', nome: 'Quadra integrale', img: 'quadra', w: 900, h: 947, farina: 'Grano tenero integrale', sapore: 'Crosta spessa, profumo di cereale tostato', con: 'Zuppe, legumi, olio nuovo', peso: '1 kg o mezza', giorni: [0, 2, 4] },
  { id: 'dorata', nome: 'Dorata di semola', img: 'dorata', w: 900, h: 998, farina: 'Semola rimacinata di grano duro', sapore: 'Crosta sottile, mollica gialla e soffice', con: 'Pomodoro, verdure, scarpetta', peso: '1 kg o mezza', giorni: [0, 1, 2, 3, 4, 5] },
  { id: 'filone', nome: 'Filone scuro', img: 'bastone', w: 1050, h: 767, farina: 'Grano tenero tipo 2 e segale', sapore: 'Molta crosta, fette tutte uguali', con: 'Panini, crostini, colazione', peso: '700 g', giorni: [1, 2, 4, 5] },
  { id: 'chiara', nome: 'Chiara di tutti i giorni', img: 'chiara', w: 900, h: 829, farina: 'Grano tenero tipo 1', sapore: 'La più delicata, piace anche ai bambini', con: 'Tutto, dalla marmellata al bollito', peso: '1 kg o mezza', giorni: [0, 1, 2, 3, 4, 5] },
];
export const CASA = { id: 'crostanera', nome: 'Crostanera, il pane della casa', giorni: [1, 2, 3, 4, 5] };
export const TIENE = [
  ['Primo giorno', 'La crosta è al massimo. Aspetta che sia freddo prima di tagliarlo: caldo, la mollica si impasta.', 0],
  ['Secondo giorno', 'Tienilo in un sacchetto di carta, con il lato tagliato appoggiato in giù. Niente frigorifero: lo asciuga.', .06],
  ['Terzo giorno', 'La crosta si ammorbidisce, il sapore si fa più pieno. Avvolgilo in un telo di cotone.', .14],
  ['Quarto giorno', 'Una passata in forno caldo per pochi minuti e la crosta torna a scrocchiare.', .3],
  ['Quinto giorno', 'È il momento della piastra: fette spesse, tostate da tutti e due i lati.', .55],
  ['Sesto giorno', 'Tagliato a cubetti e tostato va nelle zuppe, oppure diventa pangrattato.', .75],
];
