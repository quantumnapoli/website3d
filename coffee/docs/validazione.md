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

Netlify conferma che i dieci siti e il portfolio sono attivi in produzione nel team `thebestitaly`. Le build sono state generate dal commit `f755497` e pubblicate via API. I digest SHA-1 dei file in produzione corrispondono a quelli delle build locali.

| Esperienza | URL di produzione | File verificati |
| --- | --- | ---: |
| Portfolio | [Apri](https://coffee-cinematic-experience-lab.netlify.app) | 142 |
| Caffen | [Apri](https://caffen-studio-espresso.netlify.app) | 15 |
| Caffè Moreno | [Apri](https://caffe-moreno-studio-espresso.netlify.app) | 15 |
| Kenon | [Apri](https://kenon-studio-espresso.netlify.app) | 15 |
| BrasCafè | [Apri](https://brascafe-studio-espresso.netlify.app) | 15 |
| Italmoka | [Apri](https://italmoka-studio-espresso.netlify.app) | 15 |
| Evan Caffè | [Apri](https://evan-studio-espresso.netlify.app) | 12 |
| Pericaff | [Apri](https://pericaff-studio-espresso.netlify.app) | 12 |
| Caffè Opera | [Apri](https://caffe-opera-studio-espresso.netlify.app) | 12 |
| Moka Extra | [Apri](https://moka-extra-studio-espresso.netlify.app) | 12 |
| Caffè ACO | [Apri](https://caffe-aco-studio-espresso.netlify.app) | 12 |

## Riscontro con il brief creativo

Le [tavole di regia](moodboard.pdf) accostano l’apertura, il sesto secondo e il finale di ciascun film. Le palette provengono dai fogli di stile pubblicati. I due prompt per tavola descrivono come ricreare le immagini iniziale e finale.

| Requisito del brief | Risultato e limite |
| --- | --- |
| Fedeltà a confezioni, loghi e fotografie | I cataloghi collegano le fonti ufficiali. Per inserire questi materiali nelle demo serve verificare il diritto di riuso per ciascun asset. Le tavole riportano le palette creative delle demo. |
| Sequenza storica Kenon | Il film pubblicato usa carte, ombre e porcellana. La pagina documenta le date aziendali. Orologio e attraversamento delle epoche restano nello storyboard. |
| Sequenza botanica BrasCafè | Il film pubblicato mostra semi verdi e riflessi. L’alba in piantagione, la ciliegia e la trasformazione in tazzina restano nello storyboard. |
| Verifica degli indirizzi pubblici | L’API Netlify ha restituito il deploy di produzione e i digest di ciascun progetto. Le regole di rete del workspace hanno impedito il controllo HTTP diretto sui domini pubblici. |
| Prestazioni e accessibilità | I test di laboratorio e l’audit automatico sono riportati sopra. Restano aperti la misurazione INP con traffico reale e il controllo manuale completo WCAG 2.2 AA. |
