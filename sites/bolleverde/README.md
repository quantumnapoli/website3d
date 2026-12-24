# Saponificio Bolleverde

Collection Vol. 06, n. 18, slug `bolleverde`. Marchio di fantasia, sito dimostrativo (`noindex`, nota nel footer).

## Prompt del committente (testuale)

> Il tuo sito è il n. 18: slug `bolleverde`, il saponificio (nome completo, scena e gesto di partenza in docs/COLLECTION-VOL6.md; nome da verificare sul web prima di partire). Coda dei render piena: massimo 10 fotogrammi finali, preferibilmente zero. Usa WebGL per bolle di sapone vere (pellicola iridescente, riflessi, deformazione, scoppio credibile) e foto o una ripresa vere Envato (saponette, schiuma, olio versato, erbe, agrumi). Scena forte: una bolla enorme si gonfia con lo scroll, dentro si vede il sapone e la sezione dopo, poi scoppia e lo spazio cambia colore. Gesto: soffiare le bolle e scoppiarle, ognuna lascia un profumo o apre un sapone (mouse, dito, tastiera). Sezioni concrete: saponi, come nascono (olio, soda, stagionatura, detto con correttezza), quale per la tua pelle senza promesse sanitarie, ricariche, laboratorio, per hotel e negozi. Fresco, colorato, moderno: niente stile erboristeria marrone, niente font calligrafici. Un'altra agente sta facendo il vetro soffiato (`soffiolento`, gesto «tieni premuto e soffia»): distinguiti nel gesto e nella scena.

Riga della collezione (`docs/COLLECTION-VOL6.md`): «SAPONIFICIO BOLLEVERDE | Saponi | Il blocco si taglia in saponette | Fa le bolle».

## Concept

- **Apertura**: una bolla enorme sale dal bordo inferiore con dentro i saponi veri. La sua pellicola taglia le lettere del nome: bianche fuori, verde scuro dentro.
- **Scena forte**: scorrendo la bolla si gonfia, dentro si vede il mondo successivo (sapone, frutto, testo), poi si buca e lo spazio prende il suo colore. Si ripete per cinque saponi.
- **Gesto**: si passa l'anello e nascono le bolle; si scoppiano. I primi tre profumi liberati diventano gli strati del proprio sapone, che precompila il modulo. Mouse, dito, pulsanti da tastiera.
- **Come nascono**: olio (ripresa vera legata allo scroll), soda, colata, taglio del blocco a filo, sei settimane all'aria.
- **Forme**: pulsanti a saponetta che si consumano, menu di sette bolle in colonna a destra, passaggi con bolle del colore nuovo che salgono e si uniscono.
- **Colori**: sfondo `#00804a`, testo `#ffffff` / `#07311f`, accento `#ffd02e`; poi `#2352dd`, `#ff8350`, `#00727a`, `#ff86ab`, `#cbb9ff`, `#8fdcf5`, `#eef9ef`.
- **Carattere**: Rubik variabile, pesi 300 e 500 (OFL, `fonts/LICENSE-rubik.txt`).

## Tecnica

`bolle.js` è WebGL2 senza librerie: colori d'interferenza, due facce della pellicola, finestre riflesse, foro che si allarga, gocce. Un canvas trasparente sta sopra i «mondi» HTML, ritagliati con la stessa sagoma della bolla. Con `prefers-reduced-motion` o senza WebGL la pagina è completa con immagini fisse e sei pulsanti al posto dell'anello.

## Materiali (Envato Elements, progetto «Saponificio Bolleverde», 24/12/2026)

| Titolo | Autore | Uso | Licenza |
|---|---|---|---|
| [Colorful Handmade Soap on a Blue Background](https://app.envato.com/photos/86880449-0f3d-4413-8458-221bc00a54c3) | furmanphoto | i sei saponi, scontornati | 7809b384-3a71-4886-a5dc-05b29895728f |
| [Crafting Handmade Soap with Natural Lavender Scent](https://app.envato.com/photos/9b65cd6d-7345-4ab1-91e5-2c56c02ac98a) | IrynaKhabliuk | laboratorio | 2629d959-fa7c-4b7e-ba55-ef8c99e33a01 |
| [Citrus Fruit Still Life on a White Background](https://app.envato.com/photos/478a13ee-1f92-40f5-bcce-4a32bf537197) | Chatham172 | agrumi e foglie, scontornati | 58130860-5ea2-42f4-83a1-4e1d12485034 |
| [Pouring Olive Oil 19](https://app.envato.com/stock-video/61e65c67-982b-42b5-aa86-adfa950b2c77) (video) | vagoart | 36 fotogrammi dell'olio | 331b261d-3fcd-4c6d-8ad6-b105600275d8 |

I flaconi (`media/ricariche.webp`) sono un'immagine Blender (Cycles, 700×630, 12 campioni). Script in `scripts/v6-render/bolleverde/`. Niente musica, niente immagini generate con l'AI.

## Ricerche

- Nome: cercato «Bolleverde saponificio sapone» il 24/12/2026, nessun omonimo trovato nel settore. Non è una verifica nel registro marchi.
- Settore (letti solo i risultati di ricerca, non le pagine intere): https://www.aroma-zone.com/it/page/la-scheda-tecnica-saponificazione-a-freddo , https://e-circles.org/Companies/la-saponaria , https://www.lineacortesia.it/en/courtesy-line/saponi/

## Verifiche

- `node scripts/test-sites.mjs --only=bolleverde`: PASS.
- Schermate a 1440×810, 1366×640, 1920×1080, 820×1180, 390×844: nessuno scroll orizzontale, nessun errore in console.
- Gesti provati con mouse, tocco e tastiera fino al modulo precompilato; movimento ridotto a 1440 e 390.
- Browser di prova con WebGL software: fluidità non misurata su dispositivi veri.

## Da completare per un cliente vero

Ricette, ingredienti, formati, date del laboratorio e contatti sono esempi. Il modulo non spedisce nulla. Le etichette dei cosmetici e la loro notifica vanno curate dal produttore.
