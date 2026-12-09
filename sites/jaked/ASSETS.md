# Jaked — Asset manifest

Stato di ogni asset della demo. La stessa tabella, in forma di dati, è in `data/manifest.js`.

- **Ufficiale**: materiale fornito da Jaked (presentazione `PRESENTAZIONE__JAKED-_22-06.pdf`), solo ritagliato o
  scontornato.
- **Generato**: prodotto con Higgsfield (MAGI-2 per i video, keyframe immagine per i primi fotogrammi). Nessuna
  persona reale, nessun volto degli atleti ICON, nessun marchio o scritta nei frame.
- **Procedurale**: modello 3D scritto in codice (Three.js), prototipo dichiarato, da sostituire con i file ufficiali.
- **Provvisorio**: dato o testo in attesa di conferma da Jaked.

## Brand

| Asset | File | Stato | Note |
|---|---|---|---|
| Wordmark Jaked | `media/brand/logo-white.png`, `.webp` | Ufficiale | estratto dalla pagina 1 del PDF, usato come maschera CSS (prende il colore dell'header) |
| Palette | `style.css` (`:root`) | Dal brief | Navy #0B1120, Abyss #030609, Blue #008CFF, Cyan #35D9FF, Orange #F36B10, Ice #F4F7FA, Titanium #87939F |
| Font | Big Shoulders Display, Manrope, JetBrains Mono (Google Fonts) | Scelta di progetto | da sostituire con il font istituzionale se Jaked lo fornisce |

## Video (scrub allo scroll, all-intra 24 fps)

| Clip | Desktop | Mobile | Durata | Stato |
|---|---|---|---|---|
| hero-a · atleta sul blocco | `media/hero-a.mp4` 1280×720 | `media/hero-a-mobile.mp4` 960×540 | 8,1 s | Generato |
| hero-b · tuffo e sott'acqua | `media/hero-b.mp4` | `media/hero-b-mobile.mp4` | 6,0 s | Generato |
| hero-c · push-in sul tessuto | `media/hero-c.mp4` | `media/hero-c-mobile.mp4` | 6,2 s | Generato |
| end-water · mare aperto | `media/end-water.mp4` | `media/end-water-mobile.mp4` | 8,1 s | Generato |
| end-bike · strada costiera | `media/end-bike.mp4` | `media/end-bike-mobile.mp4` | 7,1 s | Generato |
| end-run · sentiero | `media/end-run.mp4` | `media/end-run-mobile.mp4` | 6,2 s | Generato |

Ogni clip ha il suo `-poster.jpg`. Le tre clip di ogni sequenza sono un piano sequenza unico (start frame = ultimo
fotogramma della clip precedente); i passaggi tra sequenze diverse sono match cut in WebGL. Dettagli, scarti e crediti
nel README del sito, sezione Video. Pesi: desktop 13,5 MB in totale, mobile 8,3 MB; si caricano solo le clip della
sequenza in corso e quella successiva.

## Fotografie

| Asset | File | Stato | Dove |
|---|---|---|---|
| Team ICON (scontornato) | `media/official/icon-team-cutout.webp` | Ufficiale | sorgente delle quattro figure; scontorno con Higgsfield |
| Figure ICON separate | `media/official/icon-carolina.webp`, `icon-giulio.webp`, `icon-domenico.webp`, `icon-fabio.webp` | Ufficiale (derivato) | ICON, una per atleta. Ritagliate dalla foto di gruppo sulla stessa tela 660×993: sovrapposte la ricompongono identica (nessun pixel perso o doppio). Ordine da sinistra confermato dal committente: Carolina, Giulio, Domenico, Fabio |
| Team ICON (originale) | `media/official/icon-team.webp` | Ufficiale | menu (voce ICON) |
| Corsie della piscina | `media/official/pool-lanes.webp` | Ufficiale | ICON, piano di fondo |
| Racing kneeskin | `media/official/racing-kneeskin.webp` | Ufficiale | menu (voce Racing & Swimming), fallback showroom |
| Racing cap, Swimming | `media/official/racing-cap.webp`, `swimming-orange.webp`, `swimming-geometric.webp` | Ufficiale | non usate nella demo: riferimento per colori e pattern delle varianti |
| Tessuto J-LAB | `media/official/jlab-textile.webp` | Ufficiale | menu (voce J-LAB), fallback J-LAB |
| Gocce J-LAB | `media/official/jlab-drops.webp` | Ufficiale | fallback J-LAB |
| Open water | `media/official/openwater-athlete.webp` | Ufficiale | card Open Water, menu (voce Beyond the Pool) |
| Triathlon | `media/official/endurance-collage.webp` | Ufficiale | card Triathlon (inquadrata sulla partenza) |
| Jaked Experience | `media/official/exp-swimcamp.webp`, `exp-cap.webp`, `exp-coaches.webp`, `exp-team.webp` | Ufficiale | Experience |
| Ritratti individuali ICON | — | **Mancante** | servono foto autorizzate di Marcialis, Acerenza, Molinari, Scozzoli |

## Modelli 3D

| Modello | Codice | Stato | Sostituzione |
|---|---|---|---|
| Kneeskin da gara | `models/suit.js` (`kind: 'kneeskin'`) | Procedurale | GLB ufficiale → `manifest.models.kneeskin.glb` |
| Jammer da gara | `models/suit.js` (`'jammer'`) | Procedurale | idem |
| Costume da allenamento | `models/suit.js` (`'training'`) | Procedurale | idem |
| Occhialini (vista esplosa) | `models/gear.js` `buildGoggles` | Procedurale | GLB con parti separate (lenti, guarnizioni, ponte, cinturino) |
| Cuffia | `models/gear.js` `buildCap` | Procedurale | GLB |
| Pull buoy | `models/gear.js` `buildPullBuoy` | Procedurale | GLB |
| Trama tessile | `models/weave.js` | Procedurale | resta procedurale; se J-LAB fornisce scansioni o micrografie si usano come riferimento |
| Gocce | `scenes/jlab.js` | Procedurale | — |
| Texture di stampa (tinta unita, geometrico, flow lines) | `models/textures.js` | Procedurale | pattern ufficiali delle collezioni |

## Dati e testi

| Dato | Dove | Stato |
|---|---|---|
| Gli 8 prodotti dello showroom | `data/products.js` | **Ufficiale** (jaked.com, 8 dicembre 2026): uno per ciascun prodotto della presentazione |
| Nomi, prezzi di listino, colori, taglie, link | `data/products.js` | **Ufficiale**: dal feed `https://jaked.com/products.json`; da riallineare prima della pubblicazione |
| Descrizioni e hotspot dei prodotti | `data/products.js` | Sintesi delle descrizioni ufficiali; l'inglese è una nostra traduzione. Il "+25%" dei JKOMP è citato come dato Jaked |
| Tinte a schermo e ambienti dello showroom | `data/products.js` (`hex`, `env`) | **Regia**: approssimano il nome del colore, non sono codici ufficiali |
| Testi J-LAB | `index.html` | Solo affermazioni della presentazione; nessun dato scientifico |
| Bio, risultati, citazioni degli atleti | ICON | **Provvisorio**: "In approvazione Jaked" |
| Negozi (diretti, affiliati, outlet, corner) | `data/content.js` | Dalla presentazione; indirizzi completi solo dove presenti |
| Posizioni dei negozi sulla mappa | `data/content.js` (`ll`) | **Indicative**: centro del comune (geografia pubblica), non l'indirizzo del negozio; dichiarato in pagina |
| Contorno dell'Italia a particelle | `data/italy-dots.js` | Natural Earth 1:50m, pubblico dominio (naturalearthdata.com), campionato in punti |
| Jaked Experience × Nuotopiù | `index.html` | Dalla presentazione |
| Contatti e wholesale | `index.html` | Dalla presentazione; il link porta a jaked.com |
| Fatturato e dati economici della presentazione | — | Esclusi: riservati |

## Da ricevere da Jaked

1. GLB ufficiali dei prodotti (almeno kneeskin, jammer, occhialini), con materiali e parti separate per l'esploso.
2. Foto prodotto ufficiali degli 8 articoli (`cdn.shopify.com` non è raggiungibile dal container) e conferma della scelta degli articoli.
3. Ritratti individuali autorizzati e testi approvati degli atleti ICON.
4. Font istituzionale e versione vettoriale del logo.
5. Eventuali dati J-LAB pubblicabili (test, materiali) da usare al posto delle visualizzazioni illustrative.
