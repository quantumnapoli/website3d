# GRAVITY — Defy Physics

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità), `docs/BRIEF.md` (regole operative) e
> `docs/IMMERSIVE-10.md` (prompt completo della collezione e differenze: brand immaginari, CTA a `<dialog>`).

## Prompt del progetto

Categoria 5 del prompt "Immersive Web Experiences — Creative Studio" (testo completo in `docs/IMMERSIVE-10.md`):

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

## Dati del progetto

- **Brand**: GRAVITY — brand immaginario di sneaker sperimentali; il modello si chiama G-0. **Brand immaginario**: nomi, prodotti e dati sono di fantasia.
- **Settore** (`sector` in `sites.json`): `fashion`
- **Sito ufficiale**: nessuno (brand immaginario).
- **Pubblico / obiettivo**: Sneakerhead e pubblico sportivo-tech: sperimentazione, velocità.
- **Materiali**: generati con Higgsfield in `sites/gravity/media/` (`key-start`, `key-end`, `detail-1`, `detail-2`, `hero.mp4`,
  `hero-mobile.mp4`), originali in `raw/keyframes/`, `raw/details/`, `raw/videos/` (non versionati).
- **Informazioni verificate**: non applicabile. Vietato inventare clienti reali, certificazioni, premi o risultati commerciali.

## Concept

- **Idea portante**: Gravità zero: la scarpa si smonta in fibre e componenti, la camera attraversa la suola e tutto si ricompone in un lancio con scia luminosa.
- **Prodotto eroe**: Sneaker con tomaia in maglia ice-white, esoscheletro cromato cobalto, intersuola lattice che si accende arancio infrarosso.
- **Processo raccontato dallo scroll**: Scarpa sospesa → disassemblaggio → dentro il lattice della suola → ricomposizione → accelerazione con scia.
- **Particelle**: Fibre e pulviscolo in gravità zero (derivano lentamente, reagiscono al puntatore).
- **Morphing / trasformazione**: Tunnel lattice esagonale Three.js (InstancedMesh) che passa da griglia regolare a onda dinamica e si accende cella per cella.
- **Palette e font**: void navy `#050A1F` · cobalt `#1E3CFF` · ice `#EEF3FF` · infrared `#FF4D1A`. Font: **Unbounded** + **IBM Plex Mono**.
- **Linguaggio visivo**: HUD e telemetria: valori "0.00 g", griglia d'orizzonte, elementi che fluttuano lentamente, angoli tecnici, scie.
- **Navigazione**: Capsula flottante in basso al centro con indicatore g che cresce con lo scroll e voci della pagina; CTA "Pre-ordina" a destra della capsula.
- **Scena Three.js**: Volo nel lattice: camera che avanza sull'asse Z legata allo scroll nella sezione pinnata, celle che si accendono, morph griglia → onda; componenti esplosi fluttuanti.
- **Effetti GSAP dal catalogo** (`docs/gsap/README.md`): 015 word_float_up, 048 360_media_rotation (variante con immagini), hotspot interattivi sull'esploso (tap/hover), 031 3d_slide_scroll.
- **Call to action**: Sì: "Pre-ordina il drop" (nav e finale), "Scopri l'anatomia" a metà. `<dialog>` concept.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`), 12 s, 1080p, `generate_audio: false`, 30 crediti.
- **Keyframe**: `gpt_image_2_6_flare` high 2K 16:9 (2,25 crediti l'uno). Prima il frame finale (design del prodotto),
  poi il frame iniziale generato con il finale come `image_references`, per coerenza di prodotto, set e luce.
- **Job Higgsfield**: start `100c4621` · end `bccae73e` · video `954f1b05`.
- **Piano sequenza**: un'unica ripresa continua da 12 s che copre 0-2 / 2-5 / 5-9 / 9-12 s del prompt, nessun montaggio.
- **Nessun testo nei frame**.

Master video prompt (inglese, inviato a MAGI-2 con start frame + end frame):

```text
Single continuous shot, one uninterrupted 12-second take. No cuts, no transitions, no dissolves, no crossfades, no fades, no scene changes. Futuristic sportswear commercial, photorealistic CGI, physically based materials, global illumination. Same dark navy zero-gravity chamber with a faint curved horizon of light for the whole clip, cool cobalt key light and hot infrared-orange rim. 0-2s: a radical performance sneaker with ice-white engineered knit and a cobalt-blue chrome exoskeleton floats weightless and slowly rotates, dust motes drifting; the camera orbits slowly. 2-5s: the sneaker silently disassembles in zero gravity: the knit upper unravels into floating fibers and threads, stitches pull apart, the chrome cage, laces, insole and carbon plate separate and drift apart in an ordered exploded view. 5-9s: the camera glides into the open structure of the sole and travels through its internal lattice midsole like a tunnel of geometric cells, which pulse and rearrange into dynamic hexagonal geometries glowing infrared orange-red from within. 9-12s: the camera pulls back as all components snap back together with precision into the complete sneaker in side profile; the midsole ignites, and the shoe accelerates to the right leaving a long luminous infrared-orange light trail and streaks of particles. Sporty, technological, experimental rhythm, smooth continuous camera motion, consistent shoe geometry, realistic physics, no flickering, no random objects. No text, no letters, no logos, no brand marks, no watermark.
```

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| hero | sequenza completa del concept | vedi sopra | 12,24 s | 30 | "taglio" a 9 s = la camera esce dal tunnel della suola arretrando veloce (verificato fotogramma per fotogramma): OK | `media/hero.mp4` (16:9, all-intra 1280 px, 24 fps), `media/hero-mobile.mp4` (ritaglio centrale 3:4, 720×960, all-intra) |

- **Integrazione**: scrub di `currentTime` (video all-intra: ogni fotogramma è un keyframe, seek istantaneo in avanti e indietro).
  Su mobile verticale si usa `hero-mobile.mp4`. `prefers-reduced-motion`: niente scrub, si mostra `hero-end.jpg` con il testo.
- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero | 0-450vh pin | video scrub (12 s) | DEFY PHYSICS, letture HUD per fase | scia arancio che taglia lo schermo |
| 2 | Zero g | 150vh | particelle fluttuanti | word float up | — |
| 3 | Lattice | 350vh pin | tunnel lattice Three.js | 3 fasi | zoom-through |
| 4 | Anatomia | normale | `detail-1` con hotspot | 4 componenti | cambio colore pieno |
| 5 | Drop | normale | `detail-2`, key-end, colorway | scheda di fantasia | — |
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
