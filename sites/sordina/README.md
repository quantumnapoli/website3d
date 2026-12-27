# SORDINA, cuffie che spengono il rumore

Marchio di fantasia. Rifatto da zero nella collezione Vol. 09 (`docs/COLLECTION-VOL9.md`, scheda 14).

## Prompt del committente (testuale, 27/12/2026)

> controlla gli ultimi 20 siti su netlify, cerca di capire se a parte assoumanoidi e humaniide, tutti gli altri se li puoi migliorare drasticamente, sono dei siti basic che mi metto vergogna di fare vedere... dai per favore rifall8 meglio tutto e 20

## Concept

Il silenzio è un gesto. Tieni premuto e il mondo si spegne: la folla, il tram, le frasi della gente e perfino il titolo si
assottigliano in righe finché spariscono, a partire dalla testa di chi porta le cuffie. Resta solo lei. Lasci, e tornano tutti.

Una cosa sola tiene insieme la pagina: la **riga in basso**. Trema con il rumore che si sente in quel momento ed è piatta nel
silenzio. È anche un comando: si trascina, da «Rumore» a «Silenzio», e il mondo la segue.

| Sezione | Cosa succede |
|---|---|
| Cima | lei ferma in mezzo alla folla che corre; tieni premuto e resta sola nell'incrocio vuoto |
| Metro | lo scroll svuota il vagone da sinistra a destra, lui resta seduto |
| Onde | fondo lime: trascini l'onda delle cuffie finché annulla quella del rumore e la riga in basso diventa piatta |
| Ufficio | «Quanto mondo vuoi?»: i colleghi rientrano a gruppi, uno alla volta |
| Pezzi | fondo corallo: le cuffie si aprono e un filo indica i pezzi, uno per volta |
| Cuscino | fondo glicine: lo premi e la maglia cede sotto il dito, poi torna su |
| Cerniera | fondo lime: il perno si allunga con lo scroll |
| Aereo | la cabina si svuota dal fondo, poi si spengono le luci |
| Stai fermo | pagina vuota: conta i secondi in cui non tocchi niente |
| Colori | corallo, glicine, lime: il colore nuovo entra a righe; ogni colore è quello di una delle persone viste prima |
| Borsa | via le cuffie, il rumore ricomincia da solo |
| Domande, Avvisami | risposte brevi, poi il modulo con il colore già scelto |

## Dove si allontana dalla scheda

- Il passaggio da folla a vuoto non è una dissolvenza: ogni riga dell'immagine si assottiglia fino a chiudersi. La stessa regola
  vale per i testi, il menu e i colori, così il sito ha un movimento solo.
- Ogni luogo si svuota in un modo suo (dal centro, di lato, a gruppi, dal fondo), per non ripetere quattro volte lo stesso effetto.
- La riga in basso, la prova delle onde, il cuscino da premere, «Stai fermo» e il rumore che torna alla borsa non erano previsti.
- Le macro di cuscinetto e cerniera sono state portate al colore della loro sezione.
- Sul telefono l'ufficio sta sopra e le parole sotto, su fondo pieno: sulla foto il titolo non si leggeva.

## Come è fatto

- Motore: `shared/engine/film/` (sequenze di fotogrammi, quadri WebGL2). Niente Three.js.
- `luogo.js`: lo shader delle righe, con una maschera per ogni foto che dice chi resta e in che ordine spariscono gli altri.
- `suono.js`: tutto sintetizzato con WebAudio (folla, passi, tram, rotaie, tastiere, motori, uno che russa). Nessun file audio.
  Parte solo dopo un gesto, si spegne con «Spegni l'audio», e a silenzio pieno è davvero zero.
- `main.js`: un solo valore di silenzio guida immagini, testi, riga e suono.
- Su un dispositivo lento il gesto dura lo stesso tempo e le foto animate scendono di risoluzione da sole.
- Media: elenco, job e montaggi in `media/MEDIA.md`. Crediti: 18,25.
- Carattere: Host Grotesk variabile (SIL OFL), nel sito.
- Senza WebGL restano foto e testi. Con movimento ridotto niente dimostrazione automatica, folla e onde ferme.
- Da tastiera: il cursore in basso si muove con frecce, Inizio e Fine; colori e onde con le frecce.

## File del sito precedente

Sono ancora nella cartella ma la pagina non li usa: `scena.js`, `audio/citta.mp3`, `media/modello.glb`, `media/fermo.webp`,
`media/g/`, `media/p/`. Se restano, valgono le licenze Envato Elements del progetto «Sordina»:

- modello «Over-Ear Wireless Headphones, Black» (item 5cfd003a-e277-44fa-8e8d-8134111a8688, licenza 04eec0af-8b1c-48e3-87dc-cf3c52df3cf1)
- suono «Busy City Street Traffic Loop» di FxProSound (item 6c8a2f73-9022-4a58-8111-688d00242a49, licenza 23f49ab6-27e9-47f6-82dc-711dc5d42f6c)

## Checklist

- [x] Regola dei tre secondi: prodotto grande e frase concreta nella prima schermata
- [x] Desktop (1280×640, 1440×900, 1920×1080), tablet, telefono in piedi e di lato, con Chromium
- [x] Mouse, tocco simulato e tastiera; movimento ridotto; senza WebGL; foto che arrivano in ritardo
- [x] Livelli del suono misurati: nessuna distorsione, zero a silenzio pieno. Il timbro non è stato ascoltato da una persona
- [x] Nessun dato inventato spacciato per vero; `noindex`; il modulo dichiara di essere una prova
- [ ] Prova su telefoni veri e Safari. Da guardare per primo: al primo tocco l'audio può partire solo quando si alza il dito
