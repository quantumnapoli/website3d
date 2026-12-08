# Prompt base — vale per tutti i siti

Questo è il prompt master del committente. Si applica a **ogni** sito della repo, di qualunque settore
(paninoteca, torrefazione, produttore di materassi, studio professionale, hotel, …).
Il prompt del singolo progetto (`sites/<slug>/README.md`) aggiunge brand, contenuti e concept: non abbassa mai questo livello.

## Testo originale (non modificare)

> Crea un sito web ultra-premium, cinematico e immersivo, con un'esperienza di scroll storytelling 3D spettacolare, ispirata ai migliori siti Awwwards.
> Genera un video di background cinematografico, fotorealistico e perfettamente integrato nel design, con animazioni sincronizzate allo scroll (scroll-driven video).
> Utilizza GSAP, ScrollTrigger, Three.js e WebGL per realizzare effetti incredibili: parallax multilivello, camera movement 3D, morphing, transizioni fluide, reveal tipografici e sezioni pinned.
> Ogni movimento dello scroll deve trasformare la scena, creando un'esperienza narrativa continua, con profondità, illuminazione dinamica, effetti particellari e microinterazioni sofisticate.
> Obiettivo: un'esperienza digitale WOW, memorabile e tecnicamente impeccabile, con animazioni a 60 FPS, caricamento ottimizzato, fallback mobile e un design che sembri realizzato dal miglior creative studio al mondo.

## Come si traduce in requisiti verificabili

Ogni sito deve soddisfare tutti i punti. A fine lavoro si spunta la lista nel README del progetto.

| Richiesta del prompt | Requisito concreto | Strumento nella repo |
|---|---|---|
| Ultra-premium, livello Awwwards | Regia propria per ogni sito, niente layout da template; tipografia e palette dal brand | `docs/BRIEF.md` §4 e §8 |
| Scroll storytelling 3D | Lo scroll è la macchina da presa: sequenza di scene, non una pagina di sezioni | timeline GSAP + `scrollProgress` |
| Video di background fotorealistico | Almeno un video generato (Higgsfield), fedele al prodotto reale, integrato nel design (niente riquadri) | `docs/BRIEF.md` §5, `scripts/process-media.sh` |
| Scroll-driven video | `currentTime` del video legato allo scroll, keyframe ogni 12 frame per uno scrub fluido | `scrubVideo` in `shared/engine/core.js` |
| Three.js / WebGL | Scena 3D che fa parte della narrazione (il prodotto o un suo elemento), non uno sfondo decorativo | `createStage`, `particles`, `textTexture` |
| Parallax multilivello | Almeno 3 piani di profondità che si muovono a velocità diverse (scroll e puntatore) | `data-parallax`, `pointer` di `createStage` |
| Camera movement 3D | La camera viaggia (dolly, orbit, crane) seguendo lo scroll | timeline sulla `camera` |
| Morphing | Almeno una trasformazione di forma: geometria, particelle che cambiano figura, SVG | shader / attributi morph / `docs/gsap` (es. 032, 046) |
| Transizioni fluide | Passaggi tra scene con wipe, maschere, zoom-through, cambi di colore pieno (non semplici fade) | ScrollTrigger + clip-path |
| Reveal tipografici | Split text, kinetic type, marquee coerenti col tono del brand | `data-split`, `autoReveal` |
| Sezioni pinned | Almeno una sezione pinnata con timeline in scrub | ScrollTrigger `pin` |
| Profondità e illuminazione dinamica | Luci che cambiano colore/intensità/posizione con lo scroll; fog, DOF, haze | luci Three.js animate |
| Effetti particellari | Particelle legate al tema (farina, vapore, chicchi, piume, polvere, scintille…) | `particles()` |
| Microinterazioni sofisticate | Cursore custom, hover magnetici, tilt, risposta al puntatore | `customCursor`, `docs/gsap` (es. 000, 039, 044) |
| 60 FPS | Nessun calo su desktop recente; geometrie e texture contenute, niente layout thrashing | DevTools Performance |
| Caricamento ottimizzato | Loader con progress reale, lazy loading sotto la piega, pesi entro i limiti del brief | `boot`, `docs/BRIEF.md` §4 |
| Loading e intro (sempre) | Loader a tema col brand con progresso reale; uscita con transizione di regia e intro d'ingresso spettacolare (titolo, effetto WebGL, header) | `README.md` § "Di base in ogni sito" |
| Musica (sempre) | Loop strumentale in `media/music.mp3`, mai in autoplay: parte con "Entra con il suono" o col pulsante audio | `shared/engine/audio.js`, `README.md` § "Di base in ogni sito" |
| Fallback mobile | Su mobile meno particelle, DPR ridotto, video scrub o poster; senza WebGL la pagina resta leggibile | `isMobile`, `noWebGLFallback` |
| Tecnicamente impeccabile | Nessun errore in console, nessun 404, `prefers-reduced-motion`, accessibilità | `scripts/test-sites.mjs`, `scripts/shots.mjs` |

## Adattamento al settore

Il settore cambia **il soggetto**, non il livello. Prima di scrivere codice si decide:
1. qual è il "prodotto eroe" che diventa protagonista 3D/video (il panino, il chicco di caffè, il materasso, …);
2. qual è il gesto o il processo che lo scroll racconta (la composizione, la tostatura, il riposo, …);
3. quale elemento diventa il sistema di particelle e quale la trasformazione (morphing).

Esempi di direzione (solo per capire il metodo, il concept vero sta nel README del progetto):
- **Paninoteca**: il panino esplode negli strati e si ricompone; particelle di briciole; luce calda da piastra.
- **Torrefazione**: il chicco verde attraversa la tostatura cambiando colore con lo scroll; fumo e aroma come particelle; la camera entra nella tazzina.
- **Materassi**: la camera scende nei materiali strato per strato (tessuto, memory, molle); il materasso respira e si deforma sotto un peso invisibile; luce che passa dal giorno alla notte.

## Regole sui video (valgono per ogni sito)

- **Generatore**: Higgsfield. **Modello di default: MAGI-2** (`magi_2`). Altri modelli solo se il progetto lo chiede
  o se MAGI-2 non rende (vedi `docs/BRIEF.md` §5).
- **Piano sequenza**: ogni video è un'unica ripresa continua, senza tagli, dissolvenze, fade o cambi di scena.
  Le trasformazioni avvengono fisicamente dentro la ripresa (il prodotto si scompone, cambia colore, si deforma),
  mai sfumando un'immagine in un'altra: con lo scrub una sfumatura resta a metà come immagine fantasma.
  Più clip dello stesso sito formano una catena continua (ognuna parte dall'ultimo fotogramma reale della precedente).
  Le transizioni tra scene del sito si fanno in HTML/WebGL, non nel video.
- **Agente dedicato**: i video li genera e li verifica il subagente `regista-video` (`.claude/agents/regista-video.md`),
  con il controllo automatico `scripts/check-video.sh` più la revisione del contact sheet.
- **Nessun testo nel video**: niente scritte, claim, numeri, loghi o watermark generati nei frame. Il testo
  del brand va sempre in HTML sopra il video, mai nel video. Se un frame generato contiene scritte, si scarta.
- **Desktop e mobile vanno verificati entrambi**, non solo il desktop. Su mobile si controlla in particolare
  che lo scrub del video e i movimenti della scena siano fluidi durante lo scroll (niente scatti, salti di
  fotogramma o ritardi rispetto al dito). Se mobile scatta, si riduce il video (risoluzione o frame) o si
  usa un poster con animazione leggera, senza tagliare l'esperienza.
- **Call to action**: non è obbligatoria. Si decide per ogni concept nel README del progetto (sì/no, testo,
  posizione, numero di CTA). Il finale può anche non avere un pulsante.

## Ordine di precedenza

1. `sites/<slug>/README.md`: prompt e dati del progetto (cosa raccontare e per chi).
2. Questo file: il livello di qualità e gli ingredienti obbligatori.
3. `docs/BRIEF.md`: regole operative, stack, asset, test, deploy.

Se il prompt di progetto chiede esplicitamente qualcosa di diverso (es. niente video), vince il prompt di progetto.
