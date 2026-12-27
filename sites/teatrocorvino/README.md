# Teatro Corvino (Vol. 06, n. 33)

- **Slug**: `teatrocorvino`
- **Settore**: teatro (`theatre`)
- **Marchio**: di fantasia. Una ricerca sul web del nome esatto non ha dato teatri omonimi (simile: Teatro Corvetto, Milano). Non è una verifica nel registro marchi.
- **Stato**: dimostrativo, `noindex`, nota nel piè di pagina, nessun link esterno.

## Prompt del progetto (testuale)

Dal documento di collezione (`docs/COLLECTION-VOL6.md`):

> TEATRO CORVINO | Teatro | Il palcoscenico cambia scena a vista | Apre il sipario e muove le quinte

Dal compito assegnato:

> Usa WebGL per il sipario di stoffa e le luci (stoffa credibile, con peso e pieghe vere, non sagoma) e foto o una ripresa vere Envato (velluto, platea, ballerini o attori in scena, quinte, corvo). Scena forte: il sipario si apre con lo scroll e dietro cambiano le scenografie, una per spettacolo, con luci e quinte che scendono e salgono su più piani. Gesto secondo il documento oppure uno migliore motivato (mouse, dito, tastiera). Sezioni concrete: stagione con date segnaposto dichiarate, prosa, danza, bambini, scelta del posto in pianta con vista dal posto, abbonamenti, visita dietro le quinte. Niente stile teatro d'epoca polveroso, niente oro e bordeaux scontati, niente caratteri ornamentali: contemporaneo, coloratissimo, sorprendente. Titoli e compagnie di fantasia (nessuna opera attribuita a persone reali viventi). Non alterare volti o corpi.

## Concept

La pagina è un palcoscenico. Un corvo vero sta in proscenio davanti a un sipario di velluto blu con il nome dipinto sulla stoffa. Il sipario si apre e dietro ci sono quattro scenografie di legno dipinto, una per spettacolo, con dentro figure vere: un attore, una danzatrice, il corvo in barca. I pezzi scendono dalla soffitta o entrano di lato, e quelli vecchi escono mentre entrano i nuovi.

1. **Apertura**: nome sulla stoffa, frase concreta, corvo con la sua ombra sul velluto.
2. **Quattro scene a vista**: Piove in salotto (prosa), Giallo a mezz'aria (danza), Il corvo va al mare (bambini), Il bosco a testa in giù (prosa). Il testo sta sul pavimento del palco.
3. **Stagione**: un fondale giallo scende dall'alto. Sette titoli, filtri per genere, date dichiarate segnaposto.
4. **Scelta del posto**: si passa in platea. Pianta di 12 file più galleria; la vista cambia con la poltrona scelta.
5. **Abbonamenti**: due quinte si chiudono di lato. Gli spettacoli scelti diventano biglietti a ventaglio. Nessun prezzo.
6. **Dietro le quinte**: la ripresa vera delle corde sale con lo scroll, dalle leve alla graticcia.
7. **Biglietteria**: domande pratiche e modulo dimostrativo che non invia nulla.
8. **Chiusura**: il sipario si richiude e il corvo torna.

### Gesti

- **Sipario**: si prende con mouse o dito e si tira; se lo lasci presto ricade, se lo tiri abbastanza si apre. Da tastiera: pulsante «Apri il sipario».
- **Corde di manovra**: quattro tiri colorati in alto a destra cambiano scena, tirandoli o con clic, tocco, Invio.
- **Quinte**: trascinando di lato sul palco aperto i pezzi scorrono su piani diversi, poi tornano al loro posto.
- **Faro**: il puntatore guida il seguipersona.
- **Pianta**: mouse, dito o frecce.

Sul telefono il trascinamento verticale resta sempre scroll.

## Dati

Tutto è di fantasia e dichiarato in pagina: titoli, compagnie, trame, date, orari, durate. Mancano di proposito prezzi, indirizzo, telefono, email e numero di posti. Le distanze dal palco nella pianta sono quelle della sala 3D inventata.

## Aspetto

- Carattere: **Funnel Display** (variabile, licenza OFL in `fonts/OFL.txt`), usato in due pesi.
- Colori: blu sipario `#1c2fe0`, rosa `#ffc1dc`, giallo `#ffcf2e`, corallo `#ff6a3c`, verde `#12784c`, testo `#1a0b2e`.
- Pulsanti ovali come la macchia di luce di un faro.

## Tecnica

- `sipario.js`: due teli con griglia di pendoli accoppiati 12 × 11; la profondità delle pieghe nasce dalla stoffa in eccesso; velluto e ombre nello shader.
- `scena.js`: scenografie estruse, figure scontornate, luci con ombre, sala. `posti.js`: poltrone, unica fonte per 3D e pianta. `dati.js`: cartellone. `main.js`: regia.
- Il disegno 3D si ferma quando il palco è coperto. Se i fotogrammi rallentano, scende la risoluzione.
- Con `prefers-reduced-motion`, o senza WebGL, la pagina è ferma e completa, con le immagini `media/apertura*.webp`, `media/scena-*.webp`, `media/sala.webp` (catture della stessa scena). Prova: `?fermo`.
- Nessun render Blender. Gli script di scontorno sono in `scripts/v6-render/teatrocorvino/`.

## Licenze Envato (progetto «Teatro Corvino»)

| Uso | Titolo | Autore | Link | Licenza |
|---|---|---|---|---|
| Corvo | Standing Raven with Beak Open on White Background | africaimages | https://app.envato.com/photos/495355d0-14e1-43c5-89ac-aec8a18367f1 | bde61e5d-8226-4733-8729-ecff6a1c74a9 |
| Danzatrice | Ballerina with Flowing Yellow Fabric on White Background | master1305 | https://app.envato.com/photos/5d261ddc-72e3-49a7-bb62-5849d3469e74 | 22a7c597-80b5-480a-9f98-6fe2dd1f5205 |
| Attore | Dapper Man with Umbrella and Suitcase on White | LightFieldStudios | https://app.envato.com/photos/72ffd93e-b302-4a50-b14b-3ae49f918486 | 7baedf97-5ac1-4d29-a82a-f36d01a9733b |
| Corde | Theatre Pulley System with Ropes and Red Handles (video) | BlackBoxGuild | https://app.envato.com/stock-video/5c482a8e-b662-4202-9a74-329a0fb4517e | 2e0d5a7e-6170-4048-aeb5-568a1b67748e |

Le persone sono solo scontornate dal fondo bianco: volti e corpi non sono ritoccati. Il corvo è stato schiarito.

Ripresa delle corde: è continua. `scripts/check-video.sh` non trova tagli, ma segnala «salti» a 27,65–28,74 s e una «dissolvenza» a 19,9 s. Guardando i fotogrammi sono dovuti alla trama fitta delle corde.

## Ricerca di settore

I siti di teatroquirino.it, teatrostabiletorino.it e piccoloteatro.org non erano raggiungibili dalla rete di lavoro: **non sono stati letti**. Sezioni e lessico (prosa, danza, ragazzi, carnet, mini abbonamento) vengono dagli estratti dei risultati di ricerca sulle stagioni 2026/27 di Trento, Latina, Lucca, Fermo e Ragusa.
