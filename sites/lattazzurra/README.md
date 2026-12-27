# Conserve Lattazzurra

Collection Vol. 06, n. 11, slug `lattazzurra`. Marchio di fantasia, sito dimostrativo (`noindex`, nota nel footer).

## Prompt del committente (testuale)

> Il tuo sito è il n. 11: slug `lattazzurra`, le conserve di pesce (nome completo, scena e gesto di partenza in docs/COLLECTION-VOL6.md; nome da verificare sul web prima di partire). Nessun render finale: la coda è piena. Usa foto e riprese vere Envato (massimo 2 video e 3 foto: banco di pesci, acciughe, sgombri, tonno, latta aperta) e WebGL per acqua, pesci e luce. Scena forte: un banco di pesci argentati nuota nello schermo, segue lo scroll e si compone ordinato dentro la latta aperta. Gesto: apri la latta arrotolando il coperchio (trascina, tocca, tastiera) e dentro trovi il prodotto. Sezioni concrete: alici, sgombro, tonno, sarde, sughi; come si lavora (pesca, sale, olio, attesa), come si legge l'etichetta, abbinamenti e ricette brevi, confezioni regalo, negozi e ristoranti, contatti. Colori forti da latta illustrata moderna, grafica netta. Attenzione: il committente ha già bocciato una vecchia lattina 3D dicendo che «fa cagare» e detesta l'aspetto Blender: la latta dev'essere una foto vera o sembrarlo del tutto. Nessuna certificazione o zona di pesca inventata. Caratteri da evitare perché già usati: Livvic, Quicksand, Rubik.

Riga della collezione (`docs/COLLECTION-VOL6.md`): «LATTAZZURRA | Conserve di pesce | La scatoletta si apre e mostra gli strati | Tira la linguetta».

## Concept

- **Apertura**: latta vera fotografata dall'alto, enorme al centro su corallo, con stampa azzurra e coperchio mezzo arrotolato. Le alici le nuotano davanti e dietro.
- **Scena forte**: il mare sale, il banco segue lo scroll, il mare scorre via verso l'alto e i pesci si mettono in fila nella latta. Poi sale, olio, coperchio.
- **Gesto**: si arrotola il coperchio con mouse, dito (lo scorrimento verticale resta libero) o tastiera (frecce, Home, Fine, Invio, Spazio). Cinque latte, cinque interni.
- **Forme**: menu = cinque latte impilate viste di lato; pulsanti con l'anello della linguetta. Passaggi: metallo che si srotola, olio che cola, fila di alici, lembo rosa che scopre il mare.
- **Colori**: sfondo `#ff5b3a`, testo `#0b1a4a`, accento `#1677ff`; poi `#ffd02e`, `#ffb6cb`, `#17b99e`, `#1459d9`, `#0b5d57`.
- **Carattere**: Blinker 400 e 600 (OFL, `fonts/LICENSE-blinker.txt`).

## Tecnica

- `scena.js` (Three.js): la latta è divisa in strati fotografici (bordo, fondo, coperchio, anello). Il coperchio è una striscia che si arrotola a spirale. I pesci vengono da otto alici fotografate e si piegano nello shader. Acqua, olio, sale, ombre e riflessi sono calcolati; il banco sullo sfondo è una ripresa vera.
- `main.js`: regia legata allo scroll, gesto, ricette, scatola regalo, modulo dimostrativo. `dati.js`: testi dei prodotti e delle ricette.
- Le grafiche sulle latte sono disegni vettoriali originali, stampati sopra la foto del metallo.
- Con `prefers-reduced-motion` o senza WebGL la pagina è completa con immagini fisse.
- Nessun render Blender, nessuna immagine generata con l'AI, niente musica. Script in `scripts/v6-render/lattazzurra/`.

## Materiali (Envato Elements, progetto «Lattazzurra», 24/12/2026)

| Titolo | Autore | Uso | Licenza |
|---|---|---|---|
| [Shiny Fresh Anchovies Isolated on White Background](https://app.envato.com/photos/692c998d-92d8-44e0-9041-1a60d8dc6bbf) | picturepartners | i pesci | 212f7dcf-e2f6-40d6-9906-c960f881bf1b |
| [Close up of Silver Metal Food Can](https://app.envato.com/photos/6360b261-5dc9-449a-870a-1afd8eee84dd) | ivankmit | latta, coperchio, anello | 6a126d6e-4241-4a7f-a183-06374a7ee0d3 |
| [Assorted Canned Seafood on Gray Surface](https://app.envato.com/photos/4cb9eced-0af8-4498-9383-a038d4462857) | antoninavlasova | interni di sgombro, tonno, sarde, sughi | 26523684-53eb-4124-8691-9a8164c98b49 |
| [Massive School of Fish Swimming in Sunlit Blue Ocean Water](https://app.envato.com/stock-video/b24b2dd0-03d1-4d3d-a28c-4456266c5d76) (video) | BlackBoxGuild | mare | 03194809-f133-4f56-891a-d4d88261da84 |
| [Olive Oil Being Poured on Toast Slices](https://app.envato.com/stock-video/b017c987-82c2-493e-9563-2b2d6a414197) (video) | stockfilmstudio | ricette | f7c415ed-89f4-433e-90b4-73ffa0d986c2 |

I due video passano `scripts/check-video.sh` (piano sequenza, nessun taglio).

## Ricerche

- Nome: cercato «Lattazzurra» il 24/12/2026, nessun omonimo trovato nel settore. Non è una verifica nel registro marchi.
- Settore (letti solo i risultati di ricerca, non le pagine intere): https://www.gamberorosso.it/notizie/alici-conservate-le-etichette-da-non-perdere , https://italysegreta.com/it/pesce-conservato-larma-segreta-dei-cuochi-italiani/ , https://www.gamberorosso.it/notizie/rubriche/classifiche/20-alici-sottolio-artigianali-migliori/

## Verifiche

- Playwright a 1440×810, 1366×640, 1920×1080, 820×1180, 390×844: nessun errore in console, nessuno scorrimento orizzontale.
- Provati: trascinamento con mouse e dito, tocco, tastiera, scorrimento partendo dalla latta, cambio prodotto, etichetta, ricette, scatola regalo, modulo, movimento ridotto.
- `scripts/test-sites.mjs --only=lattazzurra`: superato.
- Non provato: telefoni e schede grafiche reali (fluidità), Safari e Firefox, lettori di schermo.

## Da completare con un cliente vero

Prodotti, pesi, ingredienti e valori reali, zona di cattura, prezzi, sede, contatti, invio del modulo, informativa sulla privacy. Le foto dei prodotti sono di repertorio: vanno sostituite con le latte vere.
