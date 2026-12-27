// Testi del planetario. Miti e astronomia sono veri; programmi, orari ed età sono inventati (lo dice il piede della pagina).
export const STORIE = { // nome, come si dice dopo «Unisci», che cosa si racconta
  orione: ['Orione', 'Orione', 'Un cacciatore. Non incontra mai lo Scorpione che lo ha ucciso: quando uno sorge, l’altro tramonta. La spalla rossa è Betelgeuse.'],
  scorpione: ['Scorpione', 'lo Scorpione', 'Fu mandato a uccidere Orione. Antares, il cuore, è così grande che al posto del Sole arriverebbe oltre Marte.'],
  cigno: ['Cigno', 'il Cigno', 'Vola lungo la Via Lattea. Deneb è la coda, Albireo il becco.'],
  leone: ['Leone', 'il Leone', 'Quello che Ercole vinse a mani nude. Regolo è il cuore, Denebola la coda.'],
  toro: ['Toro', 'il Toro', 'Zeus diventò un toro bianco per portare Europa fino a Creta. L’occhio arancione è Aldebaran.'],
  orsa: ['Grande Carro', 'il Grande Carro', 'Sette stelle dell’Orsa Maggiore. Allunga cinque volte la linea fra Merak e Dubhe e trovi la Polare.'],
  cassiopea: ['Cassiopea', 'Cassiopea', 'Una regina vanitosa, legata al suo trono. È una W che dall’Italia non tramonta mai.'],
  gemelli: ['Gemelli', 'i Gemelli', 'Castore e Polluce, uno mortale e uno no. Stanno insieme in cielo perché non vollero separarsi.'],
  auriga: ['Auriga', 'l’Auriga', 'Guida un carro. Capella, la più luminosa, vuol dire capretta: la porta sulla spalla.'],
  canemaggiore: ['Cane Maggiore', 'il Cane Maggiore', 'Va a caccia dietro a Orione. Sirio è la stella più luminosa di tutta la notte.'],
  perseo: ['Perseo', 'Perseo', 'Tiene in mano la testa di Medusa. L’occhio è Algol: ogni tre giorni, per qualche ora, perde due terzi della luce.'],
  andromeda: ['Andromeda', 'Andromeda', 'Era incatenata a uno scoglio, la liberò Perseo. La macchia sfocata lì accanto è un’altra galassia.'],
  pegaso: ['Pegaso', 'Pegaso', 'Il cavallo alato. Il suo quadrato è quasi vuoto: conta le stelle che ci vedi dentro e sai quanto è buio il tuo cielo.'],
  boote: ['Boote', 'Boote', 'Il guardiano dell’Orsa. Arturo, arancione, si trova seguendo la curva del timone del Carro.'],
  lira: ['Lira', 'la Lira', 'Lo strumento di Orfeo. La luce di Vega che vedi adesso è partita venticinque anni fa.'],
  aquila: ['Aquila', 'l’Aquila', 'Portava i fulmini di Zeus. Altair è una vicina: diciassette anni luce.'],
  vergine: ['Vergine', 'la Vergine', 'Tiene in mano una spiga di grano. La spiga è Spica.'],
  sagittario: ['Sagittario', 'il Sagittario', 'Un centauro con l’arco. Dietro la punta della freccia c’è il centro della Via Lattea.'],
  orsaminore: ['Orsa Minore', 'l’Orsa Minore', 'La punta della coda è la Polare. Tutte le altre stelle le girano intorno.'],
  ercole: ['Ercole', 'Ercole', 'In cielo sta a testa in giù, con un ginocchio a terra.'],
  corona: ['Corona Boreale', 'la Corona Boreale', 'La corona di nozze di Arianna. Dioniso la lanciò in cielo.'],
  cefeo: ['Cefeo', 'Cefeo', 'Il marito di Cassiopea. Sembra una casa disegnata da un bambino, con il tetto a punta.'],
  ariete: ['Ariete', 'l’Ariete', 'Quello del vello d’oro. Duemila anni fa la primavera cominciava qui.'],
};
export const CITTA = [ // nome, latitudine, longitudine
  ['Roma', 41.9028, 12.4964], ['Aosta', 45.7372, 7.3206], ['Bari', 41.1171, 16.8719], ['Bologna', 44.4949, 11.3426], ['Bolzano', 46.4983, 11.3548], ['Cagliari', 39.2238, 9.1217], ['Catania', 37.5079, 15.083],
  ['Firenze', 43.7696, 11.2558], ['Genova', 44.4056, 8.9463], ['Lecce', 40.3515, 18.175], ['L’Aquila', 42.3498, 13.3995], ['Milano', 45.4642, 9.19], ['Napoli', 40.8518, 14.2681], ['Palermo', 38.1157, 13.3615],
  ['Perugia', 43.1107, 12.3908], ['Pescara', 42.4618, 14.2161], ['Reggio Calabria', 38.1113, 15.6474], ['Torino', 45.0703, 7.6869], ['Trieste', 45.6495, 13.7768], ['Venezia', 45.4408, 12.3155], ['Verona', 45.4384, 10.9916],
];
export const SCUOLE = [
  ['Primaria', 'Perché di notte è buio, come cambia la Luna, le prime figure in cielo.', [['9:30', 'Le domande della classe'], ['10:00', 'In cupola, dal tramonto all’alba'], ['10:45', 'La Luna fatta con una palla e una lampada'], ['11:30', 'Il Sole al telescopio, con il filtro']]],
  ['Medie', 'Il Sistema solare, le stagioni, quanto è lontano tutto.', [['9:30', 'Le domande della classe'], ['10:00', 'In cupola, da Mercurio a Nettuno'], ['10:50', 'I pianeti in scala, camminando in giardino'], ['11:40', 'Le macchie del Sole al telescopio']]],
  ['Superiori', 'Come nasce e come finisce una stella, che cosa racconta la sua luce.', [['9:30', 'Il programma della mattina'], ['10:00', 'In cupola, i colori delle stelle'], ['11:00', 'Leggere uno spettro'], ['12:00', 'Domande a chi fa questo mestiere']]],
];
