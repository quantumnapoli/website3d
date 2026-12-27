// Testi e numeri di Bracecalda. Le stime di potenza sono dimostrative: una regola semplice, volume per un coefficiente.
export const USI = [
  { id: 'legna', voce: 'La accendo la sera', nome: 'Stufa a legna', perche: 'Si scalda in fretta e non le serve la corrente. La ricarichi a mano.' },
  { id: 'pellet', voce: 'Tutti i giorni, a orari fissi', nome: 'Stufa a pellet', perche: 'La programmi e parte da sola. Le serve una presa elettrica vicina.' },
  { id: 'maiolica', voce: 'Calore lento, tutto il giorno', nome: 'Stufa in maiolica', perche: 'La carichi una o due volte e continua a scaldare per ore. Pesa, quindi si controlla il pavimento.' },
  { id: 'camino', voce: 'Ho già un camino aperto', nome: 'Inserto per caminetto', perche: 'Entra nel camino che hai e lo chiude con un vetro. Si riusa la canna, se è in buono stato.' },
];
export const CASE = [
  { id: 'vecchia', voce: 'Infissi vecchi', k: 0.045 },
  { id: 'media', voce: 'Rinnovata in parte', k: 0.035 },
  { id: 'nuova', voce: 'Ben isolata', k: 0.022 },
];
export const ALTEZZA = 2.7;
export const potenza = (mq, k) => Math.max(2, Math.round(mq * ALTEZZA * k * 2) / 2);
