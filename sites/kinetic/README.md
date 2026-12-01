# KINETIC — Training club (landing di prodotto)

> Versione 2 (01/12/2026). La prima versione era un mondo 3D esplorabile a scroll: il committente l'ha giudicata "troppo 3D finto".
> Ora è una **landing di prodotto**: presentazione della palestra con testi forti e un solo effetto 3D, credibile, che "spacca".
> Prompt originale di KINETIC: `docs/COLLECTION-VOL2.md` (sezione 4).

## Concept

- **Brand di fantasia**: palestra di forza e condizionamento. Nessun dato commerciale reale (la pagina dice che il modulo è dimostrativo e non invia nulla).
- **Immagine forte**: la scritta KINETIC gigante in corsivo condensato. Tre livelli di profondità:
  1. dietro, la scritta arancio estrusa con 34 strati di ombra che si orientano col puntatore (pseudo-3D CSS);
  2. in mezzo, un **kettlebell 3D in tempo reale** (WebGL, luce da studio con softbox arancio, vernice con clearcoat, manico in acciaio satinato,
     etichetta "KINETIC · 24 KG" sul corpo);
  3. davanti, il contorno della scritta che passa sopra l'attrezzo.
  Con lo scroll le due scritte scorrono a velocità diverse e il kettlebell gira, si sposta di lato e svanisce; click sulla hero = giro completo.
- **Pagina**: nav, hero con claim e CTA, striscia in marquee, "Il club", "Le zone" (Strength, Cable, Engine, Functional), "Il metodo" in 3 passi, modulo di prova.
- **Stile**: nero grafite, arancione segnaletico, verde acido solo come accento; Big Shoulders Display 900 corsivo + Chivo Mono.

## Tecnica

- `main.js` usa solo il motore base (`core.js`) e due moduli di `shared/engine/immersive` (ambiente HDR procedurale, texture procedurali).
- Kettlebell: LatheGeometry (base piatta, collo), manico in TubeGeometry su spline, giunzioni, anello in gomma. Nessun modello esterno, nessuna foto.
- Mobile: kettlebell in basso sotto il titolo, scritta ridotta, DPR limitato, 14 strati di estrusione, niente lede.
- Reduced-motion: niente estrusione animata e niente scorrimenti paralleli; fallback senza WebGL: resta la pagina testuale.

## Stato

- URL: https://kinetic-3d-concept.netlify.app
- Verificato con `scripts/test-sites.mjs --only=kinetic` e screenshot desktop/mobile.
