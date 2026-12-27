// MONTAMONDO — i cinque monumenti: dati verificati (fonti nel README), colori e inquadrature.
// scala: metri → unità di scena. largo/alto: ingombro in unità, usato per inquadrare. el: altezza dello sguardo (radianti).
export const MONUMENTI = [
  {
    id: 'eiffel', nome: 'Torre Eiffel', luogo: 'Parigi', anni: '1887–1889', metri: 330,
    frase: 'Un traliccio di ferro: prima i quattro piloni, poi gli archi, poi il fusto fino in cima.',
    fatti: [['Pezzi in ferro', '18.038'], ['Rivetti', '2,5 milioni'], ['Ferro', '7.300 t']],
    c: '#c5391d', testo: '#ab2c12', scuro: '#5a1407', chiaro: '#f0c4b8', pietra: '#c9c3bd',
    scala: 0.0128, largo: 3.3, alto: 4.25, el: 0.1, az: 0.5, giro: 0.95, gru: { x: -1.75, z: -1.1, h: 2.5 },
  },
  {
    id: 'colosseo', nome: 'Colosseo', luogo: 'Roma', anni: '72–80 d.C.', metri: 48,
    frase: 'Un anello di archi: prima l’arena e le gradinate, poi la facciata, un ordine sopra l’altro.',
    fatti: [['Arcate per piano', '80'], ['Pianta', '188 × 156 m'], ['Pietra', 'travertino']],
    c: '#e79a22', testo: '#8a5200', scuro: '#6a3d05', chiaro: '#f7ddb0', pietra: '#efc986',
    scala: 0.0262, largo: 5.3, alto: 1.5, el: 0.33, az: 1.9, giro: 0.8, gru: { x: 2.3, z: -1.9, h: 2.5 },
  },
  {
    id: 'towerbridge', nome: 'Tower Bridge', luogo: 'Londra', anni: '1886–1894', metri: 65,
    frase: 'Due torri, le passerelle in alto e una strada che si alza per far passare le navi.',
    fatti: [['Lunghezza', '244 m'], ['Apertura', 'fino a 83°'], ['Passerelle', 'a 42 m dal fiume']],
    c: '#1f5be0', testo: '#1a4cc0', scuro: '#0b2468', chiaro: '#c3d3f8', pietra: '#dde5f7',
    scala: 0.0236, largo: 6.3, alto: 1.62, el: 0.15, az: 0.42, giro: -0.8, gru: { x: -0.2, z: -1.9, h: 2.5 },
  },
  {
    id: 'tajmahal', nome: 'Taj Mahal', luogo: 'Agra', anni: '1632–1653', metri: 73,
    frase: 'Tutto simmetrico: il basamento, i quattro portali, la grande cupola, i quattro minareti.',
    fatti: [['Lato del basamento', '95 m'], ['Minareti', 'oltre 40 m'], ['Rivestimento', 'marmo bianco']],
    c: '#e04a86', testo: '#b4225e', scuro: '#6d0f37', chiaro: '#fbd3e1', pietra: '#f7b9cf',
    scala: 0.0362, largo: 4.9, alto: 2.68, el: 0.13, az: 0.36, giro: 0.8, gru: { x: 2.45, z: -1.7, h: 3 },
  },
  {
    id: 'sydney', nome: 'Opera House', luogo: 'Sydney', anni: '1959–1973', metri: 67,
    frase: 'Vele di cemento ricoperte di piastrelle, tutte ritagliate dalla stessa sfera.',
    fatti: [['Spicchi prefabbricati', '2.194'], ['Piastrelle', 'oltre 1 milione'], ['Cantiere', '14 anni']],
    c: '#0fa891', testo: '#067060', scuro: '#04463d', chiaro: '#c4ece4', pietra: '#a9d9cf',
    scala: 0.0296, largo: 5.6, alto: 2, el: 0.2, az: -0.5, giro: 0.95, gru: { x: -2.4, z: -1.9, h: 2.6 },
  },
];
