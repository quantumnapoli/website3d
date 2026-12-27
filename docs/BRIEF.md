# Brief di produzione — Website3D

Documento operativo per chi realizza un sito (persona o agente), di qualunque settore.
Leggerlo tutto prima di iniziare, dopo `docs/PROMPT-BASE.md` (livello di qualità richiesto).
Il prompt e il concept del singolo progetto sono in `sites/<slug>/README.md`
(per la prima collezione burger/panini anche in `docs/CONCEPTS.md`).

## 1. Obiettivo

Ogni sito è un'**esperienza cinematica 3D guidata dallo scroll** che reinterpreta il sito di un brand reale (di qualsiasi settore).
Livello atteso: progetto da Awwwards Site of the Day, non una landing con qualche animazione.
Lo scroll è la macchina da presa: il visitatore attraversa una sequenza, non legge una pagina.

## 2. Regole sul brand (non negoziabili)

- Si usano **solo informazioni verificabili** dal sito ufficiale (audit in `raw/<slug>/audit.md` e `audit.json`)
  e dai canali social ufficiali. Niente prodotti, prezzi, date, premi, indirizzi o slogan inventati.
  Se un dato non è verificabile, non va scritto: si usa un testo evocativo che non afferma fatti.
- I testi citati dal brand vanno riportati fedelmente (si possono accorciare, non alterare).
- **Logo ufficiale: SÌ, va usato** (decisione del committente, 28/11/2026: sono concept pubblici dichiarati).
  Prendi il file migliore da `raw/<slug>/ref/` (preferisci SVG, poi PNG trasparente ad alta risoluzione; se
  serve cerca varianti a risoluzione maggiore sul sito ufficiale, es. togliendo il suffisso `-WxH` di WordPress).
  Copialo in `sites/<slug>/media/brand/`. Se esiste solo su fondo pieno, scontornalo (PIL) o usalo su un
  fondo dello stesso colore. Non ridisegnarlo e non deformarlo.
- **Foto ufficiali: SÌ, vanno usate** insieme ai media generati. Scarica le versioni a risoluzione più alta
  disponibili sul sito ufficiale, ottimizzale con `scripts/process-media.sh` e mettile in `sites/<slug>/media/official/`.
  Usale anche come `image_references` su Higgsfield, così le immagini e i video generati restano fedeli ai prodotti veri.
- **Font**: se il font del brand è su Google Fonts lo si usa; se è commerciale (es. Gotham, Brice,
  BolonatHand) si usa il Google Font più vicino e lo si dichiara nel report.
- **Palette**: dai colori dell'audit (ignorare i colori di sistema di WordPress/Elementor/Wix come
  `#69727d`, `#3f444b`, `#0693e3`, `#cf2e2e`, `#fcb900`, `#116dff`).
- Ogni pagina ha in fondo `<footer class="concept-note">` con: "Concept dimostrativo indipendente,
  non affiliato né approvato da <Brand>. Marchi e nomi appartengono ai rispettivi titolari." e il link
  al sito ufficiale. **Nessun link verso il portfolio** (vedi §10).
- `<meta name="robots" content="noindex">` in ogni sito (è un concept, non deve competere col sito vero).
- La CTA finale porta al **sito ufficiale** del brand. Nessun form, nessun pagamento, nessuna raccolta dati.

## 3. Stack

- HTML/CSS/JS statici, nessun build step. Ogni cartella `sites/<slug>/` è pubblicabile da sola.
- `sites/<slug>/_shared/` è una **copia** di `shared/` (creata da `node scripts/sync-shared.mjs <slug>`).
  Non modificare `shared/` o `_shared/`: se serve una funzione, mettila nel `main.js` del sito.
- **Effetti GSAP pronti**: 51 esempi in `docs/gsap/` (catalogo, mobile e guida al porting in `docs/gsap/README.md`).
  Plugin extra senza CDN in `_shared/vendor/gsap-plugins/` (Observer, CustomEase, InertiaPlugin).
- Motore: `shared/engine/core.js` — `createStage` (Three.js su ticker GSAP), `smoothScroll` (Lenis),
  `scrollProgress`, `autoReveal` (`data-split`, `data-reveal`, `data-parallax`), `scrubVideo`,
  `boot` (loader), `loadTexture`, `particles`, `textTexture`, `customCursor`, `webglAvailable`.
- Librerie: Three.js r170 (import map `three`), GSAP 3.12 + ScrollTrigger (globali), Lenis.
  Si possono scrivere shader custom (`ShaderMaterial`) e geometrie procedurali. Niente CDN esterne
  oltre a Google Fonts.
- Punto di partenza: `sites/_template/` (copialo, poi riscrivilo: **non** deve restare riconoscibile).

## 4. Requisiti dell'esperienza

Obbligatori in ogni sito:
1. Hero cinematografica fullscreen con il wordmark del brand e un primo effetto "wow" entro 2 secondi.
2. Almeno una **sequenza video Higgsfield sincronizzata allo scroll** (scrub di `currentTime` con
   `scrubVideo`, oppure sequenza di frame estratti con ffmpeg su `<canvas>`). Encode con keyframe
   ravvicinati (`scripts/process-media.sh` usa `-g 12`) perché lo scrub sia fluido.
3. Una **scena Three.js** che è parte della narrazione (non uno sfondo decorativo): il prodotto o un
   suo elemento esplode/ruota/si ricompone, la camera viaggia, la luce cambia con lo scroll.
4. Almeno una sezione **pinned** con timeline GSAP scrub.
5. Tipografia animata (split text, marquee, kinetic type) coerente col tono del brand.
6. Microinterazioni (hover, cursore, parallax col puntatore).
7. Transizioni tra scene (non semplici fade: wipe, maschere, morph, cambi di colore pieno, zoom-through).
8. Finale con CTA verso il sito ufficiale + `concept-note`.
9. Struttura narrativa indicativa: Reveal → Prodotto → Materia/Processo → Brand → Esperienza → Finale.
   Il concept può cambiarla.

Qualità tecnica:
- 60 fps su desktop recente; su mobile ridurre particelle, DPR (già gestito), ombre e post-processing.
- `prefers-reduced-motion`: niente smooth scroll (già gestito), animazioni ridotte, video in pausa sul poster.
- Fallback senza WebGL: la pagina resta leggibile con immagini statiche (`.no-webgl`).
- Lazy loading delle immagini sotto la piega; `preload="auto"` solo per il video hero.
- Peso totale della pagina sotto ~25 MB, video hero ≤ 6 MB, altri video ≤ 4 MB, immagini ≤ 400 KB.
- Testi alternativi su tutte le immagini, contrasto leggibile, focus visibile, `lang="it"`.
- Nessun errore in console.

## 5. Asset con Higgsfield

Modelli verificati il 28/11/2026 (via `models_explore`):
- **Immagini**: `gpt_image_2_6_flare` (richiesto dal cliente). `quality: "high"`, `resolution: "2k"`.
  Costo ~2,25 crediti/immagine. Accetta `image_references` (fino a 16).
- **Video**: `magi_2` (MAGI-2). 1080p fisso, 4-30 s, ruoli `start_image` / `end_image` oppure
  `image_references` (non combinabili con start_image). Costo 2,5 crediti/secondo.
  Usare `generate_audio: false` (i video sono muti e scrubbati). Render lenti: lanciarli presto.
  **Modello di default per i video: MAGI-2** (`magi_2`), salvo diversa indicazione nel README del progetto.
- Alternativa video se MAGI-2 fallisce o non rende: `seedance_2_5` (`mode: "omni_reference"` per i frame).

Flusso consigliato:
1. Carica 1-3 foto ufficiali del prodotto simbolo da `raw/<slug>/ref/` con `media_upload`
   (oppure `media_import_url` con l'URL pubblico) e usale come `image_references`.
2. Genera i keyframe con `gpt_image_2_6_flare` (stesso set, stessa luce: mantieni la continuità).
3. Genera i video con `magi_2` usando i keyframe come `start_image` (+ `end_image` solo se è la stessa ripresa più avanti
   nel tempo, mai un'altra scena). Verifica ogni render con `scripts/check-video.sh`.
4. Scarica i risultati e ottimizzali: `scripts/process-media.sh <slug> <url> <nome> [larghezza]`
   (scarica in `raw/<slug>/`, scrive in `sites/<slug>/media/`).
5. Obbligatori per il portfolio: `media/thumb.jpg` (4:5, ~900×1125) e `media/preview.mp4` (clip
   breve, il nome `preview` la riduce a 720px).

**Piano sequenza obbligatorio**: ogni clip è un'unica ripresa continua (stesso set, stessa luce, camera in movimento
continuo), senza tagli, dissolvenze, fade o cambi di scena. Le clip di un sito si concatenano: la successiva parte
dall'ultimo fotogramma reale della precedente. I video si affidano al subagente **`regista-video`**
(`.claude/agents/regista-video.md`) e ogni render passa `scripts/check-video.sh` + revisione del contact sheet.

Nei prompt video: **nessun testo, scritta, claim, numero o logo nei frame** (il testo sta in HTML, sopra il video).
Scarta i render che contengono scritte anche piccole.

Prompt: fotografia macro/product del settore (food, caffè, tessuti, materiali…), luce professionale (key + rim), profondità di campo ridotta,
movimenti di camera lenti e motivati (dolly-in, orbit, crane), nessun testo nell'immagine, nessun logo,
nessuna persona riconoscibile. Il prodotto deve somigliare a quello reale (forme, materiali, colori, dettagli).
Budget indicativo per sito: 8-14 immagini + 3-4 video, massimo ~150 crediti.

## 5bis. Musica ed effetti sonori (Envato Elements)

Regola del committente (21/12/2026): musica e suoni **non si generano**, si prendono da **Envato Elements** con il suo MCP.

- Ricerca: `search` con `item_type: "music"` o `"sound-effects"`; `get_item` per BPM, mood, voci, durata, versioni corte o loop.
- Licenza: `download_stock_item` con `project_name` uguale al nome del sito. Ogni chiamata consuma un download: una sola per elemento.
  I file vanno scaricati subito (il link scade) e convertiti in `sites/<slug>/media/` (mp3 128 kbps per la musica, brevi per gli effetti).
- Solo tracce **royalty-free** e **strumentali** salvo richiesta diversa; nessuna generazione con ElevenLabs, Higgsfield o altri.
- Nel README del sito: titolo, autore e link Envato di ogni traccia ed effetto, con l'ID della licenza.
- Volume: la musica sta sotto gli effetti (volume di base basso), parte al primo gesto dell'utente e ha sempre un pulsante per spegnerla.

## 6. Test

```bash
node scripts/sync-shared.mjs <slug>
NODE_PATH=$(npm root -g) node scripts/test-sites.mjs --only=<slug>             # locale
NODE_PATH=$(npm root -g) node scripts/test-sites.mjs --only=<slug> --remote    # dopo il deploy
```
Il test verifica: HTTP 200, WebGL, GSAP, ScrollTrigger con trigger attivi, nessun errore JS, nessuna
risorsa 404, immagini non rotte, e salva screenshot desktop/mobile in `.test-output/<slug>/`.
**Verifica desktop e mobile separatamente**: stesso scroll, stesse scene. Su mobile controlla la fluidità dello
scrub video e dei movimenti 3D durante lo scroll (niente scatti o salti di fotogramma); se ci sono differenze
rispetto al desktop, correggile o dichiaralo nel report.
**Guarda gli screenshot** (Read sui PNG) e correggi ciò che non è all'altezza: canvas vuoto, testo
sovrapposto, sezioni nere, layout mobile rotto. Per il test remoto passa `--url=https://<netlify>.netlify.app` (non modificare `sites.json`).

## 7. Deploy Netlify

I progetti esistono già (ID in `sites.json`, campo `siteId`). Per pubblicare:
1. Chiama il tool MCP `netlify-deploy-services-updater` con `operation: "deploy-site"` e `siteId`.
2. Esegui il comando `npx -y @netlify/mcp@latest --site-id ... --proxy-path ...` che restituisce,
   **dalla cartella `sites/<slug>/`** (contiene `netlify.toml` con `publish = "."`).
3. Verifica l'URL `https://<netlify>.netlify.app` col test `--remote`.

## 8. Autovalutazione (obbligatoria)

Voto 1-10 su: impatto visivo, originalità, fedeltà al brand, animazioni, qualità media, fluidità scroll,
mobile, prestazioni, storytelling, qualità complessiva. Sotto 9 in un criterio creativo: rivedi prima di
consegnare. Non dichiarare test non eseguiti.

## 9. Cosa NON fare

- Non toccare cartelle di altri siti, `shared/`, `sites/portfolio/`, `sites.json` (lo aggiorna il coordinatore).
- Non fare commit/push (li fa il coordinatore).
- Non usare gradienti o forme astratte al posto dei video richiesti.
- Non aggirare protezioni anti-bot o login dei siti ufficiali.

## 10. Collegamenti con il portfolio (a senso unico)

Dal portfolio (`sites/portfolio/`) si arriva ai siti; **dai siti non c'è nessun collegamento al portfolio**:
niente pulsante "← Lab" nella nav, niente link nel piè di pagina o nella concept-note (decisione del committente,
30/11/2026). Un sito è una pagina autonoma e non deve far capire che fa parte di una collezione.

## 11. Lezioni dal prototipo Rock Burger (riferimento qualitativo: https://rockburger-3d-concept.netlify.app)

Il prototipo è il **livello minimo** atteso. Studia `sites/rockburger/` (index.html, main.js, STORYBOARD.md) per
le tecniche, ma NON copiarne struttura, transizioni o stile: ogni sito deve avere una regia propria.

Higgsfield:
- Upload di una foto ufficiale: `media_upload` → PUT sull'URL firmato **con l'header `If-None-Match: *`**
  (senza, la firma non torna) → `media_confirm`. In alternativa `media_import_url` con l'URL pubblico.
- Prompt immagini che hanno funzionato al primo colpo: "the exact <prodotto> from the reference photo" +
  elenco ingredienti verificati + luce (key + rim nei colori del brand, haze) + inquadratura. Fedeli al prodotto.
- Usa `generate_image_batch` / `generate_video_batch` + `jobs_wait`: ~1 min per 9 immagini, 3-4 min per 4 video MAGI-2.
- Coppie start/end per MAGI-2: stessa inquadratura e luce (es. composto → esploso su fondo nero).
  MAGI-2 aggiunge una leggera spinta in avanti: elementi sovrapposti al video vanno allineati sull'ULTIMO
  fotogramma reale del video, non sull'end frame.
- Il saldo crediti è condiviso tra agenti paralleli: resta nel budget (~150 crediti a sito).

3D credibile (il burger procedurale puro sembra un giocattolo):
- Ritaglia le fasce laterali dei singoli strati da un keyframe "esploso" generato e avvolgile su
  `LatheGeometry`/`CylinderGeometry` con `MeshBasicMaterial` (`toneMapped: false`).
- Ingredienti irregolari (bacon, insalata): alpha ricavata dalla luminanza.
- Tappi superiore/inferiore con `CircleGeometry` a UV planari per evitare il ventaglio radiale.
- Luci di palco/effetti sopra i video: canvas in `mix-blend-mode: screen`; mostra l'oggetto 3D su fondi scuri.
- `Math.pow` di valori leggermente negativi → NaN nelle geometrie: fai il clamp.

ScrollTrigger:
- `pin: true` avvolge la sezione in un `.pin-spacer`: crea le sezioni pinnate per prime (o `refreshPriority: 1`)
  e aggancia i trigger successivi tenendo conto dello spacer.

Strumenti di verifica (oltre a test-sites):
- `node scripts/shots.mjs <url> <cartella> [desktop,mobile]` (con `NODE_PATH` impostato a `npm root -g`) →
  uno screenshot a 10/50/90% di ogni `<section id>` (gestisce i pin-spacer). Per un URL locale avvia prima un
  server statico (es. `python3 -m http.server <porta> -d sites/<slug>` in background).
- `python3 scripts/contact_sheet.py <cartella> <out.jpg> 5 400 [desktop|mobile]` → un'unica immagine da guardare
  con Read. Controlla ogni inquadratura: testo tagliato, sezioni vuote, sovrapposizioni, mobile.
- `scripts/process-media.sh` ora ricodifica da solo i video oltre il limite di peso.
- `scripts/sync-shared.mjs <slug>` non tocca più il portfolio.
- Nelle schermate remote il badge "Powered by Netlify" in basso a destra lo aggiunge Netlify: ignoralo.
- Il controllo di sicurezza blocca i comandi bash che contengono dollaro-dollaro-parentesi dentro un heredoc:
  per scrivere codice JS con quel pattern usa Write/Edit.

## 12. Fase 2 — fluidità e call to action (feedback del committente, 28/11/2026)

Il committente ha visto i siti su hardware reale: livello alto, ma **molti vanno a scatti** e **quasi tutti non hanno
una vera call to action**. Questa fase non cambia i concept: li rende fluidi e convertono.

### 12.1 Fluidità (obiettivo: 60 fps percepiti su un laptop recente, nessun "salto" durante lo scroll)

Già fatto a livello globale dal coordinatore (non rifarlo):
- Video di scrub ricodificati **all-intra** (ogni frame è un keyframe, 1280 px, 24 fps) con `scripts/encode-scrub.sh`:
  il seek ora è istantaneo. Se rigeneri o aggiungi un video di scrub, passalo da quello script.
- `createStage`: densità di pixel max 1.5× (1.25× mobile) e **render saltato quando il canvas ha opacity 0 /
  visibility hidden / display none**. In più `stage.setActive(false|true)` per spegnere il render a mano.

Da fare sito per sito (controlla ognuno di questi punti nel tuo `main.js`/`style.css`):
1. **Spegni il 3D fuori scena**: quando la sezione 3D non è a schermo, `stage.setActive(false)` (ScrollTrigger
   `onToggle`) oppure porta il canvas a `visibility:hidden`. Niente scena renderizzata dietro a un video opaco.
2. **Un solo video decodificato alla volta**: i video fuori schermo non devono ricevere seek; aggiorna
   `currentTime` solo se il video è nella sezione attiva, al massimo una volta per frame e mai mentre `video.seeking`.
   `preload="metadata"` per i video lontani, `auto` quando la sezione si avvicina.
3. **Niente `backdrop-filter`** su elementi fissi o grandi durante lo scroll (nav, pill, card): sostituisci con
   sfondo pieno/semitrasparente. È tra i costi di composizione più alti.
4. **`mix-blend-mode` solo su elementi piccoli**: mai sul canvas a tutto schermo o su layer fissi grandi.
5. **Anima solo `transform` e `opacity`**: niente animazioni scrubbate di `filter` (blur, brightness), `clip-path`
   con molti punti su aree enormi, `box-shadow`, `width/height/top/left`, `font-variation-settings` su testi grandi
   (ricalcola il layout a ogni frame: usa `scaleX`). `clip-path` circle/inset va bene.
6. **Shader pieni a schermo** (fumo, pellicola, nebbia): risoluzione interna ridotta (render target 0.5×) e
   meno ottave di noise su mobile.
7. **Particelle**: su mobile al massimo un terzo; aggiorna gli attributi solo quando cambiano.
8. **Immagini**: nessuna più larga di 2× la dimensione a cui è mostrata; `decoding="async"`, `loading="lazy"`
   sotto la piega; webp.
9. **Lenis**: `lerp` ~0.1, nessun `smoothTouch`; ScrollTrigger con `scrub: true` o valori ≤ 1 nelle sezioni lunghe.

Misura prima e dopo con `node scripts/perf.mjs --only=<slug>` (con `NODE_PATH` = `npm root -g`): stampa fps,
percentuale di frame > 33 ms e > 50 ms, long task e tempo medio dei seek. Gira su GPU software, quindi i valori
assoluti sono pessimistici: conta il miglioramento relativo e l'assenza di long task.

### 12.2 Call to action (con link reali verificati sul sito ufficiale)

Obbligatorie per la collezione burger/panini. Per i nuovi progetti la presenza della CTA la decide il concept nel
README del progetto (`docs/PROMPT-BASE.md`); quando c'è, valgono le regole seguenti.

1. **CTA primaria sempre visibile** (nav, desktop e mobile): l'azione principale del brand verificata sul sito
   ufficiale, es. "Ordina online" (link reale al delivery/ordini indicato dal brand), "Shop" (e-commerce),
   "Trova il locale", "Prenota". Se il brand non ha un canale d'ordine, "Vai al sito ufficiale".
2. **CTA a metà pagina** subito dopo la sezione prodotto/menu: es. "Scopri il menu completo" → pagina menu ufficiale.
3. **Finale con CTA forte**: pulsante primario grande + 1-2 secondari (menu, locali, social), indirizzo/i se esistono.
4. Pulsanti con microinterazione (hover magnetico o riempimento), focus visibile, area cliccabile ≥ 44 px,
   `target="_blank" rel="noopener"`. Nessun form, nessun dato raccolto.
5. Testi dei pulsanti brevi, nel tono del brand (es. Mando in inglese ironico, Tortora nel linguaggio "Burgy").

## 13. La regola dei tre secondi (committente, 23/12/2026)

> Devi entrare nell'ottica che vendiamo siti wow che sono riconoscibili subito. Non possiamo scrivere frasi a cazzo.

> Però c'è sempre una hero fatta bene, dove gli elementi magari fluttuano e c'è una frase che ti fa capire di che stiamo parlando.

Vale per ogni sito, prima di qualsiasi effetto:

1. **Prima schermata**: chi non conosce il marchio capisce in tre secondi che attività è e cosa vende. Servono insieme: il nome,
   una frase che dice **cosa fa l'azienda, per chi e dove o come** (es. «Spettacoli di fuochi d'artificio per matrimoni, feste
   patronali e concerti»), il prodotto grande e riconoscibile, elementi che fluttuano su più piani.
2. **Test della frase**: se la frase può stare sul sito di un'altra attività, o se per capirla bisogna aver già visto il sito, si riscrive.
   Vietati gli slogan enigmatici («Il gelato si fa girando», «Undici ore e trentadue minuti», «Adesso è ovunque» da soli in apertura).
3. **Nome**: deve suonare come una vera insegna del settore, da solo o con il descrittore accanto (Pirotecnica, Gelateria, Bowling, Treno notte).
4. **Struttura da azienda vera**: menu e sezioni sono quelli che il settore usa davvero (servizi, gusti, cabine e tratte, piste e feste…).
   L'interazione WOW serve a raccontare il prodotto, non a sostituirlo.
5. **Test dello screenshot**: la prima schermata, da sola e senza spiegazioni, deve funzionare come copertina per vendere il sito.
