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

Seconda revisione (testuale):

> Vabbè, l'hai fatto, ma hai duplicato con i blocchi. Sono carini tutti e due. fai un mix e lanciane uno, poi da mobile Il banner lo fai più grande a sinistra, così allarghi— diciamo, lo fai full screen tra banner e scritte. Mentre invece quello non pagante, cioè quello demo, devi metterlo meglio.

Come è stata letta: icone e card fuse in un'unica sezione menu (card scure con il disco giallo dell'icona, che al passaggio
del mouse si allarga e sfonda la card); nel pannello su mobile l'Oca Nera parte da sinistra e occupa quasi tutto lo schermo
sopra i testi; il pannello demo ha il timbro "Versione demo" sulla foto e la spiegazione nella colonna dei testi.

Terza revisione (testuale):

> Metti un po' di effetti GSAP fighi alle foto sotto. Altro effetto GSAP a tutta la parte di dove siamo, gli orari, sia GSAP comunque che si costruiscono animazioni e così via. E anche sul logo finale, magari un morph se ci passi sopra, anche una transizione, vedi tu.

Come è stata letta: galleria a mazzo che si distribuisce e scorre inclinandosi con la velocità; indirizzo a lettere che cadono,
telefono e orari che si compongono; logo finale che si condensa da liquido e al passaggio si trasforma nell'oca.

Quarta revisione (testuale):

> metti effetti GSAP anche alle foto della storia. Il logo qui viene tagliato. Quando si apre una scheda del pannello singolo, non si può fare lo scroll da mobile.

Come è stata letta: foto della storia che si sviluppano come istantanee, con parallasse e inclinazione; oca intera
(`media/brand/oca-cerchio.png`); pannello scorrevole su mobile.

Quinta revisione (testuale):

> Il nome è sbagliato, la C viene tagliata. Inoltre, devi mettere un loading figo, perché non funziona. Infine, ci devi mettere anche un po' di musica.

Come è stata letta: il nome "OCA NERA" dell'hero non è più ritagliato e sta nella fascia tra la barra e il blocco di testo
(non lo copre più sulle finestre basse); nuovo loader nero con anello giallo intorno all'oca, contatore reale (font e primi
fotogrammi) e scelta "Entra con la musica" / "Entra senza"; musica lo-fi generata dal browser con la Web Audio API
(`music.js`, nessun brano di terzi), attivabile e disattivabile dal pulsante "Musica" nella barra.

Sesta revisione (testuale):

> Metti anche un po' di effetti quando vai sui vari link. Sopra la luce accesa, quando vai sul nome che si ingrandisce, devi spostare anche il prezzo e devi ingrandire anche quello, perché altrimenti viene rotto.

Come è stata letta: nella card al passaggio del mouse nome e prezzo crescono insieme (il prezzo si inclina e non viene più
coperto); su link e pulsanti il testo rotola (la parola sale e arriva la copia da sotto), nella barra un punto giallo segue
la voce sotto il mouse, le frecce dei pulsanti scattano in diagonale, il telefono ridisegna la sua sottolineatura.

Settima revisione (testuale):

> metti gli effetti anche su mobile

Come è stata letta: su touch il testo che rotola, la freccia e la sottolineatura del telefono partono al tocco; i pulsanti
si schiacciano quando li premi; nel menu la card che passa al centro dello schermo si accende come al passaggio del mouse
(disco che sfonda la card, burger che sale, nome e prezzo che crescono).

Ottava revisione (testuale):

> metti gli effetti GSAP anche al pannello su mobile

Come è stata letta: all'apertura il nome entra lettera per lettera, gli ingredienti uno alla volta (da sfocati a nitidi),
la nota e i pulsanti rimbalzano, "Chiudi" entra ruotando; nella demo la foto galleggia, col dito si trascina e si inclina
in 3D tornando con un rimbalzo, il timbro "Versione demo" gira al tocco; scorrendo il pannello su mobile il burger resta
indietro, si rimpicciolisce e sfuma mentre i testi gli salgono sopra.

Nona revisione (testuale):

> metti effetti GSAP anche al timer della demo

Come è stata letta: dopo il loader la pillola del timer si allunga dal puntino rosso e il testo si compone mescolando le
lettere; le cifre del conto alla rovescia rotolano una per una quando cambiano; il puntino batte con un'onda che si
allarga; a ogni minuto il contatore fa un salto; al passaggio del mouse o al tocco la pillola oscilla (tic-tac) e il testo
si rimescola.

Decima revisione (testuale):

> No, quando apri la versione demo di un panino, la foto si deve vedere sbiadita , pixellata e Deve essere così e sopra c'è la scritta demo.

Come è stata letta: nei pannelli demo la foto non compare mai nitida; viene ridotta a blocchi nel browser (si "carica" da
5 a 30 blocchi in larghezza e resta a 30), è sbiadita (scala di grigi, poco contrasto, semitrasparente) e sopra ha un
grande timbro "DEMO" inclinato.

Undicesima revisione (testuale):

> Allora, le foto vanno sotto nello scroll; da mobile praticamente non riesci a vederle tutte. Fai in modo che si possano scrollare con il dito. Magari, se clicchi, si aprono pure.

Come è stata letta: su touch (e con movimento ridotto) la galleria non è più pilotata dallo scroll verticale ma si trascina col
dito, con scatto sulla foto più vicina, suggerimento "Scorri · tocca per ingrandire" e foto che si inclinano con la velocità;
su desktop resta lo scorrimento a scroll. Un tocco o un clic su una foto la apre a schermo intero (viewer con frecce, swipe
orizzontale, tasti freccia, Esc, tocco sullo sfondo per chiudere, contatore 1/7 e didascalia).

Dodicesima revisione (testuale):

> metti anche effetti GSAP al viewer delle foto

Come è stata letta: il viewer si apre dalla miniatura toccata (posizione, misura e inclinazione) e vi ritorna alla chiusura;
la foto segue il dito mentre si trascina (di lato cambia foto, verso il basso chiude con dissolvenza); il cambio foto fa
uscire quella attuale ruotando ed entrare la nuova sfocata e in bianco e nero che si "sviluppa"; la didascalia si ricompone
mescolando le lettere, il contatore rotola, il puntino attivo si allunga e la foto ha un lento zoom; con il mouse la cornice
si inclina in 3D con un riflesso che segue il puntatore.

Tredicesima revisione (testuale):

> fai in modo che quando scade il sito risulta "DEMO SCADUTA" E INVIATIAMO A contattare Gianluca al +39 328 396 8317

Come è stata letta: alla scadenza della demo (12 dicembre 2026, 23:59:59 ora di Roma) il sito si sostituisce con una schermata
a tutto schermo "DEMO SCADUTA", con il rimando a contattare Gianluca: pulsante "Chiama Gianluca" (`tel:+393283968317`),
"Copia il numero" e il numero ben visibile. Vale sia per chi apre il sito dopo la scadenza (niente loader, schermata subito) sia
per chi lo ha già aperto quando scade (il timer passa a "Demo scaduta" e compare la schermata). Lo scroll è bloccato, Esc non
la chiude e la musica si ferma. Il contenuto nascosto non è raggiungibile dall'utente, ma la scadenza è lato client: chi cambia
l'orologio del dispositivo la aggira.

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
- **Menu ("Scegline uno.")**: tredici card scure, ognuna con il burger su un disco giallo (l'Oca Nera con anello e tag "Si apre", gli altri "Demo"). Al passaggio del mouse il disco si allarga e sfonda la card, il burger esce, il nome cresce, il resto sparisce; resta la CTA "Guardalo aprirsi". Il cursore diventa un disco "Apri". Su touch si tocca la card.
- **Pannello**: si apre a cerchio dal punto cliccato. Oca Nera: rigioca l'esplosione, trascinabile per richiuderla e riaprirla (su mobile il burger parte da sinistra e riempie lo schermo sopra i testi). Altri: foto con timbro "Versione demo" e nota "animazione da generare" accanto ai testi.
- **Timer**: in basso a sinistra, "Questa DEMO sarà online solo fino al 12 dicembre", con conto alla rovescia fino al 12/12/2026 23:59 (ora di Roma).
- **Foto della storia**: si aprono come istantanee che si sviluppano (da bianco e nero, ruotando fino al loro angolo), parallasse a scroll su tre profondità, rotazione lenta durante la lettura, spostamento col mouse per profondità e inclinazione 3D sotto il puntatore.
- **Foto del bancone** (le sette foto ufficiali del collage, ritagliate una per una): arrivano come un mazzo di carte che si distribuisce, poi scorrono con lo scroll inclinandosi con la velocità; dentro ogni riquadro l'immagine scorre al contrario; inclinazione 3D sotto il mouse.
- **Dove siamo e orari**: kicker che si mescolano prima di comporsi, lettere dell'indirizzo che cadono in ordine casuale, telefono che si compone cifra per cifra con la sottolineatura che si disegna, pulsanti a molla; la tabella degli orari si costruisce riga per riga e la riga di oggi si accende per ultima.
- **Logo finale**: si condensa da liquido (filtro SVG di turbolenza); al passaggio del mouse si scioglie e si trasforma nell'oca, si inclina in 3D; su touch si trasforma da solo ogni pochi secondi e al tocco. Le lettere di "Ci vediamo in via Cilea." saltano al passaggio.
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
| 4 | Menu "Scegline uno." | libero | card a molla, disco giallo che sfonda la card, burger che esce | titolo a lettere, nome che cresce | pannello a cerchio dal clic |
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
