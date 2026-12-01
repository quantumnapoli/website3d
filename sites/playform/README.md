# PLAYFORM — The world is your playground

> Collezione **Immersive Collection Vol. 02** (`docs/COLLECTION-VOL2.md`). Valgono anche `docs/PROMPT-BASE.md` e `docs/BRIEF.md`,
> salvo dove il prompt del committente li sostituisce (nessun video, nessuna foto, brand di fantasia).

## Prompt del progetto

Prompt master generale: `docs/COLLECTION-VOL2.md` (testuale). Sezione di questo sito, testuale:

> 5. PLAYFORM
>
> Categoria: playground, parchi giochi e strutture ludiche
>
> Concept: THE WORLD IS YOUR PLAYGROUND.
>
> Direzione artistica
>
> Design ludico contemporaneo, architettura surrealista, geometrie morbide, colori saturi e mondi tridimensionali ispirati ai videogiochi.
>
> Palette:
>
> - Giallo sole.
> - Blu cielo.
> - Rosa corallo.
> - Verde menta.
> - Viola.
> - Arancione.
>
> Meccanica principale
>
> Viaggio immersivo in prima persona.
>
> Lo scroll controlla il movimento della camera attraverso un percorso tridimensionale continuo.
>
> Non creare una semplice esposizione di prodotti.
>
> Crea un mondo percorribile.
>
> Sequenza immersiva
>
> 0–3 secondi — ENTER THE WORLD
>
> La camera si trova davanti a un grande portale colorato.
>
> Dietro il portale si intravede un universo tridimensionale.
>
> La tipografia è integrata nella struttura.
>
> Headline:
>
> PLAY HAS NO LIMITS.
>
> 3–6 secondi — THE SLIDE
>
> La camera attraversa il portale e raggiunge uno scivolo curvo.
>
> Lo scroll controlla la discesa lungo lo scivolo.
>
> Il movimento deve essere fluido, divertente e privo di rotazioni disorientanti.
>
> 6–9 secondi — THE TUNNEL
>
> La camera entra in un tunnel composto da anelli colorati.
>
> Gli anelli cambiano orientamento e colore durante il passaggio.
>
> L'illuminazione crea una forte sensazione di profondità.
>
> 9–12 secondi — THE BRIDGE
>
> La camera emerge in uno spazio aperto e attraversa un ponte sospeso.
>
> Sotto il ponte sono visibili strutture modulari e superfici colorate.
>
> 12–15 secondi — THE PLAYGROUND
>
> Si raggiunge una grande area composta da torri, rampe, tunnel e scivoli.
>
> Alcuni elementi si muovono attraverso animazioni leggere e controllate.
>
> Testo:
>
> IMAGINATION BUILDS WORLDS.
>
> 15–18 secondi — THE MODULES
>
> La camera osserva dall'alto una struttura modulare.
>
> I componenti scorrono lungo percorsi definiti e si dispongono in una nuova configurazione.
>
> Non utilizzare esplosioni o assemblaggi casuali.
>
> 18–21 secondi — COLOR PLAY
>
> L'utente attraversa una sequenza di ambienti monocromatici.
>
> Ogni ambiente cambia forma, palette e tipografia.
>
> 21–24 secondi — BUILD YOUR WORLD
>
> L'utente può modificare la disposizione e i colori di alcuni moduli attraverso controlli minimali.
>
> Le modifiche avvengono direttamente nella scena tridimensionale.
>
> 24–27 secondi — THE BIG REVEAL
>
> La camera si solleva progressivamente.
>
> Tutto il percorso precedentemente attraversato diventa visibile dall'alto.
>
> Il playground forma una grande installazione architettonica.
>
> 27–30 secondi — FINAL WORLD
>
> La camera compie un movimento orbitale finale.
>
> Il brand emerge attraverso una composizione tipografica monumentale.
>
> Headline:
>
> PLAYFORM. BUILT FOR IMAGINATION.
>
> Interazioni specifiche
>
> - Navigazione lungo un percorso tridimensionale.
> - Parallasse.
> - Configurazione dei moduli.
> - Cambio dei colori.
> - Elementi che reagiscono al passaggio della camera.
> - Interazioni mouse e touch.
>
> Effetto WOW
>
> L'utente deve percepire il sito come un piccolo mondo tridimensionale esplorabile, non come una pagina web tradizionale.

## Dati del progetto

- **Brand**: PLAYFORM (di fantasia), playground e strutture ludiche. **Settore**: `play`.
- **Sito ufficiale**: nessuno. Nessun prodotto, misura, norma di sicurezza o prezzo inventato.
- **Materiali**: solo il prompt. Tutto il mondo è procedurale.

## Direzione artistica

- **Linguaggio**: piccolo mondo da videogioco morbido. Plastica laccata satura (clearcoat), raccordi generosi, alberi a lecca-lecca, nuvole a sfere,
  isola verde sotto un cielo azzurro intenso.
- **Palette**: giallo sole `#ffc93c`, blu cielo `#4fb6ec`, rosa corallo `#ff6f61`, verde menta `#5fd8a8`, viola `#8e6cff`, arancione `#ff9f1c`; inchiostro `#1e1640`.
- **Tipografia**: Fredoka 400/600/700 (titoli arrotondati) e Lexend 200/400/600. Nelle stanze monocromatiche ogni parola ha un peso diverso
  (JUMP 700, SPIN 200 spaziato, DREAM 600). Il finale usa lettere a blocchi 5×7 in 3D (InstancedMesh).
- **Logo**: quattro tessere colorate (due quadrate, due tonde) + PLAYFORM.
- **Interfaccia**: pillole spesse con ombra piena (da gioco), "livelli" numerati, mappa del percorso in basso con dieci tappe che si colorano.
- **Camera**: prima persona su binario. Un'unica `CatmullRomCurve3` (31 punti) attraversa tutto il mondo. La camera guarda avanti mediando tre punti
  di anticipo, senza rollio. Solo tre momenti si staccano dal binario (moduli dall'alto, costruttore, rivelazione e finale) con fusione di posizione,
  quaternione e fov. È l'unico sito della collezione guidato da un percorso e non da chiavi.
- **Transizioni**: tutte spaziali. Si entra e si esce attraversando: portale, scivolo, tunnel (con nebbia viola), ponte, bocche delle stanze
  (la nebbia prende il colore della stanza).

## Storyboard

Distanza di scroll 810vh.

| # | Battuta | Scroll | 3D | Tipografia |
|---|---|---|---|---|
| 1 | Enter the world | 70vh | Piattaforma sospesa, portale giallo con apertura ad arco; dietro si intravedono bolle, tunnel e torri | PLAY HAS NO LIMITS. sull'architrave del portale |
| 2 | The slide | 80vh | Scivolo a sezione a U (estruso lungo la curva) su pilastri: lo scroll è la discesa, lo sguardo scende sulla pista | Giù dallo scivolo! |
| 3 | The tunnel | 80vh | 30 anelli aperti dentro un guscio viola: ruotano e cambiano colore al passaggio; luce che accompagna la camera, nebbia viola profonda | Dentro gli anelli. |
| 4 | The bridge | 80vh | Ponte sospeso: 46 assi che si piegano sotto la camera, funi a catenaria, piloni; sotto, piastrelle e moduli colorati | Il ponte sospeso. |
| 5 | The playground | 90vh | Torri, tubo-tunnel, spirale attorno alla torre, giostra, bilico, palle che rimbalzano | IMAGINATION BUILDS WORLDS. su un cartello |
| 6 | The modules | 80vh | Vista dall'alto: dieci moduli scorrono sulle piste (prima x, poi z) verso una nuova configurazione | Moduli in movimento. |
| 7 | Color play | 90vh | Tre passaggi monocromatici: quadrato giallo con sfere, tondo corallo con archi, triangolare viola con coni | JUMP / SPIN / DREAM sulle pareti |
| 8 | Build your world | 90vh | Piazza con sei moduli configurabili | Configuratore |
| 9 | The big reveal | 70vh | La camera sale: tutto il percorso si vede dall'alto | Ecco tutto il percorso. |
| 10 | Final world | 80vh | Orbita attorno a un'isola sospesa: PLAYFORM a blocchi sale colonna per colonna, coriandoli | PLAYFORM / BUILT FOR IMAGINATION. |

## Interazioni

- **Navigazione lungo un percorso 3D**: scroll nativo che fa avanzare la camera sulla curva; DEMO PLAY.
- **Parallasse**: lo sguardo segue il puntatore (lato e alto); in camera libera parallasse di posizione.
- **Configurazione dei moduli**: disposizione Cerchio / Fila / Piazza (i moduli si sollevano, scorrono e si posano) e tocco per ruotarli di 90°.
- **Cambio dei colori**: temi Arcobaleno / Pastello / Tramonto, con transizione modulo per modulo.
- **Elementi che reagiscono al passaggio della camera**: anelli del tunnel, assi del ponte; nel parco giostra (tocco = giro), bilico, palle che rimbalzano più in alto.
- **Mouse e touch**: picking a tocco, hover con sollevamento.

## Tecnica

- `js/world.js`: plastica condivisa per colore, `slideGeometry` (profilo a U con bordi arrotondati estruso su un riferimento senza torsione),
  portale estruso con smussi, torri in LatheGeometry, moduli, glifi 5×7.
- Prestazioni: anelli, assi e lettere in InstancedMesh (3 draw call), zone accese per intervallo, ombra che segue lo sguardo e si allarga solo nella rivelazione,
  coriandoli ridotti su mobile, DPR adattivo.
- Mobile: titoli 3D su due righe (PLAY HAS / NO LIMITS., PLAY / FORM), viste dall'alto più alte, view offset.

## Checklist

- [x] 3D in tempo reale, nessun video, foto o immagine AI
- [x] 10 momenti, 810vh, 30 s
- [x] Percorso continuo senza rollio (look-ahead mediato), nessuna rotazione disorientante
- [x] Moduli che seguono piste definite (nessuna esplosione o assemblaggio casuale)
- [x] Scroll reversibile (scarto camera 0,0000 in `check-immersive`)
- [x] Interazioni verificate (`scripts/actions/playform.mjs`): disposizione, colori, tocco che ruota un modulo
- [x] Desktop e mobile controllati, zero errori, reduced-motion, fallback senza WebGL

## Limiti dichiarati

- Le microanimazioni del parco (giostra, palle, bilico) proseguono anche a scroll fermo, come previsto dal prompt per l'ambiente; con reduced-motion si fermano.
- La spirale del parco è decorativa (la camera non la percorre).

## Stato

- URL: https://playform-3d-concept.netlify.app (Netlify `playform-3d-concept`, pubblicato il 01/12/2026, anche nel portfolio).
- Completato e verificato in locale (desktop 1440×900, mobile 390×844).
- Autovalutazione: impatto visivo 9, originalità 9, animazioni 9, storytelling 9, mobile 8,5, prestazioni 8,5, complessivo 9.
