# Two Buttons — Due bottoni, due persone

> Valgono anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative), con le deroghe indicate sotto.

## Prompt del progetto

Crea un sito per la nostra agenzia, che si chiamerà Two Buttons. L'idea è quella di avere due persone: una è quella di questa foto, l'altra per il momento la puoi fare uguale, poi ti mando la foto e la modifichi. Sarà tutto fatto in maniera particellare, con effetti molto fighi e uno stile molto pulito.

Si parte dal nero, scegliendo una palette colori che modificheremo in seguito. Il loading dovrà basarsi sull'idea di questi due bottoni. Questi due bottoni faranno partire il sito in una maniera o nell'altra: magari li possiamo fare blu e rosso, con effetti super fighi, che ti daranno la possibilità di aprire il sito con un gradiente blu o con un gradiente rosso.

L'idea è iniziare a realizzare così la intro. Poi ti darò io gli strumenti; trattandosi di un'agenzia, l'idea è poi mettere il "Chi siamo", il portfolio e un po' di effetti. Facciamo bene il loading e la Hero page, la intro con l'effetto particellare di queste due persone che entrano camminando, l'una o l'altra in base a dove è stato cliccato.

## Dati del progetto

- **Brand**: Two Buttons (agenzia del committente: è il suo sito, non un concept di un brand terzo)
- **Settore** (`sector`): `agency`
- **Sito ufficiale**: non ancora
- **Materiali forniti**: una foto della persona 01. Scontornata in locale (rembg, modello `birefnet-portrait`).
  - `media/persona-a.png` / `persona-b.png`: ritagli 440×436 RGBA dalla testa al petto, da cui si campionano le particelle
  - `media/persona-a.webp`: versione grande, usata solo senza WebGL
  - `media/persona-b.png` / `.webp`: seconda persona (selfie), scontornata allo stesso modo, ritaglio 300×297.
  - Persone del team indicate dal committente: **Guglielmo** e **Massimo** (ancora da abbinare a 01 e 02; i nomi non sono ancora nel sito).
  - Per sostituire una foto: scontornare, ritagliare sul bounding box (40 px di margine in alto), sovrascrivere i due file
    (stessa inquadratura testa-petto, mento al 60% dell'altezza: costante `HEAD_V` in `main.js`).
- **Informazioni verificate**: solo il nome. Niente nomi delle persone, servizi, clienti o indirizzi finché non li fornisce il committente.

## Concept

- **Idea portante**: due bottoni che aprono **la stessa pagina in due modi diversi**. La hero mostra sempre
  le due persone insieme, affiancate; cambia il colore e il modo in cui le particelle arrivano.
  (Revisione del committente: niente persona che cammina, niente "un bottone = una persona".)
- **Loader**: contatore reale (immagini + font) sopra una linea che si riempie; a 100 la linea si spezza
  e le due metà diventano i due bottoni (molla elastica).
- **Bottoni di particelle** (revisione del committente: i bottoni CSS non andavano): due sfere vive di particelle
  (guscio, nucleo luminoso, alone), circa 6.500 punti ciascuna su desktop e 3.200 su mobile. Nascono dalle due metà della linea del
  caricamento, ruotano e respirano. Con l'hover si gonfiano, vorticano più veloci e alcune particelle si staccano in orbita;
  la polvere di sfondo viene risucchiata e prende il loro colore, e il cursore sparisce per lasciare reagire la sfera.
  Alla pressione la sfera si comprime; al click esplode, l'altra si disperde e dal punto premuto parte l'onda di gradiente.
  Il `<button>` resta nel DOM come area cliccabile accessibile (etichetta, tastiera, focus). Senza WebGL tornano i bottoni CSS.
- **Suoni**: in attesa del sito di riferimento del committente.
- **Blu = onda**: le particelle arrivano da sinistra come una corrente che ondeggia e si posano da sinistra a destra.
- **Rosso = esplosione**: le particelle esplodono dal bottone, riempiono lo schermo e implodono nei due volti.
- **Ritratti**: stessa inquadratura testa-petto per entrambi, circa 56k particelle a persona su desktop
  e 22k su mobile, più dense sul volto e dove c'è dettaglio (occhi, occhiali, barba). Le luci sono bianche,
  le ombre nel colore scelto, il contorno è acceso e il bordo basso è sfumato. Ruotano un po' col puntatore
  e le particelle si scansano attorno al cursore.
- **Hero**: titolo "Two Buttons" in basso a sinistra; testo e bottone "Riapri col rosso/blu" in basso a destra.
  Il bottone fa esplodere i ritratti e li fa rientrare nell'altro modo.
- **Scroll**: hero pinnata, i ritratti si sciolgono in polvere che sale e il titolo svanisce.
- **Palette provvisoria**: nero `#060607`, carta `#f3f2ee`, blu `#3461ff` / `#0a1f6e`, rosso `#ff3b47` / `#5c0a12`
  (variabili in `style.css` e oggetto `THEMES` in `main.js`).
- **Font**: Geist + Geist Mono (Google Fonts).
- **Call to action**: no, per ora.

## Deroghe alle regole generali

- **Video**: non è previsto, per ora. Il prompt chiede un'esperienza tutta particellare e il committente fornirà
  in seguito gli strumenti per le altre sezioni. Se servirà un video, lo farà `regista-video`.
- **Footer `concept-note`**: non c'è, perché è il sito vero dell'agenzia e non un concept di un brand terzo.
- `noindex` resta finché il sito è in lavorazione (`status: wip`, `lab: false` in `sites.json`).

## Test

- `?pick=blue` o `?pick=red`: preme da solo il bottone appena compare (per gli screenshot).
- `prefers-reduced-motion`: niente onda né esplosione, i ritratti compaiono già composti.
- `?nogl`: forza il fallback senza WebGL (foto in scala di grigi su gradiente CSS).

## Checklist

- [ ] Video scroll-driven: rimandato (vedi deroghe)
- [x] Scena Three.js narrativa (le due persone di particelle) con camera che segue il puntatore
- [x] Parallax multilivello: polvere su 3 piani di profondità + ritratto + testo
- [x] Morphing: dal caos (onda o esplosione) ai ritratti, e dai ritratti alla polvere
- [x] Transizioni non banali: onda di gradiente dal bottone, esplosione al cambio persona
- [x] Reveal tipografici: titolo lettera per lettera
- [x] Sezione pinnata con timeline in scrub
- [x] Illuminazione dinamica: gradiente che segue il tema, contorni accesi
- [x] Effetti particellari
- [x] Microinterazioni: cursore, bottoni magnetici, polvere attratta, particelle che si scansano dal puntatore
- [x] Desktop e mobile verificati (screenshot di tutta la sequenza, zero errori in console, zero 404)
- [ ] 60 FPS da misurare su GPU reale (nel container il rendering è software)

## Stato e note

- URL: https://twobuttons-agenzia.netlify.app (Netlify `twobuttons-agenzia`)
- Stato: intro, loader e hero pronti, con le due persone. "Chi siamo" e "Portfolio" sono segnaposto.
- Prossimi passi: abbinare i nomi a blu/rosso, testi reali, palette definitiva, sezioni Chi siamo e Portfolio.
