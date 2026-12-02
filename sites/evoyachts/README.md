# EVO Yachts — Trenta secondi

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

> http://www.evoyachts.com/
>
> Dobbiamo rifare questo sito in 3D, dove devi prendere le immagini dal video iniziale. L'animazione deve essere la barca che, praticamente allo scroll, si apre in laterale. Considera di vedere la barca che apre questa specie di ali e anche la parte di dietro. Tu devi fare esattamente con lo scroll la stessa identica cosa.
>
> Oltre a creare delle animazioni incredibili, devi fare questo sito top.

## Dati del progetto

- **Brand**: EVO Yachts (Blu Emme Yachts Srl)
- **Settore** (`sector` in `sites.json`): `yachting`
- **Sito ufficiale**: https://www.evoyachts.com/
- **Pubblico / obiettivo**: armatori e appassionati di nautica di lusso; far *vivere* allo scroll il gesto che distingue EVO, la barca che si allarga.
- **Materiali forniti**: nessun file dal committente; tutto viene dal sito ufficiale (archivio in `raw/evoyachts/`, non versionato).
  - Video iniziale della home: `raw/evoyachts/hero-home.mp4` (1440×810, 9,1 s, montaggio di 6 riprese).
  - Fotogrammi estratti dal video: `raw/evoyachts/ref/video-*.{png,jpg}`. La ripresa aerea (3,5–5,3 s) mostra la barca **già aperta**:
    l'apertura in sé non è filmata, quindi la si ricostruisce partendo da quel fotogramma reale.
  - Render ufficiali dall'alto dei tre stati (pagina R4): `r4-run.png` (chiusa), `r4-enjoy.png` (murate aperte), `r4-dare.png` (murate + piattaforma).
  - Logo ufficiale SVG: `media/brand/logo.svg`.
- **Informazioni verificate** (dal sito ufficiale, 30/11/2026):
  - Claim: "Beyond the Unexpected". Titoli della home: "Never stop changing", "Siamo fatti di evoluzione".
  - Home: "Dal momento in cui abbiamo presentato il nostro yacht con le murate apribili, non abbiamo mai smesso di innovare e spingerci al di là dell'immaginazione."
  - R4: "Basta un tap sul touch screen dei comandi e in 30 secondi si aprono le murate XTensions, che trasformano la spiaggetta in un'area di 25 mq."
    "+40% superficie espandibile". "Un gesto e 30 secondi per trasformare le linee filanti di R4 in un gioiello high-tech, fatto per diventare la tua isola privata."
    Stati della pagina R4: "Largo / Più largo / Larghissimo" e "Run / Enjoy / Dare".
  - Piattaforma Transformer: "ruota di 270° sul proprio asse per supportare l'imbarco e lo sbarco, tuffi e giochi d'acqua".
  - Apertura massima (tabella R6 vs R4): R6 7,3 m · R4 6,3 m.
  - App EVO, "Tap, hold, release": "il comando si interrompe nel momento esatto in cui stacchi il dito dallo schermo".
  - Chi siamo: idea nata nel 2014 dall'incontro tra Blu Emme Yachts e lo yacht designer Valerio Rivellini; cantiere vicino Napoli;
    premio Giovani Imprese della Fondazione Altagamma (2016). I 5 pilastri del design: Sogni, Geometrie, Ingegno, Polvere, Equilibrio.
  - Gamma in home: V8 (24 kn · 24 m · 12 ospiti), R6 (35 kn · 18 m · 16 ospiti), R4 WA (38 kn · 13 m · 12 ospiti),
    R4 Icone (35 kn · 13,92 m fuori tutto · 12 persone), T3 (30 kn · 12 m · 12 ospiti), T2 (38 kn · 8 m · 8 ospiti).
  - Contatti in footer: cantieri a Villa Literno (CE), ufficio centrale a San Giorgio a Cremano, info@evoyachts.com.

## Concept

- **Idea portante**: lo scroll è il "tap" sul touch screen. Il visitatore tiene premuto (scorre) e la barca si allarga; se torna indietro
  si richiude, proprio come il comando "tap, hold, release". Un contatore segna i 30 secondi dell'apertura reale.
- **Prodotto eroe** (protagonista 3D / video): EVO R4 visto dall'alto, come nella ripresa aerea del video iniziale.
- **Processo raccontato dallo scroll**: Run → Enjoy → Dare. Barca chiusa in mare → le murate XTensions si abbassano ai lati →
  la piattaforma di poppa esce e scende verso l'acqua → la camera scende a pelo d'acqua e gira intorno alla beach area.
- **Particelle**: riflessi di sole sull'acqua (il luccichio del video), che nella scena 3D si raccolgono a disegnare la sagoma.
- **Morphing / trasformazione**: la sagoma della barca, fatta di punti luce, passa dal profilo chiuso a quello aperto (+40%);
  nel modello 3D le murate ruotano sulle cerniere e la piattaforma trasla.
- **Palette e font**: dal CSS ufficiale: carbone `#1c1919` / `#221e1f`, sabbia-rame `#e3b592`, avorio `#f9f5f0`, più il blu notte del mare
  del video. Font del brand: **GT America Extended** (commerciale) → sostituito con **Archivo** a larghezza 125 (Google Fonts), pesi 300/500.
- **Call to action**: sì. Primaria in nav e nel finale "Trova rivenditore" → https://www.evoyachts.com/where/ ;
  secondarie nel finale "Contattaci" → mailto:info@evoyachts.com e "Sito ufficiale" → https://www.evoyachts.com/ ;
  a metà pagina, dopo la gamma, "Scopri R4" → https://www.evoyachts.com/r4/ .

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`).
- **Scene video previste**:
  1. `apertura`: ripresa aerea fissa (drone fermo sopra la barca). Parte dalla barca chiusa e arriva **esattamente** al fotogramma
     reale del video ufficiale (`raw/evoyachts/ref/video-aerea-aperta.png`): le due murate di poppa si abbassano verso l'esterno fino a
     diventare terrazze in teak, poi la piattaforma di poppa esce all'indietro. È il video scrubbato dallo scroll nella sezione hero.
     Variante mobile: la stessa clip ruotata di 90° (la ripresa è dall'alto, non ha un "sopra"), 720×1280.
- **Piano sequenza**: un'unica ripresa continua, niente tagli né dissolvenze.
- **Generati da**: subagente `regista-video`; esito di `scripts/check-video.sh` nella tabella sotto.
- **Nessun testo nei frame**: il testo sta in HTML sopra il video.
- Il video ufficiale della home (riprese reali in navigazione) è usato così com'è nella sezione "In mare", in autoplay muto: non è scrubbato
  perché è un montaggio con tagli.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| `apertura` | Hero + apertura (scrub): drone fermo, barca chiusa → fotogramma reale aperto | "Single continuous shot, locked-off static aerial drone… first the two aft side bulwarks hinge outward and fold down flat becoming teak terraces; then the teak swim platform with its steps slides out from the centre of the stern… no cuts, no dissolves, no text". `start_image` = keyframe chiusa (`gpt_image_2_6_flare`), `end_image` = `video-aerea-aperta.png` | 8,08 s (194 fotogrammi, 24 fps, all-intra) | 20 (clip scelta) | piano sequenza OK: nessun taglio, salto o dissolvenza; contact sheet controllato | `media/apertura.mp4` (1280×720, 3,3 MB), `media/apertura-poster.jpg`, `media/apertura-last.jpg` |
| `apertura-mobile` | **Rimossa il 30/11** (le versioni mobile le gestisce il coordinatore): era la clip `apertura` ruotata di 90° | – | – | 0 | – | file cancellati da `media/` |
| `orbita` v2 (sostituita) | Seguito di `apertura` (stesso elemento, scrub), due riprese MAGI-2 unite in un'unica clip: **ponte** (0 → 5,04 s) dall'ultimo fotogramma reale di `apertura` il drone scende e gira dietro la poppa; **arco** (5,04 → 15,04 s) da dietro la poppa risale girando sul lato di dritta fino a piombo. Finisce in vista zenitale, prua a destra | Ponte: "Single continuous shot… the drone descends in one smooth arc and swings around the stern quarter until it hovers low behind the stern, looking forward along the yacht's centreline… terraces stay folded down, swim platform stays extended… no cuts, no dissolves, no text"; `start_image` = fotogramma 201 di `apertura-src.mp4`, `end_image` = primo fotogramma dell'arco. Arco: "…the camera travels at least halfway around the yacht (from the stern quarter, past the stern and along the other side)… while it slowly climbs higher; it finishes directly overhead"; `end_image` = `keyframe-zenit` | 15,04 s (361 fotogrammi, 24 fps, all-intra, crf 34) | 37,5 (ponte 12,5 + arco 25) | piano sequenza OK sul concatenato e sui due file finali: nessun taglio, salto o dissolvenza, giunzione compresa; contact sheet controllati | ora `raw/evoyachts/orbita-v2-ponte-arco.mp4` (era `media/orbita.mp4`, 1152×648, 3,9 MB) |
| `orbita-mobile` | **Rimossa il 30/11** (le versioni mobile le gestisce il coordinatore): era `orbita` v2 ruotata di 90° | – | – | 0 | – | file cancellati da `media/` |
| `giro-q1` | `orbita` v3, 1° quarto del giro: drone da dietro la poppa (K1) al fianco di dritta, barca che ruota in senso orario nel quadro | "Single continuous shot, one uninterrupted aerial drone take. The drone flies a smooth, constant-speed circular orbit to the right around a luxury motor yacht… keeping the same altitude… travelling a quarter of the way around it: from directly behind the stern to the yacht's starboard side… no cuts, no dissolves, no text". `start_image` = 1° fotogramma dell'arco (K1), `end_image` = K2 (`gpt_image_2_6_flare`) | 5,2 s (130 fotogrammi, usati 0-125) | 12,5 | OK: nessun taglio/salto/dissolvenza; contact sheet e fotogrammi fitti controllati | `raw/evoyachts/giro-q1-src.mp4` |
| `giro-q2` | 2° quarto: dal fianco di dritta alla prua (prua verso la camera) | come sopra, "from the yacht's starboard side to directly in front of its bow". `start_image` = fotogramma 126 reale di `giro-q1`, `end_image` = K3 | 5,2 s (usati 0-125) | 12,5 | OK | `raw/evoyachts/giro-q2-src.mp4` |
| `giro-q3` | 3° quarto: dalla prua al fianco di sinistra | come sopra + "the black T-top roof, its two posts and its row of three black domes stay solid and opaque… nothing becomes transparent, morphs or is redrawn". `start_image` = fotogramma 126 reale di `giro-q2`, `end_image` = fotogramma 126 di `giro-q1` **specchiato** (K4 `gpt_image_2_6_flare` scartato, vedi sotto) | 5,2 s (usati 0-123) | 37,5 (3 render) | OK al 3° render; i primi due scartati: T-top e pozzetto in dissolvenza/trasparenza per circa 0,5 s | `raw/evoyachts/giro-q3-src.mp4` (scartate: `giro-q3-scartata-fantasma*.mp4`) |
| `giro-q4` | 4° quarto: dal fianco di sinistra di nuovo dietro la poppa, sullo stesso fotogramma K1 da cui parte l'arco | come `giro-q3`, "from the yacht's port side to directly behind the stern". `start_image` = fotogramma 124 reale di `giro-q3`, `end_image` = K1 | 5,2 s (usati 0-123) | 12,5 | OK (taglio/salto/dissolvenza: nessuno); difetto locale: telo a righe ridisegnato (vedi sotto) | `raw/evoyachts/giro-q4-src.mp4` |
| `orbita` v3 (giro) | Seguito di `apertura`, catena unica: **ponte** 0 → 5,04 s; **giro di 360°** 5,04 → 24,84 s (quarti a 5,04 / 10,04 / 15,04 / 19,92 s); **arco** 24,84 → 34,84 s fino alla vista zenitale finale (identica alla v2) | ponte (fotogrammi 0-125) + q1 + q2 + q3 + q4 + arco intero; tolti i fotogrammi fermi in coda e il fotogramma doppio interno di MAGI-2 (n. 24, e 49 in q3) | 34,84 s (871 fotogrammi a 25 fps; 836 a 24 fps nel file web) | 94,25 (keyframe 6,75 + 7 render × 12,5) | piano sequenza OK su `giro-src.mp4` e sul file finale: nessun taglio, salto o dissolvenza; giunzioni in linea con i passi vicini | `media/orbita.mp4` (1152×648, all-intra 24 fps, crf 35, 8,3 MB), `media/orbita-last.jpg`; master `raw/evoyachts/giro-src.mp4` (1920×1080, 25 fps, crf 16), `raw/evoyachts/orbita-last.png` |

- **Tempi nella clip** (per sincronizzare i testi): murata lontana 0,3 → 2,0 s; murata vicina 0,5 → 3,0 s; piattaforma 3,2 → 7,3 s;
  da 7,3 s a fine clip la barca è ferma e aperta (si muove solo l'acqua).
- **Crediti spesi**: 93,5 in totale. Keyframe: 3 tentativi × 2 varianti = 13,5. Video: 4 render MAGI-2 da 8 s = 80
  (2 varianti iniziali + 1 rigenerazione da 2 varianti).
- **Rigenerazioni**: 1. Il primo keyframe chiudeva anche lo specchio di poppa e aveva l'interno delle murate bianco: nei render la poppa si
  ribaltava per prima come un portellone e una murata cambiava colore da bianco a teak. Rifatto il keyframe con la poppa identica al fotogramma
  reale e le murate rivestite in teak, poi rigenerata la clip.
- **Originali** (non versionati): `raw/evoyachts/keyframe-chiusa.png` (2688×1520), `raw/evoyachts/apertura-src.mp4` (1920×1080, 25 fps),
  `raw/evoyachts/media-gop/apertura.mp4` (versione pre all-intra).
- **Limiti noti**: il fotogramma reale contiene la piccola sigla rossa della barca sul montante del T-top (circa 12 px), quindi è visibile in
  tutta la clip; il keyframe è più nitido del fotogramma reale, la clip si ammorbidisce leggermente verso la fine.
- **`orbita`, tempi nella clip** (stessa base tempi nel file a 24 fps): ponte 0 → 5,04 s (la camera scende da circa 57° a circa 25-30° di
  elevazione e gira di circa 60° verso poppa; il mare si schiarisce perché riflette il cielo); giunzione a 5,04 s (fotogramma 121 su 361),
  dove la camera inverte il senso di marcia; arco 5,04 → 15,04 s (risale e torna sul lato di dritta). La barca torna orizzontale e a piombo
  solo nell'ultimo mezzo secondo (asse a +2,5° a 14,2 s, +0,7° a 14,6 s); all'ultimo fotogramma la camera non è ancora ferma.
- **`orbita`, ultimo fotogramma reale** (`raw/evoyachts/orbita-last.png`, 1920×1080): bordo esterno della piattaforma di poppa a x ≈ 150
  (da 149 a 153; y da 456 a 595, centro y ≈ 525,5); punta di prua a (1338, 520), teak fino a x ≈ 1336; lunghezza 1188 px (61,9% della
  larghezza, dal 7,8% al 69,7%); barca inclinata di circa 0,3° in senso antiorario (prua più alta di circa 5 px). Rispetto al keyframe
  zenitale la barca è più a sinistra (7 px a poppa, 22 px a prua), più in alto di circa 15-17 px e più piccola dell'1%.
- **`orbita`, crediti spesi**: 138,5. Keyframe zenitale: 3 tentativi × 2 varianti = 13,5. Video: 4 render MAGI-2 da 10 s = 100 (2 varianti
  iniziali + 1 rigenerazione da 2 prompt diversi) + 2 varianti del ponte da 5 s = 25. Totale del sito: 93,5 + 138,5 = 232.
- **`orbita`, rigenerazioni**: 1 sull'arco, nessuna sul ponte. Primo giro: una variante pulita ma senza vera orbita (raddrizza di circa 16° e
  sale: conservata come `raw/evoyachts/orbita-v1-raddrizza.mp4`), l'altra ruotava di circa 150° e poi staccava di netto a 8,48 s (scartata:
  taglio). Rigenerata chiedendo il giro esplicito: una variante è partita da una vista bassa da poppa invece che dallo `start_image` (è
  l'arco usato ora, agganciato con il ponte), l'altra ha di nuovo solo raddrizzato e salito. Ponte: 2 varianti entrambe continue, scelta quella
  con l'ultimo fotogramma più vicino al primo dell'arco (PSNR 28,1 dB e 0 px di scarto, contro 22,2 dB e 4 px). Keyframe: il primo tentativo
  era la vista di tre quarti ruotata, non una pianta; il secondo, guidato dal layout del render ufficiale, è a piombo e nella posizione
  richiesta; l'arco del T-top aveva 4 cupole invece di 3, corrette con un ritocco locale.
- **`orbita`, giunzione ponte → arco**: ponte tagliato al fotogramma 125 (i 4 successivi sono fermi sull'`end_image` e duplicano il primo
  dell'arco), poi l'arco intero. Passo tra i due fotogrammi di giunzione 19,5 dB, in linea con i passi vicini (20,8 e 21,0 dB): nessun salto
  di posizione. Resta però un'inversione secca del movimento (la barca scorre a destra di circa 3 px per fotogramma fino alla giunzione, poi
  torna a sinistra alla stessa velocità).
- **`orbita`, originali** (non versionati): `raw/evoyachts/ponte-src.mp4` (render del ponte, 130 fotogrammi), `raw/evoyachts/orbita-alt-arco-src.mp4`
  (render dell'arco, 250 fotogrammi), `raw/evoyachts/orbita-src.mp4` (concatenato 1920×1080, 25 fps, 376 fotogrammi, crf 10),
  `raw/evoyachts/orbita-last.png`, `raw/evoyachts/orbita-1280-crf32.mp4` (stessa clip a 1280×720 crf 32, 5,8 MB, fuori dal limite di peso),
  `raw/evoyachts/keyframe-zenit.png` (2688×1520) e `raw/evoyachts/keyframe-zenit-1080.png` (l'`end_image` dell'arco). Versione precedente:
  `raw/evoyachts/orbita-v1-raddrizza.mp4` (render), `orbita-v1-raddrizza-720.mp4` e `orbita-mobile-v1-raddrizza.mp4` (pronte per il web).
- **`orbita`, limiti noti**: non è un giro completo: la camera va dietro la poppa (circa 60°) e torna indietro salendo, con inversione secca
- **`orbita` v3 (giro), note**: verso del giro: il drone gira sempre verso la propria destra (antiorario visto dall'alto: poppa → dritta → prua → sinistra → poppa), la barca ruota in senso orario nel quadro, come poi nell'arco: alla giunzione giro → arco (24,84 s) non c'è inversione. L'inversione resta alla giunzione ponte → giro (5,04 s), perché il ponte gira nel verso opposto. Crediti: 94,25 (keyframe K2-K4 6,75; 7 render MAGI-2 da 5 s = 87,5); totale del sito 326,25. K4 generato (`raw/evoyachts/keyframe-giro-K4.png`) aveva il T-top con le 3 cupole a triangolo, incoerente con le altre viste: due render di q3 hanno mostrato il T-top in trasparenza mentre passava da una forma all'altra. Usato come `end_image` il fotogramma reale di dritta specchiato (`raw/evoyachts/keyframe-giro-K4-specchio.png`): il T-top resta solido, ma la disposizione di telo, cappello e cuscini sul prendisole di poppa è speculare, e in q4 (circa 22,4-22,8 s) il telo a righe si ridisegna sul lato giusto con una breve sovrapposizione di righe (area di circa 70 px nel file web). Keyframe: `raw/evoyachts/keyframe-giro-K2.png`, `-K3.png`, `-K4.png` (2688×1520).
  a 5,04 s. Per stare in 4 MB con 15 s all-intra la clip è a 1152×648 e crf 34: più morbida di `apertura` (trama del teak impastata). Nel
  ponte il bordo esterno delle terrazze si alza gradualmente in una sponda con faccia interna bianca, che nell'arco si riappiattisce; divano
  e T-top si ridisegnano verso la forma del keyframe. Il primo fotogramma ha la stessa inquadratura dell'ultimo di `apertura` ma dettagli
  fini ridisegnati (SSIM 0,90). **Mobile**: tra circa 2 e 9 s la vista non è dall'alto, quindi nella versione ruotata la barca appare
  coricata su un fianco con l'orizzonte in verticale.

- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | 3D / video | Tipografia | Transizione in uscita |
|---|---|---|---|---|
| 1 | Hero "Run" (`#apertura`, inizio) | Video `apertura` fermo sul primo fotogramma: barca chiusa in mare | Logo ufficiale, "Beyond the Unexpected" lettera per lettera | il titolo sale ed entra "Largo" |
| 2 | Apertura + giro del drone (`#apertura`, sticky, 920vh) | Scrub del video: murate giù (0 → 3 s), piattaforma fuori (3,2 → 7,3 s). Contatore 00 → 30″, barra tap/release, stati Run · Enjoy · Dare | "Largo" → "Più largo" → "Larghissimo"; poi +40%, 25 m², 30″ con contatori | secondo video `orbita` in catena con il primo: il drone gira intorno alla barca aperta e sale a piombo; poi una linea di scansione attraversa lo schermo da poppa a prua e dietro resta il modello 3D, allineato al filmato (feedback del committente 30/11/2026: l'oblò che si chiudeva non piaceva) |
| 3 | Meccanismo (`#meccanismo`, sticky, 620vh) | Three.js: il luccichio si raccoglie nella sagoma chiusa, una linea di scansione disegna il modello dell'R4, la camera scende dallo zenit a poppa; le murate ruotano sulle cerniere (quota 6,3 m, sagoma che fa morphing da chiusa ad aperta), la scaletta e la piattaforma scendono verso l'acqua; la luce passa da mezzogiorno al tramonto | 4 didascalie con i testi ufficiali della pagina R4 | la barca si richiude |
| 4 | Tap, hold, release (`#comando`, sticky) | Stessa scena al tramonto: tenendo premuto il pulsante le murate si aprono, al rilascio si fermano; contatore dei secondi | Frase ufficiale dell'app EVO | sipario sabbia, poi avorio |
| 5 | Gamma (`#gamma`, orizzontale bloccata) | Le sei barche ufficiali scorrono in orizzontale; sigla gigante, barca e dati a tre profondità diverse | Nome, claim ufficiale e 3 dati verificati per modello; contatore 01/06 | CTA "Scopri R4" |
| 6 | In mare (`#mare`) | Manifesto che si accende parola per parola; video ufficiale della home dentro una maschera che si allarga a tutto schermo; i 5 pilastri con il fotogramma che segue il puntatore | "Never stop changing" che si separa; Sogni, Geometrie, Ingegno, Polvere, Equilibrio | — |
| 7 | Finale (`#finale`, sticky) | Due porte scorrono ai lati (come le murate) e scoprono il mare 3D con la barca aperta vista dallo zenit | "Trova il tuo yacht EVO" + 3 CTA + indirizzi ufficiali | — |

Effetti presi come riferimento da `docs/gsap/`: 011 / 033 (scorrimento orizzontale con elementi a profondità diverse, per la gamma),
006 (paragrafo che si accende, per il manifesto), 030 (lista con immagine al passaggio, per i pilastri; su touch le righe entrano in
sequenza e l'immagine non compare).

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo generato nei frame)
- [x] Scena Three.js narrativa con camera movement (zenit → poppa → pelo d'acqua → prua al tramonto)
- [x] Parallax multilivello (titoli, strumenti e numeri col puntatore nella hero; sigla, barca e dati nella gamma)
- [x] Morphing (sagoma di punti: luccichio sparso → profilo chiuso → profilo aperto)
- [x] Transizioni non banali (oblò circolare, linea di scansione, sipario a due colori, maschera che si allarga, porte laterali)
- [x] Reveal tipografici (lettere, parole che si accendono, contatori)
- [x] Sezioni bloccate con timeline in scrub (apertura, meccanismo, comando, gamma, film, finale: tutte con `position: sticky`)
- [x] Illuminazione dinamica e profondità (sole e cielo da mezzogiorno al tramonto, foschia all'orizzonte)
- [x] Effetti particellari (riflessi di sole sull'acqua, punti luce della sagoma)
- [x] Microinterazioni (cursore, pulsanti magnetici, "tieni premuto" con mouse, touch e tastiera)
- [x] Fallback senza WebGL e `prefers-reduced-motion` verificati (nessun errore, pagina leggibile)
- [x] Pesi: pagina 14 MB, video hero 3,3 MB, video "In mare" 3,7 MB, immagini ≤ 150 KB
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS desktop e mobile)
- [x] Screenshot desktop e mobile controllati uno per uno
- [ ] 60 FPS su hardware reale: **non misurato** (qui c'è solo una GPU software, vedi sotto)

## Stato e note

- **Revisione del 2/12/2026** (feedback: "migliora la qualità di tutte le foto, senza spendere crediti Higgsfield";
  "taglia la parte del giro strano, dopo l'apertura deve fare solo il giro, anche veloce saltando fotogrammi"):
  nessun credito speso, tutto ricavato dai render originali in `raw/evoyachts/`.
  1. Giro: tolta la discesa dietro la poppa (0-5,04 s, quella con l'inversione di marcia). Dall'apertura si passa al giro
     con una tendina in HTML/canvas (linea sabbia da destra a sinistra), poi 360° intorno alla barca e l'arco fino a piombo.
     Un fotogramma ogni tre del render: 249 fotogrammi, giro più rapido, ogni fotogramma circa 3 volte più nitido
     (1280×720, all-intra crf 27 con leggera riduzione del rumore e nitidezza, 8,3 MB contro i precedenti 836 fotogrammi
     a 1152×648 crf 35).
  2. Apertura: un fotogramma ogni due, 1600×900, all-intra crf 24 (5,1 MB).
  3. Telefoni: sequenze rifatte da master a 1600 px (`raw/evoyachts/*-web-master.mp4`): apertura 101 fotogrammi a 1080 px
     (4 MB), giro 166 fotogrammi a 960 px (8,2 MB).
  4. Video "In mare": il file ufficiale originale senza ricodifica (prima era ricompresso).
  5. Foto ufficiali della gamma e fotogrammi dei pilastri riesportati a risoluzione piena e qualità 90-93; rimosse cinque
     immagini non usate. Texture del modello 3D presa dal keyframe a 2688 px (prima 1080 px).

- **Revisione del 30/11/2026 notte** (feedback: "giro completo a 360°", "da mobile non funziona niente", "da mobile la barca
  ha la punta verso il basso"):
  1. `orbita` è ora il giro completo: discesa dietro la poppa (0-5,04 s), giro di 360° intorno alla barca (poppa → dritta →
     prua → sinistra → poppa, 5,04-24,84 s), arco che sale a piombo (24,84-34,84 s). Unica inversione del verso a 5,04 s:
     lo scroll lì rallenta (`ORBIT_MAP`). Difetto noto: tra 22,4 e 22,8 s il telo a righe sul prendisole si ridisegna con
     un breve doppio motivo.
  2. Telefoni (`SEQ_MODE`, schermo verticale): nessun `<video>`. Apertura e giro sono sequenze di fotogrammi webp
     (`media/seq/apertura` 97 fotogrammi, 2,8 MB; `media/seq/orbita` 209 fotogrammi, 5,6 MB) disegnate su canvas con
     caricamento progressivo. Vista dall'alto ruotata con la prua in alto; le riprese oblique del drone stanno dritte in una
     fascia orizzontale sopra lo stesso fotogramma sfocato. Modello 3D allineato con la prua in alto. Generatore:
     `raw/evoyachts/tools/build_frames.sh`.
- **Crediti Higgsfield**: 326,25 in tutto (apertura 93,5, prima orbita 138,5, giro completo 94,25), ben oltre i ~150 del brief:
  li ha chiesti il committente.
- **Peso**: desktop circa 18 MB (apertura 3,4 + giro 8,3 + mare 3,8), telefono circa 11 MB (niente video tranne quello
  della sezione "In mare", che parte solo quando si arriva lì).

- **Revisione del 30/11/2026 sera** (feedback del committente sul sito online):
  1. *"Non mi piace come scompare"*: tolto l'oblò che chiudeva il video. Ora a fine apertura parte `orbita`, agganciata
     all'ultimo fotogramma: su desktop il drone scende dietro la poppa e risale con un arco fino a piombo (ponte + arco, 15 s;
     lo scroll rallenta all'inversione di marcia); su verticale la clip che si raddrizza e sale (ruotato di 90°, il tratto basso
     dell'arco mostrerebbe l'orizzonte in piedi). Poi una linea di scansione attraversa lo schermo e lascia il modello 3D,
     allineato all'ultimo fotogramma (`alignShot` + `END_FRAME` in `main.js`).
  2. *"Il 3D è molto diverso, esce la base e poi la pedana"*: modello rifatto sulla vista zenitale della barca del video
     (`raw/evoyachts/tools/build_model.py` → `media/r4/model.json`, `media/r4/top.webp`). Meccanismo come nel video:
     murate che si ribaltano, poi la base di poppa che si allarga (due lobi), poi la pedana che esce a poppa e scende
     scoprendo la scaletta.
  3. *"Scritte sovrapposte"* nella gamma: sigle contenute nella propria slide, numeri allineati, link sotto i dati fino a
     1500 px. Verificato scorrendo la gamma a 1024/1280/1440/1920 px e su mobile 390/430 px.
- **Crediti Higgsfield**: 232 in tutto per il sito (apertura 93,5 + drone 138,5), oltre il budget indicativo di ~150 del brief.
- **Prestazioni dopo la revisione** (`scripts/perf.mjs`, GPU software): desktop 13,6 fps medi, mobile 31,9; seek 17-26 ms.
- **Peso**: 21 MB (sotto i ~25 MB del brief). `orbita.mp4` è a 1152×648 crf 34 per stare sotto i 4 MB.

- **Stato**: pubblicato il 30/11/2026 sul progetto Netlify `evoyachts-3d-concept` (siteId `fa23ca04-3b77-4a03-8ee2-91de576cfb3d`).
  Test remoto `scripts/test-sites.mjs --remote`: PASS desktop e mobile. Non ancora aggiunto al portfolio.
- **URL**: https://evoyachts-3d-concept.netlify.app
- **Font**: GT America Extended è commerciale; al suo posto Archivo a larghezza 125 (Google Fonts).
- **Modello 3D**: costruito in codice dai render ufficiali dall'alto dell'R4 (`raw/evoyachts/tools/build_shape.py` ricava sagoma, punti del
  morphing e texture di coperta, murate e piattaforma). Scafo blu come la barca del video; niente T-top, perché i render ufficiali non lo hanno.
  Il movimento della piattaforma è una discesa su scaletta: il sito ufficiale parla di una rotazione di 270°, che qui non è riprodotta alla lettera.
- **Prestazioni** (`scripts/perf.mjs`, GPU software, valori pessimistici): desktop 15,2 fps medi, mobile 36,6; seek del video 12 ms.
  Le sezioni video restano a 60 fps anche qui; la scena 3D scende a 6-7 fps sul renderer software. Durante il lavoro: acqua riscritta con
  una texture di rumore al posto del rumore procedurale, cielo disegnato solo dove si vede, materiali leggeri su coperta e arredi
  (da 9,9 a 15,2 fps medi desktop, da 26,7 a 36,6 mobile).
- **Autovalutazione** (1-10): impatto visivo 9 · originalità 9 · fedeltà al brand 9 · animazioni 9 · qualità dei media 9 (video) / 7,5 (modello 3D:
  credibile dall'alto, più schematico nelle viste basse) · fluidità dello scroll 9 nelle sezioni video, da verificare su hardware reale nel 3D ·
  mobile 8,5 · prestazioni 8 · storytelling 9 · complessivo 8,5.
