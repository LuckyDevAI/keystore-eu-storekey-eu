import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from "react";

// Automatic full-page translation (source language: Italian)
function applyAutoTranslateCookie(lang: string) {
  const host = window.location.hostname;
  const expire = "expires=Thu, 01 Jan 1970 00:00:00 GMT";
  if (lang === "it") {
    document.cookie = `googtrans=; ${expire}; path=/`;
    document.cookie = `googtrans=; ${expire}; path=/; domain=${host}`;
    document.cookie = `googtrans=; ${expire}; path=/; domain=.${host}`;
    return;
  }
  const v = `/it/${lang === "zh" ? "zh-CN" : lang}`;
  document.cookie = `googtrans=${v}; path=/`;
  document.cookie = `googtrans=${v}; path=/; domain=.${host}`;
}

export type LangCode =
  | "it" | "en" | "de" | "fr" | "es" | "pt" | "nl" | "pl" | "ro" | "el"
  | "cs" | "hu" | "sv" | "da" | "fi" | "sk" | "bg" | "hr" | "sl" | "lt"
  | "lv" | "et" | "mt" | "ga" | "uk" | "no"
  | "tr" | "ru" | "zh" | "ar";

export const languages: { code: LangCode; flag: string; flagCode: string; name: string }[] = [
  { code: "it", flag: "🇮🇹", flagCode: "it", name: "Italiano" },
  { code: "en", flag: "🇬🇧", flagCode: "gb", name: "English" },
  { code: "de", flag: "🇩🇪", flagCode: "de", name: "Deutsch" },
  { code: "fr", flag: "🇫🇷", flagCode: "fr", name: "Français" },
  { code: "es", flag: "🇪🇸", flagCode: "es", name: "Español" },
  { code: "pt", flag: "🇵🇹", flagCode: "pt", name: "Português" },
  { code: "nl", flag: "🇳🇱", flagCode: "nl", name: "Nederlands" },
  { code: "pl", flag: "🇵🇱", flagCode: "pl", name: "Polski" },
  { code: "ro", flag: "🇷🇴", flagCode: "ro", name: "Română" },
  { code: "el", flag: "🇬🇷", flagCode: "gr", name: "Ελληνικά" },
  { code: "cs", flag: "🇨🇿", flagCode: "cz", name: "Čeština" },
  { code: "hu", flag: "🇭🇺", flagCode: "hu", name: "Magyar" },
  { code: "sv", flag: "🇸🇪", flagCode: "se", name: "Svenska" },
  { code: "da", flag: "🇩🇰", flagCode: "dk", name: "Dansk" },
  { code: "fi", flag: "🇫🇮", flagCode: "fi", name: "Suomi" },
  { code: "sk", flag: "🇸🇰", flagCode: "sk", name: "Slovenčina" },
  { code: "bg", flag: "🇧🇬", flagCode: "bg", name: "Български" },
  { code: "hr", flag: "🇭🇷", flagCode: "hr", name: "Hrvatski" },
  { code: "sl", flag: "🇸🇮", flagCode: "si", name: "Slovenščina" },
  { code: "lt", flag: "🇱🇹", flagCode: "lt", name: "Lietuvių" },
  { code: "lv", flag: "🇱🇻", flagCode: "lv", name: "Latviešu" },
  { code: "et", flag: "🇪🇪", flagCode: "ee", name: "Eesti" },
  { code: "mt", flag: "🇲🇹", flagCode: "mt", name: "Malti" },
  { code: "ga", flag: "🇮🇪", flagCode: "ie", name: "Gaeilge" },
  { code: "uk", flag: "🇺🇦", flagCode: "ua", name: "Українська" },
  { code: "no", flag: "🇳🇴", flagCode: "no", name: "Norsk" },
  { code: "tr", flag: "🇹🇷", flagCode: "tr", name: "Türkçe" },
  { code: "ru", flag: "🇷🇺", flagCode: "ru", name: "Русский" },
  { code: "zh", flag: "🇨🇳", flagCode: "cn", name: "中文" },
  { code: "ar", flag: "🇸🇦", flagCode: "sa", name: "العربية" },
];

type TranslationKey =
  | "nav.advantages" | "nav.categories" | "nav.vendors"
  | "nav.login" | "nav.start"
  | "hero.badge" | "hero.title1" | "hero.title2" | "hero.desc"
  | "hero.cta1" | "hero.cta2"
  | "stats.commission" | "stats.commissionSub" | "stats.countries" | "stats.countriesSub"
  | "stats.zeroCost" | "stats.zeroCostSub"
  | "features.title" | "features.subtitle"
  | "feat.commission" | "feat.commissionDesc"
  | "feat.european" | "feat.europeanDesc"
  | "feat.devices" | "feat.devicesDesc"
  | "feat.security" | "feat.securityDesc"
  | "feat.dashboard" | "feat.dashboardDesc"
  | "feat.analytics" | "feat.analyticsDesc"
  | "categories.title" | "categories.subtitle" | "categories.available"
  | "cat.mobile" | "cat.licenses" | "cat.subscriptions" | "cat.games" | "cat.giftcards"
  | "cat.topup" | "cat.streaming" | "cat.cloud" | "cat.courses" | "cat.dlc" | "cat.credit" | "cat.dev"
  | "catdesc.mobile" | "catdesc.licenses" | "catdesc.subscriptions" | "catdesc.games" | "catdesc.giftcards"
  | "catdesc.topup" | "catdesc.streaming" | "catdesc.cloud" | "catdesc.courses"
  | "catdesc.dlc" | "catdesc.credit" | "catdesc.dev"
  | "categories.comingSoon"
  | "vendor.title" | "vendor.desc" | "vendor.cta"
  | "vendor.earnings" | "vendor.earningsLabel"
  | "vendor.review" | "vendor.reviewLabel"
  | "vendor.always" | "vendor.alwaysLabel"
  | "footer.desc" | "footer.store" | "footer.apps" | "footer.games"
  | "footer.licenses" | "footer.subscriptions"
  | "footer.vendors" | "footer.dashboardLink" | "footer.docs" | "footer.support"
  | "footer.legal" | "footer.privacy" | "footer.terms" | "footer.cookies"
  | "footer.rights" | "footer.dma";

const translations: Record<string, Record<TranslationKey, string>> = {
  it: {
    "nav.advantages": "Vantaggi",
    "nav.categories": "Categorie",
    "nav.vendors": "Venditori",
    "nav.login": "Accedi",
    "nav.start": "Start for free",
    "hero.badge": "Conforme al Digital Markets Act EU",
    "hero.title1": "Lo store europeo ",
    "hero.title2": "",
    "hero.desc": "Pubblica e vendi app, giochi, licenze software e abbonamenti per tutti gli smartphone e Desktop PC e Mac. Commissioni più basse del mercato europeo.",
    "hero.cta1": "Apri il tuo store",
    "hero.cta2": "Esplora lo store",
    "stats.commission": "Commissione",
    "stats.commissionSub": "-20% dei competitor",
    "stats.countries": "Paesi EU",
    "stats.countriesSub": "Mercato europeo",
    "stats.zeroCost": "Costi fissi",
    "stats.zeroCostSub": "Per iniziare",
    "features.title": "Perché scegliere StoreKey",
    "features.subtitle": "Un ecosistema pensato per sviluppatori e utenti europei.",
    "feat.commission": "Solo 10% di commissione",
    "feat.commissionDesc": "Tieni il 90% dei tuoi guadagni. Gli altri store trattengono fino al 30%.",
    "feat.european": "100% Europeo",
    "feat.europeanDesc": "Conforme al Digital Markets Act. I tuoi dati restano in Europa.",
    "feat.devices": "Tutti gli smartphone e Desktop PC e Mac",
    "feat.devicesDesc": "Android, iOS, Windows e macOS. Un unico store per tutti i dispositivi.",
    "feat.security": "Sicurezza garantita",
    "feat.securityDesc": "Ogni app è verificata. Protezione per utenti e sviluppatori.",
    "feat.dashboard": "Dashboard venditore",
    "feat.dashboardDesc": "Analytics, gestione prodotti e pagamenti in un'unica interfaccia.",
    "feat.analytics": "Analytics avanzati",
    "feat.analyticsDesc": "Monitora vendite, download e performance in tempo reale.",
    "categories.title": "Tutto in un unico store",
    "categories.subtitle": "App, giochi, licenze software e abbonamenti per ogni piattaforma.",
    "categories.available": "prodotti disponibili",
    "cat.mobile": "App Mobile",
    "cat.licenses": "Licenze Software",
    "cat.subscriptions": "Abbonamenti",
    "cat.games": "Giochi",
    "cat.giftcards": "Gift Card",
    "cat.topup": "Ricariche Telefoniche",
    "cat.streaming": "Streaming",
    "cat.cloud": "Servizi Cloud",
    "cat.courses": "Corsi Digitali",
    "cat.dlc": "DLC e Contenuti",
    "cat.credit": "Crediti e Valuta Virtuale",
    "cat.dev": "Per Sviluppatori",
    "catdesc.mobile": "App per Android e iOS, utility e produttività",
    "catdesc.licenses": "Chiavi Windows, Office, antivirus e software",
    "catdesc.subscriptions": "Streaming, VPN, musica e servizi cloud",
    "catdesc.games": "Titoli per PC e attivazioni digitali",
    "catdesc.giftcards": "Ricariche per store, console e servizi",
    "catdesc.topup": "SIM, eSIM, credito voce e dati",
    "catdesc.streaming": "Video, musica e sport in diretta",
    "catdesc.cloud": "Storage, backup e password manager",
    "catdesc.courses": "Lingue, programmazione e formazione",
    "catdesc.dlc": "Espansioni, pacchetti e contenuti aggiuntivi",
    "catdesc.credit": "Crediti in-game e valuta virtuale",
    "catdesc.dev": "Strumenti, API e servizi professionali",
    "categories.comingSoon": "In arrivo: viaggi, account digitali e servizi finanziari — in fase di valutazione normativa, non ancora in vendita.",
    "vendor.title": "Sei uno sviluppatore?\nInizia a vendere oggi.",
    "vendor.desc": "Registra il tuo account venditore, carica le tue app e inizia a guadagnare. Dashboard dedicata, analytics avanzati e pagamenti rapidi.",
    "vendor.cta": "Registrati come venditore",
    "vendor.earnings": "90%",
    "vendor.earningsLabel": "dei guadagni tuoi",
    "vendor.review": "24h/7gg",
    "vendor.reviewLabel": "review delle app",
    "vendor.always": "24/365",
    "vendor.alwaysLabel": "guadagna sempre",
    "footer.desc": "Lo store europeo<br/>alternativo low cost.",
    "footer.store": "Store",
    "footer.apps": "App",
    "footer.games": "Giochi",
    "footer.licenses": "Licenze",
    "footer.subscriptions": "Abbonamenti",
    "footer.vendors": "Venditori",
    "footer.dashboardLink": "Dashboard",
    "footer.docs": "Documentazione",
    "footer.support": "Supporto",
    "footer.legal": "Legale",
    "footer.privacy": "Privacy",
    "footer.terms": "Termini",
    "footer.cookies": "Cookie",
    "footer.rights": "© 2026 StoreKey.eu — Tutti i diritti riservati",
    "footer.dma": "Conforme al Digital Markets Act (EU) 2022/1925",
  },
  en: {
    "nav.advantages": "Advantages",
    "nav.categories": "Categories",
    "nav.vendors": "Vendors",
    "nav.login": "Log in",
    "nav.start": "Start for free",
    "hero.badge": "Compliant with EU Digital Markets Act",
    "hero.title1": "The European ",
    "hero.title2": " store",
    "hero.desc": "Publish and sell apps, games, software licenses and subscriptions for all smartphones and Desktop PC and Mac. Lowest commissions in the European market.",
    "hero.cta1": "Open your store",
    "hero.cta2": "Explore the store",
    "stats.commission": "Commission",
    "stats.commissionSub": "-20% vs competitors",
    "stats.countries": "EU Countries",
    "stats.countriesSub": "European market",
    "stats.zeroCost": "Fixed costs",
    "stats.zeroCostSub": "To get started",
    "features.title": "Why choose StoreKey",
    "features.subtitle": "An ecosystem designed for European developers and users.",
    "feat.commission": "Only 10% commission",
    "feat.commissionDesc": "Keep 90% of your earnings. Other stores take up to 30%.",
    "feat.european": "100% European",
    "feat.europeanDesc": "Compliant with Digital Markets Act. Your data stays in Europe.",
    "feat.devices": "All smartphones and Desktop PC and Mac",
    "feat.devicesDesc": "Android, iOS, Windows and macOS. One store for all devices.",
    "feat.security": "Guaranteed security",
    "feat.securityDesc": "Every app is verified. Protection for users and developers.",
    "feat.dashboard": "Vendor dashboard",
    "feat.dashboardDesc": "Analytics, product management and payments in one interface.",
    "feat.analytics": "Advanced analytics",
    "feat.analyticsDesc": "Monitor sales, downloads and performance in real time.",
    "categories.title": "Everything in one store",
    "categories.subtitle": "Apps, games, software licenses and subscriptions for every platform.",
    "categories.available": "products available",
    "cat.mobile": "Mobile Apps",
    "cat.licenses": "Software Licenses",
    "cat.subscriptions": "Subscriptions",
    "cat.games": "Games",
    "cat.giftcards": "Gift Cards",
    "cat.topup": "Phone Top-Ups",
    "cat.streaming": "Streaming",
    "cat.cloud": "Cloud Services",
    "cat.courses": "Digital Courses",
    "cat.dlc": "DLC & Add-Ons",
    "cat.credit": "Credits & Virtual Currency",
    "cat.dev": "For Developers",
    "catdesc.mobile": "Android and iOS apps, utilities and productivity",
    "catdesc.licenses": "Windows, Office, antivirus and software keys",
    "catdesc.subscriptions": "Streaming, VPN, music and cloud services",
    "catdesc.games": "PC titles and digital activations",
    "catdesc.giftcards": "Top-ups for stores, consoles and services",
    "catdesc.topup": "SIM, eSIM, voice and data credit",
    "catdesc.streaming": "Video, music and live sports",
    "catdesc.cloud": "Storage, backup and password managers",
    "catdesc.courses": "Languages, programming and training",
    "catdesc.dlc": "Expansions, packs and add-on content",
    "catdesc.credit": "In-game credits and virtual currency",
    "catdesc.dev": "Tools, APIs and professional services",
    "categories.comingSoon": "Coming soon: travel, digital accounts and financial services — under regulatory review, not yet on sale.",
    "vendor.title": "Are you a developer?\nStart selling today.",
    "vendor.desc": "Register your vendor account, upload your apps and start earning. Dedicated dashboard, advanced analytics and fast payments.",
    "vendor.cta": "Register as vendor",
    "vendor.earnings": "90%",
    "vendor.earningsLabel": "of earnings yours",
    "vendor.review": "24h/7d",
    "vendor.reviewLabel": "app review",
    "vendor.always": "24/365",
    "vendor.alwaysLabel": "earn always",
    "footer.desc": "The alternative European<br/>low cost store.",
    "footer.store": "Store",
    "footer.apps": "Apps",
    "footer.games": "Games",
    "footer.licenses": "Licenses",
    "footer.subscriptions": "Subscriptions",
    "footer.vendors": "Vendors",
    "footer.dashboardLink": "Dashboard",
    "footer.docs": "Documentation",
    "footer.support": "Support",
    "footer.legal": "Legal",
    "footer.privacy": "Privacy",
    "footer.terms": "Terms",
    "footer.cookies": "Cookies",
    "footer.rights": "© 2026 StoreKey.eu — All rights reserved",
    "footer.dma": "Compliant with Digital Markets Act (EU) 2022/1925",
  },
  de: {
    "nav.advantages": "Vorteile",
    "nav.categories": "Kategorien",
    "nav.vendors": "Verkäufer",
    "nav.login": "Anmelden",
    "nav.start": "Kostenlos starten",
    "hero.badge": "Konform mit dem EU Digital Markets Act",
    "hero.title1": "Der europäische ",
    "hero.title2": " Store",
    "hero.desc": "Veröffentliche und verkaufe Apps, Spiele, Softwarelizenzen und Abonnements für alle Smartphones und Desktop-PC und Mac. Die niedrigsten Provisionen auf dem europäischen Markt.",
    "hero.cta1": "Eröffne deinen Store",
    "hero.cta2": "Store erkunden",
    "stats.commission": "Provision",
    "stats.commissionSub": "-20% als Wettbewerber",
    "stats.countries": "EU-Länder",
    "stats.countriesSub": "Europäischer Markt",
    "stats.zeroCost": "Fixkosten",
    "stats.zeroCostSub": "Zum Starten",
    "features.title": "Warum StoreKey wählen",
    "features.subtitle": "Ein Ökosystem für europäische Entwickler und Nutzer.",
    "feat.commission": "Nur 10% Provision",
    "feat.commissionDesc": "Behalte 90% deiner Einnahmen. Andere Stores nehmen bis zu 30%.",
    "feat.european": "100% Europäisch",
    "feat.europeanDesc": "Konform mit dem Digital Markets Act. Deine Daten bleiben in Europa.",
    "feat.devices": "Alle Smartphones und Desktop-PC und Mac",
    "feat.devicesDesc": "Android, iOS, Windows und macOS. Ein Store für alle Geräte.",
    "feat.security": "Garantierte Sicherheit",
    "feat.securityDesc": "Jede App wird verifiziert. Schutz für Nutzer und Entwickler.",
    "feat.dashboard": "Verkäufer-Dashboard",
    "feat.dashboardDesc": "Analytics, Produktverwaltung und Zahlungen in einer Oberfläche.",
    "feat.analytics": "Erweiterte Analytics",
    "feat.analyticsDesc": "Überwache Verkäufe, Downloads und Performance in Echtzeit.",
    "categories.title": "Alles in einem Store",
    "categories.subtitle": "Apps, Spiele, Softwarelizenzen und Abonnements für jede Plattform.",
    "categories.available": "verfügbare Produkte",
    "cat.mobile": "Mobile Apps",
    "cat.licenses": "Softwarelizenzen",
    "cat.subscriptions": "Abonnements",
    "cat.games": "Spiele",
    "cat.giftcards": "Geschenkkarten",
    "cat.topup": "Handy-Guthaben",
    "cat.streaming": "Streaming",
    "cat.cloud": "Cloud-Dienste",
    "cat.courses": "Digitale Kurse",
    "cat.dlc": "DLC & Zusatzinhalte",
    "cat.credit": "Guthaben & virtuelle Währung",
    "cat.dev": "Für Entwickler",
    "catdesc.mobile": "Apps für Android und iOS, Utilities und Produktivität",
    "catdesc.licenses": "Windows-, Office-, Antivirus- und Software-Keys",
    "catdesc.subscriptions": "Streaming, VPN, Musik und Cloud-Dienste",
    "catdesc.games": "PC-Titel und digitale Aktivierungen",
    "catdesc.giftcards": "Guthaben für Stores, Konsolen und Dienste",
    "catdesc.topup": "SIM, eSIM, Sprach- und Datenguthaben",
    "catdesc.streaming": "Video, Musik und Live-Sport",
    "catdesc.cloud": "Speicher, Backups und Passwort-Manager",
    "catdesc.courses": "Sprachen, Programmierung und Weiterbildung",
    "catdesc.dlc": "Erweiterungen, Pakete und Zusatzinhalte",
    "catdesc.credit": "In-Game-Guthaben und virtuelle Währung",
    "catdesc.dev": "Tools, APIs und professionelle Dienste",
    "categories.comingSoon": "Demnächst: Reisen, digitale Konten und Finanzdienste — in regulatorischer Prüfung, noch nicht im Verkauf.",
    "vendor.title": "Bist du Entwickler?\nFang heute an zu verkaufen.",
    "vendor.desc": "Registriere dein Verkäuferkonto, lade deine Apps hoch und verdiene. Eigenes Dashboard, erweiterte Analytics und schnelle Zahlungen.",
    "vendor.cta": "Als Verkäufer registrieren",
    "vendor.earnings": "90%",
    "vendor.earningsLabel": "deiner Einnahmen",
    "vendor.review": "24h/7T",
    "vendor.reviewLabel": "App-Review",
    "vendor.always": "24/365",
    "vendor.alwaysLabel": "immer verdienen",
    "footer.desc": "Der alternative europäische<br/>Low-Cost-Store.",
    "footer.store": "Store",
    "footer.apps": "Apps",
    "footer.games": "Spiele",
    "footer.licenses": "Lizenzen",
    "footer.subscriptions": "Abonnements",
    "footer.vendors": "Verkäufer",
    "footer.dashboardLink": "Dashboard",
    "footer.docs": "Dokumentation",
    "footer.support": "Support",
    "footer.legal": "Rechtliches",
    "footer.privacy": "Datenschutz",
    "footer.terms": "AGB",
    "footer.cookies": "Cookies",
    "footer.rights": "© 2026 StoreKey.eu — Alle Rechte vorbehalten",
    "footer.dma": "Konform mit dem Digital Markets Act (EU) 2022/1925",
  },
  fr: {
    "nav.advantages": "Avantages",
    "nav.categories": "Catégories",
    "nav.vendors": "Vendeurs",
    "nav.login": "Connexion",
    "nav.start": "Commencer gratuitement",
    "hero.badge": "Conforme au Digital Markets Act de l'UE",
    "hero.title1": "Le store européen ",
    "hero.title2": "",
    "hero.desc": "Publiez et vendez des apps, jeux, licences logicielles et abonnements pour tous les smartphones et Desktop PC et Mac. Les commissions les plus basses du marché européen.",
    "hero.cta1": "Ouvrez votre store",
    "hero.cta2": "Explorer le store",
    "stats.commission": "Commission",
    "stats.commissionSub": "-20% vs concurrents",
    "stats.countries": "Pays UE",
    "stats.countriesSub": "Marché européen",
    "stats.zeroCost": "Coûts fixes",
    "stats.zeroCostSub": "Pour commencer",
    "features.title": "Pourquoi choisir StoreKey",
    "features.subtitle": "Un écosystème conçu pour les développeurs et utilisateurs européens.",
    "feat.commission": "Seulement 10% de commission",
    "feat.commissionDesc": "Gardez 90% de vos revenus. Les autres stores prélèvent jusqu'à 30%.",
    "feat.european": "100% Européen",
    "feat.europeanDesc": "Conforme au Digital Markets Act. Vos données restent en Europe.",
    "feat.devices": "Tous les smartphones et Desktop PC et Mac",
    "feat.devicesDesc": "Android, iOS, Windows et macOS. Un seul store pour tous les appareils.",
    "feat.security": "Sécurité garantie",
    "feat.securityDesc": "Chaque app est vérifiée. Protection pour les utilisateurs et développeurs.",
    "feat.dashboard": "Tableau de bord vendeur",
    "feat.dashboardDesc": "Analytics, gestion des produits et paiements en une seule interface.",
    "feat.analytics": "Analytics avancés",
    "feat.analyticsDesc": "Suivez les ventes, téléchargements et performances en temps réel.",
    "categories.title": "Tout dans un seul store",
    "categories.subtitle": "Apps, jeux, licences logicielles et abonnements pour chaque plateforme.",
    "categories.available": "produits disponibles",
    "cat.mobile": "Apps Mobiles",
    "cat.licenses": "Licences Logicielles",
    "cat.subscriptions": "Abonnements",
    "cat.games": "Jeux",
    "cat.giftcards": "Cartes Cadeaux",
    "cat.topup": "Recharges Téléphoniques",
    "cat.streaming": "Streaming",
    "cat.cloud": "Services Cloud",
    "cat.courses": "Cours Numériques",
    "cat.dlc": "DLC et Contenus",
    "cat.credit": "Crédits et Monnaie Virtuelle",
    "cat.dev": "Pour les Développeurs",
    "catdesc.mobile": "Applications Android et iOS, utilitaires et productivité",
    "catdesc.licenses": "Clés Windows, Office, antivirus et logiciels",
    "catdesc.subscriptions": "Streaming, VPN, musique et services cloud",
    "catdesc.games": "Titres PC et activations numériques",
    "catdesc.giftcards": "Recharges pour boutiques, consoles et services",
    "catdesc.topup": "SIM, eSIM, crédit voix et données",
    "catdesc.streaming": "Vidéo, musique et sport en direct",
    "catdesc.cloud": "Stockage, sauvegarde et gestionnaires de mots de passe",
    "catdesc.courses": "Langues, programmation et formation",
    "catdesc.dlc": "Extensions, packs et contenus additionnels",
    "catdesc.credit": "Crédits en jeu et monnaie virtuelle",
    "catdesc.dev": "Outils, API et services professionnels",
    "categories.comingSoon": "Bientôt : voyages, comptes numériques et services financiers — en cours d'évaluation réglementaire, pas encore en vente.",
    "vendor.title": "Vous êtes développeur ?\nCommencez à vendre aujourd'hui.",
    "vendor.desc": "Créez votre compte vendeur, téléchargez vos apps et commencez à gagner. Dashboard dédié, analytics avancés et paiements rapides.",
    "vendor.cta": "S'inscrire comme vendeur",
    "vendor.earnings": "90%",
    "vendor.earningsLabel": "de vos revenus",
    "vendor.review": "24h/7j",
    "vendor.reviewLabel": "revue des apps",
    "vendor.always": "24/365",
    "vendor.alwaysLabel": "gagnez toujours",
    "footer.desc": "Le store européen<br/>alternatif low cost.",
    "footer.store": "Store",
    "footer.apps": "Apps",
    "footer.games": "Jeux",
    "footer.licenses": "Licences",
    "footer.subscriptions": "Abonnements",
    "footer.vendors": "Vendeurs",
    "footer.dashboardLink": "Tableau de bord",
    "footer.docs": "Documentation",
    "footer.support": "Support",
    "footer.legal": "Mentions légales",
    "footer.privacy": "Confidentialité",
    "footer.terms": "Conditions",
    "footer.cookies": "Cookies",
    "footer.rights": "© 2026 StoreKey.eu — Tous droits réservés",
    "footer.dma": "Conforme au Digital Markets Act (UE) 2022/1925",
  },
  es: {
    "nav.advantages": "Ventajas",
    "nav.categories": "Categorías",
    "nav.vendors": "Vendedores",
    "nav.login": "Iniciar sesión",
    "nav.start": "Empezar gratis",
    "hero.badge": "Cumple con el Digital Markets Act de la UE",
    "hero.title1": "La tienda europea ",
    "hero.title2": "",
    "hero.desc": "Publica y vende apps, juegos, licencias de software y suscripciones para todos los smartphones y Desktop PC y Mac. Las comisiones más bajas del mercado europeo.",
    "hero.cta1": "Abre tu tienda",
    "hero.cta2": "Explorar la tienda",
    "stats.commission": "Comisión",
    "stats.commissionSub": "-20% vs competidores",
    "stats.countries": "Países UE",
    "stats.countriesSub": "Mercado europeo",
    "stats.zeroCost": "Costes fijos",
    "stats.zeroCostSub": "Para empezar",
    "features.title": "Por qué elegir StoreKey",
    "features.subtitle": "Un ecosistema pensado para desarrolladores y usuarios europeos.",
    "feat.commission": "Solo 10% de comisión",
    "feat.commissionDesc": "Quédate con el 90% de tus ganancias. Otras tiendas retienen hasta el 30%.",
    "feat.european": "100% Europeo",
    "feat.europeanDesc": "Cumple con el Digital Markets Act. Tus datos se quedan en Europa.",
    "feat.devices": "Todos los smartphones y Desktop PC y Mac",
    "feat.devicesDesc": "Android, iOS, Windows y macOS. Una sola tienda para todos los dispositivos.",
    "feat.security": "Seguridad garantizada",
    "feat.securityDesc": "Cada app es verificada. Protección para usuarios y desarrolladores.",
    "feat.dashboard": "Panel de vendedor",
    "feat.dashboardDesc": "Analytics, gestión de productos y pagos en una sola interfaz.",
    "feat.analytics": "Analytics avanzados",
    "feat.analyticsDesc": "Monitorea ventas, descargas y rendimiento en tiempo real.",
    "categories.title": "Todo en una sola tienda",
    "categories.subtitle": "Apps, juegos, licencias de software y suscripciones para cada plataforma.",
    "categories.available": "productos disponibles",
    "cat.mobile": "Apps Móviles",
    "cat.licenses": "Licencias de Software",
    "cat.subscriptions": "Suscripciones",
    "cat.games": "Juegos",
    "cat.giftcards": "Tarjetas Regalo",
    "cat.topup": "Recargas Telefónicas",
    "cat.streaming": "Streaming",
    "cat.cloud": "Servicios Cloud",
    "cat.courses": "Cursos Digitales",
    "cat.dlc": "DLC y Contenidos",
    "cat.credit": "Créditos y Moneda Virtual",
    "cat.dev": "Para Desarrolladores",
    "catdesc.mobile": "Apps para Android e iOS, utilidades y productividad",
    "catdesc.licenses": "Claves de Windows, Office, antivirus y software",
    "catdesc.subscriptions": "Streaming, VPN, música y servicios en la nube",
    "catdesc.games": "Títulos para PC y activaciones digitales",
    "catdesc.giftcards": "Recargas para tiendas, consolas y servicios",
    "catdesc.topup": "SIM, eSIM, crédito de voz y datos",
    "catdesc.streaming": "Vídeo, música y deportes en directo",
    "catdesc.cloud": "Almacenamiento, copias de seguridad y gestores de contraseñas",
    "catdesc.courses": "Idiomas, programación y formación",
    "catdesc.dlc": "Expansiones, paquetes y contenido adicional",
    "catdesc.credit": "Créditos en el juego y moneda virtual",
    "catdesc.dev": "Herramientas, API y servicios profesionales",
    "categories.comingSoon": "Próximamente: viajes, cuentas digitales y servicios financieros — en evaluación normativa, aún no a la venta.",
    "vendor.title": "¿Eres desarrollador?\nEmpieza a vender hoy.",
    "vendor.desc": "Registra tu cuenta de vendedor, sube tus apps y empieza a ganar. Dashboard dedicado, analytics avanzados y pagos rápidos.",
    "vendor.cta": "Regístrate como vendedor",
    "vendor.earnings": "90%",
    "vendor.earningsLabel": "de tus ganancias",
    "vendor.review": "24h/7d",
    "vendor.reviewLabel": "revisión de apps",
    "vendor.always": "24/365",
    "vendor.alwaysLabel": "gana siempre",
    "footer.desc": "La tienda europea<br/>alternativa low cost.",
    "footer.store": "Tienda",
    "footer.apps": "Apps",
    "footer.games": "Juegos",
    "footer.licenses": "Licencias",
    "footer.subscriptions": "Suscripciones",
    "footer.vendors": "Vendedores",
    "footer.dashboardLink": "Panel",
    "footer.docs": "Documentación",
    "footer.support": "Soporte",
    "footer.legal": "Legal",
    "footer.privacy": "Privacidad",
    "footer.terms": "Términos",
    "footer.cookies": "Cookies",
    "footer.rights": "© 2026 StoreKey.eu — Todos los derechos reservados",
    "footer.dma": "Cumple con el Digital Markets Act (UE) 2022/1925",
  },
};

// For languages without full translations, fall back to English
const getFallback = (lang: string): Record<TranslationKey, string> => {
  return translations[lang] || translations.en;
};

type LanguageContextType = {
  lang: LangCode;
  setLang: (l: LangCode) => void;
  t: (key: TranslationKey) => string;
};

const LanguageContext = createContext<LanguageContextType | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<LangCode>(() => {
    const saved = localStorage.getItem("storekey-lang");
    if (saved && languages.some((l) => l.code === saved)) return saved as LangCode;
    const browserLang = navigator.language.split("-")[0];
    if (languages.some((l) => l.code === browserLang)) return browserLang as LangCode;
    return "en";
  });

  const setLang = useCallback((l: LangCode) => {
    const prev = localStorage.getItem("storekey-lang");
    setLangState(l);
    localStorage.setItem("storekey-lang", l);
    applyAutoTranslateCookie(l);
    // Reload so the automatic translation covers every page section
    if (prev !== l) window.location.reload();
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    applyAutoTranslateCookie(lang);
    if (lang === "it") return;
    if (document.getElementById("gt-script")) return;
    const holder = document.createElement("div");
    holder.id = "google_translate_element";
    holder.style.display = "none";
    document.body.appendChild(holder);
    (window as any).googleTranslateElementInit = () => {
      new (window as any).google.translate.TranslateElement(
        { pageLanguage: "it", autoDisplay: false },
        "google_translate_element"
      );
    };
    const s = document.createElement("script");
    s.id = "gt-script";
    s.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
    s.async = true;
    document.body.appendChild(s);
  }, [lang]);

  const t = useCallback(
    (key: TranslationKey) => {
      const dict = getFallback(lang);
      return dict[key] ?? translations.en[key] ?? key;
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
