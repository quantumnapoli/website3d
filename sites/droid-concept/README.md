# DROID — concept interattivo

## Prompt del progetto

Il committente ha inviato tre immagini di riferimento (siti interattivi con fondi pieni rossi, blu e bianchi, scritte
giganti, personaggi illustrati sopra il testo) e i file del modello `DROID.blend`, `DROID.obj`, `DROID.mtl`, `DROID.fbx`.

> Allora, per le carpe Poi utilizza uno di questi screenshot, la foto 1. Poi creane un altro. Sono dei concept che
> dobbiamo fare, molto fighi.
>
> Quindi che si muove da solo, oppure che puoi far muovere tu. Però con 3 blocchi: scritta grande "carpe", con il logo
> in alto a sinistra. Le carpe escono già velocemente subito. Poi dopo scrolli, c'è un secondo blocco: nel nostro
> negozio trovi delle schede, fai qualcosa di carino con GSAP. E poi il terzo blocco: fai 3 blocchi fighi, non sta
> cagata.
>
> Poi fai un altro sito, sempre tre blocchi, con questo droide. Sempre sullo stile di queste immagini che ti ho mandato.
> Quindi fondi pieni, scritte grandi, che magari si muovono. Il droide entra in 3D, quindi con l'ombra, che si muove
> all'interno dello schermo, e poi cerchiamo di capire se farlo saltare al blocco successivo.

La prima parte riguarda `sites/koi-italia-concept/`; questo sito è il secondo.

Seconda richiesta (v2):

> Per quanto riguarda Droid, lo devi colorare. O è possibile? Lo devi fare più grande e devi migliorare i movimenti.
> Fai finta che sia un negozio di robottini: crea delle immagini di robottini, non dico nello stile delle carpe koi, ma
> avendo una sorta di slider in 3D con tutti questi robottini.

## Dati del progetto

- **Brand**: nessuno. È un concept dimostrativo di Two Buttons; "DROID" è il nome del file del modello.
- **Settore** (`sector`): `tech`.
- **Materiali forniti**: modello 3D in `raw/droid-concept/` (cartella non versionata). Il modello non ha animazioni né
  pelle: ha pezzi separati (corpo, anca, 4 cosce, 4 stinchi, pistoni, due armi) e i materiali `body`, `plastic`, `metal`,
  `glass`, `glow` (viola nell'originale).
- **Conversione**: `python3 scripts/obj-to-bin/convert.py <file.obj> sites/droid-concept/media` scarta pavimento e
  sfera d'ambiente e scrive `droid.bin` (posizioni int16 quantizzate, normali int8, indici uint16: 1,9 MB, 0,9 MB
  compresso) e `droid.json` (parti per oggetto e materiale, perni di anca, ginocchio e piede di ogni zampa).

## Concept

- **Tre blocchi** a tutto schermo, scroll a scatti (`scroll-snap`): blu con "DROID" giallo, giallo con il negozio di
  robottini ("BOTS" in contorno nero dietro lo slider), rosso con "ATTERRA" crema. Nav fissa con contatore 01/03 che cambia colore col blocco.
- **Droide**: canvas fisso sopra le scritte, pavimento invisibile che riceve solo l'ombra (più un'ombra di contatto
  morbida), quindi l'ombra cade sul colore del blocco. Entra da sinistra, poi gira da solo; clic o tocco sul pavimento
  e ci va (anello sul punto).
- **Colori (v2)**: il modello nel .blend è quasi nero; qui è verniciato (scocca crema laccata, telaio e dettagli
  arancio, metallo cromato). Quattro vernici nella nav (crema e arancio, crema e blu, rosso e nero, grafite): i colori
  sfumano e il droide fa un saltello. Più grande della v1 (scala 0,95 desktop, 0,78 mobile, prima 0,78 e 0,62).
- **Camminata procedurale**: ogni zampa ha un perno all'anca e uno al ginocchio calcolati dalla geometria; coppie
  diagonali in controfase, molleggio del corpo. Nella v2: accelerazione e frenata morbide, velocità di sterzata
  limitata, passi anche girando sul posto (tutte le zampe spazzano nello stesso verso), rollio verso l'interno della
  curva e beccheggio in accelerazione, torretta (scocca, armi, pistoni) che ruota sul bacino e guarda il puntatore,
  da fermo si guarda intorno e ogni tanto fa un saltello o una scrollata.
- **Negozio (v2)**: slider 3D ad anello in CSS (`preserve-3d`) con 8 robottini generati con Higgsfield
  (nano_banana_3, sfondo trasparente, nessuna scritta; originali in `raw/droid-concept/bots/`, nel sito in
  `media/bots/` come WebP). Si trascina con inerzia (mouse e dito), frecce, tastiera, tocco su una carta laterale;
  avanza da solo quando nessuno lo tocca. A sinistra numero, nome che sale lettera per lettera e tipo del robottino.
  Negozio di fantasia: nomi e tipi descrivono le immagini, niente prezzi. Lo slider sta sopra il canvas: il droide gli
  passa dietro e, in questo blocco, resta nella fascia bassa.
- **Salto**: legato allo scroll. Il picco cade quando il confine tra due blocchi passa sotto i piedi del droide: si
  rannicchia, salta con un giro su se stesso e le zampe raccolte, l'ombra si stacca e si rimpicciolisce, atterra sul
  colore nuovo. Tornando su fa il salto al contrario.
- **Scritte**: lettere separate che salgono all'ingresso, respirano piano e si alzano quando il droide passa davanti.
- **Bagliore** dei materiali `glow`: giallo sul blu, blu sul giallo, giallo sul rosso.
- **Font**: Anton (parole giganti), Space Mono (testi e nav).
- **Call to action**: no.

## Deroghe

- Niente video MAGI-2: il protagonista è il modello 3D fornito dal committente.
- Nessun dato di brand: testi solo descrittivi del concept. Il negozio di robottini è di fantasia su richiesta del
  committente ("fai finta che sia un negozio di robottini").

## Verifiche

- `scripts/test-sites.mjs` e screenshot desktop 1440×900 e mobile 390×844 a riposo, a metà salto e in ogni blocco.
- Movimento ridotto: droide fermo, niente salto, lettere ferme.

## Pubblicazione

- Netlify: progetto `droid-concept` (siteId 091dd5f9-8d58-4f20-873c-c98f095b43e3), https://droid-concept.netlify.app
