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

## Esperienza v2 (loading, musica, HD)

- **Loader**: progresso reale in byte con `preload()` (video hero leggero 16:9 o 3:4 + poster HD, sei componenti
  dell'anatomia, font); il video si monta come blob. Un favo esagonale di 19 celle si accende dal centro verso
  l'esterno, la lettura "g" scende verso lo zero, conto alla rovescia T− stimato e righe di sistema che passano a OK.
  Timeout di sicurezza 12 s. Porta d'ingresso "Decolla con musica" / "Decolla in silenzio" (`enterGate`), poi uscita
  coreografata: le celle si disperdono a gravità zero, la lettura sale, una fessura arancione taglia lo schermo e il
  loader si chiude a feritoia sulla hero. Wordmark, HUD e dock entrano solo dopo l'ingresso. Movimento ridotto:
  uscita breve, comparsa in dissolvenza.
- **Musica**: `media/music.mp3` (originale, royalty-free) a volume 0,45, pulsante "Audio" nel dock (cerchio con sole
  barre su mobile); si abbassa (duck) mentre è aperto il dialogo concept.
- **HD**: dopo l'ingresso `upgradeVideo` sostituisce il video con `media/hd/hero.mp4` (1080p) o `hd/hero-mobile.mp4`
  (1080×1440) allo stesso fotogramma; poster HD; `hd/hero-end.jpg` nel fermo della hero e nello sfondo del finale.
  Rigenerati dagli originali: foto del registro di volo (`log-1..8.webp`, 928×928 dal master 1080p) e componenti
  dell'anatomia (`part-*.webp`, ~1800 px da `raw/details/gravity-detail-1.png`); texture 3D con anisotropia massima.
- **Animazioni**: etichette di sezione in "telemetria" (cifre che si assestano), titoli del drop lettera per lettera,
  foto che si aprono dal basso, specifiche in sequenza, hotspot dell'anatomia che si accendono uno dopo l'altro.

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
- [ ] 60 FPS desktop, fluidità dello scroll su mobile verificata, fallback senza WebGL (fallback verificato; fps misurati solo su GPU software con macchina sovraccarica, vedi note)
- [x] Caricamento ottimizzato e pesi entro i limiti
- [x] `prefers-reduced-motion`
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Regia realizzata

| # | Sezione (`id`) | Scroll | Cosa succede |
|---|---|---|---|
| 1 | Volo (`volo`) | pin 450vh | `hero.mp4` / `hero-mobile.mp4` in scrub bidirezionale (un seek per frame, mai durante `seeking`, solo con la sezione attiva). Wordmark GRAVITY che si assembla da lettere sparse (intro < 2 s, con scia arancio) e si smonta insieme alla scarpa; fasi 02-04 con titoli a caratteri; registro dei 6 componenti; readout HUD con fase e T+ del video. Uscita: la scia taglia lo schermo e il video si chiude in una fessura (`clip-path: inset`), che rivela la scena 3D. |
| 2 | Zero g (`zerog`) | 150vh | Word float up (015, rovesciato: le parole salgono e si riempiono). Three.js: pulviscolo e fibre in deriva respinti dal puntatore, i 6 componenti dell'esploso (ritagli di `detail-1` con alpha dalla luminanza) sospesi a destra con luce che li attraversa. |
| 3 | Lattice (`lattice`) | pin 350vh | La camera si tuffa tra soletta e piastra (zoom-through) ed entra nel tunnel: `InstancedMesh` di 1.280 celle esagonali (640 su mobile) su un nido d'ape cilindrico. Shader: morph griglia → onda con torsione, accensione cella per cella in infrarosso, luce che segue la camera e vira da cobalto a infrarosso, nucleo di luce in fondo. 4 testi in sequenza e telemetria (profondità, morph, celle accese). Uscita: iride ice (`clip-path: circle`). |
| 4 | Anatomia (`anatomia`) | normale | Fondo ice. `detail-1` con 6 hotspot (hover, tap, tastiera) + elenco sincronizzato e scheda del componente; tilt 3D col puntatore con hotspot e scheda su piani Z diversi (oscillazione lenta su touch). |
| 5 | Drop (`drop`) | 3 slide | 031 3d_slide_scroll: slide cobalto (ingresso con taglio diagonale: cambio colore pieno), infrarosso, scheda concept con CTA. |
| 6 | Finale (`finale`) | 210vh | `hero-end.jpg` fisso, titolo e CTA; registro di volo: 8 fotogrammi del video in orbita (048 360_media_rotation, variante con immagini e sfasamento a elica). |

Navigazione: capsula flottante in basso al centro con indicatore g ad anello (0.00 → 1.00 g con lo scroll), voci con pillola che scorre,
CTA "Pre-ordina" a destra; su mobile la capsula mostra sezione corrente e apre un menu. HUD fisso: angoli tecnici, sezione, quota,
velocità di scroll, T+ del video, scala altimetrica. Cursore a reticolo con coordinate, pulsanti magnetici.
CTA ("Pre-ordina", "Pre-ordina il drop") → `<dialog>` concept; "Scopri l'anatomia" porta alla sezione 4.

Derivati locali creati (PIL/ffmpeg, nessuna nuova generazione): `media/part-*.webp` (6 componenti ritagliati da `detail-1`
lungo le fessure tra gli strati, alpha dalla luminanza) e `media/log-1..8.webp` (fotogrammi 440 px del video).

## Stato e note

- Stato: sviluppato, test locali OK (`test-sites`: PASS, 0 errori, 0 404 su desktop e mobile).
- Verifiche: screenshot desktop 1440×900 e mobile 390×844 di ogni sezione (10/50/90% + punti mirati: fessura dell'hero, iride,
  slide), modalità `prefers-reduced-motion` (niente scrub/pin, `hero-end.jpg` con le fasi in griglia, 3D in posa fissa) e senza WebGL
  (immagini statiche al posto della scena): nessun errore. Scrub verificato avanti e indietro (`currentTime` 3.85 → 7.70 → 11.58 → 5.16 s).
- Perf (`scripts/perf.mjs`, GPU software, macchina con load average ~25 su 4 core per agenti in parallelo): desktop 5,6 fps,
  mobile 14,9 fps, seek medi 53-85 ms. Valori non rappresentativi (altri siti nelle stesse condizioni: 1,3-6 fps); da rimisurare su hardware reale.
- Peso della pagina: ~6,5 MB (video hero 5,1 MB, il mobile carica il 3:4 da 4,2 MB).
- Note: il finale è 210vh invece di 100vh per dare spazio al registro di volo (048). Server locale: serve il supporto Range
  (con `python3 -m http.server` i seek del video falliscono; Netlify e `test-sites` lo supportano).
- URL: https://gravity-immersive-concept.netlify.app
- Autovalutazione (BRIEF §8): impatto visivo 9 · originalità 9 · fedeltà al brand 9 · animazioni 9 · qualità media 9 ·
  fluidità scroll 8 (non misurabile qui su hardware reale) · mobile 9 · prestazioni 8 · storytelling 9 · qualità complessiva 9.
