# Vol. 09: come si costruisce un sito (per chi sviluppa)

Leggi nell'ordine: `docs/COLLECTION-VOL9.md` (regole comuni e la **tua scheda**), `sites/<slug>/media/MEDIA.md` (cosa mostrano le foto, dove sta il soggetto, tinta esatta del fondo), questo file,
poi `sites/testadura/` (index.html, style.css, main.js): è il **pilota**, il livello minimo da raggiungere. Guardane il metodo, **non copiarne l'aspetto**: il tuo sito ha un altro carattere, altra impaginazione,
altro ritmo. Se messo accanto a Testadura sembra suo parente, è sbagliato.

## Cosa ha chiesto il committente
I siti di prima erano «basic, mi metto vergogna di farli vedere». Vuole siti che si aprono e si fanno vedere a un cliente con orgoglio. Quindi: un'apertura che lascia a bocca aperta e che in **tre secondi** dice cosa vendi;
un gesto che funziona e spiega il prodotto; un sito intero (8-10 sezioni diverse fra loro), curato fino all'ultima riga.
I suoi gusti: fondi pieni, effetti precisi, titoli corti, menu di sole parole, interfaccia di oggi. Non sopporta: cornici, schede tutte uguali, etichette in maiuscoletto sopra i titoli, numeri di sezione, pillole, ombre e
bagliori decorativi, sfumature viola, grafica anni Ottanta, allegorie, frasi a effetto che non dicono niente, 3D finto.

## Attrezzi: `shared/engine/film/index.js` (leggilo, è commentato)
- `Sequenza`: fotogrammi su canvas o come texture (`adatta`, `fuoco`, `zoom`, `ciclica`, `inerzia`, `subito:false` + `carica()`).
- `Quadro`: canvas WebGL2 con frammento tuo e quante texture vuoi (foto, canvas, video, Sequenza). GLSL già pronto: `copri`, `colloca` + `stesa` (mette la foto dove vuoi e **continua il fondo pieno** oltre i bordi: è così che su
  telefono il soggetto sta in basso e il testo sopra), `ricolora` (cambia tinta tenendo ombre e riflessi), `lin/srgb`, `aLab/daLab`, `rumore`, `nuvola`. `passi` per scie, onde, fluidi; `SCIA` già pronta.
- `progresso`, `quandoVicino` (carica i media quando servono), `mentreVisibile`, `trascina`, `premi`, `puntatore`, `ciclo`, `segui`, `scorri`, `vaiA`, `righe`/`righeAllEntrata`, `avvia`, `foto(nome)` (sceglie `-p` sul telefono).
- Se scopri un difetto nel motore **non modificarlo**: aggiralo nel tuo sito e segnalalo nel rapporto finale. Altri siti lo stanno usando.
Pagina: `gsap`, `ScrollTrigger`, `lenis` come script `defer` da `_shared/vendor/`, poi `main.js` come modulo. Niente Three.js salvo che la scheda lo chieda. Copia il motore con `node scripts/sync-shared.mjs <slug>` (non toccare `_shared/` a mano).

## Cose imparate col pilota
- Le coppie di foto allineate + shader valgono più di tutto. Bordo della maschera netto, con una piccola rifrazione solo dove le due foto sono davvero diverse.
- Testo **dietro** al soggetto: si disegna in una texture e si moltiplica solo dove c'è il fondo pieno (`scrivi()` nel pilota). Il testo vero resta nel DOM, trasparente.
- Le tinte cambiano **di netto** su una riga, non in dissolvenza. Il CSS della sezione usa l'hex esatto scritto in MEDIA.md: nessuno stacco fra foto e pagina.
- Dove il gesto non è ovvio, il sito lo mostra da solo una volta finché nessuno prova; poi smette.
- Da tablet verticale in giù vale l'impaginazione da telefono: `@media (max-width:760px),(max-aspect-ratio:21/20)`.
- Sul telefono la testata resta leggibile: colore che segue la sezione (`data-tono`), menu a schermo intero di sole parole.
- `100svh` per le scene; niente testi sotto 14 px; bersagli da 44 px; contrasto 4,5:1 (3:1 sopra i 24 px); `:focus-visible` evidente.
- `touch-action: pan-y` sulle zone da trascinare in orizzontale: lo scroll verticale non si blocca mai.
- Non mettere più di 5 canvas WebGL in una pagina; quelli lontani si creano con `quandoVicino`.
- `h1` unico e concreto. Titoli che dicono una cosa vera del prodotto. Frasi corte, italiano parlato, niente lineette lunghe, niente punto dopo ogni parola.

## Regole
- Lavori **solo** in `sites/<slug>/`. Niente commit, niente `git add`, niente deploy, niente `sites.json`, niente generazioni a pagamento: le foto e i video sono quelli in `media/`.
- Puoi ricavare altre versioni dai media con Pillow o ffmpeg (ritagli, scontorni, maschere) e salvarle in `media/`.
- Carattere: è già in `raw/caratteri/<nome>.woff2` (variabile, latino). Copialo in `fonts/`; se serve alleggeriscilo con `fontTools.varLib.instancer`. OFL, va scritto nel README.
- Marchio di fantasia: nessun prezzo, premio, recensione, cliente, indirizzo, certificazione, numero tecnico spacciato per vero. `noindex`. Nessun link ad altri siti. Piede: «<Nome> è un marchio di fantasia. Le immagini sono generate. Il modulo è una prova e non invia nulla.»
- Suoni solo se la scheda li chiede: WebAudio sintetizzato, dopo un gesto, con un pulsante per spegnere.
- `README.md` del sito riscritto come quello del pilota: prompt testuale, concept, tabella delle sezioni, come è fatto, checklist onesta.
- I file del **vecchio** sito che non usi più (vecchio `prodotto.js`, `media/fermo.webp`, modelli, fotogrammi e caratteri vecchi) **non si cancellano**: controlla con `grep` che non siano richiamati ed elencali nel rapporto. Decide il committente.

- `Quadro` dipinge **nero** finché le texture non sono arrivate: si vede se si salta subito a una sezione dal menu con una rete lenta. Tieni il canvas invisibile finché `q.pronta` non è risolta e lascia sotto una foto o la tinta giusta. Provalo rallentando la rete.

- **Blocco nero sopra una sezione**: se una sezione con fondo del tutto opaco sale sopra un canvas WebGL fisso o `sticky`, Chromium può ritagliare il canvas dal lato sbagliato e lasciare un rettangolo nero. Rimedio provato: fondo di quella sezione al 99,6% (`rgb(242 231 207 / .996)`). Controlla con scatti a metà di ogni ingresso (`#sezione` meno 40% e 60% dello schermo).

## Prove (obbligatorie, e ogni schermata va guardata)
- `NODE_PATH=$(npm root -g) PASSI='#a,#b+0.5' MODI=d timeout 58 node scripts/provino.mjs <cartella> <slug>`: leggi l'intestazione dello script. Un comando per modo (`d`, `m`, `t`, `r`), pochi passi per volta, **al massimo due insieme**: il computer è condiviso.
  Ogni comando deve finire entro un minuto. Usa una cartella nuova per ogni giro, nel tuo spazio temporaneo: niente `rm -rf`.
- `python3 scripts/griglia.py out.jpg <colonne> <larghezza> file…` per guardare tanti scatti insieme; poi apri a grandezza piena quelli delicati.
- Il WebGL qui è in software e va piano: gli scatti dicono come appare, non quanto è fluido. I gesti si provano con `GESTO=file.mjs`.
- Controlla: niente schermate vuote, testo mai sopra zone illeggibili, soggetto mai tagliato male sul telefono, tastiera, movimento ridotto, pagina senza WebGL (foto di riserva), nessun errore di console, nessun 404, nessuno scroll orizzontale.
- L'hook di impeccable segnala problemi sui file di interfaccia: valuta ogni segnalazione, correggi quelle vere.
- Prima di dire «finito» fai la critica come se fossi il committente che lo mostra a un cliente. Trova i tre punti più deboli e rifalli. Poi ricontrolla.

## Rapporto finale (breve)
Cosa hai costruito sezione per sezione, i tre punti deboli trovati e rifatti, cosa resta debole, difetti del motore, percorsi di 6 scatti rappresentativi (4 desktop, 2 telefono).
