// MANTECA — sei gusti, sei mesi. Marchio di fantasia: i gusti seguono la stagione della frutta in Italia,
// nessun prezzo né dato commerciale inventato. La temperatura è quella tipica di una vetrina da gelato.
export const HERO = {
  word: 'MANTECA', parola: 'MANTECA', riga: 'Gelato di stagione',
  bg: '#f4ead8', ink: '#2a1a14', word3d: '#f2a2b2', side: '#b5455c',
  ingr: ['fragola', 'menta', 'nocciole', 'fico-meta', 'albicocca', 'scaglie'],
};

export const GUSTI = [
  {
    id: 'fragola', parola: 'FRAGOLA', cono: 'Cialda classica, fragole fresche e salsa',
    scoop: { color: '#f4a3b2', rough: 0.62, bits: 'pezzi', bitsColor: '#c8203c', bitsN: 70 }, mese: 'Aprile', word: 'APRILE', nome: 'Fragola', temp: -12, base: 'Sorbetto',
    frase: 'La prima frutta che arriva al banco.',
    testo: 'Fragole mature frullate con zucchero e un goccio di limone, senza latte: il colore è tutto loro.',
    ingredienti: ['Fragole', 'Zucchero', 'Limone', 'Acqua'],
    bg: '#f6b7c1', ink: '#4a1220', word3d: '#e4384f', side: '#8f1d30',
    ingr: ['fragola', 'fragola-meta', 'fragola', 'fragola-meta', 'fragola', 'fragola-meta'],
  },
  {
    id: 'albicocca', parola: 'ALBICOCCA', cono: 'Cialda al cacao, mezza albicocca e sciroppo',
    scoop: { color: '#f7a64c', rough: 0.58, bits: 'pezzi', bitsColor: '#e0731c', bitsN: 34 }, mese: 'Giugno', word: 'GIUGNO', nome: 'Albicocca', temp: -12, base: 'Sorbetto',
    frase: 'Morbida come il frutto quando cede.',
    testo: 'Si aspetta che le albicocche siano quasi troppo mature, poi si passano con la buccia e si mantecano piano.',
    ingredienti: ['Albicocche', 'Zucchero', 'Limone', 'Acqua'],
    bg: '#f59a3e', ink: '#3b1504', word3d: '#fff0dc', side: '#b65a16',
    ingr: ['albicocca', 'albicocca-meta', 'albicocca', 'albicocca-meta', 'albicocca', 'albicocca-meta'],
  },
  {
    id: 'menta', parola: 'MENTA', cono: 'Cono bordato di fondente, foglie fresche',
    scoop: { color: '#d8eedb', rough: 0.6, bits: 'scaglie', bitsColor: '#2b1a12', bitsN: 90 }, mese: 'Luglio', word: 'LUGLIO', nome: 'Menta fresca', temp: -13, base: 'Crema',
    frase: 'Foglie in infusione, non sciroppo verde.',
    testo: 'Le foglie restano una notte nel latte freddo; il cioccolato fondente si versa a filo alla fine e si rompe in scaglie.',
    ingredienti: ['Latte', 'Menta fresca', 'Panna', 'Cioccolato fondente'],
    bg: '#bfe0c6', ink: '#12331f', word3d: '#2f7d4e', side: '#174a2c',
    ingr: ['menta', 'scaglie', 'menta', 'scaglie', 'menta', 'scaglie'],
  },
  {
    id: 'fico', parola: 'FICO', cono: 'Cialda arrotolata, fico aperto e miele',
    scoop: { color: '#8c4767', rough: 0.56, bits: 'semi', bitsColor: '#3b0f22', bitsN: 160 }, mese: 'Agosto', word: 'AGOSTO', nome: 'Fico', temp: -12, base: 'Crema',
    frase: 'Il frutto aperto a metà, dentro la crema.',
    testo: 'Fichi neri cotti appena, una parte nella crema e una lasciata a pezzi: si trovano i semi sotto i denti.',
    ingredienti: ['Fichi', 'Latte', 'Panna', 'Zucchero'],
    bg: '#5e2b4f', ink: '#fbe7f1', word3d: '#f39bc0', side: '#7c2a55',
    ingr: ['fico', 'fico-meta', 'fico', 'fico-meta', 'fico', 'fico-meta'],
  },
  {
    id: 'nocciola', parola: 'NOCCIOLA', cono: 'Bordo al cioccolato e granella tostata',
    scoop: { color: '#b98a5e', rough: 0.6, bits: 'granella', bitsColor: '#8a5428', bitsN: 70 }, mese: 'Ottobre', word: 'OTTOBRE', nome: 'Nocciola', temp: -13, base: 'Crema',
    frase: 'Tostata il giorno stesso.',
    testo: 'Le nocciole si tostano al mattino e si macinano in pasta; nella vetrina restano solo quelle di quella settimana.',
    ingredienti: ['Nocciole tostate', 'Latte', 'Panna', 'Zucchero'],
    bg: '#c8a27a', ink: '#2c1808', word3d: '#fff4e4', side: '#7a4d27',
    ingr: ['nocciole', 'nocciola-guscio', 'nocciole', 'nocciola-guscio', 'nocciole', 'nocciola-guscio'],
  },
  {
    id: 'fondente', parola: 'FONDENTE', cono: 'Cialda nera, colata di fondente e fave di cacao',
    scoop: { color: '#3e2218', rough: 0.34, bits: 'granella', bitsColor: '#22110b', bitsN: 50 }, mese: 'Gennaio', word: 'GENNAIO', nome: 'Cioccolato fondente', temp: -14, base: 'Sorbetto',
    frase: 'Senza latte, più scuro del cacao.',
    testo: 'Cacao e cioccolato fondente sciolti in acqua calda e mantecati a lungo: denso come una crema, nessun latticino.',
    ingredienti: ['Cioccolato fondente', 'Cacao', 'Zucchero', 'Acqua'],
    bg: '#cfe0ee', ink: '#1d130f', word3d: '#3a2117', side: '#1d0f09',
    ingr: ['cioccolato', 'cacao', 'cioccolato', 'cacao', 'cioccolato', 'cacao'],
  },
];
