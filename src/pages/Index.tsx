import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import smartphoneMockup from "@/assets/smartphone-mockup.png";
import desktopMockup from "@/assets/desktop-mockup.png";
import logoHorizontal from "@/assets/logo-horizontal.png";
import logoRound from "@/assets/logo-round.png";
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

const stats = [
  { value: "10%", label: "Commissione", sub: "-30% dei competitor" },
  { value: "27", label: "Paesi EU", sub: "Mercato europeo" },
  { value: "0€", label: "Costi fissi", sub: "Per iniziare" },
];

const features = [
  {
    icon: Percent,
    title: "Solo 10% di commissione",
    desc: "Tieni il 90% dei tuoi guadagni. Gli altri store trattengono fino al 30%.",
  },
  {
    icon: Globe,
    title: "100% Europeo",
    desc: "Conforme al Digital Markets Act. I tuoi dati restano in Europa.",
  },
  {
    icon: Smartphone,
    title: "Tutti gli smartphone e Desktop PC e Mac",
    desc: "Android, iOS, Windows e macOS. Un unico store per tutti i dispositivi.",
  },
  {
    icon: ShieldCheck,
    title: "Sicurezza garantita",
    desc: "Ogni app è verificata. Protezione per utenti e sviluppatori.",
  },
  {
    icon: Users,
    title: "Dashboard venditore",
    desc: "Analytics, gestione prodotti e pagamenti in un'unica interfaccia.",
  },
  {
    icon: BarChart3,
    title: "Analytics avanzati",
    desc: "Monitora vendite, download e performance in tempo reale.",
  },
];

const categories = [
  { name: "App Mobile", count: "2.400+", icon: Smartphone },
  { name: "Licenze Software", count: "850+", icon: Store },
  { name: "Abbonamenti", count: "1.200+", icon: Star },
  { name: "Giochi", count: "3.100+", icon: Download },
];

export default function Index() {
  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-sm" style={{ fontFamily: "'Space Grotesk', system-ui" }}>
              K10
            </div>
            <span className="text-lg font-semibold tracking-tight flex items-center gap-1.5" style={{ fontFamily: "'Space Grotesk', system-ui" }}>
              KeyStore<span className="text-primary">10</span>.eu
              <span className="text-base" role="img" aria-label="Bandiera europea">🇪🇺</span>
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Vantaggi</a>
            <a href="#categories" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Categorie</a>
            <a href="#vendors" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Venditori</a>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/login">
              <Button variant="ghost" size="sm">Accedi</Button>
            </Link>
            <Link to="/register">
              <Button size="sm" className="active:scale-[0.97] transition-transform">
                Inizia gratis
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
            {/* Left — text */}
            <div>
              <RevealSection>
                <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm text-primary mb-8">
                  <Globe className="h-3.5 w-3.5" />
                  Conforme al Digital Markets Act EU
                </div>
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.05] text-balance">
                  Lo store europeo con solo il{" "}
                  <span className="text-primary">10%</span> di commissione
                </h1>
              </RevealSection>

              <RevealSection className="mt-6" delay={150}>
                <p className="text-lg md:text-xl text-muted-foreground leading-relaxed text-pretty max-w-lg">
                  Pubblica e vendi app, licenze software e abbonamenti per tutti gli smartphone e Desktop PC e Mac.
                  Tieni il 90% dei tuoi guadagni.
                </p>
              </RevealSection>

              <RevealSection className="flex flex-wrap gap-4 mt-10" delay={300}>
                <Link to="/register">
                  <Button size="lg" className="h-13 px-8 text-base active:scale-[0.97] transition-transform shadow-lg shadow-primary/20">
                    Apri il tuo store
                    <ArrowRight className="ml-1 h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/store">
                  <Button variant="outline" size="lg" className="h-13 px-8 text-base active:scale-[0.97] transition-transform">
                    Esplora lo store
                  </Button>
                </Link>
              </RevealSection>

              {/* Stats */}
              <RevealSection className="mt-16 grid grid-cols-3 gap-6 max-w-xl" delay={450}>
                {stats.map((s) => (
                  <div key={s.label} className="text-center md:text-left">
                    <p className="text-3xl md:text-4xl font-bold tracking-tight text-primary tabular-nums">
                      {s.value}
                    </p>
                    <p className="text-sm font-medium mt-1">{s.label}</p>
                    <p className="text-xs text-muted-foreground">{s.sub}</p>
                  </div>
                ))}
              </RevealSection>
            </div>

            {/* Right — device mockups */}
            <RevealSection className="relative hidden lg:flex items-end justify-center" delay={400}>
              <img
                src={desktopMockup}
                alt="KeyStore10 dashboard su desktop"
                className="w-full max-w-md drop-shadow-2xl"
                loading="lazy"
              />
              <img
                src={smartphoneMockup}
                alt="KeyStore10 app su smartphone"
                className="absolute -bottom-6 -left-4 w-36 drop-shadow-xl"
                loading="lazy"
              />
            </RevealSection>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="px-6 py-24 bg-card/50">
        <div className="mx-auto max-w-6xl">
          <RevealSection className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
              Perché scegliere KeyStore10
            </h2>
            <p className="text-muted-foreground mt-4 text-lg">
              Un ecosistema pensato per sviluppatori e utenti europei.
            </p>
          </RevealSection>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f, i) => (
              <RevealSection key={f.title} delay={i * 80}>
                <div className="group rounded-2xl border border-border/60 bg-card p-7 shadow-sm hover:shadow-md hover:border-primary/20 transition-all duration-300 h-full">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary mb-5 group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-300">
                    <f.icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">{f.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
                </div>
              </RevealSection>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section id="categories" className="px-6 py-24">
        <div className="mx-auto max-w-6xl">
          <RevealSection className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
              Tutto in un unico store
            </h2>
            <p className="text-muted-foreground mt-4 text-lg">
              App, giochi, licenze software e abbonamenti per ogni piattaforma.
            </p>
          </RevealSection>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {categories.map((c, i) => (
              <RevealSection key={c.name} delay={i * 100}>
                <div className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card p-8 text-center hover:border-primary/30 transition-all duration-300 cursor-pointer active:scale-[0.97]">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary mx-auto mb-5 group-hover:scale-110 transition-transform duration-300">
                    <c.icon className="h-7 w-7" />
                  </div>
                  <h3 className="text-lg font-semibold">{c.name}</h3>
                  <p className="text-2xl font-bold text-primary mt-2 tabular-nums">{c.count}</p>
                  <p className="text-xs text-muted-foreground mt-1">prodotti disponibili</p>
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
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight leading-tight">
                  Sei uno sviluppatore?
                  <br />
                  Inizia a vendere oggi.
                </h2>
                <p className="mt-5 text-lg text-primary-foreground/80 leading-relaxed max-w-lg">
                  Registra il tuo account venditore, carica le tue app e inizia a guadagnare.
                  Dashboard dedicata, analytics avanzati e pagamenti rapidi.
                </p>
                <div className="flex flex-wrap gap-4 mt-8">
                  <Link to="/register">
                    <Button
                      size="lg"
                      variant="secondary"
                      className="h-13 px-8 text-base font-semibold active:scale-[0.97] transition-transform"
                    >
                      Registrati come venditore
                      <ChevronRight className="ml-1 h-4 w-4" />
                    </Button>
                  </Link>
                </div>
                <div className="flex gap-8 mt-10 text-sm">
                  <div>
                    <p className="text-2xl font-bold">90%</p>
                    <p className="text-primary-foreground/70">dei guadagni tuoi</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold">24h/7gg</p>
                    <p className="text-primary-foreground/70">review delle app</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold">24/365</p>
                    <p className="text-primary-foreground/70">guadagna sempre</p>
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
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-xs" style={{ fontFamily: "'Space Grotesk', system-ui" }}>
                  K10
                </div>
                <span className="font-semibold flex items-center gap-1.5" style={{ fontFamily: "'Space Grotesk', system-ui" }}>
                  KeyStore<span className="text-primary">10</span>.eu
                  <span className="text-sm" role="img" aria-label="Bandiera europea">🇪🇺</span>
                </span>
              </div>
              <p className="text-sm text-muted-foreground max-w-xs">
                Lo store europeo alternativo con solo il 10% di commissione.
              </p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-8 text-sm">
              <div>
                <p className="font-semibold mb-3">Store</p>
                <ul className="space-y-2 text-muted-foreground">
                  <li><a href="#" className="hover:text-foreground transition-colors">App</a></li>
                  <li><a href="#" className="hover:text-foreground transition-colors">Giochi</a></li>
                  <li><a href="#" className="hover:text-foreground transition-colors">Licenze</a></li>
                  <li><a href="#" className="hover:text-foreground transition-colors">Abbonamenti</a></li>
                </ul>
              </div>
              <div>
                <p className="font-semibold mb-3">Venditori</p>
                <ul className="space-y-2 text-muted-foreground">
                  <li><a href="#" className="hover:text-foreground transition-colors">Dashboard</a></li>
                  <li><a href="#" className="hover:text-foreground transition-colors">Documentazione</a></li>
                  <li><a href="#" className="hover:text-foreground transition-colors">Supporto</a></li>
                </ul>
              </div>
              <div>
                <p className="font-semibold mb-3">Legale</p>
                <ul className="space-y-2 text-muted-foreground">
                  <li><a href="#" className="hover:text-foreground transition-colors">Privacy</a></li>
                  <li><a href="#" className="hover:text-foreground transition-colors">Termini</a></li>
                  <li><a href="#" className="hover:text-foreground transition-colors">Cookie</a></li>
                </ul>
              </div>
            </div>
          </div>
          <div className="mt-10 pt-6 border-t border-border/60 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-muted-foreground">
            <p>© 2026 KeyStore10.eu — Tutti i diritti riservati</p>
            <p>Conforme al Digital Markets Act (EU) 2022/1925</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
