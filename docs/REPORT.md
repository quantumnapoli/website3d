# Report finale — Cinematic Food Experience Lab

Data: 28/11/2026 · Repository: `quantumnapoli/website3d` (branch `main`)

## 1. Risultato

11 esperienze web cinematiche 3D + 1 homepage portfolio, tutte pubblicate su Netlify e verificate sugli URL pubblici.

| # | Brand | Concept | URL pubblico |
|---|---|---|---|
| — | **Food Experience Lab** (portfolio) | Anello 3D delle anteprime + tunnel 3D dei progetti, griglia con anteprime video | https://website3d-food-concepts.netlify.app |
| 01 | Rock Burger | LIVE ON STAGE — il burger è la rockstar: palco, setlist, burger esploso che "suona" | https://rockburger-3d-concept.netlify.app |
| 02 | Skassapanza | THE INFINITE BUILDER — slot machine 3D, stack di ingredienti, Muro della Fame, builder giocabile | https://skassapanza-3d-concept.netlify.app |
| 03 | Ciciolio | CALDO DI FORNO — farina → impasto 3D che lievita → forno → cinque pani 3D | https://ciciolio-3d-concept.netlify.app |
| 04 | Con Mollica o Senza | MOLLICA / SENZA — una linea taglia panino e mondo in due (clipping plane 3D), feed TikTok 3D | https://conmollicaosenza-3d-concept.netlify.app |
| 05 | Porcobrado | FUMO — tre atti dentro uno shader di fumo, dalla nebbia di Cortona alla brace | https://porcobrado-3d-concept.netlify.app |
| 06 | Tortora Chiaia | BURGY TIMEZ — mixtape: giradischi 3D, buste dei "Consigli", lato A Chiaia / lato B Nazionale | https://tortorachiaia-3d-concept.netlify.app |
| 07 | Ciccia e Briciole | BRICIOLE — 56.000 particelle che fanno morphing tra nome, scia, burger, "2015", emblema | https://cicciaebriciole-3d-concept.netlify.app |
| 08 | Smashamo | IMPACT — la pressa colpisce: onda d'urto shader, anatomia 3D dello smash, nero → rosso fuoco | https://smashamoroma-3d-concept.netlify.app |
| 09 | Mando Burger | HANDS OFF — burger "geloso" che schiva il cursore, carta a scacchi 3D che incarta/scarta | https://mandofirenze-3d-concept.netlify.app |
| 10 | Smash Tag | SINCE 1920s — shader pellicola seppia → colore, timeline 35 mm, diner al neon 3D | https://smashtag-3d-concept.netlify.app |
| 11 | All'Antico Vinaio | LA SCHIACCIATA — la crosta come terreno 3D in volo radente, poi il taglio rivela gli strati | https://allanticovinaio-3d-concept.netlify.app |

Ogni sito ha `STORYBOARD.md` nella propria cartella (scene, scroll range, asset, fonti dei testi).

## 2. Test eseguiti (reali)

- **Verifica remota finale di tutti i 12 URL** (28/11/2026, dopo l'ultimo deploy):
  - `curl`: HTTP 200 su tutti e 12.
  - `node scripts/test-sites.mjs --remote` → **12/12 PASS**. Per ogni URL, desktop 1440×900 e mobile 390×844:
    status 200, nessun errore JS, nessuna risorsa 4xx, WebGL attivo sul canvas, GSAP + ScrollTrigger caricati
    con trigger attivi, immagini non rotte, concept-note presente; scroll completo fino in fondo.
- **Revisione visiva** di ogni sito sul suo URL pubblico con `scripts/shots.mjs` (screenshot a 10/50/90% di ogni
  sezione) + `scripts/contact_sheet.py`. Cinque siti hanno avuto un giro di rifinitura dopo la revisione
  (Ciciolio, Ciccia e Briciole, Mando Burger, Smashamo, All'Antico Vinaio) e sono stati riverificati.
- Gli agenti hanno inoltre verificato, sito per sito, il fallback senza WebGL e la modalità `prefers-reduced-motion`.

**Non verificato**: fps reali su GPU e dispositivi fisici (iPhone/Android). Tutti i test 3D girano su rendering
software (SwiftShader) in Chromium headless; la fluidità a 60 fps va confermata su hardware reale.

## 3. Asset Higgsfield

- Modelli verificati il 28/11/2026: **GPT Image 2.6 Flare** (`gpt_image_2_6_flare`, high, 2k) per immagini e
  keyframe; **MAGI-2** (`magi_2`, 1080p, audio off) per i video, usando i keyframe come start/end frame.
  Upscale (`bytedance_image_upscale`) per due loghi ufficiali disponibili solo a bassa risoluzione.
- Per sito: 7–15 immagini e 3–5 video. Le foto ufficiali sono state usate come `image_references` per restare
  fedeli ai prodotti reali. I job id sono elencati nei report degli agenti e nei rispettivi `STORYBOARD.md`.
- Saldo crediti: 8.770 a inizio progetto → 7.500,25 a fine progetto (−1.269,75). Le stime per sito dai listini
  sommano a circa 950; la differenza è spiegata dall'account condiviso con altre attività nello stesso periodo.

## 4. Identità dei brand

- Testi, prodotti, indirizzi e claim sono presi **solo** dai siti ufficiali (audit in `raw/<slug>/`, non versionato)
  e citati fedelmente. Nessun prezzo.
- **Logo e foto ufficiali usati** per decisione del committente (concept pubblici dichiarati). Ogni pagina ha la
  `concept-note` "Concept dimostrativo indipendente, non affiliato né approvato da <Brand>" e `noindex`.
- Font commerciali sostituiti con l'equivalente Google Fonts più vicino (es. Gotham → Montserrat, Brice → Archivo,
  BolonatHand → Londrina Solid, Tasty → Kalam, Bodoni Poster → Abril Fatface, Broadway → Limelight), dichiarato
  nei report.

## 5. Criticità residue

1. **Mando Burger**: il sito ufficiale è dietro una challenge anti-bot, che non è stata aggirata. Identità e claim
   vengono dai materiali ufficiali forniti dal committente (logo + post Instagram); i nomi dei burger dal menu
   pubblico Deliveroo (fonte non ufficiale).
2. **Prestazioni su dispositivi reali** non misurate (vedi §2). I punti più pesanti sono il terreno 3D di All'Antico
   Vinaio, lo shader di fumo di Porcobrado e le particelle di Ciccia e Briciole su telefoni economici.
3. **3D "a piani fotografici"**: in Skassapanza, Mando e Porcobrado alcuni prodotti 3D sono ritagli fotografici su
   piani/cilindri; l'orbita della camera è limitata per non mostrarne lo spessore.
4. **Mobile**: alcuni video 16:9 sono mostrati come fascia o ritagliati al centro (Ciciolio forno, Smash Tag,
   Mando Leonardo); leggibili ma meno pieni del desktop.
5. **Loghi a bassa risoluzione all'origine** (Ciccia e Briciole 180 px, Con Mollica o Senza 520 px): ingranditi con
   upscale AI, restano leggermente morbidi.
6. **Badge "Powered by Netlify"** in basso a destra: lo aggiunge Netlify sul piano attuale, non fa parte dei siti.
7. **Peso pagina** 11–20 MB per sito (quasi tutto video, caricati progressivamente): adeguato a un portfolio, da
   ridurre per un uso in produzione (es. AV1/WebM, poster-first).

## 6. Come aggiungere un nuovo brand

1. Audit: `python3 -I scripts/audit_brand.py <slug> <url>` → `raw/<slug>/audit.md`.
2. Concept in `docs/CONCEPTS.md`, poi seguire `docs/BRIEF.md` (template in `sites/_template/`).
3. Progetto Netlify dedicato, voce in `sites.json`, `node scripts/sync-shared.mjs <slug>` e `portfolio`.
4. Test: `node scripts/test-sites.mjs --only=<slug> [--remote --url=...]`, `scripts/shots.mjs`.

---

## 7. Fase 2 — fluidità e call to action (28/11/2026)

Feedback del committente su hardware reale: siti di alto livello ma **a scatti** e **senza vere CTA**; il 3D di
Con Mollica o Senza da rendere realistico (Blender).

### Cause principali degli scatti
1. **Video di scrub con un keyframe ogni 12 frame a 1080p**: ogni seek ridecodificava fino a 11 frame.
2. Scene WebGL renderizzate sempre, anche nascoste, a densità di pixel piena sugli schermi retina.
3. Effetti costosi di composizione: shader pieni a schermo su texture video, canvas in `mix-blend-mode` sopra i
   video, `backdrop-filter` su elementi fissi, `filter`/`clip-path`/`font-variation` animati, letture di layout a
   ogni frame, terreno 3D di All'Antico Vinaio troppo denso.

### Correzioni
- Globali: 44 video ricodificati **all-intra** (`scripts/encode-scrub.sh`, 1280 px, 24 fps, peso invariato);
  motore condiviso con DPR max 1.5 (1.25 mobile), render saltato quando il canvas non è visibile,
  `stage.setActive()`, scrub con un solo seek per frame, Lenis `lerp 0.1`.
- Sito per sito: vedi §12 di `docs/BRIEF.md` (3D spento fuori scena, un video alla volta, niente backdrop-filter
  e blend su layer grandi, solo transform/opacity, shader su render target ridotti, compilazione anticipata,
  risoluzione adattiva).
- **Con Mollica o Senza**: panino Donato **modellato in Blender** (`bpy` 5.3, script in
  `sites/conmollicaosenza/blender/donato.py`), render Cycles di 72 frame (rotazione → taglio → apertura a libro →
  macro sulle sezioni) integrato come sequenza su canvas 2D; Three.js rimosso dal sito.

### Misura prima / dopo (`scripts/perf.mjs`, desktop 1440×900, scroll con rotella 10 s, Chromium headless con GPU
software — valori assoluti pessimistici; file `docs/perf-before.txt` e `docs/perf-after.txt`, macchina scarica in
entrambe le misure)

| Sito | fps prima → dopo | frame > 50 ms | tempo in long task | seek video medio |
|---|---|---|---|---|
| Rock Burger | 4.3 → 7.2 | 59.9% → 48.4% | 142 s → 97 s | 45 → 49 ms |
| Skassapanza | 20.7 → 28.3 | 16.4% → 7.3% | 2.4 s → 1.5 s | 59 → 13.5 ms |
| Ciciolio | 9.1 → 11.8 | 43.7% → 29.9% | 57 s → 53 s | 44 → 7 ms |
| Con Mollica o Senza | 14 → **51.8** | 15.6% → **0.7%** | 50 s → **0.07 s** | 59 → 14 ms |
| Porcobrado | 10.2 → 15.2 | 68.6% → 55% | 47 s → 28 s | 91 → 15 ms |
| Tortora Chiaia | 13.1 → 19.9 | 46.5% → 29.5% | 38 s → 32 s | 50 → 10.5 ms |
| Ciccia e Briciole | 22.6 → 27 | 27.3% → 24.4% | 27 s → 22 s | 60 → 16 ms |
| Smashamo | 4.6 → 12.4 | 53.1% → 22.5% | 139 s → 49 s | **424 → 58 ms** |
| Mando Burger | 24.1 → 36.2 | 20.6% → 16% | 27 s → 13 s | 112 → 21 ms |
| Smash Tag | 4.6 → 15.1 | **100% → 35.4%** | 127 s → 35 s | 211 → 40 ms |
| All'Antico Vinaio | 2.5 → **17** | 28.1% → 23% | **303 s → 34 s** | 552 → 15 ms |

Su GPU reale i numeri sono molto più alti (il rendering software è il collo di bottiglia del test); il confronto
relativo mostra che il tempo bloccato è sceso in tutti i siti, fino a 9× (Vinaio) e 700× (Con Mollica o Senza).

### Call to action (link reali presi dai siti ufficiali)
Ogni sito ha: **CTA primaria sempre visibile in nav** (desktop e mobile), **CTA a metà pagina** dopo prodotto/menu,
**finale con CTA forte** + secondarie + indirizzi.

| Sito | CTA primaria |
|---|---|
| Rock Burger | Ordina (rockburger.order.xmenu.it) · Prenota per sede (cooperto) · Menu |
| Skassapanza | Prenota (plateform.app) · Menù · Indicazioni |
| Ciciolio | Vieni al chiosco (Maps) · WhatsApp · schede panino (il sito non ha ordini online) |
| Con Mollica o Senza | Trova la sede · Menù (il sito non ha ordini online) |
| Porcobrado | Ordina a casa → shop Shopify + sezione con 3 box reali |
| Tortora Chiaia | Go on Glovo (delivery esclusivo) · Menu Chiaia / Nazionale |
| Ciccia e Briciole | Ordina online · Prenota il tavolo · Menu |
| Smashamo | Ordina ora (Deliveroo) · Glovo · Just Eat · Chiama |
| Mando Burger | Visit Mando · Instagram · Maps (sito ufficiale dietro anti-bot) |
| Smash Tag | Ordina ora (Deliveroo) · link per sede · Menu |
| All'Antico Vinaio | Ordina online (AV Express) · Dove trovarci · Via dei Neri |

Alcuni host di delivery/prenotazione (xmenu, cooperto, Deliveroo, Glovo, Just Eat, restopulse) sono bloccati dal
proxy di questo ambiente: i link sono presi dall'HTML ufficiale ma non aperti direttamente.

### Verifica finale fase 2
Tutti gli 11 siti ripubblicati con il motore aggiornato (verificato `lerp: 0.1` nel `core.js` online);
`test-sites --remote` **12/12 PASS** (desktop + mobile, nessun errore JS, nessuna risorsa 4xx).

### Residui fase 2
- Rock Burger, Ciciolio, Porcobrado restano i più pesanti in rendering software (luci volumetriche, pane
  procedurale, fumo): da provare su hardware reale.
- Con Mollica o Senza: il render Blender è credibile ma non ancora fotografico (crudo "a petali", crema a grumi).
  **Risolto (12/2026)**: il committente l'ha giudicato dozzinale. La hero ora ha solo il **logo in 3D** (modellato in
  Blender dal logo ufficiale, `blender/logo3d.py`, 41 fotogrammi Cycles); il panino è stato tolto. Un rifacimento
  del solo pane (`blender/pane.py`) non ha raggiunto la qualità fotografica e non è pubblicato.
- Smash Tag Ostiense rimanda al Deliveroo di Piazza Bologna sul sito ufficiale; Porto Cervo non ha link delivery.
