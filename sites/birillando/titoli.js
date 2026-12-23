// I titoli da abbattere: sempre dieci pezzi. «|» è un birillo vero, che completa i titoli più corti.
// «larga» si usa in orizzontale, «righe» in verticale; «da» = primo frame che spetta a quel tiro; «apri» = spinta laterale tarata sui tiri simulati.
export const TIRI = [
  { titolo: { righe: ['BIRILLANDO'], spezza: ['BIRIL', 'LANDO'], cuneo: 0.7, apri: { punta: 0.6 } }, forme: ['punta', 'scala'], strette: ['righe', 'triangolo'], da: 0, beccheggio: 0.2, imbardata: 0, fov: 18, quadro: { x: 0.74, su: 0.22, giu: -1.04 }, beccheggioStretto: 0.55, quadroStretto: { x: 0.92, su: 0.33, giu: -0.655 } },
  { titolo: { larga: '|LE|PISTE|', righe: ['|LE|', 'PISTE|'], apri: { scala: 0.8 } }, forme: ['scala', 'scala2'], da: 1, beccheggio: 0.3, imbardata: -0.13 },
  { titolo: { larga: '|LA CUCINA|', righe: ['|LA|', 'CUCINA'], apri: { punta: 0.95 } }, forme: ['punta', 'scala2'], da: 3, beccheggio: 0.32, imbardata: -0.1 },
  { titolo: { larga: 'COMPLEANNI', righe: ['COMPLE', 'ANNI'], apri: { punta: 0.9 } }, forme: ['punta', 'scala2'], da: 5, beccheggio: 0.27, imbardata: 0, quadro: { x: 0.6, su: 0.48, giu: -1 }, quadroStretto: { x: 0.9, su: 0.46, giu: -0.63 } },
  { titolo: { larga: '|LE SERATE|', righe: ['|LE|', 'SERATE'], apri: { scala2: 1 } }, forme: ['scala', 'scala2'], da: 7, beccheggio: 0.28, imbardata: 0.14 },
  { titolo: { righe: ['PRENOTA', 'ORA'], apri: { punta: 0.85, scala: 0.84 } }, forme: ['punta', 'scala'], da: 9, beccheggio: 0.3, imbardata: 0 },
];
