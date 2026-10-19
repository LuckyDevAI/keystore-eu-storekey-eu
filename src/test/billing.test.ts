import { describe, expect, it } from "vitest";
import { billingSuffix, effectiveLicenseStatus, sellerNet } from "@/lib/billing";
import { productSchema } from "@/lib/validation";
import { HOLDING_DAYS } from "@/lib/payout";
const base = { name: "SaaS Pro", description: "", category: "cloud", price: "50", platforms: ["web"], deliveryType: "saas", billingModel: "subscription", billingInterval: "month", activationUrl: "https://example.org/activate" };
describe("Regole SaaS", () => {
  it("50 EUR produce 45 EUR netti senza detrarre Stripe", () => expect(sellerNet(50)).toBe(45));
  it("mantiene 14 giorni di attesa", () => expect(HOLDING_DAYS).toBe(14));
  it("accetta la periodicità mensile", () => expect(productSchema.safeParse(base).success).toBe(true));
  it("accetta la periodicità annuale", () => expect(productSchema.safeParse({ ...base, billingInterval: "year" }).success).toBe(true));
  it("non accetta abbonamenti con consegna file", () => expect(productSchema.safeParse({ ...base, deliveryType: "file" }).success).toBe(false));
  it("rifiuta collegamenti non HTTPS", () => expect(productSchema.safeParse({ ...base, activationUrl: "http://example.org" }).success).toBe(false));
  it("rifiuta credenziali nel collegamento", () => expect(productSchema.safeParse({ ...base, activationUrl: "https://secret@example.org" }).success).toBe(false));
  it("non introduce piani gratuiti", () => expect(productSchema.safeParse({ ...base, price: "0" }).success).toBe(false));
  it("la scadenza blocca accesso anche con stato attivo", () => expect(effectiveLicenseStatus({ status: "active", expires_at: "2026-10-01T00:00:00Z" }, Date.parse("2026-10-02"))).toBe("expired"));
  it("non supera sospensioni manuali", () => expect(effectiveLicenseStatus({ status: "suspended", expires_at: "2027-01-01" })).toBe("suspended"));
  it("il blocco contabile sospende accesso", () => expect(effectiveLicenseStatus({ status: "active", expires_at: null, billing_blocked: true })).toBe("suspended"));
  it("il pagamento singolo non ha periodicità", () => expect(billingSuffix({ billing_model: "one_time" })).toBe(""));
});