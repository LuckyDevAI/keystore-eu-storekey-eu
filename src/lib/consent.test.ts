import { describe, expect, it } from "vitest";
import { needsConsent, TERMS_VERSION } from "./consent";
import { planAllows, requiredPlanFor, monthlyEquivalent } from "./sellerPlans";

describe("consenso primo accesso", () => {
  it("blocca senza profilo o senza accettazioni", () => {
    expect(needsConsent(null)).toBe(true);
    expect(needsConsent({ terms_accepted_at: "x", no_refund_policy_accepted_at: null, terms_version: TERMS_VERSION })).toBe(true);
  });
  it("blocca se la versione è cambiata", () => {
    expect(needsConsent({ terms_accepted_at: "x", no_refund_policy_accepted_at: "x", terms_version: "0.9" })).toBe(true);
  });
  it("sblocca con entrambe le accettazioni sulla versione corrente", () => {
    expect(needsConsent({ terms_accepted_at: "x", no_refund_policy_accepted_at: "x", terms_version: TERMS_VERSION })).toBe(false);
  });
});

describe("piani venditore", () => {
  it("un prodotto gratuito richiede il piano da 49,60 €", () => {
    expect(requiredPlanFor(0)).toBe("free_apps");
    expect(planAllows("standard", 0)).toBe(false);
    expect(planAllows("free_apps", 0)).toBe(true);
  });
  it("un prodotto a pagamento basta il piano da 19,90 €", () => {
    expect(planAllows("standard", 9.99)).toBe(true);
    expect(planAllows(null, 9.99)).toBe(false);
  });
  it("19,90 €/anno equivale a circa 1,66 €/mese", () => {
    expect(monthlyEquivalent(19.9)).toBe(1.66);
  });
});
