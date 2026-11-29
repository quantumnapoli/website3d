# CREATIVE BRIEF — Evan Caffè · THE COFFEE MACHINE

## Insight
Evan Caffè scrive di sé una frase rara per una torrefazione: *“non produciamo a quantità industriale”*. È una piccola
torrefazione artigianale di Ravenna (1995) che però fa cose da officina di precisione: confeziona cialde in carta filtro
compostabile in due diametri (E.S.E. e Ø 38), capsule compatibili con tre famiglie di sistemi, e — caso raro in Italia —
cialde di orzo e cicoria. Il concept del committente, “The Coffee Machine”, chiede industrial luxury. La tensione creativa è
quindi: **usare il linguaggio di una macchina perfetta per raccontare un lavoro a piccole dosi.** La macchina CGI è il
*sogno tecnico*; il processo reale è dichiarato a parte, con parole e foto dell’azienda.

## Idea
Il sito è una **tavola tecnica che prende vita**. Un pannello di controllo fisso con spie e contatori pilota la visita;
ogni sezione è una “tavola” numerata (Fig. 01, Tav. 01, Tav. 02…) con crocini di registro, quote, cartiglio e numerazione
componenti. Lo scroll è la manovella: assembla la macchina, ne mostra l’anatomia, chiude la serranda, esplode i formati reali,
apre le schede tecniche del catalogo.

## Pubblico
- B2C: chi beve caffè a casa con moka, macchina espresso, cialde E.S.E./Ø38 o capsule compatibili; chi cerca orzo e cicoria.
- B2B: uffici e aziende (macchine in comodato d’uso gratuito), titolari di partita IVA (condizioni riservate sullo shop),
  torrefazioni/vending/negozi (conto lavoro, cialde a proprio marchio).

## Tono
Preciso, asciutto, da documentazione tecnica, con una sola concessione emotiva per sezione. Titoli in maiuscolo spaziato,
etichette monospace, frasi del brand riportate fedeli (“Da crudo a cotto”).

## Momenti cinematici (≥ 3)
1. **Hero pinnata — Fig. 01**: sequenza CGI 15 s / 180 fotogrammi scrubbata dallo scroll nei 6 beat del committente
   (componente nel buio → ingresso componenti → assemblaggio → attraversamento dell’oblò → macchina in funzione → rivelazione
   della busta). HUD sincronizzato: elenco beat con spie, didascalie a otturatore (`steps()`), righello con 6 segmenti,
   timecode e contatore fotogrammi reali, quota verticale, scheda “foto ufficiale” della busta che si aggancia con overshoot al B06.
2. **Anatomia + serranda — Tav. 01**: esploso CGI della torrefattrice con 9 richiami numerati che si disegnano a scatti;
   a fine pin 10 lamelle d’acciaio si chiudono a scatti con timbro “Cambio scena · dalla rappresentazione al prodotto reale”.
3. **Esploso dei formati — Tav. 02**: la serranda si riapre; 13 packshot ufficiali scontornati partono impilati al centro
   come un pacco assemblato e “esplodono” lungo l’asse con overshoot, steli tratteggiati, numerazione, parallasse a 3 livelli
   di profondità e cartiglio.
4. **Catalogo a schede tecniche**: filtri a interruttori con spia (formato × sistema), riordino con GSAP Flip e ingresso a otturatore.
5. **Finale**: ante d’acciaio che si aprono sull’ultimo fotogramma della macchina, CTA verso lo shop.

## Regola di autenticità
- Tutto ciò che è CGI porta l’etichetta “CGI · rappresentazione” (hero, anatomia, finale, footer).
- Il capitolo **Processo reale** usa solo testi pubblicati da Evan Caffè e una foto ufficiale; nessun parametro tecnico inventato.
- Catalogo: solo prodotti Evan in vendita sullo shop (prodotti di altri marchi esclusi), con foto ufficiali.

## Moodboard
`docs/moodboard.jpg` — riferimenti reali (logo, insegna, banco vendita, packaging oro, cialde) + keyframe generati
(torrefattrice 16:9 e 9:16, oblò, rivelazione, esploso) + palette e campioni tipografici.

Riferimenti di linguaggio (non copiati): fotografia industriale con luce a lama (strip light), tavole esplose da manuale
d’officina, cruscotti con spie analogiche, serrande di laboratorio.

## Loading e ingresso
**Idea — «avvio macchina».** Il loading è una **serranda d’acciaio chiusa** (12 lamelle con rivetti e barra di fondo con filo d’oro) su cui è
montata la targhetta di un pannello di controllo: logo Evan su targhetta di carta, **manometro SVG** (51 tacche, arco e lancetta oro)
il cui valore è il progresso reale (`--pre` del kit: font + poster della hero), **barra a 24 segmenti**, **dieci righe di log in mono**
(«PRE-HEAT · AVVIO CICLO», «CHECK 01/09 · TRAMOGGIA DI CARICO» … «CHECK 09/09 · VASCA DI RAFFREDDAMENTO», ognuna `···` → `OK`) e la fila
delle **nove spie** 01–09 che si accendono in sequenza. Le nove verifiche sono i nove richiami della Tav. 01 (Anatomia) e le nove spie sono
quelle del pannello di controllo del sito: il loading anticipa la struttura della pagina. Sulla targhetta resta sempre l’etichetta
«CGI · rappresentazione — non è l’impianto di Evan Caffè»: le righe di log sono linguaggio di regia, non dati tecnici né l’impianto reale
(l’unico fatto riportato è «Ravenna · dal 1995», verificato in `RESEARCH.md`).

**Tempi.** `min` 1,5 s (dall’inizio della navigazione); con rete veloce `data-intro="done"` a ≈ 3,1 s. Uscita 1,6 s: la targhetta si spegne a
scatti (`steps(3)`, 0,2 s), poi la **serranda si solleva in 7 strappi** (ognuno `power3.out`, 0,15 s + pausa 0,04 s): ogni lamella sale di una
quota proporzionale al suo posto, quindi si **accatastano** verso il cassonetto in alto come in una vera saracinesca, mentre la barra
di fondo con il filo d’oro sale per ultima, spandendo luce calda sulla hero. A ≈ 0,5 s dall’inizio della salita `pre.reveal()` fa partire
l’ingresso. Rete lenta: il progresso resta onesto (il loading attende font e poster, con tetto a 7 s); deep link `#ancora` e
`prefers-reduced-motion`: solo dissolvenza breve (≤ 0,4 s), nessuna serranda, nessun ingresso.

**Famiglia di uscita: serranda** (lamelle d’acciaio orizzontali che si sollevano a scatti). Perché è di Evan: è il segno ricorrente del sito
(la serranda di fine Anatomia, l’apertura dei Formati, il titolo «a serranda»); il loading è la prima volta che la si vede *chiusa*,
e il sito comincia aprendola.

**Ingresso della hero (≈ 2 s, parte da `onReveal`).** «Accensione del pannello»:
1. la macchina si **assesta**: push-out della scena 1,14 → 1 (`power3.out`, 2 s) con luci che salgono a gradini (`steps(6)`, 0,2 → 1);
2. la barra HUD scende a scatti (`steps(4)`) e fa il **test lampade**: le nove spie (su mobile le quattro della dock) si accendono una dopo l’altra
   e tornano al proprio stato; i crocini di registro si agganciano con overshoot;
3. il titolo **«Torrefazione artigianale romagnola»** si compone a scatti: ogni riga si apre da sinistra con `clip-path` a `steps(9)` e
   salita di un terzo di riga, righe sfalsate di 0,17 s; poi sottotitolo, scroll-hint e HUD a `steps(4)`;
4. il righello: le sei spie di fase si accendono in sequenza e le tacche si disegnano; compaiono i riferimenti dei sei beat.
Si animano solo `transform`, `opacity`, `clip-path` (CLS 0); le proprietà dello scrub (pin, sequenza, titoli di fase) non sono toccate.
Il titolo in `cqi` non cambia: l’ingresso agisce su clip-path/translate, mai sulla dimensione.
