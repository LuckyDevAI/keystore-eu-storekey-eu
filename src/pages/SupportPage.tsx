import LegalPageLayout from "@/components/LegalPageLayout";
import SupportTicketForm from "@/components/SupportTicketForm";
import { REFUND_WINDOW } from "@/lib/refund";

export default function SupportPage() {
  return (
    <LegalPageLayout
      title="Supporto — Assistenza StoreKey.eu"
      description={`Assistenza per acquirenti e venditori StoreKey.eu: licenze non ricevute, rimborsi entro ${REFUND_WINDOW}, problemi di pagamento e approvazione prodotti.`}
      path="/supporto"
      heading="Supporto"
      intro="Qui trovi come risolvere i problemi più comuni e come contattarci se hai bisogno di assistenza sul tuo acquisto o sul tuo account venditore."
    >
      <section>
        <h2>Apri una richiesta di assistenza</h2>
        <p>
          Compila il modulo: ogni richiesta riceve un numero di pratica e puoi seguirne lo
          stato da questa pagina. Rispondiamo all'email indicata entro 24 ore lavorative.
        </p>
        <SupportTicketForm />
      </section>

      <section>
        <h2>Non ho ricevuto la licenza dopo l'acquisto</h2>
        <p>
          Le licenze vengono generate automaticamente al completamento del pagamento e sono sempre
          disponibili nella sezione <a className="text-primary underline" href="/my-licenses">Le mie licenze</a>.
          Se dopo qualche minuto la licenza non compare, contattaci indicando la data dell'acquisto e
          il nome del prodotto.
        </p>
      </section>

      <section>
        <h2>Rimborsi</h2>
        <p>
          Se il prodotto non funziona o non corrisponde alla descrizione, puoi chiedere il rimborso
          entro {REFUND_WINDOW} dall'acquisto. Scrivici indicando il problema riscontrato: verifichiamo la
          richiesta e, se accolta, il rimborso comporta la revoca della licenza.
        </p>
      </section>

      <section>
        <h2>Problemi di pagamento</h2>
        <p>
          I pagamenti sono gestiti da un fornitore certificato PCI DSS con autenticazione 3D Secure
          2.0. Se il pagamento viene rifiutato, verifica con la tua banca l'autorizzazione della
          transazione e riprova. Dettagli sui metodi accettati nella pagina
          <a className="text-primary underline" href="/pagamenti-sicuri"> Pagamenti sicuri</a>.
        </p>
      </section>

      <section>
        <h2>Sono un venditore</h2>
        <ul>
          <li>Il prodotto va pubblicato dalla <a className="text-primary underline" href="/dashboard">Dashboard venditore</a> e viene approvato manualmente dallo staff prima di comparire nello store.</li>
          <li>Ogni file caricato viene sottoposto a scansione anti-malware: se il controllo rileva minacce la pubblicazione viene bloccata.</li>
          <li>Guida completa alla pubblicazione nella <a className="text-primary underline" href="/documentazione">Documentazione</a>.</li>
        </ul>
      </section>

      <section>
        <h2>Contatti</h2>
        <p>
          Assistenza via email a <a className="text-primary underline" href="mailto:support@mailcripty.com">support@mailcripty.com</a>.
          Indica sempre l'email del tuo account e, se riguarda un acquisto, il nome del prodotto.
        </p>
      </section>
    </LegalPageLayout>
  );
}
