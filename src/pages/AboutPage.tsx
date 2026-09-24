import LegalPageLayout from "@/components/LegalPageLayout";
import { REFUND_WINDOW } from "@/lib/refund";

export default function AboutPage() {
  return (
    <LegalPageLayout
      title="Chi siamo — StoreKey.eu, lo store europeo di app e licenze"
      description="Chi c'è dietro StoreKey.eu: missione, sede europea, contatti reali e come tuteliamo acquirenti e venditori con il 10% di commissione."
      path="/chi-siamo"
      heading="Chi siamo"
      intro="StoreKey.eu è uno store digitale europeo per app, giochi, licenze software e abbonamenti, con una commissione del 10% per i venditori: il 30% in meno rispetto agli store tradizionali."
    >
      <section>
        <h2>Cosa fa StoreKey.eu?</h2>
        <p>
          StoreKey.eu è un mercato digitale europeo dove sviluppatori e rivenditori
          pubblicano app, giochi, licenze software e abbonamenti. Lo store trattiene solo il
          10% su ogni vendita: il venditore incassa il 90%, e i prezzi per chi acquista
          restano più bassi.
        </p>
      </section>

      <section>
        <h2>Perché fidarsi di noi</h2>
        <ul>
          <li>Ogni prodotto è approvato manualmente dal nostro staff prima della pubblicazione.</li>
          <li>Tutti i file caricati passano una scansione anti-malware; le minacce bloccano l'account del venditore.</li>
          <li>I pagamenti sono gestiti da un fornitore certificato PCI DSS con autenticazione 3D Secure 2.0: non conserviamo dati delle carte.</li>
          <li>Le chiavi di licenza sono consegnate con un link di ritiro monouso e ogni assegnazione è registrata a nome dell'acquirente.</li>
          <li>Diritto di rimborso entro {REFUND_WINDOW} se la licenza non funziona o non corrisponde alla descrizione.</li>
        </ul>
      </section>

      <section>
        <h2>Dove siamo</h2>
        <p>
          Operiamo nell'Unione Europea e applichiamo il GDPR a tutti i dati personali dei
          nostri utenti. I dati sono trattati su infrastruttura conforme alle normative
          europee.
        </p>
      </section>

      <section>
        <h2>Contatti</h2>
        <p>
          Assistenza e informazioni:{" "}
          <a className="text-primary underline" href="mailto:support@mailcripty.com">
            support@mailcripty.com
          </a>
          . Per richieste tracciabili con numero di pratica usa il modulo nella pagina{" "}
          <a className="text-primary underline" href="/supporto">
            Supporto
          </a>
          .
        </p>
      </section>

      <section>
        <h2>Dati societari</h2>
        <p>
          Ragione sociale, sede legale e partita IVA verranno pubblicati qui: sono dati
          obbligatori per un venditore europeo e li aggiungiamo appena disponibili.
        </p>
      </section>
    </LegalPageLayout>
  );
}
