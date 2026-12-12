# MAYpad32 — Bibbia degli effetti (v3 "Player One")

Obiettivo del committente (09/12/2026): la v2 è "carina ma basic". Il sito deve **sostituire quello ufficiale**, quindi servono
effetti "wow" che non si possono rifiutare e molta più interattività: non si guarda, si gioca.

Principio: ogni effetto è un'azione del visitatore con una risposta fisica (premere, inclinare, tagliare, trascinare, inserire),
non un'animazione da guardare. Ogni gesto da mouse ha la sua variante per dito, tastiera e `prefers-reduced-motion`.

Legenda stato: ✅ fatto in v2 · 🆕 fatto in v3 · ⏳ idea per dopo (non implementata).

## 0. Boot

| # | Effetto | Interazione | Tecnica | Stato |
|---|---|---|---|---|
| 0.1 | Bit catcher giocabile sull'LCD della foto vera, barra col carico reale (byte del `.glb`) | frecce, mouse, dito, A | canvas 320×224, fetch a stream | ✅ |
| 0.2 | La foto prende vita: a PRESS START la foto della scheda vola dove compare la console 3D e ci si dissolve dentro | — | clone della foto (con l'ultimo fotogramma dell'LCD) animato con GSAP sopra il canvas 3D già acceso | 🆕 |
| 0.3 | La partita continua: il punteggio del boot passa all'HUD | — | stato condiviso | ✅ |

## 1. Title screen — la console si prende in mano

| # | Effetto | Interazione | Tecnica | Stato |
|---|---|---|---|---|
| 1.1 | **Console 3D giocabile**: lo schermo 3D esegue Bit catcher, comandato dal joystick e dai pulsanti 3D | ← → / A B C D da tastiera, click o tap sui pulsanti 3D, swipe sullo schermo | gioco condiviso col boot su `CanvasTexture`, raycast sui pulsanti | 🆕 |
| 1.2 | Pulsanti A-B-C-D, dorsali L-R e joystick si muovono fisicamente quando li premi | click/tap sul pezzo, tasti | mesh del `.glb` divise per cluster di triangoli, pivot del joystick | 🆕 |
| 1.3 | Prendi la console e girala: trascini e ruota con inerzia, poi torna in posa con una molla | drag mouse/dito | quaternion + velocità angolare smorzata | 🆕 |
| 1.4 | Inclina il telefono e la console si inclina | giroscopio (permesso iOS al primo tocco) | `deviceorientation` | 🆕 |
| 1.5 | Neon veri: bloom sullo schermo, sul pavimento e sui riflessi, aberrazione cromatica ai bordi | — | bloom fatto a mano (`game/glow.js`: soglia, blur separabile a ¼ di risoluzione, somma) che intercetta il render della scena senza toccare `_shared`; solo desktop, con qualità adattiva: se la mediana dei primi 90 frame supera 22 ms si spegne | 🆕 |
| 1.6 | **Tuffo nello schermo**: scrollando la console si stacca dal titolo, si gira di fronte e la camera entra nell'LCD; lo schermo mostra il primo fotogramma della cutscene, che prende il posto della pagina | scroll | il canvas passa sopra la pagina dal primo 3% di scroll (v3.2: prima il sorpasso avveniva al 25%, a metà sopra i testi; ora la console è sempre davanti e il suggerimento dei tasti sparisce prima), la scala che copre il viewport è calcolata in prospettiva; poster della cutscene come texture; il video compare e lo scrub parte solo a tuffo finito | 🆕 |
| 1.7 | Titoli che si "decodificano" come in un terminale (shuffle di glifi) su Mondo 1, loadout, crediti, continue | scroll | effetto 046 letter_shuffle del catalogo, riscritto | 🆕 |
| 1.8 | Scia di pixel dietro al mirino | mouse | pool di 18 pixel DOM, uno ogni 28 ms | 🆕 |
| 1.9 | Pavimento synthwave, pixel in profondità, menu ↑↓ | — | shader | ✅ |


Correzioni v3.2: all'uscita del boot la foto della scheda non diventa più nera in volo (il `filter` GSAP partiva da
`none` = brightness 0) e la console 3D resta spenta finché la foto non atterra, poi esce dal lampo con un pop
(`st.pop`, `back.out`): non si vedono più due console sovrapposte.

## 2. Cutscene

| # | Effetto | Interazione | Tecnica | Stato |
|---|---|---|---|---|
| 2.1 | Video MAGI-2 in piano sequenza scrubbato, letterbox, sottotitoli | scroll | `scrubVideo` all-intra | ✅ |
| 2.2 | Si entra nella cutscene dallo schermo della console (vedi 1.6) | scroll | dissolvenza incrociata canvas → video | 🆕 |

## 3. Mondo 1 — Assembla

| # | Effetto | Interazione | Tecnica | Stato |
|---|---|---|---|---|
| 3.1 | I tre livelli arrivano, camera in orbita, pixel che si radunano all'accensione | scroll | | ✅ |
| 3.2 | **Etichette olografiche** agganciate ai pezzi veri (ESP32-C6, MAX98357A, altoparlanti 28 mm, ILI9341, joystick, A-B-C-D, L-R) con linea guida, che seguono la rotazione | — | punti 3D proiettati a schermo ogni frame | 🆕 |
| 3.3 | Gira la console anche qui mentre si assembla | drag | offset sommato all'orbita | 🆕 |

Correzione v3.2: il 3D del Mondo 1 resta acceso finché la sezione è sullo schermo (prima si spegneva appena il pannello
smetteva di essere fermo, e console ed etichette sparivano a metà scroll); le etichette restano fino all'uscita e non si
sovrappongono più (se due riquadri si toccano, il secondo scala in verticale).

## 4. Mondo 2 — Boss

| # | Effetto | Interazione | Tecnica | Stato |
|---|---|---|---|---|
| 4.1 | **Taglia i fili**: il groviglio è fatto di cavi con la fisica (corde Verlet) che oscillano e reagiscono al cursore; un fendente veloce li taglia, le due metà penzolano e poi cadono | swipe veloce mouse/dito; tasto "Taglia" per tastiera | Verlet su canvas 2D, intersezione segmento-segmento | 🆕 |
| 4.2 | Ritratto del boss (il prototipo cablato a mano) accanto all'arena, barra vita = fili rimasti | — | | 🆕 |
| 4.3 | Sotto i fili si scopre la scheda vera; a fili zero K.O. con flash e "0 fili" | — | | 🆕 |
| 4.4 | Prima/dopo trascinabile | drag | sostituito da 4.1 | ✅ → rimosso |

## 5. Mondo 3 — Missioni

| # | Effetto | Interazione | Tecnica | Stato |
|---|---|---|---|---|
| 5.1 | Codice `game.c` che si scrive, Pong giocabile accanto | | | ✅ |
| 5.2 | **Riprogramma il gioco dal codice**: i numeri del codice si trascinano (o +/−) e il Pong cambia subito: larghezza racchetta, velocità racchetta e palla; il colore della palla si cambia cliccando `PRG32_COLOR_YELLOW` | drag sui numeri, frecce su numero a fuoco | variabili lette dal Pong a ogni frame | 🆕 |
| 5.3 | Radar della missione droni che segue il puntatore | mouse/dito | | ⏳ |
| 5.4 | **Domotica**: casetta a pixel con sei finestre; all'arrivo fa un giro di prova delle luci, poi si accendono al tocco (tutte accese = trofeo) | click, dito | GSAP (`back.out`), `aria-pressed` | 🆕 v3.3 |

Regola v3.3 (feedback di Raffaele Montella): MAYpad32 è hardware generico, PRG32 è un framework open source separato.
Le missioni del prodotto vengono prima (robot e droni, domotica, il tuo progetto); PRG32 e il Pong stanno in un
"Bonus stage · progetto separato" con cornice tratteggiata verde e l'etichetta "PRG32 non è MAYpad32"; nei crediti
il framework e i suoi contributor stanno in un blocco a parte, dopo il prodotto. Nella marquee, nella cutscene, nel boss
e sullo schermo della console 3D non si parla più di PRG32.

## 6. Loadout — comprare è una partita

| # | Effetto | Interazione | Tecnica | Stato |
|---|---|---|---|---|
| 6.1 | Selezione del personaggio, inventario a slot, prezzo a monete | frecce, swipe, click | | ✅ |
| 6.2 | **Carta olografica vera**: strati in parallasse (raggi, prodotto, cornice), riflesso che segue il puntatore, foil arcobaleno con scintille, inclinazione col giroscopio | mouse, dito, giroscopio | CSS 3D + blend sugli strati piccoli | 🆕 |
| 6.3 | **Inserisci il gettone**: per confermare trascini la moneta nella fessura; la macchina vibra, si accende e parte "Player 1 ready" | drag della moneta; click o Invio = inserimento automatico | pointer events + molla di ritorno | 🆕 |
| 6.4 | **Mazzo 3D**: le tre carte sono un carosello (le laterali ruotate e in ombra); si trascina col dito o col mouse con inerzia e aggancio, un tocco su una carta laterale la porta al centro | dito, mouse, frecce, tessere, ← → | solo GSAP (`gsap.set` sulla posizione continua, `expo.out` all'aggancio) | 🆕 v3.1 |
| 6.5 | **Arrivo della carta**: lampo radiale del colore del livello, prodotto che atterra con rimbalzo elastico, raggi che esplodono, lama di luce che attraversa la carta, badge che cade, nome che si decodifica, righe in sequenza, prezzo che conta a scatti con la moneta che gira, slot nuovi che si accendono | | timeline GSAP | 🆕 v3.1 |
| 6.6 | **Una schermata sul telefono**: tessere compatte, mazzo, inventario a 3 colonne, prezzo e pulsante sempre visibili (verificato a 390×844 e 375×667) | | CSS flex + `100svh` | 🆕 v3.1 |
| 6.7 | Regola: nel loadout nessuna `transition` né `@keyframes` CSS. Raggi che girano, prodotto che fluttua, moneta, gettone che oscilla, pressione del pulsante: tutto GSAP, in pausa fuori dalla sezione | | GSAP | 🆕 v3.1 |

## 7. Crediti e finale

| # | Effetto | Interazione | Tecnica | Stato |
|---|---|---|---|---|
| 7.1 | Titoli di coda, volti che si "depixelano" al centro | scroll | | ✅ |
| 7.2 | Continue? 9…0, Insert coin | | | ✅ |
| 7.3 | **Hall of fame**: inserisci le tue tre iniziali (tap o ↑↓ per la lettera, → per la successiva, oppure digitala), classifica dei 5 migliori salvata solo nel browser | tastiera, tap sulle lettere | `localStorage`, nessun dato inviato | 🆕 |

## 8. Su tutto il sito

| # | Effetto | Interazione | Tecnica | Stato |
|---|---|---|---|---|
| 8.1 | HUD, trofei, 8 bit nascosti, Konami | | | ✅ |
| 8.2 | **Colonna sonora chiptune** generata dal vivo (basso, arpeggio, batteria a rumore), parte col pulsante audio | pulsante audio | sequencer Web Audio, nessun file | 🆕 |
| 8.3 | Wipe a pixel tra i mondi | | | ✅ |

## Idee per dopo (⏳)

- Modalità "co-op" con un secondo telefono come controller (WebRTC): serve un server di segnalazione, fuori dallo stack statico.
- Gamepad vero (Gamepad API) per guidare tutto il sito col joypad: facile, da aggiungere se il committente lo vuole.
- Riproduzione 3D dei componenti del bundle FULL (scocca, moduli) per l'unboxing: servono modelli ufficiali.
- Musica originale per il brand al posto del chiptune generato.

## Genspark

Il committente ha citato Genspark: in questa sessione non c'è nessuno strumento o connettore Genspark, quindi non è stato usato.
Tutto è fatto con Three.js, GSAP, Canvas 2D e Web Audio, più i video Higgsfield MAGI-2 già prodotti.

## Prestazioni e accessibilità

- Bloom solo su desktop, blur a ¼ di risoluzione, spento da solo sulle macchine lente; render 3D spento fuori scena.
- Misure (Chromium headless con GPU software, quindi pessimistiche): desktop 38-41 fps, mobile 57,9 fps.
- Fisica dei fili ferma quando il boss è fuori schermo.
- `prefers-reduced-motion`: niente stacco né tuffo nello schermo (la console resta nel titolo), niente scia né titoli
  decodificati, gettone senza volo, fili che si scansano meno; bloom invariato (non è movimento).
- Ogni gesto ha l'alternativa da tastiera: pulsanti 3D = tasti A B C D, taglia = pulsante, gettone = Invio.
