import { useLocation } from "react-router-dom";
import Footer from "@/components/Footer";
import CookieConsent from "@/components/CookieConsent";
import ThemeToggle from "@/components/ThemeToggle";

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
        <ThemeToggle className="fixed bottom-4 left-4 z-40 h-11 w-11 rounded-full shadow-lg" />
      )}
      <CookieConsent />
    </div>
  );
}
