# VOLT X — Engineered from Energy

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità), `docs/BRIEF.md` (regole operative) e
> `docs/IMMERSIVE-10.md` (prompt completo della collezione e differenze: brand immaginari, CTA a `<dialog>`).

## Prompt del progetto

Categoria 10 del prompt "Immersive Web Experiences — Creative Studio" (testo completo in `docs/IMMERSIVE-10.md`):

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

## Dati del progetto

- **Brand**: VOLT X — brand immaginario di moto elettriche; il modello concept si chiama X-1. **Brand immaginario**: nomi, prodotti e dati sono di fantasia.
- **Settore** (`sector` in `sites.json`): `mobility`
- **Sito ufficiale**: nessuno (brand immaginario).
- **Pubblico / obiettivo**: Appassionati di moto e tecnologia: potenza, precisione, futuro.
- **Materiali**: generati con Higgsfield in `sites/voltx/media/` (`key-start`, `key-end`, `detail-1`, `detail-2`, `hero.mp4`,
  `hero-mobile.mp4`), originali in `raw/keyframes/`, `raw/details/`, `raw/videos/` (non versionati).
- **Informazioni verificate**: non applicabile. Vietato inventare clienti reali, certificazioni, premi o risultati commerciali.

## Concept

- **Idea portante**: Progettata dall'energia: un impulso elettrico attira la materia e la moto si assembla davanti alla camera, poi parte nel tunnel.
- **Prodotto eroe**: Superbike elettrica a monoscocca in carbonio grafite opaco, ruote senza mozzo con anelli ultravioletti, faro a lama LED bianco.
- **Processo raccontato dallo scroll**: Impulso nel tunnel → campo energetico che attira particelle, carbonio, batterie, circuiti → assemblaggio → accensione luci → accelerazione.
- **Particelle**: Nuvola di particelle metalliche (fino a 20.000 su desktop, un terzo su mobile).
- **Morphing / trasformazione**: Particelle che dalla nuvola caotica si dispongono nella silhouette della moto (posizioni campionate da una forma procedurale: ruote, monoscocca, batteria); archi elettrici dinamici.
- **Palette e font**: graphite `#0B0C10` · ultraviolet `#8B2CFF` · plasma `#C9A6FF` · white `#F4F4F6`. Font: **Tomorrow** + **Martian Mono**.
- **Linguaggio visivo**: Oscilloscopio ed energia: linee d'onda, archi elettrici, scheda tecnica, numeri che si caricano, leggero jitter elettrico sui titoli.
- **Navigazione**: Barra in alto come indicatore di carica della batteria (0 → 100 % con lo scroll); CTA "Prenota un test ride".
- **Scena Three.js**: Campo di particelle che si assembla nella moto nella sezione pinnata, archi elettrici, anelli del tunnel che sfrecciano nel finale; modalità di guida (Eco / Sport / Volt) cambiano colore e intensità della scena.
- **Effetti GSAP dal catalogo** (`docs/gsap/README.md`): 046 letter_shuffle_reveal, 019 elastic_scroll_list, contatori, 010 horizontal_text_scroll.
- **Call to action**: Sì: "Prenota un test ride" (nav e finale), "Scheda tecnica" a metà. `<dialog>` concept.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`), 12 s, 1080p, `generate_audio: false`, 30 crediti.
- **Keyframe**: `gpt_image_2_6_flare` high 2K 16:9 (2,25 crediti l'uno). Prima il frame finale (design del prodotto),
  poi il frame iniziale generato con il finale come `image_references`, per coerenza di prodotto, set e luce.
- **Job Higgsfield**: start `bec6757a` · end `050c4bd0` · video `f3079a9a`.
- **Piano sequenza**: un'unica ripresa continua da 12 s che copre 0-2 / 2-5 / 5-9 / 9-12 s del prompt, nessun montaggio.
- **Nessun testo nei frame**.

Master video prompt (inglese, inviato a MAGI-2 con start frame + end frame):

```text
Single continuous shot, one uninterrupted 12-second take. No cuts, no transitions, no dissolves, no crossfades, no fades, no scene changes. Futuristic electric mobility commercial, photorealistic CGI, physically based rendering, volumetric haze, wet reflective floor. Same tunnel of dark graphite ribs for the whole clip. 0-2s: in the dark tunnel a bright ultraviolet-violet and white electric impulse arcs through the air like living lightning, illuminating floating metallic particles; the camera slowly circles. 2-5s: an energy field forms; metallic particles, carbon fibre shards, battery cells, circuit boards and mechanical parts are pulled toward the center from all directions and start to lock together in mid-air. 5-9s: a radical electric superbike takes shape in front of the camera: an angular matte graphite carbon monocoque assembles panel by panel around a glowing violet battery core, two hubless wheels form from rings of particles, suspension and frame click in place; the camera moves to a side three-quarter view. 9-12s: the lighting systems ignite: a thin white LED blade headlight and ultraviolet-violet rings inside the hubless wheels glow, the tunnel light rings switch on in sequence, the wheels start spinning and the motorcycle launches forward through the tunnel with light streaks and sparks trailing behind. Powerful, precise, electric rhythm, smooth continuous camera motion, consistent bike geometry, realistic physics, no flickering, no random objects. No text, no letters, no logos, no license plate, no watermark, no people.
```

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| hero | sequenza completa del concept | vedi sopra | 12,24 s | 30 | OK; a 2-4 s le luci del tunnel si spengono e si riaccendono a 9 s (stesso set, ripresa continua) | `media/hero.mp4` (16:9, all-intra 1280 px, 24 fps), `media/hero-mobile.mp4` (ritaglio centrale 3:4, 720×960, all-intra) |

- **Integrazione**: scrub di `currentTime` (video all-intra: ogni fotogramma è un keyframe, seek istantaneo in avanti e indietro).
  Su mobile verticale si usa `hero-mobile.mp4`. `prefers-reduced-motion`: niente scrub, si mostra `hero-end.jpg` con il testo.
- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero | 0-450vh pin | video scrub (12 s) | ENGINEERED FROM ENERGY, carica che sale | scarica elettrica |
| 2 | Impulso | 150vh | arco elettrico canvas | testo orizzontale gigante | — |
| 3 | Campo energetico | 350vh pin | particelle → moto | fasi | flash ultravioletto |
| 4 | Specifiche | normale | `detail-1/2` | dati concept dichiarati come tali | — |
| 5 | Modalità | normale | toggle che cambia la scena 3D | Eco · Sport · Volt | — |
| 6 | Finale | 100vh | `hero-end.jpg` | CTA | — |

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo nei frame)
- [x] Scena Three.js narrativa con camera movement
- [x] Parallax multilivello (≥ 3 piani)
- [x] Morphing
- [x] Transizioni non banali tra le scene
- [x] Reveal tipografici
- [x] Almeno una sezione pinned
- [x] Illuminazione dinamica e profondità
- [x] Effetti particellari
- [x] Microinterazioni (cursore, hover, puntatore)
- [x] Sezione prodotto interattiva
- [ ] 60 FPS desktop, fluidità dello scroll su mobile verificata, fallback senza WebGL — fallback senza WebGL verificato; i 60 fps non sono misurabili qui (GPU software su macchina condivisa, vedi note)
- [x] Caricamento ottimizzato e pesi entro i limiti
- [x] `prefers-reduced-motion`
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Stato e note

- Stato: **sviluppato, test locali OK** (`test-sites.mjs`: PASS, 0 errori, 0 404, 29 ScrollTrigger desktop e mobile).
- URL: https://voltx-immersive-concept.netlify.app
- File: `index.html`, `style.css`, `main.js` (regia), `scene.js` (Three.js), `arcs.js` (archi 2D e oscilloscopio).
  Derivati locali: `media/part-*.webp` (6 ritagli 480×600 da `key-end`, `detail-1`, `detail-2` per la lista componenti).

### Cosa c'è

| # | Sezione | Realizzazione |
|---|---|---|
| — | Loader | Cella di batteria con progresso reale (font + buffer del video hero, tetto 3,5 s); si chiude collassando in una linea, poi flash ultravioletto e wordmark che si "carica" a glifi casuali. |
| — | Nav | Barra-batteria a 20 celle che si carica 0 → 100 % con lo scroll (colore che segue la modalità di guida), tacche dei capitoli sulle posizioni reali (etichette anti-sovrapposizione), glow "carica completa" a fine pagina. Mobile: percentuale, CTA "Test ride", menu a tutto schermo con i capitoli. |
| 1 | Hero `#hero` | Pin 450vh, scrub di `currentTime` (un seek per frame, mai durante `seeking`, solo con l'hero attivo), `hero-mobile.mp4` in verticale. 4 blocchi di testo sulle fasi 0-0.17 / 0.17-0.42 / 0.42-0.75 / 0.75-1. HUD con fasi, timecode T+ e oscilloscopio che reagisce alla velocità di scroll; archi elettrici canvas vivi sopra il fulmine del video nella prima fase. Uscita: il video collassa in una linea d'oscilloscopio ("scarica"). |
| 2 | Impulso `#impulso` | 010 horizontal_text_scroll riscritto: "Energia che diventa forma" scorre in orizzontale (pin) e cavalca un'onda sinusoidale con tremolio elettrico; fulmine canvas che si intensifica; contatore di tensione concept. |
| 3 | Campo `#campo` | Pin 350vh, flash ultravioletto in ingresso. 20.000 particelle (6.600 su mobile) in ShaderMaterial: nuvola → orbite del campo energetico → silhouette di X-1 (ruote senza mozzo, monoscocca a guscio con pieghe, nucleo a celle, faro a lama, bracci, molla UV). Frammenti 3D istanziati (carbonio, celle, schede) illuminati da una PointLight che si muove, archi elettrici 3D, nucleo luminoso, riflesso sul pavimento bagnato, accensione, ruote che girano e anelli del tunnel che sfrecciano. Camera su CatmullRom (orbita → tre quarti → inseguimento basso). Passi e contatore "particelle agganciate". |
| 4 | Scheda `#specifiche` | 046 letter_shuffle_reveal (pin: "Energia misurata. Forma conseguente." a lettere in ordine casuale) con `detail-1/2` in parallasse a 3 piani (scroll + puntatore). 6 celle-contatore con barra a celle e tilt; dati dichiarati di fantasia; CTA "Scheda tecnica". 019 elastic_scroll_list: colonna infinita dei componenti che deriva da sola e si stira con la velocità di scroll (funziona anche col touch, perché legge lo scroll e non la rotella). |
| 5 | Modalità `#modalita` | Pin breve. Radiogroup Eco / Sport / Volt (frecce da tastiera) che cambia colore delle luci, intensità, archi, velocità ruote, jitter delle particelle, tunnel ed esposizione; readout con valori concept animati. Rotazione col trascinamento (mouse e touch con `touch-action: pan-y`), inerzia, 3 hotspot proiettati dai punti 3D. |
| 6 | Finale `#finale` | Maschera `clip-path: circle` che si apre come un faro, 3 piani (immagine, scie di luce, testo) in parallasse di scroll e puntatore; su mobile `detail-1.webp` verticale; CTA "Prenota un test ride". |

CTA (nav, scheda, finale) → `<dialog>` accessibile (focus su "Chiudi", Esc, clic sul fondo, focus restituito al pulsante, Lenis fermo).
Microinterazioni: cursore custom (anello "Ruota" sull'area di trascinamento), pulsanti magnetici, tilt e luce sulle celle, jitter elettrico su wordmark e titolo finale.
Reduced motion: niente pin/scrub/Lenis, `hero-end.jpg` al posto del video con il testo, frase e contatori già composti, 3D statico (moto assemblata e accesa).
Senza WebGL: `noWebGLFallback()`, `key-end.webp` nel campo e `detail-1.webp` nelle modalità (verificato con Chromium `--disable-webgl`).

### Verifiche eseguite

- `test-sites.mjs --only=voltx`: PASS desktop e mobile.
- `shots.mjs` desktop + mobile (18 inquadrature ciascuno) e scatti mirati delle transizioni (collasso dell'hero, flash, maschera finale),
  modalità Eco/Volt, hotspot, dialog, menu mobile, reduced motion, senza WebGL: controllati uno per uno.
- Nota per il test locale: lo scrub richiede un server con supporto `Range` (Netlify lo ha; `python3 -m http.server` no, il video resta fermo).
- `perf.mjs` (GPU software, macchina condivisa con load average ~30 su 4 core): 7.9 fps medi, valore non indicativo. Misura relativa per sezione:
  hero/impulso/scheda/finale 30-50 fps, sezioni 3D 4-5 fps; senza nessun oggetto 3D il canvas a tutto schermo resta a ~11 fps,
  quindi il costo è dominato dal rasterizzatore software. Ottimizzazioni fatte: riflesso su metà delle particelle, punti con falloff stretto,
  canvas degli archi a 0.36×, render spento fuori da campo/modalità, lavoro della scena sospeso quando non visibile.
  Da verificare su hardware reale: 60 fps desktop e fluidità dello scroll su un telefono vero.
- Peso: video hero 5,2 MB (mobile 4,1 MB), immagini ≤ 365 KB l'una, pagina desktop ~6,5 MB di media.

### Autovalutazione (BRIEF §8)

| Criterio | Voto |
|---|---|
| Impatto visivo | 9 |
| Originalità | 9 |
| Fedeltà al brand | 9 |
| Animazioni | 9 |
| Qualità media | 9 |
| Fluidità scroll | 8 (non misurabile su GPU reale qui) |
| Mobile | 9 |
| Prestazioni | 8 |
| Storytelling | 9 |
| Qualità complessiva | 9 |

Problemi aperti: fps reali da confermare su hardware; su mobile il ritaglio 3:4 del video nell'hero inquadra la moto da vicino (ruote fuori campo nelle fasi 3-4).

## Esperienza v2 (loading, musica, HD)

- **Loader**: cella a 10 segmenti che si carica con l'avanzamento reale in byte (`fetchBlob` di `_shared/engine/experience.js`:
  video hero leggero 720p/960p, poster HD, font, creazione della scena 3D), contatore 000-100 %, registro degli asset con MB scaricati,
  oscilloscopio a tutta larghezza che cresce con la carica, wordmark e riga di stato composti a glifi casuali. Il video finisce in
  memoria come URL blob (scrub fluido da subito). Timeout di sicurezza 12 s. Porta d'ingresso "Entra con musica / Entra in silenzio".
  Uscita coreografata: la cella si scarica in una linea, lo schermo si apre in due metà come un CRT e l'hero si apre dalla stessa linea;
  l'intro della hero parte solo a quel punto. Reduced motion: dissolvenza breve.
- **Musica**: `media/music.mp3` (originale, loop) a volume 0,45; pulsante "Audio" nella nav prima della CTA (solo barre su mobile);
  la musica si abbassa mentre il dialog concept è aperto.
- **HD**: dopo l'ingresso `upgradeVideo` sostituisce lo scrub con `media/hd/hero.mp4` (1920, all-intra) o `hd/hero-mobile.mp4`
  (1080×1440); poster HD; `hd/hero-end.jpg` nel finale e nel fallback reduced motion. `part-*.webp` rigenerati dagli originali
  (`raw/keyframes`, `raw/details`) alla risoluzione nativa del ritaglio (534-960 px di lato, webp q90). Anisotropia massima sulla
  texture del pavimento 3D.
- **Animazioni**: titoli delle fasi dell'hero a caratteri legati allo scrub, kicker di sezione che si compongono a glifi, titoli della
  scheda e delle modalità a parole, celle che entrano a cascata, finestra dei componenti che si apre.
- **Verifica**: `test-sites.mjs --only=voltx` PASS; screenshot Playwright desktop e mobile (loader al 35 % con rete rallentata, porta,
  uscita, hero, 6 punti di scroll); audio in riproduzione dopo "Entra con musica" e pulsante `is-on`, toggle che lo ferma,
  `video.dataset.hd === '1'`; reduced motion senza errori.
