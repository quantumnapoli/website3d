// Testi del planetario. Spettacoli, durate e percorsi sono dimostrativi; miti e dati astronomici sono reali.
export const STORIE = {
  scorpione: ['Scorpione', 'Orione si vantava di poter uccidere ogni animale. Gaia gli mandò contro uno scorpione.', 'La stella rossa è Antares, il cuore.'],
  cigno: ['Cigno', 'Zeus prese la forma di un cigno per avvicinarsi a Leda, regina di Sparta.', 'Vola lungo la Via Lattea: Deneb è la coda, Albireo il becco.'],
  cassiopea: ['Cassiopea', 'Una regina che si credeva più bella delle ninfe del mare. Fu legata al suo trono, in cielo.', 'Gira intorno al Polo e dall’Italia non tramonta mai.'],
  orione: ['Orione', 'Il cacciatore sorge solo quando lo Scorpione è già sceso: in cielo non si incontrano mai.', 'Betelgeuse è la spalla rossa, Rigel il piede azzurro.'],
  lira: ['Lira', 'Lo strumento di Orfeo. Quando lui morì, Zeus lo mise fra le stelle.', 'Vega è una delle stelle più luminose del cielo.'],
  aquila: ['Aquila', 'Portava i fulmini di Zeus.', 'La sua luce più viva, Altair, è a soli 17 anni luce.'],
  orsa: ['Grande Carro', 'Sette stelle dell’Orsa Maggiore, la ninfa Callisto trasformata in orsa.', 'Le due stelle in fondo al carro indicano la Polare.'],
  pegaso: ['Pegaso', 'Il cavallo alato nato dalla testa di Medusa.', 'Il suo grande quadrato annuncia l’autunno.'],
  toro: ['Toro', 'Zeus si fece toro bianco per portare Europa fino a Creta.', 'Aldebaran è l’occhio, fra le stelle delle Iadi.'],
  sagittario: ['Sagittario', 'Un centauro con l’arco puntato verso lo Scorpione.', 'Dietro la freccia c’è il centro della Via Lattea.'],
};
export const SPETTACOLI = [
  { id: 'notte', nome: 'La notte di stasera', t: 'Dal vivo, con una guida in sala. Si riconoscono insieme le stelle che poco dopo si vedranno fuori.', d: '50 minuti, dagli 8 anni' },
  { id: 'saturno', nome: 'Verso Saturno', t: 'Un viaggio dalla Terra agli anelli, costruito sulle fotografie della sonda Cassini.', d: '45 minuti, dai 10 anni' },
  { id: 'luna', nome: 'La Luna da vicino', t: 'Mari, crateri e luoghi degli allunaggi. Per chi viene in cupola la prima volta.', d: '35 minuti, dai 5 anni' },
  { id: 'giove', nome: 'Le tempeste di Giove', t: 'Venti, nubi e la Grande Macchia Rossa, una tempesta più larga della Terra.', d: '45 minuti, dai 10 anni' },
];
export const SCUOLE = {
  primaria: { nome: 'Primaria', arg: 'Giorno e notte, le fasi della Luna, le prime costellazioni.', p: [['9:30', 'Accoglienza e domande della classe'], ['10:00', 'In cupola: dal tramonto all’alba'], ['10:45', 'Laboratorio: costruire le fasi della Luna'], ['11:30', 'Il Sole al telescopio, con il filtro']] },
  medie: { nome: 'Secondaria di primo grado', arg: 'Il Sistema solare, le stagioni, le distanze fra i pianeti.', p: [['9:30', 'Accoglienza e domande della classe'], ['10:00', 'In cupola: da Mercurio a Nettuno'], ['10:50', 'Laboratorio: il Sistema solare in scala'], ['11:40', 'Le macchie del Sole al telescopio']] },
  superiori: { nome: 'Secondaria di secondo grado', arg: 'Vita delle stelle, spettri, galassie, coordinate celesti.', p: [['9:30', 'Presentazione del percorso'], ['10:00', 'In cupola: colore e temperatura delle stelle'], ['11:00', 'Laboratorio: leggere uno spettro'], ['12:00', 'Domande sul lavoro di astronomo']] },
};
