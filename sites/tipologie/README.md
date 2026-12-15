# Tipologie — catalogo per i clienti

Pagina da mandare a un cliente quando chiede "un sito fatto in un modo": mostra le tipologie che sappiamo fare,
ciascuna con un esempio vero da aprire. Non è un sito di un brand e non va in `sites.json` (che alimenta il
portfolio dei concept).

## Prompt del committente

> A questo punto crea un'area di tipologie. L'idea è: quando qualche cliente ci chiede un sito fatto in un modo,
> potremmo mandarlo su una sorta di nostra pagina di template, come video immersivi stile Emanuele Esposito o altre
> tipologie simili, anziché il 3D puro.

## Le undici tipologie e i loro esempi

| # | Tipologia | Esempio | Anteprima |
|---|---|---|---|
| 01 | Video ritratto editoriale | emanueleesposito-concept.netlify.app | `media/esposito.*` |
| 02 | Mondi cinematici | immersive-10-concepts.netlify.app | `media/immersive.*` |
| 03 | Scena a tutto schermo (video agganciati, `docs/TIPOLOGIE.md` 1) | in preparazione | schema animato in CSS |
| 04 | Prodotto su fondo pieno (`docs/TIPOLOGIE.md` 2A/2B) | wildhop-3d-concept.netlify.app (impaginazione) | `media/wildhop.*` |
| 05 | Racconto di prodotto (video + 3D) | porcobrado, puok, collezione food | `media/porcobrado.*` |
| 06 | Showroom 3D | gravity-zero-g-showroom.netlify.app | `media/gravity.*` |
| 07 | Luogo esplorabile | stadio-maradona-3d-concept.netlify.app | `media/maradona.*` |
| 08 | Universo 3D | anyma-3d-concept.netlify.app | `media/anyma.*` |
| 09 | 3D puro, senza video | fold, chroma, modular, playform | `media/<nome>.jpg` |
| 10 | Landing tipografica | kinetic-3d-concept.netlify.app | `media/kinetic.jpg` |
| 11 | Esperienza da giocare | duebuttons.netlify.app | `media/2buttons.jpg` |

Le anteprime sono le registrazioni dello scroll già fatte per 2Buttons (`sites/2buttons/media/work/`) e le
miniature del portfolio (`sites/portfolio/thumbs/`), ricodificate a 720 px e 6 s (~3,3 MB in tutto).
Nessun asset generato per questa pagina.

## Come si aggiorna

- Nuovo esempio per una tipologia: anteprima `media/<nome>.mp4` (720 px, ~6 s, senza audio) + poster `media/<nome>.jpg`,
  poi link nell'`article` della tipologia. Quando esiste un sito della tipologia 03, sostituire lo schema con il video.
- Nuova tipologia: un `article.ty` con `data-tags` tra `video 3d tipo audio inter` (usati dai filtri).
- Testi solo descrittivi del linguaggio: niente prezzi, tempi o dati dei brand degli esempi.

## Verifica (15/12/2026)

Desktop 1440×900 e mobile 390×844 con Playwright: nessun errore in console né risorse mancanti, nessuno scroll
orizzontale, filtri funzionanti (Tipografia → 01, 04, 10), video avviati solo in vista, con movimento ridotto
restano i poster.
