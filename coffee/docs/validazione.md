# Validazione del Coffee Cinematic Experience Lab

La build genera dieci siti statici autonomi e un portfolio autonomo. La galleria collega dieci sottopagine funzionanti e offre dieci anteprime riproducibili su richiesta.

## Film

Sette film MAGI-2 sono stati generati nel profilo Speaqi e integrati. Kenon, BrasCafè e Italmoka conservano le sequenze delle esperienze precedenti. Tutte le pagine hanno un MP4 per desktop e uno per mobile, poster WebP, controllo della posizione del film con lo scroll, tre capitoli e un comando di pausa. Con movimento ridotto si carica il poster. Le sequenze durano circa 12 secondi.

Per ACO sono stati esclusi i tre frame iniziali di lavagna, così il passaggio dal poster alla sequenza mostra direttamente il porto. I film e le immagini sono interpretazioni, mentre il catalogo rimanda alle schede e ai materiali ufficiali. La riproduzione fedele delle confezioni e l’uso dei loghi originali restano subordinati a condizioni di riuso verificate. La cinematografia Kenon e BrasCafè segue le sequenze recuperate, mentre gli storyboard delle scene mancanti sono documentati.

## Test eseguiti

Chromium 156 con Playwright. I controlli coprono rendering, assenza di errori JavaScript e asset mancanti, ancore, catalogo, navigazione della galleria, capitoli, pausa, variante video mobile e movimento ridotto. Sono state riviste le schermate desktop e mobile e i fotogrammi iniziale, centrale e finale dei sette nuovi film.

| Profilo | Esito | LCP massimo | CLS massimo | Interazione più lenta osservata |
| --- | ---: | ---: | ---: | ---: |
| Desktop 1440 × 900 | 11/11 | 0,316 s | 0,0029 | 48 ms |
| Mobile 390 × 844 | 11/11 | 0,208 s | 0 | 32 ms |
| Mobile, movimento ridotto | 11/11 | 0,220 s | 0 | 24 ms |
| Mobile rallentato | 11/11 | 1,444 s | 0,0014 | 48 ms |

Il profilo rallentato usa 150 ms di latenza, circa 1,6 Mbps in download e CPU 4× più lenta. Le misure sono su build di produzione servita localmente. La colonna interazioni usa Event Timing con soglia di 16 ms sui comandi testati. Per l’INP sul campo servono sessioni reali. Nessuna valutazione esterna Awwwards è stata effettuata.

L’audit automatico con axe-core 4.14.1 sui tag WCAG 2.0, 2.1 e 2.2 A/AA ha rilevato zero violazioni nei 33 profili dopo le correzioni ai nomi dei link e alla comparsa del testo. Il contrasto sul video è soggetto a revisione manuale. Il risultato automatico non costituisce certificazione di conformità WCAG.

## Pubblicazione

La build crea una configurazione Netlify per ciascun sito e per il portfolio. I pacchetti statici sono pronti per l’upload. Al momento della verifica locale, il workspace era in attesa dell’accesso API Netlify e di una credenziale del team `thebestitaly` associata all’ambiente.
