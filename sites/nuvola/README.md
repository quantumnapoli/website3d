# NUVOLA — Bevi nuvole

Sito n. 5 della **Flat Depth Collection Vol. 03**. Valgono `docs/COLLECTION-VOL3.md` (prompt, deroghe, motore) e, dove non derogato, `docs/PROMPT-BASE.md` e `docs/BRIEF.md`.

## Prompt del progetto

Testuale, da `docs/COLLECTION-VOL3.md` (committente, 19/12/2026):

> Per ognuno di questi devi ripropormi un'alternativa con lo stesso stile, ma con effetti che simulino il 3D. Se serve, crea delle immagini che poi puoi girare. Non so se generare video, ma non credo.
>
> Deve essere tutto molto flat, con effetti che sembrano uscire dallo schermo. Questi sono i riferimenti. Creami una decina di nuovi siti.

Riferimento assegnato (solo studio, non è nella repo): hero blu elettrico, due parole bianche in lettering che cola ai lati di una bottiglia inclinata, bollino scuro, pillola gialla, gocce, card arrotondate con il prodotto che sborda.

## Dati del progetto

- **Brand**: NUVOLA, brand di fantasia (dichiarato in `concept-note`).
- **Settore** (`sector`): `beverage` — bevande vegetali.
- **Sito ufficiale**: nessuno. Nessun link esterno.
- **Materiali forniti**: nessuno. Logo (nuvola SVG + Bagel Fat One), testi, immagini: originali.
- **Informazioni verificate**: nessuna, tutto di fantasia. Nessun premio, cliente, recensione o statistica.

## Concept

- **Idea portante**: la bottiglia sta *dentro* il titolo, davanti a "Bevi" e dietro a "nuvole"; gira su sé stessa e alla fine si rovescia: il latte che cade diventa il fondo della scena dopo.
- **Prodotto eroe**: bottiglia color avena, tappo giallo, nuvola bianca sul davanti e tre gocce gialle sul retro (servono a far leggere la rotazione). Nessuna scritta.
- **Meccanica pseudo-3D**: 4 viste generate (0, 60, 120, 180 gradi) + 2 specchiate (240, 300) = giro completo in 6 passi, scambiati in dissolvenza con una piccola compressione orizzontale a metà passo. Nel hero l'angolo segue il puntatore, il clic fa un giro, il trascinamento la ruota; su touch oscilla da sola e risponde a tocco e trascinamento. Nella sezione pinned l'angolo segue lo scroll.
- **Piani**: dietro (forme un tono sotto il fondo), foglio (testo e bottiglia), davanti (gocce grandi che passano sopra le lettere). Velocità diverse su puntatore e scroll.
- **Lettering che cola**: colature SVG agganciate alle lettere via misura del layout, `scaleY` dall'alto, goccia che si stacca.
- **Palette e font**: blu `#1b3bff`, notte `#0a1466`, latte `#fff7e6`, sole `#ffd21f`, cielo `#93a6ff`. Bagel Fat One (display) + Figtree (testi).
- **Call to action**: pillole interne ("Assaggia la gamma" → `#gamma`, "Rovesciala" → `#rovescio`). Nessuna destinazione esterna.

## Storyboard

| # | Scena (`id`) | Scroll | Pseudo-3D | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | `hero` | libero | bottiglia tra le due parole, ruota con puntatore/clic/trascinamento; gocce su 3 piani | "Bevi / nuvole" che cola, ingresso a lettere | stesso blu della scena 2 |
| 2 | `rovescio` | pinned 360%, scrub | giro completo per viste, tre frasi; salta il tappo, la bottiglia si rovescia, getto e pozza circolare | contagradi, "gira" enorme dietro | la pozza latte riempie lo schermo e diventa il fondo della gamma |
| 3 | `gamma` | libero | 4 card sfalsate, il prodotto sborda e si alza (inclinazione + ombra piena che si stringe); tocco su touch | titolo a parole | cambio colore pieno |
| 4 | `ingredienti` | scrub | chicchi, mandorle e gocce piovono su tre piani a velocità diverse | quattro parole enormi | cambio colore pieno |
| 5 | `uso` | sticky + scrub | la bottiglia si agita, versa nella tazza, la schiuma (la nuvola) cresce | Agita. Versa. Monta. | cambio colore pieno |
| 6 | `finale` | scrub | i quattro prodotti salgono dal bordo e coprono la parola che cola | "nuvola" gigante | chiusura |

## Immagini generate (Higgsfield, `gpt_image_2_6_flare`, quality high, fondo trasparente)

7 immagini su un tetto di 8, in due invii (prima la vista frontale, poi le rotazioni con la frontale come riferimento). Crediti: non letti dal saldo; stima del brief circa 2,5 per immagine, quindi circa 18.

| File | Prompt (sintesi) | Risoluzione |
|---|---|---|
| `b0.webp` (+ `b0-body.webp`, `b0-cap.webp` ritagliati da questa) | bottiglia opaca color avena, tappo giallo, nuvola bianca piatta sul davanti, vista frontale | 2k, 2:3 |
| `b60.webp` | la stessa bottiglia ruotata di 60 gradi | 1k, 2:3 |
| `b120.webp` | la stessa ruotata di 120 gradi, tre gocce gialle che entrano da sinistra | 1k, 2:3 |
| `b180.webp` | retro, tre gocce gialle a triangolo | 1k, 2:3 |
| `carton.webp` | cartone a timpano blu cobalto con mandorla chiara, tre quarti | 1k, 3:4 |
| `yogurt.webp` | vasetto giallo aperto, yogurt bianco, tre mirtilli | 1k, 1:1 |
| `cone.webp` | cono con due palline chiare, una colatura | 1k, 2:3 |

Tutte chiuse con "no text, no letters, no logo, no brand marks, no watermark". Convertite in WebP con alfa, le quattro viste portate alla stessa tela 480×1238 (deformazione entro il 3%) perché la sagoma coincida nello scambio. Peso massimo 73 KB. `thumb.jpg`: ritaglio 4:5 dello screenshot desktop del hero.

## Checklist (adattata alle deroghe Vol. 03)

- [x] Nessun video, nessun WebGL (`data-no-webgl`), 3D simulato con piani e viste
- [x] Flat: colori pieni, nessun gradiente, ombre solo sotto i prodotti delle card e sotto le pillole
- [x] In ogni scena un elemento rompe la cornice; almeno tre piani
- [x] Sezione pinned in scrub (`rovescio`), transizione a colore pieno
- [x] Reveal tipografici, cursore, pulsanti magnetici, inclinazione delle card
- [x] Variante touch: oscillazione a riposo, tocco e trascinamento sulla bottiglia, tocco sulle card
- [x] `prefers-reduced-motion`: niente pin né cicli, tutte le frasi visibili
- [x] `noindex`, nessun link esterno, `concept-note`
- [x] `scripts/test-sites.mjs --only=nuvola`: PASS
- [x] Screenshot desktop e mobile guardati (due giri) + script di interazione

## Stato e note

- Stato: wip, non pubblicato.
- Autovalutazione: hero e rovesciamento sono le scene più forti; la rotazione è credibile perché le viste generate sono coerenti. Limiti: lo scambio tra viste è una dissolvenza (a metà passo la stampa si sdoppia per un attimo); nella vista frontale del rovesciamento il tappo separato porta con sé l'anello del collo; il getto di "Versa" ha un contorno che si deforma con la scala; fluidità misurata solo in Chromium headless, non su dispositivi reali.
