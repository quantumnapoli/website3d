// CANTALUPPO — le quattro birre. K: quanta luce in più assorbe la birra (rosso, verde, blu) rispetto alla ripresa di partenza.
export const BIRRE = [
  { id: 'chiara', nome: 'Chiara', stile: 'Pils', K: [0, 0, 0], pagina: '#c3e4f2', banda: '#ffdc5e', testo: '#0c2a21', oro: '#0c2a21', punto: '#f3b413',
    che: 'Secca, leggera, con un amaro pulito.', malto: 'Malto pils', luppolo: 'Luppoli da aroma, a fine bollitura', grado: '4,5–5,5% vol', con: 'Fritti, pizza, formaggi freschi' },
  { id: 'luppolata', nome: 'Luppolata', stile: 'IPA', K: [0.02, 0.13, -0.05], pagina: '#c4ecd2', banda: '#0f8f56', testo: '#ffffff', oro: '#0c2a21', punto: '#e58a1c',
    che: 'Profuma di agrumi e resina, l’amaro si sente.', malto: 'Malto pale', luppolo: 'Tanto luppolo, anche a freddo', grado: '5,5–7% vol', con: 'Hamburger, piatti piccanti, salumi' },
  { id: 'rossa', nome: 'Rossa', stile: 'Red ale', K: [0.17, 0.66, 0.12], pagina: '#ffd3c6', banda: '#d63c25', testo: '#ffffff', oro: '#ffffff', punto: '#b4431c',
    che: 'Rotonda, sa di caramello e crosta di pane.', malto: 'Malto caramello', luppolo: 'Poco, per equilibrio', grado: '4,5–6% vol', con: 'Arrosti, funghi, formaggi stagionati' },
  { id: 'scura', nome: 'Scura', stile: 'Stout', K: [1.35, 1.95, 2.3], pagina: '#cfdad8', banda: '#14231e', testo: '#f4efe4', oro: '#f4efe4', punto: '#2a1710',
    che: 'Nera, con note di caffè e cacao.', malto: 'Malto e orzo tostati', luppolo: 'Poco, per l’amaro', grado: '4,5–7% vol', con: 'Brasati, ostriche, dolci al cioccolato' },
];
