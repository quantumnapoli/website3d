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

- [ ] Video di background fotorealistico, scroll-driven (piano sequenza, nessun testo nei frame)
- [ ] Scena Three.js narrativa con camera movement
- [ ] Parallax multilivello (≥ 3 piani)
- [ ] Morphing
- [ ] Transizioni non banali tra le scene
- [ ] Reveal tipografici
- [ ] Almeno una sezione pinned
- [ ] Illuminazione dinamica e profondità
- [ ] Effetti particellari
- [ ] Microinterazioni (cursore, hover, puntatore)
- [ ] 60 FPS desktop, fluidità dello scroll su mobile verificata, fallback senza WebGL
- [ ] Caricamento ottimizzato e pesi entro i limiti
- [ ] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [ ] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Stato e note

- Stato: in sviluppo
- URL: non pubblicato
- Autovalutazione: da fare
