# MAZZO — Dieci carte in movimento

Sito n. 6 della **Flat Depth Collection Vol. 03**. Regole della collezione e deroghe: `docs/COLLECTION-VOL3.md`.

## Prompt del progetto

Testuale, dal committente (19/12/2026), come riportato in `docs/COLLECTION-VOL3.md`:

> Sì, sono diversi effetti, in realtà. Dovrebbero essere due o tre siti diversi. Sicuramente fai l'effetto del corridoio nel nuovo sito. Te ne giro altri.

> Per ognuno di questi devi ripropormi un'alternativa con lo stesso stile, ma con effetti che simulino il 3D. Se serve, crea delle immagini che poi puoi girare. Non so se generare video, ma non credo.
>
> Deve essere tutto molto flat, con effetti che sembrano uscire dallo schermo. Questi sono i riferimenti. Creami una decina di nuovi siti.

Riferimento assegnato a questo sito (pin, usato solo per studio): fondo grigio chiaro, titolo largo e pesante in due copie
(piena e contorno) che ondeggiano, rettangolo rosso che lo attraversa e lo inverte, ventaglio di carte da gioco che gira come una ruota.

## Dati del progetto

- **Brand**: MAZZO, studio di motion design di Ada Quadri. Persona e studio **di fantasia**.
- **Settore** (`sector` in `sites.json`): `portfolio`
- **Sito ufficiale**: nessuno. Nessun link esterno; l'indirizzo `ciao@studiomazzo.example` è dichiarato dimostrativo sulla carta.
- **Pubblico / obiettivo**: mostrare la meccanica "ruota di carte" come alternativa nello stile del riferimento.
- **Materiali forniti**: solo il riferimento. Logo, testi, progetti e immagini sono originali.
- **Informazioni verificate**: nessuna, tutto è inventato e dichiarato in `concept-note`.

## Concept

- **Idea portante**: il portfolio è un mazzo. Dieci progetti, dieci carte con seme e numero; si pesca, si gira, si legge il retro.
- **Oggetto protagonista**: la ruota di carte (cerchio grande con il centro sotto lo schermo). Carte con spessore (bordo pieno) e ombra piena.
- **Meccanica pseudo-3D**: la ruota gira con lo scroll (hero pinned, 260%) e col trascinamento orizzontale con inerzia (mouse e dito),
  poi si ferma su una carta. La carta in cima si solleva (scala, ombra più lunga, inclinazione verso il puntatore), al click o al tocco
  si gira (flip 3D CSS), mostra il retro e si allarga a tutto schermo come scheda del progetto. `Esc` o il pulsante la rimettono nel mazzo.
- **Titolo**: "MOVIMENTO" in due livelli (pieno e contorno), lettera per lettera con onda, `skewX` e `scaleY` che reagiscono a tempo,
  velocità di scroll e puntatore. Il rettangolo rosso lo attraversa: dentro il rettangolo una seconda copia dei due livelli,
  ritagliata con `clip-path: inset()`, mostra gli stili invertiti. Le lettere vicine al rettangolo si piegano di più. Nessun `mix-blend-mode` sul titolo.
- **Piani**: etichette agli angoli (dietro), titolo e rettangolo (foglio), ruota e carta in cima (davanti, si muove di più).
- **Palette e font**: grigio `#d7d7d4`, nero `#0c0c0c`, rosso `#f5140c`, bianco `#f7f7f4`. Unbounded 900 (display, inclinato con skew) + DM Mono.
- **Effetti dal catalogo `docs/gsap`**: 007 rotating_circle_scroll (ruota), 028 draggable_carousel_rotate (trascinamento, riscritto senza plugin),
  006 paragraph_highlight (manifesto), 001 card_stack (progetti), 029 word_scatter_scroll adattato alle carte (tavolo), 031 3d_slide_scroll (flip in fila).
- **Call to action**: no. In chiusura un pulsante interno "Rimescola il mazzo" che riporta all'inizio.

## Video

Nessuno (deroga Vol. 03).

## Immagini generate (Higgsfield, `gpt_image_2_6_flare`, quality high, 1k, 3:4)

Un solo invio da 4 immagini, nessuna rigenerazione. Costo non restituito dallo strumento: stima da brief circa 2,5 crediti l'una, circa 10 in tutto.

| file | carta | prompt (sintesi) |
|---|---|---|
| `media/cobalto.webp` | 3 Cobalto | abstract 3D render, thick twisted ribbon of glossy cobalt blue folded into a loose knot, pure black background |
| `media/calce.webp` | 5 Calce | black and white studio photo, folded white paper sculpture with accordion pleats spiralling like a fan, light grey background |
| `media/lucido.webp` | 9 Nero Lucido | abstract 3D render, glossy jet black liquid blob, flat solid vivid red background |
| `media/profilo.webp` | 7 Profilo | black and white studio photo, featureless white mannequin head in profile, dark charcoal background |

Tutti i prompt chiudono con "no text, no letters, no logo, no brand marks, no watermark". Le altre sei carte, i retro, i semi e il logo sono SVG/CSS.
`media/thumb.jpg` è un ritaglio 4:5 di uno screenshot desktop della hero.

## Storyboard

| # | Scena (`id`) | Scroll | Profondità simulata | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | `hero` | pinned 260%, la ruota fa nove passi | ruota con carte a spessore, carta in cima sollevata che sborda sul rettangolo rosso, parallasse a tre piani | titolo a due livelli con onda e inversione | stacco piatto sul nero |
| 2 | `manifesto` | scrub, parole che si accendono | tre carte a velocità diverse: una davanti al testo, una dietro | paragrafo display | stacco sul grigio |
| 3 | `progetti` | pinned 380%, cinque schede a tutto schermo | ogni scheda vola via come una carta data; la carta-opera sborda dal bordo della scheda e si inclina col puntatore; il mazzo sotto mostra lo spessore | nome gigante inclinato che passa dietro la carta | stacco sul bianco |
| 4 | `servizi` | pinned 190% | dieci carte partono dal mazzo e si sparpagliano su due strati, dietro e davanti al titolo; ombre più lunghe per lo strato davanti | "COSA" pieno, "FACCIO" contorno | stacco sul rosso |
| 5 | `metodo` | pinned 270% | cinque carte coperte si ricompongono in fila e si girano una a una (su mobile la fila scorre e segue la carta che si gira) | numeri grandi sul fronte | stacco sul nero |
| 6 | `contatti` | pinned 110% | l'ultima carta sale, si gira e sta tra il titolo pieno (dietro) e la sua copia a contorno (davanti); al tocco si rigira | "SCRIVIMI" | fine |

## Checklist (adattata alle deroghe Vol. 03)

- [x] Nessun video, nessuna scena WebGL (`data-no-webgl`), 3D simulato con piani CSS
- [x] Parallasse su almeno tre piani in ogni scena, un elemento che rompe la cornice
- [x] Sezioni pinned in scrub (hero, progetti, servizi, metodo, contatti)
- [x] Reveal tipografici (titolo hero, parole del manifesto, schede)
- [x] Microinterazioni: cursore, frecce magnetiche, inclinazione delle carte, trascinamento con inerzia; variante touch (dito, tocco, deriva a riposo)
- [x] Solo `transform` e `opacity` animati, più il `clip-path` del titolo richiesto dalla meccanica; nessun `backdrop-filter`, nessun gradiente
- [x] `prefers-reduced-motion`: niente onda autonoma, niente ingresso, niente inerzia; i pin restano e la pagina è completa
- [x] Accessibilità: `lang="it"`, alt, focus visibile, target da 44 px, carte come `button`, viewer con `Esc` e ritorno del focus
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS)
- [x] Screenshot desktop e mobile guardati (`scripts/shots.mjs`), tre giri

## Stato e note

- Stato: wip (in attesa di revisione del coordinatore). Non pubblicato.
- Nota tecnica: `_shared/engine/base.css` in `prefers-reduced-motion` porta le transizioni a .01 ms; con `transition-property: all`
  i pin-spacer di ScrollTrigger venivano misurati a metà transizione e i pin si sovrapponevano. In `style.css` le transizioni vengono spente del tutto.
- Autovalutazione: la ruota, il sollevamento e il flip a tutto schermo funzionano con scroll, mouse e dito; il titolo è la parte più vicina
  al riferimento. Punti deboli: la scheda a tutto schermo si apre con un pannello pieno che scala (gli angoli arrotondati saltano a vivo),
  nel "tavolo" su desktop alcune carte coprono parte del titolo, la fluidità è stata misurata solo in Chromium headless (48 fps desktop
  con rendering software, 60 su mobile emulato), non su dispositivi reali.
