// VALICO — i sei modelli. Brand di fantasia: nomi dei modelli, pesi e specifiche sono inventati.
// Le quote dei valichi sono dati reali (fonti in README.md): sono l'unico numero "vero" della pagina.
// Colori: bg = fondo pieno della scena, ink = testo, word/side = faccia e fianco delle lettere 3D,
// line = tratto delle curve di livello, swatches = vernici del telaio (c colore, m metallo, r ruvidità, k "cromo").

export const MODELLI = [
  {
    id: 'stelvio', nome: 'STELVIO', valico: 'Passo dello Stelvio', quota: 2757, tipo: 'corsa', tipoLabel: 'Corsa aero',
    frase: 'Quarantotto tornanti in un solo telaio: profili tronchi, niente che sporga.',
    sterzo: 73.0,
    specs: [['Peso', '7,4 kg'], ['Telaio', 'carbonio, profili tronchi'], ['Ruote', '50 mm carbonio'], ['Gomme', '28 mm'], ['Trasmissione', '2 × 12']],
    bg: '#183f3a', ink: '#eef3e4', word: '#d6e7c9', side: '#0f2a26', line: '#2c5e55', dark: '#0b211e',
    swatches: [
      { nome: 'Vermiglio', c: '#f2542d' },
      { nome: 'Ghiaccio', c: '#dfe8ea' },
      { nome: 'Carbonio', c: '#1d1f22', m: 0.2, r: 0.5 },
    ],
  },
  {
    id: 'gavia', nome: 'GAVIA', valico: 'Passo di Gavia', quota: 2621, tipo: 'gravel', tipoLabel: 'Gravel',
    frase: 'Per quando l’asfalto finisce e la strada sale lo stesso.',
    sterzo: 71.5,
    specs: [['Peso', '8,9 kg'], ['Telaio', 'alluminio idroformato'], ['Ruote', '25 mm alluminio'], ['Gomme', '45 mm tassellate'], ['Trasmissione', '1 × 12']],
    bg: '#c8a978', ink: '#26201a', word: '#f1e3c7', side: '#8d6f45', line: '#b29262', dark: '#2a2219',
    swatches: [
      { nome: 'Lichene', c: '#5f6f3c' },
      { nome: 'Ruggine', c: '#a8492a' },
      { nome: 'Ardesia', c: '#3b4248' },
    ],
  },
  {
    id: 'pordoi', nome: 'PORDOI', valico: 'Passo Pordoi', quota: 2239, tipo: 'crono', tipoLabel: 'Cronometro',
    frase: 'Da soli contro il cronometro: una ruota piena e le braccia avanti.',
    sterzo: 73.0,
    specs: [['Peso', '8,6 kg'], ['Telaio', 'carbonio, sezioni a lama'], ['Ruote', 'lenticolare / 80 mm'], ['Gomme', '25 mm'], ['Trasmissione', '2 × 12']],
    bg: '#2a2f8f', ink: '#eef0ff', word: '#b9c1ff', side: '#171a5c', line: '#3d43a6', dark: '#12143f',
    swatches: [
      { nome: 'Perla', c: '#eceae4' },
      { nome: 'Lime', c: '#c6e84a' },
      { nome: 'Notte', c: '#17181c', m: 0.2, r: 0.45 },
    ],
  },
  {
    id: 'giau', nome: 'GIAU', valico: 'Passo Giau', quota: 2236, tipo: 'pista', tipoLabel: 'Pista',
    frase: 'Un rapporto solo, niente freni. Si parte e si gira.',
    sterzo: 74.5,
    specs: [['Peso', '7,9 kg'], ['Telaio', 'acciaio a congiunzioni'], ['Ruote', 'tre razze / lenticolare'], ['Gomme', '23 mm'], ['Trasmissione', 'scatto fisso 49 × 15']],
    bg: '#f0bf2f', ink: '#1d1a12', word: '#fff2c8', side: '#b98a12', line: '#dcaa1d', dark: '#231d0c',
    swatches: [
      { nome: 'Cromo', c: '#d9dde2', m: 1, r: 0.12, k: true },
      { nome: 'Nero', c: '#151518' },
      { nome: 'Celeste', c: '#7fc6d8' },
    ],
  },
  {
    id: 'fedaia', nome: 'FEDAIA', valico: 'Passo Fedaia', quota: 2057, tipo: 'citta', tipoLabel: 'Città',
    frase: 'Telaio basso, parafanghi lunghi, portapacchi: la salita la lasci agli altri.',
    sterzo: 69.0,
    specs: [['Peso', '13,8 kg'], ['Telaio', 'acciaio, passaggio basso'], ['Ruote', '700 C, 36 raggi'], ['Gomme', '40 mm'], ['Trasmissione', 'mozzo a 7 rapporti']],
    bg: '#9fc7cf', ink: '#14262b', word: '#eaf6f7', side: '#5f8f99', line: '#8bb5be', dark: '#13272c',
    swatches: [
      { nome: 'Panna', c: '#efe4cc' },
      { nome: 'Salvia', c: '#8ea58a' },
      { nome: 'Bordeaux', c: '#6e2231' },
    ],
  },
  {
    id: 'mortirolo', nome: 'MORTIROLO', valico: 'Passo del Mortirolo', quota: 1852, tipo: 'mtb', tipoLabel: 'Trail',
    frase: 'Dove la pendenza smette di essere un numero e diventa un sentiero.',
    sterzo: 65.5,
    specs: [['Peso', '12,9 kg'], ['Telaio', 'alluminio, front'], ['Forcella', '130 mm'], ['Gomme', '29 × 2,4'], ['Trasmissione', '1 × 12']],
    bg: '#6c2233', ink: '#ffe9e4', word: '#ffb8a6', side: '#3f1019', line: '#7f3344', dark: '#2a0c13',
    swatches: [
      { nome: 'Petrolio', c: '#226b68' },
      { nome: 'Arancio', c: '#f0782f' },
      { nome: 'Grafite', c: '#3a3d42', m: 0.35, r: 0.5 },
    ],
  },
];

/** Scala del righello (quota in metri). */
export const RIGHELLO = { min: 1800, max: 2800 };

/**
 * Taglia dall'altezza del ciclista. Formula dichiarata (indicativa, non è una visita biomeccanica):
 * telaio (cm) = cavallo × 0,65 ≈ altezza × 0,305 (cavallo stimato 0,47 × altezza);
 * sella (cm, dal movimento centrale) = cavallo × 0,883 ≈ altezza × 0,415. Le bici da trail e da città usano solo la lettera.
 */
export function taglia(altezza) {
  const cm = Math.round(altezza * 0.305);
  const lettera = cm < 50 ? 'XS' : cm < 53 ? 'S' : cm < 56 ? 'M' : cm < 59 ? 'L' : 'XL';
  const sella = (altezza * 0.415).toFixed(1).replace('.', ',');
  return { cm, lettera, sella };
}
