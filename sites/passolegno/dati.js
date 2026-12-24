// PASSOLEGNO — testi e dati. I prezzi sono inventati e in pagina lo si dice.
export const LEGNI = [
  { id: 'naturale', nome: 'Rovere naturale', testo: 'Il più richiesto: duro, regolare, color miele chiaro. Con un olio neutro resta com’è appena piallato.', dove: 'Soggiorno, camere, corridoi', luce: 'Scalda un poco con gli anni', eu: 58, tinta: '#cda97f' },
  { id: 'frassino', nome: 'Frassino chiaro', testo: 'Quasi bianco, con la vena lunga e fine. Allarga le stanze piccole e quelle rivolte a nord.', dove: 'Camere, studi, case piccole', luce: 'Ingiallisce leggermente', eu: 54, tinta: '#e4d4ba' },
  { id: 'miele', nome: 'Rovere miele', testo: 'Rovere passato con un olio ambrato. La vena si apre e il pavimento prende luce anche d’inverno.', dove: 'Cucina, zona pranzo', luce: 'Tono stabile', eu: 62, tinta: '#c48e4e' },
  { id: 'noce', nome: 'Noce', testo: 'Bruno, elegante, più tenero del rovere. Sta bene con pareti colorate e mobili chiari.', dove: 'Studio, camera, sala', luce: 'Schiarisce al sole', eu: 84, tinta: '#74523a' },
  { id: 'fume', nome: 'Rovere fumé', testo: 'Rovere scurito fino al grigio bruno. Nasconde bene i segni di tutti i giorni.', dove: 'Ingresso, negozi, uffici', luce: 'Tono stabile', eu: 72, tinta: '#6a5c4e' },
];
export const PARETI = [
  { id: 'celeste', nome: 'Celeste, com’è nella foto', hex: '#6fa3c8', vera: true }, { id: 'menta', nome: 'Verde menta', hex: '#7cc7a2' }, { id: 'corallo', nome: 'Corallo', hex: '#ff7b62' }, { id: 'limone', nome: 'Giallo', hex: '#f3cd3c' }, { id: 'rosa', nome: 'Rosa', hex: '#f2a5b8' },
];
export const POSA_EU = { italiana: 34, ungherese: 42, correre: 24 };
export const FONDI = { massetto: { nome: 'Massetto nuovo', eu: 0 }, piastrelle: { nome: 'Vecchie piastrelle', eu: 9 }, parquet: { nome: 'Parquet da togliere', eu: 14 } };
