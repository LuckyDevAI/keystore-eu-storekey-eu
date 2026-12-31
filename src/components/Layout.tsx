import { useLocation } from "react-router-dom";
import Footer from "@/components/Footer";
import CookieConsent from "@/components/CookieConsent";
import ThemeToggle from "@/components/ThemeToggle";
import LanguageSelector from "@/components/LanguageSelector";
import CartButton from "@/components/CartButton";
import Logo from "@/components/Logo";

interface LayoutProps {
  children: React.ReactNode;
  hideFooter?: boolean;
}

export default function Layout({ children, hideFooter = false }: LayoutProps) {
  const { pathname } = useLocation();
  const hasHeader = ["/", "/store", "/blog", "/admin", "/admi-dashboard", "/account", "/my-licenses", "/dashboard", "/dashboard/licenses", "/pagamenti-sicuri", "/privacy", "/termini", "/cookie", "/chi-siamo", "/info", "/supporto", "/documentazione"].includes(pathname) || pathname.startsWith("/agenti");
  return (
    <div className="min-h-screen flex flex-col">
      {!hasHeader && <header className="border-b border-border bg-background"><div className="mx-auto flex min-h-14 max-w-7xl items-center justify-between px-4"><Logo size="sm" /><CartButton /></div></header>}
      <div className="flex-1">{children}</div>
      {!hideFooter && <Footer />}
      {pathname !== "/" && (
        <div className="fixed bottom-4 left-4 z-40 flex items-center gap-2">
          <ThemeToggle className="h-11 w-11 rounded-full shadow-lg" />
          <div className="[&_div.absolute]:bottom-full [&_div.absolute]:top-auto [&_div.absolute]:mb-2 [&_div.absolute]:left-0 [&_div.absolute]:right-auto">
            <LanguageSelector />
          </div>
        </div>
      )}
      <CookieConsent />
    </div>
  );
}
