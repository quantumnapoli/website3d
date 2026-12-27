# TESTADURA, caschi integrali da strada

Marchio di fantasia. Rifatto da zero nella collezione Vol. 09 (`docs/COLLECTION-VOL9.md`, scheda 4). È il sito pilota della collezione.

## Prompt del committente (testuale, 27/12/2026)

> controlla gli ultimi 20 siti su netlify, cerca di capire se a parte assoumanoidi e humaniide, tutti gli altri se li puoi migliorare drasticamente, sono dei siti basic che mi metto vergogna di fare vedere... dai per favore rifall8 meglio tutto e 20

## Concept

Campagna di moda sportiva: una testa al centro, fondi pieni che cambiano di netto, due parole enormi dietro il casco.
**Il gesto**: passi il mouse o il dito sulla visiera e il casco si toglie, liquido, dove passi. Sotto c'è una persona vera.

| Sezione | Cosa succede |
|---|---|
| Cima | volto e casco allineati al pixel; il casco si infila dall'alto, poi si toglie col dito. «Caschi integrali» passa dietro la testa |
| Il casco | giro di 360° da trascinare (120 fotogrammi), il testo cambia con il lato che guardi |
| Città | la strada di notte scorre nella visiera con lo scroll |
| Visiera | tre visiere sulla stessa testa: a specchio, trasparente, alzata |
| Dentro | una linea taglia il casco a metà, poi i quattro strati si presentano uno alla volta |
| Colori | nero, arancio, blu, rosa: una riga netta sale con lo scroll e cambia fondo, casco, persona e testo |
| Taglia | il metro da sarto si trascina, la lettera della taglia riempie lo schermo |
| Cura, Provalo | domande vere, poi avviso con colore e taglia già scelti |

## Come è fatto

- Motore: `shared/engine/film/` (sequenze di fotogrammi, quadri WebGL2, scia liquida). Niente Three.js.
- Media: Muse Image 2.0 e Muse Video 2.0, elenco e job in `media/MEDIA.md`. Crediti: 20,5.
- Carattere: Hubot Sans (SIL OFL), una versione stretta nera per le parole enormi e una normale per il resto.
- Senza WebGL restano foto e testi. Con movimento ridotto niente gesti automatici; da tastiera c'è il pulsante «Togli il casco».

## Checklist

- [x] Regola dei tre secondi: prodotto grande e frase concreta nella prima schermata
- [x] Desktop, tablet, telefono; mouse, tocco e tastiera
- [x] Movimento ridotto e pagina senza WebGL
- [x] Video in piano sequenza (`scripts/check-video.sh`)
- [x] Nessun dato inventato spacciato per vero; `noindex`; modulo di prova
- [ ] Prova su telefoni veri e Safari
