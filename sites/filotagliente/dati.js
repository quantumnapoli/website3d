// Testi dei coltelli e degli acciai, profilo della lama rilevato dalla fotografia.
export const COLTELLI = [
  { id: 'cuoco', nome: 'Da cuoco', l: 100, r: 283 / 2200, uso: 'Il primo da comprare. Trita, affetta, taglia a cubetti: verdura, erbe, carne senza osso.', lama: '18–24 cm, larga e curva: dondola sul tagliere', no: 'Ossa e surgelati', img: 'f-peperone' },
  { id: 'pane', nome: 'Da pane', l: 99.6, r: 179 / 1700, uso: 'I denti entrano nella crosta senza schiacciare la mollica. Va bene anche per i pomodori molto maturi.', lama: '20–25 cm, a denti: si tira avanti e indietro', no: 'Tritare', img: 'f-pomodoro' },
  { id: 'filetto', nome: 'Da filetto', l: 99.4, r: 178 / 1700, uso: 'Stretto e lungo, segue la lisca e toglie la pelle. Con il pesce crudo si fanno fette in un solo gesto.', lama: '18–22 cm, sottile: più lunga del pesce è, meglio va', no: 'Verdure dure', img: 'rucola' },
  { id: 'multiuso', nome: 'Multiuso', l: 69.8, r: 136 / 1200, uso: 'La via di mezzo: panini, formaggio, frutta, una carota al volo quando il cuoco è troppo grande.', lama: '12–15 cm', no: 'Zucche e cavoli interi', img: 'f-carota' },
  { id: 'spelucchino', nome: 'Spelucchino', l: 62.4, r: 144 / 1100, uso: 'Lavora in mano, non sul tagliere: sbuccia l’aglio, pulisce i carciofi, toglie il torsolo.', lama: '8–10 cm, corta e precisa', no: 'Affettare', img: 'aglio' },
];
export const ACCIAI = {
  inox: { t: 'Non prende la ruggine se lo asciughi con normale attenzione. È la scelta comoda per tutti i giorni e per chi divide la cucina con altri.', m: [92, 58, 86] },
  carbonio: { t: 'Prende un filo finissimo e si riaffila in un attimo. In cambio va asciugato subito: con il tempo si scurisce, ed è normale.', m: [22, 94, 34] },
};
export const LAMA_SU = [[0.4102,0.0496],[0.4304,0.0754],[0.4507,0.0797],[0.4709,0.0797],[0.4911,0.0797],[0.5114,0.0819],[0.5316,0.0819],[0.5518,0.0841],[0.5721,0.0841],[0.5923,0.0819],[0.6125,0.0819],[0.6328,0.0776],[0.653,0.0733],[0.6732,0.0668],[0.6935,0.0647],[0.7137,0.0582],[0.7339,0.0517],[0.7542,0.0453],[0.7744,0.0388],[0.7946,0.0345],[0.8149,0.0302],[0.8351,0.0259],[0.8553,0.0216],[0.8756,0.0194],[0.8958,0.0172],[0.916,0.0216],[0.9363,0.0345],[0.9565,0.056],[0.9767,0.1013],[0.9972,0.1638]];
export const LAMA_GIU = [[0.4074,0.9828],[0.4277,0.9763],[0.4479,0.9763],[0.4684,0.9763],[0.4886,0.9741],[0.5089,0.972],[0.5294,0.9677],[0.5496,0.9634],[0.5701,0.9591],[0.5904,0.9547],[0.6106,0.9483],[0.6311,0.9418],[0.6513,0.9332],[0.6716,0.9181],[0.6921,0.9052],[0.7123,0.8879],[0.7328,0.8728],[0.753,0.8491],[0.7733,0.8254],[0.7938,0.7974],[0.814,0.7651],[0.8343,0.7263],[0.8548,0.6832],[0.875,0.6401],[0.8955,0.5841],[0.9157,0.5259],[0.936,0.4655],[0.9565,0.3901],[0.9767,0.2996],[0.9972,0.181]];
