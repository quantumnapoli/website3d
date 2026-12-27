# Traslochi Scatolone

Sito n. 29 del volume 6. Marchio di fantasia, settore traslochi. Slug `scatolone`.

## Prompt del committente (testuale)
> Il tuo sito è il n. 29: slug `scatolone`, i traslochi (nome completo, scena e gesto di partenza in docs/COLLECTION-VOL6.md; nome da verificare sul web prima di partire). Nessun render finale: la coda è piena. Usa foto e riprese vere Envato (massimo 2 video e 3 foto) e, se serve, WebGL o CSS 3D con texture fotografiche di cartone vero. Scena forte: lo scatolone si apre verso chi guarda e dentro c'è una casa intera che si svuota o si ricompone con lo scroll. Gesto: riempire il camion o le scatole con le proprie cose (trascina, tocca, tastiera), che diventa una stima di volume in metri cubi dichiarata dimostrativa. Sezioni concrete: traslochi di casa, uffici, imballaggio, montaggio mobili, deposito, scala esterna, come si svolge la giornata, preventivo. Moderno, colorato, spiritoso ma chiaro: niente marrone cartone dappertutto. Nessuna promessa inventata né recensioni.

## Concept
La prima schermata è uno scatolone aperto verso chi guarda: dentro c'è una casa in sezione, sulla falda c'è il nome, sull'etichetta la frase che dice cosa fa l'azienda. Scorrendo si entra stanza per stanza, i mobili finiscono nelle scatole, le scatole volano fuori, le falde si chiudono, passa il nastro e la scatola cade verso il camion.

- **Colori**: blu `#2b3ae8`, rosa `#ffa3c7`, giallo nastro `#ffd11a`, inchiostro `#14164f`, menta e corallo nelle stanze.
- **Carattere**: Parkinsans 500 e 700 (OFL, in `fonts/`): tondo e geometrico, regge la stampa grande sul cartone.
- **Forme**: menu, pulsanti e giunti fra le sezioni sono nastro adesivo strappato; i testi stanno su etichette di spedizione.

## Sezioni
Casa nello scatolone (WebGL) · Caricate il camion (gesto) · Casa e uffici (pianta a colori) · Imballaggio (falde che si aprono su una ripresa dall'alto) · Montaggio mobili (cassettiera che si smonta e si rimonta) · Scala esterna (ripresa legata allo scroll) · Deposito (serrande) · La giornata (camion che attraversa il paese) · Preventivo (etichetta da compilare).

## Il gesto
15 oggetti. Clic o tocco: l'oggetto trova posto da solo. Trascinamento: mouse subito, dito dopo una pressione di circa 0,2 s, così la pagina continua a scorrere. Tastiera: Invio carica, frecce spostano, Canc toglie. I pezzi si appoggiano sul profilo di quelli sotto (`profili.js`). I volumi in `dati.js` sono ingombri indicativi scelti da noi: la stima è dichiarata dimostrativa e passa al modulo.

## File
`index.html`, `style.css`, `main.js` (regia), `scena.js` (scatola in Three.js), `dati.js` (contenuti), `profili.js` (generato). Script di preparazione delle immagini in `scripts/v6-render/scatolone/`; usano percorsi della cartella di lavoro temporanea.

## Materiali Envato (progetto «Traslochi Scatolone», 24/12/2026)
| Tipo | Titolo | Autore | Link | Licenza |
|---|---|---|---|---|
| Foto | Assorted Furniture Pieces Isolated on a White Background | africaimages | https://app.envato.com/photos/97381760-e9cc-48c7-985b-f671381e885c | dff3292a-fbbe-4c5e-8dea-fb7bfefb3e8e |
| Foto | Boxes and Plants on a Light Blue Background | msvyatkovska | https://app.envato.com/photos/9a4b74ed-c0cf-43a2-a9e0-6f69ccd78e97 | d1b6ac4d-a013-41eb-a560-92e7974a15eb |
| Foto | Clean White Delivery Truck on White Background | Ha4ipuri | https://app.envato.com/photos/f47b2147-af7c-4f10-97b0-569d2e9dec2c | 045c6f0e-fd5a-4520-8b1b-e42735c70304 |
| Video | Moving Day: Sofa Raised By Elevator Lift | aerocaminua | https://app.envato.com/stock-video/d4ec2fc2-d0f8-4263-9e95-799853e65120 | d72c3581-9c95-47de-b3be-04d0b849cf92 |
| Video | Movers Moving Wrapped Couch From Birds Eye View | KinoMaster | https://app.envato.com/stock-video/3abaac98-7bb9-4ca3-8f49-d2e3349ed098 | 069103a8-ca46-4250-a4dc-460bd6f8767e |

Ritocchi solo su oggetti: scontorno, cabina ridipinta di giallo, camion specchiato, divano e pouf ricolorati, vani della cassettiera disegnati. Persone non ritoccate. Nessuna immagine generata, nessuna musica.

## Nome e ricerca
Cercato «Scatolone» con «traslochi» sul web: nessun omonimo del settore nei risultati. Non è una verifica al registro marchi.
Per il lessico (sopralluogo, metri cubi, smontaggio, scala esterna, deposito) sono stati letti solo i riassunti nei risultati di ricerca di luce-gas.it, varesenews.it, notizie.it e aziende.virgilio.it. Le pagine non sono state aperte: la rete del container blocca quelle provate.

## Dimostrativo
Volumi, taglie del deposito, orari della giornata e misure sono esempi. Il modulo non invia nulla. Pagina `noindex`.
Con `prefers-reduced-motion` (o `?fermo`) la pagina è completa e statica. Senza WebGL la casa è un'immagine fissa (`media/casa.webp`).
