import { z } from "zod";

/**
 * Validazione lato client dei dati prodotto.
 * Nota sicurezza: il prezzo reale viene comunque letto dal database
 * server-side in fase di checkout — questo schema serve solo a garantire
 * qualità dei dati inseriti dal venditore, mai come controllo di sicurezza.
 */
export const productSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Il nome deve avere almeno 3 caratteri")
    .max(100, "Il nome può avere al massimo 100 caratteri"),
  description: z
    .string()
    .trim()
    .max(2000, "La descrizione può avere al massimo 2000 caratteri"),
  category: z.string().min(1, "Seleziona una categoria"),
  price: z
    .string()
    .trim()
    .refine((v) => v !== "" && !Number.isNaN(Number(v)), "Inserisci un prezzo valido")
    .refine((v) => Number(v) >= 0.01, "Il prezzo minimo è 0,01 €")
    .refine((v) => Number(v) <= 10000, "Il prezzo massimo è 10.000 €")
    .refine((v) => /^\d+(\.\d{1,2})?$/.test(v), "Usa al massimo 2 decimali (es. 9.99)"),
  platforms: z
    .array(z.string())
    .min(1, "Seleziona almeno una piattaforma"),
  deliveryType: z.enum(["file", "saas"]).default("file"),
  billingModel: z.enum(["one_time", "subscription"]).default("one_time"),
  billingInterval: z.enum(["month", "year"]).default("month"),
  activationUrl: z.string().trim().max(2048).default(""),
  activationInstructions: z.string().trim().max(2000).default(""),
}).superRefine((value, ctx) => {
  if (value.billingModel === "subscription" && value.deliveryType !== "saas") {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["billingModel"], message: "Gli abbonamenti richiedono la consegna SaaS" });
  }
  if (value.deliveryType === "saas") {
    try {
      const url = new URL(value.activationUrl);
      if (url.protocol !== "https:" || url.username || url.password) throw new Error();
    } catch {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["activationUrl"], message: "Inserisci un collegamento HTTPS senza credenziali" });
    }
  }
});

export type ProductFormValues = z.infer<typeof productSchema>;
