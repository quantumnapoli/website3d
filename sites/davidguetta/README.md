# David Guetta — Six times No. 1 (v2.2)

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).
> La prima versione (video MiniMax H3 + tessere a specchio) è archiviata in `v1/` ed è online su `/v1/`.

## Prompt del progetto

Prompt iniziale (v1):

> Secondo me dobbiamo rifare il sito a David: il sito è vecchio e l'agenzia che lo gestisce non esiste più, quindi vai, fai questo.
>
> Però deve essere una cosa incredibile, quindi studia un po' la storia di David e cerchiamo di fare un qualcosa su di lui.
>
> Non utilizzare ancora Higgsfield. Puoi utilizzare e cercare di creare un video utilizzando il modello più economico al momento, come Minimax H3. Fai diversi video di pochi secondi da inserire all'interno della pagina per lo scroll, ma devi inventarti qualcosa di veramente wow.

Revisione del committente dopo la v1 (vale questa), con il logo ufficiale allegato:

> No, secondo me è esagerato, hai fatto una cosa troppo pacchiana. Prima di tutto devi giocare sul logo e poi deve essere una cosa più pulita. Eviterei i video ed eviterei quel 3D fatto in quel modo. Giochiamo sul particellare. Non buttare questo: vediamo un attimo di capire se possiamo riutilizzarlo, però devi fare una cosa molto più pulita. Dobbiamo giocare molto con i font. Il sito deve essere in inglese. Vedi un attimo.

Seconda revisione (vale questa per l'apertura):

> Vabbè, ma mezza cagata. Diciamo, da un lato molto meglio, dall'altro la prima cosa ci deve essere una sua foto. Va bene il logo, ma il logo dovrebbe andare nel secondo blocco. Dovremmo creare un qualcosa sulla sua foto che faccia dire wow. O facciamo la sua foto particellare, o comunque facciamo la sua foto che poi dopo si intreccia e diventa particellare con il logo.

Terza revisione (vale questa per font, apertura e colori):

> Allora, il font fa veramente cagare. Rispetto a quello del logo devi migliorarlo assolutamente. Devi creare sempre qualcosa di memorabile: all'inizio ci deve essere l'homepage che deve essere un'animazione gestita dallo scroll. Inoltre, i blocchi non possono essere tutti uguali: cambia colore ad ogni scroll, e ognuno deve avere qualcosa di incredibile che si porta da un blocco all'altro.

## Dati del progetto

- **Brand**: David Guetta (DJ e produttore, Parigi, 1967)
- **Settore** (`sector`): `music`
- **Sito ufficiale**: https://www.davidguetta.com
- **Pubblico / obiettivo**: concept da presentare al management per il rifacimento del sito ufficiale
- **Lingua del sito**: inglese (richiesta del committente); README e commenti nel codice restano in italiano.
- **Foto della hero**: [David Guetta United At Home Miami](https://commons.wikimedia.org/wiki/File:David_Guetta_United_At_Home_Miami.jpg),
  di Nicovdwoude, Wikimedia Commons, licenza **CC BY-SA 4.0**. Ritagliata, scontornata (rembg, `u2net_human_seg`),
  convertita in bianco e nero con lo sfondo abbassato: la versione modificata resta CC BY-SA 4.0. Credito nella hero
  e nel footer. Per il pitch va sostituita con una foto stampa ufficiale: basta rilanciare
  `scripts/prep-hero-photo.py` (desktop: crop `0.17,0.17,0.87,0.76`, sfondo `0.14`, sfumatura `0.70` →
  `guetta.jpg` + `guetta-fig.webp` + `guetta-lum.png`; mobile, ritaglio più verticale: crop `0.23,0.09,0.81,0.84`, sfumatura `0.66` →
  `guetta-m.jpg` + `guetta-m-fig.webp` + `guetta-m-lum.png`, con `PREFIX=guetta-m`). Le mappe di luminanza sono PNG grigio+alfa da 560/440 px.
- **Materiali forniti**: logo ufficiale (bianco su nero, PNG 600×600), vettorializzato in `media/brand/logo.svg`
  (potrace, sorgente in `raw/davidguetta/ref/`).
- **Informazioni verificate**: scheda fatti con fonte per ogni riga in `FACTS.md`. Sul sito si usano **solo** quei fatti.

### Scelte (deroghe dichiarate al BRIEF e a PROMPT-BASE)

- **Niente video**: il committente li ha esclusi nella revisione. Il movimento è tutto in WebGL e tipografia.
- **Niente 3D a mesh**: al posto delle tessere a specchio, un unico sistema di particelle (30.000 su desktop, 14.000 su mobile).
- **Un colore per blocco** (terza revisione): nero `#0B0B0C`, osso `#EEEBE3`, blu `#2433FF`, arancio `#FF5A1F`, lime `#D7FF3D`.
  Il fondo è un livello fisso sotto la scena: a ogni cambio di blocco il nuovo colore si apre a cerchio, guidato dallo
  scroll, dal punto in cui stanno le particelle. Testo, particelle e nav prendono il colore del blocco.
- **Una sola foto, vera**: niente volti generati con l'AI. La foto apre il sito e diventa particelle.
- **v1 riutilizzata**: copy e fatti (`FACTS.md`), struttura cronologica, motore condiviso; la v1 resta consultabile su `/v1/`.

## Concept

- **Idea portante**: *Dall'uomo al segno, e il segno attraversa tutto.* L'apertura è un'unica animazione guidata
  dallo scroll (pin di 520svh): si parte dal primo piano del viso, la camera si allarga fino alle braccia aperte
  (United at Home, Miami) mentre la scritta gigante SIX TIMES / WORLD NO. 1 scorre **dietro** di lui (tre piani:
  foto di sfondo, scritta, sagoma scontornata). Poi la foto si sgretola, con una linea di luce sul bordo, e restano
  le particelle, che nel secondo blocco diventano il logo DAVID GUETTA.
- **L'elemento che passa da un blocco all'altro**: le stesse particelle cambiano forma e movimento a ogni blocco:
  foto → logo → **onda sonora** che vibra più forte man mano che si legge il manifesto → **mirror ball** che ruota (Paris)
  → **7** (album) → polvere (singoli) → **14 · 2 · 1B · 55 · 22** → **ventaglio di laser** che oscilla (Future Rave)
  → **6** → monolito → di nuovo il logo. Il cerchio del nuovo colore nasce sempre dalle particelle.
- **Particelle**: forme campionate da canvas (logo SVG, cifre in Guetta Display 900) o generate (onda, sfera a paralleli
  e meridiani, raggi). Shader proprio: passaggio con ritardo per particella, piccola esplosione a metà strada, movimento
  proprio per forma (onda, rotazione, oscillazione), repulsione da puntatore e dito, alpha premoltiplicata per stare
  bene su ogni colore di fondo.
- **Tipografia**: **Guetta Display**, ricavato da Urbanist (SIL OFL) con la A senza traversa (Λ) come nel logo: la A è
  la V capovolta, assi variabili compresi (fontTools). Usato in maiuscolo per titoli, numeri e la scritta dell'apertura;
  Urbanist per testi ed etichette. PARIS e SIX passano da Thin largo a Black stretto con lo scroll, l'album al centro
  prende peso, le due righe dei singoli sono una Black che si inclina con la velocità dello scroll e una Thin, FUTURE RAVE scorre in contorno.
- **Effetti dal catalogo GSAP**: 046 letter shuffle (anno nella nav ed etichette), 006 paragraph highlight (manifesto),
  024 opposing marquee con inclinazione dalla velocità (singoli), 010 horizontal giant text (Future Rave).
- **Call to action**: una sola nel finale (davidguetta.com) più il link nella nav.

## Storyboard

| # | Sezione | Colore | Scroll | Particelle | Tipografia |
|---|---|---|---|---|---|
| 1 | Apertura | nero | pin 520svh | foto: primo piano → braccia aperte → si sgretola | SIX TIMES / WORLD NO. 1 dietro di lui |
| 1b | Il segno | osso | 170svh | logo | "Paris, 1967" / "Six times World No. 1 DJ" |
| 2 | Manifesto | blu | pin 260vh | onda sonora sotto il testo, cresce con la lettura | paragrafo che si accende parola per parola |
| 3 | Paris | arancio | 1 schermo e mezzo | mirror ball che ruota | PARIS Λ da Thin a Black, club in elenco |
| 4 | Albums | nero | 1 schermo | **7** (polvere su mobile) | riga al centro che prende peso |
| 5 | Singles | lime | 1 schermo | polvere | righe opposte inclinate dalla velocità |
| 6 | Numbers | osso, nero, arancio, blu, blu | 5 × 125vh | **14 · 2 · 1B · 55 · 22** | titolo e testo a sinistra |
| 7 | Future Rave | nero/lime | pin 320vh | ventaglio di laser | FUTURE RAVE in contorno; date di United at Home |
| 8 | Six | lime | pin 330vh | **6** | SIX che prende peso, sei anni che si accendono |
| 9 | Now | nero | 1 schermo | monolito (polvere su mobile) | Stade de France, DNA, The O2 |
| 10 | Finale | osso | 120svh | di nuovo il logo | bottone magnetico davidguetta.com, crediti |

## Checklist (da `docs/PROMPT-BASE.md`, con le deroghe sopra)

- [x] Apertura guidata dallo scroll: zoom dal viso, scritta tra sfondo e sagoma, sgretolamento in particelle
- [x] Scena WebGL narrativa: un sistema di particelle che attraversa tutti i blocchi, con parallasse del puntatore
- [x] Morphing: 14 forme, 3 con movimento proprio (onda, mirror ball, laser)
- [x] Effetti particellari interattivi (puntatore e touch respingono le particelle)
- [x] Un colore per blocco, con passaggio a cerchio guidato dallo scroll; nav che cambia colore
- [x] Reveal tipografici: letter shuffle, highlight per parola, peso e spaziatura animati
- [x] Sezioni pinned: apertura, manifesto, Future Rave, Six
- [x] Microinterazioni: cursore, album che prendono peso (al centro su touch), righe inclinate dalla velocità, bottone magnetico
- [x] Fallback senza WebGL (foto, logo e numeri in HTML) e `prefers-reduced-motion`
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)
- [x] `impeccable detect`: restano solo segnalazioni sulle righe dei singoli (una riga sola in display, non testo corrente)
- [x] Nessun video: `thumb.jpg` e `preview.mp4` solo per il portfolio

### Prestazioni (`scripts/perf.mjs`, Chromium headless con rendering software SwiftShader)

| viewport | fps | frame > 50 ms | long task | v1 |
|---|---|---|---|---|
| mobile 390×844 | 59,8 | 0% | 0 | 55,5 fps, 0 long task |
| desktop 1440×900 | 35,3 | 8,6% | 129 | 21,4 fps, 27,6% > 50 ms, 338 long task |

Media: foto desktop 247 KB + sagoma 94 KB + mappa 137 KB; mobile 138 + 57 + 139 KB; font 2 × woff2.
Il desktop resta limitato dal rendering software dell'ambiente di test (piani della foto a tutto schermo e cerchio
di colore ridisegnati a ogni frame): su GPU vera è un carico minimo.

## Stato e note

- Stato: pubblicato (concept dimostrativo, `noindex`)
- URL: https://davidguetta-3d-concept.netlify.app (v1: https://davidguetta-3d-concept.netlify.app/v1/)
- Autovalutazione (1-10): impatto visivo 9 · fedeltà al brand 9 (logo e Λ del logo nel carattere) · animazioni 9 ·
  tipografia 8 · fluidità scroll 8 · responsive 8 · contenuti 9 (solo fatti con fonte in `FACTS.md`).
- Da fare prima del pitch: foto stampa ufficiale al posto di quella Commons (rilanciare `scripts/prep-hero-photo.py`
  con `PREFIX`, genera anche la sagoma `-fig.webp`); verifica dei fatti più recenti (DJ Mag 2026, Monolith Tour 2027)
  con il management; eventuale font proprietario del brand al posto di Guetta Display.

## Archivio v1

La v1 ("La notte più lunga": 6 clip MiniMax H3 in scrub, 1.400 tessere a specchio in 9 forme, accento di colore per
capitolo) è in `v1/` con i suoi media. Costo video: 6 clip × 2.186 crediti ElevenLabs (circa 2,19 $).
Il committente l'ha giudicata troppo carica; ne sono stati ripresi i contenuti e la struttura cronologica.
