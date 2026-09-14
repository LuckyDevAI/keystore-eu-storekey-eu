import Footer from "@/components/Footer";
import CookieConsent from "@/components/CookieConsent";

interface LayoutProps {
  children: React.ReactNode;
  hideFooter?: boolean;
}

export default function Layout({ children, hideFooter = false }: LayoutProps) {
  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex-1">{children}</div>
      {!hideFooter && <Footer />}
      <CookieConsent />
    </div>
  );
}
