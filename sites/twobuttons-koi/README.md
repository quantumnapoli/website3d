# Two Buttons — Koi

> Valgono anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative), con le deroghe indicate sotto.

## Prompt del progetto

devo creare una intro con del 3d ,  vorrei utilizzare le carpe KOI perchè sono molto belle, l'idea è una hero che si compone con il testo e poi diverse capre si muovono in mnieta sinuosa sullo schermo,  cosa ti serve? Sfondo bianco e logo two button grande al centro , le carpe in che formato servono?

fai le immagini con huiggsfield e usa nanobanana 3 crea le immagini, non scomporle  perchè costa troppo) vedi che si può fare

dimmi se serve altor

(Con uno screenshot di riferimento: hero rossa con "REAL DAILY" in caratteri giganti e carpe koi sopra la scritta.
Poi un secondo riferimento: sei koi dipinte viste dall'alto, con pinne a farfalla, su fondo rosso e grigio.)

> vedi anche queste

Chiarimenti del committente: l'intro **non sostituisce** quella nera di `sites/2buttons/`, è un progetto nuovo;
slug `twobuttons-koi`.

## Dati del progetto

- **Brand**: Two Buttons (2Buttons), agenzia del committente.
- **Settore** (`sector`): `agency`.
- **Materiali forniti**: font Gatega (gli stessi file di `sites/2buttons/fonts/`), i due riferimenti visivi sopra.
  **Manca il logo in SVG**: per ora il logo è la scritta "Two Buttons" in Gatega con i due bottoni blu e rosso di 2Buttons.
- **Testi**: solo il nome e "Immersive Digital Experience Studio", la stessa riga che usa `sites/2buttons/`.
  Il testo della hero da comporre non è ancora arrivato: si compone il logo.

## Concept

- **Idea portante**: fondo bianco, il logo gigante al centro si compone lettera per lettera (le lettere salgono
  sfocate e ruotate, i due bottoni nascono con un rimbalzo), poi entrano le carpe e nuotano sopra e sotto la scritta.
- **Prodotto eroe**: sei carpe koi dipinte, una immagine ciascuna (vedi sotto). Nessuna scomposizione in pezzi.
- **Movimento**: ogni carpa è un piano Three.js di 64×8 segmenti; il vertex shader piega l'immagine con un'onda che
  cresce dalla testa alla coda, curva il corpo a C quando vira e fa battere appena le pinne. Il nuoto è un vagare
  morbido con richiamo verso lo schermo e separazione tra carpe dello stesso piano.
- **Piani**: due canvas WebGL, uno sotto e uno sopra il logo in HTML (kohaku e nera-oro sopra, le altre sotto);
  le ombre morbide (mip alto della stessa immagine) cadono tutte sul fondo.
- **Interazione**: le carpe si scansano dal puntatore e accelerano; al click o al tocco un'onda si allarga
  sull'acqua e le carpe vicine scattano via. Su telefono vale il dito (pointer events).
- **Palette e font**: carta `#fbfaf7`, inchiostro `#0e0e10`, blu `#3461ff` e rosso `#ff3b47` dei due bottoni. Gatega.
- **Call to action**: no, per ora è solo l'intro.

## Immagini (Higgsfield, Nano Banana 3)

Generate con `nano_banana_3`, 2k, **PNG con sfondo trasparente nativo** (niente rimozione dello sfondo), vista
dall'alto, corpo dritto, testa a destra, formato 21:9, con il secondo riferimento del committente come riferimento
di stile. Ritagliate sul trasparente e salvate in WebP 2048 px in `media/koi/`. Costo: 0,75 crediti l'una
(11 immagini in tutto, comprese 5 di prova in stile fotografico scartate).

| file | varietà |
|---|---|
| `koi-kohaku.webp` | bianca con macchie rosse |
| `koi-platinum.webp` | bianca platino (sul bianco si legge grazie all'ombra) |
| `koi-red.webp` | rossa con macchie nere |
| `koi-black.webp` | nera e oro, coda a ventaglio |
| `koi-blue.webp` | blu a rete con testa arancio |
| `koi-gold.webp` | oro |

## Deroghe

- Nessun video MAGI-2 e nessuno scroll: il committente ha chiesto solo l'intro, una schermata.
- Su telefono nuotano quattro carpe invece di sei, più grandi.

## Stato e note

- URL: https://twobuttons-koi.netlify.app (Netlify `twobuttons-koi`, siteId `013007de-07b3-4e5f-9c1e-c9bd6e8c5de3`).
- Stato: wip, intro fatta. Verificata in Chromium (desktop 1440×900 e telefono 390×844): nessun errore in console.
- Movimento ridotto: le carpe sono già in scena e si muovono piano, il logo non si compone.
- Senza WebGL: tre carpe ferme in HTML attorno alla scritta.
- Da fare: logo SVG vero, testo della hero, cosa succede dopo l'intro.
