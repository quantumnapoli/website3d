# Moka Extra — THE VELVET EXPERIENCE · Creative brief

## L'idea

Moka Extra descrive il proprio caffè con una parola tattile: **«morbido e vellutato»**. È scritta sull'etichetta della busta **Velvet** e
ritorna nelle schede del **100% Arabica** e della **Miscela Super Bar**. Il concept prende quella parola alla lettera: il caffè raccontato
come un tessuto. Velluto che respira, una goccia di espresso che ne attraversa la trama, la trama che diventa liquida, la confezione che
emerge dalle pieghe.

Il linguaggio è quello di un **editoriale di moda / still-life**: luce teatrale radente, macro sul pelo del velluto e sulla crema,
composizioni centrate, ritmo lento, impaginazione da rivista (colonne strette, capilettera, numeri romani, folio).

> **Regola del committente.** Il luxury è la *regia*, non il *contenuto*. Nessun testo attribuisce a Moka Extra lusso, esclusività,
> rarità o qualità premium non dichiarate. Le parole sono quelle della torrefazione (citate o attribuite: «morbido e vellutato»,
> «intenso e raffinato», «dolce e bilanciato», «torrefazione artigianale», «al bar come a casa»). Il footer lo dichiara.

## Pubblico e obiettivo

- B2C: chi compra caffè in grani o macinato per moka ed espresso, in Italia (le condizioni di vendita limitano le consegne all'Italia).
- Bar e attività: la Miscela Super Bar e il «al bar come a casa» del brand; contatto diretto con la torrefazione.
- Obiettivo del concept: proporre un redesign che trasformi un sito-catalogo Joomla in un'esperienza editoriale, portando all'e-shop
  ufficiale e ai contatti reali.

## Struttura narrativa (8 capitoli)

| # | Capitolo | Funzione | Momento cinematico |
|---|---|---|---|
| I | **Velluto** (hero) | La sequenza CGI dei 6 beat, pinnata e scrubbata | ★ Sequenza 15 s + compositing del packshot ufficiale Velvet |
| II | **Atelier** | Storia verificata: Arezzo, 1983, Angiolo Camaiani, impresa di famiglia, Arabica | Drappeggio a onda (clip-path) sulla foto, immagine che affonda |
| III | **Lookbook** | Quattro tavole da rivista con i testi di Chi siamo / Coffee Experience | ★ Galleria orizzontale pinnata + video CGI scrubbato |
| IV | **Il nostro caffè** | Bio · Velvet · Extra Blend: la linea in busta della home ufficiale | Le buste emergono dal drappo con parallax |
| V | **Collezione** | 5 miscele × 3 formati × 3 macinature + accessori, con link alle schede reali | ★ Collezione su drappi ad arco, packshot scontornati, ombre morbide, parallax |
| VI | **Rituale** | Scegli · Prepara · Gusta (Coffee Experience) | Tre atti che salgono come teli (pin + transform) |
| VII | **Acquista** | E-shop, condizioni di vendita, bar & attività, contatti | — |
| VIII | **Sipario** | Chiusura: due teli di velluto si chiudono verso il monogramma, CTA | Sipario (transform) su still CGI |

## Riferimenti (moodboard: `docs/moodboard.jpg`)

- Ufficiali: logo, buste Velvet/Extra Blend/Bio, sacchetto 1 kg, foto d'ambiente (mani con chicchi, moka, tazzina).
- Generati (GPT Image 2.6 Flare): velluto oxblood a tutto campo, goccia sulla piega, velluto che diventa espresso, busta Velvet
  nel drappo; still per il lookbook (chicchi nella piega, espresso su velluto, velluto zafferano con macinato, velluto cacao con nastro
  di espresso su raso crema).
- Ispirazione di registro (non copiata): still-life di moda, riviste di settore, scenografie teatrali. Nessun layout Awwwards replicato.

## Tono di voce

Italiano, lento, sensoriale ma sobrio. Frasi brevi nei titoli, corsivo per la parola che "accarezza". Mai superlativi propri:
gli aggettivi qualitativi sono solo quelli del brand, tra virgolette o attribuiti.

## Dichiarazioni

Ogni immagine generata porta l'etichetta «CGI · rappresentazione»; le foto ufficiali «Fotografia · mokaextra.it»; il packshot
composto nel finale della hero «Packshot ufficiale Moka Extra». Footer `.concept-note` con la dicitura richiesta.

## Loading e ingresso

**Idea.** Il sito si apre come un teatro: *sipario chiuso*, velluto bordeaux a pieghe verticali con un pelo finissimo che cattura la luce.
Sulla cucitura tra le due ante il monogramma di Moka Extra (i tre elementi del marchio: disco, ovale inclinato, tre stelle) viene
**ricamato da un filo d'oro** che si disegna in tempo reale con il progresso del caricamento (`--pre`): prima il disco, poi l'ovale, poi
un secondo giro a punto filza (tratteggio), infine le tre stelle che si riempiono d'oro una dopo l'altra. Una piccola «punta dell'ago»
luminosa segue il tratto in corso. Nell'ovale compare il marchio in due righe, come nel logo («Moka / Extra», Bodoni Moda), sotto il
folio «Arezzo, MCMLXXXIII» (fatto verificato, già usato nel capitolo II) e la percentuale. Riflessi di luce (due fasce diagonali di
gradiente) scorrono lentamente sul tessuto e un alone caldo cresce dietro al monogramma con il filo. Nessuna scritta afferma lusso o
qualità: sono solo marchio, luogo e anno.

**Perché è di questo brand.** Il concept prende alla lettera «morbido e vellutato» (etichetta Velvet): il caricamento è il tessuto
stesso. Palette del design system (`--v-*`, `--oxblood`, `--gold`, `--cream`), solo Bodoni Moda e Montserrat, stesso pattern di pieghe
dei teli del Sipario finale (variabile condivisa `--velvet-pleats`). Non è una barra e non è il loading di nessun altro sito.

**Tempi (rete veloce, misurati).** `min` 1600 ms; progresso al 100 % ≈ 1,6–2,1 s; uscita 1,7 s; `data-intro="done"` a ≈ 3,4–3,6 s.
Con rete lenta (`--throttle`) il filo cuce piano già prima dell'idratazione (animazione CSS di `--pre` fino a ~20 %, via `@property`)
e poi segue il progresso reale; `done` ≈ 7,7 s (massimo del kit 7 s + uscita).

**Uscita: «sipario».** Il filo ha chiuso il disegno: l'etichetta e le luci svaniscono (0,45 s), le **due ante si aprono in orizzontale**
(`xPercent` ∓100 + `scaleX` 0,7 con origine sul bordo esterno: il tessuto si raccoglie ai lati, 1,45 s, `power2.inOut`, la destra con
50 ms di ritardo). Il monogramma è centrato sul bordo interno di ciascuna anta, quindi **si divide a metà** e le due metà scorrono via
con il tessuto. Durante l'apertura le pieghe si fanno più profonde (overlay di ombre che sale) e ogni anta proietta un'ombra sulla hero
(`.pre-cast`, dissolve a fine corsa). Dopo 0,5 s (ante appena socchiuse) `pre.reveal()` fa partire l'ingresso; a 1,7 s `pre.release()`.
Solo `transform` e `opacity` (nessun layout animato). Reduced motion / deep link: dissolvenza di 0,4 / 0,2 s.

**Ingresso nella hero (2,4 s, `onReveal`).** Stesso linguaggio, tutto *spostato* in `onReveal` con stati iniziali impostati da GSAP
(solo se non reduced-motion; niente CSS legato a `data-intro`):
- la camera si assesta: `.hero-media` scala 1,13 → 1 (`expo.out`, 2,4 s), poster e sequenza insieme;
- un riflesso di luce attraversa il velluto (`.hero-sheen`, fascia di gradiente che scorre in 2,1 s);
- il titolo «The Velvet / *Experience*» (Bodoni) **emerge lentamente come un rilievo illuminato**: maschera a gradiente che avanza
  da sinistra (proprietà di sola pittura `--m`), prima «The Velvet», poi «Experience» in oro, con una lieve salita di 22 px;
- kicker, sottotitolo, «Scorri» e tag CGI compaiono in sequenza;
- il monogramma di navigazione **si ricama**: un anello d'oro (filo SVG `stroke-dashoffset`) si disegna attorno al logo mentre il logo
  entra (scala 0,84 → 1) e le voci della nav scendono con stagger. L'anello resta come dettaglio permanente della nav.
Non toccano le proprietà pilotate dallo scroll (`.hero-intro`, beat, veil, pack, `.hero-cue`): si animano i figli o i wrapper, e lo
scrub della hero (pin, sequenza) è invariato. Al termine `clearProps` di tutto.
