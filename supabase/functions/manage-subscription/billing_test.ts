import { assertEquals, assertThrows } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { checkoutBody, trustedOrigin, paidAccess } from "../_shared/billing-rules.ts";
Deno.test("checkout requires explicit delivery consent", () => {
  assertEquals(checkoutBody.safeParse({ product_id: "7c14f8ce-252a-47a4-9053-5bd18c23b582", digital_waiver: false }).success, false);
});
Deno.test("checkout accepts authenticated product identifier and consent", () => {
  assertEquals(checkoutBody.safeParse({ product_id: "7c14f8ce-252a-47a4-9053-5bd18c23b582", digital_waiver: true }).success, true);
});
Deno.test("checkout rejects arbitrary redirect origin", () => {
  assertThrows(() => trustedOrigin(new Request("https://storekey.eu", { headers: { origin: "https://attacker.example" } })));
});
Deno.test("paid period remains available after renewal cancellation", () => {
  assertEquals(paidAccess({ status: "active", expires_at: "2026-11-01T00:00:00Z", billing_blocked: false }, Date.parse("2026-10-20")), true);
});
Deno.test("failed payment cannot preserve access after paid expiry", () => {
  assertEquals(paidAccess({ status: "active", expires_at: "2026-10-01T00:00:00Z", billing_blocked: false }, Date.parse("2026-10-20")), false);
});
Deno.test("paid recovery cannot override manual suspension", () => {
  assertEquals(paidAccess({ status: "suspended", expires_at: "2026-11-01T00:00:00Z", billing_blocked: false }, Date.parse("2026-10-20")), false);
});
Deno.test("refund or dispute block prevents use", () => {
  assertEquals(paidAccess({ status: "active", expires_at: "2026-11-01T00:00:00Z", billing_blocked: true }, Date.parse("2026-10-20")), false);
});