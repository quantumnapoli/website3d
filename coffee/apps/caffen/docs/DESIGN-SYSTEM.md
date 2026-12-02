# Caffen — design system "The Architecture of Aroma"

Implementazione: `styles/globals.css` (custom properties su `:root`), componenti in `components/`.

## Palette
| Token | Valore | Uso |
|---|---|---|
| `--bg` | `#e6e2db` | cemento chiaro, campitura principale |
| `--bg-2` | `#d9d4cb` | cemento medio (Pianta, Mondo) |
| `--bg-3` | `#cbc5bb` | pietra: piedistalli, pareti scorrevoli |
| `--ink` | `#1b1a18` | grafite: testo, linee strutturali |
| `--ink-2` / `--ink-3` | `#4b4740` / `#5f5a52` | testo secondario (7,0:1) / didascalie (5,2:1) |
| `--gold` | `#b08f3e` | **oro Caffen** (colore del tema ufficiale): solo linee, superfici, numerali su scuro |
| `--gold-text` | `#66501a` | oro scurito per testo piccolo su fondo chiaro (≥ 5:1) |
| `--dark` | `#1b1a18` | sezioni scure (Materia, Qualità, contatti) |
| `--red` | `#d7282f` | rosso del marchio: riservato al logo/packaging |
Rapporto: ~85% minerali, ~12% grafite, ≤ 3% oro.

## Tipografia
- **Geist** (variabile 100–900): titoli monumentali, peso 200–300 con tracking −0,045/−0,055 em; contrappunto 600.
  Linea 1 dell'h1 in **tracciato** (text-stroke 1,5 px) come un disegno a filo, che lascia vedere il pacchetto.
- **Cormorant** (font del sito originale) 500: testi, 1,13–1,32 rem, interlinea 1,45; corsivo per le citazioni.
- **Geist Mono** 400, 0,72 rem maiuscolo +0,08 em: quote tecniche, codici di tavola (A.01…), didascalie.
- Numerazione sezioni: numerale 01–09 in Geist 200, solo contorno (oro sulle sezioni scure).

## Griglia e spaziature
- 12 colonne resa visibile: 13 linee da 1 px (`<Grid>`), `--pad` = clamp(1,25 rem, 3,2 vw, 3,5 rem) ai lati; le linee
  crescono (scaleY 0→1, stagger 0,04) quando la sezione entra.
- Rail di navigazione 15,5 rem a sinistra (≥ 1024 px). Spaziature verticali sezioni: clamp(5 rem, 14 vh, 10 rem).
- Componenti allineati alle colonne (titoli 1–9, testi 1–6, foto 6–12/1–8 alternate).

## Componenti
- **Rail** (indice verticale): numero mono + nome + traccia di avanzamento disegnata (scaleX = progresso sezione); CTA
  Shop e link Lab in fondo.
- **Indice mobile**: barra inferiore (numero/nome sezione + avanzamento oro + "Shop ↗"), apre un indice a tutto schermo
  (clip-path dal basso); link "← Lab" fisso in alto a sinistra. Target ≥ 44–54 px.
- **Shead**: numerale contorno + etichetta mono con filo superiore.
- **Bottoni**: rettangolari, 1 px, pieno grafite (su scuro: oro); hover = inversione/oro. Link testuali con filo che si
  ritira.
- **Schede-piedistallo** (catalogo): codice di tavola, formato come quota, piedistallo in pietra, packshot ufficiale.
- **Plate** (compositing hero): targa chiara con foto ufficiale e quota, didascalia nera "Fig. 07 · Foto ufficiale".
- **Tavola tecnica** (premi), **tabellone** (paesi), **ingressi** (percorsi commerciali), **blocco contatti** scuro.

## Stile fotografico
- CGI: galleria di cemento grigio caldo, feritoia di luce naturale, key light da sinistra, piedistallo basso;
  macro precise, nessuna persona.
- Foto ufficiali: stabilimento e prodotti dal sito; l'archivio di famiglia in bianco e nero.
- Packshot: scontornati, ombra portata morbida (drop-shadow), su piedistallo grafico.

## Motion language
- Lineare e "costruttivo": `ease: 'none'` sullo scroll, `scrub` 0,35–0,4; nessun rimbalzo, nessun elastic.
- Primitive: linee che si tracciano (scaleX/scaleY), maschere rettangolari `clip-path: inset()`, piani che scorrono
  come pareti (xPercent), rotazione/schiacciamento della pianta (2D: rotate + scaleY), salita verticale dei packshot.
- Transizioni: hero → parete che si apre; materia → pareti tratteggiate; finale → pareti che si richiudono.
- Solo `transform`, `opacity`, `clip-path`. Regie create in sequenza (`components/queue.ts`) per non bloccare il main thread.

## Iconografia
Nessuna icona illustrata: frecce tipografiche (↗ ↓ ←), crocette di quota, tratteggio a 45° (sezione muraria), nord "N ↑".

## Mobile
- Sequenza **verticale 9:16 dedicata** (720×1280, 181 fotogrammi), poster mobile via `<picture>`.
- Titolo hero in alto, beat in basso sopra la barra-indice; lede nascosto.
- Manifesto e storia senza pin (finestra che si apre allo scroll, prospetto verticale con pilastri che crescono).
- Pianta: camera che scorre dalla sala A alle sale B/C con zoom (packshot più grandi).
- Catalogo: carosello orizzontale con scroll-snap (schede 84 vw).
- `prefers-reduced-motion`: niente pin né scrub, sequenza ferma sull'espresso finale, assonometria statica.

## Loading e ingresso: token di movimento
| Token | Valore | Uso |
|---|---|---|
| Tratto che si disegna | `stroke-dasharray: 1 2` + `pathLength=1`, offset = `(1 − clamp(0,(p−a)/(b−a),1))` con `p = max(--pre, --boot)` | linee della tavola (finestre `--a`/`--b` per elemento) |
| Livello | numerale Geist 200 a contorno (1,2 px), oro a 100 %; mono 0,72 rem per etichette `Liv. 0x` | contatore 000→100, solai |
| Solaio | `#d9d4cb` / `#cdc7bd` alternati, giunti ogni 25 %, foro tirante Ø 6 px, filo oro 2 px | sei lastre, ognuna 1/6 dell'altezza |
| Pre-sfalsamento | ±2,2 vw, 0,24 s, `power2.out` | le lastre si sbloccano a coppie |
| Scorrimento solai | `xPercent` ±102, 0,95 s, `power4.inOut`, stagger 0,065 s dall'alto, direzioni alternate | uscita del loading |
| Ingresso: corso di muratura | `clip-path: inset(100% 0 0 0) → inset(0)`, 1,1 s, `expo.out`, stagger 0,16 s | righe del titolo |
| Ingresso: filo a piombo | `yPercent −100 → 0`, 1,15 s, `expo.out`, stagger 0,035 s dal centro | linee della griglia |
| Ingresso: camera | `scale 1,09 → 1`, 2 s, `power3.out` | `.hero__media` |
| Ingresso: tracciato | `clip-path` o `scaleX/Y`, 0,9–1,1 s, `expo.out` / `power3.inOut` | kicker, righello, assi, rail, barra mobile |
Regola: solo `transform`, `opacity`, `clip-path` e proprietà di pittura (stroke, fill, colore): nessun layout shift (CLS misurato 0–0,001).


> **Nota (30/11/2026):** il collegamento «← Lab» / «Coffee Cinematic Lab» citato sopra è stato rimosso da navigazione, menu e footer: dal portfolio si arriva ai siti, non viceversa. Il layout della testata è stato ricomposto senza quella voce.

## Effetti interattivi — «Tavolo da disegno» (1/12/2026)
`components/Fx.tsx`, montato nel layout dopo i contenuti; parte con `onReveal`, quindi dopo il loading.
Mirino a due fili d'oro a tutto schermo con quota `X · Y` che segue il puntatore; sui comandi compare un quadrato ruotato di 45°. Le schede del catalogo (`.card`) si inclinano come lastre (±7°/±5°) con un riflesso oro; i `.btn` sono magnetici. **Touch**: ogni tocco è un rilievo, i fili si incrociano nel punto toccato con la quota e svaniscono.
Regole: elementi decorativi `aria-hidden` con `pointer-events: none`, il cursore di sistema resta visibile; solo `transform`/`opacity` (o canvas); nessun effetto con `prefers-reduced-motion`.

## Audio d'ambiente — «Galleria di cemento» (2/12/2026)
`components/Sound.tsx`: aria della sala (rumore bruno filtrato a 520 Hz), bordone a quinte (110/165/220,7/330 Hz, la terza voce scordata per il battimento), ogni 5–11 s una nota di metallo con coda di 4 s.
Sintetizzato con Web Audio (nessun file, nessun costo di rete). Parte solo dal pulsante `.snd` (bordo destro, a metà altezza; 44×44 px, `aria-pressed`, etichetta «Attiva/Disattiva l'audio d'ambiente»), sfuma in 1,8 s, si spegne in 0,5 s e si sospende a scheda nascosta. Nessun avvio automatico.
