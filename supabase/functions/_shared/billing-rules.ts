import { z } from "npm:zod@3.25.76";
export const checkoutBody = z.object({ product_id: z.string().uuid(), digital_waiver: z.literal(true) });
export const trustedOrigin = (req: Request) => {
  const origin = req.headers.get("origin") ?? "https://storekey.eu";
  const parsed = new URL(origin);
  if (parsed.origin !== origin || !(parsed.hostname === "storekey.eu" || parsed.hostname === "www.storekey.eu" || parsed.hostname === "storekey.lovable.app" || parsed.hostname === "localhost" || ["eurokey.store","www.eurokey.store"].includes(parsed.hostname) || /^(id-preview--|preview--)?[a-z0-9-]+\.lovable\.app$/.test(parsed.hostname) || /^[a-f0-9-]+\.lovableproject\.com$/.test(parsed.hostname))) throw new Error("Origine non consentita");
  if (parsed.protocol !== "https:" && parsed.hostname !== "localhost") throw new Error("HTTPS obbligatorio");
  return origin;
};
export function paidAccess(license: { status: string; expires_at: string | null; billing_blocked: boolean }, now = Date.now()) {
  return license.status === "active" && !license.billing_blocked && !!license.expires_at && Date.parse(license.expires_at) > now;
}