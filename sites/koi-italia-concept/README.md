# Koi Italia — concept (proposta Two Buttons)

> Valgono anche `docs/PROMPT-BASE.md` e `docs/BRIEF.md`, con le deroghe indicate sotto.

## Prompt del progetto

(Con l'immagine del logo Koi Italia: scritta "KOI" bianca con contorno nero, sole rosso, una kohaku, "ITALIA" sotto.)

per le carpe, crea un finto sito con questo logo di base, con 2/3 bnlocchi con colori pieni ad ogni sezione e

> Il messaggio del committente si interrompe dopo "e": il resto della richiesta è da chiarire.

## Dati del progetto

- **Brand**: Koi Italia (logo fornito dal committente, `media/logo-koi-italia.png`, 249×110 px; per la versione
  definitiva serve il vettoriale). `media/logo-koi-italia@3x.png` è lo stesso logo ingrandito 3× con un filo di nitidezza.
- **Settore** (`sector`): `pets`.
- **Natura del sito**: concept non ufficiale ("finto sito") da proporre. `noindex`, e in fondo alla pagina è scritto che
  è un concept di Two Buttons e che il logo è usato solo per la proposta.
- **Informazioni verificate**: nessun dato del brand (contatti, indirizzo, servizi, prezzi) è stato fornito: nella
  pagina ci sono segnaposto tra parentesi quadre. I testi sulle varietà sono descrizioni generali delle varietà di koi.

## Concept

- **Idea** (v2, dopo il feedback "molto più pulito, un tre blocchi"): tre blocchi a tutto schermo, uno per colore
  del logo: rosso del sole, nero del contorno, crema delle lettere. Pochi elementi centrati. Sopra tutta la pagina nuotano
  le koi fotorealistiche a strati dell'esperimento 12 del Lab (`sites/twobuttons-lab/12-koi-rosse/`) e attraversano i
  confini tra i blocchi.
- **Blocchi**: rosso (logo e una riga) · nero (le cinque varietà) · crema (contatti da fornire e nota sul concept).
- **Colori delle koi**: lo shader riconverte in sRGB l'uscita (`#include <colorspace_fragment>`). Senza questa riga la
  v1 mostrava koi grigie e spente.
- **Koi**: canvas fisso sopra i blocchi, che non intercetta clic e selezione. Scorrendo restano un po' indietro (spinta
  limitata per frame). Clic o tocco: un anello e le koi vicine scappano verso il fondo; col mouse, una koi tenuta
  premuta sale e segue il puntatore. Su telefono 4 koi e niente guida (il dito serve a scorrere).
- **Font**: Big Shoulders Display 900 (titoli), PT Serif corsivo (testi brevi), sans di sistema (corpo).
- **Call to action**: no (concept).

## Deroghe

- Niente video MAGI-2 né scena 3D narrativa: il committente ha chiesto blocchi di colore pieno con le koi sopra.
- Le immagini delle koi sono quelle già generate per il Lab (Nano Banana 3); nessun credito speso per questo sito.

## Verifiche

- Desktop 1440×900 e mobile 390×844, scorrimento graduale su tutta la pagina: nessun errore in console, nessuna
  pagina più larga dello schermo. Con movimento ridotto e senza WebGL: tre koi ferme sull'apertura.

## Pubblicazione

- URL: https://koi-italia-concept.netlify.app (Netlify `koi-italia-concept`, siteId `633f1bb2-0a8b-4d25-883c-8dc4f3ad16df`).
