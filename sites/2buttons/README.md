# 2Buttons — Immersive Digital Experience Studio

> Riprogettazione radicale di https://duebuttons.netlify.app/ (progetto Netlify `duebuttons`).
> Nuovo sito pubblicato su **https://2buttons-final.netlify.app** (il nome `2buttons_final` richiesto non è valido
> su Netlify perché contiene un trattino basso).
> Il prompt del committente è riportato testuale in fondo a questo file (§ Prompt del progetto).

## Dati del progetto

- **Brand**: 2Buttons — Immersive Digital Experience Studio. Fondatori: Massimo e Guglielmo (nessun ruolo individuale definito).
- **Settore** (`sector` in `sites.json`): `studio` (studio creativo digitale).
- **Sito di partenza**: https://duebuttons.netlify.app (sorgente non presente in repo: scaricato dal deploy pubblicato).
- **Pubblico / obiettivo**: brand e agenzie che cercano esperienze digitali immersive; il sito è la prova delle capacità dello studio.
- **Materiali forniti**: ritratti scontornati dei fondatori (`media/massimo.webp`, `media/guglielmo.webp`), mezzi volti
  in bianco e nero del loader originale (`media/half-*.webp`), anteprime dei 10 progetti (`media/work/`),
  video originali di anteprima dei progetti food (`media/video/`, copiati da `sites/<slug>/media/preview.mp4`).
- **Informazioni verificate**: solo i testi del sito originale, i nomi dei fondatori, i 10 progetti con URL e categorie.
  Nessun recapito: il sito originale non ne ha (commento `CANALE DI CONTATTO DA DEFINIRE` nel codice).

## FASE A — Audit del sito esistente

Stack: HTML statico + `style.css` (539 righe) + `main.js` (1.800 righe, ES module) + `sound.js` (Web Audio sintetizzato),
Three.js r170, GSAP + ScrollTrigger, Lenis, font Geist / Geist Mono. Nessun build, nessuna funzione Netlify, nessun form.

| Area | Cosa c'è | Giudizio |
|---|---|---|
| Ingresso | loader con mezzi volti, la linea si spezza in **due sfere di particelle** blu e rossa | concept forte (due metà), resa "sfere nello spazio" da eliminare (richiesta esplicita) |
| Modalità blu / rosso | blu = onda da sinistra, rosso = esplosione; poi **stesso sito**, cambia solo il gradiente | differenza solo d'ingresso: dopo il click le due modalità sono identiche |
| Hero | busti particellari girevoli (trascina), nomi scritti dai punti, presentazione a tempo di musica (120 BPM) | spettacolare ma lunga, non comunica subito cosa fa lo studio; drag obbligatorio per "giocare" |
| Funnel | 00 loading → 01 scelta → 02 hero → manifesto → esperienze → territori → metodo → percorso → fondamenta → collaborazioni → contatto | sequenza giusta, da conservare |
| Portfolio | categorie con icone SVG + lista 10 progetti, 2 categorie **"Demo placeholder"** (Museum, Automotive) | griglia di card, placeholder non commerciali; link funzionanti |
| Territori | nuvola di punti 2D (canvas) che cambia forma | idea recuperabile, ora 4 card uguali |
| Metodo | due pulsanti Strategy / Execution con stato | recuperabile: diventa l'interazione centrale |
| Contatto | `href="#contatti"` su tutto, nessun canale reale | **funnel rotto**: il CTA finale non porta da nessuna parte |
| Audio | acceso di default, colonna sonora | da invertire: spento di default |
| Accessibilità | `skip intro`, `aria-live` sulla presentazione, focus base | testi della hero disegnati coi punti, bottoni con `tabindex=-1` e `aria-hidden` sul CTA finale |
| Performance | tre canvas (scena, territori, intro), sfere che seguono tutto il sito | render sempre attivo, nessun context loss, nessuna qualità adattiva |
| Debito | presentazione cronometrata (BPM) intrecciata alle particelle, testi duplicati per lo screen reader | difficile da mantenere |

**Recuperato**: il campionamento dei volti a diffusione d'errore (incisione), l'idea dei mezzi volti che si uniscono
in un volto solo, i suoni sintetizzati (`js/sound.js`, ora spento di default), tutti i testi, i 10 progetti con i loro link,
le etichette oneste "Brand di fantasia" / "Concept 3D", la logica d'ingresso blu e rossa.
**Eliminato**: sfere di particelle, presentazione a tempo, busti girevoli, categorie placeholder (non sono progetti).

## FASE B — Tre direzioni artistiche

| Criterio (1-5) | 1. Monochrome Editorial | 2. Human Particle Architecture | 3. Duality — Precision vs Instinct |
|---|---|---|---|
| Idea | rivista: foto b/n, tipografia monumentale, griglia rigida, niente 3D | i fondatori diventano nuvole di punti che costruiscono ogni sezione | il sito ha due grammatiche di movimento, una per bottone |
| Originalità | 2 | 4 | 4 |
| Coerenza col brand "due" | 3 | 3 | 5 |
| Usabilità | 5 | 2 (testi nel canvas, effetti ovunque) | 4 |
| Fattibilità | 5 | 3 | 4 |
| Performance | 5 | 2 | 4 |
| Rischio | sembra un template elegante | demo tecnologica, "neve" | duplicare il sito |

**Scelta: sintesi guidata da Duality su base editoriale.**
- La **struttura** viene da 1: bianco e nero dominanti, griglia a 12 colonne, numerazione, microtesti mono, linee da 1 px.
- La **firma** viene da 2, ma solo in sette momenti narrativi (gli stati del Particle Engine), mai come sfondo.
- Il **comportamento** viene da 3: blu e rosso non cambiano i contenuti, cambiano *come la materia si muove*.
  Blu (Precision): punti quadrati, percorsi su assi, stagger per indice, maschere lineari, griglia visibile.
  Rosso (Instinct): punti tondi, curl noise, stagger per distanza, maschere circolari, grana fotografica.

## FASE C — Design system

**Palette** (token in `style.css`): Obsidian `#080808`, Off White `#F2F1ED`, Silver `#969696`,
Electric Blue `#244BFF`, Signal Red `#FF3038`. Blu e rosso compaiono solo per **significato**: modalità attiva,
stato premuto, Strategy / Execution, Brand / Agency, i due fondatori nel loader. Mai come sfondo decorativo.
Sul nero il blu puro non regge il contrasto del testo piccolo: per i testi si usa `--blue-ink #6F8BFF`.

**Tipografia** (tre famiglie, tutte Google Fonts con licenza OFL):
- **Geist** (variabile 100–900): titoli monumentali fino a 200 px e testi. Il peso variabile è la firma (interpolazione
  su hover e sul wordmark del loader).
- **Geist Mono**: microtesti, numeri di sezione, etichette tecniche.
- **Instrument Serif** corsivo: parole isolate (una per sezione al massimo), contrappunto umano alla precisione del grotesk.

Scala: `--t-mega clamp(64px, 13vw, 200px)`, `--t-xl clamp(44px, 7.4vw, 120px)`, `--t-l clamp(30px, 4vw, 64px)`,
`--t-m clamp(20px, 1.8vw, 28px)`, testo 17–19 px, micro mono 11–12 px maiuscolo +0.12em.

**Griglia**: 12 colonne, margini `clamp(20px, 4vw, 64px)`, gutter `clamp(12px, 1.6vw, 24px)`; su mobile 4 colonne.
**Spazi**: scala 4/8 (`--s1` 8 px … `--s8` 160 px), sezioni con respiro verticale 20–28 vh.
**Componenti**: pulsante fisico 3D (Three.js), `key` (tasto DOM con corsa fisica), `link-reveal` (sottolineatura che si disegna),
riga d'indice, etichetta mono, numero di sezione, superficie-porta (Collaborazioni).

**Motion token** (`js/motion.js` + variabili CSS):

| token | durata | easing | uso |
|---|---|---|---|
| micro | 180 ms | `out` (.2,.8,.2,1) | hover, cursore, tick |
| press | 120 ms giù / 420 ms molla | `press` (.3,0,.2,1) → `spring` | pulsanti fisici, tasti |
| reveal | 560 ms | `expo` (.16,1,.3,1) | testi, maschere |
| exit | 360 ms | `in` (.7,0,.84,0) | uscite |
| section | 900 ms | `inOut` (.65,0,.35,1) | transizioni di sezione |
| mode | 1100 ms | `inOut` | cambio blu ↔ rosso |
| project | 800 ms | `expo` | apertura progetto (shared element) |
| camera | 1400 ms | `inOut` | movimenti di camera |
| morph | 1200–2000 ms | per modalità | morphing particelle |

Niente elastici o rimbalzi: la "molla" è smorzata (critica) e si usa solo sulla corsa dei pulsanti.

**Responsive**: ≤ 760 px layout mobile progettato a parte (vedi storyboard), 761–1100 tablet, oltre desktop.

## FASE D — Storyboard

Ogni schermata funziona come immagine statica (verificato con gli screenshot in `.test-output/2buttons/`).

**00 Loading — The birth of an experience.** Nero pieno, due punti 6 px al centro (blu a sinistra, rosso a destra).
Il progresso reale (font, Three.js, ritratti) libera le particelle dai due punti: prima quelle degli **occhi**, poi la
struttura del volto, poi tutto. Il volto finale è **uno solo, fatto di due metà**: mezzo Guglielmo a sinistra, mezzo Massimo
a destra (i mezzi volti del loader originale). Microtesti mono in basso: EXPERIENCE INITIALIZING → TWO MINDS CONNECTED →
SYSTEM READY con la percentuale reale. Il wordmark 2Buttons sale da una maschera. Poi le particelle si raccolgono nei due
pulsanti. *Mobile*: stesso racconto, meno particelle, volto più stretto. *Ritorno*: versione breve (punti → pulsanti).
*Fallback*: senza WebGL o con reduced motion si passa subito alla scelta con i pulsanti DOM. **Skip intro** sempre visibile.

**01 Choose your button.** Due pulsanti fisici (corpo in alluminio satinato, cappello in ceramica opaca, anello luminoso,
ombra di contatto) simmetrici, headline TWO BUTTONS. / ONE DECISION., microcopy, sotto ciascun pulsante
BLUE — Precision / RED — Instinct. Hover: il cappello s'inclina verso il puntatore, la luce dell'anello cresce, la camera
ruota di 1–2°, le particelle intorno si orientano verso l'oggetto, la didascalia si rivela. Click: corsa del pulsante,
onda nella materia, la camera entra nel pulsante e una maschera (lineare in blu, circolare in rosso) apre la hero.
*Mobile*: pulsanti in colonna, didascalie sempre visibili. *Fallback*: due grandi tasti DOM con la stessa corsa.

**02 Hero — Two minds.** Fondo nero, i due ritratti monocromi in piedi ai lati (Massimo a sinistra, Guglielmo a destra),
la prima riga del titolo **dietro** le persone, la seconda **davanti** (profondità tipografica). Microtesti 01 Massimo,
02 Guglielmo. Descrizione chiara dello studio + CTA "Esplora le esperienze". Interazione facoltativa: dove passa il cursore
la foto si apre e sotto appare l'incisione di particelle dello stesso volto, che si ricompone. Scroll: i ritratti si
separano verso i bordi e si dissolvono in particelle, il titolo occupa il centro. *Mobile*: ritratti affiancati più piccoli
nella metà alta, testo sotto; il tocco fa la stessa apertura.

**03 Manifesto — The silence after the impact.** Carta Off White, solo tipografia, nessuna particella (canvas spento).
Sezione pinnata: tre frasi in sequenza, le prime due scendono a Silver, l'ultima "Bisogna essere indimenticabili." cresce
fino a dominare. Poi il paragrafo originale.

**04 Esperienze — Don't watch. Enter.** Nero. Due viste: FEATURED (un progetto quasi a tutto schermo, titolo monumentale,
settore, tipologia, concept dichiarato, "Apri la demo ↗", video originale se esiste) e INDEX (indice editoriale dei
10 progetti, anteprima che segue il cursore). Selezionando una riga, la miniatura vola nel riquadro grande (shared element).
Ogni progetto ha colore e transizione propri: FOLD si piega, CHROMA cambia colore, KINETIC scatta in diagonale,
MODULAR si ricompone a tasselli, i food entrano in macro. *Mobile*: swipe orizzontale sul featured (facoltativo, ci sono
anche le frecce), indice a righe ampie.

**05 Territori — Four different worlds.** Pinnata. Un oggetto di particelle al centro si trasforma: oggetto di prodotto
su piedistallo (Product), lettera monumentale (Brand), colonnato in prospettiva (Cultural), campo d'onde che risponde
(Digital). Ogni territorio ha composizione propria (testo a sinistra, a destra, in basso, centrato). Tab diretti 01–04.

**06 Metodo — Strategy meets execution.** I due pulsanti tornano. STRATEGY genera una struttura (griglia di punti,
connessioni, coordinate); EXECUTION la riempie di materia; entrambi = composizione completa (una pagina costruita).
Pulsanti con `aria-pressed`, tastiera, touch; spiegazione testuale sempre presente.

**07 Percorso — From attention to action.** Pinnata: ATTRACT (un punto), ENGAGE (l'anello segue il puntatore),
REMEMBER (il punto diventa il simbolo dei due bottoni), ACT (il simbolo diventa un pulsante vero che porta al contatto).
Le azioni originali (scoprire, acquistare, prenotare, iscriversi, visitare, condividere) scorrono come esiti.

**08 Fondamenta.** Carta Off White, estetica tecnica: sette competenze originali, ognuna con una **prova misurata su questa
pagina** (LCP reale, CLS, viewport, eventi tracciati, dati strutturati presenti), nessun logo.

**09 Collaborazioni — Two doors.** Due grandi superfici-tasto: For Brands (blu, corsa verticale) e For Agencies (rosso,
corsa laterale). Il click precompila il contesto nel modulo di contatto e ci porta.

**10 Finale — Press the first button.** Nero. Le due identità (materia blu e rossa) si avvicinano e diventano **un solo
pulsante** bianco con l'anello metà blu e metà rosso. Every experience starts somewhere. / Pronto a premere il primo
pulsante? CTA "Iniziamo dalla tua idea." che apre subito il modulo (sempre visibile anche senza animazioni).

## FASE E — Motion architecture

- **Una sola scena WebGL persistente** (`js/engine.js`): un renderer, due livelli. Livello oggetti (camera prospettica:
  pulsanti fisici) e livello materia (camera ortografica in pixel CSS: particelle allineate al DOM).
- **Particle Engine**: N punti (adattivo), attributi `from`/`to` e il morph avviene nel vertex shader
  (`mix` con ritardo per particella + campo di curl noise che si annulla agli estremi). Le corrispondenze sono coerenti:
  sorgente e destinazione vengono ordinate con la stessa chiave spaziale (curva di Morton), così punti vicini vanno in
  punti vicini e nessuno attraversa lo schermo a caso. Gerarchia: dimensione e opacità dipendono dal tono campionato
  (occhi, contorni, bocca più densi). Molla col puntatore calcolata nello shader (spostamento smorzato).
- **Stati**: 01 Origin (due nuclei) · 02 Identity (volto in due metà, occhi per primi) · 03 Choice (aloni dei due
  pulsanti) · 04 Transformation (ritratti della hero) · 05 Creation (oggetti dei territori) · 06 Connection
  (struttura / materia) · 07 Final action (simbolo e pulsante unico).
- **Scroll**: Lenis (`lerp 0.1`, mai su touch) + ScrollTrigger. Pin solo su Manifesto, Territori e Percorso. Tutte le
  timeline sono `scrub` (reversibili), nessun `once` sugli stati del motore: scroll inverso e salti da menu funzionano.
- **Modalità**: `html[data-mode]`. Cambiare modalità non ricarica e non sposta lo scroll; un'onda attraversa la materia.
- **Qualità adattiva**: tier iniziale da WebGL + core + memoria + viewport; misura FPS dopo l'ingresso e scala
  densità e DPR. Render fermo quando il canvas non serve (sezioni chiare, scheda in background), context loss gestito.

## Prompt del progetto

Vedi `PROMPT.md` (testo integrale del committente, non modificato).

## Deroghe alle regole generali (motivate)

- **Nessun video Higgsfield.** `PROMPT-BASE` chiede almeno un video generato; qui prevale il prompt del progetto, che
  vuole lo studio raccontato dai **fondatori reali** e dal lavoro reale. Un video generato con volti o prodotti
  inventati sarebbe una falsa rappresentazione. La "materia" cinematica è quindi il Particle Engine in WebGL (7 stati),
  e il portfolio usa i **video originali** delle anteprime dei progetti, caricati solo quando il riquadro è visibile.
  Se il committente vuole comunque una clip (es. ambiente astratto per il loader), la genera il subagente `regista-video`
  in piano sequenza, senza testo né volti.
- **Copy della scelta in inglese** ("TWO BUTTONS. / ONE DECISION.", Precision / Instinct): richiesto testualmente dal prompt.

## Checklist

- [x] Funnel 00 → 10 conservato, nell'ordine del sito originale
- [x] Loading con progresso reale (font, mezzi volti, ritratti, motore), microtesti, skip, versione breve per chi ritorna, fallback
- [x] Due pulsanti fisici in WebGL (alluminio spazzolato, ceramica, clearcoat, ombra di contatto, molla della corsa), hover e click diversi
- [x] Modalità Precision / Instinct diverse davvero (morph sugli assi o curl noise, rivelazioni a righe o a caratteri, wipe lineare o a iride), cambiabile dalla nav e ricordata
- [x] Hero con i ritratti reali, maschera del cursore che apre la materia, separazione allo scroll
- [x] Particle Engine: origin, identity, choice, transformation, creation (4 oggetti), connection (Metodo), final action
- [x] Portfolio: 10 progetti, Featured + Index, transizione dedicata per progetto, shared element dall'indice, video su richiesta, etichette oneste
- [x] Territori pinnati con oggetto che si trasforma e tab diretti; Metodo con mouse, touch e tastiera; Percorso in una sola sequenza
- [x] Fondamenta con prove misurate dalla pagina stessa (LCP, CLS, viewport, livello WebGL, dati strutturati, eventi)
- [x] Collaborazioni: due porte che precompilano il modulo
- [x] Contatto reale (Netlify Forms), errori veri, nessun invio simulato, nessun recapito inventato
- [x] Audio spento di default; 13 eventi di tracciamento trattenuti senza consenso
- [x] SEO: title, description, canonical, Open Graph con `media/og.jpg` (schermata reale della scelta), JSON-LD, sitemap, robots
- [x] Desktop, tablet e mobile verificati con screenshot; reduced motion; senza WebGL; tastiera
- [ ] Notifica email dei form da attivare nel pannello Netlify (Forms → Form notifications)
- [ ] Privacy policy dello studio da collegare al consenso del modulo (testo non fornito)

## Stato e QA

Test eseguiti in locale con Chromium headless + SwiftShader (GPU software: valori pessimistici).

| Verifica | Esito |
|---|---|
| `scripts/test-sites.mjs --only=2buttons` | PASS desktop e mobile (WebGL attivo, GSAP e ScrollTrigger, nessun errore JS, nessuna immagine rotta) |
| `scripts/perf.mjs` desktop 1440×900 (scroll a rotella, 15 s) | 57,4 fps medi, p95 16,8 ms, frame > 33 ms 0,5 % |
| `scripts/perf.mjs --mobile` 390×844 | 58,3 fps medi, p95 16,8 ms, frame > 33 ms 0,3 % |
| LCP misurato dalla pagina (sezione Fondamenta) | 0,36–0,46 s in locale |
| CLS | 0,000 all'apertura (il valore che si vede durante lo scroll include i pin, che non sono layout shift dell'utente) |
| Reduced motion | nessuna sequenza: scelta subito disponibile, ingresso istantaneo, nessun pin manifesto |
| Senza WebGL | pulsanti in CSS fisico, ritratti fotografici, contenuti completi |
| Tastiera | Tab: Precision → Instinct → "Entra senza scegliere"; il resto della pagina è `inert` durante il cancello; dopo la scelta il fuoco va al titolo |
| Modulo | campi vuoti → messaggi accanto ai campi e fuoco sul primo errore; invio → POST reale `form-name=contatto` con profilo e modalità |
| Online (`test-sites.mjs --remote`) | PASS su https://2buttons-final.netlify.app |
| Netlify Forms | form `contatto` rilevato con tutti i campi e honeypot; invio di prova ricevuto nel pannello e poi cancellato |
| Indietro del browser | ritorna alla sezione precedente (hash + `popstate`) senza riaprire il cancello |

Problemi trovati e corretti durante la QA: cappello dei pulsanti invisibile (profili Lathe invertiti, normali verso
l'interno); dispersione della hero che restava attiva nelle altre sezioni; stage di Territori e Percorso letti con
`offsetTop` ma centrati con `transform` (oggetti spostati); overflow orizzontale su mobile che allargava la viewport
(476 px invece di 390) e disallineava la materia; titolo della scelta sovrapposto alle etichette; evento
`experience_viewed` inviato al caricamento senza interazione.

### Autovalutazione (1–10)

| Area | Voto | Nota |
|---|---|---|
| Concept e coerenza col prompt | 9 | ogni sezione del funnel ha uno stato della materia e un'interazione propria |
| Loading e scelta | 9 | volti che emergono dagli occhi, pulsanti fisici credibili; la camera entra nel pulsante scelto |
| Hero | 8 | foto reali + materia; su mobile i ritratti sono sovrapposti e meno separati |
| Portfolio | 8 | transizioni dedicate; le anteprime sono screenshot statici dei siti |
| Territori / Metodo / Percorso | 9 | oggetti riconoscibili, composizione del Metodo costruita dalla materia |
| Accessibilità | 8 | inert, focus gestito, reduced motion, aria-pressed; da verificare con uno screen reader reale |
| Performance | 8 | fluido anche in GPU software; 2–3 long task alla costruzione degli stati |
| Contenuti | 9 | solo testi e dati del sito originale; nessun recapito o dato inventato |

