import LegalPageLayout from "@/components/LegalPageLayout";

export default function DocsPage() {
  return (
    <LegalPageLayout
      title="Documentazione venditori — StoreKey.eu"
      description="Guida per venditori StoreKey.eu: pubblicare app, giochi e licenze, requisiti dei file, approvazione dello staff, commissione 10% e payout."
      path="/documentazione"
      heading="Documentazione per venditori"
      intro="Come pubblicare e gestire i tuoi prodotti su StoreKey.eu, dall'account venditore alla consegna della licenza all'acquirente."
    >
      <section>
        <h2>1. Crea l'account venditore</h2>
        <p>
          Registrati e apri la <a className="text-primary underline" href="/dashboard">Dashboard venditore</a>.
          Da qui gestisci prodotti, licenze vendute e stato di approvazione.
        </p>
      </section>

      <section>
        <h2>2. Pubblica un prodotto</h2>
        <ul>
          <li>Scegli la categoria: app, gioco, licenza software o abbonamento.</li>
          <li>Inserisci nome, descrizione, prezzo in euro e piattaforme supportate (Windows, macOS, Linux, Android, iOS).</li>
          <li>Carica il file distribuibile (APK, EXE, DMG o pacchetto equivalente) oppure il meccanismo di consegna della chiave.</li>
        </ul>
      </section>

      <section>
        <h2>3. Verifica e approvazione</h2>
        <p>
          Ogni file caricato passa una scansione anti-malware e ogni prodotto viene rivisto
          manualmente dallo staff prima della pubblicazione. Finché il prodotto è in attesa non è
          visibile nello store e non può essere acquistato.
        </p>
      </section>

      <section>
        <h2>4. Vendite, commissione e payout</h2>
        <p>
          Lo store trattiene il 10% sul prezzo di vendita; il restante 90% viene accreditato
          al tuo account venditore. Le spese del fornitore di pagamento sono a carico dello
          store e non riducono il tuo incasso. Puoi seguire ordini e
          licenze emesse dalla sezione licenze della dashboard.
        </p>
      </section>

      <section>
        <h2>5. Gestione delle licenze</h2>
        <ul>
          <li>Ogni acquisto genera una licenza collegata all'account dell'acquirente.</li>
          <li>Puoi sospendere, ripristinare o riattivare una licenza dalla dashboard (utile in caso di abuso o pagamento revocato).</li>
          <li>Le licenze revocate non danno più accesso al download del prodotto.</li>
        </ul>
      </section>

      <section>
        <h2>Serve aiuto?</h2>
        <p>
          Se qualcosa non funziona, apri una richiesta dalla pagina
          <a className="text-primary underline" href="/supporto"> Supporto</a>.
        </p>
      </section>
    </LegalPageLayout>
  );
}
