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
- **Processo raccontato dallo scroll**: dopo l'arrivo la camera è dentro lo stadio. Un solo schermo di scroll: la
  camera gira dentro la conca, scende la sera, la rosa compare a metà campo e in basso passano i tre dati dello stadio
  ("Lo stadio in breve": 1959, 1990, 54.726). Lo scroll finisce nell'esploratore, sempre dentro lo stadio.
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
| `lineup.js` | formazione del giorno: editor, schieramento delle figurine, presentazione dello speaker, link condivisibile |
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

### Formazione del giorno e presentazione dello speaker (dicembre 2026)

`lineup.js`, pulsante **Formazione** nel dock:
- **Editor**: cinque moduli (4-3-3, 4-2-3-1, 3-5-2, 4-4-2, 3-4-2-1), mini campo con gli undici titolari, rosa completa
  con lo stato di ognuno (campo, panchina, tribuna). Si tocca un titolare e poi chi lo sostituisce (tra titolari si
  scambiano di posto); fuori dal campo un tocco sposta tra panchina (massimo 12) e tribuna. La prima volta il campo
  è riempito con una **formazione di esempio, non ufficiale**, ed è scritto in chiaro. Non c'è il nome
  dell'allenatore: non è nei dati.
- **Schiera in campo**: le figurine camminano sul prato nelle posizioni del modulo (metà campo verso la Curva A),
  la panchina si allinea lungo la linea laterale lato tribune. "Rimetti in fila" le riporta a metà campo.
- **Presenta la squadra**: bande cinema, la camera passa da una figurina all'altra, sottopancia con numero e cognome,
  maxischermi aggiornati. Per ogni titolare lo speaker dice "Con il numero 8… Scott!" e **la curva risponde col
  cognome**, poi la panchina (solo il coro), poi "Forza Napoli sempre!". "Salta" o Esc interrompono.
- Audio: `media/audio/formazione.mp3` (162 s, 57 clip in un solo file) con l'indice `formazione.json`
  (`a<numero>` speaker, `c<numero>` coro, `benvenuto`, `panchina`, `forza`). Voce ElevenLabs "Marco" con l'eco
  da impianto dello stadio; il coro è la stessa voce moltiplicata, sfasata e riverberata (ffmpeg). Per Giovane e
  Alisson lo speaker dice solo il numero, il cognome lo grida la curva.
- La formazione resta in `localStorage` e va nel link: `#xi=433:1,17,4,13,22,8,68,11,7,19,21;p=12,14,…`.

### Tre cose per il pubblico (se il sito diventa pubblico)

1. **Formazione condivisa**: "Copia link" (o il pannello di condivisione del telefono) manda la propria formazione;
   chi apre il link trova l'invito "Presentala" e sente lo speaker annunciare **la tua** squadra al Maradona.
2. **Pass del tifoso** (pulsante **Pass**): un'immagine 1080×1350, il formato dei social, con il tuo nome, il posto
   scelto (settore, anello, fila, posto), il mini campo con la tua formazione e il record ai rigori. Si condivide o
   si scarica; tutto resta sul telefono, niente viene inviato. In basso: "progetto dimostrativo non ufficiale · non è
   un biglietto".
   Se con **Sposta** hai riposizionato figurine o busti, il pass aggiunge **"Il mio schieramento"**: il campo visto
   dall'alto, inquadrato sulla zona dei giocatori, con gli spostati in azzurro (numero di maglia), i busti in oro, gli
   altri come puntini tenui e un triangolo giallo nel punto da cui guardi con "In campo". Il link condiviso dal pass
   porta anche le posizioni (`#xi=…&pos=…`): chi lo apre ritrova formazione e schieramento.
3. **Sfida ai rigori via link**: a fine lotteria "Sfida un amico" crea `#sfida=4-3&da=Nome`; l'amico apre il link,
   accetta la sfida e alla fine il sito dice chi ha vinto (conta lo scarto, a parità i gol). Il record personale
   (giocate, vinte, migliore) resta in `localStorage` e finisce nel pass.

Idee che richiedono un backend (non fatte, niente dati inventati):
- formazione ufficiale del giorno da un feed delle partite, con la presentazione che parte a un'ora fissa per tutti;
- presenza in tempo reale: i posti occupati dagli altri visitatori si accendono, l'ola parte quando la fanno in tanti;
- classifica della sfida ai rigori tra amici, coreografie della curva votate dal pubblico.

### Correzioni dalla revisione del codice (dicembre 2026)

- Esc e "Vista d'insieme" ora escono anche dai rigori e dalla presentazione; tornando su verso l'intro si chiudono
  rigori, presentazione, drone e voli di camera (prima la camera restava ferma sul posto mentre la pagina scorreva).
- Rigori: il timer della fase successiva si annulla uscendo; un dito solo per il gesto (il secondo tocco non sporca
  la scia); tasti **1-9** come il tastierino (7 = incrocio in alto a sinistra) per tirare e per tuffarsi; niente
  allocazioni per fotogramma.
- Controlli: il fov riparte da quello reale della camera (niente scatto dopo rigori, drone o presentazione).
- Volo verso il posto ignorato mentre la camera è già in volo; "In piedi" e "Rosa" fermi durante rigori e
  presentazione; ronzio del drone che si spegne anche ad audio spento; coro delle torce non più coperto dall'ola;
  tooltip di passaggio non più letto dagli screen reader a ogni movimento; pop-up esclusivi con `aria-expanded`.

### Pagina "Com'è fatto" (`whatis/`, dicembre 2026)

Rifatta in sei sezioni con effetti GSAP riscritti dal catalogo `docs/gsap`: 027 lettere che cadono (apertura), 006
frasi che si scambiano parola per parola (manifesto, fissato), 001 binario orizzontale di carte che ondeggiano
(tecnologie), 018 pannelli impilati (modelli AI), 024 nastri opposti e barre che crescono (dati e codice), 003/043
ventaglio di dodici carte che si sollevano al passaggio o al tocco (funzioni), poi pubblicazione, limiti e finale.
Barra di avanzamento e tappa corrente in alto. Con "riduci movimento" la pagina resta statica e completa.
Pagina statica interna al sito, raggiungibile dal menu ("Com'è fatto") e da `/whatis/`: percorso dell'utente,
architettura (fonti → file → motore → browser), tecnologie con i file dove stanno, modelli generativi (Higgsfield/Meshy 7
per i busti, ElevenLabs per le voci, ffmpeg per il montaggio), fonti dei dati, moduli del codice con le righe, funzioni,
pubblicazione e verifiche, limiti dichiarati. Stesso carattere e colori del sito, nessuna libreria esterna; se cambia
il codice vanno aggiornati a mano i numeri (righe per file, pesi).

### Barra ordinata su mobile e ricerca a tutta pagina (dicembre 2026)

- **Mobile**: in alto restano solo Vista d'insieme, In campo, Rosa, la lente e "…" (Sposta, In fila, Tifosi, In piedi,
  Ora). La colonna dello spettacolo è chiusa dietro un pulsante giallo; restano in vista solo le voci accese, per
  poterle spegnere. Durante i rigori la barra sparisce.
- **Ricerca**: la lente è un'icona senza pillola; la ricerca si apre a tutta pagina con foto, numero e ruolo. Dalla
  scheda la lente riapre la ricerca con l'ultima parola già selezionata. Chi ha il busto 3D si apre sul busto.
- **Credito OpenStreetMap** in fondo allo schermo anche su mobile (prima era in alto).
- **Rigori**: il riquadro finale entra dopo la scritta grande, non più sovrapposto.

### Ingresso con il suono, arrivo nello stadio, epoche e "Cosa vuoi fare?" (dicembre 2026)

Richiesta: entrare con un suono, ouverture che racconti cosa si fa dentro lo stadio, poi lo stadio con "Benvenuti
nella Casa Azzurra", volo dentro, pausa con "Continua a scrollare", un capitolo 1959 che non mostri lo stadio di oggi e
una scelta chiara all'ingresso nell'esploratore.

- **Tasto d'ingresso**: a fine caricamento compare "Entra nello stadio" (con l'audio) e "Entra senza audio". Il browser
  accende l'audio solo dopo un gesto: il tasto è quel gesto. Con l'audio l'ouverture ha i suoi effetti (soffi tra i
  quadri, un colpo di grancassa per lettera di "Napoli", tre colpi sul tempio) e la folla si sente ovattata finché lo
  stadio non compare, poi si apre di colpo (`show.js`: `muffle`, `whoosh`, `hit`, `tick`). "Senza audio" porta il
  segno `data-nosound`: il primo gesto non accende l'atmosfera.
- **Secondo quadro, "Qui dentro tocca a te"**: quattro scene piatte animate, una per azione: i seggiolini si accendono a onda
  e il tuo diventa giallo (posto), undici pallini passano dalla fila al 4-3-3 (formazione), i cartoncini si alzano e
  scrivono una N (coreografia), il portiere va da una parte e la palla dall'altra (rigore). L'ouverture dura 12,7 s;
  "Salta l'intro" ed Esc saltano senza eseguire i suoni saltati.
- **Arrivo**: la camera scende a spirale fino alla vista aerea, entra "Benvenuti nella / Casa Azzurra", poi vola dentro
  la conca passando dall'apertura della copertura e si ferma sopra le prime file della tribuna. A quel punto entrano il
  testo e "Continua a scrollare"; dopo un secondo e mezzo la pagina scorre da sola di un terzo di schermo e torna su,
  così si vede che lo scroll muove la camera (se chi guarda tocca o scorre, resta dove l'ha portata lui). Chi scorre
  durante il volo lo chiude in meno di un secondo.
- **Epoche** (non più nel percorso, vedi "Volo rapido, scroll corto" sotto). La grana e la vignetta
  del 1959 sono un livello CSS (`.era`), il viraggio è un filtro CSS sul canvas; la sagoma trasparente è un materiale
  sostitutivo per terzo anello e copertura. Ricostruzione visiva [S]: la storia è quella dei testi (1959 Cocchia, 1990
  terzo anello e copertura, 2019 seggiolini nuovi, 2020 scritta), il dettaglio dei seggiolini di prima del 2019 non è
  documentato qui e sono resi grigi.
- **"Cosa vuoi fare?"**: alla prima entrata nell'esploratore la pagina si ferma e propone Scegli un posto (apre il
  selettore), Fai la formazione (apre la formazione del giorno), Crea la coreografia (apre la scritta della curva) o
  "Prima voglio guardarmi intorno". Su desktop resta un pulsante "Cosa vuoi fare?" per riaprirlo. Non compare con i link
  diretti né con `?ouv=0` / `?nocoach`.

### Volo rapido, scroll corto e cartellini dei giocatori (dicembre 2026)

Richiesta del committente: "se clicco su un giocatore mi rimane la scritta volante"; "il volo deve essere molto più
veloce"; "togliere lo scroll per cui vedi i vari posti del 1959, oppure scrolli molto velocemente, entri nello stadio
e poi hai la possibilità di fare tutte le operazioni".

- **Volo**: un solo movimento da lontano fin dentro la conca, circa 2,5 secondi (prima 8, con sosta sulla vista
  aerea). "Benvenuti nella Casa Azzurra" compare in corsa. Il giro di scroll dimostrativo parte dopo 0,9 secondi.
- **Scroll**: i tre capitoli a tutto schermo (1959, 1990, oggi) non sono più nel percorso. Resta un solo schermo con i
  tre dati in riga; l'invito "Continua a scrollare" porta dritto all'esploratore. Percorso: Inizio, In breve, Il tuo
  posto. Il viaggio nelle epoche (viraggio, sagoma del 1990, seggiolini grigi) resta nel codice (`era`, `applyEra`) ma
  non è più collegato allo scroll.
- **Esploratore**: si entra restando dentro lo stadio (prima si usciva sulla vista d'insieme esterna).
- **Cartellini**: tolto il cartellino fisso sul busto di McTominay, che restava a schermo da seduti senza che nessuno
  l'avesse chiesto. Il cartellino compare solo con il mouse sopra un giocatore e si richiude da solo se il giocatore
  non è più sotto il puntatore (camera in volo, scheda aperta, mouse uscito dalla scena): si ricontrolla ogni 8
  fotogrammi.

### Dieci migliorie di UI e UX prima della presentazione (dicembre 2026)

1. **Etichette dei settori** nascoste durante il racconto su telefono: finivano sopra "Benvenuti nella" e sui testi.
2. **Viste da lontano più larghe in verticale**: nei capitoli e sulla vista aerea lo stadio entra intero nello schermo stretto.
3. **Testi dei capitoli su telefono**: fondo più pieno dietro al testo, lo stadio passa proprio lì dietro.
4. **Audio nel racconto**: pulsante fisso in basso a destra (acceso/spento) dall'arrivo fino all'esploratore, dove c'è già "Suono".
5. **Tappa successiva**: freccia azzurra accanto al percorso, per chi non scorre.
6. **Tastiera**: freccia destra/sinistra e Pag giù/su passano da una tappa all'altra (utile anche per presentare).
7. **"Cosa fare?" su telefono**: il pulsante per riaprire la scelta ora c'è anche lì, in alto a sinistra.
8. **Strumento scelto in evidenza**: dopo la scelta un alone giallo pulsa due volte sul pannello aperto.
9. **Scelta da tastiera**: Tab e frecce girano solo tra le quattro voci, Esc chiude.
10. **Fluidità**: i materiali della sagoma del 1959 sono compilati con la scena (niente scatto al primo scroll) e la
    scelta non sfoca più il 3D dietro di sé (la sfocatura su un canvas vivo pesa sulle schede deboli).

### Ouverture: presentazione prima dello stadio (dicembre 2026)

Finito il caricamento non compare più lo stadio: parte una presentazione piatta in tre quadri (circa 12 secondi).
1. **Napoli**: un cerchio azzurro riempie lo schermo dal centro del campo; "NAPOLI" a tutta larghezza, lettera per lettera.
2. **Cosa sta per succedere**: una fascia bianca attraversa lo schermo; "Stai per entrare nella sua casa" e i tre passi
   dell'esperienza (scegli il tuo posto, incontra la rosa, tira un rigore).
3. **Il tempio**: la notte sale dal basso, l'anello dello stadio si disegna attorno a "Stadio Diego Armando Maradona"
   (Fuorigrotta · dal 1959 · 54.726 posti, dati già verificati in `data.js`).
Poi sparisce tutto, un'iride si apre sullo stadio 3D e arriva il titolo con l'invito a scorrere.

- Si salta con **"Salta l'intro"** o Esc; i link diretti (`#g=`, `#xi=`, `#sfida=`…) e "riduci movimento" la saltano;
  `?ouv=0` la disattiva (usato dalle verifiche automatiche). Durante l'ouverture lo scroll è bloccato.
- **Invito a scorrere**: pulsante azzurro "Scorri per entrare nello stadio", visibile anche su mobile (prima era
  nascosto); un tocco porta al primo capitolo.
- **Percorso**: cinque tappe in basso (Inizio · 1959 · 1990 · Oggi · Il tuo posto) che mostrano dove sei e portano
  a ogni capitolo; spariscono nell'esploratore.
- Verifica: `scripts/check-ouverture.mjs` (fotogrammi dei tre quadri, testi dentro lo schermo, salto, invito, percorso,
  link diretto) su desktop e mobile.

### Apertura e rigori, seconda passata (dicembre 2026)

**Caricamento**: lo stadio di notte disegnato in SVG. Il fascio di un riflettore gira sullo sfondo, l'anello si
riempie con il progresso vero (font, rosa, quartiere, scena, busti, shader) e i **28 piloni della copertura** si
accendono uno a uno; sotto, il contatore dei posti sale fino a 54.726 (capienza ufficiale) e una riga dice cosa si sta
preparando. Le animazioni del caricamento sono solo CSS su transform e opacity: restano fluide anche mentre il
processore costruisce la scena.

**Apertura**: lampo dei riflettori, il titolo del caricamento esce, l'anello si allarga verso chi guarda e un'iride si
apre al centro sulla scena 3D. Intanto la camera scende a spirale dall'alto, i seggiolini si accendono a onda attorno
alla conca e i riflettori del tetto lampeggiano; quando la camera atterra entra "Casa Azzurra", lettera per lettera
dal basso e da sfocata a nitida. Gli shader sono già compilati prima dell'apertura: si muovono solo camera e uniform.
Con "riduci movimento" del sistema si salta tutto con una dissolvenza.

**Volo del drone e presentazione**: durante le due sequenze la pagina non scorre più (rotella, tocco e tasti di
scorrimento sono bloccati), così lo scroll non interrompe il volo; "Salta" o Esc per uscire.

**Rigori**:
- mentre trascini compaiono sulla porta il **mirino** (dove arriverà il pallone, l'anello si allarga con
  l'imprecisione) e la **barra della potenza** vicino al dito: azzurra, gialla oltre "forte", rossa quando è troppo
  forte e il pallone si alza; la scia del gesto si disegna dal vivo;
- **scia del pallone** in volo, visibile solo quando va veloce;
- **replay al rallentatore** di gol, parate e pali: ogni fotogramma del tiro viene registrato e rivisto a metà
  velocità da una camera bassa a lato della porta, con la scritta "Replay". Nelle tue parate si vede il portiere del
  Napoli (divisa generica scura, non quella ufficiale) nel tuffo che hai fatto;
- **rigore decisivo**: quando un tiro può chiudere la serie lo schermo si scurisce ai bordi a ritmo di battito, si
  sente il battito del cuore e compare la scritta "Rigore decisivo" (a oltranza: "chi sbaglia perde").

### Rosa: etichette e modalità Sposta (dicembre 2026)

Richiesta del committente: "le scritte devono essere con il font, fighe e devono seguire il giocatore, inoltre i
giocatori devi poterli spostare con una modalità".

- **Etichetta del giocatore**: il riquadro bianco che seguiva il mouse è sostituito da un sottopancia da diretta TV.
  Contiene il numero in BE NAPOLI su fondo azzurro, il nome piccolo, il cognome in BE NAPOLI e il ruolo in giallo.
  Si apre a tendina ed è agganciato in 3D sopra la figurina o sopra il busto: lo segue quando la camera gira o
  quando il giocatore viene spostato. Resta dentro lo schermo e la stanghetta punta sempre al giocatore. Il fumetto
  fisso sul busto di McTominay usa la stessa grafica.
- **Modalità Sposta** (pulsante "Sposta" nella barra): trascinando una figurina o un busto, con il mouse o con il
  dito, lo si sposta sul prato mentre la camera resta ferma. Trascinando a destra o a sinistra si va lungo la vista,
  trascinando su o giù il giocatore si allontana o si avvicina. Il giocatore preso si solleva. "In fila" rimette tutti
  al loro posto (la formazione, se è schierata). La modalità si chiude da sola con rigori, presentazione e volo.

### Scheda del giocatore (dicembre 2026)

Richiesta del committente: "non hai fatto la scheda del giocatore".

- Toccando una figurina si apre la **scheda**, un pannello a destra (dal basso su mobile). Intanto la camera vola
  davanti alla carta, che si solleva e resta visibile accanto al pannello. Toccando uno dei due busti 3D si apre il primo
  piano con la stessa scheda.
- Contenuto: foto scontornata davanti al numero gigante, nome, numero, ruolo, data di nascita con età calcolata,
  nazionalità; poi la stagione 2026/2027 con i primi quattro dati in evidenza (i numeri salgono da zero) e gli altri
  in elenco. I dati cambiano per ruolo: per i portieri ci sono parate e gol subiti, per gli altri gol, assist, contrasti.
- Pulsanti "Speaker" e "Coro della curva": riproducono l'annuncio e il coro di quel giocatore (le clip ElevenLabs
  della presentazione). Frecce "precedente/successivo" (anche con i tasti ← →) per scorrere la rosa, Esc per chiudere.
- **Dati**: data di nascita, nazionalità e statistiche sono lette dalle pagine ufficiali
  `https://sscnapoli.it/stagione/rosa/<slug>` il 03/12/2026 e salvate in `rosa.json` (campi `nascita`,
  `nazionalita`, `stats`, più il blocco `schede` con fonte e data). La scheda cita la fonte e la data, e linka la
  pagina ufficiale. Per Pugliese, Contini e Buongiorno la pagina ufficiale non ha statistiche: la scheda lo dice.
  Le statistiche vanno riallineate quando si aggiorna il sito.

### Quindici miglioramenti scelti su venti (dicembre 2026)

Richiesta del committente: "scrivimi 20 miglioramenti che faresti, analizzali a fondo, scartane 5 e procedi con
l'implementazione di tutti e 15".

Implementati:

1. **Busti 3D caricati dopo l'apertura**: i due GLB (8,4 MB) non bloccano più il caricamento (5 passi invece di 7) e si
   scaricano entrando nello stadio.
2. **Posizioni di "Sposta" nel link** (`#pos=31:4.0:6.0,h0:…`): restano dopo un ricaricamento e si condividono; "In fila"
   le azzera.
3. **Figurine che non si compenetrano**: trascinandone una, quelle urtate scivolano via; i busti fanno da ostacolo.
4. **Scheda raggiungibile da link** (`#g=22`), con pulsante "Copia link": la pagina scende allo stadio e apre la scheda.
5. **Cerca giocatore** (pulsante "Cerca" o tasto `/`): per nome o numero, frecce e Invio da tastiera.
6. **Filtro per reparto** nella ricerca: gli altri giocatori si abbassano e sfumano.
7. **Posizione in rosa** per ogni statistica ("3° su 24") e barra sul massimo della rosa. È calcolata sui dati ufficiali
   di `rosa.json`; per palle perse, falli, gol subiti e cartellini non si dà la posizione.
8. **Confronto** con un compagno dello stesso reparto: tabella con il dato migliore segnato.
9. **Figurina da condividere** 1080×1350 (foto, numero, dati, quattro statistiche con posizione, fonte e data):
   condivisione nativa su mobile, download su desktop.
10. **"Rigore" dalla scheda**: il giocatore scelto calcia per primo nella lotteria (`kick.setFirst`).
11. **Piroetta della carta** all'apertura della scheda, che mostra il retro col numero (non con movimento ridotto).
12. **Swipe sulla scheda** su mobile: destra/sinistra per cambiare giocatore, giù sulla foto per chiudere.
13. **Vibrazione** su mobile: presa della figurina, apertura della scheda, gol, parata, palo (non con movimento ridotto).
14. **Accessibilità della scheda**: il fuoco entra sul pulsante di chiusura e torna da dove si era partiti, e il lettore
    di schermo riceve un annuncio.
15. **Guida al primo accesso**: tre suggerimenti, una volta sola (memorizzati nel browser; `?nocoach` li spegne).

Scartati, con il motivo:

- statistiche aggiornate in tempo reale: il sito ufficiale non si legge dal browser (CORS) e il sito è statico senza
  server;
- meteo reale sullo stadio: dipendenza da un'API esterna e costo grafico su mobile, per poco valore narrativo;
- conto alla rovescia alla prossima partita: calendario non presente tra i dati verificati, rischio di date sbagliate;
- due posti a confronto in schermo diviso: doppio render, su mobile scatta; "Cambia posto" copre già il bisogno;
- qualità grafica adattiva al volo: il DPR è già limitato e c'è `?lite`; cambiare risoluzione in corsa sfarfalla.

### Verifiche

- `scripts/check-city.mjs [--only=desktop|mobile]`: titolo e battute animati, annunci speaker decodificati, primo piano del busto, esterno costruito, quartiere di sera, giorno e alba, vista radente
  di notte, volo del drone, coreografia, torce, rigori (un tiro e una parata), zero errori.
- `scripts/check-lineup.mjs [--only=desktop|mobile]`: editor (modulo e cambio), schieramento, presentazione (avvio e
  "Salta"), pass del tifoso 1080×1350, link di sfida e di formazione in arrivo, zero errori.
- `scripts/check-move.mjs [--only=desktop|mobile]`: etichetta in BE NAPOLI agganciata alla figurina, modalità Sposta
  (trascinamento con mouse e touch, camera ferma, etichetta che segue), "In fila", scheda del giocatore (dati,
  figurina visibile accanto al pannello, successivo, Esc), zero errori.
- `scripts/check-extra.mjs [--only=desktop|mobile]`: i quindici miglioramenti (busti su richiesta, guida, ricerca e
  filtro, posizione in rosa, fuoco, link della scheda, confronto, figurina PNG, piroetta, swipe, rigore dalla scheda,
  posizioni ripristinate e salvate nel link, collisioni, pass con lo schieramento e link con `pos=`), zero errori.

## Stato e note

- Stato: pubblicato su Netlify il 02/12/2026 (deploy `ready`), URL https://stadio-maradona-3d-concept.netlify.app. `"lab": false` in `sites.json`: non è nel portfolio.
- Test remoto (`test-sites.mjs --remote`): non eseguito, perché l'host non è raggiungibile dalla rete della sessione di sviluppo. Stato del deploy verificato tramite l'API di Netlify.
- Autovalutazione: la vista dal posto restituisce in modo convincente distanza, altezza e angolo sul campo. I limiti
  veri sono quelli dichiarati: contorno e confini dei settori stimati, numerazione indicativa, terzo anello e facciata semplificati.
  La parte più preziosa da aggiungere è la piantina ufficiale.
