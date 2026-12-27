// Testi e misure della pagina.
export const PARTI = [
  { id: 'telaio', a: 0.02, t: 'Il telaio', p: 'Si fissa al muro e non si muove più. Tutto il resto si appoggia qui.' },
  { id: 'camere', a: 0.150, t: 'Le camere', p: 'Il profilo è vuoto e diviso in piccole stanze d’aria ferma: è quell’aria a isolare.' },
  { id: 'acciaio', a: 0.310, t: 'Il rinforzo', p: 'Un tubo d’acciaio zincato, nella camera più grande, tiene dritto il profilo anche nelle finestre larghe.' },
  { id: 'anta', a: 0.390, t: 'L’anta', p: 'È la parte che si apre. Ha le sue camere e il suo rinforzo, e chiude contro il telaio.' },
  { id: 'ferramenta', a: 0.575, t: 'La ferramenta', p: 'Cerniere fuori e chiusure d’acciaio nascoste lungo tutto il bordo dell’anta.' },
  { id: 'guarnizioni', a: 0.640, t: 'Le guarnizioni', p: 'Strisce di gomma su tutto il giro: fermano aria, acqua e rumore.' },
  { id: 'vetro', a: 0.720, t: 'I vetri', p: 'Tre lastre, una dopo l’altra, con due intercapedini chiuse in mezzo.' },
  { id: 'fermavetro', a: 0.925, t: 'Il fermavetro', p: 'Blocca i vetri dall’interno. Se una lastra si rompe, si cambia senza toccare il telaio.' },
];
export const STAGIONI = [
  { id: 'primavera', t: 'Primavera', p: 'Cambi l’aria senza spalancare: con l’anta a ribalta la finestra si apre di pochi centimetri dall’alto, anche se piove.' },
  { id: 'estate', t: 'Estate', p: 'Un vetro selettivo lascia entrare la luce e rimanda fuori una parte del calore del sole. La stanza resta chiara e più fresca.' },
  { id: 'autunno', t: 'Autunno', p: 'Vento e pioggia spingono sull’anta. Le guarnizioni tengono su tutto il giro e l’acqua esce dai fori di scarico del telaio.' },
  { id: 'inverno', t: 'Inverno', p: 'Tre vetri e due intercapedini trattengono il calore in casa, e vicino alla finestra non senti lo spiffero.' },
];
export const FINITURE = [
  { id: 'bianco', t: 'Bianco', m: 'PVC', c: '#f4f4f1', p: 'Colorato in massa: un graffio leggero non cambia colore. Si pulisce con acqua e sapone neutro.' },
  { id: 'salvia', t: 'Salvia', m: 'PVC', c: '#8fa38c', p: 'PVC rivestito con una pellicola opaca, solo fuori o su tutti e due i lati.' },
  { id: 'rovere', t: 'Rovere', m: 'Legno', c: '#bd8d57', p: 'Legno lamellare verniciato a poro aperto: la venatura si vede e si sente con le dita.' },
  { id: 'noce', t: 'Noce', m: 'Legno', c: '#66402a', p: 'La stessa struttura in legno, con una tinta scura per case con pavimenti e porte caldi.' },
  { id: 'antracite', t: 'Antracite', m: 'Alluminio', c: '#33383c', p: 'Alluminio verniciato a polvere, opaco. Profili sottili, adatti alle vetrate grandi.' },
  { id: 'bronzo', t: 'Bronzo', m: 'Alluminio', c: '#7a6048', p: 'Alluminio con finitura metallica: cambia tono con la luce del giorno.' },
];
export const APERTURE = [
  { id: 'battente', t: 'A battente', p: 'L’anta gira sul fianco e si apre tutta. È la più comune, facile da pulire.' },
  { id: 'ribalta', t: 'Anta a ribalta', p: 'Gira la maniglia a metà: si inclina dall’alto e cambia l’aria, restando ferma.' },
  { id: 'scorrevole', t: 'Scorrevole', p: 'Un’anta scivola davanti all’altra. Non ruba spazio alla stanza.' },
  { id: 'vasistas', t: 'Vasistas', p: 'Bassa e larga, si apre dall’alto. Per bagni, cantine e scale.' },
  { id: 'porta', t: 'Porta finestra', p: 'Arriva a terra, con soglia bassa, per uscire su balcone o giardino.' },
];
