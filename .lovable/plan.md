# SaaS e abbonamenti su StoreKey.eu

## Obiettivo
Integrare SaaS e pagamenti ricorrenti nella dashboard venditore esistente, senza sostituirla con il mockup allegato e senza cambiare gli accessi cliente/venditore.

## Esperienza venditore
- Separare categoria, modalità di consegna e modello di prezzo.
- Aggiungere SaaS con acquisto singolo oppure abbonamento mensile/annuale; mostrare prezzo e periodicità nel catalogo.
- Per SaaS nascondere l’upload del file e permettere un URL HTTPS di attivazione e istruzioni. Usare una chiave StoreKey individuale per ciascun acquisto, mai una chiave master condivisa tra clienti.
- Salvare e modificare questi dati realmente, mantenendo prodotti, guadagni, licenze e Conformità AI già presenti.
- Approvazione dello staff prima della vendita; non offrire piani gratuiti, prove gratuite o addebiti a consumo in questa fase.

## Esperienza cliente
- Pagamento ricorrente con Stripe già collegato, riepilogo della periodicità e consenso alla consegna digitale.
- Nell’area personale mostrare stato, periodo pagato, prossimo rinnovo e disdetta tramite la pagina di gestione Stripe.
- Disdetta alla fine del periodo pagato; nessuna perdita anticipata dell’accesso già acquistato.
- Chiave ritirabile con il flusso protetto esistente, senza esporla nel catalogo o nelle email.
- Distinguere annullamento del rinnovo e richiesta di rimborso; mantenere la garanzia StoreKey dalla fonte unica attuale.

## Pagamenti e licenze
- Attivare l’accesso solo dopo pagamento verificato. Ogni fattura pagata genera un solo movimento e rinnova la stessa licenza fino alla fine del periodo effettivamente pagato.
- Un pagamento fallito non estende l’accesso: alla scadenza del periodo pagato la licenza diventa inutilizzabile; il recupero del pagamento può riattivarla, senza superare sospensioni manuali dello staff.
- Gestire eventi duplicati, fuori ordine, rimborsi e contestazioni senza duplicare incassi o licenze.
- Commissione ordinaria StoreKey del 10%, con eventuali tariffe venditore già configurate mantenute; spese Stripe a carico dello store. Ogni rinnovo segue il ciclo di liquidazione mensile e i 14 giorni di attesa già previsti.

## Sicurezza e limiti della prima versione
- L’URL SaaS è un collegamento di attivazione per il cliente: il server non esegue richieste a indirizzi arbitrari inseriti dai venditori.
- Non introdurre credenziali API pubbliche, chiavi master o inventari di codici di terzi. La connessione automatica a un SaaS esterno richiederà un’integrazione dedicata successiva: la chiave StoreKey, da sola, non abilita il servizio del venditore.
- Rendere gli eventi Stripe rigorosamente verificati: se manca il segreto di firma, rifiutare l’evento anziché accettare JSON non verificato.
- Lasciare invariato il flusso dei file binari; i miglioramenti del sistema antimalware non rientrano in questo intervento.

## Dettagli tecnici
- Migrazioni additive per metadati di consegna/fatturazione, collegamenti Stripe, abbonamenti, identificativi fatture ed eventi elaborati; compatibilità degli acquisti storici con il pagamento singolo.
- Accesso con identità autenticata, policy e GRANT espliciti; dati di abbonamento visibili solo al cliente, al venditore interessato e allo staff. Nessuna credenziale nella tabella pubblica dei prodotti.
- Prezzi Stripe ricorrenti identificati e persistiti per ogni offerta approvata; cambiare il prezzo crea una nuova versione, senza modificare gli abbonamenti già attivi.
- Estendere checkout, webhook e verifica pagamento esistenti; usare l’identità Stripe collegata all’utente, non una ricerca per email come prova di proprietà.
- Per i nuovi abbonamenti usare addebiti sulla piattaforma e registrare il netto dovuto: evitare trasferimenti immediati che aggirino il periodo di attesa. Riutilizzare la gestione liquidazioni esistente, senza introdurre pianificazioni automatiche o cambiare i pagamenti singoli storici.
- Il checkout completato non basta a provare il rinnovo: elaborare fatture pagate e ciclo di vita dell’abbonamento con vincoli univoci e transazioni idempotenti.
- Validazione Zod su client e server; verifiche della licenza applicate dal server anche dopo la scadenza. Condividere le regole essenziali con test mirati e registrare le scelte strutturali nelle istruzioni del progetto.

## Verifica prima della consegna
- Test di pagamento singolo invariato, primo pagamento ricorrente, rinnovo, evento duplicato, errore di pagamento, recupero, disdetta e isolamento dei dati tra utenti.
- Esempio concreto: su 50 € con commissione del 10%, netto venditore 45 €, senza sottrarre le spese Stripe; verifica del periodo di attesa di 14 giorni.
- Provare il percorso autenticato venditore → approvazione → acquisto cliente → ritiro chiave → disdetta in modalità test, usando gli account autorizzati disponibili.
- Se mancano account autorizzati o eventi Stripe configurabili, indicare chiaramente ciò che resta non verificato; nessuna dichiarazione di pagamenti live funzionanti senza prova.