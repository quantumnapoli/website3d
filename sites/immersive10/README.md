# Immersive 10 — vetrina della collezione "Immersive Web Experiences"

Pagina che presenta i 10 siti della collezione `immersive-10` (brand immaginari) e porta a ciascuno.
Pubblicata il 30/11/2026: https://immersive-10-concepts.netlify.app (`showcase` in `sites.json`).

## Concept

**"Lo scroll è la macchina da presa."** La collezione diventa un unico oggetto: una corona di dieci schermi curvi,
uno per brand. In apertura la si vede da fuori, mentre gira; scorrendo, la camera fa un movimento a gru sopra il bordo e
scende al centro del cerchio. Da lì ogni scroll fa ruotare la corona sul mondo successivo: la pagina prende sfondo,
testo, accento, nebbia, luci e particelle dalla palette del brand, e sullo schermo attivo parte il suo master video.
Diversa dal Food Experience Lab (tunnel di card verso la camera, Instrument Serif + Inter Tight): qui non c'è un corridoio,
ma uno spazio circolare in cui si sta dentro.

## Identità

- Nome: **Immersive 10**. Segno: lo "spettro", dieci barre negli accenti dei dieci brand (logo, favicon, loader, "10" del
  titolo, barra di avanzamento del metodo, finale).
- Palette: inchiostro caldo `#0E0D0C`, carta `#EDE8DF`, grigi `#A49D92` / `#5B554C`; nella sezione Mondi i colori sono
  quelli di ogni brand (`colors` di `sites.json`).
- Font: **Bricolage Grotesque** (asse wdth 75 per il display, pesi 300/800 per il contrasto) + **Fragment Mono** per le
  etichette. Nessuno dei due è usato dai 10 siti né dal portfolio.

## Struttura della pagina

| # | sezione (`id`) | cosa succede | tecnica |
|---|---|---|---|
| 0 | loader | ogni barra dello spettro si riempie quando arriva la texture di quel brand (progress reale) | `TextureLoader`, GSAP |
| 1 | `apertura` | la corona dei 10 schermi arriva da fuori e si monta (tendina dal basso con filo di luce nell'accento), "Immersive" split per lettere, "10" nello spettro; tilt col puntatore; titolo e testi in parallasse su piani diversi | Three.js `ShaderMaterial` su schermi curvi, timeline GSAP |
| 2 | `manifesto` (pinned) | parole che si accendono con lo scroll; dietro, la camera fa la gru dentro il cerchio | split per parole + scrub, `CatmullRomCurve3` per posizione e mira |
| 3 | `mondi` (pinned, 10 × ~85 vh) | la corona ruota mondo per mondo (pausa su ogni mondo, poi rotazione); cambio di palette pieno, cornice e luci nell'accento, separazione RGB proporzionale alla velocità di rotazione; il preview del brand parte sullo schermo attivo; nome in kinetic type, CTA "Entra in …" e rail cliccabile | ScrollTrigger pin, `VideoTexture`, variabili CSS tweenate |
| 4 | `indice` | griglia accessibile dei 10 siti: numero, settore, concept di una riga, link diretto; anteprima video al passaggio del mouse, tilt 3D, parallasse | un solo `<video>` condiviso |
| 5 | `metodo` (pinned) | il master video di VERTEX (all-intra, 3:4) comandato dallo scroll avanti e indietro, con timecode e direzione; sei passaggi del metodo | seek al massimo uno per frame, mai durante `seeking` |
| 6 | `finale` | "Scegli un mondo. Poi scorri.", 10 link con anteprima che segue il cursore, "Un mondo a caso" (link reale), `<dialog>` concept; lo spettro sale con lo scroll | — |

Footer: "Concept dimostrativi. Tutti i brand sono immaginari: nomi, prodotti e dati sono di fantasia." Nessun form,
nessun dato raccolto, nessun indirizzo email; il dialog rimanda a "chi ti ha mostrato questa demo".
Tutti i link ai siti hanno `target="_blank" rel="noopener"` e puntano agli URL Netlify di `sites.json`.

Il contenuto (10 mondi, card, link) è scritto in HTML statico, generato una volta da `sites.json`: se cambiano nomi,
concept o URL va aggiornato `index.html` a mano.

## Modalità

- **Completa** (`html.is-gl`): WebGL disponibile e nessuna preferenza di movimento ridotto. Decisa da uno script inline
  nell'`<head>` prima del primo paint.
- **Statica** (`html.is-static`, anche senza JS): `prefers-reduced-motion` oppure niente WebGL. Nessun pin, nessuno
  smooth scroll, canvas nascosto; ogni mondo è un blocco con immagine (lazy), colori del brand, testo e link; il video
  del metodo ha i controlli nativi e non parte da solo. Verificata con `reducedMotion: 'reduce'` e con `getContext`
  disattivato: zero errori, layout leggibile.
- **Mobile** (≤ 760 px): schermi verticali 4:5 con le copertine `thumb` invece dei fotogrammi 16:9, campo visivo calcolato
  sull'aspetto, camera più alta, rail orizzontale, card a righe, metodo con monitor sopra e un passaggio alla volta,
  meno particelle. Niente cursore custom, tilt, magneti e anteprime al passaggio (solo puntatore fine).

## Media (`media/`, 18 MB totali, pagina iniziale ~1 MB)

Copiati dai siti, nessuna nuova generazione:
- `<slug>-frame.webp`: `key-end` ridotto a 1280 px (30-110 KB), texture desktop.
- `<slug>-thumb.webp`: `thumb.jpg` 720×900 (40-105 KB), texture mobile, card e anteprima del finale.
- `<slug>.mp4`: `preview.mp4` del sito (720 px, 0,8-1,6 MB), caricato solo quando il cerchio si ferma su quel mondo o al
  passaggio sulla card; mai due insieme.
- `method-scrub.mp4` (+ poster): `hero-mobile.mp4` di VERTEX, già all-intra (3,6 MB), `preload="none"` finché la sezione
  non è a due viewport di distanza. `method-key-start/end.webp`: i due keyframe GPT Image 2.6 Flare di VERTEX.
- `og.jpg` 1200×630: screenshot dell'apertura di questa pagina.

## Fluidità (`docs/BRIEF.md` §12.1)

- Canvas e overlay spenti (`stage.setActive(false)` + `visibility:hidden`) da `indice` in poi; video dei mondi in pausa.
- Un solo video decodificato alla volta; seek del metodo una volta per frame e mai durante `video.seeking`.
- Nessun `backdrop-filter`; `mix-blend-mode` solo sul pallino del cursore; animazioni scrubbate solo su
  `transform`/`opacity`; fondo della nav pieno sulle sezioni chiare/scure.
- Shader: campiona l'immagine solo se il video non la copre, la separazione RGB solo mentre la corona ruota;
  anisotropia 1; densità di pixel max 1,25 e **risoluzione adattiva** (scende fino a 0,75 se la media dei frame supera
  ~24 ms, risale quando c'è margine).

## Test eseguiti (30/11/2026, in locale)

- `NODE_PATH=$(npm root -g) node scripts/test-sites.mjs --only=immersive10` → **PASS** desktop + mobile (HTTP 200, WebGL,
  GSAP/ScrollTrigger, nessun errore JS, nessun 404, nessuna immagine rotta).
- `scripts/shots.mjs` desktop + mobile su `http-server -s` (Range) e contact sheet: guardati tutti i 36 fotogrammi.
  Corretti dopo la prima tornata: manifesto poco leggibile sopra gli schermi (velo più scuro + ombra), nav sovrapposta
  ai contenuti nelle sezioni piene (fondo pieno), URL delle card che andavano a capo, corona piccola su mobile,
  avviso WebGL `texImage2D: no video` (la texture video si aggancia solo al primo `playing`).
- Prova di interazione (Playwright): rail → mondo 07 ABYSS con `--bg` del brand; hover su card → parte `noir27.mp4`;
  dialog si apre e si chiude; 31 link `_blank`, tutti con `rel="noopener"` e verso `*.netlify.app`.
- Statica: reduced motion e senza WebGL, desktop e mobile, nessun errore.
- `scripts/perf.mjs` (copia nello scratchpad che include `showcase`, perché lo script legge solo `sites`), GPU software,
  desktop 1440×900: prima 23,4 fps / 849 long task → dopo le ottimizzazioni **35,3 fps, p95 50 ms, 63 long task**
  (riferimento: `vertex` 37,4 fps / 375 long task). Mobile: 47,1 fps, p95 33 ms, 1 long task.

## Problemi noti / da verificare

- 60 fps **non verificati su hardware reale**: in questo ambiente il WebGL gira su SwiftShader (il collo di bottiglia è
  il riempimento dei pixel degli schermi, non lo shader). Da misurare su un laptop e un telefono veri.
- Su GPU lente la risoluzione adattiva può scendere a 0,75×: immagini un po' più morbide durante la sezione Mondi.
- Il cambio da immagine ferma a video sullo schermo attivo è una dissolvenza di interfaccia (il preview parte dal primo
  fotogramma del master, la texture ferma è il fotogramma finale): voluta, non è dentro i video.
- I 10 siti risultano ancora `status: "dev"` in `sites.json`: i link non sono stati verificati online, vanno provati dopo il deploy.
- `og:image` usa l'URL assoluto di produzione: funziona solo dopo il deploy.

## Fuori collezione

- 01/12/2026: aggiunto GRAVITY Zero-G Showroom (`sites/gravity3d/`, https://gravity-zero-g-showroom.netlify.app) come scheda in evidenza "Fuori collezione" in fondo all'indice e come voce "+1" nella lista finale. Immagini `media/gravity3d-frame.webp` e `media/gravity3d-thumb.webp` ricavate da `og.jpg` e `thumb.jpg` del sito. Vetrina ripubblicata.
