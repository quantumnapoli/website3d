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
| Leggibilità | Niente pannelli né vetri: dietro il blocco di testo attivo la passata finale scurisce l'immagine con un'ellisse sfumata, presa dal riquadro reale del testo. Nello stesso riquadro le scene si fanno da parte: le sfere della scala 02, le colonie, le scie e il plancton della scala 05 si spengono, gli impulsi del tunnel passano in sordina. Il resto del quadro non cambia. |
| Post | Bloom per soglia: superano 1 in HDR solo nuclei, impulsi, fronti delle ferite e particelle. Vignettatura da oculare, grana fine. Nessuna aberrazione. |
| Tono dei testi | Asciutto, da quaderno di laboratorio: una frase per scala, due righe di specifica in monospaziato. |

## Storyboard

Lo scroll è una linea del tempo 0..1 (`p`). Le lunghezze delle battute sono in CSS (`--len`, in vh): 200, 220, 220, 240, 220, 200, 260, 240.

| Battuta | Scroll (p) | 3D | Camera | Testo | Transizione in uscita |
|---|---|---|---|---|---|
| **Hero** — The Future Is Alive | 0.000 – 0.111 | Una cellula che pulsa nel buio; la membrana si gonfia verso il puntatore e parte un'onda. Da sola arriva a quattro cellule in pochi secondi, lo scroll porta alle decine. | Frontale, lenta deriva laterale. La distanza segue l'ingombro dell'organismo: all'apertura occupa circa metà dell'altezza della finestra (su telefono verticale il riferimento è la larghezza, e ne occupa circa metà), soggetto in alto. | «Laboratorio digitale vivente», titolo che emerge lettera per lettera (su telefono verticale su due righe), invito a toccare la membrana. | Continua: la camera gira attorno all'organismo che finisce di crescere. |
| **01 Origine cellulare** | 0.111 – 0.233 | Organismo completo: membrane fuse, vasi tra madre e figlia, nuclei luminosi. | Orbita a sinistra, poi avvicinamento fino a toccare la membrana. | Titolo, una frase, specifiche «Divisione», «Membrana». | **Attraversamento della membrana** (p ≈ 0.19 – 0.225): a contatto il corpo diventa trasparente, dentro c'è solo il mezzo. Taglio invisibile nel citoplasma. |
| **02 Struttura molecolare** | 0.233 – 0.356 | Doppia elica con le basi appaiate e reticolo a passo costante: sfere «impostor» istanziate, un solo draw call. | Volo parallelo all'elica, che entra grande dal bordo e fugge al centro; in verticale la camera passa sotto l'asse. | Titolo, frase, specifiche «Elica», «Reticolo». | La nebbia del mezzo si richiude: secondo taglio invisibile. |
| **03 Tessuti sintetici** | 0.356 – 0.489 | Tunnel organico: un giroide in raymarching con trabecole, vene e impulsi di luce che corrono lungo le pareti. | Volo lungo il percorso del tunnel, con inclinazione in curva; lo scroll è l'avanzamento. | Titolo, frase, specifiche «Trama», «Segnale». | In fondo al tunnel c'è la pelle cellulare della scala successiva: dissolvenza breve tra due inquadrature composte per coincidere. |
| **04 Materiali autorigeneranti** | 0.489 – 0.611 | Membrana di cellule a cupola (Worley). Il puntatore la ferisce lungo il proprio percorso; ogni ferita si richiude da sola con tessuto nuovo. | Quasi ferma, vicina; poi arretra finché la membrana diventa un disco. | Titolo, frase, invito, letture vive «Ferite aperte», «Richiuse». | La camera continua ad arretrare: il disco diventa un organismo nel campo largo (dissolvenza). |
| **05 Ecosistemi biologici del futuro** | 0.611 – 0.722 | Campo largo, da leggere come acqua: l'organismo a fuoco, colonie di taglie diverse su più piani (quelle vicine alla camera grandi e sfocate, quelle lontane sciolte nel mezzo), correnti che trascinano il plancton in scie, fasci di luce dall'alto. | Lungo avvicinamento dal campo largo; l'organismo resta a destra finché il testo è leggibile. | Titolo, frase, specifica «Campo». | Continua: la camera torna sull'organismo. |
| **Editor del DNA** | 0.722 – 0.867 | L'organismo in primo piano risponde ai tre geni: topologia, numero di cellule, luce. | Lenta oscillazione; organismo a sinistra (in alto su telefono), comandi a destra (in basso). | Sequenza di basi su due filamenti, tre cursori, «Mutazione casuale», «Ripristina». | Continua: la forma scritta dal visitatore è quella che entra nel finale. |
| **Finale** — Forma definitiva | 0.867 – 1.000 | L'organismo si accende, si dilata e si dissolve; le particelle nascono sulle sue membrane, si staccano in vortice e si ricompongono nel logo, completo a metà battuta. | Frontale, arretra piano. | «Il futuro non si costruisce. Si coltiva.», tre parole di settore, «Ricomincia». | «Ricomincia» riporta a p = 0 e la coltura riparte da una cellula. |

## Tecnologie e perché

- **Three.js r170, WebGL 2, moduli ES con import map, nessun build step.** Requisito della repo: la cartella si pubblica da sola.
- **Raymarching di metaball** (`js/shaders/organism.glsl.js`). Un organismo che si divide ha bisogno di superfici che si fondono e si
  staccano: l'unione morbida di sfere (smin cubico) dà la mitosi senza mesh né morph target, e cambia topologia in continuità quando
  cambiano i parametri. È la tecnica che rende vero l'editor del DNA.
- **Modello sulla CPU, forma sulla GPU** (`js/colony.js`). L'albero delle divisioni è una funzione pura di crescita, struttura e tempo:
  produce un elenco di sfere, passato allo shader come uniform. Per questo lo scroll è reversibile e i controlli sono verificabili.
- **Risoluzione interna ridotta.** Le passate di raymarching girano al 75 / 50 / 50 % della risoluzione dello stage
  (alta / media / bassa); una passata di composizione le riporta a piena risoluzione e scrive la profondità (`gl_FragDepth`), così
  sfere e particelle rasterizzate dopo si nascondono dietro l'organismo.
- **Sagoma dell'organismo da un campo di distanza.** La passata è a risoluzione ridotta, la sagoma no. Lungo ogni raggio lo shader
  tiene il punto di massimo avvicinamento alla superficie e scrive nel canale alfa la sua distanza in pixel (0 dentro, 1, 2, 3… fuori):
  è un campo continuo, si interpola bene in bilineare, e la composizione ne ricava la copertura a piena risoluzione con una soglia
  larga un pixel di schermo. I raggi che sfiorano il bordo sono ombreggiati nel punto più vicino, così il colore del lembo arriva fin
  sotto la soglia. L'organismo ha un target a due bersagli (colore + distanza dal bordo; distanza lungo il raggio, alfa interna, luce
  dell'acqua); le altre scale ne usano uno a bersaglio singolo, perché WebGL 2 rifiuta un disegno su due bersagli da uno shader che
  ne scrive uno solo.
- **Membrana e interno** (stesso shader). Fresnel sul lembo, film sottile iridescente con fase che dipende dall'angolo e da uno
  spessore che scorre sulla superficie, riflesso bagnato. La lunghezza del raggio dentro il corpo viene dalle corde analitiche delle
  cellule: il corpo è chiaro dove è sottile e profondo dove è spesso. Nuclei, organelli, filamenti e vasi sono integrali analitici
  lungo il raggio, ognuno attenuato e sfocato dal tratto di corpo che lo separa dalla superficie: i vicini netti, i lontani tenui.
- **Risoluzione della passata dell'organismo adattiva.** Quando l'organismo riempie il quadro (editor, discesa nella membrana,
  dilatazione del finale) e la risoluzione dinamica dello stage è già scesa, la passata usa solo una parte del suo target, fino al
  70 % del lato. La sagoma non ne risente, perché non viene dalla griglia della passata.
- **Ecosistema in quadrati istanziati** (`js/ecosystem.js`, `js/shaders/particles.glsl.js`). Ogni colonia è un quadrato con un corpo
  a metaball 2D (fino a sei lobi, un nucleo per lobo) e il proprio cerchio di confusione, calcolato dalla distanza dal piano di
  fuoco, che è l'organismo. Le scie sono segmenti istanziati lungo linee di flusso curve attorno a una direzione dominante; il
  plancton deriva nella stessa direzione. La luce dell'acqua (gradiente verticale, fasci dall'alto) è uno scalare calcolato nella
  passata dell'organismo e tinto dalla composizione; la distanza vela anche l'organismo.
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
│  ├─ ecosystem.js       scala 05: colonie su più piani, correnti, plancton, intensità dell'acqua (modulo tardivo)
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
2) composizione a piena risoluzione nel target HDR: sagoma dell'organismo dal campo di distanza, fondo, acqua dell'ecosistema,
profondità; 3) sfere impostor, colonie, scie e particelle rasterizzate nello stesso target, ognuna con la camera del proprio spazio;
4) bloom per soglia e passata finale (velo dei testi, vignettatura, tone mapping, grana).

**Zona del testo.** `main.js` tiene il riquadro del blocco di testo attivo (centro e semiassi in uv, più la sua visibilità) e lo
passa alla passata finale per il velo e alle scene che devono lasciarlo libero (`uZone`, `uMask`).

**Quattro spazi, quattro camere** (`organism`, `molecular`, `tunnel`, `membrane`). La camera è funzione pura di `p` e sta tutta in
`direction.js`, caricato subito: vale anche se la scena di una battuta non è ancora arrivata.

**Passaggi tra scale.** Due tagli nascosti nel «mezzo» e due dissolvenze. Il mezzo (`interior()` in `common.glsl.js`) è ciò che si
vede immersi nel citoplasma ed è funzione della sola direzione in spazio vista: due scene con camere diverse producono la stessa
immagine quando ne sono piene, quindi il taglio non si vede. Le dissolvenze (tunnel → membrana, membrana → campo largo) uniscono due
inquadrature composte per coincidere, perché mostrano la stessa superficie.

**Caricamento.** Subito solo l'organismo (tre tappe reali: membrana, mezzo, ottica). Le altre cinque scene sono `import()` lanciati
quando la battuta si avvicina oppure, a riposo, uno alla volta dopo l'ingresso; ogni materiale è compilato prima di entrare in quadro.
Se una scena non è ancora pronta, al suo posto c'è il mezzo.

**Qualità.** I conteggi scalano col livello (alto / medio / basso): cellule 20 / 14 / 10, passi di raymarching dell'organismo
96 / 80 / 60 e del tunnel 60 × `quality.steps`, coppie di basi 170 / 130 / 100, colonie 260 × `quality.count` (minimo 70) più 16 ×
`quality.count` grandi vicino alla camera (minimo 8), correnti 12 / 9 / 6 con 9 000 × `quality.count` scie in tutto, plancton
16 000 × `quality.count`, particelle del finale 40 000 × `quality.count` (22 000 misurate sul livello medio). `quality.count` vale
1 / 0,55 / 0,28. Il livello dipende solo da core, memoria e tipo di dispositivo: **non c'è un profilo ridotto per i renderer
software**, il nome del renderer non viene mai letto. Le scene sono invisibili fuori dalla loro finestra. Nessuno stato vive solo
sulla GPU: dopo una perdita di contesto non c'è nulla da ricostruire.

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
- **Titolo dell'hero.** Su telefono verticale va a capo su due righe bilanciate («The Future» / «Is Alive.»): misurato a 390, 375,
  360 e 320 px di larghezza, tutte le parole stanno dentro lo schermo.
- **Editor del DNA.** I tre cursori e i due pulsanti stanno nella metà bassa dello schermo, i pulsanti affiancati su una riga, sopra
  gli angoli del mirino; la barra di scala è nascosta in questa battuta e la zona dei comandi è tenuta libera da colonie e scie.
  Misurato a 390 × 844, 375 × 667, 360 × 740 e 320 × 568: tutti i comandi dentro lo schermo, almeno 34 px liberi sotto l'ultimo.
  Sugli schermi verticali bassi (≤ 700 px) spariscono la didascalia e il filamento complementare e il titolo sta su una riga.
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
| fps medi durante lo scroll | 31,3 | 33,5 |
| Tempo di quadro p50 / p95 / p99 (ms) | 33,3 / 50,1 / 66,7 | 33,3 / 50,0 / 66,7 |
| Quadri oltre 33 ms | 26,2 % | 23,3 % |
| Risoluzione interna a fine misura | 648 × 405 (scala 0,45, partendo da 0,8) | 312 × 675 (scala 0,8, partendo da 1) |
| Long task durante lo scroll (numero, totale, massimo) | 38, 2 706 ms, 158 ms | 37, 2 322 ms, 186 ms |
| Caricamento fino all'ingresso | 1 349 ms | 1 184 ms |
| Long task più lungo in caricamento | 882 ms | 836 ms |
| LCP | 132 ms (vedi sotto) | 3 408 ms (vedi sotto) |
| CLS | 0,0017 | 0,0003 |
| INP | 64 ms | 40 ms |
| Draw call a fine misura | 10 | 8 |
| Heap JS | 10 MB | 10 MB |
| Risorse trasferite | 1 077 KB | 1 077 KB |
| Errori in console | 0 | 0 |

Come leggerle:

- **Nessun profilo per renderer software.** Il sito non legge il nome del renderer: il livello dipende da core, memoria e tipo di
  dispositivo. L'opzione `--hw` di `scripts/vol3.mjs` (che nasconde il nome del renderer) non cambia quindi né le immagini né le
  misure, e non esistono due casi da distinguere: i file `perf-desktop.json` e `perf-mobile.json` valgono per entrambi.
- Il costo è **proporzionale ai pixel**, non alla geometria: su SwiftShader ogni pixel della catena (raymarching, composizione, bloom,
  passata finale) è calcolato dalla CPU. Su desktop la risoluzione adattiva scende fino al suo minimo (0,45) e si ferma lì: con una
  GPU vera ci si aspetta che resti più in alto, ma non è stato misurato.
- La tabella riporta l'ultima esecuzione, dopo le correzioni all'organismo e all'ecosistema. Prima di quelle correzioni il desktop
  dava 32,5 fps (22,2 % dei quadri oltre 33 ms, scala finale 0,5) e il telefono 34,7 fps (18,4 %): il nuovo organismo e l'ecosistema
  popolato costano di più, e il costo è stato recuperato quasi tutto abbassando la passata di raymarching del livello medio dal 60
  al 50 % e rendendola adattiva. Nelle esecuzioni fatte a macchina libera il desktop ha dato 31,3 – 32,2 fps e il telefono
  32,9 – 33,5. **La macchina è condivisa**: quando la misura si è sovrapposta a quella di un altro sito il desktop è sceso a
  26,0 – 29,3 fps con fino a 203 long task; quei valori misurano la contesa, non il sito, e non sono in tabella.
- I long task durante lo scroll sono quadri di rendering: con la GPU software ogni quadro oltre 50 ms conta come long task.
- **Caricamento.** 1,2 – 1,4 s fino all'ingresso (intorno a 1 s alla prima consegna). Il materiale dell'organismo si scalda su un
  target a due bersagli come quello vero: quando si scaldava su un target semplice l'ingresso arrivava a 1,8 – 2,2 s, con quasi un
  secondo speso nel primo quadro vero (su SwiftShader, verosimilmente una seconda compilazione della routine di disegno).
- **LCP.** I due valori non misurano la stessa cosa. Su desktop Chromium registra a 132 ms gli spazi tra le parole del titolo,
  dipinti sotto il loader mentre le lettere sono ancora trasparenti: è un artefatto, non il momento in cui il titolo si vede. Su
  telefono il titolo va a capo, quel riquadro è più piccolo e l'elemento più grande diventa l'invito sotto il titolo, che Chromium
  registra a fine dissolvenza: ingresso (1,2 s) più 1 s di ritardo più 1,2 s di transizione. I testi dell'hero finiscono quindi
  di comparire circa 3,4 s dopo la navigazione su questa macchina, sopra l'obiettivo di 2,5 s del prompt; l'organismo invece è in
  quadro dall'ingresso. La coreografia del titolo non è stata accorciata per rientrare nella misura.
- Profilo per battuta, misurato con uno script a parte chiamando direttamente il rendering (livello medio, scala interna fissa 0,5,
  720 × 450, minimo su 14 quadri): hero 22 ms, origine 28, attraversamento 29, molecole 27, tessuti 29, rigenerazione 21,5,
  ecosistema 32, editor 40 – 41, dissoluzione del finale 39, logo 28 (uno o due millisecondi in più a macchina carica). Di questi
  circa 18 ms sono composizione, bloom e passata finale, uguali in ogni battuta. Telefono (livello basso, risoluzione adattiva
  attiva): tra 16 e 33 ms.
- Peso: i file di questa cartella, esclusa `_shared/`, sono 361 KB (font 49 KB, immagini di anteprima 93 KB); il resto del
  trasferito è Three.js, GSAP e Lenis da `_shared/vendor/`.

Cosa è stato tagliato per arrivarci: risoluzione interna del raymarching (anche adattiva, per l'organismo), `interior()` calcolato
solo quando la camera è vicina alla membrana, passi e distanza massima del tunnel, luce dell'acqua calcolata nella passata a
risoluzione ridotta invece che in composizione, quadrati delle colonie stretti attorno al corpo e scartati vicino alla camera,
soglia minima della risoluzione adattiva abbassata, MSAA spento sul target HDR.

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
NODE_PATH=$(npm root -g) node scripts/vol3.mjs shots --site=viscera --hw --vp=desktop,mobile      # scala interna 1
NODE_PATH=$(npm root -g) node scripts/vol3.mjs check --site=viscera --actions=scripts/actions/viscera.mjs
NODE_PATH=$(npm root -g) node scripts/vol3.mjs perf --site=viscera
NODE_PATH=$(npm root -g) node scripts/vol3.mjs perf --site=viscera --mobile
```

| Comando | Esito |
|---|---|
| `sync-shared` | `synced viscera` |
| `test-sites` | 1/1 PASS: nessun errore, desktop e mobile con canvas, WebGL, GSAP e ScrollTrigger attivi, nota di concept presente |
| `shots` | 16 scatti a scala interna 1 (8 battute × desktop e mobile), «nessun errore»; ogni scatto è stato guardato |
| `check` | «tutti i controlli superati»: 27 voci su 27 |
| `perf` | tabella sopra, 0 errori |

Voci del `check`: caricamento, metadati, scroll reversibile (scarto 0,0000 sulla camera), rotella avanti e indietro, contesto WebGL
perso e ripristinato, sei scene caricate, le azioni del sito (cursori, sequenza, letture, mutazione, ripristino, ferite, richiusura,
contatto, navigazione, finale, fondo pagina, «Ricomincia»), nessun errore su desktop, telefono verticale e orizzontale (scorrimento
orizzontale 0 px), `prefers-reduced-motion`, fallback senza WebGL.

Dopo le correzioni di regia, a mano con Playwright: apertura (p = 0) a scala 1 e bordi dell'organismo ingranditi a scala 1 e a
scala 0,5 in hero, origine ed editor (nessuna scaletta); ecosistema a p = 0,63, 0,667 e 0,705; tunnel a p = 0,422 e 0,45 (l'impulso
non attraversa più il blocco di testo); titolo dell'hero e comandi dell'editor misurati a 390 × 844, 375 × 667, 360 × 740 e 320 × 568;
telefono orizzontale (844 × 390) in hero, molecole, ecosistema ed editor; editor su telefono con crescita al massimo e struttura
agli estremi (l'organismo resta sopra i comandi).

Alla prima consegna, sempre a mano: transizioni a dodici punti dello scroll, telefono orizzontale, finestre desktop basse (1366 × 640),
stadi del loader, stati di fuoco, percorso da sola tastiera, aree di tocco, fondo pagina in sei configurazioni, «Condividi» con
l'API simulata, fallback senza WebGL, le otto battute desktop al livello alto (`?q=high`: questa macchina, con 4 core, sceglie da
sola il medio; un desktop con più core e più memoria sceglie l'alto).

## Quality gate

Voti da 1 a 10 sui quindici criteri del §10 del prompt. **S** = valutazione soggettiva (fatta guardando gli screenshot, da giurato
severo); **M** = sostenuta da una misura, indicata.

| # | Criterio | Voto | Tipo | Su cosa si basa |
|---|---|---|---|---|
| 1 | Originalità creativa | 8 | S | Lo scroll come cambio di ingrandimento e l'interfaccia come mirino reggono tutta l'esperienza; il microscopio come metafora non è inedito. |
| 2 | Impatto della prima schermata | 8 | S | Buio, una cellula che occupa metà dell'altezza, il titolo che emerge sotto. Resta sobria per scelta: il colpo vero arriva quando la membrana risponde al puntatore. |
| 3 | Qualità del rendering 3D | 8 | S | Organismo con sagoma pulita a ogni scala interna e interno leggibile in profondità; ecosistema popolato su più piani; pelle convincente. Nel tunnel i bordi tra pareti vicine e lontane restano a gradini di due pixel a scala 1; la scala molecolare è la più semplice (sfere ombreggiate). Giudizio su scatti a GPU software. |
| 4 | Qualità dei materiali | 8 | S | Membrana traslucida: Fresnel sul lembo, film sottile che cambia con l'angolo, assorbimento lungo il raggio, nuclei lontani attenuati. Nessuna rifrazione vera. |
| 5 | Fluidità delle animazioni | 7 | M + S | M: su GPU software circa 32 fps medi su desktop e 33 su telefono, p95 di 50 ms (sezione Prestazioni); scroll reversibile con scarto 0,0000. S: movimenti di camera morbidi. Non verificata su GPU reale. |
| 6 | Qualità tipografica | 8 | S | Due famiglie, gerarchia netta, monospaziato per le letture. I testi piccoli chiedono uno schermo decente. |
| 7 | Coerenza narrativa | 9 | S | Un solo viaggio di scala, dentro e poi fuori; due tagli invisibili e due dissolvenze motivate; il finale usa la forma scritta nell'editor. |
| 8 | Innovazione delle interazioni | 8 | S + M | M: i controlli automatici provano che i tre geni cambiano topologia, numero di cellule ed emissione. S: la sequenza che codifica davvero i valori è il dettaglio che resta. |
| 9 | Usabilità | 8 | M + S | M: navigazione, «Ricomincia», cursori e pulsanti verificati dal `check`. S: gli inviti sono discreti; chi non li legge può non accorgersi che la scala 04 si ferisce. |
| 10 | Accessibilità | 8 | M | Un `h1`, etichette, percorso da tastiera, aree di tocco, reduced-motion e fallback misurati (sezione Accessibilità). Contrasto sopra la scena e lettori di schermo non misurati. |
| 11 | Esperienza mobile | 8 | S + M | M: nessun errore e nessuno scorrimento orizzontale in verticale e in orizzontale; titolo e comandi dell'editor dentro lo schermo a quattro larghezze da 390 a 320 px. S: regia verticale dedicata; guardata solo in emulazione, mai su un telefono vero. |
| 12 | Performance | 6 | M | Su GPU software: desktop 31,3 fps a 648 × 405 interni, 26 % dei quadri oltre 33 ms, 38 long task in scroll; telefono 33,5 fps a 312 × 675. Caricamento 1,2 – 1,4 s, CLS sotto 0,002, INP 40 – 64 ms; LCP su telefono 3,4 s, sopra l'obiettivo. È il limite dichiarato del progetto: misure solo su GPU software, dove regge abbassando la risoluzione interna. |
| 13 | Stabilità tecnica | 9 | M | 0 errori in console in ogni esecuzione finale, perdita e ripristino del contesto superati, tutti i controlli superati. Provato solo su Chromium. |
| 14 | Memorabilità del brand | 8 | S | Il marchio (cellula in divisione) torna nel loader, nell'intestazione e nel logo di particelle; un solo verde in tutto il sito. |
| 15 | Differenziazione dagli altri quattro | 8 | S | Confronto fatto sul codice degli altri siti mentre erano in lavorazione (famiglie tipografiche, palette, navigazione, tecnica dominante, tema): nessuna sovrapposizione. Non confrontati gli screenshot finali. |

Nessuna criticità bloccante aperta. Il punto più debole è il 12 e dipende dall'ambiente di misura quanto dal codice: va rimisurato su hardware reale.

## Limiti noti

- **Prestazioni misurate solo su GPU software.** Nessun dato su hardware reale. Su desktop la misura finisce alla risoluzione interna
  minima (0,45 della finestra): l'immagine regge perché è fatta di superfici morbide e i testi sono DOM. A quella scala la sagoma
  dell'organismo resta continua (viene dal campo di distanza) ma l'interno è più morbido.
- **Battute più pesanti**: l'editor del DNA e la dissoluzione del finale, dove l'organismo riempie il quadro sopra l'ecosistema
  (circa 40 ms a quadro a 720 × 450 interni su GPU software, contro 22 – 32 delle altre).
- **Tunnel.** I bordi tra una parete vicina e una lontana sono ancora quelli della passata a metà risoluzione: a scala 1 si vedono
  gradini di due pixel. La tecnica del campo di distanza usata per l'organismo non è stata estesa al tunnel.
- **LCP.** L'invito sotto il titolo dell'hero compare con una dissolvenza dopo il loader: su telefono Chromium lo registra come LCP
  a fine dissolvenza, oltre l'obiettivo di 2,5 s su questa macchina (vedi Prestazioni). Il valore basso su desktop è un artefatto.
- **Tempo di compilazione degli shader** misurato solo su SwiftShader. Lo shader dell'organismo è lungo (cicli sulle cellule): su
  driver reali il tempo di compilazione non è noto.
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
