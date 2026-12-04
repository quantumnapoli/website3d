# 2Buttons — Due bottoni, due persone

> Valgono anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative), con le deroghe indicate sotto.

## Prompt del progetto

Crea un sito per la nostra agenzia, che si chiamerà Two Buttons. L'idea è quella di avere due persone: una è quella di questa foto, l'altra per il momento la puoi fare uguale, poi ti mando la foto e la modifichi. Sarà tutto fatto in maniera particellare, con effetti molto fighi e uno stile molto pulito.

Si parte dal nero, scegliendo una palette colori che modificheremo in seguito. Il loading dovrà basarsi sull'idea di questi due bottoni. Questi due bottoni faranno partire il sito in una maniera o nell'altra: magari li possiamo fare blu e rosso, con effetti super fighi, che ti daranno la possibilità di aprire il sito con un gradiente blu o con un gradiente rosso.

L'idea è iniziare a realizzare così la intro. Poi ti darò io gli strumenti; trattandosi di un'agenzia, l'idea è poi mettere il "Chi siamo", il portfolio e un po' di effetti. Facciamo bene il loading e la Hero page, la intro con l'effetto particellare di queste due persone che entrano camminando, l'una o l'altra in base a dove è stato cliccato.

## Dati del progetto

- **Brand**: 2Buttons (agenzia del committente: è il suo sito, non un concept di un brand terzo)
- **Settore** (`sector`): `agency`
- **Sito ufficiale**: non ancora
- **Materiali forniti**: foto in studio delle due persone insieme, mezzo busto a braccia conserte (sostituisce le foto
  precedenti). Scontornata in locale (rembg, modello `birefnet-portrait`) e divisa in due con un taglio verticale netto.
  - `media/persona-a.png` / `.webp`: persona a sinistra (giacca nera), 477×680 RGBA
  - `media/persona-b.png` / `.webp`: persona a destra (camicia bianca e gilet), 448×680 RGBA
  - Le PNG servono al campionamento delle particelle, le webp al fallback senza WebGL.
  - Persone del team indicate dal committente: **Guglielmo** e **Massimo** (ancora da abbinare a 01 e 02; i nomi non sono ancora nel sito).
  - Per sostituire una foto: scontornare, ritagliare sul bounding box (40 px di margine in alto), sovrascrivere i due file
    (stessa inquadratura a mezzo busto, mento al 40% dell'altezza: costante `HEAD_V` in `main.js`).
- **Informazioni verificate**: solo il nome. Niente nomi delle persone, servizi, clienti o indirizzi finché non li fornisce il committente.

## Concept

- **Idea portante**: due bottoni che aprono **la stessa pagina in due modi diversi**. La hero mostra sempre
  le due persone insieme, staccate e a tutto schermo; cambia il colore e il modo in cui le particelle arrivano.
  (Revisione del committente: niente persona che cammina, niente "un bottone = una persona".)
- **Loader a mezze facce** (idea e riferimento grafico del committente): ai lati dello schermo le due mezze facce
  (tagliate sul naso, una per bordo) si compongono di particelle man mano che sale la percentuale; al centro "2Buttons",
  "3D Creative Agency" (testo del riferimento del committente), barra luminosa e "Loading xx%". Le immagini sono
  `media/loader-a.png` / `loader-b.png` (scala di grigi su nero, ricavate dalla foto in studio, ingrandite 3×): per cambiarle
  basta sovrascriverle. Il progresso è reale ma dura almeno 2,6 s, per dare tempo alle facce di comporsi.
  Con "Entra" ogni particella vola dalla mezza faccia al suo posto nel ritratto (accoppiate per quota) e i ritratti restano
  in grigio, attenuati, dietro i due bottoni. Al click esplodono e rientrano nel modo e nel colore scelti.
- Contatore e barra: a 100 compare "Entra con il suono":
  il click accende l'audio (i browser lo permettono solo dopo un gesto), così i due bottoni suonano già al passaggio.
  Poi la linea si spezza e le due metà diventano i due bottoni.
- **Bottoni di particelle** (revisione del committente: i bottoni CSS non andavano): due sfere vive di particelle
  (guscio, nucleo luminoso, alone), circa 6.500 punti ciascuna su desktop e 3.200 su mobile. Nascono dalle due metà della linea del
  caricamento, ruotano e respirano. Con l'hover si gonfiano, vorticano più veloci e alcune particelle si staccano in orbita;
  la polvere di sfondo viene risucchiata e prende il loro colore. La sfera resta ferma: niente attrazione magnetica verso il mouse.
  Alla pressione la sfera si comprime; al click esplode, l'altra si disperde e dal punto premuto parte l'onda di gradiente.
  Il `<button>` resta nel DOM come area cliccabile accessibile (etichetta, tastiera, focus). Senza WebGL tornano i bottoni CSS.
- **Suoni** (`sound.js`): sintetizzati con Web Audio, nessun file. Ogni bottone ha la sua voce (blu in La, rosso in Do):
  ronzio all'hover, click alla pressione, poi l'ingresso: il blu un'onda di rumore che passa da sinistra a destra con un pad,
  il rosso un boato con implosione e uno schiocco finale. "Riapri" dissolve e rientra col suono dell'altro modo.
  Tick leggero sui link della nav. Interruttore "Suono on/off" in alto a destra, ricordato in `localStorage`.
  L'audio si sblocca al primo tocco o tasto (regola dei browser). Il sito di riferimento promesso non è ancora arrivato.
- **Blu = onda**: le particelle arrivano da sinistra come una corrente che ondeggia e si posano da sinistra a destra.
- **Rosso = esplosione**: le particelle esplodono dal bottone, riempiono lo schermo e implodono nei due volti.
- **Ritratti** (punteggiato a diffusione d'errore: la luce diventa densità di punti, con contrasto locale
  per far uscire occhi e barba anche sul viso più scuro): stessa inquadratura a mezzo busto per entrambi, circa 72k particelle a persona su desktop
  e 26k su mobile, più dense sul volto e dove c'è dettaglio (occhi, occhiali, barba). Le luci sono bianche,
  le ombre nel colore scelto, il contorno è acceso e il bordo basso è sfumato. Stanno appena girati l'uno verso l'altro
  ma restano ferme: niente rotazione, camera o repulsione legate al mouse
  (revisione del committente: "il seguire il mouse non mi piace"). Anche il cursore personalizzato è stato tolto.
- **Hero**: titolo "2Buttons" in basso a sinistra; testo e bottone "Riapri col rosso/blu" in basso a destra
  (con un velo scuro dietro, perché i ritratti arrivano fino al bordo).
  Il bottone fa esplodere i ritratti e li fa rientrare nell'altro modo.
- **Scroll**: hero pinnata, i ritratti si sciolgono in polvere che sale e il titolo svanisce.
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

- `?pick=blue` o `?pick=red`: preme da solo il bottone appena compare (per gli screenshot).
- `prefers-reduced-motion`: niente onda né esplosione, i ritratti compaiono già composti.
- `?nogl`: forza il fallback senza WebGL (foto in scala di grigi su gradiente CSS).

## Checklist

- [ ] Video scroll-driven: rimandato (vedi deroghe)
- [x] Scena Three.js narrativa (le due persone di particelle) con ingressi a onda ed esplosione
- [x] Parallax multilivello: polvere su 3 piani di profondità + ritratto + testo
- [x] Morphing: dal caos (onda o esplosione) ai ritratti, e dai ritratti alla polvere
- [x] Transizioni non banali: onda di gradiente dal bottone, esplosione al cambio persona
- [x] Reveal tipografici: titolo lettera per lettera
- [x] Sezione pinnata con timeline in scrub
- [x] Illuminazione dinamica: gradiente che segue il tema, contorni accesi
- [x] Effetti particellari
- [x] Microinterazioni: suoni su hover, pressione e click, sfere che si gonfiano, polvere attratta dal bottone
- [x] Desktop e mobile verificati (screenshot di tutta la sequenza, zero errori in console, zero 404)
- [ ] 60 FPS da misurare su GPU reale (nel container il rendering è software)

## Stato e note

- URL: https://duebuttons.netlify.app (Netlify `duebuttons`). `2buttons.netlify.app` è già preso da un altro account:
  serve un altro nome o un dominio proprio.
- Stato: intro, loader e hero pronti, con le due persone. "Chi siamo" e "Portfolio" sono segnaposto.
- Prossimi passi: ricostruzione 3D dei due (img2threejs), abbinare i nomi Guglielmo/Massimo, testi reali, palette definitiva, sezioni Chi siamo e Portfolio.
