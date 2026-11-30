# Venticento — La linea di luce

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

https://www.venticento.eu/

Puoi rifarlo grande: qualcosa di incredibile.

## Dati del progetto

- **Brand**: Venticento (Venticento Eventi S.r.l.), logo "20100 venticento"
- **Settore** (`sector` in `sites.json`): `events` (agenzia creativa per eventi)
- **Sito ufficiale**: https://www.venticento.eu/ (WordPress + Divi, in inglese)
- **Pubblico / obiettivo**: brand internazionali e istituzioni culturali che cercano un'agenzia per eventi;
  il sito deve essere lui stesso la prova del mestiere: una regia.
- **Materiali**: audit in `raw/venticento/` (`audit.md`, `audit.json`, `pages.json` con i testi di tutte le pagine),
  logo e foto ufficiali in `raw/venticento/ref/` e `raw/venticento/official/`.
- **Informazioni verificate** (sito ufficiale, 30/11/2026):
  - Claim: "WE ENCODE YOUR VISION".
  - "VENTICENTO IS A CREATIVE AGENCY FOCUSED TO CONCEIVE, DESIGN AND PRODUCE EVENTS FOR INTERNATIONAL BRANDS AND
    CULTURAL ORGANIZATIONS."
  - Video in homepage: "Google Arts & Culture. Installation @ Google Office 6PS London".
  - Lavori in evidenza (pagine `/project/...`):
    - **Nescafè DolceGusto NEO**: "Probably the best coffee in the galaxy", testato da due alieni; formazione con
      proiezioni a 270° (MEET, Terrazza Palestro, sede), astronave iperrealistica "schiantata" in Moscova, reveal
      finale a Terrazza Duomo 21 per media e creator.
    - **Homo Faber / ARTLab**: l'alto artigianato come linguaggio contemporaneo; piattaforma itinerante
      Milano → Copenaghen → Venezia (Homo Faber).
    - **Emporio Armani — Oltre ogni limite**: attivazione EA7 verso Milano Cortina 2026; proiezioni sulle facciate
      dell'Armani Hotel, teaser "Mystery Ice Cube", "The Edge" installazione interattiva a 360°.
    - **DXC Sales Kick Off**: un evento in cui ogni dettaglio è orchestrato dall'intelligenza artificiale.
    - **On Location Olympic Hospitality — Clubhouse 26**: hub dell'Official Hospitality dei Giochi Olimpici e
      Paralimpici Invernali Milano Cortina 2026, ai Dazi di Piazza Sempione, sotto il Braciere Olimpico.
    - **Calvin Klein — Do you have your calvins on?**: "The Call", una cabina telefonica in Piazza Cordusio;
      KPI: +61% traffico in store, +41% vendite denim nella settimana dell'attivazione.
  - ARTlab: "Venticento Eventi presents a new creative spin-off where vision, stories and values come to life
    through ART, CULTURE and LUXURY."
  - Sostenibilità: certificazioni ISO 14001 e ISO 20121, rating EcoVadis e CyberVadis rivisti ogni anno da terzi;
    obiettivo "Full Brand Conversion" entro il 2029 (pratiche sostenibili nel 100% degli eventi); quattro pilastri
    (ambiente, valore sociale, inclusione e diversità, etica e governance). Politica parità di genere UNI/PdR 125:2022.
  - Contatti: HQ Milano, Viale Coni Zugna 5, 20144; Napoli, Via Giuseppe Verdi 18, 80133; +39 342 3341953;
    info@venticento.eu; Instagram `venticentoeventi`, LinkedIn `venticento-srl`. Careers: `/careers/`.
  - Palette dal CSS: nero `#000000`, bianco `#ffffff`, rosso del logo `#ba272d`, verde `#28ac86` (sostenibilità).
  - Font dal CSS: Muli (oggi Mulish), Maitree, Open Sans (tutti Google Fonts).

## Concept

- **Idea portante**: il logo contiene già la regia. "20100" ha due zeri pieni, neri, tagliati da una linea bianca:
  è l'istante prima di ogni evento, la sala al buio e una linea di luce sotto il sipario. Lo scroll apre quella
  linea: dal buio alla visione, dalla visione all'evento. **We encode your vision** diventa letterale: l'idea è
  luce, si traduce in disegno (griglia), poi in produzione (luci, persone, spazio).
- **Prodotto eroe**: i due dischi del logo, in 3D: due sfere nere lucide, tagliate da una lama di luce bianca.
- **Processo raccontato dallo scroll**: Conceive → Design → Produce (le tre parole della frase ufficiale).
- **Particelle**: pulviscolo di luce nella nebbia di scena (haze), che diventa nuvola-idea, griglia, platea di luci.
- **Morphing**: le sfere si aprono come palpebre lungo la linea (morph di geometria); le particelle passano da
  nuvola a griglia-blueprint a platea luminosa; nel finale le sfere si richiudono nel logo.
- **Palette e font**: nero profondo, bianco, rosso `#ba272d` come unico accento (la barra del logo diventa la barra
  di avanzamento dello scroll). Mulish (ex Muli) 200-800 per il display e i testi, Maitree corsivo per le citazioni.
- **Call to action**: sì. Nav: "Scrivici" (mailto info@venticento.eu). Finale: "Scrivici" grande + telefono,
  "Lavora con noi" (careers), Instagram, LinkedIn, sito ufficiale. Nessun form.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`).
- **Scene video previste**:
  1. `venue` — "Accensione": un grande spazio industriale vuoto, quasi buio, una sola linea di luce bianca
     orizzontale sul fondo; la camera avanza piano, la linea si apre in un grande schermo di luce, le teste mobili
     sulle americane si accendono una dopo l'altra nella nebbia. 10 s.
  2. `show` — "Produzione": dall'ultimo fotogramma di `venue`, la camera continua ad avanzare e sale; pareti e
     pavimento si riempiono di proiezioni astratte bianche e rosse, un'installazione a specchio al centro riflette
     i fasci. 10 s.
- **Piano sequenza**: ogni clip è un'unica ripresa continua, niente tagli né dissolvenze; le clip si concatenano.
- **Generati da**: subagente `regista-video`; esito di `scripts/check-video.sh` per ogni clip nella tabella sotto.
- **Nessun testo nei frame**: il testo sta in HTML sopra il video. Nessuna persona riconoscibile.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|

- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 0 | Loader | — | i due dischi del logo, la linea bianca cresce con il progresso reale | "20100" | la linea si allarga e apre la pagina |
| 1 | Hero `#hero` | pin 200% | due sfere nere, lama di luce, pulviscolo; puntatore muove luce e sfere; lo scroll apre le sfere come palpebre | WE ENCODE / YOUR VISION (split) | la linea diventa una fessura di luce → zoom-through nel video |
| 2 | Sala `#sala` | pin 300% | video `venue` in scrub | tre frasi kinetic + frase ufficiale | wipe orizzontale (la linea) |
| 3 | Metodo `#metodo` | pin 300% | particelle: nuvola → griglia → platea; camera orbit/crane; luce rossa che spazza | CONCEIVE / DESIGN / PRODUCE | cambio di colore pieno |
| 4 | Lavori `#lavori` | pin orizzontale | foto ufficiali con reveal a maschera, tilt | titoli e sintesi fedeli, KPI Calvin Klein | — |
| 5 | Show `#show` | pin 250% | video `show` in scrub + muro di foto in parallax a 3 piani | marquee | maschera circolare (lo zero del logo) |
| 6 | ARTlab `#artlab` | — | fondo chiaro | ART / CULTURE / LUXURY | ritorno al nero |
| 7 | Sostenibilità `#sostenibilita` | — | contatore 0→100%, certificazioni | Full Brand Conversion 2029 | — |
| 8 | Finale `#contatti` | — | le sfere tornano e si chiudono nel logo | contatti, CTA | — |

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
- URL: —
- Autovalutazione: —
