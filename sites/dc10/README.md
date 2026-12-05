# DC-10 Ibiza — Sotto la pancia dell'aereo

> Concept dimostrativo non ufficiale. Valgono anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

```
https://www.cavoparadiso.gr/
https://dc10ibiza.com/en/
https://papaya.com.hr/

Fai tre siti. Bellissimi
```

Contesto dal brief comune del coordinatore: tre club con un sito ufficiale debole; ognuno riceve un concept dimostrativo
da proporre al club. Per DC-10 il concept assegnato è "Grattare la pancia dell'uccello di latta": lo scroll è un
avvicinamento all'atterraggio.

## Dati del progetto

- **Brand**: DC-10 Ibiza
- **Settore** (`sector`): `nightlife`
- **Sito ufficiale**: https://dc10ibiza.com/en/
- **Pubblico / obiettivo**: chi va a Ibiza per la musica underground; far venire voglia di esserci e mandare a biglietti e calendario.
- **Materiali**: loghi e foto ufficiali (Mario Pinta / DC-10) scaricati dal sito in `raw/dc10/ref/`, rielaborati in `media/brand/` e `media/official/`.
- **Informazioni verificate** (`raw/dc10/facts.md`): fondato nel 1989 dai fratelli Sito e Antonio Lara; nomi scartati U2,
  Hangar, Plus Ultra; nome dall'aereo DC-10 (250 passeggeri, tre motori); 1999 Circoloco; 2009 20 anni; "Season 2026";
  citazione ufficiale sulla pancia dell'uccello di latta; "DC10 is a dream come true" (Sito Lara); copy "No phones
  experience", "Raw beats, pure essence…", "Hypnotic rhythm, heavy bass…"; indirizzo, telefono, email, social, link DICE e calendario.
  Nessuna data o artista futuro, nessuna classifica citata.

## Concept

- **Idea portante**: il club sta sotto la traiettoria d'atterraggio dell'aeroporto. Lo scroll è l'avvicinamento: quota, fasi,
  carrello giù, sorvolo, atterraggio. L'HUD (luci PAPI, nastro di quota, fase) segue lo scroll.
- **Prodotto eroe**: il trimotore. Nel video è un aereo di linea reale (senza livrea) che passa basso sopra la terrazza;
  in 3D è un trimotore procedurale con la sagoma del DC-10 (motore centrale sulla deriva), in wireframe rosso e metallo scuro.
- **Processo raccontato dallo scroll**: tramonto in terrazza → pancia dell'aereo → iride che si chiude → 3D lungo il sentiero
  di discesa (1989, 1999, 2009, Oggi) → dentro la sala → no phones → foto → serate → atterraggio con biglietti.
- **Particelle**: luci di pista (bordi, asse, barre d'avvicinamento) che scorrono; polvere calda nell'hero.
- **Morphing**: le 5200 luci di pista (1700 su mobile) si ricompongono nella sagoma dell'aereo e tornano pista.
- **Palette e font**: rosso #ff0300, nero, osso #efe9e1; Barlow Condensed + Barlow (font del sito ufficiale); grana su tutto.
- **Call to action**: sì. "Biglietti" (DICE) nella nav e nel finale, "Calendario" (calendario ufficiale) nel finale e nelle card serate.
- **Musica**: loop tech house/minimal a 126 bpm (ElevenLabs Music via Higgsfield), 19,04 s, 10 battute, avvio solo su richiesta.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`), con fotogrammi chiave generati da `gpt_image_2_6_flare`.
- **Piano sequenza**: ogni clip è un'unica ripresa continua; l'hero è la concatenazione di due clip con raccordo sul fotogramma.
- **Nessun testo nei frame**: verificato sui contact sheet.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| hero A | terrazza al tramonto, palme e antenna, aereo che arriva | start K1 + end K2 | 10 s | 25 | dissolvenza a 4,6–5,4 s vista sul contact sheet: tenuti solo i primi 4,2 s | `raw/dc10/gen/hero.mp4` |
| hero B | continuazione dal fotogramma pulito a 4,2 s: l'aereo passa sopra, la pancia riempie il quadro | solo start_image | 8 s | 20 | OK, nessun taglio | `raw/dc10/gen/hero-b.mp4` |
| hero (catena) | A 0–4,2 s + B | concatenazione ffmpeg | 12,24 s | — | OK, raccordo controllato frame per frame | `media/hero.mp4`, `media/hero-mobile.mp4` |
| club | sala, neon rossi e fumo, avanzata verso la consolle | start K3 | 8 s | 20 | OK | `media/club.mp4`, `media/club-mobile.mp4` |

Altri crediti: 3 fotogrammi chiave ≈ 6,75; musica 5,82. **Totale ≈ 77,6 crediti** (budget 300).

Video di scrub ricodificati all-intra con `scripts/encode-scrub.sh` (1280 px desktop, 720 px mobile, 24 fps).

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero "Sotto la pancia dell'aereo" | 380vh sticky | MAGI-2 scrubbato fino al 74%; polvere 3D | titolo in tre righe che si separano; citazione ufficiale | iride che si chiude sul carrello, il buio diventa 3D |
| 2 | Dal 1989 (pinned) | 4,4 schermi | trimotore: avvicinamento wireframe → carrello giù → sorvolo dal basso → pista | anno in outline con scramble, binario capitoli | capitoli con clip inset; luci di pista ↔ aereo |
| 3 | In sala | 330vh sticky | video club scrubbato | parole del copy ufficiale una alla volta | tendina rossa in entrata, spegnimento CRT in uscita |
| 4 | No phones (pinned) | 1,6 schermi | — | "No phones / experience", parole che si accendono | — |
| 5 | Banda | — | — | marquee contrapposti (catalogo 024) | — |
| 6 | Foto | 560vh | foto ufficiali in profondità (catalogo 042) | "Sopra l'antenna / Sotto i neon" | le foto decollano sopra la testa |
| 7 | Serate | — | loghi ufficiali Circoloco e Solid Grooves | — | card con tilt (mouse) / rotazione da scroll (touch) |
| 8 | Atterraggio | — | aereo a terra sulla pista illuminata | "Are you in?" | CTA, contatti, footer concept-note |

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo nei frame)
- [x] Scena Three.js narrativa con camera movement (7 fotogrammi chiave)
- [x] Parallax multilivello (video, canvas 3D, testo, HUD)
- [x] Morphing (luci di pista ↔ sagoma dell'aereo)
- [x] Transizioni non banali (iride, tendina rossa, spegnimento CRT, clip dei capitoli)
- [x] Reveal tipografici
- [x] Sezioni pinned (Dal 1989, No phones, Foto)
- [x] Illuminazione dinamica e profondità (luci di navigazione, strobo, fari d'atterraggio con coni, environment)
- [x] Effetti particellari
- [x] Microinterazioni (cursore a reticolo magnetico, ripple al tocco, tilt card)
- [x] Fluidità: perf desktop 43 fps (SwiftShader), mobile 56 fps; reduced motion; fallback senza WebGL
- [x] Pesi entro i limiti (pagina desktop ≈ 10 MB)
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Stato e note

- Stato: concept completo, non pubblicato (niente deploy né `sites.json`, come da brief).
- Nota test: per lo scrub dei video in locale serve un server con richieste Range (`http-server`, `serve`); `python -m http.server` non le supporta e il video resta al primo fotogramma.
- Autovalutazione: vedi il report finale del coordinatore.

- Online: https://dc10-3d-concept.netlify.app (test remoto PASS, 05/12/2026)
