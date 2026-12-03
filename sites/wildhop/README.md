# WILD HOP — The Core Four

Sito di un birrificio artigianale immaginario. Si apre con un'esperienza 3D guidata dallo scroll (quattro lattine
della stessa collezione su sfondo piatto che cambia colore) e prosegue con le sezioni di un vero sito di marca:
storia, gamma, processo, taproom, footer. Ogni birra ha una scheda prodotto a tutto schermo, con la lattina 3D
da girare, che si apre con lo stesso taglio dell'esperienza.

> Valgono `docs/PROMPT-BASE.md` e `docs/BRIEF.md`, ma **i prompt di progetto prevalgono** dove chiedono altro
> (vedi "Deroghe alle regole della repo"). Ogni prompt corregge i precedenti: in caso di conflitto vale il più recente.

## Avvio

```bash
cd sites/wildhop
npm install
npm run dev        # sviluppo, http://localhost:3000
npm run build      # export statico in out/ (pubblicabile da sola su Netlify: vedi netlify.toml)
```

Strumenti di regia (non fanno parte dell'esperienza):

- tasto `R`, oppure `?rec=14` nell'URL: scorre la pagina da cima a fondo nei secondi indicati, per registrare la demo;
- `?capture=1` + `window.__wildhop.seek(0..1)`: porta la timeline a un punto esatto (screenshot, render);
- `window.__wildhopSheet`: `open(i)`, `go(i)`, `close()` e `seek(0..1)`, che ferma il taglio della scheda a un punto esatto.

## Prompt del progetto — settima richiesta (in vigore)

Ricevuta dopo aver visto la giostra pubblicata. Riportata testuale:

```text
migliora drasricamnet eil loading, poi crea un'animazione figa per la hero Nel senso di non far bloccare le lattine dall'alto. Se le puoi far bloccare, ma devi creare un effetto figo, magari metti delle cose che passano a terra, vedi tu, cioè degli effetti. 

Prova a vedere in modo che, se muovo il mouse, si veda qualcosa di più figo. Oltre alla luce che deve cambiare in base a dove c'è il mouse, ora si cambia poco.
```

Lettura, in tre parti:

1. **Caricamento**: niente più schermata bianca con la lineetta. La hero è visibile da subito (titolo e quattro
   coperchi disegnati in piatto al posto esatto delle lattine 3D), i coperchi si riempiono a ogni passo reale del
   caricamento e il 3D si accende sopra senza spostare nulla. In più il motore 3D si scarica prima e pesa meno.
2. **Hero viva**: nella vista dall'alto le lattine non stanno più ferme. Sul pavimento passano fasce di colore, una
   per gusto, con lo stesso taglio inclinato del resto del sito; al loro passaggio le lattine saltano e girano.
   Le ombre le fa una lampada sospesa che oscilla piano.
3. **Mouse**: la lampada va dove sta il puntatore. Le ombre si aprono a raggiera, le lattine si piegano verso la luce
   (si vedono i fianchi e le etichette), intorno alla lampada il pavimento è chiaro e verso i bordi si scurisce;
   anche i riflessi girano. Nei capitoli il sole segue il puntatore molto più di prima. Su touch basta appoggiare il dito.

Vedi "Concept", "Storyboard" e "Architettura". Tutto il resto delle versioni precedenti resta valido.

## Prompt del progetto — sesta richiesta (in vigore)

Ricevuta dopo aver visto gli effetti delle sezioni pubblicati. Riportata testuale:

```text
aggiungi qualche altra animazione al centro della  landing superfiga con tutte e 4 le lattine, dove puoi anche interagire
```

Lettura: a metà pagina, dopo la gamma e la fascia, una nuova sezione con le quattro lattine in 3D insieme, che si
anima con lo scroll e con cui si gioca (mouse e dito). È la "giostra" (`#turntable`, vedi "Concept", "Storyboard"
e "Architettura"). Tutto il resto delle versioni precedenti resta valido.

## Prompt del progetto — quinta richiesta (in vigore)

Ricevuta dopo aver visto la scheda prodotto pubblicata. Riportata testuale:

```text
Aggiungi anche degli effetti GSAP fighi sotto, anche da mobile, perché oggi da mobile è un po' smorto.
```

Lettura: "sotto" sono le sezioni che seguono l'esperienza 3D (storia, gamma, fascia, processo, taproom, footer).
Servono effetti GSAP più vistosi, e devono funzionare con il dito: quindi legati allo scroll, non al mouse, e
pensati prima per lo schermo stretto. Scelti dal catalogo `docs/gsap` (vedi "Concept" e "Storyboard").
Tutto il resto delle versioni precedenti resta valido.

## Prompt del progetto — quarta richiesta (in vigore)

Ricevuta dopo aver visto la terza versione pubblicata. Riportata testuale:

```text
Va bene, molto bene. A quel punto ti direi di immaginare una scheda prodotto figa che si apre con un taglio sempre sul colore. Continua così, migliora un attimo, poi lo stesso ce lo rigiochiamo su un birrificio vero.
```

Lettura: (1) ogni birra ha una scheda prodotto che si apre con il taglio dell'esperienza (la linea inclinata che
ridipinge lo schermo), sul colore della birra; (2) piccoli miglioramenti nella stessa direzione, senza cambiare
rotta; (3) lo stesso impianto verrà riusato per un birrificio reale: il progetto deve restare facile da riadattare
(vedi "Riuso su un birrificio vero"). Tutto il resto delle versioni precedenti resta valido.

## Prompt del progetto — terza richiesta (in vigore)

Ricevuta dopo aver visto la seconda versione pubblicata. Riportata testuale:

```text
rendi più spettacolare il passaggio da una lattina all'altra
ma aggiungi altre sezioni dopo, fallo sembrare un vero marchio reale
```

Lettura: (1) il cambio tra un capitolo e l'altro non è più uno scorrimento laterale della camera, sono le lattine a
darsi il cambio, ogni volta in un modo diverso; (2) dopo l'esperienza la pagina continua come il sito di un marchio
vero. Tutto il resto della seconda versione resta valido.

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
- **Materiali forniti**: solo i prompt. Nessun file.
- **Testi del brand forniti dal committente**: `WILD HOP`, `BREAK THE ORDINARY.`, `CRAFTED FOR THE BOLD.`,
  `CRAFT BEER / EST. 2026`, `DISCOVER THE BREW`.
- **Inventato per la demo, su richiesta esplicita del secondo prompt** ("inventati 4 lattine diverse di una stessa
  collezione"): il nome della collezione (*Core Four*), i quattro nomi, stili, gradazioni e note di degustazione,
  il formato 440 ml, il titolo `MEET THE CORE FOUR.` e i colori verde e viola. Sono tutti in `src/lib/flavours.ts`.
- **Inventato per la demo, su richiesta esplicita della terza richiesta** ("fallo sembrare un vero marchio reale"):
  la ragione sociale *Wild Hop Brewing Co.*, il manifesto e i testi delle sezioni, i quattro numeri della storia
  (4 birre, 440 ml, 24 ore dal tino alla lattina, zero filtri), le schede prodotto (IBU, luppoli, temperatura di
  servizio, abbinamenti, descrizione), i quattro passaggi del processo con tempi e temperature, l'indirizzo della
  taproom (*Unit 4, Kiln Yard, Harbour District*: volutamente senza città, non corrisponde a un luogo reale), gli
  orari, la consegna del giovedì. I testi sono in `src/components/Sections.tsx`, le schede in `src/lib/flavours.ts`.
- **Inventato per la demo, per la scheda prodotto della quarta richiesta**: il profilo di gusto in cinque voci
  (amaro, frutta, acidità, tostato, corpo; da 1 a 5) e i cereali in ricetta (`Contains`). Sono in `src/lib/flavours.ts`.
- **Il marchio non esiste**: nessuno di questi dati descrive un prodotto, un luogo o un'azienda reali. Il footer lo
  dichiara in chiaro (`concept-note`). Non ci sono e-mail, telefoni, profili social né domini inventati.

| Nº | Nome | Stile | ABV | Colore | Motivo sul retro |
|---|---|---|---|---|---|
| 01 | HAZE | Hazy IPA | 6,2% | `#FFD600` | sole tagliato da fasce |
| 02 | BLAZE | Blood Orange Sour | 4,8% | `#FF6A00` | fiamme a zig-zag |
| 03 | PINE | West Coast Pils | 5,0% | `#22CF8C` | abeti (triangoli) |
| 04 | DUSK | Oatmeal Stout | 7,4% | `#A78BFF` | falce di luna e stelle |

| Nº | IBU | Luppoli | Servizio | Abbinamento |
|---|---|---|---|---|
| 01 | 35 | Citra, Mosaic | 6–8 °C | Fried chicken, mango salsa |
| 02 | 8 | Hallertau Blanc | 4–6 °C | Oysters, tacos al pastor |
| 03 | 38 | Simcoe, Chinook | 4–6 °C | Smash burgers, anything salt and vinegar |
| 04 | 30 | East Kent Goldings | 10–12 °C | Blue cheese, dark chocolate |

| Nº | Amaro | Frutta | Acidità | Tostato | Corpo | Contiene |
|---|---|---|---|---|---|---|
| 01 | 3 | 5 | 1 | 1 | 4 | Barley, oats, wheat |
| 02 | 1 | 4 | 5 | 1 | 2 | Barley, wheat |
| 03 | 5 | 2 | 1 | 1 | 2 | Barley |
| 04 | 3 | 1 | 1 | 5 | 5 | Barley, oats |

## Deroghe alle regole della repo (decise dai prompt di progetto)

| Regola della repo | Qui | Perché |
|---|---|---|
| HTML/CSS/JS statici, nessun build step | Next.js 16 + TypeScript + React Three Fiber + Tailwind 4, con export statico (`out/`) | §11 del primo prompt |
| Almeno un video Higgsfield scroll-driven | Nessun video, nessuna immagine: tutto generato da codice | entrambi i prompt |
| Effetti particellari | Nessuna particella | secondo prompt: "super pulito", "senza esplosioni" |
| Motore condiviso `_shared/` | Non usato (stack diverso); niente `sync-shared` | conseguenza dello stack |
| `scripts/test-sites.mjs` / `shots.mjs` | Non applicabili a una build Next: le stesse verifiche sono state fatte con Playwright sulla build in `out/` | conseguenza dello stack |
| `concept-note` con link al sito ufficiale; CTA con link reali verificati (§12.2) | La `concept-note` c'è (nel footer) ma senza link: dichiara che il marchio è inventato. Le CTA portano a sezioni della pagina, non a siti esterni | brand immaginario: non esistono un sito ufficiale né canali d'ordine |
| Interfaccia minimale, "no menu, no footer" (primo prompt) | Intestazione con navigazione, menu a tutto schermo su mobile, footer | terza richiesta: "fallo sembrare un vero marchio reale" |
| Nessun dato del brand inventato | Collezione e contenuti del sito inventati (vedi sopra) | richiesta esplicita del secondo prompt e della terza richiesta |

## Concept

- **Idea portante**: quattro lattine, un solo palco. Ne sta in scena una alla volta e ogni cambio è una piccola
  scena di slapstick: ognuna entra in un modo diverso e porta con sé il proprio colore. Il confine tra i due colori
  di fondo è sempre agganciato alle lattine, mai un effetto a parte.
- **Caricamento (settima richiesta)**: non c'è una schermata di attesa. Appena arriva l'HTML si vedono il titolo e
  quattro anelli nei colori dei gusti, al posto esatto dei coperchi (posizione calcolata con la stessa camera della
  scena, prima in CSS e poi in JavaScript). Ogni anello si riempie con il coperchio disegnato quando un passo reale
  del caricamento è finito: pagina avviata, motore 3D scaricato, etichette disegnate, shader compilati; quello che
  aspetta pulsa. Poi il canvas si accende sopra i disegni e parte la prima fascia di colore.
- **Apertura**: i quattro coperchi visti a piombo su fondo chiaro, sotto una lampada sospesa (settima richiesta).
  La lampada oscilla piano come un pendolo e le ombre ondeggiano a ventaglio. Sul pavimento passano, una alla volta,
  fasce di colore nei quattro gusti, inclinate come la linea del taglio; quando una fascia passa sotto una lattina,
  la lattina salta e fa un quarto di giro, quella del colore della fascia salta più in alto e fa mezzo giro.
  Il titolo sta davanti, le fasce gli passano sotto.
- **La lampada e il mouse**: la lampada segue il puntatore. Le ombre partono a raggiera dal punto illuminato e si
  allungano verso i bordi, le lattine si piegano verso la luce mostrando fianchi ed etichette, il pavimento è chiaro
  sotto la lampada e più scuro lontano, i riflessi sui coperchi girano con lei. Su touch: dito appoggiato = lampada
  sotto il dito; lasciando, torna a oscillare. Scorrendo, la camera scende su HAZE e tutto questo si spegne
  dolcemente: le ombre tornano quelle del sole della regia.
- **Il puntatore nei capitoli**: il sole gira con il puntatore fino a 35° a destra e a sinistra e si alza e si
  abbassa in verticale (le ombre ruotano e si allungano), l'ambiente ruota (i riflessi scorrono), la lattina si gira
  e si piega di più verso il puntatore, la parallasse della camera è più ampia.
- **01 HAZE, il salto**: salta con un giro completo; dove atterra, il giallo allaga lo schermo a cerchio.
- **02 BLAZE, l'urto**: entra da destra spingendo davanti a sé l'arancione e sbatte HAZE fuori dallo schermo, come
  una boccia. Il confine tra giallo e arancione è il punto in cui le due lattine si toccano.
- **03 PINE, il martello**: cade dall'alto sul coperchio di BLAZE e la pianta nel pavimento. Il verde scende con la
  sua base; quando tocca terra, un cerchio verde cancella l'ultimo arancione.
- **04 DUSK, il taglio**: una linea inclinata attraversa lo schermo e ridipinge tutto quello che tocca. Mentre la
  lattina è in aria, a destra della linea è ancora PINE su verde, a sinistra è già DUSK su viola.
- **Finale**: le quattro tornano in fila rifacendo ognuna il proprio gesto (HAZE rientra da sinistra, BLAZE riemerge
  dal pavimento, PINE ricade dall'alto, DUSK si sposta) e ognuna accende la propria striscia. Il poster della collezione.
- **Dopo l'esperienza, il sito**: il palco si sgancia e la pagina continua. Storia (manifesto e quattro numeri),
  gamma (quattro pannelli di colore con le schede prodotto), fascia in movimento, processo, taproom, footer.
  Stessa grammatica del palco: colori piatti, filetti da 2 px, titoli enormi, nessuna sfumatura.
- **Scheda prodotto, il taglio che torna**: ogni birra ha una scheda a tutto schermo sul proprio colore. Si apre,
  cambia birra e si chiude sempre con il gesto del quarto capitolo: una linea inclinata attraversa lo schermo, da un
  lato c'è ciò che entra e dall'altro ciò che esce, e la linea taglia nello stesso punto colore di fondo, testi e
  lattina 3D. Aprendo, la scheda taglia via la pagina; cambiando, una birra taglia via l'altra (la lattina salta e
  fa un giro: metà è già la nuova); chiudendo, la pagina torna da dietro il taglio. Il taglio parte dal lato dello
  schermo in cui si è premuto.
- **Dentro la scheda**: nome gigante dietro la lattina, come nei capitoli; a sinistra stile, gradazione, descrizione,
  note e CTA; a destra il profilo di gusto a tacche e la scheda tecnica. La lattina è viva: si gira trascinando
  (mouse o dito, con inerzia) e ondeggia piano da sola. Ai bordi due strisce nel colore delle birre vicine: sono i
  pulsanti precedente/successiva, e il taglio parte da lì. In alto l'indice 01–04 e la chiusura.
  Su mobile la lattina sta in alto e i dettagli sono un pannello che le scorre sopra; le due strisce diventano una
  fascia a due colori tra la lattina e i dettagli, che resta agganciata sotto la barra mentre si scorre.
- **Da dove si apre**: dalle quattro strisce del poster finale (ogni striscia è un pulsante con un `+`; al passaggio
  del mouse la lattina si alza), dal pulsante `SPEC SHEET +` di ogni pannello della gamma, dall'elenco nel footer.
  Ogni scheda ha il suo indirizzo (`#haze`, `#blaze`, `#pine`, `#dusk`), che riapre la scheda al caricamento.
- **Scatti di prodotto**: le immagini delle lattine nella gamma non sono file. Al caricamento la stessa scena 3D
  mette in posa una lattina alla volta e ne copia il fotogramma (fondo trasparente, ombra compresa).
  Senza WebGL al loro posto resta il numero della lattina in contorno.
- **Sfondo dell'esperienza**: colore piatto, senza sfumature né orizzonte. È nella pagina (CSS), non nel canvas: il
  canvas trasparente porta solo lattine e ombre.
- **Ombre**: sono loro a dare profondità. Girano attorno alle lattine come su una meridiana man mano che si scorre,
  si staccano e si ammorbidiscono in volo, si accorciano quando una lattina affonda nel pavimento.
- **Lattine**: stessa forma (440 ml, Ø 66 × 157 mm, base concava, spalla, aggraffatura, linguetta), stessa griglia grafica,
  quattro colori. Corpo tono su tono con lo sfondo del proprio capitolo, nome in verticale, fascia nera alla base,
  coperchio anodizzato nel colore del gusto. Tre finiture: vernice opaca, vernice lucida a registro, alluminio a vista.
- **Palette e font**: giallo e arancione del brand, più verde e viola per la collezione; nero `#101010` e ghiaccio `#F5F5F0`
  per testi e fondi neutri. Display **Big Shoulders Display 900**, testi **Archivo** (variabile, larghezza estesa);
  entrambi installati da npm (`@fontsource`), nessuna CDN.
- **Call to action** (secondo `docs/BRIEF.md` §12.2, adattato a un marchio senza sito): primaria sempre visibile
  nell'intestazione (`FIND US` → taproom); `DISCOVER THE BREW →` alla fine dell'esperienza (→ storia);
  `FIND THE FOUR →` dopo la gamma (→ taproom); finale forte nel footer (`BACK TO THE FOUR ↑` più due secondarie);
  dentro ogni scheda prodotto `FIND IT ON TAP →`, che chiude la scheda con il taglio direttamente sulla taproom.
  Tutte portano a sezioni della pagina. Nessun form, nessun dato raccolto.
- **Effetti dal catalogo `docs/gsap`**, riscritti in `Sections.tsx` e `lib/sectionFx.ts` (nessun plugin extra):
  - 006 `paragraph_highlight`: il manifesto si accende parola per parola;
  - 035 `accordion_media_reveal`: la gamma su schermi larghi (mouse, con variante a tocco e da tastiera);
  - 018 `stacked_cards_parallax`: la gamma su mobile è un mazzo, ogni scheda resta agganciata e la successiva le
    sale sopra mentre quella coperta arretra e si scurisce. L'aggancio è `position: sticky` (lo fa il compositor,
    non trema sotto il dito); una scheda più alta dello schermo si aggancia dal fondo, così la si legge tutta;
  - 027 `random_letter_drop`: i nomi delle birre cadono lettera per lettera in ordine casuale (su mobile legati
    allo scroll mentre la scheda entra, con la lattina che arriva da destra raddrizzandosi; su schermi larghi a
    ogni apertura di un pannello);
  - 013 `infinite_marquee` + 024 `opposing_marquee`: la fascia scorre sempre, in due direzioni opposte; lo scroll
    la spinge (in su inverte) e la inclina. Il 013 ascolta la rotellina: qui si legge lo spostamento della pagina,
    che esiste anche al tocco;
  - 046 `letter_shuffle_reveal`: i nomi dei passi del processo si compongono a lettere mescolate (senza bloccare
    la sezione, a differenza dell'esempio).
- **Effetti propri, nella grammatica del marchio**: ogni passo del processo si allaga del colore di una delle
  quattro birre, con il bordo inclinato come il taglio; le sezioni che cambiano colore (storia, taproom, footer)
  entrano con il bordo superiore inclinato, che si raddrizza mentre salgono; i quattro numeri della storia contano
  fino al proprio valore; gli orari entrano una riga alla volta.
  Tutto è fatto di sole `transform` e `opacity`, e con `prefers-reduced-motion` non parte nulla.
- **La giostra (`#turntable`, sesta richiesta)**: a metà pagina le quattro lattine tornano insieme, in 3D, su un
  piatto che gira. La sezione è alta tre schermi e il palco resta agganciato (`position: sticky`): scorrendo, il
  piatto finisce il giro su HAZE e poi passa per BLAZE, PINE e DUSK, con una sosta su ognuna. A ogni passaggio la
  linea di taglio inclinata attraversa lo schermo **a registro con la rotazione**: lo sfondo e il nome gigante della
  birra che arriva entrano da destra insieme alla sua lattina (stessa linea dell'esperienza e della scheda).
  Tra una sosta e l'altra le lattine saltano e fanno una piroetta; lanciate forte si piegano verso l'esterno
  (forza centrifuga) e la cima resta indietro rispetto al moto. Interazione:

  | Gesto | Cosa succede |
  |---|---|
  | Trascinare (mouse o dito, in orizzontale) | il piatto gira seguendo il gesto; lasciato, prosegue per inerzia e si ferma con un piccolo rimbalzo sulla lattina più vicina |
  | Lancio veloce | il piatto fa più lattine in un colpo, lo sfondo le attraversa tutte |
  | Tocco o clic su una lattina laterale | viene davanti per la via più corta |
  | Tocco o clic sulla lattina davanti | si apre la sua scheda prodotto, con il taglio |
  | Frecce ← → (anche da tastiera) e `SPEC SHEET +` | lattina precedente/successiva; scheda della lattina davanti |
  | Mouse sopra una lattina | si alza e si gira un poco |
  | Puntatore | la camera si sposta di poco, le riflessioni cambiano |

  In verticale la pagina scorre sempre (`touch-action: pan-y`): il trascinamento orizzontale non blocca lo scroll.
  Fermandosi a metà di un passaggio il piatto scatta sulla lattina più vicina; riprendendo a scorrere quello scarto
  sparisce, così ogni punto dello scroll ritrova la sua lattina. Riferimenti dal catalogo `docs/gsap`:
  016 `circular_carousel_scroll` e 028 `draggable_carousel_rotate`, riscritti in 3D.
  Senza WebGL restano colori, tagli, nome gigante e comandi; con `prefers-reduced-motion` la sezione è una
  schermata sola, il piatto non gira con lo scroll e i cambi sono immediati.

## Video

Nessuno, per richiesta esplicita di entrambi i prompt. Non è stato usato Higgsfield né altro generatore.

## Storyboard

Timeline unica di 14 "secondi di regia" (= progress 0..1 dello scroll sui primi 900vh), tempi in `src/lib/timeline.ts`,
pose e passaggi di colore in `src/lib/choreo.ts`.

| Timeline | Momento | 3D | Sfondo | Tipografia | Camera |
|---|---|---|---|---|---|
| prima di 0 | Caricamento | quattro coperchi disegnati in piatto che si riempiono a ogni passo, poi il canvas si accende sopra | ghiaccio | `MEET THE CORE FOUR.` | — |
| 0–2 | Quattro coperchi | lampada che oscilla (o segue il puntatore), fasce di colore a terra, salti e giri al loro passaggio; scorrendo tutto si spegne e tre lattine escono a destra | ghiaccio, fasce nei quattro colori sul pavimento | `MEET THE CORE FOUR.` davanti al canvas | a piombo con focale lunga, poi discesa su HAZE |
| 2–4,3 | 01 HAZE | salto con giro completo, atterraggio, lenta rotazione | cerchio giallo dalla base | nome gigante dietro la lattina, scheda | frontale bassa |
| 4,3–5,5 | **Urto** | BLAZE entra da destra a velocità costante, tocca HAZE (t = 4,9) che schizza via a sinistra girando; BLAZE frena e si assesta | linea verticale sul punto di contatto: arancione a destra | esce HAZE, entra BLAZE | si allarga e gira incontro alla lattina che arriva |
| 5,5–6,9 | 02 BLAZE | lenta rotazione | arancione | nome e scheda | tre quarti dall'alto |
| 6,9–7,8 | **Martello** | PINE cade sul coperchio di BLAZE (t = 7,3) e la spinge sotto il pavimento | linea orizzontale sotto la base di PINE: verde sopra; a terra, cerchio verde | esce BLAZE, entra PINE | alza lo sguardo verso la lattina che cade, poi scende con la pressa |
| 7,8–9,2 | 03 PINE | lenta rotazione | verde | nome e scheda | bassa, quasi a terra |
| 9,2–10,3 | **Taglio** | la lattina salta e fa un giro: a destra della linea è PINE, a sinistra DUSK | linea inclinata che attraversa lo schermo, viola a sinistra | esce PINE, entra DUSK | mezzo giro intorno alla lattina, salendo |
| 10,3–11,6 | 04 DUSK | lenta rotazione | viola | nome e scheda | dall'alto |
| 11,6–14 | Il poster | le quattro tornano in fila, ognuna con il proprio gesto | quattro strisce che salgono, poi fascia nera | un nome per striscia, `BREAK THE ORDINARY.`, CTA | frontale con focale lunga, ogni lattina al centro del proprio quarto di schermo |

Poi la pagina scorre normalmente:

| Sezione | Fondo | Contenuto | Movimento |
|---|---|---|---|
| Storia `#story` | ghiaccio | manifesto, due paragrafi, quattro numeri | bordo inclinato in ingresso, parole che si accendono con lo scroll (006), numeri che contano, filetto che si traccia |
| Gamma `#range` | quattro colori | desktop: quattro pannelli, quello attivo si apre; mobile: quattro schede | desktop: accordion (035) e nome che cade a lettere (027); mobile: mazzo di schede (018), lattina che entra girando, nome che cade a lettere (027) |
| Fascia | nero | `BREAK THE ORDINARY · CRAFTED FOR THE BOLD` | due righe sempre in movimento in direzioni opposte, spinte e inclinate dallo scroll (013 + 024) |
| Giostra `#turntable` | i quattro colori, uno per lattina | le quattro lattine in 3D su un piatto, nome gigante, numero, stile, `SPEC SHEET +`, frecce | agganciata per due schermi: il piatto passa per le quattro lattine con il taglio a registro; trascinamento con inerzia, tocco, frecce (vedi "Concept") |
| Processo `#process` | ghiaccio, poi i quattro colori | Mash, Boil, Ferment, Can; su desktop il titolo resta agganciato a sinistra | ogni passo si allaga di colore con bordo inclinato, nomi a lettere mescolate (046), filetti |
| Taproom `#taproom` | giallo | indirizzo, orari, nota per i locali | bordo inclinato in ingresso, titolo a righe, orari una riga alla volta |
| Footer | nero | chiusura con CTA, colonne, scritta gigante, `concept-note` | bordo inclinato in ingresso, lettere della scritta che salgono |

La scheda prodotto ha la sua piccola regia, fuori dalla timeline dello scroll (`ProductSheet.tsx`):

| Gesto | Durata | Cosa entra | Cosa esce | Lattina |
|---|---|---|---|---|
| Apertura | 0,95 s | la scheda della birra scelta, dal lato del pulsante premuto | la pagina | compare da dietro la linea, girando verso il fronte |
| Cambio | 1,05 s | la birra successiva da destra, la precedente da sinistra | la birra mostrata | salta e fa un giro; da un lato della linea è già quella nuova |
| Chiusura | 0,8 s | la pagina, da sinistra | la scheda | resta dal lato della scheda finché la linea non l'ha passata |

La linea rallenta al centro dello schermo, dove passa sulla lattina (stessa curva del taglio dell'esperienza).
Con `prefers-reduced-motion` i tre gesti sono immediati.

## Architettura

```
src/
  app/                  layout, pagina, globals.css (palco), site.css (intestazione e sezioni), sheet.css (scheda prodotto)
  components/
    Site                intestazione + esperienza + sezioni (in #page) e scheda prodotto (fuori da #page)
    SiteHeader          intestazione trasparente sul palco e piena dopo; menu a tutto schermo su mobile
    ScrollExperience    palco sticky, timeline GSAP + ScrollTrigger (scrub), sfondi a colori, barra, passi del
                        caricamento, fallback senza WebGL, pausa del rendering quando il palco è fuori schermo
    HeroGhost           il caricamento: i quattro coperchi disegnati in SVG al posto esatto delle lattine 3D
    Scene               <Canvas> trasparente, rendering adattivo, precompilazione shader, scatti di prodotto
                        (rimandati a quando la pagina è tranquilla)
    CameraRig           aggiorna la coreografia, campiona il percorso della camera, proietta sullo schermo i punti
                        su cui si appoggiano i passaggi di colore e ridisegna lo sfondo nello stesso frame
    Cans                le quattro lattine: una sola geometria condivisa, quattro etichette, piani di taglio
    Floor               pavimento invisibile: ombre analitiche (sole o lampada), alone della lampada, fasce di colore
    Lighting            sole direzionale (e lampada nella vista dall'alto); riflessi che seguono puntatore e lampada
    Studio              softbox generati da codice (nessuna HDRI) fotografati da una CubeCamera; monitor del frame
                        rate. Sostituiscono Environment, Lightformer e PerformanceMonitor di drei, che non è più usato
    TypographyOverlay   testi HTML dietro e davanti al canvas, animati dalla stessa timeline
    Sections            storia, gamma, fascia, processo, taproom, footer
    ProductSheet        scheda prodotto: livelli, ritagli del taglio, apertura/cambio/chiusura, tastiera, fuoco,
                        trascinamento, indirizzo #birra
    ProductViewer       secondo <Canvas> trasparente con la lattina della scheda, piani di taglio e ombra;
                        renderizza solo a scheda aperta
    Spin                la giostra: sfondi e tagli in CSS, posizione di scroll, trascinamento, frecce, testi
    SpinCanvas          terzo <Canvas> trasparente con le quattro lattine sul piatto e le loro ombre;
                        renderizza solo con la sezione in vista e la scheda chiusa
  lib/
    flavours            i dati della collezione e delle schede prodotto
    fx                  stato di regia condiviso (oggetto mutabile: nessun re-render durante lo scroll)
    timeline            i tempi di urto, martello, taglio, capitoli e finale; curve di sole e camera
    choreo              pose delle lattine e avanzamento dei passaggi di colore, funzioni pure del tempo
    hero                vista dall'alto viva: lampada (pendolo o puntatore), fasce di colore, salti, giri, inclinazioni
    camera              keyframe e interpolazione monotona del percorso
    sheet               stato condiviso della scheda (taglio, rotazione) e `openSheet()`, l'unico ingresso
    sectionFx           effetti GSAP delle sezioni: mazzo di schede, fascia, numeri, passi del processo, cuciture
    spin                stato della giostra: angolo del piatto (scroll + visitatore), inerzia, molla, gesti
    canGeometry         profilo della lattina (solido di rotazione), coperchio e linguetta; una sola copia per pagina
    canMaterials        materiali della lattina, condivisi tra palco e scheda
    label               grafica del packaging su CanvasTexture (colore + finiture); una sola copia per pagina
```

Note tecniche:

- Lo stato della scena è una **funzione pura del progress**: per questo lo scroll inverso funziona senza logica dedicata.
  L'unica animazione a tempo è quella della vista dall'alto iniziale (`lib/hero.ts`): si somma alle pose con un peso
  che va a zero appena la camera comincia a scendere, quindi dal primo capitolo in poi fermandosi tutto resta fermo
  (si muove solo la luce che segue il puntatore).
- **Caricamento**: il codice della scena 3D (`Scene`, con three.js e React Three Fiber) parte con `import()` appena
  il modulo della pagina viene valutato, non dopo il primo render, e scende in parallelo all'avvio. Togliendo drei
  il pacchetto della scena è passato da 627 a 555 kB (da 172 a 147 kB compressi). Gli scatti di prodotto (quattro
  render sincroni) si fanno 2,2 s dopo l'apertura in un momento di calma (`requestIdleCallback`), il canvas della
  giostra si prepara dopo 3,4 s: la prima fascia di colore non perde fotogrammi. Prima del JavaScript i testi dei
  capitoli e del finale sono nascosti (`.stage[data-armed]`), così il primo fotogramma è già quello giusto.
  Misure sull'URL pubblico con rete 4G lenta simulata (1,6 Mbit/s, 150 ms), telefono 390×844, GPU software:
  versione precedente, schermata bianca con la lineetta fino a 5,9 s; versione nuova, titolo e anelli a 0,9 s,
  coperchi al posto esatto a 3,1 s, 3D pronto a 5,6 s. Il guadagno grosso è che la hero si vede da subito; il tempo
  fino al 3D con la GPU software è dominato dalla compilazione degli shader, su una GPU vera è molto più breve.
  Le lattine fuori scena sono parcheggiate lontano, non spente: così gli shader si precompilano tutti.
- **Passaggi di colore a registro con le lattine**: cinque livelli CSS con `clip-path` (cerchio, `inset`, poligono).
  I punti di aggancio (base, punto d'urto, linea di taglio) sono proiettati sullo schermo a ogni frame e lo sfondo
  viene ridisegnato dentro il frame della scena, non in un ticker separato: lattine e colore cambiano nello stesso fotogramma.
- **Il taglio** usa un piano di taglio per materiale (`clippingPlanes`): PINE e DUSK stanno nello stesso punto con la
  stessa posa, una visibile da un lato del piano e l'altra dall'altro. Il piano passa per l'occhio della camera e per
  la linea disegnata sullo schermo, quindi il bordo sulla lattina e quello sullo sfondo sono la stessa retta.
- **Il pavimento** è un secondo piano di taglio a quota zero: BLAZE affonda e riemerge senza geometria aggiuntiva.
- **Ombre analitiche**, niente shadow map. L'ombra di un cilindro sotto una luce direzionale è una capsula
  (i cerchi di base e cima proiettati a terra, uniti): si calcola per pixel nel fragment shader del pavimento,
  con l'altezza della sola parte che sporge. Bordo senza rumore, penombra che cresce con la distanza.
  Limite accettato: una lattina non riceve l'ombra di un'altra. Le ombre partono dall'asse vero della lattina (anche
  inclinata) e nella vista dall'alto vengono da un punto (la lampada): la capsula va dal piede alla proiezione del
  coperchio dal punto luce e si allarga in cima. Sole e lampada si mescolano con il peso della vista dall'alto.
- **Fasce di colore**: disegnate nello stesso shader del pavimento, sotto le ombre, con bordo netto (`fwidth`) e il
  colore CSS del gusto; sono sul pavimento, quindi in prospettiva quando la camera comincia a scendere.
- **Scatti di prodotto**: `Scene/Packshots` fa avanzare la scena di un frame per lattina in posa da catalogo
  (`shot` in `lib/fx`), copia il canvas in un'immagine WebP in memoria e poi rende un frame normale; avviene tutto
  in un solo passaggio sincrono, quindi sullo schermo non si vede.
- **Scheda prodotto**: tre gruppi di livelli HTML (retro con colore e nome, fronte con i testi, barra) più un
  secondo canvas in mezzo. Il taglio è un numero solo (`sheetFx.s`): da quello si ricavano la linea sullo schermo,
  i `clip-path` dei livelli e i piani di taglio delle due lattine, che passano per l'occhio della camera come nel
  taglio dell'esperienza. I ritagli CSS si scrivono dentro il frame del canvas, quindi colore, testo e lattina
  cambiano nello stesso fotogramma. Senza WebGL il taglio lavora solo sui livelli HTML e al posto della lattina
  resta il numero in contorno.
- **Due canvas, una sola copia dei dati**: geometrie ed etichette sono in cache a livello di modulo; il canvas della
  scheda le riusa, carica la propria copia sulla GPU, si scalda con due frame a vuoto quando il palco è pronto e poi
  resta fermo (`frameloop="never"`) finché la scheda non si apre. A scheda aperta è il palco a fermarsi.
- **Accessibilità della scheda**: `role="dialog"` con `aria-modal`; la pagina sotto diventa `inert` e non scorre;
  il fuoco va alla chiusura e, chiudendo, torna al pulsante da cui si era partiti; `Esc` chiude, `←` `→` cambiano
  birra; il profilo di gusto ha il valore in testo per i lettori di schermo; bersagli da almeno 44 px.
- **Registro tra 3D e pagina nel finale**: la distanza della camera è calcolata sull'aspetto dello schermo, così ogni
  lattina cade al centro del proprio quarto e poco sopra la fascia nera, su qualsiasi formato.
- **Palco sticky**: i primi 900vh sono l'esperienza; alla fine il palco scorre via con il resto della pagina. Quando
  è fuori schermo il canvas smette di renderizzare (`frameloop="never"`).
- Curva tonale neutra (`NeutralToneMapping`) e luci contenute: il colore del corpo resta vicino a quello dello sfondo.
- Mobile: texture delle etichette a metà risoluzione, meno segmenti, stessa regia con inquadrature ricalcolate
  per lo schermo verticale; la gamma diventa una colonna di quattro schede aperte; menu a tutto schermo.
- Con `prefers-reduced-motion` la lampada resta ferma (niente fasce, salti, pendolo, inseguimento del puntatore) e
  si fermano la parallasse, l'inclinazione verso il puntatore, gli ingressi delle sezioni,
  l'ondeggiare della lattina nella scheda e l'animazione del taglio (la scheda si apre e cambia subito).

## Riuso su un birrificio vero

L'impianto è pensato per essere rigiocato su un marchio reale. Cosa si tocca, in ordine:

1. **`src/lib/flavours.ts`**: è l'unica fonte dei dati di prodotto (nome, stile, gradazione, note, descrizione, IBU,
   luppoli, servizio, abbinamenti, profilo, allergeni, due colori). Esperienza, gamma, scheda e footer leggono da lì.
   Il numero di birre è `COUNT`: con un numero diverso da quattro vanno riviste la coreografia (`lib/choreo.ts`, un
   gesto per birra), le strisce del poster e la griglia della gamma.
2. **`src/lib/label.ts`**: la grafica dell'etichetta è disegnata da codice. Con le etichette vere del birrificio si
   sostituisce il disegno con le loro immagini stese sulla stessa mappa (colore + finiture), oppure si ricostruisce la
   lattina dalla foto con la skill `img2threejs`. Formato diverso (33 cl, bottiglia): `src/lib/canGeometry.ts`.
3. **Palette e font**: `@theme` in `src/app/globals.css`, più i colori per birra in `flavours.ts`. Servono colori di
   fondo abbastanza chiari da reggere il testo nero (contrasto da ricontrollare) o una variante a testo chiaro.
4. **Testi e sezioni**: `src/components/Sections.tsx` (storia, processo, taproom, footer), `SiteHeader.tsx`,
   i claim in `TypographyOverlay.tsx`, titolo e descrizione in `src/app/layout.tsx`.
5. **CTA**: qui portano a sezioni della pagina; per un marchio reale vanno collegate ai canali veri (shop, prenotazione,
   mappa) secondo `docs/BRIEF.md` §12.2, e la `concept-note` del footer cambia di conseguenza.

Per un marchio reale **nessun dato si inventa**: stili, gradazioni, IBU, luppoli, allergeni, indirizzo e orari devono
arrivare dal committente o da fonti verificabili, e la voce `Contains` diventa un'informazione di legge da far
confermare al birrificio. Il nuovo sito nasce come `sites/<slug>/` con il suo README, copiando questa cartella.

## Checklist

Dalla settima richiesta:

- [x] Niente schermata di caricamento: la hero è visibile da subito e il caricamento si legge nei quattro coperchi
- [x] Caricamento più rapido: codice 3D scaricato prima e più leggero, lavori non urgenti rimandati
- [x] Vista dall'alto animata: lampada che oscilla, fasce di colore che passano a terra, salti e giri
- [x] Il mouse sposta la luce in modo evidente: ombre a raggiera, lattine piegate verso la luce, alone, riflessi;
      nei capitoli il sole segue il puntatore molto di più
- [x] Variante touch (dito appoggiato), movimento ridotto, nessun cambiamento alla regia dello scroll

Dalla sesta richiesta:

- [x] Nuova sezione a metà pagina con tutte e quattro le lattine in 3D
- [x] Animata dallo scroll: il piatto passa per le quattro lattine, con il taglio sul colore a registro con la rotazione
- [x] Interattiva con mouse e dito: trascinamento con inerzia e scatto, tocco per portare avanti una lattina,
      tocco sulla lattina davanti per aprire la scheda, frecce anche da tastiera
- [x] Funziona senza WebGL e con movimento ridotto; renderizza solo quando è in vista

Dalla quinta richiesta:

- [x] Effetti GSAP nelle sezioni sotto l'esperienza, scelti dal catalogo `docs/gsap` (013, 018, 024, 027, 046) più
      tre effetti propri (colore che allaga i passi, bordi inclinati, numeri che contano)
- [x] Funzionano con il dito: tutti legati allo scroll o continui, nessuno dipende da mouse, hover o rotellina
- [x] Mobile non più statico: mazzo di schede nella gamma, lattine che entrano, fascia sempre in movimento,
      processo a colori
- [x] Solo `transform` e `opacity`; con `prefers-reduced-motion` nessun effetto e nessun testo nascosto

Dalla quarta richiesta:

- [x] Scheda prodotto per ognuna delle quattro birre, a tutto schermo sul colore della birra
- [x] Si apre con il taglio (e con lo stesso taglio cambia birra e si chiude), a registro su colore, testi e lattina 3D
- [x] Miglioramenti nella stessa direzione: poster finale cliccabile con lattina che si alza, lattina 3D viva anche
      fuori dall'apertura (trascinamento), indirizzo per ogni scheda, CTA della scheda che taglia sulla taproom
- [x] Impianto riusabile: dati in un solo file, note di riuso nel README

Dalla terza richiesta:

- [x] Passaggio da una lattina all'altra più spettacolare: tre cambi diversi (urto, martello, taglio) al posto dello scorrimento laterale
- [x] Altre sezioni dopo l'esperienza: storia, gamma, fascia, processo, taproom, footer
- [x] Aspetto da marchio reale: intestazione con navigazione, schede prodotto, orari, piede di pagina; dichiarato come concept nel footer

Dal secondo prompt:

- [x] Più pulito, nessuna esplosione, nessuna particella
- [x] Quattro lattine diverse di una stessa collezione
- [x] Sfondo piatto che cambia colore
- [x] Tutto in 3D con Three.js, con ombre
- [x] Nessun video, nessun Higgsfield (anche le immagini della gamma escono dal modello 3D)
- [x] Un'idea da "wow" allo scroll

Dal primo prompt, dove ancora valido:

- [x] La lattina è realmente tridimensionale (profilo tornito, base concava, spalla, aggraffatura, linguetta, rivetto)
- [x] Lo scroll controlla tutte le trasformazioni principali e lo scroll inverso funziona (verificato)
- [x] La camera si muove in continuità (un solo percorso interpolato, nessun taglio)
- [x] Interazioni: parallasse della camera, lattina che si inclina, luce e ombre che seguono il puntatore, CTA magnetica
- [x] Fallback senza WebGL (poster tipografico, sezioni complete, numeri al posto degli scatti) e `prefers-reduced-motion`
- [x] Zero errori in console e zero 404 sulla build, desktop e mobile
- [ ] 60 FPS su hardware reale: **non misurato** (vedi sotto)

## Stato e note

- **Stato**: online su Netlify (progetto `wildhop-3d-concept`, siteId `e5a974b6-6289-47f3-a053-c607bea9efe7`).
  Netlify riceve i sorgenti ed esegue `npm run build` (vedi `netlify.toml`, pubblica `out/`).
  Ogni versione ha sostituito la precedente sullo stesso indirizzo; le precedenti restano tra i deploy di Netlify e
  nella cronologia git (prima versione `87b61fb`, seconda `db051a0`).
- **URL**: https://wildhop-3d-concept.netlify.app
- **Verifiche eseguite** (Chromium headless con GPU software, build in `out/`):
  screenshot dei tre cambi fotogramma per fotogramma e di tutte le sezioni a 1440×900 e 390×844, guardati uno per uno;
  scroll reale in avanti fino in fondo, all'indietro a metà e fino a zero su entrambi i formati (stato della regia e
  ritagli dello sfondo identici all'andata e al ritorno); linea del taglio a registro tra lattina e sfondo sotto scroll reale;
  navigazione dall'intestazione, menu mobile, CTA; canvas fermo a palco fuori schermo; apertura della gamma al passaggio
  del mouse; fallback senza WebGL con movimento ridotto (nessun testo nascosto); nessun errore in console, nessun 404.
  **Scheda prodotto**: apertura dal poster e dalla gamma, cambio con frecce, strisce e indice, trascinamento,
  chiusura con `Esc`, CTA verso la taproom, con il taglio fermato a più punti e ogni screenshot guardato, a 1440×900,
  1280×720, 390×844 e 360×640; fuoco (alla chiusura all'apertura, alla stessa freccia dopo un cambio, al pulsante di
  partenza alla chiusura), pagina `inert` e indirizzo `#birra` controllati a ogni passo; scheda senza WebGL e con
  movimento ridotto. Dopo ogni deploy scroll, navigazione, CTA e scheda sono stati riprovati sull'URL pubblico.
  **Effetti delle sezioni**: scroll a piccoli passi con uno screenshot ogni 0,4 schermi a 390×844 e 360×640
  (schede più alte dello schermo) e ogni 0,5 a 1440×900, guardati uno per uno; con la tastiera, il fuoco su un
  pulsante di una scheda coperta la riporta in vista e la scheda prodotto si apre e si chiude da lì; con movimento
  ridotto schede non agganciate, nessuna lettera spostata, nessun elemento nascosto.
  **Giostra**: a 1440×900, 390×844 e 360×640, screenshot guardati a ogni sosta e a metà dei passaggi; trascinamento
  con il mouse e swipe con eventi touch veri (lento e lanciato), frecce, tocco sulla lattina laterale (viene davanti)
  e su quella davanti (si apre la scheda, alla chiusura il fuoco torna su `SPEC SHEET +`); senza WebGL e con
  movimento ridotto, da tastiera, nessun errore in console.
  **Caricamento e apertura** (settima richiesta): tempi misurati con rete lenta simulata sulla versione precedente
  pubblicata e su quella nuova; fotogrammi del caricamento ogni 0,25–0,5 s a 1440×900 e 390×844 e pagina con
  JavaScript disattivato a 1440×900, 390×844 e 1920×820 (anelli al posto giusto, nessun testo del finale);
  dieci fotogrammi dell'animazione autonoma; puntatore in cinque punti (ombre, inclinazioni, alone); dito appoggiato
  e rilasciato su 390×844 con eventi touch veri; capitoli con il puntatore a sinistra e a destra (ombre e lattina
  si girano); movimento ridotto (lampada ferma, nessuna fascia) e senza WebGL (disegni nascosti, key visual finale);
  nessun errore in console. Video dell'apertura registrato e guardato.
- **Non verificato**: frame rate su GPU reale e resa su dispositivi fisici. L'ambiente di lavoro ha solo una GPU
  software. La scena è leggera (quattro lattine, un pavimento, nessuna shadow map, nessun post-processing) e il DPR
  è adattivo, ma i 60 FPS restano un obiettivo di progetto, non una misura.
- **Limiti noti**: durante un taglio della scheda `Esc` e le frecce aspettano che finisca (meno di un secondo);
  la scheda tiene aperto un secondo contesto WebGL, fermo finché è chiusa.
  Nel mazzo di schede su mobile una scheda coperta non è più raggiungibile col dito finché non si torna indietro
  (con la tastiera il fuoco la riporta in vista). La fascia è l'unico elemento che si muove da solo, e solo
  quando è in vista.
  La giostra apre un terzo contesto WebGL; renderizza solo con la sezione in vista e la scheda chiusa, e a quel
  punto il palco in apertura è fermo (fuori schermo). Nella giostra le lattine non si toccano tra loro (nessuna
  fisica: è una regia, non una simulazione).
  Nella vista dall'alto una lattina inclinata o in volo mostra il fianco accanto al coperchio: in un fotogramma
  fermo può sembrare doppia, in movimento si legge come un salto. Prima del JavaScript gli anelli sono messi da una
  formula CSS su tre gamme di formato; ai formati di confine (circa 3:4) sono un po' fuori posto finché il codice
  non parte, cioè per pochi decimi di secondo.
  Sull'URL pubblico Netlify inietta in basso a destra il proprio riquadro `Powered by Netlify` (non è nel codice del
  sito): per questo su mobile precedente/successiva non stanno in fondo allo schermo ma nella fascia sotto la lattina.
  Le lattine non si fanno ombra tra loro (ombre analitiche, solo a terra). Il bordo dei piani di
  taglio non ha antialias proprio (a DPR 2 non si nota). Saltando con il menu da un capo all'altro della pagina,
  l'esperienza viene attraversata in un istante: è voluto, il salto è diretto.
- **Autovalutazione** (1–10): pulizia 9 · leggibilità 9 · impatto visivo 9 · originalità 9 · fedeltà al brief 9 ·
  lattine 8,5 · regia della camera 8,5 · sezioni del sito 9 · scheda prodotto 9 · giostra 9 · caricamento 9 ·
  apertura e puntatore 9 · mobile 9 ·
  prestazioni n.d. (non misurate) · complessiva 9. Punto più debole: storia e taproom sono ancora solo
  tipografia e colore; su un marchio vero lì andranno fotografie o riprese del birrificio. La fluidità del mazzo
  di schede, della fascia e della giostra (quattro lattine 3D) su un telefono vero va guardata dal vivo.
