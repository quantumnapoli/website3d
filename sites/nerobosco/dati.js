// Specie e periodi: base nazionale (legge 752 del 1985 e modifiche). Le regioni hanno calendari propri. Fonti nel README.
export const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export const SPECIE = [
  { id: 'bianco', nome: 'Bianco pregiato', latino: 'Tuber magnatum', da: [9, 1], a: [11, 31], periodo: 'dal 1° ottobre al 31 dicembre', intero: 'meta-bianco', fetta: 'l5', tinta: '#f3e2bd', com: 'Liscio fuori, chiaro dentro, con vene sottili. Si affetta crudo e non si cuoce.' },
  { id: 'nero', nome: 'Nero pregiato', latino: 'Tuber melanosporum', da: [10, 15], a: [2, 15], periodo: 'dal 15 novembre al 15 marzo', intero: 'intero2', fetta: 'l-nero', tinta: '#c9baf0', com: 'Scorza a verruche, dentro quasi nero con vene bianche. Regge un calore leggero.' },
  { id: 'estivo', nome: 'Nero estivo, o scorzone', latino: 'Tuber aestivum', da: [4, 1], a: [10, 30], periodo: 'dal 1° maggio al 30 novembre', intero: 'intero', fetta: 'l1', tinta: '#cbe56a', com: 'Verruche grosse a punta, dentro nocciola. Ha un profumo delicato: usane un po’ di più.' },
  { id: 'uncinato', nome: 'Uncinato', latino: 'Tuber uncinatum', da: [9, 1], a: [11, 31], periodo: 'dal 1° ottobre al 31 dicembre', intero: 'meta-uncinato', fetta: 'l3', tinta: '#f4b79f', com: 'Parente dello scorzone, più scuro dentro e più profumato.' },
];
const num = (m, g) => m * 100 + g, FINE = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** giorni di raccolta della specie in quel mese: null, 'tutto' o una frase */
export function nelMese(s, m) {
  const a = num(...s.da), b = num(...s.a), dentro = (g) => { const n = num(m, g); return a <= b ? n >= a && n <= b : n >= a || n <= b; };
  const i = dentro(1), f = dentro(FINE[m]); if (i && f) return 'tutto'; if (f) return `dal ${s.da[1]}`; if (i) return `fino al ${s.a[1]}`; return null;
}
export const PRODOTTI = [
  { id: 'salsa', nome: 'Salsa', sotto: 'di funghi e tartufo estivo', testo: 'Funghi tritati, tartufo estivo e olio. Si scalda appena in padella con un cucchiaio di acqua di cottura.', per: 'Tagliatelle, crostini, uova', formato: '180 g', sfondo: '#f4b79f', su: '#2b1713', alt: 'Vasetto alto di salsa di funghi e tartufo estivo, etichetta verde scuro' },
  { id: 'burro', nome: 'Burro', sotto: 'con tartufo bianchetto', testo: 'Burro e tartufo a pezzetti. Si aggiunge a fuoco spento, così il profumo resta nel piatto.', per: 'Risotto, purè, carne', formato: '80 g', sfondo: '#1d5a45', su: '#f1f6e8', alt: 'Vasetto basso di burro al tartufo bianchetto, etichetta rosa' },
  { id: 'olio', nome: 'Olio', sotto: 'extravergine e tartufo nero', testo: 'Per dare il tocco finale: bastano poche gocce sul piatto già pronto, mai in cottura.', per: 'Verdure, pesce, pizza bianca', formato: '100 ml', sfondo: '#c9baf0', su: '#241a40', alt: 'Bottiglietta di olio extravergine al tartufo nero, etichetta verde chiaro' },
  { id: 'sale', nome: 'Sale', sotto: 'marino, con tartufo estivo', testo: 'Sale marino a grani e scaglie di tartufo essiccato. Si mette alla fine, al posto del sale normale.', per: 'Patate, uova, bistecca', formato: '120 g', sfondo: '#cbe56a', su: '#12322a', alt: 'Vasetto di sale marino con tartufo estivo, etichetta lilla' },
];
