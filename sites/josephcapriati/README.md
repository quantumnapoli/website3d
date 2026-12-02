# Joseph Capriati — Dal volto in frantumi al palco

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

> https://stupendous-bavarois-c12ea2.netlify.app/
>
> Puoi analizzarlo? Lo miglioro, perché va molto a scatti. Mi piace come funziona. non c'è lenis

> ricostruiscilo nella repo come nuovo sito con le correzioni

In sintesi: il committente ha già un sito (build Next.js su Netlify) che gli piace com'è. Va **ricostruito fedelmente**
(stessi contenuti, stesse due sequenze di fotogrammi, stessa struttura) eliminando gli scatti. Questo README prevale
su `docs/PROMPT-BASE.md` dove le due cose divergono: niente nuovi video Higgsfield (i fotogrammi originali sono il
"video" scroll-driven), testi del sito in inglese come l'originale (commenti del codice in italiano).

## Dati del progetto

- **Brand**: Joseph Capriati (DJ e producer)
- **Settore** (`sector` in `sites.json`): `music`
- **Sito di partenza**: https://stupendous-bavarois-c12ea2.netlify.app/ (Next.js, deploy manuale sul Netlify del committente)
- **Pubblico / obiettivo**: promoter e fan; obiettivo booking.
- **Materiali forniti**: tutto preso dal sito di partenza: 97 + 121 fotogrammi JPG, 6 copertine, `jc-logo.svg`, testi.
  Convertiti in `media/` (WebP, set desktop `d/` e mobile `m/` con ritaglio centrale 3:4).
- **Informazioni verificate**: solo i testi presenti nel sito di partenza (titoli, uscite e anni, bio, citazione,
  email `booking@josephcapriati.com`, profilo `instagram.com/josephcapriati`). Nulla di aggiunto.

## Analisi del sito di partenza (perché scattava)

Misura con Chromium headless, 120 colpi di rotella da 100 px, `drawImage` strumentato.

1. **Salti di fotogramma**: 97 fotogrammi su 350vh e 121 su 400vh, mappati con `easeInOutCubic` e `Math.round`:
   a metà curva un colpo di rotella saltava 4–7 fotogrammi.
2. **Due canvas sempre al lavoro**: a ogni frame di Lenis entrambe le sequenze facevano clear + fill + drawImage
   (anche fuori schermo); l'88% dei ridisegni ripeteva il fotogramma già a schermo.
3. **React a ogni frame**: `setState(progress)` ri-renderizzava la sezione con `AnimatePresence`; barra di
   avanzamento animata su `width` con `transition`.
4. **Decodifica sincrona**: `drawImage` su JPG non ancora decodificati, sul thread principale.
5. **`backdrop-blur`** su pill sopra canvas che cambiano a ogni frame; "Loading x/121" con 121 re-render.
6. **Cache**: 218 JPG con `max-age=0, must-revalidate`; hero 1280 px stirato fino a 2880 px di canvas.

Lenis c'era (1.0.42, `duration: 1.2`, loop rAF separato da quelli dei componenti).

## Correzioni applicate

- **Un solo loop**: Lenis (`lerp: 0.1`) → ticker GSAP → ScrollTrigger, sequenze, marquee e WebGL (`shared/engine`).
- **`FrameSequence`** (`main.js`): blob WebP scaricati 6 alla volta (prima uno ogni 4), decodificati con
  `createImageBitmap` fuori dal thread principale in una **finestra mobile** (−5/+10 fotogrammi, gli altri chiusi).
- **Avanzamento continuo**: fotogramma decimale lineare e **dissolvenza tra fotogrammi adiacenti** (i, i+1):
  nessun salto anche con pochi fotogrammi.
- **Ridisegno solo se serve**: solo la sequenza a schermo, solo se il fotogramma cambia; canvas `alpha: false`,
  densità limitata alla risoluzione reale del fotogramma (max 1.5×).
- **Niente re-render**: barra con `transform: scaleX`, sottotitolo hero cambiato con una classe solo al cambio.
- **Niente `backdrop-filter`**: pill e nav con sfondi pieni semitrasparenti.
- **Pesi**: fotogrammi desktop 9,1 MB (prima ~25 MB in JPG), mobile 5,1 MB; cache lunga su `/media/*` (`netlify.toml`).

### Misure prima/dopo (stesso test, GPU software: valori assoluti pessimisti)

| | Originale | Ricostruzione |
|---|---|---|
| Ridisegni canvas (desktop) | 888 (444 per canvas, ogni frame) | ~400, solo quando il fotogramma cambia |
| Frame > 25 ms, desktop | 50–71 | 38–46 (senza WebGL: 7) |
| Frame > 25 ms nella sequenza live | 16 | 2–4 |
| Frame > 25 ms nell'hero, mobile 390×844 @3× | 26 | 1 |

I frame lunghi rimasti sul desktop vengono dalle particelle WebGL in GPU software (SwiftShader); con una GPU vera
il costo di 4.200 punti a 0,7× di risoluzione è trascurabile. Da verificare su hardware reale.

### Revisione 2 (feedback del committente)

- "Dance with me" partiva troppo presto ed era ferma alla fine: i trigger della sezione live erano calcolati prima
  del pin della sezione About (+220vh), quindi scattavano ~2000 px in anticipo. Corretto con `refreshPriority: 1`
  sul pin, più la nuova regia descritta nello storyboard.
- Font più vicino al poster: vedi Palette e font.

## Concept

- **Idea portante**: lo scroll è il set. Il volto si incrina e va in frantumi (sequenza hero), i frammenti si
  ricompongono in un vinile (discografia), il vinile si srotola in un'onda sonora (storia), si accendono gli
  equalizzatori (gallery) e si arriva sul palco (sequenza live).
- **Prodotto eroe**: l'artista (sequenze di fotogrammi) e il suono (particelle WebGL).
- **Particelle**: 4.200 punti cremisi/oro (1.500 su mobile), shader con tre forme: frammenti → vinile → onda.
- **Morphing**: frammenti → vinile rotante → onda animata, guidati dallo scroll.
- **Palette e font**: colori dal sito di partenza (nero `#080808`, cremisi `#dc2626`, oro `#c9a84c`). Font cambiato su
  richiesta del committente per avvicinarlo al poster ufficiale ("Napoli 27.09.2026"): Archivo extra-largo
  (`font-stretch: 125%`, peso 900, tracking stretto) per i titoli, Archivo normale per il testo.
- **Call to action**: sì. "Booking →" sempre visibile in nav; finale "Request Booking" (mailto reale) + "Explore Music".

## Video

Nessun nuovo video: le due sequenze di fotogrammi del sito di partenza sono il contenuto scroll-driven
(scelta del committente: ricostruzione fedele). Il portfolio usa `media/preview.mp4`, montato dagli stessi fotogrammi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero | 380vh (320 mobile) | sequenza 97 fotogrammi: il volto si frantuma | "Joseph Capriati" a righe, sottotitolo che cambia a metà | lo stage si richiude in un riquadro arrotondato |
| 2 | Marquee | — | — | due righe opposte, velocità legata allo scroll | fascia cremisi piena |
| 3 | Discography | — | frammenti → vinile rotante | split per parole | copertine a cascata, tilt al puntatore |
| 4 | About | pinnata +220% | vinile → onda sonora | tre capitoli in scrub, ghost "Capriati" che scorre | citazione con reveal per parole |
| 5 | Gallery | — | la scena si spegne | equalizzatori CSS (fermi fuori schermo) | — |
| 6 | Live | 360vh (300 mobile) | sequenza 121 fotogrammi: il cerchio si apre del tutto, foto ferma a pieno schermo (10%), ritratto veloce (fotogrammi 1-41), palco con più scroll (41-121), spinta in avanti finale | "Dance with me" parola per parola, esce verso l'alto alla fine | apertura a cerchio dal centro |
| 7 | Booking | — | — | "Book Joseph." | CTA magnetiche |

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Contenuto scroll-driven: due sequenze di fotogrammi su canvas (video Higgsfield non richiesto: ricostruzione)
- [x] Scena Three.js narrativa con camera movement (dolly e spostamenti del rig legati allo scroll, parallax puntatore)
- [x] Parallax multilivello (fotogrammi, ghost type, particelle, contenuti)
- [x] Morphing (frammenti → vinile → onda)
- [x] Transizioni non banali (maschera inset sull'hero, apertura circolare sul live, fascia piena)
- [x] Reveal tipografici (righe hero, split per parole, marquee)
- [x] Sezione pinned (about)
- [x] Illuminazione dinamica (intensità delle particelle legata allo scroll)
- [x] Effetti particellari
- [x] Microinterazioni (cursore, pulsanti magnetici, tilt copertine; su touch solo reveal)
- [x] Fluidità misurata desktop e mobile (tabella sopra); fallback senza WebGL; `prefers-reduced-motion` (poster statici)
- [x] Caricamento ottimizzato: loader fino al primo fotogramma, sequenza live scaricata dopo il `load`
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS)
- [x] Screenshot desktop e mobile controllati

## Stato e note

- Stato: pubblicato (Netlify `josephcapriati-3d-concept`, deploy manuale dalla cartella del sito).
- URL: https://josephcapriati-3d-concept.netlify.app
- Autovalutazione: fedele all'originale nei contenuti, più fluido in modo misurabile. Da verificare su hardware reale:
  fluidità al dito su iPhone/Android e costo delle particelle su un laptop integrato.
