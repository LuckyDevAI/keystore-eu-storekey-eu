import { Link } from "react-router-dom";
import Logo from "@/components/Logo";
import CartButton from "@/components/CartButton";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Seo from "@/components/Seo";
import LanguageSelector from "@/components/LanguageSelector";

type LegalPageLayoutProps = {
  title: string;
  description: string;
  path: string;
  heading: string;
  intro?: string;
  children: React.ReactNode;
};

export default function LegalPageLayout({
  title,
  description,
  path,
  heading,
  intro,
  children,
}: LegalPageLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <Seo title={title} description={description} path={path} />

      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-6">
          <Logo />
          <div className="flex items-center gap-2">
            <CartButton />
            <LanguageSelector />
            <Link to="/">
              <Button variant="ghost" size="sm" className="text-xs">
                <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                Home
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-12">
        <h1 className="text-3xl font-bold mb-3">{heading}</h1>
        {intro ? (
          <p className="text-sm text-muted-foreground mb-10 max-w-2xl">{intro}</p>
        ) : null}
        <div className="space-y-8 text-sm leading-relaxed text-muted-foreground [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground [&_h2]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5">
          {children}
        </div>
      </main>
    </div>
  );
}
