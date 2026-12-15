# Two Buttons — Test drive

> Test tecnico, non un sito completo: valgono `docs/PROMPT-BASE.md` e `docs/BRIEF.md` salvo le deroghe scritte qui sotto.

## Prompt del progetto

Richieste del committente in conversazione, testuali:

> no vabbè ma non è importante le portiere
> magari possiamo far girare le gomme? l'idea è di fare un test con audio montato su una macchina e la macchina corre

> Il suono dell'auto

> ma tu puoi lavorare in blender? abbiamo un mcp? volevo mettere il nostro logo two buttons sulla portiera

> Crea il test

> molto bello, riusciamo aanche a muoverlo in tempo reale nello spazio 3d? possiamo aggiungere qualche effetto? tipo "turbo" con marmitat che scoppietta o altre cose?

> la scritta è solo sul lato opposto ora, mettila da entrambi i lati e metti il TWO sul cofano
>
> falli leggermente più piccoli e centrati in altezza sulle portiere

> inoltre non mi paice che quando tocca il bordo si rimette a posto in quel modo, deve essere più fluido/naturale

> C'è un altro errore: ci sono i fari, ma non sono accesi. Ne avanti e mi indietro.
>
> il two va al contrario

> il logo al centro?

> togli la scritta techniocal test...
>
> aggiungi in alto la possibilità di cambiaer colore alla macchina

> https://www.youtube.com/watch?v=x_L4wQveKBo il suono dovresti prenderlo daqui

> Dimmi dieci cose che possiamo fare per migliorare questo progetto e farlo veramente figo, così da avere una dimostrazione concreta di quello che facciamo: il 3D con interazione e così via.

> Vai con tutte.

## Dati del progetto

- **Brand**: Two Buttons (agenzia del committente, sito principale in `sites/2buttons/`)
- **Settore** (`sector` in `sites.json`): `agency`
- **Sito ufficiale**: https://duebuttons.netlify.app
- **Pubblico / obiettivo**: test interno: un'auto che corre, ruote che girano, suono del motore, logo sulla portiera
- **Materiali forniti**:
  - modello 3D `Mustang.glb` esportato da Blender dal committente (con "Apply Modifiers"), ottimizzato in
    `media/mustang.glb`: studio rimosso, semplificazione 35 %, compressione Draco; 17 MB → 1,35 MB,
    materiali tenuti separati (la deduplicazione dei materiali unirebbe vernice e vetro dei fanali);
  - logo `Two_Buttons_logo_definitivo.pdf`: vettoriale, estratto in tre livelli SVG (`media/layer-text.svg`,
    `layer-red.svg`, `layer-blue.svg`) e nel logo intero chiaro `media/logo-two-buttons.svg`;
  - font Gatega copiato da `sites/2buttons/fonts/`.
- **Informazioni verificate**: colori del logo dal PDF (blu `#2438d9`, rosso `#ff304f`); "Design strategy agency"
  dal concept di `sites/2buttons`. Nessun altro dato del brand.

## Concept

- **Idea portante**: due bottoni. Il primo accende il motore, il secondo (tenuto premuto) è l'acceleratore.
- **Prodotto eroe**: la Mustang con il logo Two Buttons sulle portiere.
- **Processo raccontato dallo scroll**: lo scroll sposta la camera fra quattro inquadrature (fianco, tre quarti
  anteriore, ruota, inseguimento); la guida è indipendente dallo scroll.
- **Simulazione**: cambio automatico a cinque marce (cambio a 6.500 giri), giri dal rapporto velocità/marcia,
  frizione che slitta da fermo, freno motore al rilascio, limitatore. Ruote: angolo = distanza ÷ raggio (0,515 unità).
  Velocità in km/h simulata (1 unità = 0,67 m, auto lunga 4,7 m): non è un dato dell'auto vera.
- **Suono**: V8 sintetizzato con la Web Audio API (`engine-sound.js`), nessun file audio: frequenza di scoppio
  giri ÷ 60 × 4, borbottio, distorsione col carico, filtro che si apre coi giri, rumore di gomme e vento, vuoto
  al cambio marcia, scoppiettio allo scarico quando si molla il gas ad alti giri, avviamento col motorino.
- **Guida in tempo reale**: sterzo (frecce ← →, A/D o pulsanti ‹ ›) con cambio di corsia entro i bordi della
  strada (bordo morbido: avvicinandosi al limite l'auto rallenta lo spostamento laterale e raddrizza il muso,
  senza urti), imbardata del muso, ruote anteriori che sterzano, rollio della carrozzeria; camera che segue l'auto.
  Col mouse si trascina per girare la camera attorno all'auto; dopo due secondi torna all'inquadratura.
- **Turbo e boost**: Shift (o pulsante Boost, tenuto premuto) dà la spinta extra finché c'è carica (barra nel
  pulsante, si ricarica da sola). Fiamma continua blu e rossa dai quattro scarichi, scie rosse, FOV che si allarga,
  vignettatura. Il turbo fischia con la pressione e sfiata (blow-off) quando si molla il gas.
- **Scarico che scoppietta**: al rilascio ad alti giri, al limitatore e a ogni cambiata in pressione, con fiammate
  sincronizzate ai colpi sonori e luce arancione sulla strada (`effects.js`).
- **Fumo**: partenza bruciando le gomme (posteriori che girano più veloci della strada, fumo e stridio) e sbuffi
  dallo scarico a bassa velocità; stridio anche nelle sterzate brusche.
- **Particelle**: scie di velocità accanto all'auto, luci lontane della città nei colori del logo.
- **Morphing / trasformazione**: le due "o" del logo sulla portiera si separano con la spinta.
- **Palette e font**: dal sito 2buttons: inchiostro `#060607`, carta `#f3f2ee`, blu e rosso del logo; Gatega.
- **Call to action**: no (test tecnico).
- **Loghi**: logo intero su entrambe le portiere (1,12 unità di larghezza, centrato in altezza sulla portiera)
  e "Two" sul cofano davanti alla presa d'aria, leggibile guardando l'auto da davanti. Sono decalcomanie
  proiettate sulla vernice; le due "o" si separano con la spinta su tutti e tre.
- **Colore**: sei vernici (nero, rosso, blu, argento, bianco, verde) scelte dagli swatch nella barra in alto; il
  passaggio è graduale. Tolta la nota "Technical test" in fondo alla pagina.
- **Luci**: fari anteriori (quattro per lato) e fanali posteriori accesi anche a macchina ferma, più forti col
  motore e i fanali si intensificano al rilascio del gas; aloni additivi sulle lampade, fascio sulla strada davanti
  e riflesso rosso dietro.
- **Stemmi del costruttore**: nascosti nel codice (`BADGES` in `main.js`).

## Studio, corsa a tempo e fotografia (dieci idee)

Pannello **Studio** in alto a destra:
- finitura (lucida, opaca, metallizzata) e colore dei cerchioni (cromo, nero, oro, rosso);
- ora del giorno (notte, tramonto, giorno) con cielo, nebbia, luci e riflessi coerenti (`world.js`);
- pioggia con asfalto bagnato e rumore di pioggia sintetizzato;
- camere: scroll, inseguimento, cofano, bassa, dall'alto;
- **Corsa a tempo** (2000 m, traffico procedurale in `traffic.js`, penalità di 3 s a ogni urto, miglior tempo in
  `localStorage`, "Copy result");
- **Photo mode** (tasto P): interfaccia nascosta, orbita libera, scatto PNG con logo in filigrana;
- sterzo a inclinazione del telefono (`DeviceOrientation`), pulsante visibile solo sui dispositivi che lo offrono.

Non fatto, e perché:
- **Campione audio V8 reale**: serve un file fornito dal committente o con licenza CC0; l'audio di YouTube non si
  copia nel sito. Resta il motore sintetizzato.
- **Portiere apribili e abitacolo**: la carrozzeria del modello è un'unica mesh saldata, senza interni. Serve lavoro in Blender.
- **Curve**: la strada resta rettilinea.
- **Classifica online**: solo il miglior tempo locale, non c'è un servizio.
- Sterzo a inclinazione, suoni di pioggia e urto e 60 FPS non sono verificati su un dispositivo vero.

## Deroghe alle regole generali (test tecnico)

- **Niente video Higgsfield**: il test riguarda 3D, simulazione e audio. Se diventa un sito, il video va aggiunto.
- **Nessuna sezione pinnata**: le quattro inquadrature sono a scorrimento libero.
- **Non in Lab**: `"lab": false` in `sites.json`, non compare nel portfolio.

## Struttura

| file | contenuto |
|---|---|
| `main.js` | scena, simulazione, comandi, camera, strada (shader), lampioni, scie, logo come decalcomania |
| `engine-sound.js` | motore sintetizzato, turbo, blow-off, stridio gomme |
| `world.js` | ora del giorno, cielo, nebbia, riflessi (env map procedurale), pioggia |
| `traffic.js` | auto del traffico procedurali e collisioni |
| `effects.js` | fiamme dagli scarichi e fumo |
| `vendor/three-addons/` | GLTFLoader, DRACOLoader, DecalGeometry, RoomEnvironment di three r170 (stessa versione di `_shared`) |
| `vendor/draco/` | decoder Draco (WASM) |
| `media/` | modello, livelli del logo, miniatura |

## Checklist (da `docs/PROMPT-BASE.md`, con le deroghe sopra)

- [ ] Video di background (deroga: test tecnico)
- [x] Scena Three.js narrativa con camera movement (quattro inquadrature, FOV e tremolio con la velocità)
- [x] Parallax multilivello (auto e strada, lampioni e scie, luci lontane; camera che segue il puntatore)
- [x] Morphing (le due "o" del logo si separano in accelerazione)
- [ ] Transizioni non banali tra le scene (solo movimenti di camera)
- [x] Reveal tipografici
- [ ] Almeno una sezione pinned (deroga)
- [x] Illuminazione dinamica e profondità (luci dei lampioni che passano sulla carrozzeria, fari, posteriori, nebbia)
- [x] Effetti particellari
- [x] Microinterazioni (cursore, pulsante a pressione con anello dei giri, sterzo, boost con carica, tastiera, orbita col mouse)
- [x] Fluidità mobile verificata solo in screenshot; 60 FPS da verificare su un dispositivo vero
- [x] Caricamento ottimizzato (modello 1,35 MB)
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs --only=2buttons-drive`)
- [x] Screenshot desktop e mobile controllati, anche in guida

## Stato e note

- Stato: pubblicato su Netlify (progetto `twobuttons-test-drive`, `noindex`).
- URL: https://twobuttons-test-drive.netlify.app
- Deploy verificato via API Netlify (stato `ready`, 44 file). Il test `--remote` non è stato eseguito: l'host
  non è raggiungibile dall'ambiente cloud.
- Verifiche: `scripts/test-sites.mjs` PASS; prova di guida automatica (avvio, gas tenuto premuto, quattro
  inquadrature) su desktop 1280×800 e mobile 390×844.
- Guida in tempo reale ed effetti: prova automatica (partenza, sterzo, boost, rilascio, orbita) su desktop e mobile,
  screenshot controllati, zero errori in console.
- Da verificare su un dispositivo vero: il suono (in headless non si ascolta) e la fluidità a 60 FPS.
