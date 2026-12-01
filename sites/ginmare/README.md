# Gin Mare — Il Mediterraneo, distillato

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

https://www.ginmare.com/it-it/

ricrea un qualcosa di straordinario

## Dati del progetto

- **Brand**: Gin Mare
- **Settore** (`sector` in `sites.json`): `spirits`
- **Sito ufficiale**: https://www.ginmare.com/it-it/
- **Pubblico / obiettivo**: concept dimostrativo, esperienza cinematica che racconta il gin e il suo Mediterraneo.
- **Materiali forniti**: solo l'URL. Il sito ufficiale **non è raggiungibile** da questo ambiente (proxy 403 su
  `www.ginmare.com`; la richiesta di aggiungerlo alla rete dell'ambiente è stata rifiutata). Quindi:
  - niente audit automatico, niente logo né foto ufficiali scaricati;
  - il nome del brand è composto in HTML (non è il logo ufficiale: da sostituire con l'SVG ufficiale quando disponibile);
  - le immagini e i video sono generati, senza riprodurre la bottiglia (non verificabile nei dettagli).
- **Informazioni verificate** (concordanti in più fonti terze trovate con ricerca web, 01/12/2026: diffordsguide,
  The Spirits Business, Coca-Cola HBC, retailer). Si scrive solo ciò che è concordante:
  - gin mediterraneo, prodotto a **Vilanova i la Geltrú**, cittadina di pescatori vicino a Barcellona;
  - quattro botaniche mediterranee principali: **oliva Arbequina, basilico, timo, rosmarino**; con ginepro,
    coriandolo, cardamomo e agrumi;
  - le botaniche sono **distillate separatamente** e poi unite; distilleria in un'**antica cappella** (l'epoca varia tra le fonti: non si scrive);
  - gradazione **42,7%**, bottiglia standard **70 cl**;
  - **Gin Mare Capri**: alle quattro botaniche aggiunge **bergamotto e limone**, ispirato all'isola di Capri.
  - Non scritti perché discordanti tra le fonti: provenienza di ogni erba, anni di macerazione, tipo di alambicco, anno di fondazione.

## Concept

- **Idea portante**: *Il Mediterraneo, distillato.* Lo scroll è una traversata all'alba: dal mare aperto alla costa,
  dentro le quattro botaniche, nella cappella dove ognuna viene distillata da sola, fino alla goccia che le riunisce.
  Poi la luce gira verso sud: Capri, bergamotto e limone.
- **Prodotto eroe**: le quattro botaniche e la **goccia** di gin (non la bottiglia: non verificabile).
- **Processo raccontato dallo scroll**: raccolta → separazione → distillazione una per una → unione in una goccia.
- **Particelle**: polline e salsedine (luce dorata) nel mare; vapore di distillazione nella cappella.
- **Morphing**: un sistema di ~9.000 particelle cambia figura con lo scroll: onda → oliva → foglia di basilico →
  rametto di timo → rametto di rosmarino → goccia. La goccia si fa liquida (shader di rifrazione/fresnel).
- **Palette e font**: azzurro mediterraneo profondo `#0d2a3f`, blu mare `#1f5f8b`, bianco calce `#f4f1ea`,
  verde oliva `#7d8a4a`, oro alba `#e9c27a`, giallo limone `#f2d14b` (capitolo Capri).
  Font: Cormorant Garamond (titoli, editoriale mediterraneo) + Manrope (testo).
- **Call to action**: sì, una sola e sobria. Nav "Sito ufficiale ↗" e finale "Scopri Gin Mare ↗" → sito ufficiale.
  Nota "Bevi responsabilmente" nel finale (prodotto alcolico).

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`).
- **Scene video previste** (catena continua, un'unica traversata all'alba):
  - **A · mare** (hero): la camera vola bassa sull'acqua del Mediterraneo all'alba, verso una costa rocciosa con ulivi.
  - **B · botaniche**: dalla costa la camera entra tra i rami di un ulivo carico di olive verdi-nere (tipo Arbequina,
    piccole), poi scende su un muretto di pietra con basilico, timo e rosmarino, luce radente dorata.
  - **C · Capri**: luce di tardo pomeriggio, camera che sale lungo un ramo di limone con frutti e bergamotti, oltre il ramo il mare.
- **Piano sequenza**: ogni clip è un'unica ripresa continua, niente tagli né dissolvenze; le clip si concatenano.
- **Generati da**: subagente `regista-video`; esito di `scripts/check-video.sh` per ogni clip nella tabella sotto.
- **Nessun testo nei frame**: il testo sta in HTML sopra il video. Nessuna bottiglia, etichetta o persona.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|

- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero · Mare | 0-12% | video A scrubbato, particelle di salsedine | wordmark "Gin Mare" a lettere che emergono | maschera a onda (clip-path) verso il blu profondo |
| 2 | Le quattro botaniche | pin lungo | particelle morph oliva → basilico → timo → rosmarino, camera orbit, luce che cambia | nome botanica gigante, kinetic | colore pieno per botanica |
| 3 | Dalla costa | 1 schermo e mezzo | video B scrubbato | citazione editoriale | wipe circolare dalla goccia |
| 4 | La cappella | pin | particelle in 4 colonne di vapore (distillazione separata) che salgono e convergono | "Una per una" | zoom-through nella goccia |
| 5 | La goccia | pin | goccia liquida 3D (shader), le 4 tinte si fondono | "Insieme" | luce che vira al giallo limone |
| 6 | Capri | video C | bergamotto e limone, particelle di zeste | marquee "Bergamotto · Limone" | sipario di luce |
| 7 | Finale | — | goccia che cade nel mare (onde) | 42,7% · 70 cl · Vilanova i la Geltrú | CTA + concept-note |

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

## Stato e note

- Stato: in sviluppo
- URL:
- Autovalutazione:
