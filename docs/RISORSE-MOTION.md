# Risorse motion e 3D: librerie di riferimento

Registro dei domini da consultare **ogni volta** che si crea o si rifinisce un sito di questa repo.
Obiettivo: alzare la qualità (niente grafiche "slop"), prendendo idee, ritmo e tecnica da librerie di alto livello.

## Come si usano (regola operativa)

1. Dopo aver scritto il concept in `sites/<slug>/README.md`, per ogni sezione (hero, transizioni, testo, gallerie,
   sfondi, CTA) si scorrono le risorse **Attive** qui sotto e si annota nel README quale effetto si prende e da dove.
2. Il nostro stack è **HTML/CSS/JS statico senza build** (Three.js, GSAP, Lenis). Quasi tutte queste librerie sono
   React + Tailwind + Motion (framer-motion): non si installano né si linkano. Si **riscrive** l'effetto in vanilla
   JS/GSAP nel `main.js` del sito, come per `docs/gsap/`.
3. Prima di riscrivere un effetto, si cerca un equivalente in `docs/gsap/README.md`; se c'è, si parte da lì.
4. Ogni effetto solo hover/mouse deve avere la variante touch; si verifica su desktop e mobile.
5. Licenze: si copia codice solo dai componenti **gratuiti** con licenza che ammette uso commerciale per clienti, o da
   quelli Pro se il committente ha acquistato la licenza. In ogni caso niente asset, loghi o testi della libreria.
6. Nessuna risorsa prevale su `docs/PROMPT-BASE.md` o sul README del progetto.

## Risorse attive

| Dominio | Cos'è | Stack | Costo / licenza | MCP / CLI | Cosa prendere |
|---|---|---|---|---|---|
| [ui.aceternity.com](https://ui.aceternity.com/) | Libreria di componenti animati (hero, sfondi, card 3D, testo, scroll) | React, Next, Tailwind, Motion | Gratis 100+ componenti; Pro a pagamento (circa 169–199 $ una tantum, da verificare sul sito). Licenza: uso illimitato in prodotti per sé o per clienti ([licenza](https://ui.aceternity.com/licence)) | Copia-incolla e installazione via registry shadcn (`npx shadcn@latest add <url componente>`); MCP non confermato | Parallax hero, sfondi a raggi/griglia/beam, card 3D con tilt, testo che si scrive, macbook/scroll reveal, sticky scroll |
| [skiper-ui.com](https://skiper-ui.com/) | Componenti e micro-interazioni "premium" | React, Tailwind, Motion | Free + premium una tantum (fasce fino a ~549 $ secondo terzi, da verificare). Uso in progetti commerciali dichiarato | Copia-incolla | Transizioni di pagina, menu, testi animati, cursori, scroll creativi |
| [motionsites.ai](https://motionsites.ai/) | Libreria di prompt e template di hero animate per builder AI | Prompt per Lovable/Cursor/Claude | Freemium, piano illimitato ~10 $/mese (da verificare) | Nessuno: si copia il prompt | Idee di hero e di motion da tradurre nel concept; i prompt si adattano, non si incollano |
| [tympanus.net/codrops](https://tympanus.net/codrops/) | Demo e tutorial WebGL, shader e GSAP | **Vanilla JS**, Three.js, GSAP: il più vicino al nostro stack | Gratis; licenza delle demo da controllare demo per demo (di solito MIT, alcune solo uso personale) | Nessuno: codice su GitHub | Transizioni di immagini con shader, gallerie 3D, distorsioni allo scroll, effetti di testo cinetico |
| [reactbits.dev](https://reactbits.dev/) | Effetti di testo, sfondi animati e WebGL, componenti | React; ogni componente ha variante JS+CSS e Tailwind | Gratis, open source (licenza MIT + Commons Clause, da verificare) | CLI shadcn/jsrepo (`npx shadcn@latest add …`) | Split/blur/scramble text, sfondi Aurora/Silk/Particles/Threads, cursori, scroll velocity |
| [magicui.design](https://magicui.design/) | Componenti animati su shadcn | React, Tailwind, Motion | Gratis (MIT) + Pro a pagamento per template | Registry shadcn; **MCP ufficiale** (`@magicuidesign/mcp`) da collegare come connettore se serve | Marquee, number ticker, text reveal, globe, bento grid, border beam, shimmer |
| [21st.dev](https://21st.dev/) | Marketplace community di componenti UI (hero, sfondi, testi, shader) | React, Tailwind, shadcn | Componenti gratuiti, ognuno con la licenza del suo autore; MCP "Magic" con piano gratuito limitato e piano a pagamento (da verificare) | Registry shadcn (`npx shadcn@latest add "https://21st.dev/r/…"`); MCP Magic (`@21st-dev/magic`, richiede chiave API) | Hero animate, sfondi shader, card 3D, effetti di testo: si sceglie per idea e si riscrive |
| [unicorn.studio](https://www.unicorn.studio/) | Editor no-code di effetti WebGL (shader, distorsioni, particelle, interazione col mouse e con lo scroll) | Embed JS vanilla (`unicornStudio.js` + `data-us-project`), compatibile col nostro stack | Piano gratuito con badge; piani a pagamento per togliere il badge ed esportare (da verificare) | Nessun MCP; si progetta nell'editor e si esporta l'embed o il JSON della scena | Sfondi hero e transizioni shader; il file esportato va messo nella cartella del sito, niente dipendenza dal CDN in produzione se l'export lo consente |
| [shadergradient.co](https://www.shadergradient.co/) | Generatore di sfondi a gradiente 3D animati | Three.js; pacchetto React (`@shadergradient/react`) e componente Framer | Gratis, open source (MIT, da verificare) | Nessuno; parametri copiabili come URL/oggetto | Sfondi morbidi e materici: si copiano i parametri e si ricrea lo shader in Three.js nello stage del sito |
| [gsap.com/showcase](https://gsap.com/showcase/) | Vetrina di siti reali costruiti con GSAP | GSAP, spesso con Three.js/WebGL: è il nostro motore | Gratis da consultare; i siti sono opere dei loro autori, niente codice copiato | Nessuno | Ritmo dello scroll, pin e scrub, transizioni tra sezioni; l'effetto si ricostruisce con `docs/gsap/` e il motore condiviso |
| [awwwards.com](https://www.awwwards.com/) | Premi e archivio dei migliori siti web (Site of the Day, collezioni per tecnica e settore) | Vari | Gratis da consultare; i siti sono opere dei loro autori, niente codice né asset copiati | Nessuno | Direzione visiva, tipografia e ritmo; si cercano esempi per **settore del cliente** e per tecnica (WebGL, scroll, 3D) come metro di qualità prima del concept |
| [animmasterlib.dev](https://animmasterlib.dev/) | Libreria di animazioni indicata dal committente (indirizzo confermato dal committente) | **Da verificare** | **Da verificare** | **Da verificare** | — |

Note di verifica (2026-12-18): dal container di sviluppo i quattro domini non sono raggiungibili (rete limitata), quindi
i dati sopra vengono da ricerche web e da listini di terzi. Vanno confermati aprendo i siti; animmasterlib.dev non
compare nei motori di ricerca.

## Candidate da valutare (proposte, non ancora attive)

Il committente le controlla; quelle approvate passano nella tabella "Risorse attive".

| Dominio | Perché |
|---|---|
| [motion-primitives.com](https://motion-primitives.com/) | Primitive di motion pulite, open source |
| [cult-ui.com](https://www.cult-ui.com/) | Componenti animati shadcn, gratis |
| [godly.website](https://godly.website/) | Riferimenti di qualità per direzione visiva e ritmo |
| [lottiefiles.com](https://lottiefiles.com/) | Animazioni vettoriali leggere |

## Aggiungere un dominio

1. Aggiungere una riga alla tabella giusta con: cos'è, stack, costo e licenza (con link alla pagina licenza), MCP/CLI,
   cosa prendere.
2. Se offre un MCP utile, annotarlo: si collega dalle impostazioni dei connettori, non si installa nella repo.
3. Se la risorsa è a pagamento, scrivere chi ha la licenza; senza licenza si usa solo come ispirazione.
