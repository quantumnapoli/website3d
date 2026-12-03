// Dati della homepage: SOLO informazioni verificate da fonti pubbliche (vedi README, sezione Fonti).
// Loghi: aggiungere `logo: 'media/loghi/<file>.svg'` alla voce; senza logo il nome è composto in tipografia.
(function () {
  // Aziende presenti ad Aestetica 2026 (29ª edizione), da comunicati delle aziende e stampa
  const exhibitors = [
    { name: 'Q Italy', stand: 'Padiglione 1 · Stand 117', note: 'In fiera al Padiglione 1.' },
    { name: 'Italwax', stand: 'Padiglione 1 · Stand 174', note: 'Depilazione professionale.' },
    { name: 'Selenia Italia', stand: 'Edizione 2026', note: 'Tra le aziende presenti alla 29ª edizione.' },
    { name: 'Jonathan Divisione Estetica', stand: 'Edizione 2026', note: 'Trattamenti Bioline Jatò, il dispositivo viso Lunya di Panestetic e gli integratori al collagene marino Antherbis.' },
    { name: 'Denise Academy', stand: 'Edizione 2026', note: 'Con il marchio Làmiè: dimostrazioni dal vivo e proposte ispirate alla cosmetica sudcoreana.' },
    { name: 'Sauna Italia', stand: 'Edizione 2026', note: 'Soluzioni per estetica e benessere.' },
  ];

  // marchi citati (per il muro dell'hero e la chiusura)
  const brands = ['Q Italy', 'Italwax', 'Selenia Italia', 'Jonathan Divisione Estetica', 'Bioline Jatò', 'Panestetic', 'Antherbis',
    'Denise Academy', 'Làmiè', 'Sauna Italia', 'SumUp', 'Flama Beauty Tek'];

  const sponsors = {
    gold: [{ name: 'SumUp' }],
    silver: [{ name: 'Flama Beauty Tek' }],
  };

  // aree tematiche della fiera
  const areas = ['Cosmetica e profumeria', 'Manicure e pedicure', 'Istituti di estetica', 'Parrucchieri e barber'];

  window.AESTETICA = { exhibitors, brands, sponsors, areas };
})();
