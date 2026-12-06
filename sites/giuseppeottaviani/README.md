# Giuseppe Ottaviani — The Sound Architect

> Sito di un artista (musica elettronica). Online su
> https://giuseppeottaviani-sound-architect.netlify.app (sito Netlify `giuseppeottaviani-sound-architect`,
> id `65a15a93-6170-435c-a9fb-4ce1ea96ca08`). Non è `giuseppeottaviani-3d-concept`, che è un altro sito e non va toccato.

## Deroghe alle regole della repo (decise col committente, valgono per questo sito)

- **Next.js invece di HTML/CSS/JS statici.** Il sito è nato fuori dalla repo in Next.js 15 (export statico) ed è stato
  salvato qui com'è. Ha un build step: `npm install && npm run build` produce `out/`, che è la cartella da pubblicare
  (`netlify.toml` lo dice a Netlify). Non usa `shared/engine` né `_shared/`: ha il suo motore in `src/scene/`.
  Se si lancia `node scripts/sync-shared.mjs` senza slug, la cartella `_shared/` che compare qui non serve e non va committata.
- **Non è in `sites.json`.** `scripts/test-sites.mjs` e `scripts/perf.mjs` servono `sites/<slug>/index.html` così com'è:
  con un sito che va compilato fallirebbero. Le prove di questo sito sono in `docs/11-qa-report.md`.
  Il porting al formato statico della repo è un lavoro a parte, non ancora chiesto.
- **Nessun video Higgsfield.** Decisione del committente («Nessun video, deroga»): niente video di sfondo scroll-driven.
  Il racconto è tutto nella scena Three.js.
- **Testi del sito in inglese** (pubblico internazionale dell'artista); documentazione di progetto in italiano.

## Prompt del progetto

# GIUSEPPE OTTAVIANI — THE SOUND ARCHITECT

## MISSION

Agisci come uno studio creativo internazionale specializzato in digital experiences, creative coding, art direction, motion design, sound design e creative development.

L'obiettivo è progettare e sviluppare il nuovo sito di Giuseppe Ottaviani con una qualità creativa, estetica e tecnologica da Awwwards Site of the Month e potenzialmente Site of the Year.

Non creare un sito vetrina per un DJ.

Crea un'opera digitale interattiva in cui il suono diventa architettura e l'architettura diventa interfaccia.

Concept:

THE SOUND ARCHITECT

Beyond the music. Inside the experience.

## 01 — RESEARCH & BRAND PROTECTION

Studia obbligatoriamente:

- https://www.giuseppeottaviani.com/
- https://www.giuseppeottaviani.com/category/news/
- https://www.giuseppeottaviani.com/wp-content/uploads/2025/08/Logo-outlines-300x108.png
- https://linktr.ee/giuseppeottaviani
- https://www.youtube.com/@giuseppeottaviani
- https://www.armadamusic.com/news/giuseppe-ottaviani-unveils-highly-anticipated-album-under-ottagon-alias

Analizza il codice CSS, le immagini, i font, i loghi e gli asset pubblicamente accessibili del sito originale.

Identifica le caratteristiche visive di Giuseppe Ottaviani, OTTAGON, Eight, Live 2.0 e Live 3.0.

Mantieni il logo originale dell'artista. Non ridisegnarlo, non reinterpretarlo, non sostituirlo con una scritta generica.

Utilizza fotografie ufficiali. Non generare un volto artificiale dell'artista.

OTTAGON deve essere il centro dell'innovazione creativa, ma Giuseppe Ottaviani deve rimanere il brand principale del sito.

Non inventare informazioni biografiche, concerti, pubblicazioni o collaborazioni.

## 02 — ART DIRECTION

Costruisci un universo visivo che unisca:

- Apple Product Design.
- Industrial design di Teenage Engineering.
- Architettura parametrica monumentale.
- Installazioni audiovisive contemporanee.
- Arte generativa.
- Minimalismo editoriale svizzero.
- Scenografia elettronica.
- Precisione geometrica.

Non utilizzare queste reference per copiare layout esistenti, ma per raggiungere lo stesso livello di precisione.

Palette progettuale:

- Obsidian: #08090B
- Carbon: #191B1E
- Titanium: #A4A6AA
- Porcelain: #F1F0EC
- Electric Blue: #426CFF

Electric Blue deve occupare una porzione minima della composizione.

L'illuminazione deve essere prevalentemente bianca, architettonica e fisicamente credibile.

Font proposti, da verificare rispetto al materiale originale:

- Space Grotesk per titoli e display.
- Manrope per testi e navigazione.
- IBM Plex Mono per numerazioni, coordinate e microelementi tecnici.

Il logo ufficiale non deve essere ricostruito attraverso questi font.

Utilizza una griglia desktop di 12 colonne, una griglia tablet di 8 colonne e una griglia mobile di 4 colonne.

Margini desktop generosi, indicativamente 64–80 px.

Hero typography desktop fra 100 e 160 px su schermi ampi, adattata alla viewport.

Tipografia responsiva attraverso clamp().

Gli elementi grafici devono avere proporzioni precise e riconoscibili.

Vietati:

- Glassmorphism generico.
- Gradienti viola.
- Card arrotondate da startup.
- Estetica cyberpunk da template.
- Particelle puramente decorative.
- Sfere 3D casuali.
- Tunnel infiniti privi di significato.
- Icone generiche per rappresentare la musica.
- Interfacce da videogame.
- Equalizzatori ornamentali.
- Glitch ripetitivi.
- Effetti neon incontrollati.
- Animazioni uguali per ogni sezione.
- Layout standard da sito musicale.

## 03 — THE PERSISTENT WORLD

Il sito deve essere concepito come un unico mondo digitale persistente.

Non creare otto sezioni con otto animazioni scollegate.

Costruisci una scena centrale che evolve continuamente e assume funzioni differenti durante l'esperienza:

FREQUENCY → INSTRUMENT → PORTAL → ARCHITECTURE → MUSIC → STAGE → WORLD → INFINITY

L'oggetto principale deve conservare continuità visiva durante le trasformazioni.

Le sue forme devono essere derivate da un sistema geometrico ottagonale.

Utilizza una scena Three.js persistente, orchestrata attraverso GSAP e ScrollTrigger.

I contenuti editoriali, il menu, le informazioni commerciali e i testi devono essere elementi HTML reali.

Il canvas non deve sostituire l'intero DOM.

## 04 — EXACT HERO COMPOSITION

Realizza una hero di almeno 100svh.

Header:

- Logo ufficiale in alto a sinistra.
- Music, Live, OTTAGON nella parte superiore.
- Menu minimale a destra.
- Nessuna navbar pesante.

Composizione principale:

- Colonne 1–7: tipografia monumentale.
- Colonne 6–12: grande struttura ottagonale.
- Sovrapposizione controllata fra tipografia e struttura.
- Fotografia autentica di Giuseppe Ottaviani integrata nel mondo visivo.

Headline:

THE SOUND
ARCHITECT.

Sottotitolo:

Beyond the music. Inside the experience.

CTA primaria:

ENTER THE SOUND

Footer della hero:

- SOUND OFF / ON.
- Scroll to explore.
- Indicatore capitoli 01–08.
- Linea di avanzamento estremamente sottile.

L'oggetto ottagonale deve avere la qualità visiva di un prodotto di industrial design.

Non utilizzare un semplice torus o una geometria low-poly.

Costruisci una struttura composta da:

- Otto segmenti indipendenti.
- Superfici metalliche.
- Elementi derivati dalle tastiere.
- Illuminazione perimetrale.
- Microcomponenti.
- Layer interni.
- Dettagli coerenti con il progetto reale.

La ricostruzione deve essere dichiaratamente artistica se non sono disponibili modelli CAD ufficiali.

La composizione iniziale deve essere già visivamente straordinaria prima che parta qualsiasi animazione.

## 05 — ENTRANCE MOTION

Nessun preloader obbligatorio di diversi secondi.

Mostra immediatamente logo, composizione e navigazione.

Durante l'ingresso:

0–400 ms: apparizione controllata degli elementi editoriali.

400–1000 ms: illuminazione progressiva della struttura.

1000–1800 ms: lieve avvicinamento della camera e rivelazione dei dettagli.

Il mouse modifica leggermente la prospettiva e l'illuminazione.

Non utilizzare rotazioni continue automatiche.

La scena deve sembrare viva anche quando è quasi immobile.

## 06 — SCROLL CHOREOGRAPHY

Costruisci una coreografia controllata dallo scroll, con momenti di accelerazione, sospensione e rilascio.

Non imporre uno scroll eccessivamente lungo.

Non utilizzare un video lineare come sostituto della scena interattiva.

### CHAPTER 01 — THE ORIGIN

Una frequenza genera una linea.

La linea si suddivide attraverso trasformazioni matematiche e genera otto direzioni.

Utilizza SVG, shader o geometrie dinamiche.

### CHAPTER 02 — THE INSTRUMENT

Le otto direzioni diventano componenti fisiche.

Gli strumenti si assemblano secondo una configurazione ottagonale.

La camera passa da una prospettiva frontale a una vista dall'alto.

Inserisci fotografia e racconto dell'artista attraverso maschere geometriche.

### CHAPTER 03 — THE PORTAL

La struttura ottagonale ruota progressivamente di 90 gradi.

Da strumento orizzontale diventa portale verticale.

La camera attraversa fisicamente l'apertura.

Durante il passaggio, la tipografia si allontana e la prospettiva cambia.

Questa deve essere una delle signature transitions del progetto.

### CHAPTER 04 — THE MUSIC

L'interno del portale diventa una galleria di architetture sonore.

Ogni release selezionata ha un'identità visiva specifica.

Integra artwork originali, titolo, anno, informazioni e collegamenti ufficiali.

Utilizza il movimento orizzontale soltanto dove coerente.

Prevedi una vista archivio tradizionale accessibile.

Non inventare interpretazioni musicali spacciandole per caratteristiche ufficiali degli album.

### CHAPTER 05 — THE PERFORMANCE

La geometria centrale evolve fino ad assumere le proporzioni di un palco.

Attraverso una transizione match-cut, allinea la geometria virtuale con fotografie o filmati ufficiali.

Il mondo digitale deve sembrare trasformarsi nella performance reale.

Presenta i differenti progetti live con la rispettiva identità.

### CHAPTER 06 — THE CREATION

Introduci il Sound Architecture Studio.

L'utente può modificare otto componenti e generare una propria architettura audiovisiva.

L'interazione deve essere realmente funzionante.

### CHAPTER 07 — THE WORLD

La struttura si apre e si trasforma in un sistema geografico.

Presenta le date ufficiali delle performance.

Realizza una vista editoriale con città, date, location e link ai biglietti.

Non inserire date finte.

La consultazione deve essere immediata anche senza utilizzare la modalità immersiva.

### CHAPTER 08 — THE INFINITY

Le geometrie convergono progressivamente verso una frequenza originaria.

La chiusura deve richiamare visivamente il primo capitolo.

Inserisci contatti, booking, management, musica e possibilità di ritornare all'esperienza.

## 07 — SIGNATURE INTERACTION: SOUND ARCHITECTURE STUDIO

Questa è la funzionalità proprietaria del progetto.

Non creare un mixer audio tradizionale.

Crea uno strumento di composizione audiovisiva attraverso cui l'utente costruisce uno spazio architettonico.

Otto componenti progettuali:

01 — Pulse
02 — Bass
03 — Rhythm
04 — Texture
05 — Harmony
06 — Melody
07 — Atmosphere
08 — Elevation

Questi componenti sono una proposta creativa per il sito, non le funzioni dichiarate delle otto tastiere reali.

Ogni parametro deve modificare concretamente:

- Geometria.
- Densità.
- Simmetria.
- Materiali.
- Illuminazione.
- Profondità.
- Movimento.
- Audio opzionale.

L'architettura generata deve cambiare in maniera significativa in base alle scelte dell'utente.

Non limitarti a modificare il colore dell'oggetto.

Utilizza regole parametriche e un seed riproducibile.

Implementa:

- Attivazione indipendente dei componenti.
- Controllo dell'intensità.
- Transizioni fra configurazioni.
- Esplorazione della struttura.
- Reset.
- Esportazione di un poster.
- Condivisione attraverso URL.
- Modalità fullscreen.

Il risultato deve avere qualità estetica indipendentemente dalla configurazione scelta.

Per l'audio utilizza Web Audio API, un clock comune e livelli sonori sincronizzati.

Utilizza esclusivamente materiale originale o autorizzato.

Se non sono disponibili stem dell'artista, crea la demo con materiale originale neutro e dichiara chiaramente che non si tratta di produzioni ufficiali di Giuseppe Ottaviani.

Non bloccare lo sviluppo dell'esperienza visiva per la mancanza di audio.

## 08 — MOTION SYSTEM

Ogni animazione deve appartenere a una grammatica coerente:

- Assemble.
- Expand.
- Rotate.
- Fold.
- Reveal.
- Traverse.
- Resonate.
- Collapse.

Definisci prima dello sviluppo gli stati iniziali e finali di ogni scena.

Utilizza GSAP per orchestrare sequenze, camera, geometrie, tipografia e transizioni.

Utilizza shader personalizzati quando migliorano realmente il risultato.

Mantieni coerenza fra microinterazioni e transizioni principali.

Le animazioni devono essere reversibili durante lo scroll.

Non applicare indiscriminatamente fade-in e translateY a tutti gli elementi.

## 09 — COMPLETE WEBSITE

Realizza un sito completo, non soltanto una landing page.

Pagine e aree:

- Home / Experience.
- Giuseppe Ottaviani.
- OTTAGON.
- Discography.
- Live Projects.
- Tour.
- Media.
- Sound Architecture Studio.
- Booking.
- Management.
- Masterclass, se disponibile attraverso i canali ufficiali.

Il menu deve essere immediatamente raggiungibile.

La modalità immersiva non deve ostacolare l'acquisto dei biglietti, la ricerca di musica o il contatto con il management.

Le pagine interne devono avere una direzione artistica coerente, senza ripetere tutte la stessa composizione.

## 10 — MOBILE EXPERIENCE

Progetta un'esperienza mobile autonoma.

Non comprimere il desktop.

Sfrutta:

- Composizioni verticali.
- Touch interaction.
- Inquadrature dedicate.
- Geometrie semplificate.
- Navigazione naturale.
- Studio interattivo ottimizzato per touchscreen.

Nessuno scroll bloccato.

Nessuna interazione dipendente esclusivamente dall'hover.

Prevedi fallback per WebGL e prefers-reduced-motion.

## 11 — TECHNICAL ARCHITECTURE

Stack consigliato:

- Next.js.
- TypeScript.
- GSAP.
- ScrollTrigger.
- Three.js / React Three Fiber.
- GLSL.
- Web Audio API.
- SVG.
- CSS avanzato.

Crea componenti e sistemi riutilizzabili, ma evita che l'architettura tecnica produca un design generico.

Prevedi:

- Scene manager.
- Motion controller.
- Camera controller.
- Audio engine.
- Geometry generator.
- Quality manager.
- Asset loader.
- Device capability detection.

Ottimizza geometrie, texture, draw calls e gestione della memoria GPU.

Carica gli asset pesanti progressivamente.

Obiettivi:

- 60 FPS sui dispositivi desktop adeguati.
- Esperienza fluida su smartphone di fascia media.
- LCP target inferiore a 2,5 secondi, da misurare.
- CLS inferiore a 0,1.
- INP inferiore a 200 ms, da misurare.
- Navigazione accessibile da tastiera.
- Contenuti indicizzabili.

## 12 — DESIGN-FIRST WORKFLOW

Non iniziare a programmare immediatamente.

Produci prima:

1. Analisi dell'identità originale.
2. Inventario degli asset.
3. Design system completo.
4. Moodboard.
5. Hero desktop e mobile ad alta fedeltà.
6. Storyboard degli otto capitoli.
7. Definizione delle geometrie.
8. Motion storyboard.
9. Stati delle interazioni.
10. Architettura tecnica.

Salva questi materiali nella documentazione del progetto, come riferimento permanente.

Successivamente sviluppa il sito.

Non modificare arbitrariamente la direzione artistica durante l'implementazione.

## 13 — QUALITY GATES

Il progetto non è terminato semplicemente perché funziona.

Prima della consegna:

- Acquisisci screenshot desktop e mobile.
- Verifica visivamente ogni capitolo.
- Testa lo scroll in entrambe le direzioni.
- Testa le transizioni fra pagine.
- Verifica il funzionamento dello studio interattivo.
- Controlla la qualità delle fotografie.
- Verifica la coerenza del logo.
- Misura le prestazioni.
- Verifica i contenuti ufficiali.
- Elimina ogni elemento che sembri derivato da un template.

Se la hero non è straordinaria anche da ferma, rifalla.

Se le animazioni sembrano decorazioni, riprogettale.

Se il sito può essere riutilizzato per un altro DJ cambiando solamente nome, foto e colori, il progetto è fallito.

Il risultato deve essere riconoscibile come un'esperienza costruita esclusivamente per Giuseppe Ottaviani.

Non consegnare mockup, placeholder o funzionalità simulate come risultato definitivo.

Realizza un'esperienza digitale completa, funzionante, originale e memorabile.

### Richieste successive del committente

- 6/12/2026: «Allora, è un buon sito di base, ma non c'è nulla di animato, non ci sono i suoni, non c'è un loading, non c'è
  una musica di base. Non ci sono transizioni, non c'è GSAP, praticamente. Vai, ora comincia e rendi questo sito wow.
  Quando carichi le immagini non si possono cliccare perché sono già passate. Riguarda tutto e fai un cambio radicale a
  livello di effetti.» → versione 2, descritta in `docs/08-motion-storyboard.md`.

## Dati del progetto

- **Brand**: Giuseppe Ottaviani (alias e live show OTTAGON)
- **Settore**: `music` (non registrato in `sites.json`, vedi deroghe)
- **Sito ufficiale**: https://www.giuseppeottaviani.com
- **Pubblico / obiettivo**: fan, promoter e stampa; presentare l'artista come «The Sound Architect».
- **Materiali**: logo ufficiale (non ridisegnato) e fotografie ufficiali in `public/assets/official/`; origine di ogni file in
  `docs/02-asset-inventory.md`. Nessun volto generato.
- **Informazioni verificate**: tutto in `src/data/content.ts`, ogni voce con la fonte. Ciò che non ha una fonte ufficiale
  non compare (es. Live 3.0). Le date del tour sono quelle della locandina ufficiale di ottobre-novembre 2026.

## Concept

- **Idea portante**: un solo mondo 3D che non si interrompe mai e cambia forma in otto capitoli:
  frequenza → strumento → portale → architettura → musica → palco → mondo → infinito.
- **Protagonista 3D**: lo strumento ottagonale (otto tastiere), ricostruzione artistica sulla pianta del palco OTTAGON.
- **Interazione firma**: Sound Architecture Studio (`/studio`): otto componenti che costruiscono un'architettura e un suono.
- **Palette e font**: Obsidian #08090B, Carbon #191B1E, Titanium #A4A6AA, Porcelain #F1F0EC, Electric Blue #426CFF (minimo);
  Space Grotesk, Manrope, IBM Plex Mono.
- **Audio**: musica di base ed effetti sintetizzati nel browser, materiale originale dichiarato a schermo come demo,
  non produzioni dell'artista.

## Sviluppo

```bash
cd sites/giuseppeottaviani
npm install
npm run dev      # http://localhost:3100
npm run build    # export statico in out/
```

Leggere `docs/00-sviluppo.md` e `docs/01…11` (identità, asset, design system, storyboard, geometrie, motion,
architettura tecnica, collaudo) prima di toccare il codice.

## Stato

- Versione 2 online (6/12/2026). Provata in Chromium senza scheda grafica su desktop e telefono: nessun errore.
- **Da verificare su dispositivi veri**: fluidità (60 fps), audio su Safari iOS, zoom dentro la «O» del portale su telefoni lenti.
- Limiti di contenuto dichiarati in `docs/11-qa-report.md` (foto in bassa risoluzione, date future solo su Bandsintown).
