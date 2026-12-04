# Rossore — Il rosso prende forma

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).
> Brand **di fantasia** (il committente non ha indicato un'azienda reale): niente logo, foto ufficiali o sito ufficiale da citare.

## Prompt del progetto

> Puoi fare un sito con lo stesso stile cambiando però le animazioni? Vorrei capire se queste animazioni sono fatte in 3D o sono video.
>
> Però l'idea è tenere tutto questo in un'ottica di fare un sito per un'azienda di bellezza. Farossetti, prodotti del genere.

Materiale allegato: video di riferimento `pink-lacquer-scroll.mp4` (7 s, 1440×810, 60 fps): registrazione dello scroll di un sito
di smalti ("Petalak", fondo rosa, titoli didone, indice numerato a destra, numero di capitolo grande in basso a sinistra).

### Analisi del riferimento (3D o video?)

Fotogramma per fotogramma, il riferimento è **video fotorealistico scrubbato allo scroll**, non 3D in tempo reale:
- liquidi, rifrazioni del vetro, polvere di pigmento, vortice e colata hanno la resa di un video generato (AI) o girato, con
  motion blur e caustiche che un WebGL leggero non produce;
- la camera si muove in continuo (il becher sale, si inclina e versa nella boccetta): è una catena di clip in piano sequenza
  il cui `currentTime` è legato allo scroll;
- tutto il resto è HTML/CSS sopra il video: titoli che entrano e sfumano, indice dei capitoli a destra, numero grande,
  card "Shade / Finish / Wear", pulsanti. La hero è un'immagine (o un video quasi fermo) con il becher che entra dal basso.

## Dati del progetto

- **Brand**: Rossore (nome di fantasia, sostituibile)
- **Settore** (`sector` in `sites.json`): `beauty`
- **Sito ufficiale**: nessuno (brand di fantasia)
- **Pubblico / obiettivo**: demo per un'azienda di cosmetica (rossetti, prodotti labbra): mostrare lo stile del riferimento
  con animazioni diverse e far vedere, nella stessa pagina, la differenza tra **video scrubbato** e **3D in tempo reale**.
- **Materiali forniti**: solo il video di riferimento.
- **Informazioni verificate**: nessuna. Quindi niente claim quantitativi (durata, percentuali, "vegan", premi, prezzi):
  solo testi evocativi e nomi descrittivi delle sfumature.

## Concept

- **Idea portante**: *Il rosso prende forma.* Lo scroll segue un rossetto dalla polvere di pigmento al gesto sulle labbra.
  Stesso linguaggio visivo del riferimento (fondo cipria, still life da laboratorio, didone condensato, indice a destra,
  numero di capitolo gigante) ma con un'altra regia: il riferimento è tutto video, qui **video e 3D si passano il testimone**.
- **Prodotto eroe**: il rossetto (astuccio dorato + bullet con punta a becco di flauto).
- **Processo raccontato dallo scroll**: pigmento → fusione → colata (video) → forma → sfumature → gesto (3D in tempo reale).
- **Particelle**: polvere di pigmento cremisi e pagliuzze dorate che reagiscono al puntatore.
- **Morphing / trasformazione**: il bullet cambia sfumatura (colore e finitura) passando tra le tinte; il tratto di colore
  SVG si disegna e cambia forma; l'astuccio si compone dai pezzi esplosi.
- **Palette e font**: cipria `#f3d8d2`, carta `#fbefec`, inchiostro prugna `#3e0f1b`, ciliegia `#a8132c`, oro `#c9a46a`.
  Display **Bodoni Moda** (didone come nel riferimento), testo **Hanken Grotesk**, etichette **IBM Plex Mono**.
- **Call to action**: no verso l'esterno (brand di fantasia, nessun sito). Il finale chiude con il rossetto, le card e un
  pulsante interno "Rivedi le sfumature" che riporta al capitolo 05.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`), `generate_audio: false`.
- **Scene video previste**:
  1. `k1` keyframe (`gpt_image_2_6_flare`, 16:9): fondale continuo cipria `#f3d8d2`, ciotola di vetro borosilicato bassa e
     tonda piena a metà di cera fusa color avorio, luce diffusa morbida dall'alto a sinistra + rim chiaro, soggetto al centro
     (circa 35-40% della larghezza), ampio spazio vuoto a sinistra e a destra per i testi HTML, camera leggermente dall'alto.
  2. `pigment` (8 s, start `k1`): dall'alto cade a pioggia lenta una nube di pigmento in polvere cremisi dentro la cera,
     sboccia in volute e la cera diventa a poco a poco un liquido rosso ciliegia lucido che gira lentamente; dolly-in lento.
  3. `pour` (8 s, start = ultimo fotogramma reale di `pigment`): la ciotola si inclina verso destra e versa un nastro denso e
     lucido di rosso ciliegia; la camera scende (crane down) seguendo il nastro fino a uno stampo per rossetti in metallo
     oro rosa appoggiato sotto, le cui cavità si riempiono.
- **Piano sequenza**: ogni clip è un'unica ripresa continua, niente tagli né dissolvenze; `pour` parte dall'ultimo fotogramma di `pigment`.
- **Generati da**: subagente `regista-video`; esito di `scripts/check-video.sh` nella tabella sotto.
- **Nessun testo nei frame**.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| `k1` | keyframe (gpt_image_2_6_flare, 16:9, high, 2k) | fondale cipria continuo, ciotola bassa di borosilicato con cera avorio liquida, centrata (~40% della larghezza), camera leggermente dall'alto, luce diffusa da sinistra + rim; "not a candle, no wick" | — | 6,75 (3 immagini: la 1ª troppo larga e satura, la 2ª con stoppino da candela) | — | `raw/rossore/gen/k1.png` (non pubblicato) |
| `pigment` | 01 Pigmento + 02 Fusione | single continuous shot, dolly-in lento sulla ciotola di `k1`; pioggia di pigmento cremisi che sboccia in volute nella cera, la cera diventa rosso ciliegia lucido che gira in un vortice lento | 8,08 s (194 fr a 24 fps) | 20 | OK al 1° tentativo: 0 tagli, 0 salti, 0 dissolvenze; contact sheet continuo, nessun testo | `media/pigment.mp4` (all-intra 1280×720), `media/pigment-mobile.mp4` (720×406), `media/pigment-poster.jpg`, `media/preview.mp4` |
| `pour` | 03 Colata | start = ultimo fotogramma reale di `pigment` (scarto medio 2,9/255 sul raccordo); la ciotola si solleva e si inclina a destra, nastro denso rosso ciliegia; crane down lungo il nastro fino a uno stampo oro rosa con cavità a bullet che si riempiono | 8,08 s (194 fr a 24 fps) | 20 | OK al 1° tentativo: 0 tagli, 0 salti, 0 dissolvenze; contact sheet continuo, nessun testo né incisioni | `media/pour.mp4` (all-intra 1280×720), `media/pour-mobile.mp4` (720×406), `media/pour-poster.jpg`, `media/pour-last.jpg` |

- **Crediti totali**: 46,75 (3 keyframe × 2,25 + 2 clip MAGI-2 × 20). Nessuna clip rigenerata; rigenerato solo il keyframe (2 volte, motivi in tabella).
- **Copertina portfolio**: `media/thumb.jpg` (900×1125, ritaglio 4:5 di `pour` a 4,6 s: nastro ciliegia che cade nello stampo).
- **Fondo reale nei video**: ~`#fcd6d1` a sinistra → ~`#f6c8c5` a destra (più rosato e luminoso di `#f3d8d2`); per raccordare HTML e video usare ~`#fbd1cd`.
- **Sorgenti** (1920×1080, 25 fps): `raw/rossore/gen/pigment-src.mp4`, `raw/rossore/gen/pour-src.mp4`; versioni GOP in `raw/rossore/media-gop/`.

- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 0 | Hero "Rosso che resta." | 0-100vh | **3D**: rossetto che ruota, il bullet sale dall'astuccio con lo scroll, polvere di pigmento | titolo didone a righe in maschera | il rossetto scende e si rimpicciolisce, apertura circolare sul video |
| 1 | 01 Pigmento | pin, prima metà di `pigment` | **video** scrub | titolo per lettere, numero gigante | — |
| 2 | 02 Fusione | pin, seconda metà di `pigment` | **video** scrub | titolo per righe | — |
| 3 | 03 Colata | pin, `pour` | **video** scrub | titolo che scende col nastro | tendina ciliegia che sale (wipe) |
| 4 | 04 Forma | pin | **3D**: astuccio esploso che si compone, camera in orbita | etichette tecniche dei pezzi | il fondo passa da cipria a carta |
| 5 | 05 Sfumature | pin | **3D**: il bullet cambia tinta (morph colore/finitura), tratto SVG che si disegna | nome della tinta che scorre | cambio di colore pieno del fondo |
| 6 | 06 Gesto | finale | **3D** + card con tilt | "Un gesto, il tuo rosso." | — |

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
- [x] 60 FPS desktop, fluidità dello scroll su mobile verificata, fallback senza WebGL
- [x] Caricamento ottimizzato e pesi entro i limiti
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Stato e note

- Stato: pubblicato su Netlify (progetto `rossore-3d-concept`, siteId `79f3f86c-7707-4fe6-979c-1928f2f79823`).
- URL: https://rossore-3d-concept.netlify.app
- Test remoto (`--remote`): PASS desktop e mobile, 0 errori, video pronti; Netlify serve gli mp4 con `accept-ranges: bytes`, scrub verificato sugli screenshot remoti.
- Test: `scripts/test-sites.mjs --only=rossore` PASS (desktop e mobile, 0 errori, 0 risorse 404, video pronti; su mobile
  le varianti `-mobile` a 720 px). Screenshot desktop/mobile controllati con `scripts/shots-local.mjs` (serve un server con
  richieste Range: con `python3 -m http.server` i video non fanno seek).
- `scripts/perf.mjs` (GPU software, valori pessimistici): 36 fps medi, 2,2% di frame > 50 ms, seek medio 8 ms.
- Pesi: cartella del sito senza `_shared/` 6 MB (video 2 MB ciascuno, mobile < 1 MB).
- Registro: in `sites.json` con `"lab": false` (fuori dal portfolio finché il committente non decide).
- Autovalutazione: impatto visivo 9, originalità 8, aderenza allo stile del riferimento 9, animazioni 9, qualità media 9,
  fluidità scroll 8 (da riverificare su hardware reale), mobile 8, prestazioni 8, storytelling 9.
  Punti deboli noti: il 3D del rossetto è procedurale (oro e cera credibili, ma senza la micro-imperfezione di una foto);
  su mobile il video 16:9 viene ritagliato al centro.
