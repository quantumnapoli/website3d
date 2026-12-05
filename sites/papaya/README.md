# Papaya — Da mezzogiorno all'alba a Zrće

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

```
https://www.cavoparadiso.gr/
https://dc10ibiza.com/en/
https://papaya.com.hr/

Fai tre siti. Bellissimi
```

## Dati del progetto

- **Brand**: Papaya (club all'aperto sulla spiaggia di Zrće, Novalja, isola di Pag, Croazia)
- **Settore** (`sector` in `sites.json`): club / nightlife (il registro lo gestisce il coordinatore: questa cartella non tocca `sites.json`)
- **Sito ufficiale**: https://papaya.com.hr/
- **Pubblico / obiettivo**: chi organizza l'estate tra after beach e notte a Zrće; portare al calendario eventi e all'area VIP ufficiali.
- **Materiali**: logo, stella e favicon ricavati dalle immagini ufficiali (`media/brand/`); foto ufficiali del sito ricompresse in webp (`media/official/`);
  sorgenti e generazioni in `raw/papaya/` (fuori dalla cartella pubblicata).
- **Informazioni verificate** (pagine ufficiali papaya-club, zrce-beach, timeline, vip, traveling-to-novalja):
  - indirizzo: Zrce Beach, Slatinska cesta 93, 53291 Novalja;
  - due feste al giorno: after beach dalle 15 alle 20, notte dalle 22 alle 6;
  - capienza circa 4500 persone, circa 32.000 piedi quadrati, vista sull'Adriatico e sul Velebit, Main Arena;
  - main stage ridisegnato come "open-shell" nel giugno 2014;
  - DJ Mag Top 100 Clubs: 2013 #25, 2014 #23, 2015 #20, 2016 #11, 2017 #9, 2018 #6, 2022 #10, 2026 #29 (badge ufficiale);
  - festival ospitati: Hideout, Sonus, Barrakud, Fresh Island, Big Beach Spring Break;
  - artisti passati dal club (dalla timeline ufficiale): Tiësto, Armin van Buuren, Hardwell, Paul Kalkbrenner, Carl Cox, Solomun, Jamie Jones, Calvin Harris;
  - area VIP rialzata con la vista migliore sul palco e sull'alba che sorge dietro lo stage;
  - aeroporto di Zara a circa 85 km; traghetto Prizna–Žigljen attivo tutto il giorno d'estate.
- **Link ufficiali usati**: calendario `/events`, VIP `/vip`, gallerie `/galleries`, shop `/shop`, video `/videos`, viaggio `/about/traveling-to-novalja`,
  Boat Party https://zrceboozecruise.com/, alloggi https://www.papayatravel.eu/. Nessun profilo social verificato: nessun link social.
- **Font**: Montserrat (500–900) come sostituto libero del ProximaNova commerciale del sito ufficiale.

## Concept

- **Idea portante**: una giornata intera a Zrće in una pagina, da mezzogiorno all'alba. Luce del giorno dominante e colori saturi in gerarchia
  (magenta, giallo, azzurro, verde del brand), tipografia grande e piena: l'opposto del nero/oro di Cavo Paradiso e del rosso/nero di DC-10.
- **Prodotto eroe**: una papaya procedurale in Three.js (mezzo frutto: buccia con colori per vertice, polpa a shader con fibre, semi lucidi instanziati)
  davanti a un disco-sole che fa da finestra sulle foto del club.
- **Processo raccontato dallo scroll**: drone dal mare al palco (video) → la giornata in 4 capitoli pinnati (Mezzogiorno, Tramonto, Notte, Alba)
  con cielo, luci e camera che cambiano → la notte sotto l'arco (video) → classifica DJ Mag → l'isola → esperienze → finale.
- **Particelle**: 540 coriandoli instanziati (240 su mobile) nei colori ufficiali, con fisica a molla: esplodono a ogni cambio di capitolo, si inclinano
  e salgono con la velocità dello scroll, si scansano dal mouse; al tocco esplodono intorno al dito (variante touch).
- **Morphing**: i coriandoli si ricompongono nel logo (stella campionata dalla maschera ufficiale + anello aperto): attorno al disco di notte, a pieno schermo nel finale.
  Il disco passa da una foto all'altra con una tendina dal basso.
- **Palette**: `#b62686` magenta, `#fdd835` giallo, `#bbe4f7` azzurro, `#4caf50` verde, inchiostro `#140a16`.
- **Call to action**: sì. "Calendario ↗" nella nav; nel finale "Calendario e biglietti" → https://papaya.com.hr/events e "Area VIP" → https://papaya.com.hr/vip.
- **Musica**: loop house estivo a 124 bpm (ElevenLabs Music via Higgsfield), 40 battute tagliate a 19,364 s con crossfade di 40 ms, -18 LUFS; parte solo dal pulsante.

## Video

- **Generatore**: Higgsfield, **MAGI-2** (`magi_2`), 1080p, senza audio. Fotogrammi chiave con `gpt_image_2_6_flare` partendo dalle foto ufficiali come riferimento.
- **Piano sequenza**: ogni clip è un'unica ripresa; l'hero è una catena di due clip, la seconda generata dall'ultimo fotogramma reale della prima.
- **Nessun testo nei frame**: le lettere "PAPAYA" sul palco del fotogramma finale sono state tolte con un edit prima della generazione.
- Codifica all-intra per lo scrub (`scripts/encode-scrub.sh`, poi crf alzato per stare nei pesi).

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| hero-v1 | drone sul mare verso il palco (start + end image) | volo continuo in avanti e in discesa sul mare turchese fino alla folla davanti all'arco | 10 s (usati 0–4,6 s) | 25 | **scartata la coda**: taglio netto a 6,88 s e cupola con segni simili a loghi | `raw/papaya/gen/hero-v1.mp4` |
| hero-b | continuazione dall'ultimo frame | il drone sale e piega verso l'arco bianco | 8 s | 20 | **scartata**: emblemi sfocati sulla cupola | `raw/papaya/gen/hero-b.mp4` |
| hero-b2 | continuazione dall'ultimo frame | il drone piega subito a sinistra lungo la riva fino alla folla davanti all'arco, superfici senza marchi | 8 s (usati 0–7,0 s) | 20 | OK | `raw/papaya/gen/hero-b2.mp4` |
| **hero** | catena hero-v1 [0–4,6 s] + hero-b2 [0–7,0 s] | — | 11,54 s | — | **piano sequenza OK** (nessun taglio, salto o dissolvenza; contact sheet controllato) | `media/hero.mp4` (4,67 MB), `media/hero-mobile.mp4` (2,4 MB) |
| **notte** | notte, carrellata nella folla verso l'arco | avanzata continua tra le mani alzate, coriandoli e colonne di fiamme vere, fasci magenta e ambra | 8,08 s | 20 | **piano sequenza OK** | `media/notte.mp4` (3,5 MB), `media/notte-mobile.mp4` (2,1 MB) |

Altri asset generati: 6 immagini (13,5 crediti: 4 fotogrammi chiave + 2 edit per togliere scritte), musica (5,82 crediti). **Totale ≈ 104 crediti** su 300.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero | 340vh sticky | video drone scrubbato; papaya a destra che vola via mentre il drone parte | "Da *mezzogiorno* all'alba." in tre righe, badge #29, orari 15–20 / 22–06 | iride: il video si chiude in un cerchio che diventa il disco-sole con la papaya |
| 2 | La giornata | pin di 3,6 schermi | 4 stati di cielo, luci, camera e foto del disco; esplosione di coriandoli a ogni capitolo | orologio gigante 12:00 → 20:00 → 22:00 → 06:00 con lettere che si rimescolano, rail dei capitoli | tendina dal basso nel disco, crossfade dei colori di cielo e luci |
| 3 | La notte | 300vh sticky | video notte scrubbato con leggero zoom indietro | "La notte / sotto l'arco" (seconda riga solo contorno), 3 fatti | oblò circolare che si apre dal centro |
| 4 | Classifica | libero | — | contatore 100 → 29, barre DJ Mag che crescono, marquee a due righe opposte con festival e artisti | — |
| 5 | L'isola | libero | 4 foto ufficiali su piani di profondità diversi, parallasse con scroll e puntatore | "Pag. Novalja. Zrće." a lettere | reveal a clip-path |
| 6 | Esperienze | libero | 6 card (tilt col mouse, ventaglio in entrata su touch) | — | — |
| 7 | Finale | libero | i coriandoli disegnano il logo su cielo magenta | "La prossima / alba è tua." | esplosione dei coriandoli al passaggio sui pulsanti |

Effetti dal catalogo `docs/gsap/`: 024 (marquee opposti), 046 (orologio con lettere rimescolate), 039 (tilt delle card, con variante touch a ventaglio),
pulsanti magnetici, parallasse multilivello col puntatore.

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo nei frame)
- [x] Scena Three.js narrativa con camera movement (4 stati di camera, luci e cielo nella giornata, entrata elastica)
- [x] Parallax multilivello (≥ 3 piani): foto dell'isola su 4 profondità + puntatore
- [x] Morphing (coriandoli → logo, foto → foto nel disco)
- [x] Transizioni non banali tra le scene (iride video → disco, oblò della notte)
- [x] Reveal tipografici (righe, lettere, orologio rimescolato, contatore)
- [x] Almeno una sezione pinned (la giornata)
- [x] Illuminazione dinamica e profondità (key, rim, emisferica che cambiano per capitolo; alone del sole)
- [x] Effetti particellari (coriandoli con fisica)
- [x] Microinterazioni (cursore a stella, coriandoli che si scansano, tilt, magneti, esplosione al tocco)
- [x] Fallback senza WebGL e `prefers-reduced-motion`
- [x] Pesi entro i limiti (hero 4,67 MB, notte 3,5 MB, immagini < 400 KB, cartella 16,8 MB con le varianti mobile)
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Stato e note

- Stato: completo, da pubblicare (nessun deploy fatto da questa sessione).
- Perf (`scripts/perf.mjs`, Chromium headless con SwiftShader, cioè GPU software): desktop 39,8 fps medi, p95 50 ms; mobile 58,5 fps, p95 16,8 ms.
  Ottimizzazioni: papaya nella lista opaca (lo z-buffer scarta i frammenti coperti), disco con 2 texture campionate per frame invece di 4,
  alone del sole calcolato nello shader del cielo invece che in un piano additivo a tutto schermo, mipmap senza anisotropia,
  quad del cielo spento quando è trasparente, DPR max 1,25, canvas spento quando la sezione notte copre lo schermo.
- Autovalutazione (0–10): concept 9, impatto visivo 9, motion e transizioni 9, 3D 9, coerenza col brand 9, tipografia 9, mobile 9, performance 8.

- Online: https://papaya-3d-concept.netlify.app (test remoto PASS, 05/12/2026)
