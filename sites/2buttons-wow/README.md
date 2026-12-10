# Two Buttons — versione "wow" (`2buttons-wow`)

Copia del sito Two Buttons (`sites/2buttons`, branch `2buttons-minimal`) rifatta nell'apertura su richiesta del
committente. La versione minimal resta com'è su duebuttons-minimal; questa è un altro sito.

## Prompt del progetto

Testo del committente (9 dicembre 2026), con tre immagini allegate: (1) la frase "Non basta / essere belli." della
presentazione, (2) il manifesto blu "Crea qualcosa di cui parleranno.", (3) un riferimento: forme 3D lucide e
cromate blu, rosse e bianche che girano in un vortice psichedelico, al centro "Bisogna essere indimenticabili." fra
un anello blu e un anello rosso.

> Prima devono andare ovunque il font nuovo, soprattutto bold. Poi devi cambiare nei 3 blocchi: devono diventare 3 e non 7, praticamente 6.2, praticamente crea qualcosa di..
>
> Quel blocco lì va subito dopo le due foto dei principali. Ma devono diventare tre aree: lì sotto immagina un video dove, scorrendo, cambiano; praticamente lo potremmo anche fare.
>
> Allora, dobbiamo rifarlo. Quindi fai un'altra copia.
>
> All'inizio, come prima cosa, ci deve essere qualcosa come la terza foto: creiamo un video di 10 secondi con immagini. In mezzo non serve essere belli, lo mettiamo con il testo scrollando, quello che già c'è, quindi il loading del sito. Togliamo i due bottoni e le nostre foto. Facciamo apparire un video con effetti psichedelici, così scrollando si crea qualcosa di stratosferico. C'è un loading minimale, poi entri.
>
> Non dobbiamo essere belli, metti la freccia sotto e si scrolla. Si muove questa cosa incredibile, anzi, si muove prima di arrivare, in modo che i primi 2 secondi escano fighissimi. Dopodiché si scrolla e si continua. Magari si entra in una specie di griglia, di rete, cercando di fare la migliore cosa. Poi cambi il font e, dopo, inseriamo il "chi siamo" dove usciamo io e Guiglielmo

## Dati del progetto

- Brand: **Two Buttons** (logo definitivo SVG, blu #2438d9 e rosso #ff304f), studio di esperienze digitali immersive,
  Massimo e Guglielmo. Settore: `agency`.
- Font: Neue Helvena (file del committente), titoli in Bold.
- Testi: gli stessi della versione minimal (italiano/inglese), nessun dato nuovo.

## Concept

1. **Loading minimale**: logo, linea di caricamento, percentuale. Niente due bottoni, niente foto, niente
   presentazione lettera per lettera.
2. **Apertura video**: a tutto schermo il vortice psichedelico (video generato, 10 s). Parte da solo per i primi
   ~2 secondi ("si muove prima di arrivare"), poi è lo scroll a farlo avanzare (scrub), con effetti WebGL sopra
   (separazione dei colori, distorsione liquida, caleidoscopio che cresce con la velocità). Testi in HTML sopra il
   video, a scroll: "Non basta essere belli." → "Bisogna essere indimenticabili.", fra l'anello blu e l'anello rosso
   (le due "o" del logo). Freccia in basso per scorrere.
3. **La rete**: alla fine del video la camera entra in una griglia 3D di linee e nodi (blu e rossa) e la attraversa.
4. **Chi siamo**: i busti di Massimo e Guglielmo, come nella versione minimal.
5. **Manifesto in tre aree** (non più sette fermate), con sotto il video che cambia scorrendo.
6. Il resto del sito come la versione minimal (Showreel, categorie, lavori, metodo, contatti).

## Video

Generati dal subagente `regista-video` con Higgsfield MAGI-2, in piano sequenza, senza testo, scritte o loghi.

| clip | scena | uso |
|---|---|---|
| `intro` | 10 s. Vortice psichedelico di forme 3D lucide e cromate, nastri e lame curve di plastica laccata blu cobalto (#2438d9), rosso corallo (#ff304f), bianco latte e cromo liquido, su fondo nero profondo con un pavimento nero lucido che riflette. La camera avanza lentamente e in continuo dentro il vortice (dolly-in con una leggera rotazione), i nastri ruotano e si avvitano attorno a un centro di luce bianca. Riferimento: la terza immagine del committente, **senza il testo e senza anelli/simboli**. | apertura, scrub allo scroll |
| `vortex` | 10 s. Continua dall'ultimo fotogramma reale di `intro`: la camera prosegue nel vortice e attraversa il centro luminoso, i nastri si allargano e scorrono ai lati. Stesso set, stessa luce, stessa palette. | sotto il manifesto in tre aree |

### Consegna (regista-video, 9 dicembre 2026)

Keyframe di partenza: `gpt_image_2_6_flare` (16:9, 2k, 2,25 crediti) con il riferimento del committente come
`image_references`, dopo aver coperto di nero la frase e i due anelli al centro (il keyframe non ha testo né simboli).

| clip | scena | prompt (sintesi) | durata | crediti | esito check-video | file |
|---|---|---|---|---|---|---|
| `intro` | vortice di nastri e lame laccati blu/rosso/bianco e cromo attorno alla luce bianca, pavimento nero riflettente | piano sequenza; vortice già in rotazione veloce dal primo fotogramma come un'unica scultura rigida; dolly-in continuo verso la luce con leggero roll orario; nastri sempre solidi e opachi, niente che compare o sfuma; niente testo, anelli o simboli | 10,08 s (242 fotogrammi, 24 fps) | 25 + 25 (1 scarto) | OK: nessun taglio, salto o dissolvenza; contact sheet e griglie fitte controllati | `media/video/intro.mp4` (1280×720, 7,1 MB), `intro-m.mp4` (720 px, 2,6 MB), `intro-poster.jpg` (1920×1080, primo fotogramma) |
| `vortex` | stesso tunnel: la camera vola lungo l'asse, attraversa il centro luminoso, i nastri si allargano e scorrono ai lati | start_image = ultimo fotogramma reale di `intro`; volo continuo in avanti dentro la luce, roll costante; nastri solidi e opachi; niente flash, fade o testo | 10,08 s (242 fotogrammi, 24 fps) | 25 | OK: nessun taglio, salto o dissolvenza; giunzione con `intro` verificata (differenza minore di un passo normale tra fotogrammi) | `media/video/vortex.mp4` (1280×720, 6,1 MB), `vortex-m.mp4` (720 px, 2,3 MB) |

Note:
- Crediti totali: **77,25** (keyframe 2,25 + 3 render MAGI-2 da 25), circa 7 oltre il tetto indicativo di ~70, per la
  rigenerazione di `intro`. La prima versione di `intro` è stata scartata per due passaggi "fantasma" (nastri che
  compaiono semitrasparenti sopra altri, a 2,8-3,2 s e 4,4-5,2 s): con lo scrub sarebbero rimasti a metà.
- MAGI-2 consegna contenuto a 24 fps portato a 25 fps ripetendo un fotogramma ogni secondo (micro-scatto rilevato da
  `check-video.sh` come "taglio"). I fotogrammi duplicati (8 per clip) sono stati rimossi e i master portati a 24 fps
  puliti: nessuna dissolvenza o ritocco, solo eliminazione di fotogrammi identici.
- File di scrub all-intra (ogni fotogramma è chiave, nessun B-frame, 24 fps, stessi parametri di
  `scripts/encode-scrub.sh`), codificati direttamente dai master per evitare una doppia compressione; varianti mobili
  all-intra a 720 px. Nessuna traccia audio. A 1920 px l'all-intra pesava 11-13 MB: tenuto 1280 px.
- Fine di `vortex`: negli ultimi ~0,4 s la camera entra nella luce e l'immagine va quasi tutta bianca (attraversamento
  fisico del centro, non un fade). È il punto naturale per passare in WebGL alla "rete"; se serve un'uscita su fondo
  scuro, fermare lo scrub verso 9,5 s.
- Master e sorgenti originali in `raw/2buttons-wow/` (`intro-master.mp4`, `vortex-master.mp4`, `*-src*.mp4`).

## Deroghe alle regole generali

- Il sito è una copia di `sites/2buttons` (non nasce da `_template`): stesso motore, stessi testi.

## Come è stato costruito (9 dicembre 2026, notte)

- **Caricamento minimale** (`index.html`, `.intro--min`): il logo piccolo, una riga sottile di 1 px, la percentuale.
  Il caricamento aspetta anche il video dell'apertura (al massimo 8 s); poi sfuma direttamente sul video.
- **Apertura** (`opening.js`, canvas `.op__cv` dentro la scena pinnata della hero, sopra i busti):
  - il video `intro` parte da solo per **2 secondi** mentre "Non basta essere belli." sale parola per parola
    (Neue Helvena Light) e compare la freccia "Scorri"; dal primo scroll il tempo del video segue lo scroll (da 2 s
    alla fine);
  - effetti WebGL sul video: onde liquide, caleidoscopio a sei spicchi che si apre sulla seconda frase, colori che si
    separano in blu e rosso con la velocità, vignetta e grana. Se il video non c'è, un cromo liquido procedurale dello
    stesso carattere;
  - seconda fermata: "Bisogna essere indimenticabili." (Bold) fra l'**anello blu** e l'**anello rosso**, le due "o"
    del logo, lucide come cromo, che entrano ruotando dai lati;
  - terza fermata: il video si allontana e diventa un portale in fondo a una **rete 3D** di nodi e linee (bianche, blu e
    rosse, con impulsi di luce che corrono), con "Immersive Digital Experience Studio" (il payoff già del sito);
  - poi il volo nella rete fino al portale; l'apertura sfuma e dietro la polvere si ricompone nei due busti.
- **Chi siamo**: i due busti insieme con i nomi (quarta fermata), poi Massimo e Guglielmo come nella versione minimal.
- **Manifesto in tre aree**, subito dopo i busti, con sotto il video `vortex` in bianco e nero fuso col colore
  dell'area: il suo tempo segue lo scroll, quindi cambia da un'area all'altra.
- Poi lo Showreel e il resto, come la versione minimal.
- Movimento ridotto o niente WebGL: l'apertura è un blocco fermo prima dei busti, col video vero (o il suo fotogramma)
  e le due frasi.
- Verificato con Playwright su desktop (1440×900) e mobile (iPhone 13): nessun errore in console, tutte le fermate
  leggibili.

### Revisione del committente (10 dicembre 2026): il video di ileven.it

> devi aggiornare anche il video di ileven.it

**Come è stata applicata**

- Il video e la copertina di Ileven (`media/work/ileven.mp4`, `media/work/ileven.webp`) mostravano il sito vecchio, col
  banner dei cookie. Da questo ambiente ileven.it non è raggiungibile, quindi la ripresa è fatta dal sorgente del sito
  nuovo che è nella repo (`sites/ileven`, branch `vm/admiring-brown-o1jiqn`, la versione col dominio ileven.it),
  servito in locale.
- Ripresa dello scroll: 13,2 s a 25 fps, 960×600 come gli altri lavori. Una pausa sull'apertura ("We are ileven."),
  poi tutta la pagina fino ai contatti (Sistemi che non si fermano, chi siamo, le sei aree, l'ecosistema, il metodo, i
  partner, i contatti).
- Copertina nuova (1200×750): "Sistemi che non si fermano." con il segno di particelle.
- Stessa ripresa in `2buttons` e `2buttons-wow` (Portfolio e Showreel).

### Revisione del committente (10 dicembre 2026): il prologo di Ileven nel video

> il video di ileven non scrolla nella parte iniziale

**Come è stata applicata**

- Causa: nella prima ripresa il video del prologo di ileven.it (quello che lo scroll fa avanzare: crepa, server, corridoio,
  segno "11") restava fermo sul primo fotogramma. Il browser usato per registrare non decodifica l'H.264 e il server
  locale non rispondeva alle richieste a intervalli, quindi il video non si poteva riposizionare; in più l'apertura
  aveva una pausa ferma.
- Nuova ripresa: il prologo è caricato come WebM (stesso video, VP9) da un blob, che si può riposizionare; prima di ogni
  fotogramma si aspetta che il video abbia raggiunto il punto voluto dallo scroll. Niente pausa iniziale: lo scroll
  parte subito.
- I primi 5 secondi mostrano tutto il prologo che scorre (crepa che si accende, server con la nuvola, primi piani,
  corridoio, colonna di luce, segno "11" che si dissolve in particelle), poi il resto della pagina fino ai contatti.
  13,2 s a 25 fps, 960×600.
- Stesso file in `2buttons` e `2buttons-wow`.

### Revisione del committente (10 dicembre 2026): "Vivi il nostro studio in 3D" prima del Portfolio

> Devi aggiornare il portfolio: il primo sito deve essere il nostro loft. Come se fosse proprio il progetto del secolo:
> non è un portfolio. Prima del portfolio ci deve essere "Vivi il nostro studio in 3D", con il link che ti do dopo, o se
> non lo conosci.

**Come è stata applicata**

- Il loft è il sito `sites/2buttons-loft` (branch `vm/hopeful-mendel-chhhpy`), già pubblicato su
  https://2buttons-loft.netlify.app: il link è quello. Se ce n'è uno nuovo basta cambiarlo nei due `href` della
  sezione `.lo` in `index.html`.
- Nuova sezione **"Vivi il nostro studio in 3D."** subito prima del Portfolio (non dentro la lista dei lavori: "non è
  un portfolio"), costruita come il progetto più importante (`studio3d.js`), con due fermate di scroll:
  1. il titolo enorme in Bold e, sotto, il loft come un plastico inclinato in prospettiva, con un alone blu e rosso;
     col mouse si inclina appena;
  2. il plastico si raddrizza e si apre a tutto schermo, il titolo sale e se ne va, l'immagine avanza piano e si
     accendono le sette aree del loft (La mente, Cosa facciamo, Il bar, La strategia, Portfolio, Esperimenti, Il
     metodo: le stesse del sito del loft) con il pulsante grande **"Entra nel loft ↗"** (nuova scheda). Tutta
     l'immagine è cliccabile.
- L'immagine (`media/loft.webp`, 1600×1000) è il loft vero, catturato dal sito del loft in qualità alta, senza
  l'interfaccia sopra.
- Nel menu laterale: "Il loft in 3D", fra "Cosa possiamo creare" e "Lavori". Testi in italiano e inglese.
- Movimento ridotto o niente WebGL: blocco fermo con titolo, immagine, aree e pulsante.

## Stato e note

- Pubblicato su Netlify: https://duebuttons-wow.netlify.app (sito `duebuttons-wow`, separato dalla versione minimal).
