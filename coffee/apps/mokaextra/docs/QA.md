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
