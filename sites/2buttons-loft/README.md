# 2Buttons — The Loft

Il sito di 2Buttons raccontato come uno spazio da visitare: un loft-studio di design in 3D, visto dall'alto come un
plastico. Ogni area della stanza è una sezione del sito: la si clicca, la telecamera ci vola dentro e partono le
interazioni di quell'area.

Valgono anche `docs/PROMPT-BASE.md` e `docs/BRIEF.md`, con le deroghe scritte qui sotto.

## Prompt del progetto

Riportato testuale. Il messaggio era accompagnato da un'immagine di riferimento: uno studio isometrico "Two buttons"
in sezione (due persone, scrivania con monitor, scaffali, salotto con poltrone e tappeto rosso, set video con insegna
al neon, cabinato arcade e flipper, bordo della pedana con LED rosso).

> https://pmndrs.github.io/examples/threejs-journey-lv-1-fisheye/
>
> È bellissimo ricreare qualcosa di simile dove la stanza è un loft di uno studio di design, con pareti
>
> Chi inizia a farlo come se fosse un vero e proprio sito dove poi su ogni area si può cliccare e avviene una sorta di navigazione: può essere che la telecamera arriva a quell'area e partono poi le varie interazioni.

**Interpretazione** (il messaggio si interrompe a "con pareti"): pareti come nell'immagine di riferimento (doghe scure,
pannelli rossi, bordo bianco della sezione) più una grande finestra industriale da loft con lo skyline al tramonto.
"Chi inizia" letto come "quindi inizia".

## Dati del progetto

- **Brand**: 2Buttons, agenzia del committente (stesso brand di `sites/2buttons/`, di cui questo è una seconda versione).
- **Settore** (`sector`): `agency`
- **Sito ufficiale**: non ancora
- **Materiali usati** (tutti già presenti in `sites/2buttons/`, copiati qui):
  - `fonts/Gatega-*.woff2` (copyright agnyhasyastudio).
  - `media/work/*.webp` e `*.mp4`: copertine e registrazioni dello scroll dei siti nel Portfolio e negli Experiment.
- **Informazioni verificate**: nome dello studio, i due soci (Massimo, Guglielmo), le quattro categorie
  (Product experiences, Brand experiences, Cultural experiences, Digital activations), i testi delle sezioni e i link dei lavori, tutti
  ripresi dal sito `sites/2buttons/`. Nessun servizio, cliente, indirizzo o contatto inventato.

## Concept

- **Idea portante**: lo studio è il sito. Si entra dall'alto, si vede tutto il loft come un diorama; ogni area è una
  sezione e si visita volandoci dentro.
- **Lente**: come il riferimento pmndrs, il render passa per un effetto fisheye (distorsione a barile, aberrazione
  cromatica, vignetta, grana) che aumenta durante i voli. Pin e clic sugli oggetti usano la stessa distorsione
  invertita, quindi restano agganciati al punto giusto.
- **Navigazione**: scroll, swipe, frecce della tastiera, menu "Areas", pin numerati, clic sulle aree e sui marcatori a
  terra. Lo scroll è a blocchi: un piccolo gesto porta alla tappa successiva. Un salto tra aree non vicine è un volo
  diretto ad arco, non un passaggio da tutte le tappe. Ogni area ha il suo indirizzo (`#mind`, `#make`, …).
- **Tour**: il pulsante "Tour" fa da guida automatica tra le aree; si ferma al primo gesto.
- **Due bottoni**: il rosso e il blu (sul logo 3D a parete, nella barra in alto, nei pulsanti dell'area Strategy)
  cambiano il mood di tutta la stanza: LED della pedana, luce d'ambiente, neon, ologramma.
- **Personaggi**: Massimo alla scrivania e Guglielmo in poltrona sono figure stilizzate in stile designer toy, in
  codice, senza volto: non sono ritratti.
- **Palette e font**: nero `#08080a`, carta `#f3f2ee`, rosso `#ff3b47`, blu `#3461ff`; Gatega.
- **Call to action**: no. Il canale di contatto dello studio non è ancora definito; il finale chiude con il claim e
  due pulsanti per ripartire.

## Storyboard (8 tappe)

| # | Tappa | Area nel loft | Interazioni |
|---|---|---|---|
| 0 | Intro | tutto il loft dall'alto | pin numerati, marcatori a terra, hover sulle aree |
| 1 | The mind (Massimo) | scrivania con due monitor | "Run the code": il monitor scrive il codice vero della stanza (`loft.js`), l'altro anima un'anteprima; clic su monitor e tastiera |
| 2 | What we make | scaffali con i 4 oggetti iridescenti | tab o clic sugli oggetti: l'oggetto si alza e un ologramma di particelle si trasforma nella sua forma (bottiglia, anello, arco, cubo di pixel) |
| 3 | The strategy (Guglielmo) | salotto, tappeto rosso | due pulsanti Strategy / Execution = i due mood; clic sulla lampada per accenderla e spegnerla |
| 4 | The method | tavolo con 4 carte coperte | clic su una carta per girarla (Attract, Engage, Remember, Act); "Turn all the cards" |
| 5 | Portfolio | set video con cornice al neon blu | il maxischermo mostra i 5 siti online con dissolvenza a rumore; frecce, link al sito |
| 6 | Experiments | cabinato arcade | il CRT riproduce la registrazione dello scroll dei concept; i bottoni rosso e blu del cabinato sfogliano |
| 7 | Fine | il loft dall'alto, dall'altro lato | claim, "Back to the loft" / "Start again from the mind" |

## Deroghe alle regole generali

- **Niente video MAGI-2**: la scena è 3D in tempo reale, navigabile in ogni direzione; un video di sfondo scroll-driven
  la renderebbe un percorso unico e toglierebbe il senso della richiesta ("su ogni area si può cliccare"). Il
  materiale video del sito sono le registrazioni reali dello scroll dei concept, che girano nel CRT dell'arcade.
- **Niente scroll lineare a sezioni**: lo scroll esiste (8 schermi di traccia, a blocchi), ma la navigazione principale
  è spaziale.

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] ~~Video di background MAGI-2~~ — deroga, vedi sopra; video reali nel CRT
- [x] Scena Three.js narrativa con camera movement (voli tra le aree, intro dall'alto, parallasse del puntatore)
- [x] Parallax multilivello (stanza, polvere in sospensione, pannelli HTML, pin)
- [x] Morphing (ologramma tra 4 forme, dissolvenza a rumore tra le copertine)
- [x] Transizioni non banali (voli ad arco con lente che si accentua, apertura a sipario dei pannelli)
- [x] Reveal tipografici (pannelli con clip-path a scaglioni)
- [x] Sezione pinned (tutta l'esperienza è una scena fissa guidata dallo scroll)
- [x] Illuminazione dinamica (mood rosso/blu, lampade, neon, ombre)
- [x] Particelle (polvere nei fasci di luce, ologramma)
- [x] Microinterazioni (hover sugli oggetti 3D e sui pin, tastiera, varianti touch)
- [x] Fallback senza WebGL (pagina leggibile con tutti i testi e i link) e reduced motion (stacchi invece dei voli)
- [x] Zero errori in console (`scripts/check-immersive.mjs`, `scripts/shots-p.mjs`)
- [x] Screenshot desktop e mobile controllati

## Verifiche

- `scripts/check-immersive.mjs --site=2buttons-loft --actions=scripts/actions/2buttons-loft.mjs`: tutto verde
  (demo che avanza e si ferma, camera reversibile, 12 azioni del sito tra cui clic 3D su logo, carte, anello,
  cabinato e area, hash `#mind`; nessun errore desktop; reduced motion mobile; fallback senza WebGL).
- `scripts/shots-p.mjs` desktop e mobile: nessun errore; tutte le tappe guardate.
- Su telefono in verticale i pin mostrano solo il numero (sei etichette non stanno nella stanza); i nomi sono nel
  menu "Areas" e nel pannello di ogni area.

## Stato e note

- Stato: wip, pubblicato in anteprima su https://2buttons-loft.netlify.app (progetto Netlify `2buttons-loft`).
- Peso: circa 14 MB, quasi tutto video dei concept (`media/work/*.mp4`), caricati solo all'arrivo nell'area Experiments.
- Interfaccia di test: `window.__exp` (compatibile con gli script immersive) e `window.__loft` (go, jump, selectCat,
  flipCard, setMood, showWork, showLab, runCode, screenOf).
- Idee successive: suoni (lo studio ne usa nel sito principale), canale di contatto quando definito, portfolio
  ampliabile senza toccare il 3D (gli array `WORK` e `LAB` in `main.js`).
