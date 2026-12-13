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
| 1 | Intro dall'occhio | push-in nell'occhio sinistro → vicolo di Napoli notturno con poster a inchiostro e lui che li attacca → le linee dei poster formano un occhio → uscita sul ritratto intero | 15 s, 854×480, 24 fps, senza audio | 15 | piano sequenza OK (nessun taglio, nessuna dissolvenza) | `media/intro-occhio.mp4` (all-intra per lo scrub) |

Job Higgsfield: `ce87c40e-26ad-4da7-ae4f-e1d06bb34222`.

## Integrazione prevista nella hero

1. Scroll 0 → 10%: le scritte della hero svaniscono (opacity + blur, stagger), la foto resta.
2. 10 → 20%: zoom sulla foto centrato sull'occhio sinistro (≈ x 45%, y 41% dell'immagine), poi il video prende il posto della foto (stesso primo fotogramma, nessuno stacco).
3. 20 → 85%: scrub del video sullo scroll (sezione pinned).
4. 85 → 100%: ultimo fotogramma = foto intera; lo zoom indietro parte dall'occhio destro (≈ x 57%, y 41%) e il sito continua.
