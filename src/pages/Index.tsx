import { NO_REFUND_DELETION_IT } from "@/lib/consent";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import smartphoneMockup from "@/assets/smartphone-mockup.png";
import desktopMockup from "@/assets/desktop-mockup.png";
import Logo from "@/components/Logo";
import CartButton from "@/components/CartButton";
import Seo from "@/components/Seo";
import LanguageSelector from "@/components/LanguageSelector";
import ThemeToggle from "@/components/ThemeToggle";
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
  Gift,
  BadgeCheck,
  FileText,
  ShieldAlert,
  Wifi,
  MonitorPlay,
  Cloud,
  GraduationCap,
  Gamepad2,
  Apple,
  Monitor,
  KeyRound,
  Repeat,
  CreditCard,
  Ticket,
  Puzzle,
  Coins,
  Code2,
} from "lucide-react";
import { REFUND_WINDOW } from "@/lib/refund";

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
  const [proof, setProof] = useState<{ vendors: number; products: number } | null>(null);

  useEffect(() => {
    supabase
      .from("products")
      .select("vendor_id")
      .eq("status", "published")
      .then(({ data }) => {
        if (!data) return;
        setProof({
          vendors: new Set(data.map((p) => p.vendor_id)).size,
          products: data.length,
        });
      });
  }, []);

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
    { name: "cat.mobile" as const, desc: "catdesc.mobile" as const, icon: Smartphone },
    { name: "cat.licenses" as const, desc: "catdesc.licenses" as const, icon: Store },
    { name: "cat.subscriptions" as const, desc: "catdesc.subscriptions" as const, icon: Star },
    { name: "cat.games" as const, desc: "catdesc.games" as const, icon: Download },
    { name: "cat.giftcards" as const, desc: "catdesc.giftcards" as const, icon: Gift },
    { name: "cat.topup" as const, desc: "catdesc.topup" as const, icon: Wifi },
    { name: "cat.streaming" as const, desc: "catdesc.streaming" as const, icon: MonitorPlay },
    { name: "cat.cloud" as const, desc: "catdesc.cloud" as const, icon: Cloud },
    { name: "cat.courses" as const, desc: "catdesc.courses" as const, icon: GraduationCap },
    { name: "cat.dlc" as const, desc: "catdesc.dlc" as const, icon: Puzzle },
    { name: "cat.credit" as const, desc: "catdesc.credit" as const, icon: Coins },
    { name: "cat.dev" as const, desc: "catdesc.dev" as const, icon: Code2 },
  ];

  const badgeFiles = import.meta.glob<{ url: string }>("@/assets/categories/*.png.asset.json", { eager: true, import: "default" });
  const badge = (slug: string) => badgeFiles[`/src/assets/categories/${slug}.png.asset.json`]?.url;
  const gridBadges: [string, string][] = [
    ["PC Game Keys", "pc-game-keys"], ["PlayStation", "playstation"], ["Console Keys", "console-keys"],
    ["Apple World", "apple-world"], ["MacOS World", "macos-world"], ["Android Play", "android-play"],
    ["Windows", "windows"], ["Linux OS", "linux-os"], ["Office & Tools", "office-tools"],
    ["Cyber Security", "cyber-security"], ["Creative Suite", "creative-suite"], ["Cloud & VPS", "cloud-vps"],
    ["DLC & Currency", "dlc-currency"], ["Streaming Pass", "streaming-pass"], ["Unlimited Access", "unlimited-access"],
    ["Gift Cards", "gift-cards"], ["Voucher & Cash", "voucher-cash"],
  ];
  type Tile = { label: string; img?: string; icon?: typeof Code2; soon?: boolean };
  const gridTiles: Tile[] = [
    ...gridBadges.map(([label, slug]) => ({ label, img: badge(slug) })),
    { label: "Corsi Digitali", icon: GraduationCap },
    { label: "Dev & API Tools", icon: Code2 },
    { label: "Crypto Wallets", img: badge("crypto-wallets"), soon: true },
  ];

  const buyCategories = [
    { label: "Giochi", icon: Gamepad2 },
    { label: "App Apple", icon: Apple },
    { label: "App Android", icon: Smartphone },
    { label: "Software", icon: Monitor },
    { label: "Licenze", icon: KeyRound },
    { label: "Abbonamenti", icon: Repeat },
    { label: "Gift Card", icon: CreditCard },
    { label: "Buoni", icon: Ticket },
    { label: "Ricariche", icon: Wifi },
    { label: "Streaming", icon: MonitorPlay },
    { label: "Cloud", icon: Cloud },
    { label: "Corsi", icon: GraduationCap },
    { label: "DLC", icon: Puzzle },
    { label: "Crediti gioco", icon: Coins },
    { label: "Sviluppatori", icon: Code2 },
  ];

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <Seo
        title="StoreKey.eu — Store europeo con il 10% di commissione"
        description="Store europeo alternativo per app, giochi, licenze software, abbonamenti e gift card: solo 10% di commissione per i venditori, pagamenti sicuri e dashboard dedicata."
        path="/"
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "StoreKey.eu",
            url: "https://storekey.eu/",
            inLanguage: "it",
            potentialAction: {
              "@type": "SearchAction",
              target: "https://storekey.eu/store?q={search_term_string}",
              "query-input": "required name=search_term_string",
            },
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: [
              {
                "@type": "Question",
                name: "StoreKey è un'alternativa sicura agli store tradizionali?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Sì. Ogni prodotto viene approvato manualmente dallo staff e i file caricati passano una scansione anti-malware prima della pubblicazione. Le chiavi di licenza sono consegnate con un link di ritiro monouso e registrate a nome dell'acquirente.",
                },
              },
              {
                "@type": "Question",
                name: "Quanto costa vendere su StoreKey?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "StoreKey.eu trattiene una commissione fissa del 10% su ogni vendita completata, contro il 30% degli store tradizionali. Il venditore incassa il 90%, con liquidazione a fine mese successivo al pagamento.",
                },
              },
              {
                "@type": "Question",
                name: "Come funziona il rimborso su StoreKey?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: `Hai ${REFUND_WINDOW} dall'acquisto per chiedere il rimborso se la chiave non funziona o il prodotto non corrisponde alla descrizione. Le richieste sono gestite tramite la pagina Supporto con numero di pratica tracciabile.`,
                },
              },
              {
                "@type": "Question",
                name: "Se elimino l'account ho diritto a un rimborso?",
                acceptedAnswer: { "@type": "Answer", text: NO_REFUND_DELETION_IT },
              },
            ],
          },
        ]}
      />
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <Logo />

          <div className="hidden lg:flex items-center gap-6 lg:gap-8">
            <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">{t("nav.advantages")}</a>
            <a href="#categories" className="text-sm text-muted-foreground hover:text-foreground transition-colors">{t("nav.categories")}</a>
            <a href="#confronto" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Confronto</a>
            <a href="#vendors" className="text-sm text-muted-foreground hover:text-foreground transition-colors">{t("nav.vendors")}</a>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <CartButton />
            <ThemeToggle />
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

          <RevealSection className="mt-20" delay={100}>
            <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 md:gap-6" aria-label="Categorie acquistabili">
              {gridTiles.map((tile) => {
                const inner = (
                  <>
                    <div className="mx-auto aspect-square w-full max-w-[150px] flex items-center justify-center">
                      {tile.icon ? (
                        <div className="flex h-[80%] w-[80%] items-center justify-center rounded-3xl bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-lg">
                          <tile.icon className="h-1/2 w-1/2" />
                        </div>
                      ) : (
                        <img src={tile.img} alt={tile.label} className="h-[92%] w-[92%] object-contain" loading="lazy" />
                      )}
                    </div>
                    <p className="mt-3 text-center text-sm md:text-base font-semibold">{tile.label}</p>
                    {tile.soon && <p className="text-center text-xs text-muted-foreground">In arrivo</p>}
                  </>
                );
                return (
                  <li key={tile.label}>
                    {tile.soon ? (
                      <div className="block rounded-2xl p-3 opacity-70 cursor-not-allowed">{inner}</div>
                    ) : (
                      <Link to="/store" className="block rounded-2xl p-3 hover:bg-primary/10 transition-colors">{inner}</Link>
                    )}
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 text-center text-xs md:text-sm text-primary dark:text-accent font-medium">
              Tutti i marchi appartengono ai legittimi proprietari.
            </p>
          </RevealSection>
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

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {categoryKeys.map((c, i) => (
              <RevealSection key={c.name} delay={i * 100}>
                <div className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card p-8 text-center hover:border-primary/30 transition-all duration-300 cursor-pointer active:scale-[0.97] h-full">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary mx-auto mb-5 group-hover:scale-110 transition-transform duration-300">
                    <c.icon className="h-7 w-7" />
                  </div>
                  <h3 className="text-lg font-semibold">{t(c.name)}</h3>
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{t(c.desc)}</p>
                </div>
              </RevealSection>
            ))}
          </div>
          <RevealSection className="text-center mt-8">
            <p className="text-sm text-muted-foreground italic">{t("categories.comingSoon")}</p>
          </RevealSection>
        </div>
      </section>

      {/* Confronto */}
      <section id="confronto" className="px-6 py-24">
        <div className="mx-auto max-w-6xl">
          <RevealSection className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">StoreKey contro gli altri store</h2>
            <p className="text-muted-foreground mt-4 text-lg">
              Siamo un marketplace con venditori terzi, ma con le garanzie di uno store europeo
              conforme: ecco le differenze concrete.
            </p>
          </RevealSection>

          <RevealSection>
            <div className="overflow-x-auto rounded-2xl border border-border/60 bg-card">
              <table className="w-full text-sm min-w-[640px]">
                <thead>
                  <tr className="border-b border-border/60">
                    <th className="text-left font-medium text-muted-foreground px-6 py-4">Cosa conta</th>
                    <th className="text-left font-semibold text-primary px-6 py-4">StoreKey.eu</th>
                    <th className="text-left font-medium text-muted-foreground px-6 py-4">Store tradizionali</th>
                    <th className="text-left font-medium text-muted-foreground px-6 py-4">Marketplace senza controlli</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {[
                    {
                      label: "Commissione sul venditore",
                      us: "10% fissa, sempre",
                      them: "Fino al 30%",
                      gray: "Variabile, con fee aggiuntive",
                    },
                    {
                      label: "Origine delle chiavi",
                      us: "Verificata e registrata a nome dell'acquirente",
                      them: "Ufficiale",
                      gray: "Spesso non dichiarata o extra-UE",
                    },
                    {
                      label: "Controllo dei prodotti",
                      us: "Approvazione manuale + scansione anti-malware",
                      them: "Automatica",
                      gray: "Limitata o assente",
                    },
                    {
                      label: "Rimborso acquirente",
                      us: REFUND_WINDOW,
                      them: "Variabile",
                      gray: "Spesso assente",
                    },
                    {
                      label: "Conformità UE",
                      us: "Fattura con IVA, GDPR, Digital Services Act",
                      them: "Sì",
                      gray: "Parziale",
                    },
                  ].map((row) => (
                    <tr key={row.label}>
                      <td className="px-6 py-4 font-medium whitespace-nowrap">{row.label}</td>
                      <td className="px-6 py-4 text-primary font-medium">{row.us}</td>
                      <td className="px-6 py-4 text-muted-foreground">{row.them}</td>
                      <td className="px-6 py-4 text-muted-foreground">{row.gray}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </RevealSection>

          <div className="grid md:grid-cols-2 gap-5 mt-8">
            <RevealSection>
              <div className="rounded-2xl border border-border/60 bg-card p-7 h-full">
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <BadgeCheck className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="font-semibold">StoreKey è un'alternativa sicura agli store tradizionali?</h3>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Sì. Ogni prodotto viene approvato manualmente dal nostro staff e i file caricati
                  passano una scansione anti-malware prima della pubblicazione. Le chiavi di licenza
                  sono consegnate con un link di ritiro monouso e registrate a nome dell'acquirente,
                  quindi sai sempre da dove viene ciò che compri.
                </p>
              </div>
            </RevealSection>
            <RevealSection delay={100}>
              <div className="rounded-2xl border border-border/60 bg-card p-7 h-full">
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <FileText className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="font-semibold">Cosa significa "conforme alle norme europee"?</h3>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Operiamo nell'Unione Europea: applichiamo il GDPR ai tuoi dati, rispettiamo il
                  Digital Services Act e rilasciamo fattura con IVA su ogni acquisto. Hai inoltre
                  {REFUND_WINDOW} per chiedere il rimborso se un prodotto non funziona o non
                  corrisponde alla descrizione.
                </p>
              </div>
            </RevealSection>
          </div>

          <RevealSection className="text-center mt-10">
            <div className="inline-flex flex-wrap items-center justify-center gap-x-8 gap-y-3 rounded-2xl border border-primary/20 bg-primary/5 px-8 py-5 text-sm">
              <span className="flex items-center gap-2 text-muted-foreground">
                <ShieldAlert className="h-4 w-4 text-primary" />
                Nessuna chiave di origine dubbia
              </span>
              <span className="flex items-center gap-2 text-muted-foreground">
                <BadgeCheck className="h-4 w-4 text-primary" />
                Venditori verificati dallo staff
              </span>
              <Link to="/pagamenti-sicuri" className="text-primary font-medium hover:underline">
                Scopri i pagamenti sicuri →
              </Link>
            </div>
          </RevealSection>
        </div>
      </section>

      {/* Prove concrete */}
      <section id="prove" className="px-6 py-24 bg-card/50">
        <div className="mx-auto max-w-6xl">
          <RevealSection className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Numeri e regole, senza sorprese</h2>
            <p className="text-muted-foreground mt-4 text-lg">
              Dati aggiornati in tempo reale dal catalogo, un esempio di transazione reale e la nostra
              politica di rimborso.
            </p>
          </RevealSection>

          <div className="grid md:grid-cols-3 gap-5">
            <RevealSection>
              <div className="rounded-2xl border border-border/60 bg-card p-7 h-full">
                <Users className="h-5 w-5 text-primary mb-4" />
                <h3 className="text-lg font-semibold mb-3">Venditori attivi</h3>
                {proof && proof.vendors > 0 ? (
                  <>
                    <p className="text-4xl font-bold text-primary tabular-nums">{proof.vendors}</p>
                    <p className="text-sm text-muted-foreground mt-2">
                      {proof.products} prodotti pubblicati e verificati dal nostro staff.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-2xl font-bold text-primary">In fase di lancio</p>
                    <p className="text-sm text-muted-foreground mt-2">
                      Il catalogo apre a breve: ogni prodotto viene verificato dal nostro staff prima
                      della pubblicazione. Nessun numero gonfiato.
                    </p>
                  </>
                )}
              </div>
            </RevealSection>

            <RevealSection delay={100}>
              <div className="rounded-2xl border border-border/60 bg-card p-7 h-full">
                <Percent className="h-5 w-5 text-primary mb-4" />
                <h3 className="text-lg font-semibold mb-3">Esempio di transazione</h3>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Prezzo di vendita</dt>
                    <dd className="font-medium tabular-nums">49,00 €</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Commissione StoreKey (10%)</dt>
                    <dd className="font-medium tabular-nums">−4,90 €</dd>
                  </div>
                  <div className="flex justify-between border-t border-border/60 pt-2">
                    <dt className="font-semibold">Incasso del venditore</dt>
                    <dd className="font-bold text-primary tabular-nums">44,10 €</dd>
                  </div>
                </dl>
                <p className="text-xs text-muted-foreground mt-4">
                  Accredito a fine mese successivo, dopo 14 giorni di garanzia sull'incasso.
                </p>
              </div>
            </RevealSection>

            <RevealSection delay={200}>
              <div className="rounded-2xl border border-border/60 bg-card p-7 h-full">
                <ShieldCheck className="h-5 w-5 text-primary mb-4" />
                <h3 className="text-lg font-semibold mb-3">Politica di rimborso</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Hai {REFUND_WINDOW} per chiedere il rimborso se la chiave non funziona o il prodotto non
                  corrisponde alla descrizione. Se la chiave è già stata ritirata e attivata, il
                  rimborso viene valutato caso per caso dal nostro supporto.
                </p>
                <div className="flex flex-wrap gap-4 mt-5 text-sm">
                  <Link to="/termini" className="text-primary hover:underline">Termini completi</Link>
                  <Link to="/supporto" className="text-primary hover:underline">Apri un ticket</Link>
                </div>
              </div>
            </RevealSection>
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

    </div>
  );
}
