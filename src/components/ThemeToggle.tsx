import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "storekey-theme";

export default function ThemeToggle() {
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(STORAGE_KEY) === "dark";
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    window.localStorage.setItem(STORAGE_KEY, dark ? "dark" : "light");
  }, [dark]);

  return (
    <button
      type="button"
      onClick={() => setDark((d) => !d)}
      className="flex h-9 w-9 items-center justify-center rounded-md border border-border/60 bg-card text-foreground/80 hover:bg-accent hover:text-accent-foreground transition-colors"
      aria-label={dark ? "Attiva tema chiaro" : "Attiva tema scuro"}
      title={dark ? "Tema chiaro" : "Tema scuro"}
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
