# VISCERA — The Future Is Alive

> Collezione **Five Impossible Websites (Vol. 03)** (`docs/COLLECTION-VOL3.md`), sito 01 di 5.
> Valgono anche `docs/PROMPT-BASE.md` e `docs/BRIEF.md`, salvo dove il prompt della collezione li sostituisce
> (nessun video, nessuna foto, nessuna immagine generata, brand di fantasia: vedi §1 del documento della collezione).

## Prompt del progetto

Prompt master della collezione: `docs/COLLECTION-VOL3.md`, sezione «Prompt originale (testuale, non modificare)».
Regia fissata per questo sito: stesso documento, §4.1. Sezione di questo sito, testuale:

> WEBSITE 01 — VISCERA
>
> The Future Is Alive
>
> Settore
>
> Biotecnologia, materiali biologici avanzati, organismi sintetici e ricerca biomimetica.
>
> Concept
>
> Un laboratorio digitale vivente.
>
> Il sito non contiene semplicemente elementi grafici: è esso stesso un organismo biologico che reagisce alla presenza del visitatore.
>
> Identità visiva
>
> * Nero organico.
> * Verde bioluminescente.
> * Bianco microscopico.
> * Accenti iridescenti.
> * Materiali traslucidi.
> * Superfici cellulari.
> * Membrane biologiche.
> * Tipografia scientifica, minimale e contemporanea.
>
> L’estetica deve combinare microscopia elettronica, ricerca scientifica futuristica e design editoriale di lusso.
>
> Hero experience
>
> La schermata iniziale è quasi completamente buia.
>
> Al centro appare una minuscola cellula tridimensionale sospesa nello spazio.
>
> La cellula pulsa lentamente, come un organismo vivente.
>
> Avvicinando il cursore, la membrana si deforma e reagisce alla presenza dell’utente.
>
> La cellula inizia a moltiplicarsi.
>
> Da una cellula ne nascono due, poi quattro, poi decine, fino alla formazione di un organismo complesso, composto da membrane, filamenti, strutture vascolari e nuclei luminosi.
>
> Tutto deve avvenire proceduralmente in tempo reale.
>
> Il titolo emerge gradualmente dall’oscurità:
>
> THE FUTURE IS ALIVE.
>
> Il logo VISCERA deve essere integrato elegantemente nella composizione.
>
> Esperienza durante lo scroll
>
> Lo scroll permette al visitatore di entrare progressivamente all’interno dell’organismo.
>
> La telecamera attraversa la membrana cellulare, esplora strutture molecolari, passa attraverso tunnel organici e raggiunge un ecosistema microscopico.
>
> Ogni sezione rappresenta una diversa scala biologica:
>
> 1. Origine cellulare.
> 2. Struttura molecolare.
> 3. Tessuti sintetici.
> 4. Materiali autorigeneranti.
> 5. Ecosistemi biologici del futuro.
>
> I contenuti devono emergere dall’ambiente tridimensionale senza compromettere la leggibilità.
>
> Interazione distintiva
>
> Il visitatore può modificare il DNA dell’organismo attraverso un’interfaccia minimale.
>
> Tre parametri controllano:
>
> * Struttura.
> * Crescita.
> * Luminosità.
>
> La geometria dell’organismo cambia realmente in tempo reale.
>
> Non deve essere una semplice animazione predefinita.
>
> Finale
>
> L’organismo raggiunge la sua forma definitiva, si espande e si dissolve in migliaia di particelle bioluminescenti.
>
> Le particelle si ricompongono formando il logo VISCERA.
>
> Tecnologie dominanti
>
> Raymarching, GLSL, metaballs, procedural geometry, GPU particles, deformation shaders, bloom selettivo e simulazioni organiche.

## Dati del progetto

- **Brand**: VISCERA, immaginario. Nessun cliente, premio, certificazione, risultato scientifico, partnership, prezzo, indirizzo
  o contatto compare nel sito: i testi descrivono linee di ricerca e materiali del brand senza affermare fatti.
- **Settore**: biotecnologia, materiali biologici avanzati, organismi sintetici, ricerca biomimetica.
- **Materiali forniti**: nessuno. Marchio, wordmark, scene e immagini di anteprima sono generati dal codice di questa cartella.
- **Call to action**: nessuna commerciale. Il finale chiude con una frase, «Ricomincia» e, dove il sistema la offre, «Condividi».
- **Titoli**: quelli del prompt sono in italiano e sono riportati testuali; l'unico claim inglese è «The Future Is Alive.»
  (`lang="en"`). La frase di chiusura «Il futuro non si costruisce. Si coltiva.» è scritta per questo sito.
- **Letture da strumento** (ingrandimento, barra di scala, ferite aperte): accompagnano il racconto, non misurano nulla di reale.

## Direzione artistica e sistema visivo

**Idea.** Il sito è un vetrino sotto un microscopio: quasi tutto lo schermo è nero, al centro vive una cosa sola, e l'interfaccia
è il mirino dello strumento. Lo scroll non cambia pagina, cambia ingrandimento: dalla cellula si entra nella cellula, poi nelle
molecole, nel tessuto, nella membrana, e si esce nel campo largo dove quell'organismo è uno tra tanti.

| Elemento | Scelta |
|---|---|
| Tema | Scuro. Nero organico `#030605` come fondo di ogni scena e della pagina. |
| Palette | Verde bioluminescente `#3dffa2` (unico accento), verde profondo `#0b3d2c`, bianco microscopico `#eef5ef`. La palette vive in lineare in `js/shaders/common.glsl.js`; nessun altro colore entra nelle scene. |
| Iridescenza | Solo sulle membrane (film sottile agli angoli radenti, nello shader). Mai nell'interfaccia. |
| Tipografia | **Jost** (variabile 200–500; in uso 200 per titolo e chiusura, 300 per i titoli di scala, 400 per i testi) in maiuscolo con spaziatura ampia per titoli e testi; **Martian Mono** per didascalie, letture e comandi. Entrambi in `fonts/` (woff2, sottoinsieme latino). |
| Marchio | Una cellula in divisione: due cerchi fusi con i due nuclei, accanto a un wordmark monolinea. Gli stessi tracciati stanno nell'intestazione, in `media/logo.svg`, in `js/brand.js` e nel logo di particelle del finale. |
| Interfaccia | Angoli di reticolo, lettura dell'ingrandimento in alto a destra, barra di scala in basso a sinistra che cambia unità con la profondità (µm → nm → mm). Linee da un pixel, testi piccoli, molto nero. |
| Navigazione | La **scala verticale degli ingrandimenti**: cinque tacche numerate (le cinque scale) più la tacca «DNA»; un indice scorre lungo la scala col progresso. |
| Loader | Una cellula che si divide 1 → 2 → 4 → 8 (otto cerchi SVG fusi da un filtro a soglia). Lo stadio è il progresso reale delle tappe di `ctx.load`; nessuna attesa aggiunta. |
| Cursore | Quello di sistema: l'effetto del puntatore sta nella scena (la membrana si gonfia, la pelle si ferisce), non in un cursore disegnato. |
| Leggibilità | Niente pannelli né vetri: dietro il blocco di testo attivo la passata finale scurisce l'immagine con un'ellisse sfumata, presa dal riquadro reale del testo. |
| Post | Bloom per soglia: superano 1 in HDR solo nuclei, impulsi, fronti delle ferite e particelle. Vignettatura da oculare, grana fine. Nessuna aberrazione. |
| Tono dei testi | Asciutto, da quaderno di laboratorio: una frase per scala, due righe di specifica in monospaziato. |

## Storyboard

Lo scroll è una linea del tempo 0..1 (`p`). Le lunghezze delle battute sono in CSS (`--len`, in vh): 200, 220, 220, 240, 220, 200, 260, 240.

| Battuta | Scroll (p) | 3D | Camera | Testo | Transizione in uscita |
|---|---|---|---|---|---|
| **Hero** — The Future Is Alive | 0.000 – 0.111 | Una cellula che pulsa nel buio; la membrana si gonfia verso il puntatore e parte un'onda. Da sola arriva a quattro cellule in pochi secondi, lo scroll porta alle decine. | Frontale, lenta deriva laterale; in verticale più vicina, soggetto in alto. | «Laboratorio digitale vivente», titolo che emerge lettera per lettera, invito a toccare la membrana. | Continua: la camera gira attorno all'organismo che finisce di crescere. |
| **01 Origine cellulare** | 0.111 – 0.233 | Organismo completo: membrane fuse, vasi tra madre e figlia, nuclei luminosi. | Orbita a sinistra, poi avvicinamento fino a toccare la membrana. | Titolo, una frase, specifiche «Divisione», «Membrana». | **Attraversamento della membrana** (p ≈ 0.19 – 0.225): a contatto il corpo diventa trasparente, dentro c'è solo il mezzo. Taglio invisibile nel citoplasma. |
| **02 Struttura molecolare** | 0.233 – 0.356 | Doppia elica con le basi appaiate e reticolo a passo costante: sfere «impostor» istanziate, un solo draw call. | Volo parallelo all'elica, che entra grande dal bordo e fugge al centro; in verticale la camera passa sotto l'asse. | Titolo, frase, specifiche «Elica», «Reticolo». | La nebbia del mezzo si richiude: secondo taglio invisibile. |
| **03 Tessuti sintetici** | 0.356 – 0.489 | Tunnel organico: un giroide in raymarching con trabecole, vene e impulsi di luce che corrono lungo le pareti. | Volo lungo il percorso del tunnel, con inclinazione in curva; lo scroll è l'avanzamento. | Titolo, frase, specifiche «Trama», «Segnale». | In fondo al tunnel c'è la pelle cellulare della scala successiva: dissolvenza breve tra due inquadrature composte per coincidere. |
| **04 Materiali autorigeneranti** | 0.489 – 0.611 | Membrana di cellule a cupola (Worley). Il puntatore la ferisce lungo il proprio percorso; ogni ferita si richiude da sola con tessuto nuovo. | Quasi ferma, vicina; poi arretra finché la membrana diventa un disco. | Titolo, frase, invito, letture vive «Ferite aperte», «Richiuse». | La camera continua ad arretrare: il disco diventa un organismo nel campo largo (dissolvenza). |
| **05 Ecosistemi biologici del futuro** | 0.611 – 0.722 | Campo largo: l'organismo lontano, colonie alla deriva, plancton di particelle. | Lungo avvicinamento dal campo largo. | Titolo, frase, specifica «Campo». | Continua: la camera torna sull'organismo. |
| **Editor del DNA** | 0.722 – 0.867 | L'organismo in primo piano risponde ai tre geni: topologia, numero di cellule, luce. | Lenta oscillazione; organismo a sinistra (in alto su telefono), comandi a destra (in basso). | Sequenza di basi su due filamenti, tre cursori, «Mutazione casuale», «Ripristina». | Continua: la forma scritta dal visitatore è quella che entra nel finale. |
| **Finale** — Forma definitiva | 0.867 – 1.000 | L'organismo si accende, si dilata e si dissolve; le particelle nascono sulle sue membrane, si staccano in vortice e si ricompongono nel logo, completo a metà battuta. | Frontale, arretra piano. | «Il futuro non si costruisce. Si coltiva.», tre parole di settore, «Ricomincia». | «Ricomincia» riporta a p = 0 e la coltura riparte da una cellula. |

## Tecnologie e perché

- **Three.js r170, WebGL 2, moduli ES con import map, nessun build step.** Requisito della repo: la cartella si pubblica da sola.
- **Raymarching di metaball** (`js/shaders/organism.glsl.js`). Un organismo che si divide ha bisogno di superfici che si fondono e si
  staccano: l'unione morbida di sfere (smin cubico) dà la mitosi senza mesh né morph target, e cambia topologia in continuità quando
  cambiano i parametri. È la tecnica che rende vero l'editor del DNA.
- **Modello sulla CPU, forma sulla GPU** (`js/colony.js`). L'albero delle divisioni è una funzione pura di crescita, struttura e tempo:
  produce un elenco di sfere, passato allo shader come uniform. Per questo lo scroll è reversibile e i controlli sono verificabili.
- **Risoluzione interna ridotta** (`scaledTarget`). Le passate di raymarching girano al 75 / 60 / 50 % della risoluzione dello stage
  (alta / media / bassa); una passata di composizione le riporta a piena risoluzione e scrive la profondità (`gl_FragDepth`), così
  sfere e particelle rasterizzate dopo si nascondono dietro l'organismo.
- **Sfere impostor istanziate** (`js/shaders/impostor.glsl.js`): migliaia di atomi in un draw call, con profondità corretta per pixel.
- **Giroide** per il tessuto (`js/shaders/tunnel.glsl.js`): una superficie minima periodica dà porosità continua con una riga di codice;
  il corridoio della camera è sottratto dalla distanza, quindi la camera non può toccare le pareti.
- **Worley con normale analitica** per la pelle (`js/shaders/skin.glsl.js`), condivisa tra il fondo del tunnel e la scala 04.
- **Particelle senza stato** (`js/shaders/particles.glsl.js`): il moto è funzione di tempo, progresso e seme nel vertex shader. Niente
  simulazione da ricostruire dopo una perdita di contesto, e il finale va avanti e indietro con lo scroll.
- **Nucleo condiviso `shared/engine/vol3/`**: stage con livelli di qualità e risoluzione adattiva, linea del tempo, `CameraRig`,
  catena di post (target HDR, bloom, passata finale del sito), caricamento a tappe, fallback.
- **GSAP + ScrollTrigger + Lenis** (da `_shared/vendor/`): scroll morbido e progresso; GSAP anima anche la mutazione casuale.
- **DOM per testi e comandi**: titoli, cursori (`input type="range"`) e pulsanti sono HTML vero sopra il canvas, nitidi a ogni
  risoluzione interna e raggiungibili da tastiera e lettori di schermo.

## Architettura

```
sites/viscera/
├─ index.html            struttura, battute (data-beat, --len), testi, comandi, nota di concept
├─ style.css             interfaccia da mirino, tipografia, varianti telefono verticale e orizzontale, fallback
├─ main.js               avvio: target, catena di post, caricamento a tappe, moduli tardivi, ciclo update/render
├─ js/
│  ├─ direction.js       regia: finestre delle scene, quattro camere, spostamenti d'inquadratura, stato del finale
│  ├─ genome.js          i tre geni e la codifica in basi
│  ├─ colony.js          modello dell'organismo: albero delle divisioni, tre topologie, SDF sulla CPU per camera e puntatore
│  ├─ organism.js        scena dell'organismo: crescita, genoma smorzato, reazione al puntatore
│  ├─ molecular.js       scala 02 (modulo tardivo)
│  ├─ tunnel.js          scala 03 (modulo tardivo)
│  ├─ membrane.js        scala 04: ferite e richiusura (modulo tardivo)
│  ├─ ecosystem.js       scala 05: colonie alla deriva e plancton (modulo tardivo)
│  ├─ finale.js          logo campionato da canvas, particelle (modulo tardivo)
│  ├─ editor.js          cursori, mutazione, ripristino, sequenza
│  ├─ hud.js             scala degli ingrandimenti, barra di scala, letture, velo dei testi, titolo, fallback
│  ├─ loader.js          cellula che si divide
│  ├─ brand.js           tracciati del marchio e del wordmark
│  └─ shaders/           common, frame, organism, impostor, tunnel, skin, membrane, particles (.glsl.js, commentati)
├─ fonts/                jost-latin.woff2, martian-mono-latin.woff2
├─ media/                logo.svg, favicon.svg, og.jpg (1200×630), thumb.jpg (900×1125)
├─ netlify.toml
└─ _shared/              copia generata da `node scripts/sync-shared.mjs viscera` (non modificare a mano)
```

**Un quadro.** 1) Passata di raymarching della scala corrente (due durante una dissolvenza) in un target a risoluzione ridotta;
2) composizione a piena risoluzione nel target HDR, con profondità; 3) sfere impostor e particelle rasterizzate nello stesso target,
ognuna con la camera del proprio spazio; 4) bloom per soglia e passata finale (velo dei testi, vignettatura, tone mapping, grana).

**Quattro spazi, quattro camere** (`organism`, `molecular`, `tunnel`, `membrane`). La camera è funzione pura di `p` e sta tutta in
`direction.js`, caricato subito: vale anche se la scena di una battuta non è ancora arrivata.

**Passaggi tra scale.** Due tagli nascosti nel «mezzo» e due dissolvenze. Il mezzo (`interior()` in `common.glsl.js`) è ciò che si
vede immersi nel citoplasma ed è funzione della sola direzione in spazio vista: due scene con camere diverse producono la stessa
immagine quando ne sono piene, quindi il taglio non si vede. Le dissolvenze (tunnel → membrana, membrana → campo largo) uniscono due
inquadrature composte per coincidere, perché mostrano la stessa superficie.

**Caricamento.** Subito solo l'organismo (tre tappe reali: membrana, mezzo, ottica). Le altre cinque scene sono `import()` lanciati
quando la battuta si avvicina oppure, a riposo, uno alla volta dopo l'ingresso; ogni materiale è compilato prima di entrare in quadro.
Se una scena non è ancora pronta, al suo posto c'è il mezzo.

**Qualità.** I conteggi scalano col livello (alto / medio / basso): cellule 20 / 14 / 10, passi di raymarching 64 e 60 × `quality.steps`,
coppie di basi 170 / 130 / 100, plancton 16 000 × `quality.count`, particelle del finale 40 000 × `quality.count` (22 000 misurate sul
livello medio). Le scene sono invisibili fuori dalla loro finestra. Nessuno stato vive solo sulla GPU: dopo una perdita di contesto
non c'è nulla da ricostruire.

**Gancio per i test.** `window.__exp.debug` espone scena corrente, moduli caricati, genoma, stato dell'organismo (cellule, `uK`,
`uTube`, `uGlow`, topologia, contatto), membrana (ferite, richiuse), finale (progresso, particelle) e sequenza.

## Interazione distintiva: l'editor del DNA

Tre cursori veri scrivono nel genoma (`js/genome.js`); l'organismo lo legge a ogni quadro e ricalcola l'albero delle cellule.
Non c'è un'animazione preparata: cambiano i parametri della funzione di distanza.

| Gene | Cosa cambia davvero |
|---|---|
| **Struttura** | Mescola tre topologie (grappolo, catena, ramificazione): posizione di ogni cellula, madre da cui nasce, morbidezza dell'unione (`uK`) e spessore dei vasi (`uTube`). |
| **Crescita** | Quante divisioni sono avvenute (da 4 cellule all'organismo intero) e il raggio delle cellule. |
| **Luminosità** | Emissione dei nuclei (`uGlow`, quindi quanto scatta il bloom) e forza dell'iridescenza. |

- **Sequenza di basi.** Non è decorazione: ogni gene vale 8 bit, cioè quattro basi (A = 00, C = 01, G = 10, T = 11), tra un codone
  di inizio `ATG` e uno di stop `TAA`; sotto scorre il filamento complementare. Chi legge la sequenza può risalire ai tre valori.
- **Mutazione casuale** porta i tre geni a valori nuovi (ognuno si sposta di almeno 0,2); **Ripristina** torna al genoma iniziale.
- **Il finale parte dalla forma scritta dal visitatore**: le particelle nascono sulle membrane delle cellule di quell'organismo.
- Altre due interazioni vivono nelle scene: la membrana dell'hero che reagisce al puntatore e la pelle della scala 04 che si ferisce
  e si richiude. Senza puntatore (tocco, inattività) un punto di attenzione vaga da solo, più debole.

Verifica automatica: `scripts/actions/viscera.mjs` muove i cursori con un clic reale sulla traccia e con la tastiera e controlla
che cambino numero di cellule, topologia, `uK`, `uTube`, `uGlow`, sequenza e letture; poi mutazione, ripristino, ferite e richiusura,
contatto sull'hero, navigazione, finale e «Ricomincia».

## Mobile

Non è l'inquadratura desktop rimpicciolita.

- **Verticale.** Il soggetto sta nella metà alta, testi e comandi sotto il pollice (spostamento d'inquadratura dedicato, `offM`).
  Le chiavi `m` avvicinano la camera e il rig allarga poco il campo (`fitAmount: 0.3`): l'organismo resta grande senza la prospettiva
  di un grandangolo. Nella scala 02 la camera passa sotto l'elica; nel finale il marchio sta sopra il wordmark e il logo non supera
  l'84 % della larghezza visibile.
- **Orizzontale da telefono** (altezza ≤ 520 px): soggetto a sinistra, testi e comandi a destra (`offL`), titolo dell'hero allineato
  a sinistra, etichetta della battuta nascosta per non urtare la scala.
- **Tocco.** Gli inviti cambiano testo («Tocca la membrana»); i cursori sono alti 44 px; nessun effetto dipende dal passaggio del mouse.
- **Qualità.** Su telefono il nucleo sceglie il livello basso: 10 cellule, meno passi, meno particelle, raymarching a metà risoluzione.
- **Rotazione.** Il logo e gli spostamenti d'inquadratura si adattano alla rotazione; le chiavi `m` della camera no (vedi limiti).

## Accessibilità

- Un solo `h1`, un `h2` per battuta, `lang="it"` e `lang="en"` sul claim inglese; il canvas è decorativo, i contenuti stanno nel DOM.
- Comandi veri: `button` e `input type="range"` con `label` e `output`; la scala degli ingrandimenti ha etichette estese (`aria-label`)
  e `aria-current` sulla battuta attiva; collegamento «Salta all'esperienza».
- **Tastiera** (misurato con Playwright, desktop): Tab percorre salto, marchio e le sei tacche; Invio su «Editor del DNA» porta a
  p = 0,780 e i Tab successivi raggiungono i tre cursori, «Mutazione casuale» e «Ripristina»; le frecce muovono il gene
  (struttura 0,10 → 0,22); il tasto Fine porta a p = 1,000 e Tab raggiunge «Ricomincia». I comandi delle battute non visibili sono
  fuori dall'ordine di tabulazione: ci si arriva dalla scala.
- **Fuoco visibile**: contorno verde di 2 px, staccato di 4 px; sui cursori un anello attorno alla maniglia (guardato sugli screenshot).
- **Aree di tocco** (misurate a 390 × 844): i 14 elementi interattivi (salto, marchio, sei tacche, tre cursori, tre pulsanti)
  misurano tutti almeno 44 px sui due lati; il più stretto è una tacca della scala, 58 × 44.
- **Fondo pagina**: la nota di concept entra negli ultimi pixel di scroll e spinge in su la chiusura invece di coprirne i pulsanti
  (provato con clic e tocco reali a 390 × 844, 844 × 390, 1440 × 900, 1366 × 640 e con reduced-motion; è anche un controllo del `check`).
- **`prefers-reduced-motion`**: il tempo di scena scorre a un quarto (`motion 0.25` nel controllo automatico), niente parallasse del
  puntatore, grana ferma, impulsi attenuati, ferite spontanee più rade, mutazione applicata senza transizione, navigazione senza
  scorrimento animato.
- **Fallback senza WebGL** (`html.no-webgl`): pagina editoriale scorrevole con il marchio in SVG e tutti i testi (21 blocchi di testo
  nel controllo automatico); l'editor è sostituito da una riga che spiega perché non è disponibile, le letture vive sono nascoste.
  Provato anche a mano a 1440 e 390 px: titolo tutto visibile, la scala porta alle sezioni, «Ricomincia» torna in cima, nessun errore.
- Nessun audio.
- Non misurato: il contrasto dei testi sopra la scena è stato controllato a occhio sugli screenshot di ogni battuta (velo scuro
  dietro il testo), non con uno strumento; nessuna prova con lettori di schermo reali.

## Prestazioni misurate

**Le misure girano su GPU software (SwiftShader, rasterizzazione su CPU) in Chromium headless, su una macchina a 4 core condivisa
con altri processi. Non sono fps di hardware reale, che non è stato misurato.** Comando: `scripts/vol3.mjs perf` (scroll dell'intera
esperienza).

| Misura | Desktop 1440 × 900 | Telefono 390 × 844 |
|---|---|---|
| Livello di qualità scelto | medio (`mid`) | basso (`low`) |
| fps medi durante lo scroll | 32,5 | 34,7 |
| Tempo di quadro p50 / p95 / p99 (ms) | 33,3 / 50,0 / 66,7 | 33,3 / 49,9 / 50,1 |
| Quadri oltre 33 ms | 22,2 % | 18,4 % |
| Risoluzione interna a fine misura | 720 × 450 (scala 0,5) | 390 × 844 (scala 1) |
| Long task durante lo scroll (numero, totale, massimo) | 60, 3 706 ms, 95 ms | 16, 965 ms, 129 ms |
| Caricamento fino all'ingresso | 1 041 ms | 910 ms |
| Long task più lungo in caricamento | 644 ms | 613 ms |
| LCP | 148 ms | 120 ms |
| CLS | 0,0017 | 0,0003 |
| INP | 56 ms | 56 ms |
| Draw call a fine misura | 10 | 8 |
| Heap JS | 14 MB | 14 MB |
| Risorse trasferite | 1 041 KB | 1 041 KB |
| Errori in console | 0 | 0 |

Come leggerle:

- Il costo è **proporzionale ai pixel**, non alla geometria: su SwiftShader ogni pixel della catena (raymarching, composizione, bloom,
  passata finale) è calcolato dalla CPU. Su desktop la risoluzione adattiva scende fino al suo minimo o quasi (0,45 – 0,5) e si ferma
  lì: con una GPU vera ci si aspetta che resti più in alto, ma non è stato misurato.
- La tabella riporta l'ultima esecuzione. Nelle quattro esecuzioni finali (tra l'una e l'altra sono cambiati solo CSS e interfaccia,
  non il rendering) il desktop ha dato 30,7 – 33,8 fps con risoluzione interna finale 0,45 oppure 0,5, il telefono 34,7 – 36,0 fps:
  la macchina è condivisa e le misure oscillano di qualche punto.
- I long task durante lo scroll sono quadri di rendering: con la GPU software ogni quadro oltre 50 ms conta come long task.
- Profilo per battuta, misurato durante l'ottimizzazione con uno script a parte e a scala interna fissa (prima degli ultimi ritocchi,
  quindi indicativo): desktop a scala 0,8 (1152 × 720) tra 54 ms (logo) e 167 ms (attraversamento della membrana); a scala 0,4 tra
  17 e 25 ms; telefono a scala 1 tra 24 e 37 ms. La battuta più pesante è l'attraversamento, quando il raymarching riempie lo schermo.
- Peso: i file di questa cartella, esclusa `_shared/`, sono 305 KB (font 50 KB, immagini di anteprima 110 KB); il resto del
  trasferito è Three.js, GSAP e Lenis da `_shared/vendor/`.

Cosa è stato tagliato per arrivarci: risoluzione interna del raymarching, `interior()` calcolato solo quando la camera è vicina alla
membrana, passi e distanza massima del tunnel, colonie alla deriva e plancton ridotti, soglia minima della risoluzione adattiva
abbassata, MSAA spento sul target HDR.

## Avvio locale e deploy

```bash
node scripts/sync-shared.mjs viscera          # rigenera sites/viscera/_shared/
npx serve sites/viscera                        # oppure: python3 -m http.server -d sites/viscera 8080
```

Serve un server HTTP qualsiasi (i moduli ES non partono da `file://`). Parametri utili: `?q=high|mid|low` forza il livello di qualità,
`?scale=0.6` fissa la risoluzione interna, `?fixed` spegne quella adattiva.

**Netlify.** La cartella è pubblicabile da sola: base `sites/viscera`, nessun comando di build, `publish = "."` (già in `netlify.toml`,
con cache lunga per `_shared/` e `fonts/`). Prima del deploy rieseguire `sync-shared`. La pagina è `noindex`.

## Verifica

Ultima esecuzione completa, dopo l'ultima modifica al codice:

```bash
node scripts/sync-shared.mjs viscera
NODE_PATH=$(npm root -g) node scripts/test-sites.mjs --only=viscera
NODE_PATH=$(npm root -g) node scripts/vol3.mjs shots --site=viscera --vp=desktop,mobile --query="scale=0.6"
NODE_PATH=$(npm root -g) node scripts/vol3.mjs check --site=viscera --actions=scripts/actions/viscera.mjs
NODE_PATH=$(npm root -g) node scripts/vol3.mjs perf --site=viscera
NODE_PATH=$(npm root -g) node scripts/vol3.mjs perf --site=viscera --mobile
```

| Comando | Esito |
|---|---|
| `sync-shared` | `synced viscera` |
| `test-sites` | 1/1 PASS: nessun errore, desktop e mobile con canvas, WebGL, GSAP e ScrollTrigger attivi, nota di concept presente |
| `shots` | 16 scatti (8 battute × desktop e mobile), «nessun errore»; ogni scatto è stato guardato |
| `check` | «tutti i controlli superati»: 27 voci su 27 |
| `perf` | tabella sopra, 0 errori |

Voci del `check`: caricamento, metadati, scroll reversibile (scarto 0,0000 sulla camera), rotella avanti e indietro, contesto WebGL
perso e ripristinato, sei scene caricate, le azioni del sito (cursori, sequenza, letture, mutazione, ripristino, ferite, richiusura,
contatto, navigazione, finale, fondo pagina, «Ricomincia»), nessun errore su desktop, telefono verticale e orizzontale (scorrimento
orizzontale 0 px), `prefers-reduced-motion`, fallback senza WebGL.

In più, a mano con Playwright: transizioni a dodici punti dello scroll, telefono orizzontale, finestre desktop basse (1366 × 640),
stadi del loader, stati di fuoco, percorso da sola tastiera, aree di tocco, fondo pagina in sei configurazioni, «Condividi» con
l'API simulata, fallback senza WebGL, le otto battute desktop al livello alto (`?q=high`: questa macchina, con 4 core, sceglie da
sola il medio; un desktop con più core e più memoria sceglie l'alto).

## Quality gate

Voti da 1 a 10 sui quindici criteri del §10 del prompt. **S** = valutazione soggettiva (fatta guardando gli screenshot, da giurato
severo); **M** = sostenuta da una misura, indicata.

| # | Criterio | Voto | Tipo | Su cosa si basa |
|---|---|---|---|---|
| 1 | Originalità creativa | 8 | S | Lo scroll come cambio di ingrandimento e l'interfaccia come mirino reggono tutta l'esperienza; il microscopio come metafora non è inedito. |
| 2 | Impatto della prima schermata | 8 | S | Buio, una cellula, il titolo che emerge. È sobria per scelta: colpisce quando la membrana risponde al puntatore, non a colpo d'occhio. |
| 3 | Qualità del rendering 3D | 8 | S | Organismo, tunnel e pelle sono convincenti; la scala molecolare è la più semplice (sfere ombreggiate). Giudizio su scatti a GPU software. |
| 4 | Qualità dei materiali | 8 | S | Membrana traslucida con spessore stimato, riflesso bagnato, iridescenza solo radente. Nessuna rifrazione vera. |
| 5 | Fluidità delle animazioni | 7 | M + S | M: su GPU software 32,5 fps medi su desktop e 34,7 su telefono, p95 di 50 ms; scroll reversibile con scarto 0,0000. S: movimenti di camera morbidi. Non verificata su GPU reale. |
| 6 | Qualità tipografica | 8 | S | Due famiglie, gerarchia netta, monospaziato per le letture. I testi piccoli chiedono uno schermo decente. |
| 7 | Coerenza narrativa | 9 | S | Un solo viaggio di scala, dentro e poi fuori; due tagli invisibili e due dissolvenze motivate; il finale usa la forma scritta nell'editor. |
| 8 | Innovazione delle interazioni | 8 | S + M | M: i controlli automatici provano che i tre geni cambiano topologia, numero di cellule ed emissione. S: la sequenza che codifica davvero i valori è il dettaglio che resta. |
| 9 | Usabilità | 8 | M + S | M: navigazione, «Ricomincia», cursori e pulsanti verificati dal `check`. S: gli inviti sono discreti; chi non li legge può non accorgersi che la scala 04 si ferisce. |
| 10 | Accessibilità | 8 | M | Un `h1`, etichette, percorso da tastiera, aree di tocco, reduced-motion e fallback misurati (sezione Accessibilità). Contrasto sopra la scena e lettori di schermo non misurati. |
| 11 | Esperienza mobile | 8 | S + M | M: nessun errore e nessuno scorrimento orizzontale in verticale e in orizzontale. S: regia verticale dedicata; guardata solo in emulazione, mai su un telefono vero. |
| 12 | Performance | 6 | M | Su GPU software: desktop 32,5 fps a 720 × 450 interni, 22 % dei quadri oltre 33 ms, 60 long task in scroll; telefono 34,7 fps a risoluzione piena. Caricamento intorno a 1 s, CLS sotto 0,002, INP 56 ms. È il limite dichiarato del progetto: misure solo su GPU software, dove regge abbassando la risoluzione interna. |
| 13 | Stabilità tecnica | 9 | M | 0 errori in console in ogni esecuzione finale, perdita e ripristino del contesto superati, tutti i controlli superati. Provato solo su Chromium. |
| 14 | Memorabilità del brand | 8 | S | Il marchio (cellula in divisione) torna nel loader, nell'intestazione e nel logo di particelle; un solo verde in tutto il sito. |
| 15 | Differenziazione dagli altri quattro | 8 | S | Confronto fatto sul codice degli altri siti mentre erano in lavorazione (famiglie tipografiche, palette, navigazione, tecnica dominante, tema): nessuna sovrapposizione. Non confrontati gli screenshot finali. |

Nessuna criticità bloccante aperta. Il punto più debole è il 12 e dipende dall'ambiente di misura quanto dal codice: va rimisurato su hardware reale.

## Limiti noti

- **Prestazioni misurate solo su GPU software.** Nessun dato su hardware reale. Su desktop la misura finisce alla risoluzione interna
  minima o poco sopra (0,45 – 0,5 della finestra): l'immagine regge perché è fatta di superfici morbide e i testi sono DOM, ma a
  quella scala i bordi dell'organismo sono visibilmente meno definiti.
- **Battuta più pesante**: l'attraversamento della membrana (p ≈ 0,19 – 0,225), dove il raymarching copre tutto lo schermo.
- **Solo Chromium headless** (Playwright). Firefox, Safari e dispositivi reali non sono stati provati. Serve WebGL 2: senza, c'è il fallback.
- **Rotazione del dispositivo.** Le chiavi `m` della camera sono scelte al caricamento (telefono o finestra ≤ 760 px in quel momento): ruotando
  il telefono si adattano logo, testi e spostamenti d'inquadratura, non la distanza della camera, fino al ricaricamento.
- **Quadri di solo mezzo.** Nei due tagli invisibili lo schermo è per qualche quadro solo citoplasma: è voluto. Lo stesso mezzo compare
  al posto di una scena il cui modulo non è ancora arrivato dalla rete.
- **Livello basso.** Con 10 cellule l'organismo è meno ricco e il logo di particelle meno denso.
- **Corridoio del reticolo molecolare** calcolato alla creazione della scena sul percorso della camera di quel momento.
- **`og:image` con percorso relativo** (`media/og.jpg`): alcuni servizi vogliono un URL assoluto, da impostare quando si conosce il dominio.
- **«Condividi»** compare solo dove esiste `navigator.share`. In questo ambiente l'API non esiste: il pulsante è stato provato
  simulandola (compare, si tocca, chiama l'API con titolo e indirizzo); il foglio di condivisione vero di un telefono non è stato visto.
- **Contrasto** dei testi sopra la scena verificato a occhio sugli screenshot, non misurato.
- **Nessun audio**, per scelta: la regia di questo sito non lo prevede.
- **Letture da strumento** e nomi delle linee di ricerca sono narrativa di un brand immaginario, non dati.
