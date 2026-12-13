# Trallallà — Dentro l'occhio

> Valgono anche `docs/PROMPT-BASE.md` e `docs/BRIEF.md`. Il sito esiste già su Netlify
> (`trallalla-napoli`, https://trallalla-napoli.netlify.app/, deploy da CLI): qui c'è per ora solo il video
> dell'intro, in attesa del codice sorgente del sito.

## Prompt del progetto

https://trallalla-napoli.netlify.app/

Allora, dobbiamo aggiungere la possibilità che, se si scrolla, il sito reagisca allo Allo scroll dalla Hero page devono scomparire tutte le scritte e deve entrare nell'occhio per creare un video della creazione del suo mondo artistico. Riusciamo a farlo direttamente da quest'area, quindi dobbiamo prendere la schermata della Hero della foto: facciamo un video con After Effects, con un'animazione a bassa risoluzione (480p, 10 secondi) in cui si entra nel mondo di Trallallà. Carichiamo le foto, facciamo un mondo incredibile dove vediamo i poster in mezzo alla strada e lui che li attacca. Dimmi tutto quello che ti serve. Poi riesce dall'altro occhio e continua.

per il video dobbiamo spendere max 15 crediti

Precisazioni del committente: modello video **Happy Wan** (15 crediti per 15 s a 480p); va usata l'intera foto
della hero perché l'animazione deve partire dall'occhio; si entra nell'occhio sinistro e si esce dal destro.

## Video

- **Generatore**: Higgsfield, modello **Happy Wan** (`happy_wan`) su richiesta del committente (deroga a MAGI-2).
- Primo e ultimo fotogramma: `media/hero.webp` (la foto intera della hero, 1920×1080).

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| 1 | ~~Intro dall'occhio, v1~~ | vicolo con poster e lui che li attacca | 15 s | 15 | OK | scartata dal committente ("le opere non sono le sue", troppo lenta) |
| 2 | Intro drone | accelerazione nell'occhio sinistro → drone FPV velocissimo in una Napoli notturna futuristica, murales con le sole opere del volto, piazza del Gesù Nuovo con la Guglia, facciata a punte di diamante | 7 s generati, **usati 0–5,9 s**, 854×480, senza audio | 7 | piano sequenza OK dopo il taglio (a 5,95 s il modello metteva un taglio netto vicolo → occhio) | `media/intro-drone.mp4` (all-intra) |

Job Higgsfield: v1 `ce87c40e-26ad-4da7-ae4f-e1d06bb34222`, v2 `309cc4f4-cd22-4fd9-bd05-f53bab7e99ca`. Crediti totali: 22.
Il rientro nell'occhio destro si fa nel codice (la foto della hero è in alta risoluzione), non nel video.

## Integrazione prevista nella hero

1. Scroll 0 → 10%: le scritte della hero svaniscono (opacity + blur, stagger), la foto resta.
2. 10 → 20%: zoom sulla foto centrato sull'occhio sinistro (≈ x 45%, y 41% dell'immagine), poi il video prende il posto della foto (stesso primo fotogramma, nessuno stacco).
3. 20 → 80%: scrub del video sullo scroll (sezione pinned).
4. 80 → 100%: l'ultimo fotogramma del vicolo si stringe in una maschera circolare che diventa la pupilla dell'occhio destro della foto (≈ x 57%, y 41%); zoom indietro fino alla foto intera e il sito continua.
