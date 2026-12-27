# Tendalucciola

Glamping in tende a campana tra il prato e il bosco. Sito n. 32 della Collection Vol. 06. Settore: `travel` (ospitalità all'aperto).

## Prompt del committente (testuale)

> Il tuo sito è il n. 32: slug `tendalucciola`, il glamping (nome completo, scena e gesto di partenza in docs/COLLECTION-VOL6.md; nome da verificare sul web prima di partire). NESSUN render finale Cycles: la coda è piena. Usa foto e una ripresa vere Envato (tenda a campana illuminata, prato, bosco, interni, colazione, falò), scontornate su più piani di profondità. Scena forte: la giornata scorre con lo scroll nello stesso posto, dal mattino alla notte, e quando fa buio si accendono la tenda e le lucciole. Gesto: accendere le lucciole o le luci col passaggio del dito o del mouse (anche tastiera) fino a illuminare il campo. Attenzione: nella collezione c'è già Planetario Voltastella (cielo stellato vero, notte che scorre, fondo scuro): non ripetere le stelle né la sua barra delle ore; la tua apertura è diurna, verde e luminosa. Sezioni concrete: tende e posti letto, cosa trovi dentro, colazione, cosa fare intorno, come arrivare, richiesta di disponibilità dimostrativa.

## Concept

- **Apertura.** Mattino nel bosco: la tenda bianca al centro, il nome scritto lungo i due spioventi del tetto. Raggi, foschia, foglie e semi si muovono su piani diversi.
- **Scena forte.** Lo stesso posto passa da mattino a giorno, sera e notte. La foto viene riaccesa in tempo reale, senza dissolvenze tra foto diverse. Poi la porta della tenda si apre e una ripresa vera, un solo piano sequenza, porta fino al letto.
- **Gesto.** Al buio si passa il mouse o il dito sul prato e le lucciole si accendono. Ognuna illumina l'erba vera intorno a sé, si accendono le lettere del nome e, a metà, la tenda. Con la tastiera c'è il pulsante «Accendine qualcuna». Lo scroll resta libero e completa da solo le luci.
- **Passaggi.** La porta si apre dal letto sulla colazione, un campo di punte di tende si monta sul bordo, l'erba vista di lato diventa il campo visto dall'alto.
- **Sezioni.** Cosa c'è dentro, colazione (ogni cosa si solleva dal tavolo), tende e letti in scala per 1-6 persone, il posto dall'alto con arrivo e cose da fare, date su un calendario di lampadine.
- **Carattere.** Livvic (OFL), pesi 400 e 500: terminali smussati, da tela e corda.
- **Colori.** Verde prato `#cfe88f`, bosco `#16351f`, notte `#07120c`, tela `#fdfaf0`, ambra `#ffb52e`, lucciola `#d9ff5c`.

## Come sono fatte le immagini

- Tenda, pedana, prato e bosco: una foto scontornata su piani (bosco, campo, erba davanti, fronde). La luce è uno shader WebGL scritto a mano in `scena.js`, senza librerie. Senza WebGL restano le foto fisse, con una velatura scura e la foto della tenda accesa per la notte.
- Tenda accesa: seconda foto, della stessa serie, deformata per combaciare con la prima.
- Interno: 56 fotogrammi della ripresa, usati dal fuori al dentro (la ripresa originale esce dalla tenda).
- Mappa dall'alto: foto aerea vera di prato, bosco e stagno (nadirale). Aggiunti con Python e OpenCV solo tende, casa, falò, sentieri e ghiaia; sentieri e strada seguono in parte quelli già presenti nella foto.
- Il marchio del produttore sulla tela è stato tolto.
- Nessun render Cycles, nessuno strumento generativo. Script in `scripts/v6-render/tendalucciola/`.

## Fonti e licenze (Envato, progetto «TENDALUCCIOLA»)

| Contenuto | Autore | Licenza | Pagina |
|---|---|---|---|
| Foto «Glamping Tent and Chairs in Wooded Campsite» | frimufilms | 87f77ada-da70-42c5-b1ff-4a87c613be8f | https://app.envato.com/photos/953f29c4-7a65-4e6b-b686-d21e536dcd85 |
| Foto «Glamping Tent Glowing at Night in Tranquil Forest» | frimufilms | eff71e04-21c0-4ffd-b0dd-dbd1e0cea5b4 | https://app.envato.com/photos/8ad5bd2e-94c3-4e41-bbd2-3bd8ec350682 |
| Foto «Croissants Oranges and Coffee on Rustic Wooden Table» | monkeybusiness | 124dd0bd-50b6-4a3f-a05d-93195686d9ad | https://app.envato.com/photos/5d83d6e9-4078-4dbe-9512-72f59107e240 |
| Foto «Aerial view of green forest and river» | WildMediaSK | 2bf50b70-29fc-49e5-a497-b2e122049bc3 | https://app.envato.com/photos/8d29999c-f2cb-4ebc-a110-53927ee5497f |
| Video «Glamping Tents Illuminated at Night in Nature» | frimufilms | 2cc2c848-d6f1-4b95-ab72-ea0b69152829 | https://app.envato.com/stock-video/036498f3-bc60-4f98-adbe-4bf93a20d954 |

Musica: nessuna.

## Dati

- **Nome**: cercato sul web il 24/12/2026, nessun glamping con questo nome fra i risultati. Non è una verifica nel registro dei marchi.
- **Lucciole tra maggio e luglio**: dai riassunti dei risultati di ricerca di centrometeoitaliano.it, 3bmeteo.com e focus.it. Le pagine intere non sono state lette.
- **Tipici del settore, da confermare**: diametri di 4, 5 e 6 metri e altezze di 2,5, 3 e 3,5 metri delle tende a campana.
- **Esempi**: dotazioni, colazione, servizi alla casa, tempi a piedi, stagno, sentiero, falò (il luogo della foto aerea non è quello di un campeggio reale), mesi di apertura. Mancano prezzi, indirizzo, telefono ed email: li fornisce il cliente.
- Il calendario non mostra date occupate e il modulo non invia nulla.

## Verifica

- [x] Prima schermata: attività, prodotto e frase concreta
- [x] Desktop 1440×810, 1366×640, 1366×700, 1920×1080; tablet 820×1180; telefono 390×844
- [x] Gesto con mouse, tocco e tastiera; lo scroll resta libero
- [x] La sequenza va dal fuori al dentro; `check-video.sh`: piano sequenza
- [x] Movimento ridotto: pagina completa a immagini fisse
- [x] Nessuno scroll orizzontale, nessun errore in console, obiettivi di tocco da 44 px
- [x] `scripts/test-sites.mjs --only=tendalucciola`: superato
- [ ] Fluidità su telefoni veri: provata solo in emulazione. Se i fotogrammi rallentano, la risoluzione della scena si abbassa da sola
