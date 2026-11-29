# QA — Moka Extra · The Velvet Experience

Data: 29/11/2026 · build di produzione `next build` (export statico) · URL pubblico: https://mokaextra-coffee-concept.netlify.app
Deploy Netlify finale: `6b0c1d513a4aa894fde6a210` (stato «ready»).

## 1. Test automatico (`coffee/scripts/test.mjs`)

**Locale** (`--only=mokaextra --shots`, ultima esecuzione):
```
PASS  mokaextra  http://127.0.0.1:38947/
   desktop: sezioni 8 · trigger 21 · seq [{"state":"complete","frame":0,"variant":"desktop"}] · stati frame 4 · link 39
   mobile: sezioni 8 · trigger 14 · seq [{"state":"complete","frame":0,"variant":"mobile"}] · stati frame 4 · link 39
1/1 PASS
```
**Remoto** (`--remote`, dopo il deploy finale; include il controllo «overlap badge Netlify»):
```
PASS  mokaextra  https://mokaextra-coffee-concept.netlify.app
   desktop: sezioni 8 · trigger 21 · seq [{"state":"complete","frame":0,"variant":"desktop"}] · stati frame 4 · link 39
   mobile: sezioni 8 · trigger 14 · seq [{"state":"complete","frame":0,"variant":"mobile"}] · stati frame 4 · link 39
1/1 PASS
```
Verificati: HTTP 200, nessun errore JS/console, nessuna risorsa ≥ 400, `lang="it"`, `noindex`, description, un solo `h1`,
ScrollTrigger attivo, sequenza pronta con fotogrammi che cambiano con lo scroll (hero + ripresa a ritroso nel finale), 8 sezioni,
`footer.concept-note`, ≥ 2 link a mokaextra.it (39 link esterni in totale, quasi tutti verso mokaextra.it), nessuno scroll
orizzontale, immagini non rotte, nessun controllo fisso nella zona del badge Netlify.

Storia dei fallimenti risolti: (1) `gsap.matchMedia` con oggetto condizioni non eseguiva il blocco desktop (nessuna condizione vera)
→ aggiunta condizione `any: 'all'`; (2) la sequenza esauriva il suo scroll in 2 dei 14 campioni del test → il finale riprende la
sequenza a ritroso (scelta narrativa, non un trucco: il packaging torna nel velluto mentre il sipario si chiude); (3) doppio offset
transform CSS + `xPercent/yPercent` GSAP su menu, atti e teli → `x/y: 0` espliciti nei tween.

## 2. Lighthouse (`coffee/scripts/lh.mjs`, build di produzione)

| Contesto | Perf | A11y | BP | LCP | CLS | TBT | Peso iniziale |
|---|---|---|---|---|---|---|---|
| Locale mobile (run 1 / run 2) | 95 / 95 | 100 | 100 | 1,20 s | 0 | 255 / 231 ms | 5,5 MB |
| Locale desktop | 100 | 100 | 100 | 0,31 s | 0 | 56 ms | 8,6 MB |
| Remoto mobile (Netlify) | 83–93 | 100 | 100 | 0,94–1,00 s | 0,003 | 303–674 ms | 5,0 MB |
| Remoto desktop (Netlify) | 99 | 100 | 100 | 0,34 s | 0,001 | 74 ms | 8,1 MB |

SEO = 63 per scelta (meta `noindex` dei concept). Il «peso iniziale» comprende la sequenza di fotogrammi che il kit carica
progressivamente dopo il poster (155 WebP); l'LCP è il poster.

### 2.1 TBT mobile: obiettivo ≤ 200 ms sfiorato, non garantito

Misure remote mobile sullo stesso deploy: TBT 674 ms (perf 83) → 309 ms (perf 93, diagnostica) → valori delle due esecuzioni finali
riportati qui sotto. La forte variabilità dipende dalla CPU condivisa (10 siti in lavorazione). Interventi fatti (da 767 ms iniziali):
canvas della sequenza montato a riposo (`requestIdleCallback`), fotogrammi mobile 540 px (il canvas è limitato a DPR 1,5),
rivelazioni testuali/drappeggi/indicatore capitolo su IntersectionObserver invece di ~30 ScrollTrigger, regia sotto la piega montata
in blocchi idle, pin creati dall'alto in basso con `refreshPriority` e rimozione dell'auto-refresh al `load` (inutile con dimensioni
esplicite ovunque). I long task rimasti sono l'idratazione React/Next (~200 ms con CPU ×4) e il setup di GSAP della hero e del
lookbook. LCP, CLS e accessibilità sono ampiamente nei limiti.

Esecuzioni ufficiali `lh.mjs --remote --form=mobile` sul deploy finale (4 run):

| Run | Perf | LCP | CLS | TBT |
|---|---|---|---|---|
| 1 | 83 | 0,98 s | 0,003 | 674 ms |
| 2 (diagnostica) | 93 | 0,94 s | — | 309 ms |
| 3 | 93 | 0,97 s | 0,003 | 303 ms |
| 4 | 87 | 1,00 s | 0,003 | 525 ms |

Mediana remota ≈ 400 ms, migliore 303 ms: **TBT mobile sopra l'obiettivo di 200 ms** in remoto (in locale 231–255 ms).

## 3. Revisione visiva (screenshot `--shots`, desktop 1440×900 e mobile 390×844)

Correzioni fatte dopo la lettura degli screenshot:
- Rituale: l'atto II non saliva (doppio offset) → corretto; ora i tre atti si sovrappongono come teli.
- Finale: i teli di velluto non entravano (stesso bug) → corretto.
- Menu a sipario: il pannello non scendeva (stesso bug) → corretto, verificato aperto su mobile.
- Compositing del packshot: ghosting dell'etichetta durante la rivelazione → rettangolo ricalcolato allineando l'etichetta
  (verifica offline con sovrapposizione al 50%) desktop e mobile.
- Nomi miscela attaccati («100%Arabica», «SuperBar») → spazi.
- Numerazione capitoli incoerente tra kicker, menu e indicatore → allineata (I Velluto … VIII Sipario).
- Header fisso trasparente sopra il testo su mobile → fondo pieno appena la pagina scorre.
- Etichette «CGI · rappresentazione» in basso a destra (sotto il badge Netlify) → spostate (desktop bottom ≥ 92 px, mobile in alto
  a sinistra; finale a sinistra, bottom 84 px).
- Contrasto dei numeri romani decorativi del lookbook (1,96:1) → oro al 62% (≥ 3:1 per testo grande).

Controllati e senza problemi: testi non tagliati né sovrapposti, nessuna sezione vuota/nera, catalogo leggibile su mobile (look a
colonna singola, accessori 2 colonne), trilogia leggibile su 390 px, CTA shop sempre visibile nell'header (desktop e mobile).

## 4. Non verificato

- Fluidità (fps) e memoria su dispositivi fisici (solo Chromium headless con emulazione).
- Safari/iOS reale e Firefox (non disponibili nell'ambiente).
- `prefers-reduced-motion`: verificato solo a livello di codice/CSS (niente pin, sequenza ferma sul fotogramma finale con
  packshot, testi visibili), non con screenshot dedicati.
- INP reale (TBT è il proxy di laboratorio).

## 5. Autovalutazione (1–10)

| Criterio | Voto | Note |
|---|---|---|
| Originalità | 9 | Il concept sfrutta un fatto reale (la miscela «Velvet — morbido e vellutato»); still-life di moda, lookbook, collezione su archi di velluto |
| Qualità cinematografica | 9 | Sequenza in tre clip senza stacchi, desktop e verticale dedicata, compositing sul packshot ufficiale |
| Impatto visivo | 9 | Palette oxblood/oro coerente, tipografia didone, luce radente |
| Fedeltà al brand | 9 | Logo, packaging e testi ufficiali; palette dal logo e dall'etichetta; nessun claim inventato |
| Storytelling | 9 | Otto capitoli con numerazione da rivista, il finale chiude la sequenza d'apertura |
| Qualità animazioni | 9 | Scrub lenti, drappeggi a onda, teli, parallax; solo transform/opacity sui grandi elementi |
| Design | 9 | Design system indipendente e riconoscibile senza logo |
| Esperienza mobile | 9 | Video verticale dedicato, menu a sipario, layout riprogettati |
| Prestazioni | 8 | LCP/CLS ottimi, desktop 99–100; TBT mobile 231–674 ms secondo il carico (obiettivo 200 ms non raggiunto) |
| Completezza commerciale | 9 | Catalogo completo con 15 schede-formato + 6 accessori collegati, condizioni di vendita, contatti, social |

## 6. Loading «Sipario» e ingresso della hero (29/11/2026)

Deploy Netlify: `6b0c5dad2be2642568810ba4` (ready) · https://mokaextra-coffee-concept.netlify.app

**`test.mjs --only=mokaextra --remote`** (include durata del loading e CLS fino a fine loading + ingresso):
```
PASS  mokaextra  https://mokaextra-coffee-concept.netlify.app
   desktop: sezioni 8 · trigger 21 · seq [{"state":"complete","frame":0,"variant":"desktop"}] · stati frame 4 · link 39 · loading 3.6s · CLS 0.0113
   mobile: sezioni 8 · trigger 14 · seq [{"state":"complete","frame":0,"variant":"mobile"}] · stati frame 4 · link 39 · loading 3.4s · CLS 0
1/1 PASS
```
Locale (stesso build): desktop loading 3,4 s · CLS 0 · mobile 3,4 s · CLS 0 · PASS.

**`intro-shots.mjs`** (fasi): desktop `reveal@2.17s · done@3.49s`; mobile 390×844 `reveal@2.10s · done@3.37s`; remoto desktop
`reveal@2.18s · done@3.38s`; `--throttle` (≈1,6 Mbit/s) `reveal@6.34s · done@7.60s` (progresso reale lento, filo che avanza piano).
Fogli di contatto guardati (desktop, mobile, throttle, remoto): monogramma centrato sulla cucitura, stelle dentro i 390 px, nessun
elemento nella zona del badge Netlify (testi del loading centrati, sopra il 70 % dell'altezza), ante che si aprono con il monogramma
diviso a metà, titolo che emerge, anello della nav ricamato.
Correzioni dopo la lettura dei fogli: (1) con rete lenta il filo restava fermo a 0 fino all'idratazione di React → animazione CSS di
`--pre` (`@property`, fino a 0,2) finché il kit non scrive `style` sull'overlay; (2) `inert` permanente sul menu a sipario chiuso
(`inert={!open}`) risultava «inert residuo» al test → tolto: da chiuso il pannello è `visibility:hidden`, quindi fuori da focus e
lettori di schermo (verificato: dopo la chiusura `visibility: hidden`).

**Lighthouse remoto (`lh.mjs --only=mokaextra --remote`):**
```
mokaextra    mobile  perf 88 a11y 100 bp 100 seo 63 | LCP 1.02s CLS 0.003 TBT 418ms FCP 1.02s | 5145 KB iniziali
mokaextra    desktop perf 98 a11y 100 bp 100 seo 63 | LCP 0.29s CLS 0.001 TBT 49ms FCP 0.29s | 8270 KB iniziali
```
**a11y (`a11y.mjs`):** `PASS axe WCAG 2.2 AA: 0 violazioni | Tab: 23 elementi`.
**INP (`inp.mjs`, CPU 4×):** `INP stimato 96 ms (2ª peggiore 72 ms) · 6 interazioni misurate`.
LCP resta il poster della hero (nessuna immagine nuova, nessuna richiesta di rete aggiuntiva: il loading è CSS + SVG inline + GSAP).
TBT mobile 418 ms (run singolo) è nella fascia già nota (§2.1: 231–674 ms secondo il carico condiviso); non è peggiorato in modo apprezzabile.

**Reduced motion** (Playwright `reducedMotion: 'reduce'`, build locale): `data-intro="done"` dopo 1,2 s, nessun errore di pagina; la hero
non imposta stati iniziali di ingresso e il loading è una dissolvenza di 0,4 s. Menu a sipario mobile aperto/chiuso verificato con screenshot.

**Non verificato / criticità residue:** fps su dispositivi reali e Safari/iOS; con rete lenta il loading dura fino a ~7,7 s (limite del
kit: 7 s + uscita), il progresso mostrato però avanza; con `prefers-reduced-motion` la hero mostra titolo e sacchetto
sovrapposti (stato finale già presente prima del loading, non toccato).
