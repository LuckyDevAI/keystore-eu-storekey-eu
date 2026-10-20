import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "storekey-theme";
const EVENT = "storekey-theme-change";

const readDark = () =>
  typeof window !== "undefined" && window.localStorage.getItem(STORAGE_KEY) === "dark";

export default function ThemeToggle({ className }: { className?: string }) {
  const [dark, setDark] = useState<boolean>(readDark);

  useEffect(() => {
    const sync = () => setDark(readDark());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    window.localStorage.setItem(STORAGE_KEY, next ? "dark" : "light");
    setDark(next);
    window.dispatchEvent(new Event(EVENT));
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-md border border-border/60 bg-card text-accent hover:bg-muted transition-colors",
        className,
      )}
      aria-label={dark ? "Attiva tema chiaro" : "Attiva tema scuro"}
      title={dark ? "Tema chiaro" : "Tema scuro"}
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
