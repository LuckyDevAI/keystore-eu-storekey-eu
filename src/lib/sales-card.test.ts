import { describe, expect, it } from "vitest";
import { extractSalesOffer } from "./sales-card";

describe("extractSalesOffer", () => {
  it("uses the confirmed MailCripty link", () => {
    const r = extractSalesOffer("Ciao\n[[VENDITA:mailcripty|Attiva Pro|10 € il primo anno]]");
    expect(r.offer?.link).toBe("https://mailcripty.com");
    expect(r.text).toBe("Ciao");
  });
  it("uses the confirmed Gemello link", () => {
    expect(extractSalesOffer("x [[VENDITA:gemello|Prova|y]]").offer?.link).toBe("https://gemellodigitale.io");
  });
  it("ignores unknown products", () => {
    expect(extractSalesOffer("x [[VENDITA:evil|Clic|y]]").offer).toBeNull();
  });
  it("shows no card without a sales signal", () => {
    expect(extractSalesOffer("Solo supporto").offer).toBeNull();
  });
});
