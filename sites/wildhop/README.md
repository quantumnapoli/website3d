# WILD HOP — Break the ordinary

Hero experience 3D guidata dallo scroll per un birrificio artigianale immaginario. Non è un sito completo:
è una sola sequenza cinematografica in sei scene, pensata per una registrazione dimostrativa di circa 12 secondi.

> Valgono `docs/PROMPT-BASE.md` e `docs/BRIEF.md`, ma **questo prompt di progetto prevale** dove chiede altro
> (vedi "Deroghe alle regole della repo").

## Avvio

```bash
cd sites/wildhop
npm install
npm run dev        # sviluppo, http://localhost:3000
npm run build      # export statico in out/ (pubblicabile da sola su Netlify: vedi netlify.toml)
```

Strumenti di regia (non fanno parte dell'esperienza):

- tasto `R`, oppure `?rec=12` nell'URL: scorre la pagina da cima a fondo in 12 secondi, per registrare la demo;
- `?capture=1` + `window.__wildhop.seek(0..1)` / `.freeze(t)`: porta la timeline a un punto esatto (screenshot, render).

## Prompt del progetto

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
- **Pubblico / obiettivo**: mostrare in ~12 secondi di registrazione cosa può fare un sito fatto solo di elementi 3D.
- **Materiali forniti**: solo il prompt (nome, claim, palette, testi). Nessun file.
- **Informazioni verificate**: i soli testi del prompt. Sulla lattina e in pagina compaiono esclusivamente
  `WILD HOP`, `BREAK THE ORDINARY.`, `CRAFTED FOR THE BOLD.`, `CRAFT BEER / EST. 2026`, `NOT JUST BEER.`,
  `CRAFTED TO EXPLODE.`, `DISCOVER THE BREW`. Niente gradazione, formato, stile o indirizzi inventati.

## Deroghe alle regole della repo (decise dal prompt di progetto)

| Regola della repo | Qui | Perché |
|---|---|---|
| HTML/CSS/JS statici, nessun build step | Next.js 16 + TypeScript + React Three Fiber + Tailwind 4, con export statico (`out/`) | §11 del prompt |
| Almeno un video Higgsfield scroll-driven | Nessun video, nessuna immagine: tutto generato da codice | §1 del prompt |
| Motore condiviso `_shared/` | Non usato (stack diverso); niente `sync-shared` | conseguenza del §11 |
| `scripts/test-sites.mjs` / `shots.mjs` | Non applicabili a una build Next: le stesse verifiche sono state fatte con Playwright sulla build in `out/` | conseguenza del §11 |
| `concept-note` e CTA verso il sito ufficiale | Nessun footer; la CTA riporta all'inizio dell'esperienza | brand immaginario, §10 del prompt |

## Concept

- **Idea portante**: una sola materia che cambia stato senza mai staccare la camera: goccia → vortice →
  ingredienti → particelle metalliche → lattina → esplosione liquida → lattina ricomposta.
- **Prodotto eroe**: la lattina da 440 ml (proporzioni reali Ø 66 × 157 mm), interamente procedurale.
- **Processo raccontato dallo scroll**: la nascita della birra e della sua lattina, la rottura, la rinascita.
- **Particelle** (tre sistemi, tutti deterministici e reversibili):
  *golden dust* (punti che passano da una formazione all'altra), *liquid droplets* (gocce 3D istanziate),
  *metal fragments* (i frammenti sono il corpo stesso della lattina).
- **Morphing / trasformazione**: goccia → vortice (stessa mesh), pulviscolo → sagoma della lattina,
  frammenti → superficie continua, onda di birra deformata da noise nel vertex shader.
- **Palette e font**: palette del prompt. Display **Big Shoulders Display 900**, testi **Archivo** (variabile,
  larghezza estesa); entrambi installati da npm (`@fontsource`), nessuna CDN.
- **Call to action**: sì, una sola nel finale: `DISCOVER THE BREW →`. Non esistendo un sito del brand,
  riporta all'inizio dell'esperienza. Riempimento arancione e attrazione magnetica al passaggio del mouse.

## Video

Nessuno, per richiesta esplicita del prompt (§1). Non è stato usato Higgsfield né altro generatore.

## Storyboard

Timeline unica di 12 "secondi di regia" (= progress 0..1 dello scroll), definita in `src/lib/timeline.ts`.

| # | Scena | Timeline | 3D | Tipografia | Camera |
|---|---|---|---|---|---|
| 01 | The Spark | 0–2 | goccia dorata, pulviscolo, la goccia si apre in un vortice a nastri | `NOT JUST BEER.` attraversa lo schermo in profondità | dolly-in |
| 02 | The Ingredients | 2–4 | luppoli, malto e gocce escono a spirale dal vortice, orbitano, convergono | `CRAFTED TO EXPLODE.` (l'ultima parola esplode) | fly-through |
| 03 | The Can Is Born | 4–6 | ingredienti → metallo; il pulviscolo disegna la sagoma; base, cilindro, coperchio, linguetta, colori, logo | — | orbit |
| 04 | The Impact | 6–8 | rotazione rapida, impulso, giunzioni incandescenti, frammenti, onda di birra, gocce | — | avvicinamento, ingresso nell'onda |
| 05 | Rebirth | 8–10 | l'onda viene risucchiata, frammenti e gocce tornano a spirale, condensa, anello dorato | — | uscita dall'onda, orbit |
| 06 | Final Hero | 10–12 | fascio di luce, lenta rotazione | `WILD HOP` gigante dietro al prodotto, claim, sottotitolo, CTA | hero framing, leggero arretramento |

## Architettura

```
src/
  app/                  layout, pagina, CSS (Tailwind 4 + token del brand)
  components/
    ScrollExperience    timeline GSAP + ScrollTrigger (scrub), HUD, loader, fallback senza WebGL
    Scene               <Canvas>, rendering adattivo, bloom (solo desktop), precompilazione shader
    CameraRig           percorso continuo campionato dal tempo di regia + parallasse del puntatore
    BeerCan             corpo a frammenti, coperchio, linguetta, grafica, condensa
    LiquidWave          goccia/vortice, onda deformabile, velo d'immersione
    ParticleSystem      golden dust (Points) e liquid droplets (istanziate)
    Ingredients         luppoli e malto procedurali, istanziati
    Lighting            ambiente da studio generato da codice, luci dinamiche, fascio finale
    TypographyOverlay   testi HTML dietro e davanti al canvas, animati dalla stessa timeline
  lib/
    fx                  stato di regia condiviso (oggetto mutabile: nessun re-render durante lo scroll)
    timeline            le sei scene sulla timeline
    camera              keyframe e interpolazione monotona del percorso
    canGeometry         profilo della lattina, frammentazione, coperchio e linguetta
    label               grafica del packaging su CanvasTexture (base, logo, maschera delle finiture)
    glsl / patch        noise, shading del liquido, innesti negli shader PBR di three
```

Note tecniche:

- Lo stato della scena è una **funzione pura del progress**: per questo lo scroll inverso funziona senza logica dedicata.
- Il corpo della lattina è **sempre** la mesh a frammenti: a riposo combaciano in una superficie liscia,
  quindi non c'è nessuno scambio di modello tra lattina integra ed esplosa.
- Nessuna geometria viene ricostruita a runtime: tutte le traiettorie sono calcolate nei vertex shader.
- Unica animazione a tempo: il moto secondario (riflessi del liquido, scintillio, deriva del pulviscolo).
  Con `prefers-reduced-motion` viene fermata, insieme alla parallasse.
- Mobile: meno particelle, gocce e ingredienti, onda e frammenti meno densi, texture più piccola, niente bloom, DPR ≤ 1.5.

## Checklist

Dal prompt di progetto (§13):

- [x] La lattina è realmente tridimensionale (profilo tornito, base concava, spalla, aggraffatura, linguetta, rivetto)
- [x] Design credibile (stampa che segue la curvatura, lamina, vernice lucida a registro, alluminio spazzolato)
- [x] Le sei trasformazioni sono collegate, nello stesso spazio 3D
- [x] Lo scroll controlla tutte le trasformazioni principali
- [x] Lo scroll inverso funziona (verificato)
- [x] L'onda di birra è tridimensionale (mesh deformata nel vertex shader, la camera ci entra)
- [x] Le particelle reagiscono al mouse
- [x] La camera si muove in continuità (un solo percorso interpolato, nessun taglio)
- [x] Non sembra una demo basilare di Three.js
- [x] Mostrabile in una registrazione di circa 12 secondi

Da `docs/PROMPT-BASE.md`, dove applicabile:

- [ ] Video scroll-driven: **non applicabile** (escluso dal prompt)
- [x] Scena Three.js narrativa con camera movement
- [x] Parallax multilivello (testo dietro, scena 3D, testo e HUD davanti; parallasse del puntatore in profondità)
- [x] Morphing
- [x] Transizioni non banali tra le scene (nessuno stacco: la materia cambia stato)
- [x] Reveal tipografici
- [x] Sezione pinned (palco fisso per tutta la timeline)
- [x] Illuminazione dinamica e profondità
- [x] Effetti particellari
- [x] Microinterazioni (parallasse, magnete, luce che segue il puntatore, CTA magnetica)
- [x] Fallback senza WebGL (resta il key visual tipografico) e `prefers-reduced-motion`
- [x] Zero errori in console e zero 404 sulla build, desktop e mobile
- [ ] 60 FPS su hardware reale: **non misurato** (vedi sotto)

## Stato e note

- **Stato**: online su Netlify (progetto `wildhop-3d-concept`, siteId `e5a974b6-6289-47f3-a053-c607bea9efe7`).
  Netlify riceve i sorgenti ed esegue `npm run build` (vedi `netlify.toml`, pubblica `out/`).
- **URL**: https://wildhop-3d-concept.netlify.app
- **Verifiche eseguite** (Chromium headless con GPU software, build in `out/`):
  screenshot di tutte le scene a 1440×900 e 390×844; scroll reale in avanti, fermo a metà e all'indietro fino a zero
  su entrambi i formati; puntatore e hover della CTA; fallback senza WebGL; nessun errore in console, nessun 404.
  Dopo il deploy lo stesso test di scroll (avanti e indietro, desktop e mobile) è stato ripetuto sull'URL pubblico: nessun errore.
- **Non verificato**: frame rate su GPU reale e resa su dispositivi fisici. L'ambiente di lavoro ha solo una GPU
  software, quindi i 60 FPS sono un obiettivo di progetto (geometrie istanziate, traiettorie negli shader, DPR adattivo),
  non una misura.
- **Autovalutazione** (1–10): impatto visivo 9 · originalità 8,5 · fedeltà al brief 9 · animazioni 9 ·
  lattina 9 · esplosione liquida 8 · regia della camera 9 · mobile 7,5 · prestazioni n.d. (non misurate) ·
  complessiva 8,5. Punto più debole: l'onda vista da fuori, su mobile, è meno definita che su desktop.
