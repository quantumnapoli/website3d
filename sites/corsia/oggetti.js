// Le ventiquattro cose, nell'ordine in cui girano sul nastro.
// l = larghezza in centesimi della foto «aperta», r = altezza/larghezza, posto = disposizione provata (x %, y %, gradi), z = chi sta sopra,
// piena = dove sta lo stesso oggetto nella foto «piena» (x %, y %, larghezza %, gradi): serve al passaggio fra il gioco e il video che chiude.
// g e litri sono stime a occhio, solo per il gioco.
export const CAPIENZA = 32;
export const COSE = [
  { id: 'scarpe', nome: 'Scarpe di tela', l: 10.6, r: 1.2548, posto: [77.6, 27, 0], z: 11, g: 720, litri: 3.6, piena: [56.9, 23.8, 11.2, 1] },
  { id: 'maglietta', nome: 'Maglietta a righe', l: 13.2, r: 1.1488, posto: [39.6, 79, 0], z: 5, g: 190, litri: 0.9, piena: [32.3, 55.4, 14.8, -1] },
  { id: 'passaporto', nome: 'Passaporto', l: 5.4, r: 1.3345, posto: [82.3, 72.5, 3], z: 19, g: 35, litri: 0.1, piena: [58.2, 79, 8.2, 1] },
  { id: 'maglione', nome: 'Maglione', l: 15.2, r: 1.0117, posto: [22.2, 54, 0], z: 1, g: 520, litri: 3, piena: [34.5, 27.8, 17.3, -1] },
  { id: 'macchina', nome: 'Macchina fotografica', l: 8.6, r: 0.8831, posto: [70.6, 63.5, -5], z: 17, g: 620, litri: 1.1, piena: [71.9, 52.6, 13.5, -1] },
  { id: 'costume', nome: 'Costume', l: 12.4, r: 0.9014, posto: [30.6, 42, -6], z: 6, g: 180, litri: 0.8, piena: [39.4, 75, 18.4, 3], specchio: true },
  { id: 'crema', nome: 'Crema solare', l: 3.4, r: 2.5323, posto: [83.4, 81.5, 2], z: 21, g: 120, litri: 0.25 },
  { id: 'beauty', nome: 'Beauty pieno', l: 16.6, r: 0.4869, posto: [76.6, 56, -3], z: 14, g: 650, litri: 3.6, piena: [74.7, 22, 25.8, 0.4] },
  { id: 'camicia', nome: 'Camicia', l: 14, r: 1.0773, posto: [39.6, 56, 0], z: 3, g: 230, litri: 1.1, piena: [22.3, 27.8, 16.8, -1] },
  { id: 'cuffie', nome: 'Cuffie', l: 10, r: 1.0993, posto: [61.5, 27, 0], z: 10, g: 250, litri: 1.3 },
  { id: 'sandali', nome: 'Sandali', l: 11, r: 1.0508, posto: [62, 70.5, 0], z: 12, g: 540, litri: 2.2 },
  { id: 'libro', nome: 'Libro', l: 9, r: 1.3897, posto: [59.8, 51, 2], z: 13, g: 340, litri: 0.9, piena: [57.9, 52.7, 13.2, 0] },
  { id: 'occhiali', nome: 'Occhiali da sole', l: 9, r: 0.3355, posto: [77.5, 47.5, -4], z: 15, g: 30, litri: 0.3, piena: [73.9, 37.9, 14.4, 0.8] },
  { id: 'sciarpa', nome: 'Sciarpa', l: 13.4, r: 1.098, posto: [21.6, 79, 0], z: 4, g: 240, litri: 1.4, piena: [23.6, 66, 21.6, 3] },
  { id: 'borraccia', nome: 'Borraccia vuota', l: 14, r: 0.3013, posto: [63.5, 86.5, 0], z: 23, g: 310, litri: 0.9, piena: [74, 78.9, 21.8, -1] },
  { id: 'cappello', nome: 'Cappello di paglia', l: 17, r: 1.0169, posto: [62.6, 27.5, 0], z: 9, g: 110, litri: 2.4 },
  { id: 'taccuino', nome: 'Taccuino e matita', l: 9.6, r: 1.0696, posto: [72.5, 78, 0], z: 20, g: 210, litri: 0.5 },
  { id: 'jeans', nome: 'Jeans', l: 12.6, r: 1.2465, posto: [21.2, 27, 0], z: 0, g: 620, litri: 2.2, piena: [40.8, 41.4, 16.6, 0] },
  { id: 'calzini', nome: 'Calzini', l: 7, r: 0.4543, posto: [30.5, 66, 8], z: 7, g: 60, litri: 0.3, piena: [69.7, 65, 11.8, -1] },
  { id: 'ombrello', nome: 'Ombrello', l: 12.4, r: 0.5511, posto: [77.9, 86, 4], z: 22, g: 330, litri: 0.8 },
  { id: 'pigiama', nome: 'Pigiama', l: 14.6, r: 1.0049, posto: [39.5, 28, 0], z: 2, g: 380, litri: 1.7 },
  { id: 'cintura', nome: 'Cintura', l: 6.4, r: 0.8732, posto: [30.6, 82, 0], z: 8, g: 170, litri: 0.4, piena: [79.8, 63, 10, 0] },
  { id: 'caricatore', nome: 'Caricatore', l: 8, r: 0.5037, posto: [81, 63.5, 0], z: 18, g: 90, litri: 0.3 },
  { id: 'spazzolino', nome: 'Spazzolino', l: 1.3, r: 9.1159, posto: [67.6, 49, 3], z: 16, g: 15, litri: 0.05, gira: 74 },
];
