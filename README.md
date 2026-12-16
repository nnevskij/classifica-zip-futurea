# Classifica Zip Futurea

Classifica giornaliera di Zip tra colleghi: ognuno inserisce il proprio tempo, la pagina calcola la classifica del giorno, della settimana, del mese e di sempre.

## Struttura

```
index.html     la pagina (HTML, CSS e JS in un unico file)
api/data.js    funzione serverless che legge e salva i dati su Upstash Redis
package.json   solo metadati, nessuna dipendenza da installare
```

I dati sono salvati in due hash Redis: `zipfuturea:players` e `zipfuturea:results`.

## Deploy su Vercel

1. **Carica il progetto.** Crea un repository su GitHub con il contenuto di questa cartella e importalo da vercel.com → *Add New… → Project*. In alternativa, dalla cartella:

   ```bash
   npx vercel
   ```

   Non serve configurare nulla: niente framework, niente build command.

2. **Collega il database.** Nel progetto su Vercel: *Storage → Create Database → Upstash for Redis* (il piano gratuito basta), poi *Connect* al progetto. Vercel aggiunge da solo le variabili d'ambiente (`KV_REST_API_URL` e `KV_REST_API_TOKEN`, oppure `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN`: la funzione accetta entrambe).

3. **Rideploya** (*Deployments → … → Redeploy*) perché la funzione veda le nuove variabili.

4. Apri il sito: in fondo alla pagina deve comparire il pallino verde con «Dati condivisi».

## Come si comporta la pagina

- Su Vercel con il database collegato: dati condivisi tra tutti, aggiornati ogni 20 secondi e quando si torna sulla scheda.
- Se il database non è collegato (o la pagina è aperta come file locale): modalità locale, i dati restano solo nel browser di chi la usa.
- Pubblicata come artifact su claude.ai: usa il database dell'artifact.

## Da sapere

- Chiunque abbia il link può inserire o cancellare tempi. Per limitarlo ai colleghi puoi attivare la protezione del deploy in *Settings → Deployment Protection* (password o accesso solo con account Vercel del team, a seconda del piano).
- I dati inseriti nell'artifact su claude.ai e quelli su Vercel sono separati: non si sincronizzano tra loro.
# classifica-zip-futurea
