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
  - `media/persona-a.png`: ritaglio 300×297 RGBA dalla testa al petto, da cui si campionano le particelle
  - `media/persona-a.webp`: versione grande, usata solo senza WebGL
  - `media/persona-b.png` / `.webp`: seconda persona (selfie), scontornata allo stesso modo, ritaglio 300×297.
  - Persone del team indicate dal committente: **Guglielmo** e **Massimo** (ancora da abbinare a 01 e 02; i nomi non sono ancora nel sito).
  - Per sostituire una foto: scontornare, ritagliare sul bounding box (40 px di margine in alto), sovrascrivere i due file
    e regolare se serve in `main.js` l'oggetto `PERSONAS` (oggi identico per entrambe: stessa inquadratura testa-petto) (`bodyH` = metri di corpo inquadrati, `headV` = altezza del mento
    in frazione del ritaglio, `frame` = altezza del ritratto rispetto allo schermo).
- **Informazioni verificate**: solo il nome. Niente nomi delle persone, servizi, clienti o indirizzi finché non li fornisce il committente.

## Concept

- **Idea portante**: il sito si apre con una scelta. Blu o rosso, e ogni bottone fa entrare una delle due persone.
- **Loader**: contatore reale (immagini + font) sopra una linea che si riempie. A 100 la linea si spezza in due metà,
  che si richiudono e diventano i due bottoni (molla elastica).
- **Bottoni**: base metallica scura, calotta lucida con riflesso, alone e anello pulsante. Hover: attrazione magnetica,
  la polvere di particelle viene risucchiata verso il bottone e prende il suo colore. Click: la calotta si abbassa,
  l'altro bottone si dissolve, il bottone scelto implode e da lì parte un'**onda di gradiente** (shader, bordo
  irregolare e anello luminoso) che riempie lo schermo.
- **Persona di particelle**: circa 42k particelle desktop e 16k mobile, campionate dalla foto (più dense sul volto).
  Escono dal bottone premuto, compongono una figura che **cammina** (scheletro procedurale a 16 giunti, ciclo del passo
  legato alla distanza percorsa: il blu entra da sinistra, il rosso da destra), si ferma, si gira verso la camera e
  fa **morphing** nel ritratto. Le luci della foto diventano bianche, le ombre prendono il colore scelto, i contorni si accendono.
- **Hero**: titolo "Two Buttons", ritratto che respira e ruota col puntatore, particelle che si scansano attorno al cursore.
  Il bottone "Ora premi il rosso/blu" fa esplodere la persona attuale, apre l'onda dell'altro colore e fa entrare l'altra persona.
- **Scroll**: la hero è pinnata, lo scroll scioglie il ritratto in polvere che sale e il titolo svanisce.
- **Palette provvisoria**: nero `#060607`, carta `#f3f2ee`, blu `#3461ff` / `#0a1f6e`, rosso `#ff3b47` / `#5c0a12`
  (variabili in `style.css` e oggetto `THEMES` in `main.js`).
- **Font**: Geist + Geist Mono (Google Fonts).
- **Call to action**: no, per ora. Si decide insieme a "Chi siamo" e al portfolio.

## Deroghe alle regole generali

- **Video**: non è previsto, per ora. Il prompt chiede un'esperienza tutta particellare e il committente fornirà
  in seguito gli strumenti per le altre sezioni. Se servirà un video, lo farà `regista-video`.
- **Footer `concept-note`**: non c'è, perché è il sito vero dell'agenzia e non un concept di un brand terzo.
- `noindex` resta finché il sito è in lavorazione (`status: wip`, `lab: false` in `sites.json`).

## Test

- `?pick=blue` o `?pick=red`: preme da solo il bottone appena compare (per gli screenshot).
- `?nogl`: forza il fallback senza WebGL (foto in scala di grigi su gradiente CSS).
- `prefers-reduced-motion`: niente camminata né onda lunga, il ritratto compare già composto.

## Checklist

- [ ] Video scroll-driven: rimandato (vedi deroghe)
- [x] Scena Three.js narrativa (persona di particelle che cammina) con camera che segue il puntatore
- [x] Parallax multilivello: polvere su 3 piani di profondità + ritratto + testo
- [x] Morphing: dalla figura che cammina al ritratto, e dal ritratto alla polvere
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
