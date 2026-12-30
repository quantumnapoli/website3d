# 2Buttons — Moto, le animazioni di 2Buttons

> Valgono anche `docs/PROMPT-BASE.md` e `docs/BRIEF.md`. Il motore degli effetti è descritto in `docs/MOTION-KIT.md`.

## Prompt del progetto

> puoi analizzare questo video e rifai un sito con le stesse animazioni di questo sito? dobbiamo essere anche cosi le animazioni dei nostri siti

Allegato: `videomk.mp4`, reel verticale 720×1280 di 21,5 s che mostra gli effetti di un sito altrui. Il file non è nella repo.

## Dati del progetto

- **Brand**: 2Buttons. Il committente non ha indicato un brand: il sito è lo showreel dell'agenzia, così gli effetti si possono far vedere ai clienti.
- **Settore** (`sector` in `sites.json`): `agency`
- **Sito ufficiale**: https://duebuttons.netlify.app
- **Pubblico / obiettivo**: chi deve scegliere le animazioni del proprio sito. Provare gli effetti con la propria parola, poi andare al sito dell'agenzia.
- **Materiali forniti**: solo il video di riferimento. Le immagini vengono dai siti già presenti nella repo.
- **Informazioni verificate**: nomi e indirizzi dei lavori da `sites.json` e `sites/2buttons`. Nessun numero, premio o cliente aggiunto.

## Concept

- **Idea portante**: le animazioni del video, ognuna in una scena. Si riprende il movimento, non il marchio, i testi o la grafica del sito mostrato.
- **Protagonista**: la parola scritta dal visitatore. Cambia nella torre, negli anelli, nella bandiera, nel toro, nella barra e nel tunnel, e resta nell'indirizzo (`?parola=NAPOLI`) così il link si può mandare a un cliente.
- **Particelle**: i coriandoli sono 190 card vere (110 su mobile), non punti.
- **Morphing**: anelli → bandiera → toro → barra → tunnel, calcolato nel vertex shader.
- **Palette e font**: nero `#060607`, carta `#f3f2ee`, blu `#3461ff`, rosso `#ff3b47` (i due bottoni), giallo `#ffc531`. Mona Sans variabile e League Gothic, licenza OFL in `fonts/`.
- **Call to action**: sì, solo nel finale: «Vai a 2Buttons».

## Dal video al sito

| Nel video | Scena | Transizione d'ingresso | Cosa fa lo scroll |
|---|---|---|---|
| Parola scritta da una punta luminosa, card che escono dai bordi stirate | `hero` e `fine` | | avvicina la parola e accelera le card |
| Torre di nastro con foto e testo | `torre` | strisciata | avvolge il nastro e scende |
| Anelli, bandiera, toro, barra, tunnel di testo | `parola` | blocchi | trasforma una forma nell'altra |
| Manifesto con scia di foto e profondità di campo | `lavori` | iride | fa correre la scia |
| Galleria a tutto schermo con miniature al centro | `galleria` | spinta | sceglie il fotogramma del video |
| Nastri sfumati che attraversano lo schermo | `nastri` | strisciata | li fa correre |
| Prodotto con testo in orbita, pannello che spinge | `orbita` | lamelle | passa dal bottone blu al rosso |
| Pillole che spuntano sulla griglia | `pillole` | blocchi | ne aggiunge una alla volta |
| Parola che si ribalta, cursore che cancella, carosello | `card`, 1 | spinta | gira il carosello |
| Esplosione di coriandoli con mazzo al centro | `card`, 2 | trasformazione | apre l'esplosione |
| Tamburo di schede che si ribaltano | `card`, 3 | trasformazione | gira il tamburo |
| Volo in profondità tra le card | `card`, 4 | trasformazione | dà velocità al volo |

## Video

- Nessun video generato, 0 crediti Higgsfield.
- `media/reel.mp4` (1280×720, 5,6 MB) e `media/reel-mobile.mp4` (640×640, 3,2 MB): dieci lavori della repo, 36 fotogrammi ciascuno, un fotogramma chiave ogni 4 per lo scrub.
- **Deroga al piano sequenza**: tra un lavoro e l'altro c'è uno stacco netto, voluto e uguale al video di riferimento. Ogni estratto è una ripresa continua.
- **Deroga «nessun testo nei frame»**: Gravity, Stadio Maradona e Immersive sono catture dei siti, quindi si leggono i loro titoli.

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Video scroll-driven (montaggio di lavori esistenti, vedi deroghe)
- [x] Scene Three.js con movimento di camera
- [x] Parallax multilivello
- [x] Morphing
- [x] Transizioni non banali tra le scene (5 tipi)
- [x] Reveal tipografici
- [x] Sezioni pinned (tutte)
- [x] Illuminazione dinamica e profondità (scena dei bottoni, profondità di campo nella scia)
- [x] Effetti particellari
- [x] Microinterazioni (cursore, trascinamento, bottone che si preme, pillole lanciabili)
- [ ] 60 FPS su GPU vera: da controllare su un computer e un telefono reali
- [x] Fallback senza WebGL e movimento ridotto
- [x] Pesi entro i limiti
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [x] Screenshot controllati a 320, 390, 768, 844×390, 1280, 1440 e 1920 px

## Stato e note

- Stato: pronto in locale, non pubblicato.
- URL: nessuno.
- Autovalutazione: tutte le animazioni del video sono presenti e guidate dallo scroll. Punto aperto: la fluidità su GPU vera.
  Qui il rendering è software, quindi gli fps misurati non dicono nulla; il JavaScript costa al massimo 1,3 ms a fotogramma (p95).
- La risoluzione si abbassa da sola (fino a 0,75) se i fotogrammi si allungano, vedi `Director._adapt`.
