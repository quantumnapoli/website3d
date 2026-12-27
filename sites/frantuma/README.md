# FRANTUMA — Frantoio

> Collezione Vol. 04. Valgono anche `docs/COLLECTION-VOL4.md`, `docs/PROMPT-BASE.md` e `docs/BRIEF.md`.

## Prompt del progetto

Vale il prompt della collezione, riportato testuale in `docs/COLLECTION-VOL4.md`, più l'idea approvata dal committente:

> Tieni premuto e la macina schiaccia le olive. L'olio invade tutto lo schermo, denso e dorato, e deforma i testi; poi si raccoglie nella bottiglia.

Nome: «Drupa» è stato scartato perché nel settore esistono già «La Drupa» e «DRUP». «Frantuma» è l'ordine che il sito dà a chi guarda.

## Dati del progetto

- **Brand**: FRANTUMA (di fantasia)
- **Settore**: food (frantoio, olio extravergine)
- **Informazioni verificate**: nessuna, il brand non esiste. Niente premi, clienti, indirizzi o numeri spacciati per veri.

## Concept

- **Idea portante**: la pagina è una pressa. Il visitatore tiene premuto e fa l'olio.
- **Luce e colore**: mezzogiorno, non notte. Calce bianca, pietra chiara, ombre nette, un solo colore saturo: il **verde acido dell'olio appena franto**. Vietati il nero-oro e il beige elegante da olio di lusso.
- **Scena 1, la macina (hero)**: un mucchio di olive 3D (InstancedMesh, verdi e viola, lucide, con fisica semplice: si spostano col puntatore) sotto una macina di granito in piedi. Dietro, FRANTUMA gigante. **Tieni premuto**: la macina rotola, le olive si schiacciano una a una, la polpa si apre, esce l'olio. Più tieni, più olio.
- **Scena 2, l'invasione (il momento wow)**: l'olio riempie lo schermo dal basso come un fluido denso vero: superficie WebGL a tutto schermo (altezza simulata su griglia o metaball), rifrazione, riflesso della finestra, bolle, bordo spesso. I testi sotto l'olio si deformano e si colorano davvero (testo disegnato su texture e rifratto). Il dito o il mouse lascia un solco viscoso che si richiude piano.
- **Scena 3, video scrub** `media/frantoio.mp4`: il filo d'olio corre nella pietra verso la camera.
- **Scena 4, tre olive, tre oli**: tre raccolti (ottobre verde, novembre, dicembre maturo) cambiano colore, densità e velocità dell'olio dal vivo; profili di gusto in parole, non punteggi.
- **Scena 5, dall'albero al pane**: ulivo, mani, pane con le foto, impaginazione editoriale asimmetrica.
- **Finale**: tutto l'olio sullo schermo si ritira e si raccoglie in una bottiglia 3D di vetro che si riempie; l'etichetta è il testo del sito. CTA interna: «Rifallo» (svuota e ricomincia).

## Materiali in `media/`

- `frantoio.mp4` (+ `frantoio-poster.jpg`): video scrub, lo consegna il regista
- `frantoio-verticale.mp4` (560×900, 2,8 MB, tutto intra): ritaglio verticale dello stesso video, usato su telefono.
- `fermo-macina.webp`, `fermo-bottiglia.webp`: scatti presi dal sito, solo per la versione senza WebGL
- `thumb.jpg` (900×1125): dal sito, durante la pressione
- `mani.webp`, `ulivo.webp`, `pane.webp`: foto 4:5 generate con Higgsfield

## Musica ed effetti (Envato Elements, licenza intestata al progetto FRANTUMA)

| file | titolo | autore | Envato | ID licenza |
|---|---|---|---|---|
| `music.mp3` (loop 116,15 s) | Mediterranean Acoustic | chatblanc | [scheda](https://app.envato.com/music/577d5643-200c-4e70-8506-b5003eaf4a89) | `0469468e-f338-46ff-96ab-b667ef21c220` |
| `sfx-olio.mp3` | Liquid Squish | prosoundfx | [scheda](https://app.envato.com/sound-effects/1b415668-8007-4f95-8036-5c65c1d9bf64) | `0db76b6e-419c-443f-a3a3-9babaf8cd48e` |

## Storyboard, scelte tecniche, checklist, autovalutazione

### Storyboard

| scena | cosa succede | cosa fa chi guarda |
|---|---|---|
| Caricamento | un'oliva rotola lungo una linea | niente |
| 1. Macina | la macina gira nella vasca, schiaccia le olive una a una e le lettere di FRANTUMA dove passa; l'olio sale dal basso e invade l'inquadratura. Un contatore conta le olive frante | tiene premuto (mouse, dito, barra spaziatrice) oppure scorre |
| 2. Invasione | l'olio copre tutto, «Adesso è ovunque» e il testo sotto si piegano nella rifrazione | trascina un solco che si richiude |
| 3. Video | l'olio scende e scopre il filo che cola nella pietra | scorre: il video segue |
| 4. Tre raccolti | un'oliva gigante matura da verde a nera, l'olio cambia colore, torbidità e densità | scorre o sceglie il mese |
| 5. Dall'albero al pane | un filo d'olio unisce ulivo, mani e pane | scorre |
| 6. Bottiglia | la massa d'olio si raccoglie e riempie la bottiglia; l'etichetta riporta la data e le olive frante | «Rifallo» svuota tutto e torna alla macina |

### Scelte tecniche

- Un solo canvas WebGL2 fisso. Ogni fotogramma: scena 3D, pagina «sotto» (testi, foto, video come piani in pixel), poi l'olio che rifrange tutto.
- `olio.js`: altezza e velocità simulate su griglia (200 righe, meno su telefono), superficie a mezza risoluzione, assorbimento secondo lo spessore, caustiche, bolle, riflesso di finestra.
- `specchio.js`: i testi con `data-gl` restano veri nel DOM (selezione, lettori di schermo) e vengono ridisegnati nel canvas. Dove c'è un testo piccolo nei raccolti l'olio sta fermo, a meno che lo si tocchi.
- `macina.js`, `frutto.js`, `bottiglia.js`: modelli procedurali, nessun file 3D. Olive in InstancedMesh con fisica propria.
- DPR massimo 1,5 (1,25 su telefono), quattro livelli di qualità adattiva, niente rendering a scheda nascosta.
- Senza WebGL o con movimento ridotto: pagina statica completa.
- `?prova` espone i comandi di prova, `?nowebgl` forza la versione statica.

### Checklist

- [x] Gesto con mouse, tocco e barra spaziatrice, su eventi reali; rilascio e «Rifallo» funzionano
- [x] Con il dito la pagina continua a scorrere
- [x] Chi scorre soltanto vede tutte le scene
- [x] Desktop 1280×720 e mobile 390×844 guardati scena per scena
- [x] Versione senza WebGL e con movimento ridotto
- [x] Nessun errore di console, nessun 404; `test-sites.mjs --only=frantuma` passa su desktop e mobile
- [x] `noindex`, nota sul marchio di fantasia, crediti
- [ ] Fluidità su dispositivi reali

### Autovalutazione

- Macina e invasione: 9. Sono il motivo del sito e reggono da sole.
- Raccolti: 8,5. Video: 8,5.
- Dall’albero al pane: 8. Il filo d’olio può passare per un momento sopra una didascalia.
- Bottiglia: 8. Il vetro vuoto del collo resta un po' lattiginoso.

### Non verificato

- Fotogrammi al secondo su schede grafiche e telefoni reali: qui c'era solo il rendering software, quindi i 60 fps sono un obiettivo, non una misura.
- iPhone e Safari (tocco prolungato, menu contestuale, barra degli indirizzi).
- Ascolto di musica ed effetto: verificato solo che l'audio si attivi al primo gesto.

## Video

| clip | scena | prompt (sintesi) | durata | crediti | esito check-video | file |
|---|---|---|---|---|---|---|
| frantoio | 3, video scrub | Macina che gira lentissima, olio verde acido che s'ingrossa nella scanalatura; la camera arretra e scende a pelo d'olio finché l'olio riempie il primo piano | 7,2 s, 180 fotogrammi, 25 fps | 20 | OK: nessun taglio, salto o dissolvenza; contact sheet guardato | `media/frantoio.mp4` (1600×900, 5,8 MB), `media/frantoio-verticale.mp4` (560×900, 2,8 MB), `media/frantoio-poster.jpg` |

MAGI-2, job `250a9571-ab1d-4bc9-9c26-67c9bed114a5`, partenza dal job immagine `0a324e9f-42bb-4739-ac96-00b525928823`. Tutti i fotogrammi sono chiave (all-intra), senza audio.
Tolti gli ultimi 0,9 s del render (8,08 s): comparivano macchie scure sul fondo dell'olio. Nessuna rigenerazione, 20 crediti in totale.
Ultimo fotogramma: olio verde-giallo acido nella parte bassa (media `#a4970d`), pietra chiara e olive in alto.
