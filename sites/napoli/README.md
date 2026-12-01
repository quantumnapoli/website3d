# SSC Napoli — Pe' cient'anne

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

Crea un'esperienza 3d incredibile per il Napoli Calcio.

Aggiunte del committente durante il lavoro (1/12/2026):

- aggiungi tutti i siti che ti servono
- https://sscnapoli.it/stagione/rosa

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
- **Font**: il sito usa `beNapoli` (display proprietario, stretto e squadrato) e Work Sans. Nel concept: **Big Shoulders
  Display** al posto di beNapoli (Google Font più vicino), **Work Sans** identico per i testi.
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

- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 0 | Loader | — | contatore 1926 → 2026 legato al caricamento reale | numeri Big Shoulders | due tende blu notte si aprono |
| 1 | Golfo | pin 420vh | video `hero` in scrub; maschera WebGL "NAPOLI" azzurra | "Pe' cient'anne", righe split | zoom-through dentro la O |
| 2 | Stadio | pin 420vh | video `stadio` in scrub; coriandoli 3D | testo gigante orizzontale "FUORIGROTTA" (effetto 010), dati stadio | cerchio azzurro dal pallone (clip-path) |
| 3 | Pallone | pin 500vh | pallone 3D: dolly-out, orbita, esplosione dei 32 pannelli, luce da fredda a calda | tre capitoli (effetto 009) | i pannelli si sciolgono in particelle |
| 4 | Palmarès | pin 600vh | particelle: sfera → 1987 → 1990 → 2023 → 2025 → scudetto | anno e titolo per ogni passo; conteggio trofei con foto ufficiali | sipario azzurro curvo che sale |
| 5 | Rosa 2026/27 | pin orizzontale (effetto 011/033) | — (3 piani di parallasse: numero, foto, nome) | numeri di maglia giganti | cambio colore pieno azzurro → notte |
| 6 | Cento anni | scroll libero | — | loghi storici ufficiali 1904 → 2026, marquee opposti (024) | — |
| 7 | Saluto | scroll libero | coriandoli e pallone 3D che torna | "Pe' cient'anne" | CTA e concept-note |

## Checklist (da `docs/PROMPT-BASE.md`)

- [ ] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo nei frame)
- [ ] Scena Three.js narrativa con camera movement
- [ ] Parallax multilivello (≥ 3 piani)
- [ ] Morphing
- [ ] Transizioni non banali tra le scene
- [ ] Reveal tipografici
- [ ] Almeno una sezione pinned
- [ ] Illuminazione dinamica e profondità
- [ ] Effetti particellari
- [ ] Microinterazioni (cursore, hover, puntatore)
- [ ] 60 FPS desktop, fluidità dello scroll su mobile verificata, fallback senza WebGL
- [ ] Caricamento ottimizzato e pesi entro i limiti
- [ ] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [ ] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Stato e note

- Stato: in sviluppo
- URL: non pubblicato
- Autovalutazione: da fare
