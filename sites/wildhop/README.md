# WILD HOP — The Core Four

Esperienza 3D guidata dallo scroll per un birrificio artigianale immaginario: quattro lattine della stessa
collezione su sfondo piatto che cambia colore. Non è un sito completo: è una sola sequenza continua.

> Valgono `docs/PROMPT-BASE.md` e `docs/BRIEF.md`, ma **i prompt di progetto prevalgono** dove chiedono altro
> (vedi "Deroghe alle regole della repo"). Il secondo prompt corregge il primo: dove i due sono in conflitto vale il secondo.

## Avvio

```bash
cd sites/wildhop
npm install
npm run dev        # sviluppo, http://localhost:3000
npm run build      # export statico in out/ (pubblicabile da sola su Netlify: vedi netlify.toml)
```

Strumenti di regia (non fanno parte dell'esperienza):

- tasto `R`, oppure `?rec=14` nell'URL: scorre la pagina da cima a fondo nei secondi indicati, per registrare la demo;
- `?capture=1` + `window.__wildhop.seek(0..1)`: porta la timeline a un punto esatto (screenshot, render).

## Prompt del progetto — seconda versione (in vigore)

Ricevuto dopo aver visto la prima versione pubblicata. Riportato testuale:

```text
Troppe esplosioni. Fammi qualcosa di più pulito.

Immagina che ci siano vari tipi di lattine. Falli su sfondo flat, che cambiano colore. Inventati qualcosa che faccia dire wow quando scrolli. Senza esplosioni, perché non si capisce bene. A quel punto il video non lo farei più con Higgsfield. Ma fallo tutto in 3D, super pulito, con ombre, vedi tu, con 3GIS: inventati 4 lattine diverse di una stessa collezione.
```

Lettura del prompt: "3GIS" è stato inteso come **Three.js** (dettatura). Dalla prima versione restano stack, marchio,
testi del brand, interfaccia minimale e lattina procedurale; goccia, vortice, ingredienti, esplosione, onda e particelle
sono stati tolti (restano nella cronologia git, commit `87b61fb`).

## Prompt del progetto — prima versione (superata)

```text
WILD HOP — BREAK THE ORDINARY
ULTRA-IMMERSIVE 3D BEER EXPERIENCE
Agisci come un Creative Director, Senior Three.js Developer, Technical Artist e Motion Designer specializzato in esperienze web sperimentali di livello Awwwards.
Devi realizzare una demo web 3D straordinaria per un birrificio artigianale immaginario chiamato WILD HOP.
Non creare un sito completo.
Realizza esclusivamente una hero experience cinematografica interattiva, progettata per essere mostrata in un video dimostrativo di massimo 12 secondi.
L’obiettivo è mostrare quanto possa essere spettacolare un sito web realizzato interamente con elementi tridimensionali.
1. REGOLE ASSOLUTE
L’intera esperienza deve essere realizzata utilizzando esclusivamente:

* Three.js / React Three Fiber.
* Geometrie 3D procedurali.
* Shader GLSL.
* Sistemi particellari.
* Materiali PBR.
* Illuminazione dinamica.
* GSAP e ScrollTrigger.
* Testi HTML sovrapposti alla scena.

NON utilizzare immagini, fotografie, video, GIF, texture fotografiche, rendering prerenderizzati, Higgsfield o Midjourney.
Non utilizzare modelli 3D esterni.
Tutti gli elementi devono essere generati tramite codice.
La demo deve essere realmente tridimensionale, non una simulazione realizzata con CSS.
2. DIREZIONE ARTISTICA
Brand: WILD HOP
Claim: BREAK THE ORDINARY.
Prodotto: birra artigianale premium in lattina.
Palette:

* Nero carbone `#101010`
* Giallo elettrico `#FFD600`
* Arancione intenso `#FF6A00`
* Oro birra `#E8A317`
* Bianco ghiaccio `#F5F5F0`

Stile visivo:
High-end CGI advertising × Experimental WebGL × Bold Typography × Liquid Motion.
L’esperienza deve sembrare una pubblicità internazionale di birra trasformata in un sito interattivo.
Non voglio un’estetica cartoon.
La lattina deve avere proporzioni realistiche, corpo metallico, riflessi credibili, bordo superiore, linguetta e base concava.
La grafica della lattina deve essere realizzata proceduralmente, utilizzando geometrie, colori e lettering integrati nella superficie.
3. STRUTTURA DELLA DEMO
La durata di 12 secondi si riferisce alla registrazione dell’esperienza, non a un video da riprodurre.
L’utente deve poter attraversare tutta la sequenza con uno scroll continuo.
Implementa una timeline GSAP controllata da ScrollTrigger, con scrub fluido e reversibile.
L’intera demo deve essere composta da 6 momenti consecutivi, senza tagli di scena.
SCENA 01 — THE SPARK
0–2 secondi della registrazione
Schermo nero.
Una singola goccia dorata fluttua al centro.
Intorno alla goccia compaiono centinaia di minuscole particelle luminose.
La camera si avvicina rapidamente.
La goccia inizia a ruotare e si trasforma in un vortice di birra dorata.
Le particelle vengono trascinate dal vortice.
Testo gigantesco:
NOT JUST BEER.
La tipografia attraversa lo schermo con un movimento tridimensionale.
SCENA 02 — THE INGREDIENTS
2–4 secondi
Dal vortice emergono ingredienti tridimensionali.
Luppoli verdi, chicchi di malto e gocce di birra fluttuano nello spazio.
Gli ingredienti orbitano intorno alla camera.
La camera attraversa il sistema di particelle.
Alcuni elementi passano molto vicino all’obiettivo creando una forte sensazione di profondità.
Gli ingredienti convergono progressivamente verso il centro.
Testo:
CRAFTED TO EXPLODE.
SCENA 03 — THE CAN IS BORN
4–6 secondi
Gli ingredienti si trasformano in migliaia di particelle metalliche.
Le particelle si dispongono nello spazio formando la sagoma di una lattina.
La lattina si costruisce progressivamente:

1. Si forma la base.
2. Emerge il cilindro metallico.
3. Si chiude la parte superiore.
4. Compare la linguetta.
5. Il rivestimento assume i colori del brand.
6. Il logo WILD HOP si materializza sulla superficie.

La camera ruota intorno alla lattina durante l’assemblaggio.
La lattina deve essere estremamente dettagliata.
SCENA 04 — THE IMPACT
6–8 secondi
Questo è il momento WOW principale.
La lattina è sospesa al centro dello schermo.
La camera si avvicina.
La lattina ruota rapidamente.
Un impulso energetico attraversa la superficie.
Improvvisamente il corpo della lattina si separa in centinaia di frammenti geometrici.
Dall’interno emerge un’enorme onda tridimensionale di birra dorata.
L’onda si espande verso la camera.
Migliaia di gocce e particelle attraversano lo spazio.
La camera entra nell’onda liquida.
L’effetto deve essere spettacolare, ma geometricamente coerente.
Non utilizzare una semplice esplosione casuale di sfere.
Realizza un’onda con una superficie deformabile tramite shader, accompagnata da gocce tridimensionali e particelle.
SCENA 05 — REBIRTH
8–10 secondi
La camera emerge dall’onda.
I frammenti metallici iniziano a tornare verso il centro.
Le gocce vengono attirate da un campo magnetico invisibile.
La lattina si ricompone.
La superficie torna perfetta.
Una sottile condensa procedurale appare sul metallo.
La camera compie un movimento orbitale e si posiziona davanti al prodotto.
Dietro la lattina si forma un anello di particelle dorate.
Il prodotto deve apparire monumentale.
SCENA 06 — FINAL HERO
10–12 secondi
La lattina occupa il centro della composizione.
La camera arretra leggermente.
Le particelle si stabilizzano.
Un fascio di luce attraversa il metallo.
La lattina compie una lenta rotazione finale.
Compare la headline:
WILD HOP
BREAK THE ORDINARY.
Sotto:
CRAFTED FOR THE BOLD.
Call to action:
DISCOVER THE BREW →
Il finale deve sembrare il key visual di una campagna pubblicitaria premium.
La lattina deve rimanere perfettamente visibile e riconoscibile.
4. SCROLL INTERATTIVO
La demo deve essere controllata interamente dallo scroll.
Utilizza una singola timeline normalizzata da 0 a 1.
Ogni scena occupa un intervallo della timeline.
L’utente deve poter:

* Scorrere in avanti e far avanzare le trasformazioni.
* Scorrere all’indietro e invertire le trasformazioni.
* Fermarsi in qualsiasi punto.
* Controllare il ritmo della sequenza.

Non utilizzare animazioni autonome per le trasformazioni principali.
Non utilizzare timer per avanzare tra le scene.
Non creare sei componenti indipendenti che vengono semplicemente mostrati e nascosti.
Tutte le trasformazioni devono avvenire nello stesso spazio tridimensionale.
5. INTERAZIONI 3D
Aggiungi:
Mouse parallax: la camera reagisce leggermente al puntatore.
Magnetic particles: le particelle reagiscono alla posizione del mouse.
Interactive can: la lattina modifica leggermente la propria rotazione.
Dynamic lighting: i riflessi cambiano in funzione del movimento.
Depth interaction: gli elementi vicini alla camera si muovono con parallasse maggiore.
Le interazioni non devono interferire con la timeline dello scroll.
6. QUALITÀ DELLA GEOMETRIA
La lattina è il protagonista.
Non utilizzare un cilindro semplice con una scritta sopra.
Costruisci una geometria dettagliata:

* Corpo cilindrico con raccordi.
* Parte superiore rastremata.
* Bordo metallico.
* Linguetta.
* Base concava.
* Materiale metallico PBR.
* Grafica procedurale.
* Micro-riflessi.
* Condensa geometrica ottimizzata.

Il logo deve seguire la curvatura della lattina.
Utilizza CanvasTexture generata da codice soltanto per la grafica tipografica del packaging; non caricare immagini esterne.
7. SISTEMA LIQUIDO
La birra deve sembrare un materiale liquido tridimensionale.
Utilizza:

* Mesh deformabili.
* Vertex shaders.
* Noise procedurale.
* Materiali traslucidi.
* Riflessi.
* Gocce instanziate.
* Particelle.
* Illuminazione calda.

Non simulare una fluidodinamica completa se compromette le prestazioni.
L’obiettivo è una sequenza cinematografica convincente e controllabile tramite scroll.
8. PARTICELLE
Implementa almeno tre sistemi particellari distinti:
Golden dust: particelle luminose sottili.
Liquid droplets: gocce tridimensionali.
Metal fragments: frammenti geometrici della lattina.
Ogni sistema deve avere traiettorie controllate e reversibili.
Non utilizzare movimenti casuali non deterministici per gli eventi principali.
9. CAMERA CINEMATOGRAFICA
La camera deve seguire un percorso continuo.
Prevedi:

* Dolly-in iniziale.
* Fly-through tra gli ingredienti.
* Orbit durante l’assemblaggio.
* Avvicinamento prima dell’esplosione.
* Attraversamento dell’onda.
* Orbit finale.
* Hero framing conclusivo.

Utilizza interpolazioni fluide.
Non effettuare tagli di camera.
La continuità visiva deve essere assoluta.
10. INTERFACCIA
Interfaccia minimale.
In alto a sinistra:
WILD HOP®
In alto a destra:
CRAFT BEER / EST. 2026
In basso:
Una progress bar sottile che indica l’avanzamento dello scroll.
Non aggiungere menu complessi, footer o sezioni aziendali.
Questa è una demo cinematografica, non un sito completo.
11. TECNOLOGIE
Utilizza:

* Next.js.
* TypeScript.
* React Three Fiber.
* Three.js.
* GSAP.
* ScrollTrigger.
* GLSL shaders.
* Tailwind CSS.

Organizza il codice in componenti dedicati a:

* BeerCan.
* Ingredients.
* LiquidWave.
* ParticleSystem.
* CameraRig.
* ScrollExperience.
* TypographyOverlay.

12. PERFORMANCE
La demo deve funzionare fluidamente.
Obiettivi:

* 60 FPS su desktop adeguati.
* Geometrie instanziate.
* Shader ottimizzati.
* Nessuna ricostruzione delle mesh a ogni frame.
* Rendering adattivo.
* Gestione corretta delle risorse GPU.

Prevedi una versione mobile semplificata.
13. CRITERI DI ACCETTAZIONE
La demo è completata soltanto se:

1. La lattina è realmente tridimensionale.
2. La lattina ha un design visivamente credibile.
3. Le sei trasformazioni sono collegate.
4. Lo scroll controlla tutte le trasformazioni principali.
5. Lo scroll inverso funziona.
6. L’onda di birra è tridimensionale.
7. Le particelle reagiscono al mouse.
8. La camera si muove in continuità.
9. Il risultato non sembra una demo basilare di Three.js.
10. L’intera esperienza può essere mostrata in una registrazione di circa 12 secondi.

14. ESECUZIONE
Non limitarti a descrivere il progetto.
Realizzalo.
Concentrati soprattutto su tre elementi:
A. Una lattina 3D straordinaria.
B. Un’esplosione liquida spettacolare.
C. Una camera cinematografica perfettamente sincronizzata allo scroll.
Non sacrificare la qualità di questi tre elementi per aggiungere effetti secondari.
Se necessario, semplifica le particelle ambientali, ma non il prodotto, la trasformazione principale o la regia.
Il risultato deve sembrare un’esperienza pubblicitaria interattiva di livello internazionale.
WILD HOP
BREAK THE ORDINARY.
```

## Dati del progetto

- **Brand**: WILD HOP (birrificio artigianale **immaginario**, creato dal committente per la demo).
- **Settore** (`sector` in `sites.json`): `beverage`.
- **Sito ufficiale**: nessuno.
- **Pubblico / obiettivo**: mostrare cosa può fare un sito fatto solo di elementi 3D, in modo pulito e leggibile.
- **Materiali forniti**: solo i due prompt. Nessun file.
- **Testi del brand forniti dal committente**: `WILD HOP`, `BREAK THE ORDINARY.`, `CRAFTED FOR THE BOLD.`,
  `CRAFT BEER / EST. 2026`, `DISCOVER THE BREW`.
- **Inventato per la demo, su richiesta esplicita del secondo prompt** ("inventati 4 lattine diverse di una stessa
  collezione"): il nome della collezione (*Core Four*), i quattro nomi, stili, gradazioni e note di degustazione,
  il formato 440 ml, il titolo `MEET THE CORE FOUR.` e i colori verde e viola. Il marchio non esiste: nessuno di
  questi dati descrive un prodotto reale. Sono tutti in `src/lib/flavours.ts`.

| Nº | Nome | Stile | ABV | Colore | Motivo sul retro |
|---|---|---|---|---|---|
| 01 | HAZE | Hazy IPA | 6,2% | `#FFD600` | sole tagliato da fasce |
| 02 | BLAZE | Blood Orange Sour | 4,8% | `#FF6A00` | fiamme a zig-zag |
| 03 | PINE | West Coast Pils | 5,0% | `#22CF8C` | abeti (triangoli) |
| 04 | DUSK | Oatmeal Stout | 7,4% | `#A78BFF` | falce di luna e stelle |

## Deroghe alle regole della repo (decise dai prompt di progetto)

| Regola della repo | Qui | Perché |
|---|---|---|
| HTML/CSS/JS statici, nessun build step | Next.js 16 + TypeScript + React Three Fiber + Tailwind 4, con export statico (`out/`) | §11 del primo prompt |
| Almeno un video Higgsfield scroll-driven | Nessun video, nessuna immagine: tutto generato da codice | entrambi i prompt |
| Effetti particellari | Nessuna particella | secondo prompt: "super pulito", "senza esplosioni" |
| Motore condiviso `_shared/` | Non usato (stack diverso); niente `sync-shared` | conseguenza dello stack |
| `scripts/test-sites.mjs` / `shots.mjs` | Non applicabili a una build Next: le stesse verifiche sono state fatte con Playwright sulla build in `out/` | conseguenza dello stack |
| `concept-note` e CTA verso il sito ufficiale | Nessun footer; la CTA riporta all'inizio dell'esperienza | brand immaginario |
| Nessun dato del brand inventato | Collezione inventata (vedi sopra) | richiesta esplicita del secondo prompt |

## Concept

- **Idea portante**: *hop* vuol dire luppolo, ma anche salto. Le lattine saltano: a ogni capitolo una lattina salta,
  gira su se stessa, atterra, e dal punto in cui tocca terra il suo colore allaga lo sfondo a cerchio.
- **Apertura**: quattro punti di colore su fondo chiaro. Sono i coperchi visti a piombo: la camera scende e i punti
  diventano lattine.
- **Finale**: le quattro lattine si allineano e ognuna accende la propria striscia di colore. Il poster della collezione.
- **Sfondo**: colore piatto, senza sfumature né orizzonte. È nella pagina (CSS), non nel canvas: il canvas trasparente
  porta solo lattine e ombre.
- **Ombre**: sono loro a dare profondità. Girano attorno alle lattine come su una meridiana man mano che si scorre,
  si staccano e si ammorbidiscono durante il salto, seguono un poco il puntatore.
- **Lattine**: stessa forma (440 ml, Ø 66 × 157 mm, base concava, spalla, aggraffatura, linguetta), stessa griglia grafica,
  quattro colori. Corpo tono su tono con lo sfondo del proprio capitolo, nome in verticale, fascia nera alla base,
  coperchio anodizzato nel colore del gusto. Tre finiture: vernice opaca, vernice lucida a registro, alluminio a vista.
- **Palette e font**: giallo e arancione del brand, più verde e viola per la collezione; nero `#101010` e ghiaccio `#F5F5F0`
  per testi e fondi neutri. Display **Big Shoulders Display 900**, testi **Archivo** (variabile, larghezza estesa);
  entrambi installati da npm (`@fontsource`), nessuna CDN.
- **Call to action**: sì, una sola nel finale: `DISCOVER THE BREW →`. Non esistendo un sito del brand,
  riporta all'inizio dell'esperienza. Riempimento arancione e attrazione magnetica al passaggio del mouse.

## Video

Nessuno, per richiesta esplicita di entrambi i prompt. Non è stato usato Higgsfield né altro generatore.

## Storyboard

Timeline unica di 14 "secondi di regia" (= progress 0..1 dello scroll), definita in `src/lib/timeline.ts`.

| Timeline | Momento | 3D | Sfondo | Tipografia | Camera |
|---|---|---|---|---|---|
| 0–2 | Quattro punti | coperchi visti dall'alto, ombre corte; le lattine si allargano | ghiaccio | `MEET THE CORE FOUR.` | a piombo con focale lunga, poi discesa sulla prima lattina |
| 2–4,4 | 01 HAZE | salto con giro completo, atterraggio, lenta rotazione | allagamento giallo | nome gigante dietro la lattina, scheda | frontale bassa |
| 4,4–6,8 | 02 BLAZE | idem | allagamento arancione | idem | tre quarti dall'alto |
| 6,8–9,2 | 03 PINE | idem | allagamento verde | idem | bassa, quasi a terra |
| 9,2–11,6 | 04 DUSK | idem | allagamento viola | idem | dall'alto |
| 11,6–14 | Il poster | onda di salti, le lattine tornano frontali e si allineano | quattro strisce che salgono, poi fascia nera | un nome per striscia, `BREAK THE ORDINARY.`, CTA | frontale con focale lunga, ogni lattina al centro del proprio quarto di schermo |

Tra un capitolo e l'altro la camera scorre lungo la fila senza staccare e il sole cambia lato.

## Architettura

```
src/
  app/                  layout, pagina, CSS (Tailwind 4 + token del brand)
  components/
    ScrollExperience    timeline GSAP + ScrollTrigger (scrub), sfondi a colori, HUD, loader, fallback senza WebGL
    Scene               <Canvas> trasparente, rendering adattivo, precompilazione shader
    CameraRig           percorso continuo campionato dal tempo di regia + parallasse del puntatore;
                        proietta la base di ogni lattina sullo schermo (origine dell'allagamento)
    Cans                le quattro lattine: una sola geometria condivisa, quattro etichette
    Floor               pavimento invisibile con le ombre analitiche
    Lighting            softbox generati da codice (nessuna HDRI) + sole direzionale
    TypographyOverlay   testi HTML dietro e davanti al canvas, animati dalla stessa timeline
  lib/
    flavours            i dati della collezione
    fx                  stato di regia condiviso (oggetto mutabile: nessun re-render durante lo scroll)
    timeline            i tempi di salti, allagamenti, sole e allineamento
    camera              keyframe e interpolazione monotona del percorso
    canGeometry         profilo della lattina (solido di rotazione), coperchio e linguetta
    label               grafica del packaging su CanvasTexture (colore + finiture)
```

Note tecniche:

- Lo stato della scena è una **funzione pura del progress**: per questo lo scroll inverso funziona senza logica dedicata.
  Non c'è nessuna animazione a tempo: fermandosi, tutto resta fermo (si muove solo la parallasse del puntatore).
- **Ombre analitiche**, niente shadow map. L'ombra di un cilindro sotto una luce direzionale è una capsula
  (i cerchi di base e cima proiettati a terra, uniti): si calcola per pixel nel fragment shader del pavimento.
  Bordo senza rumore né scalettature, penombra che cresce con la distanza, nessun passaggio di rendering in più.
  Limite accettato: una lattina non riceve l'ombra di un'altra; il sole è tenuto in un arco in cui le ombre
  cadono dietro la fila e non sulle vicine.
- **Allagamento del colore**: quattro livelli CSS con `clip-path: circle()`, centrati sul punto dello schermo in cui
  cade la base della lattina (proiettato a ogni frame). Le strisce del finale sono quattro colonne con `scaleY`.
- **Registro tra 3D e pagina**: nel finale la distanza della camera è calcolata sull'aspetto dello schermo, così ogni
  lattina cade al centro del proprio quarto e poco sopra la fascia nera, su qualsiasi formato.
- Curva tonale neutra (`NeutralToneMapping`) e luci contenute: il colore del corpo resta vicino a quello dello sfondo.
- Mobile: texture delle etichette a metà risoluzione, meno segmenti, stessa regia con inquadrature ricalcolate
  per lo schermo verticale; nelle strisce strette il nome corre in verticale.
- Con `prefers-reduced-motion` si fermano la parallasse e l'inclinazione verso il puntatore.

## Checklist

Dal secondo prompt:

- [x] Più pulito, nessuna esplosione, nessuna particella
- [x] Quattro lattine diverse di una stessa collezione
- [x] Sfondo piatto che cambia colore
- [x] Tutto in 3D con Three.js, con ombre
- [x] Nessun video, nessun Higgsfield
- [x] Un'idea da "wow" allo scroll: i punti che diventano lattine, il salto con l'allagamento di colore, il poster finale

Dal primo prompt, dove ancora valido:

- [x] La lattina è realmente tridimensionale (profilo tornito, base concava, spalla, aggraffatura, linguetta, rivetto)
- [x] Lo scroll controlla tutte le trasformazioni principali e lo scroll inverso funziona (verificato)
- [x] La camera si muove in continuità (un solo percorso interpolato, nessun taglio)
- [x] Interfaccia minimale: marchio, `CRAFT BEER / EST. 2026`, barra di avanzamento; nessun menu, nessun footer
- [x] Interazioni: parallasse della camera, lattina che si inclina, luce e ombre che seguono il puntatore, CTA magnetica
- [x] Fallback senza WebGL (resta il poster tipografico) e `prefers-reduced-motion`
- [x] Zero errori in console e zero 404 sulla build, desktop e mobile
- [ ] 60 FPS su hardware reale: **non misurato** (vedi sotto)

## Stato e note

- **Stato**: online su Netlify (progetto `wildhop-3d-concept`, siteId `e5a974b6-6289-47f3-a053-c607bea9efe7`).
  Netlify riceve i sorgenti ed esegue `npm run build` (vedi `netlify.toml`, pubblica `out/`).
  La seconda versione ha sostituito la prima sullo stesso indirizzo; la prima resta tra i deploy di Netlify e nel commit `87b61fb`.
- **URL**: https://wildhop-3d-concept.netlify.app
- **Verifiche eseguite** (Chromium headless con GPU software, build in `out/`):
  screenshot di tutti i momenti a 1440×900 e 390×844, guardati uno per uno; scroll reale in avanti, fermo a metà e
  all'indietro fino a zero su entrambi i formati (stato della regia identico all'andata e al ritorno); puntatore e hover
  della CTA; fallback senza WebGL; nessun errore in console, nessun 404.
  Dopo il deploy lo stesso test di scroll (avanti e indietro, desktop e mobile) è stato ripetuto sull'URL pubblico: nessun errore.
- **Non verificato**: frame rate su GPU reale e resa su dispositivi fisici. L'ambiente di lavoro ha solo una GPU
  software. La scena è leggera (quattro lattine, un pavimento, nessuna shadow map, nessun post-processing) e il DPR
  è adattivo, ma i 60 FPS restano un obiettivo di progetto, non una misura.
- **Limiti noti**: le lattine non si fanno ombra tra loro (ombre analitiche, solo a terra); nei capitoli fa ombra solo
  la lattina in scena, quindi una vicina che spunta dal bordo dell'inquadratura può apparire senza ombra.
- **Autovalutazione** (1–10): pulizia 9 · leggibilità 9 · impatto visivo 8,5 · originalità 8 · fedeltà al brief 9 ·
  lattine 8,5 · regia della camera 8,5 · mobile 8,5 · prestazioni n.d. (non misurate) · complessiva 8,5.
  Punto più debole: il passaggio da un capitolo all'altro è un semplice scorrimento laterale della camera.
