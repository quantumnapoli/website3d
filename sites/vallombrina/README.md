# VALLOMBRINA: versa il primo calice

Sito dimostrativo di una cantina di fantasia. Collection Vol. 05, sito 6 (`docs/COLLECTION-VOL5.md`).

## Prompt del progetto (testuale, 23/12/2026)

> procedi con i prossimi siti ispirati a scrolltide
>
> Allora, fammi 10 siti con la stessa idea, cioè avere comunque una La categoria di riferimento è un marchio inventato in cui poi possiamo trovare dei competitor, cioè delle aziende che fanno questa cosa, e cercare di fare dei video di riferimento.

Sui video (testuale): «non utilizzare higgsfield al momento». Si usa quindi una ripresa vera di Envato Elements.

## Dati del progetto

- **Brand**: VALLOMBRINA, cantina (di fantasia). **Settore**: `wine`.
- **Frase della hero**: «Vini rossi, bianchi e spumanti della nostra collina, con visita e degustazione.»
- **Obiettivo**: far conoscere i vini e far prenotare una visita.
- **Dati inventati e dichiarati tali**: nomi dei vini, visite, descrizioni. Niente prezzi, denominazioni, annate, premi, indirizzi, telefoni o storia.

## Confronto con i concorrenti

La rete di questa sessione blocca i tre siti ufficiali (`www.antinori.it`, `www.cadelbosco.com`, `www.feudi.it`: il nome non viene risolto).
**Nessuna pagina ufficiale è stata aperta**: la tabella nasce solo dai risultati della ricerca web del 23/12/2026 (titoli e riassunti).
Vale come orientamento sul settore, non come analisi dei loro siti; menu e impaginazione non sono stati visti.

| Azienda | Cosa risulta dalla ricerca | Cosa facciamo noi |
|---|---|---|
| Marchesi Antinori | Tenute, tipi di visita (tinaia, bottaia), degustazioni guidate, wine shop, ingresso su prenotazione. Risultati: `antinori.it/it/tenute`, `antinori.it/en/experiences/types/cellars-visits` | Tre visite dette in parole semplici, con cosa comprendono, e un modulo di richiesta |
| Ca' del Bosco | Visita della cantina e prenotazione del tour, racconto del metodo, degustazione a fine percorso. Risultati: `cadelbosco.com/en/visit-the-cellar/`, `cadelbosco.com/en/book-tour/` | «Come nasce il vino» mette a confronto le tre strade: rosso, bianco, spumante |
| Feudi di San Gregorio | Visita con assaggio di più vini e abbinamento a prodotti locali, su prenotazione. Risultati solo di terzi: `winetourism.com`, `winedering.com` | Degustazione guidata con tre calici, pane, formaggi e salumi; abbinamenti in ogni scheda vino |

I loro nomi non compaiono nella pagina e nessun loro testo, foto o impaginazione è stato usato.

## Concept

- **Idea portante**: il visitatore versa il vino. Se smette, il tempo si ferma e il vino resta sospeso.
- **Prodotto eroe**: il calice della ripresa vera e la bottiglia con l'etichetta Vallombrina.
- **Il segno**: le ombre a raggiera della ripresa sembrano filari su una collina. Diventano il marchio, l'etichetta e la vigna.
- **Particelle**: gocce di vino sospese su più piani, bollicine nello spumante, brina e foglie nella vigna.
- **Trasformazioni**: il rosso diventa bianco o spumante dentro il calice; l'inquadratura entra nel vino e il livello scende scoprendo le bottiglie; la vigna attraversa le stagioni.
- **Palette**: notte `#141c1e`, salvia `#5b6f71`, brina `#dbe4e2`, gelo `#eef3f2`, rubino `#a8122c`, fondo vino `#3a0610`. Tutta presa dalla ripresa, senza crema.
- **Font**: Alegreya Sans, 300 per i titoli, 400 e 500 per il resto.
- **Call to action**: sì. «Prenota» sempre in alto, «Prenota una visita» nella hero, «Scegli questa visita» nelle schede, modulo dimostrativo in fondo.

## Il gesto

| Come | Cosa succede |
|---|---|
| Mouse o dito: si trascina la bottiglia verso sinistra | La bottiglia si inclina; oltre una certa inclinazione il vino scende, più veloce se si inclina di più |
| Pulsante «Tieni premuto e versa» (mouse, dito, Spazio o Invio) | Versa finché resta premuto; il pulsante si riempie come il calice |
| Si lascia | Il video si ferma sul fotogramma: vino sospeso |
| Rosso, Bianco, Spumante | Cambiano bottiglia, vino, gocce e bollicine, anche a metà calice |
| Si scorre e basta | Il calice si riempie da solo con lo scroll |

Il trascinamento usa `touch-action: pan-y`: lo scroll verticale resta sempre libero.

## Video

- «Red Wine Pouring into a Glass in Slow Motion», Envato Elements, https://app.envato.com/stock-video/d132029e-5c2d-404e-8d46-e59ec8e2d3f4,
  licenza `deda41b9-2792-469c-ad07-69a74005d6b1`, scaricato il 23/12/2026. Ripresa unica, nessun taglio, nessun testo o logo.
- È stato **ricodificato dalla sorgente** con licenza: parte dal calice vuoto, 210 fotogrammi a 24 fps, ogni fotogramma chiave, ritagliato
  sul calice (800x1080, telefono 480x648). Il fondale fermo intorno è un'unica immagine ricavata dalla stessa ripresa e prolungata oltre i bordi.
- I file `hero.mp4`, `hero-mobile.mp4`, `hero-poster.jpg` e `hero-last.jpg` forniti con la cartella sono stati sostituiti da queste versioni (`hero-last.jpg` non serve più).
- `hero-bianco*.mp4` è la **stessa ripresa con il vino ricolorato** fotogramma per fotogramma. Lo spumante parte dal bianco: più pallido, con bollicine nello shader.

| File | Uso | Peso |
|---|---|---|
| `hero.mp4`, `hero-mobile.mp4` | rosso | 4,8 MB, 2,1 MB |
| `hero-bianco.mp4`, `hero-bianco-mobile.mp4` | bianco e spumante, caricati solo se si scelgono | 4,5 MB, 2,1 MB |

## Immagini

- **Bottiglie** (`bottiglia-*`, `versa-*`): modellate e calcolate in locale con Blender Cycles (path tracing), etichette disegnate per il progetto.
  Nessuna generazione AI e nessun acquisto. Non sono fotografie.
- **Calici e primi piani** (`calice-*`, `macro-*`): fotogrammi della ripresa, ricolorati per bianco e spumante.
- **Vigna**: tutta calcolata dal vivo in `vigna.js`, nessuna foto. `collina-0..3.webp` sono suoi fotogrammi, usati solo senza WebGL.

## Audio (Envato Elements, royalty-free, licenza per progetto, 23/12/2026)

- Musica «Wine Tasting» di CrazyTunes, https://app.envato.com/music/dbb75deb-1e3d-4d09-b974-c2b166284b30, licenza `26f6a8d5-549e-454d-aa42-e7f41ac539ee`.
- Effetto «Bottle Of Wine Pour Into Glass» di Sound-Ideas, https://app.envato.com/sound-effects/d17710c7-8eb0-45bb-a0b2-c4605dbde0e5, licenza `fa812a15-a6b9-4d8b-8f36-6498356a7127`.

## Storyboard

| # | Scena | Scroll | Video / 3D | Transizione |
|---|---|---|---|---|
| 0 | Caricamento | | Un filo di vino scende con l'avanzamento reale | Il filo si allarga, si apre la scena |
| 1 | Il calice | fissa, 520vh | Ripresa in scrub, bottiglia che si inclina, gocce | La macchina da presa entra nel vino |
| 2 | I nostri vini | fissa, 430vh (telefono: scorrimento orizzontale) | Sei bottiglie, la luce si sposta su quella scelta | Il livello del vino scende e scopre la stanza |
| 3 | La vigna nelle quattro stagioni | fissa, 460vh | Collina in Three.js, camera che risale il filare | La foschia porta alla sezione chiara |
| 4 | Come nasce il vino | libera | Tre primi piani e tre fili di vino che scendono lungo i passaggi | Tende che scendono |
| 5 | Visite e degustazioni | libera | Trittico di calici | |
| 6 | Prenota | libera | Modulo dimostrativo | |
| 7 | Piè di pagina | | «Bevi responsabilmente», solo maggiorenni, nota dimostrativa | |

## Struttura dei file

`calice.js` (shader della hero), `flusso.js` (posizione del getto per fotogramma), `vigna.js` (collina), `main.js` (regia, gesto, modulo).

## Verifiche (23/12/2026, Chromium headless con WebGL software)

- [x] Screenshot guardati uno per uno: hero prima, durante e dopo il gesto, zoom, svuotamento, vini, quattro stagioni, cantina, visite, modulo, piè di pagina; computer (1280x720 e 1440x810) e telefono (390x844).
- [x] Gesto con mouse, dito e tastiera: versa, si ferma quando si lascia, resta fermo. Lo scroll verticale parte anche toccando la bottiglia.
- [x] Rosso, bianco e spumante cambiati a metà calice.
- [x] Modulo: errori sui campi, focus sul primo errore, messaggio finale che dice che non è stato inviato nulla.
- [x] Console pulita, zero 404, nessun traboccamento orizzontale, nessun link esterno, `noindex`.
- [x] Movimento ridotto e assenza di WebGL (fotogrammi fermi al posto di hero e vigna).
- [x] Circa 13 MB scaricati su computer scorrendo fino al modulo, circa 4,5 MB in più se si sceglie bianco o spumante.

### Non verificato

- Fluidità reale: qui la grafica gira via software, quindi i fotogrammi al secondo su computer e telefoni veri non sono misurati.
- Safari e iPhone: avanzamento del video per fotogrammi e audio vanno provati su un dispositivo vero.
- `scripts/test-sites.mjs` legge `sites.json`, dove il sito non è ancora registrato: va lanciato dopo la registrazione.
- I nomi dei vini: per Galaverna, Nerofondo, Chiaria e Rovaia una ricerca web non ha mostrato omonimi; Ventofermo e Rosabrina non sono stati cercati. Nessun controllo sui marchi registrati.
- I siti ufficiali dei concorrenti (vedi sopra).

### Autovalutazione

- **Forte**: in tre secondi si vedono bottiglia, calice e frase; il gesto è legato al prodotto; il passaggio dal vino alla stanza delle bottiglie.
- **Debole**: la vigna è una scena calcolata e si vede che non è una ripresa, soprattutto in inverno e da vicino sul telefono. Le bottiglie sono render.
- Il bianco e lo spumante derivano dalla ripresa del rosso: credibili, ma lo spumante non ha la schiuma di una vera mescita.
- Su computer la bottiglia inclinata passa dietro al menu: una sfumatura scura tiene leggibili le voci.

