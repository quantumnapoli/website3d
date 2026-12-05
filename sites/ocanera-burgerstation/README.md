# L'Oca Nera Burger Station — Strato per strato

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

> Di oca nera via cileaPrendendo come riferimento Oca Nera, duplica il sito e dedicalo solo a Burger Station.

> Vedi il sito, perché ci sono tantissimi bug. Scaricati solo le foto, poi metti la possibilità solo su 2 di avere un'interazione wow sul sito. Quindi magari poi metteremo un video, non ora. Però metti delle interazioni GSAP WebGL incredibili. Oltre a magari riprendere l'animazione di Locanera che sta sul primo sito Che abbiamo fatto

Risposte del committente alle domande di chiarimento:

> No, dicevo: ci sono tanti hamburger. Mi sembra che sono 15. Mettili nella lista. Però poi l'animazione, quando arrivi, la fai solo per il primo. La fai fighissima, in modo che gli altri poi dicono: "Ma vendiamo gli altri."

- I due elementi wow: **desmond e oca nera**.
- Foto: dominio ufficiale "sbloccato".
- Stack: **sito statico in `website3d/sites`**, sostituisce la copia Next.js `projects/locanera-burgerstation`.

Revisione del committente dopo il primo deploy (testuale):

> L'ho sbagliato perché non si apre tutto.Poi le scritte vengono confuse con le cose sotto, con le piume d'ombra.Non va assolutamente bene tagliare il blocco così. Prima di fare questo blocco metti i nostri blocchi. Poi in qualche modo primi i blocchi, magari con delle piccole icone. Metti la possibilità di cliccare sul primo e ripeti quello che c'è nella parte iniziale.
>
> Poi questo non lo fai, quindi rifai lo stesso blocco due volte; però, visto che abbiamo già il video scomposto, utilizzi quello. Gli altri li fai cliccare e dici: è da generare. Esempio demo.
>
> Nella foto 4 questa roba qui fa un po' cagare, falla fighissima: fai in modo che se vai su una scheda, scompare tutto. Il pallino diventa più grande che sfonda praticamente la card, e il nome pure diventa un po' più grande. E lascio ovviamente la CTA che ti riapre il pannello. Solo in realtà anche per gli altri, ma fai uscire il pannello e dici "versione demo". Metti in basso a sinistra un timer in cui dici: "Questa DEMO sarà online solo fino al 12 dicembre".

Come è stata letta: niente Desmond affettato; al suo posto le icone dei tredici burger. L'Oca Nera riapre in un pannello
l'esplosione dell'intro (stessi fotogrammi), gli altri aprono il pannello "Versione demo · animazione da generare".

## Dati del progetto

- **Brand**: L'Oca Nera Burger Station (sede di via Francesco Cilea, Vomero, Napoli). Solo questa sede: il pub di via Bernini non compare.
- **Settore** (`sector` in `sites.json`): `food`
- **Sito ufficiale**: https://ocaneraburgerstation.com (dati letti dalle API REST di WordPress: `/wp-json/wp/v2/panino`, `/media`, `/pages/12`, `/categories`)
- **Pubblico / obiettivo**: chi ordina a domicilio o passa al banco al Vomero; far scoprire il menu partendo dai due burger di punta.
- **Materiali**: solo foto ufficiali (burger scontornati, foto della crew, parete del locale, loghi) in `media/`; originali in `raw/ocanera-burgerstation/official/` (gitignored). Frame dell'esplosione (145 webp) ripresi dal sito Locanera.
- **Informazioni verificate**:
  - menu: **13 burger** pubblicati sul sito ufficiale, con nomi, ingredienti e prezzi ufficiali (il committente ricordava ~15; esistono foto di "Apollo" ma non è nel menu, quindi non è stato inserito);
  - storia e tappe (proposta di Franco Morra, apertura aprile 2018, 2020/2021) dalla pagina "Chi siamo";
  - indirizzo, telefono 081 1827 1898, orari della sede di via Cilea, link Glovo / Uber Eats / Instagram dal sito ufficiale.

## Concept

- **Idea portante**: "Strato per strato". Tredici burger, uno solo già animato: l'Oca Nera, che porta il nome del locale. Gli altri sono pronti per la loro animazione (versione demo).
- **Prodotto eroe**: Oca Nera, con arrivo cinematico (gate nero con logo, iris, caduta, impatto con shockwave e piume nere in WebGL) e poi esplosione strato per strato allo scroll (frame di Locanera su canvas 2D) con le etichette a pillola degli ingredienti ufficiali; mentre le etichette sono in scena piume e titolo si ritirano.
- **Uscita dall'intro**: superata la soglia il cerchio nero si apre tutto da solo (a tempo, non legato allo scroll).
- **Lineup**: le tredici icone dei burger. Ognuna apre un pannello a cerchio dal punto cliccato. Oca Nera: rigioca l'esplosione, trascinabile per richiuderla e riaprirla. Altri: foto con "Versione demo · animazione da generare".
- **Menu**: al passaggio del mouse il giallo si allaga dal punto d'ingresso e sfora la card, il burger esce, il nome cresce, il resto sparisce; resta la CTA "Guardalo aprirsi" che apre il pannello. Il cursore diventa un disco "Apri". Su touch la card si tocca e apre il pannello.
- **Timer**: in basso a sinistra, "Questa DEMO sarà online solo fino al 12 dicembre", con conto alla rovescia fino al 12/12/2026 23:59 (ora di Roma).
- **Particelle**: piume nere (ShaderMaterial con burst, caduta, vortice e repulsione dal puntatore).
- **Palette e font**: giallo `#fbbc21`, nero `#0b0b0b`, crema `#fff6e2`; Anton + Archivo.
- **Call to action**: sì. "Ordina" (Glovo) nella nav e nei pannelli, Glovo / Uber Eats / telefono nella sezione ordina, Glovo + sito ufficiale nel finale.

## Video

- Non ora, per scelta del committente. In seguito: Higgsfield **MAGI-2**, piano sequenza, generato dal subagente `regista-video` e verificato con `scripts/check-video.sh`.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| — | da definire | — | — | — | — | — |

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Arrivo | 0 (automatico) | burger che cade, impatto, piume, shockwave | OCA / NERA a lettere | gate → iris |
| 2 | Oca Nera esplosa | intro 560vh, pinned | 145 frame scrubbati, tilt, etichette | titolo e ingredienti | wipe circolare |
| 3 | Storia | pin +160% | parallasse foto su 3 piani | parole evidenziate | passaggio al nero |
| 4 | Lineup | libero | icone che entrano a molla, pannello a cerchio | "Scegline uno." a lettere | apertura a cerchio dal clic |
| 5 | Menu | libero | allagamento giallo, burger che esce | nome che cresce | pannello |
| 6 | Ordina | libero | marquee parete | orari con oggi evidenziato | — |
| 7 | Finale | libero | — | "Ci vediamo in via Cilea." | — |

## Checklist (da `docs/PROMPT-BASE.md`)

- [ ] Video di background fotorealistico (rimandato dal committente)
- [x] Scena Three.js narrativa (piume e onda d'urto all'arrivo)
- [x] Parallax multilivello (storia, 3 piani)
- [x] Morphing (scomposizione/ricomposizione dell'Oca Nera, anche trascinabile nel pannello)
- [x] Transizioni non banali (iris, wipe circolare, pannelli a cerchio dal clic)
- [x] Reveal tipografici
- [x] Sezioni pinned (intro, storia)
- [ ] Illuminazione dinamica (tolta con la scena Desmond)
- [x] Effetti particellari (piume)
- [x] Microinterazioni (pulsanti magnetici, repulsione piume, card che si allagano, cursore "Apri", trascinamento nel pannello)
- [x] Fallback senza WebGL e `prefers-reduced-motion`
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [x] Screenshot desktop (1440×900) e mobile (iPhone 13) controllati

## Stato e note

- Stato: pubblicato.
- URL: https://ocanera-burgerstation-3d-concept.netlify.app
- Autovalutazione: arrivo, esplosione e pannelli sono i punti forti; le animazioni degli altri dodici burger sono da generare (versione demo); manca il video, previsto in una fase successiva. Demo online fino al 12 dicembre.
