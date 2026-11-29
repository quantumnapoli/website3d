# QA — Evan Caffè · The Coffee Machine

Data: 29/11/2026 · Build: `next build` (Next 16.4.6, export statico) · URL: https://evancaffe-coffee-concept.netlify.app

## 1. Test automatici (`scripts/test.mjs`, desktop 1440×900 + mobile 390×844 touch)

**Locale** (`--only=evancaffe --shots`, build finale)
```
PASS  evancaffe  http://127.0.0.1:…/
   desktop: sezioni 9 · trigger 37 · seq [{"state":"complete","frame":0,"variant":"desktop"}] · stati frame 3 · link 55
   mobile: sezioni 9 · trigger 37 · seq [{"state":"complete","frame":0,"variant":"mobile"}] · stati frame 3 · link 55
1/1 PASS
```
**Remoto** (`--remote --shots`, deploy finale)
```
PASS  evancaffe  https://evancaffe-coffee-concept.netlify.app
   desktop: sezioni 9 · trigger 37 · seq [{"state":"complete","frame":0,"variant":"desktop"}] · stati frame 3 · link 55
   mobile: sezioni 9 · trigger 37 · seq [{"state":"complete","frame":0,"variant":"mobile"}] · stati frame 3 · link 55
1/1 PASS
```
Incluso il nuovo controllo “overlap badge Netlify”: nessun elemento fisso interattivo nella zona 205×68 px in basso a destra
(dock mobile spostata a 80 px dal fondo).

Prova funzionale del catalogo (Playwright, script ad hoc): desktop 28 schede → “Cialde” 9 → “Cialde + Ø 38” 3 → reset 28;
mobile 8 visibili + “Mostra tutte le 28 schede” → 28; nessun errore console.

## 2. Lighthouse (`scripts/lh.mjs`)

| Ambiente | Form | Perf | A11y | BP | LCP | CLS | TBT | FCP |
|---|---|---|---|---|---|---|---|---|
| Locale (build) | mobile | 94 | 100 | 100 | 1,95 s | 0 | 186 ms | 1,95 s |
| Locale (build) | desktop | 100 | 100 | 100 | 0,43 s | 0 | 6 ms | 0,43 s |
| Netlify | mobile | 86 | 100 | 100 | 1,13 s | 0,003 | 562 ms | 1,13 s |
| Netlify | desktop | 100 | 100 | 100 | 0,34 s | 0,001 | 11 ms | 0,34 s |

SEO 63 ovunque: atteso per il `noindex` richiesto. Peso iniziale misurato da Lighthouse ~7,3–7,9 MB (mobile) / 8,8–9,4 MB (desktop):
comprende la sequenza di fotogrammi, che però parte **dopo** idratazione e LCP (idle/primo scroll) e non blocca LCP.

**TBT mobile**: obiettivo ≤ 200 ms raggiunto in locale (186 ms) ma **non** sul deploy remoto (385–569 ms in 4 misure).
Le misure su questa macchina sono rumorose (4 CPU condivise da 10 siti; altri siti del lab misurano 385–747 ms in remoto con lo
stesso script). Contributi residui (trace remota): primo layout del documento ~240 ms, avvio idratazione React ~220 ms, setup
animazioni ≤ 140 ms per task. Interventi già fatti: sezioni statiche renderizzate dal server con “Fx” client senza markup,
catalogo server-side con filtri che agiscono sul DOM, inizializzazione GSAP spezzata in un task per sezione (`lib/schedule.ts`),
IntersectionObserver al posto di 28 ScrollTrigger, `content-visibility:auto` sotto la piega, sequenza montata dopo l’idle.
Desktop: tutti gli obiettivi rispettati.

## 3. Revisione visiva (screenshot `--shots` a 10/50/90 % di ogni sezione, desktop e mobile)

Problemi trovati e corretti:
1. Canvas della sequenza nero (wrapper del kit senza dimensioni) → classe `seq-fill` assoluta.
2. Didascalia B06 troppo grande, sovrapposta alla scheda del packshot → titolo ridotto (“Il prodotto, reale”) e scala titoli HUD.
3. Foto “insegna” invisibile (tween `clip-path` da `from` verso `none`) → `fromTo` esplicito (anche contatti B2B).
4. Titolo Azienda che spingeva la foto in un’altra riga (colonne sovrapposte) e troppo largo su mobile → griglia 7/5 colonne, `clamp(1.7rem, 7.2vw, 4.4rem)`.
5. Esploso formati: testata sovrapposta ai componenti, cartiglio sopra le confezioni, etichette tagliate in basso; GSAP perdeva il centraggio `translate(-50%)` (immagini non ancora caricate) → layout a quote ricalcolato, cartiglio in alto a destra, centraggio su wrapper interno.
6. Anatomia: richiami “termometro/portello” sovrapposti, titolo sopra l’immagine → riposizionati; su mobile l’esploso diventa una panoramica orizzontale scrubbata.
7. Barra mobile: link “← Lab” andava a capo sotto l’header → griglia a 3 colonne, lettore compatto “S01 000%”.
8. Catalogo mobile troppo lungo (30 000 px) → schede orizzontali compatte + “Mostra tutte”.
9. Contrasto (axe): testi `--steel-500` su fondo scuro 3,4:1 → `--steel-400` (≥ 5,9:1). Nome accessibile dei link varianti allineato al testo visibile.
10. Finale: titolo su busta oro poco leggibile → gradiente laterale/verticale più denso.
11. Vincolo badge Netlify (coordinatore): dock mobile flottante a 80 px dal fondo; header sempre con fondo pieno.
12. Elenco beat della hero poco leggibile sopra l’ottone → pannello scuro semitrasparente.

## 4. Accessibilità e fallback
- Un solo `h1`, gerarchia h2/h3 per sezione, skip-link, `aria-current` sulle spie, `aria-pressed` sui filtri, `aria-live` sul contatore.
- `prefers-reduced-motion`: niente pin, sequenza ferma sul fotogramma finale, didascalia B06 e scheda visibili.
- Se la sequenza non carica resta il poster (`<picture>` con variante mobile), etichettato.
- Target touch ≥ 44 px (dock 56 px, chip 36 px di altezza con spaziatura — unico elemento sotto 44 px: i chip filtro).

## 5. Non verificato
- Fluidità (fps) su dispositivi fisici iOS/Android; memoria su smartphone di fascia bassa con 151 fotogrammi 640×1138.
- Safari reale (testato solo Chromium headless): `content-visibility` e proprietà `translate` sono supportate da Safari 18+.
- INP reale (solo TBT di laboratorio).

## 6. Autovalutazione (1–10)
| Criterio | Voto | Note |
|---|---|---|
| Originalità | 9 | tavola tecnica viva: pannello a spie, HUD con timecode/frame reali, serranda, esploso dei packshot veri |
| Qualità cinematografica | 9 | sequenza MAGI-2 continua 15 s, 6 beat leggibili, verticale dedicata |
| Impatto visivo | 9 | acciaio/ottone/luce a lama coerenti dall’hero al finale |
| Fedeltà al brand | 9 | logo, oro e rosso Evan, packaging e testi ufficiali, busta ricostruita fedelmente + packshot |
| Storytelling | 9 | metafora (macchina) dichiarata vs processo reale separato con fonti |
| Animazioni | 9 | linguaggio a scatti + overshoot coerente; 3 sezioni pinnate |
| Design | 9 | design system indipendente, schede tecniche, cartiglio |
| Mobile | 9 | sequenza 9:16, panoramica anatomia, dock, catalogo compatto |
| Prestazioni | 8 | desktop 100; mobile locale ok, TBT remoto sopra soglia (§2) |
| Completezza commerciale | 9 | shop + schede prodotto, P.IVA, comodato, conto lavoro, 2 negozi con orari, telefono/WhatsApp/email |

## Revisione del coordinamento (2026-11-29)

- **Titolo della hero tagliato.** Nel carattere esteso «TORREFAZIONE» è largo circa 10,8 em e superava il contenitore (760 px a 129,6 px di corpo; su mobile 12vw). Le righe con `overflow:hidden` lo troncavano in «TORREFA… / ARTIGIAN… / ROMAGN…».
  - Correzione: `.hud-intro` è un container (`container-type: inline-size`) e il titolo usa `font-size: min(var(--t-3xl), 9.1cqi)`, anche su mobile.
- **Pannello dei beat.** Su desktop si sovrapponeva al titolo; ora è spostato sul lato destro.
- **Verifica.** Test locale e remoto PASS, screenshot controllati a vista. Deploy `6b0c2066415233c22a54498e`.
