// Dati dello stadio. Ogni valore porta la sua provenienza:
//   [V] verificato su fonte pubblica (vedi README, sezione Fonti)
//   [S] stima di ricostruzione, da correggere se arrivano piantine o misure ufficiali.
// Assi: x = asse lungo (Curva B a +x, Curva A a -x), z = asse corto (lato tribune a +z, Distinti a -z).
// u = ascissa curvilinea normalizzata della pianta (0 = centro Curva B, cresce verso il lato tribune).

export const STADIUM = {
  // campo 105×68 [V it.wikipedia; en.wikipedia riporta 110×68]
  pitch: { length: 105, width: 68 },
  // pista di atletica 8 corsie [V], Mondotrack WS azzurra posata nel 2019 [V Mondo, Sky Sport]; geometria IAAF standard [S]
  track: { straight: 84.39, radius: 36.5, lanes: 8, lane: 1.22, margin: 3.5 },
  // pianta: ellittica [V]; forma e semiassi del bordo interno delle gradinate [S]
  plan: { a: 94, b: 52, n: 2.4 },

  seatWidth: 0.48,   // [S] passo del seggiolino
  aisleEvery: 14,    // [S] una scala ogni ~14 m
  aisleWidth: 1.1,   // [S]
  sectorGap: 0.9,    // [S] cancellata tra settori

  // anelli. d0 = distanza orizzontale della prima fila dal bordo interno, y0 = quota della prima pedata. [S]
  tiers: {
    inf: { name: 'Anello inferiore', d0: 0, y0: 1.2, rows: 21, tread: 0.8, rise: 0.36, backWall: 1.0, base: 0 },
    sup: { name: 'Anello superiore', d0: 18.6, y0: 9.8, rows: 27, tread: 0.8, rise: 0.46, backWall: 1.2, base: 8.4 },
    // terzo anello (1990): chiuso al pubblico da metà anni 2000, coperto da teloni nel 2019 [V]; non selezionabile
    terzo: { name: 'Terzo anello', d0: 34, y0: 27, rows: 18, tread: 0.8, rise: 0.5, backWall: 1.6, base: 24.6, closed: true },
  },

  // copertura del 1990: 28 piloni in acciaio equidistanti, travatura reticolare a sbalzo di circa 30 m,
  // pannelli in policarbonato traslucido [V]; quote e posizione dei piloni [S]
  roof: { pylons: 28, dOuter: 52, dInner: 21, yOuter: 44, yInner: 41.5, pylonD: 54 },

  // capienze ufficiali per settore e anello [V it.wikipedia]: totale 54.726 (inferiore 20.455, superiore 34.271).
  // Gli archi dei settori NON sono misurati: in ogni anello ogni settore riceve una porzione di pianta proporzionale
  // ai suoi posti ufficiali, nell'ordine di `ring`, con la Curva B centrata sull'asse +x. Così le capienze tornano
  // per costruzione e i confini restano plausibili. Ordine dei settori del lato tribune e posizione ospiti [S].
  sectors: {
    cb: { name: 'Curva B', official: { inf: 5015, sup: 8044 } },
    tn: { name: 'Tribuna Nisida', official: { sup: 2105 } },
    tp: { name: 'Tribuna Posillipo', official: { sup: 4581 } },
    tf: { name: 'Tribuna Family', official: { inf: 944 } },
    ta: { name: 'Tribuna Autorità', official: { inf: 1056 } },
    tc: { name: 'Tribuna Centrale Inferiore', official: { inf: 1404 } },
    os: { name: 'Settore Ospiti', official: { inf: 1029, sup: 2482 }, guests: true },
    ca: { name: 'Curva A', official: { inf: 4623, sup: 7484 } },
    di: { name: 'Distinti', official: { inf: 6384, sup: 9575 } },
  },
  ring: {
    inf: ['cb', 'tf', 'ta', 'tc', 'os', 'ca', 'di'],
    sup: ['cb', 'tn', 'tp', 'os', 'ca', 'di'],
  },

  // colori dei seggiolini 2019: prevale l'azzurro con effetto pixel a 5 colori (azzurro, blu, grigio, bianco, giallo) [V];
  // proporzioni del mix [S]
  seatColors: {
    sup: [['#2aa4dc', 0.74], ['#1b5fae', 0.12], ['#9aa3ad', 0.06], ['#f2f4f6', 0.05], ['#f3c623', 0.03]],
    inf: [['#36b1e6', 0.46], ['#1b5fae', 0.2], ['#2a86c9', 0.14], ['#9aa3ad', 0.08], ['#f2f4f6', 0.08], ['#f3c623', 0.04]],
  },
  // scritta "NAPOLI" composta con 1.400 seggiolini nei Distinti dal dicembre 2020 [V]; anello e posizione [S]
  lettering: { text: 'NAPOLI', sector: 'di', tier: 'sup', rowFrom: 6, rows: 15, color: '#f2f4f6' },
};

export const FACTS = [
  { num: '1959', title: 'Cemento armato in ellisse', text: 'Progettato da Carlo Cocchia e inaugurato nel 1959 nel quartiere di Fuorigrotta. Dal 2020 porta il nome di Diego Armando Maradona.' },
  { num: '1990', title: 'Il terzo anello e la copertura', text: 'Per i Mondiali di Italia 90 arrivano il terzo anello e una copertura su 28 piloni d’acciaio, con una travatura che sporge di circa trenta metri verso il campo.' },
  { num: '54.726', title: 'Posti su due anelli', text: 'Con i lavori per le Universiadi 2019 arrivano seggiolini nuovi, a prevalenza azzurri, e una pista d’atletica azzurra a otto corsie. Il terzo anello resta chiuso.' },
];
