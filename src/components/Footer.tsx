import { Link } from "react-router-dom";
import Logo from "@/components/Logo";
import { useLanguage } from "@/hooks/useLanguage";

export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-border/60 px-6 py-12">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col items-center text-center gap-8">
          <div>
            <Logo variant="round" linkTo="/" className="mb-3 mx-auto" />
            <p className="text-sm text-muted-foreground max-w-xs" dangerouslySetInnerHTML={{ __html: t("footer.desc") }} />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-sm text-center">
            <div>
              <p className="font-semibold mb-3">{t("footer.store")}</p>
              <ul className="space-y-2 text-muted-foreground">
                <li><Link to="/store" className="hover:text-foreground transition-colors">{t("footer.apps")}</Link></li>
                <li><Link to="/store" className="hover:text-foreground transition-colors">{t("footer.games")}</Link></li>
                <li><Link to="/store" className="hover:text-foreground transition-colors">{t("footer.licenses")}</Link></li>
                <li><Link to="/store" className="hover:text-foreground transition-colors">{t("footer.subscriptions")}</Link></li>
              </ul>
            </div>
            <div>
              <p className="font-semibold mb-3">{t("footer.vendors")}</p>
              <ul className="space-y-2 text-muted-foreground">
                <li><Link to="/dashboard" className="hover:text-foreground transition-colors">{t("footer.dashboardLink")}</Link></li>
                <li><Link to="/documentazione" className="hover:text-foreground transition-colors">{t("footer.docs")}</Link></li>
                <li><Link to="/supporto" className="hover:text-foreground transition-colors">{t("footer.support")}</Link></li>
              </ul>
            </div>
            <div>
              <p className="font-semibold mb-3">{t("footer.legal")}</p>
              <ul className="space-y-2 text-muted-foreground">
                <li><Link to="/chi-siamo" className="hover:text-foreground transition-colors">Chi siamo</Link></li>
                <li><Link to="/pagamenti-sicuri" className="hover:text-foreground transition-colors">Pagamenti Sicuri</Link></li>
                <li><Link to="/privacy" className="hover:text-foreground transition-colors">{t("footer.privacy")}</Link></li>
                <li><Link to="/termini" className="hover:text-foreground transition-colors">{t("footer.terms")}</Link></li>
                <li><Link to="/cookie" className="hover:text-foreground transition-colors">{t("footer.cookies")}</Link></li>
              </ul>
            </div>
            <div>
              <p className="font-semibold mb-3">Clienti</p>
              <ul className="space-y-2 text-muted-foreground">
                <li><Link to="/account" className="hover:text-foreground transition-colors">Dashboard</Link></li>
                <li><Link to="/info" className="hover:text-foreground transition-colors">Informazioni</Link></li>
                <li><Link to="/blog" className="hover:text-foreground transition-colors">Blog</Link></li>
                <li><Link to="/assistente" className="hover:text-foreground transition-colors">Assistente chat</Link></li>
                <li><Link to="/agenti" className="hover:text-foreground transition-colors">Agenti AI · Qwen</Link></li>
                <li><Link to="/supporto" className="hover:text-foreground transition-colors">Supporto</Link></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="mt-10 pt-6 border-t border-border/60 flex flex-col items-center gap-4 text-xs text-muted-foreground text-center">
          <p>{t("footer.rights")}</p>
          <p>{t("footer.dma")}</p>
        </div>
      </div>
    </footer>
  );
}
