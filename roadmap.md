# SaaS e abbonamenti
# Passkey
- [ ] Verificare il supporto dell'accesso con Passkey su Lovable Cloud prima di modificare login e account; mantenere la verifica TOTP obbligatoria per staff e venditori.
# Carrello e Preferiti
- [x] Carrello globale nell’intestazione, preferiti separati e azioni sui prodotti.
- [x] Persistenza e spostamento articoli verificati, sei test superati; apertura Stripe autenticata senza addebiti e verifica visiva desktop/telefono.
# Selettore lingue
- [x] Bandiera e sigla nel selettore lingue di tutte le pagine; bandiere locali in src/assets/flags, verifica visiva su desktop e telefono.
# Accesso amministratore
- [ ] Aggiungere statistiche reali, venditori, clienti, pagamenti e chat Qwen nella dashboard; verificare le sezioni con accesso admin.
- [x] Collegare /admi-dashboard alla dashboard amministratore esistente; verificato il reindirizzamento al login senza accesso.
- [x] Assegnare il ruolo admin ad admin.dev.ai@mailcripty.com; ruolo verificato e accesso autenticato confermato su /admi-dashboard e /admin.
# Assistente Qwen
- [ ] Knowledge base verificata per StoreKey, Gemello e MailCripty; nessun dato commerciale inventato.
- [ ] Conversazioni separate salvate nell'account, pagina dedicata e chiamate Qwen protette.
- [ ] Test di accesso, isolamento conversazioni e risposta reale Qwen; segnalare eventuali blocchi.

- [x] Metadati prodotto e dati abbonamenti protetti, elaborazione fatture idempotente.
- [x] Checkout, rinnovi, disdetta e ritiro chiavi con verifiche server implementati.
- [x] Form venditore, periodicità nello store e gestione cliente.
- [x] Test mirati, distribuzione funzioni e verifica pagine pubbliche.
- [ ] Collegare eventi Stripe di fatture/abbonamenti: nell'account test non risultano webhook configurati; richiede configurazione dell'endpoint e relativo segreto di firma.
- [ ] Verifica autenticata venditore → staff → acquisto → rinnovo → ritiro → disdetta: nessun utente registrato, nessuna sessione autorizzata disponibile.
- [x] Documentare risultati e limiti di verifica.