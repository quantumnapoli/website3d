# KINETIC — Training club (landing tipografica)

> Versione 4 (01/12/2026). La v1 era un mondo 3D, la v2 aveva un kettlebell WebGL, la v3 un tunnel di parole su fondo nero.
> Il committente ha chiesto di rifarla sul modello di **two26.studio** (studio di branding: Webflow + GSAP SplitText/DrawSVG + Lenis),
> studiato nel suo codice: vocabolario di movimento unico e ripetuto, molto carattere, niente 3D.
> Prompt originale di KINETIC: `docs/COLLECTION-VOL2.md` (sezione 4).

## Concept
- Brand di fantasia: palestra di forza e condizionamento. Nessun dato reale: niente prezzi, indirizzi o premi;
  il modulo dichiara di essere dimostrativo e una FAQ lo ribadisce con ironia.
- Tono: ironico e diretto ("Forti sul serio. Simpatici pure.", "Ok, basta scrollare.").
- Palette: gesso `#f3efe7`, nero `#111`, arancio `#ff5a1f`, acido `#d4ff3a`. Font unico: Archivo variabile (larghezza 125%, peso 900 per i titoli).

## Vocabolario di movimento (ripreso da two26, riscritto da zero)
- **Righe** che salgono dalla maschera con `back.out` (tutti i titoli).
- **Copia arancio** dietro ogni titolo che segue il puntatore e torna con una molla (`elastic.out`); su touch oscilla da sola.
- **Pillole** ruotate con ombra piena che spuntano con rimbalzo.
- **Tratti disegnati** (`pathLength=1` + `stroke-dashoffset`, al posto di DrawSVG): segno K del loader, sottolineatura, stella, icone delle zone.
- **Lettere**: manifesto bloccato allo scroll in cui ogni lettera si accende, si ingrandisce, si inclina e si assesta; link del menu e del footer che saltano.
- **Bottoni magnetici** con riempimento circolare e freccia che ruota.

## Sequenza
1. Loader: il segno K si disegna, le lettere KINETIC rimbalzano, due pennellate (arancio e acido) puliscono lo schermo.
2. Hero: titolo a 4 righe, sottolineatura disegnata, pillole, badge circolare con testo che gira.
3. Nastro arancio curvo con testo che scorre lungo il tracciato (accelera con lo scroll).
4. Il club: manifesto bloccato, lettere animate, pillole a 30/62/88%.
5. Le zone: 4 card che si aprono da un piccolo rettangolo inclinato in prospettiva; icona disegnata (ridisegnata all'hover).
6. Il metodo: mazzo di 3 carte (click, tastiera, swipe verticale) con indicatore.
7. FAQ: una sempre aperta, apertura con rimbalzo.
8. Entra: modulo dimostrativo; footer con la scritta KINETIC che si allunga con lo scroll e si assesta con una molla.

## Tecnica
- Nessun WebGL (`<body data-no-webgl>`), nessun Three.js: solo GSAP, ScrollTrigger e Lenis dal motore condiviso; split delle lettere fatto in casa.
- Reduced-motion: niente loader, niente animazioni; mazzo e FAQ funzionano con cambi istantanei.

## Stato
- URL: https://kinetic-3d-concept.netlify.app
- Verificato con `scripts/test-sites.mjs --only=kinetic`, screenshot desktop/mobile e prova di mazzo e FAQ.
