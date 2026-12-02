# DESIGN SYSTEM — Evan Caffè · The Coffee Machine

Tutti i token sono custom properties in `app/globals.css` (`:root`).

## Palette
| Token | Valore | Uso |
|---|---|---|
| `--steel-950` | `#0b0c0e` | fondo base, hero, processo |
| `--steel-900` / `--steel-850` | `#111316` / `#16191d` | fondi sezione (azienda, catalogo / formati, aziende) |
| `--steel-700…400` | `#2a2f36 … #8a929c` | bordi, testo secondario (solo ≥ 4.5:1 su fondo: `--steel-300` e superiori per testo) |
| `--steel-100` | `#eceef0` | testo primario |
| `--gold` | `#c9a95c` | **segnaletica Evan**: derivato dall’oro del logo `#a69568` e dal foil delle buste, schiarito per contrasto (8,6:1 su `--steel-950`) |
| `--gold-hi` | `#e6cb85` | spie accese, valori numerici |
| `--red` | `#c8102e` | rosso dell’insegna/emblema Evan: **solo** spie (REC, “chiuso”, flag promo su carta) |
| `--paper` | `#ecebe5` | schede tecniche del catalogo, targhetta del logo |
| `--ink` | `#15171a` | testo su carta |

## Tipografia
- **Archivo** (Google, variabile con asse `wdth`), via `next/font/google` (self-hosted al build): titoli in **maiuscolo spaziato**,
  `font-variation-settings: 'wdth' 125`, peso 800, interlinea 0.92 → grotesk tecnico espanso.
- **IBM Plex Mono** 400/500: etichette, codici, spec, prezzi, timecode, contatori (`tabular-nums`).
- Scala: 11 (mono) · 13 · 16 · 18–21 · 26–42 · 35–90 · 42–144 px (`clamp`).

## Griglia e spaziature
- 12 colonne, gap `clamp(12px, 1.6vw, 24px)`, margini `clamp(16px, 4vw, 64px)`.
- Scala spaziature 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96 · 128.
- Sfondi “carta millimetrata”: griglia 120/24 px a bassa opacità (Tav. 02), 48 px (Azienda).

## Componenti
- **Pannello di controllo** (`ControlPanel.tsx`): targhetta logo con viti, 9 spie di sezione (spenta / passata / accesa con alone),
  lettore digitale con REC lampeggiante a `steps(2)`, sezione corrente e percentuale a 3 cifre; CTA Shop + “← Lab”.
- **Dock mobile**: 4 pulsanti larghi (≥ 64 px di altezza) con spia: Macchina · Catalogo · Negozi · Shop ↗ (oro).
- **Crocini di registro** `.reg`, **numerazione componenti** `.partno`, **quote** `.hud-dim`, **cartiglio** `.cartiglio`.
- **Etichette d’origine**: `.tag-cgi` (pallino oro: “CGI · rappresentazione”) e `.tag-real` (pallino verde: “Foto ufficiale”).
- **Bottoni** `.btn` con angoli smussati (clip-path a 45°, “lamiera tagliata”) e `.btn--ghost`.
- **Scheda tecnica** `.card`: carta chiara, intestazione codice/formato, figura con crocini, righe varianti con prezzo e link ↗.
- **Moduli B2B** `.module`: pannelli con due viti e spia accesa.
- **Stazioni** `.station`: intestazione con spia “Aperto ora / Chiuso ora” calcolata sull’ora di Roma e tabella orari con il giorno corrente evidenziato.

## Stile fotografico
- **CGI** (generato): studio nero con foschia, due strip light verticali simmetriche, acciaio spazzolato + ottone + vetro,
  inquadrature frontali simmetriche, nessun testo né logo inventato (tranne la busta reale ricostruita da foto ufficiale).
- **Ufficiale**: packshot su fondo bianco scontornati (esploso) o presentati su carta (schede); foto ambiente con lieve desaturazione.

## Motion language
- Easing a scatti: `steps(n)` per titoli “a serranda”, contatori, didascalie, lamelle, spie.
- Incastri: `back.out(1.5–2.5)` per componenti che si agganciano (esploso, scheda B06, moduli, schede).
- Scrub ≤ 0.5 sulle sezioni pinnate (hero 360 %, anatomia 220 %, formati 230 %; su mobile 280 / 170 % e formati non pinnati).
- Animati solo `transform`, `opacity`, `clip-path`. Lenis solo desktop (kit).

## Token di movimento del loading e dell'ingresso
| Token | Valore | Uso |
|---|---|---|
| minimo loading | `min: 1500 ms` | tempo di lettura della regia; con rete lenta si attende il reale (tetto 7 s) |
| strappo serranda | `power3.out` 0,15 s + pausa 0,04 s × 7 | salita delle 12 lamelle (`yPercent` proporzionale all’indice → accatastamento) |
| spegnimento targhetta | `steps(3)` 0,2 s | uscita dell’UI del loading |
| lampade | accese 0,17 s, sfalsate 0,075 s (dock 0,12 s) | test lampade della barra HUD all’ingresso |
| titolo | `clip-path inset(0 100% 0 0 → 0)` `steps(9)` 0,55 s, stagger 0,17 s | composizione a scatti delle tre righe |
| assestamento | `scale 1,14 → 1`, `power3.out` 2 s; `opacity .2 → 1` `steps(6)` 0,9 s | camera e luci della scena |
| HUD | `steps(4)`, 0,3–0,4 s | sottotitolo, scroll-hint, riferimenti, righello |
Componenti del loading: `.pre-door/.pre-slat` (serranda), `.pre-plate` (targhetta con 4 viti), `.pre-gauge` (manometro SVG: `--pre` → arco,
lancetta e tacche), `.pre-bar` (24 segmenti), `.pre-log` (stati `data-s` = wait/run/ok), `.pre-lamps` (nove spie). Regola: solo `transform`/`opacity`/`clip-path`.

## Transizioni
- **Otturatore**: didascalie e titoli con `clip-path: inset()` a scatti.
- **Serranda**: 10 lamelle d’acciaio `scaleY` 0→1 (chiusura, fine Anatomia) e 1→0 (apertura, inizio Formati): superficie continua tra le due sezioni.
- **Ante**: due battenti laterali che si aprono sul finale.

## Iconografia
Nessuna icon font: cerchi numerati, frecce ↗ testuali, spie circolari, crocini e quote in CSS.

## Navigazione
Desktop: toolbar fissa superiore (56 px). Mobile: barra superiore ridotta (48 px: logo, lettore, ← Lab) + dock inferiore (64 px).
Skip-link al catalogo; `aria-current` sulla spia attiva; ancore con `scrollToTarget` (Lenis).

## Layout mobile
- Sequenza **verticale 9:16 dedicata** (keyframe e clip MAGI-2 generati in 9:16), poster mobile dedicato via `<picture>`.
- Beat list nascosta, didascalie a sinistra sopra il righello, scheda B06 compatta.
- Anatomia con etichette ridotte al numero; Formati diventa griglia 2 colonne con ingresso a scatti (niente pin);
  catalogo a 1 colonna con filtri scorrevoli orizzontalmente (sticky).
- `prefers-reduced-motion`: niente pin, sequenza ferma sul fotogramma finale, tutte le didascalie leggibili.


> **Nota (30/11/2026):** il collegamento «← Lab» / «Coffee Cinematic Lab» citato sopra è stato rimosso da navigazione, menu e footer: dal portfolio si arriva ai siti, non viceversa. Il layout della testata è stato ricomposto senza quella voce.

## Effetti interattivi — «Aggancio» (1/12/2026)
`components/Fx.tsx`, montato nel layout dopo i contenuti; parte con `onReveal`, quindi dopo il loading.
Mirino a quattro squadrette indipendenti (solo `transform`, movimento `steps(4)`) che segue il puntatore; su un comando lo aggancia agli angoli e la targhetta legge tipo e misura (`LOCK ▸ LINK 160×36`). **Touch**: il mirino aggancia per mezzo secondo il comando toccato.
Regole: elementi decorativi `aria-hidden` con `pointer-events: none`, il cursore di sistema resta visibile; solo `transform`/`opacity` (o canvas); nessun effetto con `prefers-reduced-motion`.

## Audio d'ambiente — «Sala macchine» (2/12/2026)
`components/Sound.tsx`: ronzio di rete a 50 Hz con armoniche (100/150,4/200 Hz), ventola (rumore in banda a 900 Hz), ogni 3,6–4,5 s uno sfiato pneumatico seguito dallo scatto di un relè.
Sintetizzato con Web Audio (nessun file, nessun costo di rete). Parte solo dal pulsante `.snd` (bordo destro al 34 % dell'altezza (sopra il pannello delle tappe; su mobile accanto al tamburo, non sul titolo); 44×44 px, `aria-pressed`, etichetta «Attiva/Disattiva l'audio d'ambiente»), sfuma in 1,8 s, si spegne in 0,5 s e si sospende a scheda nascosta. Nessun avvio automatico.
