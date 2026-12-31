# SaaS e abbonamenti
# Controlli pre-pubblicazione venditore
- [x] Aggiungere la scheda interna con lettura aggiornata delle proprie bozze, esiti e azioni correttive, senza pubblicazione automatica.
- [x] Verificare regole ed errori di lettura (46 test superati) e schermata desktop/telefono con dati simulati.
- Accesso con un venditore reale non verificato: la sessione disponibile è di un cliente, senza permessi venditore.
# Passkey
- [x] Verificato il supporto: la documentazione Lovable Cloud non conferma l'accesso Passkey nativo; le API WebAuthn del client installato riguardano MFA, non l'accesso primario.
- [ ] Aggiungere l'accesso Passkey solo quando Lovable Cloud ne consente l'abilitazione verificabile; blocco attuale: metodo non documentato né configurabile con gli strumenti Cloud disponibili. Login e TOTP esistenti invariati.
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
- [x] Documentare risultati e limiti di verifica.# Standard OMNI
- [x] Consenso bloccante al primo accesso, tutorial, eliminazione account, FAQ no-rimborso IT/EN, 30 lingue (arabo da destra a sinistra), piani venditore mostrati.
- [ ] Pagamento online dei piani venditore 19,90/49,60 €: serve l'evento Stripe di rinnovo (webhook non configurato) prima di attivarlo.
