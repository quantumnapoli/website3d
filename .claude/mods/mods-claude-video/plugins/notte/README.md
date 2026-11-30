# notte

Fa lavorare Claude Code tutta la notte su un obiettivo, dentro un tetto di quota che scegli tu: una percentuale della settimana e un massimo per ogni finestra da 5 ore. Sotto usa gnhf (github.com/kunchenguid/gnhf), che fa un passo alla volta, salva ogni passo con un commit su un ramo gnhf/ in un worktree separato e annulla i passi che falliscono.

## Cosa serve

- Mac, Claude Code con le mod (2.1.287 o più nel terminale, 2.1.286 o più nell'app desktop) e un abbonamento Claude.
- gnhf: `npm install -g gnhf`
- Una cartella che è un repository git.

## Come si usa

```
/notte "scrivi i test che mancano per i percorsi del CRM" settimana 15% 5ore 80% stop "quando ogni percorso ha un test che passa"
/notte stato
/notte stop
```

- settimana 15%: la mod parte dalla percentuale di oggi e ferma il lavoro quando ha usato 15 punti della quota settimanale.
- 5ore 80%: quando la finestra da 5 ore arriva all'80%, la mod ferma gnhf alla fine del giro e lo fa ripartire dopo il reset.
- stop: la condizione che chiude il lavoro prima del tetto (facoltativa).

Il pannello Notte mostra la quota usata, i tetti e i commit. La mattina, alla prima sessione, compare il riassunto con i comandi per rivedere e unire il ramo.

## Limiti

- L'app di Claude (o il terminale con Claude Code) deve restare aperta e il Mac acceso: la percentuale della quota la legge la mod dalla sessione. gnhf tiene il Mac sveglio da solo.
- Se la sessione resta ferma per 15 minuti, la mod manda a Haiku un messaggio minimo per leggere la quota aggiornata.
- gnhf gira con `--dangerously-skip-permissions` dentro il suo worktree: dagli obiettivi chiusi e misurabili, su un repository di codice.


## Cosa scrivere dopo /notte

Cinque cose, in quest ordine: il problema e dove sta, cosa deve fare Claude, cosa non deve toccare, il budget, lo stop tra virgolette.

```
/notte [problema e dove sta]. [cosa deve fare]. [cosa non deve toccare]. Al massimo il [N]% del limite settimanale e l'[M]% delle sessioni di 5 ore. stop "[come capisce che ha finito]"
```

Claude di notte non vede la chat: il problema si scrive come a un collega che non sa niente. Lo stop e' una cosa che Claude puo' controllare (un test che passa, un comando senza errori). Senza percentuali la mod usa il 15% della settimana e l'80% delle 5 ore. Si lancia sempre dalla cartella del repository giusto.
