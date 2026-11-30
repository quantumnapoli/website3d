# ABYSS — Born from the Ocean

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità), `docs/BRIEF.md` (regole operative) e
> `docs/IMMERSIVE-10.md` (prompt completo della collezione e differenze: brand immaginari, CTA a `<dialog>`).

## Prompt del progetto

Categoria 7 del prompt "Immersive Web Experiences — Creative Studio" (testo completo in `docs/IMMERSIVE-10.md`):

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

## Dati del progetto

- **Brand**: ABYSS — cantiere nautico immaginario; lo yacht concept si chiama ABYSS 48. **Brand immaginario**: nomi, prodotti e dati sono di fantasia.
- **Settore** (`sector` in `sites.json`): `nautical`
- **Sito ufficiale**: nessuno (brand immaginario).
- **Pubblico / obiettivo**: Armatori e appassionati di nautica: ingegneria, mare, monumentalità.
- **Materiali**: generati con Higgsfield in `sites/abyss/media/` (`key-start`, `key-end`, `detail-1`, `detail-2`, `hero.mp4`,
  `hero-mobile.mp4`), originali in `raw/keyframes/`, `raw/details/`, `raw/videos/` (non versionati).
- **Informazioni verificate**: non applicabile. Vietato inventare clienti reali, certificazioni, premi o risultati commerciali.

## Concept

- **Idea portante**: Una risalita: lo scroll porta dal fondale alla superficie, dove nasce lo yacht.
- **Prodotto eroe**: Superyacht con scafo a lama in titanio, fasce di vetro scuro, linee di luce ciano bioluminescente.
- **Processo raccontato dallo scroll**: Fondale e raggi di luce → frammenti metallici che si assemblano nello scafo → risalita → rottura della superficie → mare aperto.
- **Particelle**: Bolle che salgono (instanced) e sospensione marina.
- **Morphing / trasformazione**: Scafo procedurale Three.js assemblato da piastre che arrivano dal buio e si incastrano; transizione attraverso la superficie dell'acqua in shader.
- **Palette e font**: abyss `#020B14` · navy `#0A2540` · titanium `#9AA4AD` · cyan `#33F0FF` · foam `#F2F6F8`. Font: **Syne** + **Geist Mono**.
- **Linguaggio visivo**: Profondimetro e sonar: la pagina è una risalita da −3000 m a 0 m, i colori schiariscono, cerchi sonar, linee di livello batimetriche.
- **Navigazione**: Profondimetro a destra (profondità in metri legata allo scroll, tacche per sezione); wordmark a sinistra; CTA "Prova in mare".
- **Scena Three.js**: Scena subacquea: caustiche in shader, bolle, raggi divini, scafo che si assembla nella sezione pinnata; attraversamento della superficie verso il finale.
- **Effetti GSAP dal catalogo** (`docs/gsap/README.md`): 011 horizontal_scroll (galleria), 009 sentence_reveal, hotspot sonar (tap/hover) sulla scheda tecnica.
- **Call to action**: Sì: "Prenota una prova in mare" (nav e finale), "Scheda tecnica" a metà. `<dialog>` concept.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`), 12 s, 1080p, `generate_audio: false`, 30 crediti.
- **Keyframe**: `gpt_image_2_6_flare` high 2K 16:9 (2,25 crediti l'uno). Prima il frame finale (design del prodotto),
  poi il frame iniziale generato con il finale come `image_references`, per coerenza di prodotto, set e luce.
- **Job Higgsfield**: start `3f8068c8` · end `bd12a1c5` · video v1 `a7360d94` (scartato) · v2 `58f1f121`.
- **Piano sequenza**: un'unica ripresa continua da 12 s che copre 0-2 / 2-5 / 5-9 / 9-12 s del prompt, nessun montaggio.
- **Nessun testo nei frame**.

Master video prompt della v2 (inglese, inviato a MAGI-2 con il solo start frame: con l'end frame la v1 sfumava tra sott'acqua e superficie):

```text
Single continuous shot, one uninterrupted 12-second take filmed by one camera that never stops and never cuts. No cuts, no dissolves, no crossfades, no double exposure, no fades, no scene changes. Photorealistic CGI, high-end commercial film quality, realistic water simulation, volumetric light. 0-2s: deep underwater in the open ocean, god rays piercing from the silver surface above, bubbles rising, particles drifting in the current; the camera glides forward over the dark seafloor toward angular titanium-grey metallic fragments with thin bioluminescent cyan light lines. 2-5s: the fragments lift off the seafloor, kicking up sand, and lock together in front of the camera into the long knife-like hull of a futuristic superyacht with dark glass bands and cyan light lines. 5-9s: the completed hull rises steadily toward the bright surface and the camera rises with it at the same speed, following it closely from the side through columns of bubbles, the water getting brighter. 9-12s: the camera physically breaks through the water surface together with the yacht: for a moment the waterline crosses the lens with droplets on the glass, then the camera is just above the waves; the yacht bursts out in a massive splash of white spray and accelerates away toward the horizon across the deep navy open sea, leaving a white wake under an overcast silver sky with a shaft of sunlight, low monumental three-quarter view. The same yacht from start to end, consistent hull design, smooth continuous camera motion, realistic splash physics, no flickering, no random objects. No text, no letters, no logos, no hull numbers, no flags, no watermark, no people.
```

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| hero | sequenza completa del concept | vedi sopra | 12,24 s | 30 | v1 SCARTATA: dissolvenza reale a 9,4 s tra yacht subacqueo e superficie. v2 (solo start frame, passaggio fisico della camera attraverso la linea d'acqua): un picco a 9,08 s = la linea d'acqua che attraversa l'obiettivo, ripresa continua: OK | `media/hero.mp4` (16:9, all-intra 1280 px, 24 fps), `media/hero-mobile.mp4` (ritaglio centrale 3:4, 720×960, all-intra) |

- **Integrazione**: scrub di `currentTime` (video all-intra: ogni fotogramma è un keyframe, seek istantaneo in avanti e indietro).
  Su mobile verticale si usa `hero-mobile.mp4`. `prefers-reduced-motion`: niente scrub, si mostra `hero-end.jpg` con il testo.
- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero | 0-500vh pin | video scrub (12 s) | BORN FROM THE OCEAN, profondità che diminuisce | superficie dell'acqua |
| 2 | Profondità | 150vh | bolle 3D | sentence reveal | — |
| 3 | Assemblaggio | 350vh pin | scafo Three.js che si assembla | fasi | risalita |
| 4 | Scheda | normale | sonar con hotspot, `detail-2` | dati concept dichiarati come tali | — |
| 5 | Mare aperto | scroll orizzontale | `detail-1`, key-end | didascalie | onda |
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
