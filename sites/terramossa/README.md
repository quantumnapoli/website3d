# Terramossa Ceramiche

Laboratorio di ceramica: piatti, tazze, vasi, piastrelle, servizi per ristoranti e corsi al tornio. Sito n. 13 della Collection Vol. 06. Settore: `home` (ceramica artigianale).

## Prompt del committente (testuale)

> Il tuo sito è il n. 13: slug `terramossa`, la ceramica (nome completo, scena e gesto di partenza in docs/COLLECTION-VOL6.md; nome da verificare sul web prima di partire). Nessun render finale: la coda è piena. Usa foto e riprese vere Envato (massimo 2 video e 3 foto: mani al tornio che alzano il vaso, smalti, pezzi finiti) e, se serve, WebGL. Scena forte: il tornio gira con lo scroll, il vaso vero cresce sotto le mani, poi entra nello smalto e ne esce colorato e lucido. Gesto: scegli forma e smalto e lo fai colare sul pezzo (trascina, dito, tastiera). Soffiolento ha già il gesto di gonfiare un vaso di vetro: qui si lavora sullo smalto, non sul soffio. Sezioni concrete: piatti, tazze, vasi, piastrelle, servizi per ristoranti, corsi al tornio, come si fa (terra, tornio, prima cottura, smalto, seconda cottura), cura e lavaggio, bottega, contatti dimostrativi. Colori vivi da smalto, moderno: niente beige rustico. Il committente detesta tutto ciò che sembra 3D da Blender o illustrazione in rilievo: se un oggetto non sembra vero, usa la foto. Caratteri da evitare perché già usati: Livvic, Quicksand, Rubik, Mona Sans.

## Concept

- **Apertura.** Il tornio vero visto dall'alto, enorme, che esce dai bordi e gira. Sopra ruotano sette tazze vere, ognuna con il suo smalto. Nome grande in basso a destra, frase in alto.
- **Scena forte.** Lo scroll accelera il tornio, entra nella ciotola e passa alla ripresa di lato: il vaso cresce sotto le mani. Lo smalto cola sulla ripresa e resta un vaso solo: prima cottura, bagno di smalto rosso, seconda cottura, lucido.
- **Gesto, «Adesso smaltalo tu».** Tre forme, otto smalti. Si tiene premuto o si trascina con il mouse, si tocca o si striscia di lato con il dito, si usano frecce e spazio da tastiera. Lo smalto cola, si somma, resta opaco e pallido; «Metti in forno» lo rende lucido e vivo. Con il dito, lo scorrimento verticale muove la pagina.
- **Piatti.** Rotolano come ruote; i cerchi del tornio si allargano nel giallo delle tazze.
- **Tazze.** Una giostra che si gira con mouse, dito, frecce o pulsanti.
- **Vasi e piastrelle.** Una parete che si posa da sola: toccandola si girano le piastrelle, e i vasi sul ripiano cambiano smalto.
- **Ristoranti.** Il cursore dei coperti calcola i pezzi, con il 10% di scorta.
- **Forme.** Pulsanti a tazza con il manico, menu appoggiato su una mensola.
- **Carattere.** Red Rose (OFL), pesi 400 e 500: tondi larghi e schiacciati, come ciotole.
- **Colori.** Cobalto `#1f3ee0`, celadon `#a9dcb4`, senape `#f6bd12`, rosso `#d9230f`, ottanio `#0c7f80`, celeste `#b7d5f4`, inchiostro `#11163a`, bianco `#f7f9fa`.

## Come sono fatte le immagini

- Tornio dall'alto: 101 fotogrammi, disco inseguito e tenuto al centro, ciclo chiuso in dissolvenza sui primi fotogrammi.
- Vaso che cresce: 108 fotogrammi, serie 1360×765 per schermi grandi e 500×810 per telefoni.
- Tazze, ciotole e vasi: foto vere scontornate con BiRefNet in locale (calcola solo la maschera).
- Vasi smaltati: la foto dà sagoma, ombre e riflessi; uno shader (`vaso.js`) aggiunge terra, biscotto, smalto e calore. I colori dello smalto sono ritagli delle ceramiche vere (`media/smalti.webp`). Nella bottiglia la parte bassa destra, coperta da un altro oggetto nella foto, è ricavata dal lato sinistro.
- Nessuno strumento generativo, nessun render, nessuna musica. Script in `scripts/v6-render/terramossa/`.

## Fonti e licenze (Envato, progetto «TERRAMOSSA CERAMICHE»)

| Contenuto | Autore | Licenza | Pagina |
|---|---|---|---|
| Foto «Minimalist Collection of Ceramic Vases on White Surface» | africaimages | cff423c3-df9a-44b0-ae74-d0a9a72dfcea | https://app.envato.com/photos/169cd02c-ae0a-4a54-986a-b362286fdfd6 |
| Foto «Colorful Ceramic Bowls Arranged in a Circular Pattern» | Fasci | ce6b1a40-a83d-430b-97e5-cf432d8e41ba | https://app.envato.com/photos/9a1519a3-dd1f-4dff-9825-30ccc704a7bb |
| Foto «Colorful Ceramic Bowls and Plates on White Background» | stockimagefactory | 9c4c181d-2e8e-4058-9034-4120ffeb1c02 | https://app.envato.com/photos/6d48e0b6-812f-417c-856a-db1c3c09259b |
| Video «Pottery Wheel Creating Vessel with Clay Art» | Wavebreakmedia | cf056992-de67-498f-80a4-3cd32c22db83 | https://app.envato.com/stock-video/7b32e13c-eeab-4a56-902d-22aad3671e9a |
| Video «Potter Shaping Clay into a Vessel on Wheel» | Egoreichenkov | 1329df02-469c-426e-a29c-a3fb1e9e028f | https://app.envato.com/stock-video/fb926126-af15-4a6f-a527-4ee7148f8765 |

## Dati

- **Nome**: cercato sul web il 24/12/2026, nessuna ceramica «Terramossa» fra i risultati (i più vicini: Terratinta, Terrami, Terrapintada). Non è una verifica nel registro dei marchi.
- **Processo e cura**: conoscenza generale del settore (circa 1000 gradi la prima cottura, circa 1240 la seconda per il gres). Da confermare con chi produce, soprattutto lavastoviglie, microonde e forno.
- **Esempi da sostituire**: misure dei vasi e delle piastrelle, durata dei corsi, campione per i ristoranti, scorta del 10%, tornio in vetrina. Mancano prezzi, indirizzo, telefono e orari: li fornisce il cliente.
- Il modulo è dimostrativo e non invia nulla.

## Verifica

- [x] Prima schermata: attività, tornio, tazze e frase concreta
- [x] Schermate guardate a 1440×810, 1366×640, 1920×1080, 820×1180 e 390×844
- [x] Smaltatura provata con mouse, dito e tastiera; tazze, piastrelle, coperti, menu e modulo provati
- [x] Movimento ridotto: pagina completa e ferma, il gesto resta. Senza WebGL: foto del vaso finito
- [x] Nessuno scroll orizzontale, nessun errore in console
- [x] `check-video.sh`: la ripresa dall'alto passa
- [ ] `check-video.sh`: la ripresa di lato non ha tagli né dissolvenze, ma lo script segnala salti fra 0,24 e 0,32 s. Il sito usa solo il tratto da 5,6 s in poi, che non contiene salti segnalati
- [ ] `scripts/test-sites.mjs`: non eseguito, serve la voce in `sites.json`
- [ ] Fluidità su telefoni veri (provata solo in Chromium senza scheda grafica)
- [ ] Dati reali del cliente
