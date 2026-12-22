# Porcobrado — FUMO

> Sito della prima collezione (Vol. 01) per un marchio reale. Il concept di partenza è la riga 05 di
> `docs/CONCEPTS.md`; regia completa, fonti dei testi e asset in `STORYBOARD.md` (stessa cartella).
> Valgono `docs/PROMPT-BASE.md` e `docs/BRIEF.md`. Nessun dato del brand inventato: solo testi ufficiali citati in `STORYBOARD.md`.

## Dati del progetto

- **Brand**: Porcobrado
- **Settore** (`sector` in `sites.json`): `food`
- **Sito ufficiale**: https://porcobrado.com/
- **Online**: https://porcobrado-3d-concept.netlify.app/
- **Concept**: **FUMO**: tre atti (affumicatura, marinatura, cottura BBQ) attraversati dentro una nuvola di fumo, dalla campagna di Cortona alla brace, fino al panino.
- **Call to action**: sì. "Ordina a casa" nella nav, sezione shop a metà pagina e finale "A casa tua", tutte verso lo shop ufficiale.

## Richieste del committente

### Esplosione: prima il testo, poi il panino

Richiesta testuale:

> https://porcobrado-3d-concept.netlify.app/ Per comprare, invece, va bene così; ma quando scrolli deve prima esplodere il testo. Dopodiché, quando non c'è più niente, esplode il panino. Perché se il panino esplode dietro al testo, non si nota l'effetto wow.

Riferimento: lo screenshot del committente mostra la scena 07 (`#uscita`): il panino del video al centro, la pillola
"I II III · 000 ORE · IL PANINO", "Ordina a casa", "Dopo più di 100 ore" e il titolo "Non è un panino, / è il Porcobrado."
(seconda riga sulla fascia rossa). La CTA "per comprare" resta com'è.

Nuova coreografia (tutta scrubbata, si riavvolge scorrendo in su):

| Tempo | Sezione e progresso | Cosa succede |
|---|---|---|
| 0 | `#uscita` 0 → 0,66 | Iris sul video, la camera attraversa il fumo e arriva al panino. |
| 1 | `#uscita` 0,50 → 0,65 | Si compongono "Dopo più di 100 ore" e il titolo (come prima). |
| 2a · crepa | `#uscita` 0,70 → 0,725 | La fascia rossa si incrina in brandelli con i bordi strappati (9 desktop, 5 touch), l'ombra sparisce, le lettere tremano. |
| 2b · esplosione del testo | `#uscita` 0,725 → ~0,86 | Lettere (desktop) o parole (touch), kicker e brandelli volano verso la camera e ai lati: traslazione in profondità con prospettiva (quindi scala), rotazione 3D su tre assi, blur e dissolvenza (blur solo desktop). Lo scoppio parte dal centro del titolo verso i bordi; scintille WebGL accompagnano lo scoppio e poi si spengono. |
| 3 · respiro | `#uscita` ~0,86 → 1 e `#panino` 0 → 0,14 | Solo il panino, pulito: push-in lento sul video, la sfumatura scura sotto al titolo se ne va, poi il video si spegne nel nero e ne emerge il panino 3D, che si avvicina lentamente (push-in della camera, braci basse). |
| 4 · esplosione del panino | `#panino` 0,14 → 0,30 | Il panino 3D esplode a schermo libero: strati separati con piccolo rimbalzo, spinta di rotazione, lampo di calore dell'alone e fiammata di braci. |
| 5 | `#panino` 0,31 → 0,93 | Solo ora arrivano "Strato per strato" e i quattro callout (spostati dopo l'esplosione), poi la ricomposizione e "Il sapore della Toscana racchiuso in un panino." |

Note tecniche:

- `#uscita` passa da 300 a 340vh per dare spazio ai due tempi. `#panino` ha `margin-top: -100vh` ed è trasparente: sale
  sopra l'ultimo schermo dell'uscita (già spento nel nero), così il passaggio video → 3D è una sola inquadratura senza
  scorrimento a vuoto. Senza WebGL il margine torna a 0 e la sezione ritrova il suo fondo nero.
- Effetto di riferimento: `docs/gsap/029_word_scatter_scroll` (parole che si disperdono e si ricompongono con lo scrub),
  riscritto in 3D in `main.js` (sezione "07 · USCITA"). Valori casuali da un generatore con seme fisso: l'esplosione è
  sempre la stessa, avanti e indietro.
- `prefers-reduced-motion`: il titolo si dissolve e basta (fascia rossa in un pezzo unico), niente push-in; il resto della
  sequenza resta nello stesso ordine.
- Verifica: `scripts/test-sites.mjs --only=porcobrado` e contact sheet dello scroll (un frame ogni 3% di progresso)
  su desktop 1440×900 e iPhone 13, con Chrome (H.264) e un server con supporto Range (lo scrub del video lo richiede).

## Musica (Envato Elements)

- Traccia: **Smoky Soul** di SnowMusicStudio, Envato Elements, licenza di progetto «Porcobrado concept» (ID `30e53dae-f54b-4a64-b416-f8323932cdf5`).
- `media/music.mp3`: loop senza giunture (coda sfumata nell'inizio), volume 0.16 (`data-volume`), `data-loop` pari alla durata del loop.
- Sostituisce il vecchio loop sintetico condiviso; non vanno usate tracce generate con l'AI.
