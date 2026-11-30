# BRUTAL — Controlled Chaos

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità), `docs/BRIEF.md` (regole operative) e
> `docs/IMMERSIVE-10.md` (prompt completo della collezione e differenze: brand immaginari, CTA a `<dialog>`).

## Prompt del progetto

Categoria 4 del prompt "Immersive Web Experiences — Creative Studio" (testo completo in `docs/IMMERSIVE-10.md`):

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

## Dati del progetto

- **Brand**: BRUTAL — smash burger immaginario, energia urbana. **Brand immaginario**: nomi, prodotti e dati sono di fantasia.
- **Settore** (`sector` in `sites.json`): `food`
- **Sito ufficiale**: nessuno (brand immaginario).
- **Pubblico / obiettivo**: Pubblico giovane e urbano: fame immediata, energia, ironia.
- **Materiali**: generati con Higgsfield in `sites/brutal/media/` (`key-start`, `key-end`, `detail-1`, `detail-2`, `hero.mp4`,
  `hero-mobile.mp4`), originali in `raw/keyframes/`, `raw/details/`, `raw/videos/` (non versionati).
- **Informazioni verificate**: non applicabile. Vietato inventare clienti reali, certificazioni, premi o risultati commerciali.

## Concept

- **Idea portante**: Caos controllato: il burger esplode, la camera ci passa dentro mentre la carne cuoce e il formaggio fa un'onda, poi tutto si ricompone con violenza.
- **Prodotto eroe**: Smash burger doppio con bordi croccanti a pizzo, cheddar fuso, pickles, cipolla, salsa arancio bruciato, brioche al sesamo.
- **Processo raccontato dallo scroll**: Burger sospeso → esplosione → attraversamento della carne che cuoce → onda di formaggio, traiettorie di salsa → ricomposizione violenta.
- **Particelle**: Semi di sesamo e gocce di formaggio; scintille di piastra.
- **Morphing / trasformazione**: Onda di cheddar in shader (piano deformato) e strati del burger 3D che si separano e si ricompongono con il puntatore e lo scroll.
- **Palette e font**: black `#0A0A0A` · concrete `#9A9A94` · acid `#E4FF1A` · red `#FF2A00` · white. Font: **Anton** (condensato enorme) + **Space Mono**.
- **Linguaggio visivo**: Brutalista: tipografia gigante che esce dai bordi, nastri di avvertimento, sticker ruotati, grana, skew legato alla velocità dello scroll, scosse al momento dell'esplosione.
- **Navigazione**: Barra nera fissa con voci in mono tra parentesi quadre e pulsante acid "ORDINA ORA"; mobile: hamburger (ovviamente) che apre un menu a tutto schermo rosso.
- **Scena Three.js**: Burger esploso procedurale (pane lathe, polpette con displacement, cheddar con shader ondulato) nella sezione pinnata "Anatomia": lo scroll separa gli strati, il puntatore li fa oscillare; sesamo come particelle.
- **Effetti GSAP dal catalogo** (`docs/gsap/README.md`): 024 opposing_marquee, 046 letter_shuffle_reveal (nomi burger), 030 list_item_media_reveal con variante touch (menu), skew da velocità.
- **Call to action**: Sì: "Ordina ora" sempre visibile, "Vedi il menu" a metà, finale "Ordina il caos" + "Trova il truck". `<dialog>` concept.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`), 12 s, 1080p, `generate_audio: false`, 30 crediti.
- **Keyframe**: `gpt_image_2_6_flare` high 2K 16:9 (2,25 crediti l'uno). Prima il frame finale (design del prodotto),
  poi il frame iniziale generato con il finale come `image_references`, per coerenza di prodotto, set e luce.
- **Job Higgsfield**: start `c021811c` · end `e10506fa` · video `e9c01c0e`.
- **Piano sequenza**: un'unica ripresa continua da 12 s che copre 0-2 / 2-5 / 5-9 / 9-12 s del prompt, nessun montaggio.
- **Nessun testo nei frame**.

Master video prompt (inglese, inviato a MAGI-2 con start frame + end frame):

```text
Single continuous shot, one uninterrupted 12-second take. No cuts, no transitions, no dissolves, no crossfades, no fades, no scene changes. Hyperrealistic food commercial CGI, macro photography, high contrast, physically based rendering, realistic fluid simulation. Same raw dark concrete void and same hard lighting setup for the whole clip: hard white top key, acid-yellow rim on one side, deep red rim on the other. 0-2s: a compact smash burger hangs motionless in the dark void, slowly rotating; a sudden shockwave. 2-5s: the burger explodes outward in spectacular slow motion into all its ingredients: brioche bun halves spin away, sesame seeds burst, pickles and onion rings fly, the beef patties separate; the camera rushes forward between the flying layers. 5-9s: the camera flies through the patties as they sear in mid-air with crispy lacy caramelized edges forming, sizzling grease vapour and sparks; molten cheddar expands like a glossy golden wave across the frame; streaks of burnt-orange sauce draw curved trajectories in space; the bun rotates around the camera. 9-12s: everything violently snaps back together with heavy impact, the camera pulls back and stops on a monumental smash burger, cheese dripping over the edges, smoke rising, a few sesame seeds and cheese droplets frozen in mid-air. Aggressive urban energy, extreme but continuous camera motion, realistic physics, consistent ingredients, no flickering, no random objects. No text, no letters, no logos, no packaging, no watermark.
```

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| hero | sequenza completa del concept | vedi sopra | 12,24 s | 30 | "taglio" a 9,04 s = ricomposizione violenta con motion blur, continua (verificata a 16 fps): OK, in linea con "si ricompongono violentemente" | `media/hero.mp4` (16:9, all-intra 1280 px, 24 fps), `media/hero-mobile.mp4` (ritaglio centrale 3:4, 720×960, all-intra) |

- **Integrazione**: scrub di `currentTime` (video all-intra: ogni fotogramma è un keyframe, seek istantaneo in avanti e indietro).
  Su mobile verticale si usa `hero-mobile.mp4`. `prefers-reduced-motion`: niente scrub, si mostra `hero-end.jpg` con il testo.
- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero | 0-400vh pin | video scrub (12 s) | CONTROLLED CHAOS gigante, scossa all'esplosione | tagli diagonali (clip-path) |
| 2 | Anatomia | 300vh pin | burger 3D esploso + sesamo | etichette degli strati | flash acid |
| 3 | Il menu | normale | immagini `detail-1/2`, key-end | 4 burger di fantasia con shuffle | marquee opposti |
| 4 | La piastra | 150vh | parallax a 3 piani | SMASH / SEAR / MELT | nastro di avvertimento |
| 5 | Finale | 100vh | `hero-end.jpg` | CTA | — |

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
