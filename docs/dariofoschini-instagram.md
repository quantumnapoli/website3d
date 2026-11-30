# Dario Foschini — collegare il feed Instagram

Il sito (`sites/dariofoschini/`) mostra gli ultimi 12 post di @dario.foschini nella sezione "Instagram".
Gli ultimi 12 post li legge la funzione Netlify `netlify/functions/instagram.mjs`, servita su `/api/instagram`.
Finché manca il token, la pagina mostra la griglia statica con le foto del sito e il link al profilo.

## Cosa serve

1. **Account Instagram professionale** (Creator o Business). Si cambia dall'app:
   Impostazioni → Tipo di account e strumenti → Passa a un account professionale. È gratuito.
2. **Un'app su Meta for Developers** (developers.facebook.com) con il prodotto
   "Instagram API with Instagram Login". Non serve una Pagina Facebook.
3. Nell'app: aggiungere @dario.foschini come tester (ruolo "Instagram Tester"), accettare l'invito
   dall'app Instagram (Impostazioni → App e siti web → Inviti tester), poi generare il token
   di accesso dal pannello dell'API. Il permesso necessario è solo `instagram_business_basic`.
4. Il token generato dal pannello è a lunga durata (60 giorni).

## Dove metterlo

Netlify → progetto `dariofoschini` → Site configuration → Environment variables →
`IG_ACCESS_TOKEN` = il token (spuntare "Contains secret values"). Poi un nuovo deploy.
Il token non va mai nel codice né nel repository.

## Durata del token

Il token scade dopo 60 giorni se non viene rinnovato. Rinnovo (dopo almeno 24 ore dalla creazione):

```
GET https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=<TOKEN>
```

La risposta contiene il nuovo token: va sostituito in `IG_ACCESS_TOKEN`. Se si vuole automatizzare,
il passo successivo è una funzione pianificata Netlify che rinnova il token e lo salva in Netlify Blobs.

## Cache

La risposta resta in cache sulla CDN di Netlify per un'ora (`Netlify-CDN-Cache-Control`), quindi
Instagram viene interrogato al massimo una volta l'ora. Un post nuovo compare entro un'ora.
