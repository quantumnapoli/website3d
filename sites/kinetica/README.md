# KINETICA — Motion Is Everything

Sito 05 di 5 della collezione **Five Impossible Websites (Vol. 03)**. Regole, deroghe e regia comune: [`docs/COLLECTION-VOL3.md`](../../docs/COLLECTION-VOL3.md).

| | |
|---|---|
| Slug | `kinetica` (da non confondere con `sites/kinetic/`, Vol. 02) |
| Brand | KINETICA, **brand immaginario** (concept dimostrativo di Two Buttons — Creative Tech Studio) |
| Settore | Arte cinetica, sculture contemporanee, installazioni immersive, design computazionale |
| Tema | Chiaro: avorio, grafite, un solo rosso per schermata |
| Media | Nessun video, nessuna foto, nessuna immagine generata: tutto è disegnato in tempo reale dal codice |
| Call to action | Nessuna vendita. In chiusura: "Ricomincia" e, dove esiste la Web Share API, "Condividi" |

## Prompt del progetto

Testo del committente, riportato testuale dalla sezione "WEBSITE 05 — KINETICA" di
[`docs/COLLECTION-VOL3.md`](../../docs/COLLECTION-VOL3.md) (le parti comuni ai cinque siti, dagli standard di design al
quality gate, sono nello stesso documento).

```text
WEBSITE 05 — KINETICA

Motion Is Everything

Settore

Arte cinetica, sculture contemporanee, installazioni immersive e design computazionale.

Concept

Una galleria d’arte impossibile, nella quale ogni opera è generata matematicamente e può essere trasformata dal visitatore.

Non deve sembrare un museo tradizionale.

Deve essere uno spazio architettonico che sfida le leggi della geometria.

Identità visiva

* Bianco avorio.
* Nero grafite.
* Rosso vermiglio.
* Acciaio lucidato.
* Superfici specchianti.
* Tipografia svizzera monumentale.
* Estetica architettonica minimalista.

Il contrasto tra l’essenzialità dell’ambiente e la complessità delle sculture deve essere il punto di forza del progetto.

Hero experience

La schermata iniziale mostra una gigantesca sala espositiva bianca.

Al centro è presente una scultura apparentemente impossibile, composta da centinaia di elementi geometrici metallici sospesi nello spazio.

Gli elementi iniziano a muoversi seguendo una coreografia matematica perfettamente sincronizzata.

La scultura cambia continuamente configurazione.

Da una struttura sferica diventa un anello, poi una spirale, poi una forma astratta monumentale.

Il titolo:

NOTHING STANDS STILL.

Esperienza durante lo scroll

La telecamera attraversa cinque installazioni artistiche indipendenti.

INSTALLATION 01 — INFINITY

Una struttura geometrica che sembra ripiegarsi continuamente su se stessa.

INSTALLATION 02 — GRAVITY

Centinaia di elementi sospesi reagiscono a differenti campi gravitazionali simulati.

INSTALLATION 03 — REFLECTION

Un ambiente specchiante che moltiplica e deforma le sculture.

INSTALLATION 04 — IMPOSSIBLE SPACE

Una stanza nella quale pareti, pavimenti e soffitti cambiano configurazione, creando illusioni prospettiche.

INSTALLATION 05 — THE HUMAN TRACE

Una scultura generativa che reagisce ai movimenti del visitatore.

Ogni installazione deve essere una vera esperienza tridimensionale interattiva.

Interazione distintiva

Realizza una modalità CREATE YOUR OWN SCULPTURE.

Il visitatore può modificare:

* Numero di elementi.
* Simmetria.
* Rotazione.
* Distribuzione spaziale.
* Materiale.
* Colore.
* Velocità.
* Comportamento dinamico.

Il risultato deve essere una scultura generativa originale.

Consenti all’utente di esportare un’immagine PNG della propria opera.

Finale

Tutte le installazioni convergono in un’unica sala monumentale.

Gli elementi geometrici si dispongono nello spazio formando il logo KINETICA.

La telecamera arretra lentamente, rivelando l’intera galleria.

Tecnologie dominanti

GPU instancing, procedural geometry, physics simulation, mathematical morphing, reflection techniques, render-to-texture, custom shaders e GSAP choreography.
```

## Direzione artistica e sistema visivo

**L'idea.** Un catalogo di mostra in stile svizzero appoggiato sopra una galleria che non potrebbe esistere: otto sale
collegate da passaggi ritorti, in cui il pavimento di una sala è la parete della successiva. La camera non "vola":
cammina, e il suo verticale è sempre quello della sala in cui si trova. L'ambiente è volutamente povero (intonaco avorio,
pavimento satinato, luce dal soffitto); la complessità sta tutta nelle opere, come chiede il prompt.

- **Palette**: avorio `#f4f1ea`, grafite `#1b1c1e`, vermiglio `#e63a1e`, acciaio `#b9bec4`. Un solo elemento rosso per
  schermata: di norma è la sala corrente nella pianta; nelle sale in cui il rosso è nell'opera (l'anamorfosi della 04, il
  logo della 07) la pianta passa al grafite.
- **Tipografia**: Geist 800 in maiuscolo, corpo monumentale e interlinea stretta, per i titoli (900 per i numeri di sala);
  Geist 400 per le didascalie; Geist Mono per i dati di catalogo. Griglia a dodici colonne, tutto allineato a bandiera. I font sono
  in locale (`fonts/`), nessuna CDN.
- **Interfaccia**: numeri di sala giganti, cartellini d'opera (titolo, testo, tre dati veri della scena, un invito
  all'interazione), pianta della galleria in linee sottili come navigazione. I cartellini hanno un fondo di carta: un
  corpo d'acciaio che ci passa dietro non disturba la lettura.
- **Marchio**: studio di moto, un quadrato in tre rotazioni; wordmark compatto. Lo stesso segno è l'anamorfosi della sala 04.
- **Loader**: 36 barre che vanno a posto una alla volta, ciascuna quando il caricamento reale supera la sua frazione.
- **Materiali**: l'acciaio lucidato non ha un colore proprio, è ciò che riflette. Per questo l'ambiente dei riflessi
  (costruito in codice e filtrato con PMREM, `js/env.js`) non è la sala bianca ma una sala con contrasto: sette strisce di
  luce al soffitto molto più intense del resto, lame chiare a parete, pavimento e bandiere grafite, una bandiera vermiglia.
  Ogni barra mostra così un passaggio chiaro/scuro che scorre quando ruota. Le barre hanno spigoli smussati e facce
  appena bombate (`barGeometry` in `js/sculpture.js`), rugosità bassa (da 0.06 a 0.16 secondo l'opera) e una
  micro-satinatura lungo l'asse scritta nello shader; i colpi di luce sono limitati a 2.2 prima della risoluzione
  dell'MSAA, perché un solo campione bruciato non mangi il bordo. L'intonaco è illuminato "a mano" nello shader; il pavimento ha un riflesso planare vero e un'ombra di
  contatto che scurisce anche il riflesso.
- **Quattro finiture nell'atelier**: lucido (specchio, rugosità 0.06), satinato (grigio medio, rugosità 0.38, satinatura
  marcata), laccato (dielettrico bianco lucido, metallicità 0.14), grafite (antracite opaco, rugosità 0.58).
- **Post**: nessun bloom vistoso (soglia 1.6, forza 0.16, spento nel profilo basso); curva lineare fino a 0.9 che comprime
  solo i colpi di luce, vignettatura appena percettibile verso l'avorio, grana minima.

## Storyboard

Lunghezza totale 1390 vh. Il progresso `p` va da 0 a 1; ogni battuta è una sala.

| Battuta | Scroll | 3D | Camera | Testo | Transizione in uscita |
|---|---|---|---|---|---|
| 00 Ingresso (hero) | 0 – 0.158 (220 vh) | Sala bianca 34 × 15 × 34 m. Scultura di barre d'acciaio (900 / 600 / 350 secondo il profilo) che passa da sfera ad anello, spirale, forma monumentale; le barre si scostano dal puntatore | Campo lungo, orbita verso destra, uscita dal varco di fondo | `NOTHING STANDS STILL.` + invito; poi cartellino "Sala 00 — Quattro stati" | Passaggio ritorto di 90°: camera e architettura ruotano insieme |
| 01 Infinity | 0.158 – 0.266 (150 vh) | Nastro di lamelle (720 / 480 / 280) lungo un nodo torico (2, 3), con mezzo giro in più a ogni rivoluzione; lo scroll ripiega il nodo, il puntatore (o il trascinamento) decide verso e torsione | Ingresso frontale, quarto d'orbita | Cartellino "Installation 01 — Infinity" | La camera scende nel foro del pavimento |
| 02 Gravity | 0.266 – 0.381 (160 vh) | Corpi sospesi (420 / 300 / 170), tre attrattori in orbita più il puntatore; fisica a passo fisso sulla CPU; il campo si inverte | Tre quarti d'orbita attorno alla nuvola | Cartellino "Installation 02 — Gravity" con pulsante "Inverti il campo" | Varco di destra |
| 03 Reflection | 0.381 – 0.489 (150 vh) | Due specchi piani affacciati (5 / 4 / 3 riflessioni per lato, disegnate davvero) e uno specchio convesso; scultura di 260 / 200 / 120 barre; gli specchi si ammaccano sotto il puntatore | Sguardo radente negli specchi, poi lo specchio convesso | Cartellino "Installation 03 — Reflection" | Passaggio ritorto di 90° |
| 04 Impossible Space | 0.489 – 0.619 (180 vh) | Nove cornici di pannelli a due facce (54) che ruotano con lo scroll; anamorfosi di 36 frammenti vermigli che compongono il marchio da un solo punto | Vista di lato (frammenti sparsi), sosta nel punto esatto, poi il verticale ruota | Cartellino "Installation 04"; "Punto di vista esatto…"; "Adesso il pavimento è una parete…" | Varco laterale, col verticale della sala successiva |
| 05 The Human Trace | 0.619 – 0.727 (150 vh) | Il gesto diventa una curva; lungo la curva si dispone un nastro di barre d'acciaio a file sfalsate (1440 / 936 / 432 in tutto: 6 bracci × 6 / 6 / 4 file × 40 / 26 / 18 barre), largo, spesso e lungo in proporzione alla velocità del gesto; senza gesto la sala ne disegna una | Frontale, ferma mentre si disegna | Cartellino "Installation 05 — The Human Trace" | Varco di destra |
| 06 Atelier | 0.727 – 0.856 (180 vh) | La scultura dell'ingresso con i parametri in mano al visitatore; esportazione PNG | Ferma davanti all'opera, leggera parallasse | Pannello `CREATE YOUR OWN SCULPTURE` | Discesa nel foro del pavimento |
| 07 Navata (finale) | 0.856 – 1 (200 vh) | Sala 50 × 21 × 36 m. Dal foro nel soffitto scendono le lamelle (fino a 1100 / 760 / 440): arrivano d'acciaio, si fermano rosse e scrivono KINETICA. Poi lo spaccato: tutte le sale tornano visibili | Discesa dal soffitto, logo frontale, lungo arretramento fino a vedere l'intera galleria | Cartellino "Sala 07 — Navata"; `MOTION IS EVERYTHING.` + chiusura | Fine. "Ricomincia" riporta all'ingresso |

## Tecnologie e perché

| Tecnica (dal prompt) | Dove | Perché |
|---|---|---|
| GPU instancing | Tutte le opere sono `InstancedMesh`; a fine corsa le quattro misure di `perf` contano da 19 a 30 draw call (dipende da quali sale sono ancora in memoria in quell'istante) | Centinaia di elementi per sala senza costo sulla CPU |
| Mathematical morphing | `js/sculpture.js`: posizione e orientamento di ogni barra sono funzioni del suo numero d'ordine (`gl_InstanceID`), calcolate nel vertex shader; otto "formazioni" si fondono a due a due con uno sfasamento per istanza | Passare da sfera ad anello a spirale non richiede dati per istanza né aggiornamenti di buffer |
| Procedural geometry | Sale, varchi, passaggi ritorti, spigoli dello spaccato (`js/arch.js`); nodo torico, anamorfosi, logo campionato dal font | Nessun modello da scaricare; la galleria è una tabella di dati (`js/config.js`) |
| Physics simulation | `js/rooms/gravity.js`: gravità ammorbidita, smorzamento, contenimento elastico, integrazione a 1/60 s con accumulatore | Con qualche centinaio di corpi la CPU basta, e il risultato non dipende dal frame rate |
| Reflection techniques | Ambiente PMREM costruito in codice (`js/env.js`); riflesso planare del pavimento con camera specchiata; sala degli specchi con le copie della sala disegnate davvero; specchio convesso con ripresa grandangolare | Acciaio e superfici specchianti sono l'identità del brand: devono riflettere la scena vera |
| Render-to-texture | Ombra di contatto (ripresa dall'alto), riflesso del pavimento, target degli specchi, ripresa dello specchio convesso, esportazione PNG | Vedi sopra; i target sono ridotti secondo il profilo |
| Custom shaders | Intonaco e pavimento analitici, materiale coreografico e acciaio delle barre (`onBeforeCompile` su `MeshStandardMaterial`: micro-satinatura, spessore minimo a schermo, limite ai colpi di luce), specchi, passata finale | Controllo completo sui bianchi e coerenza della luce in sale ruotate di 90° |
| GSAP choreography | Timeline dei quattro stati nell'ingresso; inversione del campo; fusione delle forme e del colore in CREATE; ScrollTrigger e Lenis guidano la timeline 0..1 del nucleo | Sequenze con tempi precisi, reversibili con lo scroll |

Stack: Three.js r170 (WebGL 2), GSAP + ScrollTrigger, Lenis, moduli ES con import map, nessun build step. Il nucleo
`shared/engine/vol3/` fornisce stage con risoluzione dinamica e ripristino del contesto, catena HDR, timeline e avvio a tappe.

## Architettura

```
index.html          contenuti, pannello CREATE, pianta, fallback leggibile
style.css           sistema visivo, cartellini, varianti verticale / orizzontale basso / senza WebGL
main.js             montaggio: ambiente, galleria, regia, passata finale, API di prova (window.__exp.debug)
js/config.js        palette, otto sale, sette varchi con torsione, calcolo delle matrici
js/arch.js          gusci delle sale, passaggi ritorti, spigoli, materiali di intonaco e pavimento
js/env.js           ambiente dei riflessi (PMREM), orientato secondo il verticale della sala
js/gallery.js       visibilità, ciclo di vita dei moduli, ombra di contatto e riflesso planare
js/rig.js           camera: chiavi in coordinate di sala, spline di Hermite, verticale interpolato, decentramento del quadro
js/keys.js          chiavi della camera, con variante per il formato verticale
js/sculpture.js     scultura su GPU: formazioni, simmetria, torsione, quattro comportamenti, finiture;
                    barra smussata (barGeometry) e acciaio comune a tutte le opere (steelMaterial, steelFragment)
js/ui.js            loader, pianta, cartellini, cursore, chiusura, segnale "Ancora N parametri" del pannello CREATE
js/rooms/*.js       hall, infinity, gravity, reflection, impossible, trace
js/create.js        sala 06: generatore ed esportazione PNG (caricato con import() quando ci si avvicina)
js/finale.js        sala 07: logo di lamelle (caricato con import())
```

- **Sale**: ogni sala è una scatola in coordinate locali; i varchi le concatenano (`M_B = M_A · D_A · T · Rz(torsione) · Ry(π) · D_B⁻¹`).
  Tre passaggi sono ritorti di 90°, due attraversano un pavimento.
- **Ciclo di vita**: si disegnano la sala corrente e le due adiacenti. L'installazione di una sala è un modulo creato quando
  la sala si avvicina (programmi compilati a sala ancora nascosta) e liberato quando dista più di due sale. Nello spaccato
  finale tornano visibili tutti i gusci.
- **Profili**: alto / medio / basso (dal nucleo). Cambiano numero di elementi, livelli degli specchi, risoluzione dei target,
  MSAA e bloom. `?q=high` forza il profilo alto. MSAA sul target HDR: 4 campioni nell'alto e nel medio, 2 nel basso.
  Specchi di Reflection: target a risoluzione piena con 4 campioni nell'alto e nel medio (scala 0.6 senza campioni nel
  basso), ripresa dello specchio convesso a 1024 px (448 nel basso); il target multicampione si usa solo dove il browser
  non applica l'MSAA implicito (`WEBGL_multisampled_render_to_texture`), perché lì più passate sullo stesso target non
  si sommano.
- **Profilo ridotto per renderer software**: se `WEBGL_debug_renderer_info` nomina SwiftShader, llvmpipe, softpipe o
  un "Basic Render Driver" (`softwareRenderer` in `main.js`), l'MSAA scende a 2 campioni e gli specchi tornano a metà
  risoluzione senza campioni (scala 0.6 / 0.5 / 0.45, specchio convesso 512 / 512 / 320 px). Il resto della scena non
  cambia. Con `--hw` gli strumenti di verifica nascondono il nome del renderer e il sito usa il profilo pieno;
  `window.__exp.debug.software` e `.msaa` dicono quale profilo è attivo.
- **Puntatore su schermi a tocco**: un evento di tipo mouse isolato (in emulazione ne arriva a volte uno all'avvio, fermo
  nell'angolo 0, 0) non sposta la camera; lì il mouse conta solo dopo due posizioni diverse (`trusted` in `main.js`).
- **Shader**: nessuna luce di scena. L'intonaco calcola un chiarore dall'alto e l'occlusione agli spigoli nel riferimento
  della sala; l'acciaio è un materiale standard illuminato dal solo ambiente; la passata finale è l'unica che converte in sRGB.

## Interazione distintiva: CREATE YOUR OWN SCULPTURE

Sala 06. Il pannello è HTML vero (`range`, `radio`, pulsanti con etichetta) e comanda gli uniform della scultura.

| Parametro | Controllo |
|---|---|
| Numero di elementi | 24 – 1200 / 800 / 480 secondo il profilo |
| Simmetria | 1 – 12 |
| Rotazione | −180° – 180° |
| Distribuzione spaziale | Sfera, Anello, Elica, Fillotassi, Nastro, Rumore |
| Materiale | Acciaio lucido, Acciaio satinato, Laccato, Grafite |
| Colore | Acciaio, Grafite, Vermiglio, Avorio |
| Velocità | 0 – 2× |
| Comportamento dinamico | Respiro, Onda, Orbita, Sciame |

- **Pannello su desktop**: una riga per parametro (etichetta, cursore, valore) e i gruppi di scelte su una riga sola, a
  pulsanti uniti. Gli otto parametri stanno tutti nel pannello senza scorrere da 820 px di altezza in su (misurato a
  1440 × 820, 1440 × 900 e 1920 × 1080: altezza del contenuto uguale a quella dell'area; a 1440 × 800 mancano 7 px, tolti
  alla spaziatura). Sotto, l'elenco scorre e in fondo compare una barra "Ancora N parametri" con una sfumatura sopra:
  dice quanti ne restano, un clic scorre l'elenco, e sparisce quando si arriva in fondo (a 1280 × 720: "Ancora 2
  parametri"). Solo mentre l'elenco sborda, la rotella sopra il pannello scorre l'elenco invece della pagina.
- **Numero dell'opera**: sei cifre esadecimali ricavate da tutti i parametri (FNV-1a). Stessi parametri, stesso numero.
- **Casuale**: sorteggia una combinazione diversa da quella corrente.
- **Esporta PNG**: la sala viene ridisegnata senza interfaccia a 1600 × 1740 px e composta con la didascalia da catalogo
  (marchio, numero, parametri) in un file di **1600 × 2000 px**, scaricato come `kinetica-<numero>.png`.
- Verificato da `scripts/actions/kinetica.mjs`: i controlli cambiano davvero gli uniform, il file scaricato ha firma PNG,
  dimensioni giuste e contenuto (scena e didascalia).

Le altre sale rispondono al visitatore: le barre dell'ingresso si scostano, Infinity cambia verso e torsione, in Gravity il
puntatore è un attrattore e un clic inverte il campo, gli specchi si ammaccano, The Human Trace disegna il gesto.

## Mobile

- Regia dedicata per il formato verticale (chiavi `m` in `js/keys.js`, decentramento verticale del quadro) e per
  l'orizzontale basso (telefono ruotato): ruotare il dispositivo cambia inquadratura senza ricaricare.
- La pianta diventa un pulsante da 44 px che apre un foglio a tutto schermo con mappa ed elenco delle sale.
- CREATE diventa un foglio in basso con un parametro alla volta (schede), bersagli da 44 px.
- `touch-action: pan-y`: lo scroll verticale resta alla pagina, il trascinamento orizzontale va alla scena (sale 01, 03, 05);
  in Gravity un tocco inverte il campo.
- Profilo basso: meno elementi (350 / 280 / 170 / 120 / 432), tre livelli di specchio, target ridotti, niente bloom.
- Verificato in emulazione a 390 × 844 e 844 × 390: nessuno scroll orizzontale, nessun errore. Non provato su dispositivi reali.

## Accessibilità

- Struttura: un solo `h1`, un `h2` per sala, `lang="it"` con i titoli inglesi marcati `lang="en"`, link "Vai al contenuto".
- Tastiera: pianta, pulsanti e tutto il pannello CREATE sono controlli nativi con fuoco visibile; `Esc` chiude la pianta su mobile.
  Verificato dalle azioni: la simmetria si regola con le frecce.
- Annunci: la sala corrente e l'esito dell'esportazione sono regioni `aria-live`; il canvas e i numeri decorativi sono `aria-hidden`.
- Contrasto: testo grafite su avorio (circa 15:1), testo secondario `#54565b` (circa 6.5:1). Il vermiglio su avorio arriva
  a circa 3.7:1, quindi è usato solo per elementi grafici, mai per testo.
- `prefers-reduced-motion`: i moti autonomi rallentano a un quarto, la parallasse del puntatore si riduce, la sequenza
  automatica dell'ingresso non parte, le fusioni di CREATE diventano immediate, le animazioni CSS si fermano. Lo scroll resta il solo motore del racconto.
- Senza WebGL 2 la pagina resta un catalogo leggibile e scorrevole (33 blocchi di testo): niente pianta, niente pulsanti che
  non potrebbero funzionare, e CREATE dichiara di non essere disponibile.
- Non verificato con uno screen reader reale.

## Prestazioni misurate

Misure di `scripts/vol3.mjs perf` (scroll reale con la rotella). **La macchina di prova non ha una GPU: il rendering è
software (SwiftShader) su 4 core condivisi con altri processi.** I tempi di frame qui sotto misurano quindi la CPU che
emula la GPU, non un dispositivo reale; contano come confronto tra versioni e come prova che la risoluzione dinamica
interviene. Le prestazioni su GPU reali non sono state misurate.

Due colonne per formato: **ridotto** è ciò che il sito fa da solo su questa macchina (riconosce SwiftShader: MSAA a 2
campioni, specchi a metà risoluzione); **pieno** è la stessa misura con `--hw`, che nasconde il nome del renderer, quindi
con l'MSAA a 4 campioni e gli specchi a risoluzione piena che un visitatore con una GPU vera riceve. Sul telefono i due
profili differiscono solo per i target degli specchi (l'MSAA è 2 in entrambi): lo scarto tra le due colonne mobile è
dentro la variabilità della macchina.

| Misura | Desktop 1440 × 900, ridotto | Desktop, pieno (`--hw`) | Mobile 390 × 844, ridotto | Mobile, pieno (`--hw`) |
|---|---|---|---|---|
| Profilo scelto | medio | medio | basso | basso |
| MSAA / specchi | 2 / scala 0.5 | 4 / scala 1, 4 campioni | 2 / scala 0.45 | 2 / scala 0.6 |
| fps medi | 17.5 | 15.7 | 31.1 | 33.1 |
| Tempo di frame p50 / p95 / p99 | 50 / 83.4 / 116.8 ms | 50.1 / 149.9 / 166.7 ms | 33.3 / 50 / 66.7 ms | 33.3 / 49.9 / 83.3 ms |
| Frame oltre 33 ms | 89.1 % | 89.9 % | 24 % | 18.3 % |
| Long task durante lo scroll | 592 (max 338 ms) | 637 (max 280 ms) | 18 (max 223 ms) | 16 (max 349 ms) |
| Risoluzione a fine corsa | scala 0.55 (792 × 495) | scala 0.55 (792 × 495) | scala 0.95 (370 × 801) | scala 0.95 (370 × 801) |
| Draw call / triangoli | 24 / 35 238 | 30 / 30 458 | 29 / 26 149 | 19 / 20 633 |
| Programmi / geometrie / texture | 23 / 81 / 14 | 25 / 84 / 14 | 22 / 84 / 9 | 20 / 83 / 9 |
| Heap JS | 10 MB | 10 MB | 14 MB | 14 MB |
| Caricamento | 1671 ms | 1270 ms | 1355 ms | 1125 ms |
| LCP | 140 ms | 48 ms | 116 ms | 72 ms |
| CLS | 0 | 0 | 0 | 0 |
| INP (un click) | 104 ms | 112 ms | 48 ms | 56 ms |
| Risorse trasferite | 1097 KB | 1097 KB | 1097 KB | 1097 KB |
| Errori in console | 0 | 0 | 0 | 0 |

Rispetto alla prima consegna (acciaio piatto, MSAA a 2 campioni nel medio, barre a parallelepipedo): desktop da 18.5 a
17.5 fps nel profilo ridotto e 15.7 nel pieno; mobile da 33.7 a 31–33 fps, con il p95 salito da 33.4 a 50 ms. Il costo
viene dalle barre smussate (20 triangoli invece di 12), dalla satinatura nel fragment shader, dal nastro di The Human
Trace (da 220 a 432 barre nel profilo basso) e, nel profilo pieno, dai campioni in più. Draw call e triangoli sono letti
a fine corsa e cambiano da una misura all'altra secondo le sale ancora in memoria in quell'istante.

Sorgenti del sito (HTML, CSS, JS, esclusi motore e librerie): circa 209 KB non compressi.

## Avvio in locale e pubblicazione

```bash
node scripts/sync-shared.mjs kinetica          # rigenera sites/kinetica/_shared/ (mai a mano)
npx serve sites/kinetica                       # oppure un qualsiasi server statico sulla cartella

NODE_PATH=$(npm root -g) node scripts/test-sites.mjs --only=kinetica
NODE_PATH=$(npm root -g) node scripts/vol3.mjs shots --site=kinetica --vp=desktop,mobile [--hw]
NODE_PATH=$(npm root -g) node scripts/vol3.mjs check --site=kinetica --actions=scripts/actions/kinetica.mjs
NODE_PATH=$(npm root -g) node scripts/vol3.mjs perf  --site=kinetica [--mobile] [--hw]
```

Su una macchina senza GPU `--hw` serve a vedere e misurare il profilo pieno (vedi "Profilo ridotto per renderer software").

Netlify: la cartella `sites/kinetica/` è pubblicabile da sola. `netlify.toml` imposta `publish = "."`, nessun comando di
build, cache lunga per `/_shared/*` e `/fonts/*`. Parametri utili: `?q=high|mid|low` forza il profilo, `?scale=0.6` riduce
la risoluzione di partenza.

## Quality gate

I quindici criteri del §10 del prompt. **Misurato** = risultato di un comando o di un controllo automatico; **soggettivo**
= giudizio di chi ha sviluppato il sito, guardando gli screenshot di ogni battuta su desktop, mobile e orizzontale.

| Criterio | Voto | Tipo | Motivo |
|---|---|---|---|
| Originalità creativa | 8 | soggettivo | Galleria con verticali che cambiano, anamorfosi che è anche il marchio, logo di lamelle campionato dal font |
| Impatto della prima schermata | 8 | soggettivo | Titolo monumentale e scultura in moto già al primo fotogramma; un solo rosso |
| Qualità del rendering 3D | 7 | soggettivo | Bianchi puliti, bordi puliti con MSAA a 4 campioni, immagine negli specchi nitida nel profilo pieno, ombra di contatto leggibile; valutato solo con rendering software, a scala 1 negli scatti |
| Qualità dei materiali | 7 | soggettivo | Acciaio con passaggi chiaro/scuro e un accenno di vermiglio, spigoli smussati, quattro finiture distinguibili a colpo d'occhio; un solo ambiente di riflesso per tutte le sale. Il 7 della prima consegna era generoso: l'acciaio era piatto |
| Fluidità delle animazioni | 6 | misurato | 17.5 fps desktop (15.7 nel profilo pieno) e 31–33 fps mobile su GPU software; camera reversibile con scarto 0.0000; non misurata su GPU reali |
| Qualità tipografica | 8 | soggettivo | Geist in due pesi e Mono per i dati, griglia a bandiera, cartellini leggibili sopra la scena |
| Coerenza narrativa | 8 | soggettivo | Un percorso unico sala per sala, dall'ingresso allo spaccato che rivela la galleria attraversata |
| Innovazione delle interazioni | 8 | misurato / soggettivo | Ogni sala risponde; CREATE con otto parametri veri ed esportazione verificata (11 controlli di azione su CREATE e GRAVITY superati) |
| Usabilità | 8 | misurato / soggettivo | Pianta sempre disponibile, inviti all'interazione in ogni cartellino; gli otto parametri di CREATE visibili insieme da 820 px di altezza, sotto un segnale dice quanti ne restano |
| Accessibilità | 7 | misurato / soggettivo | Controlli nativi, tastiera, aria-live, reduced-motion e fallback verificati; nessuna prova con screen reader |
| Esperienza mobile | 7 | misurato / soggettivo | Regia e interfaccia dedicate, overflow 0 px in verticale e orizzontale; solo emulazione |
| Performance | 6 | misurato | Vedi tabella: CLS 0, LCP tra 48 e 140 ms, 1097 KB; frame lenti sulla macchina di prova senza GPU, profilo ridotto per i renderer software |
| Stabilità tecnica | 8 | misurato | `test-sites` PASS, `check` 22 controlli superati, 0 errori in console, contesto WebGL perso e ripristinato (anche nel profilo pieno, con i target multicampione degli specchi: dopo il ripristino guardate Reflection, The Human Trace, Navata e Infinity) |
| Memorabilità del brand | 8 | soggettivo | Marchio, anamorfosi, logo finale e PNG esportato usano lo stesso segno |
| Differenziazione dagli altri quattro | 8 | soggettivo | Unico tema chiaro della collezione; architettura e istanze al posto di volumi e particelle. Giudizio dato sulla regia scritta degli altri siti, non sul loro risultato finale |

## Limiti noti

- **Prestazioni su GPU reali non misurate.** Sulla macchina di prova (rendering software) il desktop resta tra 15 e 18 fps
  anche con la risoluzione scesa a 0.55.
- **Profilo ridotto sui renderer software**: lì l'immagine negli specchi di Reflection è a metà risoluzione e senza
  antialias, quindi più grossolana già al secondo rimbalzo; i bordi hanno 2 campioni invece di 4. Il profilo pieno è
  stato guardato e misurato solo con `--hw`, cioè sulla stessa GPU software a cui si nasconde il nome.
- **Riflesso a terra della sfera nell'hero (desktop, primo fotogramma)**: la scultura è sospesa a 6.9 m e la camera
  guarda leggermente in alto, quindi l'immagine speculare della sfera cade sotto il bordo inferiore del quadro (il suo
  punto più alto è a circa 16° sotto l'orizzonte, il quadro finisce a circa 13°). Per mostrarla bisognerebbe cambiare
  l'inquadratura dell'hero. Nel quadro ci sono l'ombra di contatto (nello scatto a scala 1 una fascia con valori circa
  il 18 % più bassi del pavimento attorno, in parte dietro il testo d'invito) e il riflesso del varco; in verticale su
  telefono, dove il quadro scende di più, la sfera riflessa si vede già al primo fotogramma, dietro il titolo.
- **Nessuna prova su dispositivi reali** né con screen reader: desktop, mobile e orizzontale sono emulazioni in Chromium.
- **Compositore di Chromium**: in emulazione, un livello fisso del tutto opaco sopra il canvas WebGL fa scartare una fascia
  del canvas specchiata in verticale. Per questo i fondi dei cartellini usano `--paper` (opacità 0.985). Non verificato su
  altri browser.
- **Dopo una perdita del contesto WebGL** la scena riparte, ma la console riporta avvisi `delete: object does not belong to
  this context` quando si liberano risorse create prima della perdita. Sono solo avvisi.
- Il driver software emette avvisi `GPU stall due to ReadPixels`: compaiono anche su altri siti della repo, non dipendono
  da questo codice.
- **CREATE sotto gli 820 px di altezza** (desktop): gli otto parametri non stanno insieme, l'elenco scorre e la barra
  "Ancora N parametri" lo segnala. Quando si arriva in fondo la barra sparisce e l'elenco guadagna la sua altezza.
- **Tablet in verticale** (provato a 768 × 1024): nell'ultimo fotogramma il cartellino di chiusura copre la parte bassa
  delle due sale inferiori del modello della galleria. Su telefono e su desktop il modello è intero.
- "Condividi" compare solo dove esiste la Web Share API.
- Il numero di lamelle del logo dipende dal campionamento del font: 1100 / 760 / 440 è il tetto, non il numero esatto.
