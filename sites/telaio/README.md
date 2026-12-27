# TELAIO — un orologio, un'unica ripresa

Studio della **Flat Depth Collection Vol. 03** (`docs/COLLECTION-VOL3.md`). Brand di fantasia, settore alta orologeria.

## Prompt del committente (testuale)

> Comunque poi ne studiamo uno su un Richard Mille

> Vai con lo studio

Il riferimento è la **categoria** dell'orologio citato (cassa tonneau curva, materiali tecnici a sandwich, viti esagonali
a vista, movimento scheletrato con tourbillon, cinturino in gomma), non il marchio. Nessun nome, logo, modello, testo o
dato del marchio di riferimento compare nel sito; forme, proporzioni, colori e dettagli del T1 sono disegnati da zero.

## Brand e deroghe

- **Brand**: TELAIO, di fantasia. Un solo modello, **T1**. Le misure della scheda sono inventate e dichiarate tali nella
  `concept-note` del footer. Nessun prezzo, nessun acquisto.
- **Settore** (`sites.json`): `watch`. Collezione `vol-03`.
- **Deroga Vol. 03** (come per la sezione Meccanismo di CALIBRO): il 3D non è in tempo reale ma un **film Blender Cycles**
  costruito in codice (`tools/blender/telaio.py`), 1080 fotogrammi a 30 fps, un unico piano sequenza da 36 s guidato
  dallo scroll. Due inquadrature dello stesso movimento di macchina: orizzontale 1280×720 (`media/telaio.mp4`) e
  verticale 720×1280 (`media/telaio-v.mp4`, per schermi più alti che larghi). Codifica all-intra (ogni fotogramma è una
  chiave) perché lo scrub sia immediato in entrambe le direzioni. Render su RenderBoy, 2 × RTX 4090: 0,59 $ + 0,55 $.
  Entrambi i film passano `scripts/check-video.sh` (piano sequenza OK, nessun testo nei fotogrammi).
- **Font** (self-hosted, SIL OFL): Anybody (titoli, con `font-stretch` largo) e IBM Plex Mono (timecode, dati, testi brevi).
- **Call to action**: nessuna verso l'esterno; l'ultimo capitolo porta alla scheda tecnica.

## Concept

**La cassa è un telaio.** Come in un'auto da corsa, la struttura è a vista: carbonio sopra e sotto, titanio in mezzo,
le viti che tengono tutto insieme. Il film non mostra l'orologio "in vetrina" ma lo percorre come un'ispezione: una lama
di luce che lo scopre di profilo, la corona, la cassa a tre quarti, il movimento visto dall'alto, la discesa nel
tourbillon e un'orbita attorno alla gabbia che gira, il profilo curvo, la vista frontale finale.

| Capitolo | Finestra di scroll | Fotogrammi del film |
|---|---|---|
| Luce (intro) | 0 – 0,10 | 1 – 108 |
| Corona | 0,12 – 0,24 | 130 – 260 |
| Cassa | 0,27 – 0,37 | 290 – 400 |
| Telaio (movimento dall'alto) | 0,41 – 0,52 | 440 – 560 |
| Tourbillon | 0,56 – 0,70 | 600 – 756 |
| Profilo | 0,75 – 0,84 | 810 – 907 |
| T1 (vista frontale) | 0,92 – 1 | 990 – 1080 |

### Dal caricamento all'interfaccia

| Elemento del loader | Diventa |
|---|---|
| contatore `000 %` (byte del film scaricati) | timecode del film in basso a destra (`#tc`) |
| linea di avanzamento | barra del film nell'HUD (`#bar`) |
| sfondo del loader | si dissolve sul primo fotogramma |

Il film viene scaricato **tutto** in memoria (blob) prima di partire: il contatore misura byte reali, non è un'animazione
finta. Se dopo 15 s non ha finito, si passa allo streaming.

## Tecniche

- `main.js`: fetch con `ReadableStream` per l'avanzamento; ScrollTrigger sulla sezione `.film` (1000vh, 900vh su mobile)
  → progresso 0..1 → `currentTime` interpolato a ogni fotogramma (lerp 0,18). Capitoli accesi a finestre, scala dei
  capitoli cliccabile (Lenis `scrollTo`), timecode e barra. Al cambio di orientamento si ricarica il film giusto.
- Piani di profondità: le didascalie si spostano col puntatore (solo puntatore fine); nella scheda il titolo è su due
  piani `[data-depth]` che scorrono a velocità diverse.
- `prefers-reduced-motion`: niente scrub né Lenis, il film resta con i comandi del browser e le didascalie sono statiche.
- Blender (`tools/blender/telaio.py`): cassa tonneau curva (`zb(y) = -0,028·y²`) a sandwich carbonio/titanio/carbonio,
  6 viti esagonali, réhaut con indici luminescenti, vetro zaffiro curvo, corona con presa arancio; movimento scheletrato
  (bariletto con molla, ponte a X, ruote del treno, tourbillon con gabbia rotante, bilanciere, spirale e scappamento).
  Light linking: le luci non illuminano gli oggetti `Vetro*`, così niente riflessi bianchi sul movimento.

## Checklist

- [x] Prompt del committente riportato testuale
- [x] Brand di fantasia, nessun dato o design reale copiato
- [x] Film in piano sequenza, verificato con `scripts/check-video.sh` (orizzontale e verticale) e contact sheet guardati
- [x] Desktop e mobile verificati con screenshot
- [x] `scripts/test-sites.mjs --only=telaio` locale e remoto
