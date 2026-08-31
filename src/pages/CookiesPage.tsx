import LegalPageLayout from "@/components/LegalPageLayout";

export default function CookiesPage() {
  return (
    <LegalPageLayout
      title="Cookie Policy — KeyStore10.eu"
      description="Quali cookie e tecnologie di archiviazione locale usa KeyStore10.eu: sessione, preferenze di lingua e pagamento. Nessun cookie pubblicitario."
      path="/cookie"
      heading="Cookie Policy"
      intro="KeyStore10.eu usa il numero minimo di cookie necessari a far funzionare login, lingua e pagamenti. Non usiamo cookie pubblicitari né di profilazione."
    >
      <section>
        <h2>Cookie tecnici e archiviazione locale</h2>
        <ul>
          <li><strong>Sessione di accesso:</strong> conserva il token che ti mantiene collegato al tuo account tra una visita e l'altra.</li>
          <li><strong>Preferenza di lingua:</strong> memorizza la lingua europea selezionata nel selettore, salvata nel browser.</li>
          <li><strong>Pagamento:</strong> il fornitore di pagamento imposta cookie propri sulle pagine di checkout per prevenzione frodi e autenticazione 3D Secure.</li>
        </ul>
      </section>

      <section>
        <h2>Cosa non usiamo</h2>
        <p>
          Nessun cookie di advertising, retargeting o profilazione comportamentale. Per questo non
          viene mostrato un banner di consenso: i cookie impiegati sono strettamente necessari al
          servizio richiesto.
        </p>
      </section>

      <section>
        <h2>Gestire i cookie</h2>
        <p>
          Puoi eliminare o bloccare i cookie dalle impostazioni del tuo browser. Bloccando i cookie
          tecnici, però, il login e il checkout non potranno funzionare correttamente.
        </p>
      </section>
    </LegalPageLayout>
  );
}
