# Collection Vol. 09: il rifacimento dei venti

## Prompt del committente (testuale, 27/12/2026)

> controlla gli ultimi 20 siti su netlify, cerca di capire se a parte assoumanoidi e humaniide, tutti gli altri se li puoi migliorare drasticamente, sono dei siti basic che mi metto vergogna di fare vedere... dai per favore rifall8 meglio tutto e 20

> secondo me se utilizzi muse, che costa .25 a foto e 10 crediti per 10 secondi di video, con 500 totali se già molto largo

Siti: `meriggio nerofumo veglia testadura albora quattrogambe borbotta sorsata rimbombo lastra timpano tintaunita corsia sordina
montezucchero cerachiara montamondo cartafitta voltastella teatrocorvino`. Stesso nome, stesso indirizzo Netlify, sito nuovo.

## Perché quelli di prima sembravano basic

1. Tutti la stessa pagina: menu in alto, un oggetto, due righe in basso a sinistra, un campo email in basso a destra.
2. Prodotti disegnati in codice: plastica finta, luce finta. Nessuna foto, nessuna persona, nessun posto.
3. Quattro frasi in tutto. Non era il sito di un'azienda, era la prova di un effetto.
4. Niente da scoprire dopo il primo gesto.

## Cosa cambia

- **Fotografia vera nell'aspetto**: ogni sito ha una quindicina di foto Muse Image 2.0 (2736 × 1536) e uno o due video Muse Video 2.0.
- **Stessa inquadratura, stato diverso.** Muse modifica una foto lasciando tutto il resto allineato al pixel: lampada spenta e accesa, casco e
  volto, telefono chiuso e trasparente. È la materia prima degli effetti: due foto allineate più uno shader valgono più di qualsiasi modello 3D.
- **Video a fotogrammi**: i video diventano sequenze di immagini su canvas, comandate da scroll, trascinamento o pressione.
- **Un gesto che resta in mente**, diverso in ogni sito, che spiega il prodotto.
- **Un sito intero**: dopo l'effetto ci sono dettagli, uso nella vita vera, materiali, scelta, domande, contatto.

Restano validi i gusti del committente: fondi pieni, pochi effetti precisi, titoli brevi, menu di sole parole, interfaccia di oggi.
Niente allegorie, cornici, schede tutte uguali, decorazioni, grafica anni Ottanta. E la regola dei tre secondi (`docs/BRIEF.md` §13).

## Regole comuni

- Marchi di fantasia: nessun prezzo, premio, recensione, cliente, indirizzo, certificazione o misura tecnica spacciati per veri.
  Nel piede: «<Nome> è un marchio di fantasia. Le immagini sono generate. Il modulo è una prova e non invia nulla.» `noindex` sempre.
- Nessun collegamento al portfolio o agli altri siti.
- Generazione: **solo** `muse_image_2_0` (`resolution: "2k"`, 0,25 crediti) e `muse_video_2_0` (1 credito al secondo, 720p). Vince sulla regola
  generale MAGI-2 perché l'ha chiesto il committente. Tetto complessivo **500 crediti**; ogni gruppo ha il suo tetto e non lo supera mai.
- Video in piano sequenza, muti, senza testo, passati da `scripts/check-video.sh` e guardati sul provino.
- Suoni: sintetizzati con WebAudio oppure Envato con licenza; mai generati. Partono solo dopo un gesto e si spengono con un pulsante.
- Un carattere per sito, ospitato in `fonts/` (OFL). Venti siti, venti caratteri, venti impaginazioni. In fila non devono sembrare parenti.

## Come si chiamano i media

`raw/<slug>/` originali (non in git) · `sites/<slug>/media/` file finali.
`kv` = immagine chiave. `=kv` = modifica allineata al pixel alla chiave (si chiede sempre «same exact camera, framing, pixel-aligned»).
Dal kv in poi ogni foto dello stesso prodotto usa il kv come `image_references`, così il prodotto resta identico.
`kvp` = la stessa scena ricomposta in verticale 9:16 per il telefono.

---

## Le schede

### 1. meriggio · occhiali da sole
**Frase**: «Occhiali da sole in acetato, con lenti che tolgono il riflesso.» **Carattere**: Ysabeau. **Tinte**: intonaco `#E9DCC6`, cobalto `#0B3F9E`, ambra `#C4701E`, inchiostro `#1B130C`.
**Gesto**: «Togli il riflesso». Mare pieno di riverbero; trascini gli occhiali sull'acqua e dentro le lenti il riflesso sparisce: si vede il fondale.
**Racconto**: lo scroll è il sole. Apertura con l'ombra degli occhiali che gira sul muro dalle otto a sera (video). Poi il mare e il gesto, le quattro montature
(l'ombra e il riflesso colorato cambiano con la lente), l'acetato da lastra a montatura, chi li porta, come si puliscono e si regolano, dove provarli.
**Impaginazione**: rivista di moda estiva: foto grandi al vivo, colonne strette, testi piccoli accanto alle foto, molto intonaco vuoto.
**Media**: kv (fatto: `347ee183-e9ee-4bc4-b063-6c06aa048730`), kvp, video `ombra` 10 s (camera ferma, il sole attraversa il cielo, ombra e luce ambrata ruotano sul muro, cielo dal mattino al cobalto al
tramonto), `mare` (acqua bassa sugli scogli vista dall'alto in diagonale, riverbero bianco accecante), `mare-chiaro` (=mare, senza riverbero: fondale, ricci, sassi, un nuotatore), `fronte`
(occhiali di fronte su fondo bianco, lenti riempite di verde puro per lo scontorno), tre `=kv`: montatura nera lente fumo, miele lente verde, salvia lente rosa (cambia anche la luce proiettata),
`lastre` (lastre di acetato grezzo impilate), `cerniera` macro, `uomo` sui sessanta a tavola in terrazza, `donna` in barca controluce, `tasca` (occhiali nella tasca di una camicia di lino),
video `testa` 6 s (la donna gira la testa, il sole attraversa la lente).

### 2. nerofumo · macchina fotografica a pellicola
**Frase**: «Una macchina a pellicola per chi fotografa di notte.» **Carattere**: Schibsted Grotesk. **Tinte**: nero `#0A0706`, rosso camera oscura `#FF2A12`, argento `#C9C4BC`.
**Gesto**: «Scatta». Un mirino vero su una strada di notte: sposti l'inquadratura, giri i due anelli (diaframma, tempo) e la foto cambia davvero; premi, l'otturatore scatta e la stampa affiora nella
bacinella sotto la luce rossa. Fino a sei scatti riempiono il tuo provino a contatto.
**Racconto**: la macchina esce dal fumo (video), le lenti in fila, il diaframma che si chiude (video), la strada e il gesto, la camera oscura col provino, le notti degli altri (galleria), i comandi visti
dall'alto, rullino e cura, avviso.
**Impaginazione**: un rullino da dodici pose: sezioni numerate come fotogrammi, bande nere, foto grandi, tutto rosso quando si stampa.
**Media**: kv (fatto: `bad672f8-595a-4c57-b8ce-79aafff25ef6`), kvp, video `fumo` 8 s (il fumo si dirada piano e la macchina appare, il riflesso rosso si accende nella lente), video `iride` 6 s (macro frontale
dell'obiettivo, le lamelle del diaframma si chiudono e si riaprono), `strada` (via di città italiana di notte dopo la pioggia, insegne sfocate senza scritte, un tram, passanti, tutto a fuoco),
`strada-mossa` (=strada, tempo lungo: scie di luce, passanti fantasma), `strada-aperta` (=strada, diaframma tutto aperto: a fuoco solo una persona vicina), `lenti` (gruppi ottici in fila, sospesi),
`comandi` (vista dall'alto delle ghiere, senza numeri), `mano`, `vasca` (bacinella di sviluppo sotto luce rossa con un foglio bianco), `rullino` macro, sei foto notturne in bianco e nero sgranate
(`n1`…`n6`: concerto, molo, bar, cane, scala, coppia di spalle).

### 3. veglia · anello per il sonno
**Frase**: «Un anello che segue il sonno, dal tramonto alla sveglia.» **Carattere**: Albert Sans. **Tinte**: indaco `#11163A`, notte `#0A0D24`, alba `#FFC9A3`, luce verde `#49E08A` solo per i sensori.
**Gesto**: «Appoggia il dito»: tenendo premuto parte un battito; la luce verde pulsa sotto il dito, un'onda attraversa lo schermo, la pagina respira con te (4 secondi dentro, 4 fuori).
**Racconto**: una notte sola dalle 23:00 alle 7:00. L'ora in alto corre con lo scroll e la luce della pagina passa dall'indaco all'alba; una linea del sonno si disegna lungo tutta la pagina. Mano nel sonno
(video), dentro l'anello, le tre fasi, il battito, cosa trovi al mattino (schermata HTML), le finiture, la giornata con l'anello, domande, avviso.
**Impaginazione**: una colonna lunga come la notte, testi piccoli allineati all'ora, foto che emergono dal buio con maschere morbide.
**Media**: kv (fatto: `f3aed92e-b4b5-4a17-a535-35410edf9fb5`), kvp, video `notte` 10 s (camera ferma sulla mano del kv: la luce della finestra passa da luna ad alba, le dita si muovono appena), video `giro` 6 s (macro
dell'anello che ruota su fondo indaco, sensori verdi all'interno), `dentro` macro dell'interno con i tre sensori accesi, `strati` (tre anelli concentrici separati: oro, circuito flessibile, resina),
`finitura-acciaio` e `finitura-nera` (=dentro o =ritratto dell'anello su pietra: prima si crea `pietra`), `pietra`, `stanza-notte` e `stanza-alba` (camera da letto, coppia allineata),
`acqua` (mani sotto il rubinetto), `caffe` (mano con tazza all'alba), `piattino` (anello sul comodino accanto a un libro).

### 4. testadura · casco integrale
**Frase**: «Caschi integrali da strada. Leggeri fuori, morbidi dentro.» **Carattere**: Hubot Sans. **Tinte**: lime `#C2E000`, nero, blu visiera; ogni edizione ha il suo fondo.
**Gesto**: passi il dito sul volto e il casco compare, liquido; con «Chi c'è sotto» lo fai su quattro persone diverse.
**Racconto**: volto e casco (liquido), la rotazione a 360° da trascinare (video), la città nella visiera (video), il casco tagliato a metà che si apre con lo scroll, visiera chiara / scura / alzata, chi c'è
sotto, le edizioni monocolore, taglia con il metro da sarto, cura, avviso.
**Impaginazione**: campagna di moda sportiva: titoli enormi solo due volte, resto piccolo; fondi pieni che cambiano di netto.
**Media**: kv (fatto: `0c34bda0-ff78-43ea-bc0c-b00c61adfa61`), `volto` (fatto, =kv: `e28da3ac-d6e2-4c98-b5e8-23de217b3e52`), video `giro` 8 s (il casco da solo fa un giro completo esatto di 360° su lime, camera ferma, velocità costante),
video `visiera` 8 s (primissimo piano della visiera a specchio, la città di notte ci scorre sopra), `lato` (profilo del casco), `sezione` (=lato, tagliato a metà: guscio, polistirolo, spugna, tessuto),
`alzata` e `chiara` (=kv: visiera alzata con gli occhi della donna, visiera trasparente), tre coppie allineate casco/volto con altre persone e altri fondi pieni: `p1` uomo sui settanta barba bianca fondo
arancio casco arancio, `p2` ragazzo riccioli fondo blu casco blu, `p3` donna sui cinquanta capelli grigi corti fondo rosa casco rosa, `interno` macro del tessuto, `strada` (moto ferma al semaforo, notte).

### 5. albora · lampade
**Frase**: «Lampade per la casa. Accendile.» **Carattere**: Instrument Sans. **Tinte**: blu notte `#0B1020`, rosa `#F27A9B`, luce `#FFD9A0`.
**Gesto**: la stanza è spenta. Tiri i cordini e ogni lampada si accende davvero nella foto; intensità e calore si regolano. Luce sommata in lineare: base + (accesa − spenta) × quantità.
**Racconto**: stanza spenta con tre cordini, accendi tutto; la mano che tira il filo (video); dentro la lampada (video dell'esploso); tre lampade tre stanze (letto, cucina, scrivania, ognuna spenta/accesa);
le tinte; materiali e lampadina; avviso. In fondo la stanza si rispegne.
**Impaginazione**: il testo è leggibile solo dove c'è luce: le scritte prendono il colore e l'intensità della lampada accesa più vicina (con contrasto minimo garantito).
**Media**: kv = `spenta` (fatto: `c207f5fa-a1dc-4c18-8a84-0c91104ba8c2`), `accesa-tavolo` (fatto, =kv: `57e9a782-828b-455d-b467-6e93e02ed129`), `accesa-arco` (=kv, solo la lampada ad arco), `accesa-parete` (=kv, solo la sfera opalina), video `filo` 8 s (macro della
lampada rosa nel buio, una mano tira il cordino, la luce si accende e oscilla piano), video `esploso` 6 s (lampada rosa su fondo rosa che si apre in pezzi in verticale), `tavolo` (ritratto lampada rosa su
rosa), tre `=tavolo` in verde bosco su verde, crema su crema, blu su blu, coppie spenta/accesa: `letto`, `cucina`, `scrivania`, `cordino` macro, `smalto` macro.

### 6. quattrogambe · sedia
**Frase**: «Una sedia sola, per tutte le stanze.» **Carattere**: Bricolage Grotesque. **Tinte**: pomodoro `#E8321F` e quelle dei mondi.
**Gesto**: la sedia resta ferma al centro dello schermo; con lo scroll (o trascinando) il mondo intorno cambia, mai la sedia. La scritta gigante passa dietro la sedia e davanti al mondo.
**Racconto**: rosso su rosso; otto stanze; la pila che cresce (video); un giro completo da trascinare (video); i dettagli (bordo, piedino, sotto); i colori; una fila in mensa; ordina per quante persone.
**Impaginazione**: un solo asse centrale, testo minuscolo ai lati, una scritta enorme.
**Media**: kv (fatto: `b23ec53e-9abf-4403-97ee-d4c2c9239be4`), `terrazza` (fatto, =kv: `84b6185d-5657-4772-91cf-69e099af2fdd`), altri `=kv` con la sedia immobile: `scuola` (aula vuota), `cucina` (notte, frigo aperto), `teatro` (palco vuoto, un faro), `lavanderia`,
`museo` (sala con quadri astratti), `neve` (campo innevato), `spiaggia` (bassa marea all'alba), video `pila` 8 s (cinque sedie di cinque colori scendono una alla volta e si impilano, fondo rosso), video `giro` 8 s
(rotazione completa 360° su rosso, camera ferma), `bordo`, `piedino`, `sotto` macro, `mensa` (lunga fila di sedie colorate).

### 7. borbotta · macchina da caffè
**Frase**: «Macchina espresso da casa, con la leva vera.» **Carattere**: Parkinsans. **Tinte**: burro `#F4B92E`, caffè `#2A140A`, crema `#F3E3C3`.
**Gesto**: tieni premuto e il caffè scende (video comandato dalla pressione); lasci e sai cosa hai fatto: ristretto, espresso, lungo, bruciato, con la tazza vista dall'alto.
**Racconto**: la finestra che si allarga sulla macchina (clip 8 del committente), l'estrazione, i quattro risultati, macina-pressa-aggancia in tre foto, il latte che gira (video), dettagli (manometro senza
numeri, leva, vaschetta), le tinte, la domenica mattina in cucina, pulizia, avviso.
**Impaginazione**: come il piano di una cucina: blocchi pieni burro e caffè a incastro, foto al vivo nei blocchi, testo tondo e corto.
**Media**: `kvm` macchina intera di fronte tre quarti burro su burro (nuova chiave del prodotto), kvp, `estrazione` (fatto: `85092482-c74e-448d-8108-9307a795c2f9`, stile di riferimento della macro), video `estrazione` 10 s (tazza vuota sotto il doppio beccuccio,
prime gocce scure, poi due fili tigrati, la tazza si riempie di crema, camera ferma), video `latte` 8 s (dall'alto, latte montato versato in tazza che disegna una foglia), tazza dall'alto in quattro stati
allineati: `t-ristretto`, `t-espresso`, `t-lungo`, `t-bruciato`, tre `=kvm` in pomodoro, salvia, panna (macchina e fondo stesso colore), `manometro`, `leva`, `macina`, `pressa`, `aggancia`, `cucina` (vissuta, mattina).

### 8. sorsata · borraccia
**Frase**: «Borraccia d'acciaio che si smonta e si lava tutta.» **Carattere**: Figtree. **Tinte**: vermiglio `#F0260F`, cobalto `#1740C9`, bosco `#0E6B4E`, prugna `#6B1A52`.
**Gesto**: «Riempila»: tieni premuto e l'acqua sale in tutta la pagina, con onde e rifrazione; la borraccia galleggia.
**Racconto**: una borraccia sola cade per tutta la pagina davanti ai testi, girando, e cambia colore esattamente sulla linea fra due sezioni. Schizzo d'apertura, doppia parete (coppia allineata), tuffo
sott'acqua (video), riempila, smontata, scrivi il nome (testo vero inciso), con te tutto il giorno, cura, avviso.
**Impaginazione**: fasce di colore pieno a tutta altezza, testo spezzato ai due lati della borraccia.
**Media**: kv (fatto: `4c61819a-b8dd-4bed-81fb-a69d69fa69ee`), kvp, video `giro` 8 s (la borraccia blu su **verde puro uniforme** da scontornare, fa un giro completo inclinata), video `tuffo` 8 s (sott'acqua: la borraccia entra, bolle, risale), `intera` (in
piedi, blu su blu), `sezione` (=intera, tagliata a metà: doppia parete, vuoto, acqua e ghiaccio), `pezzi` (smontata in fila), `fontana` (riempita a una fontanella di strada), `montagna` (brina sulla borraccia
all'alba), `zaino`, `scrivania`, `lavaggio` (pezzi nello scolapiatti), `tappo` macro.

### 9. rimbombo · cassa portatile
**Frase**: «Cassa portatile per chi suona all'aperto.» **Carattere**: Familjen Grotesk. **Tinte**: arancio `#F0651E`, prato `#3E5A23`, notte `#0E1626`, crema `#F2E7CF`.
**Gesto**: tocchi i coni (o i tasti) e suoni: ogni colpo di cassa apre un anello nell'erba della foto. Quattro suoni, un ritmo che puoi registrare e lasciare andare.
**Racconto**: prato al tramonto; con lo scroll scende la notte nella stessa inquadratura; il cono che salta con la farina (video); l'erba dall'alto (video); smontata; dove portarla; comandi; batteria e
maniglia; avviso di notte con le lucciole.
**Impaginazione**: panorama unico: la foto riempie sempre lo schermo, l'interfaccia è una fila di quattro tasti grandi in basso, come su uno strumento.
**Media**: kv (fatto: `c9a2f8c0-703c-4678-8964-a8f279e2c688`), kvp, `notte` (=kv, notte con lucciole e luce calda), `alba` (=kv, alba con nebbia), video `cono` 8 s (macro frontale del cono crema che pompa, farina bianca che salta, rallentatore), video `prato` 8 s (dall'alto a
piombo: cassa piccola al centro, anelli concentrici si allargano nell'erba alta), `chiusa` (di fronte su arancio), `aperta` (=chiusa, frontale tolto: coni, bobine, batteria, circuito), `spiaggia`, `cortile` (festa
in un cortile di città), `bici` (sul portapacchi), `maniglia` macro, `manopole` macro senza scritte.

### 10. lastra · telefono
**Frase**: «Un telefono bello anche dentro.» **Carattere**: Geist. **Tinte**: oltremare `#0A22D6`, nero, bianco; ogni edizione il suo fondo.
**Gesto**: la lama di luce: la muovi con il dito e da un lato il telefono è chiuso, dall'altro trasparente.
**Racconto**: lama (coppia allineata), si apre a strati (video), dentro l'obiettivo fino al sensore (video), la stessa piazza a mezzogiorno e a mezzanotte, il bordo, lo schermo acceso con ora vera (HTML sopra la foto),
si ripara (vite dopo vite), le edizioni monocolore, avviso.
**Impaginazione**: diagonale: foto e testi seguono l'inclinazione del telefono solo nel movimento, testi dritti; molto vuoto.
**Media**: kv (fatto: `f697d6bf-03b2-4394-aadb-166e937ce94a`), `dentro` (fatto, =kv: `5986d78a-031a-490e-b783-02b32e951186`), kvp, `dentrop` (=kvp trasparente), video `strati` 8 s (il telefono si apre in strati sospesi, camera ferma, oltremare), video `obiettivo` 8 s (la camera
entra nell'obiettivo, attraversa le lenti, arriva al sensore iridescente), tre `=kv` monocolore: corallo, bosco, sabbia, `fronte` (schermo nero spento frontale per l'interfaccia HTML), `piazza-giorno` e
`piazza-notte` (coppia allineata), `bordo` macro, `lenti` macro, `banco` (telefono aperto sul banco di chi ripara, pinzette), `mano` (in mano di notte, luce sul volto fuori fuoco).

### 11. timpano · auricolari
**Frase**: «Auricolari con una membrana di rame.» **Carattere**: Mona Sans. **Tinte**: smeraldo `#057A58`, rame `#B8693A`, nero.
**Gesto**: «Fai suonare il rame»: trascini la frequenza e la sabbia sul disco si dispone nelle figure di Chladni (particelle WebGL), con il tono vero.
**Racconto**: i pezzi in fila che si montano con lo scroll (video fatto), il disco e il gesto, la membrana da vicino (video), chi li porta, la custodia che si apre (coppia o video), le tinte, pioggia/treno/sonno, cura, avviso.
**Impaginazione**: asse orizzontale: tutto corre lungo la linea dei pezzi; nomi dei pezzi come didascalie attaccate alla linea.
**Media**: kv `pezzi` (fatto: `02e10e9a-7c37-4e88-9f37-24a0c0c67be1`), video `monta` 6 s (fatto: `89017d86-d295-43e4-841f-eb2f68204067`), `chiuso` (auricolare intero, tre quarti, smeraldo su smeraldo), kvp, video `membrana` 8 s (macro del disco di rame che vibra, sabbia fine che si ordina in un disegno), `disco` (disco di
rame spazzolato dall'alto, vuoto, fondo smeraldo), `custodia-chiusa` e `custodia-aperta` (coppia allineata), tre `=chiuso`: corallo, notte, sabbia, `orecchio` (macro di profilo di una persona con l'auricolare), `pioggia`,
`treno`, `sonno`, `bobina` macro.

### 12. tintaunita · sneaker
**Frase**: «Sneaker di tela di un colore solo.» **Carattere**: Wix Madefor Display. **Tinte**: dieci, scelte dal visitatore; tutto il sito, foto e video compresi, prende quella tinta (ricolorazione nello shader).
**Gesto**: «Immergi»: trascini la scarpa bianca giù nella vasca di tinta e la tiri su colorata, che gocciola (video comandato dal trascinamento).
**Racconto**: scoppio di pigmento (video fatto), immergi, i cinque pezzi, la tela da vicino, il piede che cammina, lo scaffale delle dieci tinte, il tuo numero, come si lava, avviso.
**Impaginazione**: il colore è l'interfaccia: niente pulsanti colorati, solo campi pieni; barra delle tinte sempre in basso.
**Media**: kv (fatto: `4e677226-373a-4e2b-95de-8b8397bec7a4`), video `polvere` 6 s (fatto: `8d11f398-dddf-4c15-8e98-ad6c6b83bc30`), kvp, video `vasca` 8 s (scarpa bianca calata in una vasca di tinta rosa lucida e tirata su rosa, gocciola; camera ferma; fondo rosa), tutte rosa su rosa: `lato`, `alto`, `suola`,
`tela` macro, `lacci` macro, `pezzi` (smontata: lacci, linguetta, tomaia, soletta, suola), `passo` (gambe che camminano, vestiti rosa), `paio`, `scaffale` (dieci scarpe in dieci tinte), `lavaggio`.

### 13. corsia · trolley da cabina
**Frase**: «Il trolley da cabina che giri con un dito.» **Carattere**: Rethink Sans. **Tinte**: giallo `#FFC21A` e quelle delle tappe.
**Gesto**: «Fai la valigia»: valigia aperta vista dall'alto, trascini dentro gli oggetti; lo spazio si riempie e la valigia si chiude.
**Racconto**: scorrimento orizzontale. Il trolley resta in scena di profilo e rotola; il mondo passa: ingresso di casa, vicolo di ciottoli, binario, aeroporto, corridoio d'albergo. Poi giralo (video), fai la valigia,
si apre (video), ruote e maniglia, tinte, ordina.
**Impaginazione**: una striscia lunga; in verticale sul telefono la striscia resta orizzontale e si trascina.
**Media**: `kv` trolley giallo tre quarti su giallo, `lato` (profilo esatto su verde puro da scontornare), video `giro` 8 s (rotazione completa 360° su giallo), cinque ambienti 21:9 visti di lato, altezza occhi bassa, stesso orizzonte
e pavimento alla stessa quota: `casa`, `vicolo`, `binario`, `aeroporto`, `albergo`, `aperta` (valigia aperta vuota dall'alto su giallo), `oggetti1` e `oggetti2` (dodici oggetti da viaggio ordinati dall'alto su bianco puro, ben
separati, da scontornare), video `chiude` 6 s (la valigia piena dall'alto si chiude), `ruote`, `maniglia` macro, `cappelliera` (nella cappelliera di un aereo), `kvp`.

### 14. sordina · cuffie
**Frase**: «Cuffie che spengono il rumore.» **Carattere**: Host Grotesk. **Tinte**: corallo `#FF5533`, glicine `#B79CF2`, lime `#CDEB3C`, bianco silenzio `#F4F2EE`.
**Gesto**: «Tieni premuto»: una persona con le cuffie in mezzo alla folla; premi e la folla si dissolve, la città resta vuota, il suono si spegne. Lasci e torna tutto.
**Racconto**: la folla (coppia allineata + video), metropolitana / ufficio / aereo (tre coppie da silenziare), cuffie a pezzi (video), padiglione e cerniera, le tinte monocolore, trasparenza (quanto mondo vuoi: cursore), prova, domande.
**Impaginazione**: due stati di pagina: rumore (testi fitti, immagini piene) e silenzio (quasi vuoto). Il cursore del silenzio resta sempre in basso e agisce su tutto il sito.
**Media**: `folla` (persona di fronte, ferma, cuffie corallo, folla mossa intorno, incrocio di città, mattina), `vuota` (=folla, stessa persona, nessun altro), kvp e `vuotap` (coppia verticale), video `folla` 8 s (camera ferma, persona immobile,
folla che scorre veloce), coppie `metro`/`metro-vuota`, `ufficio`/`ufficio-vuoto`, `aereo`/`aereo-vuoto`, `corallo` (cuffie corallo su corallo), due `=corallo`: glicine, lime, video `pezzi` 8 s (le cuffie corallo si aprono in
pezzi e si richiudono), `padiglione` macro, `cerniera` macro, `borsa`.

### 15. montezucchero · pasticceria
**Frase**: «Torte su misura per compleanni, matrimoni e feste.» **Carattere**: Afacad. **Tinte**: un fondo per torta (viola, limone, pistacchio, amarena, cacao, cielo).
**Gesto**: «Taglia»: trascini il coltello su ogni torta e vedi com'è fatta dentro (coppie allineate intera / tagliata).
**Racconto**: glassa a specchio che cola (video), sei torte da tagliare, la fetta che esce (video), componi la tua (piani, crema, decorazione, persone: si tengono il conto delle porzioni e i dati di oggi), il laboratorio, ordina.
**Impaginazione**: vetrina: ogni torta occupa lo schermo sul suo colore, nome piccolo, un filo per il taglio.
**Media**: sei torte intere su fondo pieno dello stesso tono e sei `=` tagliate a metà di netto con l'interno in vista: `limone` (meringa), `pistacchio` (lamponi), `cacao` (glassa specchio), `fragola` (panna e fragole), `nozze` (tre piani, fiori
bianchi), `viola` (mirtillo, glassa lilla), kvp, video `glassa` 8 s (glassa viola lucida versata su una torta, scende sui lati, fondo viola), video `fetta` 8 s (coltello che taglia ed estrae una fetta a strati), `mani` (sac à poche),
`banco` (laboratorio vissuto), `scatola`. Per «componi» si riusano le foto con licenza già in `media/torte/`.

### 16. cerachiara · apicoltura
**Frase**: «Miele di quattro fiori. Lo compri in vasetto o adotti un'arnia.» **Carattere**: Belleza per i titoli (già del sito), testi in Ysabeau Office o simile. **Tinte**: lavanda `#CDC5F1`, prugna `#2B1A3D`, miele `#E8941A`.
**Gesto**: resta «Fallo colare» con lo shader del miele (`miele.js`), rifatto più grande e più bello; il miele è anche il passaggio fra le sezioni.
**Racconto**: colata d'apertura (video), l'arnia si apre e sale un telaino vero con le api (video), i quattro mieli con il loro campo (foto a tutto schermo), fallo colare, un anno in apiario, adotta un'arnia (nome sulla targhetta), domande.
**Media**: `kv` (cucchiaio di legno e colata densa su lavanda), kvp, video `colata` 8 s (miele denso che scende dal cucchiaio e fa le pieghe, macro, fondo lavanda), video `arnia` 10 s (mani con guanti alzano il coperchio, un telaino pieno
di api e miele sale verso la camera, luce di mattina), quattro vasetti in controluce allineati fra loro, cambia solo il miele: `trifoglio`, `lavanda`, `millefiori`, `melata`, quattro campi: `c-trifoglio`, `c-lavanda`, `c-millefiori`,
`c-bosco`, `favo` macro, `ape` macro su fiore, `apiario` (arnie colorate in un prato), `mani` (smielatura).

### 17. montamondo · monumenti in miniatura
**Frase**: «Cinque monumenti in miniatura che si montano scorrendo.» **Carattere**: Archivo (già del sito). **Tinte**: bianco e un colore per monumento (rosso ferro, ocra, blu, rosa, verde acqua).
**Gesto**: lo scroll monta, «tieni premuto» smonta; poi «accendi la notte»: la stessa miniatura con le finestre illuminate.
**Racconto**: apertura con i cinque sul tavolo, un cantiere per monumento (video) con altezza e dati verificati di oggi, da vicino (dettagli e persone minuscole), giorno e notte (coppia allineata), i cinque insieme, fonti.
**Media**: `kv` (i cinque plastici insieme su bianco), kvp, per ognuno di `eiffel colosseo tower taj opera`: foto finita su bianco, `=` di notte (fondo blu scuro, luci accese), macro di un dettaglio con omini, video 5 s (il plastico si
costruisce da terra fino in cima, camera ferma, fondo bianco, parte da basetta vuota). Materiali: metallo rosso, travertino ocra, ferro blu, marmo rosa, ceramica verde acqua. Tetto di spesa di questo sito: 32 crediti.

### 18. cartafitta · legatoria
**Frase**: «Quaderni e libri cuciti a mano, uno per uno.» **Carattere**: Alegreya Sans (già del sito, da verificare) o simile umanista. **Tinte**: pesca `#FFB08A`, blu tela `#2338C8`, inchiostro `#151833`, lime `#A5E01E`.
**Gesto**: «Marmorizza la tua copertina»: vasca d'acqua in WebGL (fluido), fai cadere gocce d'inchiostro, passi il pettine, appoggi il foglio e lo sollevi: diventa la copertina del tuo quaderno.
**Racconto**: libro che si apre a ventaglio (video), sfoglia (resta il voltapagina esistente se regge, con foto nuove), la vasca e il gesto, il quaderno finito, ago e filo (video), restauro, scatole, corsi, chiedi.
**Media**: `kv` (quaderno cucito a vista, tela blu, fili colorati, su pesca), kvp, video `ventaglio` 8 s (il libro si apre e le pagine colorate scorrono a ventaglio), video `cucitura` 8 s (macro ago e filo lime che entra nei fascicoli),
`bianco` (quaderno chiuso di fronte con copertina bianca liscia, per metterci la carta marmorizzata), `marmo` macro di carta marmorizzata, `pettine` (mani e vasca), `strumenti`, `carte` (pila di fogli colorati), `restauro` e
`restauro-dopo` (coppia allineata: libro rovinato / restaurato), `scatole`, `banco`, `scaffale`.

### 19. voltastella · planetario
**Frase**: «Planetario: spettacoli sotto la cupola, scuole e serate al telescopio.» **Carattere**: Jost o quello del sito se regge. **Tinte**: notte `#070B16`, ottone `#D9A95B`, tramonto.
**Gesto**: resta «unisci le stelle», reso fisico: tracci la linea con il dito e la figura si accende nel cielo; in più si trascina il cielo intero.
**Racconto**: la sala si spegne e la cupola si apre (coppia allineata + video), unisci le stelle, volo fra gli anelli di Saturno (video), la serata al telescopio (oculare che mette a fuoco), spettacoli, scuole, prenota.
**Media**: `sala-luci` e `sala-buio` (coppia allineata: cupola con pubblico, luci accese / Via Lattea proiettata), kvp, video `cupola` 8 s (dalla poltrona, la cupola si riempie di stelle, camera che sale piano), video `saturno` 10 s (volo radente
sopra e dentro gli anelli), `luna`, `giove`, `saturno` ritratti su nero, `proiettore` macro, `classe` (bambini col naso in su), `telescopio` (sera, persone), `oculare` (vista dentro l'oculare), `esterno` (edificio al crepuscolo).

### 20. teatrocorvino · teatro
**Frase**: «Il teatro con prosa, danza e spettacoli per bambini.» **Carattere**: quello del sito (da verificare). **Tinte**: velluto blu `#1B2BD0`, sipario, oro caldo; ogni spettacolo il suo colore.
**Gesto**: trascini il sipario; dietro, lo stesso palco con cinque scenografie diverse (foto allineate) che cambiano a vista.
**Racconto**: sipario vero (video comandato dal trascinamento), il corvo in scena, cinque spettacoli sullo stesso palco, scegli la poltrona e vedi da lì (tre viste), dietro le quinte, abbonamento, biglietteria.
**Media**: `palco` (palco vuoto, sipario aperto, platea vista di spalle), cinque `=palco`: `s1` salotto sotto la pioggia, `s2` bosco di carta con luna, `s3` due sedie e un tavolo in un fascio di luce, `s4` mare di onde dipinte con balena di
legno, `s5` fondale rosso con fili sospesi per la danza, kvp, video `sipario` 8 s (sipario di velluto blu chiuso che si apre lentamente ai due lati e scopre il palco illuminato, camera ferma), video `corvo` 8 s (un corvo entra in volo e si posa su una
sedia al centro del palco), `vista-platea`, `vista-palco`, `vista-loggione`, `corde` (graticcia), `trucco` (camerino), `sartoria`, `foyer`.
