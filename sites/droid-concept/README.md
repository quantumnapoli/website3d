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

- **Tre blocchi** a tutto schermo, scroll a scatti (`scroll-snap`): blu con "DROID" giallo, giallo con "SALTA" nero,
  rosso con "ATTERRA" crema. Nav fissa con contatore 01/03 che cambia colore col blocco.
- **Droide**: canvas fisso sopra le scritte, pavimento invisibile che riceve solo l'ombra (più un'ombra di contatto
  morbida), quindi l'ombra cade sul colore del blocco. Entra da sinistra, poi gira da solo; clic o tocco sul pavimento
  e ci va (anello sul punto).
- **Camminata procedurale**: ogni zampa ha un perno all'anca e uno al ginocchio calcolati dalla geometria; coppie
  diagonali in controfase, molleggio del corpo, svolta sul posto prima di partire.
- **Salto**: legato allo scroll. Il picco cade quando il confine tra due blocchi passa sotto i piedi del droide: si
  rannicchia, salta con un giro su se stesso e le zampe raccolte, l'ombra si stacca e si rimpicciolisce, atterra sul
  colore nuovo. Tornando su fa il salto al contrario.
- **Scritte**: lettere separate che salgono all'ingresso, respirano piano e si alzano quando il droide passa davanti.
- **Bagliore** dei materiali `glow`: giallo sul blu, blu sul giallo, giallo sul rosso.
- **Font**: Anton (parole giganti), Space Mono (testi e nav).
- **Call to action**: no.

## Deroghe

- Niente video MAGI-2: il protagonista è il modello 3D fornito dal committente.
- Nessun dato di brand: testi solo descrittivi del concept.

## Verifiche

- `scripts/test-sites.mjs` e screenshot desktop 1440×900 e mobile 390×844 a riposo, a metà salto e in ogni blocco.
- Movimento ridotto: droide fermo, niente salto, lettere ferme.

## Pubblicazione

- Netlify: progetto `droid-concept` (siteId 091dd5f9-8d58-4f20-873c-c98f095b43e3), https://droid-concept.netlify.app
