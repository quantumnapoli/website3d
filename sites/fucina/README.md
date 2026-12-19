# FUCINA — Sei forme, sei mestieri

Sito 7 della **Flat Depth Collection Vol. 03** (`docs/COLLECTION-VOL3.md`). Valgono le deroghe della collezione:
nessun video, 3D simulato con piani CSS, brand di fantasia, nessun link esterno.

## Prompt del progetto

Prompt del committente (testuale, 19/12/2026), da `docs/COLLECTION-VOL3.md`:

> Per ognuno di questi devi ripropormi un'alternativa con lo stesso stile, ma con effetti che simulino il 3D. Se serve, crea delle immagini che poi puoi girare. Non so se generare video, ma non credo.
>
> Deve essere tutto molto flat, con effetti che sembrano uscire dallo schermo. Questi sono i riferimenti. Creami una decina di nuovi siti.

Riferimento assegnato (pin, solo studio, non in repo): bento neo-brutalista in una cornice nera arrotondata, con un mucchio
di forme 3D gonfie e lucide che escono dal riquadro e liquidi arancio e viola attorno.

## Dati del progetto

- **Brand**: FUCINA (di fantasia)
- **Settore** (`sector` in `sites.json`): `creative-platform` — piattaforma online per creativi
- **Sito ufficiale**: nessuno
- **Pubblico / obiettivo**: dimostrare una meccanica pseudo-3D su un layout piatto
- **Materiali forniti**: solo l'immagine di riferimento
- **Informazioni verificate**: nessuna. Nomi degli studi, prezzi e testi sono inventati e dichiarati tali nella `concept-note`.
  Nessun numero di utenti: i due contatori contano azioni di chi guarda (forme spostate, celle girate, attrezzi accesi).

## Concept

- **Idea portante**: sei forme gonfie stanno per sei mestieri (stella = illustrazione, fiore = identità, sfera = fotografia,
  disco = suono, cubo = modelli 3D, anello = motion). Il sito è un banco di lavoro a bento; le forme non stanno mai dentro le celle.
- **Oggetti protagonisti**: sei ritagli generati su trasparente, ognuno con la sua sagoma nera piena usata come ombra.
- **Meccanica pseudo-3D**: le forme stanno su un piano davanti alla cornice; ognuna ha una profondità che decide parallasse,
  scala al passaggio del puntatore e distanza dell'ombra. Con lo scroll la cornice si inclina all'indietro (`rotateX` in
  prospettiva), le forme si allargano, salgono e crescono, poi il bento si riassetta con FLIP (traslazione della cella, scala dello
  sfondo con raggio corretto, contenuti A/B in dissolvenza). Su touch le forme si trascinano (gesto orizzontale, lo scroll
  verticale resta libero), rimbalzano al loro posto e fluttuano da sole.
- **Palette e font**: lilla `#cdbdf2`, pesca `#ffcf9e`, arancio `#ff5a1f`, viola `#7a4dff`, nero `#0d0d0d`, carta `#fffdf8`.
  Unbounded (titoli) e Instrument Sans (testo).
- **Call to action**: nessuna esterna. Il finale ha un pulsante che riporta in cima.

## Video

Nessuno (deroga Vol. 03).

## Immagini generate (Higgsfield, `gpt_image_2_6_flare`, quality high, 1k, 1:1, sfondo trasparente)

Sei immagini in un solo invio, nessuna rigenerata. Crediti: non riportati dallo strumento; stima della collezione circa 2,5 per
immagine, quindi circa 15. Ogni prompt chiude con "no text, no letters, no logo, no brand marks, no watermark".

| file | prompt (sintesi) | peso |
|---|---|---|
| `media/stella.webp` | puffy inflated five-point star, glossy warm yellow vinyl, three-quarter front view | 58 KB |
| `media/fiore.webp` | chunky six-petal flower of bulbous lobes, velvety flocked cobalt blue | 131 KB |
| `media/sfera.webp` | polished chrome sphere reflecting lilac and orange panels | 67 KB |
| `media/disco.webp` | thick round disc with ribbed knurled edge, matte turquoise rubber | 58 KB |
| `media/cubo.webp` | solid glass cube with rounded edges, pale violet tint | 122 KB |
| `media/anello.webp` | fat inflated torus like a pool float, glossy orange vinyl | 73 KB |

`media/*-ombra.webp` (3-5 KB) sono le sagome nere ricavate dall'alfa con PIL. `media/thumb.jpg` è un ritaglio dello screenshot
desktop dell'hero. Codice a barre, bollino con testo sul bordo, frecce, campioni colore e liquidi sono SVG/CSS.

## Storyboard

| # | Scena (`id`) | Scroll | Profondità | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | `hero` | pinned 260%: cornice inclinata, forme fuori, FLIP verso la seconda disposizione | forme su 6 profondità, liquidi dietro e gocce davanti | «Accesa» a lettere, poi «Sei forme. Sei mestieri.» | le celle cambiano posto e misura |
| 2 | `categorie` | pinned 230%: sei tessere colorate diventano un elenco; la riga attiva si allarga oltre la cornice | le forme passano dal centro della tessera al bordo destro, fuori dal riquadro | titolo a lettere | FLIP griglia → righe |
| 3 | `strumenti` | scrub: la sfera rotola sui sei tondi e li accende | sfera con ombra, salta su ogni tondo, esce dalla cornice ai due lati | barra di ricerca che scrive | su mobile il nastro scorre sotto la sfera |
| 4 | `passi` | pinned 220%: tre celle arrivano da davanti allo schermo e si impilano in profondità | carte con ombra piena, forme agganciate all'angolo | numeri grandi | le carte sotto arretrano e ruotano |
| 5 | `creativi` | ingresso a cascata | celle che si girano (rotateY), forma che salta sull'angolo, inclinazione al passaggio | nomi di fantasia sul retro | contatore «celle girate» |
| 6 | `fine` | pinned 190%: due saracinesche chiudono il bento, la cornice si rimpicciolisce, le forme si ammucchiano davanti | forme da fuori schermo | logo bianco nella cornice chiusa | pulsante «Riaccendi il banco» |

## Checklist (adattata alle deroghe Vol. 03)

- [x] Flat: colori pieni, nessun gradiente decorativo, ombre piene solo sotto gli oggetti staccati dal foglio
- [x] In ogni scena un elemento rompe la cornice
- [x] Almeno tre piani a velocità diverse (liquidi dietro, bento, forme, gocce davanti)
- [x] Sezioni pinned in scrub (hero, categorie, passi, fine)
- [x] FLIP con sole transform (più `border-radius` corretto a ogni passo sullo sfondo delle celle, vedi note)
- [x] Reveal tipografici, microinterazioni (cursore, inclinazione delle celle, pulsanti, «Scuoti»)
- [x] Variante touch: trascinamento, tocco, movimento autonomo a riposo
- [x] `prefers-reduced-motion`: nessun pin, ogni scena in uno stato compiuto
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)
- [x] `noindex`, `concept-note`, nessun link esterno, nessun form

## Stato e note

- Stato: wip (non pubblicato)
- URL: nessuno
- Autovalutazione: l'hero e la scena delle categorie sono le più riuscite; la meccanica (forme davanti, ombra sul layout,
  cornice che si inclina, FLIP) è leggibile su desktop e mobile. Limiti:
  - durante il FLIP lo sfondo delle celle scala e il raggio viene ricalcolato a ogni passo (`border-radius`, una proprietà di
    paint su 6-9 elementi): non è solo transform/opacity in senso stretto;
  - le forme sono una vista sola per oggetto: ruotano sul piano, non cambiano faccia;
  - su touch il trascinamento parte solo con un gesto orizzontale (`touch-action: pan-y`), altrimenti la pagina scorre;
  - a metà del FLIP dell'hero le celle sono vuote per un tratto (i contenuti A e B si danno il cambio);
  - fluidità misurata solo in Chromium headless, non su dispositivi reali.
