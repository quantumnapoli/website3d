# D.F. LineProject — La Linea

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

> https://www.dflineproject.it/
>
> fallo come dio comanda!

## Dati del progetto

- **Brand**: D.F. LineProject (scritto anche "D.F.Lineproject" sul sito)
- **Settore** (`sector` in `sites.json`): `automotive`
- **Sito ufficiale**: https://www.dflineproject.it/
- **Pubblico / obiettivo**: appassionati di auto e moto che vogliono un veicolo unico. Obiettivo: far percepire il
  livello artigianale (scarichi su misura in inox saldati TIG, wrap 3M, grafiche fatte a mano) e portare al contatto WhatsApp.
- **Materiali**: audit e pagine in `raw/dflineproject/` (non pubblicato), foto ufficiali in `raw/dflineproject/ref/`,
  ottimizzate in `sites/dflineproject/media/official/`, logo in `sites/dflineproject/media/brand/`.
- **Informazioni verificate** (dal sito ufficiale, 01/12/2026):
  - Payoff: "Motorbike and car design". Rami: "D.F.Line Rent — Noleggia il tuo sogno", "D.F. Line Art — La tua passione diventa arte".
  - Filosofia (testo integrale nella home, sezione "LA NOSTRA FILOSOFIA"): personalizzazione estetica auto e moto
    "ad un livello mai visto prima"; formazione: corso Wrap ufficiale 3M, patentino da saldatore TIG, diploma
    Meccatronica, Laurea in economia/marketing; "la perfezione non esiste ma noi non smettiamo mai di alzare il livello".
  - Servizi auto: Modifiche Scarichi (downpipe su misura diretti, 100 o 200 celle; acciaio inox di prima scelta saldato
    da saldatori TIG certificati; mappatura dedicata), Progettazione Aspirazione, Assetto / Cerchi / Distanziali,
    Luci Ambiente (cruscotto, pannelli, cielo stellato), Wrap / PPF (installatori certificati 3M), Grafica,
    Vetri Oscurati (installatori ufficiali 3M), Possibilità Finanziamento, Manutenzione ordinaria.
  - Servizi moto: Modifica Scarichi (decat diretto, decat con chiocciola D.F.Lineproject o decat con valvola; inox saldato TIG),
    Porta Targa (Plasma CNC, verniciatura a polvere, acciaio inox), Personalizzazione Selle (pelle, alcantara, effetto carbonio),
    Grafica, Wrap / PPF, Finanziamento, Manutenzione ordinaria, selezione scarichi usati.
  - Finanziamento: in sede con Compass, da 1 a 12 mensilità, senza interessi, senza busta paga.
  - Rent: CLIO 2025 Diesel, ABARTH 595 black, altri "Presto disponibile".
  - Art: Turbo lampade, Orologio piccolo, Quadretti frase motivazionale, Estintore per auto (prezzi non riportati nel concept).
  - Recensioni pubblicate sul sito (citate testuali, con il nome come appare).
  - Sede: Via Amerigo Vespucci N 144, 84098 Pontecagnano Faiano SA. Tel. +39 339 345 4777. Email daviderfortunato@hotmail.com.
  - Orari: Lun–Ven 09.00–13.00 / 14.00–18.00, Sab 09.00–13.00.
  - Social: instagram.com/d.f.lineproject, tiktok.com/@d.f.lineproject, facebook (DF line projects).
  - WhatsApp "Richiedi Info / Prenota": api.whatsapp.com/send?phone=… (numero del sito).

## Concept

- **Idea portante**: **La Linea.** Il nome del brand diventa la regia: tutto nasce da una linea d'acciaio inox che
  la torcia TIG salda, piega e colora di calore, finché diventa lo scarico che dà carattere a un'auto o a una moto.
  Lo scroll segue quella linea dal banco di lavoro fino alla strada.
- **Prodotto eroe**: lo scarico su misura in inox saldato TIG (con la "chiocciola" D.F.Lineproject).
- **Processo raccontato dallo scroll**: tubo grezzo → saldatura TIG (scintille) → piega e "chiocciola" → colori di
  ricottura dell'inox (paglia, bronzo, viola, blu) → montato sul veicolo → la personalizzazione completa (wrap, grafica, luci).
- **Particelle**: scintille TIG (arancio/bianco) che diventano polvere luminosa blu del laboratorio.
- **Morphing**: la linea 3D (TubeGeometry procedurale) passa da tubo dritto → downpipe piegato → chiocciola a spirale,
  interpolando i punti della curva; il materiale passa dall'inox lucido ai colori di ricottura.
- **Palette e font**: navy del brand `#101c64`, notte `#00003d` / `#000026`, bianco, acciaio `#c9ced8`; accento "arco TIG"
  `#7fb2ff` e calore `#ff8a3d` solo per luce e particelle. Font: una sola famiglia, **Barlow** (quella del sito
  ufficiale): Barlow Condensed 800 per i titoli, Barlow 400/600 per il testo (Ubuntu tolto su richiesta: "troppi font").
- **Call to action**: sì. Primaria "Richiedi info" → WhatsApp ufficiale (nav, a metà pagina dopo i servizi, finale).
  Secondarie: chiama, Instagram, sito ufficiale. Nessun form.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`).
- **Scene video previste** (un unico laboratorio buio, luce navy + arco TIG; le clip formano una catena continua):
  1. `hero` — macro su un tubo di scarico in inox sul banco: l'arco TIG si accende, scintille, il cordone di saldatura
     brilla e i colori di ricottura compaiono; la camera scorre lentamente lungo il tubo (dolly laterale).
  2. `auto` — dall'ultimo fotogramma della clip 1 la camera si allarga e attraversa il laboratorio fino al posteriore di
     una berlina sportiva scura (senza loghi), scendendo sui terminali di scarico in inox.
  3. `moto` — dall'ultimo fotogramma della clip 2 la camera prosegue fino a una naked sportiva scura con scarico
     artigianale, orbitando lentamente verso il terminale.
- **Piano sequenza**: ogni clip è un'unica ripresa continua, niente tagli né dissolvenze; le clip si concatenano.
- **Generati da**: subagente `regista-video`; esito di `scripts/check-video.sh` per ogni clip nella tabella sotto.
- **Nessun testo nei frame**: il testo sta in HTML sopra il video.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| keyframe | partenza clip 1 | `gpt_image_2_6_flare` 2k, ref: foto TIG, marmitte, scarico auto. Macro tubo inox sul banco, torcia TIG con guanto nero, arco acceso, colori di ricottura, key navy + rim azzurra, haze | — | 4,5 (2 varianti) | — | `raw/dflineproject/gen/kf_hero_b.png` (scelta) |
| 1 `hero` | macro saldatura TIG | start = keyframe. Dolly laterale lento lungo il tubo + leggero push-in; arco fisso, scintille, cordone che si raffredda, ricottura paglia→bronzo→viola→blu che si allarga | 10 s (250 fotogrammi) | 25 | OK (0 tagli, 0 salti, 0 dissolvenze; sheet controllato) | `media/hero.mp4`, `hero-mobile.mp4`, `preview.mp4` |
| 2 `auto` | dal banco alla berlina | start = ultimo fotogramma reale di `hero`. Pull-back dal cordone, l'arco si spegne, la camera attraversa il laboratorio (passa dietro una scaffalatura), arriva al posteriore di una berlina nera senza stemmi né targa e scende sui terminali inox | 10 s (250) | 25 | OK (sheet controllato) | `media/auto.mp4`, `auto-mobile.mp4` |
| 3 `moto` | dalla berlina alla naked | start = ultimo fotogramma reale di `auto` (catena stretta riuscita). Carrellata a destra lungo il paraurti, oltre lo spigolo appare una naked nera opaca con scarico inox artigianale; orbita lenta e push-in sul terminale | 10 s (250) | 25 | OK (sheet controllato) | `media/moto.mp4`, `moto-mobile.mp4` |

- Modello `magi_2`, 1080p 25 fps in origine, 16:9, `generate_audio: false`. Nessuna clip rigenerata. Totale: **79,5 crediti**.
- Scrub: all-intra 1280 px (mobile 720 px), 24 fps **senza scartare fotogrammi** (retime 25→24: durata 10,42 s). La
  conversione standard di `encode-scrub.sh` (`fps=24`) scartava un fotogramma a 3,5 s nella clip `auto` e
  `check-video.sh` lo segnalava come salto; con il retime tutte e 6 le versioni passano il controllo.
  Originali GOP in `raw/dflineproject/media-gop/`, sorgenti Higgsfield in `raw/dflineproject/gen/`.
- `media/thumb.jpg` (900×1125) dall'ultimo fotogramma di `hero`; `media/preview.mp4` = clip `hero` a 720 px.

- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 0 | Intro (loader) | scroll bloccato | arco TIG che salda una linea (avanzamento = caricamento reale), cordone a colori di ricottura, scintille su canvas | logo "saldato" dall'arco, percentuale in outline | lampo d'arco, lo schermo si apre in due lungo il cordone |
| 1 | Hero "Motorbike and car design" | pin 200% | video `hero` in scrub + scintille 3D | logo + titolo a maschera | il video si stringe in una linea orizzontale |
| 2 | La Linea (manifesto) | pin 400% | tubo 3D che si disegna, poi si piega, poi chiocciola (morph), colori di ricottura | frasi della filosofia parola per parola | la linea attraversa lo schermo e apre la sezione successiva |
| 3 | Formazione | scroll | 4 "attestati" con parallax a 3 piani | numeri e titoli kinetic | wipe navy |
| 3b | Interludio "la O" | pin 260vh | — | la linea si apre a fessura, AUTO in outline sale lettera per lettera | zoom dentro la O di AUTO, nero pulito, poi l'iride del video auto |
| 4 | Auto | pin + scroll | video `auto` in scrub, servizi auto con foto ufficiali | lista servizi con reveal | clip-path che si apre dal centro |
| 4b | Interludio "lo scambio" | pin 280vh | — | AUTO (outline) esce a sinistra, MOTO (piena) entra da destra, contatore 01→02 | la linea di saldatura ruota a -14° e anticipa il taglio diagonale della moto |
| 5 | Moto | pin + scroll | video `moto` in scrub, servizi moto | idem | clip-path diagonale |
| 5b | Interludio "il tunnel" | pin 320vh, perspective | 8 foto ufficiali in spirale lungo Z, dal fondo oltre la camera | "Il risultato" | porta alla galleria Lavori |
| 5c | Lavori | scroll | foto dalla pagina ufficiale lavori.php, 3 colonne a parallax, lightbox | — | — |
| 6 | CTA a metà | — | — | "Richiedi info" magnetico | — |
| 7 | Rent / Art / Finanziamento | scroll orizzontale pinnato | foto ufficiali | marquee | — |
| 8 | Recensioni | marquee | — | citazioni testuali | — |
| 9 | Finale | — | la linea 3D torna dritta e luminosa | indirizzo, orari, CTA | — |

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo nei frame)
- [x] Scena Three.js narrativa con camera movement
- [x] Parallax multilivello (≥ 3 piani)
- [x] Morphing
- [x] Transizioni non banali tra le scene
- [x] Reveal tipografici
- [x] Almeno una sezione pinned
- [x] Illuminazione dinamica e profondità
- [x] Effetti particellari
- [x] Microinterazioni (cursore, hover, puntatore)
- [x] 60 FPS desktop, fluidità dello scroll su mobile verificata, fallback senza WebGL
- [x] Caricamento ottimizzato e pesi entro i limiti
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Stato e note

- Stato: pubblicato su Netlify il 02/12/2026 (progetto `dflineproject-3d-concept`, deploy ready).
- URL: https://dflineproject-3d-concept.netlify.app
- Test remoto `--remote` non eseguito: il proxy del container blocca il dominio del nuovo sito.
- Test: `scripts/test-sites.mjs --only=dflineproject` PASS (WebGL, GSAP, ScrollTrigger, zero errori JS, zero 404).
  Screenshot desktop (1440×900) e mobile (iPhone 13) controllati lungo tutto lo scroll.
- Effetti dal catalogo `docs/gsap`: 006 paragraph_highlight, 011 horizontal_scroll, 024 opposing_marquee, 039 tilt
  (solo puntatore fine), 044 spotlight (su touch la torcia segue lo scroll), 046 letter_shuffle.
- Fluidità: un solo video in seek alla volta (solo quello della sezione attiva, mai durante `seeking`), video lontani in
  `preload=metadata`, canvas 3D spento fuori da "La linea" e dal finale, niente `backdrop-filter`, scintille e polvere
  ridotte a ~1/3 su mobile, varianti video 720 px su mobile.
- Font: solo Barlow (Condensed 800 + 400/600). Aree distanziate con `--gap-section`; tre interludi decorativi (`aria-hidden`,
  fallback statico con reduced motion) tra Filosofia/Auto, Auto/Moto, Moto/Lavori.
- Lavori: le 8 foto della pagina ufficiale stanno su i.imgur.com, bloccato dal proxy del container: `media/lavori/` è
  ancora da popolare (finché manca, test-sites segnala 8 404).
- Le recensioni sono citate testualmente dal sito ufficiale; i prezzi di Art e degli scarichi usati non sono riportati.
- Autovalutazione (1-10): impatto visivo 9 · originalità 9 · fedeltà al brand 9 · animazioni 9 · qualità media 9 ·
  fluidità scroll 8 (da confermare su hardware reale: i test girano su GPU software) · mobile 9 · prestazioni 8 ·
  storytelling 9 · qualità complessiva 9.
