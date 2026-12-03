# Immersive Web Experiences — collezione di 10 brand immaginari

Prompt del committente (30/11/2026), riportato testuale. Vale per i siti `vertex`, `aurea`, `noir27`, `brutal`,
`gravity`, `cacao72`, `abyss`, `chronos`, `forma`, `voltx`. Ogni `sites/<slug>/README.md` riprende la propria categoria.

## Differenze rispetto alla prima collezione

- **Brand immaginari**: qui identità, prodotti e nomi sono inventati per scelta del committente ("completa libertà creativa").
  Non si inventano però clienti reali, certificazioni, premi o risultati commerciali. Nessun logo o sito ufficiale da usare.
- **Concept-note**: "Brand immaginario. Concept creativo dimostrativo: nomi, prodotti e dati sono di fantasia."
  Nessun link verso il portfolio (`docs/BRIEF.md` §10).
- **CTA**: coerenti col settore, ma non portano a un servizio reale: aprono un `<dialog>` che spiega che è un concept.
  Nessun form, nessun dato raccolto.
- **Stack**: il prompt elenca Next.js/TypeScript/Tailwind/React Three Fiber tra le opzioni; per la regola della repo
  (HTML/CSS/JS statici, nessun build step, ogni cartella pubblicabile da sola) si usano Three.js, GSAP, ScrollTrigger,
  Lenis, WebGL e Canvas, che sono nella stessa lista.
- **Immagini**: `gpt_image_2_6_flare` su Higgsfield. La modalità gratuita richiesta non è disponibile sull'account
  (`unlim.available = false`): le immagini sono state generate a credito (2,25 crediti l'una, high 2K).
- **Video**: MAGI-2, un solo master video da 12 s per brand (30 crediti), piano sequenza, start frame + end frame
  progettati come la stessa ripresa più avanti nel tempo. Prompt in `sites/<slug>/README.md`.

## Testo originale (non modificare)

> IMMERSIVE WEB EXPERIENCES — CREATIVE STUDIO
>
> Agisci come un team creativo internazionale specializzato in Art Direction, Creative Development, CGI, Motion Design, generative AI, WebGL e Digital Experiences di livello Awwwards, FWA e CSS Design Awards.
>
> Il tuo obiettivo è progettare e sviluppare 10 siti web indipendenti per 10 brand immaginari, appartenenti a settori commerciali differenti.
>
> Non realizzare semplici landing page con animazioni decorative. Crea esperienze digitali straordinarie, cinematografiche, immersive e interattive, capaci di sorprendere immediatamente l'utente e dimostrare a potenziali clienti le possibilità delle nuove tecnologie web.
>
> Hai completa libertà creativa nella definizione dei brand, dei prodotti, dell'identità visiva, delle ambientazioni e della narrazione.
>
> 01 — Categorie e concept creativi
>
> 1. VERTEX — Costruzioni
>
> Concept: Building the Impossible
>
> Un terreno completamente vuoto, immerso in un paesaggio monumentale. La terra si apre, emergono le fondamenta, strutture metalliche si sollevano dal sottosuolo, colonne e travi si assemblano nello spazio, i piani crescono verticalmente, migliaia di pannelli di vetro si agganciano alla struttura.
>
> La telecamera ruota intorno all'edificio mentre questo prende vita, trasformandosi in un capolavoro architettonico futuristico.
>
> L'illuminazione passa gradualmente dall'alba alla sera. Nell'ultimo frame l'edificio è completo, illuminato e circondato da una città contemporanea.
>
> 2. AUREA — Immobiliare di lusso
>
> Concept: Beyond the Ordinary
>
> Un'isola rocciosa affacciata sul Mediterraneo. La roccia si trasforma progressivamente in una residenza monumentale dalle forme organiche, con terrazze sospese, piscine a sfioro e grandi superfici vetrate.
>
> La telecamera si avvicina alla struttura, attraversa fluidamente una vetrata, percorre gli interni e raggiunge una terrazza panoramica affacciata sul mare al tramonto.
>
> L'intera esperienza deve sembrare un viaggio dentro un sogno architettonico.
>
> 3. NOIR 27 — Profumeria
>
> Concept: The Birth of a Scent
>
> Nel buio assoluto, una goccia di essenza rimane sospesa. La telecamera entra nella goccia e scopre un universo microscopico di petali, spezie, legni preziosi e particelle luminose.
>
> Gli ingredienti si fondono in una scultura liquida che assume progressivamente la forma di un flacone di profumo.
>
> Il vetro si solidifica, il tappo si assembla e il prodotto emerge da una superficie nera riflettente.
>
> Estetica luxury, sensoriale, sofisticata.
>
> 4. BRUTAL — Smash Burger
>
> Concept: Controlled Chaos
>
> Un hamburger sospeso nel vuoto esplode in una sequenza spettacolare di ingredienti.
>
> La telecamera attraversa la carne mentre cuoce, il formaggio fuso si espande come un'onda, le salse disegnano traiettorie nello spazio, il pane ruota e gli ingredienti si ricompongono violentemente.
>
> Il risultato finale è uno smash burger monumentale, iperrealistico, irresistibile.
>
> Estetica urbana, tipografia aggressiva, energia estrema.
>
> 5. GRAVITY — Sneakers
>
> Concept: Defy Physics
>
> Una sneaker fluttua in un ambiente futuristico a gravità zero.
>
> La scarpa si disintegra in tessuti, fibre, cuciture, componenti e materiali. La telecamera attraversa la struttura interna della suola, mentre i componenti si trasformano in geometrie dinamiche.
>
> Tutto si ricompone dando vita a una sneaker dal design radicale, che accelera nello spazio lasciando una scia luminosa.
>
> Estetica sportiva, tecnologica, sperimentale.
>
> 6. CACAO 72 — Cioccolato
>
> Concept: The Dark Matter
>
> Una fava di cacao monumentale si apre davanti alla telecamera.
>
> Al suo interno nasce un universo di particelle, frammenti di cacao e cioccolato liquido. La telecamera attraversa una cascata di cioccolato, entra in un vortice viscoso e segue la materia mentre si solidifica formando una tavoletta perfetta.
>
> Il packaging si materializza intorno al prodotto.
>
> Estetica premium, macrofotografia, materiali estremamente realistici.
>
> 7. ABYSS — Nautica
>
> Concept: Born from the Ocean
>
> La telecamera viaggia sotto la superficie dell'oceano, tra correnti, bolle e raggi di luce.
>
> Dal fondale emerge una struttura metallica che si trasforma nello scafo di uno yacht futuristico. I componenti si assemblano mentre l'imbarcazione risale verso la superficie.
>
> Lo yacht rompe la superficie dell'acqua, emerge completamente e accelera verso l'orizzonte.
>
> L'ultimo frame mostra l'imbarcazione in mare aperto, con una prospettiva cinematografica monumentale.
>
> 8. CHRONOS — Orologeria
>
> Concept: Inside Time
>
> Un singolo ingranaggio dorato ruota nel buio.
>
> La telecamera entra nel meccanismo e attraversa un universo di ruote dentate, molle, rubini, viti e componenti microscopici.
>
> Centinaia di elementi si assemblano con precisione meccanica, formando un movimento complesso. La cassa si chiude, il quadrante emerge e il vetro si solidifica.
>
> L'orologio completo appare sospeso in un ambiente nero, elegante e senza tempo.
>
> 9. FORMA — Arredamento e design
>
> Concept: Space Becomes Art
>
> Uno spazio architettonico completamente vuoto, bianco e infinito.
>
> Dal pavimento emergono forme geometriche che si trasformano in materiali naturali: marmo, legno, tessuti, metallo e vetro.
>
> Gli elementi si modellano nello spazio dando vita a poltrone, tavoli, lampade e complementi di design.
>
> L'ambiente si costruisce intorno alla telecamera fino a diventare un interno architettonico straordinario, caldo e sofisticato.
>
> 10. VOLT X — Mobilità elettrica
>
> Concept: Engineered from Energy
>
> Un impulso elettrico attraversa un ambiente industriale futuristico.
>
> Particelle metalliche, fibre di carbonio, batterie, circuiti e componenti meccanici vengono attratti da un campo energetico e iniziano ad assemblarsi.
>
> Una motocicletta elettrica dal design radicale prende forma davanti alla telecamera.
>
> I sistemi luminosi si accendono, le ruote iniziano a girare e la moto accelera attraversando un tunnel futuristico.
>
> 02 — Generazione delle immagini
>
> Utilizza gpt 26 flare (modalita gratuit)a per definire la direzione artistica e generare le immagini di riferimento di ogni esperienza.
>
> Per ciascun brand crea:
>
> - Identità visiva originale.
> - Design del prodotto.
> - Materiali e texture.
> - Ambientazione cinematografica.
> - Frame iniziale.
> - Frame finale.
> - Eventuali frame intermedi di riferimento, esclusivamente per garantire coerenza visiva.
>
> Ogni immagine deve avere qualità pubblicitaria internazionale, composizione cinematografica, illuminazione professionale e materiali estremamente realistici.
>
> Evita qualsiasi estetica generica riconducibile a immagini AI di bassa qualità.
>
> Mantieni coerenza assoluta tra prodotto, geometrie, colori, materiali, ambientazione e illuminazione.
>
> 03 — Generazione dei video
> Magi-2 su higgsfield (max 30 crediti a video)
> Questa è la parte più importante dell'intero progetto.
>
> Per ogni categoria devi scrivere UN SOLO MASTER VIDEO PROMPT, autonomo, estremamente dettagliato e ottimizzato per il modello di generazione video selezionato.
>
> Ogni prompt deve descrivere una sequenza cinematografica continua di 10–12 secondi, specificando:
>
> - Soggetto principale.
> - Ambientazione.
> - Composizione iniziale.
> - Movimento della telecamera.
> - Trasformazioni progressive.
> - Comportamento dei materiali.
> - Dinamiche fisiche.
> - Illuminazione.
> - Ritmo della sequenza.
> - Composizione finale.
> - Continuità geometrica e temporale.
>
> Scrivi i prompt di generazione video in inglese, utilizzando terminologia cinematografica e CGI professionale.
>
> Ogni sequenza deve avere una struttura temporale precisa:
>
> 0–2 secondi: apertura visivamente magnetica.
>
> 2–5 secondi: inizio della trasformazione e movimento della telecamera.
>
> 5–9 secondi: sviluppo spettacolare dell'evento principale.
>
> 9–12 secondi: rivelazione finale del prodotto o dell'architettura.
>
> Non creare una raccolta di clip indipendenti da montare successivamente.
>
> Non utilizzare tagli di montaggio, cambi di scena improvvisi, dissolvenze o transizioni artificiali.
>
> L'intera sequenza deve sembrare un unico piano sequenza cinematografico.
>
> Se il modello non supporta la durata richiesta, utilizza la funzione di estensione del video originale, mantenendo la continuità del movimento, dell'ambiente e della telecamera.
>
> Non generare clip separate da assemblare manualmente.
>
> 04 — Qualità cinematografica
>
> Ogni video deve rispettare i seguenti standard:
>
> - Photorealistic CGI.
> - High-end commercial film quality.
> - Physically based rendering.
> - Cinematic volumetric lighting.
> - Global illumination.
> - Realistic reflections and refractions.
> - Premium material simulation.
> - Smooth continuous camera movement.
> - Consistent object geometry.
> - Temporal consistency.
> - Controlled depth of field.
> - Realistic motion physics.
> - No flickering.
> - No unintended morphing.
> - No random objects.
> - No abrupt transitions.
> - No generated text or watermarks.
>
> Progetta le composizioni tenendo conto della futura sovrapposizione di testi HTML, headline e call to action.
>
> 05 — Sviluppo web
>
> Realizza dieci siti indipendenti utilizzando le tecnologie più appropriate tra:
>
> - Next.js
> - TypeScript
> - Tailwind CSS
> - GSAP
> - ScrollTrigger
> - Three.js
> - React Three Fiber
> - WebGL
> - Canvas
> - Lenis
>
> Ogni sito deve avere:
>
> - Hero cinematografica fullscreen.
> - Sequenza video sincronizzata allo scroll.
> - Controllo bidirezionale della timeline.
> - Pinned sections.
> - Transizioni fluide.
> - Reveal tipografici.
> - Parallax multilivello.
> - Microinterazioni.
> - Navigazione premium.
> - Identità grafica originale.
> - Sezioni prodotto interattive.
> - Versione mobile dedicata.
> - Call to action coerenti con il settore.
>
> Non utilizzare lo stesso template grafico per tutti i brand.
>
> Ogni sito deve essere riconoscibile per tipografia, palette cromatica, composizione, ritmo, navigazione e linguaggio visivo.
>
> 06 — Integrazione video e scroll
>
> Il video non deve essere un semplice sfondo in autoplay.
>
> Lo scroll dell'utente deve controllare direttamente l'avanzamento della sequenza cinematografica.
>
> Quando l'utente scorre verso il basso, la trasformazione avanza.
>
> Quando torna indietro, la trasformazione si inverte.
>
> Valuta per ogni esperienza la soluzione migliore tra video scrubbing e sequenza di frame estratti dal video originale.
>
> Ottimizza il caricamento progressivo, la memoria, la fluidità, la compressione e le prestazioni sui dispositivi mobili.
>
> Prevedi una versione accessibile per gli utenti che preferiscono movimento ridotto.
>
> 07 — Processo produttivo
>
> Per ogni categoria:
>
> 1. Definisci brand e identità visiva.
> 2. Progetta il prodotto o l'architettura.
> 3. Definisci la direzione artistica.
> 4. Genera i riferimenti visivi con Midjourney.
> 5. Scrivi il master prompt video unico.
> 6. Genera la sequenza cinematografica continua.
> 7. Verifica la coerenza visiva del risultato.
> 8. Sviluppa l'esperienza web.
> 9. Integra la sequenza con lo scroll.
> 10. Verifica desktop, mobile, fluidità e prestazioni.
>
> Se una generazione non raggiunge lo standard qualitativo richiesto, migliorala prima di procedere.
>
> Non sostituire i video mancanti con stock footage o animazioni generiche. Non dichiarare completata una generazione che non è stata effettivamente eseguita.
>
> 08 — Obiettivo finale
>
> Realizzare dieci esperienze digitali che sembrino prodotte da uno studio creativo internazionale di altissimo livello.
>
> Ogni sito deve essere sufficientemente spettacolare da poter essere utilizzato come:
>
> - Portfolio commerciale.
> - Demo per acquisizione clienti.
> - Contenuto Instagram.
> - Presentazione durante eventi e fiere.
> - Case study creativo.
> - Candidatura a premi internazionali di web design.
>
> I brand sono immaginari e devono essere presentati come concept creativi, senza inventare clienti reali, certificazioni o risultati commerciali.
>
> Non limitarti a progettare siti belli.
>
> Crea esperienze che le persone abbiano voglia di mostrare ad altre persone.

## Nota sul punto 07.4 ("Midjourney")

Il punto 02 chiede GPT Image 2.6 Flare e il punto 07.4 cita Midjourney. Midjourney non è disponibile tra gli strumenti
della repo: i riferimenti visivi sono stati generati con `gpt_image_2_6_flare` su Higgsfield, come indicato al punto 02.

## Stato della produzione (30/11/2026)

| sito | settore | master video MAGI-2 (12 s, piano sequenza) | test-sites locale |
|---|---|---|---|
| `vertex` | costruzioni | OK al primo render | PASS desktop + mobile |
| `aurea` | immobiliare di lusso | OK al primo render | PASS desktop + mobile |
| `noir27` | profumeria | OK al primo render | PASS desktop + mobile |
| `brutal` | smash burger | OK al primo render | PASS desktop + mobile |
| `gravity` | sneakers | OK al primo render | PASS desktop + mobile |
| `cacao72` | cioccolato | OK al primo render | PASS desktop + mobile |
| `abyss` | nautica | v1 scartata (dissolvenza a 9,4 s), v2 OK | PASS desktop + mobile |
| `chronos` | orologeria | v1 scartata (numero "45" inciso nel frame), v2 OK | PASS desktop + mobile |
| `forma` | arredamento e design | OK al primo render | PASS desktop + mobile |
| `voltx` | mobilità elettrica | OK al primo render | PASS desktop + mobile |

- **Media generati**: 40 immagini `gpt_image_2_6_flare` high 2K (10 frame finali, 10 frame iniziali, 20 dettagli) e
  12 video MAGI-2 da 12 s (10 + 2 rigenerati). Costo da preventivo: 40 × 2,25 + 12 × 30 = 450 crediti.
- **Media derivati**: per ogni sito `hero.mp4` all-intra (scrub istantaneo nei due sensi), `hero-mobile.mp4` 3:4 per
  le viewport verticali, poster, keyframe e dettagli in webp/jpg. Script: `scripts/process-media.sh`, `scripts/encode-scrub.sh`.
- **Sviluppo**: un creative developer (subagente) per sito, sulla specifica di `sites/<slug>/README.md`; ogni README
  contiene storyboard, checklist verificata e autovalutazione.
- **Non verificato**: 60 fps e fluidità su hardware reale. In questo ambiente il 3D gira su GPU software (SwiftShader)
  con la macchina condivisa, quindi `scripts/perf.mjs` dà valori solo relativi. Da misurare su un laptop e un telefono veri.
- **Pubblicati** su Netlify il 30/11/2026: `https://<slug>-immersive-concept.netlify.app` (ID in `sites.json`); il Food Experience Lab
  li esclude (`collection: "immersive-10"`).
- **Vetrina della collezione**: `sites/immersive10/`, pubblicata su https://immersive-10-concepts.netlify.app
  (presenta i 10 siti e porta a ciascuno; dai siti non c'è alcun link verso la vetrina, come da `docs/BRIEF.md` §10).

## Esperienza v2 (dicembre 2026): loading, musica, media HD

Applicata ai 10 siti, a `gravity3d` e alla vetrina `immersive10`.

- **Loading**: ogni sito ha un loader di marca con avanzamento reale in byte (`preload()` in
  `shared/engine/experience.js`); il video hero arriva come URL blob, quindi lo scrub non attende la rete.
- **Ingresso**: a caricamento finito, "Entra con musica" / "Entra in silenzio" (l'audio parte solo dopo un gesto),
  poi un'uscita coreografata che passa alla hero. Con i test automatici (`navigator.webdriver`) si entra da soli.
- **Musica**: `media/music.mp3`, brani strumentali originali generati per ogni brand con ElevenLabs Music v2.5
  su Higgsfield (le fonti di musica libera non sono raggiungibili da questo ambiente). Loop con dissolvenza
  incrociata e -18 LUFS (`raw/music/loop.sh`); originali in `raw/music/`. Pulsante musica con stato salvato.
- **Media HD**: `scripts/encode-hd.sh <slug>` produce `media/hd/` (hero 1920 all-intra crf 20, mobile 1080×1440,
  poster e fermo finale ad alta qualità) e riscrive key/detail a piena risoluzione. Dopo l'ingresso
  `upgradeVideo()` sostituisce il video leggero con quello HD conservando il tempo.
