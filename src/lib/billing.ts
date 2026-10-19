export type BillingMetadata = { billing_model?: string; billing_interval?: string | null; delivery_type?: string };
export function billingSuffix(product?: BillingMetadata) {
  return product?.billing_model === "subscription" ? (product.billing_interval === "year" ? " / anno" : " / mese") : "";
}
export function effectiveLicenseStatus(license: { status: string; expires_at: string | null; billing_blocked?: boolean }, now = Date.now()) {
  if (["suspended", "revoked"].includes(license.status)) return license.status;
  if (license.billing_blocked) return "suspended";
  if (license.expires_at && new Date(license.expires_at).getTime() <= now) return "expired";
  return license.status;
}
export function sellerNet(amount: number, commissionRate = 0.10) {
  const cents = Math.round(amount * 100);
  return (cents - Math.round(cents * commissionRate)) / 100;
}