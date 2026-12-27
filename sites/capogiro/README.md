# CAPOGIRO: disegna il tuo giro

Parco divertimenti di fantasia, sito dimostrativo della Collection Vol. 05. Valgono anche `docs/PROMPT-BASE.md`, `docs/BRIEF.md` e `docs/COLLECTION-VOL5.md`.

## Prompt del progetto (testuale, da `docs/COLLECTION-VOL5.md`)

> «procedi con i prossimi siti ispirati a scrolltide»

> «Allora, fammi 10 siti con la stessa idea, cioè avere comunque una La categoria di riferimento è un marchio inventato in cui poi possiamo trovare dei competitor, cioè delle aziende che fanno questa cosa, e cercare di fare dei video di riferimento.»

## Dati del progetto

- **Brand**: Capogiro (inventato)
- **Settore** (`sector`): `entertainment`. **Categoria**: parchi divertimento
- **Frase della hero**: «Il parco divertimenti con montagne russe, giostre e spettacoli per tutta la famiglia»
- **Pubblico**: famiglie con figli di età diverse e ragazzi che cercano le attrazioni forti
- **Informazioni verificate**: nessuna, il parco non esiste. Attrazioni, altezze minime, spettacoli e servizi sono esempi, e la pagina lo dice sotto le attrazioni e in fondo. Nessun prezzo, orario, indirizzo, telefono, premio o recensione.

## Concept

- **Idea**: il binario è il filo della pagina. Il trenino sale durante il caricamento, il video parte in prima fila, un binario con il treno che si muove con lo scroll porta da una sezione all'altra, le tappe della giornata stanno lungo le rotaie e il tracciato che disegni finisce stampato sul biglietto.
- **Gesto**: «Disegna il tuo giro». Una linea tracciata con mouse o dito diventa un binario Three.js con rotaie, traversine e piloni.
- **Stile**: plastico da architetto. Bianchi, corallo, alberi a sfera, ombre morbide. Pieno giorno, pulito.
- **Palette**: cielo `#cdeaf8` e `#eef8fd`, inchiostro `#0f2b42`, corallo `#ff6148`, giallo `#ffc933`, bianco. Sul corallo il testo è sempre inchiostro.
- **Carattere**: Red Hat Display, pesi da 400 a 600. Uno solo.
- **Call to action**: «Biglietti» in testata porta al biglietto di prova. Non si vende né si raccoglie nulla.

## Storyboard

| # | Scena | Scroll | 3D / video | Transizione |
|---|---|---|---|---|
| 0 | Caricamento | | Il trenino avanza con il progresso reale, poi scende | La discesa apre la pagina |
| 1 | Hero in prima fila | 380vh, pinned | Video in scrub; palloncini, coriandoli su tre piani, biglietto | Collina e binario salgono sopra il video |
| 2 | Disegna il tuo giro | 190vh, pinned | Scena Three.js con fisica, vista esterna e prima fila | La camera si allontana con lo scroll |
| 3 | Le attrazioni | naturale | 13 modelli resi da codice nostro; filtri per intensità e altezza | Binario |
| 4 | Le cinque aree | naturale | Mappa SVG del parco con zoom sulle aree | Binario |
| 5 | Tre spettacoli all'Arena | 340vh, pinned | La stessa arena con luce di mattina, pomeriggio e sera | Notte, poi collina gialla |
| 6 | Bimbi piccoli | naturale | Il Bosco Piccolo; pulsante che filtra le attrazioni sotto i 100 cm | Binario |
| 7 | Prepara la visita | naturale | Tre giornate tipo lungo le rotaie, domande pratiche | Binario con giro della morte |
| 8 | Biglietto di prova | naturale | Il biglietto esce dalla macchina con il tuo tracciato | Piè di pagina |

## Come funziona il tracciato

- `tracciato.js`: la linea viene ricampionata e ammorbidita, i raggi troppo stretti allargati, gli anelli riconosciuti e ricostruiti. Poi si aggiungono curva di ritorno, stazione e freni.
- Velocità calcolata dall'energia (altezza persa e guadagnata, attrito). La prima salita è a catena. Se manca velocità per un dosso o per restare attaccati in un giro della morte, compare una spinta, in giallo sul binario.
- `binario.js` costruisce rotaie, piloni e treno; `giro.js` gestisce camere, disegno e ciclo; `modelli.js` contiene le attrazioni.
- Metri e km/h sono dati del gioco, non un progetto ingegneristico.
- Tracciati pronti: Dolce (nessun giro della morte), Forte (uno), Capogiro (tre). Si scelgono anche con le frecce della tastiera.
- L'area di disegno si attiva solo con il pulsante. Prima e dopo, lo scroll verticale passa normalmente.

## Video

| clip | scena | modello | durata | check-video | file |
|---|---|---|---|---|---|
| hero | Prima fila su binario corallo: salita, cima, curva a destra con ruota e giostra sotto | MAGI-2 (`magi_2`), da fotogramma di partenza nostro | 6,16 s | Piano sequenza, nessun taglio, nessun testo (esito del regista video) | `media/hero.mp4` 1600x900, `media/hero-mobile.mp4` 720x1280 |

Crediti: non riportati nella scheda del video. Le altre immagini sono rendering Three.js nostri (`media/m-*.webp`, `arena-*.webp`, `parco.webp`, `bosco.webp`, `ingresso.webp`, `palla-*.webp`).

## Audio (Envato Elements, licenza intestata al progetto)

| uso | titolo e autore | link | licenza |
|---|---|---|---|
| Musica | Upbeat & Fun Indie Rock, Vigintillion | https://app.envato.com/music/25d90ff8-f404-4449-a671-ad4efb7c208f | `b4f451d9-5161-4d5f-bde5-6242e9da3a36` |
| Partenza del giro | Roller Coaster Run, WistanSound | https://app.envato.com/sound-effects/ed5703a9-5ef5-4f2b-a0a2-460ad6f13023 | `db8e8661-9916-4d84-8082-e4e3d92bc16c` |

## Concorrenti

**Le pagine non sono state aperte**: la rete della sessione blocca i tre domini. La tabella si basa solo sui riassunti dei risultati di ricerca, quindi va ricontrollata aprendo i link.

| Parco | Cosa comunicano loro (dai riassunti) | Cosa facciamo noi |
|---|---|---|
| [Gardaland, attrazioni](https://www.gardaland.it/esplora-gardaland/gardaland-park/attrazioni/) e [biglietti](https://www.gardaland.it/biglietti-abbonamenti/) | Attrazioni divise per tipo con altezze minime e massime, limiti per i più piccoli in PDF, biglietto che include attrazioni e spettacoli | L'altezza è un cursore nella pagina: si muove e restano solo le attrazioni giuste |
| [Mirabilandia, con la famiglia](https://www.mirabilandia.it/en/informazioni-utili/servizi-per-gli-ospiti/con-la-famiglia) | Aree tematiche, altezza minima e accompagnatore, servizi per famiglie, consigli per età | Una sezione per i bimbi piccoli e una giornata tipo che cambia in base a chi viene |
| [Cinecittà World, domande](https://www.cinecittaworld.it/it/info/faq), [regolamento](https://www.cinecittaworld.it/it/info/regolamento), [aree](https://www.cinecittaworld.it/it/parco/aree-tematiche/spaceland) | Aree tematiche, spettacoli ogni giorno, biglietti per altezza, limiti all'ingresso di ogni attrazione | Mappa che si avvicina all'area scelta e spettacoli raccontati con la luce del giorno |

Nessun testo o foto è stato copiato, e i nomi non compaiono nella pagina.

## Checklist

- [x] Video scroll-driven in piano sequenza, senza testo nei fotogrammi
- [x] Scena Three.js con movimento di camera
- [x] Parallasse su più piani, coriandoli
- [x] Trasformazione: la linea diventa binario
- [x] Transizioni legate al binario, sezioni pinned
- [x] Luce che cambia (Arena)
- [x] Movimento ridotto, ripiego senza WebGL, tastiera, tocco
- [x] Screenshot desktop 1280x720 e mobile 390x844 guardati
- [ ] 60 FPS su un computer e su un telefono veri: **non misurati**

## Autovalutazione

- **Tre secondi**: frase, binario, ruota e giostra si leggono subito.
- **Gesto**: è la parte più riuscita. Funziona con linee storte, anelli e scarabocchi.
- **Punti deboli**: su mobile il tracciato Capogiro, molto lungo, non entra tutto nello schermo; nel riquadro grande delle attrazioni resta del cielo vuoto sopra il binario; ragazzi e adulti hanno meno contenuti delle famiglie.

## Non verificato

- Fluidità su dispositivi reali: i test girano con WebGL software, che non dà misure utili.
- Safari e Firefox; ascolto dell'audio con le orecchie.
- Contenuto effettivo delle pagine dei concorrenti.
