// Testi che cambiano con le scelte di chi visita.
export const VERNICI = {
  ambra: { nome: 'Ambra', filtro: 'hue-rotate(16deg) saturate(1.02) brightness(1.16)', piano: '#2b3fd6', testo: '#ffffff', frase: 'Chiara e dorata: lascia vedere bene la venatura dell’abete.' },
  arancio: { nome: 'Arancio', filtro: 'none', piano: '#17b9ae', testo: '#1d1233', frase: 'Quella della fotografia: calda, con i bordi più scuri del centro.' },
  rosso: { nome: 'Rosso', filtro: 'hue-rotate(-13deg) saturate(1.05) brightness(.9)', piano: '#ffb8cf', testo: '#1d1233', frase: 'Più piena e profonda, stesa in più mani sottili.' },
  bruno: { nome: 'Bruno', filtro: 'hue-rotate(4deg) saturate(.62) brightness(.72)', piano: '#f5ec52', testo: '#1d1233', frase: 'Scura e sobria: in orchestra si confonde con gli strumenti di una volta.' },
};
export const SINTOMI = [
  { q: 'Le corde sono dure da premere', r: 'Di solito sono troppo alte: controlliamo ponticello, capotasto e tastiera e li portiamo alla misura giusta per la tua mano.' },
  { q: 'I piroli scivolano', r: 'Lo strumento si scorda da solo. Puliamo e ingrassiamo i piroli; se i fori si sono allargati li rialesiamo e adattiamo piroli nuovi.' },
  { q: 'Qualcosa ronza', r: 'Può essere una scollatura del bordo, una corda consumata o un filetto lento. Battiamo la cassa con le nocche, troviamo il punto e lo incolliamo.' },
  { q: 'Il suono è spento', r: 'Spesso è l’anima, il cilindretto di abete fra tavola e fondo: basta spostarla di poco per cambiare voce allo strumento. È il lavoro che vedi nel video.' },
  { q: 'C’è una crepa', r: 'Allenta appena le corde, non incollare niente e portacelo. Le crepe si chiudono con colla animale e, se serve, si rinforzano dall’interno.' },
  { q: 'L’arco non prende', r: 'Il crine è consumato o senza pece. Rifacciamo l’incrinatura e controlliamo nasetto, vite e dirittura della bacchetta.' },
];
// lunghezza della cassa e totale in centimetri, misure usuali
export const MISURE = [
  { da: 58, n: '4/4', cassa: 35.5, tot: 59.5 }, { da: 56, n: '3/4', cassa: 33.5, tot: 56 }, { da: 51, n: '1/2', cassa: 31, tot: 52 },
  { da: 47, n: '1/4', cassa: 28.5, tot: 48 }, { da: 42, n: '1/8', cassa: 25.5, tot: 43.5 }, { da: 39, n: '1/10', cassa: 23.5, tot: 40.5 }, { da: 0, n: '1/16', cassa: 21, tot: 36.5 },
];
export const CORDE = {
  sintetiche: { t: 'Un’anima di fibra sintetica avvolta in metallo. Sono le più usate: suono caldo e accordatura che regge.', smorza: 1.5, colore: '#e9e4da' },
  acciaio: { t: 'Pronte e precise, reggono bene l’accordatura. Comode per chi comincia e per le misure piccole; spesso si montano con i tiracantini.', smorza: 1.05, colore: '#ffffff' },
  budello: { t: 'Suono morbido e ricco, il più vicino alla musica antica. Sentono l’umidità e chiedono di accordare più spesso.', smorza: 2.5, colore: '#f3d9a0' },
};
