# David Guetta — La notte più lunga

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

> Secondo me dobbiamo rifare il sito a David: il sito è vecchio e l'agenzia che lo gestisce non esiste più, quindi vai, fai questo.
>
> Però deve essere una cosa incredibile, quindi studia un po' la storia di David e cerchiamo di fare un qualcosa su di lui.
>
> Non utilizzare ancora Higgsfield. Puoi utilizzare e cercare di creare un video utilizzando il modello più economico al momento, come Minimax H3. Fai diversi video di pochi secondi da inserire all'interno della pagina per lo scroll, ma devi inventarti qualcosa di veramente wow.

Contesto (dalla stessa conversazione): David Guetta è n. 1 della DJ Mag Top 100 DJs 2026, per la sesta volta.

## Dati del progetto

- **Brand**: David Guetta (DJ e produttore, Parigi, 1967)
- **Settore** (`sector`): `music`
- **Sito ufficiale**: https://www.davidguetta.com (non raggiungibile dalla rete di questo ambiente: audit non eseguito)
- **Pubblico / obiettivo**: concept da presentare al management per il rifacimento del sito ufficiale
- **Materiali forniti**: nessuno. Nessuna foto ufficiale e nessun logo usati (vedi "Scelte" sotto).
- **Informazioni verificate**: scheda fatti con fonte per ogni riga in `FACTS.md`. Sul sito si usano **solo** quei fatti.

### Scelte (deroghe dichiarate al BRIEF)

- **Video con MiniMax H3 (ElevenLabs Flows), non Higgsfield MAGI-2**: richiesta esplicita del committente in questo progetto.
- **Niente foto ufficiali e niente logo**: il sito ufficiale non è raggiungibile da qui per l'audit, e il volto di una persona
  reale non va generato con l'AI. Il personaggio è raccontato con tipografia, 3D e video ambientali senza persone.
  Il wordmark è tipografico (Archivo Expanded), non il logo registrato: in fase di pitch si sostituisce col logo vero.
- **Clip non concatenate per ultimo fotogramma**: ogni clip è un piano sequenza a sé (un capitolo = un luogo);
  i passaggi tra capitoli sono fatti in HTML/WebGL (wipe a maschera + morph del 3D), come chiede `PROMPT-BASE.md`.

## Concept

- **Idea portante**: *Una notte lunga quarant'anni.* Lo scroll è un'unica notte che parte da un seminterrato di Parigi
  a metà anni Ottanta e finisce davanti al Monolito, lo show del 2026. Ogni capitolo è un luogo della sua storia.
- **Prodotto eroe (3D)**: 1.400 tessere a specchio (InstancedMesh). Sono la materia della notte: compongono il
  **Monolito** (hero), diventano la **mirror ball** di Parigi, il **vinile** della discografia, i **coriandoli** di Ibiza,
  il **cuore** di "When Love Takes Over", la **griglia laser** del Future Rave, l'**onda blu** di "I'm Good (Blue)",
  il **6** dei sei titoli DJ Mag e infine di nuovo il Monolito.
- **Processo raccontato dallo scroll**: la carriera in ordine cronologico, dal 1984 circa al Monolith Tour del 2027.
- **Particelle**: polvere nel fascio di luce e punti luce della mirror ball; coriandoli a Ibiza.
- **Morphing**: le tessere passano da una forma all'altra (9 stati) seguendo lo scroll.
- **Palette**: nero notte `#050505`, bianco osso `#F3F1EC`, un accento per capitolo: magenta Parigi `#E0218A`,
  alba `#FF7A2F`, violetto titanio `#7B5CFF`, laser `#9DFF3A`, blu `#1E3BFF`, lime Monolito `#C8FF2E`.
- **Font**: Archivo (asse larghezza 62–125, titoli in Expanded Black) + IBM Plex Mono per date e dati.
- **Call to action**: sì, una sola nel finale ("Entra nel sito ufficiale" → davidguetta.com) più il link nella nav.

## Video

- **Generatore**: ElevenLabs Flows, modello **MiniMax H3** (`minimax-h3`), 768p, 16:9, 6 s, ~2.186 crediti ElevenLabs a clip.
- **Piano sequenza**: ogni clip è un'unica ripresa continua, senza tagli né dissolvenze, senza persone e senza testo.
- **Verifica**: `scripts/check-video.sh` + contact sheet per ogni clip (tabella sotto). ID dei job in `raw/davidguetta/video-jobs.json`.
- **Costo totale**: 6 clip × 2.186 = 13.116 crediti ElevenLabs (circa 2,19 $). Nessuna clip rigenerata.
- **Encoding**: 1280 px, all-intra per lo scrub (`scripts/encode-scrub.sh`), 1,5–3,8 MB a clip; `thumb.jpg` e `preview.mp4` dalla clip 01.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| 01 | Parigi, anni '80 | seminterrato a volta, velluto rosso, mirror ball, dolly-in | 6,6 s | 2.186 | OK | `media/v1-paris.mp4` |
| 02 | Discografia | macro della puntina nel solco del vinile, carrellata | 6,6 s | 2.186 | OK | `media/v2-vinyl.mp4` |
| 03 | Ibiza | terrazza bianca all'alba, coriandoli, volo sul mare | 6,6 s | 2.186 | OK | `media/v3-ibiza.mp4` |
| 04 | Titanium | metallo liquido che diventa sfera di titanio, orbita | 5,6 s (tolto il 1° s) | 2.186 | nessun taglio; "salti" = pulsazione ogni 4 fotogrammi dell'interpolazione MiniMax sul metallo in moto, verificata sul contact sheet | `media/v4-titanium.mp4` |
| 05 | United at Home / Future Rave | tetto di grattacielo, ventaglio laser, crane up | 6,6 s | 2.186 | OK | `media/v5-rooftop.mp4` |
| 06 | Monolith | monolito nero in uno stadio di luci, crane up | 6,6 s | 2.186 | OK | `media/v6-monolith.mp4` |

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero | 100vh | tessere che volano a comporre il Monolito | nome in Expanded Black, kicker "Sei volte n. 1" | — |
| 2 | Parigi | pin 250vh | video 01 in scrub, tessere → mirror ball | titolo "Parigi, anni '80", club in elenco | wipe a maschera dal basso |
| 3 | Discografia | pin orizzontale | video 02 in scrub, tessere → vinile che gira con lo scroll | 7 album 2002–2018 su binario orizzontale | wipe |
| 4 | Ibiza | pin 250vh | video 03 in scrub, tessere → coriandoli | F*** Me I'm Famous, Pacha → Ushuaïa | wipe |
| 5 | 2009 | 200vh, fondo nero | tessere → cuore | contatori: 14 settimane, 2 Grammy | taglio a colore pieno magenta |
| 6 | Titanium | pin 250vh | video 04 in scrub (3D spento) | "Titanium" | wipe |
| 7 | Futuro e beneficenza | pin 250vh | video 05 in scrub, tessere → griglia laser | Future Rave 2019, United at Home 2020-21 | wipe |
| 8 | Blu | 200vh, fondo blu pieno | tessere → onda | "I'm Good (Blue)" 2022, 55 settimane | colore pieno blu che invade |
| 9 | Sei | pin 300vh | tessere → "6", sei anni che si accendono | 2011 · 2020 · 2021 · 2023 · 2025 · 2026 | — |
| 10 | Monolith | pin 250vh | video 06 in scrub, tessere → Monolito | Stade de France 2026, DNA, O2 2027 | wipe |
| 11 | Finale | 100vh | Monolito che pulsa | CTA sito ufficiale + concept note | — |

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Video di background fotorealistico, scroll-driven (6 clip MiniMax H3, piano sequenza, nessun testo né persone nei frame)
- [x] Scena Three.js narrativa con camera movement (gruppo che si sposta per capitolo + parallasse del puntatore)
- [x] Parallax multilivello (≥ 3 piani): righe del titolo, scritta fantasma "NIGHT", tessere 3D, polvere, video che scala
- [x] Morphing: 1.400 tessere (760 su mobile) in 9 forme, con esplosione e ricomposizione a ogni passaggio
- [x] Transizioni non banali: finestra arrotondata che si apre sui video, colore blu che invade, 3D che si spegne sul Titanium
- [x] Reveal tipografici (parole, caratteri, contatori, anni che si accendono)
- [x] Sezioni pinned: 6 capitoli video, binario orizzontale della discografia, "Sei"
- [x] Illuminazione dinamica e profondità: ambiente PMREM generato in codice, due luci in orbita, accento per capitolo
- [x] Effetti particellari: polvere nel fascio, coriandoli a Ibiza
- [x] Microinterazioni: cursore, hover sugli album (su touch si accende l'album al centro), bottone magnetico, puntatore sul 3D
- [x] Fallback senza WebGL e `prefers-reduced-motion`
- [x] Caricamento: video caricati solo quando il capitolo si avvicina; media totali ~14 MB, clip 1,5–3,8 MB
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`, 33 punti per viewport)

### Prestazioni (`scripts/perf.mjs`, Chromium headless con rendering software SwiftShader)

| viewport | fps | frame > 50 ms | long task | riferimento `puok` |
|---|---|---|---|---|
| mobile 390×844 | 55,5 | 0,1% | 0 | 48,4 fps, 1 long task |
| desktop 1440×900 | 21,4 | 27,6% | 338 | 23,3 fps, 65 long task |

Su mobile è più fluido del sito di riferimento. Sul desktop il rendering software pesa (PBR a tutto schermo + 6 video
all-intra): **da verificare su una GPU vera** prima della consegna; se serve, si scende a 1.000 tessere sul desktop.

## Stato e note

- Stato: pubblicato (concept dimostrativo, `noindex`)
- URL: https://davidguetta-3d-concept.netlify.app (test remoto `--remote`: PASS)
- Autovalutazione (1-10): impatto visivo 8 · originalità 9 · fedeltà al brand 7 (niente foto né logo ufficiali, per scelta) ·
  animazioni 8 · qualità media 8 (MiniMax H3 a 768p, ottimo per 0,36 $ a clip) · fluidità scroll 7 (desktop da verificare su GPU) ·
  responsive 8 · contenuti 9 (solo fatti con fonte in `FACTS.md`).
- Da fare prima del pitch: logo e foto ufficiali dal management, verifica dei fatti più recenti (Monolith Tour 2027),
  eventuale rigenerazione delle clip in 1080p.
