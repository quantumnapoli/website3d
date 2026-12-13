# Trallallà — Dentro l'occhio

> Valgono anche `docs/PROMPT-BASE.md` e `docs/BRIEF.md`. Il sito esisteva già su Netlify
> (`trallalla-napoli`, https://trallalla-napoli.netlify.app/, deploy da CLI senza sorgente): i file pubblicati
> (deploy `6ac7e7d0cb479ac5b19428c0`, "Instagram nel menu") sono stati scaricati dall'API di Netlify e messi qui.
> Il sito ha struttura propria (non usa `_shared/`): GSAP, ScrollTrigger e Lenis da CDN.

## Prompt del progetto

https://trallalla-napoli.netlify.app/

Allora, dobbiamo aggiungere la possibilità che, se si scrolla, il sito reagisca allo Allo scroll dalla Hero page devono scomparire tutte le scritte e deve entrare nell'occhio per creare un video della creazione del suo mondo artistico. Riusciamo a farlo direttamente da quest'area, quindi dobbiamo prendere la schermata della Hero della foto: facciamo un video con After Effects, con un'animazione a bassa risoluzione (480p, 10 secondi) in cui si entra nel mondo di Trallallà. Carichiamo le foto, facciamo un mondo incredibile dove vediamo i poster in mezzo alla strada e lui che li attacca. Dimmi tutto quello che ti serve. Poi riesce dall'altro occhio e continua.

per il video dobbiamo spendere max 15 crediti

Precisazioni del committente: modello video **Happy Wan** (15 crediti per 15 s a 480p); va usata l'intera foto
della hero perché l'animazione deve partire dall'occhio; si entra nell'occhio sinistro e si esce dal destro.

## Video

- **Generatore**: Higgsfield, modello **Happy Wan** (`happy_wan`) su richiesta del committente (deroga a MAGI-2).
- Primo e ultimo fotogramma: `assets/img/ritratto-poster.webp` (la foto intera della hero, 1920×1080).

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| 1 | ~~Intro dall'occhio, v1~~ | vicolo con poster e lui che li attacca | 15 s | 15 | OK | scartata dal committente ("le opere non sono le sue", troppo lenta) |
| 2 | ~~Intro drone, v2~~ | accelerazione nell'occhio sinistro → drone FPV velocissimo in una Napoli notturna futuristica, murales con le sole opere del volto, piazza del Gesù Nuovo con la Guglia, facciata a punte di diamante | 7 s generati, **usati 0–5,9 s**, 854×480, senza audio | 7 | piano sequenza OK dopo il taglio (a 5,95 s il modello metteva un taglio netto vicolo → occhio) | sostituita dalla clip 5 |
| 3 | ~~12 s con muri reali~~ | 13 foto come riferimento, attraversava i muri | 12 s | 12 | OK | scartata dal committente (posti da inventare, niente muri attraversati) |
| 4 | ~~rifatta~~ | come la 5 | 12 s | 12 | — | bloccata dal filtro di sicurezza di Higgsfield (falso positivo) |
| 5 | Intro drone 12 s | ritratto come riferimento 1 + 11 foto delle opere; entrata nell'occhio in ~1 s, vicoli inventati, drone rasente ai muri con i poster, lui che attacca un manifesto, piazza del Gesù Nuovo con la Guglia; **usato tutto, 0–12 s** | 12 s, 854×480, senza audio | 12 | piano sequenza OK | `assets/video/intro-occhio.mp4` (all-intra) |

Job Higgsfield: v1 `ce87c40e-26ad-4da7-ae4f-e1d06bb34222`, v2 `309cc4f4-cd22-4fd9-bd05-f53bab7e99ca`, v3 `8f386459-3bed-46a1-b03d-8123f3018f65`, v4 `6c01565f-4ae3-4874-ba48-84aeae0c67c7`, v5 `16d31892-282d-486e-9d39-a889d74087bd` (Happy Wan). Crediti totali: 58.
Nella clip 5 restano due difetti noti: un manifesto con lettere parziali (circa 4,5 s) e una tag di graffiti su un muro.
Dalla clip 5 niente più cerchio dell'iride né zoom nel codice: il primo fotogramma del video coincide con la foto della hero (stessa inquadratura, verificato sovrapponendoli), quindi allo scroll il ritratto passa sul video con una dissolvenza brevissima e il video, guidato dallo scroll, fa tutto: occhio, volo, ritorno al ritratto.

## Integrazione prevista nella hero

1. Scroll 0 → 10%: le scritte della hero svaniscono (opacity + blur, stagger), la foto resta.
2. 10 → 20%: zoom sulla foto centrato sull'occhio sinistro (≈ x 45%, y 41% dell'immagine), poi il video prende il posto della foto (stesso primo fotogramma, nessuno stacco).
3. 20 → 80%: scrub del video sullo scroll (sezione pinned).
4. 80 → 100%: l'ultimo fotogramma del vicolo si stringe in una maschera circolare che diventa la pupilla dell'occhio destro della foto (≈ x 57%, y 41%); zoom indietro fino alla foto intera e il sito continua.

## Implementazione (fatta)

- `index.html`: `<video class="hero-dive">` dentro `.hero-media`.
- `style.css`: `.hero-dive` (clip-path a cerchio = iride).
- `main.js`, funzione `eyeDive()`: la hero è pinned per 4,2 schermi.
  - Appena si scrolla, il **video del ritratto in loop si ferma sul fotogramma che si sta guardando** (mai dentro
    un battito di ciglia: 4,42–4,8 s e 11,17–11,55 s) ed è quel fotogramma a ingrandirsi, non la foto statica.
  - Le pupille del video sono tracciate fotogramma per fotogramma (ORB + trasformazione di similarità RANSAC su tutto
    il volto, i disegni sulla pelle fanno da appigli): tabella `EYES` in `main.js`, un campione ogni 2 fotogrammi,
    in frazioni del fotogramma 1920×1080 (vale anche per la versione 720).
  - Scritte via (0–10%), zoom ×9 con origine sulla pupilla sinistra e scivolamento della pupilla verso il centro
    dello schermo (6–22%, power3.in), iride che si apre (14–22%), volo da 1,0 a 5,85 s sullo scroll (22–80%),
    iride che si richiude sulla pupilla destra dello stesso fotogramma e ritorno a ×1 (80–96%).
  - Tornando in cima il ritratto riparte da dove si era fermato.
- Sostituisce il vecchio parallax della hero (scale 1.12 del media e spostamento del titolo).
- Verificato con Playwright a 1440×900 e 390×844 (fermo a 9,2 s e a 2,7 s): nessun errore JS.

## Immagini più grandi e galleria (richiesta del 13/12/2026)

> "fai queste immagini più grandi quando scorrono poi nell'immagine 2 rendila anche più grande, e quando si clicca e si
> apre la galleria, falla più figa, con effetti unici di scorrimento, prendi il migliore da qui
> https://website3d-libreria-effetti.netlify.app/"

- Tunnel "dove stanno": `.t-item` da `clamp(260px,32vw,560px)` a `clamp(300px,46vw,880px)`, su mobile da 62vw a 84vw.
- Mazzo "umane tra gli umani": `.card` da `min(40vh,76vw)` a `min(58vh,88vw)`, su mobile da 74vw a 86vw.
- Galleria: effetto **087 hover liquid morph** della libreria ("la foto si scioglie nella sua gemella"), riscritto in
  WebGL puro (il sito non carica three.js). Fronte irregolare fbm che parte dal lato della freccia o dal punto della
  miniatura cliccata, aberrazione cromatica e una traccia di inchiostro rosso sul bordo del fronte.
  - Apertura: la miniatura vola (FLIP) fino al riquadro della foto, poi il canvas prende il suo posto.
  - Numero grande in Anton, didascalia, striscia di miniature cliccabili in basso.
  - Comandi: frecce ←/→, rotella (una foto per gesto), swipe su touch, tap fuori dalla foto per chiudere, Esc.
  - Senza WebGL o con `prefers-reduced-motion`: la vecchia `<img>` con dissolvenza.
- Verificato con Playwright a 1440×900 e 390×844: apertura, morph a metà (fotogrammi a 25/50/75%), cambio foto,
  chiusura, nessun errore JS.

## Confronto con il PDF del libro (richiesta del 13/12/2026)

> "Rispetto a quello che c'è in questo PDF, abbiamo mancato qualcosa? Vedo meno testo: prova a rivedere e, se manca,
> aggiungi le altre aree." · "per 2 buttons, solo nei credits sito fatto da.. non da massimo morgante"

PDF: *Save the mermaids*, II edizione (29 pagine). Il saggio intero c'era già, ma chiuso nel "Leggi il saggio intero".
Mancavano e sono stati aggiunti:

- **Epigrafi**: Kafka per intero (prima solo la prima frase) e quella di Emilio Garroni, in testa al saggio.
- **Sette parole** (`#passaggi`, nuova sezione dopo il saggio): sette passaggi testuali del saggio, ciascuno con una
  parola gigante (fragili, altrove, ciacione, mute, umane, ormai, compassione) e una foto del libro che non era usata
  (bottega, sirena 1926, doo doo, memento vivi, stanza, disegno ormai, cartiera). Lettere che salgono, la parola si
  allarga con lo scroll, la foto si scopre di lato con parallasse, la citazione si accende parola per parola. In fondo
  la nota biografica di Luca Forgione, ora visibile senza aprire il saggio.
- **Archivio**: due foto in più dal libro (al lavoro sul muro, in cornice e su tela): 28 in tutto.
- **Libro**: indirizzo completo dell'editore e la pagina d'apertura *Forza Limone*.
- **Grazie** (`#grazie`, nuova sezione prima dei contatti): i ringraziamenti del libro testuali, con i due ritratti
  di Riccardo Piccirillo non usati prima.
- **Credits**: "Sito di Two Buttons" con link a twobuttons.it (al posto del nome personale).
- Tutte le nuove foto entrano nella galleria a morphing liquido (42 foto apribili).
- Verificato con Playwright a 1440×900 e 390×844: nessun errore JS. I 404 delle immagini di Instagram in locale dipendono
  dalle maiuscole nei nomi: Netlify li serve senza distinzione, sul sito online si vedono.

## Correzione: l'iride si apriva fuori dalla pupilla (13/12/2026)

> "ma cosa è sto cesso? l'avevi fatto che si apriva dall'occhio" (screenshot: cerchio sotto la pupilla)

- Causa principale: con uno scroll a scatto (swipe veloce su telefono, rotella, pagina giù) lo zoom partiva prima che il
  ritratto venisse fermato, e il cerchio restava sulle pupille della foto ferma (più in basso). Ora `freeze()`
  ridisegna subito, e il video si ferma su un campione esatto della tabella `EYES` (fotogramma e pupille coincidono).
- Tabella `EYES` rifatta seguendo l'iride di ciascun occhio (template matching sul fotogramma 0, correlazione ≥ 0,94
  fuori dai battiti di ciglia), non più il volto intero: gli occhi si muovono rispetto ai disegni sulla pelle.
  Punto = centro dell'iride misurato sul fotogramma 0.
- Verificato con Playwright a 1440×900, 390×844 e 788×700, fermando il ritratto a 0,5 / 3,2 / 6 / 8,5 / 10,4 / 13 s e
  saltando di colpo a metà zoom: il cerchio si apre dentro l'iride in tutti i casi.

## Galleria "fluid cursor paint" e mazzo centrato (13/12/2026)

> "Da mobile, il layout va in contrapposizione alle foto, mentre da desktop le foto non sono centrate, ma sono tagliate.
> le foto di galleria devono avere questo effetto https://website3d-libreria-effetti.netlify.app/#149_fluid_cursor_paint
> e falle più grandi possibili"

- **Mazzo "umane tra gli umani"**: le carte erano appese al centro invece che centrate (GSAP assorbiva il
  `translate: -50% -50%` del CSS e lo script lo azzerava con `yPercent: 0`; sulla carta con didascalia su due righe lo
  trasformava in pixel). Ora la centratura è tutta in GSAP (`xPercent/yPercent -50`, `x/y 0`). Carta dimensionata
  sull'altezza dello schermo (`calc((100svh - 190px) / 1.4)`), il mazzo taglia le carte che devono ancora entrare
  (`overflow: clip`, non finiscono più sotto il libro), scrub senza ritardo, si vede solo la didascalia della carta in
  cima. Ricalcolo dei punti di aggancio se l'altezza della pagina cambia (ResizeObserver, `document.fonts.ready`).
- **Galleria**: effetto **149 Fluid Cursor Paint** riscritto in WebGL puro (scia di velocità in una texture a bassa
  risoluzione, mezza precisione se disponibile, altrimenti 8 bit codificati; trasporto, rumore a ricciolo, dissolvenza;
  la scia piega la foto e ne separa R e B). Il mouse dipinge; col dito un trascinamento lento dipinge e un colpo rapido
  cambia foto. Da fermi dopo 3 s parte una lemniscata automatica sulla foto; a ogni cambio una pennellata attraversa
  la foto dal lato da cui arriva. Il passaggio tra due foto resta il fronte d'inchiostro dell'effetto 087.
- **Foto più grandi possibili**: su desktop si sceglie tra "sotto il numero" e "fino al bordo alto col numero di lato"
  quella che rende la foto più grande (le verticali vanno a tutta altezza); su telefono tutta la larghezza. Fondo
  della galleria quasi opaco.
- Verificato con Playwright a 1440×900, 1000×520 e 390×844: nessun errore JS.

## Stato

- Pubblicato il 13/12/2026 su https://trallalla-napoli.netlify.app (ultimo deploy `6b1eaba2317481a0922cd5bc`: nuova intro drone da 12 s, galleria fluid cursor paint, mazzo centrato; prima `6b1e56c735f0585a6062923f`, `6b1e4a5e64916b85f2f9d02e` e `6b1e4876141431de7a4194ac`). Deploy originale, per tornare indietro: `6ac7e7d0cb479ac5b19428c0`.
