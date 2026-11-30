# CHRONOS — Inside Time

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità), `docs/BRIEF.md` (regole operative) e
> `docs/IMMERSIVE-10.md` (prompt completo della collezione e differenze: brand immaginari, CTA a `<dialog>`).

## Prompt del progetto

Categoria 8 del prompt "Immersive Web Experiences — Creative Studio" (testo completo in `docs/IMMERSIVE-10.md`):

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

## Dati del progetto

- **Brand**: CHRONOS — manifattura orologiera immaginaria; il calibro scheletrato si chiama C-01. **Brand immaginario**: nomi, prodotti e dati sono di fantasia.
- **Settore** (`sector` in `sites.json`): `watches`
- **Sito ufficiale**: nessuno (brand immaginario).
- **Pubblico / obiettivo**: Collezionisti di alta orologeria: precisione, eleganza, tempo.
- **Materiali**: generati con Higgsfield in `sites/chronos/media/` (`key-start`, `key-end`, `detail-1`, `detail-2`, `hero.mp4`,
  `hero-mobile.mp4`), originali in `raw/keyframes/`, `raw/details/`, `raw/videos/` (non versionati).
- **Informazioni verificate**: non applicabile. Vietato inventare clienti reali, certificazioni, premi o risultati commerciali.

## Concept

- **Idea portante**: Dentro il tempo: da un singolo ingranaggio la camera entra nel meccanismo e lo vede assemblarsi fino all'orologio completo.
- **Prodotto eroe**: Orologio in oro champagne con quadrante scheletrato, rubini, cinturino nero.
- **Processo raccontato dallo scroll**: Ingranaggio nel buio → città di ruote, molle, rubini → movimento assemblato → cassa, quadrante, vetro.
- **Particelle**: Microscopiche viti e polvere d'oro che brillano nel buio.
- **Morphing / trasformazione**: Treno di ingranaggi procedurali Three.js (ExtrudeGeometry con denti) che si incastrano e ruotano in sincrono con lo scroll; la cassa si chiude intorno.
- **Palette e font**: black `#000000` · champagne `#CBB28A` · ruby `#9B111E` · smoke `#8A8580` · ivory `#EFE9DE`. Font: **Bellefair** + **Barlow Condensed**.
- **Linguaggio visivo**: Geometria circolare: tacche dei minuti, cerchi concentrici, tutto ruota; precisione millimetrica, molto nero.
- **Navigazione**: Quadrante circolare in basso a destra: le lancette mostrano l'avanzamento della pagina; click apre un menu radiale; CTA "Prenota in boutique" in alto.
- **Scena Three.js**: Meccanismo procedurale: ingranaggi dorati PBR con riflessi, rubini, la camera vola tra le ruote nella sezione pinnata; velocità di rotazione legata alla velocità dello scroll.
- **Effetti GSAP dal catalogo** (`docs/gsap/README.md`): 007 rotating_circle_scroll (complicazioni), 044 spotlight_reveal con variante touch (anatomia), 027 random_letter_drop (titoli).
- **Call to action**: Sì: "Prenota un appuntamento in boutique" (nav e finale), "Scopri il calibro" a metà. `<dialog>` concept.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`), 12 s, 1080p, `generate_audio: false`, 30 crediti.
- **Keyframe**: `gpt_image_2_6_flare` high 2K 16:9 (2,25 crediti l'uno). Prima il frame finale (design del prodotto),
  poi il frame iniziale generato con il finale come `image_references`, per coerenza di prodotto, set e luce.
- **Job Higgsfield**: start `7d342ce7` · end `d8914084` · video v1 `ee3d03d1` (scartato) · v2 `62d351cb`.
- **Piano sequenza**: un'unica ripresa continua da 12 s che copre 0-2 / 2-5 / 5-9 / 9-12 s del prompt, nessun montaggio.
- **Nessun testo nei frame**.

Master video prompt della v2 (inglese, inviato a MAGI-2 con start frame + end frame):

```text
Single continuous shot, one uninterrupted 12-second take. No cuts, no transitions, no dissolves, no crossfades, no fades, no scene changes. Haute horlogerie commercial, photorealistic CGI extreme macro, physically based metals, warm gold key light and thin rim light in pure black space for the whole clip, controlled shallow depth of field. 0-2s: a single champagne-gold gear wheel with a ruby jewel at its center rotates slowly in the darkness, its polished teeth catching the light; the camera pushes in. 2-5s: the camera travels past the gear into a growing mechanism: more gold wheels, pinions, a spiralling hairspring, ruby jewel bearings and tiny screws float in from the dark and mesh together, the camera gliding between them like through a city of metal. 5-9s: hundreds of microscopic components assemble with perfect mechanical precision into a complex skeleton movement with a beating balance wheel; the camera slowly pulls back as bridges and plates lock in place, every part ticking in rhythm. All bridges, plates and wheels are smooth, polished or circular-brushed and completely blank: no engravings, no stamped numbers, no markings, no inscriptions of any kind. 9-12s: a polished champagne-gold case closes around the movement, the open-worked skeleton dial and slim baton hands settle on top, the sapphire crystal solidifies like liquid glass into a perfect dome, and the complete watch with black alligator strap hangs suspended in pure black, a few tiny screws floating nearby. Elegant, precise, timeless rhythm, smooth continuous camera motion, consistent geometry, no flickering, no random objects. No text, no numerals, no digits, no letters, no engravings, no logo, no brand name, no watermark.
```

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| hero | sequenza completa del concept | vedi sopra | 12,24 s | 30 | v1 SCARTATA: piano sequenza corretto ma numero "45" inciso su un ponte del movimento (testo nel frame). v2 con superfici senza incisioni: nessun taglio, nessun testo: OK | `media/hero.mp4` (16:9, all-intra 1280 px, 24 fps), `media/hero-mobile.mp4` (ritaglio centrale 3:4, 720×960, all-intra) |

- **Integrazione**: scrub di `currentTime` (video all-intra: ogni fotogramma è un keyframe, seek istantaneo in avanti e indietro).
  Su mobile verticale si usa `hero-mobile.mp4`. `prefers-reduced-motion`: niente scrub, si mostra `hero-end.jpg` con il testo.
- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero | 0-500vh pin | video scrub (12 s) | INSIDE TIME, secondi che scorrono | iride circolare |
| 2 | Un secondo | 150vh | polvere d'oro | testo a tacche | — |
| 3 | Il movimento | 350vh pin | ingranaggi Three.js | fasi | rotazione 90° |
| 4 | Complicazioni | 250vh pin | cerchio rotante con `detail-1` | 4 complicazioni | — |
| 5 | Anatomia | normale | `detail-2` con spotlight | scheda calibro di fantasia | — |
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
