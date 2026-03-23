import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import smartphoneMockup from "@/assets/smartphone-mockup.png";
import desktopMockup from "@/assets/desktop-mockup.png";
import logoHorizontal from "@/assets/logo-horizontal.png";
import logoRound from "@/assets/logo-round.png";
import LanguageSelector from "@/components/LanguageSelector";
import { useLanguage } from "@/hooks/useLanguage";
import {
  ShieldCheck,
  Percent,
  Globe,
  Smartphone,
  Users,
  BarChart3,
  ArrowRight,
  Star,
  Download,
  Store,
  ChevronRight,
} from "lucide-react";

function useScrollReveal() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add("animate-in");
          observer.unobserve(el);
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return ref;
}

function RevealSection({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useScrollReveal();
  return (
    <div
      ref={ref}
      className={`opacity-0 translate-y-5 blur-[2px] transition-all duration-700 ease-out [&.animate-in]:opacity-100 [&.animate-in]:translate-y-0 [&.animate-in]:blur-0 ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

export default function Index() {
  const { t } = useLanguage();

  const featureIcons = [Percent, Globe, Smartphone, ShieldCheck, Users, BarChart3];
  const featureKeys = [
    { title: "feat.commission" as const, desc: "feat.commissionDesc" as const },
    { title: "feat.european" as const, desc: "feat.europeanDesc" as const },
    { title: "feat.devices" as const, desc: "feat.devicesDesc" as const },
    { title: "feat.security" as const, desc: "feat.securityDesc" as const },
    { title: "feat.dashboard" as const, desc: "feat.dashboardDesc" as const },
    { title: "feat.analytics" as const, desc: "feat.analyticsDesc" as const },
  ];

  const categoryKeys = [
    { name: "cat.mobile" as const, count: "2.400+", icon: Smartphone },
    { name: "cat.licenses" as const, count: "850+", icon: Store },
    { name: "cat.subscriptions" as const, count: "1.200+", icon: Star },
    { name: "cat.games" as const, count: "3.100+", icon: Download },
  ];

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link to="/" className="flex items-center gap-2">
            <img src={logoHorizontal} alt="StoreKey.eu" className="h-14" />
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">{t("nav.advantages")}</a>
            <a href="#categories" className="text-sm text-muted-foreground hover:text-foreground transition-colors">{t("nav.categories")}</a>
            <a href="#vendors" className="text-sm text-muted-foreground hover:text-foreground transition-colors">{t("nav.vendors")}</a>
          </div>

          <div className="flex items-center gap-3">
            <LanguageSelector />
            <Link to="/login">
              <Button variant="ghost" size="sm">{t("nav.login")}</Button>
            </Link>
            <Link to="/register">
              <Button size="sm" className="active:scale-[0.97] transition-transform">
                {t("nav.start")}
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative px-6 pt-20 pb-28 md:pt-32 md:pb-36">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 h-[500px] w-[500px] rounded-full bg-primary/8 blur-3xl" />
          <div className="absolute -bottom-20 -left-20 h-[300px] w-[300px] rounded-full bg-accent/10 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-6xl">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <RevealSection>
                <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm text-primary mb-8">
                  <Globe className="h-3.5 w-3.5" />
                  {t("hero.badge")}
                </div>
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.05] text-balance">
                  {t("hero.title1")}
                  <span className="text-primary">low cost</span>{t("hero.title2")}
                </h1>
              </RevealSection>

              <RevealSection className="mt-6" delay={150}>
                <p className="text-lg md:text-xl text-muted-foreground leading-relaxed text-pretty max-w-lg">
                  {t("hero.desc")}
                </p>
              </RevealSection>

              <RevealSection className="flex flex-wrap gap-4 mt-10" delay={300}>
                <Link to="/register">
                  <Button size="lg" className="h-13 px-8 text-base active:scale-[0.97] transition-transform shadow-lg shadow-primary/20">
                    {t("hero.cta1")}
                    <ArrowRight className="ml-1 h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/store">
                  <Button variant="outline" size="lg" className="h-13 px-8 text-base active:scale-[0.97] transition-transform">
                    {t("hero.cta2")}
                  </Button>
                </Link>
              </RevealSection>

              {/* Stats */}
              <RevealSection className="mt-16 grid grid-cols-3 gap-6 max-w-xl" delay={450}>
                <div className="text-center md:text-left">
                  <p className="text-3xl md:text-4xl font-bold tracking-tight text-primary tabular-nums">10%</p>
                  <p className="text-sm font-medium mt-1">{t("stats.commission")}</p>
                  <p className="text-xs text-muted-foreground">{t("stats.commissionSub")}</p>
                </div>
                <div className="text-center md:text-left">
                  <p className="text-3xl md:text-4xl font-bold tracking-tight text-primary tabular-nums">27</p>
                  <p className="text-sm font-medium mt-1">{t("stats.countries")}</p>
                  <p className="text-xs text-muted-foreground">{t("stats.countriesSub")}</p>
                </div>
                <div className="text-center md:text-left">
                  <p className="text-3xl md:text-4xl font-bold tracking-tight text-primary tabular-nums">0€</p>
                  <p className="text-sm font-medium mt-1">{t("stats.zeroCost")}</p>
                  <p className="text-xs text-muted-foreground">{t("stats.zeroCostSub")}</p>
                </div>
              </RevealSection>
            </div>

            {/* Right — device mockups */}
            <RevealSection className="relative hidden lg:flex items-end justify-center" delay={400}>
              <img src={desktopMockup} alt="StoreKey dashboard su desktop" className="w-full max-w-md drop-shadow-2xl" loading="lazy" />
              <img src={smartphoneMockup} alt="StoreKey app su smartphone" className="absolute -bottom-6 -left-4 w-36 drop-shadow-xl" loading="lazy" />
            </RevealSection>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="px-6 py-24 bg-card/50">
        <div className="mx-auto max-w-6xl">
          <RevealSection className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">{t("features.title")}</h2>
            <p className="text-muted-foreground mt-4 text-lg">{t("features.subtitle")}</p>
          </RevealSection>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {featureKeys.map((f, i) => {
              const Icon = featureIcons[i];
              return (
                <RevealSection key={f.title} delay={i * 80}>
                  <div className="group rounded-2xl border border-border/60 bg-card p-7 shadow-sm hover:shadow-md hover:border-primary/20 transition-all duration-300 h-full">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary mb-5 group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-lg font-semibold mb-2">{t(f.title)}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{t(f.desc)}</p>
                  </div>
                </RevealSection>
              );
            })}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section id="categories" className="px-6 py-24">
        <div className="mx-auto max-w-6xl">
          <RevealSection className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">{t("categories.title")}</h2>
            <p className="text-muted-foreground mt-4 text-lg">{t("categories.subtitle")}</p>
          </RevealSection>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {categoryKeys.map((c, i) => (
              <RevealSection key={c.name} delay={i * 100}>
                <div className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card p-8 text-center hover:border-primary/30 transition-all duration-300 cursor-pointer active:scale-[0.97]">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary mx-auto mb-5 group-hover:scale-110 transition-transform duration-300">
                    <c.icon className="h-7 w-7" />
                  </div>
                  <h3 className="text-lg font-semibold">{t(c.name)}</h3>
                  <p className="text-2xl font-bold text-primary mt-2 tabular-nums">{c.count}</p>
                  <p className="text-xs text-muted-foreground mt-1">{t("categories.available")}</p>
                </div>
              </RevealSection>
            ))}
          </div>
        </div>
      </section>

      {/* Vendor CTA */}
      <section id="vendors" className="px-6 py-24 bg-card/50">
        <div className="mx-auto max-w-6xl">
          <RevealSection>
            <div className="relative overflow-hidden rounded-3xl bg-primary p-10 md:p-16 text-primary-foreground">
              <div className="absolute -top-20 -right-20 h-[300px] w-[300px] rounded-full bg-white/10 blur-3xl" />
              <div className="relative max-w-2xl">
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight leading-tight whitespace-pre-line">
                  {t("vendor.title")}
                </h2>
                <p className="mt-5 text-lg text-primary-foreground/80 leading-relaxed max-w-lg">
                  {t("vendor.desc")}
                </p>
                <div className="flex flex-wrap gap-4 mt-8">
                  <Link to="/register">
                    <Button size="lg" variant="secondary" className="h-13 px-8 text-base font-semibold active:scale-[0.97] transition-transform">
                      {t("vendor.cta")}
                      <ChevronRight className="ml-1 h-4 w-4" />
                    </Button>
                  </Link>
                </div>
                <div className="flex gap-8 mt-10 text-sm">
                  <div>
                    <p className="text-2xl font-bold">{t("vendor.earnings")}</p>
                    <p className="text-primary-foreground/70">{t("vendor.earningsLabel")}</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{t("vendor.review")}</p>
                    <p className="text-primary-foreground/70">{t("vendor.reviewLabel")}</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{t("vendor.always")}</p>
                    <p className="text-primary-foreground/70">{t("vendor.alwaysLabel")}</p>
                  </div>
                </div>
              </div>
            </div>
          </RevealSection>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/60 px-6 py-12">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col md:flex-row justify-between gap-8">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <img src={logoRound} alt="StoreKey.eu" className="h-10 w-10 rounded-full" />
                <span className="font-semibold text-lg" style={{ fontFamily: "'Space Grotesk', system-ui" }}>
                  StoreKey.eu
                </span>
              </div>
              <p className="text-sm text-muted-foreground max-w-xs">{t("footer.desc")}</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-8 text-sm">
              <div>
                <p className="font-semibold mb-3">{t("footer.store")}</p>
                <ul className="space-y-2 text-muted-foreground">
                  <li><a href="#" className="hover:text-foreground transition-colors">{t("footer.apps")}</a></li>
                  <li><a href="#" className="hover:text-foreground transition-colors">{t("footer.games")}</a></li>
                  <li><a href="#" className="hover:text-foreground transition-colors">{t("footer.licenses")}</a></li>
                  <li><a href="#" className="hover:text-foreground transition-colors">{t("footer.subscriptions")}</a></li>
                </ul>
              </div>
              <div>
                <p className="font-semibold mb-3">{t("footer.vendors")}</p>
                <ul className="space-y-2 text-muted-foreground">
                  <li><a href="#" className="hover:text-foreground transition-colors">{t("footer.dashboardLink")}</a></li>
                  <li><a href="#" className="hover:text-foreground transition-colors">{t("footer.docs")}</a></li>
                  <li><a href="#" className="hover:text-foreground transition-colors">{t("footer.support")}</a></li>
                </ul>
              </div>
              <div>
                <p className="font-semibold mb-3">{t("footer.legal")}</p>
                <ul className="space-y-2 text-muted-foreground">
                  <li><a href="#" className="hover:text-foreground transition-colors">{t("footer.privacy")}</a></li>
                  <li><a href="#" className="hover:text-foreground transition-colors">{t("footer.terms")}</a></li>
                  <li><a href="#" className="hover:text-foreground transition-colors">{t("footer.cookies")}</a></li>
                </ul>
              </div>
            </div>
          </div>
          <div className="mt-10 pt-6 border-t border-border/60 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-muted-foreground">
            <p>{t("footer.rights")}</p>
            <p>{t("footer.dma")}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
