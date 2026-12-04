# David Guetta — Six times No. 1 (v2)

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

## Dati del progetto

- **Brand**: David Guetta (DJ e produttore, Parigi, 1967)
- **Settore** (`sector`): `music`
- **Sito ufficiale**: https://www.davidguetta.com
- **Pubblico / obiettivo**: concept da presentare al management per il rifacimento del sito ufficiale
- **Lingua del sito**: inglese (richiesta del committente); README e commenti nel codice restano in italiano.
- **Materiali forniti**: logo ufficiale (bianco su nero, PNG 600×600), vettorializzato in `media/brand/logo.svg`
  (potrace, sorgente in `raw/davidguetta/ref/`).
- **Informazioni verificate**: scheda fatti con fonte per ogni riga in `FACTS.md`. Sul sito si usano **solo** quei fatti.

### Scelte (deroghe dichiarate al BRIEF e a PROMPT-BASE)

- **Niente video**: il committente li ha esclusi nella revisione. Il movimento è tutto in WebGL e tipografia.
- **Niente 3D a mesh**: al posto delle tessere a specchio, un unico sistema di particelle (24.000 su desktop, 9.000 su mobile).
- **Monocromo**: nero `#060606` e bianco `#F4F4F1`, un solo momento blu `#2340FF` (I'm Good (Blue)). Niente accenti per capitolo.
- **Niente foto e niente volti generati**: il personaggio è raccontato con logo, numeri e tipografia.
- **v1 riutilizzata**: copy e fatti (`FACTS.md`), struttura cronologica, motore condiviso; la v1 resta consultabile su `/v1/`.

## Concept

- **Idea portante**: *Il logo è fatto di persone.* Ogni particella è un punto luce in una folla: all'inizio è polvere
  sparsa, poi compone il logo DAVID GUETTA, e con lo scroll si scioglie e si ricompone nei numeri della sua carriera.
- **Particelle (eroe)**: forme campionate da canvas (logo SVG e testo in Archivo 900 Expanded). Shader proprio:
  passaggio forma → forma con ritardo diverso per ogni particella, piccola esplosione a metà strada, deriva leggera
  a riposo, repulsione dal puntatore e dal dito, blending additivo.
- **Forme in ordine**: logo → campo di polvere (testo) → **7** (album) → **14** → **2** → **1B** → **55** → **22** →
  campo (Future Rave) → **6** → monolito → di nuovo il logo nel finale.
- **Tipografia variabile**: Archivo con assi `wdth` 62–125 e `wght` 100–900 animati da GSAP tramite variabili CSS
  (`--w`, `--g`). PARIS e SIX passano da Condensed Thin a Expanded Black con lo scroll; l'album al centro dello
  schermo si allarga; le due righe dei singoli sono una Expanded Black e una Condensed Light; FUTURE RAVE scorre
  in orizzontale come contorno. IBM Plex Mono per date, anni ed etichette.
- **Effetti dal catalogo GSAP**: 046 letter shuffle (anno nella nav ed etichette), 006 paragraph highlight (manifesto),
  024 opposing marquee (singoli), 010 horizontal giant text (Future Rave).
- **Call to action**: una sola nel finale (davidguetta.com) più il link nella nav.

## Storyboard

| # | Sezione | Scroll | Particelle | Tipografia |
|---|---|---|---|---|
| 1 | Hero | 150svh | la polvere si compone nel logo | "Paris, 1967" / "Six times World No. 1 DJ" in mono |
| 2 | Manifesto | pin 240vh | campo di polvere sullo sfondo | paragrafo che si accende parola per parola |
| 3 | Paris | 1 schermo e mezzo | campo | PARIS da 62/150 a 125/900, club in elenco |
| 4 | Albums | 1 schermo | **7** a destra | 7 righe, quella al centro si allarga (hover su desktop) |
| 5 | Singles | 1 schermo | campo | due righe in direzioni opposte, larghezze opposte |
| 6 | Numbers | 5 × 112vh | **14 · 2 · 1B · 55 · 22** | titolo e testo a sinistra |
| 7 | Blue | su 55 e 22 | come sopra | lo sfondo diventa blu pieno |
| 8 | Future Rave | pin 300vh | campo | FUTURE RAVE in contorno che attraversa lo schermo; date di United at Home |
| 9 | Six | pin 320vh | **6** | SIX che si allarga, sei anni che si accendono |
| 10 | Now | 1 schermo | monolito di particelle | Stade de France, DNA, The O2 |
| 11 | Finale | 120svh | di nuovo il logo | bottone magnetico davidguetta.com |

## Checklist (da `docs/PROMPT-BASE.md`, con le deroghe sopra)

- [x] Scena WebGL narrativa: un sistema di particelle che segue tutta la storia, con parallasse del puntatore
- [x] Morphing: 11 forme, passaggio con ritardo per particella ed esplosione controllata
- [x] Effetti particellari interattivi (puntatore e touch respingono le particelle)
- [x] Reveal tipografici: letter shuffle, highlight per parola, assi variabili animati, titoli a parole
- [x] Sezioni pinned: manifesto, Future Rave, Six
- [x] Transizione di colore: il blu che invade su "I'm Good (Blue)"
- [x] Microinterazioni: cursore, album che si allargano (al centro su touch), bottone magnetico
- [x] Fallback senza WebGL (logo e numeri in HTML) e `prefers-reduced-motion`
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)
- [x] `impeccable detect`: nessuna segnalazione (tolti i kicker sopra i titoli, testo minimo 12px, interlinea dei singoli 1.3)
- [x] Nessun video: media totali della pagina < 1 MB (logo SVG + font), `thumb.jpg` e `preview.mp4` solo per il portfolio

### Prestazioni (`scripts/perf.mjs`, Chromium headless con rendering software SwiftShader)

| viewport | fps | frame > 50 ms | long task | v1 |
|---|---|---|---|---|
| mobile 390×844 | 59,7 | 0,1% | 2 | 55,5 fps, 0 long task |
| desktop 1440×900 | 34,9 | 2,2% | 25 | 21,4 fps, 27,6% > 50 ms, 338 long task |

Molto più leggera della v1. Il desktop resta limitato dal rendering software dell'ambiente di test: su GPU vera
24.000 punti sono un carico minimo.

## Stato e note

- Stato: pubblicato (concept dimostrativo, `noindex`)
- URL: https://davidguetta-3d-concept.netlify.app (v1: https://davidguetta-3d-concept.netlify.app/v1/)
- Autovalutazione (1-10): impatto visivo 8 · pulizia 9 · fedeltà al brand 9 (logo ufficiale al centro) ·
  animazioni 8 · tipografia 9 · fluidità scroll 8 · responsive 8 · contenuti 9 (solo fatti con fonte in `FACTS.md`).
- Da fare prima del pitch: verifica dei fatti più recenti (DJ Mag 2026, Monolith Tour 2027) con il management;
  eventuale font proprietario del brand al posto di Archivo.

## Archivio v1

La v1 ("La notte più lunga": 6 clip MiniMax H3 in scrub, 1.400 tessere a specchio in 9 forme, accento di colore per
capitolo) è in `v1/` con i suoi media. Costo video: 6 clip × 2.186 crediti ElevenLabs (circa 2,19 $).
Il committente l'ha giudicata troppo carica; ne sono stati ripresi i contenuti e la struttura cronologica.
