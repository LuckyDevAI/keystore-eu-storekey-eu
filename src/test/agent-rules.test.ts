import { describe, it, expect } from "vitest";
import { ownsThread, trustedKnowledge } from "../../supabase/functions/agent-router/rules";

describe("Conversazioni salvate nell'account", () => {
  it("consente la conversazione solo al proprietario", () => {
    expect(ownsThread({ user_id: "luca" }, "luca")).toBe(true);
    expect(ownsThread({ user_id: "altro" }, "luca")).toBe(false);
    expect(ownsThread(null, "luca")).toBe(false);
  });
  it("non usa come verità commerciale le informazioni non confermate", () => {
    expect(trustedKnowledge([
      { verified: true, prodotto: "storekey", argomento: "commissione", contenuto: "10% store, 90% venditore" },
      { verified: false, prodotto: "mailcripty", argomento: "prezzo", contenuto: "10 euro all'anno" },
    ])).toBe("storekey / commissione: 10% store, 90% venditore");
  });
});