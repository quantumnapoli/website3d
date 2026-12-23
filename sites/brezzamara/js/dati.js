// Tutto il catalogo sta qui: è un marchio di fantasia, quindi niente prezzi, formati o disponibilità.
export const FAMIGLIE = [
  { id: 'agrumi', nome: 'Agrumi', ruolo: 'nota di testa', note: ['Limone', 'Bergamotto', 'Pompelmo', 'Arancia amara', 'Mandarino'] },
  { id: 'mare', nome: 'Mare', ruolo: 'nota di cuore', note: ['Sale marino', 'Alga', 'Giglio di mare', 'Rosmarino', 'Ginepro'] },
  { id: 'legni', nome: 'Legni', ruolo: 'nota di fondo', note: ['Cedro', 'Vetiver', 'Sandalo', 'Pino marittimo', 'Legno di fico'] },
];
export const PROFUMI = [
  { id: 'scorza-amara', nome: 'Scorza Amara', figura: 'limone', inchiostro: '#3a3608', fondo: ['#fbf5c8', '#f2df74'], tinta: '#e5b92c', mix: [.7, .15, .15],
    frase: 'Limone, pompelmo e arancia amara. Pulito e un po’ aspro, come la buccia appena strappata.',
    quando: 'La mattina e nei giorni caldi', dove: 'In ufficio, in viaggio, dopo la doccia', note: [['Limone', 'Pompelmo', 'Arancia amara'], ['Rosmarino'], ['Vetiver']] },
  { id: 'ora-di-sale', nome: 'Ora di Sale', figura: 'conchiglia', inchiostro: '#0b3c47', fondo: ['#eef7f4', '#aedbdc'], tinta: '#3f9fa8', mix: [.25, .6, .15],
    frase: 'Sale, alghe e giglio di mare. Ricorda la pelle asciugata al sole dopo il bagno.',
    quando: 'Tutto il giorno, d’estate anche la sera', dove: 'Al mare, all’aperto, con una camicia di lino', note: [['Bergamotto', 'Limone'], ['Sale marino', 'Alga', 'Giglio di mare'], ['Cedro']] },
  { id: 'rosmarino-al-vento', nome: 'Rosmarino al Vento', figura: 'rosmarino', inchiostro: '#203826', fondo: ['#f1f4e6', '#bfd2b4'], tinta: '#6e9468', mix: [.2, .45, .35],
    frase: 'Erbe della costa, ginepro e pino. Fresco e asciutto, senza niente di dolce.',
    quando: 'Di giorno, in primavera e in autunno', dove: 'Una camminata, il fine settimana, il lavoro', note: [['Pompelmo', 'Bergamotto'], ['Rosmarino', 'Ginepro', 'Sale marino'], ['Pino marittimo']] },
  { id: 'fico-ombra', nome: 'Fico d’Ombra', figura: 'fico', inchiostro: '#451b33', fondo: ['#faeeea', '#e3bcc4'], tinta: '#b0566e', mix: [.3, .2, .5],
    frase: 'Mandarino, legno di fico e sandalo. Morbido e fruttato, con un fondo cremoso.',
    quando: 'Dal pomeriggio alla sera', dove: 'Una cena fuori, un invito, le sere di fine estate', note: [['Mandarino', 'Bergamotto'], ['Giglio di mare', 'Sale marino'], ['Legno di fico', 'Sandalo']] },
  { id: 'resina', nome: 'Resina', figura: 'pigna', inchiostro: '#fff0d8', fondo: ['#7d4c29', '#3a2013'], tinta: '#a3602c', mix: [.15, .15, .7],
    frase: 'Pino, cedro e vetiver. Caldo e secco, come un bosco vicino al mare d’inverno.',
    quando: 'La sera e nei mesi freddi', dove: 'Con un cappotto, a teatro, davanti al camino', note: [['Arancia amara', 'Mandarino'], ['Ginepro'], ['Pino marittimo', 'Cedro', 'Vetiver']] },
];
export const DOMANDE = [
  { testo: 'Quando lo metteresti?', voci: [['La mattina', [3, 2, 2, 0, 0]], ['Tutto il giorno', [1, 3, 2, 1, 0]], ['La sera', [0, 0, 1, 3, 3]]] },
  { testo: 'Quale odore ti piace di più?', voci: [['La buccia di un agrume', [5, 1, 0, 1, 0]], ['L’aria di mare', [0, 5, 2, 0, 0]], ['Le erbe strofinate tra le dita', [1, 0, 5, 0, 1]], ['Un frutto maturo', [0, 0, 0, 5, 0]], ['La legna e il bosco', [0, 0, 1, 1, 5]]] },
  { testo: 'Quanto vuoi che si senta?', voci: [['Solo da vicino', [2, 2, 1, 0, 0]], ['Anche quando passo', [0, 0, 1, 2, 2]]] },
];
