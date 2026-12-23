# Terme di Fontescura: togli il vapore, sotto c'è la notte

## Prompt del progetto

> procedi con i prossimi siti ispirati a scrolltide
>
> Allora, fammi 10 siti con la stessa idea, cioè avere comunque una La categoria di riferimento è un marchio inventato in cui poi possiamo trovare dei competitor, cioè delle aziende che fanno questa cosa, e cercare di fare dei video di riferimento.

Regole della collezione: `docs/COLLECTION-VOL5.md` (sito 7).

## Dati del progetto

- **Brand**: Terme di Fontescura, di fantasia. **Settore**: `wellness`. **Categoria**: Terme.
- **Sito ufficiale**: nessuno. Non esistono sede, orari, prezzi o listino: la pagina non ne indica.
- **Frase**: «Piscine termali calde, sauna e massaggi, di giorno e sotto le stelle.»
- **Dichiarati come esempio nella pagina**: temperature, durate, trattamenti, percorsi.

## Confronto con i concorrenti (23/12/2026)

I siti `termedisaturnia.it`, `qcterme.com` e `termemerano.it` **non si aprono** da questo ambiente (rete bloccata, non aggirata).
La tabella nasce solo dai riassunti della ricerca web: nessuna loro pagina è stata letta per intero, quindi va ricontrollata.

| Concorrente | Cosa comunica (dai risultati di ricerca) | Cosa facciamo noi | Fonti comparse nella ricerca |
|---|---|---|---|
| Terme di Saturnia | Piscine all'aperto con la temperatura dell'acqua, idromassaggi, percorso caldo e freddo, sauna, fanghi, ingresso prenotabile | Quattro vasche, ognuna con la sua temperatura in grande; vasca fredda; impacco di fango; prenotazione | [piscine e servizi](https://www.termedisaturnia.it/en/hot-spring-pools/pools-and-services/), [italia.it](https://www.italia.it/it/toscana/grosseto/terme-di-saturnia) |
| QC Terme | Percorso benessere, saune e bagni di vapore, ingresso di giorno e di sera, regolamenti con doccia obbligatoria e controindicazioni | Percorso per mezza giornata, giornata o sera; regole semplici; invito a chiedere al medico | [regolamento](https://www.qcterme.com/wp-content/uploads/2025/12/REGOLAMENTO-SALSOMAGGIORE.pdf), [domande frequenti](https://qcterme.com/faq/) |
| Terme Merano | Piscine interne ed esterne, area saune, regolamento, ultimo ingresso | Piscine e saune separate nel menu, sezione «Prima di venire» | [regolamento](https://www.termemerano.it/typo3conf/ext/bn_typo_dist/Resources/Public/client/PDF/02.02.2024_Regolamento_Terme_Merano.pdf), [italia.it](https://www.italia.it/it/alto-adige/bolzano/terme-merano) |

Nessun testo, foto o impaginazione ripresi. I nomi non compaiono nella pagina.

## Concept

- **Idea**: tutta la pagina è fatta di vapore. Copre, si apre, cambia scena e diventa lo sfondo su cui si legge.
- **Gesto**: mouse o dito tolgono il vapore. Di giorno sotto c'è la piscina di notte, e viceversa. Il pulsante «Guarda di notte» fa
  passare una mano su tutto lo schermo e scambia i due momenti. Lo scroll verticale non viene mai bloccato.
- **Come è fatto**: fluido simulato in WebGL2 (velocità, vortici, pressione) che trasporta tre cose: densità del vapore, apertura e grana.
  La mano spinge l'aria, il vapore si ammassa ai bordi e in circa dieci secondi si richiude. Codice in `vapore.js`.
- **Elementi che fluttuano**: tre gocce d'acqua che rifrangono capovolti i video (piscina, legno, montagna), neve al sole su tre piani.
  Dove si apre la notte, la neve lascia il posto alle stelle.
- **Palette**: blu montagna `#0c2238`, bruma `#dde7ed`, turchese notturno `#41dfe0`, petrolio `#06191f`, luce di lampada `#ffc46b`.
- **Font**: Host Grotesk, pesi 300-500.
- **Call to action**: sì, «Prenota», verso il modulo dimostrativo nella pagina.

## Storyboard

| # | Scena | Scroll | Immagine | Transizione |
|---|---|---|---|---|
| 1 | Prima schermata | La camera avanza verso l'acqua e il video segue lo scroll | Giorno, con uno squarcio sulla piscina di notte | Il vapore copre tutto |
| 2 | Piscine (fissa, 4 passi) | Esterna 36°, sotto le stelle 37°, con i gradini 33°, fredda 16° | Quattro inquadrature dei due video | Vapore tra un passo e l'altro |
| 3 | Saune (fissa, 3 passi) | Finlandese 85°, biosauna 60°, bagno di vapore 45° | Parete di legno disegnata dallo shader, poi mosaico nel vapore fitto | Fronte di vapore chiaro che sale |
| 4 | Massaggi | Elenco: si aggiungono alla richiesta | Finestra nel vapore sul video di giorno | Continua |
| 5 | Percorso consigliato | Curva della temperatura che cambia forma; con «Sera» il vapore diventa notte | SVG | Continua |
| 6 | Prima di venire | Cosa portare, buone regole, nota sul medico | Finestra sui gradini | Il vapore si apre |
| 7 | Prenota | Modulo dimostrativo | Piscina di notte e stelle | Fine |

## Video (Envato Elements, licenza per progetto, 23/12/2026)

| File | Titolo | Licenza |
|---|---|---|
| `hero*.mp4` | [Woman Relaxing in a Steaming Winter Pool](https://app.envato.com/stock-video/f1d2552d-c54c-460d-9c36-6209ca799cb9) | `a1cdecce-dafa-4810-b4f8-e25f8364f83c` |
| `notte*.mp4` | [Tranquil Swimming Pool at Night with Atmospheric Steam](https://app.envato.com/stock-video/aa991089-dad5-42d3-9aa7-7a008f7b1f38) | `4135c2ca-d8a5-4756-a9e3-3bd186353558` |

Riprese uniche, 7 s, 24 fps, ogni fotogramma chiave, senza testi (controllo del coordinatore). Sono due luoghi reali diversi: la pagina non dice dove.
Il giro del video ricomincia con una dissolvenza fatta nello shader. Stelle e neve sono aggiunte via codice, e la nota in fondo lo dice.

## Audio (Envato Elements)

- Musica: [Sanctuary Spa Loop](https://app.envato.com/music/d13d629b-7781-48f1-a44e-38fe997cd9e4), Purpleplanet, licenza `14e5516a-b078-4294-9940-41ced39716a4`, volume 0.16.
- Gesto: [Churning Pool Thermal Water Turbulent](https://app.envato.com/sound-effects/dd9bbf52-5fa9-4dbf-96a6-45f4d2478ff7), prosoundfx, licenza `f755b3eb-669e-45ba-a916-1ea189bc3e4f`.

## Checklist

- [x] Video fotorealistico, legato allo scroll nella prima scena
- [x] Scena WebGL narrativa con movimento di camera (WebGL2 diretto, senza Three.js: il motore non serviva e pesava)
- [x] Parallasse su più piani (sfondo, neve, gocce)
- [x] Trasformazione: giorno/notte, curva del percorso
- [x] Transizioni con il vapore, sezioni fisse, particelle, microinterazioni
- [x] Varianti touch e tastiera, movimento ridotto, riserva senza WebGL
- [ ] 60 fps su hardware reale: da misurare
- [ ] Prova su telefono vero

## Stato e note

- **Stato**: sviluppato, non pubblicato.
- **Autovalutazione**: 9/10 per prima schermata, gesto e transizioni; 8/10 nel complesso.
- **Limiti**: i ritagli stretti del video (gradini, finestra dei massaggi) sono morbidi, perché la ripresa è 1600x900; il vapore aiuta. La
  sauna è disegnata dallo shader, non è una ripresa. Su telefono la montagna resta dietro al titolo, scurita.
- **Non verificato**: fluidità su GPU vera e su iPhone, ascolto dell'audio, siti dei concorrenti letti per intero, nome nel registro marchi.
