# 08 — Motion storyboard e grammatica

Otto verbi, ognuno con una curva e una durata fissa. Nessun fade-in+translateY generico.

| Verbo | Dove | Curva | Durata |
|---|---|---|---|
| **Assemble** | segmenti che arrivano al loro posto (ingresso, cap. 02) | `expo.out` | 1.2 s / scrub |
| **Expand** | raggio che cresce (cap. 05 palco) | `power3.inOut` | scrub |
| **Rotate** | 90° su X (cap. 03) | lineare sullo scroll, `power2.inOut` sul rilascio | scrub |
| **Fold** | petali che si aprono a terra (cap. 07) | `power4.inOut` | scrub |
| **Reveal** | testi: maschera che si apre per simmetria dal centro della riga, come lo specchio del logo | `expo.out` | 0.9 s, 40 ms tra righe |
| **Traverse** | camera attraverso il portale | `none` (lo scroll è la velocità) | scrub |
| **Resonate** | LED e frequenza che rispondono al suono o al mouse | molla (k 120, d 14) | continua |
| **Collapse** | ritorno al centro (cap. 08) | `power4.in` | scrub |

## Versione 2 (6/12/2026): cosa è cambiato e perché
Il cliente ha giudicato la prima versione «una buona base, ma senza animazioni, suoni, loading, musica e transizioni», con la galleria delle uscite non cliccabile. Questa sezione sostituisce «Ingresso» e «Scroll» di prima.

## Loader e ingresso
- **Loader vero** (`Shell.tsx`): il contatore 000–100 segue i compiti registrati sul bus (`bus.task`): caratteri, logo, pagina, motore 3D, primo fotogramma della scena con la foto ufficiale. Otto lati dell'ottagono si accendono uno per uno.
- **Soglia**: «Enter with sound» (parte la musica di base) o «Enter without sound». Il browser non fa partire l'audio senza un gesto: il loader è anche quel gesto. La colonna sonora è materiale originale dichiarato, non una produzione dell'artista.
- **Apertura**: un diaframma ottagonale (maschera SVG) si apre dal centro; in quel momento parte l'ingresso della hero: lettere del titolo dal basso (SplitText, 30 ms fra lettere), colonne che si disegnano, coordinate che si compongono (ScrambleText), luci della scena da 0 a 1.

## Scroll: una testina sola
- Le sezioni danno solo la lunghezza allo scroll (100 · 190 · 230 · 250 · 640 · 290 · 250 · 250 · 210 svh). I contenuti stanno in **livelli fissi**.
- La posizione di scroll diventa una testina `p` da 0 a 8 (smorzata, λ = 7). Ogni fotogramma: `scene.setPlayhead(p)` e `timeline.time(p)`. **Una sola timeline GSAP** lunga 8 dove il tempo è il capitolo: scena 3D e tipografia non possono andare fuori sincrono, e tornare indietro è sempre esatto.
- Scroll morbido con Lenis, agganciato al ticker di GSAP.

| Capitolo | Tipografia e livelli | Scena | Suono |
|---|---|---|---|
| 00 Hero → 01 | il titolo esce riga per riga verso l'alto | le particelle lasciano gli anelli della pianta e diventano la frequenza | whoosh |
| 01 Origin | lettere che salgono a onda, poi si schiacciano nella linea (**Collapse**) | otto linee che seguono la forma d'onda vera dell'audio | solo atmosfera |
| 02 Instrument | lettere che si alzano come tasti (**Fold**), ritratto che si apre ruotando in un ottagono | **Assemble** degli otto moduli | entrano cassa e basso |
| 03 Portal | la parola si compone in profondità, poi la camera **passa dentro la «O»** (scala ×46) | rotazione 90°, membrana, lampo e aberrazione solo nell'attraversamento | riser + impatto |
| 04 Music | carosello (vedi sotto), nastro dei titoli che scorre con la velocità | tunnel di cornici, una per uscita | mix pieno, scatto a ogni uscita |
| 05 Performance | righe che si disegnano; il palco virtuale si apre sul palco vero con un **diaframma ottagonale** | fasci di luce, pedana | riser + impatto sul taglio |
| 06 Creation | il pannello si srotola | architettura dello Studio | il mix è quello scelto dal visitatore |
| 07 World | numeri che contano, righe del tour che si scoprono | **Fold**: i moduli si aprono nella mappa | whoosh |
| 08 Infinity | le lettere ricrescono dalla linea | tutto torna a una frequenza | resta l'atmosfera |

## Galleria delle uscite (problema «passano prima di poterle cliccare»)
- Prima le copertine scorrevano in orizzontale con lo scroll: bastava un colpo di rotella per perderle.
- Ora è un **carosello a fuoco**: un'uscita per fermata (`p = 3 + k/9`), 640 svh di corsa. Quando lo scroll si ferma, la pagina **si aggancia** all'uscita più vicina dopo 220 ms.
- Ogni cosa è cliccabile: la copertina al centro e «Listen» aprono il link ufficiale; le copertine ai lati portano a quell'uscita; «Prev / Next», frecce della tastiera e swipe (GSAP Observer) fanno lo stesso.

## Transizioni fra pagine (versione 3, 7/12/2026)
Il cliente ha chiesto transizioni «più wow», con la pagina riempita da ottagoni e una forma meno semplice del diaframma unico.
- **Tassellatura 4.8.8** (`src/lib/veil.ts`, un canvas, guidato da GSAP): ottagoni e i quadratini fra loro, cioè la stessa geometria della pianta dello strumento.
- **Chiusura** (0,85 s): le tessere crescono ruotando di un lato (45°) a partire dal punto cliccato; il contorno chiaro corre davanti al riempimento, come un disegno che diventa materia.
- **A piano chiuso**: tre ottagoni concentrici si disegnano e ruotano, con numero e nome della pagina di arrivo («04 / 10 · Live Projects»). Restano almeno mezzo secondo, per essere letti.
- **Apertura** (1,05 s): le tessere si ritirano dal centro verso i bordi. Lo stesso piano apre anche l'uscita dal loader.
- Avanti/indietro del browser: il piano si chiude di colpo e si riapre. Con «riduci movimento»: cambio immediato.

## Pagine interne (`PageMotion.tsx`)
| Elemento | Effetto GSAP |
|---|---|
| Titolo | lettere che si alzano in profondità (SplitText + rotateX), maschera per riga |
| Sigillo accanto al titolo | tre ottagoni che si disegnano (DrawSVG) con il numero della pagina; poi ruotano in versi opposti con lo scroll e seguono il mouse |
| Meta ed etichette di sezione | testo che si compone (ScrambleText), filetto che si disegna |
| Fotografie e video | si aprono attraverso un ottagono che ruota di un lato mentre cresce (clip-path), immagine che scorre nel riquadro |
| Righe (tour, timeline, dati) | il filetto si disegna da sinistra, le celle seguono |
| Copertine e card | arrivano in profondità a gruppi, poi si inclinano in 3D sotto il puntatore |
| Citazioni | si accendono parola per parola con lo scroll |
| Nastro prima del footer | il nome della pagina, velocità e inclinazione legate allo scroll |
| Avanzamento | ottagono fisso in basso a destra che si chiude lato per lato con la lettura; clic = torna su |
| Pulsanti | magnetici; gli indirizzi email ondeggiano al passaggio |

Regola tecnica: gli ingressi «una volta sola» partono da un callback (`onView`) o da `ScrollTrigger.batch`, e i selettori dei gruppi usano il figlio diretto (`.callout > div > *`). Un selettore largo prendeva anche le lettere create da SplitText e ne fermava l'animazione a metà (titolo «Next dates» tagliato, segnalato dal cliente).

## Cursore e suoni d'interfaccia
- Cursore: anello ottagonale che si allarga sui link e porta un'etichetta («Listen», «Enter», «Open»). Solo con mouse.
- Suoni: passaggio, clic, interruttori, cambio capitolo (nota della scala del brano), apertura del menu, cambio pagina. Suonano solo con l'audio acceso.
- Con «riduci movimento»: niente Lenis, niente ingressi, stati che cambiano senza viaggio; il loader resta.

## Studio (regole delle 8 componenti)
| Componente | Geometria | Materiale/luce | Audio (materiale originale neutro) |
|---|---|---|---|
| 01 Pulse | anelli concentrici al suolo, numero = 2+6·i | LED pulsano a tempo | cassa 4/4 |
| 02 Bass | pedana più spessa e larga, basamento a gradoni | metallo più scuro | basso in ottavi |
| 03 Rhythm | lamelle radiali, 8·(2..8) per giro | ombre ritmiche | hi-hat, clap |
| 04 Texture | micro-componenti sulle superfici (densità) | rugosità | rumore filtrato |
| 05 Harmony | simmetria: ordine 8 → 16 → 24, anelli ruotati | luce più calda | pad, accordi |
| 06 Melody | segmenti a spirale ascendente (sfalsamento in Y) | punto blu che percorre la spirale | arpeggio |
| 07 Atmosphere | nebbia, volumi di luce | densità nebbia | drone, riverbero |
| 08 Elevation | torri/pilastri agli 8 vertici, altezza | luce zenitale | shimmer acuto |
Ogni componente: acceso/spento + intensità 0–1. Seed visibile, condivisibile in URL (`?a=…&s=…`).
