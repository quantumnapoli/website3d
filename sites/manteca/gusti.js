// MANTECA — sei gusti, sei mesi. Marchio di fantasia: i gusti seguono la stagione della frutta in Italia,
// nessun prezzo né dato commerciale inventato. La temperatura è quella tipica di una vetrina da gelato.
export const HERO = {
  word: 'MANTECA',
  bg: '#f4ead8', ink: '#2a1a14', word3d: '#f2a2b2', side: '#b5455c',
  ingr: ['fragola', 'menta', 'nocciole', 'fico-meta', 'albicocca', 'scaglie', 'cacao', 'fragola-meta'],
};

export const GUSTI = [
  {
    id: 'fragola', mese: 'Aprile', word: 'APRILE', nome: 'Fragola', temp: -12, base: 'Sorbetto',
    frase: 'La prima frutta che arriva al banco.',
    testo: 'Fragole mature frullate con zucchero e un goccio di limone, senza latte: il colore è tutto loro.',
    ingredienti: ['Fragole', 'Zucchero', 'Limone', 'Acqua'],
    bg: '#f6b7c1', ink: '#4a1220', word3d: '#e4384f', side: '#8f1d30',
    ingr: ['fragola', 'fragola-meta', 'fragola', 'fragola-meta', 'fragola', 'fragola-meta'],
  },
  {
    id: 'albicocca', mese: 'Giugno', word: 'GIUGNO', nome: 'Albicocca', temp: -12, base: 'Sorbetto',
    frase: 'Morbida come il frutto quando cede.',
    testo: 'Si aspetta che le albicocche siano quasi troppo mature, poi si passano con la buccia e si mantecano piano.',
    ingredienti: ['Albicocche', 'Zucchero', 'Limone', 'Acqua'],
    bg: '#f59a3e', ink: '#3b1504', word3d: '#fff0dc', side: '#b65a16',
    ingr: ['albicocca', 'albicocca-meta', 'albicocca', 'albicocca-meta', 'albicocca', 'albicocca-meta'],
  },
  {
    id: 'menta', mese: 'Luglio', word: 'LUGLIO', nome: 'Menta fresca', temp: -13, base: 'Crema',
    frase: 'Foglie in infusione, non sciroppo verde.',
    testo: 'Le foglie restano una notte nel latte freddo; il cioccolato fondente si versa a filo alla fine e si rompe in scaglie.',
    ingredienti: ['Latte', 'Menta fresca', 'Panna', 'Cioccolato fondente'],
    bg: '#bfe0c6', ink: '#12331f', word3d: '#2f7d4e', side: '#174a2c',
    ingr: ['menta', 'scaglie', 'menta', 'scaglie', 'menta', 'scaglie'],
  },
  {
    id: 'fico', mese: 'Agosto', word: 'AGOSTO', nome: 'Fico', temp: -12, base: 'Crema',
    frase: 'Il frutto aperto a metà, dentro la crema.',
    testo: 'Fichi neri cotti appena, una parte nella crema e una lasciata a pezzi: si trovano i semi sotto i denti.',
    ingredienti: ['Fichi', 'Latte', 'Panna', 'Zucchero'],
    bg: '#5e2b4f', ink: '#fbe7f1', word3d: '#f39bc0', side: '#7c2a55',
    ingr: ['fico', 'fico-meta', 'fico', 'fico-meta', 'fico', 'fico-meta'],
  },
  {
    id: 'nocciola', mese: 'Ottobre', word: 'OTTOBRE', nome: 'Nocciola', temp: -13, base: 'Crema',
    frase: 'Tostata il giorno stesso.',
    testo: 'Le nocciole si tostano al mattino e si macinano in pasta; nella vetrina restano solo quelle di quella settimana.',
    ingredienti: ['Nocciole tostate', 'Latte', 'Panna', 'Zucchero'],
    bg: '#c8a27a', ink: '#2c1808', word3d: '#fff4e4', side: '#7a4d27',
    ingr: ['nocciole', 'nocciola-guscio', 'nocciole', 'nocciola-guscio', 'nocciole', 'nocciola-guscio'],
  },
  {
    id: 'fondente', mese: 'Gennaio', word: 'GENNAIO', nome: 'Cioccolato fondente', temp: -14, base: 'Sorbetto',
    frase: 'Senza latte, più scuro del cacao.',
    testo: 'Cacao e cioccolato fondente sciolti in acqua calda e mantecati a lungo: denso come una crema, nessun latticino.',
    ingredienti: ['Cioccolato fondente', 'Cacao', 'Zucchero', 'Acqua'],
    bg: '#cfe0ee', ink: '#1d130f', word3d: '#3a2117', side: '#1d0f09',
    ingr: ['cioccolato', 'cacao', 'scaglie', 'cioccolato', 'cacao', 'scaglie'],
  },
];
