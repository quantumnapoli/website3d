# {{BRAND}} — {{CONCEPT_TITLE}}

> Copia questo file in `sites/<slug>/README.md` e compilalo. È la base di tutto il lavoro sul sito.
> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

<!-- Incolla qui, testuale, il prompt del committente. Non riassumerlo e non modificarlo. -->

## Dati del progetto

- **Brand**:
- **Settore** (`sector` in `sites.json`):
- **Sito ufficiale**:
- **Pubblico / obiettivo**:
- **Materiali forniti** (logo, foto, testi, font, palette): percorso in `raw/<slug>/` o `sites/<slug>/media/`
- **Informazioni verificate** (solo ciò che risulta da fonti ufficiali o dal committente):

## Concept

- **Idea portante**:
- **Prodotto eroe** (protagonista 3D / video):
- **Processo raccontato dallo scroll**:
- **Particelle**:
- **Morphing / trasformazione**:
- **Palette e font**:
- **Call to action**: sì / no. Se sì: testo, posizione, destinazione. Se no: il finale chiude senza pulsante.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`) salvo diversa indicazione:
- **Scene video previste** (una riga per ciascuna):
- **Piano sequenza**: ogni clip è un'unica ripresa continua, niente tagli né dissolvenze; le clip si concatenano.
- **Generati da**: subagente `regista-video`; esito di `scripts/check-video.sh` per ogni clip nella tabella sotto.
- **Nessun testo nei frame**: il testo sta in HTML sopra il video.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|

- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero | | | | |

## Checklist (da `docs/PROMPT-BASE.md`)

- [ ] Loading con progresso reale e intro d'ingresso spettacolare (di base, vedi `README.md` della repo)
- [ ] Musica in loop (`media/music.mp3`), mai in autoplay, con scelta audio a fine loader e pulsante sempre visibile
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
- [ ] 60 FPS desktop, fluidità dello scroll su mobile verificata, fallback senza WebGL
- [ ] Caricamento ottimizzato e pesi entro i limiti
- [ ] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [ ] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Stato e note

- Stato:
- URL:
- Autovalutazione:
