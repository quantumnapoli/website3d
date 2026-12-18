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
| [animmasterlib.dev](https://animmasterlib.dev/) | Libreria di animazioni indicata dal committente | **Da verificare** | **Da verificare** | **Da verificare** | — |

Note di verifica (2026-12-18): dal container di sviluppo i quattro domini non sono raggiungibili (rete limitata), quindi
i dati sopra vengono da ricerche web e da listini di terzi. Vanno confermati aprendo i siti; animmasterlib.dev non
compare nei motori di ricerca.

## Candidate da valutare (proposte, non ancora attive)

Il committente le controlla; quelle approvate passano nella tabella "Risorse attive".

| Dominio | Perché |
|---|---|
| [reactbits.dev](https://reactbits.dev/) | Effetti testo, sfondi WebGL, componenti animati; gratis, open source, ha versione JS+CSS |
| [magicui.design](https://magicui.design/) | Componenti animati su shadcn, gratis + Pro; ha un MCP ufficiale |
| [motion-primitives.com](https://motion-primitives.com/) | Primitive di motion pulite, open source |
| [21st.dev](https://21st.dev/) | Marketplace di componenti con MCP "Magic" per agenti AI |
| [cult-ui.com](https://www.cult-ui.com/) | Componenti animati shadcn, gratis |
| [tympanus.net/codrops](https://tympanus.net/codrops/) | Demo e tutorial WebGL/GSAP di altissimo livello, codice vanilla: la fonte più compatibile col nostro stack |
| [gsap.com/showcase](https://gsap.com/showcase/) | Siti reali costruiti con GSAP |
| [awwwards.com](https://www.awwwards.com/) e [godly.website](https://godly.website/) | Riferimenti di qualità per direzione visiva e ritmo |
| [unicorn.studio](https://www.unicorn.studio/) | Effetti WebGL esportabili come embed JS |
| [shadergradient.co](https://www.shadergradient.co/) | Sfondi a gradiente 3D animati |
| [lottiefiles.com](https://lottiefiles.com/) | Animazioni vettoriali leggere |

## Aggiungere un dominio

1. Aggiungere una riga alla tabella giusta con: cos'è, stack, costo e licenza (con link alla pagina licenza), MCP/CLI,
   cosa prendere.
2. Se offre un MCP utile, annotarlo: si collega dalle impostazioni dei connettori, non si installa nella repo.
3. Se la risorsa è a pagamento, scrivere chi ha la licenza; senza licenza si usa solo come ispirazione.
