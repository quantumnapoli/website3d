# MAYPAD32 — The Game

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

> Rifacendo da questo template di Molten, aggiornalo con questo nuovo.
> se serve prendi informazioni da qui https://madaboutyou.it/maypad32/

Seconda richiesta (v2, testuale):

> Ora l'hai fatto. Va bene, però fai riferimento a tutti gli elementi GSAP che abbiamo messo all'interno della cartella
> e miglioralo drasticamente. Deve avere un effetto wow: crea un loading giocoso, come se fosse proprio un videogioco.
> Questo sito deve diventare una specie di videogioco dove all'interno si vendono questi prodotti. Il prodotto che ti
> ho mandato è quello vero e proprio, poi c'è un case: crea tutto quello che puoi con un effetto wow.

Materiali allegati dal committente:
- `molten-ink-template-v3_1.zip` (template React/Vite "Molten Ink" di Kedhareswer Naidu, licenza MIT), copia in `raw/maypad32/molten-template/`;
- tavola tecnica della console (viste fronte, retro, lati, alto, basso, quote 145 × 70 × ~20 mm): `raw/maypad32/ref/blueprint-committente.jpg`;
- foto della scheda PRG32 con lo schermo di avvio "PRG32 RISC-V · Retro gaming & coding": `raw/maypad32/ref/pcb-prg32-committente.jpg`.

## Dati del progetto

- **Brand**: MAYPAD32 (MAY Srl, Napoli)
- **Settore** (`sector` in `sites.json`): `electronics`
- **Sito ufficiale**: https://madaboutyou.it/maypad32/
- **Pubblico / obiettivo**: maker, studenti e appassionati di retro gaming che vogliono una console da programmare.
- **Materiali forniti**: vedi sopra; logo e foto ufficiale scaricati dal sito in `raw/maypad32/ref/`,
  copie ottimizzate in `sites/maypad32/media/brand/` e `sites/maypad32/media/official/`.
- **Informazioni verificate**:
  - dal sito ufficiale (pagina in gran parte su testo segnaposto del tema WordPress, ignorato):
    titolo "Harness the Power of RISC-V", frase "Unlock a new era of possibilities with ESP32 by the unique LCD console
    design of MAYPAD32", pulsante "start now…", logo "MAYpad32" (font Microgramma), foto della scheda;
  - dal footer di madaboutyou.it: "MAY Srl Naples - Italy";
  - dalla tavola del committente: joystick digitale "5D Rocket", 2 pulsanti azione (A, B), 2 speaker in basso,
    display 2,4" ILI9341, PCB 145 × 70 mm, spessore ~20 mm, USB-C (alimentazione e ricarica) sul lato alto,
    tasti dorsali L e R, quattro viti sul retro;
  - dalla foto della scheda: "Made for PRG32 · Retro gaming & coding", 4 pulsanti A-B-C-D sulla scheda,
    joystick, display su supporto rosso, due pulsanti sotto lo schermo, marchio "MAY".
  - Non usati perché non verificabili o segnaposto: contatori ("120+ Award", "25+ Year…"), testimonianze, prezzi,
    link "Buy Now" (punta al venditore del tema WordPress).

## Concept

- **Idea portante (v2)**: il sito è un videogioco in cui si comprano i due oggetti del brand. Si parte da un boot giocabile,
  si sceglie "Nuova partita" nel menu del titolo, si attraversa una mappa dei livelli, si sbloccano gli oggetti della
  scheda, la console parla in un dialogo da RPG, si monta il case, si apre l'inventario, si sceglie l'oggetto nello shop
  e si chiude con CONTINUE? 9…0 → GAME OVER → "Start now". Sotto resta il motore liquido del template Molten Ink (v1).
- **I due prodotti** (indicazione del committente): **la scheda** PRG32, il prodotto vero e proprio (foto del committente),
  e **il case** grigio della tavola tecnica. Nel livello 1 la scheda è in 3D da sola; nel livello 2 le due metà del case
  si chiudono attorno a lei e le quattro viti si avvitano.
- **Strato di gioco** (`game.js`): HUD fisso con punteggio, chip raccolti (32 in tutto: 12 sulla mappa, 20 nascosti nei
  livelli), livello corrente, suono 8 bit sintetizzato (Web Audio, nessun file; spento finché non c'è un gesto) e Shop;
  messaggi a comparsa (Livello Start, Level clear, Case equipaggiato, Perfect 32); codice Konami (↑↑↓↓←→←→ B A).
- **Boot giocabile**: mini platform su canvas in pixel art (la console come personaggio, bug da saltare, chip da
  raccogliere, città di chip in parallasse). La barra segue il caricamento reale (font, texture 3D, video, load);
  a 100% PRESS START. Chi non tocca niente vede la demo (il personaggio salta da solo) e la partita parte da sola dopo
  4,5 s. "Salta intro" sempre visibile; solo `?skip` lo salta (con `prefers-reduced-motion` il boot compare lo stesso: è un gioco che parte
  da chi guarda). "Rigioca l'intro" nel menu del titolo e nel fondo pagina lo fa ripartire quando si vuole. All'uscita lo schermo
  si spegne come un tubo catodico (riga, poi punto) e dal punto si riaccende l'LCD del loader Molten.
- **Shop**: due carte (la scheda, il case), nessun prezzo inventato: "Prezzo e disponibilità: sul sito ufficiale",
  il pulsante "Acquista" porta a madaboutyou.it/maypad32. L'immagine del case è un render del modello 3D del sito
  (`raw/maypad32/_render.html`, sfondo trasparente) in `media/shop/case-maypad32.webp`.
- **Particelle**: pixel quadrati nei colori della scheda; chip che ruotano a scatti; coriandoli del trucco Konami.
- **Morphing / trasformazione**: il case che si chiude sulla scheda (piani di taglio sullo stesso solido); il boot che
  collassa in un punto e diventa l'LCD che si accende.
- **Palette e font**: come v1 (blu scheda, nero, grigio logo, magenta/viola del logo, rosso, giallo) + ciano per l'HUD.
  Font: Orbitron (titoli), Chakra Petch (testi), **Press Start 2P** per HUD, etichette e scritte di gioco.
- **Call to action**: "Start now" (nell'HUD e nel finale) e "Acquista" nelle carte dello shop, tutte verso il sito ufficiale.

## Effetti GSAP dal catalogo `docs/gsap/`

Riscritti in `main.js` / `game.js` (niente link agli esempi, niente Lenis duplicato, selettori del sito):

| # | Effetto | Dove | Variante touch |
|---|---|---|---|
| 024 | opposing_marquee | INSERT COIN: due righe in direzioni opposte, con lo scroll la seconda sostituisce la prima | nativo |
| 013 | infinite_marquee | gli stessi marquee accelerano con la velocità dello scroll (al posto della rotellina) | velocità di ScrollTrigger |
| 011 | horizontal_scroll | WORLD MAP: la mappa scorre in orizzontale, le lettere arrivano da posizioni casuali con rimbalzo elastico (containerAnimation) | nativo |
| 046 | letter_shuffle_reveal | titoli "La scheda", "Il case", "Shop": lettere in ordine casuale | nativo |
| 017 | mouse_follow_3d_grid | pavimento synthwave del livello 1 che si inclina col puntatore | segue lo scroll |
| 006 | paragraph_highlight | dialogo della console: paragrafi parola per parola, il successivo sostituisce il precedente | nativo |
| 000 | inertia_grid | la voce della legenda dell'inventario riceve una spinta con InertiaPlugin quando il pezzo viene raccolto | uguale (al tocco) |
| 043 | fan_card_scroll | carte dello shop che arrivano a ventaglio con rimbalzo elastico | in colonna, ventaglio ridotto |
| 039 | 3d_card_mouse_follow | carte dello shop inclinate in 3D dal puntatore, immagine in parallasse | fluttuano da sole |
| 027 | random_letter_drop | GAME OVER: lettere che cadono in ordine casuale | nativo |
| 041 | letter_hover_stagger | voci del menu del titolo: le lettere scorrono a onda dalla lettera toccata | onda al tocco |

Non usati, con motivo: gli effetti a galleria di immagini (014, 020, 021, 023, 030, 036, 050…) chiedono molte foto e il
brand ne ha due; quelli solo rotellina (034) non hanno un equivalente touch sensato; gli altri pinnati a carte (001, 018,
037, 042) avrebbero duplicato il ruolo di shop e inventario.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`).
- **Scene video previste**:
  1. `reel` — showreel scrubbato nel pannello che si apre: la console grigia della tavola, schermo acceso di luce
     viola/magenta astratta (nessuna scritta), su fondo blu scheda; la camera orbita lenta e si avvicina in un'unica ripresa.
- **Piano sequenza**: ogni clip è un'unica ripresa continua, niente tagli né dissolvenze.
- **Generati da**: subagente `regista-video`.
- **Nessun testo nei frame**: pulsanti senza lettere, schermo senza scritte.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| keyframe | console di tre quarti dall'alto, campo largo, centrata | `gpt_image_2_6_flare` 2k, refs: viste fronte e 3/4 ritagliate dalla tavola (lettere A/B coperte) + scheda PRG32 (scritte coperte); guscio grigio, schermo a gradiente viola/magenta/blu, fondo blu scheda, rim magenta, haze, nessun testo | — | 4,5 (2 immagini: la prima troppo stretta per il dolly-in, scartata) | — | `raw/maypad32/gen/keyframe-reel-wide.png`, `media/thumb.jpg` |
| `reel` | showreel: orbita lenta ~40° verso il fronte + dolly-in fino al primo piano di joystick e schermo | `magi_2`, start dal keyframe, `generate_audio: false`, 16:9: "single continuous shot… orbit ~40° toward its front while dollying in… console rigid, blank buttons… same backdrop and lighting… no text" | 10 s | 25 | OK al 1° tentativo: nessun taglio, salto o dissolvenza; contact sheet controllato (una ripresa, nessun testo/logo, forma stabile) | `media/reel.mp4` (all-intra 1280×720, 24 fps, 2,5 MB), `media/reel-poster.jpg/.webp`, `media/preview.mp4` (720 px, 0,4 MB) |

Crediti totali: 29,5 (budget 60). Nessuna clip rigenerata. Originale 1080p in `raw/maypad32/gen/reel-v1.mp4`.
Nota mobile: in ritaglio verticale 9:16 centrato la prima metà mostra tutta la console, la seconda metà (dolly-in) solo lo schermo.

## Storyboard (v2)

| # | Scena (HUD "World") | Scroll | 3D / video | Gioco | Effetti |
|---|---|---|---|---|---|
| 0 | Boot | overlay | canvas 2D pixel art | platform: salti, chip, bug, demo; PRESS START | spegnimento CRT → LCD Molten |
| 1 | Title | 100svh | console 3D fluttuante, inchiostro sul wordmark | menu: Nuova partita, Shop, Sito ufficiale (↑↓ + Invio) | 041, Molten |
| 2 | Insert coin | sticky 170svh | — | 2 chip | 024, 013 |
| 3 | Mappa | sticky, lunga quanto lo scroll orizzontale | — | il personaggio cammina, raccoglie 12 chip, accende i livelli (+250) | 011 |
| 4 | Intro | sticky 200svh | video MAGI-2 scrubbato, bande cinema | "Cutscene 01", Salta | Molten (pannello che si apre) |
| 5 | 1-1 La scheda | sticky 480svh | la scheda 3D entra capovolta e si presenta sul sole synthwave; joystick che gira, pulsanti premuti, schermo che lampeggia | 5 oggetti da sbloccare (+100), Level clear (+1000) | 046, 017 |
| 6 | 1-2 Dialogo | sticky 330svh | — | box da RPG con ritratto in pixel | 006, bordo Molten |
| 7 | 2-1 Il case | sticky 620svh | montaggio: metà dietro, scheda, metà davanti, viti che girano; poi fronte, lato, retro, alto con quote | Case equipaggiato (+1000) | 046 |
| 8 | 2-2 Inventario | — | i nove pezzi ricostruiti in 3D (display, joystick, pulsanti, dorsali, speaker, USB-C, case, scheda, chip) in un mucchio fisico: il puntatore li spinge, si afferrano e si lanciano, lo scroll li fa sobbalzare; la legenda porta in vetrina le copie di un pezzo | 9 pezzi da raccogliere (+100), inventario completo (+900) | 000 |
| 9 | Shop | — | carte con render 3D e foto | selezione ◀ ▶ / frecce, Acquista → sito ufficiale | 043, 039, 046 |
| 10 | Game over | sticky 280svh | — | CONTINUE? 9…0, GAME OVER, punteggio finale | 027 |
| 11 | Insert coin | — | inchiostro magenta | Start now | Molten |

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo nei frame): `reel` nello showreel
- [x] Scena Three.js narrativa con camera movement: console procedurale dalla tavola; nell'hero fluttua e segue il puntatore,
      nelle Viste ruota tra fronte, lato, retro, alto e dentro con la camera che orbita e si avvicina
- [x] Parallax multilivello (≥ 3 piani): inchiostro, wordmark, console 3D, pixel in profondità; video scalato nel pannello
- [x] Morphing: il guscio si fa vetro e rivela la scheda PRG32; i pixel del loader si fondono in strisce e allagano lo schermo
- [x] Transizioni non banali tra le scene: pannello che si apre (clip-path), bordo curvo che si gonfia, cambio pieno blu → nero → blu
- [x] Reveal tipografici: "pad32" che si scrive, righe del manifesto che salgono, split del titolo Anatomia, passi delle Viste
- [x] Almeno una sezione pinned: showreel (sticky) e Viste (ScrollTrigger in scrub)
- [x] Illuminazione dinamica e profondità: luce rim che cambia colore a ogni vista, luce dello schermo, ombra di contatto
- [x] Effetti particellari: pixel quadrati nei colori della scheda
- [x] Microinterazioni: cursore custom, inchiostro che segue puntatore e dito, blob dell'Anatomia, console che segue il puntatore;
      v2: boot giocabile, chip da raccogliere, suoni 8 bit, menu a tastiera, carte 3D dello shop, codice Konami
- [ ] 60 FPS desktop verificati su hardware reale (misurato solo su GPU software); fluidità mobile verificata in emulazione; fallback senza WebGL (foto della scheda)
      `scripts/perf.mjs` (GPU software, valori pessimistici): prima 10,5 fps e 804 long task; dopo il disegno limitato al riquadro
      dei blob (scissor) e la densità 1,25× degli strati liquidi, 26,8 fps, p95 66,6 ms, 266 long task, seek medio 21 ms.
      v2 (con boot, HUD e livelli in più): 29,4 fps, p95 83 ms, 335 long task (stessa GPU software).
- [x] Caricamento ottimizzato e pesi entro i limiti: sito 3,4 MB (video 2,5 MB all-intra); il boot mostra il caricamento reale
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS)
- [x] Screenshot desktop (1440×900) e mobile (390×844) controllati

## Note sul porting del template

- Il template è React + Vite + Tailwind: qui è riscritto in JS statico senza build (`molten.js`), come vogliono le regole della repo.
  Restano il loader, la pennellata d'apertura, l'inchiostro che fa cromo le lettere, lo showreel, il manifesto, la griglia col blob e il finale.
- Il "gadget" in PNG del template è diventato la console 3D; la maschera del cromo tiene conto dello skew del wordmark.
- Il guanto del footer del template non è stato portato (nessun equivalente verificabile nel brand).
- Font: Orbitron (usato dal sito ufficiale) al posto del Microgramma del logo, che è commerciale; Chakra Petch per i testi.

## Stato e note

- Stato: online (Netlify `maypad32-3d-concept`, test remoto `scripts/test-sites.mjs --remote`: PASS)
- URL: https://maypad32-3d-concept.netlify.app
- Autovalutazione v2 (1-10): impatto visivo 9, originalità 10 (il sito è un gioco: boot giocabile, mappa, livelli, shop,
  game over), fedeltà al brand 8 (contenuti ufficiali scarsi; nessun prezzo inventato), animazioni 9, qualità media 8,
  fluidità scroll 8, mobile 8, prestazioni 8, storytelling 9, complessiva 9.

## v3 — inventario 3D (richiesta del committente)

> "L'intro non la vedo. Non la vedo e non sono riuscito nemmeno a vederla dopo. Quindi, devi migliorare assolutamente quelle
> L'area: 9 pezzi, una console. Veramente pessima. Diciamo, qualcosa di più wow. Io mi immaginerei quegli stessi pezzi fatti in 3D,
> che si possono muovere. Prova a capire questo dettaglio come è fatto Magari applicalo anche ai vari display, ai vari pezzi:
> ricostruendoli in 3D, fatti fighi, come quello stile lì." (riferimento: l'hero di uno studio 3D, un mucchio di pezzi blu, bianchi
> e neri che reagiscono al mouse)

- `inventory3d.js`: i nove pezzi modellati in codice (estrusioni, torni, geometrie unite), in tre finiture (blu saturo opaco,
  bianco gesso, nero lucido) più la foto vera della scheda e lo schermo PRG32 vero. Luce da studio generata in codice (PMREM),
  ombre morbide. Fisica scritta a mano: corpi rigidi fatti di sfere, attrazione verso un ellissoide della forma del riquadro,
  urti con attrito e rotazione. Desktop 45 pezzi, mobile 27. Il canvas gira solo quando il riquadro è a schermo.
- Interazione: il puntatore spinge (o un "fantasma" che vaga quando nessuno lo muove), trascinare afferra e lancia, il clic
  raccoglie il pezzo e porta le sue copie in vetrina; al tocco su mobile il pezzo riceve una spinta ed entra nell'inventario.
- L'intro: online c'era ancora la v1. Ora il boot compare anche con "riduci movimento" e si può rigiocare.
