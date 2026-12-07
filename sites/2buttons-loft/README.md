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

## Seconda richiesta (testuale)

> Perfetto, ma siamo ancora a livelli molto basic: rispetto a quello che ti ho dato io non hai rispettato proprio il clay 3D. Fallo come ti ho mandato io, aumenta il numero di triangoli, utilizza tutte le tecnologie possibili, devi migliorare tantissimo. Devi migliorare i dettagli sul videogioco. Mi piace che hai messo gli esperimenti all'interno, ma se clicco nel videogioco deve entrare dentro e deve partire poi l'esperimento. Migliora ancora, migliora tantissimo.

Da qui la versione 2 (clay):

- **Resa clay come il riferimento**: fondo chiaro lilla, plastico ad alta chiave, bordi della sezione bianchi e spessi,
  pavimento scuro lucido che riflette, ombre morbide e occlusione ambientale, oggetti tutti arrotondati.
- **Tecnologie**: occlusione ambientale GTAO a risoluzione ridotta con denoise; ombre VSM 4096 morbide; riflesso del
  pavimento con camera specchiata, piano di taglio obliquo e mipmap per la sfocatura; bloom solo sull'HDR sopra soglia
  (neon, LED, lampadine); RectAreaLight della finestra, spot sul logo, luci puntiformi; ambiente PMREM; MSAA su render
  target half-float; tone mapping Neutral; lente finale (barilotto, aberrazione, vignetta, grana, curvatura CRT).
- **Geometria**: kit clay in codice (`clay.js`): box arrotondati, torniti, estrusioni con smusso, tubi; logo e insegna
  in `TextGeometry` estrusa e neon come tubi lungo i contorni dei glifi; foglie in `InstancedMesh`; le parti statiche
  vengono unite per materiale (`bake`) per tenere bassi i draw call con molti più triangoli.
- **Arcade molto più dettagliato** (`models/arcade.js`): fianchi sagomati con T-molding, marquee retroilluminato,
  griglia altoparlanti, pannello comandi inclinato con joystick e pulsanti concavi, CRT curvo con vetro, gettoniera
  illuminata; accanto un flipper completo (campo di gioco, bumper, alette, lanciapalla, alzata luminosa).
- **Entrare nel videogioco**: clic sullo schermo del cabinato (o "Press start", o Invio nell'area) → la camera vola
  davanti al CRT e ci entra, lo schermo si curva e lampeggia, e parte l'esperimento vero a tutto schermo (il sito del
  concept in un iframe, con la registrazione dello scroll mentre carica). Prev/Next cambiano gioco, "Open ↗" lo apre
  in una scheda, Esc o "Exit" riportano la camera fuori dallo schermo.
- **The method diventa il biliardo** del riferimento: quattro palle numerate = Attract, Engage, Remember, Act. Clic su
  una palla (o sul passo nel pannello): la stecca si allinea, colpisce la bianca e la palla va in buca. "Play all four"
  e "Rack them again".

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
- **Palette e font**: fondo `#dcdbe4`, inchiostro `#131317`, carta `#f3f2ee`, rosso `#ff3b47`, blu `#3461ff`; Gatega.
- **Call to action**: no. Il canale di contatto dello studio non è ancora definito; il finale chiude con il claim e
  due pulsanti per ripartire.

## Storyboard (8 tappe)

| # | Tappa | Area nel loft | Interazioni |
|---|---|---|---|
| 0 | Intro | tutto il loft dall'alto | pin numerati, marcatori a terra, hover sulle aree |
| 1 | The mind (Massimo) | scrivania con due monitor | "Run the code": il monitor scrive il codice vero della stanza (`loft.js`), l'altro anima un'anteprima; clic su monitor e tastiera |
| 2 | What we make | scaffali con i 4 oggetti iridescenti | tab o clic sugli oggetti: l'oggetto si alza e un ologramma di particelle si trasforma nella sua forma (bottiglia, anello, arco, cubo di pixel) |
| 3 | The strategy (Guglielmo) | salotto, tappeto rosso | due pulsanti Strategy / Execution = i due mood; clic sulla lampada per accenderla e spegnerla |
| 4 | The method | biliardo con 4 palle numerate | clic su una palla o su un passo: tiro in buca (Attract, Engage, Remember, Act); "Play all four", "Rack them again" |
| 5 | Portfolio | set video con cornice al neon blu | il maxischermo mostra i 5 siti online con dissolvenza a rumore; frecce, link al sito |
| 6 | Experiments | cabinato arcade e flipper | il CRT riproduce la registrazione dei concept; bottoni rosso e blu e joystick sfogliano; clic sullo schermo: la camera entra e parte l'esperimento a tutto schermo; il flipper gioca |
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

- `scripts/check-immersive.mjs --site=2buttons-loft --actions=scripts/actions/2buttons-loft.mjs`: 24 controlli verdi
  (demo, camera reversibile, pin, bottone blu del logo, tiro in buca con clic 3D sulla palla, "Play all four",
  "Rack them again", portfolio, bottone blu del cabinato, flipper, clic sullo schermo dell'arcade → tuffo e
  esperimento a tutto schermo, fuoco nella barra del gioco, Next dentro il gioco, Esc che riporta la camera fuori,
  menu, ologramma, Esc, clic su un'area, hash `#mind`; nessun errore desktop; reduced motion mobile; fallback).
- `scripts/test-sites.mjs --only=2buttons-loft`: PASS. `scripts/shots-p.mjs` desktop e mobile: nessun errore.
- Fotogrammi intermedi del tuffo nello schermo controllati uno per uno (avvicinamento, CRT a tutto schermo, pixel).
- Nei browser senza GPU (rendering software, come i test headless) il sito parte in qualità bassa; `?q=high` forza la
  qualità piena (usato per la miniatura). Su GPU vere la qualità adattiva spegne per gradi AO, riflesso, bloom, MSAA
  e aggiornamento delle ombre solo se i frame restano lenti.
- GTAOPass (copia locale in `vendor/addons/`) è modificato: esclude sfondo, bagliori e vetri dal G-buffer.

## Stato e note

- Stato: wip, pubblicato in anteprima su https://2buttons-loft.netlify.app (progetto Netlify `2buttons-loft`).
- Peso: circa 14 MB, quasi tutto video dei concept (`media/work/*.mp4`), caricati solo all'arrivo nell'area Experiments.
- Interfaccia di test: `window.__exp` (compatibile con gli script immersive) e `window.__loft` (go, jump, selectCat,
  pot, playAll, rerack, openPlay, closePlay, pinballPlay, setMood, showWork, showLab, runCode, screenOf).
- Gli esperimenti si aprono in iframe: se un sito ne vietasse l'incorniciamento, resta "Open ↗" e la registrazione.
- Idee successive: suoni (lo studio ne usa nel sito principale), canale di contatto quando definito, portfolio
  ampliabile senza toccare il 3D (gli array `WORK` e `LAB` in `main.js`).
