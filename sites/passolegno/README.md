# Passolegno (cartella e slug: `passolegno`)

Sito n. 22 della Vol. 06. Settore: parquet (fornitura, posa, levigatura, restauro). Brand di fantasia, sito dimostrativo, `noindex`.

## Prompt ricevuto (testuale)

> Leggi per intero /tmp/claude-0/s/628897985262/scratchpad/v6/brief.md (compresi gli aggiornamenti in fondo) e seguilo. Il tuo sito è il n. 22: slug `passolegno`, il parquet (nome completo, scena e gesto di partenza in docs/COLLECTION-VOL6.md; nome da verificare sul web prima di partire). Nessun render finale: la coda è piena. Usa foto e riprese vere Envato (massimo 2 video e 3 foto: legno vero, tavole, stanze) e WebGL per le doghe, con texture fotografiche nitide e luce radente credibile. Scena forte: le doghe volano, si incastrano una dopo l'altra e costruiscono il pavimento con lo scroll fino a una stanza vera. Gesto: posi tu il parquet, scegliendo schema (spina italiana, spina ungherese, correre) e legno, con mouse, dito e tastiera. Sezioni concrete: legni, schemi di posa, finiture, posa e levigatura, restauro di pavimenti vecchi, riscaldamento a pavimento, campioni a casa, preventivo in metri quadri dichiarato dimostrativo. Evita il look «tutto marrone»: pareti e fondi colorati, moderno, luminoso. Il committente detesta il 3D che sembra Blender: se una doga non sembra vera, usa la foto. Carattere: non Livvic né Quicksand, già usati. Rispondi in italiano con il rapporto finale richiesto.

## Nome

Una ricerca web su «Passolegno» e parquet non ha trovato omonimi nel settore. Non è una verifica sui marchi registrati.

## Concept

La stanza è una fotografia vera. Le doghe sono geometria nella stessa prospettiva della foto, con sopra la fotografia del legno; una volta a terra prendono luce, ombre e riflessi dal pavimento della foto. Per questo il pavimento finito sembra fotografato.

1. **Apertura**: stanza a sinistra, pannello corallo a denti di spina a destra con nome e frase; le doghe entrano da destra e dall'alto.
2. **Viaggio**: il pannello esce, le doghe si incastrano fila dopo fila fino a coprire la stanza.
3. **Posa tu**: tre schemi, cinque legni, cinque colori di parete. Si posa passando sul pavimento con mouse o dito, con le frecce (spostano e posano) e con lo spazio (doga successiva).
4. **Legni**, **schemi** (le stesse doghe si riordinano), **posa e levigatura** (due riprese vere), **finiture** (cambia il riflesso della finestra), **restauro** (si ripulisce passando sopra o scorrendo), **riscaldamento a pavimento** (sezione a strati), **campioni a casa**, **preventivo**, **contatti**.

## Stile

Testo `#14213d`, fondo bianco, accento corallo `#ff7f66`; celeste `#9ed0ee`, giallo `#f6cf45`, menta `#a9dcc3`. Un solo carattere, **Albert Sans** (OFL, `fonts/`), pesi 400-500 e 600: tondo e geometrico, contrasta con le punte delle doghe. Pulsanti e menu sono doghe con le teste oblique; i passaggi fra sezioni sono file di denti a spina.

## Licenze Envato (progetto «Passolegno»)

| Titolo | Autore | Pagina | Licenza |
|---|---|---|---|
| Empty Room with Blue Walls and White Floor (foto) | pro_creator | https://app.envato.com/photos/a3608683-0384-487f-b0b3-c14cd422efe7 | a4dcdf55-eb01-45a8-820c-4d27698df3d3 |
| Assorted Wood Grain Textures Backgrounds and Surface (foto) | PedaltotheStock | https://app.envato.com/photos/844db0cc-806d-4b18-98a4-07501857d773 | 933e58aa-d868-43d5-898c-f50b3582132c |
| Texture of Herringbone Pattern Wood Floor Background (foto) | bublikhaus | https://app.envato.com/photos/51c03245-9b6b-45fe-ad8a-a5c339e7a493 | 712275fa-a0ae-48cc-8d65-366cbdeca05a |
| Close-up of an Adult Installing Oak Parquet Flooring in Herringbone Pattern (video) | vogofilms | https://app.envato.com/stock-video/5864ed3a-066e-417a-a167-16ea292ca653 | d8bbe21c-b328-4fd3-a886-202f4eb676cf |
| Sanding Machine Refinishing Hardwood Floor in Home (video) | AndriyASD | https://app.envato.com/stock-video/9f80245b-3cf6-4456-aaef-1010a76cadf8 | fe2aabb7-48f1-4df0-962b-d32286837204 |

Nessuna musica, nessuna immagine generata.

## Ritocchi e simulazioni

- Il pavimento posato nella stanza è una ricostruzione (la foto originale ha un pavimento in pietra); dalla foto è stato tolto un cavo. In pagina è scritto.
- Il lato pulito del restauro è un ritocco della stessa foto. In pagina è scritto.
- I cinque legni sono fotografie di venature con tono corretto: i nomi (rovere, frassino, noce) sono indicativi, non un campionario.
- `leviga.mp4` va avanti e poi indietro per ripetersi senza stacchi.

## Fonti

Letti solo i riassunti dei risultati di ricerca, non le pagine. Da far rivedere a un posatore prima di un uso reale.

- Schemi e teste delle doghe: cosedicasa.com, edilizia.com.
- Riscaldamento (resistenza 0,15 m²K/W, UNI EN 1264; 29 °C indicati da molti produttori): ingenio-web.it, bauwerk-parkett.com, infobuildenergia.it, anit.it, che segnala una revisione del limite nella norma del 2021.
- Conoscenza generale senza fonte annotata: sfrido, grane, giunto lungo i muri, tempi di calpestio, caratteri dei legni, manutenzione delle finiture.

## File

- `main.js` regia; `stanza.js` stanza e doghe in WebGL; `schemi.js` geometria della posa; `dati.js` testi e prezzi di esempio.
- `scripts/v6-render/passolegno/`: `media.py` ricava i media dai file Envato, `muro.py` la maschera della parete.
- Prove: `?fermo` pagina senza movimento (come `prefers-reduced-motion`), `?nogl` senza WebGL (immagine ferma), `?pronto` salta l'entrata.

## Da completare con il committente

Legni e formati reali, prezzi, zone servite, indirizzo, orari, telefono, invio reale del modulo.
