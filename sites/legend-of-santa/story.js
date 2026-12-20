// Testi del viaggio: titoli di capitolo, voce narrante (sottotitoli), soste interattive.
// Ogni riga vive in un tratto [da, a] della timeline locale dell'atto (0..1).
// Fatti storici solo se verificati (fonti nel README): San Nicola vescovo di Myra nel IV secolo,
// le reliquie portate a Bari nel 1087, Sinterklaas, Thomas Nast su Harper's Weekly,
// Haddon Sundblom per Coca-Cola dal 1931 con il rosso già presente prima.

export const ACTS = [
  { n: 'I', it: 'La luce', en: 'The light' },
  { n: 'II', it: 'La leggenda viaggia', en: 'The legend travels' },
  { n: 'III', it: "L'icona", en: 'The icon' },
  { n: 'IV', it: 'Il Polo Nord', en: 'The North Pole' },
  { n: 'V', it: 'Una notte, un mondo', en: 'One night, one world' },
  { n: '', it: 'Epilogo', en: 'Epilogue' },
];

export const LINES = [
  // I · La luce
  { act: 0, from: 0.04, to: 0.2, it: 'Molto prima delle renne, delle slitte e del Polo Nord…', en: 'Long before the reindeer, the sleighs and the North Pole…' },
  { act: 0, from: 0.2, to: 0.36, it: "…c'era un uomo.", en: '…there was a man.' },
  { act: 0, from: 0.36, to: 0.5, it: 'Un uomo che credeva che la felicità più grande fosse donare, senza chiedere nulla in cambio.', en: 'A man who believed the greatest joy was to give, asking nothing in return.' },
  { act: 0, from: 0.6, to: 0.78, it: 'Myra, sulla costa dell’Asia Minore. Quarto secolo.', en: 'Myra, on the coast of Asia Minor. The fourth century.' },
  { act: 0, from: 0.78, to: 0.97, it: 'Qui era vescovo Nicola. Di lui si raccontavano doni lasciati di notte, in segreto.', en: 'Nicholas was bishop here. People told of gifts he left at night, in secret.' },
  // II · La leggenda viaggia
  { act: 1, from: 0.03, to: 0.2, it: 'Nel 1087 alcuni marinai portarono le sue reliquie a Bari.', en: 'In 1087, sailors carried his relics to Bari.' },
  { act: 1, from: 0.2, to: 0.42, it: 'E la storia cominciò a viaggiare: di porto in porto, di bocca in bocca.', en: 'And the story began to travel: from port to port, from voice to voice.' },
  { act: 1, from: 0.45, to: 0.68, it: 'Ogni paese le diede un nome. Nei Paesi Bassi diventò Sinterklaas.', en: 'Every land gave it a name. In the Netherlands, he became Sinterklaas.' },
  { act: 1, from: 0.72, to: 0.96, it: 'I coloni olandesi lo portarono a New York. E il nome si fece più corto.', en: 'Dutch settlers carried him to New York. And the name grew shorter.' },
  // III · L'icona
  { act: 2, from: 0.04, to: 0.24, it: 'Poi arrivarono le matite.', en: 'Then came the pencils.' },
  { act: 2, from: 0.24, to: 0.48, it: "Nell'Ottocento Thomas Nast lo disegnò per anni su Harper's Weekly.", en: "In the 1800s Thomas Nast drew him for years in Harper's Weekly." },
  { act: 2, from: 0.48, to: 0.72, it: 'La barba bianca. La cintura. Gli stivali. E il rosso, già allora.', en: 'The white beard. The belt. The boots. And the red, already then.' },
  { act: 2, from: 0.72, to: 0.97, it: "Dal 1931 Haddon Sundblom lo dipinse per Coca-Cola: non inventò il rosso, ma lo rese l'immagine che conosciamo.", en: 'From 1931 Haddon Sundblom painted him for Coca-Cola: he did not invent the red, but made it the image we know.' },
  // IV · Il Polo Nord
  { act: 3, from: 0.02, to: 0.16, it: 'Ogni leggenda ha bisogno di un luogo dove abitare.', en: 'Every legend needs a place to live.' },
  { act: 3, from: 0.2, to: 0.36, it: 'Questo è il suo.', en: 'This one is his.' },
  { act: 3, from: 0.62, to: 0.76, it: 'E ogni viaggio ha bisogno di una macchina.', en: 'And every journey needs a machine.' },
  { act: 3, from: 0.86, to: 0.99, it: 'Pronti.', en: 'Ready.' },
  // V · Una notte, un mondo
  { act: 4, from: 0.04, to: 0.24, it: 'Una notte sola. Il mondo intero.', en: 'One single night. The whole world.' },
  { act: 4, from: 0.3, to: 0.52, it: 'Montagne, oceani, città che non dormono.', en: 'Mountains, oceans, cities that never sleep.' },
  { act: 4, from: 0.6, to: 0.8, it: 'E in ogni casa, una luce che si accende.', en: 'And in every home, a light that comes on.' },
  // Epilogo
  { act: 5, from: 0.16, to: 0.44, it: 'La magia del Natale non è mai stata nella mia slitta.', en: 'The magic of Christmas was never in my sleigh.' },
  { act: 5, from: 0.44, to: 0.7, it: 'È sempre stata nelle persone che hanno continuato a crederci.', en: 'It has always been in the people who kept believing.' },
];

// soste: a che punto dell'atto la storia si ferma e cosa chiede
export const GATES = [
  { act: 0, at: 0.52, key: 'light', it: 'Tocca la luce', en: 'Touch the light' },
  { act: 3, at: 0.44, key: 'workshop', it: "Esplora l'officina: tocca i bagliori", en: 'Explore the workshop: touch the glimmers' },
  { act: 3, at: 0.8, key: 'bell', it: 'Suona la campanella', en: 'Ring the bell' },
];

export const SECRETS = {
  gift: { it: 'Ogni pacco viene chiuso a mano.', en: 'Every parcel is tied by hand.' },
  machine: { it: 'La grande macchina dei nastri: non si ferma mai a dicembre.', en: 'The great ribbon machine: it never stops in December.' },
  drawer: { it: 'Nel cassetto: le lettere arrivate quest’anno.', en: 'In the drawer: this year’s letters.' },
};

export const UI = {
  it: { scroll: 'Scorri', go: 'Continua', again: 'Rivivi il viaggio', credit: "Un'esperienza", lang: 'EN', langLabel: 'Switch to English', sndOn: 'Spegni il suono', sndOff: 'Attiva il suono', enter: 'Enter the legend', note: 'Audio consigliato · circa 4 minuti', kicker: 'Two Buttons presenta' },
  en: { scroll: 'Scroll', go: 'Continue', again: 'Relive the journey', credit: 'An experience by', lang: 'IT', langLabel: 'Passa all’italiano', sndOn: 'Mute sound', sndOff: 'Turn sound on', enter: 'Enter the legend', note: 'Sound recommended · about 4 minutes', kicker: 'Two Buttons presents' },
};
