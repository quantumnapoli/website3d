# Aestetica: versione completa con le schede di tutti gli espositori

Archivio della versione di `sites/aestetica/` in cui **tutte le 144 aziende** avevano la scheda completa
(storia, marchi con logo, contatti, sede), copiata dalle schede ufficiali di aestetica.it.

La versione pubblicata mostra la scheda completa di **un solo espositore** (Lakshmi); le altre usano lo stesso
modello con i soli dati dell'elenco (logo, padiglione, stand). Questa cartella serve per ripristinare tutto
quando il progetto passa dalla fase dimostrativa a quella di consegna.

## Contenuto

| Cosa | Dove |
|---|---|
| Testi, contatti, sede e marchi di tutti gli espositori (`window.AESTETICA_DETTAGLI`) | `dettagli.js` |
| Loghi dei 305 marchi (WebP, già ripuliti) | `marchi/` (da copiare in `sites/aestetica/media/marchi/`) |
| Dati grezzi estratti dal sito ufficiale | `dati/` (`ex26.json`, `details.json`, `ex26_logos.json`) |
| Script di estrazione e generazione | `scripts/` (`crawl.py`, `parse-ex.py`, `dl-brands.py`, `logos.py`, `gen-details.py`, `gen-data.py`) |
| Prima versione della scheda e della transizione (pagina separata) | `espositore.html`, `espositore.js`, `transizione.js` |

Il codice completo della versione precedente è anche nella cronologia git (commit `85793fb`).

## Ripristino

1. `cp archive/aestetica-schede-complete/dettagli.js sites/aestetica/dettagli.js`
2. `cp -r archive/aestetica-schede-complete/marchi/. sites/aestetica/media/marchi/`
3. `node scripts/sync-shared.mjs aestetica` e ripubblicare.

La scheda in `sites/aestetica/scheda.js` mostra da sola tutte le sezioni quando trova i dettagli di un'azienda.

## Rifare l'estrazione

Gli script leggono l'API WordPress di aestetica.it (`/wp-json/wp/v2/listings?anno=<id>`) e le schede
`aestetica.it/attivita/<slug>/`. Cloudflare blocca le richieste troppo ravvicinate: `dl-brands.py` e `logos.py`
aspettano 2 secondi tra un file e l'altro e si fermano se ricevono una pagina HTML al posto dell'immagine.
