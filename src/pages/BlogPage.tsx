import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import LegalPageLayout from "@/components/LegalPageLayout";

const articles = [
  {
    lang: "it", label: "Italiano", title: "Come protegge StoreKey.eu account, prodotti e acquisti?",
    intro: "StoreKey.eu adotta più livelli di controllo: accessi protetti, verifiche sui file, revisione dei prodotti e controlli dei pagamenti sul server. Nessun singolo controllo elimina ogni rischio: la sicurezza richiede anche attenzione da parte di chi vende e acquista.",
    sections: [
      ["Come vengono protetti gli account?", "Per accedere alle aree riservate, venditori e staff devono completare la verifica in due passaggi con un’app Authenticator. Il login con password registra sul server i tentativi falliti e applica un blocco temporaneo contro i tentativi ripetuti."],
      ["Chi può accedere ai dati riservati?", "Le aree cliente, venditore e staff hanno permessi distinti. I controlli di autorizzazione limitano le operazioni ai soggetti abilitati; prezzo, stato dei pagamenti e assegnazione delle licenze non sono affidati alle sole informazioni inviate dal browser."],
      ["Cosa viene controllato prima della pubblicazione?", "Nella dashboard venditore, la scheda Controlli di sicurezza verifica la bozza, la sessione, la configurazione dei pagamenti, la consegna e l’esito della scansione. Gli esiti Superato, Attenzione e Bloccato aiutano a correggere i problemi: non pubblicano automaticamente il prodotto. L’approvazione finale resta allo staff."],
      ["Come vengono esaminati i file?", "I controlli interni verificano caratteristiche del file e segnali sospetti. Gli eseguibili richiedono una revisione manuale; i controlli di coerenza possono bloccare incongruenze tra file e prodotto. L’analisi dinamica in sandbox non è ancora collegata: una scansione pulita non equivale a una garanzia assoluta."],
      ["Come vengono verificati pagamenti e licenze?", "Il checkout passa da Stripe e la verifica del pagamento avviene sul server. Il gestore degli eventi Stripe controlla la firma delle notifiche prima di elaborarle. L’accesso alle chiavi di licenza è soggetto a verifiche di proprietà e validità, per evitare che un semplice cambiamento nel browser conceda diritti non autorizzati."],
      ["Come chiedere aiuto in sicurezza?", "L’assistente e il modulo ticket permettono di segnalare problemi senza pubblicare recapiti personali. Non condividere password, codici Authenticator o chiavi di licenza nelle conversazioni. Consulta Termini e Privacy prima di accettare le condizioni o acquistare."],
      ["Quali sono i limiti?", "Questa panoramica descrive le protezioni implementate, non una certificazione o la promessa di rischio zero. L’effettiva operatività dipende anche dalla configurazione dei servizi e dai collaudi. Nessuna garanzia universale di assenza di malware o di conformità normativa viene attribuita ai prodotti."],
    ],
  },
  {
    lang: "en", label: "English", title: "How does StoreKey.eu protect accounts, products and purchases?",
    intro: "StoreKey.eu uses several layers of checks: protected access, file checks, product review and server-side payment verification. No single check removes every risk: security also requires care from sellers and buyers.",
    sections: [
      ["How are accounts protected?", "Sellers and staff must complete two-step verification with an Authenticator app before accessing restricted areas. Password sign-in records failed attempts on the server and applies a temporary lockout against repeated attempts."],
      ["Who can access private data?", "Customer, seller and staff areas have separate permissions. Authorization checks restrict operations to eligible users; prices, payment status and license assignment do not rely solely on information sent by the browser."],
      ["What is checked before publication?", "The seller dashboard’s security checks review the draft, session, payment setup, delivery method and saved scan result. Passed, Warning and Blocked results help sellers resolve issues: they do not publish products automatically. Final approval remains with staff."],
      ["How are files examined?", "Internal checks examine file characteristics and suspicious signals. Executables require manual review; consistency checks can block mismatches between the file and the product. Dynamic sandbox analysis is not connected yet: a clean scan is not an absolute guarantee."],
      ["How are payments and licenses verified?", "Checkout uses Stripe and payment verification takes place on the server. The Stripe event handler checks notification signatures before processing them. Access to license keys is subject to ownership and validity checks, preventing a simple browser change from granting unauthorized rights."],
      ["How can you get help safely?", "The assistant and ticket form let users report issues without publishing personal contact details. Do not share passwords, Authenticator codes or license keys in conversations. Read the Terms and Privacy Policy before accepting the conditions or purchasing."],
      ["What are the limitations?", "This overview describes implemented protections, not a certification or a promise of zero risk. Actual operation also depends on service configuration and testing. No universal malware-free or regulatory compliance guarantee is made for products."],
    ],
  },
];

export default function BlogPage() {
  return (
    <LegalPageLayout title="Blog — La sicurezza di StoreKey.eu" description="Come StoreKey.eu protegge account, prodotti e acquisti: articolo in italiano e inglese sui controlli adottati e sui loro limiti." path="/blog" heading="Blog di StoreKey.eu">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4 text-foreground">
        <ShieldCheck className="h-6 w-6 text-primary" aria-hidden="true" />
        <span className="font-medium">Sicurezza e trasparenza · Security and transparency</span>
        <time className="text-xs text-muted-foreground" dateTime="2026-12-31">31 dicembre 2026</time>
      </div>
      <nav aria-label="Lingue dell’articolo" translate="no" className="notranslate flex gap-4">
        <a href="#articolo-it" className="text-primary underline underline-offset-4">Italiano</a>
        <a href="#articolo-en" className="text-primary underline underline-offset-4">English</a>
      </nav>
      {articles.map(article => (
        <article key={article.lang} id={`articolo-${article.lang}`} lang={article.lang} translate="no" className="notranslate scroll-mt-24 space-y-6 rounded-2xl border border-border bg-card p-5 sm:p-8">
          <header>
            <p className="mb-2 text-xs font-semibold tracking-wide text-primary">{article.label}</p>
            <h2 className="!text-2xl">{article.title}</h2>
            <p className="my-2 text-sm text-muted-foreground">{article.lang === "it" ? "Tempo di lettura stimato: 3 / 5 minuti" : "Estimated reading time: 3 / 5 minutes"}</p>
            <p className="text-base leading-7">{article.intro}</p>
          </header>
          {article.sections.map(([heading, text]) => (
            <section key={heading}>
              <h3 className="mb-2 text-base font-semibold text-foreground">{heading}</h3>
              <p className="leading-7">{text}</p>
            </section>
          ))}
        </article>
      ))}
      <nav aria-label="Approfondimenti" className="flex flex-wrap gap-x-6 gap-y-3 text-primary underline underline-offset-4">
        <Link to="/supporto">Supporto / Support</Link>
        <Link to="/privacy">Privacy</Link>
        <Link to="/termini">Termini / Terms</Link>
      </nav>
    </LegalPageLayout>
  );
}