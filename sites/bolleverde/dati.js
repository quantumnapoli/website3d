// Tutti i testi dei saponi stanno qui. I sei profumi sono esempi del marchio di fantasia.
export const SAPONI = {
  pompelmo: { nome: 'Pompelmo', odore: 'scorza di pompelmo', frase: 'Rosa acceso, sa di scorza appena grattugiata. Per le mani e per la doccia.', dentro: 'Olio d’oliva, olio di cocco, burro di karité, profumo di pompelmo', schiuma: 'Tanta e leggera', frutto: 'fetta' },
  limone: { nome: 'Limone', odore: 'limone', frase: 'Quello da tenere accanto al lavello. Il profumo è asciutto, di buccia, e se ne va in fretta.', dentro: 'Olio d’oliva, olio di cocco, olio di ricino, profumo di limone', schiuma: 'Fitta e bianca', frutto: 'limoni' },
  lavanda: { nome: 'Lavanda', odore: 'lavanda', frase: 'I puntini scuri sono fiori secchi, mescolati a mano prima della colata.', dentro: 'Olio d’oliva, burro di karité, fiori di lavanda, profumo di lavanda', schiuma: 'Morbida e cremosa', frutto: null },
  arancia: { nome: 'Arancia', odore: 'arancia dolce', frase: 'Due colate una sull’altra, crema e arancio. Ogni pezzo viene un po’ diverso.', dentro: 'Olio d’oliva, olio di cocco, burro di cacao, profumo di arancia', schiuma: 'Tanta e leggera', frutto: null },
  rosmarino: { nome: 'Rosmarino', odore: 'rosmarino', frase: 'Con le foglie tritate nell’impasto: passando il pezzo sulla pelle si sentono appena.', dentro: 'Olio d’oliva, olio di ricino, foglie di rosmarino, profumo di rosmarino', schiuma: 'Poca e compatta', frutto: 'menta' },
  avena: { nome: 'Avena', odore: 'niente profumo', frase: 'Senza profumo aggiunto.', dentro: 'Olio d’oliva, burro di karité, farina d’avena', schiuma: 'Morbida e cremosa', frutto: null },
};
export const MONDI = [
  { id: null, bg: '#00804a', fg: '#ffffff' },
  { id: 'pompelmo', bg: '#ffd02e', fg: '#07311f' },
  { id: 'limone', bg: '#2352dd', fg: '#ffffff' },
  { id: 'lavanda', bg: '#ff8350', fg: '#07311f' },
  { id: 'arancia', bg: '#00727a', fg: '#ffffff' },
  { id: 'rosmarino', bg: '#ff86ab', fg: '#07311f' },
];
// chi sceglie: pelle × uso × profumo → sapone, con il perché scritto senza promesse
export function consiglia(pelle, uso, profumo) {
  if (profumo === 'no') return ['avena', 'È l’unico dei sei senza profumo aggiunto. L’avena resta nell’impasto in granelli fini.'];
  if (pelle === 'secca') return uso === 'mani' ? ['lavanda', 'Ha più burro di karité degli altri e fa una schiuma cremosa. Acqua tiepida e un risciacquo breve aiutano più di qualsiasi ricetta.'] : ['lavanda', 'Ha più burro di karité degli altri. Per la pelle secca conviene lavarsi con acqua tiepida e per poco tempo.'];
  if (pelle === 'grassa') return uso === 'mani' ? ['limone', 'Molto cocco, quindi una schiuma fitta che porta via bene l’unto.'] : ['rosmarino', 'Schiuma poca e compatta, si risciacqua in fretta.'];
  return uso === 'mani' ? ['pompelmo', 'Schiuma pronta anche con poca acqua: è comodo sul lavandino.'] : uso === 'viso' ? ['arancia', 'Schiuma leggera, facile da risciacquare. Tieni gli occhi chiusi: il sapone brucia.'] : ['arancia', 'Per la doccia di tutti i giorni: fa tanta schiuma e si risciacqua bene.'];
}
