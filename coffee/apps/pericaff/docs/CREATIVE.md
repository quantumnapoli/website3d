# PERICAFF — Creative brief · COFFEE & CINEMA

![moodboard](moodboard.jpg)

## Idea
Un film italiano d'autore reinterpretato in digitale. Il sito **è** una proiezione: si spengono le luci, si apre il sipario, il
visitatore scorre "scene" numerate come in una sceneggiatura (SC. 1 → SC. 9) fino ai titoli di coda. Il mondo è in bianco e nero da
pellicola; **solo il caffè e il prodotto Pericaff hanno colore** (accento selettivo, rosso/giallo dal logo e i colori reali dei
packaging). Il formato panoramico 2.39:1 (bande nere) si apre a tutto schermo nel momento in cui la pellicola "diventa presente".

## Il gancio autentico (e il suo limite)
Il sito ufficiale racconta che la prima bottega era «sulla via Tiburtina, vicino agli stabilimenti di posa della De Paolis, quando il
cinema italiano era florido». È l'unico punto di contatto reale tra Pericaff e il cinema e viene usato **solo come citazione fedele**.
Tutto il resto (Roma anni Sessanta, sipario, cartelli, ciak) è **regia**, dichiarata in una "Nota di regia" (SC. 2) e nei titoli di coda.
Nessun film, attore, set o anno viene attribuito al marchio; nessun anno di fondazione (non dichiarato dal brand).

## Pubblico e obiettivo
- B2B (bar, ristoranti, Ho.Re.Ca. — il cuore dichiarato del business: «presente in buona parte dei bar e ristoranti d'Italia») e B2C
  (shop online: grani, specialty, macinato, monodose, regali).
- Obiettivo del concept: proporre a Pericaff un redesign memorabile e romano, che trasformi un catalogo ampio (31 referenze) in
  un'esperienza narrativa e porti a due azioni reali: **shop** e **contatto commerciale**.

## Tono
Elegante, ironico quanto serve (il «99% è caffè» di Leandro Perifano), mai nostalgico di maniera. Lingua italiana, frasi brevi da
sottotitolo; citazioni del brand fedeli tra «».

## Struttura narrativa (9 scene)
| SC. | Scena | Funzione | Momento cinematico |
|---|---|---|---|
| 1 | Titoli di testa | Hero: sequenza CGI 6 beat, scrub pinnato | **(a)** sequenza pinnata 15,6 s + letterbox che si apre + timecode + sottotitoli a stacco + carrellata del cartello prodotto |
| 2 | La bottega | Identità verificata (via Tiburtina, tostatrice a legna, 60 anni), nota di regia | **(b1)** iris wipe che apre la scena; flashback CGI scrubbato |
| 3 | Il cast | Famiglia Perifano come "cast" tipografico, valori, produzione artistica | titoli in stacco netto, carrellata laterale |
| 4 | Il metodo | Processo documentato in 4 inquadrature (découpage) + 5 aggettivi + sala polifunzionale | "sviluppo" dal B/N al colore, carrellata |
| 5 | Il cartellone | 8 miscele in grani come locandine | **(c)** carrellata orizzontale pinnata, packshot in parallasse 2.5D |
| 6 | Altogradimento | "Fine primo tempo" → iris → "Secondo tempo"; provino a contatto delle 9 monorigini con dati tecnici | **(b2)** intervallo pinnato con iris tra atti; matita grassa rossa sul fotogramma scelto |
| 7 | Monodose & dispensa | Cialde ESE, capsule compatibili, ginseng, orzo, macinato, regali «Dedicato a Roma» | tabellone "oggi in programmazione" |
| 8 | Al bar | Due biglietti (casa / bar e ristoranti) + botteghino con contatti reali | biglietti in carrellata opposta |
| 9 | Titoli di coda | Concept note, crediti reali e fonti, CTA finale | rullo dei titoli pinnato |

## Riferimenti (ispirazione, non copia)
Grammatica del cinema italiano d'autore anni '60: bianco e nero contrastato, intertitoli, ciak, sottotitoli, "Fine primo tempo",
cartelloni da sala. Nessun fotogramma, film o locandina reale riprodotti.

## Contenuti generati vs ufficiali
- CGI (Higgsfield): sequenza hero, flashback tostatrice → etichette "CGI · rappresentazione cinematografica" e "Flashback · ricostruzione CGI".
- Ufficiali (pericaff.com): logo, tutti i packshot del catalogo, 6 fotografie d'ambiente (crediti nei titoli di coda).


## Loading e ingresso
**Idea.** Il cartello di testa di una pellicola (*film leader*): prima che il film cominci, la sala vede il conto alla rovescia. Dentro il
formato 2.39:1 (bande nere, le stesse del letterbox della hero) un cerchio con mirino e tacche, l'ago rosso che spazza e il numero che scende
**8 → 2**; graffi verticali a scatto, grana e leggero ballo del fotogramma, tutto in bianco e nero. Il numero è guidato dal **progresso
reale** del kit (font, poster della hero): un numero ogni settimo di avanzamento. Nelle bande: «Pericaff · Coffee & Cinema · Roma», una
fila di perforazioni che si accende di rosso (`--pre`) e la percentuale come «Partenza». Il cinema è **una scelta di regia dichiarata**
(l'unico legame reale resta la frase sulla bottega vicino agli stabilimenti De Paolis): nessun film, attore o anno è attribuito al brand;
le uniche cifre sono 8→2 (convenzione del cartello) e 2.39:1 (formato scelto dalla regia).

**Tempi (rete veloce, misurati).** Minimo 1,7 s (`min: 1700`) per leggere il conto; uscita 1,4 s; `data-intro="done"` a ≈ 3,2–3,3 s dall'inizio della
navigazione (reveal a ≈ 2,5 s). Con rete lenta (1,6 Mbit, 150 ms) si entra quando i caricamenti reali finiscono (≈ 8 s: il kit attende font e poster;
l'ago continua a girare in solo CSS anche prima dell'idratazione, quindi il loading non sembra fermo).

**Famiglia di uscita: «letterbox».** Dopo il «2» e un attimo di tenuta: **un solo flash di fotogramma** bianco (≈ 2 fotogrammi pieni, ≈ 100 ms sopra
metà luminosità, decadimento in 0,3 s: 1 lampeggio, ben sotto il limite di 3 al secondo), il cartello sparisce e nella finestra appare la hero; le
bande nere fanno un piccolo passo indietro (anticipazione) e si aprono (`expo.inOut`, 0,95 s, solo `translateY`) **dal 2.39:1 al pieno schermo**. A metà
apertura `pre.reveal()` fa partire l'ingresso. Su mobile le bande sono 22 svh (non un 2.39:1 reale, che lascerebbe 163 px di finestra): il cartello è
ricomposto in verticale (cerchio 76 vw, etichette in alto a sinistra e in basso a destra della finestra, nulla nell'angolo del badge Netlify).
Reduced-motion e deep link: solo dissolvenza (0,4 s / 0,2 s), nessun movimento.

**Ingresso della hero (2,2 s dal reveal, stesso linguaggio).** La ripresa parte più stretta (`scale 1.1 → 1`, 2,4 s, assestamento di camera). A pieno
formato resta un istante la sala vuota col fascio di luce; poi **il ciak richiude il quadro** nel 2.39:1 (riempimento delle bande `scaleY 0→1`), la stecca del
ciak (nuovo `.slate` nella scheda dei titoli, separato da `.ciak` perché la regia secondaria non lo tocchi) batte (`rotate -24→0`, `power4.in`, 0,2 s) e a
**stacco netto** compaiono: testata, timecode «00:00:00:00» e «SC. 1 — Ciak 1», i titoli «Coffee & Cinema», «Pericaff», «Il caffè secondo passione», la nota di
Roma, l'invito a scorrere, il primo sottotitolo e infine il **rullo delle scene SC.1–9**, che si accende un fotogramma alla volta. Nelle animazioni
d'ingresso non si toccano le proprietà pilotate dallo scroll (`[data-lb]` scaleY, `[data-hud]`/`[data-titlecard]` autoAlpha, `[data-reelbar]`, canvas): solo
figli e riempimenti interni. Lo scrub della hero (pin, sequenza, beat 5 in cui le bande si aprono davvero «al presente») resta identico.
Gli stati iniziali si impostano con GSAP solo dopo il primo paint del testo dei titoli (elemento LCP) e solo se non reduced-motion e senza deep link.

**Perché è del brand.** Abril Fatface per marchio e numero, Bodoni corsivo per i sottotitoli, Archivo condensato per etichette e timecode; palette
acromatica con il solo rosso del logo (ago, perforazioni) e il giallo del logo per «Roma»; stesse bande 2.39:1, stesso ciak e stessi stacchi netti del resto
del sito: il loading è il primo «ciak» del film, non un'aggiunta.
