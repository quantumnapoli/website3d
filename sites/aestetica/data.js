// Dati della homepage. ATTENZIONE: espositori e sponsor sono SEGNAPOSTO.
// Vanno sostituiti con l'elenco ufficiale fornito dagli organizzatori:
// basta cambiare i nomi (e, se ci sono, aggiungere `logo: 'media/loghi/<file>.svg'`).
// I settori derivano dalla descrizione pubblica della fiera (estetica, make-up, capelli, unghie, benessere).
(function () {
  const sectors = [
    { id: 'estetica', name: 'Estetica', hall: 'Padiglione 1' },
    { id: 'makeup', name: 'Make-up', hall: 'Padiglione 2' },
    { id: 'hair', name: 'Capelli', hall: 'Padiglione 3' },
    { id: 'nails', name: 'Unghie', hall: 'Padiglione 3' },
    { id: 'wellness', name: 'Benessere', hall: 'Padiglione 4' },
    { id: 'pro', name: 'Arredo e attrezzature', hall: 'Padiglione 4' },
  ];

  // 48 espositori segnaposto, distribuiti sui settori
  const exhibitors = [];
  for (let i = 1; i <= 48; i++) {
    const s = sectors[(i - 1) % sectors.length];
    exhibitors.push({
      name: 'Espositore ' + String(i).padStart(2, '0'),
      sector: s.id,
      stand: s.hall.replace('Padiglione ', 'P') + ' · ' + String.fromCharCode(65 + (i % 6)) + (10 + i),
    });
  }

  const sponsors = {
    main: [{ name: 'Main sponsor' }],
    gold: [{ name: 'Sponsor Gold 01' }, { name: 'Sponsor Gold 02' }, { name: 'Sponsor Gold 03' }],
    silver: [
      { name: 'Sponsor Silver 01' }, { name: 'Sponsor Silver 02' }, { name: 'Sponsor Silver 03' },
      { name: 'Sponsor Silver 04' }, { name: 'Sponsor Silver 05' },
    ],
  };

  window.AESTETICA = { sectors, exhibitors, sponsors };
})();
