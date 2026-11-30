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

- [ ] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo nei frame)
- [ ] Scena Three.js narrativa con camera movement
- [ ] Parallax multilivello (≥ 3 piani)
- [ ] Morphing
- [ ] Transizioni non banali tra le scene
- [ ] Reveal tipografici
- [ ] Almeno una sezione pinned
- [ ] Illuminazione dinamica e profondità
- [ ] Effetti particellari
- [ ] Microinterazioni (cursore, hover, puntatore)
- [ ] Sezione prodotto interattiva
- [ ] 60 FPS desktop, fluidità dello scroll su mobile verificata, fallback senza WebGL
- [ ] Caricamento ottimizzato e pesi entro i limiti
- [ ] `prefers-reduced-motion`
- [ ] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [ ] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Stato e note

- Stato: media pronti, sviluppo in corso.
- URL: non pubblicato.
- Autovalutazione: —
