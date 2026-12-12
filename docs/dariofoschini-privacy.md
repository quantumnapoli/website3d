# Dario Foschini — privacy e conformità (stato al 12/12/2026)

Cosa fa il sito (`sites/dariofoschini/`) e cosa resta da fare al titolare.

## Fatto

- **Font in casa:** Inter Tight, Instrument Serif e JetBrains Mono (licenza SIL OFL 1.1, pacchetti `@fontsource`)
  sono in `fonts/` e serviti dal dominio. Nessuna richiesta a Google. Nessuna mappa né video incorporati.
- **Nessun cookie, nessuno strumento di analisi o pixel.** Unico dato nel browser: la scelta sul banner
  (`localStorage`, chiave `df-consent`, 12 mesi), solo se compare il banner.
- **Banner del consenso fatto bene:** compare solo quando c'è qualcosa di terze parti da autorizzare, cioè il feed
  Instagram dal vivo (le immagini stanno sui server di Meta). "Accetto" / "Solo essenziali" / X = rifiuto.
  Prima del sì non parte nessuna richiesta verso Meta. Link "Preferenze cookie" nel footer per cambiare idea.
- **Informativa privacy su misura:** `privacy.html`, raggiungibile da `/privacy` e dal footer.
- **Politica di sicurezza sulle risorse** (`Content-Security-Policy` in `netlify.toml`): il browser rifiuta tutto
  ciò che non viene dal dominio, tranne le immagini Instagram (`*.cdninstagram.com`, `*.fbcdn.net`).
- **Nessun modulo di contatto:** si contatta via WhatsApp, email o telefono, quindi non si raccolgono dati sul sito.

## Da completare (dati che solo il titolare ha)

1. **Partita IVA e sede** dell'attività: in footer e in `privacy.html` (cerca "DA COMPLETARE").
2. Controllo dell'informativa da parte di un consulente (tempi di conservazione indicati: 12 mesi per i contatti
   senza rapporto, 10 anni per i clienti; modificarli se la prassi di Dario è diversa).
3. Se in futuro si attivano Google Analytics, Meta Pixel, mappe o video: vanno messi dietro al banner (stessa logica
   di `withConsent` in `main.js`) e l'informativa va aggiornata.

## Come ricontrollare

Finestra in incognito → F12 → scheda "Network" → ricarica: tutte le richieste devono andare al proprio dominio.
Lo stesso controllo, automatico, è stato eseguito prima della pubblicazione: 0 richieste verso altri domini,
0 cookie, 0 violazioni della politica sulle risorse.
