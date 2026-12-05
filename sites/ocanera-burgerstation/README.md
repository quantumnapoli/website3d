# L'Oca Nera Burger Station — Due protagonisti

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

> Di oca nera via cileaPrendendo come riferimento Oca Nera, duplica il sito e dedicalo solo a Burger Station.

> Vedi il sito, perché ci sono tantissimi bug. Scaricati solo le foto, poi metti la possibilità solo su 2 di avere un'interazione wow sul sito. Quindi magari poi metteremo un video, non ora. Però metti delle interazioni GSAP WebGL incredibili. Oltre a magari riprendere l'animazione di Locanera che sta sul primo sito Che abbiamo fatto

Risposte del committente alle domande di chiarimento:

> No, dicevo: ci sono tanti hamburger. Mi sembra che sono 15. Mettili nella lista. Però poi l'animazione, quando arrivi, la fai solo per il primo. La fai fighissima, in modo che gli altri poi dicono: "Ma vendiamo gli altri."

- I due elementi wow: **desmond e oca nera**.
- Foto: dominio ufficiale "sbloccato".
- Stack: **sito statico in `website3d/sites`**, sostituisce la copia Next.js `projects/locanera-burgerstation`.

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

- **Idea portante**: "Due protagonisti". Tredici burger in lista, ma due soli hanno una scena tutta loro: Oca Nera (il primo, che porta il nome del locale) e Desmond.
- **Prodotto eroe**: Oca Nera, con arrivo cinematico (gate nero con logo, iris, caduta, impatto con shockwave e piume nere) e poi esplosione strato per strato allo scroll (frame di Locanera, 2D canvas scrubbato) con le etichette degli ingredienti ufficiali.
- **Secondo protagonista**: Desmond in WebGL: shader che affetta il burger in bande (una per strato ufficiale), ripple liquido e split RGB attorno al puntatore, rim light gialla, lama di luce sulle facce tagliate, ricomposizione con flash. Su touch: ripple col dito o automatico.
- **Processo raccontato dallo scroll**: arrivo → esplosione Oca Nera → storia (parola per parola, foto in parallasse) → Desmond affettato e ricomposto → menu completo filtrabile → ordina/orari → finale.
- **Particelle**: piume nere (ShaderMaterial con burst, caduta, vortice e repulsione dal puntatore), semi di sesamo attorno a Desmond.
- **Morphing / trasformazione**: burger che si scompone e ricompone (Oca Nera a frame, Desmond in shader).
- **Palette e font**: giallo `#fbbc21`, nero `#0b0b0b`, crema `#fff6e2`; Anton + Archivo.
- **Call to action**: sì. "Ordina" (Glovo) nella nav, Glovo / Uber Eats / telefono nella sezione ordina, Glovo + sito ufficiale nel finale.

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
| 4 | Desmond | 480vh, pinned | shader a bande, ripple, sesamo, glow | titolo, etichette strati | slam + flash |
| 5 | Menu | libero | — | griglia con reveal a batch | filtri |
| 6 | Ordina | libero | marquee parete | orari con oggi evidenziato | — |
| 7 | Finale | libero | — | "Ci vediamo in via Cilea." | — |

## Checklist (da `docs/PROMPT-BASE.md`)

- [ ] Video di background fotorealistico (rimandato dal committente)
- [x] Scena Three.js narrativa (piume, Desmond in shader, glow)
- [x] Parallax multilivello (storia, 3 piani)
- [x] Morphing (scomposizione/ricomposizione dei burger)
- [x] Transizioni non banali (iris, wipe circolare, slam con flash)
- [x] Reveal tipografici
- [x] Sezioni pinned (intro, storia, Desmond)
- [x] Illuminazione dinamica (rim light e lama di luce nello shader)
- [x] Effetti particellari (piume, sesamo)
- [x] Microinterazioni (pulsanti magnetici, repulsione piume, ripple col puntatore e variante touch)
- [x] Fallback senza WebGL e `prefers-reduced-motion`
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [x] Screenshot desktop (1440×900) e mobile (iPhone 13) controllati

## Stato e note

- Stato: pubblicato.
- URL: https://ocanera-burgerstation-3d-concept.netlify.app
- Autovalutazione: arrivo e Desmond sono i punti forti; le piume sono stilizzate (lette bene in movimento, meno da ferme); manca il video, previsto in una fase successiva.
