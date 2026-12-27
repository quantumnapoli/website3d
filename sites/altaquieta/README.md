# Altaquieta Mongolfiere

Voli in mongolfiera all'alba, con altri passeggeri, privati o in due. Sito n. 31 della Collection Vol. 06. Settore: `travel` (esperienze e tempo libero).

## Prompt del committente (testuale)

> Il tuo sito è il n. 31: slug `altaquieta`, ALTAQUIETA MONGOLFIERE (nome da verificare sul web prima di partire), voli in mongolfiera all'alba, anche privati e in coppia. Scena forte: lo scroll è la quota: dal prato con il pallone che si gonfia, si sale attraverso la nebbia e le nuvole fino al sole, con paesaggio sotto e altimetro; poi si scende e si atterra. Parti da riprese e foto vere Envato (un'unica inquadratura per il video), il pallone può essere una foto scontornata o un render. Gesto: tenere premuto per accendere il bruciatore: la fiamma illumina il pallone, che sale; se molli, scende piano. Non bloccare lo scroll. La coda dei render è molto piena: al massimo 12 fotogrammi finali.

## Concept

- **Apertura.** Campo di stoppie prima dell'alba. Il pallone si gonfia da sdraiato in circa tre secondi, si alza a sinistra, alto quasi quanto lo schermo, e lascia il posto al nome nel cielo dove prima era stesa la tela. Altri tre palloni sono in volo su piani diversi.
- **Scena forte.** Lo scroll è la quota. Si sale nella nebbia fino al bianco pieno, si esce sopra il mare di nebbia al sorgere del sole (ripresa vera, un solo piano sequenza), si scende, si atterra di mattina. L'altimetro a nastro sul bordo segna i metri.
- **Gesto.** Si tiene premuto il bruciatore (mouse, dito, spazio o invio; con il mouse anche sul pallone): fiamma e luce nella tela, il pallone sale fino a 150 metri in più. Lasciando, scende piano. La pagina continua a scorrere.
- **Passaggi.** Dopo l'atterraggio si entra in uno spicchio arancione, che diventa lo sfondo dei voli. Fra le altre sezioni il bordo è fatto di pannelli colorati come quelli del pallone. I pulsanti hanno la forma di una manica a vento.
- **Sezioni.** I voli (la cesta vista dall'alto si riempie secondo la scelta), la mattina (si trascina un pallone sul mese e cambiano alba e orari), prima di salire, prenotazione come frase da completare.
- **Carattere.** Red Hat Display (OFL), pesi 300 e 500: aste sottili e tondi larghi, come i numeri di uno strumento di bordo.
- **Colori.** Nebbia `#e8eef3`, inchiostro `#12283c`, arancio `#f86035`, giallo `#ffc22e`, panna `#fff4e2`: sono i colori del pallone.

## Come sono fatte le immagini

- Pallone Altaquieta, gonfiaggio e altri tre palloni: modelli procedurali Blender Cycles, 12 fotogrammi finali. Script in `scripts/v6-render/altaquieta/`.
- Campo, colline e nebbia: foto Envato scontornata e graduata (alba e mattina); banchi di nebbia calcolati.
- Fiamma: ritagliata dalla foto della coppia.
- Nessuno strumento generativo, nessun ritocco alle persone.

## Fonti e licenze (Envato, progetto «ALTAQUIETA MONGOLFIERE»)

| Contenuto | Autore | Licenza | Pagina |
|---|---|---|---|
| Video «Breathtaking Drone Scenery Capturing Sunrise with Horizon Covered in Mist» | Stockagent_io | 2231db8e-9502-43e1-a177-5e0e279bb3b4 | https://app.envato.com/stock-video/2d8f8ad6-fe2b-4b5f-8d15-1b3666b32379 |
| Foto «Foggy Rolling Hills and Wheat Fields Landscape» | ToastedPictures | 746fcde9-771e-448e-b6a8-ed5b65ffdcc5 | https://app.envato.com/photos/73b648e4-90dd-48ec-b770-27a99b2f0681 |
| Foto «Romantic Couple Celebrating Wedding Day in Hot Air Balloon» | MaplesImages | 11a99b3b-5dcc-4ba3-ad36-f96ce9161af7 | https://app.envato.com/photos/08ba614e-2519-4f62-9f2c-78a110a1f8d1 |
| Foto «Bright Orange Hot Air Balloon Inflating with Flames» | joaquincorbalan | 71aa4611-2228-495f-bf03-9590b3f88bd9 | https://app.envato.com/photos/2514f7e3-bfa3-45d4-a3b9-f5e468b0aeca |

Musica: nessuna.

## Dati

- **Nome**: cercato sul web il 24/12/2026, nessun operatore di voli con questo nome fra i risultati. Non è una verifica nel registro dei marchi.
- **Veri**: ora dell'alba, calcolata con la formula del NOAA per 43,3° N 11,3° E a metà mese, ora legale compresa (stessa ora di legge per aprile-ottobre).
- **Tipici del settore, da confermare**: circa un'ora di volo e tre in tutto, gonfiaggio insieme, brindisi, volo legato al meteo. Vengono dai riassunti dei risultati di ricerca di freedome.it (guida ai voli, volo di coppia a Morimondo, volo privato a Ferrara) e lovevda.it; le pagine intere non erano raggiungibili.
- **Esempi**: posti in cesta, fasi della mattina, regole di imbarco. Mancano prezzi, indirizzo, telefono ed email: li fornisce il cliente.
- Il modulo è dimostrativo e non invia nulla.

## Verifica

- [x] Prima schermata: attività, prodotto e frase concreta
- [x] Desktop 1440×810, 1366×640, 1920×1080; tablet 820×1180; telefono 390×844 e 360×640
- [x] Gesto con mouse, tocco e tastiera; lo scroll resta libero
- [x] La ripresa scorre solo in avanti; `check-video.sh`: piano sequenza
- [x] Movimento ridotto: pagina completa a immagini fisse
- [x] Nessuno scroll orizzontale, nessun errore in console, obiettivi di tocco da 44 px
- [ ] Prova su telefoni veri
- [ ] Dati reali del cliente
