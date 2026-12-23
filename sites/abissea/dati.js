// Testi delle schede. Dati biologici generali delle specie, non di singoli esemplari.
export const ANIMALI = [
  { id: 'tartaruga', nome: 'Tartaruga verde', latino: 'Chelonia mydas', vasca: 'Riva', alt: 'Tartaruga verde che nuota sotto la superficie', testo: 'Respira aria come noi: sale, prende fiato e torna giù. Da adulta bruca le praterie sottomarine e tiene l\'erba corta, come un prato.',
    dati: [['Dimensioni', 'Corazza intorno a un metro'], ['Mangia', 'Piante marine e alghe'], ['Dove vive', 'Mari tropicali e subtropicali, anche Mediterraneo orientale']] },
  { id: 'sardina', nome: 'Sardina', latino: 'Sardina pilchardus', vasca: 'Mare aperto', alt: 'Banco di sardine d\'argento nel blu', testo: 'Nel banco ogni pesce segue i vicini più prossimi. Basta questo perché migliaia di animali girino insieme, senza un capo.',
    dati: [['Dimensioni', 'Di solito 15-20 centimetri'], ['Mangia', 'Plancton'], ['Dove vive', 'Mediterraneo e Atlantico orientale']] },
  { id: 'medusa', nome: 'Medusa quadrifoglio', latino: 'Aurelia aurita', vasca: 'Mare aperto', alt: 'Meduse traslucide nel blu profondo', testo: 'I quattro anelli che si vedono in trasparenza sono gli organi riproduttivi. Non ha cervello né cuore: pulsa e si lascia portare.',
    dati: [['Dimensioni', 'Ombrello fino a 30-40 centimetri'], ['Mangia', 'Plancton'], ['Dove vive', 'Acque costiere temperate, spesso nei porti']] },
  { id: 'gorgonia', nome: 'Gorgonia rossa', latino: 'Paramuricea clavata', vasca: 'Barriera', alt: 'Gorgonie rosse con le punte gialle su una parete di roccia', nota: 'Ricostruzione digitale', testo: 'Sembra un cespuglio ed è una colonia di polipi. Cresce di pochi centimetri l\'anno e si mette di traverso alla corrente per filtrarla meglio.',
    dati: [['Dimensioni', 'Ventagli fino a circa un metro'], ['Mangia', 'Plancton e particelle portate dall\'acqua'], ['Dove vive', 'Pareti rocciose del Mediterraneo occidentale']] },
  { id: 'atolla', nome: 'Medusa a corona', latino: 'Atolla wyvillei', vasca: 'Abisso', alt: 'Medusa a corona rossa con un anello di luce blu', nota: 'Ricostruzione digitale', testo: 'Se un predatore la afferra, fa girare sull\'ombrello un anello di luce blu. Serve ad attirare un animale più grande, che spaventi il primo.',
    dati: [['Dimensioni', 'Ombrello intorno ai 15 centimetri'], ['Mangia', 'Piccoli crostacei e altri organismi alla deriva'], ['Dove vive', 'Acque profonde di tutto il mondo']] },
  { id: 'rana', nome: 'Rana pescatrice abissale', latino: 'Melanocetus johnsonii', vasca: 'Abisso', alt: 'Rana pescatrice abissale illuminata dalla sua esca luminosa', nota: 'Ricostruzione digitale', testo: 'L\'esca sulla fronte brilla grazie a batteri luminosi che vivono al suo interno. Ce l\'ha solo la femmina: il maschio, minuscolo, non pesca.',
    dati: [['Dimensioni', 'La femmina arriva a circa 18 centimetri, il maschio a 3'], ['Mangia', 'Pesci e calamari, anche grandi'], ['Dove vive', 'Oceani, di solito tra 100 e 1.500 metri, a volte molto più giù']] },
  { id: 'sifonoforo', nome: 'Sifonoforo gigante', latino: 'Praya dubia', vasca: 'Abisso', alt: 'Sifonoforo a spirale con filamenti luminosi', nota: 'Ricostruzione digitale', testo: 'Non è un animale solo: è una catena di individui specializzati. Alcuni nuotano, altri pescano, altri digeriscono per tutti.',
    dati: [['Dimensioni', 'La colonia può superare i 40 metri, sottile come un manico di scopa'], ['Mangia', 'Piccoli animali catturati con i tentacoli'], ['Dove vive', 'Acque profonde, fino a circa 1.000 metri']] },
  { id: 'calamaro', nome: 'Calamaro lucciola', latino: 'Watasenia scintillans', vasca: 'Abisso', alt: 'Calamari coperti di punti di luce blu', nota: 'Ricostruzione digitale', testo: 'Ha centinaia di minuscoli organi luminosi. Quelli sul ventre imitano il chiarore che arriva dall\'alto e gli cancellano l\'ombra.',
    dati: [['Dimensioni', 'Mantello di circa 7 centimetri'], ['Mangia', 'Piccoli crostacei e pesci'], ['Dove vive', 'Pacifico occidentale: di giorno tra 200 e 400 metri, di notte sale']] },
];
export const LUCI = [
  { id: 'medusa', breve: 'Medusa a corona', nome: 'Medusa a corona', testo: 'La luce la incuriosisce: viene verso di te e fa girare il suo anello blu.' },
  { id: 'rana', breve: 'Rana pescatrice', nome: 'Rana pescatrice abissale', testo: 'Accende l\'esca e aspetta. Se muovi la torcia di scatto, si ritira.' },
  { id: 'sifonoforo', breve: 'Sifonoforo', nome: 'Sifonoforo', testo: 'Una catena di piccoli animali. La luce parte da dove lo tocchi e corre fino in fondo.' },
  { id: 'calamari', breve: 'Calamari lucciola', nome: 'Calamari lucciola', testo: 'Scappano a reazione, lampeggiando. Tieni ferma la torcia e tornano.' },
  { id: 'lanterna', breve: 'Pesci lanterna', nome: 'Pesci lanterna', testo: 'Una fila di luci sul ventre per riconoscersi al buio. Il banco si apre e si richiude.' },
];
export const RITMI = {
  breve: { w: 0.7, min: [12, 15, 15, 10, 8], titolo: 'Circa un\'ora.', testo: 'Per chi ha poco tempo o bambini molto piccoli.' },
  classica: { w: 0.86, min: [20, 30, 30, 25, 15], titolo: 'Circa due ore.', testo: 'Il ritmo che consigliamo alla prima visita.' },
  calma: { w: 1, min: [30, 45, 45, 40, 20], titolo: 'Circa tre ore.', testo: 'Per disegnare, fotografare e fermarsi davanti ai vetri.' },
};
