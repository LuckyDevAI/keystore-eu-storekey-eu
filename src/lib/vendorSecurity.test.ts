import { describe, expect, it } from "vitest";
import { vendorSecurityChecks, type SecurityProduct } from "./vendorSecurity";

const product: SecurityProduct = {
  id: "draft", name: "Software di esempio", description: "Applicazione sviluppata dal venditore",
  category: "app", price: 15, platform: ["windows"], delivery_type: "file",
  billing_model: "one_time", billing_interval: null, activation_url: null,
  activation_instructions: null, file_url: "vendor/file.zip", file_scan_status: "clean",
};
const account = { aal2: true, blocked: false, paymentsReady: true };
const check = (id: string, p = product, a = account) => vendorSecurityChecks(p, a).find(c => c.id === id)!;

describe("Controlli pre-pubblicazione", () => {
  it("richiede la doppia verifica della sessione", () => {
    expect(check("mfa").status).toBe("Superato");
    expect(check("mfa", product, { ...account, aal2: false }).status).toBe("Bloccato");
  });
  it("segnala il blocco attivo del venditore", () => {
    expect(check("account", product, { ...account, blocked: true }).status).toBe("Bloccato");
  });
  it("richiede Stripe configurato per un prodotto a pagamento", () => {
    expect(check("payments", product, { ...account, paymentsReady: false }).status).toBe("Bloccato");
  });
  it("indica i piani 19,90 e 49,60 senza presumere l'attivazione", () => {
    expect(check("plan").detail).toContain("19,90 €/anno");
    expect(check("plan", { ...product, price: 0 }).detail).toContain("49,60 €/anno");
    expect(check("plan").status).toBe("Attenzione");
    expect(check("plan", { ...product, price: 0 }).status).toBe("Attenzione");
  });
  it("segnala descrizione e piattaforme mancanti", () => {
    expect(check("details", { ...product, description: " ", platform: [] }).status).toBe("Bloccato");
    expect(check("details").status).toBe("Superato");
  });
  it("richiede HTTPS senza credenziali e istruzioni SaaS", () => {
    const saas = { ...product, delivery_type: "saas", activation_url: "https://example.org/activate", activation_instructions: "Apri il collegamento" };
    expect(check("delivery", saas).status).toBe("Superato");
    expect(check("delivery", { ...saas, activation_url: "http://example.org" }).status).toBe("Bloccato");
    expect(check("delivery", { ...saas, activation_url: "https://user:secret@example.org" }).status).toBe("Bloccato");
    expect(check("delivery", { ...saas, activation_instructions: "" }).status).toBe("Bloccato");
  });
  it("non interpreta revisione manuale o stato ignoto come scansione pulita", () => {
    expect(check("file").status).toBe("Superato");
    for (const file_scan_status of ["manual_review", null, "scanning", "unknown"]) {
      expect(check("file", { ...product, file_scan_status }).status).toBe("Attenzione");
    }
  });
  it("blocca file assente o pericoloso anche se la consegna è SaaS", () => {
    expect(check("file", { ...product, file_url: null }).status).toBe("Bloccato");
    for (const file_scan_status of ["malware_detected", "blocked_incoherent"]) {
      expect(check("file", { ...product, file_scan_status }).status).toBe("Bloccato");
      expect(check("file", { ...product, delivery_type: "saas", file_scan_status }).status).toBe("Bloccato");
    }
  });
  it("mantiene conformità e approvazione allo staff", () => {
    expect(check("compliance").status).toBe("Attenzione");
    expect(check("compliance").detail).toContain("approvazione finale spetta sempre allo staff");
  });
});