# VELMARA GIOIELLI

## Prompt del committente

Collection Vol. 06, n. 2 (`docs/COLLECTION-VOL6.md`), testuale: «Fai tutti i nomi, fai tutti quelli nuovi: piscine, gioielli, birrificio, serramenti, padel. Vai, falli tutti e 36.»
Scheda: laboratorio orafo; scena forte «dal lingotto fuso all'anello con la pietra»; gesto «sceglie metallo e pietra, gira l'anello».

## Dati

- **Marchio**: di fantasia. Nessun prezzo, indirizzo, premio, certificazione o recensione.
- **Settore**: gioielleria su misura (anelli di fidanzamento, fedi, verette, rimessa a modello).
- **Nome**: cercato il 23/12/2026, nessun «Velmara» fra i gioiellieri trovati. **Attenzione**: esiste *Velmar* (velmar.com), che vende anelli. Una lettera di differenza: prima di un uso reale serve la verifica nel registro dei marchi.
- **Frase della hero**: «Anelli su misura, fusi e incastonati a mano».

## Concept

Una sola ripresa: grani d'oro nel crogiolo, fusione, colata attorno al fuso, fede grezza, spazzola di cotone, castone, pietra. L'ultimo fotogramma diventa il configuratore: l'anello è già lì, nella stessa posizione, e si può girare.

- **Palette**: salvia chiara, verde bottiglia, argilla; accento arancio del metallo caldo. Niente oro su nero.
- **Carattere**: Tenor Sans (OFL, `fonts/OFL.txt`), un solo peso: i tratti si assottigliano e si allargano come il gambo di un anello.
- **Apertura**: anello che ruota di pochi gradi con il puntatore (17 pose), pietre sciolte su più piani.
- **Gesto**: metallo (3) e pietra (4) con varianti renderizzate; si gira trascinando, con il dito o con le frecce (Home torna all'inizio).
- **Sezioni**: lavorazione, configuratore, lavori su un unico ripiano, come lavoriamo (si entra da un cerchio che si apre), misura del dito, appuntamento con il riassunto dell'anello composto.

## Tecnica

- Render Cycles, sorgenti in `scripts/v6-render/velmara/` (vedi il README lì). Pietre: poliedri tagliati piano per piano (brillante completo di stelle, chiglie e mezzi padiglioni; smeraldo a gradini) con indice di rifrazione, dispersione e assorbimento.
- `media/g` 1280×720 e `media/p` 608×1080 (telefono e tablet in verticale): 64 e 48 fotogrammi più il fondale vuoto (064 e 048). `media/giro/<nome>`: 24 pose su 180° (l'anello è simmetrico, le altre 180° sono uguali), metallo e pietra in strati separati: 7 serie danno 12 combinazioni.
- `main.js` regia, `dati.js` testi. Nessun WebGL. `?fermo` mostra la versione con movimento ridotto, `?subito` salta l'entrata.

## Settore

Pagine lette solo come risultati di ricerca, per il lessico e le sezioni che ci si aspetta: https://www.ferrogioielli.com/en-eu/pages/atelier-orafo , https://www.matrimonio.com/fedi-nuziali/mio-oro-laboratorio-artigianale-orafo--e157307 , https://www.matrimonio.com/articoli/10-cose-da-sapere-sulle-fedi--c5667

| Cosa comunica il settore | Cosa facciamo noi |
|---|---|
| Fedi, solitari, trasformazione di gioielli di famiglia | Le stesse voci, su un ripiano unico che scorre |
| Ascolto, disegno, prova, consegna | Quattro passaggi sulla foto del banco |
| Guida alla misura | Strumento: circonferenza in mm meno 40 |

Nozioni usate, comuni e generiche: l'oro 750 fonde attorno ai 900 °C; la misura italiana è la circonferenza interna in mm meno 40; durezza e fragilità delle pietre.

## Licenze

| Elemento | Autore | Link | Licenza |
|---|---|---|---|
| «Crafting Gold Ring with Gemstone, Jewelry Making» (foto, `media/banco.webp`) | Sun-Shock | https://app.envato.com/photos/5284dcfc-5e4a-449c-b122-35f12c6a9139 | Envato Elements, progetto VELMARA GIOIELLI, id 5d3a5554-5c34-47ed-ad65-4ce5b3eb0822 |

## Verifiche

Con Playwright (il sito non è in `sites.json`, quindi senza `scripts/test-sites.mjs`): 1440×810, 1366×640, 1920×1080, 820×1180 e 390×844, nessuno scroll orizzontale, nessun errore in console o file mancante. Provati trascinamento con mouse e con tocco, scorrimento verticale sopra l'anello, frecce, scelta di metallo e pietra, cursore della misura, modulo, movimento ridotto. Peso totale circa 11 MB, nessuna immagine oltre 400 KB.
Non provato: telefono vero, Safari, Firefox, lettore di schermo, fluidità misurata su macchine lente.
