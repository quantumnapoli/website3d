# 2Buttons — Due bottoni, due persone

> Valgono anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative), con le deroghe indicate sotto.

## Prompt del progetto

Crea un sito per la nostra agenzia, che si chiamerà Two Buttons. L'idea è quella di avere due persone: una è quella di questa foto, l'altra per il momento la puoi fare uguale, poi ti mando la foto e la modifichi. Sarà tutto fatto in maniera particellare, con effetti molto fighi e uno stile molto pulito.

Si parte dal nero, scegliendo una palette colori che modificheremo in seguito. Il loading dovrà basarsi sull'idea di questi due bottoni. Questi due bottoni faranno partire il sito in una maniera o nell'altra: magari li possiamo fare blu e rosso, con effetti super fighi, che ti daranno la possibilità di aprire il sito con un gradiente blu o con un gradiente rosso.

L'idea è iniziare a realizzare così la intro. Poi ti darò io gli strumenti; trattandosi di un'agenzia, l'idea è poi mettere il "Chi siamo", il portfolio e un po' di effetti. Facciamo bene il loading e la Hero page, la intro con l'effetto particellare di queste due persone che entrano camminando, l'una o l'altra in base a dove è stato cliccato.

### Revisione del committente (5 dicembre 2026): niente bottoni all'ingresso

> Allora. Riprendiamo la prima versione, quindi togli i bottoni. Qui già parte la musica di sottofondo. Devi togliere i
> bottoni, scegli tu dove far entrare l'utente. Quando vai sui tasti deve avvenire un effetto anche sulle immagini.
> Inoltre devi aggiornare la foto di massimo con questo.

Come è stata applicata: vedi "Ingresso senza scelta", "Effetto sui tasti" e la foto di Massimo nei dati del progetto.

### Brief homepage (v1.0, 4 dicembre 2026)

Il brief della homepage è salvato testuale in `BRIEF-HOMEPAGE.md` e **prevale** sui testi precedenti: struttura in
8 sezioni con titoli, copy e CTA obbligatori; layout, motion e visual liberi.

| # | Sezione | Come è realizzata |
|---|---|---|
| 01 | Hero (`h1` "Crea qualcosa di cui parleranno.") | **solo i due busti**, senza testi sopra (richiesta del committente): `h1` per gli screen reader, nomi, suggerimento "Trascina per ruotare" e "Scorri". Ogni busto si ruota trascinandolo (mouse o dito, `setupRotate()` in `main.js`); l'interruttore blu/rosso è nella barra in alto |
| 02 | Racconto + manifesto (`.mf`) | blocco pinnato **subito dopo i busti, prima del portfolio**, un quadro alla volta a tutto schermo: la promessa "Crea qualcosa di cui parleranno." (lettere che cadono, 027) → il testo di posizionamento che si accende parola per parola (006) → le tre frasi del manifesto, solo se la presentazione è stata saltata (009) → "In un mondo in cui tutti competono per pochi secondi di attenzione," → i quattro verbi *fermarsi, esplorare, ricordare e condividere* uno alla volta (031), con le due sfere che cambiano posizione → CTA "Scopri cosa possiamo fare" → `#esperienze` |
| 03 | Non guardare. Entra. | portfolio dei due bottoni che aprono i rettangoli; **categorie del wireframe** nell'intestazione (Product, Museum, Automotive, Food / beverage): Product (4) e Food / beverage (6) portano alla prima card della categoria, Museum e Automotive sono segnaposto "Demo placeholder" come nel wireframe; schede marcate "Concept 3D" o "Brand di fantasia"; CTA "Esplora le esperienze" → raccolta dei siti |
| 04 | Ogni storia merita il suo mondo. | intro + marquee (024) + scena pinnata con 4 territori (titoli 031) e nuvola di punti con le forme del wireframe: bottiglia, rombo, corridoio di museo, raggiera; stesse icone nell'indice |
| 05 | Due pulsanti. Una direzione. | titolo a lettere mescolate (046) con i bottoni in orbita; carte come nel wireframe (BUTTON 01 "+" Strategy. / Insieme a te. — BUTTON 02 "▶" Execution. / Lascia fare a noi.) con **due pulsanti fisici da premere, da soli o insieme**: sotto compare la metà di frase corrispondente, insieme la frase di sintesi intera |
| 06 | L'effetto wow è solo l'inizio. | percorso pinnato Attract → Engage → Remember → Act: il blu corre sulla linea fino al rosso di Act (verticale su mobile); marquee delle azioni; promessa; "Belle esperienze. Solide fondamenta." con le 7 voci su due colonne |
| 07 | Le grandi idee meritano grandi collaborazioni. | due carte For brands (◉) / For agencies (◎), collegate ai contatti |
| 08 | Chiusura | eyebrow, "Pronto a premere il primo pulsante?", bottone 3D col glifo ↗ (si abbassa e suona), CTA "Iniziamo dalla tua idea." |

Il wireframe del committente ("Two Buttons — Homepage wireframe · 01", 04.12.2026) è stato seguito per categorie, icone dei
territori, carte del metodo, colonne e glifi; non è copiato nella cartella del sito perché verrebbe pubblicato.

**Presentazione** (circa 25 s, musica sintetizzata a 120 BPM in `sound.js` → `presentation()`, tempi in `PRES` in `main.js`):
le mezze facce si sciolgono e scrivono "Non basta essere online." **da sinistra a destra** → cambia solo la parola: "Non basta
essere belli." → "Bisogna essere indimenticabili." pulsa su quattro battiti (onda d'urto sullo sfondo e colpo di camera a ogni
battito), si schiaccia in una linea che trema mentre la camera si avvicina e la musica sale, un attimo di silenzio, poi esplode
→ la polvere resta sospesa **al rallentatore** → il busto di Massimo entra ruotando e a destra "Massimo" si scrive lettera per
lettera con i punti di Guglielmo → il nome si scioglie nel busto di Guglielmo (che entra ruotando) mentre il busto di Massimo
diventa "Guglielmo" → si ricompongono tutti e due ed entra la hero. Pulsante "Salta la presentazione" sempre disponibile;
testo annunciato agli screen reader. Scrollando dalla hero i busti si disintegrano, la polvere vola contro lo schermo, lampo,
e rinascono i due bottoni.

**Micro suoni** (tutti sintetizzati in `sound.js`, spenti dal bottone "Suono"): nella presentazione scintille che seguono la
scrittura nello stereo, un tic intonato per ogni parola, soffi sui cambi di frase, crepitio e ronzio della carica, detriti di
vetro dopo l'esplosione, tonfo del rallentatore, soffio dei busti che ruotano, un pizzicato per ogni lettera dei nomi. Nel
sito: passaggio e click su link e bottoni, granelli mentre si ruota un busto, soffio e lampo del salto, quadri del racconto e
verbi, apertura di ogni card del portfolio, cambio di territorio, lettere del titolo del metodo, pulsanti del metodo (da soli
e insieme), tappe del percorso, voci delle fondamenta, lettere del footer.

Footer: payoff "Built to be talked about.". Un solo `h1` (il titolo dell'intro è un paragrafo).

Accessibilità e percorso alternativo: link "Salta l'introduzione animata"; con `prefers-reduced-motion` niente scene
pinnate (racconto e portfolio in colonna, territori e percorso in pagina, frasi del manifesto visibili); senza WebGL la
hero è la foto dei due e il racconto resta pinnato ma solo tipografico. Nessun contenuto richiede un'animazione o un gesto
per essere letto: ruotare i busti e premere i pulsanti del metodo sono extra, i testi sono sempre in pagina.

**Da definire col committente**: il canale di contatto delle CTA finali (oggi puntano a `#contatti`, cercare
`js-contact` in `index.html`); nome del brand nel logo ("2Buttons") rispetto a "Two Buttons" del brief.
Le categorie **Museum concept** e **Automotive concept** del portfolio sono segnaposto (nessun lavoro reale): da sostituire
con demo vere o da togliere (`.pfcat--ph` in `index.html`).

## Dati del progetto

- **Brand**: 2Buttons (agenzia del committente: è il suo sito, non un concept di un brand terzo)
- **Settore** (`sector`): `agency`
- **Sito ufficiale**: non ancora
- **Materiali forniti**: foto in studio delle due persone insieme, mezzo busto a braccia conserte (sostituisce le foto
  precedenti). Scontornata in locale (rembg, modello `birefnet-portrait`) e divisa in due con un taglio verticale netto.
  - `media/persona-a.png` / `.webp`: Massimo, a sinistra (giacca nera), 472×680 RGBA. **Foto nuova del committente
    (5 dicembre 2026)**, già scontornata: ritagliata e ridimensionata (naso x 0,035, occhi y −0,1925, mento al 39%).
    Copiata identica in `sites/2buttonsnew/media/`.
  - `media/persona-b.png` / `.webp`: persona a destra (camicia bianca e gilet), 448×680 RGBA
  - Le PNG servono al campionamento delle particelle, le webp al fallback senza WebGL.
  - Persone del team indicate dal committente: **Massimo** (01, a sinistra) e **Guglielmo** (02, a destra).
  - Per sostituire una foto: scontornare, ritagliare sul bounding box (40 px di margine in alto), sovrascrivere i due file
    (stessa inquadratura a mezzo busto, mento al 40% dell'altezza: costante `HEAD_V` in `main.js`).
- **Informazioni verificate**: solo il nome. Niente nomi delle persone, servizi, clienti o indirizzi finché non li fornisce il committente.

## Concept

- **Idea portante**: due bottoni che aprono **la stessa pagina in due modi diversi**. La hero mostra sempre
  le due persone insieme, staccate e a tutto schermo; cambia il colore e il modo in cui le particelle arrivano.
  (Revisione del committente: niente persona che cammina, niente "un bottone = una persona".)
- **Loader a mezze facce** (idea e riferimento grafico del committente): ai lati dello schermo le due mezze facce
  (Massimo a sinistra, Guglielmo a destra) si compongono di particelle man mano che sale la percentuale. Al centro ci sono
  "2Buttons", "3D Creative Agency", una barra luminosa e "Loading xx%".
  Le immagini sono `media/loader-a.png` / `loader-b.png`; per cambiarle basta sovrascriverle.
  - Il contatore va al 50% con il caricamento reale dei file e poi sale fino a 100% in almeno 2,2 s, mentre le facce si completano.
  - A 100% resta fermo per circa 0,9 s.
- **Ingresso senza scelta** (revisione del 5 dicembre): a 100% le due metà della barra si chiudono e il sito entra da
  solo, senza bottoni né "oppure". Il tema lo sceglie il sito: **blu alla prima visita**, poi alternato a ogni visita
  (rosso, blu, …), salvato in `localStorage` (`2buttons-last-theme`, `firstTheme()` in `main.js`). L'onda di colore parte
  dal centro dello schermo e attacca subito la presentazione. "Riapri col rosso/blu" nella barra resta per cambiare.
- **Musica all'ingresso**: dove il browser lo permette (`navigator.getAutoplayPolicy`, o una pagina già toccata) la musica
  parte con la presentazione. Altrimenti — il caso normale alla prima apertura: nessun browser fa suonare una pagina prima
  di un gesto — il bottone del suono pulsa con **"Attiva il suono"** e la musica parte al primo click, tocco o tasto
  ovunque nella pagina, **dal punto giusto** della presentazione (`T.from`): i suoni brevi già passati si saltano, quelli
  lunghi partono accorciati (`fit()` in `sound.js`). Nessun AudioContext viene creato prima del gesto.
- **Effetto sui tasti**: passando su un link o un bottone (o toccandolo, o col focus da tastiera) una fascia attraversa i
  due busti dall'alto in basso: le particelle prendono il colore dell'altro bottone (rosso sul blu, blu sul rosso), si
  staccano di poco e tremano, poi tornano (`hoverFx()` in `main.js`, uniform `uHov`/`uHovY`/`uHovC` nello shader dei
  busti). Più il tasto è vicino a un busto, più forte è l'effetto su quel busto. Insieme, la polvere viene attirata verso il
  tasto e, nel resto del sito, le due sfere-bottone pulsano.
- **Bottoni di particelle**: due sfere vive (guscio, nucleo, alone) che seguono il sito dopo la hero. Non servono più
  all'ingresso.
- **All'ingresso le mezze facce diventano i busti** della hero, in due tempi:
  1. la mezza faccia trasla intera e si posa sulla testa del busto (naso sul naso, occhi sugli occhi: misure in `uLMap`);
  2. le particelle si ridistribuiscono e completano il busto: a sinistra **Massimo**, a destra **Guglielmo**.
  - **Blu = onda**: un'onda attraversa la faccia mentre scivola, poi le particelle ondeggiano in profondità.
  - **Rosso = esplosione**: la faccia vibra e si gonfia mentre si sposta, poi esplode e si ricompone.
  - Le persone restano **sempre bianche**, come nel caricamento (revisione del committente): all'ingresso cambia solo lo sfondo.
    "Riapri col rosso/blu" cambia solo il colore dello sfondo.
- **Suoni** (`sound.js`, Web Audio sintetizzato): ronzio all'hover, click alla pressione, onda o boato all'ingresso,
  tick sulla nav e interruttore on/off ricordato in `localStorage`.
  - I browser fanno partire l'audio solo dopo il primo click, tocco o tasto: fino ad allora il bottone dice "Attiva il suono".
- **Ritratti**: punteggiato a diffusione d'errore bianco, con la densità che cresce con la luce (come le mezze facce).
  Il viso di Guglielmo, più scuro in foto, ha una gamma più aperta.
  - Contorno marcato, contrasto locale su occhi e barba.
  - Circa 72k particelle a persona su desktop e 26k su mobile.
  - Fermi, nessun effetto legato al mouse (revisione del committente).
- **Hero**: titolo "2Buttons"; i nomi "01 Massimo" e "02 Guglielmo" sotto i busti; testo e "Riapri"; una **freccia "Scorri"**
  che pulsa. Allo scroll la hero è pinnata e i busti si sciolgono in polvere.
- **Scena 2 e effetto wow** (nella hero pinnata, scrollando): i busti si disintegrano e la loro polvere forma la scritta
  **"Creiamo esperienze immersive"** (particelle campionate dal testo, `buildTextTargets`). Poi la scritta si stacca e vola
  contro lo schermo come un salto nell'iperspazio, un lampo bianco copre tutto e dal lampo rinascono i due bottoni.
- **I due bottoni ci seguono in tutto il sito** (revisione del committente): le sfere blu e rossa raggiungono i punti di
  ancoraggio (`.oa` blu, `.ob` rosso) della zona `[data-orbs]` più vicina al centro dello schermo.
  - Chi siamo: accanto alla frase;
  - Creative Direction: orbitano intorno alla parola;
  - manifesto: ai due lati del testo;
  - servizi: sulla barra di avanzamento, il rosso ne segue la punta;
  - portfolio: tengono gli angoli dei rettangoli;
  - footer: accanto al nome.
- **Chi siamo** (`#chi-siamo`):
  - frase d'apertura con le parole che salgono;
  - **Creative Direction** a tutto schermo: le lettere si rimescolano prima di comporsi (catalogo GSAP 046
    letter_shuffle_reveal) e un anello di punti ruota in scrub, con la scena pinnata;
  - manifesto in tre frasi che si danno il cambio parola per parola (006 paragraph_highlight), con una barra di avanzamento.
- **Servizi** (`#servizi`):
  - apertura con due righe giganti dei servizi che scorrono in direzioni opposte con lo scroll (024 opposing_marquee);
  - scena pinnata: i titoli ruotano in 3D l'uno nell'altro (ispirata a 031 3d_slide_scroll), con indice a sinistra,
    contatore e barra di avanzamento;
  - al centro una nuvola di particelle (canvas 2D) cambia forma per ogni servizio: occhio (Creative Direction),
    cubo (Siti 3D), nodo (Motion & CGI), monogramma "2B" (Brand identity), scintilla (Contenuti con l'AI);
  - **testi e voci sono proposte da confermare** con Massimo e Guglielmo.
- **Portfolio** (`#portfolio`, revisione del committente): scena pinnata. Per ogni lavoro i due bottoni partono uniti al centro,
  si separano verso due angoli opposti e tra loro si apre il rettangolo; il contorno si disegna dagli angoli e compare la
  schermata intera del sito (`media/work/*.webp`), con nome, settore e indirizzo a lato.
  - Finito, il lavoro si rimpicciolisce e si posa in una fila in basso: alla fine ci sono tutti e dieci, cliccabili.
  - Le dieci carte sono i siti di questa repo: sei concept 3D di brand reali, marcati "Concept 3D", e quattro brand di
    fantasia della Vol. 02. Nessun cliente né risultato inventato.
- **Footer**: "2Buttons", "3D Creative Agency · Massimo & Guglielmo", torna su.
- **Palette provvisoria**: nero `#060607`, carta `#f3f2ee`, blu `#3461ff` / `#0a1f6e`, rosso `#ff3b47` / `#5c0a12`
  (variabili in `style.css` e oggetto `THEMES` in `main.js`).
- **Font**: Geist + Geist Mono (Google Fonts).
- **Call to action**: no, per ora.

## Deroghe alle regole generali

- **Video**: non è previsto, per ora. Il prompt chiede un'esperienza tutta particellare e il committente fornirà
  in seguito gli strumenti per le altre sezioni. Se servirà un video, lo farà `regista-video`.
- **Footer `concept-note`**: non c'è, perché è il sito vero dell'agenzia e non un concept di un brand terzo.
- `noindex` resta finché il sito è in lavorazione (`status: wip`, `lab: false` in `sites.json`).

## Test

- `?pick=blue` o `?pick=red`: forza il tema d'ingresso (senza toccare l'alternanza salvata); `?debug` espone i busti in
  `window.__people`.
- Audio bloccato fino al gesto: il Chromium headless del container lo fa sempre suonare, quindi la prova usa uno shim
  (AudioContext sospeso e `getAutoplayPolicy` "disallowed" finché non arriva un `pointerdown` vero). Verificato su desktop
  e mobile: "Attiva il suono" per tutta l'attesa, nessun AudioContext prima del gesto, poi "Suono on" e la musica
  riprogrammata da metà presentazione, senza errori.
- `node scripts/test-sites.mjs --only=2buttons` segna FAIL solo per `triggers: 0`: gli ScrollTrigger nascono a fine
  presentazione (lo scroll è bloccato finché dura) e il test conta dopo 2,5 s. Succedeva già prima di questa revisione;
  canvas, WebGL, GSAP e zero errori passano su desktop e mobile.
- `prefers-reduced-motion`: niente onda né esplosione, i ritratti compaiono già composti; nessuna scena pinnata.
- `?nogl`: forza il fallback senza WebGL (foto in scala di grigi su gradiente CSS).

## Checklist

- [ ] Video scroll-driven: rimandato (vedi deroghe)
- [x] Scena Three.js narrativa (le due persone di particelle) con ingressi a onda ed esplosione
- [x] Parallax multilivello: polvere su 3 piani di profondità + ritratto + testo
- [x] Morphing: dal caos (onda o esplosione) ai ritratti, e dai ritratti alla polvere
- [x] Transizioni non banali: onda di gradiente dal bottone, esplosione al cambio persona
- [x] Reveal tipografici: titolo parola per parola, "Due pulsanti. Una direzione." a lettere rimescolate, manifesto parola per parola
- [x] Sezioni pinnate con timeline in scrub (manifesto particellare, esperienze, territori, metodo, percorso)
- [x] Effetti GSAP dal catalogo `docs/gsap/` (046, 006, 024, 031, 011, 001), riscritti in `main.js`
- [x] Illuminazione dinamica: gradiente che segue il tema, contorni accesi
- [x] Effetti particellari
- [x] Microinterazioni: suoni su hover, pressione e click, sfere che si gonfiano, polvere attratta dal bottone
- [x] Desktop e mobile verificati (screenshot di tutta la sequenza, zero errori in console, zero 404)
- [ ] 60 FPS da misurare su GPU reale (nel container il rendering è software)

## Stato e note

- URL: https://duebuttons.netlify.app (Netlify `duebuttons`). `2buttons.netlify.app` è già preso da un altro account:
  serve un altro nome o un dominio proprio.
- Stato: loader, ingresso automatico con presentazione e homepage completa secondo il brief (8 sezioni) pronti.
- Da confermare: il canale di contatto delle CTA, la palette definitiva, i lavori veri da mettere in portfolio.
- Prossimi passi possibili: ricostruzione 3D dei due (img2threejs), mezze facce del loader dal file originale del riferimento.
