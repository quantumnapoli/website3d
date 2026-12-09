// Le bottiglie di marca del bar, tutte ricavate dalle foto frontali mandate dal committente: la sagoma è il profilo
// misurato sulla foto e la grafica è la foto stessa srotolata sul cilindro (media/bottles/, generate da
// scripts/2buttons-loft/bottle-skins.py). Le stesse parti servono alle bottiglie "di servizio" (mesh singole che il
// barman prende) e a quelle in vetrina, istanziate a centinaia con pochi draw call.
import * as THREE from 'three';
import { DETAIL } from '../clay.js';

/* ============================ geometria ============================ */
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const topOf = (p) => p[p.length - 1][1];
// solido di rivoluzione con la sezione a superellisse: sq 0 tonda, 1 quadrata con gli spigoli arrotondati (si
// arrotonda da sola verso il collo); poly: sezione a n lati con una faccia davanti
// (esagono del Roku), tonda verso il collo; sz: profondità rispetto alla larghezza nelle bottiglie piatte (Patrón), solo
// dove la sezione è quadrata. u = 0,5 è il fronte (+z), la cucitura sta dietro.
// warp [mezzo angolo in gradi, quota]: il fronte occupa quella quota della larghezza della texture (pelli dalle
// foto): il cambio di passo cade a ±90° o ±45°, dove c'è sempre un vertice, quindi l'immagine non si deforma.
function revolve(prof, { sq = 0, poly = 0, sz = 1, warp = null, seg = 48 } = {}) {
  const N = poly ? (seg > 32 ? 48 : 24) : Math.max(8, Math.ceil(seg / 8) * 8);
  const ta = warp ? warp[0] / 360 : 0, F = warp ? warp[1] : 0;
  const uOf = (t) => (!warp ? t : t < 0.5 - ta ? (t / (0.5 - ta)) * (1 - F) / 2 : t <= 0.5 + ta ? (1 - F) / 2 + ((t - 0.5 + ta) / (2 * ta)) * F : (1 + F) / 2 + ((t - 0.5 - ta) / (0.5 - ta)) * (1 - F) / 2);
  const hp = poly ? Math.PI / poly : 0;
  const rMax = Math.max(...prof.map((q) => q[0]));
  const yTop = topOf(prof) || 1;
  const pos = [], uv = [], idx = [];
  for (let i = 0; i < prof.length; i++) {
    const [r, y] = prof[i];
    const k = sq * sstep(0.5, 0.85, r / rMax);
    const e = 2 + k * 10;
    for (let j = 0; j <= N; j++) {
      const a = (j / N - 0.5) * Math.PI * 2;
      const c = Math.cos(a), s = Math.sin(a);
      let rr = r * (e === 2 ? 1 : Math.pow(Math.abs(c) ** e + Math.abs(s) ** e, -1 / e));
      if (poly) { const am = ((((a + hp) % (2 * hp)) + 2 * hp) % (2 * hp)) - hp; rr *= 1 + (Math.cos(hp) / Math.cos(am) - 1) * sstep(0.4, 0.8, r / rMax); }
      pos.push(rr * s, y, rr * c * (1 + (sz - 1) * k));
      uv.push(uOf(j / N), y / yTop);
    }
  }
  for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < N; j++) {
    const a = i * (N + 1) + j, b = a + N + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // la cucitura: stessa normale ai due capi
  const nor = g.attributes.normal;
  for (let i = 0; i < prof.length; i++) {
    const a = i * (N + 1), b = a + N;
    const v = new THREE.Vector3().fromBufferAttribute(nor, a).add(new THREE.Vector3().fromBufferAttribute(nor, b)).normalize();
    nor.setXYZ(a, v.x, v.y, v.z); nor.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}
// il profilo ristretto (liquido) e tagliato all'altezza top
function inset(p, d, top) {
  const q = [];
  for (let i = 0; i < p.length; i++) {
    const [r, y] = p[i];
    if (y > top) { const [r0, y0] = p[i - 1]; const k = (top - y0) / (y - y0 || 1); q.push([Math.max(0, r0 + (r - r0) * k - d), top]); break; }
    q.push([Math.max(0, r - d), Math.max(d * 1.2, y)]);
  }
  q.push([0, q[q.length - 1][1]]);
  return q;
}
/* ============================ le bottiglie dalle foto ============================ */
// La sagoma è il profilo di rivoluzione (r e y in frazioni dell'altezza, dal fondo, tappo compreso); la "pelle"
// (media/bottles/<chiave>.webp, e <chiave>-s.webp a metà lato per i telefoni) è la foto srotolata sul cilindro: il
// fronte viene dalla foto, il retro e i fianchi dal colore della bottiglia. Dove la foto mostra vetro chiaro la pelle
// è trasparente (alpha) e dentro c'è il liquido (liquid); le etichette di carta restano opache. sq: sezione quadrata;
// poly: a n lati; sz: profondità ridotta; warp: pelle a fronte largo (vedi revolve). Le altezze h, in metri, sono quelle
// tipiche del formato e restano provvisorie finché non arrivano le misure vere.
const PHOTO_PROF = {
  aperol: [.0000,.0000,.1278,.0000,.1283,.0104,.1325,.0208,.1325,.0312,.1309,.0417,.1299,.0521,.1309,.0625,.1309,.0729,.1309,.0833,.1341,.0938,.1367,.1042,.1388,.1146,.1383,.1250,.1362,.1354,.1304,.1458,.1151,.1562,.1136,.1667,.1141,.1771,.1151,.1875,.1088,.1979,.1057,.2083,.1057,.2188,.1057,.2292,.1067,.2396,.1088,.2500,.1073,.2604,.1073,.2708,.1073,.2812,.1094,.2917,.1104,.3021,.1104,.3125,.1104,.3229,.1104,.3333,.1104,.3438,.1136,.3542,.1136,.3646,.1136,.3750,.1136,.3854,.1136,.3958,.1141,.4062,.1157,.4167,.1167,.4271,.1167,.4375,.1167,.4479,.1167,.4583,.1183,.4688,.1183,.4792,.1199,.4896,.1199,.5000,.1199,.5104,.1199,.5208,.1204,.5312,.1230,.5417,.1230,.5521,.1230,.5625,.1209,.5729,.1199,.5833,.1157,.5938,.1073,.6042,.0973,.6146,.0852,.6250,.0757,.6354,.0663,.6458,.0573,.6562,.0536,.6667,.0536,.6771,.0547,.6875,.0557,.6979,.0568,.7083,.0568,.7188,.0552,.7292,.0552,.7396,.0547,.7500,.0531,.7604,.0510,.7708,.0489,.7812,.0500,.7917,.0505,.8021,.0489,.8125,.0489,.8229,.0489,.8333,.0489,.8438,.0484,.8542,.0473,.8646,.0473,.8750,.0473,.8854,.0478,.8958,.0505,.9062,.0500,.9167,.0468,.9271,.0457,.9375,.0473,.9479,.0489,.9583,.0489,.9688,.0463,.9792,.0216,.9896,.0032,1.0000,.0000,1.0000],
  bitter: [.0000,.0000,.0908,.0000,.1132,.0104,.1211,.0208,.1226,.0312,.1226,.0417,.1215,.0521,.1190,.0625,.1170,.0729,.1161,.0833,.1161,.0938,.1161,.1042,.1164,.1146,.1164,.1250,.1164,.1354,.1164,.1458,.1164,.1562,.1164,.1667,.1164,.1771,.1164,.1875,.1164,.1979,.1164,.2083,.1168,.2188,.1168,.2292,.1168,.2396,.1168,.2500,.1168,.2604,.1168,.2708,.1168,.2812,.1168,.2917,.1168,.3021,.1168,.3125,.1174,.3229,.1175,.3333,.1175,.3438,.1175,.3542,.1175,.3646,.1175,.3750,.1175,.3854,.1175,.3958,.1175,.4062,.1175,.4167,.1175,.4271,.1179,.4375,.1179,.4479,.1179,.4583,.1182,.4688,.1182,.4792,.1182,.4896,.1182,.5000,.1182,.5104,.1182,.5208,.1182,.5312,.1182,.5417,.1182,.5521,.1184,.5625,.1189,.5729,.1194,.5833,.1204,.5938,.1204,.6042,.1204,.6146,.1192,.6250,.1171,.6354,.1134,.6458,.1088,.6562,.1019,.6667,.0930,.6771,.0811,.6875,.0682,.6979,.0596,.7083,.0548,.7188,.0529,.7292,.0523,.7396,.0518,.7500,.0515,.7604,.0510,.7708,.0508,.7812,.0505,.7917,.0511,.8021,.0512,.8125,.0508,.8229,.0508,.8333,.0508,.8438,.0508,.8542,.0508,.8646,.0505,.8750,.0505,.8854,.0502,.8958,.0506,.9062,.0512,.9167,.0515,.9271,.0495,.9375,.0498,.9479,.0501,.9583,.0505,.9688,.0505,.9792,.0494,.9896,.0400,1.0000,.0000,1.0000],
  gin: [.0000,.0000,.0440,.0000,.0666,.0104,.2097,.0208,.2304,.0312,.2319,.0417,.2321,.0521,.2318,.0625,.2317,.0729,.2314,.0833,.2312,.0938,.2307,.1042,.2306,.1146,.2304,.1250,.2301,.1354,.2297,.1458,.2290,.1562,.2288,.1667,.2283,.1771,.2278,.1875,.2273,.1979,.2267,.2083,.2258,.2188,.2251,.2292,.2244,.2396,.2236,.2500,.2229,.2604,.2219,.2708,.2209,.2812,.2201,.2917,.2192,.3021,.2181,.3125,.2170,.3229,.2161,.3333,.2151,.3438,.2142,.3542,.2130,.3646,.2119,.3750,.2107,.3854,.2097,.3958,.2084,.4062,.2071,.4167,.2059,.4271,.2045,.4375,.2031,.4479,.2020,.4583,.2005,.4688,.1991,.4792,.1976,.4896,.1962,.5000,.1948,.5104,.1929,.5208,.1914,.5312,.1898,.5417,.1880,.5521,.1864,.5625,.1843,.5729,.1826,.5833,.1807,.5938,.1789,.6042,.1770,.6146,.1750,.6250,.1732,.6354,.1711,.6458,.1690,.6562,.1671,.6667,.1651,.6771,.1632,.6875,.1609,.6979,.1573,.7083,.1446,.7188,.1273,.7292,.1105,.7396,.0934,.7500,.0777,.7604,.0698,.7708,.0676,.7812,.0646,.7917,.0671,.8021,.0680,.8125,.0686,.8229,.0687,.8333,.0690,.8438,.0693,.8542,.0697,.8646,.0700,.8750,.0706,.8854,.0708,.8958,.0714,.9062,.0718,.9167,.0721,.9271,.0724,.9375,.0728,.9479,.0743,.9583,.0757,.9688,.0761,.9792,.0741,.9896,.0528,1.0000,.0000,1.0000],
  vermouth: [.0000,.0000,.1397,.0000,.1414,.0104,.1411,.0208,.1406,.0312,.1403,.0417,.1394,.0521,.1406,.0625,.1394,.0729,.1346,.0833,.1269,.0938,.1263,.1042,.1252,.1146,.1212,.1250,.1210,.1354,.1176,.1458,.1150,.1562,.1150,.1667,.1150,.1771,.1192,.1875,.1261,.1979,.1269,.2083,.1266,.2188,.1252,.2292,.1261,.2396,.1235,.2500,.1261,.2604,.1275,.2708,.1278,.2812,.1269,.2917,.1269,.3021,.1272,.3125,.1286,.3229,.1261,.3333,.1261,.3438,.1244,.3542,.1249,.3646,.1275,.3750,.1269,.3854,.1261,.3958,.1258,.4062,.1269,.4167,.1278,.4271,.1278,.4375,.1278,.4479,.1286,.4583,.1286,.4688,.1286,.4792,.1286,.4896,.1295,.5000,.1354,.5104,.1357,.5208,.1388,.5312,.1388,.5417,.1406,.5521,.1388,.5625,.1386,.5729,.1397,.5833,.1397,.5938,.1403,.6042,.1368,.6146,.1374,.6250,.1397,.6354,.1406,.6458,.1377,.6562,.1286,.6667,.1261,.6771,.1207,.6875,.1141,.6979,.1053,.7083,.0920,.7188,.0784,.7292,.0605,.7396,.0556,.7500,.0531,.7604,.0477,.7708,.0460,.7812,.0477,.7917,.0480,.8021,.0486,.8125,.0486,.8229,.0486,.8333,.0474,.8438,.0460,.8542,.0477,.8646,.0469,.8750,.0463,.8854,.0471,.8958,.0488,.9062,.0545,.9167,.0545,.9271,.0539,.9375,.0545,.9479,.0537,.9583,.0537,.9688,.0514,.9792,.0460,.9896,.0315,1.0000,.0000,1.0000],
  whisky: [.0000,.0000,.1422,.0000,.1494,.0104,.1540,.0208,.1562,.0312,.1570,.0417,.1573,.0521,.1577,.0625,.1579,.0729,.1568,.0833,.1533,.0938,.1517,.1042,.1517,.1146,.1517,.1250,.1517,.1354,.1517,.1458,.1517,.1562,.1517,.1667,.1517,.1771,.1517,.1875,.1517,.1979,.1517,.2083,.1517,.2188,.1517,.2292,.1517,.2396,.1517,.2500,.1517,.2604,.1517,.2708,.1517,.2812,.1517,.2917,.1517,.3021,.1517,.3125,.1517,.3229,.1517,.3333,.1517,.3438,.1517,.3542,.1517,.3646,.1517,.3750,.1517,.3854,.1517,.3958,.1517,.4062,.1517,.4167,.1517,.4271,.1517,.4375,.1517,.4479,.1517,.4583,.1517,.4688,.1517,.4792,.1517,.4896,.1514,.5000,.1516,.5104,.1543,.5208,.1573,.5312,.1582,.5417,.1581,.5521,.1568,.5625,.1547,.5729,.1484,.5833,.1365,.5938,.1283,.6042,.1138,.6146,.0925,.6250,.0787,.6354,.0709,.6458,.0706,.6562,.0714,.6667,.0675,.6771,.0693,.6875,.0719,.6979,.0738,.7083,.0750,.7188,.0755,.7292,.0756,.7396,.0753,.7500,.0740,.7604,.0722,.7708,.0701,.7812,.0677,.7917,.0654,.8021,.0631,.8125,.0612,.8229,.0596,.8333,.0583,.8438,.0573,.8542,.0565,.8646,.0559,.8750,.0555,.8854,.0598,.8958,.0594,.9062,.0589,.9167,.0583,.9271,.0583,.9375,.0583,.9479,.0583,.9583,.0583,.9688,.0583,.9792,.0540,.9896,.0446,1.0000,.0000,1.0000],
  prosecco: [.0000,.0000,.1428,.0000,.1477,.0104,.1567,.0208,.1609,.0312,.1634,.0521,.1656,.1458,.1696,.2188,.1721,.3021,.1721,.3438,.1743,.3854,.1743,.4271,.1730,.4375,.1665,.4688,.1595,.4896,.1493,.5104,.1350,.5312,.0990,.5729,.0848,.5938,.0694,.6250,.0630,.6458,.0581,.6771,.0581,.7188,.0570,.7396,.0548,.7500,.0550,.8333,.0567,.8438,.0621,.8542,.0635,.8646,.0634,.8750,.0570,.9167,.0559,.9375,.0559,.9792,.0505,.9896,.0472,1.0000,.0000,1.0000],
  coffee: [.0000,.0000,.1275,.0000,.1373,.0312,.1387,.0417,.1387,.0625,.1401,.0729,.1393,.0938,.1328,.1042,.1303,.1146,.1275,.1458,.1275,.1875,.1289,.2083,.1275,.2396,.1275,.3750,.1289,.3854,.1289,.5000,.1303,.5104,.1303,.5729,.1252,.6354,.1199,.6667,.1165,.6771,.1148,.6875,.1109,.6979,.1061,.7188,.0928,.7604,.0866,.7708,.0770,.7917,.0754,.8021,.0751,.8125,.0675,.8229,.0570,.8333,.0528,.8438,.0514,.8646,.0514,.8854,.0522,.8958,.0565,.9062,.0585,.9271,.0570,.9479,.0570,.9688,.0528,1.0000,.0000,1.0000],
  vodka: [.0000,.0000,.1376,.0000,.1411,.0104,.1681,.0208,.1752,.0312,.1799,.0417,.1817,.0521,.1799,.0625,.1799,.1042,.1769,.1146,.1764,.1250,.1764,.1354,.1781,.1458,.1817,.1562,.1817,.1771,.1799,.1875,.1799,.2292,.1781,.2500,.1799,.2604,.1799,.3021,.1781,.3125,.1781,.3333,.1799,.3438,.1799,.3750,.1781,.3854,.1781,.3958,.1817,.4062,.1817,.4167,.1769,.4271,.1764,.4375,.1764,.4583,.1799,.4896,.1769,.5104,.1764,.5521,.1781,.5729,.1817,.5938,.1817,.6146,.1799,.6250,.1817,.6354,.1793,.6562,.1699,.6667,.1652,.6875,.1417,.7083,.1264,.7292,.0988,.7396,.0864,.7500,.0794,.7604,.0706,.7708,.0670,.7917,.0670,.8021,.0653,.8125,.0658,.8438,.0688,.8646,.0670,.8854,.0682,.8958,.0799,.9062,.0811,.9167,.0794,.9271,.0794,.9479,.0776,.9583,.0776,.9792,.0811,1.0000,.0000,1.0000],
  rum: [.0000,.0000,.0813,.0000,.0954,.0104,.1213,.0208,.1267,.0312,.1291,.0521,.1261,.0833,.1261,.6042,.1285,.6250,.1291,.6562,.1261,.6667,.1198,.6771,.1088,.6875,.0673,.7188,.0560,.7292,.0482,.7396,.0455,.7500,.0440,.7812,.0440,.9688,.0425,1.0000,.0000,1.0000],
  triple: [.0000,.0000,.1758,.0000,.1804,.0104,.1915,.0208,.1957,.0312,.1960,.0417,.1960,.0938,.1950,.1146,.1950,.5729,.1935,.5938,.1883,.6146,.1799,.6354,.1743,.6458,.1649,.6562,.1543,.6667,.1410,.6771,.1206,.6875,.0965,.6979,.0843,.7083,.0788,.7188,.0758,.7292,.0697,.8021,.0707,.9792,.0674,.9896,.0657,1.0000,.0000,1.0000],
  elder: [.0000,.0000,.1030,.0000,.1067,.0104,.1122,.0208,.1143,.0312,.1117,.0833,.1105,.1771,.1167,.2083,.1169,.2188,.1158,.2292,.1109,.2500,.1104,.2604,.1104,.3229,.1087,.3542,.1104,.3958,.1104,.4375,.1109,.4479,.1156,.4792,.1164,.5208,.1150,.5417,.1182,.5729,.1182,.5833,.1200,.5938,.1275,.6146,.1242,.6354,.1241,.6458,.1333,.7500,.1333,.7604,.1261,.8021,.1215,.8125,.1053,.8333,.0839,.8542,.0752,.8646,.0640,.8854,.0611,.8958,.0638,.9375,.0723,.9688,.0706,1.0000,.0000,1.0000],
  sabatini0: [.0000,.0000,.1302,.0000,.1335,.0104,.1773,.0208,.1885,.0312,.1899,.0417,.1899,.1771,.1879,.1979,.1899,.2083,.1899,.3333,.1879,.3438,.1899,.3750,.1879,.3854,.1879,.3958,.1899,.4062,.1899,.4271,.1879,.4375,.1879,.5104,.1918,.5208,.1918,.5312,.1879,.5521,.1879,.6458,.1799,.6562,.1488,.6771,.1368,.6875,.1143,.6979,.1064,.7083,.0852,.7188,.0799,.7292,.0732,.7500,.0706,.7604,.0686,.7812,.0699,.7917,.0686,.8021,.0686,.8646,.0732,.8750,.0746,.8854,.0746,.9167,.0726,.9271,.0726,.9792,.0666,.9896,.0646,1.0000,.0000,1.0000],
  moskovskaya: [.0000,.0000,.1143,.0000,.1177,.0104,.1274,.0208,.1280,.0312,.1246,.0521,.1246,.0729,.1280,.0938,.1263,.1354,.1240,.1562,.1263,.1875,.1263,.2812,.1246,.2917,.1246,.3125,.1257,.3229,.1251,.3333,.1263,.3438,.1246,.3646,.1246,.4062,.1263,.4167,.1263,.4375,.1274,.4479,.1348,.4583,.1348,.4688,.1280,.4792,.1263,.4896,.1257,.5312,.1212,.5417,.1212,.5729,.1229,.5833,.1280,.5938,.1263,.6250,.1263,.6354,.1280,.6458,.1280,.6562,.1263,.6667,.1263,.6875,.1280,.6979,.1257,.7083,.1155,.7188,.1013,.7292,.0643,.7500,.0580,.7604,.0461,.7708,.0461,.7917,.0478,.8125,.0478,.8646,.0495,.8750,.0495,.9583,.0478,.9688,.0478,1.0000,.0000,1.0000],
  sabatini: [.0000,.0000,.1478,.0000,.1605,.0104,.1834,.0208,.1926,.0312,.1951,.0417,.1951,.2917,.1940,.3125,.1940,.4583,.1928,.4792,.1928,.6146,.1940,.6250,.1940,.6458,.1915,.6562,.1787,.6667,.0871,.7292,.0769,.7396,.0732,.7500,.0727,.8750,.0734,.8854,.0785,.9062,.0785,.9375,.0774,.9479,.0762,1.0000,.0000,1.0000],
  oldtom: [.0000,.0000,.1684,.0000,.1733,.0104,.1855,.0208,.1913,.0312,.1930,.0417,.1930,.2708,.1918,.2812,.1918,.7083,.1906,.7188,.1850,.7396,.1797,.7500,.1731,.7604,.1637,.7708,.1509,.7812,.0800,.8229,.0681,.8333,.0648,.8438,.0643,.8958,.0744,.9062,.0910,.9167,.0924,.9688,.0912,1.0000,.0000,1.0000],
  grandtour: [.0000,.0000,.1645,.0000,.1692,.0104,.1809,.0208,.1847,.0417,.1840,.6458,.1794,.6562,.1666,.6667,.0768,.7292,.0673,.7396,.0671,.8021,.0683,.8438,.0671,.8542,.0671,.8750,.0678,.8854,.0707,.8958,.0707,.9375,.0730,.9583,.0718,1.0000,.0000,1.0000],
  ginepraio: [.0000,.0000,.1224,.0000,.1252,.0104,.1332,.0312,.1422,.0417,.1730,.0625,.1817,.0729,.1918,.0938,.1958,.1042,.1981,.1146,.1983,.1250,.1983,.4062,.1994,.4271,.1994,.4688,.2006,.4792,.2006,.5833,.2017,.5938,.2017,.6875,.2001,.6979,.1944,.7188,.1852,.7396,.1785,.7500,.1590,.7708,.1454,.7812,.1270,.7917,.1036,.8021,.0868,.8125,.0771,.8229,.0721,.8333,.0663,.8542,.0649,.8646,.0638,.8958,.0686,.9062,.0764,.9167,.0810,.9375,.0810,.9792,.0776,1.0000,.0000,1.0000],
  roku: [.0000,.0000,.1742,.0000,.1873,.0104,.2387,.0208,.2558,.0312,.2548,.0729,.2512,.0938,.2493,.1250,.2480,.2396,.2480,.6667,.2490,.6875,.2561,.7188,.2566,.7292,.2563,.7396,.2523,.7500,.2323,.7604,.1731,.7812,.1089,.8021,.0879,.8125,.0783,.8229,.0724,.8438,.0699,.8646,.0717,.9271,.0711,.9792,.0628,.9896,.0589,1.0000,.0000,1.0000],
  tequila: [.0000,.0000,.2639,.0000,.2694,.0104,.2855,.0208,.2886,.0312,.2917,.0625,.2917,.1146,.2935,.1250,.2935,.2083,.2917,.2188,.2917,.2500,.2898,.2604,.2898,.2812,.2861,.3125,.2880,.3438,.2861,.3542,.2806,.3646,.2806,.3750,.2756,.3854,.2750,.4062,.2719,.4271,.2688,.4375,.2639,.4479,.2602,.4688,.2565,.4792,.2491,.4896,.2435,.5000,.2343,.5104,.2299,.5208,.2157,.5312,.2120,.5417,.2022,.5521,.1861,.5625,.1657,.5729,.1540,.5833,.1306,.5938,.1164,.6042,.0991,.6250,.0991,.6458,.0972,.6562,.0972,.6667,.0898,.6875,.0880,.6979,.0880,.7083,.0843,.7396,.0843,.7812,.0954,.7917,.1028,.8021,.1262,.8125,.1268,.8333,.1176,.8438,.1120,.8542,.1120,.9167,.0948,.9583,.0781,.9792,.0713,.9896,.0546,1.0000,.0000,1.0000],
  tonic: [.0000,.0000,.1206,.0000,.1250,.0104,.1338,.0208,.1382,.0417,.1360,.0521,.1360,.0625,.1338,.0729,.1338,.0938,.1301,.1042,.1228,.1354,.1250,.1458,.1243,.1667,.1228,.1771,.1228,.1875,.1250,.1979,.1250,.2292,.1286,.2396,.1294,.2812,.1338,.2917,.1360,.3021,.1316,.3229,.1316,.3542,.1338,.3646,.1338,.3750,.1294,.3854,.1294,.3958,.1316,.4062,.1316,.4375,.1294,.4583,.1286,.4896,.1272,.5000,.1206,.5208,.1206,.5312,.1184,.5521,.1162,.5625,.1082,.5729,.1016,.5938,.0950,.6042,.0885,.6250,.0877,.6354,.0855,.6458,.0811,.6562,.0790,.6667,.0811,.6771,.0943,.6979,.0943,.7188,.0870,.7292,.0811,.7604,.0790,.7812,.0731,.8021,.0724,.8229,.0680,.8438,.0680,.8542,.0658,.8646,.0658,.8854,.0673,.8958,.0746,.9062,.0746,.9167,.0709,.9271,.0702,.9375,.0702,.9896,.0632,1.0000,.0000,1.0000],
  cola: [.0000,.0000,.0889,.0000,.1000,.0104,.1179,.0208,.1296,.0312,.1327,.0417,.1370,.0938,.1370,.1042,.1352,.1146,.1352,.1458,.1333,.1667,.1296,.1875,.1241,.1979,.1179,.2188,.1167,.2396,.1204,.2708,.1296,.3229,.1303,.3438,.1333,.3542,.1315,.3646,.1333,.3750,.1333,.3854,.1358,.3958,.1407,.4062,.1407,.4167,.1426,.4271,.1401,.4479,.1352,.4583,.1321,.4688,.1315,.4896,.1296,.5000,.1315,.5104,.1315,.5208,.1278,.5521,.1278,.5833,.1296,.5938,.1259,.6250,.1259,.6458,.1241,.6562,.1173,.6771,.1136,.6979,.1130,.7083,.1049,.7188,.1000,.7292,.0982,.7396,.0944,.7500,.0846,.7708,.0815,.7812,.0803,.7917,.0741,.8021,.0710,.8125,.0630,.8438,.0593,.8646,.0574,.9062,.0593,.9167,.0630,.9271,.0667,.9479,.0667,.9792,.0630,1.0000,.0000,1.0000],
};
const FRONT = [90, 0.8], FACE = [45, 0.7];
const PHOTO = {
  aperol: { h: 0.3, alpha: true },
  bitter: { h: 0.295, alpha: true },
  gin: { h: 0.25, alpha: true, liquid: true },
  vermouth: { h: 0.305 },
  whisky: { h: 0.26, sq: 1 },
  prosecco: { h: 0.305, warp: FRONT },
  coffee: { h: 0.25, warp: FRONT },
  vodka: { h: 0.225, alpha: true, liquid: true, warp: FRONT },
  rum: { h: 0.295, alpha: true, liquid: true, warp: FRONT },
  triple: { h: 0.235, sq: 1, warp: FACE },
  elder: { h: 0.31, alpha: true, warp: FRONT },
  sabatini0: { h: 0.22, warp: FRONT },
  moskovskaya: { h: 0.3, alpha: true, liquid: true, warp: FRONT },
  sabatini: { h: 0.22, warp: FRONT },
  oldtom: { h: 0.235, alpha: true, liquid: true, warp: FRONT },
  grandtour: { h: 0.225, alpha: true, liquid: true, warp: FRONT },
  ginepraio: { h: 0.21, alpha: true, liquid: true, warp: FRONT },
  roku: { h: 0.205, alpha: true, liquid: true, poly: 6, warp: FRONT },
  tequila: { h: 0.205, alpha: true, liquid: true, sq: 1, sz: 0.66, warp: FACE },
  tonic: { h: 0.165, alpha: true, liquid: true, warp: FRONT },
  cola: { h: 0.224, alpha: true, warp: FRONT },
};
function photoProf(key) {
  const a = PHOTO_PROF[key], H = PHOTO[key].h, p = [];
  for (let i = 0; i < a.length; i += 2) p.push([a[i] * H, a[i + 1] * H]);
  return p;
}
// profilo alleggerito per le bottiglie viste da lontano (mensole): restano i punti che spostano la sagoma di più di
// eps metri (Douglas–Peucker). Il profilo dalla foto ha una riga per ogni linea misurata: quasi tutte stanno su un tratto dritto
function slimProf(prof, eps = 0.0004) {
  const keep = new Uint8Array(prof.length); keep[0] = keep[prof.length - 1] = 1;
  const todo = [[0, prof.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop();
    const [ax, ay] = prof[a], [bx, by] = prof[b], L = Math.hypot(bx - ax, by - ay) || 1e-9;
    let worst = 0, at = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((prof[i][0] - ax) * (by - ay) - (prof[i][1] - ay) * (bx - ax)) / L;
      if (d > worst) { worst = d; at = i; }
    }
    if (worst > eps) { keep[at] = 1; todo.push([a, at], [at, b]); }
  }
  return prof.filter((_, i) => keep[i]);
}
const TEXL = new THREE.TextureLoader();
const skinTex = (key) => mat(`x${key}`, () => {
  const map = TEXL.load(`media/bottles/${key}${DETAIL.k < 1 ? '-s' : ''}.webp`); // sui telefoni la pelle a metà lato
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return map;
});
const SKIN = { roughness: 0.32, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.2 };
const skinMat = (key) => mat(`s${key}`, () => {
  const alpha = !!PHOTO[key].alpha;
  return new THREE.MeshPhysicalMaterial({ map: skinTex(key), ...SKIN,
    transparent: alpha, depthWrite: !alpha, side: alpha ? THREE.DoubleSide : THREE.FrontSide, alphaTest: alpha ? 0.01 : 0 });
});
// le bottiglie col vetro chiaro si disegnano due volte: prima solo le parti piene (etichette, tappi, scritte), che
// scrivono la profondità, poi il velo del vetro. Senza il primo passaggio una bottiglia della fila dietro, disegnata
// dopo, coprirebbe l'etichetta di quella davanti
const skinCut = (key) => mat(`k${key}`, () => new THREE.MeshPhysicalMaterial({ map: skinTex(key), ...SKIN, alphaTest: 0.5 }));

/* ============================ le marche ============================ */
// nome e colore del liquido (per la versata e, nei vetri chiari, per il liquido dentro)
export const BRANDS = {
  gin: { name: 'Gin Mare', liquid: '#e9f4f4', clear: true },
  vermouth: { name: 'Martini Rosso', liquid: '#5a1210' },
  bitter: { name: 'Campari', liquid: '#cf101e' },
  aperol: { name: 'Aperol', liquid: '#ff5a0a' },
  whisky: { name: "Jack Daniel's", liquid: '#8c4410' },
  rum: { name: 'Bacardí Carta Blanca', liquid: '#f3efe2', clear: true },
  triple: { name: 'Cointreau', liquid: '#e7862a' },
  vodka: { name: 'Absolut Vodka', liquid: '#f2f5f7', clear: true },
  coffee: { name: 'Kahlúa', liquid: '#24100a' },
  prosecco: { name: 'San Martino Prosecco', liquid: '#efe0a0' },
  elder: { name: 'St-Germain', liquid: '#ecd585' },
  tequila: { name: 'Patrón Silver', liquid: '#f2ead0', clear: true },
  tonic: { name: 'Fever-Tree Mediterranean Tonic', liquid: '#e9f4f2', clear: true },
  cola: { name: 'Coca-Cola', liquid: '#3a1a0c' },
  // solo in vetrina: non entrano nelle ricette del menu
  sabatini0: { name: 'Sabatini 0.0', liquid: '#e9f4f4', clear: true },
  moskovskaya: { name: 'Moskovskaya', liquid: '#f2f5f7', clear: true },
  sabatini: { name: 'Sabatini Gin', liquid: '#e9f4f4', clear: true },
  oldtom: { name: 'Old Tom Gin Winestillery', liquid: '#f3e6dc', clear: true },
  grandtour: { name: 'Grand Tour', liquid: '#e9f4f4', clear: true },
  ginepraio: { name: 'Ginepraio', liquid: '#e9f4f4', clear: true },
  roku: { name: 'Roku Gin', liquid: '#e9f4f4', clear: true },
};
// le bottiglie in vetrina: quante di ciascuna (più Jack Daniel's, come chiesto)
const SHELF_MIX = { whisky: 5, gin: 3, vermouth: 3, bitter: 3, aperol: 3, rum: 2, tequila: 2, triple: 2, vodka: 2, coffee: 2, prosecco: 3, elder: 2,
  roku: 2, sabatini: 2, oldtom: 2, grandtour: 2, ginepraio: 2, moskovskaya: 2, sabatini0: 1 };

/* ============================ materiali e parti ============================ */
const MATS = new Map();
const mat = (key, fn) => { if (!MATS.has(key)) MATS.set(key, fn()); return MATS.get(key); };
const liqMat = (b) => mat(`l${b.liquid}${b.clear ? 1 : 0}`, () => b.clear
  ? new THREE.MeshPhysicalMaterial({ color: b.liquid, roughness: 0.05, transparent: true, opacity: 0.1, depthWrite: false })
  : new THREE.MeshStandardMaterial({ color: b.liquid, roughness: 0.1, emissive: b.liquid, emissiveIntensity: new THREE.Color(b.liquid).getHSL({}).l < 0.3 ? 0.06 : 0.16 }));

const PARTS = new Map();
// le parti di una bottiglia: [{ geo, mat, ro }] con le geometrie già al loro posto (origine: fondo, al centro)
export function bottleParts(key, lod = 'hi') {
  const id = `${key}|${lod}`;
  if (PARTS.has(id)) return PARTS.get(id);
  const b = BRANDS[key];
  const seg = (lod === 'hi' ? 56 : 24) * (DETAIL.k < 1 ? 0.6 : 1);
  // una sola superficie con la pelle; nei vetri chiari, solo da vicino, anche il liquido dentro (in vetrina è un velo
  // che non si vede e costerebbe un disegno in più per marca)
  const P = PHOTO[key], full = photoProf(key), top = topOf(full), prof = lod === 'hi' ? full : slimProf(full);
  const parts = [];
  const shape = { sq: P.sq || 0, poly: P.poly || 0, sz: P.sz || 1 };
  if (P.liquid && lod === 'hi') parts.push({ geo: revolve(inset(prof, 0.004, top * 0.62), { ...shape, seg: seg * 0.75 }), mat: liqMat(b), ro: 1 });
  const skin = revolve(prof, { ...shape, warp: P.warp, seg: seg * 1.15 });
  if (P.alpha) parts.push({ geo: skin, mat: skinCut(key), ro: 0, own: true });
  parts.push({ geo: skin, mat: skinMat(key), ro: 2 });
  const out = { parts, meta: { key, h: top, neck: top * 0.93, r: Math.max(...prof.map((q) => q[0])), liquid: b.liquid } };
  PARTS.set(id, out);
  return out;
}

// bottiglia singola (mesh vere): quelle che il barman prende e versa
export function brandBottle(key) {
  const { parts, meta } = bottleParts(key, 'hi');
  const g = new THREE.Group();
  for (const p of parts) {
    const m = new THREE.Mesh(p.geo, p.mat);
    m.renderOrder = p.ro; m.castShadow = false; m.receiveShadow = false;
    if (p.mat.transparent || p.own) m.userData.noAO = true;
    g.add(m);
  }
  g.userData = { key, h: meta.h, neck: meta.neck, liquid: meta.liquid, gripR: meta.r };
  return g;
}

// tante bottiglie ferme (vetrina): una InstancedMesh per parte e per marca
// list: [{ key, x, y, z, ry }]
export function bottleInstances(list) {
  const g = new THREE.Group();
  const byKey = new Map();
  for (const it of list) { if (!byKey.has(it.key)) byKey.set(it.key, []); byKey.get(it.key).push(it); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  for (const [key, items] of byKey) {
    const { parts } = bottleParts(key, 'lo');
    for (const part of parts) {
      const im = new THREE.InstancedMesh(part.geo, part.mat, items.length);
      items.forEach((it, i) => { e.set(0, it.ry || 0, 0); q.setFromEuler(e); m4.compose(p.set(it.x, it.y, it.z), q, one); im.setMatrixAt(i, m4); });
      im.instanceMatrix.needsUpdate = true;
      im.renderOrder = part.ro; im.castShadow = false; im.receiveShadow = false;
      im.userData.noAO = true;
      im.computeBoundingSphere();
      g.add(im);
    }
  }
  return g;
}

// una fila di vetrina larga span: blocchi di 2–3 bottiglie uguali, marche mescolate, Jack Daniel's più frequente
export function shelfRow({ x0, x1, y, z, seed = 1, step = 0.118, jitter = 0.05 }) {
  let s = seed * 7919 + 13;
  const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const bag = [];
  for (const [k, n] of Object.entries(SHELF_MIX)) for (let i = 0; i < n; i++) bag.push(k);
  const out = [];
  let x = x0 + step * 0.5, last = null;
  while (x < x1 - step * 0.4) {
    let k = bag[Math.floor(R() * bag.length)];
    if (k === last) k = bag[Math.floor(R() * bag.length)];
    last = k;
    const n = 2 + (R() > 0.55 ? 1 : 0);
    const w = Math.max(...photoProf(k).map((q) => q[0])) * 2 + 0.02;
    for (let i = 0; i < n && x < x1 - step * 0.4; i++) { out.push({ key: k, x, y, z, ry: (R() - 0.5) * jitter }); x += Math.max(step * 0.82, w); }
    x += step * 0.25;
  }
  return out;
}
