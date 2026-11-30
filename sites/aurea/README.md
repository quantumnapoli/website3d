# AUREA — Beyond the Ordinary

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità), `docs/BRIEF.md` (regole operative) e
> `docs/IMMERSIVE-10.md` (prompt completo della collezione e differenze: brand immaginari, CTA a `<dialog>`).

## Prompt del progetto

Categoria 2 del prompt "Immersive Web Experiences — Creative Studio" (testo completo in `docs/IMMERSIVE-10.md`):

> 2. AUREA — Immobiliare di lusso
>
> Concept: Beyond the Ordinary
>
> Un'isola rocciosa affacciata sul Mediterraneo. La roccia si trasforma progressivamente in una residenza monumentale dalle forme organiche, con terrazze sospese, piscine a sfioro e grandi superfici vetrate.
>
> La telecamera si avvicina alla struttura, attraversa fluidamente una vetrata, percorre gli interni e raggiunge una terrazza panoramica affacciata sul mare al tramonto.
>
> L'intera esperienza deve sembrare un viaggio dentro un sogno architettonico.

## Dati del progetto

- **Brand**: AUREA — real estate immaginario di residenze d'autore nel Mediterraneo. **Brand immaginario**: nomi, prodotti e dati sono di fantasia.
- **Settore** (`sector` in `sites.json`): `real-estate`
- **Sito ufficiale**: nessuno (brand immaginario).
- **Pubblico / obiettivo**: Clienti privati di altissima fascia: serenità, unicità, sogno. Ritmo lento.
- **Materiali**: generati con Higgsfield in `sites/aurea/media/` (`key-start`, `key-end`, `detail-1`, `detail-2`, `hero.mp4`,
  `hero-mobile.mp4`), originali in `raw/keyframes/`, `raw/details/`, `raw/videos/` (non versionati).
- **Informazioni verificate**: non applicabile. Vietato inventare clienti reali, certificazioni, premi o risultati commerciali.

## Concept

- **Idea portante**: Un viaggio dentro un sogno architettonico: la roccia di un'isola diventa casa e la camera ci entra fino alla terrazza sul tramonto.
- **Prodotto eroe**: Villa organica scolpita nel calcare chiaro, terrazze sospese, piscine a sfioro, grandi vetrate curve.
- **Processo raccontato dallo scroll**: Isola grezza → la roccia fluisce in architettura → la camera attraversa la vetrata → interni → terrazza sul tramonto.
- **Particelle**: Pulviscolo dorato nella luce radente (haze), lento.
- **Morphing / trasformazione**: Shader di transizione organica (noise displacement) tra la roccia grezza (`key-start`) e la villa (`key-end`) in una sezione pinnata; maschere a forma di ciottolo (SVG blob) che si deformano.
- **Palette e font**: limestone `#EFE6D8` · honey `#C9A24A` · deep sea `#0E2A47` · ink `#1B1712` · lavender shadow `#B9A9C9`. Font: **Cormorant Garamond** (300 e italic, display) + **Manrope** (testo).
- **Linguaggio visivo**: Editoriale di lusso: serif sottile e italico molto grande, righe dorate sottili, composizioni asimmetriche e ariose, immagini in maschere organiche, nessun angolo vivo.
- **Navigazione**: Wordmark AUREA centrato con spaziatura ampia; pulsante "Menu" apre un overlay a tutto schermo rivelato da un cerchio che si espande dalla posizione del sole; CTA "Visita privata" a destra.
- **Scena Three.js**: Mare al tramonto in shader (piano d'acqua con onde, riflesso del sole, gradiente cielo) nella sezione "L'orizzonte": lo scroll porta l'ora da golden hour a ora blu, il puntatore sposta il riflesso del sole; più la transizione roccia→villa in WebGL.
- **Effetti GSAP dal catalogo** (`docs/gsap/README.md`): 004 word_reveal (manifesto), 039 3d_card_mouse_follow con variante touch (residenze), 042 z_scroll_gallery (interni), parallax multilivello.
- **Call to action**: Sì: "Prenota una visita privata" (nav e finale), "Scopri le residenze" a metà pagina. `<dialog>` concept.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`), 12 s, 1080p, `generate_audio: false`, 30 crediti.
- **Keyframe**: `gpt_image_2_6_flare` high 2K 16:9 (2,25 crediti l'uno). Prima il frame finale (design del prodotto),
  poi il frame iniziale generato con il finale come `image_references`, per coerenza di prodotto, set e luce.
- **Job Higgsfield**: start `75cf0fb5` · end `220ae0d8` · video `901a19b0`.
- **Piano sequenza**: un'unica ripresa continua da 12 s che copre 0-2 / 2-5 / 5-9 / 9-12 s del prompt, nessun montaggio.
- **Nessun testo nei frame**.

Master video prompt (inglese, inviato a MAGI-2 con start frame + end frame):

```text
Single continuous shot, one uninterrupted 12-second take. No cuts, no transitions, no dissolves, no crossfades, no fades, no scene changes. Photorealistic luxury architectural CGI, high-end commercial film quality, physically based rendering, global illumination, volumetric golden haze. One fluid drone-to-steadicam camera move that never stops. 0-2s: magnetic aerial opening on a rugged pale limestone island in the calm deep-blue Mediterranean at warm golden hour, the camera gliding slowly toward it. 2-5s: as the camera descends and approaches, the raw rock surface flows and reshapes itself like slow liquid stone into sweeping organic architecture: curved terraces peel out of the cliff, infinity pools fill with water, smooth travertine surfaces polish themselves, large curved glass walls grow out of the stone. 5-9s: the camera glides continuously across a terrace and passes straight through a tall open glass wall into the interior, travelling smoothly through a vast curved living space of warm travertine and soft light, reflections sliding on the glass, sun beams moving across the floor. 9-12s: the camera continues forward out onto the suspended panoramic terrace and slows down, revealing the sculpted edge of an infinity pool merging with the sea horizon, the sun setting low and golden over the Mediterranean with a few rocky islets. Dreamlike serenity, slow elegant pace, consistent architecture, realistic water caustics and reflections, smooth continuous motion, temporal consistency, no flickering, no unintended morphing, no random objects. No text, no letters, no logos, no watermark, no people, no boats.
```

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| hero | sequenza completa del concept | vedi sopra | 12,24 s | 30 | OK, nessun taglio né dissolvenza | `media/hero.mp4` (16:9, all-intra 1280 px, 24 fps), `media/hero-mobile.mp4` (ritaglio centrale 3:4, 720×960, all-intra) |

- **Integrazione**: scrub di `currentTime` (video all-intra: ogni fotogramma è un keyframe, seek istantaneo in avanti e indietro).
  Su mobile verticale si usa `hero-mobile.mp4`. `prefers-reduced-motion`: niente scrub, si mostra `hero-end.jpg` con il testo.
- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero | 0-600vh pin | video scrub (12 s): isola → villa → interni → terrazza | 4 capitoli in serif italico: L'isola · La pietra diventa casa · Attraversare la luce · La terrazza | maschera organica che si apre |
| 2 | Il sogno | 150vh pin | — | word reveal | cambio colore pieno limestone |
| 3 | Dalla roccia alla casa | 250vh pin | shader morph key-start → key-end | didascalie | zoom-through |
| 4 | Residenze | normale | card 3D tilt con `detail-1/2` | 3 residenze di fantasia | parallax |
| 5 | L'orizzonte | 200vh pin | mare shader, sole interattivo | claim | luce che cala |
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
