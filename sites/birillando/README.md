# BIRILLANDO, bowling con cucina e feste

Fino alla prima versione il sito si chiamava SPARECCHIA.

> Collezione Vol. 04. Valgono anche `docs/COLLECTION-VOL4.md`, `docs/PROMPT-BASE.md` e `docs/BRIEF.md`.

## Prompt del progetto

Vale il prompt della collezione, riportato testuale in `docs/COLLECTION-VOL4.md`, più l'idea approvata dal committente:

> Le lettere del titolo sono i birilli: lanci la palla e le abbatti davvero. Ogni sezione è un tiro, con il punteggio che sale.

## Prompt della seconda versione

Dal feedback del committente, testuale:

> Però c'è sempre una hero fatta bene, dove gli elementi magari fluttuano e c'è una frase che ti fa capire di che stiamo parlando. Anche "Sparecchia" idem. Non si può chiamare "Sparecchia", ma si deve chiamare con il nostro nome. Cioè, o facciamo nomi inventati o dopo vanno bene così, ma devono essere riferiti ad altri siti per cui noi poi facciamo un confronto con gli altri siti che abbiamo visto.

> Devi entrare nell'ottica che vendiamo siti wow che sono riconoscibili subito. Non possiamo scrivere frasi a cazzo.

Nome: BIRILLANDO, inventato, contiene «birillo» e ha **10 lettere, una per birillo**.

## Dati del progetto

- **Brand**: BIRILLANDO (di fantasia)
- **Settore**: leisure (bowling con cucina e feste)
- **Informazioni verificate**: nessuna, il brand non esiste. Durate, menu, pacchetti e servizi sono esempi e la pagina lo dichiara. Niente prezzi, orari, numero di piste, premi, clienti, indirizzi o numeri spacciati per veri.

## Concept

- **Idea portante**: la pagina è una partita. Dieci lettere, dieci birilli.
- **Luce e colore**: pieno giorno, piatto e allegro: rosso corallo, panna, celeste, acero lucido. Grandi archi e cerchi come nella foto `pista.webp`. Vietati neon, viola, buio da sala giochi e grafica anni '80 di repertorio.
- **Prima schermata**: logo «Birillando · Bowling», titolo «Bowling, cucina e feste di compleanno», una riga su cosa si trova, i pulsanti «Tira la palla» e «Organizza una festa».
  Intorno alle dieci lettere fluttuano su più piani birilli veri, palle colorate, scarpe, stelle e coriandoli.
- **Il momento wow**: al tiro, o appena si scorre, tutto quello che fluttua cade sulla pista con la fisica e partecipa all'urto. Poi il braccio spazza e rimette in piedi la scritta.
- **Ogni sezione è un tiro** con un titolo che dice di cosa si parla. Il segnapunti vero si riempie e una riga spiega come si legge. Chi non tira e scorre vede la palla partire da sola.
- **Prima l'informazione, poi il gioco**: il tavolo da sparecchiare ha l'istruzione scritta e sotto i piatti c'è il menu.
- **Finale**: punteggio, «Rigioca» e «Prenota una pista» dimostrativo.
- Le lettere si ricavano da una geometria estrusa (font convertito in shape in un file locale, o lettere disegnate a mano come Shape): solide, leggibili, con smusso.

## Materiali in `media/`

- `pista.webp` (16:9), `scarpe.webp`, `tavolo.webp`, `amici.webp`, `compleanno.webp` (4:5): generate con Higgsfield

## Musica ed effetti (Envato Elements, licenza intestata al progetto SPARECCHIA, poi Birillando)

| file | titolo | autore | Envato | ID licenza |
|---|---|---|---|---|
| `music.mp3` (loop 192,00 s) | Surf Boogie | SCOREWIZARDS | [scheda](https://app.envato.com/music/7c46b957-6c6e-46bb-aba4-521d772acc27) | `7543c62e-00c8-4c00-82ba-8ddf2eb595cf` |
| `sfx-strike.mp3` | Bowling Pins Strike Impact | WistanSound | [scheda](https://app.envato.com/sound-effects/52f96dd1-1423-43e8-8fdb-12ae93e75213) | `7c66cb06-1e16-4f1d-8310-dcb2c18a06c6` |
| `sfx-rotola.mp3` | Heavy Bowling Ball Rolling Across Hardwood Floor | sounddogs | [scheda](https://app.envato.com/sound-effects/eb13a8d6-1082-400b-84ce-25ee800d5c42) | `cdfa9b55-37e8-483d-a1a5-e83bcfd3d8c6` |

## Storyboard

| # | Titolo-birilli | Turni | Poi arriva |
|---|---|---|---|
| 1 | BIRILLANDO | 1 | «Cosa si fa al Birillando»: giocare, mangiare, festeggiare, fare serata; le parole cadono come birilli |
| 2 | LE PISTE | 2-3 | la pista vera in un ovale che si apre, quanto dura una partita, le sponde; come si gioca, con tre traiettorie; scarpe a noleggio |
| 3 | LA CUCINA | 4-5 | il tavolo da sparecchiare: sotto c'è il menu |
| 4 | COMPLEANNI | 6-7 | palloncini nel tiro; foto e cosa comprende la festa |
| 5 | LE SERATE | 8-9 | foto degli amici; tornei, colleghi, addii al celibato e al nubilato |
| 6 | PRENOTA ORA | 10 | punteggio finale, «Rigioca», prenotazione dimostrativa |

I titoli con meno di dieci lettere si completano con **birilli veri** (LE PISTE ne ha tre), così in piedi ci sono sempre dieci pezzi.
In verticale tutti i titoli stanno su due file. Ciclo di un tiro: attesa, corsa in scia alla palla, rallentatore all'impatto,
caduta, cartello con il risultato, pinze che alzano le superstiti, braccio che spazza, rimessa in piedi.

I turni saltati scorrendo li gioca «il banco»: stessa fisica, fuori scena, caselle in celeste. Il finale dice quanti ne ha tirati.
Finché il banco sta tirando (circa 5 s per nove turni nel container) i lanci del visitatore non partono.

## Scelte tecniche

- **File**: `titoli.js` (titoli, formazioni, inquadrature), `sospesi.js` (oggetti che fluttuano, in coordinate dell'inquadratura), `oggetti.js`
  (scarpa, stella e palloncino procedurali), `prenota.js` (modulo senza invio), `fisica.js`, `scena.js`, `main.js` (regia).
- **Una fascia sola in alto**: il menu quando si legge, il segnapunti quando si gioca. Mai insieme.
- **Salti dal menu**: un tondo rosso copre il quadro e si riapre sulla sezione scelta, senza attraversare i tiri in mezzo.
- **Prenotazione**: tipo, 1-12 persone, uno dei prossimi sette giorni, pomeriggio o sera. Dai compleanni si arriva con «Compleanno» già scelto. Nessun dato inviato o salvato.

- **Fisica**: Rapier 3D 0.14 (Apache-2.0) in `vendor/rapier/`, copia locale; passo fisso 1/120, collisione continua, corpi che si addormentano,
  ogni lettera è un insieme di gusci convessi. Non è scritta da zero, come ipotizzava il concept.
- **Spinte non fisiche, dichiarate**: con i soli urti cadevano poche lettere e restavano basse. Alla simulazione si sommano tre aiuti:
  1. al contatto con la palla la lettera riceve una spinta in alto e di lato (l'apertura è tarata titolo per titolo, `apri` in `TIRI`);
  2. 0,2 s dopo, un colpetto la rimanda verso il centro e verso la camera;
  3. solo nel **primo tiro della visita**, e solo se la palla arriva entro 1,7 unità dal centro, la spinta passa di lettera in lettera (`catena`).
  Baricentro delle lettere alzato e palla più larga e pesante (raggio 1,2, massa 30). Il conteggio è sempre quello delle lettere davvero cadute.
- **Segnapunti**: resta in alto sopra la pista e nel finale; si ritira quando nella sua fascia passano un foglio o del testo.
- **Tavolo**: quando la mano ha tolto almeno il 40% della roba e si ferma, il braccio porta via il resto e il testo resta libero.
- **Gesto**: direzione, velocità ed effetto si leggono dalla traiettoria della mano. Su touch la presa è solo sulla palla, il resto scorre.
  Tastiera: frecce per mirare, pulsante «Tira».
- **Punteggio**: `punteggio.js`, funzioni pure con test in `test/punteggio.test.mjs`.
- **Lettere**: Passion One Bold (OFL) convertito in sagome da `strumenti/genera-lettere.mjs`; testo in Gabarito (OFL). Font in locale.
- **Resa**: un canvas, riflesso planare sfocato, ombre morbide, smalto con clearcoat, palla in GLSL. DPR max 1,5 (1,25 su telefono), quattro livelli di qualità adattiva.
  Quando nulla si muove o un foglio copre la pista non si disegna.
- **Verifiche**: `?manuale` ferma il tempo (avanza con `__sp.avanza(s)`), `?dpr=1` fissa la qualità, `?nogl` mostra la versione senza 3D.
- **`media/thumb.jpg`**: la hero ricomposta in 4:5, con tenda allungata dietro al titolo, pulsanti nascosti e una linea di giunzione ritoccata.

## Quante lettere cadono

40 tiri simulati per ogni formazione e tipo di tiro, senza l'aiuto del primo tiro. Velocità 15-21, direzione ed effetto leggermente casuali.
Centrale: partenza entro 0,5 dal centro. Quasi: 0,5-1,2. Storto: 2,6-4,2. Media di lettere abbattute, poi quota di strike.

| Titolo (prima formazione desktop) | Centrale | Quasi | Storto |
|---|---|---|---|
| BIRILLANDO | 9,1 / 60% | 6,5 / 10% | 5,1 / 0% |
| LE PISTE | 8,3 / 43% | 9,6 / 75% | 7,9 / 30% |
| LA CUCINA | 8,4 / 25% | 8,8 / 30% | 5,0 / 0% |
| COMPLEANNI | 8,8 / 48% | 8,6 / 45% | 5,0 / 0% |
| LE SERATE | 9,6 / 68% | 9,5 / 78% | 5,9 / 3% |
| PRENOTA ORA | 8,7 / 40% | 8,8 / 55% | 5,0 / 0% |

Le seconde formazioni e i titoli su due file stanno tra 7,5 e 9,9 al centro. Le più deboli: BIRILLANDO in diagonale 7,5, PRENOTA ORA in diagonale 7,5, COMPLEANNI seconda 7,8.
Primo tiro della visita, con gli oggetti veri che cadono (20 tiri entro 0,9 dal centro): 9-10 lettere su desktop, sempre 10 su telefono.

## Checklist

- [x] `scripts/test-sites.mjs --only=birillando`: PASS; nessun errore in console né 404
- [x] Test del punteggio (300, 150, partita mista, casi del decimo turno)
- [x] Prima schermata a 1280x720, 1440x900, 390x844 e 844x390: nome, attività e prodotti leggibili
- [x] Giro completo desktop e mobile, nessuno scorrimento orizzontale
- [x] Tiro con mouse, dito e tastiera; swipe fuori dalla palla che scorre; tiro automatico; Rigioca
- [x] Tavolo sparecchiato con mouse e pulsante; menu da telefono; prenotazione, anche con la festa preselezionata
- [x] `prefers-reduced-motion` e versione senza WebGL
- [x] Sotto un foglio che copre la pista: zero disegni misurati
- [ ] 60 fps su una GPU vera
- [ ] Ascolto dell'audio
- [ ] Safari, Firefox e un telefono vero

## Autovalutazione

- **Si capisce subito: 9.** Nome, titolo e birilli veri dicono bowling senza spiegazioni.
- **Urto della hero: 9.** Scarpe, palle e birilli cadono insieme alle lettere.
- **Mobile: 8,5.** Composizione propria; all'impatto le lettere ai bordi escono per un attimo.
- **Sezioni: 8.** Chiare e con foto vere; «Come si gioca» e «Serate» sono le più tranquille.

## Non verificato e limiti noti

- Provato solo in Chromium con GPU software: fluidità e qualità adattiva non sono misurate su hardware vero.
- L'audio non è stato ascoltato: sincronia di rotolamento e strike da controllare a orecchio.
- Dopo il primo tiro, su BIRILLANDO una palla appena fuori centro butta giù in media 6,5 lettere.
- Nella hero gli oggetti fluttuano, quindi lì la scena si ridisegna di continuo; si ferma quando un foglio la copre.
- La pagina è lunga, circa 25 schermi: i salti dal menu servono a non attraversarla tutta.
- Il pulsante audio, fisso in basso a sinistra, passa sopra i testi mentre scorrono.
- Senza WebGL non si gioca: restano la foto della pista, i testi e la prenotazione.
