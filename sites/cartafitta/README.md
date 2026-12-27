# Legatoria Cartafitta — il sito è un libro cucito che si sfoglia

Collection Vol. 06, sito n. 19 (`cartafitta`). Marchio di fantasia.

## Prompt del progetto

> Il tuo sito è il n. 19: slug `cartafitta`, la legatoria. Nessun render finale: la coda è piena. Usa foto e riprese vere Envato (massimo 2 video e 3 foto: libro cucito a mano con dorso a vista, carte e tele colorate, mani che cuciono) e WebGL per la pagina che si piega davvero. Scena forte: un libro vero si apre e lo scroll sfoglia le pagine, che si curvano come carta; ogni doppia pagina è una sezione del sito; il filo colorato esce dalla cucitura e lega una sezione all'altra. Gesto: sfogli trascinando l'angolo della pagina (mouse, dito, tastiera) e scegli copertina, filo e carta del tuo quaderno. Quattroinchiostri (stamperia, già online) usa fogli e colori di stampa: distinguiti nettamente, qui il protagonista è il libro cucito. Sezioni concrete: quaderni e album, libri rilegati a mano, tesi, restauro di libri, scatole e cartelle su misura, come si cuce un libro, corsi, carte e tele, bottega, contatti dimostrativi. Moderno e colorato: niente pergamena, cuoio antico o seppia. Il committente detesta tutto ciò che sembra 3D da Blender o illustrazione in rilievo: se un oggetto non sembra vero, usa la foto. I testi non devono mai sovrapporsi tra loro né finire illeggibili sopra le immagini durante i passaggi di scroll: controlla i momenti intermedi, non solo le pose. Caratteri da evitare perché già usati: Livvic, Quicksand, Rubik, Mona Sans, Poppins, Albert Sans, Blinker.

## Dati del progetto

- **Brand**: Legatoria Cartafitta (di fantasia; nome cercato sul web il 24/12/2026, nessun omonimo trovato nel settore)
- **Settore** (`sector`): `bookbinding`
- **Sito ufficiale**: nessuno
- **Obiettivo**: far capire subito che si cuciono libri e quaderni a mano, far comporre un quaderno, raccogliere richieste
- **Dati d'esempio**: misure, grammature, corsi e orari sono esempi, dichiarati nel piede di pagina. Nessun prezzo, premio o indirizzo.

## Concept

- **Apertura**: libro vero scontornato che entra da sinistra su pesca pieno; le tre code del filo escono dal dorso e ricamano le lettere del nome, inclinato come il libro.
- **Passaggio**: lo scroll entra fra i fascicoli fino a riempire lo schermo di carta gialla; il foglio giallo si arriccia via e scopre il libro aperto.
- **Libro**: otto doppie pagine. Il foglio è una maglia WebGL a lunghezza costante, con luce e ombra calcolate dalla stessa curva; le pagine sono HTML vero, ridisegnato parola per parola sulla maglia solo durante la girata. La carta è opaca: due testi non si sovrappongono mai. In verticale il dorso è orizzontale e la pagina sale.
- **Gesti**: angolo da trascinare (mouse e dito), frecce, pulsanti, linguette della rubrica; lo scroll resta l'unica fonte di verità.
- **Filo**: un punto in più nella piega a ogni doppia pagina; poi il filo esce dal dorso e attraversa quaderno, bottega e contatti.
- **Il tuo quaderno**: la foto vera ricolorata in WebGL (6 tele, 6 fili, 6 carte); la scelta arriva nel messaggio.
- **Scatole**: tre misure che ridisegnano lo sviluppo di scatola e coperchio.
- **Palette**: pesca `#ffb08a`, inchiostro `#151833`, blu tela `#2338c8`, lime `#a5e01e`, più i colori delle pagine.
- **Font**: Alegreya Sans 400 e 500 (OFL, `fonts/`).
- **Call to action**: «Componi il tuo quaderno» e «Sfoglia».

| Scena | Scroll | Tecnica |
|---|---|---|
| Apertura | 0–1,25 schermi | foto scontornata su canvas, ricamo su ossatura delle lettere |
| Foglio giallo | 1,25–2,1 | maglia WebGL a tutto schermo |
| Otto doppie pagine | 2,1–11,6 | HTML fermo, maglia WebGL durante la girata |
| Il tuo quaderno, bottega, contatti | poi | shader di ricolorazione, video, filo su canvas |

## Materiali Envato (licenze intestate a «Legatoria Cartafitta», 24/12/2026)

| Elemento | Autore | Licenza | Uso |
|---|---|---|---|
| [Colorful Bookbinding with Braided Thread and Cloth](https://app.envato.com/photos/14f83168-1d4a-4c01-b72d-30f9da326beb) | wirestock | da249534-945e-4e57-853d-244770d43805 | `libro`, `libro-p`, `base`, `tinte`, `piega`, `dorso`, `coda` |
| [Colorful Handmade Journals Lined Up on Wooden Table](https://app.envato.com/photos/9636f3e4-be50-4c5a-b3a5-1aa2dd96dd39) | wirestock | 333bf553-33bd-4226-8880-165932ab7efa | `quaderni` |
| [Colorful Paper Swatches for Design and Printing](https://app.envato.com/photos/d4b6f898-be51-466d-8e2d-f11aea14306a) | Sun-Shock | 61f35866-2f20-4020-b724-046fdce60c33 | `campioni` |
| [Book Binding Process at Work Table Indoors](https://app.envato.com/stock-video/c3cc05ff-71d3-4a6a-9162-1b063ed81d9f) | StockHunter | 93bddbb4-2b13-492a-8b93-37edacc2d896 | `cucire`, `corsi` |
| [Craftsperson Assembling Book or Photo Album on Desktop](https://app.envato.com/stock-video/c359cb6f-2546-4db5-b3a1-40616d20b0aa) | StockHunter | 68a5d26c-1119-4633-ac0f-a66c03c1c15e | `scatole`, `bottega`, `bottega-p`, `tesi`, `restauro` |

Nella foto del libro il piatto inferiore, tagliato dall'inquadratura, è stato esteso a sinistra con la sua stessa tela; a destra finisce poco oltre i fascicoli, con uno spigolo dritto e la trama presa dalla zona a fuoco della stessa foto, sfocata verso il fondo; la copertina nera è tinta di blu. «Tesi» e «Restauro» usano due ritagli senza mani della ripresa dall'alto (forbici e tela; colla, pennelli e ritagli).
La corda del filo è disegnata dal calcolo con le fibre della foto. Nessun materiale generato con l'AI, nessuna musica.

`scripts/check-video.sh`: `scatole`, `bottega` e `bottega-p` «piano sequenza OK». `cucire` segnala salti sospetti a 0,32 e 7,4 s ma nessun taglio:
sul contact sheet sono gesti rapidi delle mani in una ripresa continua. I video non vanno in ciclo, per non creare uno stacco.

## Ricerca sul settore

Le pagine non si sono potute aprire dall'ambiente di lavoro (rete limitata): letti **solo i risultati di ricerca e i loro riassunti**.

| Fonte | Che cosa ne viene |
|---|---|
| [Strumenti per la rilegatura in biblioteca](https://sab-ero.cultura.gov.it/fileadmin/risorse/allegati/allegati_vari/Strumenti_di_lavoro/Strumenti_per_la_rilegatura_in_biblioteca.pdf) | restauro dei beni tutelati riservato a restauratori qualificati, custodie su misura |
| [Una legatoria artigiana su Artemest](https://artemest.com/artisans/legatoria-artigiana) | pezzi rilegati su ordinazione |
| [Una legatoria a Maison&Objet](https://mom.maison-objet.com/en/brand/3632/legatoria-la-carta/products/collection/2285/ligne-japon) | collezioni di quaderni e scatole in carta |
| [Laboratorio di legatoria base](https://galleriavarsi.it/shop/workshops/legatoria-base-she-lab/) | corsi brevi in cui si torna a casa con i propri quaderni |
| [Corsi di legatoria](https://www.emagister.it/corsi_legatoria-ek40647.htm) | cucitura, copertine, scatole |

## Checklist

- [x] Riprese vere in piano sequenza, nessun testo aggiunto nei fotogrammi (video in pagina, non legati allo scroll)
- [x] WebGL narrativo (foglio che si piega) e fallback senza WebGL
- [x] Profondità su più piani, sezione fissata, passaggi nati dal prodotto
- [x] Luce e ombra dinamiche sul foglio
- [ ] Particelle: non previste dal concept
- [x] `prefers-reduced-motion`: pagina completa a immagini fisse
- [x] Tastiera, focus visibile, bersagli del tocco di 40 × 44 px o più (37 × 44 solo per i − e + delle misure sotto i 380 px)
- [x] Zero errori in console (`scripts/test-sites.mjs`: PASS)
- [x] Screenshot a 1440×810, 1366×640, 1920×1080, 820×1180, 390×844, 360×740
- [ ] Prova su telefono vero: non eseguita

## Stato

Pronto, non pubblicato. Script di lavorazione in `scripts/v6-render/cartafitta/`.
