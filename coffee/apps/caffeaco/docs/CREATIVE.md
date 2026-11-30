# Caffè ACO — THE COFFEE VOYAGE · creative brief

![moodboard](moodboard.jpg)

## Insight
Il brief chiede "un viaggio cinematografico dal porto di Genova alla tazzina" e impone di verificare il legame con Genova.
La verifica ha dato il miglior regalo possibile: **il legame esiste ed è biografico**. Il fondatore, Stefano "Nino" Carosio, negli
anni '30 passava le estati a Genova dai cugini e lì scoprì la torrefazione: il porto, le navi "da mondi lontani", i sacchi di iuta
impilati, i chicchi verdi che diventano marroni, l'espresso che scende dalla macchina. **I sei beat dello storyboard del committente
coincidono con le frasi del racconto ufficiale dell'azienda.** Il film non racconta una filiera commerciale (non documentata):
racconta il ricordo che ha generato la torrefazione di Ovada nel 1983.

## Concept
**The Coffee Voyage — il diario di bordo di un sogno.** L'esperienza è un documentario marittimo che diventa luce di torrefazione:
si parte all'alba, nella nebbia fredda del porto, si segue un sacco di iuta, si entra in torrefazione e la luce vira dal blu (5600 K)
all'ambra (3200 K), fino alla tazzina e ai pack ufficiali. Ogni didascalia è una frase del brand, annotata come in un logbook.

## Direzione artistica
- **Cinematografia**: documentario marittimo, luce naturale fredda → calda; nebbia, gru, acciaio bagnato, cime, iuta.
- **Grafica**: carta nautica e diario di bordo — linee batimetriche sottili, rotta tratteggiata (pianificata) e rotta piena (percorsa),
  waypoint numerati, timbri ad inchiostro ruggine, coordinate in mono, timecode del film.
- **Prodotto come segnaletica**: i colori dei pack reali (Bar cremisi, Extrabar rame, 100% Arabica oro, Decaffeinato azzurro)
  diventano le bandiere dei "colli" del manifesto di carico; il marrone del logo ACO chiude le CTA.
- **Tipografia**: Archivo (grotesk tecnico con asse di larghezza: espanso nei titoli, condensato nella citazione finale) +
  IBM Plex Mono per coordinate, tappe e note da logbook.

## Momenti cinematici (≥ 3)
1. **Partenza** — hero pinnata (≈ 6,5 schermate): sequenza CGI di 15 s scrubbata dallo scroll (180 fotogrammi desktop, 150 mobile
   verticali), nebbia in parallasse, grading che passa da freddo a caldo, 6 didascalie-tappa sincronizzate, timecode e tacche; in
   chiusura compositing dei packshot ufficiali (Bar, Extrabar, 100% Arabica) che emergono sull'ultimo fotogramma.
2. **Diario di bordo** — viaggio orizzontale pinnato: la rotta SVG si disegna con lo scroll (stroke-dashoffset), un segnavia a
   forma di prua la percorre, i waypoint si accendono, le immagini scorrono in parallasse nei loro oblò, timbri "GENOVA · ANNI '30" e
   "OVADA · 1983".
3. **Arrivo in torrefazione** — pin con "porta" che si apre (clip-path da fessura a pieno schermo) sulla foto ufficiale della vasca di
   raffreddamento, luce che vira (variabile CSS `--warm` scrubbata), termometro colore 5600 K → 3200 K.
4. **Manifesto di carico** — oblò sticky che ruota con lo scroll e imbarca il pack ufficiale della miscela attiva (cambio con
   transizione), anello colorato con la segnaletica del pack; poi il manifesto filtrabile dei 17 colli rimanenti.
5. Mondo Bar con collage in parallasse multilivello; "Con il tuo logo" con titolo in carrellata orizzontale e reveal circolare.

## Tono di voce
Sobrio, artigiano, documentaristico. Le frasi del brand sono citate tra virgolette o parafrasate senza cambiarne il senso; la voce del
concept si limita a "segnaletica" (tappe, colli, approdo).

## Cosa resta fuori (per onestà)
Nessuna rotta, nave, fornitore o origine del crudo; nessun impianto attribuito; nessun premio oltre alla "Gold Medal 2020" indicata
dal brand; vending non documentato quindi assente.

## Moodboard
`moodboard.jpg`: riga 1 keyframe CGI generati (Higgsfield GPT Image 2.6 Flare), riga 2 fotografie ufficiali caffeaco.it (tostatrice,
iuta, crudo/tostato, magazzino, raffreddamento), riga 3 packaging ufficiale e logo 2025; in basso la palette.


## Loading e ingresso (aggiunta del 29/11/2026)

**Idea.** Il loading è la *carta di navigazione* del diario di bordo: carta fredda (`--mist`), inchiostro marine (`--marine`/`--night`), graticolo,
cornice a tacche alternate, isobate, rosa dei venti con il nord in alto. Sulla carta la **linea di rotta si disegna con il progresso reale**
del caricamento (`--pre` del kit → `stroke-dashoffset` e `offset-distance`), la **prua del segnavia** la percorre, le **sette tappe del sito**
(00 Partenza … 06 Approdo, le stesse della linea di rotta fissa) si accendono quando la linea le raggiunge, le **coordinate scorrono in
Courier Prime** (formato nautico gradi e minuti decimali) e il **fascio di un faro** ruota dalla partenza. Una targa da cartiglio (logo
ufficiale, «The Coffee Voyage», coordinate, tappa corrente, percentuale) sta in basso a sinistra su desktop e in alto su mobile; in basso
a destra non c'è nulla (zona del badge Netlify).

**Verità (importante).** La carta e la rotta sono **decorative** e lo dichiara una nota sulla carta stessa («Carta decorativa: la rotta non
rappresenta tratte reali»). Il legame con Genova resta quello biografico di Nino (anni '30): nessuna importazione, nave, fornitore o tratta
reale è affermata. Le uniche coordinate «vere» sono quelle di Genova (44°24′N 08°55′E, partenza) e Ovada (44°38′N 08°39′E, approdo), già
in `docs/RESEARCH.md`; quelle che scorrono nel mezzo sono un'**interpolazione di regia** (agli estremi coincidono con i valori verificati,
con decimali .000). L'orientamento è corretto (nord in alto; Ovada è a nord-ovest di Genova, quindi la rotta sale verso sinistra); il
tracciato intermedio (tacking a zig-zag) è disegno.

**Tempi.** `min` = 1500 ms (dall'inizio della navigazione). Con rete veloce: uscita che parte a ~1,6 s, `reveal` a ~2,5 s, `done` a
~3,4 s (misurato: 3,4–3,5 s locale e remoto). L'uscita dura ~1,95 s. Con rete lenta (1,6 Mbit/s) la rotta avanza comunque grazie a un
«respiro» solo CSS (`--creep`, 0 → 22 % in 4 s) anche prima che arrivi il JavaScript; dopo 7 s il kit entra comunque.

**Famiglia di uscita assegnata: «nebbia che si alza».** (1) La lampada del faro si accende in ambra sulla carta fredda (primo accenno
freddo → caldo) e l'inchiostro svanisce nella foschia; (2) un **velo** alto 190 % dello schermo, con gradiente verticale da carta piena a
trasparente, sale e scopre la hero **dal basso verso l'alto** (è il bordo sfumato, non un sipario netto); (3) due **banchi di foschia**
(gradienti radiali, parallasse e deriva laterale diversi) lo seguono come la nebbia in parallasse della hero. A metà velo (`reveal`) parte
l'ingresso.

**Ingresso nella hero** (`onReveal` in `components/Hero.tsx`, stati iniziali con `gsap.set` solo senza reduced-motion): la «camera»
(wrapper `.hero__cam` di poster e sequenza) fa un push-in 1,1 → 1 in 2,3 s; la plancia scende dall'alto; il titolo «The Coffee Voyage» è
**scritto da sinistra come una riga di diario** (clip-path) e passa dal **blu nebbia al caldo** (il «Voyage» si accende d'ambra e si
assesta sulla sabbia); un'alba ambra (`.hero__dawn`) si accende all'orizzonte e si ritira; il timbro **«GENOVA · ANNI ’30»** cala, si
**imprime** (con onda d'inchiostro e un colpetto di camera) accanto al titolo; la **linea di rotta fissa a destra si traccia**
(capsula, linea, poi le sette tappe a cascata; su mobile la barra orizzontale sotto l'header); HUD e invito allo scroll chiudono. Durata
~2,3 s. Non si toccano le proprietà pilotate dallo scroll (titolo-contenitore, nebbie, grading, didascalie): lo scrub, il pin e la
sequenza restano identici (test: 15 trigger, fotogrammi che cambiano).

**Perché è di questo brand.** Carta nautica e diario di bordo sono il linguaggio del sito (rotta tratteggiata/piena, waypoint numerati,
timbri, coordinate in mono); il timbro «GENOVA · ANNI ’30» è lo stesso del diario; l'uscita è la nebbia del porto all'alba della sequenza
e il passaggio freddo → caldo è il filo conduttore del film (5600 K → 3200 K).
