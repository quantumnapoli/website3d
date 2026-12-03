# Duo — Due mestieri, una sola ripresa

> Valgono anche `docs/PROMPT-BASE.md` e `docs/BRIEF.md`. Questo README prevale in caso di conflitto.

## Prompt del progetto

> Dobbiamo creare un sito web in 3D con due persone, io e Guglielmo. L'idea è di immaginare di utilizzare X-Field, dove camminiamo: queste due persone arrivano sullo schermo mentre si scorre, con gli stessi effetti. Poi lo schermo si divide in due: da una parte c'è uno studio fotografico dove Guglielmo fa i video, dall'altra io sono davanti al computer a programmare. L'idea è fare una intro che spacca, un mix di 3D e video.
>
> Quello che possiamo fare, spendendo pochissimo, è immaginare di fare questo video con il modello più economico del mondo, anche solo per vedere come viene. Dopodiché montiamo il 3D e lo facciamo muovere. Inizio a farlo e vediamo che succede. Ovviamente alla fine pubblica su Netlify direttamente.

## Dati del progetto

- **Brand**: nome di lavoro "Duo" (da confermare). Persone: Guglielmo (video/foto) e il committente (sviluppo).
- **Settore** (`sector`): `studio`
- **Sito ufficiale**: nessuno
- **Obiettivo**: prova a basso costo di una intro cinematica (video + 3D).
- **Materiali forniti**: nessuno. **Le persone nei video sono generate e non somigliano a quelle reali**:
  per la versione vera servono foto di entrambi (volto, figura intera) da usare come riferimento.
- **Informazioni verificate**: nessuna oltre al prompt (niente nomi completi, servizi o contatti inventati).

## Deroghe alle regole generali (dal prompt)

- **Modello video**: non MAGI-2 ma il più economico disponibile su Higgsfield il 03/12/2026:
  `seedance_2_0_mini` (720p, 1 credito al secondo; a pari prezzo c'era solo `grok_video_v15_lite`, senza end/reference).
- Nessun logo/brand reale, nessuna concept-note di non affiliazione: è il sito dei committenti. `noindex` finché è prototipo.
- CTA: no (è un'intro di prova).
- Fuori dal portfolio (`"lab": false` in `sites.json`).

## Concept

- **Idea portante**: lo scroll è la macchina da presa. I due arrivano verso lo schermo, l'ultimo fotogramma si strappa
  in due e diventa uno split screen: luce fredda (blu) = camera, luce calda (ambra) = codice.
- **Prodotto eroe 3D**: un sistema di 7.000 particelle (2.600 su mobile) che è polvere nella foschia del set,
  si monta in un **obiettivo con diaframma a 6 lamelle** sulla linea dello split, si trasforma (**morphing**) in `</>` e infine esplode verso lo spettatore.
- **Palette**: #060708, #f2efe9, blu #3fa9ff, ambra #ffa23a. **Font**: Instrument Serif, Inter Tight, JetBrains Mono.

## Video

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| keyframe | i due in un set buio, controluce blu/ambra | gpt_image_2_6, medium, 1k | — | ~1 | — | `raw/duo/key-walk.png` |
| walk | camminano verso la camera, dolly indietro | seedance_2_0_mini, start_image = keyframe, 16:9 | 8 s | 8 | OK (piano sequenza) | `media/walk.mp4` |
| studio | Guglielmo alla cinepresa, orbita lenta | seedance_2_0_mini, image_reference = keyframe, 1:1 | 6 s | 6 | OK | `media/studio.mp4` |
| code | sviluppatore al computer, push-in | seedance_2_0_mini, image_reference = keyframe, 1:1 | 6 s | 6 | OK | `media/code.mp4` |

Totale ~21 crediti, nessuna clip rigenerata. Contact sheet controllati: nessun taglio, nessun testo leggibile
(sui monitor solo interfacce sfocate). Video ricodificati all-intra (`encode-scrub.sh`) per lo scrub.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Arrivo | 340vh sticky | `walk.mp4` scrubbato + polvere 3D | "Due mestieri. / Una sola ripresa." si separa ai lati; etichette sui due | — |
| 2 | Split | 420vh sticky | fotogramma finale strappato in due → `studio.mp4` + `code.mp4` scrubbati; particelle → obiettivo, dolly-in | titoli delle due metà | strappo + clip-path dal centro; chiusura con colori pieni che collassano sulla linea |
| 3 | Fusione | 260vh sticky | obiettivo → `</>` → esplosione | titolo + marquee in outline | — |
| 4 | Fine | — | 3D spento | "Questa è solo l'intro." | — |

## Checklist

- [x] Video scroll-driven (piano sequenza, nessun testo nei frame) — modello economico per scelta del committente
- [x] Scena Three.js narrativa con camera movement (dolly-in/out, parallax col puntatore)
- [x] Parallax multilivello (video, particelle, testi + puntatore)
- [x] Morphing (polvere → obiettivo → `</>` → esplosione)
- [x] Transizioni non banali (strappo del fotogramma, wipe a colori pieni)
- [x] Reveal tipografici, marquee
- [x] Sezioni pinned (sticky + timeline scrub)
- [x] Effetti particellari
- [x] Microinterazioni (cursore, parallax col puntatore, timecode REC)
- [x] Zero errori e zero 404 in locale (`test-sites.mjs`: PASS)
- [x] Screenshot desktop e mobile controllati
- [ ] Test remoto: non eseguito (il proxy del container blocca `*.netlify.app`)

## Stato e note

- Stato: prototipo pubblicato.
- URL: https://duo-video-codice-3d.netlify.app (Netlify siteId `0c6b87c0-8fce-4819-b083-b7a587b39503`)
- Prossimi passi: foto reali dei due → keyframe con le loro facce; nome e testi definitivi; valutare un modello più alto (MAGI-2/Kling) per la versione finale.
