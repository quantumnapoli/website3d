# 2Buttons — immersive digital experience studio (ex "Volume")

> **Rebrand 17/12/2026.** Su richiesta del committente ("fallo diventare 2buttons, con logo, testi e altro") il sito
> nato come *Volume* ora è **2Buttons**: logo a due pallini (blu `#3461FF`, rosso `#FF3B47`), font Gatega (lo stesso di
> `sites/2buttons/`), testi presi dal brief ufficiale 2Buttons (vedi `sites/2buttons/README.md`). Nuove sezioni:
> `#valore` (Attract / Engage / Remember / Act) e `#collaborazioni` (For brands / For agencies), in
> `css/duebottoni.css` e `js/duebottoni.js`. Il prompt originale qui sotto resta testuale; il nome "Volume" che vi
> compare è storico. Il sito Netlify è stato rinominato: ora è `2buttons-studio.netlify.app` (prima `volume-studio-3d`).
> **Modelli Higgsfield per questo sito (richieste del committente, 18/12/2026)**: prima Muse (`muse_image_2_0`,
> `muse_video_2_0`), poi per il vetro **Happy Wan** (`happy_wan`, con `start_image`), mantenendo i personaggi.
> **Il vetro (18/12/2026, Happy Wan, seconda versione)**: la foto della hero cresce e si ferma in una **finestra
> arrotondata all'80%** sul fondo scuro del sito (`cornice()` in `js/apertura.js`). Lì la sostituisce il video del vetro
> **nella stessa finestra del sito** (stesse misure, stesso ritaglio: il cambio non si vede). Nei video il vetro è tutto
> il fotogramma, nessuna finestra disegnata. Nella strada di notte **Guglielmo** (barba, capelli raccolti, gilet blu)
> dà un pugno al vetro, che si crepa; **quando il vetro si spacca la finestra si apre di colpo a tutto schermo** (0,32 s)
> e i due, con **Massimo** (occhiali tartarugati, blazer nero), saltano verso di noi fino al primo piano, con luce e fumo
> alle spalle. Tornando su, la finestra si richiude. Due video dedicati: `media/vetro.mp4` (16:9) e `media/vetro-m.mp4`
> (9:16, partito da un'immagine verticale allargata dalla foto della hero), scelti con `stretto()`; sul telefono la hero
> usa come foto `media/vetro-primo-m.jpg`. Tempi misurati (`TEMPI` in `js/viaggio.js`): pugno 2,0 s su entrambi,
> rottura 3,0 s (desktop) e 2,88 s (telefono). Suono: `media/vetro-pugno(-m).mp3` (pugno e vetro che si spacca,
> dall'audio di ciascun video), dopo il primo clic/tocco/tasto sulla pagina come impongono i browser. Poi
> **"Welcome to *our world*" passa dietro ai due**: `media/vetro-fronte(-m).webp` è l'ultimo fotogramma con canale
> alfa (rimozione sfondo Higgsfield).
> `CONTATTO_EMAIL` in `js/config.js` è ancora vuoto: il configuratore copia il brief negli appunti.

## (Storico) Volume — studio di siti immersivi 3D

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

Puoi crearmi il sito di un'agenzia web che fa siti fighissimi, utilizzando i migliori effetti che hai realizzato in questo progetto. Crea un nuovo progetto Netlify e realizza tutte le aree necessarie: il sito deve essere strabiliante.

Nella hero, appena entri, ci devono essere degli effetti creativi: entra all'interno di foto, esci, fai 3D, quello che vuoi. L'importante è che mi crei una landing page strafiga di questa agenzia di siti web immersivi 3D e, ovviamente, tutto il lavoro gsap.

## Dati del progetto

- **Brand**: **Volume** (nome di lavoro, scelto da noi: il committente non ha indicato un nome). Si cambia in un punto
  solo: costante `BRAND` in `js/config.js` più il `<title>` e il logotipo in `index.html`.
- **Settore** (`sector` in `sites.json`): `agency`.
- **Sito ufficiale**: nessuno (agenzia di fantasia).
- **Pubblico / obiettivo**: aziende e brand di qualunque settore che vogliono un sito che si ricordi; la pagina stessa
  è la dimostrazione di quello che lo studio sa fare.
- **Materiali forniti**: nessuno. Immagini generate con **Nano Banana 3** (`raw/volume-studio/gen/`, ottimizzate in
  `media/img/`), video MAGI-2 in `media/`.
- **Informazioni verificate**: nessuna. Quindi **niente clienti, premi, numeri, prezzi, indirizzi, email o
  testimonianze inventati**. I "lavori" sono dichiarati come concept e sperimentazioni dello studio (brand di
  fantasia). I contatti sono da configurare (`CONTATTO_EMAIL` in `js/config.js`, vuoto finché il committente non lo dà).

## Concept

- **Idea portante**: *"Siti che si attraversano."* Lo scroll è un movimento di macchina: si entra dentro una foto, la si
  attraversa (video), se ne esce e ci si ritrova in uno studio dove ogni sezione è un effetto della libreria
  `docs/gsap/` riscritto e messo in scena.
- **Prodotto eroe**: le "carte" (fotogrammi dei progetti) e la foto-soglia della hero: il visitatore ci entra dentro.
- **Processo raccontato dallo scroll**: entrare (hero) → attraversare (video) → capire (manifesto) → cosa facciamo
  (servizi) → cosa abbiamo immaginato (lavori) → toccare la materia (laboratorio) → come lavoriamo (metodo) → su ogni
  schermo (dispositivi) → iniziamo (contatti) → si apre lo studio (footer).
- **Particelle**: la pioggia di carte del finale, la polvere dorata nel passaggio foto→video, il campo "Campi" dei servizi.
- **Morphing / trasformazione**: le stesse carte cambiano disposizione (vortice → cilindro → tunnel → elenco servizi);
  lo schermo si piega a barile; la cornice cambia formato.
- **Palette e font**: notte d'inchiostro `#0B0B0D`, carta `#ECE9E2`, testo chiaro `#F2EFE9`, accento vermiglio `#FF4D2E`,
  oro della soglia `#E9B872`. Font Google: **Bricolage Grotesque** (display), **Geist** (testo), **Geist Mono**
  (etichette), **Instrument Serif** corsivo per le parole tra parentesi.
- **Call to action**: sì. "Inizia un progetto" sempre in nav; finale con configuratore del brief (nessun dato inviato:
  compone un'email con `mailto:` verso `CONTATTO_EMAIL`, oppure copia il brief negli appunti se l'email non c'è).

## Effetti della libreria usati

| Sezione | Effetto (docs/gsap) |
|---|---|
| Loader, nav | 148 lettere che girano, 161 parola tra parentesi |
| Hero | 151 vortice di carte → cilindro, 144/154 tuffo dentro la foto |
| Viaggio | scrub video MAGI-2 (motore `scrubVideo`), 135/122 tipografia cinetica |
| Manifesto | 156 mazzo che attraversa la frase |
| Servizi | 152 elenco che cambia la disposizione delle carte |
| Lavori | 138 galleria con cornice e miniature |
| Laboratorio | 153 lenti Bagliore / Prisma / Curva, 149 pennello fluido |
| Metodo | 142 striscia orizzontale di pannelli |
| Ovunque | 157 telefono 3D, 155 cornice che cambia formato |
| Contatti | 160 pioggia di carte, 159 passi |
| Footer | 162 continua a scorrere per aprire |

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`), partendo dal fotogramma `hero-soglia` (Nano Banana 3).
- **Scene video previste**: `viaggio-1` (si attraversa l'apertura nel cemento ed esce nel deserto d'oro),
  `viaggio-2` (volo tra le lastre di vetro sospese, crane up sull'orizzonte).
- **Piano sequenza**: ogni clip è un'unica ripresa continua; viaggio-2 parte dall'ultimo fotogramma reale di viaggio-1.
- **Generati da**: subagente `regista-video`.
- **Nessun testo nei frame**.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| viaggio-1 | soglia → deserto | dolly in avanti dal fotogramma `hero-soglia`, si passa sotto l'architrave e si esce nel deserto tra le lastre di vetro | 10 s | 25 | piano sequenza OK | `media/viaggio-1.mp4` (+ `-m`, poster) |
| viaggio-2 | volo tra le lastre | dall'ultimo fotogramma reale di viaggio-1: volo basso tra le lastre, poi crane up sull'orizzonte | 6 s | 15 (+25 di un primo tentativo scartato) | piano sequenza OK | `media/viaggio-2.mp4` (+ `-m`, poster, `viaggio-2-ultimo.jpg`) |

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 0 | Loader | — | contatore reale | "Volume" lettera per lettera | sipario che si alza |
| 1 | Hero `#apertura` | pin ~250vh | vortice di carte → cilindro che ruota; al centro la foto-soglia; lo scroll ci entra dentro | "Siti che si (attraversano)." | zoom-through nella foto |
| 2 | Viaggio `#viaggio` | pin ~400vh | video viaggio-1 + viaggio-2 in scrub, polvere dorata | frasi cinetiche sopra il video | l'ultimo fotogramma si rimpicciolisce in una carta ("si esce") |
| 3 | Manifesto `#manifesto` | pin | mazzo di carte che attraversa la frase | frase manifesto | cambio colore pieno notte → carta |
| 4 | Servizi `#servizi` | pin 7 tappe | carte in 7 disposizioni | elenco servizi | — |
| 5 | Lavori `#lavori` | pin | galleria con cornice e miniature | nome concept, contatore | carta → schermo pieno |
| 6 | Laboratorio `#laboratorio` | pin | lenti a scelta sul mosaico dei lavori | "Tocca la materia." | — |
| 7 | Metodo `#metodo` | pin orizzontale | pannelli che si aprono | 5 fasi | — |
| 8 | Ovunque `#ovunque` | pin | telefono 3D + cornice che cambia formato | "Su ogni schermo." | — |
| 9 | Contatti `#contatti` | — | pioggia di carte + configuratore brief | "Facciamo (muovere) il tuo." | — |
| 10 | Footer | overscroll | lo studio si apre | wordmark gigante | — |

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo nei frame)
- [x] Scena Three.js narrativa con camera movement
- [x] Parallax multilivello (≥ 3 piani)
- [x] Morphing
- [x] Transizioni non banali tra le scene
- [x] Reveal tipografici
- [x] Almeno una sezione pinned
- [x] Illuminazione dinamica e profondità
- [x] Effetti particellari
- [x] Microinterazioni (cursore, hover, puntatore)
- [ ] 60 FPS desktop, fluidità dello scroll su mobile verificata (da confermare su dispositivo reale: vedi sotto), fallback senza WebGL presente
- [x] Caricamento ottimizzato e pesi entro i limiti
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Stato e note

- Stato: online.
- URL: https://volume-studio-3d.netlify.app (progetto Netlify `volume-studio-3d`).
- Architettura: `main.js` orchestra, ogni sezione è un modulo `js/<sezione>.js` + `css/<sezione>.css`; pin con
  `position: sticky` (niente pin di ScrollTrigger); ogni scena WebGL ha il suo canvas e disegna solo quando la sezione
  è in vista (`sectionGL` in `js/util.js`).
- Verifiche: `scripts/test-sites.mjs --only=volume-studio` PASS (0 errori, 0 404), overflow orizzontale 0 su desktop
  1440 e mobile 390, screenshot di ogni sezione a 5 punti di avanzamento controllati su entrambi.
- Fluidità: con GPU software (SwiftShader) le scene a schermo pieno (hero, laboratorio) scendono sotto i 15 fps, come
  tutte le scene WebGL piene in quella misura; il Laboratorio ha qualità adattiva (meno campioni e DPR se gli fps calano).
  Da confermare su telefono vero.
- Da fare col committente: nome definitivo (ora "Volume", nome di lavoro), email dei contatti (`CONTATTO_EMAIL`).
