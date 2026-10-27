import { describe, it, expect } from "vitest";
import { adminStatistics, type AdminOrder } from "@/lib/admin-statistics";

describe("statistiche amministratore", () => {
  it("usa i pagamenti completati reali e non conta quelli rimborsati o in attesa", () => {
    const base: AdminOrder = { id: "1", product_id: "p", buyer_id: "b", vendor_id: "v", amount: 50, commission: 5, status: "completed", payout_status: "owed", paid_at: "2026-10-20T12:00:00Z", created_at: "2026-09-01T12:00:00Z" };
    const stats = adminStatistics([base, { ...base, id: "2", status: "refunded" }, { ...base, id: "3", paid_at: null }], [{ created_at: "2026-10-01T12:00:00Z" }], new Date("2026-10-27T12:00:00Z"));
    expect(stats.revenue).toBe(50);
    expect(stats.commission).toBe(5);
    expect(stats.count).toBe(1);
    expect(stats.monthly[5]).toMatchObject({ vendite: 1, utenti: 1 });
    expect(stats.monthly[4].vendite).toBe(0);
  });
  it("mostra zero quando non ci sono vendite", () => {
    const stats = adminStatistics([], [], new Date("2026-10-27T12:00:00Z"));
    expect(stats.revenue).toBe(0);
    expect(stats.monthly.every(month => month.vendite === 0 && month.utenti === 0)).toBe(true);
  });
});