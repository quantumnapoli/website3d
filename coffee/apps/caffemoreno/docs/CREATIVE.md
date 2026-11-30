# Caffè Moreno — Creative brief · NAPOLI ENERGY

![moodboard](moodboard.jpg)

## Idea

L'energia di Napoli raccontata dal **movimento del caffè**: una goccia nel buio libera un'onda, l'onda diventa vortice, il vortice prende il
profilo del Vesuvio (lo stesso che Caffè Moreno stampa sulla sua latta Top Espresso), la camera attraversa la materia e atterra sul
packaging reale. Il sito prosegue con la stessa fisica: **impulsi, collisioni, velocità**. Nessuna cartolina: niente golfo, Pulcinella o
mandolini — Napoli è energia urbana, notte, basolato bagnato, luce rossa e blu, tipografia che si deforma con lo scroll.

## Direzione artistica

- **Buio profondo + colori del brand a piena saturazione**: rosso MORENO #D51422 (logo), blu notte delle buste Linea Bar, carta.
- **Tipografia cinetica**: Anton enorme (parente del wordmark MORENO), che si inclina e si allunga con la velocità di ScrollTrigger;
  parole che entrano a raffica (SplitText, expo.out); lettere che esplodono (hero e wipe).
- **Layout a tagli diagonali e split-screen**: blocchi a tutta pagina che entrano da lati opposti e si sovrappongono ("si urtano").
- **Motion language**: rapido, a impulsi, power4/expo; wipe a colore pieno; niente fade lenti.
- **Navigazione**: pill inferiore fissa con ticker reattivo alla velocità, "← Lab", Menu a tutto schermo (wipe rosso), CTA Shop sempre presente.

## Momenti cinematici (≥3)

1. **Hero pinnata** (600% desktop / 520% mobile): sequenza CGI 15 s, 6 beat del committente, didascalie sincronizzate, tick di avanzamento;
   il titolo "Napoli Energy" esplode al primo impulso; chiusura in **compositing** con il packshot ufficiale della latta su lama rossa diagonale.
2. **Wipe diagonale "Energia"** (pin 240%): "NAPOLI" a tutto schermo, una lama rossa taglia lo schermo in diagonale, le lettere esplodono,
   emerge "Tostatura scura." con la citazione ufficiale; un secondo wipe blu notte porta a "Dal chicco verde alla latta".
3. **Catalogo orizzontale pinnato e trascinabile**: 18 prodotti reali, packshot ufficiali scontornati su lastre diagonali nel colore del pack;
   la velocità dello scroll inclina le card (skewX); chip per saltare alla linea; su mobile carosello touch con scroll-snap.
4. Extra: **Storia a blocchi che si urtano** (bande colorate a taglio diagonale che entrano da lati alterni, anni giganti in parallax);
   **Cultura**: vortice CGI scrubbato dentro una maschera circolare che si apre; marquee cinetici con skew sulla velocità.

## Percorso narrativo

Hero (goccia → Vesuvio → latta) → Identità (Napoli, tre generazioni, numeri verificati, 3 pilastri) → Storia (anni '60 → oggi) →
Energia/Tostatura (wipe) → Processo (selezione, miscela, tostatura, conservazione + capacità) → Catalogo reale → Cultura dell'espresso
(Gambrinus, Caffè Greco, monoporzionato) → Shop & Ho.Re.Ca. (B2C/B2B split, contatti, catalogo PDF, export) → Finale con CTA.

## Contenuti generati

Tutti i visual CGI (sequenza, vicolo notturno, chicchi, estrazione, vortice) portano l'etichetta "CGI · rappresentazione"; il packaging
nelle foto prodotto è sempre la foto ufficiale ("foto prodotto ufficiale"). Il footer `.concept-note` dichiara la natura dimostrativa.

## Loading e ingresso

**Idea: «NAPOLI si riempie».** Il loading è la parola NAPOLI a lettere enormi (Anton, ~34 vw: una tazza gigante). Sul fondo ink e sulla lastra diagonale blu notte
(i due colori dei wipe del sito) la parola ha solo il contorno; con il progresso REALE si riempie dal basso di **rosso Moreno** con un bordo di **crema** (#E7A157,
la crema dell'espresso). La superficie del liquido è **inclinata** (la diagonale del brand) e a ogni 12,5 % riceve un **impulso** che la fa ondeggiare
e smorzarsi: ritmo secco, a colpi, non una barra che scorre. A sinistra il contatore gigante in Anton (0 → 100 %) con l'etichetta «Estrazione», che a fine corsa diventa «Servito».
In alto il logo ufficiale (stessa posizione di quello della hero, per continuità) e il claim stampato sui pack: «Il vero espresso napoletano». Nessuna cifra inventata:
il solo numero è la percentuale di avanzamento.
- **Desktop** 1440×900: parola a tutta larghezza, contatore in basso a sinistra, angolo in basso a destra libero (badge Netlify).
- **Mobile** 390×844 (progettato, non ridimensionato): la parola **ruota di 90°** e si legge dal basso, a colonna alta quanto lo schermo; la tazza si riempie
  dal basso verso l'alto lettera per lettera (N-A-P-O-L-I), il contatore sta a sinistra della colonna, la lama sale invece di correre.
- **Pilotaggio**: `--pre` (kit) → livello del liquido via `calc()` nei `clip-path` dei tre strati (contorno, crema, rosso); `pre.subscribe` solo per contatore e ondeggiamento (`--tilt`).
  Prima dell'hydration (JS lento) il server mostra già la tazza che si riempie piano fino al 18 % (animazione CSS di `--pc`, `@property`): il loading non sembra mai morto.
- **Progresso reale** = font + poster della hero. La sequenza non viene attesa (vedi QA: con rete reale i primi fotogrammi arrivavano dopo 4–5 s); continua a caricarsi dietro l'ingresso.

**Tempi** (`min` 1500 ms): riempimento 0 → 100 % in ~1,6–1,8 s; uscita 1,4 s; `data-intro="done"` a ~3,0 s con rete veloce. Rete lenta: dopo 7 s si entra comunque.

**Uscita — famiglia «lama diagonale».** A tazza piena la parola «batte» (scale 1,045 in 0,28 s) e l'interfaccia sfuma; poi una **lama rossa inclinata** (30 % della larghezza, sbalzo 26 %)
spazza lo schermo da sinistra a destra, **seguita da una lama blu notte** più stretta (lo stesso doppio colpo del wipe «Energia»). Davanti alla lama la parte di loading ancora da tagliare
scivola via spinta dal filo (x +6 vw); dietro, la hero. Sono tre ritagli `clip-path` (poligoni) animati da un solo valore. Su mobile la lama sale dal basso. A ~0,6 s dall'inizio dell'uscita
parte `pre.reveal()`, a 1,4 s `pre.release()`. Reduced-motion e deep link: solo dissolvenza ≤ 0,4 s.

**Ingresso della hero** (`onReveal`, 1,9 s, tutto con `gsap.set` solo se non reduced-motion e senza hash):
- **titolo**: le lettere di NAPOLI / ENERGY tornano a posto da posizioni, rotazioni e scale casuali (l'esplosione dello scroll vista al contrario, `expo.out`, stagger casuale),
  un colpo di `skewX` sulle righe, e NAPOLI «raffredda» da rosso Moreno (il colore del loading) a bianco;
- **vortice/goccia**: `.hero__media` arretra da scale 1,2 a 1 (assestamento, push-in inverso);
- **pillola** in basso: sale da sotto, i suoi elementi entrano a cascata e il ticker parte a razzo (boost di velocità) e rallenta;
- logo (dall'alto), tag CGI (da destra), testo introduttivo (apertura a `clip-path` dal basso) e tick dei beat (da destra, a stagger).
Lo scrub della hero è invariato: le lettere animano `.ch__i` (involucro interno) mentre l'esplosione dello scroll anima `.ch`; il testo introduttivo anima `.hero__intro-i`.
Nessuna proprietà di layout è animata (solo `transform`, `opacity`, `clip-path`, colore): CLS misurato 0,004 locale / 0,014 remoto.

**Perché è di Moreno**: Anton è il parente del wordmark MORENO; rosso e blu notte sono i colori del pack; la crema color #E7A157 è l'accento del sistema; la diagonale e il
doppio wipe rosso+blu sono già nel sito (Energia, lama della hero); l'impulso e lo scatto sono il linguaggio «Napoli Energy».
