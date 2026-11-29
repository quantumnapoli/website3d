# Coffee Cinematic Experience Lab

Esperienze dimostrative indipendenti dedicate alle torrefazioni italiane. [Portfolio su Netlify](https://coffee-cinematic-experience-lab.netlify.app) Il codice del progetto si trova in `coffee/` nel monorepo `website3d`. Ogni esperienza ha HTML, stile e media propri. Le pagine compilate condividono localmente il runtime di video, accessibilità e catalogo basato su GSAP e ScrollTrigger.

## Build e verifica

```sh
node coffee/build.mjs
node coffee/test.mjs
```

Usare Node 22 o successivo. Il test richiede Playwright e Chromium. Se il browser di Playwright è assente, lo script prova Chromium di sistema. Usare `CHROMIUM_PATH` per un percorso diverso. I risultati e gli screenshot sono in `coffee/.test-output`. Si può passare una lista di slug a entrambi i comandi.

Il test copre viewport desktop e mobile, movimento ridotto, ancore, errori JavaScript, capitoli del film, pausa, filtro catalogo e i dieci collegamenti del portfolio. LCP e CLS sono misure locali su Chromium. Per ricodificare un film con FFmpeg, usare `bash coffee/encode-film.sh <slug> <film-originale.mp4>`.

Per il profilo mobile rallentato, eseguire `COFFEE_MOBILE_THROTTLE=1 node coffee/test.mjs`. Per l’audit automatico di accessibilità, impostare `COFFEE_AXE_PATH` al percorso di `axe.min.js`. Il [report di validazione](docs/validazione.md) riporta le condizioni e i risultati.

## Netlify

Per ogni progetto da Git configurare `coffee` come base directory, `node build.mjs <slug>` come comando e `dist/<slug>` come directory di pubblicazione. La build è statica e non richiede plugin o variabili di runtime. La directory compilata è autonoma e contiene anche la configurazione per un caricamento manuale.

La build `portfolio` include le dieci esperienze in `esperienze/` e può essere caricata da sola. Ognuna ha anche una build autonoma.

Le [schede di ricerca e regia](docs/ricerca-e-storyboard.md) documentano le fonti aziendali e distinguono i fatti dalle scene di finzione. La licenza di ogni font ridistribuito è accanto al file. Il materiale ufficiale senza condizioni d’uso verificate viene collegato alla fonte.

Le [dieci tavole di regia in PDF](docs/moodboard.pdf) raccolgono trenta fotogrammi delle sequenze pubblicate, le palette delle interfacce e venti prompt per le immagini di apertura e chiusura.
