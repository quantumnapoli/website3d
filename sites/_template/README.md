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

## Privacy e cookie (GetTerms, solo dopo l'approvazione)

Procedura in `docs/BRIEF.md` §13. Si compila quando il committente approva il sito.

- **Approvazione** (data, da chi, dove):
- **Indirizzo pubblico confermato dal committente**:
- **Titolare / ragione sociale e paese**:
- **Contatto per le policy** (nome + email/telefono o pagina contatti):
- **Servizi di terze parti in produzione** (analytics, pixel, mappe, video, form):
- **Pagamento del pack** (scelta esplicita del committente):
- **widget_id** (mai l'`api_token`):
- **Privacy policy** (URL):
- **Cookie policy** (URL):
- **Regole regionali / consent mode scelte**:

- [ ] Pack creato per il dominio confermato (`create-pack`)
- [ ] Snippet nel `<head>` di ogni pagina, prima di ogni altro script
- [ ] Link a privacy policy e cookie policy nel footer (desktop e mobile)
- [ ] Contatto della cookie policy aggiornato con dati reali (`update-cookie-policy-contact`)
- [ ] Testo della privacy policy completato nella dashboard GetTerms
- [ ] Deploy + `verify-installation` riuscito sul dominio pubblico
- [ ] Scansione cookie completata e risultati condivisi con il committente
- [ ] Banner che non copre la CTA su mobile, scroll e scrub fluidi con il banner aperto

## Stato e note

- Stato: (concept / in revisione / approvato / in produzione)
- URL:
- Autovalutazione:
