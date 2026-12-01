# KINETIC — Training club (landing tipografica)

> Versione 3 (01/12/2026). La v1 era un mondo 3D, la v2 aveva un kettlebell WebGL: il committente le ha giudicate "3D finto".
> Ora **non c'e' 3D vero**: solo testo e animazioni fluide che sembrano muoversi nello spazio, ma restano piatte (DOM + GSAP).
> Prompt originale di KINETIC: `docs/COLLECTION-VOL2.md` (sezione 4).

## Concept
- Brand di fantasia: palestra di forza e condizionamento, nessun dato reale (il modulo e' dimostrativo e non invia nulla).
- Palette: grafite, arancio segnaletico, verde acido come accento. Big Shoulders Display 900 corsivo + Chivo Mono.

## Sequenza
1. **Hero**: KINETIC gigante con 5 copie in contorno sempre piu' grandi (effetto tunnel). Ingresso lettera per lettera,
   parallasse col puntatore a strati sfasati (deriva automatica su touch), con lo scroll la scritta ti viene addosso.
2. **Strisce** arancio in marquee, in direzioni opposte: accelerano e si inclinano con la velocita' dello scroll.
3. **Tunnel** (pin, 420%): FORZA, RESISTENZA, MOBILITA', TECNICA attraversano lo schermo da lontano a addosso, con didascalia e barra di avanzamento.
4. **Il club**: manifesto le cui parole si accendono con lo scroll.
5. **Le zone**: scorrimento orizzontale a pannelli, numeri giganti e testi in parallasse tra loro (su mobile: colonna).
6. **Il metodo**: tre schede che si impilano (sticky) e si allontanano.
7. **Entra**: "PROVA." enorme che arriva da lontano, modulo dimostrativo.

## Tecnica
- Nessun WebGL (`<body data-no-webgl>`), nessun Three.js: solo GSAP, ScrollTrigger e Lenis dal motore condiviso.
- Reduced-motion: tutto statico e leggibile (parole in colonna, niente pin, niente scrub).

## Stato
- URL: https://kinetic-3d-concept.netlify.app
- Verificato con `scripts/test-sites.mjs --only=kinetic` e screenshot desktop/mobile.
