# SPARECCHIA — Bowling

> Collezione Vol. 04. Valgono anche `docs/COLLECTION-VOL4.md`, `docs/PROMPT-BASE.md` e `docs/BRIEF.md`.

## Prompt del progetto

Vale il prompt della collezione, riportato testuale in `docs/COLLECTION-VOL4.md`, più l'idea approvata dal committente:

> Le lettere del titolo sono i birilli: lanci la palla e le abbatti davvero. Ogni sezione è un tiro, con il punteggio che sale.

Nome: «Strike» è stato scartato (esiste un «Bowling Strike»). SPARECCHIA ha **10 lettere, una per birillo**, contiene la parola «spare» e vuol dire anche liberare il tavolo.

## Dati del progetto

- **Brand**: SPARECCHIA (di fantasia)
- **Settore**: leisure (bowling con cucina)
- **Informazioni verificate**: nessuna, il brand non esiste. Niente premi, clienti, indirizzi o numeri spacciati per veri.

## Concept

- **Idea portante**: la pagina è una partita. Dieci lettere, dieci birilli.
- **Luce e colore**: pieno giorno, piatto e allegro: rosso corallo, panna, celeste, acero lucido. Grandi archi e cerchi come nella foto `pista.webp`. Vietati neon, viola, buio da sala giochi e grafica anni '80 di repertorio.
- **Scena 1 (hero, il momento wow)**: SPARECCHIA in lettere 3D spesse, piene e lucide, in piedi sull'acero con il riflesso. Si trascina o si dà un colpo di dito alla palla: rotola, curva secondo l'effetto dato, travolge le lettere, che cadono, girano, si urtano e rimbalzano con **fisica vera** (corpi rigidi scritti in codice, niente CDN). Poi il braccio cala, spazza via le cadute e rimette in piedi la scritta.
- **Ogni sezione è un tiro**: il titolo di sezione è fatto di lettere-birillo in formazione diversa. Un segnapunti da bowling vero (10 frame, strike e spare con il calcolo corretto) resta in alto e si riempie. Chi non tira e scorre vede la palla partire da sola.
- **Contenuti**: la pista; le scarpe (`scarpe.webp`: nella foto le rosse sono tre, le blu quattro: ci si gioca nel testo, «la quarta rossa è ancora in pista»); la cucina (`tavolo.webp`), con «sparecchia» usato nell'altro senso: le cose sul tavolo si spazzano via col dito; le serate.
- **Finale**: decimo frame con tre tiri, punteggio finale e una frase diversa secondo il risultato; «Rigioca».
- Le lettere si ricavano da una geometria estrusa (font convertito in shape in un file locale, o lettere disegnate a mano come Shape): solide, leggibili, con smusso.

## Materiali in `media/`

- `pista.webp` (16:9), `scarpe.webp`, `tavolo.webp` (4:5): generate con Higgsfield

## Musica ed effetti (Envato Elements, licenza intestata al progetto SPARECCHIA)

| file | titolo | autore | Envato | ID licenza |
|---|---|---|---|---|
| `music.mp3` (loop 192,00 s) | Surf Boogie | SCOREWIZARDS | [scheda](https://app.envato.com/music/7c46b957-6c6e-46bb-aba4-521d772acc27) | `7543c62e-00c8-4c00-82ba-8ddf2eb595cf` |
| `sfx-strike.mp3` | Bowling Pins Strike Impact | WistanSound | [scheda](https://app.envato.com/sound-effects/52f96dd1-1423-43e8-8fdb-12ae93e75213) | `7c66cb06-1e16-4f1d-8310-dcb2c18a06c6` |
| `sfx-rotola.mp3` | Heavy Bowling Ball Rolling Across Hardwood Floor | sounddogs | [scheda](https://app.envato.com/sound-effects/eb13a8d6-1082-400b-84ce-25ee800d5c42) | `cdfa9b55-37e8-483d-a1a5-e83bcfd3d8c6` |

## Storyboard

| # | Titolo-birilli | Frame | Formazione desktop | Poi arriva |
|---|---|---|---|---|
| 1 | SPARECCHIA | 1 | punta | «Si butta giù il titolo»: le regole e le tre traiettorie disegnate allo scorrere |
| 2 | PISTE LISCE | 2-3 | in diagonale | la pista vera, vista da un ovale che si apre (18,29 m; 7,26 kg: misure regolamentari) |
| 3 | ROSSA PERSA | 4-5 | in diagonale | le scarpe contate nella foto: tre rosse, quattro blu |
| 4 | VIA I PIATTI | 6-7 | punta | il tavolo da sparecchiare con la mano, o con il pulsante |
| 5 | FINO A TARDI | 8-9 | diagonale, luce bassa | le serate: i giorni cadono come lettere |
| 6 | ULTIMO TIRO | 10 | punta | punteggio finale, frase secondo il risultato, «Rigioca» |

In verticale tutti i titoli stanno su due file. Ciclo di un tiro: attesa, corsa in scia alla palla, rallentatore all'impatto,
caduta, cartello con il risultato, pinze che alzano le superstiti, braccio che spazza, rimessa in piedi.

I frame saltati scorrendo li gioca «il banco»: stessa fisica, fuori scena, caselle in celeste. Il finale dice quanti ne ha tirati.
Finché il banco sta tirando (circa 5 s per nove frame nel container) i lanci del visitatore non partono.

## Scelte tecniche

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
- **`media/thumb.jpg`**: primo tiro vero e simulazione vera; camera spostata a mano per il 4:5, segnapunti e pulsanti nascosti.

## Quante lettere cadono

40 tiri simulati per ogni formazione e tipo di tiro, senza l'aiuto del primo tiro. Velocità 15-21, direzione ed effetto leggermente casuali.
Centrale: partenza entro 0,5 dal centro. Quasi: 0,5-1,2. Storto: 2,6-4,2. Media di lettere abbattute, poi quota di strike.

| Titolo (prima formazione desktop) | Centrale | Quasi | Storto |
|---|---|---|---|
| SPARECCHIA | 9,0 / 53% | 7,9 / 20% | 5,7 / 0% |
| PISTE LISCE | 8,9 / 60% | 7,4 / 40% | 5,4 / 15% |
| ROSSA PERSA | 8,7 / 40% | 8,8 / 48% | 6,0 / 8% |
| VIA I PIATTI | 8,0 / 43% | 8,5 / 38% | 5,0 / 3% |
| FINO A TARDI | 8,4 / 25% | 8,4 / 23% | 6,1 / 8% |
| ULTIMO TIRO | 8,8 / 38% | 7,9 / 35% | 6,1 / 0% |

Media dei tiri centrali e quasi: 8,4 lettere, strike 39%. Su mobile (due file): 8,3-9,8 lettere, strike 8-78%; tiri storti 3,6-5,4.
Primo tiro della visita, SPARECCHIA: 9,9 e 9,9 lettere (centrale e quasi), minimo 9 su desktop, 9,9 e 9,9 lettere (centrale e quasi), minimo 8 su mobile.

## Checklist

- [x] `scripts/test-sites.mjs --only=sparecchia`: PASS; nessun errore in console né 404
- [x] Test del punteggio (300, 150, partita mista, casi del decimo frame)
- [x] Giro completo desktop 1280x720 e mobile 390x844, nessuno scorrimento orizzontale
- [x] Tiro con mouse, dito e tastiera; swipe fuori dalla palla che scorre; tiro automatico; decimo frame a mano; Rigioca
- [x] Tavolo sparecchiato con mouse, dito e pulsante
- [x] `prefers-reduced-motion`, versione senza WebGL, telefono ruotato in orizzontale
- [x] A riposo e sotto i fogli: zero disegni misurati
- [ ] 60 fps su una GPU vera
- [ ] Ascolto dell'audio
- [ ] Safari, Firefox e un telefono vero

## Autovalutazione

- **Idea e gesto: 9.** Il titolo è il gioco e il punteggio è corretto.
- **Resa 3D: 9.** Contorno rosso e facce chiare tengono nitidi i titoli; all'impatto le lettere riempiono il quadro. Il canale laterale è semplice.
- **Mobile: 8,5.** Titoli grandi su due file; all'impatto le lettere ai bordi possono uscire per un attimo dall'inquadratura.
- **Sezioni intermedie: 8.** Il tavolo è la migliore; regole e serate sono più tranquille.

## Non verificato e limiti noti

- Provato solo in Chromium con GPU software, dove il tempo reale è molto lento: la fluidità e la qualità adattiva non sono misurate su hardware vero.
- L'audio risulta acceso dopo il clic, ma nessuno lo ha ascoltato: sincronia di rotolamento e strike da controllare a orecchio.
- Gli strike sono più frequenti di 1 su 4: 39% nei tiri simulati centrali e quasi centrali su desktop, di più su mobile. Una mano vera tira meno preciso.
- Nel volo più alto qualche lettera passa per un attimo dietro il segnapunti.
- Dopo la spazzata 0-2 lettere possono restare sul bordo della buca: vengono tolte mentre il braccio risale.
- Il sito non è ancora in `sites.json`.
