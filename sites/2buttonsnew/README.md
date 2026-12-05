# 2Buttons PLAY — il sito che va a tempo

> Alternativa completa al sito `sites/2buttons/` (stesso brand, stessi testi, direzione opposta).
> Valgono `docs/PROMPT-BASE.md` e `docs/BRIEF.md`, con le deroghe indicate sotto.

## Prompt del progetto

Allora, se dovessi stravolgere completamente questo sito, prendi pure le informazioni e crea un nuovo sito chiamandolo 2buttonsnew.netlify.com. Stravolgi qualsiasi cosa: fallo flat, utilizza elementi particellari ma anche 3D. Aggiungi animazioni che si sincronizzano con l'audio e uno scrolling che crei delle cose con animazioni in automatico. Fagli un'alternativa wow.

## Dati del progetto

- **Brand**: 2Buttons (agenzia del committente; partner **Massimo** e **Guglielmo**)
- **Settore** (`sector`): `agency`
- **Sito ufficiale**: non ancora. Questo è la versione alternativa di `duebuttons.netlify.app`
- **Pubblicato su**: https://2buttonsnew.netlify.app (i siti Netlify stanno su `.netlify.app`, non `.netlify.com`)
- **Materiali**: presi da `sites/2buttons/`, senza modificarlo
  - testi: `sites/2buttons/BRIEF-HOMEPAGE.md` (otto sezioni, titoli, copy e CTA obbligatori), riportati alla lettera
  - foto: `media/persona-a.png` / `persona-b.png` (campionate per i ritratti a mezzatinta), `.webp` per i fallback
  - portfolio: `media/work/*.webp`, i dieci siti di questa repo
- **Informazioni verificate**: solo quelle del brief. Nessun cliente, premio, indirizzo o risultato inventato.

## Concept

- **Idea portante**: il sito è uno strumento musicale. Un sequencer a 16 passi (112 BPM, tutto sintetizzato in
  `audio.js`) fa da orologio: ogni colpo che si sente muove qualcosa nello stesso fotogramma. Lo scroll non scorre soltanto:
  **costruisce** (colori, oggetti, ritratti, note).
- **Stile flat**: carta, inchiostro, blu, rosso e giallo a campiture piene. Nessuna sfumatura, nessuna ombra sfumata,
  nessun bagliore. Il 3D è a tinte piatte in tre toni (shader senza luci), le ombre sono blocchi netti spostati.
- **Ingresso**: lo schermo è diviso in due bottoni giganti. Blu = "Entra con la musica", rosso = "Entra in silenzio"
  (serve comunque un gesto per far partire l'audio nel browser). Le due metà si aprono come porte.
- **3D** (`BUILDS` in `main.js`): un solo gruppo di pezzi (cilindri, scatole, coni, sfere, anello, ottaedro, prisma) che si
  rimonta a ogni sezione, un pezzo per sedicesimo, con una nota per pezzo: i due bottoni della hero → bottiglia (Product)
  → gemma con anello (Brand) → tempio (Cultural) → raggiera (Digital activations) → i due bottoni sulla piastra (metodo)
  → il primo pulsante gigante (chiusura). La scena è ancorata ai riquadri `.stage` della pagina, quindi scorre col testo.
- **Particelle**: una nuvola di punti piatti (9600 su desktop, 5200 su mobile) che cambia forma: griglia di fondo →
  **ritratti a mezzatinta** di Massimo (blu) e Guglielmo (rosso) su "Bisogna essere indimenticabili." → globo di punti che
  ruota dietro agli oggetti dei territori → anelli attorno al pulsante finale.
- **Sincronizzazione con l'audio**:
  - a ogni battito i due bottoni si premono a turno e dalla loro posizione parte un'onda che ingrandisce e colora i punti;
  - il charleston fa saltare la pallina e lampeggiare i punti dei ritratti; i pezzi pulsano e la raggiera si apre sul tempo;
  - parole e blocchi entrano "a timbro" sul sedicesimo successivo, con ritardi multipli di un sedicesimo;
  - la barra in alto mostra il passo che sta suonando; i due pallini del logo battono a turno;
  - "Attract / Engage / Remember / Act" è una battuta di quattro tempi: la casella accesa è il tempo che suona;
    le azioni e i quattro verbi del manifesto si accendono una per battito;
  - ogni zona aggiunge o toglie tracce (cassa, charleston, rullante, basso, accordi, tema): la musica cresce con lo scroll.
- **Scroll che crea**:
  - ogni 240 px scrollati nasce una piccola forma 3D sul tempo e suona una nota della scala;
  - il colore della pagina cambia a campiture, con un cerchio che parte dal bordo da cui arriva la sezione;
  - gli oggetti 3D si montano da soli quando il loro riquadro arriva a centro schermo;
  - le card del portfolio si posano una a una mentre il binario scorre;
  - pulsante **Auto**: la pagina scorre da sola, un viewport ogni due battute (si ferma appena si tocca lo scroll).
- **Metodo**: i due bottoni 3D si premono davvero. "01 Strategy" accende ritmo e basso, "02 Execution" accordi e tema:
  da soli sottolineano la loro metà della frase di sintesi, insieme la frase intera e la musica completa.
- **Palette e font**: bianco `#ffffff`, inchiostro `#121217`, blu `#2443e8`, rosso `#ff3b47`, giallo `#ffc93c`.
  Archivo (variabile in larghezza, dal condensato all'esteso) e DM Mono.
- **Call to action**: sì, quelle del brief. "Scopri cosa possiamo fare" → manifesto; "Esplora le esperienze" → raccolta
  dei siti; "Iniziamo dalla tua idea." → `#contatti`.

## Sezioni (ordine e testi del brief)

| # | Sezione | Fondo | Scena |
|---|---|---|---|
| 01 | Hero, `h1` "Crea qualcosa di cui parleranno." | carta | i due bottoni 3D che si premono a tempo, griglia di punti con le onde |
| 02 | Manifesto (bloccato, 4 quadri) | blu → rosso → inchiostro → carta | le tre frasi a tutto schermo; sulla terza i ritratti a mezzatinta; poi il testo e i quattro verbi |
| 03 | Non guardare. Entra. (bloccato, orizzontale) | carta | dieci card a campitura piena + "Esplora le esperienze" |
| 04 | Ogni storia merita il suo mondo. | blu | quattro oggetti che si montano davanti al globo di punti |
| 05 | Due pulsanti. Una direzione. | giallo | i due bottoni premibili che accendono la musica |
| 06 | L'effetto wow è solo l'inizio. | carta | percorso-battuta, azioni, fondamenta in sette voci |
| 07 | Le grandi idee meritano grandi collaborazioni. | carta | due porte, For brands e For agencies |
| 08 | Pronto a premere il primo pulsante? | inchiostro | pulsante gigante: premuto, esplode in forme e suona l'accordo finale |

Footer: "Built to be talked about.", 2Buttons, Massimo & Guglielmo, torna su.

## Effetti dal catalogo `docs/gsap/`

Riscritti in `main.js` / `style.css`, nessun file linkato: 011 horizontal_scroll (portfolio), 009 sentence_reveal
(quadri del manifesto), 004 word_reveal (titoli a parole, qui a scatti sul tempo). Il resto (montaggio dei pezzi,
onde, campiture) è legato all'orologio audio e non ha un equivalente nel catalogo.

## Deroghe alle regole generali

- **Video**: non c'è. Il prompt chiede flat, particelle e 3D; un video fotorealistico romperebbe lo stile.
- **Illuminazione dinamica**: sostituita da tinte piatte a tre toni, per scelta di stile.
- **Footer `concept-note`**: non c'è, è il sito dell'agenzia.
- `noindex` finché è in lavorazione (`status: wip`, `lab: false`).

## Accessibilità e percorsi alternativi

- Nessun contenuto dipende da un'animazione, da un gesto o dall'audio: tutti i testi sono in pagina.
- La musica parte solo se la si sceglie all'ingresso; "Suono on/off" è sempre nella barra.
- `prefers-reduced-motion` (o `?rm`): niente scene bloccate, niente battito, niente forme dallo scroll; i quadri del
  manifesto diventano fasce colorate in colonna, il portfolio una griglia, i ritratti restano le foto.
- Senza WebGL (o `?nogl`): la pagina resta completa; nei riquadri delle scene compaiono dischi piatti blu e rossi.
- Link "Salta al contenuto", un solo `h1`, focus visibile, bersagli da almeno 44 px.

## Test

- `?pick=play` / `?pick=mute`: entra da solo (senza gesto l'audio resta fermo e l'orologio va col tempo del browser).
- `?rm`, `?nogl`, `?debug` (espone `window.__A`, il motore audio).
- `node scripts/test-sites.mjs --only=2buttonsnew`
- Verificato con Playwright su 1440×900 e 390×844: scorrimento completo, ingresso con click, audio che avanza
  (7,5 sedicesimi al secondo), pulsanti del metodo, pulsante finale, auto scroll, movimento ridotto, senza WebGL.
  **I suoni non si possono ascoltare dal container**: il missaggio va giudicato a orecchio.

## Da definire col committente

- Canale di contatto reale per "Iniziamo dalla tua idea." e per le due porte (oggi `#contatti`, classe `js-contact`).
- "2Buttons" o "Two Buttons" nel logo.
- I ritratti sono associati a un colore (Massimo blu, Guglielmo rosso) solo come scelta grafica, non come ruolo.

## Checklist (da `docs/PROMPT-BASE.md`)

- [ ] Video scroll-driven: no (deroga)
- [x] Scena Three.js narrativa: sette costruzioni che si rimontano con lo scroll
- [x] Parallax multilivello: sfondo a campiture, punti, pezzi 3D, testo
- [x] Morphing: griglia → ritratti → globo → anelli; pezzi che cambiano costruzione
- [x] Transizioni non banali: campiture circolari, porte dell'ingresso
- [x] Reveal tipografici: parole a timbro sul tempo
- [x] Sezioni pinned: manifesto e portfolio
- [ ] Illuminazione dinamica: no (deroga, stile flat)
- [x] Effetti particellari
- [x] Microinterazioni: hover, pressione dei bottoni, parallasse del puntatore sui pezzi
- [x] Desktop e mobile verificati, fallback senza WebGL
