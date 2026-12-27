// Le dieci tinte. base = fondo della pagina e della scarpa; ink = testo (contrasto calcolato sulla base, scritto accanto); tenue = testo grande non scelto (almeno 3,3:1).
// B, O, U = base, ombra e luce in OKLab: tre punti fra cui lo shader sceglie secondo quanta luce c'è nella foto. L'ombra del giallo va verso l'ocra, quella del nero resta neutra.
export const TINTE = [
  { nome: 'rosa', agg: 'rosa', base: '#f77ba5', ink: '#47001a', tenue: '#862e4a', B: [0.7360, 0.1571, 0.0007], O: [0.4072, 0.1628, 0.0153], U: [0.8898, 0.0595, -0.0059] }, // 6,5:1
  { nome: 'rosso', agg: 'rossa', base: '#d21f1a', ink: '#fffafa', tenue: '#f9bfb6', B: [0.5538, 0.1855, 0.1010], O: [0.3014, 0.1108, 0.0515], U: [0.7608, 0.1240, 0.0663] }, // 5,1:1
  { nome: 'arancio', agg: 'arancio', base: '#ff7f11', ink: '#400e00', tenue: '#833602', B: [0.7307, 0.1145, 0.1450], O: [0.4500, 0.0978, 0.0869], U: [0.9001, 0.0259, 0.0707] }, // 6,5:1
  { nome: 'giallo', agg: 'gialla', base: '#ffc61a', ink: '#603800', tenue: '#906204', B: [0.8541, 0.0092, 0.1704], O: [0.5507, 0.0682, 0.1103], U: [0.9656, -0.0095, 0.0656] }, // 6,5:1
  { nome: 'verde', agg: 'verde', base: '#1b7a3c', ink: '#f5fff6', tenue: '#b3d4b8', B: [0.5112, -0.1112, 0.0640], O: [0.2704, -0.0639, 0.0359], U: [0.7607, -0.1110, 0.0693] }, // 5,3:1
  { nome: 'acqua', agg: 'verde acqua', base: '#3cc8c6', ink: '#00353b', tenue: '#116568', B: [0.7602, -0.1126, -0.0272], O: [0.4202, -0.0648, -0.0309], U: [0.9402, -0.0597, -0.0103] }, // 6,5:1
  { nome: 'blu', agg: 'blu', base: '#0d5bc6', ink: '#f7fcff', tenue: '#9fbeed', B: [0.4950, -0.0350, -0.1778], O: [0.2511, -0.0155, -0.1236], U: [0.7404, -0.0395, -0.1085] }, // 6,1:1
  { nome: 'viola', agg: 'viola', base: '#7238b0', ink: '#f7f0ff', tenue: '#bea6e1', B: [0.4783, 0.0967, -0.1544], O: [0.2416, 0.0639, -0.1123], U: [0.7213, 0.0745, -0.1063] }, // 6,5:1
  { nome: 'marrone', agg: 'marrone', base: '#6b3a27', ink: '#f6cfb0', tenue: '#be9277', B: [0.4053, 0.0566, 0.0503], O: [0.1908, 0.0333, 0.0295], U: [0.6198, 0.0478, 0.0573] }, // 6,4:1
  { nome: 'nero', agg: 'nera', base: '#29292e', ink: '#d0d1d4', tenue: '#79797d', B: [0.2830, 0.0025, -0.0087], O: [0.0692, 0.0020, -0.0078], U: [0.6003, 0.0003, -0.0141] }, // 9,5:1
];
