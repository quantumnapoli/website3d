# Tortora Chiaia — BURGY TALK (v2, rifacimento)

> Rifacimento completo del concept "Burgy Timez / mixtape" (v1, ancora nella storia git: commit precedenti a questo).
> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

Prompt del committente (9/12/2026), testuale:

> Devo riprendere in mano il sito di Tortora e lo devi stravolgere. Quello che è stato fatto mi sembra un po' anni '80, con animazioni molto dozzinali. Dobbiamo creare un effetto super wow.
>
> Quindi prova a vedere se c'è il sito ufficiale per i miei panini. Crea giusto un paio di animazioni di pochi secondi con Immagine 2: fai esplodere la cosa dei panini, dividili, comunque fai un'animazione che può essere wow.Se lo sai del design, non so perché l'hai presa. Non mi fa impazzire neanche il font. Prova a vedere se c'è qualcosa sul sito internet o sui social con un font più adatto al mondo di una paninoteca.

Lettura: "Immagine 2" = **MAGI-2** (dettatura vocale); "un paio di animazioni" = due clip nuove di pochi secondi:
il panino che **esplode** negli strati e il panino che si **divide** in due.

Secondo prompt del committente (9/12/2026), testuale:

> Ma i panini non li puoi fare in 3D, fanno cagare. Inventati dei panini e scrivi "demo" sopra, magari, per far capire che... Però belle foto di panini. Poi aggiungi qualche elemento figo, magari in 3D, fatto bene e sullo stile di Wild Hope. Altrimenti non va bene.

"Wild Hope" = https://wildhop-3d-concept.netlify.app/ (indicato dal committente).

## Panini demo (deroga esplicita)

La regola "nessun dato del brand inventato" qui ha una deroga chiesta dal committente: i cinque panini
**Vesuvio, Friariello Bomb, Chiaia Night, Pistacchio Club, Lava Cheese** sono inventati, con descrizione e ingredienti inventati.
Per non confonderli col menu vero, ovunque compaiono sono marcati **DEMO**: timbro rotante "PANINO DEMO · NON È NEL MENU",
titolo di sezione "Cinque panini / tutti demo", badge DEMO sulle scatole 3D, bottone "Il menu vero" verso il menu ufficiale.

- Foto: generate con Higgsfield (`gpt_image_2_6`), poi scontornate (`remove_background`); nel sito solo `media/demo/demo-N-cut.webp`
  (1000×1250, trasparente; gli originali a fondo pieno restano su Higgsfield). Costo 16,25 crediti. Nessun testo né logo nelle foto.
- Sezione `#demo` (stile Wild Hop): pin 640vh, un panino per "pagina" con fondo a tinta piena che entra con una tendina diagonale,
  nome gigante condensato dietro al panino, panino che entra/esce in volo, contatore "01 / 05" e ingredienti con filetti.
- Elemento 3D `#spin` (`spin.js`): cinque scatole Tortora modellate in Three.js (spigoli arrotondati, materiale fisico con clearcoat,
  environment da studio con softbox, ombre morbide) su un giradischi da trascinare o con le frecce. La scatola davanti si apre
  sulla cerniera e ne esce la foto del panino; lo sfondo e il nome gigante seguono il panino davanti. Grafiche delle scatole
  disegnate su canvas (logo ufficiale sul coperchio). Senza WebGL: griglia di foto statiche.

## Dati del progetto

- **Brand**: Tortora Burgers & Co. (Tortora Chiaia), Napoli
- **Settore**: `food`
- **Sito ufficiale**: https://www.tortorachiaia.com/ (menu: https://www.tortorachiaia.com/menu-2/)
- **Social**: Instagram https://www.instagram.com/tortorachiaia/ (richiede login, non consultabile da qui)
- **Materiali**: logo SVG ufficiale `media/brand/`, texture carta e logo su carta `media/official/`. Il sito ufficiale
  non pubblica foto di prodotto: i panini seguono le descrizioni del menu.
- **Informazioni verificate** (sito ufficiale, 9/12/2026): I Consigli di Tortora e relative descrizioni,
  "Componi il tuo panino" (pane, carne, formaggio, contorni), indirizzi e orari delle due sedi, delivery esclusivo Glovo,
  frasi del brand ("Gonna let our burgy talk", "Pick your friends, it's time to", "Burger & Co.",
  "Feel so high, feel so satisfied", "All i gotta do is think a burger", "GO ON GLOVO BRO/SIS").
  Nessun prezzo riportato (il menu dice che variano dopo le 16).

## Font: cosa usa il brand e cosa si usa qui

Dal CSS di Elementor del sito ufficiale (`post-7.css`, `post-10.css`):
- **Broadway** (commerciale, art déco anni '20/'80): è il font del wordmark "TORTORA" del logo. È la fonte del
  sapore "anni '80" della v1 (lì sostituito da Limelight). **Non si usa più nel testo**: resta solo dentro il logo SVG.
- **Playball** (script): è il "Burgers & Co." del logo. Anche lui resta solo nel logo.
- **Barlow / Barlow Condensed**: testo e titoletti del sito ufficiale. **Si tiene** (è del brand).

Display nuovo: **Bricolage Grotesque** (Google Fonts, variabile peso/larghezza/optical size). Grottesco grasso e
compatto con ink-trap, da insegna di street food contemporanea: a 800 e larghezza ridotta ha la "ciccia" di un
panino, ai pesi bassi resta leggibile. Sostituisce Limelight + Playball. È una scelta nostra, non del brand.

## Concept

- **Idea portante**: *Burgy Talk* — "Gonna let our burgy talk": il panino parla da solo. Uno studio nero, una luce
  calda di piastra e un filo rosso Tortora: lo scroll fa esplodere il panino, lo taglia in due, lo schiaccia, lo
  ricompone. Niente vinili, niente cassette: il prodotto è l'unico protagonista.
- **Prodotto eroe**: SMaSHBACONTORTORA (doppio smash, bacon USA, doppio cheddar, salsa smokey bacon).
- **Processo raccontato dallo scroll**: esplosione → taglio → i Consigli → smash → componi il tuo → le due sedi → logo.
- **Particelle**: briciole, sesamo e scintille di piastra (Three.js, additive) che seguono la velocità di scroll.
- **Morphing**: le briciole dell'esplosione si ricompongono nella sagoma del logo ufficiale nel finale.
- **Palette**: nero caldo `#0E0B0A`, rosso Tortora `#BF2D3E`, crema `#F4EBDD`, menta `#62BDAA` (accento raro),
  giallo Glovo `#FFC144`.
- **Call to action**: sì. Nav "Go on Glovo" (delivery esclusivo, link reale); a metà "Tutto il menu" (menu-2);
  finale: Glovo + Menu Chiaia + Menu Nazionale + Instagram, indirizzi.

## Video

- **Generatore**: Higgsfield, **MAGI-2** (`magi_2`). Keyframe `gpt_image_2_6_flare`.
- **Scene video nuove**:
  1. `explode` — SMaSHBACONTORTORA sospeso nel nero; esplode al rallentatore: gli strati si separano in verticale,
     briciole, sesamo e gocce di salsa sospese, fili di cheddar che si allungano. Camera in leggero orbit.
  2. `split` — stesso set e luce: il panino si divide in due metà che scorrono a sinistra e a destra, mostrando la
     sezione (due smash, cheddar filante, bacon); la camera avanza verso il taglio.
- **Riusati dalla v1**: `smash.mp4` (pressa sulla piastra), `night.mp4` (Napoli di notte).
- **Piano sequenza**, nessun testo nei frame, check con `scripts/check-video.sh`; generati dal subagente `regista-video`.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| explode | 01 Big bang | start K1 `k-whole` → end K2 `k-exploded`: il panino sospeso si apre in verticale al rallentatore (bun, salsa, cheddar, bacon, smash, cheddar filante, smash, bun), briciole e gocce sospese; orbit lieve di pochi gradi | 6,2 s (148 fr a 24 fps, all-intra 1280×720) | 15 | OK al 1° tentativo (0 tagli, 0 salti, 0 dissolvenze; contact sheet pulito, nessun testo) | `media/explode.mp4` + `explode-poster.jpg` |
| split | 02 Taglio | start K1 `k-whole` → end K3 `k-split`: il panino si apre lungo un taglio verticale, le metà scorrono ai lati e ruotano mostrando la sezione, fili di cheddar nel vuoto; camera quasi ferma con lieve avvicinamento | 6,2 s (148 fr a 24 fps, all-intra 1280×720) | 15 + 15 | OK al 2° tentativo (1° take scartato: la spinta in avanti di MAGI-2 portava il bacon a toccare i bordi del frame; take finale 0 tagli/salti/dissolvenze, contact sheet pulito) | `media/split.mp4` + `split-poster.jpg` |

Keyframe `gpt_image_2_6_flare` (high, 2k, 16:9, 3 × 2,25 crediti; K2 e K3 generati con K1 come `image_references`, poi
rimpiccioliti all'86% / 80% su nero per tenere gli strati dentro il frame): `media/k-whole.webp`, `media/k-exploded.webp`,
`media/k-split.webp`. Portfolio: `media/thumb.jpg` (4:5 da K2), `media/preview.mp4` (dall'explode, 720 px).
Totale crediti v2: **51,75** (immagini 6,75 + video 45). Sorgenti e take scartato in `raw/tortorachiaia/v2/`.

Posizioni nell'ultimo fotogramma reale di `explode` (percentuali dell'altezza del frame, asse dello stack a x ≈ 49%,
pani tra x 35-63%, bacon tra x 31-67%): bun superiore 9-25% (centro ~17%), gocce di salsa 23-30% (~27%),
cheddar 29-38% (~33%), bacon 37-47% (~42%), smash 1 46-55% (~50%), cheddar filante 54-66% (~59%),
smash 2 64-73% (~68%), bun inferiore 74-85% (~79%).
Ultimo fotogramma di `split`: metà sinistra x 16-45%, metà destra x 54-82%, soggetto y 26-70%; vuoto centrale tra le facce
del taglio x ≈ 44,5-54,5% (largo ~10% del frame, centrato a ~49,5%), attraversato dai fili di cheddar.

## Storyboard (come realizzato)

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 01 | **Big bang** `#bang` | pin 420vh | `explode.mp4` scrubbato; scintille/briciole Three.js davanti al video (si allargano e si scaldano con l'esplosione) | "burgy talk" in Bricolage 800: le lettere esplodono insieme al panino; poi diagramma esploso con le etichette degli strati | pannello rosso che sale e si apre in due ante |
| 02 | **Split** `#split` | pin 380vh | `split.mp4` scrubbato | "I Consigli di Tortora" si apre dal centro mentre le metà si separano | due ante rosse si richiudono dai lati → rosso pieno |
| 03 | **Panini demo** `#demo` | pin 640vh | foto scontornate dei 5 panini demo, inclinazione col puntatore | nome gigante dietro al panino, timbro DEMO rotante | tendina diagonale di colore pieno per panino |
| 04 | **Smash** `#smash` | pin 320vh | `smash.mp4` (v1) | "SMASH" cade e resta schiacciato (squash) | maschera circolare dal centro |
| 05 | **Gira** `#spin` | 100vh | giradischi 3D di scatole Tortora (drag, frecce, click), la scatola davanti si apre e ne esce il panino | nome gigante dietro alle scatole | lo sfondo cambia colore col panino davanti |
| 06 | **Sedi** `#sedi` | pin 300vh | `night.mp4` (v1) | Chiaia / Nazionale con orari (in sequenza su mobile) | |
| 07 | **Glovo** `#glovo` | flusso | marquee che segue la velocità e il verso dello scroll | | |
| 08 | **Finale** `#fine` | pin 260vh | le particelle diventano il logo ufficiale (morph, colori del logo) | "Pick your friends, it's time to — Burger & Co." | |

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo nei frame)
- [x] Scena Three.js narrativa con camera movement (parallasse camera col puntatore, particelle che seguono la storia)
- [x] Parallax multilivello (video, particelle, testo; nomi giganti dietro ai panini)
- [x] Morphing (particelle → logo)
- [x] Transizioni non banali (ante rosse, maschera circolare, colore pieno)
- [x] Reveal tipografici (esplosione lettere, clip dal centro, squash)
- [x] Sezioni pinned
- [x] Illuminazione dinamica e profondità (scintille che virano dall'arancio al rosso, vignetta)
- [x] Effetti particellari
- [x] Microinterazioni (cursore, bottoni magnetici, giradischi 3D trascinabile, inclinazione dei panini)
- [x] Fluidità: `perf.mjs` 52 fps su GPU software, 1 long task; mobile verificato a screenshot (390×844); fallback senza WebGL (logo statico)
- [x] Pesi: media 15 MB totali, hero 2,4 MB
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS)
- [x] Screenshot desktop e mobile controllati

## Stato e note

- **Sito demo a scadenza** (richiesta del committente, 10/12/2026): badge fisso "Sito demo · scade tra …" con conto alla rovescia
  (`demo-timer.js`); scadenza nell'attributo `data-expires` dello script in `index.html` (oggi 17/12/2026 23:59, ora di Roma).
  Alla scadenza il sito è coperto da una schermata "Demo scaduta" con link al sito ufficiale. È un blocco lato browser,
  non toglie il sito da Netlify.

- Stato: v2.1 online (panini demo + giradischi 3D; deploy Netlify del 9/12/2026, test remoto PASS)
- URL: https://tortorachiaia-3d-concept.netlify.app
