# Riferimenti: gli effetti di premotio.com

Analisi dell'11 dicembre 2026 di **premotio.com**, la homepage di un editor online di animazioni (si parte da una
grafica finita, si sceglie un movimento e si esporta un video). La pagina è una lunga dimostrazione del prodotto:
le stesse nove locandine attraversano tutta la storia cambiando forma a ogni sezione.
Serve a scegliere effetti per i concept dei siti della repo: **si studia il metodo, non si copia il sito**
(niente codice, shader, foto, locandine o testi di premotio nei nostri siti).

## Come è stato analizzato

- Pagina aperta in Chromium headless a 1440×900 e 390×844, fotografata ogni mezzo schermo di scroll (circa 117
  fotogrammi per formato, dall'apertura al footer). Le catture restano fuori dalla repo.
- Il sito **rifiuta di partire senza scheda video vera**: chiede WebGL2 con `failIfMajorPerformanceCaveat` e legge il
  nome del renderer; se è software mostra solo immagini ferme. Per vederlo è stato necessario far credere al sito di
  avere una GPU. È un dettaglio utile anche per noi: vedi «Impianto comune».
- Letto il JavaScript della pagina (Nuxt 3 + three.js, circa 1 MB, più un Web Worker da 170 KB) e il CSS: i nomi delle
  classi (`hero__marquee`, `categories__letter`, `distortion__controls`, `export__band`, `story-scene`…) e la logica
  confermano come funziona ogni sezione.
- **Certezza:** **V** = visto nel codice; **D** = dedotto dai fotogrammi.
- **Input** = cosa muove l'effetto: `scroll`, `mouse`, `hover`, `click`, `drag`, `tempo`.
- **Catalogo** = effetto simile già in `docs/gsap/` (numero), oppure `—`.

## L'impianto comune

- **Una sola scena WebGL a tutto schermo** (`StoryScene`, three.js) fissata dietro l'HTML. Le sezioni DOM sono vuote
  «stanze» (`story__room`) che danno l'altezza di scroll e i rettangoli dove la scena deve disegnare; il motore legge
  le loro posizioni a ogni fotogramma e ci appoggia le carte. **V**
- **Nove texture per tutto il sito.** Ogni «carta» è un piano con una delle nove locandine; le carte sono decine o
  centinaia di istanze della stessa geometria. Cambiare sezione vuol dire cambiare la *posa* di ogni carta
  (posizione, rotazione, scala), non caricare nuovi contenuti. **V**
- **Pose calcolate in un Web Worker** (`maker.worker`): il thread principale manda progresso di scroll, puntatore e
  rettangoli delle sezioni; il worker restituisce le pose di tutte le carte. Lo scroll resta fluido anche con
  centinaia di carte. **V**
- **Molle poco smorzate** (`omega = 2π/0,6 s`, smorzamento 0,3, passo fisso 1/240 s) per inseguire scroll e mouse:
  le carte arrivano con un piccolo rimbalzo invece di essere agganciate. **V**
- **Passaggio finale in post-produzione**: la scena è disegnata in una texture e poi ripassata da uno shader unico che
  fa comparsa, separazione dei colori (prisma), bordi, oscuramento, distorsioni (Flare, Prism, Bend) e piega dello
  schermo (`warp`). Da qui l'aspetto «fotografico» delle carte veloci, con frange rosse e blu. **V**
- **Scroll morbido con Lenis**; righello di tacche sul bordo sinistro solo con mouse (`pointer: fine`). **V**
- **Caricamento progressivo**: il loader mostra l'avanzamento della preparazione (texture caricate e shader
  compilati uno per volta tra un fotogramma e l'altro), così il primo scroll non scatta. **V**
- **Ripiego senza GPU**: con WebGL software o assente il sito mostra immagini statiche al posto delle scene. **V**

---

## Gli effetti, sezione per sezione

| # | Effetto | Dove | Come funziona | Input | Cert. | Catalogo |
|---|---|---|---|---|---|---|
| P1 | **Vortice di carte che diventa un cilindro** | apertura | Le carte entrano sparse, con scia cromatica, girando in un vortice; si ordinano in un **cilindro verticale** di carte affiancate (come un rolodex) che ruota lentamente sopra i titoli «Designed already / Now make it (move)». | tempo, scroll | V | 083 |
| P2 | **Il cilindro si srotola in una parete inclinata** | «Start with the good part» | Allo scroll il cilindro si apre e le carte si dispongono in una **parete infinita** inclinata in prospettiva (ruotata su due assi) che riempie metà schermo; poi la parete si sgretola: le carte si staccano a gruppi, girano di taglio e volano via. | scroll | V | 124 |
| P3 | **Elenco che cambia la disposizione delle carte** | «Carousels, Rings, Grids…» | Sezione fissata: a sinistra un elenco di sette voci con una freccia che scende sulla voce attiva (le altre sbiadite, lettere animate una per una); a destra le stesse carte passano senza stacco da una disposizione all'altra: **carosello** inclinato, **anello** radiale a fiore, **griglia** che zooma su una carta, **rotolo** (la carta si arrotola come un foglio), **campo** di minuscole carte che convergono, **rivelazione** (una carta si apre sopra l'altra), **scia** di carte che si inseguono. | scroll | V | 128 |
| P4 | **Mazzo di carte che attraversa la frase** | «Take the shortcut…» | Una frase lunga scorre in orizzontale mentre la sezione è fissata; un mazzo di carte a ventaglio la attraversa e, dove copre il testo, le lettere cambiano colore (fusione di colore). Le parole tra parentesi restano più chiare. | scroll | D | 135 |
| P5 | **Passi che ricolorano il pannello** | «Swap the media / Add type / Change the background / Stack shots» | Le carte volano dentro la finestra scura di un editor; a destra quattro passi numerati si accendono uno alla volta; al passo «sfondo» quattro campioni di colore ritingono il pannello (nero, crema, viola, rosso) e il titolo «New season» compare sulla locandina; al passo «riprese» le locandine si impilano in un collage. | scroll | V | 109 |
| P6 | **Lo schermo si piega e si tuffa** | «Start from something finished» | Il riquadro dell'editor, fermo accanto a un testo che compare riga per riga, si **incurva a barile** come visto da un obiettivo grandangolare, si ingrandisce e diventa a tutto schermo l'inizio della sezione seguente. | scroll | V | 119, 144 |
| P7 | **Distorci tutto: Flare, Prism, Bend** | «Distort anything» | Un mosaico di foto a tutto schermo passa da uno shader con tre modalità scelte da pillole in basso e un cursore «Amount»: **Flare** (striature radiali luminose), **Prism** (separazione dei canali rosso/verde/blu sempre più forte verso i bordi, con sfocatura), **Bend** (lente fisheye che curva il mosaico, con le fughe nere tra le foto che diventano archi). Durante lo scroll la modalità cambia da sola; l'utente può sceglierla. | scroll, click, drag | V | 091 |
| P8 | **Chat dell'assistente che usa l'editor** | «Connect your AI agent» | Simulazione a copione, non vera AI: nella chat compaiono richieste digitate lettera per lettera, risposte con l'elenco delle azioni; un **cursore finto** con etichetta parte dalla chat, va sull'editor, clicca; compaiono notifiche «… ha aggiunto 2 riprese» con «Annulla», e l'anteprima nell'editor cambia (anello di carte che gira). | scroll | V | 053 |
| P9 | **Telefono 3D che arriva e segue il mouse** | «On every device» | Uno smartphone 3D arriva di taglio da destra con forte scia cromatica, si raddrizza al centro mostrando l'app e poi oscilla dolcemente verso il puntatore (molla); uscendo ruota e se ne va. | scroll, mouse | V | 066 |
| P10 | **Cornice che cambia formato** | «Make it once. Send it out» | Una cornice nera con dentro un anello di carte che gira passa da 9:16 a 1:1 a 16:9: si allarga e si abbassa con fasce guida tratteggiate intorno; le pillole dei formati (3:4, 4:5, 9:16, 1:1, 4:3, 16:9) e delle risoluzioni si accendono in sincronia. | scroll | V | — |
| P11 | **Pioggia di carte intorno all'invito finale** | «Put your work in» | Sotto il prezzo, le carte cadono dall'alto in un campo sparso intorno al titolo centrale; il campo segue lo scroll con una molla e si sposta dal puntatore. | scroll, mouse | V | — |
| P12 | **Parola tra parentesi che scorre** | titoli «it (move)», «it (moves)», «(yours)», «(template)» | Dentro le parentesi la parola è un nastro orizzontale infinito ritagliato alla larghezza della parola stessa (`clip-path`), che scorre in 3 s: un titolo fermo con un pezzo «vivo». | tempo | V | 135 |
| P13 | **Righello di tacche sul bordo** | tutta la pagina | Sottile canvas verticale a sinistra con tacche che scorrono con la pagina e si allungano vicino alla posizione corrente; solo su dispositivi con mouse. | scroll | V | 099 |
| P14 | **Footer che apre l'app** | fondo pagina | Footer nero con logotipo enorme e il marchio 3D che gira; scritta «Keep scrolling to open»: continuando a scrollare oltre il fondo, l'interfaccia dell'app sale dal basso e occupa lo schermo. | scroll | V | — |
| P15 | **Loader con avanzamento reale** | apertura | Il marchio al centro e una barra che avanza mentre texture e shader vengono preparati uno alla volta. | tempo | V | — |

### Su mobile

La stessa storia regge in verticale: carte più piccole, parete più stretta, elenco P3 sopra le carte invece che a
fianco, distorsioni P7 con meno intensità, telefono P9 senza inseguimento del puntatore. **D**

---

## I migliori da portare nella libreria

In ordine di impatto per i siti della repo (qualunque settore: al posto delle locandine vanno le foto del brand,
i piatti, i tessuti, le camere d'albergo).

| Priorità | Effetto | Perché | Demo da scrivere |
|---|---|---|---|
| 1 | P1 + P2 Vortice → cilindro → parete inclinata | Hero fortissimo con poche foto ripetute; racconta «tanti prodotti» senza doverli avere tutti. | `card_vortex_to_wall` |
| 2 | P3 Elenco che cambia la disposizione delle carte | Una sezione fissata che mostra sette modi di presentare lo stesso catalogo; ottima per categorie e collezioni. | `layout_morph_list` |
| 3 | P7 Distorsioni Flare / Prism / Bend | Momento interattivo da toccare; adatto a moda, musica, design, fotografia. | `lens_distort_modes` |
| 4 | P6 Lo schermo si piega e si tuffa | Transizione da riquadro a scena intera senza tagli, con un effetto lente. | `screen_bend_dive` |
| 5 | P10 Cornice che cambia formato | Spiega formati, taglie, misure (materassi, cornici, imballi, stampe). | `aspect_frame_morph` |
| 6 | P4 Mazzo di carte che attraversa la frase | Frase manifesto con le foto che la «leggono» passando. | `card_stack_through_sentence` |
| 7 | P9 Telefono 3D che arriva e segue il mouse | Presentare un'app, una prenotazione, un menu digitale. | `phone_fly_in_follow` |
| 8 | P8 Chat a copione con cursore finto | Raccontare un servizio passo per passo (prenota, ordina, personalizza) senza AI vera. | `scripted_cursor_chat` |
| 9 | P5 Passi che ricolorano il pannello | Configuratore narrativo: colore, testo, foto. | `steps_recolor_panel` |
| 10 | P11 Pioggia di carte intorno all'invito | Chiusura viva attorno alla call to action, quando il concept la prevede. | `card_rain_cta` |
| 11 | P12 Parola tra parentesi che scorre | Micro-dettaglio tipografico leggerissimo, solo CSS. | `bracket_word_marquee` |
| 12 | P14 Footer che apre il prodotto | Fine pagina che diventa ingresso (menu, prenotazione, shop). | `overscroll_open_panel` |

Regole per rifarli: codice nostro da zero, immagini della repo o generate con Higgsfield (mai le locandine di
premotio), testi italiani neutri e brand di fantasia, nessun link a premotio.com nel catalogo, `meta.json` con `fonte`
«Su richiesta» (come la 150) e `ispirato_a` con il nome dell'effetto. Ogni demo WebGL deve **partire anche senza GPU
vera** (con meno carte e senza post-produzione) invece di rifiutarsi come fa il sito, e avere la variante touch.
