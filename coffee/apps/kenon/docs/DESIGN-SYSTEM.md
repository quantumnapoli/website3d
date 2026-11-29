# KENON · THE TIME MACHINE — Design system

Implementazione: `styles/globals.css` (custom properties su `:root`), componenti in `components/`.

## Palette
| Token | Hex | Uso |
|---|---|---|
| `--paper` | #EEE6D3 | fondo "passato" (Origini, Cronologia) |
| `--paper-2` | #E3D6BB | numerali giganti in filigrana |
| `--paper-3` | #F6F1E6 | carta chiara (Metodo, Catalogo, cartoncini) |
| `--ink` | #1A140E | testo su carta (contrasto ~15:1) |
| `--sepia` | #5E4630 | accenti e didascalie su carta (≈7:1) |
| `--brass` | #B48A47 | rotaia della timeline, filetti |
| `--gold` | #C9A35C | accento del presente, CTA primaria (testo inchiostro), ≈8,4:1 su lacca |
| `--lacquer` | #0B0A08 | fondo "presente" |
| `--cream` / `--cream-2` | #EFE7D6 / #BCB09A | testo su lacca (≥9:1) |
| `--red` | #B81C28 | rosso della K (decorativo, mai testo piccolo) |
Derivazione: i colori CSS del sito ufficiale sono di tema (blu #003388, #13aff0), quindi la palette deriva dal
**packaging** (nero laccato, oro metallico, rosso della K) e dall'archivio (seppia, carta).

## Tipografia
- **Bodoni Moda** (Google Fonts, self-hosted da `next/font`) — titoli e numerali giganti degli anni; corsivo per le
  parole chiave e i numeri romani dei capitoli. Serif ad alto contrasto "storico".
- **Newsreader** — testo editoriale (optical size), capolettera nel capitolo I.
- **IBM Plex Mono** — date, didascalie, fonti, HUD del timecode, etichette CGI.
- Il font del brand (Intelo, self-hosted su kenon.it) non è usato: licenza non nota.
Scala: H1 clamp(44–128 px); H2 clamp(42–104 px); numerali clamp(72–600 px); testo 17–20 px; mono 10,5–13 px.

## Griglia e spaziature
- Colonna `--col: min(1280px, 100vw − 2·max(gutter, 132px))` su desktop: a sinistra resta una **colonna del tempo**
  di 132 px per il quadrante fisso. Gutter `clamp(20px, 4.2vw, 72px)`; mobile 16–20 px.
- Spaziature `--s1…--s8` = 4/8/16/24/40/64/104/168 px. Sezioni con padding verticale `--s8` (desktop) / 110 px (mobile).
- Griglie editoriali asimmetriche: 5/6, 5/7, 6/5 colonne.

## Componenti
- **Quadrante (TimeDial)**: anello 60 tacche, 9 indici-capitolo cliccabili (24 px, ≥28 px di passo), lancetta delle ore
  (oro, = progresso pagina) e dei minuti (9 giri), lettura del capitolo (numero romano, nome, epoca). Mobile: barra
  temporale orizzontale sotto la testata, chip 44 px, barra di avanzamento oro.
- **Pannello-stampa** (timeline): cartoncino (passato) o lacca (presente), immagine con layer seppia sovrapposto,
  etichetta "Archivio Kenon / Ricostruzione CGI / Foto ufficiale", anno gigante, fonte linkata.
- **Piatto-quadrante** (catalogo): cerchio bianco con filetto ottone, packshot ufficiale; card di gruppo quando più
  miscele condividono la stessa confezione (come sul sito ufficiale).
- **Bottoni**: pillola, mono maiuscolo; `--solid` oro con testo inchiostro (CTA primaria), `--line` contorno.
- **Fonti**: link mono sottolineato `.src` dopo ogni fatto.
- **Nota CGI**: `.cgi-note` mono 10,5 px su ogni visual generato.

## Stile fotografico
Archivio: seppia originale, cornice con passe-partout leggermente ruotata. Ufficiali 2026: colore pieno, a volte
introdotte in seppia e "sviluppate" dallo scroll (il viraggio è dichiarato come effetto). CGI: luce di taglio calda,
fondo nero, grana; sempre etichettato.

## Motion language
Misurato, mai elastico se non nelle lancette (`elastic.out(1, .75)` sul quadrante del metodo).
- **Viraggio seppia→colore** (opacity di un layer seppia pre-renderizzato, niente filtri animati).
- **Tendina verticale** tipo pagina (`clip-path: inset()`), sulla foto d'archivio, sulla famiglia, sulle foto del metodo.
- **Lancette** legate allo scroll (quadrante fisso, metodo, spazzata del Presente, orologio dell'epilogo).
- **Iris-out** circolare a fine prologo.
- Easing `cubic-bezier(.22,.7,.12,1)`; scrub 0.4–0.5; reveal con IntersectionObserver + transizioni CSS.
- Anima solo transform/opacity/clip-path; nessun `backdrop-filter`; grana come PNG statico 160 px.

## Iconografia
Nessuna icon-font: frecce tipografiche (↗ →), numeri romani, tacche d'orologio SVG, la "K" del marchio come
filigrana rossa nel blocco contatti.

## Navigazione
Testata fissa: logo ufficiale (crema/inchiostro secondo il tema della sezione, via `data-theme`), "← Lab", CTA
"Diventa partner ↗". Quadrante/barra temporale per i capitoli; skip-link; focus visibile oro/inchiostro.

## Mobile
Sequenza verticale dedicata (9:16, 600 px, 11 fps), timeline orizzontale con pannelli 84 vw e immagini ridotte,
quadrante del Presente 80 vw, catalogo a schede in riga, CTA sempre in testata, nessun Lenis (scroll nativo),
pin più corti. `prefers-reduced-motion`: niente pin, sequenza ferma su un fotogramma significativo, timeline
verticale, tutto il testo visibile.
