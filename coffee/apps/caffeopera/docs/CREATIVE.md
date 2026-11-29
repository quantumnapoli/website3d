# Caffè OPERA — THE ART OF COFFEE · creative brief

## Idea
Caffè OPERA scrive su ogni confezione «più di un caffè, un'opera d'arte!» e dà alle sue miscele i nomi di Leonardo, Raffaello,
Michelangelo e Donatello. Il concept prende il brand alla lettera: **il sito è una galleria d'arte contemporanea**. Il visitatore
non "scorre una landing", visita otto sale. Il caffè diventa una scultura liquida; le confezioni reali diventano opere su piedistallo,
con didascalie museali (titolo, materia, formato) che contengono solo dati verificati.

## Tono
Solenne, silenzioso, preciso. Molta aria. Nessuna esclamazione oltre a quella del brand. Il lusso non è dichiarato: è nello spazio,
nella luce e nel ritmo lento.

## Percorso (pianta della galleria)
| Sala | Nome | Ruolo narrativo | Momento cinematico |
|---|---|---|---|
| I | Scultura liquida (Ingresso) | hero: un'opera appesa alla parete; scorrendo la cornice si apre e si entra nell'opera | **(a)** sequenza CGI 15 s pinnata in 6 beat + packshot ufficiale in compositing al beat VI |
| II | Il manifesto | chi è Caffè OPERA, con le parole del brand | testo che "si accende" parola per parola, maschera radiale sull'opera (spirale) |
| — | Varco | passaggio tra le sale | **(c)** dolly-in sul corridoio CGI, il varco si apre a tutto schermo (clip-path inset calcolato sulla porta) |
| III | I Maestri | le 5 opere-miscele su piedistalli in una sala buia | **(b)** sala orizzontale pinnata, luce che si accende sull'opera al centro, parallax prodotto/piedistallo/ombra |
| IV | La materia | proporzioni Robusta/Arabica dichiarate, la torrefazione, Donatello a fiamma diretta | colonne-scultura che crescono dal pavimento; video CGI della tazzina guidato dallo scroll in una vetrina che si apre |
| V | Inventario | catalogo reale filtrabile (23 opere) + 11 sistemi | allestimento a gruppi, didascalie museali con prezzo e link alla scheda |
| VI | Opera Family Box | la box assortita come installazione "270" | 270 punti (uno per cialda, nei colori delle miscele) che si accendono in ordine di composizione |
| VII | Informazioni per la visita | shop, spedizione, promo, contatti, WhatsApp, rivenditori | — |
| VIII | Uscita | chiusura con il motto e CTA | cono di luce che si accende sul logo |

## Riferimenti (moodboard: `docs/moodboard.jpg`)
- **Reali** (sito ufficiale): logo bronzo-oro con filetto tricolore; cialde argento con fascia colore per miscela; astuccio magenta e oro
  della Monorigine India; Family Box; Slot Inox.
- **Generati** (Higgsfield, dichiarati "CGI · rappresentazione"): sala bianca con piedistallo e cono di luce; goccia → nastro/corona
  di espresso → tunnel ambrato → cialda Leonardo sul piedistallo; corridoio con varco su sala buia; spirale di chicchi su pietra;
  tazzina su pietra con filo di espresso.
- Linguaggio da museo d'arte contemporanea (white cube, wall label, pianta delle sale, faretti zenitali), reinterpretato senza copiare
  layout noti: la navigazione è una vera pianta cliccabile, le didascalie portano solo dati del brand.

## Differenza dagli altri 9 siti
Nessun video "fullscreen da subito": l'esperienza parte da una **parete bianca con un'opera incorniciata** e un'etichetta museale.
Unico sito con navigazione a pianta, sala orizzontale buia con piedistalli, installazione a punti e didascalie da museo.

## Regole di autenticità applicate
Solo dati del sito ufficiale (vedi `RESEARCH.md`); ogni visual generato con IA ha la dicitura CGI; le foto di prodotto ufficiali sono
indicate come tali; nessun form, nessun pagamento, tutti i CTA portano allo shop/contatti ufficiali; concept-note nel footer.

## Loading e ingresso («Ingresso in galleria»)
**Idea.** Prima di entrare in una galleria si attraversa l'atrio: parete bianca, luce da faretto, la pianta delle sale. Il loading è quell'atrio. Al centro la
**pianta delle otto sale** (la stessa della navigazione, in scala 3,2×): una sala alla volta si accende in ambra con il progresso reale (`--pre`), mentre una
**didascalia museale** scorre da «Sala I · Scultura liquida» a «Sala VIII · Uscita» («Allestimento · 3 / 8») e dal faretto, in alto, pende una **goccia di
espresso** che si forma (si allunga e si assottiglia al collo) lungo un filo. Solo testi reali del brand: nomi delle sale come nella pianta, «Caffè OPERA · The Art of
Coffee». Nessun anno, sede o storia.

**Tempi.** `min` 1500 ms; senza ostacoli di rete `reveal` a ~2,5 s e `done` a ~3,5 s (misurato 3,5–3,6 s). Con rete lenta (1,6 Mbit/s, 150 ms) il kit aspetta il vero
caricamento: `done` a ~6,8 s locale / 4,4 s remoto. L'uscita dura ~1,9 s.

**Uscita: portale/varco (dolly-in).** A caricamento concluso la didascalia si congeda e torna a «Sala I · Ingresso» (il giro si chiude dove comincia), il filo
risale, la **goccia si stacca, cade al centro e si schiaccia** (cerchio d'acqua piatto, come sul pavimento) e nel punto d'impatto la parete si **fende**: una
fenditura di luce che diventa **rettangolo-porta** (cornice bronzo chiaro e alone sulla parete). Dopo un respiro la porta **cresce fino a tutto schermo** (expo.inOut,
~1 s) mentre la hero, vista attraverso, si avvicina (scala 0,86 → 1): è il dolly-in. La parete è un solo `clip-path: polygon(evenodd)` con un «buco» che si allarga
(niente width/height: regola CLS). In parallelo **la pianta vola** in basso a sinistra e atterra esattamente sulla vera pianta di navigazione (FLIP con transform);
su mobile, dove la pianta non c'è, svanisce e la barra Pianta/Shop entra dal basso. È diverso dal varco in clip-path tra le sale (lì un inset sull'immagine del
corridoio, sala buia oltre la porta): qui è l'ingresso del sito, parete su parete, con cornice e luce che «fuoriesce» dalla porta.

**Ingresso nella hero** (parte da `onReveal`, 2,1 s): vista dalla porta la sala è in penombra e l'opera, appesa a **due fili**, è l'unica illuminata dal **faretto**
(velo radiale); poi la sala si accende (velo → 0), il quadro scende lungo i fili, il titolo «L'arte del caffè» sale parola per parola in maschera, poi sottotitolo
e testo; la **didascalia a parete** («Scultura liquida · Espresso in sospensione, 2026») si scrive da sinistra con un clip-path; l'header scende, la pianta
compare (arrivata dal loading) e «Scorri» chiude. Stati iniziali impostati con GSAP (senza JS la pagina è leggibile), solo transform/opacity/clip-path, senza toccare
`--it/--ir/--ib/--il` né `lens` dello scrub della hero. Nella hero non esistevano animazioni d'ingresso da spostare: l'unica cosa simile era la dissolvenza del
poster (`data-hidden`), lasciata com'è. Reduced-motion e deep link: solo dissolvenza ≤ 0,4 s e hero subito visibile.

**Perché è del brand.** È la metafora del sito (galleria d'arte) portata al primo secondo: pianta, didascalia, faretto, goccia = «scultura liquida», porta = ingresso
nella sala I. Lento, solenne, spazio negativo, Instrument Serif su bianco muro, bronzo del logo come unico accento.
