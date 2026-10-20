import { useLocation } from "react-router-dom";
import Footer from "@/components/Footer";
import CookieConsent from "@/components/CookieConsent";
import ThemeToggle from "@/components/ThemeToggle";
import LanguageSelector from "@/components/LanguageSelector";

interface LayoutProps {
  children: React.ReactNode;
  hideFooter?: boolean;
}

export default function Layout({ children, hideFooter = false }: LayoutProps) {
  const { pathname } = useLocation();
  return (
    <div className="min-h-screen flex flex-col">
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
