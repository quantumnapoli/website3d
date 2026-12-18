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
- **Materiali forniti**: logo definitivo Two Buttons in SVG (`media/logo-two-buttons.svg`, preso da
  `sites/2buttons/media/` sul branch `2buttons-minimal`, estratto dal PDF del committente), font Gatega per la riga
  piccola, i due riferimenti visivi sopra.
- **Testi**: solo il nome e "Immersive Digital Experience Studio", la stessa riga che usa `sites/2buttons/`.
  Il testo della hero da comporre non è ancora arrivato: si compone il logo.

## Concept

- **Idea portante**: fondo bianco, il logo SVG gigante al centro si compone lettera per lettera (una traccia per
  lettera: salgono ruotate da sotto; la "o" blu nasce con un rimbalzo e la rossa esce da dietro scivolando a destra), poi entrano le carpe e nuotano sopra e sotto la scritta.
- **Prodotto eroe**: sei carpe koi dipinte, una immagine ciascuna (vedi sotto). Nessuna scomposizione in pezzi.
- **Movimento**: ogni carpa è un piano Three.js di 64×8 segmenti; il vertex shader piega l'immagine con un'onda che
  cresce dalla testa alla coda, curva il corpo a C quando vira e fa battere appena le pinne. Il nuoto è un vagare
  morbido con richiamo verso lo schermo e separazione tra carpe dello stesso piano.
- **Piani**: due canvas WebGL, uno sotto e uno sopra il logo in HTML (kohaku e nera-oro sopra, le altre sotto); su richiesta del committente la kohaku è più grande delle altre (1,6×);
  le ombre morbide (mip alto della stessa immagine) cadono tutte sul fondo.
- **Acqua**: la scena (logo compreso) si disegna in una texture e passa per uno shader di gocce. Su richiesta del
  committente l'acqua è leggera e raccolta: piccole gocce cadono da sole ogni tanto e dove si preme (due o tre vicine),
  ognuna apre pochi anelli fitti che si spengono in un paio di secondi e spostano appena i pixel, logo compreso. Finita la composizione il logo SVG viene trasformato in
  un'immagine nitida e messo nella scena; quello in pagina resta nascosto per il layout e per lo screen reader.
- **Prendere e lanciare**: premendo su una carpa (si controlla la sua sagoma, non il rettangolo) la si afferra: sale
  sopra le altre, si solleva (più grande, ombra più lontana e sfocata) e si dimena; si trascina e, lasciandola, parte
  con la velocità del gesto, rimbalza sui bordi con un'onda, ricade con un tonfo e riprende a nuotare. Mentre la si
  trascina lascia una scia di piccole onde. Le altre carpe si scansano dal puntatore. Su telefono vale il dito.
- **Palette e font**: carta `#fbfaf7`, colori del logo: inchiostro `#060607`, blu `#2438d9`, rosso `#ff304f`.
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
- Da fare: testo della hero, cosa succede dopo l'intro.
