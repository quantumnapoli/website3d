# FREQUENZA — See What You Hear

Terzo sito della collezione **Five Impossible Websites (Vol. 03)**. Regole e prompt completo della collezione:
`docs/COLLECTION-VOL3.md`. Brand immaginario, nessun video, nessuna foto, nessun file audio: geometria, materiali,
particelle e suono sono generati dal codice.

## Prompt del progetto

Sezione «WEBSITE 03 — FREQUENZA» del prompt del committente, testuale (il prompt intero, con le regole comuni ai cinque
siti e il quality gate, è in `docs/COLLECTION-VOL3.md`, «Prompt originale»).

```text
WEBSITE 03 — FREQUENZA

See What You Hear

Settore

Sound design, audio sperimentale, strumenti musicali elettronici e installazioni sonore.

Concept

Un sito nel quale il suono diventa materia tridimensionale.

L’intera esperienza è costruita intorno alla trasformazione delle frequenze sonore in geometrie, particelle, onde e strutture visive.

Identità visiva

* Nero assoluto.
* Argento cromato.
* Viola ultravioletto.
* Magenta.
* Blu elettrico.
* Tipografia sperimentale.
* Estetica underground, elettronica e futuristica.

Deve sembrare il sito di uno studio che progetta il futuro della musica.

Hero experience

Al centro della scena è sospesa una gigantesca sfera metallica liquida.

La superficie vibra e si deforma seguendo una composizione sonora originale.

La sfera si trasforma in forme complesse, si frammenta, si ricompone e genera onde tridimensionali.

L’audio deve essere attivabile volontariamente dall’utente.

Prima dell’attivazione, il sito deve utilizzare un segnale procedurale simulato, mantenendo la stessa qualità visiva.

Il titolo:

SOUND HAS A SHAPE.

Esperienza durante lo scroll

Ogni sezione esplora una diversa dimensione del suono:

* Frequency.
* Rhythm.
* Resonance.
* Distortion.
* Silence.

La navigazione modifica progressivamente il comportamento della scena.

Le frequenze basse generano deformazioni monumentali.

Le frequenze medie producono strutture geometriche.

Le frequenze alte generano particelle sottili e filamenti luminosi.

Le transizioni devono sembrare trasformazioni della stessa materia, non cambi di sezione tradizionali.

Interazione distintiva

Realizza un vero sintetizzatore audiovisivo direttamente nel browser.

Il visitatore può:

* Suonare attraverso la tastiera.
* Interagire con pad virtuali.
* Modificare frequenza e intensità.
* Cambiare la forma d’onda.
* Controllare la deformazione della materia.
* Generare una composizione audiovisiva personale.

L’interazione deve funzionare realmente.

Non deve essere un mockup grafico.

Ogni input sonoro deve produrre una risposta visiva coerente.

Finale

Tutte le frequenze convergono progressivamente verso un unico punto.

Il suono si attenua.

La scena entra nel silenzio.

Una singola onda attraversa lo schermo e forma il logo FREQUENZA.

Tecnologie dominanti

Web Audio API, FFT analysis, audio-reactive shaders, GPU particles, custom GLSL, procedural meshes e real-time post-processing.
```

## Dati del progetto

- **Brand**: FREQUENZA (immaginario). Nessun cliente, premio, prezzo, indirizzo, contatto o artista è dichiarato.
- **Settore** (`sector` in `sites.json`): `audio`.
- **Sito ufficiale**: nessuno. La pagina è `noindex` e chiude con la nota di concept, senza link.
- **Materiali**: nessuno fornito. Marchio, favicon, font in locale e immagini social sono in `fonts/` e `media/`;
  `media/og.jpg` (1200×630) e `media/thumb.jpg` (900×1125) sono screenshot reali della scena.
- **Call to action**: nessuna commerciale. Il finale ha solo «Ricomincia» (e «Condividi» dove il browser lo offre).

## Direzione artistica e sistema visivo

Uno studio che costruisce strumenti: l'interfaccia è quella di un apparecchio da rack, la scena è ciò che l'apparecchio
misura. Tutto è nero pieno; la luce arriva soltanto dalla materia.

- **Palette**: nero `#000000`, argento `#c9ccd6`, ultravioletto `#6a2bff`, magenta `#ff2bd6`, blu elettrico `#2b6bff`.
  Il magenta è il colore del segnale attivo (banda corrente, registrazione, punto sulla superficie XY), l'ultravioletto
  quello delle letture numeriche.
- **Tipografia**: Unbounded (titoli larghi, pesi variabili) e Doto (letture a matrice di punti), entrambe in `fonts/`.
  Le lettere dei titoli sono bande di un equalizzatore: ognuna cambia altezza con un tratto dello spettro.
- **Marchio**: la parola FREQUENZA costruita a barre verticali, come una forma d'onda campionata (`media/logo.svg`);
  nel finale lo stesso disegno si forma in 3D al passaggio dell'onda.
- **Interfaccia**: linee da 1 px, etichette ruotate lungo i bordi, canale e nome della sezione sul bordo destro, lettura
  di frequenza e sorgente del segnale in alto («segnale simulato» oppure «segnale reale · FFT 2048»).
- **Navigazione**: lo spettro in basso. Cinque bande (440 Hz, 2 Hz, 245 Hz, 8 kHz, 0 Hz) sopra l'analizzatore vero.
- **Una sola materia**: la stessa mesh attraversa ogni sezione. Cambiano i suoi parametri, non l'oggetto.

## Storyboard

`p` è l'avanzamento dello scroll (0–1). Le battute sono le `<section data-beat>` di `index.html`.

| Battuta | Scroll (p) | 3D | Camera | Testo | Transizione verso la successiva |
|---|---|---|---|---|---|
| Signal (hero) | 0 – 0,11 | Sfera di metallo liquido: i bassi la deformano in grande, gli alti la increspano; alone di particelle. Sul fill di batteria si frammenta e si ricompone | Frontale, lento avvicinamento | `SOUND HAS A SHAPE.`, due comandi: «Attiva il suono», «Continua in silenzio» | Le deformazioni si quietano e affiorano le linee nodali |
| Frequency | 0,11 – 0,24 | Armoniche sferiche: zone che oscillano e linee nodali luminose. Il puntatore (o un tocco a sinistra/destra) cambia il modo di vibrazione fra otto | Di tre quarti, materia a sinistra | `FREQUENCY`, «Onde stazionarie», lettura del modo | Le zone diventano celle: la superficie si divide in tessere |
| Rhythm | 0,24 – 0,38 | Tessere che si staccano a ogni colpo di cassa e si richiudono; anello dei sedici passi attorno alla materia | Dall'alto a sinistra, materia a destra | `RHYTHM`, «Frammentazione a tempo», lettura del passo | Le tessere si saldano e la sfera si stende in una lastra |
| Resonance | 0,38 – 0,53 | Lastra vibrante vista dall'alto; fino a 64.000 granelli (meno sui livelli bassi) cadono sulle linee nodali. Lo scroll alza la frequenza e la lastra passa per quattro figure di Chladni | Quasi zenitale, lenta rotazione | `RESONANCE`, «Figure di Chladni», lettura della figura | La lastra si richiude in sfera e viene tagliata in bande |
| Distortion | 0,53 – 0,65 | Quantizzazione a bande orizzontali, slittamenti, aberrazione cromatica; la partitura è saturata davvero dal WaveShaper | Bassa, con rollio leggero | `DISTORTION`, «Saturazione», lettura del drive | Le bande si riallineano, la sfera torna intera e arretra |
| Synth | 0,65 – 0,84 | Sfera calma e anello dei passi: risponde solo a chi suona (onda per ogni nota, urto per ogni pad, struttura e ampiezza dalla superficie XY) | Ferma, materia in alto a destra | «Adesso suona tu.» e il pannello dello strumento | Il pannello scende, la partitura cala di volume |
| Silence | 0,84 – 1 | Le tessere convergono in un punto, il punto si stende in una linea piatta, un'onda la percorre e lascia il marchio a barre | Frontale, sempre più stretta | `SILENCE`, lettura del livello in dB, poi `See What You Hear.` e «Ricomincia» | Fine: nota di concept |

Lo scroll è reversibile: ogni parametro di struttura è funzione pura di `p` (verificato, scarto della camera 0).

## Tecnologie, e perché

- **Three.js (WebGL2) con shader GLSL propri**: la materia è una sola `ShaderMaterial`; deformazioni, normali,
  riflessi e linee nodali sono calcolati nello shader, quindi rispondono al segnale a ogni frame senza toccare la CPU.
- **Web Audio API**: tutto il suono è sintetizzato (oscillatori, rumore, filtri, WaveShaper, convolutore con risposta
  generata). Nessun file audio. Il contesto nasce solo dopo un gesto.
- **AnalyserNode (FFT a 2048 punti)**: con l'audio acceso la scena legge lo spettro reale, compreso ciò che suona il
  visitatore. Con l'audio spento legge un segnale simulato dalla stessa partitura e dallo stesso orologio.
- **Particelle su GPU senza stato**: la posizione di ogni granello è funzione di un seme e del tempo; nessun buffer da
  aggiornare, nessuna texture di simulazione.
- **Nucleo condiviso `shared/engine/vol3/`**: avvio, stage con qualità adattiva, timeline dello scroll (Lenis + GSAP
  ScrollTrigger), post-processing (bloom) e rig della camera. Non è stato modificato.
- **HTML, CSS e JS statici**: nessun build step, nessuna CDN, font in locale.

## Architettura

```
index.html      struttura, testi, sette battute, navigazione a spettro, nota di concept
style.css       sistema visivo, regie per desktop, telefono in verticale e in orizzontale, pannello del synth
main.js         avvio e regia: camera, tabelle per sezione, mappa scroll + segnale → uniform, window.__exp.debug
js/score.js     partitura: 120 BPM, sedicesimi, giro di 64 passi, accordi; un solo orologio per audio e scena
js/signal.js    segnale: bande (bassi, medi, alti), spettro a 64 bande, forma d'onda, inviluppi del ritmo; simulato o FFT
js/audio.js     motore Web Audio: partitura, voci del synth, otto pad, registratore a ciclo, missaggio per sezione
js/matter.js    la materia: icosfera indicizzata divisa in celle di Voronoi dai lati dritti, impulsi (onde lasciate da note e pad)
js/grains.js    particelle: alone e filamenti ↔ granelli di Chladni ↔ convergenza
js/ring.js      anello dei sedici passi
js/logo.js      finale: linea, onda, marchio a barre (colonne e allineamento ai pixel secondo la larghezza)
js/synth.js     pannello dello strumento, caricato con import() quando la sua battuta si avvicina
js/ui.js        loader, letture, spettro, titoli a equalizzatore, attivazione del suono
js/shaders/     matter.glsl.js (vertex e fragment della materia), post.glsl.js (aberrazione, strappi, grana)
```

**Scene.** Una scena sola: materia, particelle, anello, marchio finale. Da 8 a 11 draw call secondo la sezione.

**Geometria della materia** (`js/matter.js`). Le celle sono regioni di Voronoi attorno a punti di Fibonacci. I
triangoli dell'icosfera che stanno a cavallo di due o più celle vengono tagliati, alla costruzione, lungo le bisettrici
(cerchi massimi): ogni tessera ha quindi lati dritti e spigoli netti a qualunque risoluzione, senza dipendere dalla
maglia. Lo stesso taglio corre lungo cinque «cuciture» fisse (le due diagonali, l'equatore e due paralleli vicini):
sono gli angoli e l'orlo della lastra di Chladni, che così ha un bordo dritto con la sua parete. Sulla lastra la
normale è calcolata in forma chiusa dal gradiente della figura. Poiché i bordi non dipendono più dalla densità della
maglia, la suddivisione di base è più rada di prima (44 sul livello `mid`, 64 su `high`, 28 su `low`, 36 nel profilo
ridotto) e il conto dei triangoli resta vicino a quello precedente.

**Shader della materia** (`js/shaders/matter.glsl.js`). Nel vertex shader, in ordine: bassi (deformazione a bassa
frequenza spaziale, «monumentale»), medi (terrazze e sfaccettature per cella), alti (campo analitico di seni: punte
fitte, con rilievo per pixel nel fragment), armoniche sferiche (Frequency), sfaccettatura, estrusione e distacco delle
celle (Rhythm), passaggio sfera → lastra e valore di Chladni (Resonance), quantizzazione a bande e slittamenti
(Distortion), convergenza (Silence), onde degli impulsi. Le normali sono ricalcolate per differenze finite con passo
pari alla maglia. Nel fragment: ambiente da studio procedurale (lama d'argento, tubi ultravioletto, magenta e blu),
Fresnel, linee nodali luminose.

**Post-processing.** Bloom del nucleo condiviso, poi un passaggio proprio: aberrazione cromatica legata agli alti,
strappi orizzontali e separazione dei canali in Distortion, grana, vignettatura.

**Grafo audio** (`js/audio.js`).

```
partitura      cassa · sub · pad · arpeggio (→ ritardo a tre sedicesimi) · piatti · clap · toni tenuti
               └→ bus → filtro passa-basso → pre-guadagno → WaveShaper (tanh) → post-guadagno ┐
sintetizzatore voci (2 oscillatori → filtro con inviluppo → VCA) · otto pad                    ├→ master → compressore → analizzatore → uscita
               └→ bus → pre-guadagno → WaveShaper (tanh) → post-guadagno ─────────────────────┤
riverbero      convolutore con risposta generata ← mandate da pad, toni e sintetizzatore ─────┘
```

La partitura è suonata da uno schedulatore ad anticipo (ogni 25 ms programma i sedicesimi dei 140 ms successivi sul
tempo del contesto audio), quindi il ritmo non dipende dal frame rate. La regia muove a ogni sezione il missaggio:
toni tenuti in Frequency e Resonance, cassa, piatti e clap in Rhythm, drive del WaveShaper al massimo in Distortion,
solo cassa e piatti leggeri nel Synth, volume generale che scende a zero in Silence.

## Interazione distintiva: il sintetizzatore

Si apre da solo nella battuta Synth (o dal comando «Synth» in alto). È uno strumento vero:

- **Tastiera** di due ottave: mouse (con glissando), tocco (più dita insieme), tasti fisici `A W S E D F T G Y H U J K O L P ;`
  per posizione, `Z` e `X` per l'ottava. Ogni nota è una voce con due oscillatori, filtro con inviluppo e VCA.
- **Otto pad** sintetizzati (cassa, rullante, piatto, clap, tom, zap, rumore, accordo), anche dai tasti `1`–`8`.
- **Forma d'onda**: sinusoide, triangolare, dente di sega, quadra.
- **Frequenza e intensità**: frequenza di taglio del filtro (180 Hz – 10,8 kHz) e intensità (livello e saturazione).
- **Superficie XY**: controlla la deformazione della materia. Orizzontale: struttura (da liscia a sfaccettata);
  verticale: ampiezza. Si usa con puntatore, dito o frecce.
- **Registratore a ciclo**: registra note e pad su quattro battute, quantizzati al sedicesimo, e li ripete. È la
  composizione personale; l'anello attorno alla materia mostra i passi occupati.

Ogni ingresso ha una risposta visiva: la nota lascia un'onda sulla sfera nel punto e col colore della sua altezza, i
pad producono urto, frammentazione o particelle, il tasto si accende. Con l'audio spento lo strumento resta muto ma la
materia risponde lo stesso. Il primo tocco su un tasto accende l'audio, a meno che il visitatore l'abbia spento.

## Mobile

- **Verticale**: la materia sta nella metà alta, i testi in basso; la camera ha chiavi proprie (più lontana, soggetto
  più in alto). Il synth diventa a schede (Tasti, Pad, Suono) con bersagli di almeno 44 px; i tasti naturali sono
  da 5 a 8 secondo la larghezza.
- **Hero in verticale**: l'etichetta `IN · See What You Hear` apre la zona dei testi. Da lì in giù il fondo torna nero,
  con una sfumatura di 64 px sopra: la sfera affonda nel buio e non passa sotto le parole, a qualunque altezza di
  schermo (sui telefoni sotto i 700 px di altezza il velo resta appena trasparente). La regia desktop non cambia.
- **Marchio finale in verticale**: occupa l'88 % della larghezza (6 % di margine per lato; 84 % sui tablet, dove ai
  lati corre il telaio). Sotto i 132 passi a piena larghezza le colonne si riducono a circa una ogni 4,2 px (mai meno di
  71) e sono assegnate lettera per lettera, con una colonna vuota fra due lettere. Quando il passo scende sotto i
  7 pixel del buffer, barre e vuoti si allineano ai pixel interi; fra 4,2 e 3,2 pixel il vuoto si attenua fino a
  sparire e le lettere restano piene. A 390 px e scala piena le barre sono distinte; quando la risoluzione dinamica
  scende (0,85 e 0,7 nelle prove) il marchio diventa pieno e resta leggibile. Misurato a 390×844, 360×640 e 320×568
  a scala 1: margini fra 5,8 e 6,2 % per lato. A 768×1024 i margini sono di circa l'8 % e il marchio non tocca le
  scritte del telaio.
- **Orizzontale** (altezza sotto 520 px): testi a lato, camera arretrata, nel synth la materia sale accanto al titolo
  e i comandi di ottava vanno ai lati della tastiera.
- **Telefoni piccoli** (fino a 320 px di larghezza): meno righe, un velo scuro dietro il testo, etichette compatte.
- Livello di qualità `low`: mesh e particelle ridotte, niente MSAA. Nessuno scroll orizzontale (verificato).
- Viste controllate a schermo: 390×844, 844×390, 667×375, 360×640, 320×568, 414×736, 430×932, 768×1024, 1024×768.

## Accessibilità

- L'audio parte solo su richiesta; un comando in alto lo accende e lo spegne in ogni momento, con stato `aria-pressed`.
- Tutto è raggiungibile da tastiera: navigazione a spettro (pulsanti con `aria-current`), tasti e pad del synth
  (pulsanti), forma d'onda (radio), cursori (range), superficie XY (frecce). Fuoco sempre visibile.
- Il pannello del synth è `inert` quando è chiuso.
- `prefers-reduced-motion`: niente strappi orizzontali; frammentazione, slittamenti e separazione dei canali attenuati;
  transizioni CSS azzerate; salti di sezione immediati.
- Senza WebGL2: pagina editoriale con marchio, tutti i testi delle sezioni e un avviso; i comandi che non possono
  funzionare sono nascosti.
- Titoli e claim in inglese marcati `lang="en"`; un solo `h1`; le letture decorative sono `aria-hidden`.
- Limite: il contenuto della scena non ha un equivalente testuale oltre ai testi delle sezioni.

## Performance misurate

Misure di `scripts/vol3.mjs perf` in Chromium headless su **GPU software (SwiftShader)**, quattro core condivisi con
altri processi (durante l'ultima esecuzione il carico della macchina era fra 3 e 6). Non sono fps di hardware reale,
che non è stato misurato.

Il sito ha due profili, e `perf` li misura con due comandi diversi:

- **Profilo ridotto** (`perf` senza `--hw`). Quando il nome del renderer dice che è software (SwiftShader, llvmpipe)
  il sito lo riconosce e si alleggerisce: niente MSAA, bloom a tre livelli, risoluzione dinamica fino a 0,45, mesh a
  dettaglio 36 (28 sul livello `low`), 70 % delle particelle. **I numeri senza `--hw` sono quindi quelli del profilo ridotto**, non del
  profilo pieno: sono ciò che vede chi apre il sito su un browser senza accelerazione grafica.
- **Profilo pieno** (`perf --hw`). `--hw` nasconde il nome del renderer: il sito parte con il profilo che avrebbe su
  una GPU vera (MSAA 2× sul livello `mid` e 4× su `high`, bloom completo, tutte le particelle, mesh a dettaglio 44 o
  64), ma gira comunque su SwiftShader. È il dato confrontabile con gli altri siti della collezione.

### Profilo ridotto (`perf`, senza `--hw`)

| Misura | Desktop 1440×900 | Mobile 390×844 |
|---|---|---|
| fps medi durante lo scroll | 20,1 | 29,1 |
| Tempo di frame p50 / p95 / p99 | 50 / 83 / 117 ms | 33 / 50 / 50 ms |
| Frame oltre 33 ms | 80 % | 32 % |
| LCP | 64 ms | 144 ms |
| CLS | 0,0001 | 0 |
| INP | 32 ms | 24 ms |
| Risoluzione a fine corsa | 648×405 (scala 0,45) | 370×801 (scala 0,95) |
| Livello di qualità | mid | low |
| Draw call / triangoli | 8 / 51.272 | 9 / 33.616 |
| Caricamento / task più lungo al caricamento | 1.941 ms / 1.345 ms | 1.687 ms / 1.070 ms |
| Peso delle risorse | 1.099 KB | 1.099 KB |
| Errori in console | 0 | 0 |

### Profilo pieno su GPU software (`perf --hw`)

| Misura | Desktop 1440×900 (`perf-desktop-hw.json`) | Mobile 390×844 (`perf-mobile-hw.json`) |
|---|---|---|
| fps medi durante lo scroll | 19,1 | 31,2 |
| Tempo di frame p50 / p95 / p99 | 50 / 100 / 133 ms | 33 / 50 / 67 ms |
| Frame oltre 33 ms | 72 % | 29 % |
| LCP | 96 ms | 56 ms |
| CLS | 0,0001 | 0 |
| INP | 48 ms | 16 ms |
| Risoluzione a fine corsa | 720×450 (scala 0,5) | 292×633 (scala 0,75) |
| Livello di qualità | mid | low |
| Draw call / triangoli | 10 / 68.984 | 8 / 33.116 |
| Caricamento / task più lungo al caricamento | 2.110 ms / 1.366 ms | 1.200 ms / 867 ms |
| Errori in console | 0 | 0 |

**Come leggere il dato desktop con `--hw`.** Su SwiftShader il profilo pieno costa soprattutto per l'MSAA: a 792×495 un
frame dura circa 105 ms, di cui una sessantina fra target multicampione, bloom e passata finale (profilo misurato con
le parti della scena spente una alla volta). Per questo il sito ha un **ripiego a tempo di esecuzione**: se il frame
resta sopra gli 80 ms per due secondi, oppure sopra i 45 ms con la risoluzione dinamica già al minimo, toglie MSAA e
il 30 % delle particelle; se non basta, abbassa la scala di rendering a 0,45 (da lì la risoluzione dinamica può
risalire di 0,05 alla volta quando i frame tornano veloci: nella misura qui sopra è finita a 0,5). Ogni gradino scatta
una volta sola e non torna indietro fino al ricaricamento della pagina. Serve ai browser che nascondono il nome del
renderer e alle GPU vere che non reggono il profilo pieno. Nella
misura qui sopra il ripiego è scattato nei primi secondi, quindi il numero descrive il comportamento reale del sito in
quella situazione, non il profilo pieno tenuto fermo. **Con il ripiego spento** (`perf --hw --query="lite=0"`), cioè
profilo pieno per tutta la corsa, il desktop ha dato **11,0 fps** (p50 / p95 / p99 83 / 150 / 183 ms, scala finale
0,55, 792×495). Sul mobile il livello `low` non usa MSAA e il ripiego non interviene: il dato è lo stesso con e senza.

Con `?scale=` o `?fixed` la qualità è bloccata e il ripiego è spento: gli scatti di regia con `shots --hw` (che usa
`scale=1`) mostrano sempre il profilo pieno, MSAA compreso.

I numeri delle tabelle sono dell'ultima esecuzione. Con la macchina condivisa oscillano: nelle ultime tre esecuzioni
il desktop ridotto ha dato 20,1 – 20,2 – 22,4 fps, il mobile ridotto 29,1 – 29,7 – 30,6, il desktop `--hw` (con il
ripiego) 13,2 – 17,7 – 19,1 e il mobile `--hw` 29,8 – 31,2 – 31,6. LCP e caricamento sono misure di laboratorio su
`localhost`, senza rete. Il task lungo al caricamento (circa un secondo) è la compilazione degli shader sul renderer
software.

## Verifiche

```bash
node scripts/sync-shared.mjs frequenza
NODE_PATH=$(npm root -g) node scripts/test-sites.mjs --only=frequenza
NODE_PATH=$(npm root -g) node scripts/vol3.mjs shots --site=frequenza --vp=desktop,mobile
NODE_PATH=$(npm root -g) node scripts/vol3.mjs shots --site=frequenza --vp=desktop,mobile --hw --out=.test-output/frequenza/shots-hw
NODE_PATH=$(npm root -g) node scripts/vol3.mjs check --site=frequenza --actions=scripts/actions/frequenza.mjs
NODE_PATH=$(npm root -g) node scripts/vol3.mjs perf --site=frequenza
NODE_PATH=$(npm root -g) node scripts/vol3.mjs perf --site=frequenza --mobile
NODE_PATH=$(npm root -g) node scripts/vol3.mjs perf --site=frequenza --hw
NODE_PATH=$(npm root -g) node scripts/vol3.mjs perf --site=frequenza --mobile --hw
```

`shots` scatta a scala 1 le sette battute: senza `--hw` con il profilo ridotto, con `--hw` con il profilo pieno (è il
comando con cui si controllano i bordi delle tessere e l'orlo della lastra). `perf --hw` scrive `perf-desktop-hw.json`
e `perf-mobile-hw.json` in `.test-output/frequenza/`. `check` gira sempre con il profilo ridotto.

`check` supera 25 controlli su 25: metadati, scroll reversibile, rotella, contesto WebGL perso e ripristinato, nessun
contesto audio prima del gesto, tasto fisico, pad, forma d'onda, cursori, superficie XY, ciclo registrato e ripetuto,
modalità silenziosa, navigazione dallo spettro, mobile e orizzontale senza scroll laterale, movimento ridotto,
fallback senza WebGL. Le azioni sono in `scripts/actions/frequenza.mjs`; lo stato si legge da `window.__exp.debug`
(in `debug.scene`, `lite` è il gradino del ripiego e `msaa` il numero di campioni del target).

Parametri utili in prova: `?q=low|mid|high` forza il livello di qualità, `?scale=0.6` la scala di rendering (e spegne il
ripiego), `?fixed` blocca la risoluzione dinamica, `?lite=0` spegne solo il ripiego a tempo di esecuzione.

## Avvio in locale e deploy

```bash
node scripts/sync-shared.mjs frequenza        # rigenera sites/frequenza/_shared/
python3 -m http.server 8080 -d sites/frequenza
# poi http://localhost:8080/
```

Netlify: directory di base `sites/frequenza`, `publish = "."`, nessun comando di build (`netlify.toml` è nella cartella
e imposta la cache lunga per `/_shared/*` e `/fonts/*`). La cartella è pubblicabile da sola.

## Quality gate (§10 del prompt)

Voti da 1 a 10. «Misurato» indica un dato prodotto dagli script; il resto è valutazione di chi ha costruito il sito,
fatta guardando gli screenshot, senza una giuria esterna.

| Criterio | Voto | Tipo | Motivo |
|---|---|---|---|
| Originalità creativa | 8 | soggettivo | Una sola materia che diventa armonica sferica, tessere, lastra di Chladni, bande, punto, onda, marchio |
| Impatto della prima schermata | 8 | soggettivo | Sfera cromata con riflessi al neon e titolo pieno; nessun elemento generico |
| Qualità del rendering 3D | 7 | soggettivo | Buona su ogni battuta; a scala di rendering bassa compaiono linee sottili sui riflessi |
| Qualità dei materiali | 7 | soggettivo | Metallo liquido credibile con ambiente procedurale; un solo materiale, senza mappe |
| Fluidità delle animazioni | 6 | misurato in parte | Scroll reversibile e continuo; su GPU software 20 fps desktop e 29 mobile con il profilo ridotto, 19 e 31 con `--hw` (11 desktop senza ripiego); hardware reale non misurato |
| Qualità tipografica | 8 | soggettivo | Unbounded e Doto usati con gerarchia netta; titoli reattivi allo spettro |
| Coerenza narrativa | 9 | soggettivo | Ogni sezione è una proprietà fisica del suono e la transizione è una trasformazione della stessa mesh |
| Innovazione delle interazioni | 8 | misurato in parte | Synth vero con ciclo, XY e risposta visiva; funzionamento verificato dai 25 controlli |
| Usabilità | 7 | soggettivo | Navigazione chiara, comandi con nome; il synth chiede un momento per essere capito |
| Accessibilità | 7 | misurato in parte | Tastiera, movimento ridotto e fallback verificati; nessun test con lettori di schermo |
| Esperienza mobile | 7 | misurato in parte | Regie dedicate, nessuno scroll laterale, bersagli da 44 px; provata solo in emulazione |
| Performance | 6 | misurato | LCP 56–144 ms, CLS ≈ 0, INP 16–48 ms nelle quattro misure; fps come sopra, limitati dal renderer software; il profilo pieno desktop regge solo grazie al ripiego |
| Stabilità tecnica | 9 | misurato | Zero errori in console, contesto WebGL ripristinato, 25 controlli su 25 |
| Memorabilità del brand | 8 | soggettivo | Il marchio a barre nasce dall'onda nel finale; lo spettro come navigazione |
| Differenziazione dagli altri quattro | 8 | soggettivo | Unico sito con audio, nero pieno e interfaccia da strumento; gli altri quattro non sono stati confrontati fianco a fianco |

## Limiti noti

- **Il suono non è stato ascoltato.** In questo ambiente l'audio è verificato solo per stato (contesto attivo, livello
  dell'analizzatore sopra zero, voci e note contate, ciclo che si ripete). Missaggio, volumi e resa musicale della
  partitura vanno controllati a orecchio su un dispositivo reale.
- **Nessuna misura su GPU reale.** Tutti i tempi di frame vengono da SwiftShader. Il profilo pieno (MSAA, bloom
  completo, mesh più fitta) è stato misurato solo lì, con `perf --hw`: su hardware reale resta da verificare.
- **Il profilo pieno su GPU software è lento.** Senza ripiego il desktop sta a 11 fps; con il ripiego arriva a 13–19
  perdendo MSAA, il 30 % delle particelle e parte della risoluzione. Il ripiego non torna indietro: una GPU vera che
  rallenta solo per qualche secondo (un'altra scheda pesante, il risparmio energetico) resta alleggerita fino al
  ricaricamento.
- **Bordi delle tessere e della lastra.** Sono tagliati nella geometria, quindi netti a ogni scala; senza MSAA (profilo
  ridotto, livello `low`, ripiego scattato) restano dritti ma con la scalettatura del singolo pixel.
- **Solo Chromium.** Safari, Firefox e i dispositivi iOS e Android reali non sono stati provati. Su iOS l'audio dipende
  dal gesto e dall'interruttore del silenzioso.
- Il ciclo registrato non si salva e non si esporta: vive finché la pagina è aperta. Nessun ingresso MIDI.
- I tasti fisici seguono la posizione sulla tastiera (`event.code`), quindi le lettere stampate cambiano con il layout.
- Senza WebGL2 il sintetizzatore non è disponibile: restano marchio e testi.
- A scala di rendering bassa i riflessi sulle increspature fini mostrano linee sottili scure.
- Su telefoni molto piccoli (320×568, 360×640) il testo occupa buona parte dello schermo: nell'hero la sfera resta
  visibile solo nella fascia alta, sopra l'etichetta, e nelle altre sezioni un velo scuro tiene leggibili le righe.
- Il marchio finale su telefono, quando la risoluzione dinamica scende, perde la trama a barre e diventa a lettere
  piene: leggibile, ma meno fedele al disegno desktop.
