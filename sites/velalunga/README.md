# VELALUNGA: vacanze in barca a vela

> Collection Vol. 05. Valgono anche `docs/COLLECTION-VOL5.md`, `docs/PROMPT-BASE.md` e `docs/BRIEF.md`.

## Prompt del progetto

Testo del committente, riportato in `docs/COLLECTION-VOL5.md`:

> procedi con i prossimi siti ispirati a scrolltide

> Allora, fammi 10 siti con la stessa idea, cioè avere comunque una La categoria di riferimento è un marchio inventato in cui poi possiamo trovare dei competitor, cioè delle aziende che fanno questa cosa, e cercare di fare dei video di riferimento.

## Dati del progetto

- **Brand**: Velalunga, marchio inventato. Nessun sito ufficiale.
- **Settore** (`sector`): `travel`. Categoria: vacanze in barca a vela.
- **Frase**: Una settimana in barca a vela con lo skipper, tra le isole del Mediterraneo.
- **Pubblico**: single, coppie, famiglie e gruppi di amici che non sanno navigare.
- **Inventato, e dichiarato in pagina**: la barca, le quattro cabine, cosa è compreso, i programmi giornalieri, le settimane del modulo.
- **Vero**: isole, porti e profilo delle coste; nomi delle andature; codice internazionale dei segnali.

## Concorrenti

I tre siti **non si sono aperti**: la rete della sessione li blocca. La tabella si basa solo sugli estratti restituiti dal motore di
ricerca per le pagine indicate, non su una lettura delle pagine. I loro nomi non compaiono nel sito.

| Concorrente | Cosa comunicano loro (dagli estratti) | Cosa facciamo noi |
|---|---|---|
| Sailwiz ([Eolie](https://www.sailwiz.com/it/vacanze/crociera-in-barca-a-vela-fino-alle-isole-eolie/a/5736), [Egadi](https://www.sailwiz.com/it/vacanze/crociera-in-barca-a-vela-per-le-isole-egadi/a/5734)) | Programma giorno per giorno dal sabato, spese extra elencate, rotta che può cambiare per sicurezza | Il programma scorre insieme alla barca sulla carta; compreso e a parte sono due elenchi vicini |
| Dream Yacht Charter ([vita a bordo](https://www.dreamyachtcharter.com/it/blog/la-vita-a-bordo-di-un-cabin-charter-unavventura-in-barca-a-vela/), [con equipaggio](https://www.dreamyachtcharter.com/it/charters/easy-crewed-charters/)) | Cabina con bagno privato, skipper e chef, voli e pasti a terra esclusi | Pianta da toccare: la cabina scelta passa alla richiesta |
| Sunsail ([domande](https://www.sunsail.com/za/skippered-holidays-faqs), [con skipper](https://www.sunsail.com/uk/sailing-holidays/skippered-holidays)) | Adatto ai principianti, lo skipper gestisce la navigazione | Il principiante prova il timone nella pagina e capisce le andature |

## Concept

- **Gesto**: «Prendi il timone». Si ruota la ruota trascinando, con le frecce o con due pulsanti. Contano l'angolo col vento, la vela e la rotta.
- **Teoria**: angolo morto controvento, bolina, traverso, lasco, poppa. Le velocità sono dati di gioco.
- **Premio**: raggiunta l'isola si aprono le rotte. Tutto resta raggiungibile anche senza giocare e «Lascia fare allo skipper» porta la barca da sola.
- **Palette**: vela `#f8fafa`, inchiostro `#06303d`, mare `#0b7480`, turchese `#19a7ad`, chiaro `#cfeceb`, arancio salvagente `#ff5b1f`.
- **Font**: Ysabeau Office 300 e 500 (Google Fonts), unica famiglia.
- **Call to action**: «Scegli la settimana», verso un modulo dimostrativo che non invia nulla.

## Storyboard

| # | Scena | Scroll | 3D / video | Uscita |
|---|---|---|---|---|
| 1 | Hero | Pinned, il video segue lo scroll | Barca in navigazione; gabbiani, gocce che rifrangono, bandierine | Una vela bianca copre lo schermo |
| 2 | La settimana | Le parole si accendono | | Entra il mare |
| 3 | Prendi il timone | Fermo per mezzo schermo | WebGL: onde di Gerstner, schiuma, barca, vele deformate dal vento, isola | |
| 4 | Tre rotte | Pinned, un giorno alla volta | Carta SVG di Eolie, Egadi e Arcipelago Toscano | |
| 5 | La barca | Libero | Pianta delle cabine da toccare | |
| 6 | A bordo | Parallasse leggera | Ritagli del video e del suo fotogramma di partenza | |
| 7 | Chi viene, la borsa, le domande | Libero | Cabine accese per ogni gruppo; lista da spuntare | |
| 8 | Richiesta e fondo | Libero | Frase da completare; le bandiere scrivono VELALUNGA | |

## Video

| clip | scena | durata | crediti | controllo | file |
|---|---|---|---|---|---|
| hero | Drone accanto alla barca a vela | 6,16 s, 24 fps, solo fotogrammi chiave | 15 + 2,25 | Piano sequenza, nessun taglio né scritta (dato di chi ha generato la clip) | `media/hero.mp4`, `media/hero-mobile.mp4` |

Higgsfield MAGI-2, 23/12/2026. Per questo sito non sono state fatte altre generazioni o acquisti.

## Audio e dati, con licenze

| File | Titolo | Autore | Origine | Licenza |
|---|---|---|---|---|
| `media/music.mp3` | Mediterranean Nylon Guitar | Joel_Loopez | [Envato](https://app.envato.com/music/1abc2e1f-2a79-43a5-8090-f90ce1659086) | `c8645261-004d-4b2c-8320-afb3f3490d7d` |
| `media/sfx-vela.mp3` | On a Sail Boat with Waves | Sound-Ideas | [Envato](https://app.envato.com/sound-effects/88854a1d-3797-4af8-b290-293544d8346e) | `e7885e73-af72-421c-b044-495224ee7887` |

Linee di costa: GSHHG (Wessel e Smith), licenza LGPL, semplificate in `mappe.js`. Le miglia sono misurate sulle rotte disegnate.

## Checklist

- [x] Video scroll-driven, piano sequenza, senza testo nei frame
- [x] Scena Three.js con camera che segue sbandamento e rotta
- [x] Più piani di profondità nella hero, transizione a vela, reveal delle parole, sezioni pinned
- [x] Gesto con mouse, touch, frecce e pulsanti da tastiera; lo scroll verticale resta libero
- [x] Movimento ridotto e ripiego senza WebGL
- [x] `scripts/test-sites.mjs --only=velalunga`: PASS su desktop e mobile, nessun errore in console né 404
- [x] Screenshot guardati a 1280x720, 1440x900 (hero, rotte, richiesta) e 390x844
- [x] Cartella intera circa 13 MB, immagini webp sotto 170 KB
- [ ] 60 FPS: **non misurati**

## Autovalutazione

- **Riuscito**: la hero dice subito di cosa si tratta; il timone è credibile e insegna qualcosa; la carta è geograficamente fedele.
- **Meno riuscito**: su telefono la hero inquadra le vele e metà scafo, non la barca intera. Le case dell'isola, viste da vicino, sono blocchi semplici.
- Le fotografie della sezione «A bordo» vengono tutte dalla stessa ripresa: non ci sono persone, tavola o interni.

## Non verificato

- Fluidità su schede grafiche e telefoni veri: qui la resa 3D era solo software, lenta. La scena abbassa la risoluzione se i fotogrammi rallentano.
- Safari, Firefox, lettori di schermo, ascolto dell'audio.
- Pagine dei concorrenti (vedi sopra) e disponibilità del nome nel registro dei marchi.
- Programmi, soste e tempi: esempi plausibili, non controllati da uno skipper. La carta non serve per navigare.

## Stato

Pronto in locale, non pubblicato e non ancora inserito in `sites.json`.
