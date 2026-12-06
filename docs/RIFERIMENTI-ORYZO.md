# Riferimenti: gli effetti di oryzo.ai

Analisi del 6 dicembre 2026 di **oryzo.ai**, il sito di un prodotto inesistente (un sottobicchiere di sughero
presentato come se fosse un'intelligenza artificiale) fatto dallo studio Lusion come vetrina delle proprie capacità.
Serve a scegliere effetti per i concept dei siti della repo: **si studia il metodo, non si copia il sito**
(niente codice, shader, modelli, foto o testi di oryzo nei nostri siti).

## Come è stato analizzato

- Pagina aperta in Chromium headless a 1440×900 e fotografata ogni 700 px di scroll (circa 140 fotogrammi, dall'apertura
  al footer). Le catture restano fuori dalla repo.
- Letto il JavaScript della pagina (Astro + motore three.js proprietario, circa 1 MB) e i suoi 103 shader: i nomi delle
  classi e la logica di scroll confermano come funziona ogni sezione.
- **Certezza:** **V** = visto nel codice; **D** = dedotto dai fotogrammi.
- **Input** = cosa muove l'effetto: `scroll`, `mouse`, `hover`, `click`, `drag`, `tempo`, `testo`.
- **Catalogo** = effetto simile già in `docs/gsap/` (numero), oppure `—`.

## L'impianto comune

- **Un solo canvas WebGL fisso** dietro tutto l'HTML. Ogni sezione DOM ha la sua scena 3D (HeroScene, HandScene,
  WearableScene, TableScene, SustainabilityScene, StackScene, FooterScene) e il motore accende solo quella visibile. **V**
- **Scroll proprio** (`ScrollManager`): per ogni sezione calcola `showScreenOffset`, un numero che va da 0 (la sezione
  entra) a 1 (occupa lo schermo) e oltre (esce). Tutte le animazioni sono funzioni pure di quel numero tramite
  `math.fit(t, da, a, 0, 1, easing)`: niente timeline, solo rimappature. È lo stesso principio di uno scrub GSAP
  con molte etichette, ma più facile da tarare. **V**
- **Barra di scroll trascinabile** a destra (cursore bianco), indicatore «Scroll to continue» in basso. **V**
- **Rifinitura cinematografica:** TAA, SMAA, bloom, bokeh (profondità di campo), dithering con blue noise, testo
  3D in MSDF, illuminazione con gobo (ombre di foglie proiettate). Spiega perché anche le scene ferme sembrano
  fotografie. **V**
- **Molle di secondo ordine** (`SecondOrderDynamics`, parametri f, z, r) per ogni oggetto che segue scroll o mouse:
  arriva, supera di poco e si assesta. È la ragione per cui niente sembra «agganciato» rigidamente allo scroll. **V**
- **Ossa che ondeggiano** (`WiggleSystem`): il sottobicchiere e la mano hanno giunti elastici che reagiscono alla
  velocità. **V**

---

## Gli effetti, sezione per sezione

| # | Effetto | Dove | Come funziona | Input | Cert. | Catalogo |
|---|---|---|---|---|---|---|
| O1 | **Dalla scrivania allo studio buio** | apertura | Foto della scrivania vista dall'alto; allo scroll la camera si stacca, lo sfondo diventa nero caldo e il prodotto 3D resta al centro e ruota su sé stesso (di taglio, di fronte, di spalle) mentre a lato scorrono due blocchi di testo. | scroll | V | 113, 126 |
| O2 | **Mano 3D con bordo arcobaleno** | «Powered by AI» | Una mano 3D animata (scheletro con sei dita, per scherzo) regge il prodotto. Quando «parla l'AI» il bordo dello schermo si accende di un alone iridescente che pulsa, come l'assistente vocale di un telefono: è un passaggio in post-produzione (`AppleEfx`) che campiona una texture di colori e la intensifica vicino ai bordi. | scroll, tempo | V | — |
| O3 | **Il prodotto attraversa il titolo** | «So portable, it's wearable» | Il titolo enorme si apre e il prodotto passa in mezzo alle lettere; il riquadro tratteggiato che lo contiene si allarga fino a diventare la cornice della galleria. Le lettere sono MSDF nello stesso spazio 3D, quindi l'oggetto può stare davanti a una parte e dietro a un'altra. | scroll | V | 137 |
| O4 | **Galleria «indossabile»** (lo scroll segnalato) | dopo O3 | Vedi la scheda dedicata sotto. | scroll, click | V | 123 |
| O5 | **Copertina di rivista che diventa scena** | fine galleria | L'ultima foto è una copertina di rivista con titolo e codice a barre; lo scroll la ingrandisce, la grafica di copertina sfuma e la foto diventa la scena 3D a tutto schermo (scrivania con tazza), senza stacco. | scroll | V | 119, 127 |
| O6 | **Visione termica con cursore** | «Thermodynamic stability» | La stessa scena viene ripassata con una palette termica (blu → viola → arancio → giallo); un cursore porta da vista normale a vista termica. Si legge la scena già renderizzata e si rimappa la luminanza su una rampa di colori, più un po' di rumore. | scroll, drag | V | — |
| O7 | **Dal quadrato al cerchio, poi al logo** | «Perfectly round» | Una curva con punti di controllo (canvas 2D) passa da quadrato arrotondato a cerchio perfetto, con linee guida e schizzi tecnici a mano che compaiono intorno; poi il cerchio si sdoppia, diventa le due «O» di un logo gigante e il logo si riduce fino a finire inciso sul prodotto. La scala del logo guida lo zoom della camera 3D. | scroll | V | — |
| O8 | **Messaggio cifrato che si gira** | «Smart flip encryption» | Si scrive un messaggio in un campo; il prodotto 3D si capovolge sulla scrivania e il testo si «cifra» lettera per lettera; un secondo clic lo gira di nuovo e lo decifra. | testo, click | V | — |
| O9 | **Zoom fino al microscopio** | «Grip-locked» | Una sola discesa continua: prodotto sulla scrivania → bordo in macro → bianco e nero con scheda dati (coefficiente d'attrito) → superficie al microscopio → corteccia che riempie lo schermo. Ogni livello è una scena diversa, il passaggio avviene quando il dettaglio riempie lo schermo e nasconde il cambio. | scroll | V | 119, 125 |
| O10 | **La corteccia si spacca e accende il titolo** | «Sustainability» | La corteccia 3D si fende in orizzontale e le due metà si allontanano; nella fessura compare la parola gigante, prima luminosa su nero, poi lo sfondo diventa crema di colpo («si accende la luce») e sul muro restano le ombre di foglie che si muovono (gobo). | scroll | V | 120 |
| O11 | **Schede che salgono sopra il titolo** | sotto O10 | Tre schede (verde, crema, crema) scorrono sopra la parola e coprono la sezione; dentro ciascuna c'è un piccolo disegno animato: un numero enorme in filigrana, anelli di un tronco, una pila di pillole di testo. | scroll | D | 124 |
| O12 | **Titolo lettera per lettera e tabella con oggetto che passa** | recensioni | Titolo e sottotitolo diviso in caratteri, l'opacità di ogni carattere dipende dalla sua posizione e dallo scroll (si «scrive» scorrendo). Sotto, una tabella di recensioni separata da linee tratteggiate che si disegnano; il prodotto 3D scende attraverso le righe ruotando. | scroll | V | 093, 135 |
| O13 | **Striscia orizzontale di pannelli** | «Runs on the edge…» | La sezione resta ferma e i pannelli scorrono in orizzontale; ogni pannello ha un titolo enorme che si muove più veloce della foto (parallasse interna) e ne esce dal bordo; all'ingresso la striscia è ritagliata e si apre fino a tutta larghezza. Su mobile i pannelli diventano uno per schermo. | scroll | V | 130 |
| O14 | **Scegli il tuo modello** | «Choose your own» | Il prodotto cade dietro il titolo e ci si posa sopra; sfondo di anelli rossi luminosi (additivi, con bloom); selettore a tre opzioni che impila 1, 2 o 3 sottobicchieri nella scena 3D; tabella di confronto sotto. | scroll, click | V | — |
| O15 | **Footer con chicchi 3D** | fondo pagina | Pagina finta da «paper scientifico» (parodia dei modelli open weight) e una distesa di chicchi di caffè 3D che reagisce al mouse, con frase di chiusura dello studio. | scroll, mouse | D | — |

### Effetti trasversali

| # | Effetto | Come funziona | Input | Cert. | Catalogo |
|---|---|---|---|---|---|
| T1 | **Lettere che girano al passaggio** (`LetterFlippers`) | Ogni etichetta è divisa in caratteri e ogni carattere ha una copia di sé subito sotto, dentro una maschera. All'hover tutte salgono di un'altezza con un leggero rimbalzo (`backOut`) e ritardo progressivo; la direzione del ritardo segue il verso del mouse (da sinistra o da destra). | hover | V | — |
| T2 | **Pennello fluido sotto il cursore** (`ScreenPaint`) | Il mouse dipinge velocità in una texture fuori schermo che si dissolve piano e si muove con un rumore a ricciolo; la texture deforma l'immagine finale e separa i canali rosso, verde e blu dove il gesto è più veloce. | mouse | V | 085 |
| T3 | **Molle su scroll e mouse** | Vedi impianto: ogni oggetto insegue il valore di scroll con una molla con sovraelongazione controllata. | scroll, mouse | V | — |

---

## Scheda: la galleria «indossabile» (O4)

È lo scroll segnalato dal committente. Struttura (**V**, da `WearableGallery`, `WearableGalleryItem`, `WearableFrame`):

1. **Cornice centrale fissa.** Un riquadro tratteggiato al centro dello schermo; la sezione è bloccata (pin) per molti
   schermi di scroll. Dentro la cornice scorre un contenitore orizzontale con tutte le foto in fila,
   spostato di `-indice × larghezzaFoto`. L'indice è continuo (es. 3,42), non a scatti.
2. **Ogni foto si raddrizza quando arriva al centro.** Per ogni foto si calcola `o` = quanto è lontana dal centro
   (−1 entra, 0 centrata, +1 esce). L'immagine interna ruota di `o × −10°` e si ingrandisce di `1 + |o| × 0,2`:
   arriva storta e un po' zoomata, al centro è dritta e piena, poi riparte storta dall'altra parte. Il bordo
   della cornice resta fermo, quindi la foto sembra passare dietro una finestra.
3. **Strisce di miniature ai lati.** A sinistra le foto già viste, a destra le prossime, piccole e ravvicinate.
   Scorrono anch'esse di `indice × (larghezzaMiniatura + spazio)` e sfumano in base alla distanza dall'indice
   corrente. All'ingresso e all'uscita della sezione le due strisce scivolano dentro e fuori di mezzo schermo,
   una dopo l'altra (`cubicInOut`).
4. **Ogni foto può avere un comportamento proprio:** una è un video che parte solo quando è visibile; una mostra
   un avviso che sale dal basso (`expoOut`); una ha una barra tipo chat con il pulsante «Invia», e il clic
   sovrappone una seconda immagine (la richiesta «esaudita»); l'ultima è la copertina di rivista di O5.
5. **Titolo piccolo fisso** in alto a sinistra e indicatore «Scroll to continue» in basso: il contenuto vive tutto
   nella cornice.

Perché funziona: la cornice ferma dà un punto di riferimento all'occhio, la rotazione che si annulla al centro
segnala «questa è la foto attuale» senza bisogno di numeri, e le miniature ai lati raccontano quanto manca.
Su mobile la stessa logica regge in verticale con cornice più alta e miniature più piccole (o nascoste).

---

## I migliori da portare nella libreria

In ordine di impatto per i siti della repo (qualunque settore: il prodotto eroe cambia, la meccanica resta).

| Priorità | Effetto | Perché | Demo da scrivere |
|---|---|---|---|
| 1 | O4 Galleria con cornice e miniature | Mostra 8–12 foto di prodotto in uso con un ritmo perfetto; adattabile a qualunque catalogo. | `wearable_frame_gallery` |
| 2 | O9 Zoom fino al microscopio | Racconta un materiale (sughero, caffè, tessuto, legno, pane) entrando nella materia senza tagli. | `powers_of_ten_zoom` |
| 3 | O10 Corteccia che si spacca + luce che si accende + gobo | Apertura di capitolo fortissima, con il materiale del brand al posto della corteccia. | `material_split_title` |
| 4 | O7 Dal quadrato al cerchio al logo | Disegno tecnico vivo che finisce nel logo: ottimo per artigiani, design, ingegneria. | `blueprint_curve_to_logo` |
| 5 | O13 Striscia orizzontale con ritaglio e titoli in parallasse | Sezione «casi d'uso» o «ambienti» elegante, con variante mobile semplice. | `unclip_panel_strip` |
| 6 | O6 Visione termica con cursore | Spiega calore, isolamento, temperatura (caffè, materassi, cucine, edilizia). | `thermal_vision_slider` |
| 7 | O5 Copertina che diventa scena | Transizione da immagine editoriale a mondo 3D. | `cover_to_scene_dive` |
| 8 | O2 Bordo iridescente che pulsa | Momento «magico» o tecnologico, molto leggero da fare. | `rainbow_edge_glow` |
| 9 | O3 Prodotto che attraversa il titolo | Hero tipografico con il prodotto 3D in mezzo alle lettere. | `object_through_title` |
| 10 | O14 Scegli il modello con pila 3D | Configuratore minimo (taglie, formati, quantità). | `stack_chooser_3d` |
| 11 | T1 Lettere che girano al passaggio | Micro-interazione per menu e pulsanti, con variante touch al tap. | `letter_flip_hover` |
| 12 | T2 Pennello fluido sotto il cursore | Firma visiva sullo sfondo; su touch segue il dito. | `fluid_cursor_paint` |

Regole per rifarli: codice nostro da zero, foto della repo o disegnate (CSS, SVG, canvas, three.js procedurale),
testi italiani neutri, nessun link a oryzo.ai, `meta.json` con `fonte` «Rifatti» e `ispirato_a` con il nome dell'effetto.
