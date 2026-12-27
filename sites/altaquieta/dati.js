// ALTAQUIETA — voli, orari, comportamento dei testi. Posti e durate sono esempi: li conferma l'operatore.
export const VOLI = [
  { id: 'gruppo', nome: 'Con altri passeggeri', breve: 'fino a otto in cesta', form: 'con altri passeggeri', bottone: 'Prenota un posto', testo: 'Una cesta grande, divisa in scomparti. È il modo più semplice per volare: scegli la mattina e ti unisci agli altri.', dati: [['In volo', 'circa un’ora'], ['In tutto', 'circa tre ore'], ['Posti', 'da 1 a 8']], persone: 8, max: 8 },
  { id: 'privato', nome: 'Volo privato', breve: 'solo la tua famiglia o i tuoi amici', form: 'con un volo privato', bottone: 'Prenota la cesta', testo: 'La cesta è tutta vostra. Va bene per una famiglia, un compleanno o una proposta con i testimoni a bordo.', dati: [['In volo', 'circa un’ora'], ['In tutto', 'circa tre ore'], ['Posti', 'da 2 a 5']], persone: 4, max: 5 },
  { id: 'coppia', nome: 'In due', breve: 'voi e il pilota', form: 'in coppia', bottone: 'Prenota per due', testo: 'La cesta più piccola. Il pilota sta di lato e parla solo se glielo chiedete. All’atterraggio si brinda in mezzo al campo.', dati: [['In volo', 'circa un’ora'], ['In tutto', 'circa tre ore'], ['Posti', '2']], persone: 2, max: 2 },
];
export const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

/** ora dell'alba in minuti (ora di legge) a metà mese, per l'Italia centrale (43,3° N, 11,3° E): formula del NOAA semplificata */
export function alba(m, lat = 43.3, lon = 11.3) {
  const g = Math.round(30.4 * m + 15), r = Math.PI / 180, a = (2 * Math.PI / 365) * (g - 1 + 0.25);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(a) - 0.032077 * Math.sin(a) - 0.014615 * Math.cos(2 * a) - 0.040849 * Math.sin(2 * a));
  const d = 0.006918 - 0.399912 * Math.cos(a) + 0.070257 * Math.sin(a) - 0.006758 * Math.cos(2 * a) + 0.000907 * Math.sin(2 * a) - 0.002697 * Math.cos(3 * a) + 0.00148 * Math.sin(3 * a);
  const h = Math.acos(Math.cos(90.833 * r) / (Math.cos(lat * r) * Math.cos(d)) - Math.tan(lat * r) * Math.tan(d)) / r;
  return 720 - 4 * (lon + h) - eq + 60 + (m >= 3 && m <= 9 ? 60 : 0);
}
export const ora = (t) => { const x = Math.round(t / 5) * 5; return `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`; };
export const FASI = [
  [-50, 'Ci troviamo al campo', 'Caffè, presentazioni e due regole per salire e per atterrare.'],
  [-30, 'Si gonfia il pallone', 'Prima un ventilatore, poi la fiamma. Chi vuole tiene aperta la bocca della tela.'],
  [5, 'Si parte', 'Con la prima luce, quando l’aria è ferma.'],
  [65, 'Si atterra', 'In un campo libero: ogni volta è un posto diverso.'],
  [90, 'Si brinda', 'Pane, salumi e un calice, mentre si ripiega la tela.'],
];
