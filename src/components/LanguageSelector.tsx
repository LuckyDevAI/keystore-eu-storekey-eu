import { useState } from "react";
import { languages, useLanguage } from "@/hooks/useLanguage";
import { flagUrl } from "@/lib/flags";

export default function LanguageSelector() {
  const { lang, setLang } = useLanguage();
  const [open, setOpen] = useState(false);
  const current = languages.find((l) => l.code === lang) || languages[0];

  return (
    <div className="relative notranslate" translate="no">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 rounded-md border border-border/60 bg-card px-2.5 py-1.5 text-sm hover:bg-accent transition-colors"
        aria-label="Seleziona lingua"
      >
        {flagUrl(current.flagCode) && (
          <img
            src={flagUrl(current.flagCode)}
            alt=""
            className="h-[15px] w-5 rounded-[3px] object-cover ring-1 ring-border/60"
          />
        )}
        <span className="text-xs font-medium text-muted-foreground">{current.code.toUpperCase()}</span>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-44 max-h-80 overflow-y-auto rounded-xl border border-border/60 bg-card shadow-xl z-50">
          <div className="p-1.5 grid grid-cols-1">
            {languages.map((l) => (
              <button
                key={l.code}
                title={l.name}
                onClick={() => { setLang(l.code); setOpen(false); }}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-accent ${
                  l.code === lang ? "bg-primary/10 text-primary font-medium" : "text-foreground"
                }`}
              >
                {flagUrl(l.flagCode) && (
                  <img
                    src={flagUrl(l.flagCode)}
                    alt=""
                    className="h-[18px] w-6 shrink-0 rounded-[3px] object-cover ring-1 ring-border/60"
                  />
                )}
                <span className="text-xs font-medium">{l.code.toUpperCase()}</span>
                <span className="ml-auto text-xs text-muted-foreground">{l.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
