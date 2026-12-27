# PISCINE LUNAZZURRA: dal prato alla piscina, in sezione

> Collection Vol. 06, sito n. 1. Valgono `docs/COLLECTION-VOL6.md`, `docs/BRIEF.md` §13 e `docs/PROMPT-BASE.md`.

## Prompt del progetto

Prompt del committente, testuale (23/12/2026):

```
Prendi i migliori 50 siti di questi template e riproducili prendendo grande ispirazione. l'obiettivo è ingrandire la nostra selezione di siti prefatti.
ma quelli devono essere d'ispirazione, non uguali, assolutamente
No, già ce l'abbiamo. Fai tutti i nomi, fai tutti quelli nuovi: piscine, gioielli, birrificio, serramenti, padel. Vai, falli tutti e 36.
```

Riga della tabella: «PISCINE LUNAZZURRA, costruzione di piscine. Dal prato allo scavo, al mosaico, all'acqua che sale. Sceglie il rivestimento e accende le luci di notte».

## Dati del progetto

- **Brand**: Piscine Lunazzurra, nome di fantasia (cercato sul web il 23/12/2026, nessun omonimo trovato fra chi costruisce piscine; non è una verifica nel registro dei marchi).
- **Settore**: `pools`. **Pubblico**: proprietari di case con giardino e agriturismi.
- **Dati**: niente prezzi, clienti, premi, recapiti o anni di attività. Le misure mostrate nel cantiere sono quelle del modello 3D (26 cm di cemento, 14 cm fra ghiaia e magrone, tessere da 5 cm, 2,45 m di scavo): da confermare con un tecnico prima di un uso vero. Il calcolatore è solo geometria.

### Settore: cosa ho letto

I siti dei costruttori non erano raggiungibili da questa sessione (rete limitata). Sezioni e lessico vengono dai risultati di ricerca, letti in estratto:

| Pagina | Cosa se ne ricava | Nel sito |
|---|---|---|
| https://www.edilizia.com/guide/impermeabilizzare-piscina-supporto-giunti-rivestimento-prove/ | membrana sotto ceramica e mosaico, telo in PVC armato saldato in opera | fasi, rivestimenti, domande |
| https://www.immobiliare.it/news/economia/tasse-imposte-e-normative/costruire-una-piscina-in-giardino-ecco-gli-step-da-seguire-e-i-permessi-richiesti-51973/ | i permessi dipendono dal Comune | domanda «Serve un permesso?» |
| https://www.infobuild.it/approfondimenti/piscine-autorizzazioni-costruzione/ | autorizzazioni e impianti | metodo di lavoro |
| https://www.edilizia.com/azienda/wsp360-s-r-l/ | offerta su misura, manutenzione, ristrutturazione | assistenza e vasche esistenti |

## Concept

- **Apertura**: la vasca vista dall'alto, con salvagente, materassino e palla che galleggiano davvero: il puntatore o il dito increspa l'acqua e li spinge.
- **Scena forte**: il giardino in sezione si alza da sotto. Con lo scroll: picchetti, miniescavatore, ghiaia e magrone, ferro, cemento, mosaico, lastricato, acqua. Le quote seguono il punto esatto nel fotogramma.
- **Gesto**: quattro rivestimenti, ognuno renderizzato (il nuovo arriva con un'onda), e giorno/notte: si fa buio, sale la luna del marchio e si accendono i fari. Se il visitatore non tocca l'interruttore, la notte arriva da sola proseguendo.
- **Passaggi**: ci si tuffa nell'acqua e il blu diventa il foglio di progetto del calcolatore; una superficie d'acqua porta alle foto; il finale è il giardino di notte.
- **Calcolatore**: forma, misure con angolo trascinabile o cursori; litri, rivestimento, bordo e ore per riempirla. La scelta arriva nel modulo.
- **Carattere**: Kumbh Sans (OFL, `fonts/`), geometrico e tondo come la luna del marchio. Pesi 400–600.
- **Colori**: fondo `#eef6f7`, testo `#0d2b36`, accento `#0a7291`; corallo solo sulle maniglie, ripreso dal salvagente.

## Immagini

- **Render** Cycles, sorgenti in `scripts/v6-render/lunazzurra/`. 48 fotogrammi per lo schermo grande (`media/g/`) e 48 per telefono e tablet in verticale (`media/p/`, inquadratura propria), con trasparenza; più le otto immagini ferme per formato (quattro rivestimenti, giorno e notte).
- **Apertura**: `vasca-*.webp` è la vasca renderizzata senz'acqua, `mappa-*.png` la sua profondità; `acqua.js` aggiunge rifrazione, colore, caustiche e onde in WebGL. `alto-*.webp` è la versione ferma.
- **Foto Envato Elements** (licenza intestata a PISCINE LUNAZZURRA, 23/12/2026):

| File | Titolo | Autore | Link | Licenza |
|---|---|---|---|---|
| `agriturismo.webp` | aerial view of couple resting at swimming pool near villa in Italy | LightFieldStudios | https://app.envato.com/photos/f54b3804-0e0f-4ba6-bcd9-78ab6368d7a2 | 043f2703-c68c-4e63-8016-5348fa45c9aa |
| `casa.webp` | Modern Home with Swimming Pool on Sunny Day | halfpoint | https://app.envato.com/photos/f6d71249-5c52-49b2-bb17-67f23a07b755 | b789892f-f147-4dab-a311-d1ef6d87d8fc |

Nessun video, nessuna musica, nessuna immagine generata con l'AI.

## Tecnica

- `main.js` regia, `acqua.js` shader dell'apertura, `misure.js` calcolatore, `dati.js` testi e camera del render (serve ad agganciare le quote).
- `prefers-reduced-motion` (o `?fermo`): pagina completa con immagini fisse, scelta e notte comprese. `?subito` salta l'entrata.

## Verifiche (24/12/2026)

`scripts/test-sites.mjs --only=lunazzurra` passa. Provati in Chromium 1440×810, 1366×640, 1920×1080, 820×1180, 390×844, 390×664 e 360×740; mouse, tocco, tastiera e movimento ridotto; nessun errore in console né scorrimento orizzontale. Cartella: circa 15 MB, nessuna immagine sopra 400 KB.

**Non verificato**: telefoni veri, Safari e Firefox. Sul web è stata letta una sola azienda del settore, in estratto.
