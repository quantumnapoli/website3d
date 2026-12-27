# PALA — pizzeria napoletana, un giro di pala alla volta

> Sito della **Flat Depth Collection Vol. 03** (`docs/COLLECTION-VOL3.md`): brand di fantasia, niente video,
> 3D vero solo dove serve (lettere e pala). Valgono anche `docs/PROMPT-BASE.md` e `docs/BRIEF.md`.

## Prompt del progetto

Prompt del committente, testuale:

```
https://pub-1e5b4001b36b47e28e6a2fb775966a79.r2.dev/previews/hi-fire.mp4 rifacciamo
bastano le prime 3 sezioni, , poi capiamo se fare il sito intero
poi anche la gelateria
```

Indicazioni operative, in sintesi:
- alternativa **originale** al riferimento: niente nome, testi o grafica del sito di riferimento;
- solo le prime tre sezioni: loader, apertura, carosello delle pizze; il resto si decide dopo;
- nessun prezzo inventato e nessun finto ordine.

## Dati del progetto

- **Brand**: PALA (di fantasia: nomi, frasi e descrizioni delle pizze sono scritti per il concept).
- **Settore**: `food` (pizzeria).
- **Sito ufficiale**: nessuno (concept).
- **Materiali**: video di riferimento; foto delle 6 pizze e 13 ingredienti generati con Higgsfield e scontornati.
- **Informazioni verificate**: nessuna serve; le ricette sono quelle classiche napoletane.

## Concept

La pizza gira su una pala di legno alla bocca del forno. Sei "infornate" numerate: a ogni pizza il fondo cambia
colore con un cerchio che si allarga dal centro della pizza, la vecchia esce girando, la nuova entra dall'altro lato,
e il nome cresce in lettere 3D estruse che **lievitano** come l'impasto (scala verticale elastica, prima schiacciate).
Gli ingredienti ritagliati galleggiano su piani a profondità diverse; dal basso salgono le braci.

| Sezione | Cosa succede |
|---|---|
| Loader | Arco del forno disegnato dal progresso reale del caricamento, poi il sipario sale. |
| Il forno | "PALA" in 3D, mezza pizza che gira in basso sulla pala, braci e ingredienti. |
| Le infornate | Scroll in 6 tappe (o miniature, frecce): colore, pizza, nome 3D, scheda e ingredienti. |

## Tecnica

- Una sola tela Three.js trasparente; lettere da `fonts/glifi.json` (contorni di Bricolage Grotesque, wght 800,
  wdth 75) estruse con `ExtrudeGeometry`; pala procedurale con venatura disegnata su canvas.
- Pizze e ingredienti sono `webp` con alfa su piani; braci come `Points` additivi.
- Motore `_shared/engine/flat/` (Lenis, ScrollTrigger). Fallback senza WebGL (`?nowebgl`) e reduced motion.

## Checklist

- [x] Desktop e mobile verificati con screenshot.
- [x] Nessun prezzo, indirizzo o premio inventato.
- [x] Reduced motion e fallback senza WebGL.
