# SSC Napoli — Pe' cient'anne

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

Crea un'esperienza 3d incredibile per il Napoli Calcio.

Aggiunte del committente durante il lavoro (1/12/2026):

- aggiungi tutti i siti che ti servono
- https://sscnapoli.it/stagione/rosa
- evita per il momento di spendere altri crediti higgsfield, o almeno chiedimelo prima
- Aggiungi il font del Napoli, tanto è una demo. Fai tutto quello che puoi fare senza utilizzare Higgsfield; migliora fino alle 17:58 CET.
- Aggiungi audio

## Dati del progetto

- **Brand**: SSC Napoli (Società Sportiva Calcio Napoli S.p.A.)
- **Settore** (`sector` in `sites.json`): `sport`
- **Sito ufficiale**: https://sscnapoli.it/
- **Pubblico / obiettivo**: tifosi e curiosi. Concept dimostrativo che racconta il Centenario del club come un unico
  volo di camera, dal Golfo al centrocampo.
- **Materiali** (scaricati dal sito ufficiale il 1/12/2026):
  - `raw/napoli/official/`: pagine (home, Centenario, Il Club, Storia, Rosa), CSS, foto originali;
  - `raw/napoli/ref/`: riferimenti per i video (`golfo-aereo.jpg`, `stadio-spalti.jpg`);
  - `sites/napoli/media/brand/sscn-tondo.svg`: logo ufficiale (N nel cerchio), preso da `/loghi-figma/sscn-tondo.svg`;
  - `sites/napoli/media/official/`: trofei, loghi storici, Piazza del Plebiscito, Processione Azzurra, stadio, Golfo;
  - `sites/napoli/media/rosa/`: 27 foto scontornate della rosa 2026/27.
  - Le foto stanno su `cms.sscnapoli.it`, host non raggiungibile dal container: sono state scaricate dall'endpoint
    immagini del sito stesso (`sscnapoli.it/_next/image`).
- **Informazioni verificate** (sito ufficiale, pagine Il Club, Storia, Centenario, Rosa; dicembre 2026):
  - Payoff del Centenario: "Pe' cient'anne". Pagina storia: "Il secolo azzurro". Principi guida del club:
    "Proud to Be Napoli" e "From Napoli to the World".
  - "Fondato il 1° agosto 1926, il Napoli ha celebrato nel 2026 il suo Centenario". L'assemblea del 25 agosto 1926
    cambiò il nome del Foot-Ball Club Internazionale-Naples in Associazione Calcio Napoli; dal 1964 Società
    Sportiva Calcio Napoli.
  - Palmarès: 4 Scudetti (1986-87, 1989-90, 2022-23, 2024-25), 6 Coppe Italia (1961-62, 1975-76, 1986-87, 2011-12,
    2013-14, 2019-20), 3 Supercoppe Italiane (1990, 2014, 2025; l'ultima il 22 dicembre 2025 a Riyadh),
    1 Coppa UEFA (1988-89). Anche Coppa delle Alpi 1965-66 e Coppa di Lega Anglo-Italiana 1976.
  - Dal 2004 presidente Aurelio De Laurentiis; ritorno in Serie A nel 2007.
  - Simboli: la N nel cerchio; il Corsiero del Sole ("Il Cavallo Rampante", 1926), tornato nell'identità del
    Centenario; primo logo del 1904.
  - 1° agosto 2026: Processione Azzurra partita alle 19:26 da Piazza Carità fino a Piazza del Plebiscito; poi la
    Notte Azzurra.
  - Stadio Diego Armando Maradona, Fuorigrotta (nome usato dal sito ufficiale; "inaugurato nel 1959" e 54.726
    posti vengono da Wikipedia, voce del club, non dal sito ufficiale).
  - Rosa 2026/27: 27 giocatori con numero, nome e ruolo, da https://sscnapoli.it/stagione/rosa
    (copia in `raw/napoli/rosa-2026-27.json`).
  - Link verificati: `/centenario`, `/il-club/storia`, `/stagione/rosa`, `/biglietti/abbonamenti`,
    `https://store.sscnapoli.it`.
- **Font**: il sito usa `beNapoli` (display proprietario, stretto e squadrato) e Work Sans. Nel concept ci sono gli
  stessi: **beNapoli** Regular e Light, copiati da `sscnapoli.it/_next/static/media/` in `sites/napoli/fonts/` su
  richiesta del committente, e **Work Sans** da Google Fonts. beNapoli resta un font proprietario del club: va bene
  per la demo, prima di una pubblicazione serve la licenza.
- **Palette** (dal CSS ufficiale): azzurro `#00a7e1` (logo) e `#12a0d7`, blu notte `#13294b` e `#0b192d`, bianco,
  giallo d'accento `hsl(53 87% 53%)`.

## Concept

- **Idea portante**: un secolo in un solo volo. La pagina si apre come una parete azzurra con la scritta NAPOLI
  ritagliata: dentro le lettere si vede il Golfo. Lo scroll attraversa le lettere, vola sul mare, entra nel fumo
  azzurro e ne esce dentro lo stadio, scende fino al pallone sul dischetto. Il pallone diventa 3D, si apre nei suoi
  32 pannelli, si ricompone e si scioglie in coriandoli che scrivono gli anni dei quattro scudetti.
- **Prodotto eroe**: il pallone (Three.js procedurale, 32 pannelli bianchi e azzurri) e lo stadio (video).
- **Processo raccontato dallo scroll**: Golfo → fumo azzurro → stadio → centrocampo → pallone → palmarès →
  rosa 2026/27 → cento anni di simboli → saluto.
- **Particelle**: coriandoli azzurri e bianchi; nel palmarès diventano tricolori.
- **Morphing / trasformazione**:
  - la scritta NAPOLI è una maschera WebGL che si dilata fino a far passare la camera dentro la lettera O;
  - il pallone esplode nei 32 pannelli e si ricompone;
  - le particelle passano da sfera a 1987, 1990, 2023, 2025 e infine allo scudetto tricolore.
- **Palette e font**: vedi sopra. Fondo blu notte, azzurro pieno per i cambi di scena, giallo solo per i numeri.
- **Call to action**: sì, sobria. "Sito ufficiale" nel nav; nel finale "Vai al sito ufficiale" (primaria) e
  "Il secolo azzurro" → `/il-club/storia`, "Biglietti" → `/biglietti/abbonamenti`, "Store" → `store.sscnapoli.it`.
  Nessun form.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`), `generate_audio: false`.
- **Formato**: 16:9, soggetto sempre al centro (su mobile il video è ritagliato in verticale con `object-fit: cover`).
- **Scene video previste** (catena continua, il raccordo è il fumo azzurro):
  1. `hero`, 8 s — riferimento `raw/napoli/ref/golfo-aereo.jpg` (foto ufficiale: Golfo di Napoli dall'alto, Vesuvio
     all'orizzonte, mare azzurro, fumogeni azzurri sul lungomare). Giorno limpido. La camera vola bassa e in avanti
     sul mare verso il lungomare, con il Vesuvio al centro; sul finale entra nella colonna di fumo azzurro che sale
     dal lungomare, fino a riempire tutto il fotogramma di fumo azzurro. Nessuna persona riconoscibile.
  2. `stadio`, 10 s — parte dall'**ultimo fotogramma reale** di `hero` (fumo azzurro a tutto schermo). Riferimento
     `raw/napoli/ref/stadio-spalti.jpg` (foto ufficiale: spalti e copertura a travi dello stadio). Il fumo si dirada e
     la camera esce dal fumo dentro un grande stadio ellittico pieno, con copertura metallica a travi, sedili e
     bandiere azzurre, fumogeni azzurri sugli spalti; scende in crane continuo verso il prato fino a un macro basso
     su un pallone bianco fermo sul dischetto di centrocampo, **al centro del fotogramma**. Folla lontana e indistinta.
     Se la catena dal fumo non regge dopo 2 tentativi: ripresa autonoma che comincia già immersa nel fumo azzurro
     (il raccordo col fumo resta, la giunzione la copre il sito in WebGL) e si dichiara in tabella.
- **Piano sequenza**: ogni clip è un'unica ripresa continua, niente tagli né dissolvenze.
- **Nessun testo nei frame**: niente scritte, numeri, loghi, sponsor, tabelloni leggibili, stemmi sulle bandiere.
- **Consegna attesa** in `sites/napoli/media/`: `hero.mp4`, `hero-mobile.mp4`, `hero-poster.jpg`, `stadio.mp4`,
  `stadio-mobile.mp4`, `stadio-poster.jpg` (all-intra con `scripts/encode-scrub.sh`), `preview.mp4`, `thumb.jpg`
  (4:5, 900×1125).
- **Generati da**: subagente `regista-video`.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| `hero` | 1 · Golfo | Ripresa aerea unica: volo basso e in avanti sul mare verso la colonna di fumo azzurro sul lungomare, Vesuvio al centro; negli ultimi secondi la camera entra nel fumo fino a riempire il fotogramma. `start_image` = keyframe campo largo (da `golfo-aereo.jpg`), `end_image` = fumo azzurro a tutto schermo (stessa ripresa più avanti) | 8,08 s · 194 fotogrammi a 24 fps | 20 | OK su `hero.mp4`; su `hero-mobile.mp4` segnala un "salto" a 6,00 s (falso positivo, vedi note) | `media/hero.mp4` (1280×720, 2,97 MB), `media/hero-mobile.mp4` (720×406, 1,19 MB), `media/hero-poster.jpg` |
| `stadio` | 2 · Stadio | Ripresa unica in crane: parte dentro il fumo azzurro, il fumo si dirada, la camera esce in alto nello stadio pieno (copertura a travi, sedili e teli azzurri a tinta unita) e scende fino al macro basso sul pallone bianco fermo a centrocampo. `start_image` = ultimo fotogramma reale di `hero`, `end_image` = keyframe del pallone (da `stadio-spalti.jpg`) | 10,00 s · 240 fotogrammi a 24 fps | 25 | OK (`stadio.mp4` e `stadio-mobile.mp4`) | `media/stadio.mp4` (1280×720, 3,77 MB), `media/stadio-mobile.mp4` (720×406, 2,17 MB), `media/stadio-poster.jpg` |
| `preview` | portfolio | `hero` + `stadio` in fila (giunzione sul fumo, senza il fotogramma doppio), accelerati 2,25× | 8,00 s · 192 fotogrammi | 0 | OK | `media/preview.mp4` (720×406, 1,36 MB) |

Note di produzione (regista-video, 1/12/2026):

- **Crediti**: 51,75 in tutto su 120 di budget. 3 keyframe `gpt_image_2_6_flare` (6,75: campo largo del Golfo, fumo a
  tutto schermo, pallone a centrocampo) + `hero` (20) + `stadio` (25). **Nessuna clip rigenerata**: entrambe accettate
  al primo render. La catena dal fumo ha retto, nessuna ripresa autonoma.
- **Catena**: `stadio` parte dall'ultimo fotogramma reale di `hero` (`raw/napoli/gen/check-hero-v1/hero-v1-last.jpg`).
  Le due clip sono la stessa ripresa: messe in fila la giunzione cade dentro il fumo.
- **Tempi utili per il sito** (su `hero.mp4` / `stadio.mp4` finali, 24 fps):
  - `hero`: il fumo copre tutto il fotogramma da **7,21 s** (fotogramma 173 di 194, 89% della clip); a 7,17 s resta
    ancora un velo di città. Da lì alla fine 21 fotogrammi di solo fumo.
  - `stadio`: solo fumo fino a ~1,6 s, stadio leggibile da ~2,6 s, pallone fermo e inquadratura quasi immobile
    da ~9,6 s. Ultimo fotogramma reale: centro del pallone a **x 49,9%, y 58,9%**, diametro **17,8% della larghezza**
    (31,7% dell'altezza), base del pallone a y 74,7%.
- **Fotogrammi doppi**: MAGI-2 consegna 25 fps con un fotogramma quasi identico ogni 25. Sono stati tolti prima
  dell'ottimizzazione (sorgenti a 24 fps in `raw/napoli/hero.mp4` e `raw/napoli/stadio.mp4`), così lo scrub non ha
  il micro-arresto e il passo doppio che il semplice `fps=24` lasciava ogni secondo. Nessuna interpolazione.
- **Codifica**: `process-media.sh` poi `encode-scrub.sh napoli` (all-intra, 194/194 e 240/240 fotogrammi chiave anche
  sulle varianti mobile). `stadio.mp4` a crf 30 pesava 5,3 MB: ricodificato con `encode-scrub.sh napoli 1280 33`
  per stare sotto i 4 MB (un po' più morbido su folla ed erba). `hero.mp4` ha ancora ~3 MB di margine sul limite.
- **Falso positivo su `hero-mobile`**: `check-video.sh` segnala un salto a 6,00 s. È il fotogramma 144, nel tratto più
  veloce del volo: passo di movimento ~20% più ampio dei vicini (YDIF 17,8 contro 14-15), 0,06 sopra la soglia nel
  file mobile e 0,36 sotto nel file desktop. Stessa scena, nessun taglio: controllato a occhio sui fotogrammi 142-145.
- **Difetti residui**: a 7,17 s di `hero` un solo fotogramma mostra la città attraverso il velo di fumo (ingresso
  fisico, non dissolvenza tra scene); la città negli ultimi secondi di `hero` è verosimile ma non topograficamente
  esatta; il pallone a fine `stadio` è centrato in orizzontale ma un po' sotto il centro in verticale; a bordo campo
  si intravede una figura minuscola in pettorina, indistinta. Nessuna scritta, logo o tabellone nei frame controllati.
- `stadio-poster.jpg` è il primo fotogramma (fumo azzurro), coerente con l'inizio della clip.
- `thumb.jpg`: fotogramma di `hero` a 3,6 s, ritaglio centrale 4:5, 900×1125.

- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Audio

- Richiesta del committente (1/12/2026): "Aggiungi audio".
- **Paesaggio sonoro procedurale** in `audio.js` (Web Audio API): nessun file audio e nessun credito speso. Tutto è
  sintetizzato nel browser e missato dallo scroll:
  - **mare**: ovattato dietro la parete azzurra, si apre attraversando le lettere, sparisce nel fumo;
  - **fumo**: rombo basso dentro la colonna azzurra;
  - **folla**: cinque fasce di rumore con respiro indipendente; sale quando il fumo si dirada, si abbassa sul pallone,
    torna a ogni scudetto e nel saluto;
  - **tappeto**: accordo aperto di re maggiore, più luminoso dove la scena ha più energia; nella rosa e nei cento anni
    resta solo quello, basso;
  - **scia**: soffio legato alla velocità dello scroll;
  - **suoni singoli**: soffio all'ingresso nella P e sul cerchio azzurro, tonfo quando il pallone si apre, grani acuti
    quando un anno si compone (un gradino più su a ogni scudetto, accordo pieno sullo scudetto tricolore).
- **Comando**: pulsante "Audio" nel nav, spento all'avvio (i browser bloccano l'audio senza un gesto). Si sospende
  quando la scheda non è visibile.
- **Verifica**: `ctx` in esecuzione dopo il clic, nessun errore, livello d'uscita misurato in 9 scene (RMS 0,07-0,12,
  picchi sotto 0,45, nessun clipping), silenzio dopo lo spegnimento. **Non è stato ascoltato da una persona**: timbri
  e bilanciamento vanno giudicati a orecchio. La folla è rumore filtrato, non una registrazione: niente cori.
- Nessun brano del club: l'inno ufficiale è protetto da diritti e non è usato.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 0 | Loader | — | contatore 1926 → 2026 legato al caricamento reale | numeri beNapoli | due tende blu notte si aprono |
| 1 | Golfo | pin 420vh | video `hero` in scrub; maschera WebGL "NAPOLI" azzurra | "Pe' cient'anne", righe split | zoom-through dentro la O |
| 2 | Stadio | pin 420vh | video `stadio` in scrub (il canvas resta spento: lavora solo il video) | testo gigante orizzontale "FUORIGROTTA" (effetto 010), dati stadio | cerchio azzurro dal pallone (clip-path) |
| 3 | Pallone | pin 500vh | pallone 3D: dolly-out, orbita, esplosione dei 32 pannelli, luce da fredda a calda | tre capitoli (effetto 009) | i pannelli si sciolgono in particelle |
| 4 | Palmarès | pin 600vh | particelle: sfera → 1987 → 1990 → 2023 → 2025 → scudetto | anno e titolo per ogni passo; conteggio trofei con foto ufficiali | sipario azzurro curvo che sale |
| 5 | Rosa 2026/27 | pin orizzontale (effetto 011/033) | — (3 piani di parallasse: numero, foto, nome) | numeri di maglia giganti | cambio colore pieno azzurro → notte |
| 6 | Cento anni | scroll libero | — | loghi storici ufficiali 1904 → 2026 (con l'emblema CENTO), i 26 "Momenti storici" della pagina storia, marquee opposti (024) | — |
| 7 | Saluto | scroll libero | coriandoli e pallone 3D che torna | "Pe' cient'anne" | CTA e concept-note |

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo nei frame)
- [x] Scena Three.js narrativa con camera movement (dolly-out dal pannello azzurro, orbita, arretramento sul palmarès)
- [x] Parallax multilivello (≥ 3 piani): rosa (numero, foto, nome), coriandoli su due piani, maschera e foto col puntatore
- [x] Morphing: maschera NAPOLI, pallone che esplode e si ricompone, particelle sfera → anni → scudetto
- [x] Transizioni non banali: tende del loader, zoom-through nell'asta della P, fumo azzurro tra le due riprese,
      cerchio azzurro dal pallone, sipario curvo della rosa
- [x] Reveal tipografici (payoff a lettere, citazioni che si accendono parola per parola, FUORIGROTTA orizzontale, marquee)
- [x] Almeno una sezione pinned (rosa con `pin` di ScrollTrigger; le altre scene sono sticky con timeline in scrub)
- [x] Illuminazione dinamica e profondità (luce calda e nucleo che si accendono quando il pallone si apre)
- [x] Effetti particellari (coriandoli, 14.000 particelle del palmarès; 5.200 su mobile)
- [x] Microinterazioni (cursore, pulsanti magnetici, tilt delle schede, voce attiva nel nav)
- [ ] 60 FPS desktop: **non verificato su hardware reale**. `scripts/perf.mjs` (GPU software): desktop 18,6 fps,
      27% di frame oltre 33 ms; mobile 39,2 fps, 11% (ultima misura, dopo il cambio di font). Sono valori nella media della collezione (7-52 fps).
- [x] Fallback senza WebGL e `prefers-reduced-motion` verificati con screenshot
- [x] Caricamento ottimizzato e pesi entro i limiti (media 16 MB in tutto; hero 2,97 MB, stadio 3,77 MB)
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS desktop e mobile)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`, 21 + 21 inquadrature)

## Stato e note

- Stato: pubblicato su Netlify il 1/12/2026 su richiesta del committente (progetto `napoli-3d-concept`, siteId
  `fc8b06e1-24d1-4aa1-868f-b4dedcb72d4c`, deploy `6b0efb6d69c70d1a93e3c0dc` in stato `ready`, 83 file).
- URL: https://napoli-3d-concept.netlify.app
- Test remoto (`test-sites.mjs --remote`) **non eseguito**: l'host Netlify non è tra quelli raggiungibili dal container
  (aggiunta rifiutata dal committente). Verificato solo lo stato del deploy tramite Netlify.
- Effetti del catalogo `docs/gsap` riscritti nel sito: 009 (capitoli in sequenza), 010 (testo gigante orizzontale),
  011/033 (scorrimento orizzontale a profondità diverse), 024 (marquee opposti), 039 (tilt col puntatore, solo
  puntatore fine: su touch resta la parallasse dello scroll).
- Segnalazioni dell'hook impeccable: tolte le ombre colorate sul testo, la citazione lunga in maiuscolo e le due
  etichette sopra i titoli; due falsi positivi registrati in `.impeccable/config.json` (padding della rosa, che è un
  carosello a tutta larghezza; gerarchia tipografica, letta a 16 px perché le misure sono in `clamp()`).
- Seconda passata (1/12/2026, fino alle 17:58 CET, senza Higgsfield): font ufficiale beNapoli, titoli e schede
  ridimensionati, lista dei 26 momenti storici, emblema CENTO come sesto simbolo, hero che respira e segue il puntatore.
- Limiti dichiarati:
  - il font `beNapoli` è proprietario del club: è usato su richiesta del committente per la demo, senza licenza;
  - nelle foto ufficiali della rosa compaiono sponsor e marchi di terzi sulle maglie;
  - la città negli ultimi secondi di `hero` è verosimile ma non topograficamente fedele (video generato);
  - fluidità misurata solo con GPU software, da provare su un laptop e un telefono veri.
- Autovalutazione (1-10): impatto visivo 9, originalità 9, fedeltà al brand 9, animazioni 9, qualità media 8,
  fluidità scroll 7 (da confermare su hardware reale), mobile 8, prestazioni 7, storytelling 9, complessiva 8,5.
