# Stadio Maradona 3D — Vista dal posto

> Valgono anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative), salvo le deroghe
> elencate sotto: questo progetto non è il sito di un brand ma uno strumento 3D su un edificio pubblico reale.

## Prompt del progetto

> Vorrei creare lo stadio maradona in 3d, quanto oiu fedele possibile, per i posti...

Il messaggio si interrompe qui. Il committente ha poi precisato:
- **scopo**: "Vista dal posto": scegli settore, fila e posto e la camera mostra la visuale da lì;
- **dati sui posti**: ricostruiti da fonti pubbliche, segnalando cosa è approssimato;
- **collocazione**: nuovo sito nella repo (`sites/stadio-maradona/`).

## Dati del progetto

- **Soggetto**: Stadio Diego Armando Maradona (ex San Paolo), Fuorigrotta, Napoli. Proprietà del Comune di Napoli.
- **Settore** (`sector` in `sites.json`): `sport`.
- **Pubblico / obiettivo**: chi compra un biglietto e vuole sapere cosa vedrà da quel posto.
- **Materiali forniti**: link alla rosa ufficiale (https://sscnapoli.it/stagione/rosa), da cui sono presi giocatori e foto.
- **Nessun marchio**: niente stemmi o loghi di società sportive. La scritta "NAPOLI" fatta di seggiolini fa parte
  dell'arredo dello stadio dal dicembre 2020 e viene riprodotta come elemento architettonico.

## Fonti e grado di fedeltà

Legenda: **[V]** verificato su fonte pubblica, **[S]** stima di ricostruzione. Ogni valore in `data.js` porta la sua etichetta.

| Elemento | Valore nel modello | Stato | Fonte |
|---|---|---|---|
| Capienza totale | 54.726 (inferiore 20.455, superiore 34.271) | V | [it.wikipedia](https://it.wikipedia.org/wiki/Stadio_Diego_Armando_Maradona_(Napoli)) |
| Capienza per settore e anello | tabella sotto | V | it.wikipedia |
| Pianta ellittica, cemento armato, Cocchia 1959 | superellisse 94 × 52 m (bordo interno), esponente 2,4 | V forma, S misure | it.wikipedia, [webuildvalue](https://www.webuildvalue.com/it/facts/stadio-san-paolo-napoli.html) |
| Campo | 105 × 68 m (en.wikipedia riporta 110 × 68) | V | it.wikipedia |
| Pista d'atletica | 8 corsie, Mondotrack WS azzurra con fasce grigie (2019) | V | it.wikipedia, [Mondo](https://www.mondoworldwide.com/na/en/spaziomondo/projects/san-paolo-stadium-naples), [Sky Sport](https://sport.sky.it/calcio/serie-a/2019/06/29/san-paolo-napoli-stadio-foto) |
| Due anelli in uso, terzo anello chiuso e coperto da teloni | 21 + 27 file; terzo anello non selezionabile | V struttura, S numero di file | it.wikipedia |
| Copertura 1990 | 28 piloni d'acciaio a cavalletto, sbalzo di ~30 m, policarbonato traslucido | V | en.wikipedia |
| Facciata | 56 costoloni in cemento armato | V | webuildvalue |
| Seggiolini 2019 | prevale l'azzurro, effetto pixel con blu, grigio, bianco, giallo | V colori, S proporzioni | [SwimSwam](https://swimswam.com/universiadi-napoli-2019-ecco-il-nuovo-volto-dello-stadio-san-paolo/) |
| Scritta "NAPOLI" | 1.400 seggiolini bianchi nei Distinti | V esistenza e numero, S anello e file | it.wikipedia |
| Vetrate al posto delle ringhiere | lastre davanti a ogni anello | V | en.wikipedia |
| Maxischermi | 2 in alto sugli spalti, agli angoli delle curve | V numero, S posizione | [Goal](https://www.goal.com/it/notizie/napoli-nuovo-san-paolo-seggiolini-azzurri-due-maxischermi/ah4k6xtzua8310plph59oy0qy) |
| "Dirigibile" TV sopra la tribuna | volume sospeso sotto la copertura | V esistenza, S misure | it.wikipedia |
| Orientamento nord/sud | non rappresentato | — | non verificato |

### Come sono disposti i settori

Gli archi dei settori non sono misurati. In ogni anello ogni settore riceve una porzione di pianta proporzionale ai
suoi posti ufficiali. L'ordine segue le fonti: Distinti adiacenti alla Curva A, perché il vecchio tabellone stava al
loro incrocio, e Tribune sul lato opposto. Il settore ospiti è all'angolo Curva A / Tribuna Posillipo, come indica una
guida, ma le fonti non concordano: **da confermare** con la piantina ufficiale del settore ospiti.
Anche l'ordine di Family, Autorità e Centrale Inferiore nell'anello inferiore delle tribune è una stima.

Le file sono numerate dal basso (fila 1 = la più vicina al campo). I posti sono numerati da sinistra a destra per chi
guarda il campo, con una scala ogni ~14 m. **Non sono la numerazione dei biglietti**: la pagina lo dice esplicitamente.

### Capienze: modello e dati ufficiali

| Settore | Anello | Modello | Ufficiale | Scarto |
|---|---|---|---|---|
| Curva B | inferiore | 5.167 | 5.015 | +3,0% |
| Tribuna Family | inferiore | 934 | 944 | −1,1% |
| Tribuna Autorità | inferiore | 1.060 | 1.056 | +0,4% |
| Tribuna Centrale Inferiore | inferiore | 1.432 | 1.404 | +2,0% |
| Settore Ospiti | inferiore | 1.030 | 1.029 | +0,1% |
| Curva A | inferiore | 4.764 | 4.623 | +3,0% |
| Distinti | inferiore | 6.606 | 6.384 | +3,5% |
| Curva B | superiore | 7.931 | 8.044 | −1,4% |
| Tribuna Nisida | superiore | 2.040 | 2.105 | −3,1% |
| Tribuna Posillipo | superiore | 4.531 | 4.581 | −1,1% |
| Settore Ospiti | superiore | 2.441 | 2.482 | −1,7% |
| Curva A | superiore | 7.363 | 7.484 | −1,6% |
| Distinti | superiore | 9.473 | 9.575 | −1,1% |
| **Totale** | | **54.772** | **54.726** | **+0,08%** |

### Per renderlo più fedele

1. Il contorno reale da OpenStreetMap (`leisure=stadium`, `leisure=pitch`) dà semiassi e orientamento.
   `overpass-api.de` non è raggiungibile da questa sessione e la richiesta di abilitarlo è stata rifiutata dal servizio.
2. La piantina ufficiale dei settori, usata da biglietteria e regolamento d'uso, dà confini, blocchi e numero di file.
3. Foto da posti noti ("fila X posto Y") per tarare quote e pendenze degli anelli.

Tutti i parametri sono in `data.js`: si correggono lì, senza toccare il codice.

## Concept

- **Idea portante**: il modello 3D è il biglietto. Prima scegli, poi ti siedi e guardi.
- **Prodotto eroe**: lo stadio, ricostruito in codice: gradoni, 54.772 seggiolini istanziati, copertura, pista e campo regolamentari.
- **Processo raccontato dallo scroll**: la camera parte dall'alto al tramonto e scende nella conca. Nella battuta 1959
  la copertura e il terzo anello si sollevano fuori campo e i seggiolini scompaiono. Nel 1990 la copertura ridiscende e
  si accendono i fari. Nel 2019 i seggiolini tornano con un'onda di colore. Lo scroll finisce nell'esploratore.
- **Particelle**: pulviscolo nei fasci dei fari (solo di sera), stelle.
- **Morphing / trasformazione**: comparsa e scomparsa dei seggiolini con un'onda che gira attorno allo stadio (shader per istanza); costruzione del 1990.
- **Palette e font**: notte di partita (#070b14), azzurro dei seggiolini (#37b6ea), giallo segnaposto (#ffd23f). Archivo (larghezze 62–125), JetBrains Mono.
- **Call to action**: "Vista dal posto" nella barra in alto; "Siediti qui" nel pannello. Nessun link esterno.

## Deroghe alle regole generali

| Regola | Decisione | Motivo |
|---|---|---|
| Video Higgsfield MAGI-2 obbligatorio | **Nessun video** | Il requisito è la fedeltà: un video generato inventerebbe tribune, colori e scritte, e non si può legare a un posto. Il protagonista è il modello 3D. |
| Foto ufficiali del brand | Solo le foto della rosa, come figurine | Foto scontornate e stemma da sscnapoli.it, di proprietà della SSC Napoli (marchio registrato; loghi degli sponsor sulle maglie): uso dimostrativo, per un uso pubblico serve l'autorizzazione della società |
| Parallax multilivello, cursore | Cursore custom attivo; il parallasse lo fanno la camera e il decentramento ottico | Strumento d'uso più che vetrina |

## Interazione

- **Vista d'insieme**: trascina per ruotare, rotella o pizzico per lo zoom. Al passaggio del mouse compare il nome del settore; un tocco sceglie il posto più vicino; un doppio tocco ti fa sedere.
- **Pannello**: menu Settore → Anello → Fila → Posto e il pulsante "Siediti qui". Mostra distanza dal centro del campo, altezza degli occhi e angolo sul campo.
- **Vista dal posto**: occhi a 1,18 m dalla pedata da seduti, 1,62 m in piedi. Trascina per guardarti intorno (±135°) e usa la rotella o il pizzico come un binocolo (fov 14–90°). In verticale il fov si allarga in automatico.
- **Rosa in campo**: 27 figurine piatte (foto ufficiale, numero, cognome, ruolo) in piedi sulla linea di metà campo, ordinate per reparto, che ruotano verso la camera. Dati in `rosa.json` (fonte https://sscnapoli.it/stagione/rosa, rilevata il 02/12/2026). "In campo" porta la camera a bordo campo, "Rosa" mostra o nasconde le figurine; un tocco su una figurina mostra i dettagli.
- **Giocatori in 3D (prova)**: De Bruyne e McTominay a mezzo busto sulla "pedana del campione", McTominay con un fumetto HTML che lo segue. Mesh generate con Higgsfield (Meshy 7 in modalità ultra, ~100.000 triangoli, PBR, 44 crediti a giocatore) dalla foto ufficiale a 1920 px; compresse con gltf-transform (texture WebP, geometria quantizzata): da ~14 MB a ~4 MB. Il retro è ricostruito dal modello: la foto mostra solo il davanti.
- **Pedana**: base larga con doppio anello led e alone a terra; sul piano lo stemma SSC Napoli (SVG ufficiale preso da sscnapoli.it, `media/ssc-napoli.svg`), il numero davanti e cognome e numero lungo il bordo; colonna laccata con medaglione dello stemma davanti, cognome ai lati e numero dietro; ghiere dorate. Luci da studio per ogni busto (solo su desktop) e mappa d'ambiente dedicata.
- **Primo piano**: un tocco sul busto porta la camera davanti al giocatore, il busto gira lento sul piedistallo e le figurine si attenuano. "In campo" o "Vista d'insieme" per tornare.
- **Maxischermi**: davanti al fronte del terzo anello agli angoli delle curve, contenuto disegnato su canvas; quando tocchi un giocatore mostrano numero, cognome e ruolo.
- **Toolbar**: Vista d'insieme, In campo, Rosa, In piedi/Seduto, Sera/Giorno. Esc torna alla vista d'insieme; le frecce ruotano lo sguardo; + e − regolano lo zoom.

## File

| File | Ruolo |
|---|---|
| `data.js` | tutti i numeri dello stadio, con etichetta V/S |
| `stadium.js` | pianta (superellisse ad arco costante, offset vero), archi dei settori dalle capienze, modello file/posti, geometrie dei gradoni |
| `controls.js` | orbita e prima persona (mouse, touch, tastiera) |
| `heroes.js`, `media/3d/`, `vendor/` | busti 3D in GLB, GLTFLoader di three r170 copiato nel sito |
| `players.js` | figurine della rosa: carta disegnata su canvas con la foto, retro con il numero, comparsa e rotazione verso la camera |
| `rosa.json`, `media/rosa/` | rosa ufficiale e foto scontornate |
| `main.js` | scena, luci sera/notte/giorno, intro allo scroll, esploratore e pannello |
| `city.js`, `media/city.json` | quartiere da OpenStreetMap (terreno, edifici, alberi, traffico, treni, etichette), orizzonte, posizione del sole |
| `show.js` | coreografia, torce e fumogeni, folla sintetizzata (Web Audio) |
| `penalty.js` | lotteria dei rigori: tiro col gesto, parata in prima persona, portiere e rigorista ospiti, rete animata |
| `scripts/osm-city.py`, `scripts/check-city.mjs` | conversione OSM e verifica dell'esterno e dello spettacolo |
| `scripts/check-seats.mjs` | verifica: esploratore, tocco sulle tribune, 5 posti, ritorno, fallback senza WebGL, desktop e mobile |

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] ~~Video scroll-driven~~: deroga, vedi sopra
- [x] Scena Three.js narrativa con camera movement (gru dall'alto alla conca, voli verso il posto)
- [x] Parallasse: piani di profondità della camera e decentramento ottico; nessun parallasse DOM
- [x] Morphing (onda dei seggiolini, coreografia dei cartoncini). Lo smontaggio del 1990 allo scroll è stato tolto su richiesta:
  sembrava un difetto (pezzi che compaiono e spariscono)
- [x] Transizioni: voli di camera su curva di Bézier tra la vista d'insieme e il posto
- [x] Reveal tipografici (split per parole)
- [x] Sezione guidata dallo scroll (intro in scrub) e sezione a schermo intero (esploratore)
- [x] Illuminazione dinamica (tramonto → notte con i fari; giorno)
- [x] Particelle (pulviscolo nei fari, stelle)
- [x] Microinterazioni (cursore, tooltip sui settori, marcatore pulsante, chip)
- [x] Fallback senza WebGL; su mobile niente ombre, seggiolino semplificato e texture del campo a 2048 px
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs --only=stadio-maradona`: PASS)
- [x] Screenshot desktop e mobile controllati (`scripts/shots-local.mjs`, `scripts/check-seats.mjs`: tutti i controlli superati)
- [ ] 60 FPS su GPU reale: da misurare su dispositivo (in CI il rendering è software, SwiftShader)

## Casa Azzurra: nome, caricamento, tifosi, panchine (dicembre 2026)

- **Nome del progetto**: "Casa Azzurra — Il Napoli in 3D". È il nome inventato per il progetto del Napoli richiesto dal
  committente; lo stadio resta il luogo (il suo nome reale compare solo come dato, es. sui maxischermi).
- **Caricamento**: anello a forma di catino (superellisse) che si disegna con l'avanzamento reale (font, rosa, costruzione
  dello stadio, due busti 3D, shader compilati e primi due fotogrammi), poi si chiude con una dissolvenza di 0,5 s.
  Niente animazione d'ingresso né volo di camera (tolti su richiesta: davano uno scatto a pagina visibile). Timeout 20 s.
- **Sfumatura dell'hero**: fissa a tutto schermo dietro al titolo, sparisce con lo scroll (prima era sulla sezione e
  mostrava un bordo netto).
- **Tifosi** (`fans.js`): una figura stilizzata per posto occupato, in un solo InstancedMesh; occupazione 78% su desktop,
  32% su mobile (figura semplificata), la scritta NAPOLI resta libera. In curva si sta in piedi e si salta [S];
  ola che gira attorno allo stadio ogni 16 s; nella vista dal posto i vicini entro ~9 m spariscono per non coprire il campo,
  e il posto scelto resta vuoto. Interruttore "Tifosi" tra i chip. Colori delle maglie [S].
- **Panchine** (`benches.js`): due panchine coperte (guscio trasparente, 16 seggiolini avvolgenti), aree tecniche
  tratteggiate e tavolo del quarto uomo, lato tribuna. Misure e numero di posti [S]: una foto delle panchine reali
  le renderebbe fedeli.
- **Maxischermi**: appesi sopra il terzo anello con staffe, fronte staccato dal telaio (niente z-fighting), senza griglia LED.
- **Intorno allo stadio**: costruito nel dicembre 2026 con i dati reali di OpenStreetMap, vedi sezione seguente.

## Fuorigrotta reale e lo "spettacolo" (dicembre 2026)

### L'esterno da OpenStreetMap

- **Fonte**: estratto OSM scaricato dall'API `www.openstreetmap.org/api/0.6/map` (bbox di circa 2,2 × 2,2 km attorno
  allo stadio). Overpass e Geofabrik chiudevano la connessione dalla rete della sessione. Licenza **ODbL**: l'attribuzione
  "© OpenStreetMap contributors" è sempre visibile in basso a destra.
- **Conversione**: `scripts/osm-city.py` → `media/city.json` (270 KB): 979 edifici, 1080 strade, 38 binari, 368 aree
  (verde, piazze, acqua, parcheggi), 271 alberi mappati, 17 nomi di luoghi. Origine nel baricentro del campo
  (way 71450118), asse x lungo l'asse lungo del campo (rilevamento 168,2° [V da OSM]).
- **Altezze degli edifici [S]**: OSM non le ha quasi mai. Si stimano da `building:levels` quando c'è, altrimenti dal tipo
  (abitazioni 18-33 m, Torre delle Nazioni 40 m, pensiline basse). Sono dichiarate "stimate" nella nota a schermo.
- **Orientamento dei settori [S]**: dall'allineamento con OSM risultano Curva B a sud e tribune a ovest (Mostra d'Oltremare);
  da confermare con la piantina ufficiale.
- **Cosa c'è**: terreno disegnato su canvas (strade, marciapiedi, verde, Mostra d'Oltremare, binari), edifici con
  finestre in shader, pini a ombrello e alberi anche nelle aree verdi, lampioni, auto che percorrono le strade vere
  tenendo la destra, treni avanti e indietro sulla linea.

### Dieci migliorie (più una)

1. **Sole vero e ora del giorno**: chip "Ora" con slider, ore rapide e "Adesso" (ora di Roma). Posizione del sole calcolata
   per Napoli (formula NOAA): luce, ombre, cielo e illuminazione seguono l'ora scelta.
2. **Fuorigrotta di notte**: finestre che si accendono a caso, lampioni, alone arancione delle strade.
3. **Traffico e treni**: fino a 340 auto (90 su mobile) con fari e luci di posizione, treni sulla ferrovia vera.
4. **Orizzonte**: Vesuvio, Camaldoli e collina di Posillipo nelle loro direzioni reali, con parallasse da oggetto lontano.
   Le sagome sono profili semplificati [S] che sfumano nella foschia e si attenuano nelle viste molto alte.
5. **Nomi dei luoghi e bussola**: etichette da OSM (Mostra d'Oltremare, Piazzale Tecchio, RAI…) che compaiono quando
   ci si allontana, e una bussola con la direzione di vista.
6. **Coreografia**: si scrive un testo (max 14 caratteri) e 13.098 cartoncini della curva lo compongono girandosi
   in sequenza.
7. **Torce e fumogeni**: luci dei telefoni sugli spalti e fumo azzurro in curva.
8. **Tiro in porta**: rigore dal dischetto con il portiere che si tuffa; punteggio gol/parate/fuori.
9. **Volo del drone**: piano sequenza automatico dal quartiere fino al posto scelto, con didascalie e "Salta".
10. **Atmosfera sonora**: tutto sintetizzato con WebAudio (nessun file audio). Parte al primo tocco o clic sulla pagina
    con un boato di un secondo (i browser non permettono l'audio prima di un gesto); il pulsante lo spegne e lo riaccende.
    Brusio e voce della curva che crescono avvicinandosi, battimani e tamburo a tempo, **ola** che passa da un orecchio
    all'altro seguendo l'onda, fischio d'inizio del tiro, calcio al pallone, rete e boato per il gol, fruscio dei 13.098
    cartoncini della coreografia, sfrigolio di torce e fumogeni, ronzio del drone, scatto della foto.
11. **Foto ricordo**: esporta in JPG la vista attuale con la didascalia del posto.

### Carattere BE NAPOLI (dicembre 2026)

- Su richiesta del committente titoli, numeri e scritte 3D usano **BE NAPOLI**, il carattere proprietario del club
  (© 2024 S.S.C. Napoli S.p.A., disegnato da Peterman Studio), preso dal sito ufficiale sscnapoli.it (`fonts/be-napoli-regular.woff`).
  I testi correnti usano Work Sans (Google Fonts), come il sito del club. Il carattere non ha una licenza pubblica:
  per pubblicare il sito fuori da una proposta al club serve l'autorizzazione di SSC Napoli.
- **Sfarfallio del campo**: il terreno del quartiere passava 4 cm sotto campo e pista; da lontano la profondità non li
  distingueva più (strisce radiali su GPU reali). Ora dentro il catino (superellisse allargata di 40 m) non si disegna.
- Gli extra (quartiere, spettacolo, suono) girano in un ciclo protetto: se uno lancia un errore si spegne da solo
  e lo stadio continua a essere disegnato.

### Speaker, pedana e testi animati (dicembre 2026)

- **Annuncio dello speaker** sui due busti 3D: al primo piano parte la voce dello stadio "Con il numero undici… Kevin…
  DE BRUYNE!" / "Con il numero otto… Scott… McTOMINAY!". Voce ElevenLabs "Marco" (italiano, modello v4), due prese
  per giocatore unite con ffmpeg con una pausa e un'eco da impianto di stadio (`media/audio/speaker-*.mp3`, ~5 s, 64 KB).
  Mentre parla lo speaker il coro e il brusio si abbassano; sul cognome la folla esplode con boato e tamburo.
  Si sente solo con l'audio acceso (si accende al primo tocco sulla pagina).
- **Pedana più stretta**: raggio della base da 1,25 a 0,80 m, colonna appena più snella e più alta; numero e scritta
  sul piano ridisegnati per la nuova misura, alone a terra ridotto.
- **Testi animati**: quando il caricamento sfuma entra "Casa Azzurra" lettera per lettera, poi la presentazione parola
  per parola e l'invito a scorrere; scorrendo il blocco del titolo sale e sfuma. Ogni battuta (1959, 1990, 54.726)
  entra quando arriva a schermo: il numero si scopre di lato e scorre fino al valore vero, il titolo sale parola per
  parola, poi il testo; uscendo dallo schermo la battuta si ritira, tornando indietro rientra. Solo trasformazioni e
  opacità (nessun ricalcolo di layout); con "riduci movimento" i testi restano fermi.

- **Tifosi intorno al posto**: nella vista dal posto prima sparivano tutti i tifosi entro 9 m (lo stadio sembrava vuoto
  intorno). Ora si nascondono solo i vicini di posto e la fila davanti (entro 2 m), il resto del settore resta seduto.

### Lotteria dei rigori (dicembre 2026)

Il vecchio "tira in porta" (un tocco, un portiere a capsule) è sostituito da un gioco vero, `penalty.js`:
- **Napoli contro ospiti**, cinque rigori a testa e poi a oltranza; tabellone a pallini (azzurro = gol, croce = errore)
  e chiusura anticipata quando il risultato è già deciso. Alla fine "Rigioca".
- **Al tiro** (visuale dietro al pallone): si trascina dito o mouse verso la porta. Direzione = mira, lunghezza =
  altezza, velocità = potenza (oltre il limite il pallone si alza e perde precisione), curva del gesto = effetto. Con
  l'effetto il pallone parte in una direzione e piega verso il punto mirato: il portiere legge la partenza e si fa
  ingannare. Un tocco sulla porta tira lì con potenza media. La scia del gesto resta un attimo sullo schermo.
- **In porta** (prima persona, guanti in vista): il rigorista ospite prende la rincorsa; si tocca il punto dove
  tuffarsi (frecce da tastiera). Chi si butta prima del calcio viene letto: spesso il rigorista cambia lato.
- Portiere e rigorista ospiti sono figure articolate (braccia, gambe, guanti), con tuffo che inclina il corpo e
  distende le braccia; pali e traversa con suono metallico; rete animata che si gonfia dove entra il pallone;
  ralenti quando il pallone arriva in porta; scossone della camera sul gol.
- Tiratori del Napoli presi dalla rosa (ordine scelto per il gioco, non quello ufficiale della squadra), in porta il
  primo portiere della rosa. Gli ospiti sono anonimi, con maglie di fantasia.
- Speaker: "Gol! Gol del Napoli!" e "Che parata!" (ElevenLabs, voce "Marco", stessa eco degli annunci dei busti).

### Verifiche

- `scripts/check-city.mjs [--only=desktop|mobile]`: titolo e battute animati, annunci speaker decodificati, primo piano del busto, esterno costruito, quartiere di sera, giorno e alba, vista radente
  di notte, volo del drone, coreografia, torce, rigori (un tiro e una parata), zero errori.

## Stato e note

- Stato: pubblicato su Netlify il 02/12/2026 (deploy `ready`), URL https://stadio-maradona-3d-concept.netlify.app. `"lab": false` in `sites.json`: non è nel portfolio.
- Test remoto (`test-sites.mjs --remote`): non eseguito, perché l'host non è raggiungibile dalla rete della sessione di sviluppo. Stato del deploy verificato tramite l'API di Netlify.
- Autovalutazione: la vista dal posto restituisce in modo convincente distanza, altezza e angolo sul campo. I limiti
  veri sono quelli dichiarati: contorno e confini dei settori stimati, numerazione indicativa, terzo anello e facciata semplificati.
  La parte più preziosa da aggiungere è la piantina ufficiale.
