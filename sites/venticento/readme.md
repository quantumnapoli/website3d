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

## Esperienze interattive (richiesta del committente, 30/11/2026)

"Queste parti in 3D che girano possono essere interattive, quindi con degli effetti, magari glow, dentro; qualcosa di
figo. Il sito che hai fatto va benissimo, lo arricchirei con delle esperienze interattive. Un qualcosa che faccia dire wow."

- **Glow vero (bloom HDR)**: la scena 3D passa da un bloom scritto nel `main.js` (nessuna dipendenza): scena in HDR,
  soglia, tre sfocature a risoluzione dimezzata (due su mobile), composizione con tone mapping. Se il dispositivo non
  regge i render target il sito torna da solo al render diretto.
- **Sfere del logo (hero e finale)**: avvicinando il puntatore la fessura si schiude; **tenendo premuto** la luce si
  carica (le sfere si aprono, i tagli brillano); al rilascio parte un'onda d'urto che attraversa il pulviscolo e le
  sfere rimbalzano elastiche. Un click o un tocco dà un impulso più piccolo.
- **Particelle del metodo**: il puntatore è un campo di forza (le particelle si scostano, vorticano e si accendono);
  **click/tocco** = onda d'urto sferica che attraversa la forma; **trascinando** la forma ruota con inerzia e torna in
  asse; nella sala di "Produce" i fasci rossi seguono il puntatore. Il nucleo dell'idea pulsa come un battito.
- **Pulviscolo**: reagisce al puntatore in tutte le scene 3D.
- **Touch**: stessi effetti con tocco, pressione prolungata e trascinamento orizzontale (`touch-action: pan-y`, lo
  scroll verticale resta libero). Inviti a schermo: "Tieni premuto sulla luce", "Muovi · Trascina · Clicca" /
  "Tocca · Trascina".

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
| `venue` | Accensione | keyframe `gpt_image_2_6_flare` (sala industriale buia, linea bianca orizzontale sul fondo, haze, accenno rosso al pavimento) come `start_image`; dolly-in lungo l'asse centrale, la linea si apre in un grande schermo di luce, le teste mobili si accendono una dopo l'altra, luci rosse radenti al pavimento | 10 s (240 fotogrammi, 24 fps) | 25 + 4,5 (2 keyframe) | OK: nessun taglio né salto; segnalazione "dissolvenza" a 1,4 s = falso positivo (la linea si schiarisce in modo uniforme, verificato fotogramma per fotogramma), contact sheet pulito, nessun testo | `media/venue.mp4` 1280×720 all-intra, `venue-mobile.mp4` 720×406 all-intra, `venue-poster.jpg` |
| `show` | Produzione | `start_image` = ultimo fotogramma reale di `venue`; la camera continua il dolly e sale; lo schermo LED resta solido e mostra linee bianche e onde rosse, proiezioni su muri e pavimento, scultura a specchio (sfera cromata) che sale da una botola al centro, fasci nella haze | 10 s (240 fotogrammi, 24 fps) | 50 (2 tentativi) | OK al 2° tentativo: nessun taglio né salto; segnalazione a 0,4 s = falso positivo (variazione di luce graduale), contact sheet pulito, nessun testo. 1° tentativo scartato: lo schermo bianco diventava trasparente e spariva (dissolvenza non fisica) | `media/show.mp4` 1280×720 all-intra, `show-mobile.mp4` 720×406 all-intra, `show-poster.jpg` |
| `preview` | portfolio | estratto 3-9 s di `show` | 6 s | 0 | OK (stessa ripresa di `show`) | `media/preview.mp4` 720×406, `media/thumb.jpg` 900×1125 (ultimo fotogramma di `show`) |

Crediti spesi in totale: 79,5 (2 keyframe da 2,25 e 3 video MAGI-2 da 25). Keyframe e ultimo fotogramma di `venue` in
`raw/venticento/gen/`, sorgenti originali e tentativo scartato in `raw/venticento/`, versioni GOP in `raw/venticento/media-gop/`.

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

- [x] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo nei frame): `venue` nell'atto 1, `show` nella scena Show
- [x] Scena Three.js narrativa con camera movement: sfere del logo (dolly dentro la fessura), orbit/crane sulle particelle del metodo, finale
- [x] Parallax multilivello (≥ 3 piani): muro di foto su tre piani + video + titolo (scroll e puntatore); immagini ARTlab
- [x] Morphing: le sfere si aprono lungo la linea; 9.000 particelle nuvola → blueprint → sala viva; le sfere si richiudono nel finale
- [x] Transizioni non banali: fessura di luce → video che si apre dalla linea; sala che si chiude in un cerchio da cui nasce l'idea; iride bianca verso ARTlab; wipe rosso e nero verso la sostenibilità
- [x] Reveal tipografici: "encode" (lettere che passano per glifi di codice), frasi cinetiche, parole che si accendono, righe ART/CULTURE/LUXURY opposte, marquee
- [x] Sezioni pinned: atto 1, metodo, lavori (orizzontale), show
- [x] Illuminazione dinamica e profondità: luce chiave che segue il puntatore, rim rossa e luce della fessura legate allo scroll, riflessi da studio procedurale (PMREM), haze; luce rossa che spazza le particelle
- [x] Effetti particellari: pulviscolo di scena + particelle del metodo
- [x] Microinterazioni: cursore "zero tagliato", pulsanti magnetici, tilt sulle foto dei lavori, parallax col puntatore
- [ ] 60 FPS desktop e fluidità su mobile verificati su hardware reale: **non verificato** (solo GPU software: 34,7 fps contro 29,1 di PUOK, stesso strumento); fallback senza WebGL presente (CSS) ma non provato in browser
- [x] Caricamento ottimizzato: loader con progresso reale, video del secondo atto caricato solo all'arrivo dei lavori, immagini lazy webp; peso desktop ~11 MB (video 4,0 + 4,1 MB), mobile ~5 MB
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`, locale e remoto)
- [x] Screenshot desktop e mobile controllati (`scripts/shots-local.mjs`)

## Stato e note

- Stato: online
- URL: https://venticento-3d-concept.netlify.app (progetto Netlify `venticento-3d-concept`)
- Font: Mulish (ex Muli) e Maitree, gli stessi Google Fonts del sito ufficiale.
- Musica di sottofondo: "An Emotional Piano" di PineAppleMusic, da Envato Elements (licenza `8b68de0b-3cb4-4fb0-aa94-9220922bf788`),
  versione loop, file `media/music-loop.mp3` (MP3 128 kbps, 207 s). Il browser non la fa partire senza un gesto dell'utente:
  parte al primo tocco o click, sfuma in volume, si ferma quando la scheda è nascosta. Il pulsante nella nav la attiva o la
  spegne; la scelta resta salvata nel browser. Il file non viene scaricato finché l'utente non ascolta.
- Sistemazione (rev. musica): rimosso un `preload` con valore `as` non valido; `_shared/` rigenerato con `scripts/sync-shared.mjs`
  (il file ScrollTrigger ha il nome con maiuscole, come nel repo).
- Testi: dal sito ufficiale (in inglese) o traduzioni fedeli; i claim restano in inglese ("We encode your vision",
  citazioni ARTlab e sostenibilità). Le frasi cinetiche della sala sono evocative e non affermano fatti.
- Foto: ufficiali, dalle pagine dei progetti e dallo slideshow della homepage (`media/official/`).
- Autovalutazione (1-10): impatto visivo 9, originalità 9, fedeltà al brand 9, animazioni 9, qualità media 9,
  fluidità scroll 8 (da confermare su hardware reale), mobile 8, prestazioni 8, storytelling 9, complessivo 9.
