// testi del cantiere: [soglia di costruzione 0–1, nome, frase]
export const PASSI = [
  [0, 'Fondo', 'Ghiaia che drena la pioggia e, sopra, una soletta di cemento perfettamente piana.'],
  [0.11, 'Tappeto', 'Cinque teli di erba sintetica srotolati uno accanto all’altro, con le righe già bianche.'],
  [0.325, 'Sabbia', 'Sabbia di quarzo spazzolata nel pelo: il piede scivola il giusto e il rimbalzo è regolare.'],
  [0.45, 'Acciaio', 'I montanti arrivano a 4 metri sui fondi e a 3 metri sui lati lunghi.'],
  [0.625, 'Vetri', 'Lastre temperate da 12 millimetri. Qui la palla non è fuori: rimbalza e si continua.'],
  [0.775, 'Rete', 'Al centro è alta 88 centimetri, ai pali 92.'],
  [0.875, 'Fari', 'Otto proiettori a sei metri di altezza. Quando fa buio si accendono e si gioca lo stesso.'],
];
// quote disegnate sul modello: [da, a, punto A, punto B, testo] in metri
export const QUOTE = [
  [0.02, 0.43, [-6.6, -10, -0.3], [-6.6, 10, -0.3], '20 m'],
  [0.02, 0.43, [-5, -11.7, -0.3], [5, -11.7, -0.3], '10 m'],
  [0.555, 0.63, [5.6, -10.4, 0], [5.6, -10.4, 4], '4 m'],
  [0.7, 0.775, [5.6, -10.4, 0], [5.6, -10.4, 3], '3 m'],
  [0.86, 0.9, [0, 0, 0], [0, 0, 0.9], '0,88 m'],
  [0.955, 1.01, [6.1, -4, 0], [6.1, -4, 6], '6 m'],
];
export const CORSI = [
  ['Prima volta in campo', '60 minuti', 'Presa, posizione e primi colpi, poi mezza partita. Non serve avere mai giocato a tennis.'],
  ['Lezione singola', '60 minuti', 'Un’ora solo per te: volée, uscita dal vetro, bandeja. Il maestro sceglie gli esercizi guardandoti giocare.'],
  ['In coppia o in quattro', '90 minuti', 'Si lavora sulle posizioni e sugli scambi. Potete venire già in gruppo o aggiungervi a chi c’è.'],
  ['Corso per ragazzi', 'una volta a settimana', 'Gruppi divisi per età, racchette più leggere e palline più lente per cominciare.'],
];
