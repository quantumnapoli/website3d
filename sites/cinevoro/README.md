# Cinevoro — cinquemila film, scegline uno

> Progetto proprio (non un brand cliente). Valgono `docs/PROMPT-BASE.md` e `docs/BRIEF.md` solo dove compatibili con
> la natura del progetto: è un **esploratore interattivo**, non un sito di scroll storytelling. Le deroghe sono elencate sotto.

## Prompt del progetto

> https://nothing-to-watch.port80.ch/
>
> riesci a rifarmi questo e mi dici anche quanti "film" ci sono
>
> prima di rifarlo dimmi come è fatto

> sì, versione nostra con Three.js, parti con 5000 film

## Dati del progetto

- **Brand**: Cinevoro (nome di fantasia, nostro).
- **Settore** (`sector`): `media`.
- **Riferimento**: https://nothing-to-watch.port80.ch/ (open source, `gnovotny/nothing-to-watch`). Si riprende la
  **tecnica** (Voronoi pesato in GPU, simulazione a forze, atlanti di locandine), non codice, grafica né testi.
- **Analisi del riferimento** (dal bundle pubblicato): React + OGL (WebGL), Voronoi con Jump Flooding Algorithm sulla GPU,
  forze tipo d3-force in un Web Worker, locandine in atlanti compressi `.dds` a 3 livelli (low 512×104, mid 90×60 × 10 pagine,
  high 18×12 × 241 pagine) più la singola JPG; metadati in JSON a blocchi da 216; dataset Kaggle "TMDB Movies Dataset 2023".
  Capacità: 241 × 216 = **52.056 posti** (≈ 52.000 film; il numero esatto è nei JSON su `ntw-assets.port80.ch`, non raggiungibile).
- **Fonte dati**: API TMDB (`/discover/movie`, ordinati per numero di voti, lingua `it-IT`), 5000 film con locandina.
  Attribuzione TMDB obbligatoria nel footer (presente).
- **Informazioni verificate**: solo quelle restituite da TMDB. Nessun titolo, anno o voto scritto a mano.

## Concept

- **Idea portante**: un muro vivo di 5000 locandine. Ogni film è una cella di un diagramma di Voronoi pesato (power diagram);
  dove passi, la cella si gonfia e spinge via le vicine come una lente. "Cinquemila film. Scegline uno."
- **Prodotto eroe**: il muro stesso (WebGL a tutto schermo).
- **Interazione al posto dello scroll**: trascina (con inerzia), rotella/pizzico per lo zoom, clic (o doppio tocco) apre la scheda.
- **Morphing**: cambio di disposizione (Notorietà a spirale, linea del tempo per Anno, isole per Genere): le 5000 celle
  migrano come uno sciame verso le nuove posizioni.
- **Particelle**: le celle stesse (sciame) + grana pellicola nello shader.
- **Palette e font**: nero proiezione `#0b0a09`, bianco carta `#f2ede4`, arancio pellicola `#ff5b2e`;
  Bricolage Grotesque (titoli) + IBM Plex Mono (metadati).
- **Call to action**: nessuna CTA commerciale. Nella scheda: "Scheda su TMDB" e "Dove vederlo" (ricerca).

## Deroghe a PROMPT-BASE / BRIEF (decise per la natura del progetto)

| Regola generale | Qui | Motivo |
|---|---|---|
| Video Higgsfield scroll-driven | non previsto | non c'è scroll: è un'app a tutto schermo; il protagonista sono le locandine reali |
| Sezioni pinned, ScrollTrigger, Lenis | non usati | nessuna pagina da scorrere |
| Logo e foto del brand ufficiale | non applicabile | brand nostro |
| Niente immagini esterne | locandina grande nella scheda da `image.tmdb.org` (w342) | consentito dai termini TMDB; ripiego automatico sulla copia locale 128×192 |
| Peso pagina < 25 MB | atlante basso ≈ 1–2 MB all'avvio; le locandine medie (≈ 6 KB l'una) si caricano solo per le celle grandi | il totale su disco supera i 25 MB ma non viene mai scaricato tutto |

## Architettura tecnica

- `main.js`, tutto in Three.js (`ShaderMaterial` GLSL3 su render target float):
  1. **simulazione** sulla CPU (5000 molle, < 1 ms): casa di ogni cella, spinta radiale dalla cella a fuoco, peso che cresce;
  2. **seed pass**: un punto per cella in una texture float a mezza risoluzione con margine del 12% fuori schermo;
  3. **JFA**: log2(n) + 1 passate ping-pong con distanza di potenza `|p-s|² - r²`;
  4. **composizione** a piena risoluzione: riconfronto esatto dei candidati 3×3 (bordi netti anche con JFA a metà
     risoluzione), distanza analitica dal bordo per le linee con antialias, locandina dall'atlante basso o dalla cache alta.
- **Livelli di dettaglio**: `atlas/low.webp` (100 colonne × 32×48 px) caricato all'avvio; cache LRU su render target
  4096² (672 posti, 2048² su mobile) dove si "stampano" le `posters/m/<i>.webp` (128×192) delle celle oltre 58 px.
- **Dati**: `data/films.json` compatto + `data/detail/<k>.json` (trame) caricati su richiesta.
- **Senza dati** (`data/films.json` con `placeholder: true`): anteprima tecnica con 5000 segnaposto numerati generati nel browser,
  avviso visibile, nessun dato di film inventato.
- **Senza WebGL 2**: elenco testuale dei film.
- **Accessibilità**: canvas focalizzabile, frecce per muoversi tra le celle, Invio apre, Esc chiude, `prefers-reduced-motion`
  (niente intro, simulazione istantanea).

## Generare i dati (5000 film)

Serve la rete verso `api.themoviedb.org` (con token di lettura TMDB) e `image.tmdb.org`.

```bash
cd sites/cinevoro
TMDB_TOKEN=... node tools/build-data.mjs --count=5000
python3 tools/build_atlas.py
```

`tools/cache/` (locandine originali) non va in git.

## Storyboard

| # | Momento | Interazione | WebGL | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Loader | contatore reale delle locandine | — | wordmark grande | dissolvenza del loader |
| 2 | Big bang | automatica | le celle esplodono dal centro, la camera arretra sul muro intero | — | zoom out |
| 3 | Avvicinamento | automatica | la camera scende sul cuore del muro (i film più votati) | comandi che entrano | zoom in |
| 4 | Esplorazione | trascina / zoom / passa sopra | lente di Voronoi sulla cella a fuoco | titolo grande in basso a sinistra | cambio titolo con slide |
| 5 | Scheda | clic / doppio tocco / Invio | la camera centra la cella, bordo arancio | scheda laterale (pannello dal basso su mobile) | slide |
| 6 | Riordino | Notorietà / Anno / Genere | sciame verso le nuove posizioni | — | morph delle posizioni |

## Checklist

- [x] Scena WebGL narrativa con camera movement (intro, fly-to, zoom)
- [x] Morphing (riordino del muro)
- [x] Microinterazioni (lente al passaggio, cursore, inerzia del trascinamento, riordino)
- [x] Fallback senza WebGL, `prefers-reduced-motion`, tastiera
- [x] Zero errori in console nell'anteprima con segnaposto (desktop e mobile)
- [x] Screenshot desktop e mobile controllati
- [ ] Dati reali da TMDB (bloccato: `api.themoviedb.org` e `image.tmdb.org` non raggiungibili da questo ambiente)
- [ ] Verifica 60 fps su GPU reale (nei test headless il rendering è software)
- [x] Deploy Netlify (il test remoto non è eseguibile da questo ambiente: host non consentito)

## Stato e note

- Stato: online come anteprima tecnica (segnaposto), in attesa dei dati TMDB.
- URL: https://cinevoro-3d-concept.netlify.app (siteId 8db032bd-eb09-4ad6-bc90-0b32c23b8348)
