# Coffee Cinematic Experience Lab — Brief di produzione

Documento operativo per chi realizza un sito (persona o agente). Il brief creativo e i vincoli del committente sono in
[`BRIEF-COMMITTENTE.md`](BRIEF-COMMITTENTE.md): **leggilo tutto**, è la specifica. Questo file dice *come* produrre.

## 0. Riepilogo delle consegne per ogni sito (`coffee/apps/<slug>/`)

| Consegna | Dove |
|---|---|
| Scheda di ricerca strutturata (fonti, logo, font, colori, packaging, prodotti, storia, contatti, B2B/B2C, social, cosa NON è verificabile) | `docs/RESEARCH.md` |
| Creative brief + moodboard (riferimenti reali e generati, contact sheet) | `docs/CREATIVE.md` + `docs/moodboard.jpg` |
| Design system (palette, tipografia, griglia, spaziature, componenti, stile fotografico, motion language, transizioni, iconografia, navigazione, layout mobile) | `docs/DESIGN-SYSTEM.md` |
| Storyboard (6 beat del video + sezioni del sito con intervalli di scroll), prompt immagini, frame iniziale/finale, prompt video, job id Higgsfield, crediti spesi | `docs/STORYBOARD.md` |
| Sequenza cinematica principale 10–15 s (desktop 16:9 + versione mobile verticale o crop) integrata con scroll | `public/seq/<nome>/{desktop,mobile}/` |
| Sito Next.js completo (≥ 6 sezioni sostanziali, catalogo autentico, percorso commerciale) | `app/`, `components/`, `styles/` |
| Copertina portfolio 4:5 (900×1125) + anteprima video (≤ 8 s, ≤ 1,5 MB) + logo per il portfolio | `public/portfolio/cover.webp`, `public/portfolio/preview.mp4`, `public/portfolio/logo.(svg|png|webp)` |
| QA: risultati REALI di test, Lighthouse, screenshot rivisti, autovalutazione | `docs/QA.md` |

## 1. Stack e struttura

- Monorepo npm workspaces in `coffee/` (dipendenze già installate: **non eseguire `npm install`**, i 10 siti lavorano in
  parallelo sullo stesso `node_modules`). Disponibili: `next@16`, `react@19`, `typescript`, `gsap@3.15` (con
  ScrollTrigger e tutti i plugin gratuiti: SplitText, Flip, Observer, CustomEase, DrawSVG, MorphSVG…), `lenis`, `@lab/kit`.
  Font: **`next/font/google`** (scaricati e serviti in locale al build: niente richieste a Google a runtime).
  Se ti serve davvero un altro pacchetto, non installarlo: scrivilo nel report finale.
- Ogni sito è un'app Next.js **indipendente** con export statico: `apps/<slug>/{package.json,next.config.ts,tsconfig.json,app/,…}`.
  Copia la configurazione minima da §1.1, il resto (componenti, CSS, struttura) è tuo. CSS moderno (CSS Modules o
  globale con custom properties, container queries, `clamp()`); niente Tailwind, niente librerie UI.
- **Niente Three.js, WebGL, react-three-fiber o 3D interattivo.** La profondità si ottiene con video CGI, sequenze
  di fotogrammi, parallax, compositing (packshot scontornati sopra i video), maschere, clip-path. Canvas 2D consentito
  (es. particelle leggere), purché spento fuori schermo.
- Kit tecnico condiviso **invisibile** `@lab/kit` (nessuno stile):
  - `import { ScrollSequence, ScrubVideo, type SequenceHandle } from '@lab/kit/react'`
  - `import { initMotion, gsap, ScrollTrigger, scrollToTarget, prefersReducedMotion, isTouch } from '@lab/kit/motion'`
  - `<ScrollSequence ref base="/seq/hero" poster="/seq/hero/desktop/poster.webp" focus={[0.5,0.5]} fit="cover" label="…"/>`:
    canvas che disegna i fotogrammi; caricamento progressivo; sceglie da solo la variante `mobile` (se esiste) su
    viewport stretti/verticali; `ref.current.setProgress(p)` dentro `ScrollTrigger.onUpdate`. Il poster `<img>` sotto
    il canvas è l'elemento LCP (su mobile passa il poster della variante mobile, es. scegliendo con `<picture>`/media
    query o un poster neutro). Imposta `data-sequence`/`data-frame` sul canvas (li usano i test).
  - `<ScrubVideo>` per clip secondarie codificate all-intra (seek istantaneo).
  - `initMotion()` registra ScrollTrigger, attiva Lenis (lerp 0.1) solo su desktop senza reduced-motion, espone
    `window.__lab` per i test. Chiamalo una volta in un componente client di primo livello.
  - Usa `gsap.context()` / `gsap.matchMedia()` nei `useEffect` e fai `revert()` al cleanup (StrictMode monta due volte).
- Non modificare `packages/kit`, `scripts/`, `sites.json`, `docs/` comuni, né le cartelle di altri siti. Se nel kit c'è
  un bug bloccante, aggira nel tuo sito e segnalalo nel report.

### 1.1 Configurazione minima

`apps/<slug>/package.json`
```json
{ "name": "<slug>", "private": true, "scripts": { "dev": "next dev", "build": "next build" }, "dependencies": { "@lab/kit": "*" } }
```
`apps/<slug>/next.config.ts`
```ts
import type { NextConfig } from 'next';
const config: NextConfig = { output: 'export', trailingSlash: true, images: { unoptimized: true }, transpilePackages: ['@lab/kit'], reactStrictMode: true };
export default config;
```
`tsconfig.json`: come `compilerOptions` standard Next (strict, moduleResolution bundler, jsx react-jsx, plugin next, paths `@/*`).
Dopo aver creato `package.json` **non** lanciare `npm install`: `@lab/kit`, `next`, `gsap`, `lenis` si risolvono già da
`coffee/node_modules` (symlink `node_modules/@lab/kit → packages/kit`).

## 2. Regole sui contenuti (non negoziabili)

- **Solo informazioni verificabili** dal sito ufficiale e dai canali ufficiali (Instagram/Facebook/LinkedIn del
  brand). Ogni fatto nel sito deve avere la fonte nella scheda `docs/RESEARCH.md`. Niente prezzi inventati, date,
  premi, certificazioni, origini, piantagioni, rotte, fornitori, impianti o slogan non scritti dal brand.
  Testi del brand: riorganizzali in narrazione moderna mantenendone il significato; le citazioni vanno fedeli.
- Le verifiche richieste dal committente (Kenon 1892, Italmoka tostatura a legna, BrasCafè filiera, ACO e Genova,
  Evan macchina CGI, Pericaff cinema, Moka Extra luxury) vanno **risolte esplicitamente** nella scheda di ricerca
  (verificato / non verificato + fonte) e il sito deve rifletterle (es. etichette "rappresentazione cinematografica").
- **Logo ufficiale**: usalo (miglior file disponibile, SVG > PNG trasparente ad alta risoluzione). Non ridisegnarlo.
- **Packaging e foto prodotto ufficiali**: il catalogo usa le foto ufficiali dei prodotti realmente in vendita (nome,
  formato, descrizione come da sito). Scontornale se serve (PIL) per i compositing.
- **Contenuti generati ≠ foto ufficiali**: ogni visual generato con AI (video CGI, still) ha una piccola dicitura
  coerente col design (es. "CGI · rappresentazione") o è dichiarato nella concept note; mai spacciato per foto
  dell'azienda, dei suoi impianti o delle sue persone.
- Footer obbligatorio `<footer class="concept-note">` (testo nel tono del sito ma con questo contenuto):
  "Concept dimostrativo indipendente, non affiliato né approvato da <Brand>. Marchi, loghi e fotografie di prodotto
  appartengono ai rispettivi titolari; video e immagini CGI sono generati con intelligenza artificiale a scopo
  dimostrativo." + link al sito ufficiale. **Nessun link verso il portfolio**: dal Lab si arriva ai siti, non dai siti al Lab (decisione del committente del 30/11/2026; niente «← Lab» in navigazione, menu o footer).
- `<meta name="robots" content="noindex, nofollow">` (in Next: `metadata.robots = { index: false, follow: false }`),
  `lang="it"`, `metadata.description`, Open Graph con l'immagine di copertina, un solo `<h1>`.
- Link fisso discreto per tornare al Lab nella navigazione (stile del sito, visibile anche su mobile).
- Percorso commerciale: **solo canali reali** verificati sul sito ufficiale (shop online, pagine prodotto, contatti
  B2B/horeca, distributori, WhatsApp, email, telefono, punti vendita). CTA primaria sempre raggiungibile (desktop e
  mobile), CTA dopo il catalogo, finale con CTA forte. `target="_blank" rel="noopener"` verso i siti ufficiali.
  Nessun form, nessuna raccolta dati, nessun pagamento.
- Il materiale scaricato dai siti ufficiali va in `raw/coffee/<slug>/` (radice repo, ignorato da git); nel sito solo
  le versioni ottimizzate.

## 3. Ricerca (FASE 1–2)

- `python3 -I scripts/audit_brand.py coffee-<slug> <url> [pagine extra…]` (dalla radice del repo `/home/user/website3d`):
  scarica testi, colori CSS, font, loghi e immagini in `raw/coffee-<slug>/`. Poi leggi tu le pagine chiave con `curl`
  (prodotti, shop, chi siamo, storia, contatti, B2B) e guarda le immagini con Read.
- La rete passa da un proxy con allowlist: i domini ufficiali dei 10 brand sono consentiti. Se le immagini stanno su
  un CDN non consentito, puoi importarle in Higgsfield con `media_import_url` (scarica lato server) e usarne il
  `media_id` come riferimento; per scaricarle localmente annota il blocco. Non disattivare mai la verifica TLS.
- Instagram è raggiungibile solo in parte: non insistere se chiede il login.

## 4. Produzione video (FASE 4–5) — Higgsfield

Modelli verificati il 29/11/2026:
- **Immagini/keyframe**: `gpt_image_2_6_flare`, `quality: "high"`, `resolution: "2k"`, `aspect_ratio` "16:9" / "9:16",
  fino a 16 `image_references` (foto ufficiali del packaging!). Costo ~2–3 crediti.
- **Video**: `magi_2` (MAGI-2), 1080p, durata 4–30 s, `generate_audio: false`, ruoli `start_image` + `end_image`
  (non combinabili con `image_references`). **2,5 crediti/s → 15 s = 37,5 crediti.** Render lenti (alcuni minuti).
- Alternativa solo se MAGI-2 fallisce: `seedance_2_5` (molto più caro: 240 crediti per 15 s a 1080p) — evitala.

Metodo che funziona:
1. Carica 1–3 foto ufficiali del packaging: `media_import_url` (URL https pubblico) oppure `media_upload` → PUT
   sull'URL firmato **con l'header `If-None-Match: *`** → `media_confirm`.
2. Genera i keyframe con `gpt_image_2_6_flare` + foto ufficiali come `image_references` ("the exact package from the
   reference photo, same label, same colors, same logo placement" + materiali, luce, inquadratura). **Controlla con
   Read** che etichetta e colori siano fedeli; scarta quelli con testo storpiato.
3. La sequenza principale (10–15 s, 6 beat dello storyboard del committente) si ottiene meglio **concatenando 2–3
   clip MAGI-2** a keyframe condivisi: clip A (start K0 → end K1), clip B (start = **ultimo fotogramma reale** di A,
   estratto con ffmpeg e caricato con media_upload → end K2)… poi `ffmpeg concat` senza stacchi. MAGI-2 aggiunge una
   leggera spinta in avanti: allinea gli overlay sull'ultimo fotogramma reale, non sull'end frame richiesto.
4. Mobile: genera la stessa sequenza in **9:16** (keyframe verticali, stessi prompt) quando il crop centrale del 16:9
   perde il soggetto; altrimenti crop con `CROP=1 FOCUS_X=…`. Scrivi la scelta nello storyboard.
5. Il packaging nel beat finale deve essere fedele: se il video lo deforma, chiudi la scena in **compositing** con il
   packshot ufficiale scontornato che entra sopra l'ultimo fotogramma (sincronizzato allo scroll).
6. Usa `generate_image_batch` / `generate_video_batch` + `jobs_wait`. **Ogni chiamata di generazione costa**: non
   ripetere una chiamata per "riprovare" senza aver letto lo stato del job precedente.
- Budget per sito: **≤ 300 crediti** (indicativo: 10–20 immagini + 2–4 clip MAGI-2 + versione verticale). Annota job id
  e crediti in `docs/STORYBOARD.md`.
- Prompt: CGI fotorealistico, macro, luce da studio motivata, movimenti di camera lenti e motivati, nessun testo
  inventato, nessun logo inventato, nessuna persona riconoscibile.

### 4.1 Ottimizzazione (script in `coffee/scripts/`, da lanciare dalla cartella `coffee/`)
- Sequenza: `bash scripts/make-seq.sh <slug> <video|url> <nome> desktop [fps=12] [larghezza=1280]` e
  `… mobile [fps] [720]` (oppure `CROP=1 FOCUS_X=0.5` da un video orizzontale). `QUALITY=` regola il WebP (default 72).
  Obiettivo peso: desktop ≤ 12 MB, mobile ≤ 7 MB per la sequenza principale (abbassa fps a 10 o QUALITY a 62 se serve).
- Immagini/video secondari: `bash scripts/make-media.sh <slug> <file|url> <nome> [larghezza]` → `public/media/`
  (video secondari all-intra per `<ScrubVideo>`; `LOOP=1` per un loop; nome `preview` per l'anteprima del portfolio).
- Immagini: `loading="lazy"` + `decoding="async"` sotto la piega, `width/height` espliciti (CLS), niente immagini più
  larghe di 2× lo spazio in cui appaiono.

## 5. Regia web (FASE 6–7)

- Leggi il concept del tuo brand nel brief del committente. La struttura in 9 sezioni è **indicativa**: adattala.
  Minimo **6 sezioni sostanziali** come `main > section[id]` oppure `[data-section][id]` (le conta il test).
- Almeno **3 momenti di forte impatto cinematografico** oltre al testo (es. sequenza pinnata scrubbata, transizione a
  maschera/clip-path tra scene, compositing packshot sul video, parallax multilivello, galleria orizzontale pinnata,
  wipe a colore pieno, zoom-through). Lo scroll deve controllare davvero la narrazione.
- Il video principale va in una sezione **pinnata** (`pin: true`, `scrub: true` o ≤ 0.5, `end: '+=300%'` circa) e
  avanza i fotogrammi con lo scroll; testi/overlay sincronizzati ai 6 beat.
- Prestazioni: anima solo `transform`/`opacity` (clip-path circle/inset ok); niente `backdrop-filter` e `mix-blend-mode`
  su layer grandi; un solo video decodificato alla volta; canvas e loop fermi fuori schermo; Lenis solo desktop.
- Mobile progettato (non solo ristretto): video verticale/crop, layout dedicato, navigazione touch (menu a tutto
  schermo o barra inferiore, target ≥ 44 px), animazioni semplificate con `gsap.matchMedia()`.
- `prefers-reduced-motion`: niente pin lunghi né scrub pesanti, sequenze ferme su un fotogramma significativo,
  contenuti tutti leggibili. Fallback se la sequenza non carica: resta il poster.
- Accessibilità WCAG 2.2 AA: contrasto ≥ 4.5:1 per il testo, focus visibile, ordine dei titoli, alt sensati,
  `aria-label` sui controlli, skip-link, nessuna informazione trasmessa solo dal movimento.

## 6. QA (FASE 8) — risorse condivise: usa il lock

Dieci siti lavorano insieme su 4 CPU: **ogni comando pesante va dentro `bash scripts/heavy.sh …`** (lock esclusivo).
```bash
cd /home/user/website3d/coffee
(cd apps/<slug> && bash ../../scripts/heavy.sh npx next build)          # build di produzione → apps/<slug>/out
bash scripts/heavy.sh node scripts/test.mjs --only=<slug> --shots           # locale (serve apps/<slug>/out)
bash scripts/heavy.sh node scripts/lh.mjs --only=<slug>                     # Lighthouse mobile + desktop
python3 -I ../scripts/contact_sheet.py ../.test-output/coffee/<slug> /tmp/claude-0/<slug>-sheet.jpg 5 400 desktop   # poi Read
```
- `test.mjs` verifica: HTTP 200, nessun errore JS/console, nessuna risorsa ≥ 400, lang, noindex, description, un solo
  h1, ScrollTrigger con ≥ 3 trigger, una sequenza pronta i cui fotogrammi **cambiano** con lo scroll, ≥ 6 sezioni,
  concept-note, ≥ 2 link al dominio ufficiale, nessuno scroll orizzontale, immagini non rotte. Desktop 1440×900 e
  mobile 390×844 touch. `--shots` salva una schermata a 10/50/90% di ogni sezione.
- **Guarda gli screenshot** (Read sui PNG o sul contact sheet), desktop e mobile, e correggi: testo tagliato o
  sovrapposto, sezioni vuote/nere, contrasto, layout mobile rotto, catalogo illeggibile.
- Obiettivi (Lighthouse mobile, build di produzione): LCP ≤ 2,5 s, CLS ≤ 0,1, TBT ≤ 200 ms (proxy di laboratorio
  dell'INP), Accessibility ≥ 95. Il punteggio SEO è volutamente basso per il `noindex`: va bene.
- Scrivi in `docs/QA.md` i numeri **reali** e cosa non è stato verificato (es. fps su dispositivi fisici).
- Autovalutazione 1–10 sui criteri del committente; sotto 9 in un criterio creativo → migliora prima di consegnare.

## 7. Deploy (FASE 9)

Il progetto Netlify esiste già (`siteId` in `coffee/sites.json`).
1. Tool MCP `netlify-deploy-services-updater` con `{ "operation": "deploy-site", "params": { "siteId": "<siteId>" } }`.
2. Dal comando restituito copia il valore di `--proxy-path` e lancia
   `bash scripts/heavy.sh bash scripts/deploy.sh <slug> "<proxy-path>"` (dalla cartella `coffee/`): fa il build, copia
   `netlify.toml` (plugin Next disattivato: è un export statico) e un `package.json` vuoto in `out/`, carica e attende "ready".
3. Verifica: `bash scripts/heavy.sh node scripts/test.mjs --only=<slug> --remote` e `node scripts/lh.mjs --only=<slug> --remote --form=mobile`.
   Il badge "Powered by Netlify" eventualmente visibile non fa parte del sito.

## 8. Cosa NON fare

- Non fare commit o push (li fa il coordinatore). Non toccare altri siti, il kit, gli script, `sites.json`.
- Non usare gradienti/forme astratte al posto del video richiesto. Non lasciare placeholder ("lorem", "TODO", immagini finte).
- Non inventare dati, test o risultati. Non aggirare login, paywall o protezioni anti-bot.
- Non copiare layout/animazioni noti di Awwwards: ispirazione di livello, esecuzione originale.
