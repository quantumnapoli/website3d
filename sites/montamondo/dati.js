// MONTAMONDO — i cinque monumenti: dati verificati (fonti nel README), colori, fasi del cantiere e misure dei fotogrammi.
// largo: metri reali inquadrati dalla larghezza del fotogramma. terra: quota del suolo nel fotogramma (0 in alto, 1 in basso).
// mob: ingrandimento su telefono. fasi: nome e momento d'inizio (0..1).
export const MONUMENTI = [
  {
    id: 'eiffel', nome: 'Torre Eiffel', luogo: 'Parigi', anni: '1887–1889', metri: 330,
    frase: 'Un traliccio di ferro: prima i quattro piloni, poi gli archi, poi il fusto fino in cima.',
    fatti: [['Pezzi in ferro', '18.038'], ['Rivetti', '2,5 milioni'], ['Ferro', '7.300 t']],
    c: '#c5391d', testo: '#ab2c12', scuro: '#5a1407', chiaro: '#f0c4b8', pietra: '#c9c3bd',
    largo: 496, terra: 0.862, mob: 1.62, corpo: 0.54,
    fasi: [['I quattro piloni', 0], ['Primo piano e archi', 0.2], ['Secondo piano', 0.42], ['Il fusto', 0.5], ['La cima', 0.86]],
  },
  {
    id: 'colosseo', nome: 'Colosseo', luogo: 'Roma', anni: '72–80 d.C.', metri: 48,
    frase: 'Un anello di archi: prima l’arena e le gradinate, poi la facciata, un ordine sopra l’altro.',
    fatti: [['Arcate per piano', '80'], ['Pianta', '188 × 156 m'], ['Pietra', 'travertino']],
    c: '#e79a22', testo: '#8a5200', scuro: '#6a3d05', chiaro: '#f7ddb0', pietra: '#efc986',
    largo: 263, terra: 0.546, mob: 1.06, corpo: 0.95,
    fasi: [['L’arena', 0], ['Le gradinate', 0.1], ['L’anello interno', 0.26], ['La facciata', 0.5], ['L’attico', 0.84]],
  },
  {
    id: 'towerbridge', nome: 'Tower Bridge', luogo: 'Londra', anni: '1886–1894', metri: 65,
    frase: 'Due torri, le passerelle in alto e una strada che si alza per far passare le navi.',
    fatti: [['Lunghezza', '244 m'], ['Apertura', 'fino a 83°'], ['Passerelle', 'a 42 m dal fiume']],
    c: '#1f5be0', testo: '#1a4cc0', scuro: '#0b2468', chiaro: '#c3d3f8', pietra: '#dde5f7',
    largo: 326, terra: 0.595, mob: 1.06, corpo: 0.93,
    fasi: [['I piloni nel fiume', 0], ['Le due torri', 0.18], ['Le passerelle', 0.47], ['La strada e le catene', 0.64], ['Il ponte mobile', 0.84]],
  },
  {
    id: 'tajmahal', nome: 'Taj Mahal', luogo: 'Agra', anni: '1632–1653', metri: 73,
    frase: 'Tutto simmetrico: il basamento, i quattro portali, la grande cupola, i quattro minareti.',
    fatti: [['Lato del basamento', '95 m'], ['Minareti', 'oltre 40 m'], ['Rivestimento', 'marmo bianco']],
    c: '#e04a86', testo: '#b4225e', scuro: '#6d0f37', chiaro: '#fbd3e1', pietra: '#f7b9cf',
    largo: 243, terra: 0.647, mob: 1.16, corpo: 0.8,
    fasi: [['Il basamento', 0], ['I portali', 0.12], ['La cupola', 0.45], ['I padiglioni', 0.6], ['I minareti', 0.75]],
  },
  {
    id: 'sydney', nome: 'Opera House', luogo: 'Sydney', anni: '1959–1973', metri: 67,
    frase: 'Vele di cemento ricoperte di piastrelle, tutte ritagliate dalla stessa sfera.',
    fatti: [['Spicchi prefabbricati', '2.194'], ['Piastrelle', 'oltre 1 milione'], ['Cantiere', '14 anni']],
    c: '#0fa891', testo: '#067060', scuro: '#04463d', chiaro: '#c4ece4', pietra: '#a9d9cf',
    largo: 267, terra: 0.595, mob: 1.06, corpo: 0.93,
    fasi: [['Il podio', 0], ['Le vele del teatro', 0.2], ['Le vele della sala grande', 0.4], ['Il ristorante', 0.6], ['Le vetrate', 0.8]],
  },
];
