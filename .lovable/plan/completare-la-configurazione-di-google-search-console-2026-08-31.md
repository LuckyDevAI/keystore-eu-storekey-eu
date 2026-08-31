# Completare la configurazione di Google Search Console

## Stato attuale (verificato)

- Account Google Search Console collegato al progetto.
- Tag di verifica `google-site-verification` presente in `index.html` e **live** su https://storekey.eu/.
- Proprietà `https://storekey.eu/` **verificata** e aggiunta a Search Console (proprietario: luca.algeri@gmail.com).
- `https://storekey.eu/sitemap.xml` risponde correttamente (10 URL pubblici).

Manca solo un passaggio: l'invio della sitemap a Google è stato interrotto prima di completarsi.

## Cosa fare

1. Inviare `https://storekey.eu/sitemap.xml` alla proprietà verificata `https://storekey.eu/`.
2. Rileggere lo stato della sitemap per confermare che Google l'ha presa in carico.
3. Segnare come risolto il controllo SEO "Google Search Console isn't fully set up".

## Opzionale (consigliato da Google nella schermata che hai inviato)

Google suggerisce di coprire anche le varianti del sito. Al momento è verificata solo `https://storekey.eu/`, quindi `https://www.storekey.eu` non è coperta.

- Opzione A: aggiungere anche la proprietà URL-prefix `https://www.storekey.eu/` con la stessa verifica META (nessun DNS necessario).
- Opzione B: non fare nulla, perché il sito serve già i contenuti su storekey.eu senza www.

Dimmi se vuoi includere l'opzione A: in caso contrario procedo solo con l'invio della sitemap.

## Note tecniche

- Nessuna modifica al codice è necessaria: il tag di verifica e la sitemap sono già pubblicati.
- L'invio avviene tramite l'API di Search Console usando esclusivamente la proprietà esatta restituita da Google (`https://storekey.eu/`).
- Non verranno toccati robots.txt, canonical, metadati o altri contenuti.
