import LegalPageLayout from "@/components/LegalPageLayout";
import { REFUND_WINDOW, DIGITAL_WAIVER_TERMS_NOTE } from "@/lib/refund";

export default function TermsPage() {
  return (
    <LegalPageLayout
      title="Termini di Servizio — StoreKey.eu"
      description="Condizioni d'uso di StoreKey.eu: regole per acquirenti e venditori, commissione del 10%, licenze, rimborsi e sospensione degli account."
      path="/termini"
      heading="Termini di Servizio"
      intro="Usando StoreKey.eu accetti le condizioni descritte in questa pagina. Si applicano sia agli acquirenti che ai venditori che pubblicano prodotti sullo store."
    >
      <section>
        <h2>1. Il servizio</h2>
        <p>
          StoreKey.eu è un marketplace europeo che permette a venditori terzi di distribuire app,
          giochi, licenze software e abbonamenti. Il venditore resta titolare del prodotto e
          responsabile dei suoi contenuti; lo store gestisce la vendita, il pagamento e la consegna
          della licenza.
        </p>
      </section>

      <section>
        <h2>2. Account</h2>
        <ul>
          <li>Devi fornire dati veri e mantenere riservate le tue credenziali.</li>
          <li>Un account può essere sospeso in caso di violazione di questi termini, frode o distribuzione di file dannosi.</li>
          <li>Gli account venditore richiedono l'approvazione dello staff prima della pubblicazione dei prodotti.</li>
        </ul>
      </section>

      <section>
        <h2>3. Commissione</h2>
        <p>
          Su ogni vendita completata lo store trattiene una commissione del 10% sul prezzo di
          vendita. Le spese del fornitore di pagamento sono indicate nella pagina
          <a className="text-primary underline" href="/pagamenti-sicuri"> Pagamenti sicuri</a>.
          L'importo residuo viene accreditato al venditore.
        </p>
      </section>

      <section>
        <h2>4. Prodotti e licenze</h2>
        <ul>
          <li>Ogni prodotto deve essere pubblicato solo dal titolare dei diritti o da chi è autorizzato a distribuirlo.</li>
          <li>I file caricati vengono sottoposti a scansione anti-malware: i prodotti che risultano dannosi vengono bloccati.</li>
          <li>Le licenze acquistate sono personali e vincolate all'account dell'acquirente. Possono essere sospese in caso di pagamento revocato o chargeback.</li>
        </ul>
      </section>

      <section>
        <h2>5. Contenuti vietati</h2>
        <p>
          Non è consentito pubblicare software dannoso, contenuti che violano diritti di terzi,
          materiale illegale nell'Unione Europea o prodotti che raccolgono dati degli utenti senza
          informativa.
        </p>
      </section>

      <section>
        <h2>6. Consegna immediata e recesso</h2>
        <p>{DIGITAL_WAIVER_TERMS_NOTE}</p>
      </section>

      <section>
        <h2>7. Rimborsi</h2>
        <p>
          Se un prodotto non funziona o non corrisponde alla descrizione puoi richiedere il rimborso
          entro {REFUND_WINDOW} dall'acquisto tramite la pagina Supporto. Le richieste vengono valutate
          caso per caso; il rimborso comporta la revoca della licenza associata.
        </p>
      </section>

      <section>
        <h2>7. Limitazione di responsabilità</h2>
        <p>
          Lo store non è autore dei prodotti venduti dai venditori terzi e non garantisce che siano
          adatti a uno scopo specifico. Restano fermi i diritti riconosciuti ai consumatori dalla
          normativa europea applicabile.
        </p>
      </section>

      <section>
        <h2>8. Modifiche</h2>
        <p>
          Possiamo aggiornare questi termini per motivi legali o funzionali. Le modifiche rilevanti
          vengono comunicate agli utenti registrati prima di entrare in vigore.
        </p>
      </section>
    </LegalPageLayout>
  );
}
