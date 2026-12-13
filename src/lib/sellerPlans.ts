/** Quote annuali per aprire un account venditore. */
export const SELLER_PLANS = {
  standard: { code: "seller_standard", label: "Venditore Standard", priceEur: 19.9 },
  free_apps: { code: "seller_free_apps", label: "Venditore con App/SaaS gratuiti", priceEur: 49.6 },
} as const;

export type SellerPlanKey = keyof typeof SELLER_PLANS;

/** Piano minimo richiesto per pubblicare un prodotto al prezzo indicato (0 € = gratuito). */
export function requiredPlanFor(priceEur: number): SellerPlanKey {
  return priceEur <= 0 ? "free_apps" : "standard";
}

/** Il piano posseduto consente di pubblicare il prodotto? */
export function planAllows(plan: SellerPlanKey | null, priceEur: number): boolean {
  if (!plan) return false;
  return plan === "free_apps" || requiredPlanFor(priceEur) === "standard";
}

export const monthlyEquivalent = (eur: number) => Math.round((eur / 12) * 100) / 100;
