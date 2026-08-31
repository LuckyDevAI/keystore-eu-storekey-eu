import LegalPageLayout from "@/components/LegalPageLayout";

export default function PrivacyPage() {
  return (
    <LegalPageLayout
      title="Privacy Policy — KeyStore10.eu"
      description="Come KeyStore10.eu raccoglie, usa e protegge i tuoi dati personali: base giuridica, conservazione, diritti GDPR e fornitori coinvolti."
      path="/privacy"
      heading="Privacy Policy"
      intro="Questa pagina descrive quali dati personali trattiamo quando usi KeyStore10.eu, per quali finalità e quali diritti puoi esercitare ai sensi del GDPR (Regolamento UE 2016/679)."
    >
      <section>
        <h2>Dati che raccogliamo</h2>
        <ul>
          <li><strong>Dati di account:</strong> indirizzo email, password (in forma cifrata), nome visualizzato e ruolo (acquirente, venditore, staff).</li>
          <li><strong>Dati di acquisto:</strong> prodotti acquistati, importi, licenze generate e stato degli ordini.</li>
          <li><strong>Dati di pagamento:</strong> gestiti direttamente dal fornitore di pagamento. I numeri di carta non transitano né vengono conservati sui nostri sistemi.</li>
          <li><strong>Dati tecnici essenziali:</strong> log di accesso e di errore necessari alla sicurezza del servizio.</li>
        </ul>
      </section>

      <section>
        <h2>Finalità e base giuridica</h2>
        <ul>
          <li>Erogazione del servizio e gestione degli acquisti — esecuzione del contratto (art. 6.1.b GDPR).</li>
          <li>Sicurezza, prevenzione frodi e scansione anti-malware dei file caricati — legittimo interesse (art. 6.1.f).</li>
          <li>Adempimenti fiscali e contabili — obbligo legale (art. 6.1.c).</li>
        </ul>
      </section>

      <section>
        <h2>Fornitori che trattano dati per noi</h2>
        <ul>
          <li>Fornitore di pagamento per l'elaborazione delle transazioni e i payout ai venditori.</li>
          <li>Fornitore di infrastruttura cloud per database, autenticazione e archiviazione dei file.</li>
          <li>Servizio di analisi anti-malware per la verifica dei file distribuiti sullo store.</li>
        </ul>
      </section>

      <section>
        <h2>Conservazione</h2>
        <p>
          Conserviamo i dati di account finché l'account resta attivo. I dati relativi a ordini,
          licenze e fatturazione sono conservati per il periodo richiesto dalla normativa fiscale
          applicabile. Alla cancellazione dell'account rimuoviamo i dati non soggetti a obblighi di
          conservazione.
        </p>
      </section>

      <section>
        <h2>I tuoi diritti</h2>
        <p>
          Puoi chiedere in ogni momento accesso, rettifica, cancellazione, limitazione, portabilità
          dei tuoi dati e opporti a un trattamento basato sul legittimo interesse. Per esercitare
          questi diritti usa la pagina <a className="text-primary underline" href="/supporto">Supporto</a>.
          Hai inoltre diritto di reclamo presso l'autorità di controllo del tuo Paese.
        </p>
      </section>

      <section>
        <h2>Trasferimenti extra-UE</h2>
        <p>
          L'infrastruttura è configurata per operare all'interno dello Spazio Economico Europeo.
          Quando un fornitore tratta dati fuori dallo SEE, il trasferimento avviene sulla base di
          clausole contrattuali standard approvate dalla Commissione Europea.
        </p>
      </section>
    </LegalPageLayout>
  );
}
